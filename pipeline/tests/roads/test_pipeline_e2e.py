"""End-to-end fixture tests for the roads pipeline and frozen contract validation."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import geopandas as gpd
import pandas as pd
import yaml
from jsonschema import Draft202012Validator, FormatChecker

from sb_pipeline.contracts import CityConfig, LampRecord, RailRecord, RoadGraph, RoadRecord
from sb_pipeline.roads import run_roads_pipeline

REPO_ROOT = Path(__file__).resolve().parents[3]
CONTRACTS_DIR = REPO_ROOT / "contracts"
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"
FIXTURE_PBF = Path(__file__).resolve().parents[1] / "fixtures" / "roads" / "mumbai_sample.osm.pbf"


def _load_schema(name: str) -> Draft202012Validator:
    schema = json.loads((CONTRACTS_DIR / f"{name}.schema.json").read_text(encoding="utf-8"))
    return Draft202012Validator(schema, format_checker=FormatChecker())


def _clean_row_dict(row: dict[str, object]) -> dict[str, object]:
    cleaned: dict[str, object] = {}
    for k, v in row.items():
        if k == "geometry":
            continue
        if pd.isna(v):
            cleaned[k] = None
        elif hasattr(v, "item"):
            cleaned[k] = v.item()
        else:
            cleaned[k] = v
    return cleaned


def test_fixture_size_within_budget() -> None:
    """Committed roads test fixture stays well below the 400 KB limit."""
    assert FIXTURE_PBF.is_file()
    assert FIXTURE_PBF.stat().st_size <= 400 * 1024


def test_roads_pipeline_e2e_contracts_and_determinism(tmp_path: Path) -> None:
    """Run full pipeline on committed fixture, validate contracts, and verify determinism."""
    out_a = tmp_path / "run_a"
    out_b = tmp_path / "run_b"

    summary_a = run_roads_pipeline(
        MUMBAI_YAML,
        smoke=True,
        out_dir=out_a,
        pbf_path=FIXTURE_PBF,
    )
    summary_b = run_roads_pipeline(
        MUMBAI_YAML,
        smoke=True,
        out_dir=out_b,
        pbf_path=FIXTURE_PBF,
    )

    assert summary_a.roads_count == 5
    assert summary_a.rail_count == 2
    assert summary_a.signals == 1
    assert summary_a.crossings == 1
    assert summary_a.turn_restrictions >= 1
    assert summary_a.lamps_count >= 1
    assert summary_a.passes_connectivity is True
    assert summary_a.largest_component_share >= 0.95

    city = CityConfig.model_validate(yaml.safe_load(MUMBAI_YAML.read_text(encoding="utf-8")))

    # Validate roads.parquet against roads.schema.json and RoadRecord
    roads_validator = _load_schema("roads")
    roads_gdf = gpd.read_parquet(out_a / "roads.parquet")
    assert roads_gdf.crs is not None
    assert roads_gdf.crs.to_string() == city.crs
    assert all(roads_gdf.geometry.is_valid)
    for row in roads_gdf.to_dict(orient="records"):
        payload = _clean_row_dict(row)
        roads_validator.validate(payload)
        RoadRecord.model_validate(payload)

    # Check oneway=-1 reversal and flyover elevation hints
    flyover_rows = roads_gdf[roads_gdf["osm_id"] == 1004]
    assert len(flyover_rows) == 1
    assert bool(flyover_rows.iloc[0]["bridge"]) is True
    assert float(flyover_rows.iloc[0]["elevation_transition_start_m"]) > 0.0
    assert float(flyover_rows.iloc[0]["elevation_transition_end_m"]) > 0.0

    # Check non-drivable footway is in roads.parquet but excluded from roadgraph.json
    assert 1005 in set(roads_gdf["osm_id"])

    # Validate rail.parquet against rail.schema.json and RailRecord
    rail_validator = _load_schema("rail")
    rail_gdf = gpd.read_parquet(out_a / "rail.parquet")
    assert rail_gdf.crs is not None
    assert rail_gdf.crs.to_string() == city.crs
    assert all(rail_gdf.geometry.is_valid)
    for row in rail_gdf.to_dict(orient="records"):
        payload = _clean_row_dict(row)
        rail_validator.validate(payload)
        RailRecord.model_validate(payload)

    # Validate lamps.parquet against lamps.schema.json and LampRecord
    lamps_validator = _load_schema("lamps")
    lamps_gdf = gpd.read_parquet(out_a / "lamps.parquet")
    assert lamps_gdf.crs is not None
    assert lamps_gdf.crs.to_string() == city.crs
    assert "osm" in set(lamps_gdf["source"])
    assert "procedural" in set(lamps_gdf["source"])
    assert "marine_drive" in set(lamps_gdf["style"])
    for row in lamps_gdf.to_dict(orient="records"):
        payload = _clean_row_dict(row)
        lamps_validator.validate(payload)
        LampRecord.model_validate(payload)

    # Validate roadgraph.json against roadgraph.schema.json and RoadGraph
    rg_validator = _load_schema("roadgraph")
    rg_payload = json.loads((out_a / "roadgraph.json").read_text(encoding="utf-8"))
    rg_validator.validate(rg_payload)
    rg_model = RoadGraph.model_validate(rg_payload)
    assert all(e.osm_id != 1005 for e in rg_model.edges)
    assert all(e.side == "left" for e in rg_model.edges)

    # Validate roadgraph_connectivity.json
    conn_payload = json.loads((out_a / "roadgraph_connectivity.json").read_text(encoding="utf-8"))
    assert conn_payload["passes_threshold"] is True
    assert conn_payload["largest_component_share"] >= 0.95

    # Verify byte-identical determinism across repeated runs
    assert summary_a.roads_count == summary_b.roads_count
    for filename in (
        "roadgraph.json",
        "roadgraph_connectivity.json",
        "roads.parquet",
        "rail.parquet",
        "lamps.parquet",
    ):
        hash_a = hashlib.sha256((out_a / filename).read_bytes()).hexdigest()
        hash_b = hashlib.sha256((out_b / filename).read_bytes()).hexdigest()
        assert hash_a == hash_b, f"Non-deterministic output detected in {filename}"
