"""Command-line entry point for the buildings/places extraction pipeline."""

from __future__ import annotations

import argparse
import logging
from pathlib import Path

from sb_pipeline.buildings.overture import DEFAULT_OVERTURE_RELEASE
from sb_pipeline.buildings.pipeline import run_buildings_pipeline


def build_parser() -> argparse.ArgumentParser:
    """Construct CLI argument parser."""
    parser = argparse.ArgumentParser(
        prog="sb_pipeline.buildings",
        description="Extract Overture buildings, building_parts, places, and landmarks.",
    )
    parser.add_argument(
        "--city",
        type=Path,
        default=Path("../cities/mumbai.yaml"),
        help="Path to cities/<city>.yaml (relative to cwd or absolute).",
    )
    parser.add_argument(
        "--scope",
        choices=("smoke", "full"),
        default="smoke",
        help="Bounding box scope from city config.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="Output directory (defaults to ../data/processed/smoke or ../data/processed).",
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=Path("../data/raw/overture"),
        help="Raw Overture cache directory.",
    )
    parser.add_argument(
        "--overture-release",
        type=str,
        default=DEFAULT_OVERTURE_RELEASE,
        help="Pinned Overture Maps release id.",
    )
    parser.add_argument(
        "--enable-google25d",
        action="store_true",
        help="Try Google Open Buildings 2.5D Temporal via Earth Engine (skips if unavailable).",
    )
    parser.add_argument(
        "--force-fetch",
        action="store_true",
        help="Bypass cached raw Overture extracts and re-query DuckDB.",
    )
    parser.add_argument(
        "--memory-limit",
        type=str,
        default="2GB",
        help="DuckDB memory_limit setting.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """CLI entry point."""
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    parser = build_parser()
    args = parser.parse_args(argv)

    out_dir = args.out_dir
    if out_dir is None:
        out_dir = (
            Path("../data/processed/smoke") if args.scope == "smoke" else Path("../data/processed")
        )

    summary = run_buildings_pipeline(
        city_yaml_path=args.city.resolve(),
        scope=args.scope,
        out_dir=out_dir.resolve(),
        raw_dir=args.raw_dir.resolve(),
        release=args.overture_release,
        enable_google25d=args.enable_google25d,
        force_fetch=args.force_fetch,
        memory_limit=args.memory_limit,
    )
    print(
        f"buildings ({summary.scope}) -> {summary.out_dir}: "
        f"buildings={summary.buildings_count}, parts={summary.building_parts_count}, "
        f"places={summary.places_count}, landmarks_resolved={summary.landmarks_resolved_count}, "
        f"landmarks_linked={summary.landmarks_linked_count}"
    )
    print(f"height_source={summary.height_source_counts}")
    print(f"archetype={summary.archetype_counts}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
