"""Coordinate transforms and tile addressing for Bambaiya Drive."""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from pyproj import Transformer

DEFAULT_CRS = "EPSG:32643"
DEFAULT_TILE_SIZE_M = 256.0


@dataclass(frozen=True, slots=True)
class TileBounds:
    """Axis-aligned local tile bounds in metres."""

    tx: int
    tz: int
    min_x: float
    max_x: float
    min_z: float
    max_z: float


@lru_cache(maxsize=8)
def _get_transformers(crs: str) -> tuple[Transformer, Transformer]:
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    to_latlon = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)
    return to_utm, to_latlon


def latlon_to_utm(lat: float, lon: float, crs: str = DEFAULT_CRS) -> tuple[float, float]:
    """Convert WGS84 latitude/longitude degrees to projected (easting_m, northing_m)."""
    to_utm, _ = _get_transformers(crs)
    easting, northing = to_utm.transform(lon, lat)
    return float(easting), float(northing)


def utm_to_latlon(easting: float, northing: float, crs: str = DEFAULT_CRS) -> tuple[float, float]:
    """Convert projected (easting_m, northing_m) to WGS84 (lat, lon) degrees."""
    _, to_latlon = _get_transformers(crs)
    lon, lat = to_latlon.transform(easting, northing)
    return float(lat), float(lon)


def utm_to_local(
    easting: float,
    northing: float,
    origin_easting: float,
    origin_northing: float,
    elevation_m: float = 0.0,
) -> tuple[float, float, float]:
    """Convert UTM metres to runtime local Cartesian frame (x east, y up, z south)."""
    x = easting - origin_easting
    y = elevation_m
    z = -(northing - origin_northing)
    return x, y, z


def local_to_utm(
    x: float,
    z: float,
    origin_easting: float,
    origin_northing: float,
) -> tuple[float, float]:
    """Convert runtime local (x, z) metres back to UTM (easting_m, northing_m)."""
    easting = origin_easting + x
    northing = origin_northing - z
    return easting, northing


def latlon_to_local(
    lat: float,
    lon: float,
    origin_lat: float,
    origin_lon: float,
    elevation_m: float = 0.0,
    crs: str = DEFAULT_CRS,
) -> tuple[float, float, float]:
    """Convert WGS84 (lat, lon) to runtime local (x, y, z) metres relative to origin."""
    origin_easting, origin_northing = latlon_to_utm(origin_lat, origin_lon, crs=crs)
    easting, northing = latlon_to_utm(lat, lon, crs=crs)
    return utm_to_local(easting, northing, origin_easting, origin_northing, elevation_m=elevation_m)


def local_to_latlon(
    x: float,
    z: float,
    origin_lat: float,
    origin_lon: float,
    crs: str = DEFAULT_CRS,
) -> tuple[float, float]:
    """Convert runtime local (x, z) metres back to WGS84 (lat, lon) degrees."""
    origin_easting, origin_northing = latlon_to_utm(origin_lat, origin_lon, crs=crs)
    easting, northing = local_to_utm(x, z, origin_easting, origin_northing)
    return utm_to_latlon(easting, northing, crs=crs)


def world_to_tile(x: float, z: float, tile_size_m: float = DEFAULT_TILE_SIZE_M) -> tuple[int, int]:
    """Map local world (x, z) metres to integer tile coordinates (tx, tz)."""
    if tile_size_m <= 0:
        raise ValueError("tile_size_m must be positive")
    return math.floor(x / tile_size_m), math.floor(z / tile_size_m)


def tile_to_bounds(tx: int, tz: int, tile_size_m: float = DEFAULT_TILE_SIZE_M) -> TileBounds:
    """Return local world bounds in metres for tile (tx, tz)."""
    if tile_size_m <= 0:
        raise ValueError("tile_size_m must be positive")
    min_x = tx * tile_size_m
    min_z = tz * tile_size_m
    return TileBounds(
        tx=tx,
        tz=tz,
        min_x=min_x,
        max_x=min_x + tile_size_m,
        min_z=min_z,
        max_z=min_z + tile_size_m,
    )


def tile_to_world_center(
    tx: int, tz: int, tile_size_m: float = DEFAULT_TILE_SIZE_M
) -> tuple[float, float]:
    """Return the local world (x, z) centre of tile (tx, tz) in metres."""
    bounds = tile_to_bounds(tx, tz, tile_size_m=tile_size_m)
    return (bounds.min_x + bounds.max_x) * 0.5, (bounds.min_z + bounds.max_z) * 0.5
