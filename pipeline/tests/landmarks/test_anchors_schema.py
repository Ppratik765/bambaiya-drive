"""Schema validation, drift check, and landmark ID parity tests for landmark_anchors.yaml."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
import yaml
from jsonschema import Draft202012Validator, FormatChecker
from pydantic import ValidationError

from sb_pipeline.contracts import LandmarksConfig
from sb_pipeline.landmarks import LandmarkAnchorsConfig

REPO_ROOT = Path(__file__).resolve().parents[3]
ANCHORS_YAML = REPO_ROOT / "cities" / "mumbai" / "landmark_anchors.yaml"
LANDMARKS_YAML = REPO_ROOT / "cities" / "mumbai" / "landmarks.yaml"
ANCHORS_SCHEMA = (
    REPO_ROOT / "pipeline" / "src" / "sb_pipeline" / "landmarks" / "landmark_anchors.schema.json"
)


def _resolve_node(node: dict[str, Any], defs: dict[str, Any]) -> tuple[dict[str, Any], bool]:
    nullable = False
    cur = dict(node)
    while "$ref" in cur:
        key = cur["$ref"].removeprefix("#/$defs/")
        cur = dict(defs[key])
    if "anyOf" in cur:
        non_null = [v for v in cur["anyOf"] if v.get("type") != "null"]
        nullable = len(non_null) < len(cur["anyOf"])
        assert len(non_null) == 1
        resolved, inner_null = _resolve_node(non_null[0], defs)
        return resolved, nullable or inner_null
    t = cur.get("type")
    if isinstance(t, list) and "null" in t:
        nullable = True
        non_null_t = [x for x in t if x != "null"]
        assert len(non_null_t) == 1
        cur["type"] = non_null_t[0]
    return cur, nullable


def _assert_matches(
    hand: dict[str, Any],
    hand_defs: dict[str, Any],
    pyd: dict[str, Any],
    pyd_defs: dict[str, Any],
    path: str,
) -> None:
    h, h_null = _resolve_node(hand, hand_defs)
    p, p_null = _resolve_node(pyd, pyd_defs)
    assert h_null == p_null, f"Nullability drift at {path}: {h_null} != {p_null}"
    assert h.get("type") == p.get("type"), (
        f"Type drift at {path}: {h.get('type')} != {p.get('type')}"
    )
    if "enum" in h or "enum" in p:
        assert set(h.get("enum", [])) == set(p.get("enum", [])), f"Enum drift at {path}"
    if h.get("type") == "object":
        hp = h.get("properties", {})
        pp = p.get("properties", {})
        assert set(hp) == set(pp), f"Property drift at {path}: {set(hp) ^ set(pp)}"
        h_req = set(h.get("required", []))
        p_req = set(p.get("required", []))
        assert h_req == p_req, f"Required drift at {path}: {h_req} vs {p_req}"
        for k in sorted(hp):
            _assert_matches(hp[k], hand_defs, pp[k], pyd_defs, f"{path}.{k}")
    if h.get("type") == "array" and "items" in h and "items" in p:
        _assert_matches(h["items"], hand_defs, p["items"], pyd_defs, f"{path}[]")


def test_landmark_anchors_yaml_validates_and_covers_all_landmarks() -> None:
    schema = json.loads(ANCHORS_SCHEMA.read_text(encoding="utf-8"))
    raw = yaml.safe_load(ANCHORS_YAML.read_text(encoding="utf-8"))
    Draft202012Validator(schema, format_checker=FormatChecker()).validate(raw)
    anchors_cfg = LandmarkAnchorsConfig.model_validate(raw)

    lm_cfg = LandmarksConfig.model_validate(yaml.safe_load(LANDMARKS_YAML.read_text("utf-8")))
    lm_ids = [lm.id for lm in lm_cfg.landmarks]
    anchor_ids = [a.id for a in anchors_cfg.anchors]

    assert len(anchor_ids) == 14
    assert len(set(anchor_ids)) == 14
    assert set(anchor_ids) == set(lm_ids)


def test_landmark_anchors_pydantic_matches_json_schema() -> None:
    hand = json.loads(ANCHORS_SCHEMA.read_text(encoding="utf-8"))
    pyd = LandmarkAnchorsConfig.model_json_schema(by_alias=True)
    _assert_matches(hand, hand.get("$defs", {}), pyd, pyd.get("$defs", {}), "landmark_anchors")


def test_landmark_anchors_rejects_invalid_kind_or_extra_field() -> None:
    raw = yaml.safe_load(ANCHORS_YAML.read_text(encoding="utf-8"))
    bad = dict(raw)
    bad_anchor = dict(raw["anchors"][0], kind="spaceship")
    bad["anchors"] = [bad_anchor]
    with pytest.raises(ValidationError):
        LandmarkAnchorsConfig.model_validate(bad)
