"""Per-tile water and Rapier collider mesh builders."""

from __future__ import annotations

from typing import Any

import numpy as np
from shapely.geometry import box
from shapely.geometry.polygon import orient

from sb_pipeline.geo import local_to_utm, utm_to_local
from sb_pipeline.ground.classifier import GroundClassifier
from sb_pipeline.tiler.buildings_mesh import (
    BuildingFeature,
    _extract_polygons,
    _triangulate_polygon_xz,
)
from sb_pipeline.tiler.glb import GlbNodeSpec, MeshBuffer
from sb_pipeline.tiler.roads_mesh import ROAD_SURFACE_Z_OFFSET_M
from sb_pipeline.tiler.terrain_snap import TerrainSnapper


def build_water_node(
    tx: int,
    tz: int,
    water_geoms: list[Any],
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    content_hash: str,
    ground_classifier: GroundClassifier | None = None,
) -> GlbNodeSpec | None:
    """Build ``water_t_{tx}_{tz}`` at ``y = 0.0`` for tiles intersecting water polygons."""
    if not water_geoms:
        return None
    min_x = tx * tile_size_m
    max_x = (tx + 1) * tile_size_m
    min_z = tz * tile_size_m
    max_z = (tz + 1) * tile_size_m
    cx = (tx + 0.5) * tile_size_m
    cz = (tz + 0.5) * tile_size_m

    w_e, n_n = local_to_utm(min_x, min_z, origin_easting, origin_northing)
    e_e, s_n = local_to_utm(max_x, max_z, origin_easting, origin_northing)
    tile_box = box(min(w_e, e_e), min(s_n, n_n), max(w_e, e_e), max(s_n, n_n))

    buf = MeshBuffer()
    for geom in water_geoms:
        if geom is None or geom.is_empty or not geom.intersects(tile_box):
            continue
        clipped = geom.intersection(tile_box)
        for poly in _extract_polygons(clipped):
            tri_res = _triangulate_polygon_xz(poly, origin_easting, origin_northing, cx, cz)
            if tri_res is None:
                continue
            verts_xz, tri_idx = tri_res
            n = verts_xz.shape[0]
            pos = np.column_stack(
                [
                    verts_xz[:, 0].astype(np.float32),
                    np.zeros(n, dtype=np.float32),
                    verts_xz[:, 1].astype(np.float32),
                ]
            )
            norm = np.tile(np.array([[0.0, 1.0, 0.0]], dtype=np.float32), (n, 1))
            uv = ((verts_xz + tile_size_m * 0.5) / tile_size_m).astype(np.float32)
            scalars: dict[str, Any] | None = None
            if ground_classifier is not None:
                wx = cx + verts_xz[:, 0].astype(np.float64)
                wz = cz + verts_xz[:, 1].astype(np.float64)
                v_east, v_north = local_to_utm(wx, wz, origin_easting, origin_northing)
                shore_dist = ground_classifier.evaluate_water_shore_dist(v_east, v_north)
                scalars = {"_SHORE_DIST": shore_dist}
            buf.add_chunk(pos, norm, uv, tri_idx, scalars=scalars)

    mesh = buf.finalize()
    if mesh is None:
        return None
    return GlbNodeSpec(
        name=f"water_t_{tx}_{tz}",
        material_name="mat_water_sea",
        mesh=mesh,
        extras={
            "tx": tx,
            "tz": tz,
            "lod": "l0",
            "layer": "water",
            "content_hash": content_hash,
        },
    )


def build_collider_nodes(
    tx: int,
    tz: int,
    snapper: TerrainSnapper,
    tile_buildings: list[BuildingFeature],
    *,
    has_land: bool,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    content_hash: str,
) -> list[GlbNodeSpec]:
    """Build ``collider_ground_t_{tx}_{tz}`` and ``collider_buildings_t_{tx}_{tz}``."""
    nodes: list[GlbNodeSpec] = []
    half = tile_size_m * 0.5
    cx = (tx + 0.5) * tile_size_m
    cz = (tz + 0.5) * tile_size_m

    if has_land:
        seg = 16
        g1d = np.linspace(-half, half, seg + 1, dtype=np.float64)
        gx, gz = np.meshgrid(g1d, g1d)
        east, north = local_to_utm(cx + gx, cz + gz, origin_easting, origin_northing)
        gy = snapper.sample_snapped_dem(east, north, road_z_bias_m=ROAD_SURFACE_Z_OFFSET_M)
        n_v = (seg + 1) * (seg + 1)
        pos = np.stack([gx, gy, gz], axis=-1).reshape(n_v, 3).astype(np.float32)
        norm = np.tile(np.array([[0.0, 1.0, 0.0]], dtype=np.float32), (n_v, 1))
        r_idx, c_idx = np.meshgrid(np.arange(seg), np.arange(seg), indexing="ij")
        nw = r_idx * (seg + 1) + c_idx
        ne = nw + 1
        sw = nw + (seg + 1)
        se = sw + 1
        idx = (
            np.concatenate(
                [np.stack([nw, sw, se], axis=-1), np.stack([nw, se, ne], axis=-1)], axis=0
            )
            .astype(np.uint32)
            .ravel()
        )
        g_buf = MeshBuffer()
        g_buf.add_chunk(pos, norm, None, idx)
        g_mesh = g_buf.finalize()
        if g_mesh is not None:
            nodes.append(
                GlbNodeSpec(
                    name=f"collider_ground_t_{tx}_{tz}",
                    material_name="mat_collider",
                    mesh=g_mesh,
                    extras={
                        "tx": tx,
                        "tz": tz,
                        "lod": "l0",
                        "layer": "collider",
                        "content_hash": content_hash,
                    },
                )
            )

    if tile_buildings:
        b_buf = MeshBuffer()
        for feat in tile_buildings:
            simp = feat.geom_utm.simplify(2.0, preserve_topology=True)
            polys = _extract_polygons(simp) or [feat.geom_utm]
            for p_item in polys:
                oriented = orient(p_item, sign=1.0)
                coords = [(float(x), float(y)) for x, y in oriented.exterior.coords]
                if len(coords) < 4:
                    continue
                cent_y = float(
                    snapper.sample_point(float(p_item.centroid.x), float(p_item.centroid.y))
                )
                base_y = cent_y + feat.min_height_m - (0.5 if feat.min_height_m == 0 else 0.0)
                top_y = cent_y + max(feat.height_m, feat.min_height_m + 1.0)

                n_seg = len(coords) - 1
                pos_w = np.empty((n_seg * 4, 3), dtype=np.float32)
                norm_w = np.empty((n_seg * 4, 3), dtype=np.float32)
                idx_w = np.empty((n_seg * 6,), dtype=np.uint32)
                for i in range(n_seg):
                    wx0, _, wz0 = utm_to_local(
                        coords[i][0], coords[i][1], origin_easting, origin_northing
                    )
                    wx1, _, wz1 = utm_to_local(
                        coords[i + 1][0], coords[i + 1][1], origin_easting, origin_northing
                    )
                    x0, z0 = wx0 - cx, wz0 - cz
                    x1, z1 = wx1 - cx, wz1 - cz
                    dx, dz = x1 - x0, z1 - z0
                    slen = max(float(np.hypot(dx, dz)), 1e-4)
                    nx, nz = -dz / slen, dx / slen
                    vo = i * 4
                    pos_w[vo + 0] = (x0, base_y, z0)
                    pos_w[vo + 1] = (x1, base_y, z1)
                    pos_w[vo + 2] = (x1, top_y, z1)
                    pos_w[vo + 3] = (x0, top_y, z0)
                    norm_w[vo : vo + 4] = (nx, 0.0, nz)
                    io = i * 6
                    idx_w[io + 0 : io + 6] = (vo, vo + 1, vo + 2, vo, vo + 2, vo + 3)
                b_buf.add_chunk(pos_w, norm_w, None, idx_w)

                tri_res = _triangulate_polygon_xz(oriented, origin_easting, origin_northing, cx, cz)
                if tri_res is not None:
                    vxz, tidx = tri_res
                    nv = vxz.shape[0]
                    c_pos = np.column_stack(
                        [
                            vxz[:, 0].astype(np.float32),
                            np.full(nv, top_y, dtype=np.float32),
                            vxz[:, 1].astype(np.float32),
                        ]
                    )
                    c_norm = np.tile(np.array([[0.0, 1.0, 0.0]], dtype=np.float32), (nv, 1))
                    b_buf.add_chunk(c_pos, c_norm, None, tidx)

        b_mesh = b_buf.finalize()
        if b_mesh is not None:
            nodes.append(
                GlbNodeSpec(
                    name=f"collider_buildings_t_{tx}_{tz}",
                    material_name="mat_collider",
                    mesh=b_mesh,
                    extras={
                        "tx": tx,
                        "tz": tz,
                        "lod": "l0",
                        "layer": "collider",
                        "content_hash": content_hash,
                    },
                )
            )
    return nodes
