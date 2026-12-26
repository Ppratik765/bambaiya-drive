#!/usr/bin/env python3
"""Trees, one by one: tops of the canopy height map by Meta and WRI (about 1 m), filled up where the satellite sees green
(work folder: trees.npy with x, y, height)."""

import math
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import pyarrow.parquet as pq
import shapely
from scipy import ndimage
from scipy.spatial import cKDTree

import roads
import satellite
from common import alone, remote, say

CANOPY = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/"
RES = 2
MOST = 9000  # trees in a cell of 1250 m


def quadkeys(city, z=9):
    """Names of the canopy files: tiles of the web map at zoom 9."""
    w, s, e, n = city.degrees(city.box)
    col = lambda lon: int((lon + 180) / 360 * 2**z)
    row = lambda lat: int((0.5 - math.asinh(math.tan(math.radians(lat))) / (2 * math.pi)) * 2**z)
    for x in range(col(w), col(e) + 1):
        for y in range(row(n), row(s) + 1):
            yield "".join(str((x >> i & 1) + 2 * (y >> i & 1)) for i in reversed(range(z)))


def canopy(city):
    """Height of the leaves in metres on a 2 m raster."""
    import rasterio
    from rasterio.crs import CRS
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT
    from rasterio.windows import Window

    store = city.work / "canopy.npy"
    if store.exists():
        return np.load(store)
    shape, to = city.grid_of(city.box, RES)
    out, found = np.zeros(shape, "u1"), 0
    step = 1250

    def read(job):
        key, r = job
        try:
            with remote(), rasterio.open(f"/vsicurl/{CANOPY}{key}.tif") as d:
                with WarpedVRT(d, crs=CRS.from_epsg(city.epsg), transform=to, width=shape[1], height=shape[0], resampling=Resampling.bilinear) as v:
                    return r, v.read(1, window=Window(0, r, shape[1], min(step, shape[0] - r)))
        except rasterio.errors.RasterioIOError as e:
            return r, str(e)

    jobs = [(k, r) for k in quadkeys(city) for r in range(0, shape[0], step)]
    with ThreadPoolExecutor(6) as ex:
        for r, a in ex.map(read, jobs):
            if isinstance(a, str):
                continue
            found += 1
            np.maximum(out[r : r + step], np.where(a == 255, 0, a), out=out[r : r + step])
    if not found:
        say("  no canopy map here: trees only where the satellite sees green")
    else:
        np.save(store, out)
    return out


def taken(city, shape):
    """Two masks: under roofs or water, and on roads."""
    w, s, e, n = city.box
    scale = np.array([1 / RES, -1 / RES])
    px = lambda g: np.round((shapely.get_coordinates(g) - [w, n]) * scale).astype("i4").reshape(-1, 1, 2)
    built, road = np.zeros(shape, "u1"), np.zeros(shape, "u1")
    t = pq.read_table(city.work / "shapes.parquet", columns=["geometry"])
    for g in shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)):
        cv2.fillPoly(built, [px(g.exterior)], 1)
    built = cv2.dilate(built, np.ones((3, 3), "u1"))
    water = shapely.intersection(shapely.from_wkb((city.work / "water.wkb").read_bytes()), shapely.box(*city.box))
    for g in shapely.get_parts(water):
        if g.geom_type == "Polygon":
            wet = np.zeros(shape, "u1")
            cv2.fillPoly(wet, [px(g.exterior), *map(px, g.interiors)], 1)
            built |= wet
    for c, width, _, p, h in roads.load(city):
        if h is None or c < 8:
            cv2.polylines(road, [px(shapely.linestrings(p))], False, 1, max(1, round(width / RES)))
    return built > 0, road > 0


def run(city):
    tall = canopy(city).astype("f4")
    shape = tall.shape
    built, road = taken(city, shape)
    rng = np.random.default_rng(4)
    w, s, e, n = city.box
    tall[built] = 0
    # a crown is a top higher than all around it, within 2 m for small trees and 4 m for large ones
    v = ndimage.gaussian_filter(tall, 0.6) + rng.random(shape, dtype="f4") * 0.05
    top = (v == ndimage.maximum_filter(v, 3)) & (v > 3.2) & (v < 7.5) | (v == ndimage.maximum_filter(v, 5)) & (v >= 7.5)
    r, c = np.nonzero(top & ~road)
    T = np.column_stack([w + (c + rng.random(len(c))) * RES, n - (r + rng.random(len(r))) * RES, v[r, c] * 1.15 + 0.8])

    # between them: the rest of the canopy, and strong green without any height, on a loose grid
    step = 4.6
    gx, gy = np.meshgrid(np.arange(w + 3, e - 3, step), np.arange(s + 3, n - 3, step))
    x, y = (gx + rng.uniform(-1.9, 1.9, gx.shape)).ravel(), (gy + rng.uniform(-1.9, 1.9, gy.shape)).ravel()
    r, c = ((n - y) / RES).astype(int), ((x - w) / RES).astype(int)
    green = satellite.sample(city, np.load(city.work / "satellite.npz")["green"], x, y).astype("f4")
    h = ndimage.gaussian_filter(tall, 1)[r, c]
    leaf = h > 3
    lush = ~leaf & (green > 118) & (rng.random(len(x)) < np.clip((green - 118) / 300, 0, 0.22))
    ok = (leaf | lush) & ~road[r, c] & ~built[r, c]
    x, y, h, lush = x[ok], y[ok], h[ok], lush[ok]
    if len(T):
        d, _ = cKDTree(T[:, :2]).query(np.column_stack([x, y]))
        ok = d > np.where(lush, 5.5, np.clip(h * 0.42, 3.4, 6.5))
        x, y, h, lush = x[ok], y[ok], h[ok], lush[ok]
    h = np.where(lush, rng.uniform(2.6, 5.2, len(x)), h * rng.uniform(1, 1.35, len(x)) + 0.8)
    T = np.concatenate([T, np.column_stack([x, y, h])])
    cx, cy = city.cell(T[:, 0], T[:, 1])
    k = cx * 10000 + cy
    many = np.bincount(k)[k]
    T = T[(rng.random(len(T)) < MOST / many) & (T[:, 0] > w) & (T[:, 0] < e) & (T[:, 1] > s) & (T[:, 1] < n)]
    np.save(city.work / "trees.npy", T.astype("f4"))
    say(f"trees: {len(T):,}, middle height {np.median(T[:, 2]) if len(T) else 0:.1f} m")


if __name__ == "__main__":
    alone(run, __doc__)
