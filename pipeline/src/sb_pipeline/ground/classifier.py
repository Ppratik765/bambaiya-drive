"""Deterministic ground-class, blend, shoreline distance, and base-AO classifier (ADR-0008).

Produces compact float32 additive vertex attributes for terrain and water glTF meshes:
- ``_GROUND_CLASS`` (scalar, 0..7):
    0 = built_up
    1 = park_grass
    2 = maidan_turf
    3 = beach_sand
    4 = wet_sand
    5 = plaza_paved
    6 = rail_ballast
    7 = industrial_dirt
- ``_GROUND_BLEND`` (VEC4): soft weights ``(grass, sand, paved, industrial_dirt)``
- ``_SHORE_DIST`` (scalar, metres): clamped distance to nearest water.parquet shoreline
- ``_BASE_AO`` (scalar, 0..1): contact AO near building footprints & under bridge/flyover decks
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path

import geopandas as gpd
import numpy as np
import shapely
import shapely.wkt
from numpy.typing import NDArray
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Polygon
from shapely.geometry.base import BaseGeometry

GROUND_CLASS_BUILT_UP = 0.0
GROUND_CLASS_PARK_GRASS = 1.0
GROUND_CLASS_MAIDAN_TURF = 2.0
GROUND_CLASS_BEACH_SAND = 3.0
GROUND_CLASS_WET_SAND = 4.0
GROUND_CLASS_PLAZA_PAVED = 5.0
GROUND_CLASS_RAIL_BALLAST = 6.0
GROUND_CLASS_INDUSTRIAL_DIRT = 7.0

SHORE_DIST_MAX_M = 500.0
WET_SAND_MAX_DIST_M = 14.0
BEACH_FRINGE_MAX_DIST_M = 28.0
BUILDING_AO_RADIUS_M = 10.0
BRIDGE_AO_PADDING_M = 4.5
RAIL_BALLAST_HALF_WIDTH_M = 6.0
BLEND_SMOOTH_DIST_M = 16.0

# Well-known South Mumbai green/turf zones expressed in local metres (fallback safeguard
# when OSM/Overture polygons are missing or tagged as generic recreation/other).
# Each tuple: (name, cx_local, cz_local, rx_m, rz_m, angle_rad, ground_class_id)
KNOWN_GREEN_ZONES_LOCAL: tuple[tuple[str, float, float, float, float, float, float], ...] = (
    ("oval-maidan", -125.0, 2765.0, 92.0, 310.0, 0.14, GROUND_CLASS_MAIDAN_TURF),
    ("cross-maidan", -165.0, 1785.0, 115.0, 160.0, 0.12, GROUND_CLASS_MAIDAN_TURF),
    ("azad-maidan", 120.0, 1700.0, 145.0, 210.0, 0.12, GROUND_CLASS_MAIDAN_TURF),
    ("mahalaxmi-racecourse", -1075.0, -3335.0, 270.0, 420.0, 0.22, GROUND_CLASS_MAIDAN_TURF),
    ("hanging-gardens", -2735.0, -35.0, 145.0, 165.0, -0.1, GROUND_CLASS_PARK_GRASS),
    ("kamala-nehru-park", -2690.0, 145.0, 110.0, 95.0, 0.0, GROUND_CLASS_PARK_GRASS),
)

_PARK_CLASSES = frozenset({"park", "garden", "forest", "grass", "wetland"})
_MAIDAN_CLASSES = frozenset({"maidan", "recreation", "cemetery"})
_BEACH_CLASSES = frozenset({"beach", "sand"})
_PLAZA_CLASSES = frozenset({"plaza", "pedestrian", "square", "promenade"})
_INDUSTRIAL_CLASSES = frozenset({"industrial", "port", "quarry", "brownfield", "construction"})


@dataclass(frozen=True, slots=True)
class GroundAttributes:
    """Per-vertex additive ground attributes matching ADR-0008."""

    ground_class: NDArray[np.float32]  # (N,)
    ground_blend: NDArray[np.float32]  # (N, 4) -> (grass, sand, paved, industrial_dirt)
    shore_dist: NDArray[np.float32]  # (N,)
    base_ao: NDArray[np.float32]  # (N,)


def classify_land_class_name(land_class: object, name: object = None) -> float:
    """Map a ``land.parquet`` row's ``land_class`` and ``name`` to ``_GROUND_CLASS`` (0..7)."""
    lc = land_class.strip().lower() if isinstance(land_class, str) else ""
    nm = name.strip().lower() if isinstance(name, str) else ""

    if nm:
        if "maidan" in nm or "racecourse" in nm or "race course" in nm or "gymkhana" in nm:
            return GROUND_CLASS_MAIDAN_TURF
        if "hanging garden" in nm or "kamala nehru" in nm or "botanical" in nm:
            return GROUND_CLASS_PARK_GRASS
        if "chowpatty" in nm or "beach" in nm or "chaupati" in nm:
            return GROUND_CLASS_BEACH_SAND
        if "promenade" in nm or "plaza" in nm or "square" in nm:
            return GROUND_CLASS_PLAZA_PAVED

    if lc in _BEACH_CLASSES:
        return GROUND_CLASS_BEACH_SAND
    if lc in _MAIDAN_CLASSES:
        return GROUND_CLASS_MAIDAN_TURF
    if lc in _PARK_CLASSES:
        return GROUND_CLASS_PARK_GRASS
    if lc in _PLAZA_CLASSES:
        return GROUND_CLASS_PLAZA_PAVED
    if lc in _INDUSTRIAL_CLASSES:
        return GROUND_CLASS_INDUSTRIAL_DIRT
    return GROUND_CLASS_BUILT_UP


def _extract_boundary_segments(geom: BaseGeometry) -> list[LineString]:
    boundary = geom.boundary
    if boundary.is_empty:
        return []
    lines: list[LineString] = []
    stack: list[BaseGeometry] = [boundary]
    while stack:
        g = stack.pop()
        if g.geom_type == "LineString" and not g.is_empty:
            coords = list(g.coords)
            for i in range(len(coords) - 1):
                p0, p1 = coords[i], coords[i + 1]
                if p0[0] != p1[0] or p0[1] != p1[1]:
                    lines.append(LineString([p0, p1]))
        elif hasattr(g, "geoms"):
            stack.extend(g.geoms)
    return lines


def _ellipse_poly_utm(
    cx_local: float,
    cz_local: float,
    rx_m: float,
    rz_m: float,
    angle_rad: float,
    origin_easting: float,
    origin_northing: float,
    segments: int = 28,
) -> Polygon:
    cos_a = math.cos(angle_rad)
    sin_a = math.sin(angle_rad)
    pts: list[tuple[float, float]] = []
    for i in range(segments):
        theta = (2.0 * math.pi * i) / segments
        px = rx_m * math.cos(theta)
        pz = rz_m * math.sin(theta)
        lx = cx_local + px * cos_a - pz * sin_a
        lz = cz_local + px * sin_a + pz * cos_a
        pts.append((origin_easting + lx, origin_northing - lz))
    pts.append(pts[0])
    return Polygon(pts)


def _priority_for_class(class_id: float) -> int:
    """Resolve overlapping landuse polygons deterministically (higher wins)."""
    cid = int(round(class_id))
    if cid in (int(GROUND_CLASS_BEACH_SAND), int(GROUND_CLASS_WET_SAND)):
        return 60
    if cid == int(GROUND_CLASS_RAIL_BALLAST):
        return 55
    if cid == int(GROUND_CLASS_MAIDAN_TURF):
        return 50
    if cid == int(GROUND_CLASS_PARK_GRASS):
        return 45
    if cid == int(GROUND_CLASS_PLAZA_PAVED):
        return 40
    if cid == int(GROUND_CLASS_INDUSTRIAL_DIRT):
        return 30
    return 10


def _base_blend_for_class(class_id: float) -> tuple[float, float, float, float]:
    """Return ``(grass, sand, paved, industrial_dirt)`` target blend vector for a class."""
    cid = int(round(class_id))
    if cid in (int(GROUND_CLASS_PARK_GRASS), int(GROUND_CLASS_MAIDAN_TURF)):
        return (1.0, 0.0, 0.0, 0.0)
    if cid in (int(GROUND_CLASS_BEACH_SAND), int(GROUND_CLASS_WET_SAND)):
        return (0.0, 1.0, 0.0, 0.0)
    if cid == int(GROUND_CLASS_PLAZA_PAVED):
        return (0.0, 0.0, 1.0, 0.0)
    if cid in (int(GROUND_CLASS_INDUSTRIAL_DIRT), int(GROUND_CLASS_RAIL_BALLAST)):
        return (0.0, 0.0, 0.0, 1.0)
    return (0.0, 0.0, 0.35, 0.15)


@dataclass(slots=True)
class GroundClassifier:
    """Spatial evaluator for ADR-0008 terrain & water vertex attributes."""

    land_geoms: list[BaseGeometry]
    land_classes: NDArray[np.float32]
    land_priorities: NDArray[np.int32]
    land_tree: STRtree | None
    water_boundary_segs: list[LineString]
    water_boundary_tree: STRtree | None
    water_geoms: list[BaseGeometry]
    water_tree: STRtree | None
    building_geoms: list[BaseGeometry]
    building_tree: STRtree | None
    bridge_segs: list[LineString]
    bridge_half_widths: NDArray[np.float32]
    bridge_tree: STRtree | None
    rail_segs: list[LineString]
    rail_tree: STRtree | None
    has_known_mumbai_greens: bool = False

    def compute_shore_dist(
        self, east: NDArray[np.float64], north: NDArray[np.float64]
    ) -> NDArray[np.float32]:
        """Compute clamped distance in metres to the nearest water shoreline."""
        e_flat = np.asarray(east, dtype=np.float64).ravel()
        n_flat = np.asarray(north, dtype=np.float64).ravel()
        out = np.full(e_flat.size, SHORE_DIST_MAX_M, dtype=np.float32)
        if self.water_boundary_tree is None or not self.water_boundary_segs or e_flat.size == 0:
            return out
        pts = shapely.points(e_flat, n_flat)
        nearest_idx = self.water_boundary_tree.nearest(pts)
        seg_arr = np.array(self.water_boundary_segs, dtype=object)[nearest_idx]
        dist = shapely.distance(pts, seg_arr)
        return np.clip(dist, 0.0, SHORE_DIST_MAX_M).astype(np.float32)

    def evaluate_water_shore_dist(
        self, east: NDArray[np.float64], north: NDArray[np.float64]
    ) -> NDArray[np.float32]:
        """Return ``_SHORE_DIST`` (metres) for water/sea vertices."""
        return self.compute_shore_dist(east, north)

    def evaluate(
        self,
        east: NDArray[np.float64],
        north: NDArray[np.float64],
        gy: NDArray[np.float64] | None = None,
    ) -> GroundAttributes:
        """Compute ``_GROUND_CLASS``, ``_GROUND_BLEND``, ``_SHORE_DIST``, and ``_BASE_AO``."""
        e_flat = np.asarray(east, dtype=np.float64).ravel()
        n_flat = np.asarray(north, dtype=np.float64).ravel()
        count = e_flat.size

        g_class = np.full(count, GROUND_CLASS_BUILT_UP, dtype=np.float32)
        g_blend = np.zeros((count, 4), dtype=np.float32)
        g_blend[:, 2] = 0.35  # subtle urban paved default
        g_blend[:, 3] = 0.15  # subtle urban dirt default
        base_ao = np.ones(count, dtype=np.float32)

        if count == 0:
            return GroundAttributes(
                ground_class=g_class,
                ground_blend=g_blend,
                shore_dist=np.zeros(0, dtype=np.float32),
                base_ao=base_ao,
            )

        pts = shapely.points(e_flat, n_flat)
        shore_dist = self.compute_shore_dist(e_flat, n_flat)

        # 1) Hard polygon land-class assignment with deterministic priority
        best_prio = np.zeros(count, dtype=np.int32)
        if self.land_tree is not None and self.land_geoms:
            pt_idx, poly_idx = self.land_tree.query(pts, predicate="intersects")
            if len(pt_idx) > 0:
                for p_i, g_i in zip(pt_idx.tolist(), poly_idx.tolist(), strict=False):
                    prio = int(self.land_priorities[g_i])
                    if prio >= best_prio[p_i]:
                        best_prio[p_i] = prio
                        g_class[p_i] = self.land_classes[g_i]

        # 2) Rail ballast override along surface rail corridors
        if self.rail_tree is not None and self.rail_segs:
            q_boxes = shapely.box(
                e_flat - RAIL_BALLAST_HALF_WIDTH_M,
                n_flat - RAIL_BALLAST_HALF_WIDTH_M,
                e_flat + RAIL_BALLAST_HALF_WIDTH_M,
                n_flat + RAIL_BALLAST_HALF_WIDTH_M,
            )
            pt_idx, r_idx = self.rail_tree.query(q_boxes)
            if len(pt_idx) > 0:
                r_geoms = np.array(self.rail_segs, dtype=object)[r_idx]
                dists = shapely.distance(pts[pt_idx], r_geoms)
                hit = dists <= RAIL_BALLAST_HALF_WIDTH_M
                if np.any(hit):
                    hit_pts = pt_idx[hit]
                    rail_prio = _priority_for_class(GROUND_CLASS_RAIL_BALLAST)
                    for p_i in hit_pts.tolist():
                        if rail_prio >= best_prio[p_i]:
                            best_prio[p_i] = rail_prio
                            g_class[p_i] = np.float32(GROUND_CLASS_RAIL_BALLAST)

        # 3) Wet-sand darkening along tide line (<= 14 m from water and low elevation)
        elev = (
            np.asarray(gy, dtype=np.float64).ravel()
            if gy is not None
            else np.zeros(count, dtype=np.float64)
        )
        is_beach = g_class == np.float32(GROUND_CLASS_BEACH_SAND)
        low_coast = elev <= 2.4
        wet_mask = (shore_dist <= WET_SAND_MAX_DIST_M) & (
            is_beach | ((g_class == np.float32(GROUND_CLASS_BUILT_UP)) & low_coast)
        )
        g_class[wet_mask] = np.float32(GROUND_CLASS_WET_SAND)

        # Soft beach sand fringe just inland of wet sand
        dry_sand_fringe = (
            (shore_dist > WET_SAND_MAX_DIST_M) & (shore_dist <= BEACH_FRINGE_MAX_DIST_M) & is_beach
        )
        g_class[dry_sand_fringe] = np.float32(GROUND_CLASS_BEACH_SAND)

        # 4) Seed _GROUND_BLEND from class, then smoothly blend across landuse edges
        for i in range(count):
            g_blend[i] = _base_blend_for_class(float(g_class[i]))

        if self.land_tree is not None and self.land_geoms:
            q_boxes = shapely.box(
                e_flat - BLEND_SMOOTH_DIST_M,
                n_flat - BLEND_SMOOTH_DIST_M,
                e_flat + BLEND_SMOOTH_DIST_M,
                n_flat + BLEND_SMOOTH_DIST_M,
            )
            pt_idx, poly_idx = self.land_tree.query(q_boxes)
            if len(pt_idx) > 0:
                land_arr = np.array(self.land_geoms, dtype=object)[poly_idx]
                dists = shapely.distance(pts[pt_idx], land_arr)
                near = dists <= BLEND_SMOOTH_DIST_M
                if np.any(near):
                    n_pts = pt_idx[near]
                    n_polys = poly_idx[near]
                    n_dists = dists[near]
                    w_acc = np.zeros(count, dtype=np.float32)
                    b_acc = np.zeros((count, 4), dtype=np.float32)
                    for p_i, g_i, d_m in zip(
                        n_pts.tolist(), n_polys.tolist(), n_dists.tolist(), strict=False
                    ):
                        # Smooth cosine weight: 1.0 inside polygon, 0.0 at BLEND_SMOOTH_DIST_M
                        if d_m <= 0.01:
                            w = 1.0
                        else:
                            u = min(1.0, d_m / BLEND_SMOOTH_DIST_M)
                            w = 0.5 * (1.0 + math.cos(math.pi * u))
                        target = _base_blend_for_class(float(self.land_classes[g_i]))
                        # Weight strongly for grass/maidan/beach so greens read crisply from afar
                        cls_val = int(round(float(self.land_classes[g_i])))
                        if cls_val in (
                            int(GROUND_CLASS_PARK_GRASS),
                            int(GROUND_CLASS_MAIDAN_TURF),
                        ):
                            w *= 1.35
                        w_f = float(w)
                        w_acc[p_i] += w_f
                        b_acc[p_i, 0] += target[0] * w_f
                        b_acc[p_i, 1] += target[1] * w_f
                        b_acc[p_i, 2] += target[2] * w_f
                        b_acc[p_i, 3] += target[3] * w_f
                    active = w_acc > 1e-4
                    g_blend[active] = b_acc[active] / w_acc[active, None]

        # Enforce strong wet-sand weight near the tide line
        if np.any(wet_mask):
            wet_t = np.clip(1.0 - shore_dist[wet_mask] / WET_SAND_MAX_DIST_M, 0.35, 1.0)
            g_blend[wet_mask, 1] = np.maximum(g_blend[wet_mask, 1], wet_t)
            total_w = np.maximum(g_blend[wet_mask].sum(axis=1, keepdims=True), 1.0)
            g_blend[wet_mask] /= total_w

        # Normalize _GROUND_BLEND so sum <= 1.0
        row_sum = g_blend.sum(axis=1, keepdims=True)
        over = row_sum[:, 0] > 1.0
        if np.any(over):
            g_blend[over] /= row_sum[over]

        # 5) Fake _BASE_AO near building footprints (contact shadowing without point lights)
        if self.building_tree is not None and self.building_geoms:
            q_boxes = shapely.box(
                e_flat - BUILDING_AO_RADIUS_M,
                n_flat - BUILDING_AO_RADIUS_M,
                e_flat + BUILDING_AO_RADIUS_M,
                n_flat + BUILDING_AO_RADIUS_M,
            )
            pt_idx, b_idx = self.building_tree.query(q_boxes)
            if len(pt_idx) > 0:
                b_arr = np.array(self.building_geoms, dtype=object)[b_idx]
                dists = shapely.distance(pts[pt_idx], b_arr)
                near = dists <= BUILDING_AO_RADIUS_M
                if np.any(near):
                    n_pts = pt_idx[near]
                    n_dists = dists[near]
                    # 0.56 right at wall/footprint edge -> 1.0 at BUILDING_AO_RADIUS_M
                    t = np.clip(n_dists / BUILDING_AO_RADIUS_M, 0.0, 1.0)
                    ao_val = (0.56 + 0.44 * (t * t * (3.0 - 2.0 * t))).astype(np.float32)
                    np.minimum.at(base_ao, n_pts, ao_val)

        # 6) Fake _BASE_AO under bridge / flyover decks
        if self.bridge_tree is not None and self.bridge_segs:
            pad = float(np.max(self.bridge_half_widths) + BRIDGE_AO_PADDING_M)
            q_boxes = shapely.box(e_flat - pad, n_flat - pad, e_flat + pad, n_flat + pad)
            pt_idx, br_idx = self.bridge_tree.query(q_boxes)
            if len(pt_idx) > 0:
                br_arr = np.array(self.bridge_segs, dtype=object)[br_idx]
                dists = shapely.distance(pts[pt_idx], br_arr)
                hw = self.bridge_half_widths[br_idx]
                limit = hw + BRIDGE_AO_PADDING_M
                under = dists <= limit
                if np.any(under):
                    u_pts = pt_idx[under]
                    u_d = dists[under]
                    u_hw = hw[under]
                    t = np.clip((u_d - u_hw) / BRIDGE_AO_PADDING_M, 0.0, 1.0)
                    ao_val = (0.42 + 0.58 * (t * t * (3.0 - 2.0 * t))).astype(np.float32)
                    np.minimum.at(base_ao, u_pts, ao_val)

        return GroundAttributes(
            ground_class=g_class,
            ground_blend=g_blend,
            shore_dist=shore_dist,
            base_ao=np.clip(base_ao, 0.35, 1.0).astype(np.float32),
        )


def _extract_lines(geom: BaseGeometry) -> list[LineString]:
    if isinstance(geom, LineString):
        return [geom] if geom.length > 0.5 else []
    if isinstance(geom, MultiLineString):
        return [g for g in geom.geoms if g.length > 0.5]
    return []


def build_ground_classifier(
    land_gdf: gpd.GeoDataFrame | None,
    water_gdf: gpd.GeoDataFrame | None,
    buildings_gdf: gpd.GeoDataFrame | None = None,
    roads_gdf: gpd.GeoDataFrame | None = None,
    rail_gdf: gpd.GeoDataFrame | None = None,
    *,
    origin_easting: float = 0.0,
    origin_northing: float = 0.0,
    landmarks_path: Path | None = None,
    add_known_mumbai_greens: bool = True,
) -> GroundClassifier:
    """Build a reusable spatial ``GroundClassifier`` for one bake run."""
    land_geoms: list[BaseGeometry] = []
    land_cls_list: list[float] = []
    land_prio_list: list[int] = []

    if land_gdf is not None and not land_gdf.empty:
        for row in land_gdf.itertuples(index=False):
            geom = getattr(row, "geometry", None)
            if geom is None or geom.is_empty:
                continue
            cls_id = classify_land_class_name(
                getattr(row, "land_class", None),
                getattr(row, "name", None),
            )
            if cls_id == GROUND_CLASS_BUILT_UP:
                continue
            land_geoms.append(geom)
            land_cls_list.append(cls_id)
            land_prio_list.append(_priority_for_class(cls_id))

    # Add resolved landmark polygon overrides for Mahalaxmi Racecourse & Oval Maidan if present
    if landmarks_path is not None and landmarks_path.is_file():
        try:
            raw = json.loads(landmarks_path.read_text(encoding="utf-8"))
            for entry in raw.get("landmarks", []) if isinstance(raw, dict) else []:
                if not isinstance(entry, dict) or entry.get("resolved") is False:
                    continue
                lm_id = str(entry.get("id") or "")
                wkt = entry.get("geometry_epsg32643_wkt")
                if not isinstance(wkt, str) or not wkt.strip():
                    continue
                if lm_id in ("oval-maidan-frontage", "mahalaxmi-racecourse"):
                    geom = shapely.wkt.loads(wkt)
                    if geom.geom_type in ("Polygon", "MultiPolygon") and geom.area > 500.0:
                        land_geoms.append(geom)
                        land_cls_list.append(GROUND_CLASS_MAIDAN_TURF)
                        land_prio_list.append(55)
        except Exception:
            pass

    # Add Mumbai known green-zone fallbacks ONLY when world origin matches Mumbai (UTM 43N)
    # so tiny unit-test synthetic grids aren't affected.
    is_mumbai_origin = (
        260_000.0 <= origin_easting <= 290_000.0 and 2_080_000.0 <= origin_northing <= 2_115_000.0
    )
    if add_known_mumbai_greens and is_mumbai_origin:
        # Only add fallback ellipses if they overlap our existing data bounds (avoids polluting
        # smoke fixtures far from a given park).
        data_bounds = None
        if water_gdf is not None and not water_gdf.empty:
            data_bounds = water_gdf.total_bounds
        elif land_gdf is not None and not land_gdf.empty:
            data_bounds = land_gdf.total_bounds
        elif buildings_gdf is not None and not buildings_gdf.empty:
            data_bounds = buildings_gdf.total_bounds
        if data_bounds is not None:
            min_e, min_n, max_e, max_n = (float(v) for v in data_bounds)
            for _name, cx_l, cz_l, rx, rz, ang, cls_id in KNOWN_GREEN_ZONES_LOCAL:
                e_c = origin_easting + cx_l
                n_c = origin_northing - cz_l
                if min_e - 600.0 <= e_c <= max_e + 600.0 and min_n - 600.0 <= n_c <= max_n + 600.0:
                    # Skip if an explicit park/maidan polygon already covers most of this centre
                    pt_c = shapely.Point(e_c, n_c)
                    already_green = any(
                        g.contains(pt_c)
                        for g, c in zip(land_geoms, land_cls_list, strict=False)
                        if c in (GROUND_CLASS_PARK_GRASS, GROUND_CLASS_MAIDAN_TURF)
                    )
                    if not already_green:
                        land_geoms.append(
                            _ellipse_poly_utm(
                                cx_l, cz_l, rx, rz, ang, origin_easting, origin_northing
                            )
                        )
                        land_cls_list.append(cls_id)
                        land_prio_list.append(_priority_for_class(cls_id))

    water_geoms: list[BaseGeometry] = []
    water_boundary_segs: list[LineString] = []
    if water_gdf is not None and not water_gdf.empty:
        valid_water = [
            shapely.make_valid(g) if not g.is_valid else g
            for g in water_gdf.geometry
            if g is not None and not g.is_empty
        ]
        if valid_water:
            water_geoms = valid_water
            w_union = shapely.unary_union(valid_water)
            if not w_union.is_valid:
                w_union = shapely.make_valid(w_union)
            water_boundary_segs = _extract_boundary_segments(w_union)

    building_geoms: list[BaseGeometry] = []
    if buildings_gdf is not None and not buildings_gdf.empty:
        building_geoms = [g for g in buildings_gdf.geometry if g is not None and not g.is_empty]

    bridge_segs: list[LineString] = []
    bridge_hw_list: list[float] = []
    if roads_gdf is not None and not roads_gdf.empty:
        for row in roads_gdf.itertuples(index=False):
            is_bridge = (
                bool(getattr(row, "bridge", False)) or int(getattr(row, "layer", 0) or 0) > 0
            )
            if not is_bridge:
                continue
            geom = getattr(row, "geometry", None)
            if geom is None or geom.is_empty:
                continue
            hw = max(float(getattr(row, "width_m", 10.0) or 10.0) * 0.5, 3.0)
            for line in _extract_lines(geom):
                bridge_segs.append(line)
                bridge_hw_list.append(hw)

    rail_segs: list[LineString] = []
    if rail_gdf is not None and not rail_gdf.empty:
        for row in rail_gdf.itertuples(index=False):
            is_tunnel = (
                bool(getattr(row, "tunnel", False)) or int(getattr(row, "layer", 0) or 0) < 0
            )
            if is_tunnel:
                continue
            geom = getattr(row, "geometry", None)
            if geom is None or geom.is_empty:
                continue
            rail_segs.extend(_extract_lines(geom))

    land_classes = np.array(land_cls_list, dtype=np.float32)
    land_priorities = np.array(land_prio_list, dtype=np.int32)
    bridge_half_widths = np.array(bridge_hw_list, dtype=np.float32)

    return GroundClassifier(
        land_geoms=land_geoms,
        land_classes=land_classes,
        land_priorities=land_priorities,
        land_tree=STRtree(land_geoms) if land_geoms else None,
        water_boundary_segs=water_boundary_segs,
        water_boundary_tree=STRtree(water_boundary_segs) if water_boundary_segs else None,
        water_geoms=water_geoms,
        water_tree=STRtree(water_geoms) if water_geoms else None,
        building_geoms=building_geoms,
        building_tree=STRtree(building_geoms) if building_geoms else None,
        bridge_segs=bridge_segs,
        bridge_half_widths=bridge_half_widths,
        bridge_tree=STRtree(bridge_segs) if bridge_segs else None,
        rail_segs=rail_segs,
        rail_tree=STRtree(rail_segs) if rail_segs else None,
        has_known_mumbai_greens=is_mumbai_origin,
    )
