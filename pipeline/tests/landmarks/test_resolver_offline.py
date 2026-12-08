"""Offline tests for deterministic landmark anchor resolution on clipped fixtures."""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import pytest
import requests
import yaml

from sb_pipeline.buildings.places_landmarks import resolve_and_link_landmarks
from sb_pipeline.contracts import CityConfig, LandmarksConfig
from sb_pipeline.landmarks import LandmarkAnchorsConfig
from sb_pipeline.landmarks.resolver import load_anchors_config, resolve_landmarks_from_anchors

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURES_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "landmarks"


def _load_configs() -> tuple[CityConfig, LandmarksConfig, LandmarkAnchorsConfig]:
    city_cfg = CityConfig.model_validate(
        yaml.safe_load((REPO_ROOT / "cities" / "mumbai.yaml").read_text(encoding="utf-8"))
    )
    lm_cfg = LandmarksConfig.model_validate(
        yaml.safe_load(
            (REPO_ROOT / "cities" / "mumbai" / "landmarks.yaml").read_text(encoding="utf-8")
        )
    )
    anchors_cfg = load_anchors_config(REPO_ROOT / "cities" / "mumbai" / "landmark_anchors.yaml")
    return city_cfg, lm_cfg, anchors_cfg


def test_offline_resolver_resolves_non_building_landmarks_without_network(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def _fail_network(*_args: object, **_kwargs: object) -> None:
        raise AssertionError("Network call attempted during offline landmark resolution")

    monkeypatch.setattr(requests, "get", _fail_network)
    monkeypatch.setattr(requests, "post", _fail_network)

    city_cfg, lm_cfg, anchors_cfg = _load_configs()
    buildings_gdf = gpd.read_parquet(FIXTURES_DIR / "buildings_sample.parquet")
    places_gdf = gpd.read_parquet(FIXTURES_DIR / "places_sample.parquet")
    roads_gdf = gpd.read_parquet(FIXTURES_DIR / "roads_sample.parquet")
    land_gdf = gpd.read_parquet(FIXTURES_DIR / "land_sample.parquet")
    water_gdf = gpd.read_parquet(FIXTURES_DIR / "water_sample.parquet")

    _, payload1 = resolve_landmarks_from_anchors(
        city_cfg=city_cfg,
        landmarks_cfg=lm_cfg,
        anchors_cfg=anchors_cfg,
        buildings_gdf=buildings_gdf,
        places_gdf=places_gdf,
        roads_gdf=roads_gdf,
        land_gdf=land_gdf,
        water_gdf=water_gdf,
        scope="full",
    )
    _, payload2 = resolve_landmarks_from_anchors(
        city_cfg=city_cfg,
        landmarks_cfg=lm_cfg,
        anchors_cfg=anchors_cfg,
        buildings_gdf=buildings_gdf,
        places_gdf=places_gdf,
        roads_gdf=roads_gdf,
        land_gdf=land_gdf,
        water_gdf=water_gdf,
        scope="full",
    )

    # Byte-identical deterministic JSON serialization
    assert json.dumps(payload1, indent=2) == json.dumps(payload2, indent=2)

    by_id = {entry["id"]: entry for entry in payload1["landmarks"]}

    # Verify all 6 non-building anchors + Rajabai + High Court resolve and pass expect checks
    for lid in (
        "rajabai-clock-tower",
        "mumbai-university-high-court",
        "oval-maidan-frontage",
        "kemps-corner-flyover",
        "jj-flyover",
        "mahalaxmi-racecourse",
        "marine-drive-promenade",
        "worli-sea-face-sea-link-south",
    ):
        rec = by_id[lid]
        assert rec["resolved"] is True, f"{lid} failed to resolve"
        assert rec["checks_failed"] == [], f"{lid} failed checks: {rec['checks_failed']}"
        assert rec["geometry_wgs84"] is not None
        assert rec["geometry_epsg32643_wkt"] is not None
        assert len(rec["source_feature_ids"]) >= 1

    # Kemps Corner Flyover length inside 80..600 m
    assert 80.0 <= by_id["kemps-corner-flyover"]["length_m"] <= 600.0
    # JJ Flyover merged bridge corridor length inside 1500..3200 m
    assert 1500.0 <= by_id["jj-flyover"]["length_m"] <= 3200.0
    # Mahalaxmi Racecourse area inside 150k..1M m2
    assert 150_000.0 <= by_id["mahalaxmi-racecourse"]["area_m2"] <= 1_000_000.0
    # Oval Maidan area 60k..130k m2 and derived from Rajabai + High Court (not Azad/Cross)
    assert 60_000.0 <= by_id["oval-maidan-frontage"]["area_m2"] <= 130_000.0
    assert (
        "derived_from:rajabai-clock-tower+mumbai-university-high-court"
        in by_id["oval-maidan-frontage"]["method"]
    )
    assert "exclude:Azad Maidan>=300.0m" in by_id["oval-maidan-frontage"]["checks_passed"]
    assert "exclude:Cross Maidan>=300.0m" in by_id["oval-maidan-frontage"]["checks_passed"]
    # Marine Drive length, sea proximity, and seawall line
    assert 2500.0 <= by_id["marine-drive-promenade"]["length_m"] <= 4500.0
    assert by_id["marine-drive-promenade"]["sea_fraction"] >= 0.70
    assert by_id["marine-drive-promenade"]["promenade_seawall_wgs84"] is not None
    # Sea Link bbox edge anchor + Worli Promenade
    assert by_id["worli-sea-face-sea-link-south"]["bbox_edge_intersection_wgs84"] is not None
    assert by_id["worli-sea-face-sea-link-south"]["promenade_seawall_wgs84"] is not None


def test_places_landmarks_wrapper_makes_zero_network_calls(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def _fail_network(*_args: object, **_kwargs: object) -> None:
        raise AssertionError("Network call attempted by places_landmarks wrapper")

    monkeypatch.setattr(requests, "get", _fail_network)
    monkeypatch.setattr(requests, "post", _fail_network)

    city_cfg, lm_cfg, _ = _load_configs()
    buildings_gdf = gpd.read_parquet(FIXTURES_DIR / "buildings_sample.parquet")
    places_gdf = gpd.read_parquet(FIXTURES_DIR / "places_sample.parquet")

    out_b, payload = resolve_and_link_landmarks(
        landmarks_cfg=lm_cfg,
        buildings_gdf=buildings_gdf,
        places_gdf=places_gdf,
        bbox=city_cfg.bbox,
        target_crs=city_cfg.crs,
        origin_lat=city_cfg.origin.lat,
        origin_lon=city_cfg.origin.lon,
        enable_overpass_fallback=True,
    )
    assert "is_landmark_id" in out_b.columns
    by_id = {entry["id"]: entry for entry in payload["landmarks"]}
    assert by_id["rajabai-clock-tower"]["resolved"] is True
    assert by_id["mumbai-university-high-court"]["resolved"] is True
