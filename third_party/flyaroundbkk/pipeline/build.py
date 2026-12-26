#!/usr/bin/env python3
"""Builds the city that init.py has set up: runs every step whose result is missing, then packs the files for the engine.

python pipeline/build.py                      the whole city, into data/
python pipeline/build.py --out /tmp/data      somewhere else
python pipeline/build.py --photos             with sharp photographs, where there are any (see photos.py)
python pipeline/build.py --from buildings     buildings and all that comes after it once more

Steps: fetch, water, satellite, heights, buildings, roads, trees, places, photos, export
"""

import json
import re
import sys

import buildings
import export
import fetch
import heights
import photos
import places
import roads
import satellite
import trees
import water
from common import city_of, options, say

# step, what it leaves in the work folder, what it leaves among the finished files
STEPS = [
    (fetch, [f"{kind}.parquet" for _, kind in fetch.THEMES], []),
    (water, ["water.wkb", "wet.json"], ["water.png", "watercut.png", "river.json"]),
    (satellite, ["satellite.npz"], ["g0.webp", "g0s.webp", "g1.webp", "g1s.webp"]),
    (heights, ["measured.npy"], []),
    (buildings, ["shapes.parquet"], []),
    (roads, ["roads.parquet"], []),
    (trees, ["trees.npy"], []),
    (places, [], ["places.json"]),
    (photos, ["photos.json"], []),
    (export, [], ["index.json"]),
]
NAMES = [m.__name__ for m, _, _ in STEPS]
# everything that belongs to one city, whoever made it; the leaves (trees2.webp) stay
OURS = re.compile(r"(t\d+_\d+|sky|major|water|watercut)\.png|(g[01]s?|[opqs]\d+_\d+)\.webp|(index|places|river|temples|hero|hero-ground)\.json")


def clear(city, replace):
    """Files of different cities must not mix in one folder."""
    old = city.out / "index.json"
    if not old.exists() or json.loads(old.read_text()).get("city") == city.id:
        return
    if not replace:
        name = json.loads(old.read_text()).get("city", "another city")
        sys.exit(f"{city.out} holds {name}. Add --replace to delete it there, or give another folder with --out.")
    gone = [f for f in city.out.iterdir() if OURS.fullmatch(f.name)]
    for f in gone:
        f.unlink()
    say(f"removed {len(gone)} files of the city before from {city.out}")


def main():
    a = options(
        __doc__,
        photos=dict(action="store_true", help="add sharp photographs from Maxar Open Data (CC BY-NC 4.0: not for commercial use)"),
        replace=dict(action="store_true", help="delete the files of another city from the output folder"),
        **{"from": dict(choices=NAMES, metavar="STEP", help="run this step and the ones after it again")},
    ).parse_args()
    city = city_of(a)
    city.out.mkdir(parents=True, exist_ok=True)
    clear(city, a.replace)
    first = NAMES.index(vars(a)["from"]) if vars(a)["from"] else len(NAMES)
    say(f"{city.name}: {city.nx * 5} x {city.ny * 5} km. Work in {city.work}, result in {city.out}")
    fresh = False  # something changed, so the packing has to be done again
    for i, (step, work, out) in enumerate(STEPS):
        name = step.__name__
        if step is photos and not a.photos:
            continue
        files = [city.work / f for f in work] + [city.out / f for f in out]
        again = i >= first or (step is export and fresh)
        if all(f.exists() for f in files) and not again:
            say(f"{name}: done before")
            continue
        if again:
            for f in files:
                f.unlink(missing_ok=True)
        say(f"{name} ...")
        step.run(city)
        fresh = True
    size = sum(f.stat().st_size for f in city.out.iterdir() if f.is_file())
    say(f"Finished: {len(list(city.out.iterdir()))} files, {size / 1e6:.0f} MB in {city.out}")


if __name__ == "__main__":
    main()
