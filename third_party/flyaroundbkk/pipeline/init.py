#!/usr/bin/env python3
"""Sets up a city: writes .work/<id>/city.json for the pipeline and js/city.js for the engine.

python pipeline/init.py "Miami" --lat 25.77 --lon -80.19 --size 10
"""

import argparse
import json
import math
import re
import shutil
import time
import unicodedata
from pathlib import Path

from pyproj import Transformer

from common import CELL, FILE, REPO, WIDE

CREDITS = [
    "Buildings, roads, water and place names: Overture Maps Foundation, OpenStreetMap contributors (ODbL)",
    "Colours and the ground: contains modified Copernicus Sentinel-2 data",
    "Trees: canopy height by Meta and the World Resources Institute (CC BY 4.0)",
]


def slug(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "city"


def zone_of(lat, lon):
    """UTM zone, with the two exceptions in Norway and Svalbard."""
    z = int((lon + 180) // 6) % 60 + 1
    if 56 <= lat < 64 and 3 <= lon < 12:
        z = 32
    if lat >= 72 and 0 <= lon < 42:
        z = 31 + 2 * int((lon + 3) // 12)
    return z


def settings(a):
    zone, south = zone_of(a.lat, a.lon), a.lat < 0
    x, y = Transformer.from_crs(4326, (32700 if south else 32600) + zone, always_xy=True).transform(a.lon, a.lat)
    files = max(1, math.ceil(a.size * 1000 / FILE))
    half = files * FILE // 2
    side = 2 * (half + WIDE)
    near = half + 3 * CELL  # the sharper picture of the ground covers the map and a little more
    ox, oy = round(x / 500) * 500, round(y / 500) * 500
    city = {
        "id": a.id or slug(a.name),
        "name": a.name,
        "title": a.title or f"{a.name} in 3D",
        "utm": zone,
        "south": south,
        "origin": [ox, oy],
        "grid": {"x": -half, "y": -half, "nx": files, "ny": files},
        "start": {"lat": a.lat, "lon": a.lon, "at": [round(x - ox), round(y - oy)], "d": 2600, "yaw": 0.35, "pit": 0.34},
        "drive": a.drive,
        "ground": [[-side // 2, -side // 2, side, side], [-near, -near, 2 * near, 2 * near]],
        "extras": None,
        "credit": "© OpenStreetMap contributors, Overture, Copernicus, Meta/WRI",
        "credits": CREDITS,
    }
    if a.time_zone:
        city["timeZone"] = a.time_zone
    return city


def keep(path, new, folder):
    """Puts the settings that are there now aside if they are not simply the same city's old ones."""
    path = Path(path)
    if path.exists() and path.read_text(encoding="utf-8") != new:
        old = re.search(r"""["']?id["']?: *["']([\w-]+)""", path.read_text(encoding="utf-8"))
        to = Path(folder) / f"city.{old[1] if old else 'old'}.{time.strftime('%Y%m%d-%H%M%S')}.js"
        shutil.copy(path, to)
        print(f"Kept the old {path} as {to}")


def write_js(city, path, folder):
    """city.js holds plain JSON, so that other programs can read it as well."""
    lines = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in city.items())
    text = "// Written by pipeline/init.py; see pipeline/FORMAT.md.\nexport const CITY = {\n" + lines + ",\n};\n"
    keep(path, text, folder)
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(text, encoding="utf-8")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("name")
    p.add_argument("--lat", type=float, required=True, help="the middle of the map, where the flight begins")
    p.add_argument("--lon", type=float, required=True)
    p.add_argument("--size", type=float, default=10, help="width of the detailed map in km, rounded up to steps of 5 (default 10)")
    p.add_argument("--drive", choices=("left", "right"), default="right", help="side of the road")
    p.add_argument("--time-zone", help="for the Now button, e.g. America/New_York (default: from the longitude)")
    p.add_argument("--id", help="short name for folders (default: from the name)")
    p.add_argument("--title", help="title of the page")
    p.add_argument("--work", default=REPO / ".work", help="folder for downloads (default: .work)")
    p.add_argument("--js", default=REPO / "js" / "city.js", help="where to write the engine's settings (default: js/city.js)")
    a = p.parse_args()
    if not (-80 <= a.lat <= 84 and -180 <= a.lon <= 180):
        p.error("latitude must lie between -80 and 84, longitude between -180 and 180")
    city = settings(a)
    folder = Path(a.work) / city["id"]
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "city.json").write_text(json.dumps(city, indent=2, ensure_ascii=False), encoding="utf-8")
    write_js(city, a.js, a.work)
    km = city["grid"]["nx"] * FILE / 1000
    print(f"{city['name']}: {km:g} x {km:g} km, UTM zone {city['utm']}{'S' if city['south'] else 'N'}, origin {city['origin']}")
    print(f"Wrote {folder / 'city.json'} and {a.js}. Next: python pipeline/build.py")


if __name__ == "__main__":
    main()
