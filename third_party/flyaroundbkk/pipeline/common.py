"""What every step shares: the city's settings, map projection, places of files, reading rasters over the network and writing tables."""

import argparse
import json
import os
import struct
import sys
import time
import urllib.request
import zlib
from pathlib import Path

import numpy as np
from pyproj import Transformer

REPO = Path(__file__).resolve().parent.parent
CELL = 1250  # metres; a file of the engine holds 4 x 4 cells
FILE = 4 * CELL
WIDE = 20000  # the satellite ground and the water reach this far beyond the detailed map
SEA = 40000  # and large waters this far, up to the haze


class City:
    """Settings from .work/<id>/city.json, with the maps' measures worked out."""

    def __init__(self, path, out=None):
        self.path = Path(path)
        self.work = self.path.parent
        self.__dict__.update(json.loads(self.path.read_text()))
        self.epsg = (32700 if self.south else 32600) + self.utm
        self.out = Path(out) if out else REPO / "data"
        self.gx, self.gy, self.nx, self.ny = (self.grid[k] for k in ("x", "y", "nx", "ny"))
        # west, south, east, north in metres from the origin
        self.box = (self.gx, self.gy, self.gx + self.nx * FILE, self.gy + self.ny * FILE)
        self.wide = grown(self.box, WIDE)
        self.sea = grown(self.box, SEA)
        self._to = Transformer.from_crs(4326, self.epsg, always_xy=True)
        self._from = Transformer.from_crs(self.epsg, 4326, always_xy=True)

    def xy(self, lonlat):
        """Longitude and latitude (n x 2) to metres from the origin."""
        x, y = self._to.transform(lonlat[:, 0], lonlat[:, 1])
        return np.stack([x - self.origin[0], y - self.origin[1]], 1)

    def degrees(self, box):
        """A box in metres from the origin as west, south, east, north in degrees."""
        w, s, e, n = box
        t = np.linspace(0, 1, 9)
        xs = np.concatenate([w + (e - w) * t, w + (e - w) * t, np.full(9, w), np.full(9, e)])
        ys = np.concatenate([np.full(9, s), np.full(9, n), s + (n - s) * t, s + (n - s) * t])
        lon, lat = self._from.transform(xs + self.origin[0], ys + self.origin[1])
        return lon.min(), lat.min(), lon.max(), lat.max()

    def cell(self, x, y):
        """Column and row of the 1250 m cell a point lies in."""
        return np.floor((x - self.gx) / CELL).astype(int), np.floor((y - self.gy) / CELL).astype(int)

    def grid_of(self, box, res):
        """A raster over a box: (rows, columns) and its transform in UTM metres."""
        from rasterio.transform import from_origin

        w, s, e, n = box
        return (round((n - s) / res), round((e - w) / res)), from_origin(w + self.origin[0], n + self.origin[1], res, res)


def grown(box, by):
    return box[0] - by, box[1] - by, box[2] + by, box[3] + by


# ---- running a step ----
def options(about, **more):
    p = argparse.ArgumentParser(description=about, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--city", help="id of the city, or the path of its city.json (default: the one set up last)")
    p.add_argument("--work", default=os.environ.get("CITY_WORK", REPO / ".work"), help="folder for downloads (default: .work)")
    p.add_argument("--out", help="folder for the finished files (default: data)")
    for k, v in more.items():
        p.add_argument("--" + k.replace("_", "-"), **v)
    return p


def city_of(a):
    if a.city and a.city.endswith(".json"):
        return City(a.city, a.out)
    if a.city:
        return City(Path(a.work) / a.city / "city.json", a.out)
    found = sorted(Path(a.work).glob("*/city.json"), key=lambda f: f.stat().st_mtime)
    if not found:
        sys.exit('No city yet. Begin with: python pipeline/init.py "Miami" --lat 25.77 --lon -80.19')
    return City(found[-1], a.out)


def alone(run, about):
    """Runs one step by itself: python pipeline/roads.py"""
    city = city_of(options(about).parse_args())
    city.out.mkdir(parents=True, exist_ok=True)
    run(city)


T0 = time.time()


def say(*what):
    print(f"[{time.time() - T0:5.0f} s]", *what, flush=True)


# ---- the network ----
# Proxies and certificates come from the usual variables: HTTPS_PROXY, SSL_CERT_FILE, CURL_CA_BUNDLE.
def get_json(url, data=None):
    q = urllib.request.Request(url, headers={"User-Agent": "city-pipeline"})
    if data is not None:
        q.data = json.dumps(data).encode()
        q.add_header("Content-Type", "application/json")
    for left in (2, 1, 0):
        try:
            with urllib.request.urlopen(q, timeout=40) as r:
                return json.load(r)
        except OSError:
            if not left:
                raise
            time.sleep(2)


def remote():
    """GDAL settings for reading parts of large files over HTTP."""
    import rasterio

    return rasterio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
        GDAL_HTTP_MULTIRANGE="YES",
        GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES",
        GDAL_HTTP_MAX_RETRY=4,
        GDAL_HTTP_RETRY_DELAY=2,
        GDAL_CACHEMAX=512,
    )


# ---- tables: see js/data.js ----
def png(data, path):
    """Bytes as an 8-bit grey PNG 4096 px wide."""
    w = 4096
    h = max(1, (len(data) + w - 1) // w)
    a = np.zeros(h * w, "u1")
    a[: len(data)] = np.frombuffer(data, "u1")
    raw = np.concatenate([np.zeros((h, 1), "u1"), a.reshape(h, w)], 1).tobytes()
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    head = struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0)
    d = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    Path(path).write_bytes(d)
    return len(d)


def table(arrays, path, **meta):
    """Named arrays in one file: header length, JSON header, data. Two-byte numbers are split into low and high bytes, which packs better."""
    names, parts, at = {}, [], 0
    for k, a in arrays.items():
        a = np.ascontiguousarray(a)
        d = a.tobytes()
        if a.dtype.itemsize == 2:
            d = np.frombuffer(d, "u1").reshape(-1, 2).T.tobytes()
        names[k] = [{"u2": "H", "i2": "h", "u1": "B", "f4": "f"}[a.dtype.str[1:]], at, int(a.size)]
        parts.append(d)
        at += len(d)
    j = json.dumps({"n": names, **meta}, separators=(",", ":")).encode()
    return png(struct.pack("<I", len(j)) + j + b"".join(parts), path)


def u2(v, scale=1):
    return np.clip(np.round(np.asarray(v, "f8") * scale), 0, 65535).astype("u2")


def u1(v, scale=1):
    return np.clip(np.round(np.asarray(v, "f8") * scale), 0, 255).astype("u1")


def dump(value, path):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
