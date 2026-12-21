"""Tests for compact vector map and left-hand navigation graph exporter."""

from __future__ import annotations

import gzip
import json
from pathlib import Path

from sb_pipeline.tiler.map_export import export_map_and_nav

REPO_ROOT = Path(__file__).resolve().parents[3]
CITY_YAML = REPO_ROOT / "cities" / "mumbai.yaml"
FIXTURE_DATA_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "validate"
PUBLIC_MAP_DIR = REPO_ROOT / "web" / "public" / "map"


def test_export_fixture_map_and_nav_contents_and_determinism(tmp_path: Path) -> None:
    out1 = tmp_path / "run1"
    out2 = tmp_path / "run2"
    s1 = export_map_and_nav(
        city_path=CITY_YAML, data_dir=FIXTURE_DATA_DIR, out_dir=out1, prefix="fixture"
    )
    export_map_and_nav(
        city_path=CITY_YAML, data_dir=FIXTURE_DATA_DIR, out_dir=out2, prefix="fixture"
    )

    assert s1.map_raw_bytes <= 200 * 1024
    assert s1.nav_raw_bytes <= 200 * 1024
    assert (out1 / "fixture-map.json").read_bytes() == (out2 / "fixture-map.json").read_bytes()
    assert (out1 / "fixture-nav.json").read_bytes() == (out2 / "fixture-nav.json").read_bytes()

    m = json.loads((out1 / "fixture-map.json").read_text(encoding="utf-8"))
    assert m["traffic_side"] == "left"
    assert len(m["areas"]) == 11
    assert len(m["landmarks"]) >= 1
    assert len(m["roads"]) >= 1

    nav = json.loads((out1 / "fixture-nav.json").read_text(encoding="utf-8"))
    assert nav["traffic_side"] == "left"
    assert len(nav["nodes"]) == s1.nav_nodes_count * 2
    assert len(nav["edges"]) == s1.nav_edges_count
    assert "names_hi" in nav and "names_mr" in nav
    assert s1.turn_restrictions_count == 1


def test_committed_map_assets_meet_budgets_and_have_landmarks() -> None:
    fx_map = PUBLIC_MAP_DIR / "fixture-map.json"
    fx_nav = PUBLIC_MAP_DIR / "fixture-nav.json"
    assert fx_map.is_file() and fx_nav.is_file()
    assert fx_map.stat().st_size + fx_nav.stat().st_size <= 200 * 1024

    w_map_gz = PUBLIC_MAP_DIR / "world-map.json.gz"
    w_nav_gz = PUBLIC_MAP_DIR / "world-nav.json.gz"
    if w_map_gz.is_file() and w_nav_gz.is_file():
        assert w_map_gz.stat().st_size + w_nav_gz.stat().st_size < 3 * 1024 * 1024
        world_map = json.loads(gzip.decompress(w_map_gz.read_bytes()).decode("utf-8"))
        assert world_map["traffic_side"] == "left"
        assert len(world_map["landmarks"]) == 14
        assert len(world_map["areas"]) == 11
        # Verify at least some roads carry multilingual Hindi or Marathi names
        assert any(r.get("hi") or r.get("mr") for r in world_map["roads"])

        world_nav = json.loads(gzip.decompress(w_nav_gz.read_bytes()).decode("utf-8"))
        assert world_nav["traffic_side"] == "left"
        assert len(world_nav["edges"]) > 10000
        assert len(world_nav["turn_restrictions"]) >= 50
        assert len(world_nav["signals"]) > 100
        assert len(world_nav["crossings"]) > 50
