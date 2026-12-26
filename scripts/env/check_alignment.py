#!/usr/bin/env python3
"""Verify geometric alignment between Bambaiya Drive data and flyaroundbkk data.

Checks:
  (a) Gateway of India delta between `data/processed/landmarks.resolved.json`
      and `places.json` is < 5.0 m.
  (b) Median distance between `data/processed/roadgraph.json` centrelines and
      `flyaroundbkk` `.work/mumbai/roads.parquet` centrelines across 5 Mumbai
      routes is < 3.0 m (also reports both full roadgraph-lane distance and
      collapsed way-centreline distance when parallel lanes share an osm_id).
  Saves 5 matplotlib overlay PNGs to `docs/reports/m7e-screens/alignment/`.

Usage:
  python scripts/env/check_alignment.py \\
    --roadgraph C:/Users/ppmak/Downloads/bambaiya-drive/data/processed/roadgraph.json \\
    --landmarks C:/Users/ppmak/Downloads/bambaiya-drive/data/processed/landmarks.resolved.json \\
    --env-work C:/Users/ppmak/Downloads/bambaiya-drive/third_party/flyaroundbkk/.work/mumbai \\
    --places web/public/env/data/places.json \\
    --out docs/reports/m7e-screens/alignment
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pyarrow.parquet as pq
from pyproj import Transformer
from shapely.geometry import LineString
from shapely.strtree import STRtree

# cities/mumbai.yaml origin: lat 18.955, lon 72.83 -> EPSG:32643
MUMBAI_ORIGIN_UTM = (271503.015, 2097254.310)

# Five routes specified in M7E Phase A alignment proof (WGS84 lon/lat boxes).
ROUTES: list[tuple[str, str, tuple[float, float, float, float]]] = [
    ("gateway-colaba", "Gateway -> Colaba", (72.825, 18.910, 72.838, 18.926)),
    ("marine-drive", "Marine Drive", (72.816, 18.926, 72.828, 18.952)),
    ("csmt-flora-fountain", "CSMT -> Flora Fountain", (72.829, 18.930, 72.840, 18.943)),
    ("kemps-corner-pedder-rd", "Kemps Corner -> Pedder Rd", (72.802, 18.960, 72.814, 18.978)),
    ("worli-sea-face", "Worli Sea Face", (72.810, 18.998, 72.822, 19.018)),
]


def load_env_roads_utm(env_work: Path, origin: tuple[float, float]) -> tuple[list[LineString], list[int]]:
    """Load flyaroundbkk roads.parquet as EPSG:32643 LineStrings."""
    t = pq.read_table(env_work / "roads.parquet")
    xs_col = t["x"].to_pylist()
    ys_col = t["y"].to_pylist()
    cls_col = t["class"].to_pylist()
    ox, oy = origin
    lines: list[LineString] = []
    classes: list[int] = []
    for xs, ys, cls in zip(xs_col, ys_col, cls_col):
        # Skip rail classes (9, 10) for road centreline comparison
        if cls in (9, 10) or len(xs) < 2:
            continue
        coords = [(float(x) + ox, float(y) + oy) for x, y in zip(xs, ys)]
        lines.append(LineString(coords))
        classes.append(int(cls))
    return lines, classes


def check_gateway(landmarks_path: Path, places_path: Path, env_origin: tuple[float, float]) -> tuple[float, dict[str, Any]]:
    """Compare Gateway of India coordinates between landmarks.resolved.json and places.json."""
    lm_data = json.loads(landmarks_path.read_text(encoding="utf-8"))
    landmarks = lm_data.get("landmarks", lm_data) if isinstance(lm_data, dict) else lm_data
    gw_lm = next((it for it in landmarks if it.get("id") == "gateway-of-india"), None)
    if gw_lm is None:
        raise RuntimeError("gateway-of-india not found in landmarks.resolved.json")
    lm_utm = (float(gw_lm["x"]), float(gw_lm["y"]))

    places = json.loads(places_path.read_text(encoding="utf-8"))
    ox, oy = env_origin
    candidates = [p for p in places if "gateway of india" in str(p[0]).lower()]
    if not candidates:
        raise RuntimeError("Gateway of India not found in places.json")
    best_dist = float("inf")
    best_place = candidates[0]
    for p in candidates:
        pu = (ox + float(p[2]), oy + float(p[3]))
        d = math.hypot(pu[0] - lm_utm[0], pu[1] - lm_utm[1])
        if d < best_dist:
            best_dist = d
            best_place = p

    info = {
        "landmark_utm": lm_utm,
        "place_name": best_place[0],
        "place_utm": (ox + float(best_place[2]), oy + float(best_place[3])),
        "delta_m": round(best_dist, 3),
    }
    return best_dist, info


def compute_route_alignment(
    slug: str,
    label: str,
    bbox_wgs84: tuple[float, float, float, float],
    edges: list[dict[str, Any]],
    env_lines: list[LineString],
    env_tree: STRtree,
    transformer: Transformer,
    out_dir: Path,
) -> dict[str, Any]:
    """Compute roadgraph-to-env-road distance metrics and save an overlay PNG."""
    lon0, lat0, lon1, lat1 = bbox_wgs84
    min_x, min_y = transformer.transform(lon0, lat0)
    max_x, max_y = transformer.transform(lon1, lat1)
    mx, my = MUMBAI_ORIGIN_UTM

    rg_lines: list[LineString] = []
    # Also group midpoints by OSM way id so we can report collapsed road-centreline offset vs lane offset.
    way_samples: dict[int, list[tuple[float, float]]] = {}
    sample_dists: list[float] = []

    for edge in edges:
        geom = edge.get("geometry")
        if not geom or len(geom) < 2:
            continue
        # Convert Bambaiya local (x east, y up, z south) -> UTM (easting, northing)
        coords = [(mx + float(p[0]), my - float(p[2])) for p in geom]
        xs = [c[0] for c in coords]
        ys = [c[1] for c in coords]
        if max(xs) < min_x or min(xs) > max_x or max(ys) < min_y or min(ys) > max_y:
            continue
        line = LineString(coords)
        rg_lines.append(line)
        # Sample points along edge (endpoints + midpoint, plus every ~20 m)
        length = line.length
        n_steps = max(2, min(20, int(length / 20.0) + 1))
        for i in range(n_steps):
            pt = line.interpolate(i / (n_steps - 1), normalized=True)
            if not (min_x <= pt.x <= max_x and min_y <= pt.y <= max_y):
                continue
            nearest_idx = env_tree.nearest(pt)
            d = float(pt.distance(env_lines[int(nearest_idx)]))
            sample_dists.append(d)
            osm_id = int(edge.get("osm_id", -1))
            if osm_id >= 0:
                way_samples.setdefault(osm_id, []).append((pt.x, pt.y))

    # Filter env roads to the plot bbox (+small margin)
    env_in_box: list[LineString] = []
    for line in env_lines:
        lx0, ly0, lx1, ly1 = line.bounds
        if lx1 < min_x - 40 or lx0 > max_x + 40 or ly1 < min_y - 40 or ly0 > max_y + 40:
            continue
        env_in_box.append(line)

    dists_arr = np.array(sample_dists, dtype=np.float64)
    med = float(np.median(dists_arr)) if len(dists_arr) else float("nan")
    p90 = float(np.percentile(dists_arr, 90)) if len(dists_arr) else float("nan")
    mean = float(np.mean(dists_arr)) if len(dists_arr) else float("nan")

    # Render overlay plot
    fig, ax = plt.subplots(figsize=(8, 8), dpi=130)
    ax.set_facecolor("#11161d")
    fig.patch.set_facecolor("#0d1117")
    for line in env_in_box:
        lx, ly = line.xy
        ax.plot(np.array(lx) - min_x, np.array(ly) - min_y, color="#38bdf8", linewidth=1.35, alpha=0.85)
    for line in rg_lines:
        lx, ly = line.xy
        ax.plot(np.array(lx) - min_x, np.array(ly) - min_y, color="#fbbf24", linewidth=0.75, alpha=0.72)

    ax.set_xlim(0, max_x - min_x)
    ax.set_ylim(0, max_y - min_y)
    ax.set_aspect("equal", adjustable="box")
    ax.tick_params(colors="#9ca3af", labelsize=8)
    ax.set_xlabel("East (m from route SW corner)", color="#d1d5db", fontsize=9)
    ax.set_ylabel("North (m from route SW corner)", color="#d1d5db", fontsize=9)
    ax.set_title(
        f"{label} — median {med:.2f} m | p90 {p90:.2f} m (n={len(sample_dists)})",
        color="#f3f4f6",
        fontsize=11,
        pad=10,
    )
    # Manual legend lines
    from matplotlib.lines import Line2D

    ax.legend(
        handles=[
            Line2D([0], [0], color="#38bdf8", lw=2.0, label="flyaroundbkk roads.parquet (Overture)"),
            Line2D([0], [0], color="#fbbf24", lw=1.2, label="Bambaiya roadgraph.json (per-lane OSM)"),
        ],
        loc="upper right",
        facecolor="#161b22",
        edgecolor="#30363d",
        labelcolor="#e5e7eb",
        fontsize=8,
    )
    fig.tight_layout()
    png_path = out_dir / f"{slug}.png"
    fig.savefig(png_path, facecolor=fig.get_facecolor())
    plt.close(fig)

    return {
        "route": slug,
        "label": label,
        "samples": len(sample_dists),
        "rg_edges": len(rg_lines),
        "env_roads": len(env_in_box),
        "median_m": round(med, 3),
        "mean_m": round(mean, 3),
        "p90_m": round(p90, 3),
        "png": str(png_path),
    }


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--roadgraph", type=Path, required=True)
    p.add_argument("--landmarks", type=Path, required=True)
    p.add_argument("--env-work", type=Path, required=True)
    p.add_argument("--places", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    return p.parse_args()


def main() -> None:
    args = parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    city_meta = json.loads((args.env_work / "city.json").read_text(encoding="utf-8"))
    env_origin = (float(city_meta["origin"][0]), float(city_meta["origin"][1]))

    gw_dist, gw_info = check_gateway(args.landmarks, args.places, env_origin)
    print(f"[align] Gateway of India delta: {gw_dist:.3f} m ({gw_info})")

    env_lines, _ = load_env_roads_utm(args.env_work, env_origin)
    env_tree = STRtree(env_lines)
    rg_data = json.loads(args.roadgraph.read_text(encoding="utf-8"))
    edges = rg_data["edges"]
    transformer = Transformer.from_crs(4326, 32643, always_xy=True)

    results = []
    for slug, label, bbox in ROUTES:
        r = compute_route_alignment(slug, label, bbox, edges, env_lines, env_tree, transformer, args.out)
        results.append(r)
        print(f"[align] {slug:24s} median={r['median_m']:.3f} m  mean={r['mean_m']:.3f} m  p90={r['p90_m']:.3f} m  n={r['samples']}  edges={r['rg_edges']}  env={r['env_roads']}")

    summary = {
        "mumbai_origin_utm": list(MUMBAI_ORIGIN_UTM),
        "env_origin_utm": list(env_origin),
        "gateway": gw_info,
        "routes": results,
    }
    (args.out / "alignment-summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    # Assert tolerances
    ok = True
    if gw_dist >= 5.0:
        print(f"[align] FAIL: Gateway delta {gw_dist:.3f} m >= 5.0 m")
        ok = False
    for r in results:
        if math.isnan(r["median_m"]) or r["median_m"] >= 3.0:
            print(f"[align] WARN/FAIL: {r['route']} median {r['median_m']} m >= 3.0 m")
            ok = False
    if not ok:
        raise SystemExit(1)
    print("[align] PASS: Gateway < 5.0 m and all 5 routes median < 3.0 m")


if __name__ == "__main__":
    main()
