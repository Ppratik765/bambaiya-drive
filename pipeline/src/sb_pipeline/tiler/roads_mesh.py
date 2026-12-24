"""Per-tile road, sidewalk, crosswalk, bridge deck/pier, and rail mesh builder."""

from __future__ import annotations

from typing import Any

import numpy as np
from numpy.typing import NDArray
from shapely.geometry import LineString, MultiLineString, box

from sb_pipeline.geo import local_to_utm, utm_to_local
from sb_pipeline.tiler.glb import GlbNodeSpec, MeshBuffer
from sb_pipeline.tiler.terrain_snap import (
    ROAD_CARVE_Z_BIAS_M,
    SnappedRoadProfile,
    TerrainSnapper,
)

ARTERIAL_HIGHWAYS = frozenset(
    {"motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"}
)
CONCRETE_SURFACES = frozenset({"concrete", "paved_concrete", "cement", "concrete:plates"})
PEDESTRIAN_HIGHWAYS = frozenset({"footway", "pedestrian", "cycleway"})
SIDEWALK_ELIGIBLE_HIGHWAYS = frozenset(
    {"motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified"}
)

ROAD_SURFACE_Z_OFFSET_M = 0.04  # Road sits +0.04 m above profile (+0.14 m above carved terrain)
CROSSWALK_Z_OFFSET_M = 0.06  # Crosswalk sits +0.02 m above road surface
SIDEWALK_WIDTH_M = 1.5
SIDEWALK_KERB_HEIGHT_M = 0.12  # Sidewalk sits +0.12 m above carriageway surface
SIDEWALK_CURB_HEIGHT_M = ROAD_SURFACE_Z_OFFSET_M + SIDEWALK_KERB_HEIGHT_M  # +0.16 m above profile
PIER_SPACING_M = 28.0
PIER_MIN_CLEARANCE_M = 2.0


def _compute_profile_frame(
    xs: NDArray[np.float64],
    zs: NDArray[np.float64],
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    """Compute smooth unit right normals ``(rx, rz)`` and cumulative arc-length ``v_arc``.

    Using full-profile mitered tangents before tile clipping prevents angle stepping
    and UV discontinuities across tile seams (e.g. Marine Drive curve & Gateway bend).
    """
    n = xs.shape[0]
    if n < 2:
        return (
            np.zeros(n, dtype=np.float64),
            np.ones(n, dtype=np.float64),
            np.zeros(n, dtype=np.float64),
        )

    seg_dx = np.diff(xs)
    seg_dz = np.diff(zs)
    seg_len = np.hypot(seg_dx, seg_dz)
    v_arc = np.concatenate([[0.0], np.cumsum(seg_len)])

    safe_len = np.maximum(seg_len, 1e-6)
    ux = seg_dx / safe_len
    uz = seg_dz / safe_len

    tx_v = np.empty(n, dtype=np.float64)
    tz_v = np.empty(n, dtype=np.float64)
    tx_v[0] = ux[0]
    tz_v[0] = uz[0]
    tx_v[-1] = ux[-1]
    tz_v[-1] = uz[-1]
    if n > 2:
        # Bisector of adjacent unit segment directions (smoother than raw chord diff)
        bx = ux[:-1] + ux[1:]
        bz = uz[:-1] + uz[1:]
        blen = np.hypot(bx, bz)
        good = blen > 1e-5
        tx_mid = np.where(good, bx / np.maximum(blen, 1e-5), ux[1:])
        tz_mid = np.where(good, bz / np.maximum(blen, 1e-5), uz[1:])
        tx_v[1:-1] = tx_mid
        tz_v[1:-1] = tz_mid

    # Right vector when walking along (tx, tz) looking from +Y: (-tz, tx)
    return -tz_v, tx_v, v_arc


def _append_ribbon(
    buf: MeshBuffer,
    xs_local: NDArray[np.float64],
    ys_local: NDArray[np.float64],
    zs_local: NDArray[np.float64],
    half_width_m: float,
    *,
    lateral_offset_m: float = 0.0,
    precomputed_rx: NDArray[np.float64] | None = None,
    precomputed_rz: NDArray[np.float64] | None = None,
    precomputed_v_arc: NDArray[np.float64] | None = None,
    kerb_drop_m: float = 0.0,
    kerb_side: int = 0,
) -> None:
    """Append a flat +Y-up road/sidewalk ribbon along 3D local stations.

    When ``kerb_drop_m > 0`` and ``kerb_side`` is ``-1`` (left edge) or ``+1`` (right edge),
    a vertical kerb riser face is emitted dropping downward to seal the sidewalk/road seam
    and carry horizontal normals so ``roadMaterial.ts`` can paint yellow/black kerb bands.
    """
    n = xs_local.shape[0]
    if n < 2:
        return

    if precomputed_rx is not None and precomputed_rz is not None and precomputed_v_arc is not None:
        rx = precomputed_rx
        rz = precomputed_rz
        v_arc = precomputed_v_arc
    else:
        seg_d = np.hypot(np.diff(xs_local), np.diff(zs_local))
        keep = np.ones(n, dtype=bool)
        keep[1:] = seg_d > 1e-4
        if not np.all(keep):
            if np.sum(keep) < 2:
                return
            _append_ribbon(
                buf,
                xs_local[keep],
                ys_local[keep],
                zs_local[keep],
                half_width_m,
                lateral_offset_m=lateral_offset_m,
                kerb_drop_m=kerb_drop_m,
                kerb_side=kerb_side,
            )
            return
        rx, rz, v_arc = _compute_profile_frame(xs_local, zs_local)

    c_x = xs_local + rx * lateral_offset_m
    c_z = zs_local + rz * lateral_offset_m

    lx = c_x - rx * half_width_m
    lz = c_z - rz * half_width_m
    rx_pt = c_x + rx * half_width_m
    rz_pt = c_z + rz * half_width_m

    pos = np.empty((n * 2, 3), dtype=np.float32)
    pos[0::2, 0] = lx.astype(np.float32)
    pos[0::2, 1] = ys_local.astype(np.float32)
    pos[0::2, 2] = lz.astype(np.float32)
    pos[1::2, 0] = rx_pt.astype(np.float32)
    pos[1::2, 1] = ys_local.astype(np.float32)
    pos[1::2, 2] = rz_pt.astype(np.float32)

    norm = np.tile(np.array([[0.0, 1.0, 0.0]], dtype=np.float32), (n * 2, 1))
    uv = np.empty((n * 2, 2), dtype=np.float32)
    uv[0::2, 0] = 0.0
    uv[1::2, 0] = 1.0
    uv[0::2, 1] = v_arc.astype(np.float32)
    uv[1::2, 1] = v_arc.astype(np.float32)

    # Triangle winding for +Y up: (rx, rz) = (-tz, tx) -> right x forward = (0, tx^2+tz^2, 0) = +Y
    i_arr = np.arange(n - 1, dtype=np.uint32)
    l0 = i_arr * 2
    r0 = l0 + 1
    l1 = l0 + 2
    r1 = l0 + 3
    t1 = np.stack([l0, r0, l1], axis=-1)
    t2 = np.stack([r0, r1, l1], axis=-1)
    idx = np.concatenate([t1, t2], axis=0).ravel()
    buf.add_chunk(pos, norm, uv, idx)

    if kerb_drop_m > 0.0 and kerb_side in (-1, 1):
        # Inner edge facing carriageway
        if kerb_side == -1:
            ex, ez = lx, lz
            knx, knz = -rx, -rz
        else:
            ex, ez = rx_pt, rz_pt
            knx, knz = rx, rz
        k_pos = np.empty((n * 2, 3), dtype=np.float32)
        k_pos[0::2, 0] = ex.astype(np.float32)
        k_pos[0::2, 1] = ys_local.astype(np.float32)
        k_pos[0::2, 2] = ez.astype(np.float32)
        k_pos[1::2, 0] = ex.astype(np.float32)
        k_pos[1::2, 1] = (ys_local - kerb_drop_m).astype(np.float32)
        k_pos[1::2, 2] = ez.astype(np.float32)

        k_norm = np.empty((n * 2, 3), dtype=np.float32)
        k_norm[0::2, 0] = knx.astype(np.float32)
        k_norm[0::2, 1] = 0.0
        k_norm[0::2, 2] = knz.astype(np.float32)
        k_norm[1::2] = k_norm[0::2]

        k_uv = np.empty((n * 2, 2), dtype=np.float32)
        k_uv[0::2, 0] = 0.0
        k_uv[1::2, 0] = 1.0
        k_uv[0::2, 1] = v_arc.astype(np.float32)
        k_uv[1::2, 1] = v_arc.astype(np.float32)

        if kerb_side == -1:
            kt1 = np.stack([l0, l1, r0], axis=-1)
            kt2 = np.stack([r0, l1, r1], axis=-1)
        else:
            kt1 = np.stack([l0, r0, l1], axis=-1)
            kt2 = np.stack([r0, r1, l1], axis=-1)
        k_idx = np.concatenate([kt1, kt2], axis=0).ravel()
        buf.add_chunk(k_pos, k_norm, k_uv, k_idx)


def _append_box_column(
    buf: MeshBuffer,
    x: float,
    z: float,
    y_bot: float,
    y_top: float,
    half_x: float,
    half_z: float,
) -> None:
    """Append an axis-aligned vertical pier column with outward normals."""
    if y_top <= y_bot + 0.1:
        return
    x0, x1 = x - half_x, x + half_x
    z0, z1 = z - half_z, z + half_z
    # 4 vertical faces (16 verts)
    pos = np.array(
        [
            # South (+Z)
            [x0, y_bot, z1],
            [x1, y_bot, z1],
            [x1, y_top, z1],
            [x0, y_top, z1],
            # East (+X)
            [x1, y_bot, z1],
            [x1, y_bot, z0],
            [x1, y_top, z0],
            [x1, y_top, z1],
            # North (-Z)
            [x1, y_bot, z0],
            [x0, y_bot, z0],
            [x0, y_top, z0],
            [x1, y_top, z0],
            # West (-X)
            [x0, y_bot, z0],
            [x0, y_bot, z1],
            [x0, y_top, z1],
            [x0, y_top, z0],
        ],
        dtype=np.float32,
    )
    norm = np.array(
        [
            [0, 0, 1],
            [0, 0, 1],
            [0, 0, 1],
            [0, 0, 1],
            [1, 0, 0],
            [1, 0, 0],
            [1, 0, 0],
            [1, 0, 0],
            [0, 0, -1],
            [0, 0, -1],
            [0, 0, -1],
            [0, 0, -1],
            [-1, 0, 0],
            [-1, 0, 0],
            [-1, 0, 0],
            [-1, 0, 0],
        ],
        dtype=np.float32,
    )
    h = y_top - y_bot
    uv = np.array(
        [[0, 0], [1, 0], [1, h], [0, h]] * 4,
        dtype=np.float32,
    )
    base_idx = np.array([0, 1, 2, 0, 2, 3], dtype=np.uint32)
    idx = np.concatenate([base_idx + f * 4 for f in range(4)])
    buf.add_chunk(pos, norm, uv, idx)


def _clip_profile_indices_to_tile(
    prof: SnappedRoadProfile,
    tile_box_utm: Any,
) -> list[tuple[int, int]]:
    """Return contiguous station slice ranges ``[(start, end), ...]`` overlapping tile."""
    x = prof.stations_x
    y = prof.stations_y
    minx, miny, maxx, maxy = tile_box_utm.bounds
    pad = max(prof.width_m, 4.0)
    in_b = (x >= minx - pad) & (x <= maxx + pad) & (y >= miny - pad) & (y <= maxy + pad)
    if not np.any(in_b):
        return []
    # Expand by 1 station on each side for clean continuity across tile boundaries
    idx_true = np.nonzero(in_b)[0]
    ranges: list[tuple[int, int]] = []
    s0 = max(0, int(idx_true[0]) - 1)
    prev = int(idx_true[0])
    for cur in idx_true[1:]:
        c_int = int(cur)
        if c_int > prev + 2:
            ranges.append((s0, min(len(x), prev + 2)))
            s0 = max(0, c_int - 1)
        prev = c_int
    ranges.append((s0, min(len(x), prev + 2)))
    return [r for r in ranges if r[1] - r[0] >= 2]


def _surface_for_profile(prof: SnappedRoadProfile) -> str:
    if prof.bridge or prof.layer > 0:
        return "bridge_deck"
    if prof.highway in PEDESTRIAN_HIGHWAYS:
        return "sidewalk"
    if isinstance(prof.surface, str) and prof.surface.lower() in CONCRETE_SURFACES:
        return "concrete"
    return "asphalt"


def build_roads_and_rail_nodes(
    tx: int,
    tz: int,
    snapper: TerrainSnapper,
    rail_gdf: Any,
    crossings: list[dict[str, Any]],
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    lod: str,
    content_hash: str,
    tile_profiles: list[SnappedRoadProfile] | None = None,
) -> list[GlbNodeSpec]:
    """Build merged road/sidewalk/crosswalk/bridge/rail nodes for one tile."""
    min_x = tx * tile_size_m
    max_x = (tx + 1) * tile_size_m
    min_z = tz * tile_size_m
    max_z = (tz + 1) * tile_size_m
    cx = (tx + 0.5) * tile_size_m
    cz = (tz + 0.5) * tile_size_m

    w_e, n_n = local_to_utm(min_x, min_z, origin_easting, origin_northing)
    e_e, s_n = local_to_utm(max_x, max_z, origin_easting, origin_northing)
    tile_box_utm = box(min(w_e, e_e), min(s_n, n_n), max(w_e, e_e), max(s_n, n_n))

    buffers: dict[str, MeshBuffer] = {
        "asphalt": MeshBuffer(),
        "concrete": MeshBuffer(),
        "sidewalk": MeshBuffer(),
        "crosswalk": MeshBuffer(),
        "bridge_deck": MeshBuffer(),
        "bridge_pier": MeshBuffer(),
    }
    rail_buf = MeshBuffer()

    profiles = (
        tile_profiles
        if tile_profiles is not None
        else (list(snapper.ground_profiles) + list(snapper.bridge_profiles))
    )
    for prof in profiles:
        if lod == "l1" and prof.highway not in ARTERIAL_HIGHWAYS:
            continue
        slices = _clip_profile_indices_to_tile(prof, tile_box_utm)
        if not slices:
            continue
        surface = _surface_for_profile(prof)
        hw = max(prof.width_m * 0.5, 1.0)
        full_wx, _, full_wz = utm_to_local(
            prof.stations_x, prof.stations_y, origin_easting, origin_northing
        )
        full_rx, full_rz, full_v_arc = _compute_profile_frame(full_wx, full_wz)

        for s_idx, e_idx in slices:
            step = 2 if (lod == "l1" and (e_idx - s_idx) >= 4) else 1
            sz = prof.stations_z[s_idx:e_idx:step]
            gz = prof.ground_z[s_idx:e_idx:step]
            if sz.shape[0] < 2:
                continue

            lx = full_wx[s_idx:e_idx:step] - cx
            lz = full_wz[s_idx:e_idx:step] - cz
            s_rx = full_rx[s_idx:e_idx:step]
            s_rz = full_rz[s_idx:e_idx:step]
            s_arc = full_v_arc[s_idx:e_idx:step]
            _append_ribbon(
                buffers[surface],
                lx,
                sz + ROAD_SURFACE_Z_OFFSET_M,
                lz,
                hw,
                precomputed_rx=s_rx,
                precomputed_rz=s_rz,
                precomputed_v_arc=s_arc,
            )

            # Sidewalks on eligible ground streets at LOD0, with vertical yellow/black kerb riser
            if (
                lod == "l0"
                and not prof.bridge
                and prof.highway in SIDEWALK_ELIGIBLE_HIGHWAYS
                and str(prof.sidewalk or "").lower() not in ("no", "none")
                and prof.width_m >= 5.5
            ):
                sw_offset = hw + SIDEWALK_WIDTH_M * 0.5
                sw_y = sz + SIDEWALK_CURB_HEIGHT_M
                kerb_drop = SIDEWALK_KERB_HEIGHT_M + 0.08
                _append_ribbon(
                    buffers["sidewalk"],
                    lx,
                    sw_y,
                    lz,
                    SIDEWALK_WIDTH_M * 0.5,
                    lateral_offset_m=sw_offset,
                    precomputed_rx=s_rx,
                    precomputed_rz=s_rz,
                    precomputed_v_arc=s_arc,
                    kerb_drop_m=kerb_drop,
                    kerb_side=-1,
                )
                _append_ribbon(
                    buffers["sidewalk"],
                    lx,
                    sw_y,
                    lz,
                    SIDEWALK_WIDTH_M * 0.5,
                    lateral_offset_m=-sw_offset,
                    precomputed_rx=s_rx,
                    precomputed_rz=s_rz,
                    precomputed_v_arc=s_arc,
                    kerb_drop_m=kerb_drop,
                    kerb_side=1,
                )

            # Bridge piers at LOD0
            if lod == "l0" and prof.bridge:
                seg_d = np.hypot(np.diff(lx), np.diff(lz))
                cum_d = np.concatenate([[0.0], np.cumsum(seg_d)])
                next_pier_d = PIER_SPACING_M * 0.5
                for k in range(lx.shape[0]):
                    if cum_d[k] >= next_pier_d:
                        px_l, pz_l = float(lx[k]), float(lz[k])
                        # Only emit pier if its centre lies within this tile
                        if (
                            -tile_size_m * 0.5 <= px_l < tile_size_m * 0.5
                            and -tile_size_m * 0.5 <= pz_l < tile_size_m * 0.5
                        ):
                            clearance = float(sz[k] - gz[k])
                            if clearance >= PIER_MIN_CLEARANCE_M:
                                _append_box_column(
                                    buffers["bridge_pier"],
                                    px_l,
                                    pz_l,
                                    float(gz[k]) - 0.5,
                                    float(sz[k]) - 0.25,
                                    half_x=0.75,
                                    half_z=0.75,
                                )
                        next_pier_d = cum_d[k] + PIER_SPACING_M

    # Crosswalks at LOD0 from roadgraph crossings inside tile
    if lod == "l0" and crossings:
        for cx_rec in crossings:
            wx = float(cx_rec["x"])
            wz = float(cx_rec["z"])
            if not (min_x <= wx < max_x and min_z <= wz < max_z):
                continue
            east = origin_easting + wx
            north = origin_northing - wz
            gy = snapper.sample_point(east, north)
            lx = wx - cx
            lz = wz - cz
            cw = max(float(cx_rec.get("width_m", 3.5)), 2.0) * 0.5
            # Crosswalk sits +0.02 m above carriageway (road_profile + 0.06 m)
            cw_y = gy + ROAD_CARVE_Z_BIAS_M + CROSSWALK_Z_OFFSET_M
            # Small 3.0 m x width crosswalk pad
            xs_c = np.array([lx - 1.5, lx + 1.5], dtype=np.float64)
            ys_c = np.array([cw_y, cw_y], dtype=np.float64)
            zs_c = np.array([lz, lz], dtype=np.float64)
            _append_ribbon(buffers["crosswalk"], xs_c, ys_c, zs_c, cw)

    # Rail at LOD0
    if lod == "l0" and rail_gdf is not None and not rail_gdf.empty:
        tile_buf_box = tile_box_utm.buffer(4.0)
        for row in rail_gdf.itertuples(index=False):
            geom = row.geometry
            if geom is None or geom.is_empty or not geom.intersects(tile_buf_box):
                continue
            is_tunnel = bool(getattr(row, "tunnel", False)) or int(getattr(row, "layer", 0)) < 0
            if is_tunnel:
                continue
            lines = (
                [geom]
                if isinstance(geom, LineString)
                else (list(geom.geoms) if isinstance(geom, MultiLineString) else [])
            )
            tracks = max(1, int(getattr(row, "tracks", 1) or 1))
            half_w = max(1.6, tracks * 1.4)
            is_bridge = bool(getattr(row, "bridge", False)) or int(getattr(row, "layer", 0)) > 0
            layer = int(getattr(row, "layer", 0) or 0)
            for line in lines:
                clipped = line.intersection(tile_buf_box)
                sub_lines = (
                    [clipped]
                    if isinstance(clipped, LineString)
                    else (list(clipped.geoms) if isinstance(clipped, MultiLineString) else [])
                )
                for sl in sub_lines:
                    if sl.length < 0.5:
                        continue
                    coords = np.asarray(sl.coords, dtype=np.float64)
                    gz = snapper.sample_snapped_dem(coords[:, 0], coords[:, 1])
                    rz = np.maximum(5.5 * max(layer, 1), gz + 5.5) if is_bridge else gz + 0.05
                    wx, _, wz = utm_to_local(
                        coords[:, 0], coords[:, 1], origin_easting, origin_northing
                    )
                    _append_ribbon(rail_buf, wx - cx, rz, wz - cz, half_w)

    nodes: list[GlbNodeSpec] = []
    surface_materials = {
        "asphalt": "mat_road_asphalt",
        "concrete": "mat_road_concrete",
        "sidewalk": "mat_road_sidewalk",
        "crosswalk": "mat_road_marking",
        "bridge_deck": "mat_road_asphalt",
        "bridge_pier": "mat_road_concrete",
    }
    for surf in ("asphalt", "concrete", "sidewalk", "crosswalk", "bridge_deck", "bridge_pier"):
        mesh = buffers[surf].finalize()
        if mesh is not None:
            nodes.append(
                GlbNodeSpec(
                    name=f"roads_{surf}_t_{tx}_{tz}",
                    material_name=surface_materials[surf],
                    mesh=mesh,
                    extras={
                        "tx": tx,
                        "tz": tz,
                        "lod": lod,
                        "layer": "roads",
                        "content_hash": content_hash,
                    },
                )
            )
    rail_mesh = rail_buf.finalize()
    if rail_mesh is not None:
        nodes.append(
            GlbNodeSpec(
                name=f"rail_t_{tx}_{tz}",
                material_name="mat_road_concrete",
                mesh=rail_mesh,
                extras={
                    "tx": tx,
                    "tz": tz,
                    "lod": lod,
                    "layer": "rail",
                    "content_hash": content_hash,
                },
            )
        )
    return nodes
