"""Landmark alignment verification against buildings, places, and resolved landmarks."""

from __future__ import annotations

import json
import re
from difflib import SequenceMatcher
from typing import Any

import geopandas as gpd
from shapely.geometry import Point

from sb_pipeline.validate.config import (
    REQUIRED_ALIGNMENT_LANDMARK_IDS,
    ValidationContext,
    find_output_file,
)
from sb_pipeline.validate.models import (
    AlignmentResult,
    CheckStatus,
    LandmarkAlignmentEntry,
)
from sb_pipeline.validate.schema_checks import parse_resolved_landmarks

# Fallback WGS84 hints solely to determine whether an unresolved landmark falls
# inside smoke_bbox vs full bbox when landmarks.yaml leaves lat/lon null.
_LANDMARK_APPROX_WGS84: dict[str, tuple[float, float]] = {
    "gateway-of-india": (18.9220, 72.8347),
    "taj-mahal-palace": (18.9217, 72.8333),
    "csmt": (18.9398, 72.8355),
    "rajabai-clock-tower": (18.9298, 72.8301),
    "mumbai-university-high-court": (18.9301, 72.8304),
    "flora-fountain": (18.9323, 72.8316),
    "oval-maidan-frontage": (18.9299, 72.8286),
    "wankhede-stadium": (18.9389, 72.8258),
    "marine-drive-promenade": (18.9438, 72.8232),
    "haji-ali-dargah": (18.9827, 72.8090),
    "mahalaxmi-racecourse": (18.9822, 72.8194),
    "worli-sea-face-sea-link-south": (19.0110, 72.8155),
    "kemps-corner-flyover": (18.9634, 72.8056),
    "jj-flyover": (18.9570, 72.8340),
}

_KNOWN_NAME_ALIASES: dict[str, tuple[str, ...]] = {
    "gateway-of-india": ("gateway of india",),
    "csmt": (
        "chhatrapati shivaji maharaj terminus",
        "chhatrapati shivaji terminus",
        "csmt",
        "cst",
        "victoria terminus",
        "mumbai csmt",
    ),
    "wankhede-stadium": ("wankhede stadium", "wankhede"),
    "haji-ali-dargah": ("haji ali dargah", "haji ali", "haji ali mosque"),
}

ALIGNMENT_TOLERANCE_M = 150.0


def _norm_name(text: str | None) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()
    return cleaned


def _point_in_active_bbox(x: float, y: float, ctx: ValidationContext) -> bool:
    b = ctx.active_utm_bounds_with_margin
    return b.min_x <= x <= b.max_x and b.min_y <= y <= b.max_y


def _hint_in_active_bbox(landmark_id: str, ctx: ValidationContext) -> bool:
    hint = _LANDMARK_APPROX_WGS84.get(landmark_id)
    if hint is None:
        return ctx.mode == "full"
    lat, lon = hint
    b = ctx.active_bbox_wgs84
    return (b.south - 0.002) <= lat <= (b.north + 0.002) and (b.west - 0.002) <= lon <= (
        b.east + 0.002
    )


def _match_score(candidate: str, targets: list[str]) -> tuple[float, bool]:
    """Return (best_similarity, is_exact_canonical_match)."""
    norm_cand = _norm_name(candidate)
    if not norm_cand:
        return 0.0, False
    best = 0.0
    exact_canonical = False
    for idx, target in enumerate(targets):
        norm_t = _norm_name(target)
        if not norm_t:
            continue
        if norm_cand == norm_t:
            if idx == 0:
                exact_canonical = True
            return 1.0, exact_canonical
        if norm_t in norm_cand or norm_cand in norm_t:
            best = max(best, 0.90)
        else:
            ratio = SequenceMatcher(None, norm_cand, norm_t).ratio()
            best = max(best, ratio)
    return best, exact_canonical


def _build_name_index(
    gdf: gpd.GeoDataFrame | None,
    name_col: str = "name",
) -> dict[str, list[tuple[int, str]]]:
    """Index normalized non-empty feature names to row positions once per GeoDataFrame."""
    index: dict[str, list[tuple[int, str]]] = {}
    if gdf is None or gdf.empty or name_col not in gdf.columns:
        return index
    for idx, raw_name in enumerate(gdf[name_col]):
        if not isinstance(raw_name, str) or not raw_name.strip():
            continue
        norm = _norm_name(raw_name)
        if norm:
            index.setdefault(norm, []).append((idx, raw_name))
    return index


def _find_name_matches_in_index(
    name_index: dict[str, list[tuple[int, str]]],
    targets: list[str],
) -> list[tuple[int, str, float, bool]]:
    if not name_index:
        return []

    norm_targets = [(_norm_name(t), idx == 0) for idx, t in enumerate(targets) if _norm_name(t)]
    if not norm_targets:
        return []

    matches: list[tuple[int, str, float, bool]] = []

    # Fast O(1) exact normalized lookup first
    for norm_t, is_canonical in norm_targets:
        if norm_t in name_index:
            for row_idx, raw_name in name_index[norm_t]:
                matches.append((row_idx, raw_name, 1.0, is_canonical))
            return matches

    # Substring match across unique normalized keys
    for norm_cand, entries in name_index.items():
        for norm_t, _ in norm_targets:
            if norm_t in norm_cand or norm_cand in norm_t:
                row_idx, raw_name = entries[0]
                matches.append((row_idx, raw_name, 0.90, False))
                break
    if matches:
        return matches

    # Fuzzy fallback only on keys sharing at least one 3+ char token
    target_tokens = {tok for norm_t, _ in norm_targets for tok in norm_t.split() if len(tok) >= 3}
    for norm_cand, entries in name_index.items():
        if target_tokens and not any(tok in norm_cand for tok in target_tokens):
            continue
        best = max(SequenceMatcher(None, norm_cand, norm_t).ratio() for norm_t, _ in norm_targets)
        if best >= 0.78:
            row_idx, raw_name = entries[0]
            matches.append((row_idx, raw_name, best, False))

    matches.sort(key=lambda item: item[2], reverse=True)
    return matches


def check_landmark_alignment(ctx: ValidationContext) -> AlignmentResult:
    """Verify key Mumbai landmarks are resolved inside bbox and within 150 m of buildings."""
    buildings_path = find_output_file(ctx, "buildings.parquet")
    places_path = find_output_file(ctx, "places.parquet")
    resolved_path = find_output_file(ctx, "landmarks.resolved.json")

    buildings_gdf = gpd.read_parquet(buildings_path) if buildings_path else None
    places_gdf = gpd.read_parquet(places_path) if places_path else None
    buildings_name_idx = _build_name_index(buildings_gdf, name_col="name")
    places_name_idx = _build_name_index(places_gdf, name_col="name")
    resolved_map: dict[str, dict[str, Any]] = {}
    if resolved_path is not None:
        raw = json.loads(resolved_path.read_text(encoding="utf-8"))
        for rec in parse_resolved_landmarks(raw, ctx.city.crs):
            if rec.get("id"):
                resolved_map[str(rec["id"])] = rec

    entries: list[LandmarkAlignmentEntry] = []
    warnings: list[str] = []
    errors: list[str] = []
    required_checked = 0
    required_passed = 0

    for lm in ctx.landmarks.landmarks:
        is_required_core = lm.id in REQUIRED_ALIGNMENT_LANDMARK_IDS
        aliases = list(_KNOWN_NAME_ALIASES.get(lm.id, ()))
        targets = [lm.osm_name_query, lm.name, *aliases]

        resolved_rec = resolved_map.get(lm.id)
        has_anchor_fields = resolved_rec is not None and "checks_failed" in resolved_rec
        anchor_kind = (
            str(resolved_rec.get("kind"))
            if resolved_rec and resolved_rec.get("kind")
            else "building"
        )
        rx = resolved_rec.get("_x") if resolved_rec else None
        ry = resolved_rec.get("_y") if resolved_rec else None

        in_active_bbox = (
            _hint_in_active_bbox(lm.id, ctx)
            if ctx.mode == "smoke"
            else (
                _point_in_active_bbox(float(rx), float(ry), ctx)
                if (rx is not None and ry is not None)
                else _hint_in_active_bbox(lm.id, ctx)
            )
        )

        # In smoke mode, skip landmarks outside smoke_bbox unless actually present
        if ctx.mode == "smoke" and not in_active_bbox:
            entries.append(
                LandmarkAlignmentEntry(
                    landmark_id=lm.id,
                    name=lm.name,
                    osm_name_query=lm.osm_name_query,
                    status="skipped",
                    in_active_bbox=False,
                    message="Outside smoke_bbox",
                )
            )
            continue

        # M1.5 anchor verification when resolved JSON carries anchor checks
        if has_anchor_fields and resolved_rec is not None:
            failed_checks = [str(c) for c in (resolved_rec.get("checks_failed") or [])]
            is_resolved = bool(resolved_rec.get("resolved"))
            candidates = resolved_rec.get("nearest_candidates") or []
            cand_summary = ", ".join(
                f"{c.get('id')} ({c.get('name')!r}, {c.get('distance_m')} m)"
                for c in candidates[:3]
            )
            if is_resolved and not failed_checks:
                if is_required_core:
                    required_checked += 1
                    required_passed += 1
                matched_name = resolved_rec.get("matched_name") or lm.name
                entries.append(
                    LandmarkAlignmentEntry(
                        landmark_id=lm.id,
                        name=lm.name,
                        osm_name_query=lm.osm_name_query,
                        status="pass",
                        in_active_bbox=in_active_bbox,
                        matched_name=str(matched_name),
                        resolved_x=round(float(rx), 2) if rx is not None else None,
                        resolved_y=round(float(ry), 2) if ry is not None else None,
                        linked_building_count=1 if resolved_rec.get("building_id") else 0,
                        nearest_building_dist_m=resolved_rec.get("snap_distance_m"),
                        message=(
                            f"Anchor ({anchor_kind}) passed "
                            f"{len(resolved_rec.get('checks_passed') or [])} checks"
                        ),
                        warning=None,
                    )
                )
            else:
                if is_required_core:
                    required_checked += 1
                detail = (
                    f"Anchor '{lm.id}' (importance={lm.importance}, kind={anchor_kind}) "
                    f"failed: {failed_checks or ['unresolved']}; "
                    f"nearest candidates: [{cand_summary or 'none'}]"
                )
                if lm.importance >= 7:
                    errors.append(detail)
                    a_status: CheckStatus = "fail"
                    warn_val = None
                else:
                    warnings.append(detail)
                    a_status = "warn"
                    warn_val = detail
                entries.append(
                    LandmarkAlignmentEntry(
                        landmark_id=lm.id,
                        name=lm.name,
                        osm_name_query=lm.osm_name_query,
                        status=a_status,
                        in_active_bbox=in_active_bbox,
                        matched_name=resolved_rec.get("matched_name"),
                        resolved_x=round(float(rx), 2) if rx is not None else None,
                        resolved_y=round(float(ry), 2) if ry is not None else None,
                        linked_building_count=1 if resolved_rec.get("building_id") else 0,
                        nearest_building_dist_m=resolved_rec.get("snap_distance_m"),
                        message=detail,
                        warning=warn_val,
                    )
                )
            continue

        if is_required_core:
            required_checked += 1

        # 1) Find linked buildings (via is_landmark_id, else name match)
        linked_indices: list[int] = []
        matched_name: str | None = None
        exact_name_match = False

        if buildings_gdf is not None and not buildings_gdf.empty:
            if "is_landmark_id" in buildings_gdf.columns:
                mask = (buildings_gdf["is_landmark_id"] == lm.id).fillna(False).to_numpy(dtype=bool)
                linked_indices = [int(i) for i in mask.nonzero()[0]]
                if linked_indices and "name" in buildings_gdf.columns:
                    for pos in linked_indices:
                        bname = buildings_gdf.iloc[pos]["name"]
                        if isinstance(bname, str) and bname.strip():
                            matched_name = bname
                            _, exact_name_match = _match_score(bname, [lm.osm_name_query, lm.name])
                            break

            if not linked_indices:
                name_matches = _find_name_matches_in_index(buildings_name_idx, targets)
                if name_matches:
                    linked_indices = [name_matches[0][0]]
                    matched_name = name_matches[0][1]
                    exact_name_match = name_matches[0][3]

        # 2) Also check places.parquet and resolved record for name/coords
        place_matches = (
            _find_name_matches_in_index(places_name_idx, targets)
            if (matched_name is None or rx is None or ry is None)
            else []
        )
        if matched_name is None and place_matches:
            matched_name = place_matches[0][1]
            exact_name_match = place_matches[0][3]

        if rx is None or ry is None:
            if place_matches and places_gdf is not None:
                pt_geom = places_gdf.geometry.iloc[place_matches[0][0]]
                rx, ry = float(pt_geom.x), float(pt_geom.y)
            elif linked_indices and buildings_gdf is not None:
                cent = buildings_gdf.geometry.iloc[linked_indices[0]].centroid
                rx, ry = float(cent.x), float(cent.y)

        if matched_name is None and resolved_rec is not None:
            cand = (
                resolved_rec.get("osm_name")
                or resolved_rec.get("matched_name")
                or resolved_rec.get("name")
            )
            if isinstance(cand, str) and cand.strip():
                matched_name = cand
                _, exact_name_match = _match_score(cand, [lm.osm_name_query, lm.name])

        # 3) Evaluate presence & distance to linked buildings
        dist_m: float | None = None
        if rx is not None and ry is not None and linked_indices and buildings_gdf is not None:
            ref_pt = Point(float(rx), float(ry))
            dists = [
                float(buildings_gdf.geometry.iloc[pos].distance(ref_pt)) for pos in linked_indices
            ]
            dist_m = round(min(dists), 2)

        entry_status: CheckStatus = "pass"
        warning_msg: str | None = None
        msg = "Aligned within tolerance"

        found_by_name_or_id = (rx is not None and ry is not None) and (
            len(linked_indices) > 0 or bool(place_matches) or resolved_rec is not None
        )

        if not found_by_name_or_id or not linked_indices or dist_m is None:
            if is_required_core:
                entry_status = "fail"
                if not found_by_name_or_id:
                    msg = f"Required landmark '{lm.osm_name_query}' not found in active bbox"
                elif not linked_indices:
                    msg = f"Landmark '{lm.id}' has no linked building in buildings.parquet"
                else:
                    msg = f"Landmark '{lm.id}' has no valid coordinates for distance check"
                errors.append(msg)
            else:
                entry_status = "warn"
                msg = f"Optional landmark '{lm.id}' unresolved or unlinked to a building"
                warning_msg = msg
                warnings.append(msg)
        elif dist_m > ALIGNMENT_TOLERANCE_M:
            if is_required_core:
                entry_status = "fail"
                msg = (
                    f"Landmark '{lm.id}' is {dist_m:.1f} m from nearest linked building "
                    f"(limit {ALIGNMENT_TOLERANCE_M:.0f} m)"
                )
                errors.append(msg)
            else:
                entry_status = "warn"
                msg = (
                    f"Landmark '{lm.id}' is {dist_m:.1f} m from nearest linked building "
                    f"(limit {ALIGNMENT_TOLERANCE_M:.0f} m)"
                )
                warning_msg = msg
                warnings.append(msg)
        else:
            if is_required_core:
                required_passed += 1
            if not exact_name_match:
                entry_status = "warn"
                warning_msg = (
                    f"Landmark '{lm.id}' OSM/feature name varies from '{lm.osm_name_query}' "
                    f"(matched {matched_name!r})"
                )
                msg = warning_msg
                warnings.append(warning_msg)
            elif resolved_rec is None:
                entry_status = "warn"
                warning_msg = (
                    f"Landmark '{lm.id}' matched in buildings/places "
                    "but missing in landmarks.resolved.json"
                )
                msg = warning_msg
                warnings.append(warning_msg)

        entries.append(
            LandmarkAlignmentEntry(
                landmark_id=lm.id,
                name=lm.name,
                osm_name_query=lm.osm_name_query,
                status=entry_status,
                in_active_bbox=in_active_bbox,
                matched_name=matched_name,
                resolved_x=round(float(rx), 2) if rx is not None else None,
                resolved_y=round(float(ry), 2) if ry is not None else None,
                linked_building_count=len(linked_indices),
                nearest_building_dist_m=dist_m,
                message=msg,
                warning=warning_msg,
            )
        )

    overall: CheckStatus = "pass"
    if errors:
        overall = "fail"
    elif warnings:
        overall = "warn"

    return AlignmentResult(
        status=overall,
        required_checked=required_checked,
        required_passed=required_passed,
        entries=entries,
        warnings=warnings,
        errors=errors,
    )
