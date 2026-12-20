"""End-to-end tests for tile baking, manifest validation, roadgraph slicing, and determinism."""

from __future__ import annotations

import hashlib
import json
import struct
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

from sb_pipeline.contracts import RoadGraph, TileManifest
from sb_pipeline.geo import latlon_to_local, world_to_tile
from sb_pipeline.tiler.baker import bake_world
from sb_pipeline.tiler.glb import GLTF_MAGIC
from sb_pipeline.tiler.instances import BDIN_HEADER_STRUCT, BDIN_MAGIC, BDIN_STRIDE

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURE_DATA_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "validate"
CITY_YAML = REPO_ROOT / "cities" / "mumbai.yaml"
CONTRACTS_DIR = REPO_ROOT / "contracts"
WORLD_FIXTURE_DIR = REPO_ROOT / "web" / "public" / "world-fixture"


def _sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _read_glb_json(path: Path) -> dict:
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from("<III", raw, 0)
    assert magic == GLTF_MAGIC
    assert version == 2
    assert length == len(raw)
    json_len, json_type = struct.unpack_from("<II", raw, 12)
    assert json_type == 0x4E4F534A
    return json.loads(raw[20 : 20 + json_len].decode("utf-8"))


def _validate_world_dir(world_dir: Path, *, expect_meshopt: bool = False) -> dict:
    manifest_path = world_dir / "manifest.json"
    assert manifest_path.is_file()
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    schema = json.loads((CONTRACTS_DIR / "tile-manifest.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator(schema, format_checker=FormatChecker()).validate(manifest)
    TileManifest.model_validate(manifest)
    assert manifest["traffic_side"] == "left"

    rg_schema = json.loads((CONTRACTS_DIR / "roadgraph.schema.json").read_text(encoding="utf-8"))
    rg_validator = Draft202012Validator(rg_schema, format_checker=FormatChecker())

    has_any_collider = False
    has_any_buildings = False
    has_any_roadgraph = False

    for tile in manifest["tiles"]:
        tx, tz = tile["tx"], tile["tz"]
        for lod_key in ("l0", "l1", "l2"):
            lod = tile["lods"].get(lod_key)
            if lod is None:
                continue
            assert len(lod["files"]) > 0, f"Empty LOD {lod_key} must be omitted"
            byte_sum = 0
            for f_entry in lod["files"]:
                fpath = world_dir / f_entry["path"]
                assert fpath.is_file(), f"Missing file on disk: {fpath}"
                actual_bytes = fpath.stat().st_size
                assert actual_bytes == f_entry["bytes"]
                assert _sha256_file(fpath) == f_entry["sha256"]
                byte_sum += actual_bytes

                if f_entry["kind"] == "macrocolor_ktx2":
                    assert f_entry["path"].endswith(".webp")
                elif f_entry["path"].endswith(".glb"):
                    doc = _read_glb_json(fpath)
                    for node in doc["nodes"]:
                        assert node["extras"]["tx"] == tx
                        assert node["extras"]["tz"] == tz
                        assert node["extras"]["lod"] == lod_key
                    if expect_meshopt:
                        assert "EXT_meshopt_compression" in doc.get("extensionsUsed", [])
                    if f_entry["kind"] == "collider_glb":
                        has_any_collider = True
                        node_names = {n["name"] for n in doc["nodes"]}
                        assert any(
                            name.startswith("collider_ground_t_")
                            or name.startswith("collider_buildings_t_")
                            for name in node_names
                        )
                    if f_entry["kind"] == "buildings_glb":
                        has_any_buildings = True
                        for node in doc["nodes"]:
                            mesh = doc["meshes"][node["mesh"]]
                            attrs = mesh["primitives"][0]["attributes"]
                            for req in (
                                "POSITION",
                                "NORMAL",
                                "TEXCOORD_0",
                                "_ARCHETYPE_ID",
                                "_ROOF_ID",
                                "_BUILDING_HEIGHT",
                                "_BUILDING_SEED",
                                "_HEIGHT_SOURCE",
                            ):
                                assert req in attrs
                elif f_entry["kind"] in ("trees_bin", "lamps_bin", "props_bin"):
                    raw = fpath.read_bytes()
                    magic, ver, stride, count, flags = BDIN_HEADER_STRUCT.unpack_from(raw, 0)
                    assert magic == BDIN_MAGIC
                    assert ver == 1
                    assert stride == BDIN_STRIDE
                    assert flags == 0
                    assert len(raw) == 16 + count * 24
                elif f_entry["kind"] == "roadgraph_json":
                    has_any_roadgraph = True
                    rg = json.loads(fpath.read_text(encoding="utf-8"))
                    rg_validator.validate(rg)
                    RoadGraph.model_validate(rg)
                    assert rg["traffic_side"] == "left"

            assert byte_sum == lod["total_bytes"]

    assert has_any_collider
    assert has_any_buildings
    assert has_any_roadgraph
    return manifest


def test_bake_fixture_determinism_and_budgets(tmp_path: Path) -> None:
    out1 = tmp_path / "run1"
    out2 = tmp_path / "run2"

    sum1 = bake_world(
        city_path=CITY_YAML,
        data_dir=FIXTURE_DATA_DIR,
        out_dir=out1,
        contracts_dir=CONTRACTS_DIR,
    )
    bake_world(
        city_path=CITY_YAML,
        data_dir=FIXTURE_DATA_DIR,
        out_dir=out2,
        contracts_dir=CONTRACTS_DIR,
    )

    assert sum1.max_snap_residual_m < 0.5
    assert sum1.clamped_dem_min_m >= -1.5
    assert sum1.peak_ram_mb > 0.0

    m1 = _validate_world_dir(out1, expect_meshopt=False)
    m2 = _validate_world_dir(out2, expect_meshopt=False)
    assert m1 == m2

    # Verify byte-identical determinism across all baked files
    files1 = sorted(p.relative_to(out1).as_posix() for p in out1.rglob("*") if p.is_file())
    files2 = sorted(p.relative_to(out2).as_posix() for p in out2.rglob("*") if p.is_file())
    assert files1 == files2
    for rel in files1:
        assert (out1 / rel).read_bytes() == (out2 / rel).read_bytes(), f"Non-deterministic {rel}"

    # Start-view ring around Gateway of India <= 25 MB (and fixture total <= 5 MB)
    gx, _, gz = latlon_to_local(18.9220, 72.8347, 18.955, 72.83)
    gtx, gtz = world_to_tile(gx, gz)
    ring_bytes = 0
    for tile in m1["tiles"]:
        if max(abs(tile["tx"] - gtx), abs(tile["tz"] - gtz)) <= 3:
            for lod_key in ("l0", "l1", "l2"):
                if tile["lods"].get(lod_key):
                    ring_bytes += tile["lods"][lod_key]["total_bytes"]
    assert ring_bytes <= 25 * 1024 * 1024
    assert sum1.total_bytes <= 5 * 1024 * 1024


def test_committed_world_fixture_is_valid_compressed_and_under_budget() -> None:
    if not WORLD_FIXTURE_DIR.is_dir():
        raise AssertionError(f"Missing committed world-fixture at {WORLD_FIXTURE_DIR}")
    total_bytes = sum(p.stat().st_size for p in WORLD_FIXTURE_DIR.rglob("*") if p.is_file())
    assert total_bytes <= 5 * 1024 * 1024
    _validate_world_dir(WORLD_FIXTURE_DIR, expect_meshopt=True)
