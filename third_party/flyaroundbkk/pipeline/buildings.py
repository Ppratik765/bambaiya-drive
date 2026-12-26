#!/usr/bin/env python3
"""Every building as a box or an outline with height, kind and colour (work folder: shapes.parquet).

Heights: the map's own, else its number of floors, else measured from space (heights.py), else what buildings of the same size nearby
have, else a guess from the use and the footprint."""

import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq
import shapely
from scipy import ndimage
from scipy.spatial import cKDTree

import heights
import satellite
from common import alone, say

FLOOR = 3.25  # metres from floor to floor
# storeys to expect by use, where nothing else is known
STOREYS = {"house": 1.4, "detached": 1.5, "bungalow": 1, "terrace": 2, "semidetached_house": 2, "apartments": 4, "dormitory": 4, "hotel": 5}
STOREYS |= {"office": 4, "hospital": 4, "university": 3, "school": 2, "retail": 1.5, "supermarket": 1.6, "warehouse": 2.5, "industrial": 2.3}
STOREYS |= {"garage": 0.8, "garages": 0.8, "shed": 0.7, "roof": 1, "carport": 0.8, "shelter": 0.8, "church": 3, "parking": 3}
HOMES = ("house", "detached", "bungalow", "terrace", "semidetached_house")
FLATS = ("apartments", "dormitory", "residential")
ROOFS = ("roof", "carport", "shelter", "shed", "garage", "garages")
HALLS = ("warehouse", "industrial", "hangar", "supermarket", "train_station", "sports_hall", "stadium")


def column(t, name, kind=float):
    if name not in t.column_names:
        return np.full(t.num_rows, np.nan if kind is float else "")
    if kind is float:
        return t[name].to_numpy(zero_copy_only=False).astype(float)
    return np.array([v or "" for v in t[name].to_pylist()])


def boxes(geo):
    """Best fitting rectangle: middle, long side, short side, angle of the long side."""
    out = np.zeros((len(geo), 5))
    r = shapely.oriented_envelope(geo)
    ok = shapely.get_type_id(r) == 3
    c = shapely.get_coordinates(r[ok]).reshape(-1, 5, 2)
    a, b = c[:, 1] - c[:, 0], c[:, 2] - c[:, 1]
    la, lb = np.hypot(*a.T), np.hypot(*b.T)
    turn = lb > la
    d = np.where(turn[:, None], b, a)
    out[ok] = np.column_stack([c[:, :4].mean(1), np.maximum(la, lb), np.minimum(la, lb), np.arctan2(d[:, 1], d[:, 0]) % np.pi])
    return out


def with_parts(t, p):
    """Where a tower is mapped part by part, the parts take the place of its outline."""
    parent = {k: i for i, k in enumerate(t["id"].to_pylist())}
    of = np.array([parent.get(k, -1) for k in p["building_id"].to_pylist()], int)
    whole = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False))
    part = shapely.from_wkb(p["geometry"].to_numpy(zero_copy_only=False))
    covered = np.bincount(of[of >= 0], shapely.area(part[of >= 0]), len(whole)) / np.maximum(shapely.area(whole), 1e-15)
    split = covered > 0.5
    use = (of >= 0) & split[of]
    keep = np.nonzero(~split)[0]
    of = of[use]
    pick = lambda name, kind=float: np.concatenate([column(t, name, kind)[keep], column(p, name, kind)[use]])
    high, floors = pick("height"), pick("num_floors")
    n = len(keep)
    # a part without a height of its own goes as high as the building
    bare = np.isnan(high[n:]) & np.isnan(floors[n:])
    high[n:][bare], floors[n:][bare] = column(t, "height")[of][bare], column(t, "num_floors")[of][bare]
    owner = np.concatenate([keep, of])
    foot = np.concatenate([np.zeros(n), np.nan_to_num(column(p, "min_height")[use])])
    return np.concatenate([whole[keep], part[use]]), high, floors, foot, owner


def measured(M, geo, city):
    """For each building the height four fifths of its area stay below, from the 2 m raster; 0 where nothing was seen."""
    from rasterio.features import rasterize
    from rasterio.transform import from_origin

    label = rasterize(
        ((g, i + 1) for i, g in enumerate(geo)),
        out_shape=M.shape,
        transform=from_origin(city.box[0], city.box[3], heights.RES, heights.RES),
        all_touched=True,
        dtype="int32",
    )
    at = np.nonzero(label)
    who, h = label[at] - 1, M[at]
    o = np.lexsort((h, who))
    who, h = who[o], h[o]
    n = np.bincount(who, minlength=len(geo))
    end = np.cumsum(n)
    out, ok = np.zeros(len(geo)), n > 0
    out[ok] = h[(end[ok] - n[ok] + (n[ok] - 1) * 0.8).astype(int)]
    return out


def tower_split(M, p, city):
    """Podium and towers of one large building, from the raster: podium height and [(box, height), ...], or None."""
    from rasterio.features import rasterize
    from rasterio.transform import from_origin

    R = heights.RES
    w, s, e, n = p.bounds
    c, r = int((w - city.box[0]) // R) - 1, int((city.box[3] - n) // R) - 1
    cols, rows = int((e - w) // R) + 3, int((n - s) // R) + 3
    if c < 0 or r < 0 or r + rows > M.shape[0] or c + cols > M.shape[1] or max(rows, cols) > 400:
        return None
    x0, y1 = city.box[0] + c * R, city.box[3] - r * R
    v = M[r : r + rows, c : c + cols]
    inside = rasterize([p], out_shape=(rows, cols), transform=from_origin(x0, y1, R, R), dtype="uint8") > 0
    if inside.sum() < 60:
        return None
    lo, hi = np.percentile(v[inside], [25, 95])
    if hi - lo < 13 or hi < 24:
        return None
    line = max(lo + (hi - lo) * 0.55, 16)
    lab, count = ndimage.label(inside & (v > line))
    towers = []
    for k in range(1, count + 1):
        rr, cc = np.nonzero(lab == k)
        if len(rr) < 36:
            continue
        b = boxes(np.array([shapely.multipoints(np.column_stack([x0 + (cc + 0.5) * R, y1 - (rr + 0.5) * R]))]))[0]
        if b[3] < 4:
            continue
        b[2:4] += 1.4
        b[2:4] *= min(1, (len(rr) * R * R / (b[2] * b[3])) ** 0.5 * 1.03)
        towers.append((b, float(np.percentile(v[lab == k], 80))))
    if not towers or sum(b[2] * b[3] for b, _ in towers) > 0.86 * p.area:
        return None
    return float(np.clip(np.median(v[inside & (v <= line)]), 6, 40)), towers


def guess(geo_xy, area, cls, known, H, rng):
    """Heights for the rest: the middle one of the five most alike within a kilometre or so, else by use and size."""
    want = ~known
    by_size = np.select([area < 25, area < 400, area < 1500], [2.8, 4.6, 6.5], 8.5)
    out = np.array([STOREYS[c] * FLOOR + 1 if c in STOREYS else b for c, b in zip(cls, by_size)]) * rng.uniform(0.85, 1.2, len(area))
    if known.sum() > 50:
        # a hundred metres apart counts like a footprint 1.35 times as large
        place = np.column_stack([geo_xy / 230, np.log2(np.maximum(area, 4))])
        d, i = cKDTree(place[known]).query(place[want], k=5)
        near = np.median(H[known][i], 1)
        alike = (d[:, -1] < 4) & ~np.isin(cls[want], ROOFS)
        out[want] = np.where(alike, near * rng.uniform(0.93, 1.07, len(near)), out[want])
    return np.where(known, H, np.minimum(out, np.maximum(6, np.sqrt(area) * 7)))  # no needles


def kinds(area, H, box, fill, cls, sub, middle, rd):
    """What the front of a building looks like; the numbers are explained in FORMAT.md."""
    L, W = box[:, 2], box[:, 3]
    home = np.isin(cls, HOMES)
    k = np.full(len(area), 2)
    k[(area > 30) & (area < 340) & (H < 10.5) & (fill > 0.72) & (W > 5.5)] = 1
    k[home & (H < 13) & (area < 700)] = 1
    k[(W < 7.5) & (L > 8.5) & (L > W * 1.55) & ~home] = 0
    k[(k == 2) & ((area > 420) & (H < 13) | np.isin(cls, HALLS) & (H < 24))] = 5
    k[(area > 2600) & (H >= 13) & (H < 46)] = 6
    office = np.isin(cls, ("office", "commercial")) | (sub == "commercial")
    tall = H > 30
    k[tall] = np.where(office | (rd < np.where(middle < 4000, 0.42, 0.12)), 4, 3)[tall]
    k[np.isin(cls, FLATS) & (H > 16)] = 3
    k[np.isin(cls, ROOFS) & (H < 12) | (area < 24) & (H < 4)] = 8
    return k


def run(city):
    t = pq.read_table(city.work / "building.parquet")
    geo, high, floors, foot, owner = with_parts(t, pq.read_table(city.work / "building_part.parquet"))
    cls, sub = column(t, "class", str)[owner], column(t, "subtype", str)[owner]
    under = np.array([bool(v) for v in t["is_underground"].to_pylist()])[owner]
    geo = shapely.transform(geo, city.xy)
    # one entry for each separate piece
    piece = np.isin(shapely.get_type_id(geo), (3, 6))
    geo, i = shapely.get_parts(np.where(piece, geo, None), return_index=True)
    high, floors, foot, cls, sub, under = (v[i] for v in (high, floors, foot, cls, sub, under))
    area, box = shapely.area(geo), boxes(geo)
    x, y = box[:, 0], box[:, 1]
    w, s, e, n = city.box
    ok = (area > 11) & ~under & (cls != "bridge_structure") & (x >= w) & (x < e) & (y >= s) & (y < n) & (box[:, 3] > 0)
    geo, high, floors, foot, cls, sub, area, box = (v[ok] for v in (geo, high, floors, foot, cls, sub, area, box))
    rng = np.random.default_rng(3)
    rd = rng.random(len(geo))

    mapped = high > 1
    counted = floors > 0
    typo = mapped & counted & (floors > 3) & (high > floors * 6)  # feet for metres, a digit too many
    typo |= mapped & counted & (floors > 3) & (floors < 60) & (high < floors * 2)  # the height of a door or an awning, not of the house
    mapped &= ~typo
    H = np.where(mapped, high, np.where(counted, floors * FLOOR + 1.2, 0.0))
    known = mapped | counted
    M = heights.load(city)
    seen = np.zeros(len(geo), bool)
    if M is not None:
        z = measured(M, geo, city)
        seen = ~known & (z >= 2.4)
        z = np.where(z > 84, 86 + rd**1.6 * 58, z + 0.5)  # the survey ends near 100 m: taller ones are spread out
        H = np.where(seen, np.minimum(z, np.maximum(6, np.sqrt(area) * 7)), H)
    H = guess(box[:, :2], area, cls, known | seen, H, rng)
    say(f"buildings: {len(geo):,}; heights from the map {mapped.sum():,}, floors {(counted & ~mapped).sum():,}, space {seen.sum():,}, estimated {(~known & ~seen).sum():,}")

    # colour of the roof as the satellite sees it, a little stronger
    rgb = satellite.sample(city, np.load(city.work / "satellite.npz")["rgb"], box[:, 0], box[:, 1]).astype("f4")
    grey = rgb.mean(1, keepdims=True)
    rgb = np.clip((rgb - grey) * 1.7 + grey * 1.12 + 6, 18, 250)
    fill = area / np.maximum(box[:, 2] * box[:, 3], 0.1)
    kind = kinds(area, H, box, fill, cls, sub, np.hypot(box[:, 0], box[:, 1]), rd)
    foot = np.clip(np.where(foot < H - 2, foot, 0), 0, 63)

    more = []
    if M is not None:
        for i in np.nonzero((area > 700) & ~known & (H > 24))[0]:
            got = tower_split(M, geo[i], city)
            if not got:
                continue
            podium, towers = got
            for b, h in towers:
                h = 86 + rng.random() ** 1.6 * 64 if h > 84 else h + 1
                if h > podium + 8:
                    more.append((i, b, h, podium, 4 if rng.random() < 0.4 else 3))
            H[i], kind[i] = podium, 6 if area[i] > 900 else 2
        say(f"towers on a podium: {len(more)}")
    m = np.array([q[0] for q in more], int)
    poly = (fill < 0.82) & (area > 130) & ~np.isin(kind, (1, 8))
    join = lambda a, k, t: np.concatenate([a, np.array([q[k] for q in more], t).reshape(-1, *a.shape[1:])])
    box, H, foot, kind = join(box, 1, float), join(H, 2, float), join(foot, 3, float), join(kind, 4, int)
    shape = np.concatenate([geo, corners(box[len(geo) :])]) if len(m) else geo
    rgb, poly = np.concatenate([rgb, rgb[m]]), np.concatenate([poly, np.zeros(len(m), bool)])
    cols = dict(zip(("x", "y", "l", "w", "a"), box.T), h=H, base=foot, kind=kind, r=rgb[:, 0], g=rgb[:, 1], b=rgb[:, 2])
    out = {k: pa.array(v.astype("f4")) for k, v in cols.items()}
    pq.write_table(pa.table({**out, "poly": pa.array(poly), "geometry": pa.array(shapely.to_wkb(shape), pa.binary())}), city.work / "shapes.parquet")
    say(f"kinds 0-8: {np.bincount(kind, minlength=9).tolist()}, outlines {poly.sum():,}, tallest {H.max():.0f} m, over 100 m: {(H > 100).sum()}")


def corners(box):
    """The corners of boxes as polygons."""
    c, s = np.cos(box[:, 4]), np.sin(box[:, 4])
    P = []
    for u, v in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)):
        a, b = u * box[:, 2], v * box[:, 3]
        P.append(np.column_stack([box[:, 0] + a * c - b * s, box[:, 1] + a * s + b * c]))
    return shapely.polygons(np.stack(P, 1))


if __name__ == "__main__":
    alone(run, __doc__)
