"""Overture Places extraction, building linkage, and hero landmark resolution."""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path
from typing import Any

import geopandas as gpd
import pandas as pd
import requests
from pyproj import Transformer
from shapely.geometry import Point, box
from shapely.strtree import STRtree

from sb_pipeline.buildings.geometry import (
    extract_lang_name,
    extract_primary_name,
)
from sb_pipeline.contracts import BBox, LandmarksConfig
from sb_pipeline.geo import latlon_to_utm, utm_to_latlon, utm_to_local

logger = logging.getLogger(__name__)

USER_AGENT = "BambaiyaDrive-Pipeline/0.1 (open-data-city-builder)"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Landmarks that represent open grounds, promenades, or road flyovers rather than a single building
NON_BUILDING_LANDMARKS = frozenset(
    {
        "oval-maidan-frontage",
        "marine-drive-promenade",
        "mahalaxmi-racecourse",
        "worli-sea-face-sea-link-south",
        "kemps-corner-flyover",
        "jj-flyover",
    }
)

# Extra aliases for Mumbai landmarks whose OSM/Overture names vary
LANDMARK_ALIASES: dict[str, tuple[str, ...]] = {
    "gateway-of-india": ("gateway of india",),
    "taj-mahal-palace": ("taj mahal palace", "the taj mahal palace", "taj mahal tower"),
    "csmt": (
        "chhatrapati shivaji maharaj terminus",
        "chhatrapati shivaji terminus",
        "victoria terminus",
        "csmt",
    ),
    "rajabai-clock-tower": ("rajabai clock tower", "rajabai tower"),
    "mumbai-university-high-court": (
        "bombay high court",
        "high court of bombay",
        "university of mumbai",
        "mumbai university",
    ),
    "flora-fountain": ("flora fountain", "hutatma chowk"),
    "oval-maidan-frontage": ("oval maidan",),
    "wankhede-stadium": ("wankhede stadium",),
    "marine-drive-promenade": ("marine drive", "netaji subhash chandra bose road"),
    "haji-ali-dargah": ("haji ali dargah", "haji ali"),
    "mahalaxmi-racecourse": ("mahalaxmi racecourse", "mahalaxmi race course"),
    "worli-sea-face-sea-link-south": ("bandra worli sea link", "worli sea face"),
    "kemps-corner-flyover": ("kemps corner flyover",),
    "jj-flyover": ("jj flyover", "j j flyover"),
}

_NOISE_PLACE_WORDS = (
    "near ",
    "opp ",
    "opposite ",
    "behind ",
    "beside ",
    "next to ",
    "charter",
    "yatch",
    "yacht",
    "boating",
    "boat service",
    "ferry",
    "homestay",
    "oyo ",
    "atm",
    "parking",
    "jetty",
)

_PREFERRED_PLACE_CATS = frozenset(
    {
        "monument",
        "landmark",
        "historic_site",
        "tourist_attraction",
        "hotel",
        "resort",
        "train_station",
        "railway_station",
        "stadium",
        "mosque",
        "religious_organization",
        "place_of_worship",
        "courthouse",
        "university",
        "park",
        "fountain",
        "bridge",
    }
)


def _normalize_text(text: str | None) -> str:
    if not text:
        return ""
    ascii_part = re.sub(r"[^\x00-\x7F]+", " ", text)
    cleaned = re.sub(r"[^a-z0-9]+", " ", ascii_part.lower()).strip()
    return cleaned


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


def _name_match_score(candidate_name: str, aliases: tuple[str, ...]) -> float:
    norm_cand = _normalize_text(candidate_name)
    if not norm_cand:
        return 0.0
    cand_tokens = set(norm_cand.split())
    best = 0.0
    for alias in aliases:
        norm_alias = _normalize_text(alias)
        if not norm_alias:
            continue
        if norm_cand == norm_alias:
            return 1.0
        if norm_alias in norm_cand:
            # Penalize very long noisy strings containing the alias (e.g. "Hotel Near X")
            ratio = len(norm_alias) / max(len(norm_cand), 1)
            best = max(best, 0.72 + 0.25 * ratio)
        alias_tokens = set(norm_alias.split())
        if alias_tokens and alias_tokens.issubset(cand_tokens):
            jaccard = len(alias_tokens) / len(cand_tokens)
            best = max(best, 0.65 + 0.30 * jaccard)
    return best


def _query_overpass_landmarks(
    unresolved_names: list[str],
    bbox: BBox,
    cache_path: Path | None,
) -> dict[str, tuple[float, float]]:
    """Optionally query OSM Overpass for unresolved landmark names, with disk cache."""
    if not unresolved_names:
        return {}
    if cache_path is not None and cache_path.is_file():
        try:
            cached = json.loads(cache_path.read_text(encoding="utf-8"))
            return {k: (float(v[0]), float(v[1])) for k, v in cached.items()}
        except Exception:  # noqa: BLE001
            pass

    results: dict[str, tuple[float, float]] = {}
    # Single compact Overpass union query for all unresolved landmark names
    clauses = []
    for name in unresolved_names:
        escaped = name.replace('"', '\\"')
        clauses.append(
            f'nwr["name"~"{escaped}",i]({bbox.south},{bbox.west},{bbox.north},{bbox.east});'
        )
    query = "[out:json][timeout:20];(\n" + "\n".join(clauses) + "\n);out center 40;"
    try:
        resp = requests.post(
            OVERPASS_URL,
            data={"data": query},
            headers={"User-Agent": USER_AGENT},
            timeout=25.0,
        )
        if resp.ok:
            elements = resp.json().get("elements", [])
            for name in unresolved_names:
                aliases = (_normalize_text(name),)
                best_score = 0.0
                best_coord: tuple[float, float] | None = None
                for el in elements:
                    tags = el.get("tags") or {}
                    el_name = tags.get("name") or ""
                    score = _name_match_score(el_name, aliases)
                    if score <= best_score:
                        continue
                    lat = el.get("lat") or (el.get("center") or {}).get("lat")
                    lon = el.get("lon") or (el.get("center") or {}).get("lon")
                    if lat is not None and lon is not None:
                        best_score = score
                        best_coord = (float(lat), float(lon))
                if best_coord is not None and best_score >= 0.7:
                    results[name] = best_coord
            if cache_path is not None:
                cache_path.parent.mkdir(parents=True, exist_ok=True)
                cache_path.write_text(json.dumps(results, indent=2), encoding="utf-8")
    except Exception as exc:  # noqa: BLE001
        logger.warning("Overpass landmark lookup skipped (%s)", exc)

    return results


def resolve_and_link_landmarks(
    landmarks_cfg: LandmarksConfig,
    buildings_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
    bbox: BBox,
    target_crs: str,
    origin_lat: float,
    origin_lon: float,
    overpass_cache_path: Path | None = None,
    enable_overpass_fallback: bool = True,
) -> tuple[gpd.GeoDataFrame, dict[str, Any]]:
    """Resolve landmarks.yaml entries, link matching buildings, and write resolved JSON."""
    out_buildings = buildings_gdf.copy()
    if "is_landmark_id" not in out_buildings.columns:
        out_buildings["is_landmark_id"] = None

    origin_e, origin_n = latlon_to_utm(origin_lat, origin_lon, crs=target_crs)

    b_geoms = list(out_buildings.geometry) if not out_buildings.empty else []
    b_tree = STRtree(b_geoms) if b_geoms else None
    b_ids = [str(bid) for bid in out_buildings["id"]] if not out_buildings.empty else []
    b_names = (
        [n if isinstance(n, str) else "" for n in out_buildings["name"]]
        if not out_buildings.empty
        else []
    )
    b_areas = (
        [float(a) for a in out_buildings["footprint_area_m2"]] if not out_buildings.empty else []
    )

    p_records = places_gdf.to_dict("records") if not places_gdf.empty else []

    # First pass: try configured lat/lon, Overture buildings, Overture places
    resolved_entries: list[dict[str, Any]] = []
    unresolved_queries: list[str] = []

    def _aliases_for(lm: Any) -> tuple[str, ...]:
        extra = LANDMARK_ALIASES.get(lm.id, ())
        return tuple(dict.fromkeys([lm.osm_name_query, lm.name, *extra]))

    initial_matches: dict[str, dict[str, Any]] = {}
    for lm in landmarks_cfg.landmarks:
        aliases = _aliases_for(lm)
        match_info: dict[str, Any] | None = None

        if lm.lat is not None and lm.lon is not None:
            ux, uy = latlon_to_utm(lm.lat, lm.lon, crs=target_crs)
            match_info = {
                "lat": float(lm.lat),
                "lon": float(lm.lon),
                "x": ux,
                "y": uy,
                "source": "config",
                "matched_building_idx": None,
            }
        else:
            # 1. Search Overture buildings by name
            best_b_score = 0.0
            best_b_idx: int | None = None
            if lm.id not in NON_BUILDING_LANDMARKS:
                for i, bname in enumerate(b_names):
                    if not bname:
                        continue
                    score = _name_match_score(bname, aliases)
                    if score >= 0.72:
                        # Prefer higher score, then larger building footprint
                        if score > best_b_score or (
                            score == best_b_score
                            and best_b_idx is not None
                            and b_areas[i] > b_areas[best_b_idx]
                        ):
                            best_b_score = score
                            best_b_idx = i

            if best_b_idx is not None:
                c = b_geoms[best_b_idx].centroid
                lat, lon = utm_to_latlon(float(c.x), float(c.y), crs=target_crs)
                match_info = {
                    "lat": lat,
                    "lon": lon,
                    "x": float(c.x),
                    "y": float(c.y),
                    "source": "overture_building",
                    "matched_building_idx": best_b_idx,
                }
            else:
                # 2. Search Overture places by name
                best_p_score = 0.0
                best_p_rec: dict[str, Any] | None = None
                for prec in p_records:
                    pname = str(prec.get("name") or "")
                    norm_p = pname.lower()
                    if any(noise in norm_p for noise in _NOISE_PLACE_WORDS):
                        continue
                    base_score = _name_match_score(pname, aliases)
                    if base_score < 0.72:
                        continue
                    cat = str(prec.get("category") or "").lower()
                    cat_bonus = 0.12 if cat in _PREFERRED_PLACE_CATS else 0.0
                    conf_bonus = 0.05 * float(prec.get("confidence", 0.5))
                    total_score = base_score + cat_bonus + conf_bonus
                    if total_score > best_p_score:
                        best_p_score = total_score
                        best_p_rec = prec

                if best_p_rec is not None:
                    px = float(best_p_rec["x"])
                    py = float(best_p_rec["y"])
                    lat, lon = utm_to_latlon(px, py, crs=target_crs)
                    match_info = {
                        "lat": lat,
                        "lon": lon,
                        "x": px,
                        "y": py,
                        "source": "overture_place",
                        "matched_building_idx": None,
                        "place_building_id": best_p_rec.get("building_id"),
                    }

        if match_info is None:
            unresolved_queries.append(lm.osm_name_query)
        else:
            initial_matches[lm.id] = match_info

    overpass_coords: dict[str, tuple[float, float]] = {}
    if enable_overpass_fallback and unresolved_queries:
        overpass_coords = _query_overpass_landmarks(
            unresolved_queries, bbox=bbox, cache_path=overpass_cache_path
        )

    transformer_to_utm = Transformer.from_crs("EPSG:4326", target_crs, always_xy=True)

    for lm in landmarks_cfg.landmarks:
        info = initial_matches.get(lm.id)
        if info is None and lm.osm_name_query in overpass_coords:
            lat, lon = overpass_coords[lm.osm_name_query]
            ux, uy = transformer_to_utm.transform(lon, lat)
            info = {
                "lat": lat,
                "lon": lon,
                "x": float(ux),
                "y": float(uy),
                "source": "osm_overpass",
                "matched_building_idx": None,
            }

        if info is None:
            resolved_entries.append(
                {
                    "id": lm.id,
                    "name": lm.name,
                    "osm_name_query": lm.osm_name_query,
                    "resolved": False,
                    "in_bbox": False,
                    "lat": None,
                    "lon": None,
                    "x": None,
                    "y": None,
                    "local_x": None,
                    "local_z": None,
                    "building_id": None,
                    "resolution_source": None,
                    "distance_m": None,
                    "height_override_m": lm.height_override_m,
                    "importance": lm.importance,
                    "respectful_no_jokes": lm.respectful_no_jokes,
                }
            )
            continue

        lat = float(info["lat"])
        lon = float(info["lon"])
        ux = float(info["x"])
        uy = float(info["y"])
        lx, _, lz = utm_to_local(ux, uy, origin_e, origin_n)
        in_bbox = (bbox.west <= lon <= bbox.east) and (bbox.south <= lat <= bbox.north)

        linked_bid: str | None = None
        dist_m: float | None = None

        if lm.id not in NON_BUILDING_LANDMARKS and b_tree is not None:
            b_idx = info.get("matched_building_idx")
            if b_idx is not None:
                linked_bid = b_ids[b_idx]
                dist_m = 0.0
            else:
                p_bid = info.get("place_building_id")
                if isinstance(p_bid, str) and p_bid in b_ids:
                    b_idx_from_place = b_ids.index(p_bid)
                    linked_bid = p_bid
                    dist_m = round(float(b_geoms[b_idx_from_place].distance(Point(ux, uy))), 2)
                else:
                    pt = Point(ux, uy)
                    nearest_idx = int(b_tree.nearest(pt))
                    d = float(b_geoms[nearest_idx].distance(pt))
                    if d <= 120.0:
                        linked_bid = b_ids[nearest_idx]
                        dist_m = round(d, 2)

            if linked_bid is not None:
                out_buildings.loc[out_buildings["id"] == linked_bid, "is_landmark_id"] = lm.id

        resolved_entries.append(
            {
                "id": lm.id,
                "name": lm.name,
                "osm_name_query": lm.osm_name_query,
                "resolved": True,
                "in_bbox": bool(in_bbox),
                "lat": round(lat, 7),
                "lon": round(lon, 7),
                "x": round(ux, 3),
                "y": round(uy, 3),
                "local_x": round(lx, 3),
                "local_z": round(lz, 3),
                "building_id": linked_bid,
                "resolution_source": info["source"],
                "distance_m": dist_m,
                "height_override_m": lm.height_override_m,
                "importance": lm.importance,
                "respectful_no_jokes": lm.respectful_no_jokes,
            }
        )

    payload = {
        "city_id": landmarks_cfg.city_id,
        "crs": target_crs,
        "bbox": bbox.model_dump(),
        "landmarks": resolved_entries,
    }
    return out_buildings, payload
