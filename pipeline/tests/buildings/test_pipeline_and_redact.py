"""End-to-end fixture tests for contract compliance, landmarks, redaction, and determinism."""

from __future__ import annotations

import dataclasses
import hashlib
import json
from pathlib import Path

import geopandas as gpd
import pandas as pd
import yaml
from jsonschema import Draft202012Validator

from sb_pipeline.buildings.pipeline import run_buildings_from_frames
from sb_pipeline.contracts import CityConfig, LandmarksConfig

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURE_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "buildings"
CONTRACTS_DIR = REPO_ROOT / "contracts"


def _load_mumbai_configs() -> tuple[CityConfig, LandmarksConfig, Path, Path]:
    city_data = yaml.safe_load((REPO_ROOT / "cities" / "mumbai.yaml").read_text(encoding="utf-8"))
    city_cfg = CityConfig.model_validate(city_data)
    lm_data = yaml.safe_load(
        (REPO_ROOT / "cities" / "mumbai" / "landmarks.yaml").read_text(encoding="utf-8")
    )
    lm_cfg = LandmarksConfig.model_validate(lm_data)
    areas_path = REPO_ROOT / "cities" / "mumbai" / "areas.yaml"
    redact_path = REPO_ROOT / "cities" / "mumbai" / "redact.yaml"
    return city_cfg, lm_cfg, areas_path, redact_path


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _validate_parquet_against_json_schema(parquet_path: Path, schema_name: str) -> gpd.GeoDataFrame:
    gdf = gpd.read_parquet(parquet_path)
    assert gdf.crs is not None
    assert gdf.crs.to_epsg() == 32643
    assert bool(gdf.geometry.is_valid.all())

    schema = json.loads((CONTRACTS_DIR / f"{schema_name}.schema.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema)

    df = gdf.drop(columns=["geometry"])
    for row in df.to_dict(orient="records"):
        cleaned = {k: (None if pd.isna(v) else v) for k, v in row.items()}
        validator.validate(cleaned)
    return gdf


def test_fixture_pipeline_outputs_schema_landmarks_and_determinism(tmp_path: Path) -> None:
    city_cfg, lm_cfg, areas_path, redact_path = _load_mumbai_configs()
    b_raw = gpd.read_parquet(FIXTURE_DIR / "buildings_sample.parquet")
    bp_raw = gpd.read_parquet(FIXTURE_DIR / "building_parts_sample.parquet")
    p_raw = gpd.read_parquet(FIXTURE_DIR / "places_sample.parquet")

    out1 = tmp_path / "run1"
    out2 = tmp_path / "run2"

    s1 = run_buildings_from_frames(
        buildings_raw=b_raw,
        parts_raw=bp_raw,
        places_raw=p_raw,
        city_cfg=city_cfg,
        landmarks_cfg=lm_cfg,
        areas_yaml_path=areas_path,
        redact_yaml_path=redact_path,
        out_dir=out1,
        scope="smoke",
        enable_overpass_fallback=False,
    )
    s2 = run_buildings_from_frames(
        buildings_raw=b_raw,
        parts_raw=bp_raw,
        places_raw=p_raw,
        city_cfg=city_cfg,
        landmarks_cfg=lm_cfg,
        areas_yaml_path=areas_path,
        redact_yaml_path=redact_path,
        out_dir=out2,
        scope="smoke",
        enable_overpass_fallback=False,
    )

    assert s1.buildings_count >= 25
    assert s1.building_parts_count > 0
    assert s1.places_count > 0
    assert s1.landmarks_resolved_count == 2
    assert s1.landmarks_linked_count == 2
    assert s1 == dataclasses.replace(s2, out_dir=s1.out_dir)

    for fname in (
        "buildings.parquet",
        "building_parts.parquet",
        "places.parquet",
        "landmarks.resolved.json",
    ):
        assert _sha256(out1 / fname) == _sha256(out2 / fname), f"Non-deterministic output: {fname}"

    bgdf = _validate_parquet_against_json_schema(out1 / "buildings.parquet", "buildings")
    bpgdf = _validate_parquet_against_json_schema(out1 / "building_parts.parquet", "buildings")
    pgdf = _validate_parquet_against_json_schema(out1 / "places.parquet", "places")

    assert bool((bgdf["footprint_area_m2"] >= 3.0).all())
    assert bool((~bgdf["is_part"]).all())
    assert bool(bpgdf["is_part"].all())
    assert int(pgdf["building_id"].notna().sum()) > 0

    linked_landmarks = set(bgdf["is_landmark_id"].dropna())
    assert {"gateway-of-india", "taj-mahal-palace"}.issubset(linked_landmarks)

    lm_resolved = json.loads((out1 / "landmarks.resolved.json").read_text(encoding="utf-8"))
    assert lm_resolved["city_id"] == "mumbai"
    assert lm_resolved["crs"] == "EPSG:32643"
    by_lm = {entry["id"]: entry for entry in lm_resolved["landmarks"]}
    assert by_lm["gateway-of-india"]["resolved"] is True
    assert by_lm["taj-mahal-palace"]["resolved"] is True


def test_redaction_zones_anonymous_block_and_omit(tmp_path: Path) -> None:
    city_cfg, lm_cfg, areas_path, _ = _load_mumbai_configs()
    redact_test_path = FIXTURE_DIR / "redact_test.yaml"

    b_raw = gpd.read_parquet(FIXTURE_DIR / "buildings_sample.parquet")
    bp_raw = gpd.read_parquet(FIXTURE_DIR / "building_parts_sample.parquet")
    p_raw = gpd.read_parquet(FIXTURE_DIR / "places_sample.parquet")

    out_dir = tmp_path / "redacted"
    run_buildings_from_frames(
        buildings_raw=b_raw,
        parts_raw=bp_raw,
        places_raw=p_raw,
        city_cfg=city_cfg,
        landmarks_cfg=lm_cfg,
        areas_yaml_path=areas_path,
        redact_yaml_path=redact_test_path,
        out_dir=out_dir,
        scope="smoke",
        enable_overpass_fallback=False,
    )

    bgdf = _validate_parquet_against_json_schema(out_dir / "buildings.parquet", "buildings")
    bpgdf = _validate_parquet_against_json_schema(out_dir / "building_parts.parquet", "buildings")
    pgdf = _validate_parquet_against_json_schema(out_dir / "places.parquet", "places")

    # Gateway of India is inside test-omit-corner -> omitted from buildings & parts
    assert "gateway-of-india" not in set(bgdf["is_landmark_id"].dropna())
    assert "a95c538d-2918-48f8-841d-2f62be6ae8d2" not in set(bgdf["id"])
    assert len(bpgdf[bpgdf["is_landmark_id"] == "gateway-of-india"]) == 0

    # Taj Mahal Palace is inside test-anon-apollo -> archetype=generic, name=null, no place linkage
    taj_id = "95a05d15-43ee-4991-9aa5-da98c0612aa7"
    taj_rows = bgdf[bgdf["id"] == taj_id]
    assert len(taj_rows) == 1
    assert taj_rows.iloc[0]["archetype"] == "generic"
    assert pd.isna(taj_rows.iloc[0]["name"])
    assert pd.isna(taj_rows.iloc[0]["is_landmark_id"])
    assert int((pgdf["building_id"] == taj_id).sum()) == 0
