"""Tests for schema, CRS, geometry, bounds, and multi-directory validation."""

from __future__ import annotations

import shutil
from pathlib import Path

import geopandas as gpd
import pytest
from shapely.geometry import Polygon

from sb_pipeline.validate.runner import main as validate_cli_main
from sb_pipeline.validate.runner import run_validation

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURES_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "validate"


def _copy_fixture(dst: Path) -> Path:
    shutil.copytree(FIXTURES_DIR, dst, dirs_exist_ok=True)
    return dst


def test_committed_smoke_fixture_passes_and_writes_html_report(tmp_path: Path) -> None:
    report_path = tmp_path / "m1-smoke.html"
    report = run_validation(
        mode="smoke",
        data_dirs=[FIXTURES_DIR],
        report_path=report_path,
        render_plots=True,
    )
    assert report.overall_status == "pass", f"Errors: {report.errors}; Warnings: {report.warnings}"
    assert len(report.layers) == 14
    assert all(layer.exists for layer in report.layers)
    assert all(layer.crs_ok for layer in report.layers)
    assert report_path.is_file()

    html_text = report_path.read_text(encoding="utf-8")
    assert "Colaba / Fort" in html_text
    assert "Marine Drive to Nariman Point" in html_text
    assert "Worli / Lower Parel" in html_text
    assert "data:image/png;base64," in html_text
    assert len(report.plots) == 5


def test_multi_data_dir_cli_combines_split_outputs(tmp_path: Path) -> None:
    dir_a = tmp_path / "buildings"
    dir_b = tmp_path / "roads"
    dir_c = tmp_path / "env"
    for d in (dir_a, dir_b, dir_c):
        d.mkdir()

    for name in (
        "buildings.parquet",
        "building_parts.parquet",
        "places.parquet",
        "landmarks.resolved.json",
    ):
        shutil.copy2(FIXTURES_DIR / name, dir_a / name)
    for name in ("roads.parquet", "rail.parquet", "roadgraph.json", "lamps.parquet"):
        shutil.copy2(FIXTURES_DIR / name, dir_b / name)
    for name in (
        "water.parquet",
        "land.parquet",
        "trees.parquet",
        "terrain.tif",
        "macrocolor.tif",
        "canopy.tif",
    ):
        shutil.copy2(FIXTURES_DIR / name, dir_c / name)

    out_html = tmp_path / "combined.html"
    exit_code = validate_cli_main(
        [
            "--mode",
            "smoke",
            "--data-dir",
            str(dir_a),
            "--data-dir",
            str(dir_b),
            "--data-dir",
            str(dir_c),
            "--output",
            str(out_html),
            "--no-plots",
        ]
    )
    assert exit_code == 0
    assert out_html.is_file()


def test_invalid_enum_and_schema_error_fails_with_offending_id(tmp_path: Path) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    gdf = gpd.read_parquet(data_dir / "buildings.parquet")
    gdf.loc[gdf["id"] == "b-colaba-1", "archetype"] = "spaceship"
    gdf.to_parquet(data_dir / "buildings.parquet")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    b_res = next(layer for layer in report.layers if layer.name == "buildings")
    assert b_res.schema_errors >= 1
    assert "b-colaba-1" in b_res.offending_ids


def test_wrong_crs_fails_validation(tmp_path: Path) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    gdf = gpd.read_parquet(data_dir / "roads.parquet").to_crs("EPSG:4326")
    gdf.to_parquet(data_dir / "roads.parquet")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    r_res = next(layer for layer in report.layers if layer.name == "roads")
    assert not r_res.crs_ok
    assert r_res.status == "fail"


def test_invalid_geometry_and_out_of_bbox_fail(tmp_path: Path) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    gdf = gpd.read_parquet(data_dir / "buildings.parquet")
    row0 = gdf.iloc[0]
    cx, cy = row0.geometry.centroid.x, row0.geometry.centroid.y
    # Bowtie self-intersecting polygon (invalid geometry)
    bowtie = Polygon([(cx - 5, cy - 5), (cx + 5, cy + 5), (cx + 5, cy - 5), (cx - 5, cy + 5)])
    gdf.loc[gdf["id"] == "b-colaba-1", "geometry"] = bowtie
    # Move b-colaba-2 5 km outside smoke_bbox
    far_poly = Polygon(
        [(cx + 5000, cy), (cx + 5020, cy), (cx + 5020, cy + 20), (cx + 5000, cy + 20)]
    )
    gdf.loc[gdf["id"] == "b-colaba-2", "geometry"] = far_poly
    gdf.to_parquet(data_dir / "buildings.parquet")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    b_res = next(layer for layer in report.layers if layer.name == "buildings")
    assert b_res.invalid_geometries >= 1
    assert b_res.out_of_bbox_count >= 1
    assert "b-colaba-1" in b_res.offending_ids
    assert "b-colaba-2" in b_res.offending_ids


@pytest.mark.parametrize("bad_area", [2.0])
def test_building_sliver_under_3m2_fails(tmp_path: Path, bad_area: float) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    gdf = gpd.read_parquet(data_dir / "buildings.parquet")
    cx, cy = gdf.iloc[2].geometry.centroid.x, gdf.iloc[2].geometry.centroid.y
    side = bad_area**0.5
    gdf.loc[gdf["id"] == "b-colaba-1", "geometry"] = Polygon(
        [(cx, cy), (cx + side, cy), (cx + side, cy + side), (cx, cy + side)]
    )
    gdf.loc[gdf["id"] == "b-colaba-1", "footprint_area_m2"] = bad_area
    gdf.to_parquet(data_dir / "buildings.parquet")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    assert any("sliver" in err.lower() for err in report.errors)
