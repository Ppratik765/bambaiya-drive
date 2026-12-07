"""Geo projection, local frame, and tile addressing tests."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest
import yaml

from sb_pipeline.contracts import CityConfig
from sb_pipeline.geo import (
    latlon_to_local,
    latlon_to_utm,
    local_to_latlon,
    tile_to_bounds,
    tile_to_world_center,
    world_to_tile,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"
SAMPLE_POINTS_PATH = REPO_ROOT / "contracts" / "examples" / "geo-sample-points.json"

GATEWAY_LAT = 18.9220
GATEWAY_LON = 72.8347


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6_371_000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def test_round_trip_bbox_corners_and_gateway_of_india() -> None:
    """Round-trip lat/lon <-> EPSG:32643 <-> local frame within 1 m tolerance."""
    city = CityConfig.model_validate(yaml.safe_load(MUMBAI_YAML.read_text(encoding="utf-8")))
    bbox = city.bbox
    origin = city.origin

    assert bbox.south < GATEWAY_LAT < bbox.north
    assert bbox.west < GATEWAY_LON < bbox.east

    corners = [
        ("sw", bbox.south, bbox.west),
        ("se", bbox.south, bbox.east),
        ("nw", bbox.north, bbox.west),
        ("ne", bbox.north, bbox.east),
        ("gateway", GATEWAY_LAT, GATEWAY_LON),
    ]

    for label, lat, lon in corners:
        lx, ly, lz = latlon_to_local(
            lat, lon, origin.lat, origin.lon, elevation_m=12.5, crs=city.crs
        )
        assert ly == pytest.approx(12.5)
        rt_lat, rt_lon = local_to_latlon(lx, lz, origin.lat, origin.lon, crs=city.crs)
        err_m = _haversine_m(lat, lon, rt_lat, rt_lon)
        assert err_m < 1.0, f"{label} round-trip error {err_m} m exceeds 1.0 m"


def test_local_axis_directions_and_tile_addressing() -> None:
    """North maps to -z, east maps to +x, and tile bounds handle negative indices."""
    city = CityConfig.model_validate(yaml.safe_load(MUMBAI_YAML.read_text(encoding="utf-8")))
    origin = city.origin

    nx, _, nz = latlon_to_local(origin.lat + 0.01, origin.lon, origin.lat, origin.lon)
    ex, _, ez = latlon_to_local(origin.lat, origin.lon + 0.01, origin.lat, origin.lon)
    assert nz < -500.0
    assert abs(nx) < 50.0
    assert ex > 500.0
    assert abs(ez) < 50.0

    assert world_to_tile(0.0, 0.0, 256.0) == (0, 0)
    assert world_to_tile(255.99, 255.99, 256.0) == (0, 0)
    assert world_to_tile(256.0, -0.01, 256.0) == (1, -1)

    bounds = tile_to_bounds(-2, 3, 256.0)
    assert bounds.min_x == -512.0
    assert bounds.max_x == -256.0
    assert bounds.min_z == 768.0
    assert bounds.max_z == 1024.0
    cx, cz = tile_to_world_center(-2, 3, 256.0)
    assert cx == -384.0
    assert cz == 896.0


def test_shared_geo_sample_points_table() -> None:
    """Verify computed coordinates match the shared cross-language reference table."""
    data = json.loads(SAMPLE_POINTS_PATH.read_text(encoding="utf-8"))
    origin = data["origin"]
    tile_size_m = data["tile_size_m"]
    crs = data["crs"]

    for pt in data["points"]:
        easting, northing = latlon_to_utm(pt["lat"], pt["lon"], crs=crs)
        lx, _, lz = latlon_to_local(pt["lat"], pt["lon"], origin["lat"], origin["lon"], crs=crs)
        tx, tz = world_to_tile(lx, lz, tile_size_m)

        assert easting == pytest.approx(pt["easting_m"], abs=1e-3)
        assert northing == pytest.approx(pt["northing_m"], abs=1e-3)
        assert lx == pytest.approx(pt["local_x"], abs=1e-3)
        assert lz == pytest.approx(pt["local_z"], abs=1e-3)
        assert (tx, tz) == (pt["tx"], pt["tz"])
