#!/usr/bin/env python3
"""Water: outlines (water.png), their triangles (watercut.png), the course of the main river (river.json) and the squares with wide water."""

from collections import defaultdict

import mapbox_earcut
import numpy as np
import pyarrow.parquet as pq
import shapely

from common import alone, dump, grown, png, say, table

# width in metres of what the map draws as a line only
WIDTH = {"river": 14, "canal": 9, "stream": 5, "drain": 4, "ditch": 3}


def polygons(g):
    return [p for p in shapely.get_parts(shapely.make_valid(g)) if p.geom_type == "Polygon"] if not shapely.is_empty(g) else []


def outlines(city, geo, sub, cls):
    """One set of shapes: every pond near the middle, only what is large further out."""
    kind, area = shapely.get_type_id(geo), shapely.area(geo)
    inner, wide = shapely.box(*grown(city.box, 1500)), shapely.box(*city.wide)
    solid = np.isin(kind, (3, 6)) & (area > 140) & ~((sub == "human_made") & (area < 300)) & (sub != "physical") & (cls != "wastewater")
    near, middle = shapely.intersects(geo, inner), shapely.intersects(geo, wide)
    solid &= near | (middle & (area > 8000)) | (area > 1e6)
    line = (kind == 1) & np.isin(sub, ("canal", "stream", "river")) & near
    width = np.array([WIDTH.get(c, WIDTH.get(s, 5)) for s, c in zip(sub, cls)], float)
    ribbons = shapely.buffer(geo[line], width[line] / 2, cap_style="flat", quad_segs=2)
    everything = shapely.union_all(np.concatenate([shapely.make_valid(geo[solid]), ribbons]), grid_size=0.01)
    # the shore in detail near the middle, roughly towards the haze
    zones = [
        (inner, inner, 0.7),
        (wide.difference(inner), wide, 4),
        (shapely.box(*city.sea).difference(wide), shapely.box(*city.sea), 25),
    ]
    parts = []
    for zone, reach, off in zones:
        cut = shapely.intersection(everything, reach.buffer(200))
        parts.append(shapely.intersection(shapely.make_valid(shapely.simplify(cut, off)), zone))
    # A hair's breadth of overlap closes the seams between the zones: a gap would show as a wall in the middle of the sea
    whole = shapely.union_all([shapely.buffer(p, 0.05, join_style="mitre") for p in parts], grid_size=0.01)
    return sorted((p for p in polygons(whole) if p.area > 120), key=lambda p: -p.area)


def rings(p, hole=150):
    """Corners of the outer edge and of the islands, without the repeated last point."""
    yield shapely.get_coordinates(p.exterior)[:-1]
    for r in p.interiors:
        if shapely.Polygon(r).area > hole:
            yield shapely.get_coordinates(r)[:-1]


def cuts(shapes):
    """Triangles of every shape in the packing js/static.js unpacks: how many, then for each its lowest corner, counted on from the one
    before, and how far the other two lie from it. Seven bits to a byte, the eighth says that more follow."""
    runs = [bytearray() for _ in range(4)]

    def put(run, x):
        while x > 127:
            run.append(x & 127 | 128)
            x >>= 7
        run.append(x)

    for p in shapes:
        flat = np.concatenate(p)
        t = mapbox_earcut.triangulate_float64(flat, np.cumsum([len(r) for r in p]).astype("u4")).reshape(-1, 3).astype(int)
        first = t.argmin(1)[:, None]
        t = np.take_along_axis(t, (first + [0, 1, 2]) % 3, 1)
        t = t[np.lexsort((t[:, 1], t[:, 0]))]
        put(runs[0], len(t))
        last = 0
        for a, b, c in t.tolist():
            put(runs[1], a - last)
            put(runs[2], b - a)
            put(runs[3], c - a)
            last = a
    return np.array([len(r) for r in runs], "<u4").tobytes() + b"".join(bytes(r) for r in runs)


def river(city, geo, sub, names, shapes):
    """The longest named river in the map that is wide enough for boats: a point every 40 m with half the width there."""
    lines = defaultdict(list)
    for g, s, n in zip(geo, sub, names):
        if s == "river" and n and g.geom_type == "LineString":
            lines[n].append(g)
    area, best, name = shapely.box(*city.box), None, ""
    water = shapely.union_all([p for p in shapes if p.intersects(area)])
    if water.is_empty:
        return [], ""
    shapely.prepare(water)
    shore = water.boundary
    for n, L in lines.items():
        path = shapely.intersection(shapely.line_merge(shapely.union_all(L)), area)
        path = max(shapely.get_parts(path), key=shapely.length, default=None)
        if path is None or path.length < 1500:
            continue
        at = shapely.line_interpolate_point(path, np.arange(0, path.length, 40))
        half = np.where(shapely.contains(water, at), shapely.distance(at, shore), 0)
        if np.median(half) < 18 or (best is not None and path.length * np.median(half) <= best[2]):
            continue
        half = np.convolve(np.pad(half, 3, "edge"), np.ones(7) / 7, "valid")
        best, name = (shapely.get_coordinates(at), np.clip(half, 8, 400), path.length * np.median(half)), n
    if best is None:
        return [], ""
    return np.column_stack([best[0], best[1]]).round().astype(int).tolist(), name


def wide_squares(city, shapes):
    """The 600 m squares in which the mirror of the water is worth drawing, and points on open water, to take its colour from."""
    w, s, e, n = grown(city.box, 4000)
    a, b = np.meshgrid(np.arange(np.ceil(w / 200), e / 200) * 200, np.arange(np.ceil(s / 200), n / 200) * 200)
    p = shapely.points(a.ravel(), b.ravel())
    hit = np.zeros(len(p), bool)
    for q in shapes:
        if q.area > 40000:
            core = shapely.buffer(q.intersection(shapely.box(w, s, e, n)), -22)
            shapely.prepare(core)
            hit |= shapely.contains(core, p)
    x, y = a.ravel()[hit], b.ravel()[hit]
    # rounded like Math.round in the engine: halves go up
    squares = sorted({f"{int(np.floor(u / 600 + 0.5))},{int(np.floor(-v / 600 + 0.5))}" for u, v in zip(x, y)})
    some = slice(None, None, max(1, len(x) // 3000))
    return squares, np.column_stack([x[some], y[some]]).tolist()


def run(city):
    t = pq.read_table(city.work / "water.parquet")
    geo = shapely.transform(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), city.xy)
    sub, cls = (np.array([v or "" for v in t[k].to_pylist()]) for k in ("subtype", "class"))
    names = [(n or {}).get("primary") or "" for n in t["names"].to_pylist()]
    shapes = outlines(city, geo, sub, cls)
    R = [list(rings(p)) for p in shapes]
    xy = np.concatenate([r for p in R for r in p]) if R else np.zeros((0, 2))
    count = np.array([len(r) for p in R for r in p], int)
    if count.size and max(count.max(), max(map(len, R))) > 65535:
        raise SystemExit("A shoreline has more than 65,535 points: make the map smaller or raise the tolerance in water.py")
    table({"r": np.array([len(p) for p in R], "u2"), "n": count.astype("u2"), "x": xy[:, 0].astype("f4"), "y": xy[:, 1].astype("f4")}, city.out / "water.png")
    png(cuts(R), city.out / "watercut.png")
    path, name = river(city, geo, sub, names, shapes)
    dump(path, city.out / "river.json")
    squares, points = wide_squares(city, shapes)
    dump({"squares": squares, "points": points}, city.work / "wet.json")
    (city.work / "water.wkb").write_bytes(shapely.to_wkb(shapely.MultiPolygon(shapes)))
    inside = sum(p.intersection(shapely.box(*city.box)).area for p in shapes) / 1e6
    say(f"water: {len(shapes)} shapes, {len(xy):,} points, {inside:.1f} km2 within the map; river: {name or 'none'} ({len(path)} points)")


if __name__ == "__main__":
    alone(run, __doc__)
