"""Unit tests for left-hand traffic roadgraph construction and connectivity."""

from __future__ import annotations

from pathlib import Path

import pytest
import yaml
from shapely.geometry import box

from sb_pipeline.contracts import CityConfig
from sb_pipeline.geo import latlon_to_utm, utm_to_local
from sb_pipeline.roads.extract import (
    OsmExtractedData,
    RawCrossingNode,
    RawRestriction,
    RawRoadWay,
    RawSignalNode,
)
from sb_pipeline.roads.graph import build_road_graph, compute_connectivity_report

REPO_ROOT = Path(__file__).resolve().parents[3]
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"


def _load_mumbai_city() -> CityConfig:
    return CityConfig.model_validate(yaml.safe_load(MUMBAI_YAML.read_text(encoding="utf-8")))


def _local_xz_to_utm(x: float, z: float, city: CityConfig) -> tuple[float, float]:
    oe, on = latlon_to_utm(city.origin.lat, city.origin.lon, crs=city.crs)
    return oe + x, on - z


def test_left_hand_lane_offsets_north_and_east() -> None:
    """Two-way roads place forward lanes on the driver's left in (x east, z south)."""
    city = _load_mumbai_city()
    assert city.traffic_side == "left"

    p_south = _local_xz_to_utm(0.0, 100.0, city)
    p_origin = _local_xz_to_utm(0.0, 0.0, city)
    p_east = _local_xz_to_utm(100.0, 0.0, city)

    ns_road = RawRoadWay(
        osm_id=101,
        node_ids=(1, 2),
        coords_utm=(p_south, p_origin),
        highway="primary",
        name="North-South Ave",
        name_hi=None,
        name_mr=None,
        lanes=4,
        oneway=False,
        maxspeed_kph=50,
        surface="asphalt",
        lit=True,
        bridge=False,
        tunnel=False,
        layer=0,
        width_m=14.0,
        sidewalk="both",
        junction=None,
        ref=None,
    )
    ew_road = RawRoadWay(
        osm_id=102,
        node_ids=(2, 3),
        coords_utm=(p_origin, p_east),
        highway="secondary",
        name="East-West St",
        name_hi=None,
        name_mr=None,
        lanes=2,
        oneway=False,
        maxspeed_kph=40,
        surface="asphalt",
        lit=True,
        bridge=False,
        tunnel=False,
        layer=0,
        width_m=7.0,
        sidewalk=None,
        junction=None,
        ref=None,
    )
    clip_box = box(
        p_south[0] - 500,
        p_south[1] - 500,
        p_east[0] + 500,
        p_origin[1] + 500,
    )
    extracted = OsmExtractedData(
        roads=[ns_road, ew_road],
        rails=[],
        signals={2: RawSignalNode(osm_id=2, easting=p_origin[0], northing=p_origin[1])},
        crossings={
            2: RawCrossingNode(osm_id=2, easting=p_origin[0], northing=p_origin[1], controlled=True)
        },
        osm_lamps=[],
        restrictions=[
            RawRestriction(
                osm_id=9001,
                restriction="no_right_turn",
                from_way_id=101,
                via_node_id=2,
                to_way_id=102,
            )
        ],
        clip_box_utm=clip_box,
    )

    graph = build_road_graph(extracted, city)
    assert graph.traffic_side == "left"
    assert len(graph.signals) == 1
    assert len(graph.crossings) == 1
    assert len(graph.turn_restrictions) == 2  # 2 fwd lanes on 101 -> 1 fwd lane on 102

    # Northbound forward edges on road 101 (n-1 -> n-2) must be on the WEST side (x < 0)
    ns_fwd = [e for e in graph.edges if e.osm_id == 101 and e.from_node == "n-1"]
    ns_rev = [e for e in graph.edges if e.osm_id == 101 and e.from_node == "n-2"]
    assert len(ns_fwd) == 2
    assert len(ns_rev) == 2
    assert all(pt[0] < 0.0 for e in ns_fwd for pt in e.geometry)
    assert all(pt[0] > 0.0 for e in ns_rev for pt in e.geometry)

    # Eastbound forward edge on road 102 (n-2 -> n-3) must be on the NORTH side (z < 0)
    ew_fwd = [e for e in graph.edges if e.osm_id == 102 and e.from_node == "n-2"]
    ew_rev = [e for e in graph.edges if e.osm_id == 102 and e.from_node == "n-3"]
    assert len(ew_fwd) == 1
    assert len(ew_rev) == 1
    assert all(pt[2] < 0.0 for pt in ew_fwd[0].geometry)
    assert all(pt[2] > 0.0 for pt in ew_rev[0].geometry)


def test_right_hand_config_flips_offsets_and_oneway_respected() -> None:
    """Setting traffic_side='right' flips lateral offsets, and oneway emits single direction."""
    city = _load_mumbai_city().model_copy(update={"traffic_side": "right"})
    p_south = _local_xz_to_utm(0.0, 100.0, city)
    p_north = _local_xz_to_utm(0.0, 0.0, city)

    two_way = RawRoadWay(
        osm_id=201,
        node_ids=(10, 11),
        coords_utm=(p_south, p_north),
        highway="secondary",
        name=None,
        name_hi=None,
        name_mr=None,
        lanes=2,
        oneway=False,
        maxspeed_kph=40,
        surface=None,
        lit=False,
        bridge=False,
        tunnel=False,
        layer=0,
        width_m=7.0,
        sidewalk=None,
        junction=None,
        ref=None,
    )
    one_way = RawRoadWay(
        osm_id=202,
        node_ids=(11, 12),
        coords_utm=(p_north, _local_xz_to_utm(80.0, 0.0, city)),
        highway="tertiary",
        name=None,
        name_hi=None,
        name_mr=None,
        lanes=2,
        oneway=True,
        maxspeed_kph=30,
        surface=None,
        lit=False,
        bridge=False,
        tunnel=False,
        layer=0,
        width_m=6.5,
        sidewalk=None,
        junction=None,
        ref=None,
    )
    clip_box = box(p_south[0] - 500, p_south[1] - 500, p_north[0] + 500, p_north[1] + 500)
    extracted = OsmExtractedData(
        roads=[two_way, one_way],
        rails=[],
        signals={},
        crossings={},
        osm_lamps=[],
        restrictions=[],
        clip_box_utm=clip_box,
    )
    graph = build_road_graph(extracted, city)
    fwd = [e for e in graph.edges if e.osm_id == 201 and e.from_node == "n-10"]
    assert len(fwd) == 1
    assert fwd[0].side == "right"
    assert all(pt[0] > 0.0 for pt in fwd[0].geometry)

    oneway_edges = [e for e in graph.edges if e.osm_id == 202]
    assert len(oneway_edges) == 2
    assert all(e.from_node == "n-11" and e.to_node == "n-12" for e in oneway_edges)


def test_connectivity_report_detects_disconnected_island() -> None:
    """Connectivity report calculates largest WCC share and enumerates islands."""
    city = _load_mumbai_city()
    oe, on = latlon_to_utm(city.origin.lat, city.origin.lon, crs=city.crs)

    def _utm(x: float, z: float) -> tuple[float, float]:
        return oe + x, on - z

    main_road = RawRoadWay(
        osm_id=301,
        node_ids=(1, 2),
        coords_utm=(_utm(0.0, 0.0), _utm(200.0, 0.0)),
        highway="primary",
        name=None,
        name_hi=None,
        name_mr=None,
        lanes=2,
        oneway=False,
        maxspeed_kph=50,
        surface=None,
        lit=False,
        bridge=False,
        tunnel=False,
        layer=0,
        width_m=8.0,
        sidewalk=None,
        junction=None,
        ref=None,
    )
    island_road = RawRoadWay(
        osm_id=302,
        node_ids=(3, 4),
        coords_utm=(_utm(500.0, 500.0), _utm(550.0, 500.0)),
        highway="service",
        name=None,
        name_hi=None,
        name_mr=None,
        lanes=1,
        oneway=True,
        maxspeed_kph=20,
        surface=None,
        lit=False,
        bridge=False,
        tunnel=False,
        layer=0,
        width_m=3.0,
        sidewalk=None,
        junction=None,
        ref=None,
    )
    clip_box = box(oe - 1000, on - 1000, oe + 1000, on + 1000)
    extracted = OsmExtractedData(
        roads=[main_road, island_road],
        rails=[],
        signals={},
        crossings={},
        osm_lamps=[],
        restrictions=[],
        clip_box_utm=clip_box,
    )
    graph = build_road_graph(extracted, city)
    report = compute_connectivity_report(graph, threshold=0.95)
    assert report["component_count"] == 2
    assert len(report["islands"]) == 1
    assert report["islands"][0]["sample_osm_ids"] == [302]
    # 400 m directed on main_road vs 50 m on island -> 400 / 450 = 0.8889 < 0.95
    assert report["passes_threshold"] is False
    assert report["largest_component_share"] == pytest.approx(400.0 / 450.0, abs=1e-3)
    # Check local origin sanity
    lx, _, lz = utm_to_local(oe, on, oe, on)
    assert (lx, lz) == (0.0, 0.0)
