"""Unit tests for water.parquet and land.parquet extraction and schema conformance."""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import pandas as pd
import shapely
from jsonschema import Draft202012Validator
from shapely.geometry import box

from sb_pipeline.contracts import LandRecord, WaterRecord
from sb_pipeline.environment.osm_extract import extract_osm_environment
from sb_pipeline.environment.water_land import (
    _map_osm_land_class,
    _map_overture_water_type,
    build_water_and_land,
)
from sb_pipeline.terrain.config import find_repo_root, load_city_config

REPO_ROOT = find_repo_root(Path(__file__))
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"
CONTRACTS_DIR = REPO_ROOT / "contracts"
FIXTURE_OSM = Path(__file__).resolve().parents[1] / "fixtures" / "terrain_env" / "smoke_sample.osm"


def test_land_and_water_tag_mappings() -> None:
    """Verify Mumbai-specific maidan, port, beach, and harbour tag mappings."""
    assert _map_osm_land_class({"leisure": "park", "name": "Oval Maidan"}) == "maidan"
    assert _map_osm_land_class({"natural": "beach", "name": "Girgaon Chowpatty"}) == "beach"
    assert _map_osm_land_class({"landuse": "port", "name": "Mumbai Port"}) == "port"
    assert _map_osm_land_class({"landuse": "cemetery"}) == "cemetery"
    assert _map_overture_water_type("ocean", "ocean") == "sea"
    assert _map_overture_water_type("water", "dock") == "harbour"
    assert _map_overture_water_type("human_made", "swimming_pool") is None


def test_osm_fixture_extraction() -> None:
    """Verify pyosmium reads committed XML fixture polygons and tree nodes."""
    city = load_city_config(MUMBAI_YAML)
    land_feats, water_feats, trees = extract_osm_environment(FIXTURE_OSM, city.smoke_bbox)
    assert len(trees) == 2
    assert trees[0].height_m == 12.5
    assert trees[1].height_m is None
    assert len(land_feats) == 2
    assert len(water_feats) == 1


def test_build_water_and_land_conforms_to_contracts(tmp_path: Path) -> None:
    """Validate water.parquet and land.parquet schemas, CRS, geometry, and determinism."""
    city = load_city_config(MUMBAI_YAML)

    sea_poly = box(72.834, 18.915, 72.842, 18.930)
    dock_poly = box(72.835, 18.921, 72.837, 18.923)
    pool_poly = box(72.830, 18.920, 72.8302, 18.9202)
    ov_water_df = pd.DataFrame(
        [
            {
                "id": "ov-sea-1",
                "subtype": "ocean",
                "class": "ocean",
                "name": None,
                "is_salt": True,
                "wkb": shapely.to_wkb(sea_poly),
            },
            {
                "id": "ov-dock-1",
                "subtype": "water",
                "class": "dock",
                "name": "Apollo Dock",
                "is_salt": True,
                "wkb": shapely.to_wkb(dock_poly),
            },
            {
                "id": "ov-pool-1",
                "subtype": "human_made",
                "class": "swimming_pool",
                "name": None,
                "is_salt": False,
                "wkb": shapely.to_wkb(pool_poly),
            },
        ]
    )
    comm_poly = box(72.831, 18.921, 72.833, 18.923)
    ov_land_df = pd.DataFrame(
        [
            {
                "id": "ov-comm-1",
                "subtype": "developed",
                "class": "commercial",
                "name": "Colaba Market",
                "wkb": shapely.to_wkb(comm_poly),
            }
        ]
    )

    water_path, land_path = build_water_and_land(
        city,
        out_dir=tmp_path / "out1",
        raw_dir=tmp_path / "raw",
        smoke=True,
        margin_m=500.0,
        overture_water_df=ov_water_df,
        overture_land_df=ov_land_df,
        osm_pbf_path=FIXTURE_OSM,
    )
    water_path2, land_path2 = build_water_and_land(
        city,
        out_dir=tmp_path / "out2",
        raw_dir=tmp_path / "raw",
        smoke=True,
        margin_m=500.0,
        overture_water_df=ov_water_df,
        overture_land_df=ov_land_df,
        osm_pbf_path=FIXTURE_OSM,
    )

    water_schema = json.loads((CONTRACTS_DIR / "water.schema.json").read_text(encoding="utf-8"))
    land_schema = json.loads((CONTRACTS_DIR / "land.schema.json").read_text(encoding="utf-8"))
    w_validator = Draft202012Validator(water_schema)
    l_validator = Draft202012Validator(land_schema)

    w_gdf = gpd.read_parquet(water_path)
    w_gdf2 = gpd.read_parquet(water_path2)
    assert w_gdf.crs is not None and w_gdf.crs.to_epsg() == 32643
    assert len(w_gdf) == 3  # sea + dock + OSM pond (pool skipped)
    assert (w_gdf["water_type"] == "sea").sum() == 1
    assert list(w_gdf["id"]) == list(w_gdf2["id"])
    for _, row in w_gdf.iterrows():
        assert row.geometry.is_valid
        assert row.geometry.geom_type in ("Polygon", "MultiPolygon")
        rec = {k: (None if pd.isna(row[k]) else row[k]) for k in w_gdf.columns if k != "geometry"}
        w_validator.validate(rec)
        WaterRecord.model_validate(rec)

    l_gdf = gpd.read_parquet(land_path)
    l_gdf2 = gpd.read_parquet(land_path2)
    assert l_gdf.crs is not None and l_gdf.crs.to_epsg() == 32643
    assert set(l_gdf["land_class"]) >= {"maidan", "beach", "commercial"}
    assert list(l_gdf["id"]) == list(l_gdf2["id"])
    for _, row in l_gdf.iterrows():
        assert row.geometry.is_valid
        assert row.geometry.geom_type in ("Polygon", "MultiPolygon")
        rec = {k: (None if pd.isna(row[k]) else row[k]) for k in l_gdf.columns if k != "geometry"}
        l_validator.validate(rec)
        LandRecord.model_validate(rec)
