"""Unified CLI running all terrain and environment extraction steps."""

from __future__ import annotations

import argparse
from pathlib import Path

from sb_pipeline.environment.canopy_trees import build_canopy_and_trees
from sb_pipeline.environment.macrocolor import build_macrocolor
from sb_pipeline.environment.water_land import build_water_and_land
from sb_pipeline.terrain.config import DEFAULT_MARGIN_M, find_repo_root, load_city_config
from sb_pipeline.terrain.dem import build_dem


def run_all(
    city_path: Path,
    raw_dir: Path,
    out_dir: Path,
    *,
    smoke: bool = False,
    margin_m: float = DEFAULT_MARGIN_M,
) -> dict[str, Path]:
    """Run DEM, water/land, Sentinel-2 macrocolor, and canopy/trees in sequence."""
    city = load_city_config(city_path)
    out_dir.mkdir(parents=True, exist_ok=True)

    terrain_path = build_dem(
        city,
        out_dir=out_dir,
        raw_dir=raw_dir,
        smoke=smoke,
        margin_m=margin_m,
    )
    water_path, land_path = build_water_and_land(
        city,
        out_dir=out_dir,
        raw_dir=raw_dir,
        smoke=smoke,
        margin_m=margin_m,
    )
    macrocolor_path, s2_meta = build_macrocolor(
        city,
        out_dir=out_dir,
        raw_dir=raw_dir,
        smoke=smoke,
        margin_m=margin_m,
    )
    canopy_path, trees_path = build_canopy_and_trees(
        city,
        city_path=city_path,
        out_dir=out_dir,
        raw_dir=raw_dir,
        smoke=smoke,
        margin_m=margin_m,
    )
    print(f"Sentinel-2 scenes used ({'smoke' if smoke else 'full'}): {[m['id'] for m in s2_meta]}")
    return {
        "terrain": terrain_path,
        "water": water_path,
        "land": land_path,
        "macrocolor": macrocolor_path,
        "canopy": canopy_path,
        "trees": trees_path,
    }


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for terrain-env pipeline."""
    repo_root = find_repo_root()
    parser = argparse.ArgumentParser(description="Run Bambaiya Drive terrain-env pipeline")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--raw-dir", type=Path, default=repo_root / "data" / "raw")
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--margin-m", type=float, default=DEFAULT_MARGIN_M)
    args = parser.parse_args(argv)

    out_dir = args.out_dir or (repo_root / "data" / "processed" / ("smoke" if args.smoke else ""))
    outputs = run_all(
        city_path=args.city,
        raw_dir=args.raw_dir,
        out_dir=out_dir,
        smoke=args.smoke,
        margin_m=args.margin_m,
    )
    for name, path in outputs.items():
        print(f"  {name}: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
