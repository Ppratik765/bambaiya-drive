#!/usr/bin/env python3
"""Names to search for (places.json): large and tall buildings, stations, parks and grounds, districts."""

import json

import numpy as np
import pyarrow.parquet as pq
import shapely

from common import alone, grown, say

MOST = 4000
STOPS = {"railway_station", "subway_station", "station", "halt", "railway_halt", "ferry_terminal", "pier"}


def names(n):
    """English and local name; the local one is empty when it is the same."""
    n = n or {}
    main, common = (n.get("primary") or "").strip(), dict(n.get("common") or {})
    latin = main if main.isascii() or all(ord(c) < 0x250 for c in main) else ""
    en = (common.get("en") or latin).strip()
    return en, main if main != en else ""


def rows(city, file):
    t = pq.read_table(city.work / f"{file}.parquet")
    keep = np.array([bool(n) for n in t["names"].to_pylist()], bool)
    t = t.filter(keep)
    g = shapely.transform(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), city.xy)
    # countries reach beyond what the map projection can show
    ok = np.isfinite(shapely.bounds(g)).all(1)
    t, g = t.filter(ok), g[ok]
    c = shapely.get_coordinates(shapely.centroid(g))
    kind = t["class" if file != "division_area" else "subtype"].to_pylist()
    return zip(map(names, t["names"].to_pylist()), kind, c[:, 0], c[:, 1], shapely.area(g), g)


def run(city):
    found = {}

    def put(name, x, y, far, kind, score):
        en, local = name
        shown = en or local
        w, s, e, n = grown(city.box, 500)
        if not 3 <= len(shown) <= 52 or not (w < x < e and s < y < n):
            return
        key = shown.lower()
        if key not in found or found[key][0] < score:
            found[key] = (score, [en, local, int(x), int(y), int(far), kind])

    high = pq.read_table(city.work / "shapes.parquet", columns=["x", "y", "h", "geometry"])
    outlines = shapely.from_wkb(high["geometry"].to_numpy(zero_copy_only=False))
    tree, H = shapely.STRtree(outlines), high["h"].to_numpy()
    for name, _, x, y, area, g in rows(city, "building"):
        on = tree.query(g, predicate="intersects")
        h = H[on].max() if len(on) else 4
        put(name, x, y, np.clip(max(h * 3.2, area**0.5 * 2.6), 160, 1100), "b", area**0.5 + h * 1.5)
    for name, kind, x, y, _, _ in rows(city, "infrastructure"):
        if kind in STOPS:
            en, local = name
            if en and kind != "pier" and "tation" not in en and "ermin" not in en:
                en += " station"
            put((en, local), x, y, 420, "s", 90 if kind == "pier" else 160)
    for name, kind, x, y, area, _ in rows(city, "land_use"):
        if kind not in ("residential", "military") and area > 4000:
            put(name, x, y, np.clip(area**0.5 * 2.2, 300, 2600), "p", area**0.5 * 0.55 + 20)
    for name, _, x, y, area, _ in rows(city, "division_area"):
        if 2e5 < area < 1.5e8:
            put(name, x, y, np.clip(area**0.5 * 0.9, 900, 5200), "d", area**0.5 * 0.12 + 120)
    best = [v for _, v in sorted(found.values(), key=lambda r: -r[0])[:MOST]]
    lines = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in best)
    (city.out / "places.json").write_text(f"[\n{lines}\n]" if best else "[]", encoding="utf-8")
    say(f"names: {len(best):,}, first of all {', '.join(r[0] or r[1] for r in best[:6])}")


if __name__ == "__main__":
    alone(run, __doc__)
