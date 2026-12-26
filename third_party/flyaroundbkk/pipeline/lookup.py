#!/usr/bin/env python3
"""Finds buildings and bridges by name and prints them in the city's own metres, for landmarks and js/city.js (after fetch.py).

python pipeline/lookup.py "erasmus"            names that contain it
python pipeline/lookup.py --near 250 1100      whatever stands within 60 m of a point, metres east and north
"""

import numpy as np
import pyarrow.parquet as pq
import shapely

from common import city_of, options


def main():
    a = options(
        __doc__,
        near={"nargs": 2, "type": float, "metavar": ("EAST", "NORTH")},
        within={"type": float, "default": 60},
    )
    a.add_argument("name", nargs="?", default="")
    a = a.parse_args()
    if not a.name and not a.near:
        raise SystemExit("What are you looking for? A name, or --near EAST NORTH")
    city = city_of(a)
    names = {}  # of the buildings, for their parts
    for kind in ("building", "building_part", "infrastructure"):
        t = pq.read_table(city.work / f"{kind}.parquet")
        rows = t.select([c for c in ("id", "building_id", "names", "class", "height", "min_height", "num_floors") if c in t.column_names]).to_pylist()
        geo = shapely.transform(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), city.xy)
        for r in rows:
            r["name"] = (r.get("names") or {}).get("primary") or names.get(r.get("building_id"), "")
        if kind == "building":
            names = {r["id"]: r["name"] for r in rows if r["name"]}
        hit = np.array([a.name.lower() in r["name"].lower() for r in rows]) if a.name else np.ones(len(rows), bool)
        if a.near:
            hit &= shapely.distance(geo, shapely.Point(a.near)) < a.within
        for i in np.nonzero(hit)[0]:
            r, g = rows[i], geo[i]
            facts = [f"{k} {r[k]:g}" for k in ("height", "min_height", "num_floors") if r.get(k) is not None]
            x, y = shapely.get_coordinates(g.centroid)[0]
            print(f"{r['name'] or '(no name)'}: {kind.replace('_', ' ')}{', ' + r['class'] if r.get('class') else ''}; {', '.join(facts) or 'no height'}")
            print(f"  middle {x:.1f}, {y:.1f}; outline {np.round(shapely.get_coordinates(g), 1).tolist()}")


if __name__ == "__main__":
    main()
