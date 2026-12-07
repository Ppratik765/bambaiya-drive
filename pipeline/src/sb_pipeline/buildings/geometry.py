"""Geometry reprojection, validation, sliver filtering, and overlap deduplication."""

from __future__ import annotations

import hashlib
from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd
from pyproj import Transformer
from shapely import make_valid
from shapely.geometry import GeometryCollection, MultiPolygon, Polygon, box
from shapely.geometry.base import BaseGeometry
from shapely.strtree import STRtree

from sb_pipeline.contracts import BBox

MIN_BUILDING_AREA_M2 = 3.0


def stable_seed(identifier: str) -> int:
    """Return a deterministic uint32 seed derived from a stable string id."""
    digest = hashlib.sha256(identifier.encode("utf-8")).digest()
    return int.from_bytes(digest[:4], byteorder="big", signed=False)


def extract_primary_name(names_obj: Any) -> str | None:
    """Extract primary name from Overture's names struct."""
    if not isinstance(names_obj, dict):
        return None
    primary = names_obj.get("primary")
    if isinstance(primary, str):
        cleaned = primary.strip()
        return cleaned if cleaned else None
    return None


def extract_lang_name(names_obj: Any, lang: str) -> str | None:
    """Extract a localized name (e.g. 'hi', 'mr') from Overture's names struct."""
    if not isinstance(names_obj, dict):
        return None
    common = names_obj.get("common")
    if isinstance(common, dict):
        val = common.get(lang)
        if isinstance(val, str) and val.strip():
            return val.strip()
    elif isinstance(common, list):
        # DuckDB MAP columns sometimes materialize as list of (key, value) tuples or dicts
        for item in common:
            if isinstance(item, dict):
                if item.get("key") == lang and isinstance(item.get("value"), str):
                    val = item["value"].strip()
                    if val:
                        return val
            elif isinstance(item, (tuple, list)) and len(item) == 2 and item[0] == lang:
                val = str(item[1]).strip()
                if val:
                    return val

    rules = names_obj.get("rules")
    if isinstance(rules, (list, np.ndarray)):
        for rule in rules:
            if isinstance(rule, dict) and rule.get("language") == lang:
                val = rule.get("value")
                if isinstance(val, str) and val.strip():
                    return val.strip()
    return None


def extract_primary_source_dataset(sources_obj: Any) -> str | None:
    """Return the first dataset name in Overture's sources array."""
    if sources_obj is None:
        return None
    if isinstance(sources_obj, np.ndarray):
        sources_obj = sources_obj.tolist()
    if isinstance(sources_obj, list):
        for entry in sources_obj:
            if isinstance(entry, dict):
                ds = entry.get("dataset")
                if isinstance(ds, str) and ds.strip():
                    return ds.strip()
    return None


def _to_polygonal(geom: BaseGeometry | None) -> Polygon | MultiPolygon | None:
    """Repair geometry if needed and return only polygonal components."""
    if geom is None or geom.is_empty:
        return None
    if not geom.is_valid:
        geom = make_valid(geom)
    if geom is None or geom.is_empty:
        return None
    if isinstance(geom, (Polygon, MultiPolygon)):
        return geom
    if isinstance(geom, GeometryCollection):
        polys: list[Polygon] = []
        for part in geom.geoms:
            if isinstance(part, Polygon) and not part.is_empty:
                polys.append(part)
            elif isinstance(part, MultiPolygon):
                polys.extend(p for p in part.geoms if not p.is_empty)
        if not polys:
            return None
        if len(polys) == 1:
            return polys[0]
        return MultiPolygon(polys)
    return None


def bbox_to_target_polygon(bbox: BBox, target_crs: str) -> Polygon:
    """Project a WGS84 BBox into target_crs as a Shapely Polygon."""
    transformer = Transformer.from_crs("EPSG:4326", target_crs, always_xy=True)
    xs = [bbox.west, bbox.east, bbox.east, bbox.west, bbox.west]
    ys = [bbox.south, bbox.south, bbox.north, bbox.north, bbox.south]
    tx, ty = transformer.transform(xs, ys)
    return Polygon(list(zip(tx, ty, strict=True)))


def reproject_and_clean_polygons(
    gdf: gpd.GeoDataFrame,
    target_crs: str = "EPSG:32643",
    min_area_m2: float = MIN_BUILDING_AREA_M2,
    bbox: BBox | None = None,
) -> gpd.GeoDataFrame:
    """Reproject to target_crs, repair invalid geometries, and drop slivers < min_area_m2."""
    if gdf.empty:
        out = gdf.copy()
        if out.crs is None:
            out = out.set_crs(target_crs, allow_override=True)
        else:
            out = out.to_crs(target_crs)
        out["footprint_area_m2"] = pd.Series(dtype="float64")
        return out

    work = gdf.copy()
    if work.crs is None:
        work = work.set_crs("EPSG:4326", allow_override=True)

    if bbox is not None:
        wgs84_box = box(bbox.west, bbox.south, bbox.east, bbox.north)
        if str(work.crs).upper() in ("OGC:CRS84", "EPSG:4326"):
            work = work[work.geometry.intersects(wgs84_box)].copy()
            if work.empty:
                work = work.to_crs(target_crs)
                work["footprint_area_m2"] = pd.Series(dtype="float64")
                return work

    work = work.to_crs(target_crs)
    cleaned_geoms = [_to_polygonal(g) for g in work.geometry]
    work["geometry"] = cleaned_geoms
    work = work[work["geometry"].notna()].copy()
    work = work.set_geometry("geometry", crs=target_crs)

    if bbox is not None:
        # Also guard against edge artifacts beyond bbox + 250m margin
        bbox_poly = bbox_to_target_polygon(bbox, target_crs).buffer(250.0)
        work = work[work.geometry.centroid.within(bbox_poly)].copy()

    areas = work.geometry.area.astype("float64")
    work["footprint_area_m2"] = areas
    work = work[work["footprint_area_m2"] >= min_area_m2].copy()
    return work.reset_index(drop=True)


def _priority_key(row: pd.Series) -> tuple[int, int, int, int, float, str]:
    """Deterministic ranking key for deduplicating overlapping buildings."""
    has_height = int(pd.notna(row.get("height")) and float(row["height"]) > 0)
    has_levels = int(pd.notna(row.get("num_floors")) and float(row["num_floors"]) > 0)
    name_val = row.get("name")
    if name_val is None and "names" in row:
        name_val = extract_primary_name(row.get("names"))
    has_name = int(bool(name_val))
    src = row.get("source_dataset") or extract_primary_source_dataset(row.get("sources")) or ""
    is_osm = int(src.lower() == "openstreetmap")
    area = float(row.get("footprint_area_m2", 0.0))
    row_id = str(row.get("id", ""))
    return (has_height, has_levels, has_name, is_osm, area, row_id)


def dedupe_overlapping_buildings(
    gdf: gpd.GeoDataFrame,
    iou_threshold: float = 0.70,
    containment_threshold: float = 0.80,
) -> gpd.GeoDataFrame:
    """Deduplicate exact IDs and near-identical overlapping footprints deterministically."""
    if gdf.empty:
        return gdf.copy()

    work = gdf.copy().reset_index(drop=True)
    # Sort deterministically by priority descending, then id ascending
    priorities = [_priority_key(work.iloc[i]) for i in range(len(work))]
    # For tie-breaking, invert string id order? Actually priority_key ends with row_id so higher
    # lexicographical id would win; sort explicitly by numeric tuple desc, id asc.
    order = sorted(
        range(len(work)),
        key=lambda idx: (
            -priorities[idx][0],
            -priorities[idx][1],
            -priorities[idx][2],
            -priorities[idx][3],
            -priorities[idx][4],
            priorities[idx][5],
        ),
    )
    work = work.iloc[order].reset_index(drop=True)
    work = work.drop_duplicates(subset=["id"], keep="first").reset_index(drop=True)

    geoms = list(work.geometry)
    areas = np.asarray(work["footprint_area_m2"], dtype=np.float64)
    tree = STRtree(geoms)
    suppressed = np.zeros(len(work), dtype=bool)

    for i in range(len(work)):
        if suppressed[i]:
            continue
        geom_i = geoms[i]
        area_i = areas[i]
        candidates = tree.query(geom_i, predicate="intersects")
        for j in candidates:
            if j <= i or suppressed[j]:
                continue
            geom_j = geoms[j]
            area_j = areas[j]
            inter_area = geom_i.intersection(geom_j).area
            if inter_area <= 0.0:
                continue
            min_area = min(area_i, area_j)
            union_area = area_i + area_j - inter_area
            containment = inter_area / min_area if min_area > 0 else 0.0
            iou = inter_area / union_area if union_area > 0 else 0.0
            if containment >= containment_threshold or iou >= iou_threshold:
                suppressed[j] = True

    kept = work.loc[~suppressed].copy().reset_index(drop=True)
    return kept
