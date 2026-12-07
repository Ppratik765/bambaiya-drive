"""Contract schema validation and Pydantic drift tests."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import jsonschema
import pytest
import yaml
from jsonschema import Draft202012Validator, FormatChecker
from pydantic import ValidationError

from sb_pipeline.contracts import CONTRACT_MODELS, BuildingRecord, CityConfig, LandmarksConfig

REPO_ROOT = Path(__file__).resolve().parents[2]
CONTRACTS_DIR = REPO_ROOT / "contracts"
EXAMPLES_DIR = CONTRACTS_DIR / "examples"
CITIES_DIR = REPO_ROOT / "cities"

SCHEMA_NAMES = sorted(
    p.name.removesuffix(".schema.json") for p in CONTRACTS_DIR.glob("*.schema.json")
)


def _resolve_node(node: dict[str, Any], defs: dict[str, Any]) -> tuple[dict[str, Any], bool]:
    """Resolve $ref and nullable anyOf wrappers into a canonical node + is_nullable flag."""
    nullable = False
    current = dict(node)
    while "$ref" in current:
        ref = current["$ref"]
        assert ref.startswith("#/$defs/"), f"Unsupported $ref: {ref}"
        key = ref.removeprefix("#/$defs/")
        current = dict(defs[key])

    if "anyOf" in current:
        variants = current["anyOf"]
        non_null = [v for v in variants if v.get("type") != "null"]
        nullable = len(non_null) < len(variants)
        assert len(non_null) == 1, f"Unsupported union in schema: {current}"
        resolved, inner_nullable = _resolve_node(non_null[0], defs)
        return resolved, nullable or inner_nullable

    node_type = current.get("type")
    if isinstance(node_type, list) and "null" in node_type:
        nullable = True
        non_null_types = [t for t in node_type if t != "null"]
        assert len(non_null_types) == 1, f"Unsupported type list: {current}"
        current["type"] = non_null_types[0]

    return current, nullable


def _assert_schema_node_matches(
    hand_node: dict[str, Any],
    hand_defs: dict[str, Any],
    pyd_node: dict[str, Any],
    pyd_defs: dict[str, Any],
    path: str,
) -> None:
    """Recursively assert properties, required fields, nullability, and enums match."""
    h, h_null = _resolve_node(hand_node, hand_defs)
    p, p_null = _resolve_node(pyd_node, pyd_defs)

    assert h_null == p_null, f"Nullability drift at {path}: hand={h_null} vs pydantic={p_null}"
    assert h.get("type") == p.get("type"), (
        f"Type drift at {path}: hand={h.get('type')} vs pydantic={p.get('type')}"
    )

    if "enum" in h or "enum" in p:
        assert set(h.get("enum", [])) == set(p.get("enum", [])), (
            f"Enum drift at {path}: hand={h.get('enum')} vs pydantic={p.get('enum')}"
        )

    if h.get("type") == "object":
        h_props = h.get("properties", {})
        p_props = p.get("properties", {})
        assert set(h_props.keys()) == set(p_props.keys()), (
            f"Property keys drift at {path}: "
            f"only_in_schema={set(h_props) - set(p_props)}, "
            f"only_in_model={set(p_props) - set(h_props)}"
        )
        assert set(h.get("required", [])) == set(p.get("required", [])), (
            f"Required fields drift at {path}: "
            f"hand={set(h.get('required', []))} vs pydantic={set(p.get('required', []))}"
        )
        for prop_name in sorted(h_props):
            _assert_schema_node_matches(
                h_props[prop_name],
                hand_defs,
                p_props[prop_name],
                pyd_defs,
                f"{path}.{prop_name}",
            )

    if h.get("type") == "array" and "items" in h and "items" in p:
        _assert_schema_node_matches(
            h["items"],
            hand_defs,
            p["items"],
            pyd_defs,
            f"{path}[]",
        )


def test_all_schemas_have_models_and_examples() -> None:
    """Ensure every schema in contracts/ has a Pydantic model and an example file."""
    assert len(SCHEMA_NAMES) == 13
    assert set(CONTRACT_MODELS.keys()) == set(SCHEMA_NAMES)
    for name in SCHEMA_NAMES:
        assert (EXAMPLES_DIR / f"{name}.example.json").is_file(), f"Missing example for {name}"


@pytest.mark.parametrize("name", SCHEMA_NAMES)
def test_example_validates_against_schema_and_model(name: str) -> None:
    """Validate every example payload against both JSON Schema and Pydantic v2."""
    schema = json.loads((CONTRACTS_DIR / f"{name}.schema.json").read_text(encoding="utf-8"))
    example = json.loads((EXAMPLES_DIR / f"{name}.example.json").read_text(encoding="utf-8"))

    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    validator.validate(example)

    model_cls = CONTRACT_MODELS[name]
    parsed = model_cls.model_validate(example)
    dumped = parsed.model_dump(by_alias=True, exclude_unset=True)
    validator.validate(dumped)


@pytest.mark.parametrize("name", SCHEMA_NAMES)
def test_pydantic_models_do_not_drift_from_json_schema(name: str) -> None:
    """Fail if any Pydantic model drifts from its canonical contracts/*.schema.json."""
    hand_schema = json.loads((CONTRACTS_DIR / f"{name}.schema.json").read_text(encoding="utf-8"))
    pyd_schema = CONTRACT_MODELS[name].model_json_schema(by_alias=True)

    _assert_schema_node_matches(
        hand_schema,
        hand_schema.get("$defs", {}),
        pyd_schema,
        pyd_schema.get("$defs", {}),
        name,
    )


def test_city_and_landmarks_yaml_conform_to_contracts() -> None:
    """Validate cities/mumbai.yaml and cities/mumbai/landmarks.yaml against contracts."""
    city_schema = json.loads((CONTRACTS_DIR / "city.schema.json").read_text(encoding="utf-8"))
    city_data = yaml.safe_load((CITIES_DIR / "mumbai.yaml").read_text(encoding="utf-8"))
    Draft202012Validator(city_schema, format_checker=FormatChecker()).validate(city_data)
    city = CityConfig.model_validate(city_data)
    assert city.traffic_side == "left"
    assert city.crs == "EPSG:32643"

    lm_schema = json.loads((CONTRACTS_DIR / "landmarks.schema.json").read_text(encoding="utf-8"))
    lm_data = yaml.safe_load((CITIES_DIR / "mumbai" / "landmarks.yaml").read_text(encoding="utf-8"))
    Draft202012Validator(lm_schema, format_checker=FormatChecker()).validate(lm_data)
    lm = LandmarksConfig.model_validate(lm_data)
    assert len(lm.landmarks) >= 12


def test_invalid_contract_payloads_fail_validation() -> None:
    """Ensure strict validation rejects bad enums and extra unknown fields."""
    bldg_schema = json.loads((CONTRACTS_DIR / "buildings.schema.json").read_text(encoding="utf-8"))
    bldg_example = json.loads((EXAMPLES_DIR / "buildings.example.json").read_text(encoding="utf-8"))

    bad_enum = dict(bldg_example, archetype="spaceship")
    with pytest.raises(jsonschema.ValidationError):
        Draft202012Validator(bldg_schema).validate(bad_enum)
    with pytest.raises(ValidationError):
        BuildingRecord.model_validate(bad_enum)

    extra_prop = dict(bldg_example, unexpected_field=123)
    with pytest.raises(jsonschema.ValidationError):
        Draft202012Validator(bldg_schema).validate(extra_prop)
    with pytest.raises(ValidationError):
        BuildingRecord.model_validate(extra_prop)
