"""Merged per-tile building geometry builder (LOD0, LOD1, LOD2) with custom attributes."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

import numpy as np
import shapely
from numpy.typing import NDArray
from shapely.geometry import Polygon
from shapely.geometry.base import BaseGeometry
from shapely.geometry.polygon import orient

from sb_pipeline.geo import utm_to_local
from sb_pipeline.tiler.facade_attrs import (
    compute_facade_attributes,
    compute_roof_attributes,
    generate_roof_prop_instances,
    split_ground_floor_band_y,
)
from sb_pipeline.tiler.glb import GlbNodeSpec, MeshBuffer
from sb_pipeline.tiler.instances import InstanceRecord
from sb_pipeline.tiler.terrain_snap import TerrainSnapper

ROOF_PROP_TYPE_OFFSET: int = 10

# Building landmark IDs replaced by dedicated Phase B GLB models in web/public/models/landmarks/.
# Suppressing their raw extruded Overture footprints prevents z-fighting / placeholder box bleed.
HERO_GLB_LANDMARK_IDS: frozenset[str] = frozenset(
    {
        "gateway-of-india",
        "taj-mahal-palace",
        "csmt",
        "rajabai-clock-tower",
        "mumbai-university-high-court",
        "flora-fountain",
        "wankhede-stadium",
        "haji-ali-dargah",
    }
)

ARCHETYPE_IDS: dict[str, int] = {
    "art_deco": 0,
    "victorian_gothic": 1,
    "chawl": 2,
    "midrise_concrete": 3,
    "highrise_glass": 4,
    "informal": 5,
    "industrial": 6,
    "heritage_landmark": 7,
    "religious": 8,
    "generic": 9,
}

ROOF_IDS: dict[str, int] = {
    "flat": 0,
    "gabled": 1,
    "hipped": 2,
    "tarp": 3,
    "corrugated": 4,
    "dome": 5,
}

HEIGHT_SOURCE_IDS: dict[str, int] = {
    "overture": 0,
    "osm": 1,
    "google25d": 2,
    "heuristic": 3,
}


@dataclass(frozen=True, slots=True)
class BuildingFeature:
    """Tile-assigned building or building_part feature in local world space."""

    geom_utm: Polygon
    height_m: float
    min_height_m: float
    archetype_id: int
    roof_id: int
    height_source_id: int
    seed_norm: float
    is_part: bool


def _extract_polygons(geom: BaseGeometry) -> list[Polygon]:
    if geom is None or geom.is_empty:
        return []
    if not geom.is_valid:
        geom = shapely.make_valid(geom)
    if geom.geom_type == "Polygon":
        return [geom] if geom.area >= 1.0 else []
    if geom.geom_type in ("MultiPolygon", "GeometryCollection"):
        return [g for g in geom.geoms if g.geom_type == "Polygon" and g.area >= 1.0]
    return []


def _triangulate_polygon_xz(
    poly_utm: Polygon,
    origin_easting: float,
    origin_northing: float,
    cx: float,
    cz: float,
) -> tuple[NDArray[np.float64], NDArray[np.uint32]] | None:
    """Triangulate an arbitrary Polygon (with holes) in tile-local (x, z) coordinates."""
    try:
        tris_geom = shapely.constrained_delaunay_triangles(poly_utm)
    except Exception:
        return None
    if tris_geom.is_empty:
        return None

    tri_polys = [g for g in tris_geom.geoms if g.geom_type == "Polygon" and not g.is_empty]
    if not tri_polys:
        return None

    # Deduplicate vertices cleanly and verify triangle winding (+Y up in (x, z))
    vert_map: dict[tuple[float, float], int] = {}
    verts_xz: list[tuple[float, float]] = []
    idx_list: list[int] = []

    def _get_idx(e: float, n: float) -> int:
        wx, _, wz = utm_to_local(e, n, origin_easting, origin_northing)
        lx = round(wx - cx, 4)
        lz = round(wz - cz, 4)
        key = (lx, lz)
        if key not in vert_map:
            vert_map[key] = len(verts_xz)
            verts_xz.append((wx - cx, wz - cz))
        return vert_map[key]

    for tri in tri_polys:
        coords = list(tri.exterior.coords)
        if len(coords) < 4:
            continue
        i0 = _get_idx(coords[0][0], coords[0][1])
        i1 = _get_idx(coords[1][0], coords[1][1])
        i2 = _get_idx(coords[2][0], coords[2][1])
        if i0 == i1 or i1 == i2 or i0 == i2:
            continue
        p0, p1, p2 = verts_xz[i0], verts_xz[i1], verts_xz[i2]
        # Cross product y-component of (p1 - p0) x (p2 - p0):
        # e1=(dx1, 0, dz1), e2=(dx2, 0, dz2) -> (e1 x e2).y = dz1*dx2 - dx1*dz2
        ny = (p1[1] - p0[1]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[1] - p0[1])
        if ny < 0.0:
            i1, i2 = i2, i1
        idx_list.extend((i0, i1, i2))

    if not idx_list:
        return None
    return np.array(verts_xz, dtype=np.float64), np.array(idx_list, dtype=np.uint32)


def _make_attr_arrays(n_verts: int, feat: BuildingFeature) -> dict[str, NDArray[np.float32]]:
    return {
        "_ARCHETYPE_ID": np.full(n_verts, float(feat.archetype_id), dtype=np.float32),
        "_ROOF_ID": np.full(n_verts, float(feat.roof_id), dtype=np.float32),
        "_BUILDING_HEIGHT": np.full(n_verts, float(feat.height_m), dtype=np.float32),
        "_BUILDING_SEED": np.full(n_verts, float(feat.seed_norm), dtype=np.float32),
        "_HEIGHT_SOURCE": np.full(n_verts, float(feat.height_source_id), dtype=np.float32),
    }


def _append_walls_from_ring(
    ring_utm: list[tuple[float, float]],
    base_y: float,
    top_y: float,
    feat: BuildingFeature,
    facade_buf: MeshBuffer,
    *,
    origin_easting: float,
    origin_northing: float,
    cx: float,
    cz: float,
    split_ground_floor: bool = False,
) -> None:
    if len(ring_utm) < 4 or top_y <= base_y + 0.05:
        return
    n_seg = len(ring_utm) - 1
    bands = (
        split_ground_floor_band_y(base_y, top_y)
        if split_ground_floor
        else [(float(base_y), float(top_y), None)]
    )
    if not bands:
        return

    seg_cache: list[tuple[float, float, float, float, float, float, float, float, float]] = []
    u_acc = 0.0
    for i in range(n_seg):
        e0, n0 = ring_utm[i][0], ring_utm[i][1]
        e1, n1 = ring_utm[i + 1][0], ring_utm[i + 1][1]
        wx0, _, wz0 = utm_to_local(e0, n0, origin_easting, origin_northing)
        wx1, _, wz1 = utm_to_local(e1, n1, origin_easting, origin_northing)
        x0, z0 = wx0 - cx, wz0 - cz
        x1, z1 = wx1 - cx, wz1 - cz
        dx = x1 - x0
        dz = z1 - z0
        seg_len = math.hypot(dx, dz)
        if seg_len < 1e-4:
            nx, nz = 0.0, 1.0
        else:
            nx = -dz / seg_len
            nz = dx / seg_len
        u_next = u_acc + seg_len
        seg_cache.append((x0, z0, x1, z1, nx, nz, u_acc, u_next, seg_len))
        u_acc = u_next

    for y0, y1, gf_override in bands:
        pos_list = np.empty((n_seg * 4, 3), dtype=np.float32)
        norm_list = np.empty((n_seg * 4, 3), dtype=np.float32)
        uv_list = np.empty((n_seg * 4, 2), dtype=np.float32)
        seg_len_list = np.empty((n_seg * 4,), dtype=np.float32)
        idx_list = np.empty((n_seg * 6,), dtype=np.uint32)

        v0 = float(y0 - base_y)
        v1 = float(y1 - base_y)
        for i, (x0, z0, x1, z1, nx, nz, u0, u1, seg_len) in enumerate(seg_cache):
            v_off = i * 4
            pos_list[v_off + 0] = (x0, y0, z0)
            pos_list[v_off + 1] = (x1, y0, z1)
            pos_list[v_off + 2] = (x1, y1, z1)
            pos_list[v_off + 3] = (x0, y1, z0)

            norm_list[v_off : v_off + 4] = (nx, 0.0, nz)
            uv_list[v_off + 0] = (u0, v0)
            uv_list[v_off + 1] = (u1, v0)
            uv_list[v_off + 2] = (u1, v1)
            uv_list[v_off + 3] = (u0, v1)
            seg_len_list[v_off : v_off + 4] = seg_len

            i_off = i * 6
            idx_list[i_off + 0] = v_off + 0
            idx_list[i_off + 1] = v_off + 1
            idx_list[i_off + 2] = v_off + 2
            idx_list[i_off + 3] = v_off + 0
            idx_list[i_off + 4] = v_off + 2
            idx_list[i_off + 5] = v_off + 3

        attrs = _make_attr_arrays(n_seg * 4, feat)
        attrs.update(
            compute_facade_attributes(
                pos_list[:, 1],
                base_y=base_y,
                top_y=top_y,
                height_m=feat.height_m,
                archetype_id=feat.archetype_id,
                segment_lengths=seg_len_list,
                ground_floor_override=gf_override,
            )
        )
        facade_buf.add_chunk(pos_list, norm_list, uv_list, idx_list, attrs)


def _append_flat_cap(
    verts_xz: NDArray[np.float64],
    tri_idx: NDArray[np.uint32],
    y_vals: NDArray[np.float64] | float,
    feat: BuildingFeature,
    roof_buf: MeshBuffer,
) -> None:
    n = verts_xz.shape[0]
    if n == 0 or tri_idx.size == 0:
        return
    if np.ndim(y_vals) == 0:
        ys = np.full((n,), float(y_vals), dtype=np.float32)
    else:
        ys = np.asarray(y_vals, dtype=np.float32)
    pos = np.column_stack(
        [verts_xz[:, 0].astype(np.float32), ys, verts_xz[:, 1].astype(np.float32)]
    )
    uv = (verts_xz * 0.1).astype(np.float32)
    if np.ndim(y_vals) == 0:
        norm = np.tile(np.array([[0.0, 1.0, 0.0]], dtype=np.float32), (n, 1))
        roof_attrs = _make_attr_arrays(n, feat)
        roof_attrs.update(
            compute_roof_attributes(n, height_m=feat.height_m, archetype_id=feat.archetype_id)
        )
        roof_buf.add_chunk(pos, norm, uv, tri_idx, roof_attrs)
    else:
        # Compute per-triangle flat normals by duplicating triangle vertices
        tris = tri_idx.reshape(-1, 3)
        p0 = pos[tris[:, 0]]
        p1 = pos[tris[:, 1]]
        p2 = pos[tris[:, 2]]
        fn = np.cross(p1 - p0, p2 - p0)
        flen = np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-6)
        fn = (fn / flen).astype(np.float32)
        flat_pos = pos[tris].reshape(-1, 3)
        flat_uv = uv[tris].reshape(-1, 2)
        flat_norm = np.repeat(fn, 3, axis=0)
        flat_idx = np.arange(flat_pos.shape[0], dtype=np.uint32)
        roof_attrs = _make_attr_arrays(flat_pos.shape[0], feat)
        roof_attrs.update(
            compute_roof_attributes(
                flat_pos.shape[0], height_m=feat.height_m, archetype_id=feat.archetype_id
            )
        )
        roof_buf.add_chunk(flat_pos, flat_norm, flat_uv, flat_idx, roof_attrs)


def _append_dome_cap(
    poly_utm: Polygon,
    top_y: float,
    feat: BuildingFeature,
    roof_buf: MeshBuffer,
    *,
    origin_easting: float,
    origin_northing: float,
    cx: float,
    cz: float,
) -> None:
    pt = poly_utm.representative_point()
    minx, miny, maxx, maxy = poly_utm.bounds
    radius = max(1.2, min(maxx - minx, maxy - miny) * 0.28)
    radius = min(radius, 14.0)
    dome_h = min(max(radius * 0.75, 1.5), 8.0)

    wx, _, wz = utm_to_local(float(pt.x), float(pt.y), origin_easting, origin_northing)
    dx0, dz0 = wx - cx, wz - cz

    seg = 10
    rings = 3
    verts: list[tuple[float, float, float]] = []
    norms: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    indices: list[int] = []

    for r in range(rings + 1):
        phi = (math.pi * 0.5) * (r / rings)  # 0 at equator, pi/2 at apex
        ring_r = radius * math.cos(phi)
        ring_y = top_y + dome_h * math.sin(phi)
        for s in range(seg):
            theta = (2.0 * math.pi) * (s / seg)
            vx = dx0 + ring_r * math.cos(theta)
            vz = dz0 + ring_r * math.sin(theta)
            nx = math.cos(phi) * math.cos(theta)
            ny = math.sin(phi) * (radius / max(dome_h, 0.1))
            nz = math.cos(phi) * math.sin(theta)
            nlen = max(math.hypot(nx, math.hypot(ny, nz)), 1e-6)
            verts.append((vx, ring_y, vz))
            norms.append((nx / nlen, ny / nlen, nz / nlen))
            uvs.append((s / seg, r / rings))

    for r in range(rings):
        for s in range(seg):
            s_next = (s + 1) % seg
            a = r * seg + s
            b = r * seg + s_next
            c = (r + 1) * seg + s_next
            d = (r + 1) * seg + s
            # Outward normal: theta moves CCW around +Y? Wait:
            # (cos theta, sin theta) in (x, z) moves +X -> +Z (CW from +Y!).
            # Moving along +theta goes CW, moving up ring (+r) goes toward apex (inward + +Y).
            # (b - a) x (c - a): b-a = tangent (+theta), c-a = +up+inward -> outward!
            # Let's verify at theta=0 (x=+R, z=0): b-a = (0,0,+dtheta), d-a = (-dr, +dy, 0).
            # (0,0,+1) x (-1,+1,0) = (-1, -1, 0) -> inward! So swap to (a, d, c), (a, c, b)!
            indices.extend((a, d, c, a, c, b))

    pos_arr = np.array(verts, dtype=np.float32)
    norm_arr = np.array(norms, dtype=np.float32)
    uv_arr = np.array(uvs, dtype=np.float32)
    idx_arr = np.array(indices, dtype=np.uint32)
    dome_attrs = _make_attr_arrays(len(verts), feat)
    dome_attrs.update(
        compute_roof_attributes(len(verts), height_m=feat.height_m, archetype_id=feat.archetype_id)
    )
    roof_buf.add_chunk(pos_arr, norm_arr, uv_arr, idx_arr, dome_attrs)


def _append_pitched_or_hipped_roof(
    poly_utm: Polygon,
    verts_xz: NDArray[np.float64],
    tri_idx: NDArray[np.uint32],
    top_y: float,
    feat: BuildingFeature,
    roof_buf: MeshBuffer,
    *,
    origin_easting: float,
    origin_northing: float,
    cx: float,
    cz: float,
) -> None:
    minx, miny, maxx, maxy = poly_utm.bounds
    span_min = max(1.0, min(maxx - minx, maxy - miny))
    ridge_h = min(max(span_min * 0.20, 0.6), 3.2)

    if feat.roof_id == ROOF_IDS["flat"]:
        _append_flat_cap(verts_xz, tri_idx, top_y, feat, roof_buf)
        return

    if feat.roof_id == ROOF_IDS["corrugated"]:
        # Slight single-slope shed pitch along X
        x_min = float(verts_xz[:, 0].min())
        x_span = max(float(verts_xz[:, 0].max() - x_min), 1.0)
        pitch_h = min(0.6, span_min * 0.08)
        y_vals = top_y + pitch_h * ((verts_xz[:, 0] - x_min) / x_span)
        _append_flat_cap(verts_xz, tri_idx, y_vals, feat, roof_buf)
        return

    if feat.roof_id == ROOF_IDS["tarp"]:
        # Low tented crown at interior point
        pt = poly_utm.representative_point()
        wx, _, wz = utm_to_local(float(pt.x), float(pt.y), origin_easting, origin_northing)
        ax, az = wx - cx, wz - cz
        dists = np.hypot(verts_xz[:, 0] - ax, verts_xz[:, 1] - az)
        max_d = max(float(dists.max()), 1.0)
        y_vals = top_y + 0.35 * (1.0 - np.clip(dists / max_d, 0.0, 1.0))
        _append_flat_cap(verts_xz, tri_idx, y_vals, feat, roof_buf)
        return

    # Gabled (1) or Hipped (2) or Dome (5)
    if feat.roof_id == ROOF_IDS["dome"]:
        _append_flat_cap(verts_xz, tri_idx, top_y, feat, roof_buf)
        _append_dome_cap(
            poly_utm,
            top_y,
            feat,
            roof_buf,
            origin_easting=origin_easting,
            origin_northing=origin_northing,
            cx=cx,
            cz=cz,
        )
        return

    # Gabled / Hipped using oriented bounding box axis
    try:
        mrr = poly_utm.minimum_rotated_rectangle
        mrr_coords = list(mrr.exterior.coords)
    except Exception:
        mrr_coords = []

    if len(mrr_coords) >= 5 and len(poly_utm.interiors) == 0:
        p0 = np.array(mrr_coords[0][:2])
        p1 = np.array(mrr_coords[1][:2])
        p2 = np.array(mrr_coords[2][:2])
        e01 = p1 - p0
        e12 = p2 - p1
        if np.linalg.norm(e01) >= np.linalg.norm(e12):
            axis_u = e01 / max(np.linalg.norm(e01), 1e-6)
            half_w = max(float(np.linalg.norm(e12)) * 0.5, 0.5)
        else:
            axis_u = e12 / max(np.linalg.norm(e12), 1e-6)
            half_w = max(float(np.linalg.norm(e01)) * 0.5, 0.5)
        cent = poly_utm.centroid
        c_wx, _, c_wz = utm_to_local(float(cent.x), float(cent.y), origin_easting, origin_northing)
        c_lx, c_lz = c_wx - cx, c_wz - cz
        # Ridge direction in local (x, z): (axis_u[0], -axis_u[1])
        ax_x, ax_z = float(axis_u[0]), float(-axis_u[1])
        perp_x, perp_z = -ax_z, ax_x
        d_perp = np.abs((verts_xz[:, 0] - c_lx) * perp_x + (verts_xz[:, 1] - c_lz) * perp_z)
        h_scale = 1.0 - np.clip(d_perp / half_w, 0.0, 1.0)
        if feat.roof_id == ROOF_IDS["hipped"]:
            half_l = max(float(max(np.linalg.norm(e01), np.linalg.norm(e12))) * 0.5, 0.5)
            d_along = np.abs((verts_xz[:, 0] - c_lx) * ax_x + (verts_xz[:, 1] - c_lz) * ax_z)
            h_scale = np.minimum(h_scale, 1.0 - np.clip(d_along / half_l, 0.0, 1.0) * 0.8)
        y_vals = top_y + ridge_h * h_scale
        _append_flat_cap(verts_xz, tri_idx, y_vals, feat, roof_buf)
        return

    _append_flat_cap(verts_xz, tri_idx, top_y, feat, roof_buf)


def build_buildings_nodes(
    tx: int,
    tz: int,
    features: list[BuildingFeature],
    snapper: TerrainSnapper,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    lod: str,
    content_hash: str,
) -> list[GlbNodeSpec]:
    """Build merged facade + roof glTF nodes for one tile at ``lod`` (l0/l1/l2)."""
    if not features:
        return []

    cx = (tx + 0.5) * tile_size_m
    cz = (tz + 0.5) * tile_size_m
    facade_buf = MeshBuffer()
    roof_buf = MeshBuffer()

    for feat in features:
        poly = feat.geom_utm
        if lod == "l1":
            simp = poly.simplify(1.5, preserve_topology=True)
            polys = _extract_polygons(simp) or [poly]
        elif lod == "l2":
            # Coarse oriented bounding rectangle for skyline silhouettes
            if feat.height_m < 4.5 and feat.is_part:
                continue
            try:
                mrr = poly.minimum_rotated_rectangle
                polys = _extract_polygons(mrr) or [poly]
            except Exception:
                polys = [poly]
        else:
            polys = [poly]

        for p_item in polys:
            oriented = orient(p_item, sign=1.0)
            ext_coords = [(float(x), float(y)) for x, y in oriented.exterior.coords]
            if len(ext_coords) < 4:
                continue

            # Sample ground elevation across exterior vertices (use min for slope anchoring)
            arr_xy = np.array(ext_coords[:-1], dtype=np.float64)
            g_vals = snapper.sample_snapped_dem(arr_xy[:, 0], arr_xy[:, 1])
            ground_min = float(np.min(g_vals))
            ground_cent = float(
                snapper.sample_point(float(p_item.centroid.x), float(p_item.centroid.y))
            )

            if feat.min_height_m > 0.0:
                base_y = ground_cent + feat.min_height_m
                top_y = ground_cent + max(feat.height_m, feat.min_height_m + 0.5)
            else:
                base_y = ground_min - 0.5  # -0.5 m foundation skirt so nothing floats on slopes
                top_y = ground_cent + max(feat.height_m, 1.5)

            _append_walls_from_ring(
                ext_coords,
                base_y,
                top_y,
                feat,
                facade_buf,
                origin_easting=origin_easting,
                origin_northing=origin_northing,
                cx=cx,
                cz=cz,
                split_ground_floor=(lod == "l0"),
            )
            if lod == "l0":
                for hole in oriented.interiors:
                    hole_coords = [(float(x), float(y)) for x, y in hole.coords]
                    _append_walls_from_ring(
                        hole_coords,
                        base_y,
                        top_y,
                        feat,
                        facade_buf,
                        origin_easting=origin_easting,
                        origin_northing=origin_northing,
                        cx=cx,
                        cz=cz,
                        split_ground_floor=True,
                    )

            tri_res = _triangulate_polygon_xz(oriented, origin_easting, origin_northing, cx, cz)
            if tri_res is not None:
                verts_xz, tri_idx = tri_res
                if lod == "l0":
                    _append_pitched_or_hipped_roof(
                        oriented,
                        verts_xz,
                        tri_idx,
                        top_y,
                        feat,
                        roof_buf,
                        origin_easting=origin_easting,
                        origin_northing=origin_northing,
                        cx=cx,
                        cz=cz,
                    )
                else:
                    _append_flat_cap(verts_xz, tri_idx, top_y, feat, roof_buf)

    nodes: list[GlbNodeSpec] = []
    facade_mesh = facade_buf.finalize()
    if facade_mesh is not None:
        nodes.append(
            GlbNodeSpec(
                name=f"buildings_facade_t_{tx}_{tz}",
                material_name="mat_building_facade",
                mesh=facade_mesh,
                extras={
                    "tx": tx,
                    "tz": tz,
                    "lod": lod,
                    "layer": "buildings",
                    "content_hash": content_hash,
                },
            )
        )
    roof_mesh = roof_buf.finalize()
    if roof_mesh is not None:
        nodes.append(
            GlbNodeSpec(
                name=f"buildings_roof_t_{tx}_{tz}",
                material_name="mat_building_roof",
                mesh=roof_mesh,
                extras={
                    "tx": tx,
                    "tz": tz,
                    "lod": lod,
                    "layer": "buildings",
                    "content_hash": content_hash,
                },
            )
        )
    return nodes


def bucket_buildings_by_tile(
    buildings_gdf: Any,
    parts_gdf: Any,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    skip_landmark_ids: frozenset[str] | set[str] | None = HERO_GLB_LANDMARK_IDS,
) -> dict[tuple[int, int], list[BuildingFeature]]:
    """Assign each building and building_part to a single tile by footprint centroid."""
    from sb_pipeline.geo import world_to_tile

    by_tile: dict[tuple[int, int], list[BuildingFeature]] = {}
    suppressed = skip_landmark_ids or frozenset()

    for gdf, is_part_default in ((buildings_gdf, False), (parts_gdf, True)):
        if gdf is None or gdf.empty:
            continue
        for row in gdf.itertuples(index=False):
            lm_id = getattr(row, "is_landmark_id", None)
            if lm_id is not None and str(lm_id) in suppressed:
                continue
            polys = _extract_polygons(row.geometry)
            if not polys:
                continue
            arch_str = str(getattr(row, "archetype", "generic") or "generic")
            roof_str = str(getattr(row, "roof", "flat") or "flat")
            hs_str = str(getattr(row, "height_source", "heuristic") or "heuristic")
            seed_raw = getattr(row, "seed", 0)
            seed_val = int(seed_raw) if seed_raw is not None and np.isfinite(seed_raw) else 0
            h_raw = getattr(row, "height_m", 6.0)
            height_m = float(h_raw) if h_raw is not None and np.isfinite(h_raw) else 6.0
            mh_raw = getattr(row, "min_height_m", 0.0)
            min_h = float(mh_raw) if mh_raw is not None and np.isfinite(mh_raw) else 0.0
            is_part = bool(getattr(row, "is_part", is_part_default))

            for poly in polys:
                c = poly.centroid
                wx, _, wz = utm_to_local(float(c.x), float(c.y), origin_easting, origin_northing)
                tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
                by_tile.setdefault((tx, tz), []).append(
                    BuildingFeature(
                        geom_utm=poly,
                        height_m=height_m,
                        min_height_m=min_h,
                        archetype_id=ARCHETYPE_IDS.get(arch_str, 9),
                        roof_id=ROOF_IDS.get(roof_str, 0),
                        height_source_id=HEIGHT_SOURCE_IDS.get(hs_str, 3),
                        seed_norm=float(seed_val) / 4294967295.0,
                        is_part=is_part,
                    )
                )
    return by_tile


def extract_roof_props_for_tile(
    tx: int,
    tz: int,
    features: list[BuildingFeature],
    snapper: TerrainSnapper,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float = 256.0,
    max_props_per_tile: int = 120,
) -> list[InstanceRecord]:
    """Generate deterministic BDIN roof-prop records (``type_id = 10..14``) for one tile."""
    if not features or max_props_per_tile <= 0:
        return []
    cx = (tx + 0.5) * tile_size_m
    cz = (tz + 0.5) * tile_size_m
    records: list[InstanceRecord] = []

    for feat in features:
        if feat.is_part:
            continue
        if len(records) >= max_props_per_tile:
            break
        poly = feat.geom_utm
        ground_cent = float(snapper.sample_point(float(poly.centroid.x), float(poly.centroid.y)))
        top_y = ground_cent + max(feat.height_m, 1.5)
        placements = generate_roof_prop_instances(
            poly,
            top_y=top_y,
            archetype_id=feat.archetype_id,
            roof_id=feat.roof_id,
            height_m=feat.height_m,
            seed_norm=feat.seed_norm,
            origin_easting=origin_easting,
            origin_northing=origin_northing,
            cx=cx,
            cz=cz,
            max_props_per_roof=4,
        )
        for p in placements:
            records.append(
                InstanceRecord(
                    x=p.x,
                    y=p.y,
                    z=p.z,
                    yaw=p.yaw,
                    scale=p.scale,
                    type_id=ROOF_PROP_TYPE_OFFSET + p.prop_type_id,
                    seed16=p.seed16,
                )
            )
            if len(records) >= max_props_per_tile:
                break

    records.sort(key=lambda r: (round(r.x, 3), round(r.z, 3), r.type_id, r.seed16))
    return records
