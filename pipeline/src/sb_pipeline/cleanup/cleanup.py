"""Deterministic bake-time cleanup for buildings, trees, lamps, and height outliers."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely
import yaml
from pyproj import Transformer
from shapely import STRtree
from shapely.geometry import Polygon
from shapely.geometry.base import BaseGeometry

DRIVABLE_HIGHWAYS: frozenset[str] = frozenset(
    {
        "motorway",
        "motorway_link",
        "trunk",
        "trunk_link",
        "primary",
        "primary_link",
        "secondary",
        "secondary_link",
        "tertiary",
        "tertiary_link",
        "unclassified",
        "residential",
        "living_street",
        "service",
        "track",
    }
)

HIGH_RISE_ZONES: frozenset[str] = frozenset({"nariman-point", "worli", "lower-parel"})
BUILDING_DROP_OVERLAP_FRACTION = 0.40
MIN_CLIPPED_BUILDING_AREA_M2 = 2.0
TREE_CORRIDOR_BUFFER_M = 1.0
NON_HIGHRISE_MAX_HEIGHT_M = 120.0
GLOBAL_MAX_HEIGHT_M = 320.0
FALLBACK_OUTSIDE_AREA_CAP_M = 60.0


@dataclass(frozen=True, slots=True)
class ZonePrior:
    """Neighbourhood polygon and height cap heuristic from ``cities/<city>/areas.yaml``."""

    id: str
    name: str
    polygon_utm: Polygon
    typical_max_height_m: float


@dataclass(frozen=True, slots=True)
class CappedBuildingRecord:
    """Audit log entry for a building or part whose height was capped."""

    feature_id: str
    lat: float
    lon: float
    original_height_m: float
    capped_height_m: float
    zone: str
    height_source: str
    is_part: bool
    reason: str


@dataclass(slots=True)
class CleanupReport:
    """Per-rule cleanup counts and full capped-building audit log."""

    buildings_input: int = 0
    buildings_dropped_road_overlap: int = 0
    buildings_clipped_road_overlap: int = 0
    buildings_landmarks_clipped_kept: int = 0
    buildings_landmarks_clip_empty_kept_orig: int = 0
    parts_input: int = 0
    parts_dropped_road_overlap: int = 0
    parts_clipped_road_overlap: int = 0
    trees_input: int = 0
    trees_dropped_road_corridor: int = 0
    lamps_input: int = 0
    lamps_dropped_inside_building: int = 0
    buildings_height_capped: int = 0
    buildings_global_capped_320m: int = 0
    buildings_zone_capped_120m: int = 0
    capped_buildings: list[CappedBuildingRecord] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        """Serialize counts and capped-building table to JSON-compatible dict."""
        return {
            "buildings_input": self.buildings_input,
            "buildings_dropped_road_overlap": self.buildings_dropped_road_overlap,
            "buildings_clipped_road_overlap": self.buildings_clipped_road_overlap,
            "buildings_landmarks_clipped_kept": self.buildings_landmarks_clipped_kept,
            "buildings_landmarks_clip_empty_kept_orig": (
                self.buildings_landmarks_clip_empty_kept_orig
            ),
            "parts_input": self.parts_input,
            "parts_dropped_road_overlap": self.parts_dropped_road_overlap,
            "parts_clipped_road_overlap": self.parts_clipped_road_overlap,
            "trees_input": self.trees_input,
            "trees_dropped_road_corridor": self.trees_dropped_road_corridor,
            "lamps_input": self.lamps_input,
            "lamps_dropped_inside_building": self.lamps_dropped_inside_building,
            "buildings_height_capped": self.buildings_height_capped,
            "buildings_global_capped_320m": self.buildings_global_capped_320m,
            "buildings_zone_capped_120m": self.buildings_zone_capped_120m,
            "capped_buildings": [
                {
                    "id": rec.feature_id,
                    "lat": round(rec.lat, 6),
                    "lon": round(rec.lon, 6),
                    "original_height_m": round(rec.original_height_m, 2),
                    "capped_height_m": round(rec.capped_height_m, 2),
                    "zone": rec.zone,
                    "height_source": rec.height_source,
                    "is_part": rec.is_part,
                    "reason": rec.reason,
                }
                for rec in self.capped_buildings
            ],
        }

    def to_markdown(self) -> str:
        """Render markdown summary suitable for ``docs/reports/cleanup.md``."""
        drop_pct = int(BUILDING_DROP_OVERLAP_FRACTION * 100)
        lines: list[str] = [
            "# Bake-Time Cleanup Report",
            "",
            "Deterministic cleanup applied during tile baking (`sb_pipeline.cleanup`).",
            "",
            "## Summary Counts",
            "",
            "| Rule | Input | Affected | Remaining |",
            "|---|---:|---:|---:|",
            (
                f"| Buildings dropped (`> {drop_pct}%` road overlap, non-landmark) | "
                f"{self.buildings_input:,} | {self.buildings_dropped_road_overlap:,} | "
                f"{self.buildings_input - self.buildings_dropped_road_overlap:,} |"
            ),
            (
                f"| Buildings clipped at kerb (`<= {drop_pct}%` or landmark) | "
                f"{self.buildings_input:,} | {self.buildings_clipped_road_overlap:,} | — |"
            ),
            (
                f"| Landmark-linked buildings protected (clipped, never dropped) | "
                f"— | {self.buildings_landmarks_clipped_kept:,} | — |"
            ),
            (
                f"| Building parts dropped (`> {drop_pct}%` road overlap) | "
                f"{self.parts_input:,} | {self.parts_dropped_road_overlap:,} | "
                f"{self.parts_input - self.parts_dropped_road_overlap:,} |"
            ),
            (
                f"| Building parts clipped at kerb | "
                f"{self.parts_input:,} | {self.parts_clipped_road_overlap:,} | — |"
            ),
            (
                f"| Trees dropped in road corridor (`+{TREE_CORRIDOR_BUFFER_M:.1f} m`) | "
                f"{self.trees_input:,} | {self.trees_dropped_road_corridor:,} | "
                f"{self.trees_input - self.trees_dropped_road_corridor:,} |"
            ),
            (
                f"| Street lamps dropped inside cleaned building footprints | "
                f"{self.lamps_input:,} | {self.lamps_dropped_inside_building:,} | "
                f"{self.lamps_input - self.lamps_dropped_inside_building:,} |"
            ),
            (
                f"| Building heights capped (`> {NON_HIGHRISE_MAX_HEIGHT_M:.0f} m` / "
                f"`> {GLOBAL_MAX_HEIGHT_M:.0f} m`) | "
                f"{self.buildings_input:,} | {self.buildings_height_capped:,} | — |"
            ),
            "",
            f"- **Global 320 m cap applied:** `{self.buildings_global_capped_320m}`",
            (
                f"- **Non-high-rise zone cap applied (`> 120 m`):** "
                f"`{self.buildings_zone_capped_120m}`"
            ),
            (
                f"- **Landmark clip-empty fallbacks (kept original):** "
                f"`{self.buildings_landmarks_clip_empty_kept_orig}`"
            ),
            "",
            "## Capped Buildings Table",
            "",
        ]
        if not self.capped_buildings:
            lines.append("- No buildings exceeded height caps.")
        else:
            lines.extend(
                [
                    (
                        "| # | Building ID | Lat | Lon | Original (m) | Capped (m) "
                        "| Zone | Source | Reason |"
                    ),
                    "|---:|---|---:|---:|---:|---:|---|---|---|",
                ]
            )
            for idx, rec in enumerate(self.capped_buildings, start=1):
                part_tag = " (part)" if rec.is_part else ""
                lines.append(
                    f"| {idx} | `{rec.feature_id}`{part_tag} | {rec.lat:.6f} | {rec.lon:.6f} | "
                    f"{rec.original_height_m:.1f} | {rec.capped_height_m:.1f} | `{rec.zone}` | "
                    f"`{rec.height_source}` | {rec.reason} |"
                )
        lines.append("")
        return "\n".join(lines)


@dataclass(slots=True)
class CleanupResult:
    """Cleaned GeoDataFrames plus deterministic audit report."""

    buildings: gpd.GeoDataFrame | None
    parts: gpd.GeoDataFrame | None
    trees: gpd.GeoDataFrame | None
    lamps: gpd.GeoDataFrame | None
    report: CleanupReport


def load_zone_priors(areas_yaml_path: Path, target_crs: str = "EPSG:32643") -> list[ZonePrior]:
    """Load neighbourhood polygons and max-height priors from ``cities/<city>/areas.yaml``."""
    data: dict[str, Any] = yaml.safe_load(areas_yaml_path.read_text(encoding="utf-8")) or {}
    transformer = Transformer.from_crs("EPSG:4326", target_crs, always_xy=True)

    priors: list[ZonePrior] = []
    for entry in data.get("areas") or []:
        ring = entry.get("polygon_wgs84") or []
        if len(ring) < 4:
            continue
        xs, ys = zip(*ring, strict=True)
        px, py = transformer.transform(list(xs), list(ys))
        poly = Polygon(list(zip(px, py, strict=True)))
        if not poly.is_valid:
            poly = shapely.make_valid(poly)
        typ_h = entry.get("typical_height_m") or {}
        max_h = float(typ_h.get("max", NON_HIGHRISE_MAX_HEIGHT_M))
        priors.append(
            ZonePrior(
                id=str(entry["id"]),
                name=str(entry.get("name", entry["id"])),
                polygon_utm=poly,
                typical_max_height_m=max_h,
            )
        )
    priors.sort(key=lambda z: z.id)
    return priors


def _is_landmark_linked(value: Any) -> bool:
    if value is None:
        return False
    if bool(pd.isna(value)):
        return False
    text = str(value).strip()
    return bool(text) and text.lower() not in ("none", "nan", "null", "<na>")


def _extract_polygonal(geom: BaseGeometry | None, min_area: float = 0.5) -> BaseGeometry | None:
    if geom is None or geom.is_empty:
        return None
    if not geom.is_valid:
        geom = shapely.make_valid(geom)
    if geom.geom_type == "Polygon":
        return geom if geom.area >= min_area else None
    if geom.geom_type in ("MultiPolygon", "GeometryCollection"):
        polys = [g for g in geom.geoms if g.geom_type == "Polygon" and g.area >= min_area]
        if not polys:
            return None
        if len(polys) == 1:
            return polys[0]
        return shapely.MultiPolygon(polys)
    return None


def _build_drivable_road_polygons(
    roads_gdf: gpd.GeoDataFrame | None,
    *,
    extra_buffer_m: float = 0.0,
) -> list[BaseGeometry]:
    """Build buffered carriageway polygons for drivable ground (non-bridge, non-tunnel) roads."""
    if roads_gdf is None or roads_gdf.empty:
        return []
    polys: list[BaseGeometry] = []
    for row in roads_gdf.itertuples(index=False):
        highway = str(getattr(row, "highway", "") or "").lower()
        if highway not in DRIVABLE_HIGHWAYS:
            continue
        is_bridge = bool(getattr(row, "bridge", False)) or int(getattr(row, "layer", 0) or 0) > 0
        is_tunnel = bool(getattr(row, "tunnel", False)) or int(getattr(row, "layer", 0) or 0) < 0
        if is_bridge or is_tunnel:
            continue
        geom = row.geometry
        if geom is None or geom.is_empty:
            continue
        w_raw = getattr(row, "width_m", 4.0)
        width_m = float(w_raw) if w_raw is not None and math.isfinite(float(w_raw)) else 4.0
        half_w = max(width_m * 0.5, 1.0) + extra_buffer_m
        buf = geom.buffer(half_w, quad_segs=4, cap_style=1, join_style=1)
        if not buf.is_empty:
            polys.append(buf)
    return polys


def _clean_building_frame(
    gdf: gpd.GeoDataFrame | None,
    carriageway_polys: list[BaseGeometry],
    carriageway_tree: STRtree | None,
    report: CleanupReport,
    *,
    is_part: bool,
) -> gpd.GeoDataFrame | None:
    if gdf is None or gdf.empty:
        return gdf
    work = gdf.copy()
    if "id" in work.columns:
        work = work.sort_values(by="id", kind="mergesort").reset_index(drop=True)
    else:
        work = work.reset_index(drop=True)

    if is_part:
        report.parts_input = len(work)
    else:
        report.buildings_input = len(work)

    if carriageway_tree is None or not carriageway_polys:
        return work

    keep_indices: list[int] = []
    updated_geoms: list[BaseGeometry] = []
    has_area_col = "footprint_area_m2" in work.columns
    has_lm_col = "is_landmark_id" in work.columns
    updated_areas: list[float] = []

    for idx in range(len(work)):
        geom = work.geometry.iloc[idx]
        if geom is None or geom.is_empty:
            continue
        if not geom.is_valid:
            geom = shapely.make_valid(geom)
        area_orig = float(geom.area)
        if area_orig <= 1e-6:
            continue

        hit_idxs = carriageway_tree.query(geom, predicate="intersects")
        if len(hit_idxs) == 0:
            keep_indices.append(idx)
            updated_geoms.append(geom)
            if has_area_col:
                updated_areas.append(area_orig)
            continue

        local_road_union = shapely.unary_union([carriageway_polys[int(i)] for i in hit_idxs])
        overlap_geom = geom.intersection(local_road_union)
        overlap_area = float(overlap_geom.area)
        if overlap_area <= 1e-3:
            keep_indices.append(idx)
            updated_geoms.append(geom)
            if has_area_col:
                updated_areas.append(area_orig)
            continue

        is_landmark = has_lm_col and _is_landmark_linked(work["is_landmark_id"].iloc[idx])
        overlap_frac = overlap_area / area_orig

        if overlap_frac > BUILDING_DROP_OVERLAP_FRACTION and not is_landmark:
            if is_part:
                report.parts_dropped_road_overlap += 1
            else:
                report.buildings_dropped_road_overlap += 1
            continue

        clipped_raw = geom.difference(local_road_union)
        clipped_poly = _extract_polygonal(clipped_raw, min_area=MIN_CLIPPED_BUILDING_AREA_M2)
        if clipped_poly is None:
            if is_landmark:
                # Never drop a landmark-linked building even if clipping leaves nothing
                report.buildings_landmarks_clip_empty_kept_orig += 1
                keep_indices.append(idx)
                updated_geoms.append(geom)
                if has_area_col:
                    updated_areas.append(area_orig)
            else:
                if is_part:
                    report.parts_dropped_road_overlap += 1
                else:
                    report.buildings_dropped_road_overlap += 1
            continue

        if is_part:
            report.parts_clipped_road_overlap += 1
        else:
            report.buildings_clipped_road_overlap += 1
            if is_landmark:
                report.buildings_landmarks_clipped_kept += 1

        keep_indices.append(idx)
        updated_geoms.append(clipped_poly)
        if has_area_col:
            updated_areas.append(float(clipped_poly.area))

    out = work.iloc[keep_indices].copy().reset_index(drop=True)
    out = out.set_geometry(gpd.GeoSeries(updated_geoms, crs=work.crs))
    if has_area_col:
        out["footprint_area_m2"] = updated_areas
    return out


def _apply_height_caps(
    gdf: gpd.GeoDataFrame | None,
    zone_priors: list[ZonePrior],
    to_wgs84: Transformer,
    report: CleanupReport,
    *,
    is_part: bool,
) -> gpd.GeoDataFrame | None:
    if gdf is None or gdf.empty or "height_m" not in gdf.columns:
        return gdf
    out = gdf.copy()
    heights = out["height_m"].to_numpy(dtype=np.float64, copy=True)
    has_id = "id" in out.columns
    has_hs = "height_source" in out.columns

    for idx in range(len(out)):
        orig_h = float(heights[idx])
        if not math.isfinite(orig_h):
            continue
        if orig_h <= NON_HIGHRISE_MAX_HEIGHT_M:
            continue

        geom = out.geometry.iloc[idx]
        if geom is None or geom.is_empty:
            continue
        centroid = geom.centroid

        matching_zones = [zp for zp in zone_priors if zp.polygon_utm.contains(centroid)]
        in_highrise = any(zp.id in HIGH_RISE_ZONES for zp in matching_zones)

        new_h = orig_h
        zone_label = "outside_named_areas"
        reason = ""

        if in_highrise:
            hr_zone = sorted(zp.id for zp in matching_zones if zp.id in HIGH_RISE_ZONES)[0]
            zone_label = hr_zone
            if orig_h > GLOBAL_MAX_HEIGHT_M:
                new_h = GLOBAL_MAX_HEIGHT_M
                reason = f"global cap {GLOBAL_MAX_HEIGHT_M:.0f} m (high-rise zone)"
                report.buildings_global_capped_320m += 1
        else:
            if matching_zones:
                # Choose most permissive matching zone prior, clamped to <= 120 m
                best_zone = max(matching_zones, key=lambda zp: zp.typical_max_height_m)
                zone_label = best_zone.id
                zone_cap = min(NON_HIGHRISE_MAX_HEIGHT_M, best_zone.typical_max_height_m)
            else:
                zone_cap = FALLBACK_OUTSIDE_AREA_CAP_M
            if orig_h > zone_cap:
                new_h = zone_cap
                if orig_h > GLOBAL_MAX_HEIGHT_M:
                    reason = (
                        f"global >{GLOBAL_MAX_HEIGHT_M:.0f} m & non-high-rise zone cap "
                        f"{zone_cap:.0f} m"
                    )
                    report.buildings_global_capped_320m += 1
                else:
                    reason = f"non-high-rise zone cap {zone_cap:.0f} m"
                    report.buildings_zone_capped_120m += 1

        if new_h < orig_h:
            heights[idx] = new_h
            lon, lat = to_wgs84.transform(float(centroid.x), float(centroid.y))
            feat_id = str(out["id"].iloc[idx]) if has_id else f"row-{idx}"
            hs = str(out["height_source"].iloc[idx]) if has_hs else "unknown"
            report.buildings_height_capped += 1
            report.capped_buildings.append(
                CappedBuildingRecord(
                    feature_id=feat_id,
                    lat=float(lat),
                    lon=float(lon),
                    original_height_m=orig_h,
                    capped_height_m=new_h,
                    zone=zone_label,
                    height_source=hs,
                    is_part=is_part,
                    reason=reason,
                )
            )

    out["height_m"] = heights
    return out


def _filter_trees_in_corridors(
    trees_gdf: gpd.GeoDataFrame | None,
    corridor_polys: list[BaseGeometry],
    corridor_tree: STRtree | None,
    report: CleanupReport,
) -> gpd.GeoDataFrame | None:
    if trees_gdf is None or trees_gdf.empty:
        return trees_gdf
    report.trees_input = len(trees_gdf)
    if corridor_tree is None or not corridor_polys:
        return trees_gdf

    xs = trees_gdf["x"].to_numpy(dtype=np.float64)
    ys = trees_gdf["y"].to_numpy(dtype=np.float64)
    pts = shapely.points(xs, ys)
    hit_pt_idx, _ = corridor_tree.query(pts, predicate="intersects")
    drop_mask = np.zeros(len(trees_gdf), dtype=bool)
    if len(hit_pt_idx) > 0:
        drop_mask[hit_pt_idx] = True

    report.trees_dropped_road_corridor = int(np.sum(drop_mask))
    return trees_gdf.loc[~drop_mask].reset_index(drop=True)


def _filter_lamps_in_buildings(
    lamps_gdf: gpd.GeoDataFrame | None,
    buildings_gdf: gpd.GeoDataFrame | None,
    report: CleanupReport,
) -> gpd.GeoDataFrame | None:
    if lamps_gdf is None or lamps_gdf.empty:
        return lamps_gdf
    report.lamps_input = len(lamps_gdf)
    if buildings_gdf is None or buildings_gdf.empty:
        return lamps_gdf

    b_geoms = [g for g in buildings_gdf.geometry if g is not None and not g.is_empty]
    if not b_geoms:
        return lamps_gdf
    b_tree = STRtree(b_geoms)

    xs = lamps_gdf["x"].to_numpy(dtype=np.float64)
    ys = lamps_gdf["y"].to_numpy(dtype=np.float64)
    pts = shapely.points(xs, ys)
    hit_pt_idx, _ = b_tree.query(pts, predicate="intersects")
    drop_mask = np.zeros(len(lamps_gdf), dtype=bool)
    if len(hit_pt_idx) > 0:
        drop_mask[hit_pt_idx] = True

    report.lamps_dropped_inside_building = int(np.sum(drop_mask))
    return lamps_gdf.loc[~drop_mask].reset_index(drop=True)


def run_cleanup(
    buildings_gdf: gpd.GeoDataFrame | None,
    parts_gdf: gpd.GeoDataFrame | None,
    roads_gdf: gpd.GeoDataFrame | None,
    trees_gdf: gpd.GeoDataFrame | None,
    lamps_gdf: gpd.GeoDataFrame | None,
    *,
    areas_yaml_path: Path | None = None,
    crs: str = "EPSG:32643",
) -> CleanupResult:
    """Apply all deterministic bake-time cleanup rules and return cleaned layers + report."""
    report = CleanupReport()

    carriageway_polys = _build_drivable_road_polygons(roads_gdf, extra_buffer_m=0.0)
    carriageway_tree = STRtree(carriageway_polys) if carriageway_polys else None

    clean_buildings = _clean_building_frame(
        buildings_gdf, carriageway_polys, carriageway_tree, report, is_part=False
    )
    clean_parts = _clean_building_frame(
        parts_gdf, carriageway_polys, carriageway_tree, report, is_part=True
    )

    zone_priors = (
        load_zone_priors(areas_yaml_path, target_crs=crs)
        if areas_yaml_path is not None and areas_yaml_path.is_file()
        else []
    )
    to_wgs84 = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)

    clean_buildings = _apply_height_caps(
        clean_buildings, zone_priors, to_wgs84, report, is_part=False
    )
    clean_parts = _apply_height_caps(clean_parts, zone_priors, to_wgs84, report, is_part=True)
    report.capped_buildings.sort(key=lambda r: (-r.original_height_m, r.feature_id))

    tree_corridor_polys = _build_drivable_road_polygons(
        roads_gdf, extra_buffer_m=TREE_CORRIDOR_BUFFER_M
    )
    tree_corridor_tree = STRtree(tree_corridor_polys) if tree_corridor_polys else None
    clean_trees = _filter_trees_in_corridors(
        trees_gdf, tree_corridor_polys, tree_corridor_tree, report
    )

    # Filter lamps against cleaned buildings so lamps next to dropped/clipped buildings remain
    clean_lamps = _filter_lamps_in_buildings(lamps_gdf, clean_buildings, report)

    return CleanupResult(
        buildings=clean_buildings,
        parts=clean_parts,
        trees=clean_trees,
        lamps=clean_lamps,
        report=report,
    )


def write_cleanup_report(report: CleanupReport, out_path: Path) -> None:
    """Write ``docs/reports/cleanup.md`` deterministically."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(report.to_markdown(), encoding="utf-8")
