"""CLI entrypoint for ``python -m sb_pipeline.roads``."""

from __future__ import annotations

import argparse
from pathlib import Path

from sb_pipeline.roads import run_roads_pipeline


def main(argv: list[str] | None = None) -> int:
    """Run the roads extraction pipeline from command-line flags."""
    parser = argparse.ArgumentParser(description="Extract OSM roads, rail, graph, and lamps.")
    parser.add_argument(
        "--city",
        default="cities/mumbai.yaml",
        help="Path to city YAML config (resolved from CWD or repo root).",
    )
    parser.add_argument(
        "--smoke",
        action="store_true",
        help="Use smoke_bbox and write to data/processed/smoke/.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="Override output directory.",
    )
    parser.add_argument(
        "--pbf",
        type=Path,
        default=None,
        help="Override input .osm.pbf path instead of fetching/clipping Geofabrik.",
    )
    args = parser.parse_args(argv)

    summary = run_roads_pipeline(
        args.city,
        smoke=args.smoke,
        out_dir=args.out_dir,
        pbf_path=args.pbf,
    )
    print(
        f"roads={summary.roads_count} rail={summary.rail_count} "
        f"nodes={summary.graph_nodes} edges={summary.graph_edges} "
        f"signals={summary.signals} crossings={summary.crossings} "
        f"restrictions={summary.turn_restrictions} lamps={summary.lamps_count} "
        f"wcc={summary.largest_component_share:.4f} scc={summary.largest_scc_share:.4f} "
        f"out={summary.out_dir}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
