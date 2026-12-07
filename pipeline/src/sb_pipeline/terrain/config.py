"""Shared configuration, CRS bounds, HTTP, and DuckDB helpers for terrain & environment."""

from __future__ import annotations

import hashlib
import math
import os
from pathlib import Path
from typing import Any

import duckdb
import requests
import yaml
from pyproj import Transformer

from sb_pipeline.contracts import BBox, CityConfig

DEFAULT_MARGIN_M = 500.0
USER_AGENT = "BambaiyaDrive/0.1 (+https://github.com/Ppratik765/bambaiya-drive)"


def find_repo_root(start: Path | None = None) -> Path:
    """Locate the repository root containing ``cities/`` and ``contracts/``."""
    cur = (start or Path(__file__)).resolve()
    for candidate in (cur, *cur.parents):
        if (candidate / "cities").is_dir() and (candidate / "contracts").is_dir():
            return candidate
    return Path(__file__).resolve().parents[4]


def load_city_config(city_path: Path) -> CityConfig:
    """Load and validate a city YAML file against ``CityConfig``."""
    raw = yaml.safe_load(city_path.read_text(encoding="utf-8"))
    return CityConfig.model_validate(raw)


def load_areas_config(city_path: Path, city: CityConfig) -> list[dict[str, Any]]:
    """Load neighbourhood polygons and priors referenced by ``city.config_files.areas``."""
    areas_path = city_path.parent / city.config_files.areas
    raw = yaml.safe_load(areas_path.read_text(encoding="utf-8"))
    return list(raw.get("areas", []))


def bbox_to_utm_bounds(
    bbox: BBox,
    margin_m: float = 0.0,
    crs: str = "EPSG:32643",
) -> tuple[float, float, float, float]:
    """Project a WGS84 BBox to ``crs`` and expand by ``margin_m`` on all sides."""
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    corners_lon = [bbox.west, bbox.east, bbox.west, bbox.east]
    corners_lat = [bbox.south, bbox.south, bbox.north, bbox.north]
    xs, ys = to_utm.transform(corners_lon, corners_lat)
    return (
        min(xs) - margin_m,
        min(ys) - margin_m,
        max(xs) + margin_m,
        max(ys) + margin_m,
    )


def utm_bounds_to_wgs84(
    bounds_utm: tuple[float, float, float, float],
    crs: str = "EPSG:32643",
) -> BBox:
    """Convert ``(min_x, min_y, max_x, max_y)`` in ``crs`` to a covering WGS84 ``BBox``."""
    to_ll = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)
    min_x, min_y, max_x, max_y = bounds_utm
    lons, lats = to_ll.transform(
        [min_x, max_x, min_x, max_x],
        [min_y, min_y, max_y, max_y],
    )
    return BBox(
        south=min(lats),
        north=max(lats),
        west=min(lons),
        east=max(lons),
    )


def snap_grid_bounds(
    bounds_utm: tuple[float, float, float, float],
    res_m: float,
) -> tuple[float, float, float, float, int, int]:
    """Snap UTM bounds outward to integer multiples of ``res_m`` and return grid dimensions."""
    if res_m <= 0:
        raise ValueError("res_m must be positive")
    min_x, min_y, max_x, max_y = bounds_utm
    snapped_min_x = math.floor(min_x / res_m) * res_m
    snapped_min_y = math.floor(min_y / res_m) * res_m
    snapped_max_x = math.ceil(max_x / res_m) * res_m
    snapped_max_y = math.ceil(max_y / res_m) * res_m
    width = max(1, round((snapped_max_x - snapped_min_x) / res_m))
    height = max(1, round((snapped_max_y - snapped_min_y) / res_m))
    return (
        snapped_min_x,
        snapped_min_y,
        snapped_min_x + width * res_m,
        snapped_min_y + height * res_m,
        width,
        height,
    )


def stable_seed(identifier: str) -> int:
    """Compute a deterministic uint32 seed from a stable string identifier."""
    digest = hashlib.blake2b(identifier.encode("utf-8"), digest_size=4).digest()
    return int.from_bytes(digest, "little")


def http_session() -> requests.Session:
    """Create a ``requests.Session`` with a descriptive pipeline User-Agent."""
    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT})
    return session


def download_cached(
    url: str,
    dest: Path,
    session: requests.Session | None = None,
    timeout_s: float = 120.0,
) -> Path:
    """Stream-download ``url`` to ``dest`` atomically if not already cached."""
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    own_session = session is None
    sess = session or http_session()
    try:
        with sess.get(url, stream=True, timeout=timeout_s) as resp:
            resp.raise_for_status()
            with tmp.open("wb") as fh:
                for chunk in resp.iter_content(chunk_size=1024 * 1024):
                    if chunk:
                        fh.write(chunk)
        tmp.replace(dest)
    finally:
        if tmp.exists():
            tmp.unlink(missing_ok=True)
        if own_session:
            sess.close()
    return dest


def setup_duckdb_s3(con: duckdb.DuckDBPyConnection, memory_limit: str = "2GB") -> None:
    """Configure DuckDB memory limits, HTTPFS, and CA certificates for public S3 access."""
    con.execute(f"SET memory_limit='{memory_limit}';")
    con.execute("SET threads=2;")
    con.execute("INSTALL httpfs; LOAD httpfs;")
    con.execute("SET s3_region='us-west-2';")
    con.execute("SET httpfs_client_implementation='httplib';")
    ca_file = os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE")
    if ca_file and Path(ca_file).is_file():
        escaped = ca_file.replace("'", "''")
        con.execute(f"SET ca_cert_file='{escaped}';")
        con.execute("SET enable_server_cert_verification=true;")
