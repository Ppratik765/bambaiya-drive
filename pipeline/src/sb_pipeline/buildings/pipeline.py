"""End-to-end orchestrator for buildings, building parts, places, and landmarks."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import pandas as pd
import yaml

from sb_pipeline.buildings.archetypes import assign_archetypes
from sb_pipeline.buildings.areas import load_areas_index
from sb_pipeline.buildings.geometry import (
    MIN_BUILDING_AREA_M2,
    dedupe_overlapping_buildings,
    extract_primary_name,
    reproject_and_clean_polygons,
    stable_seed,
)
from sb_pipeline.buildings.heights import assign_heights
from sb_pipeline.buildings.overture import DEFAULT_OVERTURE_RELEASE, fetch_overture_bbox
from sb_pipeline.buildings.places_landmarks import (
    best_place_category_by_building,
    extract_places,
    resolve_and_link_landmarks,
)
from sb_pipeline.buildings.redact import apply_redactions, load_redact_zones
from sb_pipeline.contracts import (
    BuildingRecord,
    CityConfig,
    LandmarksConfig,
    PlaceRecord,
)

logger = logging.getLogger(__name__)

BUILDING_CONTRACT_COLUMNS = [
    "id",
    "height_m",
    "height_source",
    "levels",
    "min_height_m",
    "class",
    "subtype",
    "archetype",
    "roof",
    "is_landmark_id",
    "name",
    "footprint_area_m2",
    "seed",
    "is_part",
]

PLACE_CONTRACT_COLUMNS = [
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
]


@dataclass(frozen=True, slots=True)
class BuildingsRunSummary:
    """Summary metrics returned by run_buildings_pipeline."""

    scope: str
    out_dir: Path
    buildings_count: int
    building_parts_count: int
    places_count: int
    landmarks_resolved_count: int
    landmarks_linked_count: int
    height_source_counts: dict[str, int]
    archetype_counts: dict[str, int]


def _normalize_nullable_str(val: Any) -> str | None:
    if val is None or pd.isna(val):
        return None
    s = str(val).strip()
    return s if s else None


def _prepare_building_columns(gdf: gpd.GeoDataFrame, is_part: bool) -> gpd.GeoDataFrame:
    """Populate id/name/seed/class/subtype columns cleanly before height/archetype assignment."""
    out = gdf.copy()
    if out.empty:
        for col in ("id", "name", "class", "subtype", "seed", "is_landmark_id", "is_part"):
            if col not in out.columns:
                out[col] = pd.Series(dtype="object")
        out["is_part"] = pd.Series(dtype="bool")
        return out

    out["id"] = [str(v) for v in out["id"]]
    if "names" in out.columns:
        names = [extract_primary_name(v) for v in out["names"]]
    elif "name" in out.columns:
        names = [_normalize_nullable_str(v) for v in out["name"]]
    else:
        names = [None] * len(out)
    out["name"] = names

    if "class" in out.columns:
        out["class"] = [_normalize_nullable_str(v) for v in out["class"]]
    else:
        out["class"] = [None] * len(out)

    if "subtype" in out.columns:
        out["subtype"] = [_normalize_nullable_str(v) for v in out["subtype"]]
    else:
        out["subtype"] = [None] * len(out)

    out["seed"] = pd.Series(
        [stable_seed(bid) for bid in out["id"]], index=out.index, dtype="uint32"
    )
    if "is_landmark_id" not in out.columns:
        out["is_landmark_id"] = [None] * len(out)
    out["is_part"] = bool(is_part)
    return out


def _finalize_buildings_gdf(gdf: gpd.GeoDataFrame, target_crs: str) -> gpd.GeoDataFrame:
    """Enforce exact contract columns, Arrow-friendly dtypes, and deterministic row order."""
    if gdf.empty:
        empty_data: dict[str, Any] = {
            "id": pd.Series(dtype="string"),
            "height_m": pd.Series(dtype="float64"),
            "height_source": pd.Series(dtype="string"),
            "levels": pd.Series(dtype="Int64"),
            "min_height_m": pd.Series(dtype="float64"),
            "class": pd.Series(dtype="string"),
            "subtype": pd.Series(dtype="string"),
            "archetype": pd.Series(dtype="string"),
            "roof": pd.Series(dtype="string"),
            "is_landmark_id": pd.Series(dtype="string"),
            "name": pd.Series(dtype="string"),
            "footprint_area_m2": pd.Series(dtype="float64"),
            "seed": pd.Series(dtype="uint32"),
            "is_part": pd.Series(dtype="bool"),
            "geometry": gpd.GeoSeries([], crs=target_crs),
        }
        return gpd.GeoDataFrame(empty_data, geometry="geometry", crs=target_crs)

    work = gdf[[*BUILDING_CONTRACT_COLUMNS, "geometry"]].copy()
    work["id"] = work["id"].astype("string")
    work["height_m"] = work["height_m"].astype("float64")
    work["height_source"] = work["height_source"].astype("string")
    work["levels"] = pd.array(
        [None if pd.isna(v) else int(v) for v in work["levels"]], dtype="Int64"
    )
    work["min_height_m"] = work["min_height_m"].astype("float64")
    for col in ("class", "subtype", "archetype", "roof", "is_landmark_id", "name"):
        work[col] = pd.array([None if pd.isna(v) else str(v) for v in work[col]], dtype="string")
    work["footprint_area_m2"] = work["footprint_area_m2"].round(3).astype("float64")
    work["seed"] = work["seed"].astype("uint32")
    work["is_part"] = work["is_part"].astype("bool")
    work = work.sort_values("id", kind="mergesort").reset_index(drop=True)
    return gpd.GeoDataFrame(work, geometry="geometry", crs=target_crs)


def _finalize_places_gdf(gdf: gpd.GeoDataFrame, target_crs: str) -> gpd.GeoDataFrame:
    """Enforce exact places.schema.json columns and deterministic row order."""
    if gdf.empty:
        empty_data: dict[str, Any] = {
            "id": pd.Series(dtype="string"),
            "name": pd.Series(dtype="string"),
            "name_hi": pd.Series(dtype="string"),
            "name_mr": pd.Series(dtype="string"),
            "category": pd.Series(dtype="string"),
            "confidence": pd.Series(dtype="float64"),
            "x": pd.Series(dtype="float64"),
            "y": pd.Series(dtype="float64"),
            "building_id": pd.Series(dtype="string"),
            "source": pd.Series(dtype="string"),
            "geometry": gpd.GeoSeries([], crs=target_crs),
        }
        return gpd.GeoDataFrame(empty_data, geometry="geometry", crs=target_crs)

    work = gdf[[*PLACE_CONTRACT_COLUMNS, "geometry"]].copy()
    for col in ("id", "name", "name_hi", "name_mr", "category", "building_id", "source"):
        work[col] = pd.array([None if pd.isna(v) else str(v) for v in work[col]], dtype="string")
    work["confidence"] = work["confidence"].astype("float64")
    work["x"] = work["x"].astype("float64")
    work["y"] = work["y"].astype("float64")
    work = work.sort_values("id", kind="mergesort").reset_index(drop=True)
    return gpd.GeoDataFrame(work, geometry="geometry", crs=target_crs)


def validate_outputs_against_contracts(
    buildings_gdf: gpd.GeoDataFrame,
    parts_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
) -> None:
    """Validate every produced building, part, and place row against Pydantic contracts."""
    for label, gdf in (("buildings", buildings_gdf), ("building_parts", parts_gdf)):
        df = gdf.drop(columns=["geometry"])
        for row in df.to_dict(orient="records"):
            cleaned = {k: (None if pd.isna(v) else v) for k, v in row.items()}
            try:
                BuildingRecord.model_validate(cleaned)
            except Exception as exc:  # noqa: BLE001
                raise ValueError(
                    f"{label} contract validation failed for {cleaned}: {exc}"
                ) from exc

    p_df = places_gdf.drop(columns=["geometry"])
    for row in p_df.to_dict(orient="records"):
        cleaned = {k: (None if pd.isna(v) else v) for k, v in row.items()}
        try:
            PlaceRecord.model_validate(cleaned)
        except Exception as exc:  # noqa: BLE001
            raise ValueError(f"places contract validation failed for {cleaned}: {exc}") from exc


def run_buildings_from_frames(
    *,
    buildings_raw: gpd.GeoDataFrame,
    parts_raw: gpd.GeoDataFrame,
    places_raw: gpd.GeoDataFrame,
    city_cfg: CityConfig,
    landmarks_cfg: LandmarksConfig,
    areas_yaml_path: Path,
    redact_yaml_path: Path,
    out_dir: Path,
    scope: str,
    overpass_cache_path: Path | None = None,
    enable_google25d: bool = False,
    enable_overpass_fallback: bool = True,
) -> BuildingsRunSummary:
    """Transform raw GeoDataFrames into validated GeoParquet outputs and landmarks JSON."""
    bbox = city_cfg.smoke_bbox if scope == "smoke" else city_cfg.bbox
    target_crs = city_cfg.crs

    areas_index = load_areas_index(areas_yaml_path, target_crs=target_crs)
    redact_zones = load_redact_zones(redact_yaml_path, target_crs=target_crs)

    # 1. Clean, reproject, drop slivers < 3 m2, dedupe overlapping footprints
    buildings = reproject_and_clean_polygons(
        buildings_raw, target_crs=target_crs, min_area_m2=MIN_BUILDING_AREA_M2, bbox=bbox
    )
    buildings = _prepare_building_columns(buildings, is_part=False)
    buildings = dedupe_overlapping_buildings(buildings)

    parts = reproject_and_clean_polygons(
        parts_raw, target_crs=target_crs, min_area_m2=MIN_BUILDING_AREA_M2, bbox=bbox
    )
    parts = _prepare_building_columns(parts, is_part=True)
    if not parts.empty and "building_id" in parts.columns:
        parts["building_id"] = [_normalize_nullable_str(v) for v in parts["building_id"]]
        parts = (
            parts.sort_values("id", kind="mergesort").drop_duplicates("id").reset_index(drop=True)
        )

    # 2. Clean places and link to buildings
    places = extract_places(
        places_raw=places_raw,
        buildings_gdf=buildings,
        target_crs=target_crs,
        bbox=bbox,
    )
    place_cats = best_place_category_by_building(places)

    # 3. Resolve landmarks and link buildings
    buildings, landmarks_payload = resolve_and_link_landmarks(
        landmarks_cfg=landmarks_cfg,
        buildings_gdf=buildings,
        places_gdf=places,
        bbox=bbox,
        target_crs=target_crs,
        origin_lat=city_cfg.origin.lat,
        origin_lon=city_cfg.origin.lon,
        overpass_cache_path=overpass_cache_path,
        enable_overpass_fallback=enable_overpass_fallback,
    )

    lm_overrides = {
        lm.id: lm.height_override_m
        for lm in landmarks_cfg.landmarks
        if lm.height_override_m is not None
    }

    # 4. Heights waterfall (buildings first, then building_parts)
    buildings = assign_heights(
        buildings,
        areas_index=areas_index,
        place_category_by_building=place_cats,
        landmark_height_overrides=lm_overrides,
        enable_google25d=enable_google25d,
    )

    # Inherit class/subtype/landmark onto building parts where available
    if not parts.empty and not buildings.empty and "building_id" in parts.columns:
        parent_lookup = buildings.set_index("id")[["class", "subtype", "is_landmark_id"]].to_dict(
            "index"
        )
        for idx, pid in enumerate(parts["building_id"]):
            if isinstance(pid, str) and pid in parent_lookup:
                pinfo = parent_lookup[pid]
                if parts.at[idx, "class"] is None:
                    parts.at[idx, "class"] = pinfo.get("class")
                if parts.at[idx, "subtype"] is None:
                    parts.at[idx, "subtype"] = pinfo.get("subtype")
                if parts.at[idx, "is_landmark_id"] is None:
                    parts.at[idx, "is_landmark_id"] = pinfo.get("is_landmark_id")

    parts = assign_heights(
        parts,
        areas_index=areas_index,
        place_category_by_building=place_cats,
        landmark_height_overrides=None,
        enable_google25d=enable_google25d,
    )

    # 5. Deterministic archetypes & roofs
    buildings = assign_archetypes(
        buildings,
        areas_index=areas_index,
        place_category_by_building=place_cats,
    )
    parent_archetypes = (
        dict(zip(buildings["id"], buildings["archetype"], strict=True))
        if not buildings.empty
        else {}
    )
    parts = assign_archetypes(
        parts,
        areas_index=areas_index,
        place_category_by_building=place_cats,
        parent_archetypes=parent_archetypes,
    )

    # 6. Apply redact.yaml zones
    buildings, parts, places = apply_redactions(buildings, parts, places, redact_zones)

    # 7. Finalize schemas, validate contracts, write outputs deterministically
    buildings_final = _finalize_buildings_gdf(buildings, target_crs=target_crs)
    parts_final = _finalize_buildings_gdf(parts, target_crs=target_crs)
    places_final = _finalize_places_gdf(places, target_crs=target_crs)

    validate_outputs_against_contracts(buildings_final, parts_final, places_final)

    out_dir.mkdir(parents=True, exist_ok=True)
    buildings_final.to_parquet(out_dir / "buildings.parquet", index=False, compression="zstd")
    parts_final.to_parquet(out_dir / "building_parts.parquet", index=False, compression="zstd")
    places_final.to_parquet(out_dir / "places.parquet", index=False, compression="zstd")
    (out_dir / "landmarks.resolved.json").write_text(
        json.dumps(landmarks_payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    h_counts = (
        buildings_final["height_source"].value_counts().to_dict()
        if not buildings_final.empty
        else {}
    )
    a_counts = (
        buildings_final["archetype"].value_counts().to_dict() if not buildings_final.empty else {}
    )
    resolved_count = sum(1 for lm in landmarks_payload["landmarks"] if lm["resolved"])
    linked_count = sum(1 for lm in landmarks_payload["landmarks"] if lm["building_id"] is not None)

    return BuildingsRunSummary(
        scope=scope,
        out_dir=out_dir,
        buildings_count=len(buildings_final),
        building_parts_count=len(parts_final),
        places_count=len(places_final),
        landmarks_resolved_count=resolved_count,
        landmarks_linked_count=linked_count,
        height_source_counts={str(k): int(v) for k, v in h_counts.items()},
        archetype_counts={str(k): int(v) for k, v in a_counts.items()},
    )


def run_buildings_pipeline(
    *,
    city_yaml_path: Path,
    scope: str,
    out_dir: Path,
    raw_dir: Path,
    release: str = DEFAULT_OVERTURE_RELEASE,
    enable_google25d: bool = False,
    force_fetch: bool = False,
    memory_limit: str = "2GB",
) -> BuildingsRunSummary:
    """Fetch Overture slices for city_yaml_path and build processed GeoParquet outputs."""
    city_data = yaml.safe_load(city_yaml_path.read_text(encoding="utf-8"))
    city_cfg = CityConfig.model_validate(city_data)

    city_dir = city_yaml_path.parent
    landmarks_path = city_dir / city_cfg.config_files.landmarks
    areas_path = city_dir / city_cfg.config_files.areas
    redact_path = city_dir / city_cfg.config_files.redact

    landmarks_data = yaml.safe_load(landmarks_path.read_text(encoding="utf-8"))
    landmarks_cfg = LandmarksConfig.model_validate(landmarks_data)

    bbox = city_cfg.smoke_bbox if scope == "smoke" else city_cfg.bbox

    raw_paths = fetch_overture_bbox(
        bbox=bbox,
        raw_dir=raw_dir,
        scope=scope,
        release=release,
        memory_limit=memory_limit,
        force=force_fetch,
    )

    buildings_raw = gpd.read_parquet(raw_paths["building"])
    parts_raw = gpd.read_parquet(raw_paths["building_part"])
    places_raw = gpd.read_parquet(raw_paths["place"])

    overpass_cache = raw_dir / f"osm_landmarks_{scope}.json"

    return run_buildings_from_frames(
        buildings_raw=buildings_raw,
        parts_raw=parts_raw,
        places_raw=places_raw,
        city_cfg=city_cfg,
        landmarks_cfg=landmarks_cfg,
        areas_yaml_path=areas_path,
        redact_yaml_path=redact_path,
        out_dir=out_dir,
        scope=scope,
        overpass_cache_path=overpass_cache,
        enable_google25d=enable_google25d,
        enable_overpass_fallback=(scope == "full"),
    )
