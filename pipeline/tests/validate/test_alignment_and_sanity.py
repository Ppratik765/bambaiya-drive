"""Tests for landmark alignment, domain sanity checks, and determinism."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import geopandas as gpd
import numpy as np
import rasterio
from rasterio.transform import from_bounds
from shapely.geometry import Point, Polygon

from sb_pipeline.geo import latlon_to_utm
from sb_pipeline.validate.determinism import run_determinism_check
from sb_pipeline.validate.runner import run_validation

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURES_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "validate"


def _copy_fixture(dst: Path) -> Path:
    shutil.copytree(FIXTURES_DIR, dst, dirs_exist_ok=True)
    return dst


def _build_full_landmark_dataset(
    dst: Path, csmt_name: str = "Chhatrapati Shivaji Maharaj Terminus"
) -> Path:
    """Extend smoke fixture into a minimal full-bbox dataset with all 4 required landmarks."""
    _copy_fixture(dst)
    crs = "EPSG:32643"
    bldgs = gpd.read_parquet(dst / "buildings.parquet")
    places = gpd.read_parquet(dst / "places.parquet")

    coords = {
        "csmt": (18.9398, 72.8355, csmt_name),
        "wankhede-stadium": (18.9389, 72.8258, "Wankhede Stadium"),
        "haji-ali-dargah": (18.9827, 72.8090, "Haji Ali Dargah"),
    }

    extra_b = []
    extra_p = []
    lm_entries = json.loads((dst / "landmarks.resolved.json").read_text("utf-8"))["landmarks"]

    for i, (lid, (lat, lon, name)) in enumerate(coords.items()):
        x, y = latlon_to_utm(lat, lon, crs)
        poly = Polygon([(x - 20, y - 20), (x + 20, y - 20), (x + 20, y + 20), (x - 20, y + 20)])
        extra_b.append(
            {
                "id": f"b-{lid}",
                "height_m": 25.0,
                "height_source": "osm",
                "levels": 5,
                "min_height_m": 0.0,
                "class": "civic",
                "subtype": "landmark",
                "archetype": "heritage_landmark",
                "roof": "dome",
                "is_landmark_id": lid,
                "name": name,
                "seed": 500 + i,
                "is_part": False,
                "footprint_area_m2": float(poly.area),
                "geometry": poly,
            }
        )
        extra_p.append(
            {
                "id": f"p-{lid}",
                "name": name,
                "name_hi": None,
                "name_mr": None,
                "category": "landmark",
                "confidence": 0.95,
                "x": x,
                "y": y,
                "building_id": f"b-{lid}",
                "source": "osm",
                "geometry": Point(x, y),
            }
        )
        lm_entries.append({"id": lid, "name": name, "x": x, "y": y, "building_id": f"b-{lid}"})

    gpd.GeoDataFrame([*bldgs.to_dict("records"), *extra_b], crs=crs).to_parquet(
        dst / "buildings.parquet"
    )
    gpd.GeoDataFrame([*places.to_dict("records"), *extra_p], crs=crs).to_parquet(
        dst / "places.parquet"
    )
    (dst / "landmarks.resolved.json").write_text(
        json.dumps({"city_id": "mumbai", "landmarks": lm_entries}, indent=2),
        encoding="utf-8",
    )

    # Expand water sea polygon so sea share is ~25% of full bbox
    sw_e, sw_n = latlon_to_utm(18.89, 72.80, crs)
    ne_e, ne_n = latlon_to_utm(19.02, 72.86, crs)
    sea_x1 = sw_e + 0.25 * (ne_e - sw_e)
    sea_poly = Polygon([(sw_e, sw_n), (sea_x1, sw_n), (sea_x1, ne_n), (sw_e, ne_n)])
    gpd.GeoDataFrame(
        [
            {
                "id": "w-sea-full",
                "water_type": "sea",
                "name": "Arabian Sea",
                "source": "osm",
                "is_tidal": True,
                "area_m2": float(sea_poly.area),
                "geometry": sea_poly,
            }
        ],
        crs=crs,
    ).to_parquet(dst / "water.parquet")
    return dst


def test_full_alignment_passes_and_warns_on_osm_name_variation(tmp_path: Path) -> None:
    data_dir = _build_full_landmark_dataset(
        tmp_path / "full", csmt_name="Chhatrapati Shivaji Terminus"
    )
    report = run_validation(
        mode="full",
        data_dirs=[data_dir],
        report_path=tmp_path / "m1.html",
        render_plots=False,
    )
    assert report.alignment is not None
    assert report.alignment.required_checked == 4
    assert report.alignment.required_passed == 4
    assert report.alignment.status in ("pass", "warn")
    assert any("csmt" in w and "varies" in w for w in report.alignment.warnings)


def test_alignment_fails_when_landmark_distance_exceeds_150m(tmp_path: Path) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    lm_path = data_dir / "landmarks.resolved.json"
    lm_data = json.loads(lm_path.read_text("utf-8"))
    for item in lm_data["landmarks"]:
        if item["id"] == "gateway-of-india":
            item["x"] += 220.0
    lm_path.write_text(json.dumps(lm_data, indent=2), encoding="utf-8")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    assert report.alignment is not None
    assert report.alignment.status == "fail"
    assert any("gateway-of-india" in err for err in report.alignment.errors)


def test_roadgraph_connectivity_and_left_hand_traffic_checks(tmp_path: Path) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    rg_path = data_dir / "roadgraph.json"
    rg = json.loads(rg_path.read_text("utf-8"))
    # Add an isolated long disconnected island > 10% of drivable length
    n0 = rg["nodes"][0]
    rg["nodes"].append(
        {
            "id": "n-iso-1",
            "x": n0["x"] + 20,
            "y": 2.0,
            "z": n0["z"] + 20,
            "is_junction": False,
            "signal_id": None,
        }
    )
    rg["nodes"].append(
        {
            "id": "n-iso-2",
            "x": n0["x"] + 220,
            "y": 2.0,
            "z": n0["z"] + 20,
            "is_junction": False,
            "signal_id": None,
        }
    )
    rg["edges"].append(
        {
            "id": "e-iso",
            "osm_id": 9999,
            "from_node": "n-iso-1",
            "to_node": "n-iso-2",
            "geometry": [[n0["x"] + 20, 2.0, n0["z"] + 20], [n0["x"] + 220, 2.0, n0["z"] + 20]],
            "length_m": 200.0,
            "lanes": 2,
            "lane_index": 0,
            "speed_kph": 40.0,
            "side": "left",
            "highway": "residential",
            "oneway": False,
            "layer": 0,
            "bridge": False,
            "tunnel": False,
            "width_m": 7.0,
        }
    )
    rg_path.write_text(json.dumps(rg), encoding="utf-8")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    assert any("connectivity" in err.lower() for err in report.errors)


def test_trees_inside_buildings_and_implausible_dem_fail(tmp_path: Path) -> None:
    data_dir = _copy_fixture(tmp_path / "data")
    bldgs = gpd.read_parquet(data_dir / "buildings.parquet")
    b_cent = bldgs.iloc[1].geometry.centroid

    trees = gpd.read_parquet(data_dir / "trees.parquet")
    # Put all trees inside Taj Mahal Palace building footprint
    trees["x"] = b_cent.x
    trees["y"] = b_cent.y
    trees["geometry"] = [Point(b_cent.x, b_cent.y)] * len(trees)
    trees.to_parquet(data_dir / "trees.parquet")

    # Make DEM implausibly high (> 100 m)
    with rasterio.open(data_dir / "terrain.tif") as src:
        profile = src.profile
        bounds = src.bounds
    arr = np.full((64, 64), 250.0, dtype=np.float32)
    profile["transform"] = from_bounds(*bounds, 64, 64)
    with rasterio.open(data_dir / "terrain.tif", "w", **profile) as dst:
        dst.write(arr, 1)

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "fail"
    assert report.sanity is not None
    assert len(report.sanity.offending_tree_ids) > 0
    assert any("DEM" in err for err in report.sanity.errors)
    assert any("Trees inside building" in err for err in report.sanity.errors)


def test_determinism_check_detects_identical_and_differing_runs() -> None:
    def deterministic_producer(out_dir: Path) -> None:
        (out_dir / "sample.json").write_text('{"seed": 42}', encoding="utf-8")

    pass_res = run_determinism_check(deterministic_producer)
    assert pass_res.status == "pass"
    assert len(pass_res.files) == 1
    assert pass_res.files[0].matches

    counter = {"n": 0}

    def nondeterministic_producer(out_dir: Path) -> None:
        counter["n"] += 1
        (out_dir / "sample.json").write_text(f'{{"run": {counter["n"]}}}', encoding="utf-8")

    fail_res = run_determinism_check(nondeterministic_producer)
    assert fail_res.status == "fail"
    assert not fail_res.files[0].matches


def test_nullable_arrow_string_dtype_does_not_crash_alignment(tmp_path: Path) -> None:
    import pandas as pd

    data_dir = _copy_fixture(tmp_path / "data")
    gdf = gpd.read_parquet(data_dir / "buildings.parquet")
    gdf["is_landmark_id"] = pd.Series(
        [v if v is not None else pd.NA for v in gdf["is_landmark_id"]],
        dtype="string[pyarrow]",
    )
    gdf.to_parquet(data_dir / "buildings.parquet")

    report = run_validation(
        mode="smoke",
        data_dirs=[data_dir],
        report_path=tmp_path / "report.html",
        render_plots=False,
    )
    assert report.overall_status == "pass"


def test_anchor_checks_fail_for_importance_ge_7_and_warn_below_7(tmp_path: Path) -> None:
    data_dir = _build_full_landmark_dataset(tmp_path / "anchors")
    lm_path = data_dir / "landmarks.resolved.json"
    lm_data = json.loads(lm_path.read_text("utf-8"))
    by_id = {e["id"]: e for e in lm_data["landmarks"]}

    # Mark all existing entries as resolved and passing anchor checks except two test cases:
    entries = []
    for _lid, rec in by_id.items():
        rec["resolved"] = True
        rec["kind"] = "building"
        rec["checks_passed"] = ["resolved"]
        rec["checks_failed"] = []
        rec["nearest_candidates"] = [{"id": "cand-1", "name": "Candidate One", "distance_m": 12.0}]
        entries.append(rec)

    # Importance 7 fails -> must FAIL validation with anchor id + failed check + nearest candidate
    entries.append(
        {
            "id": "jj-flyover",
            "name": "JJ Flyover",
            "osm_name_query": "J.J. Flyover",
            "resolved": False,
            "kind": "road_structure",
            "importance": 7,
            "checks_passed": [],
            "checks_failed": ["length_m=100.0 < min_length_m=1500.0"],
            "nearest_candidates": [{"id": "999", "name": "Other Bridge", "distance_m": 45.0}],
        }
    )
    # Importance 6 fails -> must WARN only if no >=7 failures exist
    entries.append(
        {
            "id": "kemps-corner-flyover",
            "name": "Kemps Corner Flyover",
            "osm_name_query": "Kemps Corner Flyover",
            "resolved": False,
            "kind": "road_structure",
            "importance": 6,
            "checks_passed": [],
            "checks_failed": ["resolved"],
            "nearest_candidates": [{"id": "888", "name": "Pedder Rd", "distance_m": 18.0}],
        }
    )
    lm_data["landmarks"] = entries
    lm_path.write_text(json.dumps(lm_data, indent=2), encoding="utf-8")

    fail_report = run_validation(
        mode="full",
        data_dirs=[data_dir],
        report_path=tmp_path / "fail.html",
        render_plots=False,
    )
    assert fail_report.overall_status == "fail"
    assert any(
        "jj-flyover" in err and "min_length_m=1500.0" in err and "Other Bridge" in err
        for err in fail_report.errors
    )

    # Fix jj-flyover; kemps-corner-flyover (importance 6) only warns, does not fail
    for rec in lm_data["landmarks"]:
        if rec["id"] == "jj-flyover":
            rec["resolved"] = True
            rec["x"] = by_id["csmt"]["x"]
            rec["y"] = by_id["csmt"]["y"]
            rec["checks_failed"] = []
            rec["checks_passed"] = ["resolved"]
    lm_path.write_text(json.dumps(lm_data, indent=2), encoding="utf-8")

    warn_report = run_validation(
        mode="full",
        data_dirs=[data_dir],
        report_path=tmp_path / "warn.html",
        render_plots=False,
    )
    assert warn_report.overall_status in ("pass", "warn")
    assert any("kemps-corner-flyover" in w for w in warn_report.warnings)
