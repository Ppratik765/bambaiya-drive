"""CLI entrypoint for ``python -m sb_pipeline.tiler``."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from sb_pipeline.tiler.baker import bake_world


def _find_repo_root() -> Path:
    return Path(__file__).resolve().parents[4]


def _resolve_input_path(path: Path, repo_root: Path) -> Path:
    if path.is_absolute():
        return path
    if path.exists():
        return path.resolve()
    alt = repo_root / path
    if alt.exists():
        return alt.resolve()
    return path.resolve()


def main(argv: list[str] | None = None) -> int:
    """Parse arguments and execute the tile baker."""
    repo_root = _find_repo_root()
    parser = argparse.ArgumentParser(description="Bake 256 m 3D world tiles for Bambaiya Drive.")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--data-dir", type=Path, default=repo_root / "data" / "processed")
    parser.add_argument("--out-dir", type=Path, default=repo_root / "web" / "public" / "world")
    parser.add_argument("--redact", type=Path, default=None)
    parser.add_argument("--scope", choices=("auto", "smoke", "full"), default="auto")
    parser.add_argument("--stats-json", type=Path, default=None)
    parser.add_argument("--cleanup-report", type=Path, default=None)
    parser.add_argument("--skip-cleanup", action="store_true")
    args = parser.parse_args(argv)

    city_path = _resolve_input_path(args.city, repo_root)
    data_dir = _resolve_input_path(args.data_dir, repo_root)
    redact_path = _resolve_input_path(args.redact, repo_root) if args.redact else None

    summary = bake_world(
        city_path=city_path,
        data_dir=data_dir,
        out_dir=args.out_dir.resolve(),
        redact_path=redact_path,
        contracts_dir=repo_root / "contracts",
        scope=args.scope,
        cleanup_report_path=args.cleanup_report.resolve() if args.cleanup_report else None,
        apply_cleanup=not args.skip_cleanup,
    )

    stats_payload = {
        "out_dir": str(summary.out_dir),
        "tile_count": summary.tile_count,
        "total_bytes": summary.total_bytes,
        "max_snap_residual_m": summary.max_snap_residual_m,
        "max_corridor_clearance_residual_m": summary.max_corridor_clearance_residual_m,
        "raw_dem_min_m": summary.raw_dem_min_m,
        "raw_dem_max_m": summary.raw_dem_max_m,
        "clamped_dem_min_m": summary.clamped_dem_min_m,
        "clamped_dem_max_m": summary.clamped_dem_max_m,
        "warnings": summary.warnings,
        "peak_ram_mb": summary.peak_ram_mb,
        "cleanup": summary.cleanup_report.to_dict() if summary.cleanup_report is not None else None,
    }
    if args.stats_json is not None:
        args.stats_json.parent.mkdir(parents=True, exist_ok=True)
        args.stats_json.write_text(json.dumps(stats_payload, indent=2) + "\n", encoding="utf-8")

    print(
        f"Baked {summary.tile_count} tiles -> {summary.out_dir} "
        f"({summary.total_bytes / (1024 * 1024):.2f} MB uncompressed, "
        f"max_snap_residual={summary.max_snap_residual_m:.4f} m, "
        f"max_corridor_poke={summary.max_corridor_clearance_residual_m:.4f} m, "
        f"DEM={summary.clamped_dem_min_m:.2f}..{summary.clamped_dem_max_m:.2f} m, "
        f"warnings={len(summary.warnings)}, peak_ram={summary.peak_ram_mb:.1f} MB)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
