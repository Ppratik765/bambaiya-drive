"""Terrain extraction and configuration utilities for Bambaiya Drive."""

from sb_pipeline.terrain.config import (
    DEFAULT_MARGIN_M,
    bbox_to_utm_bounds,
    download_cached,
    find_repo_root,
    http_session,
    load_areas_config,
    load_city_config,
    setup_duckdb_s3,
    snap_grid_bounds,
    stable_seed,
    utm_bounds_to_wgs84,
)
from sb_pipeline.terrain.dem import build_dem

__all__ = [
    "DEFAULT_MARGIN_M",
    "bbox_to_utm_bounds",
    "build_dem",
    "download_cached",
    "find_repo_root",
    "http_session",
    "load_areas_config",
    "load_city_config",
    "setup_duckdb_s3",
    "snap_grid_bounds",
    "stable_seed",
    "utm_bounds_to_wgs84",
]
