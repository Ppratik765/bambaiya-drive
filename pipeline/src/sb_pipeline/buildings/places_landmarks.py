"""Overture Places extraction, building linkage, and hero landmark resolution."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import geopandas as gpd
import pandas as pd
import yaml
from shapely.geometry import Point, box
from shapely.strtree import STRtree

from sb_pipeline.buildings.geometry import (
    extract_lang_name,
    extract_primary_name,
)
from sb_pipeline.contracts import BBox, CityConfig, LandmarksConfig
from sb_pipeline.landmarks.resolver import load_anchors_config, resolve_landmarks_from_anchors

logger = logging.getLogger(__name__)


def _extract_place_category(row: dict[str, Any]) -> str:
    basic = row.get("basic_category")
    if isinstance(basic, str) and basic.strip():
        return basic.strip()
    tax = row.get("taxonomy")
    if isinstance(tax, dict):
        primary = tax.get("primary")
        if isinstance(primary, str) and primary.strip():
            return primary.strip()
    cat = row.get("category")
    if isinstance(cat, str) and cat.strip():
        return cat.strip()
    return "poi"


def extract_places(
    places_raw: gpd.GeoDataFrame,
    buildings_gdf: gpd.GeoDataFrame,
    target_crs: str = "EPSG:32643",
    bbox: BBox | None = None,
    max_link_distance_m: float = 25.0,
) -> gpd.GeoDataFrame:
    """Clean Overture Places, reproject to target_crs, and link to building polygons."""
    cols = [
        "id",
        "name",
        "name_hi",
        "name_mr",
        "category",
        "confidence",
        "x",
        "y",
        "building_id",
        "source",
        "geometry",
    ]
    if places_raw.empty:
        return gpd.GeoDataFrame(
            {c: pd.Series(dtype="object") for c in cols},
            geometry="geometry",
            crs=target_crs,
        )

    work = places_raw.copy()
    if work.crs is None:
        work = work.set_crs("EPSG:4326", allow_override=True)

    if bbox is not None and str(work.crs).upper() in ("OGC:CRS84", "EPSG:4326"):
        wgs84_box = box(bbox.west, bbox.south, bbox.east, bbox.north)
        work = work[work.geometry.intersects(wgs84_box)].copy()

    if "operating_status" in work.columns:
        status = work["operating_status"].astype(str).str.lower()
        work = work[~status.isin(["permanently_closed", "closed"])].copy()

    if work.empty:
        return gpd.GeoDataFrame(
            {c: pd.Series(dtype="object") for c in cols},
            geometry="geometry",
            crs=target_crs,
        )

    work = work.to_crs(target_crs)
    # Convert non-point geometries to representative centroids just in case
    points = work.geometry.apply(lambda g: g if isinstance(g, Point) else g.centroid)
    work["geometry"] = points
    work = work.set_geometry("geometry", crs=target_crs)

    records: list[dict[str, Any]] = []
    for row in work.itertuples(index=False):
        r = row._asdict()
        names_obj = r.get("names")
        name = r.get("name") or extract_primary_name(names_obj)
        if not name:
            continue
        name_hi = r.get("name_hi") or extract_lang_name(names_obj, "hi")
        name_mr = r.get("name_mr") or extract_lang_name(names_obj, "mr")
        conf_raw = r.get("confidence")
        try:
            conf = float(conf_raw) if conf_raw is not None and not pd.isna(conf_raw) else 0.5
        except (TypeError, ValueError):
            conf = 0.5
        conf = round(max(0.0, min(1.0, conf)), 4)

        pt: Point = r["geometry"]
        records.append(
            {
                "id": str(r["id"]),
                "name": str(name),
                "name_hi": name_hi,
                "name_mr": name_mr,
                "category": _extract_place_category(r),
                "confidence": conf,
                "x": round(float(pt.x), 3),
                "y": round(float(pt.y), 3),
                "building_id": None,
                "source": "overture",
                "geometry": pt,
            }
        )

    if not records:
        return gpd.GeoDataFrame(
            {c: pd.Series(dtype="object") for c in cols},
            geometry="geometry",
            crs=target_crs,
        )

    places_gdf = gpd.GeoDataFrame(records, geometry="geometry", crs=target_crs)
    places_gdf = places_gdf.sort_values("id").drop_duplicates(subset=["id"]).reset_index(drop=True)

    if not buildings_gdf.empty:
        b_geoms = list(buildings_gdf.geometry)
        b_ids = [str(bid) for bid in buildings_gdf["id"]]
        b_areas = [float(a) for a in buildings_gdf["footprint_area_m2"]]
        tree = STRtree(b_geoms)

        linked_ids: list[str | None] = []
        for pt in places_gdf.geometry:
            # 1. Exact containment (smallest containing building wins)
            containing = [
                idx for idx in tree.query(pt, predicate="intersects") if b_geoms[idx].covers(pt)
            ]
            if containing:
                best_idx = min(containing, key=lambda idx: (b_areas[idx], b_ids[idx]))
                linked_ids.append(b_ids[best_idx])
                continue

            # 2. Nearest building within max_link_distance_m
            nearest_idx = int(tree.nearest(pt))
            dist = float(b_geoms[nearest_idx].distance(pt))
            if dist <= max_link_distance_m:
                linked_ids.append(b_ids[nearest_idx])
            else:
                linked_ids.append(None)

        places_gdf["building_id"] = linked_ids

    return places_gdf[cols]


def best_place_category_by_building(places_gdf: gpd.GeoDataFrame) -> dict[str, str]:
    """Return the highest-confidence place category linked to each building_id."""
    if places_gdf.empty:
        return {}
    linked = places_gdf[places_gdf["building_id"].notna()].copy()
    if linked.empty:
        return {}
    linked = linked.sort_values(by=["confidence", "id"], ascending=[False, True]).drop_duplicates(
        subset=["building_id"], keep="first"
    )
    return {str(row.building_id): str(row.category) for row in linked.itertuples(index=False)}


def resolve_and_link_landmarks(
    landmarks_cfg: LandmarksConfig,
    buildings_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
    bbox: BBox,
    target_crs: str,
    origin_lat: float,
    origin_lon: float,
    overpass_cache_path: Path | None = None,
    enable_overpass_fallback: bool = False,
    processed_dir: Path | None = None,
    enable_overpass: bool = False,
) -> tuple[gpd.GeoDataFrame, dict[str, Any]]:
    """Resolve landmarks offline via landmark_anchors.yaml and link matching buildings."""
    # Overpass is disabled on the default offline path; ignore legacy fallback flag.
    _ = enable_overpass_fallback
    if enable_overpass:
        logger.warning("--enable-overpass is ignored in M1.5 offline anchor resolution")

    repo_root = Path(__file__).resolve().parents[4]
    city_yaml_path = repo_root / "cities" / f"{landmarks_cfg.city_id}.yaml"
    anchors_path = repo_root / "cities" / landmarks_cfg.city_id / "landmark_anchors.yaml"
    if not city_yaml_path.is_file() or not anchors_path.is_file():
        raise FileNotFoundError(
            f"Missing city/anchors config for '{landmarks_cfg.city_id}': {anchors_path}"
        )

    city_cfg = CityConfig.model_validate(yaml.safe_load(city_yaml_path.read_text(encoding="utf-8")))
    anchors_cfg = load_anchors_config(anchors_path)

    is_smoke = (
        abs(bbox.south - city_cfg.smoke_bbox.south) < 1e-6
        and abs(bbox.north - city_cfg.smoke_bbox.north) < 1e-6
    )
    scope = "smoke" if is_smoke else "full"

    sibling_dir = processed_dir
    if sibling_dir is None and overpass_cache_path is not None:
        # Derive data/processed[/smoke] when invoked via run_buildings_pipeline
        for parent in overpass_cache_path.parents:
            if parent.name == "data":
                sibling_dir = parent / "processed" / ("smoke" if is_smoke else "")
                break

    def _read_sibling(name: str) -> gpd.GeoDataFrame | None:
        if sibling_dir is None:
            return None
        fpath = sibling_dir / name
        return gpd.read_parquet(fpath) if fpath.is_file() else None

    city_for_run = city_cfg.model_copy(
        update={
            "crs": target_crs,
            "origin": city_cfg.origin.model_copy(update={"lat": origin_lat, "lon": origin_lon}),
        }
    )
    return resolve_landmarks_from_anchors(
        city_cfg=city_for_run,
        landmarks_cfg=landmarks_cfg,
        anchors_cfg=anchors_cfg,
        buildings_gdf=buildings_gdf,
        places_gdf=places_gdf,
        roads_gdf=_read_sibling("roads.parquet"),
        land_gdf=_read_sibling("land.parquet"),
        water_gdf=_read_sibling("water.parquet"),
        scope=scope,
    )
