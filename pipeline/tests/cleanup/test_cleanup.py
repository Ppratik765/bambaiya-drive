"""Unit tests for deterministic bake-time cleanup rules."""

from __future__ import annotations

from pathlib import Path

import geopandas as gpd
import pandas as pd
import pytest
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon

from sb_pipeline.cleanup import (
    FALLBACK_OUTSIDE_AREA_CAP_M,
    GLOBAL_MAX_HEIGHT_M,
    run_cleanup,
    write_cleanup_report,
)

REPO_ROOT = Path(__file__).resolve().parents[3]
AREAS_YAML = REPO_ROOT / "cities" / "mumbai" / "areas.yaml"


def _wgs84_to_utm(lat: float, lon: float) -> tuple[float, float]:
    tf = Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True)
    x, y = tf.transform(lon, lat)
    return float(x), float(y)


def _rect(x0: float, y0: float, w: float, h: float) -> Polygon:
    return Polygon([(x0, y0), (x0 + w, y0), (x0 + w, y0 + h), (x0, y0 + h)])


def test_building_drop_clip_and_landmark_protection() -> None:
    ox, oy = _wgs84_to_utm(18.93, 72.83)
    # 10 m wide horizontal drivable road running along y = oy + 10 (covers y in [oy+5, oy+15])
    road = LineString([(ox - 20.0, oy + 10.0), (ox + 120.0, oy + 10.0)])
    roads = gpd.GeoDataFrame(
        [
            {
                "osm_id": 1,
                "highway": "primary",
                "width_m": 10.0,
                "bridge": False,
                "tunnel": False,
                "layer": 0,
            }
        ],
        geometry=[road],
        crs="EPSG:32643",
    )

    # b_drop: 10x10 inside road (100% overlap > 40%) -> DROPPED
    b_drop = _rect(ox, oy + 5.0, 10.0, 10.0)
    # b_clip: 10x10 overlapping y=[13,15] (20% overlap <= 40%) -> CLIPPED
    b_clip = _rect(ox + 20.0, oy + 13.0, 10.0, 10.0)
    # b_landmark_partial: 10x10 overlapping 60% (>40%), landmark-linked -> CLIPPED, NEVER dropped
    b_landmark_partial = _rect(ox + 40.0, oy + 9.0, 10.0, 10.0)
    # b_landmark_full: 10x10 100% inside road, landmark-linked -> KEPT original (never dropped)
    b_landmark_full = _rect(ox + 60.0, oy + 5.0, 10.0, 10.0)
    # b_clear: far from road -> unchanged
    b_clear = _rect(ox + 80.0, oy + 40.0, 10.0, 10.0)

    buildings = gpd.GeoDataFrame(
        [
            {
                "id": "b-drop",
                "height_m": 12.0,
                "height_source": "osm",
                "is_landmark_id": pd.NA,
                "footprint_area_m2": 100.0,
            },
            {
                "id": "b-clip",
                "height_m": 14.0,
                "height_source": "osm",
                "is_landmark_id": None,
                "footprint_area_m2": 100.0,
            },
            {
                "id": "b-lm-part",
                "height_m": 22.0,
                "height_source": "osm",
                "is_landmark_id": "test-lm-1",
                "footprint_area_m2": 100.0,
            },
            {
                "id": "b-lm-full",
                "height_m": 25.0,
                "height_source": "osm",
                "is_landmark_id": "test-lm-2",
                "footprint_area_m2": 100.0,
            },
            {
                "id": "b-clear",
                "height_m": 10.0,
                "height_source": "osm",
                "is_landmark_id": None,
                "footprint_area_m2": 100.0,
            },
        ],
        geometry=[b_drop, b_clip, b_landmark_partial, b_landmark_full, b_clear],
        crs="EPSG:32643",
    )

    # Trees: one inside road (+1 m buffer), one just outside
    trees = gpd.GeoDataFrame(
        [
            {"id": "t-in", "x": ox + 10.0, "y": oy + 15.6},  # dist from center = 5.6 <= 6.0 -> DROP
            {"id": "t-out", "x": ox + 10.0, "y": oy + 17.0},  # dist = 7.0 > 6.0 -> KEEP
        ],
        geometry=[Point(ox + 10.0, oy + 15.6), Point(ox + 10.0, oy + 17.0)],
        crs="EPSG:32643",
    )

    # Lamps: one inside b_clear (DROP), one inside b_drop (KEEP because b_drop was dropped!)
    lamps = gpd.GeoDataFrame(
        [
            {"id": "l-in-clear", "x": ox + 85.0, "y": oy + 45.0},
            {"id": "l-in-dropped", "x": ox + 5.0, "y": oy + 10.0},
        ],
        geometry=[Point(ox + 85.0, oy + 45.0), Point(ox + 5.0, oy + 10.0)],
        crs="EPSG:32643",
    )

    res = run_cleanup(
        buildings, None, roads, trees, lamps, areas_yaml_path=AREAS_YAML, crs="EPSG:32643"
    )
    assert res.buildings is not None
    ids = set(res.buildings["id"].tolist())
    assert "b-drop" not in ids
    assert {"b-clip", "b-lm-part", "b-lm-full", "b-clear"} == ids

    clipped_row = res.buildings.loc[res.buildings["id"] == "b-clip"].iloc[0]
    assert clipped_row["footprint_area_m2"] < 100.0
    assert clipped_row["footprint_area_m2"] == pytest.approx(80.0, abs=1.0)

    assert res.report.buildings_dropped_road_overlap == 1
    assert res.report.buildings_clipped_road_overlap == 2
    assert res.report.buildings_landmarks_clipped_kept == 1
    assert res.report.buildings_landmarks_clip_empty_kept_orig == 1

    assert res.trees is not None
    assert res.trees["id"].tolist() == ["t-out"]
    assert res.report.trees_dropped_road_corridor == 1

    assert res.lamps is not None
    assert res.lamps["id"].tolist() == ["l-in-dropped"]
    assert res.report.lamps_dropped_inside_building == 1


def test_height_capping_zones_global_cap_and_report(tmp_path: Path) -> None:
    # 500 m outlier near Masjid Bunder (outside named areas)
    o_x, o_y = _wgs84_to_utm(18.959176, 72.838271)
    # Fort (max 55 m)
    f_x, f_y = _wgs84_to_utm(18.932, 72.835)
    # Worli (high-rise zone -> up to 320 m allowed)
    w_x, w_y = _wgs84_to_utm(19.005, 72.818)
    # Nariman Point (high-rise zone -> > 320 m capped to 320 m)
    n_x, n_y = _wgs84_to_utm(18.925, 72.823)

    buildings = gpd.GeoDataFrame(
        [
            {
                "id": "outlier-500",
                "height_m": 500.0,
                "height_source": "overture",
                "is_landmark_id": None,
                "footprint_area_m2": 100.0,
            },
            {
                "id": "fort-tall",
                "height_m": 150.0,
                "height_source": "heuristic",
                "is_landmark_id": None,
                "footprint_area_m2": 100.0,
            },
            {
                "id": "worli-ok",
                "height_m": 260.0,
                "height_source": "overture",
                "is_landmark_id": None,
                "footprint_area_m2": 100.0,
            },
            {
                "id": "np-mega",
                "height_m": 410.0,
                "height_source": "overture",
                "is_landmark_id": None,
                "footprint_area_m2": 100.0,
            },
        ],
        geometry=[
            _rect(o_x, o_y, 10.0, 10.0),
            _rect(f_x, f_y, 10.0, 10.0),
            _rect(w_x, w_y, 10.0, 10.0),
            _rect(n_x, n_y, 10.0, 10.0),
        ],
        crs="EPSG:32643",
    )

    res = run_cleanup(
        buildings, None, None, None, None, areas_yaml_path=AREAS_YAML, crs="EPSG:32643"
    )
    assert res.buildings is not None
    by_id = res.buildings.set_index("id")["height_m"].to_dict()
    assert by_id["outlier-500"] == pytest.approx(FALLBACK_OUTSIDE_AREA_CAP_M)
    assert by_id["fort-tall"] == pytest.approx(55.0)
    assert by_id["worli-ok"] == pytest.approx(260.0)
    assert by_id["np-mega"] == pytest.approx(GLOBAL_MAX_HEIGHT_M)

    assert res.report.buildings_height_capped == 3
    assert res.report.buildings_global_capped_320m == 2
    assert res.report.buildings_zone_capped_120m == 1

    # Report determinism & required coordinates in markdown
    report_path = tmp_path / "cleanup.md"
    write_cleanup_report(res.report, report_path)
    md = report_path.read_text(encoding="utf-8")
    assert "outlier-500" in md
    assert "18.959" in md
    assert "72.838" in md
