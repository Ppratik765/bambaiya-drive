"""Tests for building geometry reprojection, validation, slivers, and deduplication."""

from __future__ import annotations

import geopandas as gpd
from shapely.geometry import Polygon

from sb_pipeline.buildings.geometry import (
    dedupe_overlapping_buildings,
    reproject_and_clean_polygons,
    stable_seed,
)


def test_stable_seed_is_uint32_and_deterministic() -> None:
    s1 = stable_seed("overture:building-001")
    s2 = stable_seed("overture:building-001")
    s3 = stable_seed("overture:building-002")
    assert s1 == s2
    assert s1 != s3
    assert 0 <= s1 <= 4294967295
    assert 0 <= s3 <= 4294967295


def test_reproject_make_valid_and_drop_slivers() -> None:
    sliver = Polygon(
        [(72.8320, 18.9210), (72.83201, 18.9210), (72.83201, 18.92101), (72.8320, 18.92101)]
    )
    bowtie = Polygon(
        [
            (72.8330, 18.9220),
            (72.8332, 18.9222),
            (72.8330, 18.9222),
            (72.8332, 18.9220),
            (72.8330, 18.9220),
        ]
    )
    valid_box = Polygon(
        [(72.8340, 18.9215), (72.8342, 18.9215), (72.8342, 18.9217), (72.8340, 18.9217)]
    )
    gdf = gpd.GeoDataFrame(
        {"id": ["sliver", "bowtie", "valid"]},
        geometry=[sliver, bowtie, valid_box],
        crs="EPSG:4326",
    )
    cleaned = reproject_and_clean_polygons(gdf, target_crs="EPSG:32643", min_area_m2=3.0)
    assert cleaned.crs is not None
    assert cleaned.crs.to_epsg() == 32643
    assert "sliver" not in set(cleaned["id"])
    assert set(cleaned["id"]) == {"bowtie", "valid"}
    assert bool(cleaned.geometry.is_valid.all())
    assert bool((cleaned["footprint_area_m2"] >= 3.0).all())


def test_dedupe_overlapping_buildings_prefers_richer_record_order_independently() -> None:
    p1 = Polygon([(0, 0), (20, 0), (20, 20), (0, 20)])
    p2 = Polygon([(0.5, 0.5), (19.5, 0.5), (19.5, 19.5), (0.5, 19.5)])
    p3 = Polygon([(100, 100), (110, 100), (110, 110), (100, 110)])

    rows_a = [
        {
            "id": "low-qual",
            "height": None,
            "num_floors": None,
            "name": None,
            "sources": [{"dataset": "Microsoft"}],
            "footprint_area_m2": p1.area,
            "geometry": p1,
        },
        {
            "id": "high-qual",
            "height": 24.0,
            "num_floors": 7,
            "name": "Heritage House",
            "sources": [{"dataset": "OpenStreetMap"}],
            "footprint_area_m2": p2.area,
            "geometry": p2,
        },
        {
            "id": "separate",
            "height": None,
            "num_floors": None,
            "name": None,
            "sources": [{"dataset": "OpenStreetMap"}],
            "footprint_area_m2": p3.area,
            "geometry": p3,
        },
    ]

    gdf_a = gpd.GeoDataFrame(rows_a, geometry="geometry", crs="EPSG:32643")
    gdf_b = gpd.GeoDataFrame(list(reversed(rows_a)), geometry="geometry", crs="EPSG:32643")

    res_a = dedupe_overlapping_buildings(gdf_a)
    res_b = dedupe_overlapping_buildings(gdf_b)

    assert set(res_a["id"]) == {"high-qual", "separate"}
    assert list(res_a["id"]) == list(res_b["id"])
