"""Overture Maps discovery, STAC index lookup, and cached DuckDB extraction."""

from __future__ import annotations

import logging
import os
import xml.etree.ElementTree as ET
from pathlib import Path

import duckdb
import requests

from sb_pipeline.contracts import BBox

logger = logging.getLogger(__name__)

DEFAULT_OVERTURE_RELEASE = "2026-11-18.0"
OVERTURE_S3_LIST_URL = (
    "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
    "?list-type=2&prefix=release/&delimiter=/"
)
OVERTURE_STAC_INDEX_URL = "https://stac.overturemaps.org/{release}/collections.parquet"
USER_AGENT = "BambaiyaDrive-Pipeline/0.1 (open-data-city-builder)"


def discover_latest_overture_release(timeout_s: float = 20.0) -> str:
    """Return the newest reachable Overture Maps release identifier from S3."""
    try:
        resp = requests.get(
            OVERTURE_S3_LIST_URL,
            headers={"User-Agent": USER_AGENT},
            timeout=timeout_s,
        )
        resp.raise_for_status()
        root = ET.fromstring(resp.text)
        ns = {"s3": "http://s3.amazonaws.com/doc/2006-03-01/"}
        prefixes = sorted(
            p.text for p in root.findall(".//s3:CommonPrefixes/s3:Prefix", ns) if p.text
        )
        if prefixes:
            return prefixes[-1].strip("/").split("/")[-1]
    except Exception as exc:  # noqa: BLE001
        logger.warning(
            "Failed to query Overture S3 release list (%s); using pinned %s",
            exc,
            DEFAULT_OVERTURE_RELEASE,
        )
    return DEFAULT_OVERTURE_RELEASE


def _configure_duckdb(con: duckdb.DuckDBPyConnection, memory_limit: str = "2GB") -> None:
    """Configure DuckDB memory limits and Windows-safe httpfs TLS settings."""
    con.execute(f"SET memory_limit='{memory_limit}'")
    con.execute("SET threads=4")
    con.execute("INSTALL httpfs; LOAD httpfs;")
    con.execute("SET httpfs_client_implementation='httplib';")
    ca_file = os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE")
    if ca_file and Path(ca_file).is_file():
        escaped = ca_file.replace("\\", "/").replace("'", "''")
        con.execute(f"SET ca_cert_file='{escaped}';")
    con.execute("SET s3_region='us-west-2';")


def ensure_stac_index(
    release: str,
    cache_dir: Path,
    force: bool = False,
    timeout_s: float = 30.0,
) -> Path:
    """Download and cache Overture's release STAC collections.parquet index."""
    index_path = cache_dir / release / "collections.parquet"
    if index_path.is_file() and not force:
        return index_path
    index_path.parent.mkdir(parents=True, exist_ok=True)
    url = OVERTURE_STAC_INDEX_URL.format(release=release)
    resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=timeout_s)
    resp.raise_for_status()
    index_path.write_bytes(resp.content)
    return index_path


def find_overture_parquet_urls(
    index_path: Path,
    bbox: BBox,
    collections: tuple[str, ...] = ("building", "building_part", "place"),
) -> dict[str, list[str]]:
    """Query the local STAC index for AWS GeoParquet URLs intersecting bbox."""
    con = duckdb.connect()
    try:
        con.execute("SET memory_limit='512MB'")
        idx_str = str(index_path).replace("\\", "/").replace("'", "''")
        cols_sql = ", ".join(f"'{c}'" for c in collections)
        rows = con.execute(
            f"""
            SELECT collection, assets.aws.href
            FROM read_parquet('{idx_str}')
            WHERE collection IN ({cols_sql})
              AND bbox.xmin <= ? AND bbox.xmax >= ?
              AND bbox.ymin <= ? AND bbox.ymax >= ?
            ORDER BY collection, assets.aws.href
            """,
            [bbox.east, bbox.west, bbox.north, bbox.south],
        ).fetchall()
    finally:
        con.close()

    urls: dict[str, list[str]] = {c: [] for c in collections}
    for col, href in rows:
        if href:
            urls.setdefault(col, []).append(str(href))
    return urls


def _sql_url_list(urls: list[str]) -> str:
    quoted = ", ".join("'" + u.replace("'", "''") + "'" for u in urls)
    return f"[{quoted}]"


def _fetch_collection_to_parquet(
    con: duckdb.DuckDBPyConnection,
    urls: list[str],
    bbox: BBox,
    out_path: Path,
    select_expr: str,
) -> None:
    """Query remote Overture GeoParquet files for bbox and write local Parquet."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(".tmp.parquet")
    out_sql = str(tmp_path).replace("\\", "/").replace("'", "''")
    urls_sql = _sql_url_list(urls)
    con.execute(
        f"""
        COPY (
            SELECT {select_expr}
            FROM read_parquet({urls_sql})
            WHERE bbox.xmin <= ? AND bbox.xmax >= ?
              AND bbox.ymin <= ? AND bbox.ymax >= ?
        ) TO '{out_sql}' (FORMAT PARQUET, COMPRESSION ZSTD)
        """,
        [bbox.east, bbox.west, bbox.north, bbox.south],
    )
    tmp_path.replace(out_path)


def fetch_overture_bbox(
    bbox: BBox,
    raw_dir: Path,
    scope: str,
    release: str = DEFAULT_OVERTURE_RELEASE,
    memory_limit: str = "2GB",
    force: bool = False,
) -> dict[str, Path]:
    """Fetch Overture building, building_part, and place slices for bbox with local caching."""
    release_dir = raw_dir / release
    paths = {
        "building": release_dir / f"{scope}_buildings.parquet",
        "building_part": release_dir / f"{scope}_building_parts.parquet",
        "place": release_dir / f"{scope}_places.parquet",
    }
    if not force and all(p.is_file() for p in paths.values()):
        logger.info("Using cached Overture raw extracts in %s", release_dir)
        return paths

    index_path = ensure_stac_index(release=release, cache_dir=raw_dir, force=force)
    urls_by_col = find_overture_parquet_urls(index_path=index_path, bbox=bbox)

    con = duckdb.connect()
    try:
        _configure_duckdb(con, memory_limit=memory_limit)

        if force or not paths["building"].is_file():
            b_urls = urls_by_col.get("building", [])
            if not b_urls:
                raise RuntimeError(f"No Overture building Parquet files intersect bbox {bbox}")
            _fetch_collection_to_parquet(
                con=con,
                urls=b_urls,
                bbox=bbox,
                out_path=paths["building"],
                select_expr=(
                    "id, names, sources, height, min_height, num_floors, min_floor, "
                    "class, subtype, roof_shape, roof_material, has_parts, geometry"
                ),
            )

        if force or not paths["building_part"].is_file():
            bp_urls = urls_by_col.get("building_part", [])
            if not bp_urls:
                raise RuntimeError(f"No Overture building_part Parquet files intersect bbox {bbox}")
            _fetch_collection_to_parquet(
                con=con,
                urls=bp_urls,
                bbox=bbox,
                out_path=paths["building_part"],
                select_expr=(
                    "id, building_id, names, sources, height, min_height, num_floors, "
                    "min_floor, roof_shape, roof_material, geometry"
                ),
            )

        if force or not paths["place"].is_file():
            p_urls = urls_by_col.get("place", [])
            if not p_urls:
                raise RuntimeError(f"No Overture place Parquet files intersect bbox {bbox}")
            _fetch_collection_to_parquet(
                con=con,
                urls=p_urls,
                bbox=bbox,
                out_path=paths["place"],
                select_expr=(
                    "id, names, confidence, operating_status, basic_category, "
                    "taxonomy, sources, geometry"
                ),
            )
    finally:
        con.close()

    return paths
