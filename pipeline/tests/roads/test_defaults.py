"""Unit tests for OSM road/rail tag parsers, defaults, and lamp classification."""

from __future__ import annotations

import math

import pytest

from sb_pipeline.roads.defaults import (
    classify_lamp_style,
    compute_elevation_transitions,
    normalize_highway,
    normalize_railway,
    normalize_yaw_rad,
    parse_gauge_mm,
    parse_lanes,
    parse_layer,
    parse_lit,
    parse_maxspeed_kph,
    parse_oneway,
    parse_tracks,
    parse_turn_restriction,
    parse_width_m,
    stable_seed_u32,
)


def test_normalize_highway_and_railway() -> None:
    """Valid enum classes pass through and unsupported tags return None."""
    assert normalize_highway("primary") == "primary"
    assert normalize_highway("ROAD") == "unclassified"
    assert normalize_highway("construction") is None
    assert normalize_railway("subway") == "subway"
    assert normalize_railway("abandoned") is None


def test_parse_oneway_and_reverse() -> None:
    """OSM oneway=-1 signals one-way traffic in reverse digitised order."""
    assert parse_oneway({"oneway": "-1"}, "tertiary", None) == (True, True)
    assert parse_oneway({"oneway": "yes"}, "residential", None) == (True, False)
    assert parse_oneway({}, "motorway", None) == (True, False)
    assert parse_oneway({}, "primary", "roundabout") == (True, False)
    assert parse_oneway({"oneway": "no"}, "primary", "roundabout") == (False, False)


def test_lanes_width_and_speed_defaults() -> None:
    """Explicit tags override defaults, and defaults match ADR-0004."""
    assert parse_lanes({}, "primary", oneway=False) == 4
    assert parse_lanes({}, "primary", oneway=True) == 2
    assert parse_lanes({"lanes": "6"}, "primary", oneway=False) == 6

    assert parse_width_m({}, "primary", lanes=4) == pytest.approx(16.0)
    assert parse_width_m({"width": "12.5 m"}, "primary", lanes=4) == pytest.approx(12.5)
    assert parse_width_m({"width": "40 ft"}, "secondary", lanes=2) == pytest.approx(12.19)

    assert parse_maxspeed_kph({}, "primary") == 50
    assert parse_maxspeed_kph({"maxspeed": "30 mph"}, "primary") == 48
    assert parse_maxspeed_kph({"maxspeed": "200"}, "motorway") == 140
    assert parse_maxspeed_kph({"maxspeed": "2"}, "service") == 5


def test_layer_lit_and_elevation_transitions() -> None:
    """Bridge/tunnel defaults and flyover transition ramp lengths behave cleanly."""
    assert parse_layer({}, bridge=True, tunnel=False) == 1
    assert parse_layer({}, bridge=False, tunnel=True) == -1
    assert parse_layer({"layer": "2"}, bridge=True, tunnel=False) == 2
    assert parse_lit({"lit": "yes"}) is True
    assert parse_lit({}) is False

    assert compute_elevation_transitions(
        length_m=100.0,
        bridge=False,
        layer=0,
        start_connects_ground=True,
        end_connects_ground=True,
    ) == (None, None)

    s_m, e_m = compute_elevation_transitions(
        length_m=200.0,
        bridge=True,
        layer=1,
        start_connects_ground=True,
        end_connects_ground=False,
    )
    assert s_m == pytest.approx(50.0)
    assert e_m == pytest.approx(0.0)

    short_s, short_e = compute_elevation_transitions(
        length_m=20.0,
        bridge=True,
        layer=1,
        start_connects_ground=True,
        end_connects_ground=True,
    )
    assert short_s == pytest.approx(9.0)
    assert short_e == pytest.approx(9.0)


def test_rail_turn_restriction_and_lamps_helpers() -> None:
    """Rail gauges, turn restrictions, lamp styles, and uint32 seeds are deterministic."""
    assert parse_gauge_mm({}, "rail") == 1676
    assert parse_gauge_mm({"gauge": "1435"}, "subway") == 1435
    assert parse_tracks({"tracks": "4"}) == 4

    assert parse_turn_restriction({"restriction": "no_left_turn"}) == "no_left_turn"
    assert (
        parse_turn_restriction({"restriction:motorcar": "no_u_turn @ (08:00-20:00)"}) == "no_u_turn"
    )
    assert parse_turn_restriction({"restriction": "no_entry"}) is None

    style, h = classify_lamp_style(
        road_name="Netaji Subhash Chandra Bose Road",
        highway="primary",
        lanes=4,
    )
    assert (style, h) == ("marine_drive", 8.5)
    assert classify_lamp_style(
        road_name="Dr Dadabhai Naoroji Road", highway="primary", lanes=4
    ) == (
        "arterial_twin",
        10.0,
    )

    s1 = stable_seed_u32("osm-lamp-123")
    s2 = stable_seed_u32("osm-lamp-123")
    assert s1 == s2
    assert 0 <= s1 <= 4_294_967_295
    assert 0.0 <= normalize_yaw_rad(-0.5) < 2.0 * math.pi
