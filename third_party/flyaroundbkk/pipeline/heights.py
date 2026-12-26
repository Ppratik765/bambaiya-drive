#!/usr/bin/env python3
"""Heights measured from space where the map has none: Google Open Buildings 2.5D, June 2023, at 2 m. It covers Africa, South and South-East
Asia, Latin America and the Caribbean; elsewhere this step finds nothing and leaves the heights to the map and to an estimate."""

import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

import numpy as np

from common import alone, get_json, remote, say

HOST = "https://storage.googleapis.com/"
BUCKET = "open-buildings-temporal-data"
RES = 2
STEP = 0.4  # metres in one unit of the stored bytes


def manifests(epsg):
    found, mark = [], ""
    while True:
        with urllib.request.urlopen(f"{HOST}{BUCKET}/?prefix=v1/manifests/&marker={quote(mark, safe='')}", timeout=40) as r:
            text = r.read().decode()
        found += re.findall(r"<Key>([^<]+)</Key>", text)
        next_ = re.search(r"<NextMarker>([^<]+)</NextMarker>", text)
        if not next_:
            return [k for k in found if k.endswith(f"_EPSG_{epsg}_2023_06_30.json")]
        mark = next_[1]


def sheets(city):
    """The rasters that touch the map."""
    w, s, e, n = (v + city.origin[i % 2] for i, v in enumerate(city.box))
    keys = manifests(city.epsg)
    with ThreadPoolExecutor(8) as ex:
        for m in ex.map(lambda k: get_json(HOST + BUCKET + "/" + k), keys):
            for q in m["tilesets"][0]["sources"]:
                t, size = q["affineTransform"], q["dimensions"]
                x, y = t["translateX"], t["translateY"]
                if x < e and x + size["width"] * t["scaleX"] > w and y > s and y + size["height"] * t["scaleY"] < n:
                    yield HOST + m["uriPrefix"].replace("gs://", "") + q["uris"][0]


def run(city):
    store = city.work / "measured.npy"
    if store.exists():
        return
    urls = list(sheets(city))
    if not urls:
        say("measured heights: none for this part of the world")
        np.save(store, np.zeros((0, 0), "u1"))
        return
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT

    shape, to = city.grid_of(city.box, RES)

    def read(url):
        with remote(), rasterio.open("/vsicurl/" + url) as d:
            band = d.descriptions.index("building_height") + 1 if "building_height" in d.descriptions else 2
            with WarpedVRT(d, transform=to, width=shape[1], height=shape[0], resampling=Resampling.nearest, src_nodata=-99, nodata=-99) as v:
                return np.clip(np.nan_to_num(v.read(band)), 0, 100)

    a = np.zeros(shape, "u1")
    with ThreadPoolExecutor(4) as ex:
        for h in ex.map(read, urls):
            a = np.maximum(a, np.round(h / STEP).astype("u1"))
    np.save(store, a)
    say(f"measured heights: {len(urls)} sheets, {(a > 5).mean() * 100:.0f} % of the ground is built on")


def load(city):
    """Metres on a 2 m raster over the map, or None."""
    f = city.work / "measured.npy"
    a = np.load(f) if f.exists() else np.zeros((0, 0))
    return a.astype("f4") * STEP if a.size else None


if __name__ == "__main__":
    alone(run, __doc__)
