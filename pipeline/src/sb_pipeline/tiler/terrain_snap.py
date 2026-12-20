"""ADR-0005 terrain clamping, sea depression, road-corridor snapping, and bridge solver."""

from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import rasterio
import shapely
from numpy.typing import NDArray
from rasterio.features import geometry_mask
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, median_filter
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, box
from shapely.geometry.base import BaseGeometry

ROAD_CARVE_Z_BIAS_M = 0.10  # Terrain flattened to road_profile - 0.10 m
CORRIDOR_SHOULDER_M = 1.5  # Flat corridor extends width/2 + 1.5 m on each side
LATERAL_SKIRT_M = 4.0  # Smooth cosine blend into surrounding terrain over ~4 m
STATION_STEP_M = 5.0
MIN_COASTAL_ROAD_ELEV_M = 1.5
COASTAL_BUFFER_M = 25.0
SEA_MAX_DEPTH_M = 1.5  # Seafloor depressed smoothly from 0.0 m at shore to -1.5 m
SEA_SHORE_RAMP_M = 20.0  # Smooth ramp distance offshore inside sea polygons


@dataclass(frozen=True, slots=True)
class SnappedRoadProfile:
    """Smoothed 3D centreline stations for a road feature."""

    osm_id: int
    highway: str
    width_m: float
    surface: str | None
    sidewalk: str | None
    bridge: bool
    tunnel: bool
    layer: int
    stations_x: NDArray[np.float64]  # UTM easting
    stations_y: NDArray[np.float64]  # UTM northing
    stations_z: NDArray[np.float64]  # Elevation (m)
    ground_z: NDArray[np.float64]  # Ground elevation under road (m)


@dataclass(slots=True)
class TerrainSnapper:
    """Global clamped DEM + sea depression + ADR-0005 ground road corridor carving evaluator."""

    dem: NDArray[np.float32]  # (H, W) clamped >= 0 on land, <= 0 (0..-1.5 m) inside sea
    min_x: float
    max_y: float
    pixel_w: float
    pixel_h: float
    height: int
    width: int
    seg_p0: NDArray[np.float64]  # (M, 2)
    seg_p1: NDArray[np.float64]  # (M, 2)
    seg_z0: NDArray[np.float64]  # (M,)
    seg_z1: NDArray[np.float64]  # (M,)
    seg_hw: NDArray[np.float64]  # (M,) flat half-width (width/2 + shoulder)
    seg_tree: STRtree | None
    ground_profiles: list[SnappedRoadProfile]
    bridge_profiles: list[SnappedRoadProfile]
    raw_min_m: float
    raw_max_m: float
    clamped_min_m: float
    clamped_max_m: float
    max_snap_residual_m: float
    sea_geoms: list[BaseGeometry] | None = None
    sea_tree: STRtree | None = None
    sea_union: BaseGeometry | None = None
    sea_boundary_segs: list[LineString] | None = None
    sea_boundary_tree: STRtree | None = None
    sea_mask: NDArray[np.bool_] | None = None
    max_corridor_clearance_residual_m: float = 0.0

    def is_in_sea(self, xs: NDArray[np.float64], ys: NDArray[np.float64]) -> NDArray[np.bool_]:
        """Return boolean mask of UTM ``(xs, ys)`` points strictly inside sea/harbour polygons."""
        xs_arr = np.asarray(xs, dtype=np.float64)
        ys_arr = np.asarray(ys, dtype=np.float64)
        shape = xs_arr.shape
        x_flat = xs_arr.ravel()
        y_flat = ys_arr.ravel()
        out = np.zeros(x_flat.size, dtype=bool)
        if self.sea_tree is None or not self.sea_geoms or x_flat.size == 0:
            return out.reshape(shape)
        pts = shapely.points(x_flat, y_flat)
        pt_idx, _ = self.sea_tree.query(pts, predicate="within")
        if len(pt_idx) > 0:
            out[pt_idx] = True
        return out.reshape(shape)

    def _sea_depth_at(
        self, x_sea: NDArray[np.float64], y_sea: NDArray[np.float64]
    ) -> NDArray[np.float64]:
        """Compute smooth shoreline ramp depth in ``[-SEA_MAX_DEPTH_M, 0.0]`` for sea points."""
        if x_sea.size == 0:
            return np.zeros(0, dtype=np.float64)
        if self.sea_boundary_tree is None or not self.sea_boundary_segs:
            return np.full(x_sea.size, -SEA_MAX_DEPTH_M, dtype=np.float64)
        pts = shapely.points(x_sea, y_sea)
        nearest_idx = self.sea_boundary_tree.nearest(pts)
        nearest_geoms = np.array(self.sea_boundary_segs, dtype=object)[nearest_idx]
        dist_m = shapely.distance(pts, nearest_geoms)
        t = np.clip(dist_m / SEA_SHORE_RAMP_M, 0.0, 1.0)
        return -SEA_MAX_DEPTH_M * t

    def sample_base_dem(
        self, xs: NDArray[np.float64], ys: NDArray[np.float64]
    ) -> NDArray[np.float64]:
        """Bilinearly sample clamped DEM at UTM ``(xs, ys)`` arrays."""
        cols = np.clip((xs - self.min_x) / self.pixel_w - 0.5, 0.0, self.width - 1.000001)
        rows = np.clip((self.max_y - ys) / self.pixel_h - 0.5, 0.0, self.height - 1.000001)
        c0 = np.floor(cols).astype(np.intp)
        r0 = np.floor(rows).astype(np.intp)
        c1 = np.minimum(c0 + 1, self.width - 1)
        r1 = np.minimum(r0 + 1, self.height - 1)
        fc = cols - c0
        fr = rows - r0
        v00 = self.dem[r0, c0].astype(np.float64)
        v10 = self.dem[r0, c1].astype(np.float64)
        v01 = self.dem[r1, c0].astype(np.float64)
        v11 = self.dem[r1, c1].astype(np.float64)
        top = v00 * (1.0 - fc) + v10 * fc
        bot = v01 * (1.0 - fc) + v11 * fc
        return top * (1.0 - fr) + bot * fr

    def sample_snapped_dem(
        self,
        xs: NDArray[np.float64],
        ys: NDArray[np.float64],
        *,
        road_z_bias_m: float = -ROAD_CARVE_Z_BIAS_M,
        apply_sea_depression: bool = True,
    ) -> NDArray[np.float64]:
        """Evaluate ADR-0005 road-carved DEM at vectorized UTM ``(xs, ys)`` coordinates.

        ``road_z_bias_m`` is added to the snapped road elevation inside corridors:
        default ``-0.10 m`` flattens visual terrain beneath roads, while physics
        colliders can pass ``+0.04 m`` to match the rendered carriageway surface.
        """
        xs_arr = np.asarray(xs, dtype=np.float64)
        ys_arr = np.asarray(ys, dtype=np.float64)
        shape = xs_arr.shape
        x_flat = xs_arr.ravel()
        y_flat = ys_arr.ravel()
        base = self.sample_base_dem(x_flat, y_flat)

        out = base.copy()
        if self.seg_tree is not None and len(self.seg_p0) > 0 and x_flat.size > 0:
            pad = float(np.max(self.seg_hw) + LATERAL_SKIRT_M)
            boxes = shapely.box(x_flat - pad, y_flat - pad, x_flat + pad, y_flat + pad)
            pt_idx, seg_idx = self.seg_tree.query(boxes)
            if len(pt_idx) > 0:
                p0 = self.seg_p0[seg_idx]
                p1 = self.seg_p1[seg_idx]
                z0 = self.seg_z0[seg_idx]
                z1 = self.seg_z1[seg_idx]
                hw = self.seg_hw[seg_idx]

                seg_vec = p1 - p0
                seg_len2 = np.maximum(np.sum(seg_vec * seg_vec, axis=1), 1e-9)
                qx = x_flat[pt_idx]
                qy = y_flat[pt_idx]
                dx = qx - p0[:, 0]
                dy = qy - p0[:, 1]
                t = np.clip((dx * seg_vec[:, 0] + dy * seg_vec[:, 1]) / seg_len2, 0.0, 1.0)
                proj_x = p0[:, 0] + t * seg_vec[:, 0]
                proj_y = p0[:, 1] + t * seg_vec[:, 1]
                dist = np.hypot(qx - proj_x, qy - proj_y)

                outer = hw + LATERAL_SKIRT_M
                in_range = dist < outer
                if np.any(in_range):
                    pt_act = pt_idx[in_range]
                    dist_act = dist[in_range]
                    hw_act = hw[in_range]
                    t_act = t[in_range]
                    z_seg = (z0[in_range] + t_act * (z1[in_range] - z0[in_range])) + road_z_bias_m

                    w = np.ones_like(dist_act)
                    skirt_mask = dist_act > hw_act
                    if np.any(skirt_mask):
                        u = (dist_act[skirt_mask] - hw_act[skirt_mask]) / LATERAL_SKIRT_M
                        w[skirt_mask] = 0.5 * (1.0 + np.cos(math.pi * u))

                    # Sharp weighting so overlapping/nearby roads don't pull corridor up
                    w_pow = (w**4) / ((dist_act + 0.10) ** 4)
                    n_pts = x_flat.size
                    w_max = np.zeros(n_pts, dtype=np.float64)
                    np.maximum.at(w_max, pt_act, w)
                    w_sum = np.zeros(n_pts, dtype=np.float64)
                    np.add.at(w_sum, pt_act, w_pow)
                    wz_sum = np.zeros(n_pts, dtype=np.float64)
                    np.add.at(wz_sum, pt_act, w_pow * z_seg)

                    active = w_max > 0.0
                    z_road = wz_sum[active] / np.maximum(w_sum[active], 1e-18)
                    wm = w_max[active]
                    out[active] = (1.0 - wm) * out[active] + wm * z_road

        if apply_sea_depression and self.sea_tree is not None and x_flat.size > 0:
            in_sea = self.is_in_sea(x_flat, y_flat)
            if np.any(in_sea):
                sea_depths = self._sea_depth_at(x_flat[in_sea], y_flat[in_sea])
                out[in_sea] = np.minimum(0.0, np.minimum(out[in_sea], sea_depths))

        return out.reshape(shape)

    def sample_point(self, x: float, y: float) -> float:
        """Convenience scalar DEM evaluation at a single UTM coordinate."""
        val = self.sample_snapped_dem(
            np.array([x], dtype=np.float64), np.array([y], dtype=np.float64)
        )
        return float(val[0])


def _sample_stations(line: LineString, step_m: float = STATION_STEP_M) -> NDArray[np.float64]:
    length = float(line.length)
    if length <= 1e-6:
        coords = np.asarray(line.coords, dtype=np.float64)
        return coords[:1, :2]
    n = max(2, int(math.ceil(length / step_m)) + 1)
    distances = np.linspace(0.0, length, n)
    pts = [line.interpolate(float(d)) for d in distances]
    return np.array([[float(p.x), float(p.y)] for p in pts], dtype=np.float64)


def _smooth_station_elevations(z_raw: NDArray[np.float64]) -> NDArray[np.float64]:
    if z_raw.size <= 2:
        return z_raw.copy()
    med_win = min(5, z_raw.size if z_raw.size % 2 == 1 else max(3, z_raw.size - 1))
    z_med = median_filter(z_raw, size=med_win, mode="nearest") if med_win >= 3 else z_raw.copy()
    sigma = min(3.0, max(0.8, z_raw.size / 4.0))
    z_smooth = gaussian_filter1d(z_med, sigma=sigma, mode="nearest")
    return z_smooth.astype(np.float64)


def _endpoint_key(x: float, y: float) -> tuple[int, int]:
    return int(round(x * 2.0)), int(round(y * 2.0))


def _extract_boundary_segments(geom: BaseGeometry) -> list[LineString]:
    """Split polygon boundary into short segments for fast STRtree nearest-shore distance."""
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


def build_terrain_snapper(
    terrain_tif_path: Path,
    water_gdf: gpd.GeoDataFrame | None,
    roads_gdf: gpd.GeoDataFrame | None,
) -> TerrainSnapper:
    """Load terrain.tif, depress sea polygons smoothly, and solve ADR-0005 road snapping."""
    with rasterio.open(terrain_tif_path) as src:
        band = src.read(1).astype(np.float32)
        nodata = src.nodata
        transform = src.transform
        height, width = band.shape

    if nodata is not None:
        band = np.where(band == nodata, 0.0, band)
    band = np.where(np.isfinite(band), band, 0.0)
    raw_min = float(np.min(band))
    raw_max = float(np.max(band))

    min_x = float(transform.c)
    max_y = float(transform.f)
    pixel_w = float(abs(transform.a))
    pixel_h = float(abs(transform.e))

    # Land DEM stays >= 0.0 m (positive heights unchanged)
    land_dem = np.maximum(band, np.float32(0.0)).astype(np.float32)
    sea_dem = land_dem.copy()

    sea_geoms: list[BaseGeometry] = []
    sea_union: BaseGeometry | None = None
    sea_boundary_segs: list[LineString] = []
    sea_boundary_tree: STRtree | None = None
    sea_mask: NDArray[np.bool_] | None = None

    if water_gdf is not None and not water_gdf.empty:
        sea_sub = water_gdf[water_gdf["water_type"].isin(["sea", "harbour"])]
        sea_geoms = [
            shapely.make_valid(g) if not g.is_valid else g
            for g in sea_sub.geometry
            if g is not None and not g.is_empty
        ]
        if sea_geoms:
            sea_union = shapely.unary_union(sea_geoms)
            if not sea_union.is_valid:
                sea_union = shapely.make_valid(sea_union)
            sea_boundary_segs = _extract_boundary_segments(sea_union)
            sea_boundary_tree = STRtree(sea_boundary_segs) if sea_boundary_segs else None

            outside_mask = geometry_mask(
                sea_geoms,
                out_shape=(height, width),
                transform=transform,
                invert=False,
                all_touched=False,
            )
            sea_mask = ~outside_mask
            land_dem[sea_mask] = np.float32(0.0)
            if np.any(sea_mask):
                dist_px = distance_transform_edt(sea_mask, sampling=(pixel_h, pixel_w))
                ramp = np.clip(dist_px / SEA_SHORE_RAMP_M, 0.0, 1.0).astype(np.float32)
                sea_dem[sea_mask] = -np.float32(SEA_MAX_DEPTH_M) * ramp[sea_mask]

    sea_tree = STRtree(sea_geoms) if sea_geoms else None

    # Sample road base profiles against land_dem so offshore bathymetry doesn't pull roads down
    base_snapper = TerrainSnapper(
        dem=land_dem,
        min_x=min_x,
        max_y=max_y,
        pixel_w=pixel_w,
        pixel_h=pixel_h,
        height=height,
        width=width,
        seg_p0=np.zeros((0, 2), dtype=np.float64),
        seg_p1=np.zeros((0, 2), dtype=np.float64),
        seg_z0=np.zeros((0,), dtype=np.float64),
        seg_z1=np.zeros((0,), dtype=np.float64),
        seg_hw=np.zeros((0,), dtype=np.float64),
        seg_tree=None,
        ground_profiles=[],
        bridge_profiles=[],
        raw_min_m=raw_min,
        raw_max_m=raw_max,
        clamped_min_m=float(np.min(sea_dem)),
        clamped_max_m=float(np.max(sea_dem)),
        max_snap_residual_m=0.0,
        sea_geoms=sea_geoms or None,
        sea_tree=sea_tree,
        sea_union=sea_union,
        sea_boundary_segs=sea_boundary_segs or None,
        sea_boundary_tree=sea_boundary_tree,
        sea_mask=sea_mask,
    )

    ground_items: list[
        tuple[int, str, float, str | None, str | None, NDArray[np.float64], NDArray[np.float64]]
    ] = []
    bridge_rows: list[tuple[Any, LineString]] = []

    if roads_gdf is not None and not roads_gdf.empty:
        for row in roads_gdf.itertuples(index=False):
            geom = row.geometry
            if geom is None or geom.is_empty:
                continue
            lines = (
                [geom]
                if isinstance(geom, LineString)
                else (list(geom.geoms) if isinstance(geom, MultiLineString) else [])
            )
            is_bridge = bool(getattr(row, "bridge", False)) or int(getattr(row, "layer", 0)) > 0
            is_tunnel = bool(getattr(row, "tunnel", False)) or int(getattr(row, "layer", 0)) < 0
            if is_tunnel:
                continue
            if is_bridge:
                for line in lines:
                    if line.length > 0.5:
                        bridge_rows.append((row, line))
                continue

            for line in lines:
                if line.length < 1.0:
                    continue
                xy = _sample_stations(line, STATION_STEP_M)
                z_raw = base_snapper.sample_base_dem(xy[:, 0], xy[:, 1])
                z_smooth = _smooth_station_elevations(z_raw)

                # Coastal embankment preservation near sea polygons (e.g. Marine Drive)
                if sea_tree is not None:
                    q_box = box(
                        float(xy[:, 0].min()) - COASTAL_BUFFER_M,
                        float(xy[:, 1].min()) - COASTAL_BUFFER_M,
                        float(xy[:, 0].max()) + COASTAL_BUFFER_M,
                        float(xy[:, 1].max()) + COASTAL_BUFFER_M,
                    )
                    if len(sea_tree.query(q_box)) > 0:
                        for idx_pt in range(len(xy)):
                            pt = box(
                                xy[idx_pt, 0], xy[idx_pt, 1], xy[idx_pt, 0], xy[idx_pt, 1]
                            ).centroid
                            near_sea = False
                            for s_idx in sea_tree.query(pt.buffer(COASTAL_BUFFER_M)):
                                if sea_geoms[s_idx].distance(pt) <= COASTAL_BUFFER_M:
                                    near_sea = True
                                    break
                            if near_sea and z_smooth[idx_pt] < MIN_COASTAL_ROAD_ELEV_M:
                                z_smooth[idx_pt] = MIN_COASTAL_ROAD_ELEV_M

                surf_raw = getattr(row, "surface", None)
                sw_raw = getattr(row, "sidewalk", None)
                surf_clean = (
                    surf_raw.strip() if isinstance(surf_raw, str) and surf_raw.strip() else None
                )
                sw_clean = sw_raw.strip() if isinstance(sw_raw, str) and sw_raw.strip() else None
                ground_items.append(
                    (
                        int(row.osm_id),
                        str(row.highway),
                        float(row.width_m),
                        surf_clean,
                        sw_clean,
                        xy,
                        z_smooth,
                    )
                )

    # Junction coplanar pinning across incident ground roads
    junc_accum: dict[tuple[int, int], list[tuple[float, float]]] = {}
    for _, _, width_m, _, _, xy, z_smooth in ground_items:
        w = max(width_m, 1.0)
        junc_accum.setdefault(_endpoint_key(xy[0, 0], xy[0, 1]), []).append((float(z_smooth[0]), w))
        junc_accum.setdefault(_endpoint_key(xy[-1, 0], xy[-1, 1]), []).append(
            (float(z_smooth[-1]), w)
        )

    pinned_z: dict[tuple[int, int], float] = {}
    for key, vals in junc_accum.items():
        if len(vals) >= 2:
            total_w = sum(w for _, w in vals)
            pinned_z[key] = sum(z * w for z, w in vals) / max(total_w, 1e-6)

    ground_profiles: list[SnappedRoadProfile] = []
    seg_p0_list: list[NDArray[np.float64]] = []
    seg_p1_list: list[NDArray[np.float64]] = []
    seg_z0_list: list[NDArray[np.float64]] = []
    seg_z1_list: list[NDArray[np.float64]] = []
    seg_hw_list: list[NDArray[np.float64]] = []

    for osm_id, highway, width_m, surface, sidewalk, xy, z_smooth in ground_items:
        z_pin = z_smooth.copy()
        deltas = np.hypot(np.diff(xy[:, 0]), np.diff(xy[:, 1]))
        cum_s = np.concatenate([[0.0], np.cumsum(deltas)])
        total_len = float(cum_s[-1])
        blend_len = min(25.0, max(5.0, total_len * 0.45))

        k_start = _endpoint_key(xy[0, 0], xy[0, 1])
        if k_start in pinned_z and total_len > 1e-3:
            dz = pinned_z[k_start] - float(z_pin[0])
            mask = cum_s <= blend_len
            alpha = 0.5 * (1.0 + np.cos(math.pi * cum_s[mask] / blend_len))
            z_pin[mask] += alpha * dz

        k_end = _endpoint_key(xy[-1, 0], xy[-1, 1])
        if k_end in pinned_z and total_len > 1e-3:
            dz = pinned_z[k_end] - float(z_pin[-1])
            dist_from_end = total_len - cum_s
            mask = dist_from_end <= blend_len
            alpha = 0.5 * (1.0 + np.cos(math.pi * dist_from_end[mask] / blend_len))
            z_pin[mask] += alpha * dz

        ground_profiles.append(
            SnappedRoadProfile(
                osm_id=osm_id,
                highway=highway,
                width_m=width_m,
                surface=surface,
                sidewalk=sidewalk,
                bridge=False,
                tunnel=False,
                layer=0,
                stations_x=xy[:, 0],
                stations_y=xy[:, 1],
                stations_z=z_pin,
                ground_z=z_pin,
            )
        )
        if xy.shape[0] >= 2:
            seg_p0_list.append(xy[:-1])
            seg_p1_list.append(xy[1:])
            seg_z0_list.append(z_pin[:-1])
            seg_z1_list.append(z_pin[1:])
            seg_hw_list.append(
                np.full(xy.shape[0] - 1, width_m * 0.5 + CORRIDOR_SHOULDER_M, dtype=np.float64)
            )

    if seg_p0_list:
        seg_p0 = np.concatenate(seg_p0_list, axis=0)
        seg_p1 = np.concatenate(seg_p1_list, axis=0)
        seg_z0 = np.concatenate(seg_z0_list, axis=0)
        seg_z1 = np.concatenate(seg_z1_list, axis=0)
        seg_hw = np.concatenate(seg_hw_list, axis=0)
        seg_lines = [LineString([tuple(seg_p0[i]), tuple(seg_p1[i])]) for i in range(len(seg_p0))]
        seg_tree = STRtree(seg_lines)
    else:
        seg_p0 = np.zeros((0, 2), dtype=np.float64)
        seg_p1 = np.zeros((0, 2), dtype=np.float64)
        seg_z0 = np.zeros((0,), dtype=np.float64)
        seg_z1 = np.zeros((0,), dtype=np.float64)
        seg_hw = np.zeros((0,), dtype=np.float64)
        seg_tree = None

    snapper = TerrainSnapper(
        dem=sea_dem,
        min_x=min_x,
        max_y=max_y,
        pixel_w=pixel_w,
        pixel_h=pixel_h,
        height=height,
        width=width,
        seg_p0=seg_p0,
        seg_p1=seg_p1,
        seg_z0=seg_z0,
        seg_z1=seg_z1,
        seg_hw=seg_hw,
        seg_tree=seg_tree,
        ground_profiles=ground_profiles,
        bridge_profiles=[],
        raw_min_m=raw_min,
        raw_max_m=raw_max,
        clamped_min_m=float(np.min(sea_dem)),
        clamped_max_m=float(np.max(sea_dem)),
        max_snap_residual_m=0.0,
        sea_geoms=sea_geoms or None,
        sea_tree=sea_tree,
        sea_union=sea_union,
        sea_boundary_segs=sea_boundary_segs or None,
        sea_boundary_tree=sea_boundary_tree,
        sea_mask=sea_mask,
    )

    # Measure road-snap residual error on land ground road stations
    max_resid = 0.0
    max_clearance_resid = 0.0
    for prof in ground_profiles:
        carved_ground = snapper.sample_snapped_dem(
            prof.stations_x, prof.stations_y, apply_sea_depression=False
        )
        target_ground = prof.stations_z - ROAD_CARVE_Z_BIAS_M
        resid = float(np.max(np.abs(carved_ground - target_ground)))
        if resid > max_resid:
            max_resid = resid
        # Residual under road surface (+0.04 m above profile); positive means terrain pokes up
        road_y = prof.stations_z + 0.04
        poke = float(np.max(carved_ground - road_y))
        if poke > max_clearance_resid:
            max_clearance_resid = poke
    snapper.max_snap_residual_m = round(max_resid, 4)
    snapper.max_corridor_clearance_residual_m = round(max_clearance_resid, 4)

    # Solve bridge deck profiles on top of the carved ground
    bridge_profiles: list[SnappedRoadProfile] = []
    for row, line in bridge_rows:
        xy = _sample_stations(line, STATION_STEP_M)
        g_z = snapper.sample_snapped_dem(xy[:, 0], xy[:, 1])
        layer = max(1, int(getattr(row, "layer", 1) or 1))
        h_full = np.maximum(5.5 * float(layer), g_z + 5.5)

        deltas = np.hypot(np.diff(xy[:, 0]), np.diff(xy[:, 1]))
        cum_s = np.concatenate([[0.0], np.cumsum(deltas)])
        total_len = float(cum_s[-1])

        t_start_raw = getattr(row, "elevation_transition_start_m", None)
        t_end_raw = getattr(row, "elevation_transition_end_m", None)
        t_start = (
            float(t_start_raw) if t_start_raw is not None and not np.isnan(t_start_raw) else 0.0
        )
        t_end = float(t_end_raw) if t_end_raw is not None and not np.isnan(t_end_raw) else 0.0

        alpha = np.ones(xy.shape[0], dtype=np.float64)
        if t_start > 0.0:
            m_s = cum_s < t_start
            alpha[m_s] = np.minimum(
                alpha[m_s], 0.5 * (1.0 - np.cos(math.pi * cum_s[m_s] / t_start))
            )
        if t_end > 0.0:
            rem = total_len - cum_s
            m_e = rem < t_end
            alpha[m_e] = np.minimum(alpha[m_e], 0.5 * (1.0 - np.cos(math.pi * rem[m_e] / t_end)))

        deck_z = g_z + alpha * (h_full - g_z)
        surf_raw = getattr(row, "surface", None)
        sw_raw = getattr(row, "sidewalk", None)
        surf_clean = surf_raw.strip() if isinstance(surf_raw, str) and surf_raw.strip() else None
        sw_clean = sw_raw.strip() if isinstance(sw_raw, str) and sw_raw.strip() else None
        bridge_profiles.append(
            SnappedRoadProfile(
                osm_id=int(row.osm_id),
                highway=str(row.highway),
                width_m=float(row.width_m),
                surface=surf_clean,
                sidewalk=sw_clean,
                bridge=True,
                tunnel=False,
                layer=layer,
                stations_x=xy[:, 0],
                stations_y=xy[:, 1],
                stations_z=deck_z,
                ground_z=g_z,
            )
        )

    snapper.bridge_profiles = bridge_profiles
    return snapper
