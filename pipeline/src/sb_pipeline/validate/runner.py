"""Orchestrator and CLI for M1 pipeline validation."""

from __future__ import annotations

import argparse
import sys
from collections.abc import Callable, Sequence
from pathlib import Path
from typing import Literal

from sb_pipeline.validate.alignment import check_landmark_alignment
from sb_pipeline.validate.config import REPO_ROOT, load_validation_context
from sb_pipeline.validate.determinism import run_determinism_check
from sb_pipeline.validate.models import CheckStatus, ValidationReport
from sb_pipeline.validate.report import generate_overlay_plots, write_html_report
from sb_pipeline.validate.sanity import run_sanity_checks
from sb_pipeline.validate.schema_checks import validate_all_layers


def run_validation(
    mode: Literal["smoke", "full"] = "smoke",
    data_dirs: list[Path] | None = None,
    report_path: Path | None = None,
    city_config_path: Path | None = None,
    margin_m: float = 600.0,
    allow_missing: bool = False,
    determinism_runner: Callable[[Path], None] | str | None = None,
    determinism_cwd: Path | None = None,
    render_plots: bool = True,
    repo_root: Path = REPO_ROOT,
) -> ValidationReport:
    """Run all M1 schema, geometry, alignment, sanity, determinism, and report checks."""
    ctx = load_validation_context(
        mode=mode,
        data_dirs=data_dirs,
        report_path=report_path,
        city_config_path=city_config_path,
        margin_m=margin_m,
        allow_missing=allow_missing,
        repo_root=repo_root,
    )

    layers = validate_all_layers(ctx)
    alignment = check_landmark_alignment(ctx)
    sanity = run_sanity_checks(ctx)
    determinism = (
        run_determinism_check(determinism_runner, cwd=determinism_cwd or ctx.repo_root)
        if determinism_runner is not None
        else None
    )

    warnings: list[str] = []
    errors: list[str] = []

    for layer in layers:
        warnings.extend(layer.warnings)
        if layer.status == "fail":
            for msg in layer.messages:
                errors.append(f"[{layer.filename}] {msg}")
            if not layer.messages:
                errors.append(f"[{layer.filename}] validation failed")

    warnings.extend(alignment.warnings)
    errors.extend(alignment.errors)

    warnings.extend(sanity.warnings)
    errors.extend(sanity.errors)

    if determinism is not None and determinism.status == "fail":
        errors.append(f"[determinism] {determinism.message}")

    overall: CheckStatus = "pass"
    if errors:
        overall = "fail"
    elif warnings:
        overall = "warn"

    report = ValidationReport(
        mode=mode,
        city_id=ctx.city.id,
        crs=ctx.city.crs,
        data_dirs=ctx.data_dirs,
        report_path=ctx.report_path,
        overall_status=overall,
        layers=layers,
        alignment=alignment,
        sanity=sanity,
        determinism=determinism,
        warnings=warnings,
        errors=errors,
    )

    if render_plots:
        report.plots = generate_overlay_plots(ctx, report)

    write_html_report(ctx, report)
    return report


def build_parser() -> argparse.ArgumentParser:
    """Create CLI argument parser for sb_pipeline.validate."""
    parser = argparse.ArgumentParser(
        prog="python -m sb_pipeline.validate",
        description="Validate M1 processed outputs and generate HTML diagnostics report.",
    )
    parser.add_argument(
        "--mode",
        choices=("smoke", "full"),
        default="smoke",
        help="Validation mode: smoke (smoke_bbox) or full (v1 slice bbox).",
    )
    parser.add_argument(
        "--data-dir",
        action="append",
        dest="data_dirs",
        type=Path,
        default=None,
        help=(
            "Processed data directory to validate. Repeat --data-dir to combine "
            "outputs across multiple worktree smoke directories."
        ),
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Output HTML report path (default: data/reports/m1-smoke.html or m1.html).",
    )
    parser.add_argument(
        "--city-config",
        type=Path,
        default=None,
        help="Path to city YAML config (default: cities/mumbai.yaml).",
    )
    parser.add_argument(
        "--margin-m",
        type=float,
        default=600.0,
        help="Allowed bbox margin in metres for clipped vector/raster outputs.",
    )
    parser.add_argument(
        "--allow-missing",
        action="store_true",
        help="Mark missing output files as skipped instead of failing.",
    )
    parser.add_argument(
        "--determinism-cmd",
        type=str,
        default=None,
        help="Command template containing {out_dir} to run twice and compare SHA-256 hashes.",
    )
    parser.add_argument(
        "--no-plots",
        action="store_true",
        help="Skip matplotlib overlay generation (faster for unit/CI checks).",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entrypoint returning 0 on pass/warn and 1 on validation failure."""
    parser = build_parser()
    args = parser.parse_args(argv)

    data_dirs: list[Path] | None = None
    if args.data_dirs:
        expanded: list[Path] = []
        for entry in args.data_dirs:
            for part in str(entry).split(","):
                cleaned = part.strip()
                if cleaned:
                    expanded.append(Path(cleaned))
        data_dirs = expanded or None

    report = run_validation(
        mode=args.mode,
        data_dirs=data_dirs,
        report_path=args.output,
        city_config_path=args.city_config,
        margin_m=args.margin_m,
        allow_missing=args.allow_missing,
        determinism_runner=args.determinism_cmd,
        render_plots=not args.no_plots,
    )

    print(
        f"[validate] mode={report.mode} status={report.overall_status.upper()} "
        f"layers={len(report.layers)} warnings={len(report.warnings)} errors={len(report.errors)}"
    )
    print(f"[validate] report={report.report_path}")
    for w in report.warnings:
        print(f"  WARN: {w}")
    for err in report.errors:
        print(f"  FAIL: {err}", file=sys.stderr)

    return 0 if report.overall_status != "fail" else 1
