"""Per-tile terrain mesh (l0/l1 with -4 m skirts) and macrocolor.webp slicer."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import rasterio
from numpy.typing import NDArray
from PIL import Image
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject

from sb_pipeline.geo import local_to_utm
from sb_pipeline.ground.classifier import GroundClassifier
from sb_pipeline.tiler.glb import FinalizedMesh, GlbNodeSpec, MeshBuffer
from sb_pipeline.tiler.terrain_snap import TerrainSnapper

TERRAIN_SKIRT_DEPTH_M = 4.0


def build_terrain_mesh(
    tx: int,
    tz: int,
    snapper: TerrainSnapper,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float = 256.0,
    segments: int = 32,
    ground_classifier: GroundClassifier | None = None,
) -> FinalizedMesh | None:
    """Build tile-local heightfield mesh with ``-4 m`` boundary skirts.

    Triangles whose 3 vertices are all submerged inside sea/harbour polygons are
    dropped to eliminate coastal z-fighting under the water plane.
    """
    half = tile_size_m * 0.5
    cx = (tx + 0.5) * tile_size_m
    cz = (tz + 0.5) * tile_size_m

    # Grid coordinates in tile-local space: x in [-half, +half], z in [-half, +half]
    # North is -z (row 0 = -half = v=0), South is +z (row N = +half = v=1).
    grid_1d = np.linspace(-half, half, segments + 1, dtype=np.float64)
    gx, gz = np.meshgrid(grid_1d, grid_1d)  # shape (S+1, S+1), gz increases north->south
    wx = cx + gx
    wz = cz + gz
    east, north = local_to_utm(wx, wz, origin_easting, origin_northing)
    gy = snapper.sample_snapped_dem(east, north)
    submerged_flat = snapper.is_in_sea(east, north).ravel()

    n_grid = (segments + 1) * (segments + 1)
    pos_grid = np.stack([gx, gy, gz], axis=-1).reshape(n_grid, 3).astype(np.float32)

    u_grid = ((gx + half) / tile_size_m).astype(np.float32)
    v_grid = ((gz + half) / tile_size_m).astype(np.float32)
    uv_grid = np.stack([u_grid, v_grid], axis=-1).reshape(n_grid, 2)

    # Central finite-difference normals for smooth terrain shading
    step_m = tile_size_m / segments
    dy_dx = np.gradient(gy, step_m, axis=1)
    dy_dz = np.gradient(gy, step_m, axis=0)
    nx = -dy_dx
    ny = np.ones_like(gy)
    nz = -dy_dz
    norm_len = np.sqrt(nx * nx + ny * ny + nz * nz)
    norm_grid = (
        np.stack([nx / norm_len, ny / norm_len, nz / norm_len], axis=-1)
        .reshape(n_grid, 3)
        .astype(np.float32)
    )

    # CCW triangles facing +Y: (NW, SW, SE) and (NW, SE, NE)
    r_idx, c_idx = np.meshgrid(np.arange(segments), np.arange(segments), indexing="ij")
    nw = r_idx * (segments + 1) + c_idx
    ne = nw + 1
    sw = nw + (segments + 1)
    se = sw + 1
    tri1 = np.stack([nw, sw, se], axis=-1).reshape(-1, 3)
    tri2 = np.stack([nw, se, ne], axis=-1).reshape(-1, 3)
    all_tris = np.concatenate([tri1, tri2], axis=0)
    # Drop terrain faces fully submerged inside sea/harbour polygons
    keep_tri = ~(
        submerged_flat[all_tris[:, 0]]
        & submerged_flat[all_tris[:, 1]]
        & submerged_flat[all_tris[:, 2]]
    )
    kept_tris = all_tris[keep_tri]
    if kept_tris.shape[0] == 0:
        return None
    idx_grid = kept_tris.astype(np.uint32).ravel()

    scalars_grid: dict[str, NDArray[np.float32]] | None = None
    vec4s_grid: dict[str, NDArray[np.float32]] | None = None
    if ground_classifier is not None:
        attrs = ground_classifier.evaluate(east, north, gy)
        scalars_grid = {
            "_GROUND_CLASS": attrs.ground_class,
            "_SHORE_DIST": attrs.shore_dist,
            "_BASE_AO": attrs.base_ao,
        }
        vec4s_grid = {
            "_GROUND_BLEND": attrs.ground_blend,
        }

    buf = MeshBuffer()
    buf.add_chunk(pos_grid, norm_grid, uv_grid, idx_grid, scalars=scalars_grid, vec4s=vec4s_grid)

    # 4 boundary skirts extruded down by 4.0 m, outward normals (skip fully submerged edges)
    s1 = segments + 1
    edges = [
        # (top_indices along edge in outward CCW order, outward_normal)
        (np.arange(0, s1, dtype=np.intp), (0.0, 0.0, -1.0)),  # North edge (z = -half, outward -Z)
        (np.arange(s1 - 1, n_grid, s1, dtype=np.intp), (1.0, 0.0, 0.0)),  # East edge (x = +half)
        (np.arange(n_grid - 1, n_grid - s1 - 1, -1, dtype=np.intp), (0.0, 0.0, 1.0)),  # South edge
        (np.arange(n_grid - s1, -1, -s1, dtype=np.intp), (-1.0, 0.0, 0.0)),  # West edge
    ]
    for top_ids, out_n in edges:
        top_pos = pos_grid[top_ids].copy()
        bot_pos = top_pos.copy()
        bot_pos[:, 1] -= np.float32(TERRAIN_SKIRT_DEPTH_M)
        skirt_pos = np.concatenate([top_pos, bot_pos], axis=0)
        skirt_uv = np.concatenate([uv_grid[top_ids], uv_grid[top_ids]], axis=0)
        skirt_norm = np.broadcast_to(np.array(out_n, dtype=np.float32), skirt_pos.shape).copy()
        m = len(top_ids)
        i_arr = np.arange(m - 1, dtype=np.uint32)
        edge_sub = submerged_flat[top_ids[:-1]] & submerged_flat[top_ids[1:]]
        keep_q = ~edge_sub
        if not np.any(keep_q):
            continue
        i_keep = i_arr[keep_q]
        t0 = i_keep
        t1 = i_keep + 1
        b0 = i_keep + m
        b1 = i_keep + m + 1
        # Facing outward along the clockwise boundary traversal: (t0, t1, b1) and (t0, b1, b0)
        st1 = np.stack([t0, t1, b1], axis=-1)
        st2 = np.stack([t0, b1, b0], axis=-1)
        skirt_idx = np.concatenate([st1, st2], axis=0).ravel()
        skirt_scalars: dict[str, NDArray[np.float32]] | None = None
        skirt_vec4s: dict[str, NDArray[np.float32]] | None = None
        if scalars_grid is not None and vec4s_grid is not None:
            skirt_scalars = {
                k: np.concatenate([v[top_ids], v[top_ids]], axis=0) for k, v in scalars_grid.items()
            }
            skirt_vec4s = {
                k: np.concatenate([v[top_ids], v[top_ids]], axis=0) for k, v in vec4s_grid.items()
            }
        buf.add_chunk(
            skirt_pos,
            skirt_norm,
            skirt_uv,
            skirt_idx,
            scalars=skirt_scalars,
            vec4s=skirt_vec4s,
        )

    return buf.finalize()


def build_terrain_node(
    tx: int,
    tz: int,
    snapper: TerrainSnapper,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    lod: str,
    content_hash: str,
    ground_classifier: GroundClassifier | None = None,
) -> GlbNodeSpec | None:
    """Create the glTF node spec for ``l0_terrain.glb`` or ``l1_terrain.glb``."""
    segments = 32 if lod == "l0" else 8
    mesh = build_terrain_mesh(
        tx,
        tz,
        snapper,
        origin_easting=origin_easting,
        origin_northing=origin_northing,
        tile_size_m=tile_size_m,
        segments=segments,
        ground_classifier=ground_classifier,
    )
    if mesh is None:
        return None
    return GlbNodeSpec(
        name=f"terrain_t_{tx}_{tz}",
        material_name="mat_terrain_macro",
        mesh=mesh,
        extras={
            "tx": tx,
            "tz": tz,
            "lod": lod,
            "layer": "terrain",
            "content_hash": content_hash,
        },
    )


def slice_macrocolor_webp(
    tx: int,
    tz: int,
    macro_src: rasterio.DatasetReader,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float = 256.0,
    out_size_px: int = 32,
    out_path: Path,
) -> int:
    """Slice ``macrocolor.tif`` for tile ``(tx, tz)`` into ``macrocolor.webp``."""
    min_x = tx * tile_size_m
    max_x = (tx + 1) * tile_size_m
    min_z = tz * tile_size_m
    max_z = (tz + 1) * tile_size_m

    west_e, north_n = local_to_utm(min_x, min_z, origin_easting, origin_northing)
    east_e, south_n = local_to_utm(max_x, max_z, origin_easting, origin_northing)

    px_res = (east_e - west_e) / float(out_size_px)
    py_res = (north_n - south_n) / float(out_size_px)
    dst_transform = from_origin(west_e, north_n, px_res, py_res)

    rgb = np.zeros((3, out_size_px, out_size_px), dtype=np.uint8)
    for b_idx in range(min(3, macro_src.count)):
        reproject(
            source=rasterio.band(macro_src, b_idx + 1),
            destination=rgb[b_idx],
            src_transform=macro_src.transform,
            src_crs=macro_src.crs,
            src_nodata=macro_src.nodata,
            dst_transform=dst_transform,
            dst_crs=macro_src.crs,
            dst_nodata=0,
            resampling=Resampling.bilinear,
        )
    if macro_src.count == 1:
        rgb[1] = rgb[0]
        rgb[2] = rgb[0]

    img_arr: NDArray[np.uint8] = np.transpose(rgb, (1, 2, 0))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(".webp.part")
    try:
        Image.fromarray(img_arr, mode="RGB").save(tmp_path, format="WEBP", quality=85, method=6)
        tmp_path.replace(out_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
    return out_path.stat().st_size
