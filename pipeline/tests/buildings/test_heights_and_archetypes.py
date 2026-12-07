"""Tests for building height waterfall, Google 2.5D fallback, and archetype classifier."""

from __future__ import annotations

from pathlib import Path

import geopandas as gpd
from shapely.geometry import Polygon

from sb_pipeline.buildings.archetypes import assign_archetypes, classify_building
from sb_pipeline.buildings.areas import load_areas_index
from sb_pipeline.buildings.geometry import stable_seed
from sb_pipeline.buildings.heights import assign_heights, compute_heuristic_height_m
from sb_pipeline.geo import latlon_to_utm

REPO_ROOT = Path(__file__).resolve().parents[3]
AREAS_YAML = REPO_ROOT / "cities" / "mumbai" / "areas.yaml"


def _square_at(lat: float, lon: float, size_m: float) -> Polygon:
    x, y = latlon_to_utm(lat, lon)
    half = size_m * 0.5
    return Polygon(
        [
            (x - half, y - half),
            (x + half, y - half),
            (x + half, y + half),
            (x - half, y + half),
        ]
    )


def test_height_priority_waterfall_and_google25d_graceful_skip() -> None:
    areas = load_areas_index(AREAS_YAML, target_crs="EPSG:32643")
    # Colaba coordinates
    poly1 = _square_at(18.918, 72.832, 20.0)
    poly2 = _square_at(18.919, 72.832, 20.0)
    poly3 = _square_at(18.920, 72.832, 20.0)
    poly4 = _square_at(18.921, 72.832, 8.0)

    gdf = gpd.GeoDataFrame(
        {
            "id": ["b-overture", "b-osm", "b-heuristic", "b-kiosk"],
            "height": [27.5, None, None, None],
            "min_height": [0.0, 3.0, None, None],
            "num_floors": [5, 4, None, None],
            "class": ["commercial", "apartments", "apartments", "kiosk"],
            "subtype": ["commercial", "residential", "residential", "commercial"],
            "is_landmark_id": [None, None, None, None],
            "footprint_area_m2": [poly1.area, poly2.area, poly3.area, poly4.area],
            "seed": [stable_seed(i) for i in ("b-overture", "b-osm", "b-heuristic", "b-kiosk")],
        },
        geometry=[poly1, poly2, poly3, poly4],
        crs="EPSG:32643",
    )

    out = assign_heights(gdf, areas_index=areas, enable_google25d=True)
    by_id = out.set_index("id")

    assert by_id.loc["b-overture", "height_source"] == "overture"
    assert float(by_id.loc["b-overture", "height_m"]) == 27.5
    assert int(by_id.loc["b-overture", "levels"]) == 5

    assert by_id.loc["b-osm", "height_source"] == "osm"
    assert float(by_id.loc["b-osm", "height_m"]) == 12.8  # 4 * 3.2
    assert float(by_id.loc["b-osm", "min_height_m"]) == 3.0

    assert by_id.loc["b-heuristic", "height_source"] == "heuristic"
    assert float(by_id.loc["b-heuristic", "height_m"]) > 5.0

    assert by_id.loc["b-kiosk", "height_source"] == "heuristic"
    assert 2.8 <= float(by_id.loc["b-kiosk", "height_m"]) <= 4.9


def test_heuristic_reflects_area_prior_and_class() -> None:
    areas = load_areas_index(AREAS_YAML, target_crs="EPSG:32643")
    nx, ny = latlon_to_utm(18.924, 72.823)  # Nariman Point (median 55m)
    gx, gy = latlon_to_utm(18.955, 72.818)  # Girgaon (median 14m)
    nariman = areas.lookup(nx, ny)
    girgaon = areas.lookup(gx, gy)
    assert nariman is not None and girgaon is not None

    h_nariman = compute_heuristic_height_m(
        area_m2=900.0,
        seed=12345,
        area_prior=nariman,
        building_class="office",
        subtype="commercial",
    )
    h_girgaon = compute_heuristic_height_m(
        area_m2=900.0,
        seed=12345,
        area_prior=girgaon,
        building_class="apartments",
        subtype="residential",
    )
    assert h_nariman > h_girgaon


def test_archetype_and_roof_classification_rules() -> None:
    areas = load_areas_index(AREAS_YAML, target_crs="EPSG:32643")
    # Landmark -> heritage_landmark
    arch_lm, roof_lm = classify_building(
        height_m=32.0,
        area_m2=4500.0,
        seed=42,
        name="Taj Mahal Palace",
        is_landmark_id="taj-mahal-palace",
    )
    assert arch_lm == "heritage_landmark"
    assert roof_lm == "dome"

    # Religious landmark -> religious
    arch_rel, roof_rel = classify_building(
        height_m=18.0,
        area_m2=600.0,
        seed=42,
        name="Haji Ali Dargah",
        is_landmark_id="haji-ali-dargah",
    )
    assert arch_rel == "religious"
    assert roof_rel == "dome"

    # Industrial -> industrial
    arch_ind, roof_ind = classify_building(
        height_m=12.0,
        area_m2=1200.0,
        seed=7,
        building_class="warehouse",
        subtype="industrial",
    )
    assert arch_ind == "industrial"
    assert roof_ind == "gabled"

    # Informal small footprint -> informal with tarp/corrugated
    arch_inf, roof_inf = classify_building(
        height_m=4.5,
        area_m2=20.0,
        seed=9,
    )
    assert arch_inf == "informal"
    assert roof_inf in ("tarp", "corrugated")

    # High-rise tower
    mx, my = latlon_to_utm(18.925, 72.823)
    nariman = areas.lookup(mx, my)
    arch_hr, roof_hr = classify_building(
        height_m=55.0,
        area_m2=1000.0,
        seed=11,
        area_prior=nariman,
    )
    assert arch_hr == "highrise_glass"
    assert roof_hr == "flat"

    # assign_archetypes keeps building_parts aligned with parent archetype
    poly = _square_at(18.922, 72.834, 15.0)
    parts = gpd.GeoDataFrame(
        {
            "id": ["part-1"],
            "building_id": ["parent-1"],
            "height_m": [20.0],
            "footprint_area_m2": [poly.area],
            "seed": [stable_seed("part-1")],
            "name": [None],
            "roof_shape": ["dome"],
            "roof_material": [None],
        },
        geometry=[poly],
        crs="EPSG:32643",
    )
    out_parts = assign_archetypes(
        parts, areas_index=areas, parent_archetypes={"parent-1": "heritage_landmark"}
    )
    assert out_parts.iloc[0]["archetype"] == "heritage_landmark"
    assert out_parts.iloc[0]["roof"] == "dome"
