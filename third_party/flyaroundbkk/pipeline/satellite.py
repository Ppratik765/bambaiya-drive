#!/usr/bin/env python3
"""Colours from space: cloudless Sentinel-2 pictures at 10 m, as the ground of the map (g0, g1), for the colours of roofs and for greenery."""

from concurrent.futures import ThreadPoolExecutor
from datetime import date

import numpy as np
from PIL import Image

from common import alone, get_json, remote, say

SEARCH = "https://earth-search.aws.element84.com/v1/search"
BANDS = ("red", "green", "blue", "nir")
RES = 10
LOOKS = 5  # pictures at most for one square of the satellite's grid
# From reflectance to screen: root of red, green, blue and near infrared (1 = 40 %) to 0..255, fitted to aerial photographs, and the light
# the engine expects
TONE = np.array([[-33.4, -21.9, -2.4], [264.8, 26.8, 11.8], [-116.9, 59.4, -29.0], [102.8, 146.4, 228.2], [15.8, 7.9, -4.6]], "f4")


def scenes(city):
    """Pictures of the last three years, the clearest first, by square of the satellite's grid."""
    this = date.today().year
    q = {
        "collections": ["sentinel-2-l2a"],
        "bbox": list(city.degrees(city.wide)),
        "datetime": f"{this - 3}-01-01T00:00:00Z/{this}-12-31T23:59:59Z",
        "limit": 100,
        "sortby": [{"field": "properties.eo:cloud_cover", "direction": "asc"}],
    }
    squares = {}
    for most in (3, 15, 60):
        found = get_json(SEARCH, {**q, "query": {"eo:cloud_cover": {"lt": most}}})["features"]
        for f in found:
            L = squares.setdefault(f["properties"].get("grid:code") or f["id"].split("_")[1], {})
            L[f["id"]] = f
        if squares and min(map(len, squares.values())) >= 3:
            break
    rank = lambda f: f["properties"]["eo:cloud_cover"] + f["properties"].get("s2:nodata_pixel_percentage", 0) * 0.5
    return {k: sorted(L.values(), key=rank) for k, L in squares.items()}


def read(city, scene, shape, to):
    """The bands of one picture on the map's grid, 0 where it shows nothing or cloud."""
    import rasterio
    from rasterio.crs import CRS
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT

    # brightness of darkness was moved to 1000 in 2022; most files here have it taken off already
    p = scene["properties"]
    shift = 0 if p.get("earthsearch:boa_offset_applied", True) or float(p.get("s2:processing_baseline", 0)) < 4 else 1000

    def one(name):
        with remote(), rasterio.open("/vsicurl/" + scene["assets"][name]["href"]) as d:
            how = Resampling.nearest if name == "scl" else Resampling.bilinear
            with WarpedVRT(d, crs=CRS.from_epsg(city.epsg), transform=to, width=shape[1], height=shape[0], resampling=how, src_nodata=0, nodata=0) as v:
                return v.read(1)

    with ThreadPoolExecutor(5) as ex:
        *bands, kind = ex.map(one, (*BANDS, "scl"))
    a = np.stack(bands, -1).astype("i4")
    seen = (a > 0).all(-1) & ~np.isin(kind, (0, 1, 3, 8, 9, 10))  # broken, shadow of cloud, cloud, thin cloud
    return np.where(seen[..., None], np.clip(a - shift, 1, 16000), 0).astype("u2")


def mosaic(city):
    shape, to = city.grid_of(city.wide, RES)
    a = np.zeros((*shape, 4), "u2")
    for L in scenes(city).values():
        for f in L[:LOOKS]:
            missing = a[..., 0] == 0
            if missing.mean() < 0.001:
                break
            new = read(city, f, shape, to)
            use = missing & (new[..., 0] > 0)
            if not use.any():
                break  # this square lies wholly under what is there already
            both = (~missing) & (new[..., 0] > 0)
            if both.sum() > 20000:
                # match the light of what is there
                k = np.median(a[both], 0) / np.maximum(np.median(new[both], 0), 1)
                new = np.clip(new * np.clip(k, 0.6, 1.6), 0, 16000).astype("u2")
            a[use] = new[use]
            say(f"  {f['id']}: {f['properties']['eo:cloud_cover']:.1f} % cloud, fills {use.mean() * 100:.1f} %")
            if use.mean() < 0.002:
                break  # the rest is small enough to take from its surroundings
    hole = a[..., 0] == 0
    if hole.all():
        raise SystemExit("No clear Sentinel-2 picture found")
    if hole.any():
        # what no picture shows takes the colour of its surroundings
        from scipy import ndimage

        near = ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True)
        a = a[tuple(near)]
    return a


def tone(a):
    r = np.sqrt(np.clip(a.astype("f4") / 4000, 0, 1.3))
    return np.clip(TONE[0] + r @ TONE[1:], 0, 255).astype("u1")


def picture(im, name, city, side, quality):
    k = min(1, side / max(im.size))
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im
    im.save(city.out / f"{name}.webp", quality=quality, method=6)
    small = im.resize((round(im.width * 1024 / max(im.size)), round(im.height * 1024 / max(im.size))), Image.LANCZOS)
    small.save(city.out / f"{name}s.webp", quality=70, method=6)
    return im.size


def run(city):
    store = city.work / "satellite.npz"
    if store.exists():
        z = np.load(store)
        rgb = z["rgb"]
    else:
        a = mosaic(city)
        rgb = np.concatenate([tone(a[r : r + 500]) for r in range(0, len(a), 500)])
        red, nir = a[..., 0].astype("f4"), a[..., 3].astype("f4")
        green = (np.clip((nir - red) / (nir + red + 80), 0, 1) * 255).astype("u1")
        np.savez(store, rgb=rgb, green=green)
    im = Image.fromarray(rgb)
    wide = picture(im, "g0", city, 4096, 72)
    x, z, w, h = city.ground[1]
    c, r = round((x - city.wide[0]) / RES), round((z + city.wide[3]) / RES)
    near = picture(im.crop((c, r, c + round(w / RES), r + round(h / RES))), "g1", city, 4096, 78)
    say(f"ground pictures: {wide[0]} x {wide[1]} and {near[0]} x {near[1]}, mean colour {rgb[::9, ::9].mean((0, 1)).round()}")


def sample(city, layer, x, y):
    """Values of a layer of the satellite picture at points."""
    r = np.clip(((city.wide[3] - y) / RES).astype(int), 0, layer.shape[0] - 1)
    c = np.clip(((x - city.wide[0]) / RES).astype(int), 0, layer.shape[1] - 1)
    return layer[r, c]


if __name__ == "__main__":
    alone(run, __doc__)
