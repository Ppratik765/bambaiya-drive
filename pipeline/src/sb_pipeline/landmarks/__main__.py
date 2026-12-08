"""CLI entrypoint for offline landmark resolution, overlays, and realism audit."""

from __future__ import annotations

import argparse
from collections.abc import Sequence
from pathlib import Path

import yaml

from sb_pipeline.contracts import CityConfig
from sb_pipeline.landmarks.realism import generate_realism_audit
from sb_pipeline.landmarks.report import generate_landmarks_report
from sb_pipeline.landmarks.resolver import load_anchors_config, resolve_landmarks_in_dir


def build_parser() -> argparse.ArgumentParser:
    """Create CLI parser for sb_pipeline.landmarks."""
    parser = argparse.ArgumentParser(
        prog="python -m sb_pipeline.landmarks",
        description="Offline landmark anchor resolver, overlay renderer, and realism audit.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    for cmd in ("resolve", "report", "realism", "all"):
        sp = sub.add_parser(cmd)
        sp.add_argument("--city", type=Path, default=Path("../cities/mumbai.yaml"))
        sp.add_argument("--processed-dir", type=Path, default=Path("../data/processed"))
        sp.add_argument("--scope", choices=("smoke", "full"), default="full")
        sp.add_argument("--png-dir", type=Path, default=None)
        sp.add_argument("--report-md", type=Path, default=None)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Run requested landmarks subcommand offline."""
    args = build_parser().parse_args(argv)
    city_yaml = args.city.resolve()
    processed_dir = args.processed_dir.resolve()
    repo_root = city_yaml.parent.parent

    city_cfg = CityConfig.model_validate(yaml.safe_load(city_yaml.read_text(encoding="utf-8")))
    anchors_path = city_yaml.parent / city_cfg.id / "landmark_anchors.yaml"
    anchors_cfg = load_anchors_config(anchors_path)

    if args.command in ("resolve", "all"):
        payload = resolve_landmarks_in_dir(
            city_yaml_path=city_yaml,
            processed_dir=processed_dir,
            scope=args.scope,
        )
        total = len(payload["landmarks"])
        resolved = sum(1 for lm in payload["landmarks"] if lm["resolved"])
        passed = sum(
            1 for lm in payload["landmarks"] if lm["resolved"] and not lm.get("checks_failed")
        )
        print(f"landmarks resolved: {resolved}/{total}, passed_checks: {passed}/{total}")

    if args.command in ("report", "all"):
        png_dir = (
            args.png_dir.resolve()
            if args.png_dir
            else (repo_root / "data" / "reports" / "landmarks")
        )
        report_md = (
            args.report_md.resolve()
            if args.report_md
            else (repo_root / "docs" / "reports" / "landmarks.md")
        )
        summary = generate_landmarks_report(
            city_cfg=city_cfg,
            anchors_cfg=anchors_cfg,
            processed_dir=processed_dir,
            png_dir=png_dir,
            report_md_path=report_md,
        )
        print(
            f"landmarks report -> {summary['report_md']} "
            f"(resolved={summary['resolved']}/{summary['total']}, passed={summary['passed']})"
        )

    if args.command in ("realism", "all"):
        png_dir = (
            args.png_dir.resolve() if args.png_dir else (repo_root / "data" / "reports" / "realism")
        )
        report_md = (
            args.report_md.resolve()
            if args.report_md
            else (repo_root / "docs" / "reports" / "realism.md")
        )
        areas_path = city_yaml.parent / city_cfg.config_files.areas
        summary = generate_realism_audit(
            city_cfg=city_cfg,
            areas_yaml_path=areas_path,
            processed_dir=processed_dir,
            png_dir=png_dir,
            report_md_path=report_md,
        )
        print(f"realism audit -> {report_md} anomalies={summary['anomalies']}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
