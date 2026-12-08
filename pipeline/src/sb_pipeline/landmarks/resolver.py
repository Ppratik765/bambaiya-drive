"""Deterministic offline resolver for Mumbai hero landmark anchors."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import geopandas as gpd
import pandas as pd
from pyproj import Transformer
from shapely import set_precision
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, box
from shapely.geometry.base import BaseGeometry
from shapely.ops import linemerge, unary_union

from sb_pipeline.contracts import BBox, CityConfig, LandmarksConfig
from sb_pipeline.geo import latlon_to_utm, utm_to_latlon, utm_to_local
from sb_pipeline.landmarks.schema import AnchorSnapRule, LandmarkAnchor, LandmarkAnchorsConfig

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
    ascii_part = re.sub(r"[^\x00-\x7F]+", " ", str(text))
    return re.sub(r"[^a-z0-9]+", " ", ascii_part.lower()).strip()


def _name_match_score(candidate_name: str | None, aliases: list[str], regex: str | None) -> float:
    if not candidate_name or not str(candidate_name).strip():
        return 0.0
    raw = str(candidate_name).strip()
    best = 0.0
    if regex:
        try:
            if re.search(regex, raw):
                best = max(best, 0.90)
        except re.error:
            pass
    norm_cand = _normalize_text(raw)
    if not norm_cand:
        return best
    cand_tokens = set(norm_cand.split())
    for alias in aliases:
        norm_alias = _normalize_text(alias)
        if not norm_alias:
            continue
        if norm_cand == norm_alias:
            return 1.0
        if norm_alias in norm_cand:
            ratio = len(norm_alias) / max(len(norm_cand), 1)
            best = max(best, 0.75 + 0.23 * ratio)
        alias_tokens = set(norm_alias.split())
        if alias_tokens and alias_tokens.issubset(cand_tokens):
            jaccard = len(alias_tokens) / len(cand_tokens)
            best = max(best, 0.68 + 0.28 * jaccard)
    return best


def _geom_to_wgs84_geojson(geom: BaseGeometry, crs: str) -> dict[str, Any]:
    to_wgs = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)

    def _round_coords(coords: Any) -> list[list[float]]:
        out: list[list[float]] = []
        for c in coords:
            lon, lat = to_wgs.transform(float(c[0]), float(c[1]))
            out.append([round(float(lon), 7), round(float(lat), 7)])
        return out

    if isinstance(geom, Point):
        lon, lat = to_wgs.transform(float(geom.x), float(geom.y))
        return {"type": "Point", "coordinates": [round(float(lon), 7), round(float(lat), 7)]}
    if isinstance(geom, LineString):
        return {"type": "LineString", "coordinates": _round_coords(geom.coords)}
    if isinstance(geom, MultiLineString):
        return {
            "type": "MultiLineString",
            "coordinates": [_round_coords(part.coords) for part in geom.geoms],
        }
    if isinstance(geom, Polygon):
        rings = [_round_coords(geom.exterior.coords)]
        rings.extend(_round_coords(ring.coords) for ring in geom.interiors)
        return {"type": "Polygon", "coordinates": rings}
    if isinstance(geom, MultiPolygon):
        polys: list[list[list[list[float]]]] = []
        for poly in geom.geoms:
            rings = [_round_coords(poly.exterior.coords)]
            rings.extend(_round_coords(ring.coords) for ring in poly.interiors)
            polys.append(rings)
        return {"type": "MultiPolygon", "coordinates": polys}
    c = geom.centroid
    lon, lat = to_wgs.transform(float(c.x), float(c.y))
    return {"type": "Point", "coordinates": [round(float(lon), 7), round(float(lat), 7)]}


def _geom_to_utm_wkt(geom: BaseGeometry) -> str:
    snapped = set_precision(geom, grid_size=0.001)
    return snapped.wkt


def _merge_line_parts(geoms: list[BaseGeometry]) -> list[LineString]:
    """Merge connected linework deterministically into ordered LineStrings."""
    raw_lines: list[LineString] = []
    for g in geoms:
        if isinstance(g, LineString) and g.length > 0:
            raw_lines.append(g)
        elif isinstance(g, MultiLineString):
            for part in g.geoms:
                if part.length > 0:
                    raw_lines.append(part)
    if not raw_lines:
        return []
    merged = linemerge(raw_lines)
    if isinstance(merged, LineString):
        parts = [merged]
    elif isinstance(merged, MultiLineString):
        parts = list(merged.geoms)
    else:
        parts = raw_lines
    parts.sort(key=lambda line: (-line.length, line.coords[0][0], line.coords[0][1]))
    return parts


def _bbox_utm_polygon(bbox: BBox, crs: str) -> Polygon:
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    xs: list[float] = []
    ys: list[float] = []
    for lon in (bbox.west, bbox.east):
        for lat in (bbox.south, bbox.north):
            ux, uy = to_utm.transform(lon, lat)
            xs.append(float(ux))
            ys.append(float(uy))
    return box(min(xs), min(ys), max(xs), max(ys))


def _row_id_str(row: Any, fallback_idx: int) -> str:
    for attr in ("id", "osm_id"):
        if hasattr(row, attr):
            val = getattr(row, attr)
            if val is not None and not pd.isna(val):
                return str(val)
    return f"idx:{fallback_idx}"


def _nearest_candidates_for_layer(
    layer_df: gpd.GeoDataFrame | None,
    seed_pts: list[Point],
    limit: int = 3,
) -> list[dict[str, Any]]:
    if layer_df is None or layer_df.empty or not seed_pts:
        return []
    seed_union = unary_union(seed_pts)
    minx, miny, maxx, maxy = seed_union.buffer(600.0).bounds
    sub = layer_df.cx[minx:maxx, miny:maxy]
    if sub.empty:
        sub = layer_df
    dists = sub.geometry.distance(seed_union)
    id_col = "id" if "id" in sub.columns else ("osm_id" if "osm_id" in sub.columns else None)
    has_name = "name" in sub.columns
    rows: list[tuple[float, str, str | None]] = []
    for idx, dist in dists.items():
        fid = str(sub.at[idx, id_col]) if id_col else f"idx:{idx}"
        raw_name = sub.at[idx, "name"] if has_name else None
        name = str(raw_name).strip() if isinstance(raw_name, str) and raw_name.strip() else None
        rows.append((float(dist), fid, name))
    rows.sort(key=lambda item: (item[0], item[1]))
    return [
        {"id": fid, "name": name, "distance_m": round(dist, 2)} for dist, fid, name in rows[:limit]
    ]


def _compute_seed_points(
    anchor: LandmarkAnchor,
    resolved_points: dict[str, Point],
    crs: str,
) -> tuple[list[Point], str]:
    pts: list[Point] = []
    method_tag = "seed"
    if anchor.derive_seed_from:
        ref_pts = [
            resolved_points[ref] for ref in anchor.derive_seed_from if ref in resolved_points
        ]
        if ref_pts:
            mean_x = sum(p.x for p in ref_pts) / len(ref_pts)
            mean_y = sum(p.y for p in ref_pts) / len(ref_pts)
            pts.append(Point(mean_x, mean_y))
            method_tag = f"derived_from:{'+'.join(anchor.derive_seed_from)}"
    if anchor.seed_lat is not None and anchor.seed_lon is not None:
        ux, uy = latlon_to_utm(anchor.seed_lat, anchor.seed_lon, crs=crs)
        pts.append(Point(ux, uy))
    for extra in anchor.extra_seeds:
        ux, uy = latlon_to_utm(extra.lat, extra.lon, crs=crs)
        pts.append(Point(ux, uy))
    return pts, method_tag


def _resolve_building_anchor(
    anchor: LandmarkAnchor,
    lm_meta: Any,
    seed_pts: list[Point],
    buildings_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
) -> dict[str, Any]:
    aliases = list(dict.fromkeys([*anchor.snap.aliases, lm_meta.osm_name_query, lm_meta.name]))
    seed_union = unary_union(seed_pts) if seed_pts else None

    # 1. Search buildings directly by name/regex within search_radius_m (or bbox fallback)
    best_b_idx: int | None = None
    best_b_key: tuple[float, float, float, str] | None = None
    if not buildings_gdf.empty:
        if seed_union is not None:
            minx, miny, maxx, maxy = seed_union.buffer(anchor.snap.search_radius_m).bounds
            b_sub = buildings_gdf.cx[minx:maxx, miny:maxy]
        else:
            b_sub = buildings_gdf
        for idx, row in b_sub.iterrows():
            bname = row.get("name")
            score = _name_match_score(
                bname if isinstance(bname, str) else None, aliases, anchor.snap.name_regex
            )
            if score < 0.72:
                continue
            geom = row.geometry
            dist = float(geom.distance(seed_union)) if seed_union is not None else 0.0
            if seed_union is not None and dist > anchor.snap.search_radius_m:
                continue
            area = float(row.get("footprint_area_m2", geom.area))
            bid = str(row["id"])
            key = (round(score, 3), -dist, area, bid)
            if best_b_key is None or key > best_b_key:
                best_b_key = key
                best_b_idx = int(idx)

    if best_b_idx is not None:
        brow = buildings_gdf.loc[best_b_idx]
        cent = brow.geometry.centroid
        snap_dist = float(brow.geometry.distance(seed_union)) if seed_union is not None else 0.0
        return {
            "resolved": True,
            "method": "anchor_buildings_name",
            "geometry": Point(float(cent.x), float(cent.y)),
            "building_id": str(brow["id"]),
            "building_dist_m": 0.0,
            "snap_distance_m": round(snap_dist, 2),
            "matched_name": str(brow["name"]) if isinstance(brow["name"], str) else lm_meta.name,
            "source_feature_ids": [str(brow["id"])],
            "nearest_candidates": _nearest_candidates_for_layer(buildings_gdf, seed_pts),
        }

    # 2. Search places.parquet and link to building_id or nearest building
    best_p_rec: dict[str, Any] | None = None
    best_p_score = -1.0
    if not places_gdf.empty and "places" in (anchor.snap.layer, *anchor.snap.fallback_layers):
        for prec in places_gdf.to_dict("records"):
            pname = str(prec.get("name") or "")
            if any(noise in pname.lower() for noise in _NOISE_PLACE_WORDS):
                continue
            base_score = _name_match_score(pname, aliases, anchor.snap.name_regex)
            if base_score < 0.72:
                continue
            pt = Point(float(prec["x"]), float(prec["y"]))
            dist = float(pt.distance(seed_union)) if seed_union is not None else 0.0
            if seed_union is not None and dist > anchor.snap.search_radius_m:
                continue
            cat = str(prec.get("category") or "").lower()
            cat_bonus = 0.12 if cat in _PREFERRED_PLACE_CATS else 0.0
            conf_bonus = 0.05 * float(prec.get("confidence", 0.5))
            dist_penalty = dist / max(anchor.snap.search_radius_m, 1.0) * 0.15
            total = base_score + cat_bonus + conf_bonus - dist_penalty
            if total > best_p_score:
                best_p_score = total
                best_p_rec = prec

    if best_p_rec is not None:
        pt = Point(float(best_p_rec["x"]), float(best_p_rec["y"]))
        p_bid = best_p_rec.get("building_id")
        linked_bid: str | None = None
        building_dist: float | None = None
        geom_out = pt
        fids = [str(best_p_rec["id"])]

        if not buildings_gdf.empty:
            if isinstance(p_bid, str) and p_bid in set(buildings_gdf["id"].astype(str)):
                match_row = buildings_gdf[buildings_gdf["id"].astype(str) == p_bid].iloc[0]
                linked_bid = p_bid
                building_dist = round(float(match_row.geometry.distance(pt)), 2)
                cent = match_row.geometry.centroid
                geom_out = Point(float(cent.x), float(cent.y))
                fids.append(linked_bid)
            else:
                dists = buildings_gdf.geometry.distance(pt)
                min_pos = int(dists.idxmin())
                min_dist = float(dists.loc[min_pos])
                max_snap = (
                    anchor.expect.max_snap_distance_m
                    if anchor.expect.max_snap_distance_m is not None
                    else 150.0
                )
                if min_dist <= max_snap:
                    match_row = buildings_gdf.loc[min_pos]
                    linked_bid = str(match_row["id"])
                    building_dist = round(min_dist, 2)
                    cent = match_row.geometry.centroid
                    geom_out = Point(float(cent.x), float(cent.y))
                    fids.append(linked_bid)

        snap_dist = float(geom_out.distance(seed_union)) if seed_union is not None else 0.0
        return {
            "resolved": True,
            "method": "anchor_places_to_building",
            "geometry": geom_out,
            "building_id": linked_bid,
            "building_dist_m": building_dist,
            "snap_distance_m": round(snap_dist, 2),
            "matched_name": str(best_p_rec["name"]),
            "source_feature_ids": fids,
            "nearest_candidates": _nearest_candidates_for_layer(buildings_gdf, seed_pts),
        }

    return {
        "resolved": False,
        "method": "anchor_buildings_unmatched",
        "geometry": None,
        "building_id": None,
        "building_dist_m": None,
        "snap_distance_m": None,
        "matched_name": None,
        "source_feature_ids": [],
        "nearest_candidates": _nearest_candidates_for_layer(buildings_gdf, seed_pts),
    }


def _filter_roads_for_snap(
    snap: AnchorSnapRule,
    roads_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
    seed_pts: list[Point],
    crs: str,
) -> tuple[gpd.GeoDataFrame, BaseGeometry | None]:
    work = roads_gdf.copy()
    if snap.highway_in:
        work = work[work["highway"].isin(snap.highway_in)]
    if snap.highway_not_in:
        work = work[~work["highway"].isin(snap.highway_not_in)]

    # Bridge / elevated filter
    if snap.bridge is True or snap.min_layer is not None:
        bridge_mask = pd.Series(False, index=work.index)
        if snap.bridge is True and "bridge" in work.columns:
            bridge_mask = bridge_mask | work["bridge"].fillna(False).astype(bool)
        if snap.min_layer is not None and "layer" in work.columns:
            bridge_mask = bridge_mask | (work["layer"].fillna(0).astype(int) >= snap.min_layer)
        work = work[bridge_mask]

    # Spatial region: corridor or seed radius
    corridor_geom: BaseGeometry | None = None
    spatial_mask = pd.Series(False, index=work.index)
    if (
        snap.corridor_start_place_regex
        and snap.corridor_end_lat is not None
        and snap.corridor_end_lon is not None
        and not places_gdf.empty
    ):
        matches = places_gdf[
            places_gdf["name"]
            .fillna("")
            .astype(str)
            .str.contains(snap.corridor_start_place_regex, regex=True)
        ]
        if not matches.empty:
            # Deterministic southernmost / highest-confidence start anchor
            best_row = matches.sort_values(
                by=["y", "confidence", "id"], ascending=[True, False, True]
            ).iloc[0]
            start_pt = Point(float(best_row["x"]), float(best_row["y"]))
            ex, ey = latlon_to_utm(snap.corridor_end_lat, snap.corridor_end_lon, crs=crs)
            end_pt = Point(ex, ey)
            corridor_geom = LineString([start_pt, end_pt])
            hw = snap.corridor_half_width_m or snap.search_radius_m
            spatial_mask = spatial_mask | (work.geometry.distance(corridor_geom) <= hw)

    if seed_pts:
        seed_union = unary_union(seed_pts)
        spatial_mask = spatial_mask | (work.geometry.distance(seed_union) <= snap.search_radius_m)

    if corridor_geom is not None or seed_pts:
        work = work[spatial_mask]

    if snap.name_regex and not work.empty:
        named = work[work["name"].fillna("").astype(str).str.contains(snap.name_regex, regex=True)]
        if not named.empty:
            work = named

    return work, corridor_geom


def _resolve_road_structure_anchor(
    anchor: LandmarkAnchor,
    seed_pts: list[Point],
    roads_gdf: gpd.GeoDataFrame | None,
    places_gdf: gpd.GeoDataFrame,
    crs: str,
) -> dict[str, Any]:
    if roads_gdf is None or roads_gdf.empty:
        return {
            "resolved": False,
            "method": "anchor_roads_missing",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": [],
        }

    candidates, _ = _filter_roads_for_snap(anchor.snap, roads_gdf, places_gdf, seed_pts, crs)
    nearest = _nearest_candidates_for_layer(roads_gdf, seed_pts)

    if candidates.empty:
        return {
            "resolved": False,
            "method": "anchor_roads_bridge_unmatched",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": nearest,
        }

    parts = _merge_line_parts(list(candidates.geometry))
    if not parts:
        return {
            "resolved": False,
            "method": "anchor_roads_empty_line",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": nearest,
        }

    # Select longest continuous merged centerline so dual carriageways do not double-count
    chosen_line = parts[0]
    seed_union = unary_union(seed_pts) if seed_pts else chosen_line.centroid
    snap_dist = float(chosen_line.distance(seed_union))
    fids = sorted({str(v) for v in candidates["osm_id"]})
    names = [str(v) for v in candidates["name"].dropna() if str(v).strip()]
    matched_name = sorted(set(names))[0] if names else None

    return {
        "resolved": True,
        "method": "anchor_roads_bridge_merge",
        "geometry": chosen_line,
        "snap_distance_m": round(snap_dist, 2),
        "matched_name": matched_name,
        "source_feature_ids": fids,
        "has_bridge": bool(candidates["bridge"].fillna(False).any()),
        "nearest_candidates": _nearest_candidates_for_layer(candidates, seed_pts),
    }


def _resolve_open_space_anchor(
    anchor: LandmarkAnchor,
    seed_pts: list[Point],
    seed_method_tag: str,
    land_gdf: gpd.GeoDataFrame | None,
) -> dict[str, Any]:
    if land_gdf is None or land_gdf.empty:
        return {
            "resolved": False,
            "method": "anchor_land_missing",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": [],
        }

    seed_union = unary_union(seed_pts) if seed_pts else None
    work = land_gdf.copy()
    if seed_union is not None:
        work = work[work.geometry.distance(seed_union) <= anchor.snap.search_radius_m].copy()

    nearest = _nearest_candidates_for_layer(land_gdf, seed_pts)
    if work.empty:
        return {
            "resolved": False,
            "method": "anchor_land_unmatched",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": nearest,
        }

    if anchor.snap.land_class_in:
        classed = work[work["land_class"].isin(anchor.snap.land_class_in)]
        if not classed.empty:
            work = classed

    named = work
    if anchor.snap.name_regex:
        matched_named = work[
            work["name"].fillna("").astype(str).str.contains(anchor.snap.name_regex, regex=True)
        ]
        if not matched_named.empty:
            named = matched_named

    # Choose largest/closest matching polygon deterministically
    named = named.copy()
    named["_area"] = named.geometry.area
    named["_dist"] = (
        named.geometry.distance(seed_union)
        if seed_union is not None
        else pd.Series(0.0, index=named.index)
    )
    chosen_row = named.sort_values(by=["_area", "_dist", "id"], ascending=[False, True, True]).iloc[
        0
    ]
    chosen_geom = chosen_row.geometry
    fids = [str(chosen_row["id"])]

    if anchor.snap.union_adjacent:
        cluster_candidates = work[work.geometry.distance(chosen_geom) <= 15.0]
        # Avoid dragging in giant unrelated polygons if named match already meets expected area
        min_expected = anchor.expect.min_area_m2 or 0.0
        max_expected = anchor.expect.max_area_m2 or float("inf")
        if chosen_geom.area < min_expected or len(cluster_candidates) > 1:
            same_named = cluster_candidates[
                cluster_candidates["name"].isna()
                | cluster_candidates["name"]
                .fillna("")
                .astype(str)
                .str.contains(anchor.snap.name_regex or ".*", regex=True)
            ]
            if not same_named.empty:
                merged = unary_union(list(same_named.geometry))
                if isinstance(merged, (Polygon, MultiPolygon)) and merged.area <= max_expected:
                    chosen_geom = merged
                    fids = sorted({str(v) for v in same_named["id"]})

    snap_dist = float(chosen_geom.distance(seed_union)) if seed_union is not None else 0.0
    raw_name = chosen_row.get("name")
    matched_name = str(raw_name) if isinstance(raw_name, str) and raw_name.strip() else None
    method = f"anchor_land_polygon({seed_method_tag})"
    return {
        "resolved": True,
        "method": method,
        "geometry": chosen_geom,
        "snap_distance_m": round(snap_dist, 2),
        "matched_name": matched_name,
        "source_feature_ids": fids,
        "nearest_candidates": _nearest_candidates_for_layer(named, seed_pts),
    }


def _resolve_waterfront_anchor(
    anchor: LandmarkAnchor,
    seed_pts: list[Point],
    roads_gdf: gpd.GeoDataFrame | None,
    places_gdf: gpd.GeoDataFrame,
    water_gdf: gpd.GeoDataFrame | None,
    bbox: BBox,
    crs: str,
) -> dict[str, Any]:
    if roads_gdf is None or roads_gdf.empty:
        return {
            "resolved": False,
            "method": "anchor_waterfront_missing_roads",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": [],
        }

    candidates, _ = _filter_roads_for_snap(anchor.snap, roads_gdf, places_gdf, seed_pts, crs)
    nearest = _nearest_candidates_for_layer(roads_gdf, seed_pts)
    if candidates.empty:
        return {
            "resolved": False,
            "method": "anchor_waterfront_unmatched",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": nearest,
        }

    parts = _merge_line_parts(list(candidates.geometry))
    if not parts:
        return {
            "resolved": False,
            "method": "anchor_waterfront_empty",
            "geometry": None,
            "snap_distance_m": None,
            "matched_name": None,
            "source_feature_ids": [],
            "nearest_candidates": nearest,
        }

    sea_edge: BaseGeometry | None = None
    if water_gdf is not None and not water_gdf.empty:
        sea_rows = water_gdf[water_gdf["water_type"] == "sea"]
        if not sea_rows.empty:
            sea_edge = unary_union(list(sea_rows.geometry)).boundary

    if anchor.snap.select_seaward_carriageway and sea_edge is not None and len(parts) > 1:
        long_parts = [p for p in parts if p.length >= max(500.0, parts[0].length * 0.5)]
        pool = long_parts or parts
        chosen_line: BaseGeometry = min(
            pool, key=lambda p: (float(p.distance(sea_edge)), -p.length)
        )
    elif anchor.snap.clip_to_bbox_edge:
        chosen_line = unary_union(parts)
    else:
        chosen_line = parts[0]

    seed_union = unary_union(seed_pts) if seed_pts else chosen_line.centroid
    snap_dist = float(chosen_line.distance(seed_union))
    fids = sorted({str(v) for v in candidates["osm_id"]})
    names = [str(v) for v in candidates["name"].dropna() if str(v).strip()]
    matched_name = sorted(set(names))[0] if names else None

    bbox_edge_pt: Point | None = None
    if anchor.snap.clip_to_bbox_edge:
        bbox_poly = _bbox_utm_polygon(bbox, crs)
        clipped = chosen_line.intersection(bbox_poly)
        edge_pts = chosen_line.intersection(bbox_poly.boundary)
        if not edge_pts.is_empty:
            pts_list: list[Point] = []
            if isinstance(edge_pts, Point):
                pts_list = [edge_pts]
            elif hasattr(edge_pts, "geoms"):
                pts_list = [g.centroid for g in edge_pts.geoms]
            if pts_list:
                bbox_edge_pt = min(pts_list, key=lambda p: float(p.distance(seed_union)))
        if not clipped.is_empty:
            clipped_parts = _merge_line_parts([clipped])
            if clipped_parts:
                # Choose longest in-bbox segment or MultiLineString of all in-bbox spans
                chosen_line = (
                    clipped_parts[0] if len(clipped_parts) == 1 else MultiLineString(clipped_parts)
                )

    sea_fraction: float | None = None
    if (
        sea_edge is not None
        and anchor.expect.max_sea_distance_m is not None
        and chosen_line.length > 0
    ):
        sample_count = max(10, int(chosen_line.length / 50.0) + 1)
        within = 0
        for i in range(sample_count):
            frac = i / max(1, sample_count - 1)
            sample_pt = chosen_line.interpolate(frac, normalized=True)
            if float(sample_pt.distance(sea_edge)) <= anchor.expect.max_sea_distance_m:
                within += 1
        sea_fraction = within / sample_count

    # Secondary promenade / seawall line
    seawall_geom: BaseGeometry | None = None
    seawall_fids: list[str] = []
    if anchor.snap.secondary_name_regex:
        sec = roads_gdf[
            roads_gdf["name"]
            .fillna("")
            .astype(str)
            .str.contains(anchor.snap.secondary_name_regex, regex=True)
        ]
        if anchor.snap.secondary_highway_in and not sec.empty:
            sec_hw = sec[sec["highway"].isin(anchor.snap.secondary_highway_in)]
            if not sec_hw.empty:
                sec = sec_hw
        if not sec.empty:
            sec_parts = _merge_line_parts(list(sec.geometry))
            if sec_parts:
                seawall_geom = sec_parts[0] if len(sec_parts) == 1 else MultiLineString(sec_parts)
                seawall_fids = sorted({str(v) for v in sec["osm_id"]})

    return {
        "resolved": True,
        "method": "anchor_waterfront_line",
        "geometry": chosen_line,
        "bbox_edge_point": bbox_edge_pt,
        "snap_distance_m": round(snap_dist, 2),
        "matched_name": matched_name,
        "source_feature_ids": fids,
        "has_bridge": bool(candidates["bridge"].fillna(False).any()),
        "sea_fraction": round(sea_fraction, 4) if sea_fraction is not None else None,
        "promenade_seawall_geom": seawall_geom,
        "promenade_seawall_fids": seawall_fids,
        "nearest_candidates": _nearest_candidates_for_layer(candidates, seed_pts),
    }


def _evaluate_expect_checks(
    anchor: LandmarkAnchor,
    res: dict[str, Any],
    crs: str,
) -> tuple[list[str], list[str]]:
    passed: list[str] = []
    failed: list[str] = []
    exp = anchor.expect
    geom: BaseGeometry | None = res.get("geometry")

    if not res.get("resolved") or geom is None or geom.is_empty:
        failed.append("resolved")
        return passed, failed
    passed.append("resolved")

    snap_dist = res.get("snap_distance_m")
    if exp.max_snap_distance_m is not None:
        if snap_dist is not None and float(snap_dist) <= exp.max_snap_distance_m:
            passed.append(f"max_snap_distance_m<={exp.max_snap_distance_m}")
        else:
            failed.append(
                f"snap_distance_m={snap_dist} exceeds max_snap_distance_m={exp.max_snap_distance_m}"
            )

    if exp.min_length_m is not None:
        length_m = float(geom.length)
        if length_m >= exp.min_length_m:
            passed.append(f"min_length_m>={exp.min_length_m}")
        else:
            failed.append(f"length_m={length_m:.1f} < min_length_m={exp.min_length_m}")

    if exp.max_length_m is not None:
        length_m = float(geom.length)
        if length_m <= exp.max_length_m:
            passed.append(f"max_length_m<={exp.max_length_m}")
        else:
            failed.append(f"length_m={length_m:.1f} > max_length_m={exp.max_length_m}")

    if exp.min_area_m2 is not None:
        area_m2 = float(geom.area)
        if area_m2 >= exp.min_area_m2:
            passed.append(f"min_area_m2>={exp.min_area_m2}")
        else:
            failed.append(f"area_m2={area_m2:.1f} < min_area_m2={exp.min_area_m2}")

    if exp.max_area_m2 is not None:
        area_m2 = float(geom.area)
        if area_m2 <= exp.max_area_m2:
            passed.append(f"max_area_m2<={exp.max_area_m2}")
        else:
            failed.append(f"area_m2={area_m2:.1f} > max_area_m2={exp.max_area_m2}")

    if exp.bridge is True:
        if res.get("has_bridge"):
            passed.append("bridge=true")
        else:
            failed.append("expected bridge=true on matched road features")

    if exp.max_sea_distance_m is not None and exp.min_sea_fraction is not None:
        frac = res.get("sea_fraction")
        if frac is not None and float(frac) >= exp.min_sea_fraction:
            passed.append(f"sea_fraction>={exp.min_sea_fraction}")
        else:
            failed.append(f"sea_fraction={frac} < min_sea_fraction={exp.min_sea_fraction}")

    centroid = geom.centroid
    for excl in exp.exclude_points:
        ex, ey = latlon_to_utm(excl.lat, excl.lon, crs=crs)
        dist = float(centroid.distance(Point(ex, ey)))
        if dist >= excl.min_distance_m:
            passed.append(f"exclude:{excl.name}>={excl.min_distance_m}m")
        else:
            failed.append(
                f"centroid distance to {excl.name} is {dist:.1f}m < {excl.min_distance_m}m"
            )

    return passed, failed


def resolve_landmarks_from_anchors(
    *,
    city_cfg: CityConfig,
    landmarks_cfg: LandmarksConfig,
    anchors_cfg: LandmarkAnchorsConfig,
    buildings_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
    roads_gdf: gpd.GeoDataFrame | None = None,
    land_gdf: gpd.GeoDataFrame | None = None,
    water_gdf: gpd.GeoDataFrame | None = None,
    scope: str = "full",
) -> tuple[gpd.GeoDataFrame, dict[str, Any]]:
    """Resolve all landmarks offline using landmark_anchors.yaml and local processed layers."""
    out_buildings = buildings_gdf.copy()
    if "is_landmark_id" not in out_buildings.columns:
        out_buildings["is_landmark_id"] = None

    bbox = city_cfg.smoke_bbox if scope == "smoke" else city_cfg.bbox
    target_crs = city_cfg.crs
    origin_e, origin_n = latlon_to_utm(city_cfg.origin.lat, city_cfg.origin.lon, crs=target_crs)

    lm_by_id = {lm.id: lm for lm in landmarks_cfg.landmarks}
    anchor_by_id = {a.id: a for a in anchors_cfg.anchors}

    # Two-pass order: direct seeds first, derived seeds second
    pass1 = [a for a in anchors_cfg.anchors if not a.derive_seed_from]
    pass2 = [a for a in anchors_cfg.anchors if a.derive_seed_from]

    resolved_points: dict[str, Point] = {}
    results_by_id: dict[str, dict[str, Any]] = {}

    for anchor in [*pass1, *pass2]:
        lm_meta = lm_by_id[anchor.id]
        seed_pts, seed_tag = _compute_seed_points(anchor, resolved_points, target_crs)

        if anchor.kind == "building":
            res = _resolve_building_anchor(anchor, lm_meta, seed_pts, out_buildings, places_gdf)
            if res.get("building_id") is not None:
                out_buildings.loc[
                    out_buildings["id"].astype(str) == str(res["building_id"]), "is_landmark_id"
                ] = anchor.id
        elif anchor.kind == "road_structure":
            res = _resolve_road_structure_anchor(
                anchor, seed_pts, roads_gdf, places_gdf, target_crs
            )
        elif anchor.kind == "open_space":
            res = _resolve_open_space_anchor(anchor, seed_pts, seed_tag, land_gdf)
        else:
            res = _resolve_waterfront_anchor(
                anchor, seed_pts, roads_gdf, places_gdf, water_gdf, bbox, target_crs
            )

        passed, failed = _evaluate_expect_checks(anchor, res, target_crs)
        res["checks_passed"] = passed
        res["checks_failed"] = failed
        res["seed_pts"] = seed_pts

        geom = res.get("geometry")
        if res.get("resolved") and geom is not None and not geom.is_empty:
            rep_pt = res.get("bbox_edge_point") or geom.centroid
            resolved_points[anchor.id] = Point(float(rep_pt.x), float(rep_pt.y))

        results_by_id[anchor.id] = res

    resolved_entries: list[dict[str, Any]] = []
    for lm in landmarks_cfg.landmarks:
        anchor = anchor_by_id.get(lm.id)
        res = results_by_id.get(lm.id, {})
        geom: BaseGeometry | None = res.get("geometry")
        is_resolved = bool(res.get("resolved") and geom is not None and not geom.is_empty)

        if not is_resolved:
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
                    "kind": anchor.kind if anchor else None,
                    "method": res.get("method"),
                    "snap_distance_m": None,
                    "geometry_wgs84": None,
                    "geometry_epsg32643_wkt": None,
                    "source_feature_ids": [],
                    "checks_passed": res.get("checks_passed", []),
                    "checks_failed": res.get("checks_failed", ["resolved"]),
                    "nearest_candidates": res.get("nearest_candidates", []),
                    "matched_name": None,
                }
            )
            continue

        assert geom is not None
        rep_pt = res.get("bbox_edge_point") or geom.centroid
        ux, uy = float(rep_pt.x), float(rep_pt.y)
        lat, lon = utm_to_latlon(ux, uy, crs=target_crs)
        lx, _, lz = utm_to_local(ux, uy, origin_e, origin_n)
        in_bbox = (bbox.west - 1e-6 <= lon <= bbox.east + 1e-6) and (
            bbox.south - 1e-6 <= lat <= bbox.north + 1e-6
        )

        entry: dict[str, Any] = {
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
            "building_id": res.get("building_id"),
            "resolution_source": res.get("method"),
            "distance_m": res.get("building_dist_m"),
            "height_override_m": lm.height_override_m,
            "importance": lm.importance,
            "respectful_no_jokes": lm.respectful_no_jokes,
            "kind": anchor.kind if anchor else None,
            "method": res.get("method"),
            "snap_distance_m": res.get("snap_distance_m"),
            "geometry_wgs84": _geom_to_wgs84_geojson(geom, target_crs),
            "geometry_epsg32643_wkt": _geom_to_utm_wkt(geom),
            "source_feature_ids": res.get("source_feature_ids", []),
            "checks_passed": res.get("checks_passed", []),
            "checks_failed": res.get("checks_failed", []),
            "nearest_candidates": res.get("nearest_candidates", []),
            "matched_name": res.get("matched_name"),
        }

        if anchor is not None and anchor.kind in ("road_structure", "waterfront"):
            entry["length_m"] = round(float(geom.length), 2)
        if anchor is not None and anchor.kind == "open_space":
            entry["area_m2"] = round(float(geom.area), 2)
        if res.get("sea_fraction") is not None:
            entry["sea_fraction"] = res["sea_fraction"]

        edge_pt = res.get("bbox_edge_point")
        if edge_pt is not None:
            elat, elon = utm_to_latlon(float(edge_pt.x), float(edge_pt.y), crs=target_crs)
            entry["bbox_edge_intersection_wgs84"] = {
                "type": "Point",
                "coordinates": [round(float(elon), 7), round(float(elat), 7)],
            }

        seawall = res.get("promenade_seawall_geom")
        if seawall is not None and not seawall.is_empty:
            entry["promenade_seawall_wgs84"] = _geom_to_wgs84_geojson(seawall, target_crs)
            entry["promenade_seawall_epsg32643_wkt"] = _geom_to_utm_wkt(seawall)
            entry["promenade_seawall_length_m"] = round(float(seawall.length), 2)
            entry["promenade_seawall_feature_ids"] = res.get("promenade_seawall_fids", [])

        resolved_entries.append(entry)

    payload = {
        "city_id": landmarks_cfg.city_id,
        "crs": target_crs,
        "bbox": bbox.model_dump(),
        "landmarks": resolved_entries,
    }
    return out_buildings, payload


def load_anchors_config(anchors_yaml_path: Path) -> LandmarkAnchorsConfig:
    """Load and validate cities/<city>/landmark_anchors.yaml."""
    import yaml

    data = yaml.safe_load(anchors_yaml_path.read_text(encoding="utf-8"))
    return LandmarkAnchorsConfig.model_validate(data)


def resolve_landmarks_in_dir(
    *,
    city_yaml_path: Path,
    processed_dir: Path,
    scope: str = "full",
    out_path: Path | None = None,
) -> dict[str, Any]:
    """Load processed layers from processed_dir, resolve all anchors offline, and write JSON."""
    import yaml

    city_cfg = CityConfig.model_validate(yaml.safe_load(city_yaml_path.read_text(encoding="utf-8")))
    city_dir = city_yaml_path.parent
    landmarks_cfg = LandmarksConfig.model_validate(
        yaml.safe_load((city_dir / city_cfg.config_files.landmarks).read_text(encoding="utf-8"))
    )
    anchors_cfg = load_anchors_config(city_dir / "mumbai" / "landmark_anchors.yaml")

    def _read_opt(name: str) -> gpd.GeoDataFrame | None:
        fpath = processed_dir / name
        return gpd.read_parquet(fpath) if fpath.is_file() else None

    buildings_gdf = _read_opt("buildings.parquet")
    places_gdf = _read_opt("places.parquet")
    if buildings_gdf is None:
        buildings_gdf = gpd.GeoDataFrame(
            {"id": pd.Series(dtype="string"), "geometry": gpd.GeoSeries([], crs=city_cfg.crs)},
            geometry="geometry",
            crs=city_cfg.crs,
        )
    if places_gdf is None:
        places_gdf = gpd.GeoDataFrame(
            {"id": pd.Series(dtype="string"), "geometry": gpd.GeoSeries([], crs=city_cfg.crs)},
            geometry="geometry",
            crs=city_cfg.crs,
        )

    _, payload = resolve_landmarks_from_anchors(
        city_cfg=city_cfg,
        landmarks_cfg=landmarks_cfg,
        anchors_cfg=anchors_cfg,
        buildings_gdf=buildings_gdf,
        places_gdf=places_gdf,
        roads_gdf=_read_opt("roads.parquet"),
        land_gdf=_read_opt("land.parquet"),
        water_gdf=_read_opt("water.parquet"),
        scope=scope,
    )

    dest = out_path or (processed_dir / "landmarks.resolved.json")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return payload


def check_offline_anchor_count(payload: dict[str, Any]) -> int:
    """Return count of resolved entries in a landmarks.resolved.json payload."""
    return sum(1 for lm in payload.get("landmarks", []) if lm.get("resolved"))
