#!/usr/bin/env python3
"""Sharp photographs of the ground (p*.webp, o*.webp) from Maxar Open Data, where a disaster was the occasion to release some.
Licence CC BY-NC 4.0: not for commercial use, and credit is due.

python pipeline/photos.py --list                 which pictures there are of this city
python pipeline/photos.py --use 10400100A39C6A00 take these, best first (default: the clearest four)

Photographs are taken at an angle: towers lean over the streets and throw long shadows. Every roof is therefore put back over its footprint,
the ground hidden behind a building is taken from the next picture or from its surroundings, and shadows are lifted, because the engine casts
its own."""

import json
import re
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from urllib.parse import urljoin

import cv2
import numpy as np
import pyarrow.parquet as pq
import shapely
from PIL import Image, ImageDraw

import satellite
from buildings import corners
from common import CELL, FILE, city_of, dump, get_json, options, remote, say

CATALOG = "https://maxar-opendata.s3.us-west-2.amazonaws.com/events/catalog.json"
SIDE = 2048  # pixels of a finished cell
R = CELL / SIDE  # metres in a pixel
EDGE = 64  # pixels worked on beyond the cell, so that neighbours agree
LEAN = 260  # and read beyond that: how far a tower may lean or its shadow reach
N = SIDE + 2 * EDGE
NN = N + 2 * LEAN


# ---- which pictures ----
def overlaps(a, b):
    return a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]


def children(url, rel="child"):
    c = get_json(url)
    return c, [urljoin(url, q["href"]) for q in c.get("links", []) if q["rel"] == rel]


def catalogue(city):
    """All colour pictures that touch the map: {picture: [tile, ...]}, each tile with address and angles."""
    here, found = city.degrees(city.box), {}

    def touching(urls):
        def look(u):
            try:
                c = get_json(u)
            except OSError:
                return None
            boxes = c.get("extent", {}).get("spatial", {}).get("bbox") or [[-180, -90, 180, 90]]
            return u if any(overlaps(b, here) for b in boxes) else None

        with ThreadPoolExecutor(12) as ex:
            return [u for u in ex.map(look, urls) if u]

    for event in touching(children(CATALOG)[1]):
        for take in touching(children(event)[1]):
            _, items = children(take, "item")
            with ThreadPoolExecutor(12) as ex:
                for u, it in zip(items, ex.map(get_json, items)):
                    p = it["properties"]
                    if not overlaps(it["bbox"], here) or "visual" not in it["assets"] or p.get("platform") == "WV01":
                        continue  # WV01 sees in grey only
                    tile = dict(url=urljoin(u, it["assets"]["visual"]["href"]), box=it["bbox"], off=p["view:off_nadir"], azimuth=p["view:azimuth"])
                    tile |= dict(sun=[p["view:sun_azimuth"], p["view:sun_elevation"]], cloud=p.get("tile:clouds_percent", 0), date=p["datetime"][:10])
                    found.setdefault(p.get("catalog_id") or it["id"].split("/")[-1], []).append({**tile, "gsd": p.get("gsd", 0)})
    return found


def merit(tiles):
    """Smaller is better: clouds, a steep view, and a view of the whole map."""
    return np.mean([t["cloud"] + max(t["off"] - 10, 0) * 0.8 for t in tiles]) - 3 * len(tiles)


# ---- one cell ----
Z = {}


def load(city, takes):
    t = pq.read_table(city.work / "shapes.parquet")
    b = np.column_stack([t[k].to_numpy() for k in ("x", "y", "l", "w", "a")])
    poly = t["poly"].to_numpy(zero_copy_only=False)
    shape = np.where(poly, shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), corners(b))
    Z.update(city=city, takes=takes, shape=shape, h=t["h"].to_numpy(), tree=shapely.STRtree(shape), rgb=np.load(city.work / "satellite.npz")["rgb"])


def roofs(x, y):
    """Heights of the buildings on the pixels of a square with its north-west corner at x, y."""
    im = Image.new("F", (NN, NN), 0)
    d = ImageDraw.Draw(im)
    i = Z["tree"].query(shapely.box(x, y - NN * R, x + NN * R, y))
    for k in i[np.argsort(Z["h"][i])]:
        c = (shapely.get_coordinates(Z["shape"][k].exterior) - [x, y]) * [1 / R, -1 / R] - 0.5
        d.polygon(list(map(tuple, c)), fill=float(Z["h"][k]))
    return np.array(im, "f4")


def blocked(H, azimuth, run):
    """Does a building stand in the straight line from each pixel towards the azimuth? The line gains one metre of height in `run`."""
    a = np.deg2rad(azimuth)
    dx, dy, n = np.sin(a), -np.cos(a), len(H)
    out, far, t = np.zeros(H.shape, bool), min(float(H.max() + 1) * run / R, LEAN - 4), 1.5
    while t < far:
        ix, iy = round(dx * t), round(dy * t)
        to = np.s_[max(0, -iy) : min(n, n - iy), max(0, -ix) : min(n, n - ix)]
        of = np.s_[max(0, iy) : min(n, n + iy), max(0, ix) : min(n, n + ix)]
        out[to] |= H[of] > H[to] + t * R / run + 1.2
        t += 1 if t < 60 else 2
    return out


def grab(take, x, y):
    """The raw picture on the pixels of the square, and the angles it was taken at."""
    import rasterio
    from rasterio.crs import CRS
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT

    city = Z["city"]
    here = city.degrees((x, y - NN * R, x + NN * R, y))
    to = from_origin(x + city.origin[0], y + city.origin[1], R, R)
    out, angles = np.zeros((NN, NN, 3), "u1"), None
    for t in take:
        if t["cloud"] > 12 or not overlaps(t["box"], here):
            continue
        with remote(), rasterio.open("/vsicurl/" + t["url"]) as d:
            if d.count < 3:
                return None
            with WarpedVRT(d, crs=CRS.from_epsg(city.epsg), transform=to, width=NN, height=NN, resampling=Resampling.bilinear) as v:
                a = np.moveaxis(v.read((1, 2, 3)), 0, -1)
        empty = ~out.any(-1)
        out[empty] = a[empty]
        angles = angles or t
    return (out, angles) if angles and out.any() else None


def straight(take, x, y, H):
    """The picture as seen from right above, and where it really shows the place."""
    got = grab(take, x, y)
    if not got:
        return None
    raw, t = got
    tan, a = np.tan(np.deg2rad(t["off"])), np.deg2rad(t["azimuth"] + 180)
    yy, xx = np.mgrid[0:NN, 0:NN].astype("f4")
    o = cv2.remap(raw, (xx + H * np.sin(a) * tan / R).astype("f4"), (yy - H * np.cos(a) * tan / R).astype("f4"), cv2.INTER_LINEAR)
    ok = ~blocked(H, t["azimuth"], tan) & (o.sum(-1) > 0)
    dark = blocked(H, t["sun"][0], 1 / np.tan(np.deg2rad(t["sun"][1])))
    c = np.s_[LEAN : LEAN + N, LEAN : LEAN + N]
    o, ok, dark, low = o[c].astype("f4"), ok[c], dark[c], H[c] < 1
    # lift the shadows to the light of the open ground
    light, shade, sunny = o.mean(-1), ok & low & dark, ok & low & ~dark
    if shade.sum() > 4000 and sunny.sum() > 4000:
        k = np.clip([np.median(o[..., b][sunny]) / max(np.median(o[..., b][shade]), 8) for b in range(3)], 1, 2.1)
        m = cv2.GaussianBlur((dark & (light < np.median(light[sunny]) * 0.92)).astype("f4"), (0, 0), 1.3)[..., None]
        o *= 1 + (k - 1) * m * 0.8
    return o, ok


def filled(a, ok):
    """Holes take the colour of their surroundings, coarse ones that of a wider circle."""
    a, w = a * ok[..., None], ok.astype("f4")
    levels = [(a, w)]
    while min(levels[-1][1].shape) > 4:
        levels.append(tuple(cv2.resize(q, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA) for q in levels[-1]))
    a, w = levels[-1]
    f = a / np.maximum(w, 1e-4)[..., None]
    for a, w in levels[-2::-1]:
        k = np.clip(w * 1.6, 0, 1)[..., None]
        f = a / np.maximum(w, 1e-4)[..., None] * k + cv2.resize(f, w.shape[::-1], interpolation=cv2.INTER_LINEAR) * (1 - k)
    return f


def from_space(x, y, n, res):
    """The satellite's colours, enlarged, for a square with its north-west corner at x, y."""
    city = Z["city"]
    c, r = (x - city.wide[0]) / satellite.RES, (city.wide[3] - y) / satellite.RES
    c0, r0, m = max(int(c) - 3, 0), max(int(r) - 3, 0), int(n * res / satellite.RES) + 8
    yy, xx = np.mgrid[0:n, 0:n].astype("f4")
    at = lambda v, o: ((v + 0.5) * res / satellite.RES + o - 0.5).astype("f4")
    return cv2.remap(Z["rgb"][r0 : r0 + m, c0 : c0 + m], at(xx, c - c0), at(yy, r - r0), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype("f4")


def cell(k):
    """Bakes one cell. Returns its overview, or None where the pictures do not reach."""
    city = Z["city"]
    cv2.setNumThreads(1)
    x, y = city.gx + k[0] * CELL - EDGE * R, city.gy + (k[1] + 1) * CELL + EDGE * R
    H = roofs(x - LEAN * R, y + LEAN * R)
    out = ok = None
    for take in Z["takes"]:
        v = straight(take, x, y, H)
        if not v:
            continue
        if out is None:
            out, ok = v
        else:
            new, both = v[1] & ~ok, v[1] & ok
            if new.sum() < 50:
                continue
            k_ = np.ones(3) if both.sum() < 5000 else np.median(out[both], 0) / np.maximum(np.median(v[0][both], 0), 1)
            out[new], ok = (v[0] * k_)[new], ok | new
        if ok.mean() > 0.995:
            break
    if out is None or ok.mean() < 0.25:
        return k, None
    ground = H[LEAN : LEAN + N, LEAN : LEAN + N] < 1
    space = from_space(x, y, N, R)
    out = np.where(ok[..., None], out, filled(out, ok & ground))
    # keep the slow changes of colour of the satellite's picture, and fade into it where the photographs end
    near = cv2.distanceTransform((~ok).astype("u1"), cv2.DIST_L2, 3) <= 60
    slow = lambda q: cv2.resize(cv2.GaussianBlur(cv2.resize(q.astype("f4"), (136, 136), interpolation=cv2.INTER_AREA), (0, 0), 14), (N, N))
    out = np.where(near[..., None], out, space).astype("f4")
    out *= np.clip((slow(space) + 6) / (slow(out) + 6), 0.6, 1.6) ** 0.75
    f = np.clip(cv2.distanceTransform(near.astype("u1"), cv2.DIST_L2, 3) / 80, 0, 1)[..., None]
    q = np.clip(out * f + space * (1 - f), 0, 255).astype("u1")[EDGE:-EDGE, EDGE:-EDGE]
    Image.fromarray(q).save(city.out / f"p{k[0]}_{k[1]}.webp", quality=60, method=4)
    return k, cv2.resize(q, (SIDE // 4, SIDE // 4), interpolation=cv2.INTER_AREA)


def overviews(city, done):
    """One picture for every 5 km square: photographs where there are any, the satellite's colours elsewhere."""
    files = {}
    for (a, b), q in done.items():
        files.setdefault((a // 4, b // 4), []).append((a % 4, b % 4, q))
    for (fx, fy), L in files.items():
        o = np.clip(from_space(city.gx + fx * FILE, city.gy + (fy + 1) * FILE, SIDE, FILE / SIDE), 0, 255).astype("u1")
        for a, b, q in L:
            s = len(q)
            o[(3 - b) * s : (4 - b) * s, a * s : (a + 1) * s] = q
        Image.fromarray(o).save(city.out / f"o{fx}_{fy}.webp", quality=66, method=4)
    return len(files)


def run(city, use=None):
    store = city.work / "pictures.json"
    if not store.exists():
        say("  looking through the catalogue")
        dump(catalogue(city), store)
    found = json.loads(store.read_text())
    order = use or sorted(found, key=lambda k: merit(found[k]))[:4]
    if missing := [k for k in order if k not in found]:
        raise SystemExit(f"Not in the catalogue for this place: {', '.join(missing)}. See --list")
    for f in city.out.glob("*.webp"):
        if re.fullmatch(r"[po]\d+_\d+", f.stem):
            f.unlink()
    done = {}
    if order:
        cells = [(a, b) for a in range(city.nx * 4) for b in range(city.ny * 4)]
        with Pool(3, load, (city, [found[k] for k in order])) as pool:
            for i, (k, q) in enumerate(pool.imap_unordered(cell, cells)):
                if q is not None:
                    done[k] = q
                if i % 8 == 7:
                    say(f"  {i + 1} of {len(cells)} cells looked at, {len(done)} with photographs")
        load(city, [])
        overviews(city, done)
    dump({"use": order, "cells": len(done)}, city.work / "photos.json")
    say(f"photographs: {len(done)} cells from {', '.join(order)}" if order else "photographs: there are none of this place")


def main():
    a = options(
        __doc__,
        list=dict(action="store_true", help="show what there is and stop"),
        use=dict(nargs="+", metavar="PICTURE", help="pictures to take, best first"),
    ).parse_args()
    city = city_of(a)
    city.out.mkdir(parents=True, exist_ok=True)
    if a.list:
        found = catalogue(city)
        dump(found, city.work / "pictures.json")
        for k in sorted(found, key=lambda k: merit(found[k])):
            T = found[k]
            mean = lambda n: np.mean([t[n] for t in T])
            print(f"{k}  {T[0]['date']}  {len(T):3} tiles  {mean('gsd'):.2f} m  {mean('off'):2.0f} degrees off  {mean('cloud'):3.0f} % cloud")
        if not found:
            print("No photographs of this place in Maxar Open Data")
        return
    run(city, a.use)
    print("Now run: python pipeline/build.py --from export")


if __name__ == "__main__":
    main()
