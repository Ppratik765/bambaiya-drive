"""Tile-by-tile offline world baker producing glTF tiles, BDIN instances, and manifest.json."""

from __future__ import annotations

import ctypes
import hashlib
import json
import logging
import math
import os
import shutil
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import rasterio
import shapely
import yaml
from jsonschema import Draft202012Validator, FormatChecker
from shapely.geometry import box

from sb_pipeline.buildings.redact import apply_redactions, load_redact_zones
from sb_pipeline.cleanup import CleanupReport, run_cleanup, write_cleanup_report
from sb_pipeline.contracts import (
    CityConfig,
    LodThresholds,
    TileBoundsIndex,
    TileEntry,
    TileFile,
    TileLocalBounds,
    TileLodPayload,
    TileLods,
    TileManifest,
    TileOrigin,
)
from sb_pipeline.geo import latlon_to_utm, local_to_utm, utm_to_local, world_to_tile
from sb_pipeline.ground import build_ground_classifier
from sb_pipeline.tiler.buildings_mesh import (
    bucket_buildings_by_tile,
    build_buildings_nodes,
    extract_roof_props_for_tile,
)
from sb_pipeline.tiler.glb import write_glb
from sb_pipeline.tiler.instances import (
    LAMP_TYPE_IDS,
    TREE_TYPE_IDS,
    InstanceRecord,
    extract_landmark_and_signal_props,
    extract_marine_drive_lamps,
    write_bdin,
)
from sb_pipeline.tiler.roadgraph_slice import slice_roadgraph_by_tile, write_roadgraph_chunk
from sb_pipeline.tiler.roads_mesh import build_roads_and_rail_nodes
from sb_pipeline.tiler.terrain_mesh import build_terrain_node, slice_macrocolor_webp
from sb_pipeline.tiler.terrain_snap import build_terrain_snapper
from sb_pipeline.tiler.water_collider_mesh import build_collider_nodes, build_water_node

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class BakeSummary:
    """Summary statistics from a world bake run."""

    out_dir: Path
    tile_count: int
    total_bytes: int
    max_snap_residual_m: float
    raw_dem_min_m: float
    raw_dem_max_m: float
    clamped_dem_min_m: float
    clamped_dem_max_m: float
    warnings: list[str]
    peak_ram_mb: float
    manifest_path: Path
    max_corridor_clearance_residual_m: float = 0.0
    cleanup_report: CleanupReport | None = None


def get_peak_rss_mb() -> float:
    """Return OS peak resident/working-set memory in MB."""
    if sys.platform == "win32":
        try:

            class _ProcessMemoryCounters(ctypes.Structure):
                _fields_ = [
                    ("cb", ctypes.c_ulong),
                    ("PageFaultCount", ctypes.c_ulong),
                    ("PeakWorkingSetSize", ctypes.c_size_t),
                    ("WorkingSetSize", ctypes.c_size_t),
                    ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                    ("QuotaPagedPoolUsage", ctypes.c_size_t),
                    ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                    ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
                    ("PagefileUsage", ctypes.c_size_t),
                    ("PeakPagefileUsage", ctypes.c_size_t),
                ]

            counters = _ProcessMemoryCounters()
            counters.cb = ctypes.sizeof(_ProcessMemoryCounters)
            k32 = ctypes.windll.kernel32
            k32.GetCurrentProcess.restype = ctypes.c_void_p
            handle = k32.GetCurrentProcess()
            k32_fn = getattr(k32, "K32GetProcessMemoryInfo", None)
            if k32_fn is None:
                k32_fn = ctypes.windll.psapi.GetProcessMemoryInfo
            k32_fn.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong]
            k32_fn.restype = ctypes.c_int
            if k32_fn(handle, ctypes.byref(counters), counters.cb):
                return round(counters.PeakWorkingSetSize / (1024.0 * 1024.0), 2)
        except Exception:
            pass
    else:
        try:
            import resource

            rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
            if sys.platform == "darwin":
                return round(rss / (1024.0 * 1024.0), 2)
            return round(rss / 1024.0, 2)
        except Exception:
            pass
    return 0.0


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def _bucket_trees(
    trees_gdf: gpd.GeoDataFrame | None,
    snapper: Any,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
) -> dict[tuple[int, int], list[InstanceRecord]]:
    by_tile: dict[tuple[int, int], list[InstanceRecord]] = {}
    if trees_gdf is None or trees_gdf.empty:
        return by_tile

    xs = trees_gdf["x"].to_numpy(dtype=np.float64)
    ys = trees_gdf["y"].to_numpy(dtype=np.float64)
    zs_ground = snapper.sample_snapped_dem(xs, ys)
    heights = trees_gdf["height_m"].to_numpy(dtype=np.float64)
    species = trees_gdf["species_class"].astype(str).tolist()
    seeds = trees_gdf["seed"].to_numpy(dtype=np.int64)

    for i in range(len(trees_gdf)):
        wx, _, wz = utm_to_local(float(xs[i]), float(ys[i]), origin_easting, origin_northing)
        tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
        cx = (tx + 0.5) * tile_size_m
        cz = (tz + 0.5) * tile_size_m
        seed_u32 = int(seeds[i]) & 0xFFFFFFFF
        yaw = ((seed_u32 % 6283) / 1000.0) % (2.0 * math.pi)
        scale = max(0.4, min(2.5, float(heights[i]) / 8.0))
        by_tile.setdefault((tx, tz), []).append(
            InstanceRecord(
                x=wx - cx,
                y=float(zs_ground[i]),
                z=wz - cz,
                yaw=yaw,
                scale=scale,
                type_id=TREE_TYPE_IDS.get(species[i], 5),
                seed16=seed_u32 & 0xFFFF,
            )
        )
    for recs in by_tile.values():
        recs.sort(key=lambda r: (round(r.x, 3), round(r.z, 3), r.type_id, r.seed16))
    return by_tile


def _bucket_lamps(
    lamps_gdf: gpd.GeoDataFrame | None,
    snapper: Any,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
) -> dict[tuple[int, int], list[InstanceRecord]]:
    by_tile: dict[tuple[int, int], list[InstanceRecord]] = {}
    if lamps_gdf is None or lamps_gdf.empty:
        return by_tile

    xs = lamps_gdf["x"].to_numpy(dtype=np.float64)
    ys = lamps_gdf["y"].to_numpy(dtype=np.float64)
    zs_ground = snapper.sample_snapped_dem(xs, ys)
    yaws = lamps_gdf["yaw_rad"].to_numpy(dtype=np.float64)
    heights = lamps_gdf["height_m"].to_numpy(dtype=np.float64)
    styles = lamps_gdf["style"].astype(str).tolist()
    seeds = lamps_gdf["seed"].to_numpy(dtype=np.int64)

    for i in range(len(lamps_gdf)):
        wx, _, wz = utm_to_local(float(xs[i]), float(ys[i]), origin_easting, origin_northing)
        tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
        cx = (tx + 0.5) * tile_size_m
        cz = (tz + 0.5) * tile_size_m
        seed_u32 = int(seeds[i]) & 0xFFFFFFFF
        scale = max(0.5, min(2.5, float(heights[i]) / 8.0))
        by_tile.setdefault((tx, tz), []).append(
            InstanceRecord(
                x=wx - cx,
                y=float(zs_ground[i]),
                z=wz - cz,
                yaw=float(yaws[i]) % (2.0 * math.pi),
                scale=scale,
                type_id=LAMP_TYPE_IDS.get(styles[i], 2),
                seed16=seed_u32 & 0xFFFF,
            )
        )
    for recs in by_tile.values():
        recs.sort(key=lambda r: (round(r.x, 3), round(r.z, 3), r.type_id, r.seed16))
    return by_tile


def _read_parquet_if_exists(path: Path) -> gpd.GeoDataFrame | None:
    if not path.is_file():
        return None
    return gpd.read_parquet(path)


def bake_world(
    *,
    city_path: Path,
    data_dir: Path,
    out_dir: Path,
    redact_path: Path | None = None,
    contracts_dir: Path | None = None,
    scope: str = "auto",
    cleanup_report_path: Path | None = None,
    apply_cleanup: bool = True,
) -> BakeSummary:
    """Bake processed geospatial layers in ``data_dir`` into 256 m tiles in ``out_dir``."""
    city_raw = yaml.safe_load(city_path.read_text(encoding="utf-8"))
    city = CityConfig.model_validate(city_raw)
    tile_size_m = float(city.tile_size_m)
    origin_e, origin_n = latlon_to_utm(city.origin.lat, city.origin.lon, crs=city.crs)

    terrain_path = data_dir / "terrain.tif"
    macro_path = data_dir / "macrocolor.tif"
    if not terrain_path.is_file():
        raise FileNotFoundError(f"Missing terrain.tif in {data_dir}")

    water_gdf = _read_parquet_if_exists(data_dir / "water.parquet")
    land_gdf = _read_parquet_if_exists(data_dir / "land.parquet")
    roads_gdf = _read_parquet_if_exists(data_dir / "roads.parquet")
    rail_gdf = _read_parquet_if_exists(data_dir / "rail.parquet")
    buildings_gdf = _read_parquet_if_exists(data_dir / "buildings.parquet")
    parts_gdf = _read_parquet_if_exists(data_dir / "building_parts.parquet")
    places_gdf = _read_parquet_if_exists(data_dir / "places.parquet")
    trees_gdf = _read_parquet_if_exists(data_dir / "trees.parquet")
    lamps_gdf = _read_parquet_if_exists(data_dir / "lamps.parquet")

    # Apply redact.yaml safely (idempotent if already redacted in M1)
    resolved_redact = redact_path or (city_path.parent / city.config_files.redact)
    if resolved_redact.is_file() and buildings_gdf is not None:
        zones = load_redact_zones(resolved_redact, target_crs=city.crs)
        if zones:
            empty_bp = (
                parts_gdf if parts_gdf is not None else gpd.GeoDataFrame(geometry=[], crs=city.crs)
            )
            empty_pl = (
                places_gdf
                if places_gdf is not None
                else gpd.GeoDataFrame(geometry=[], crs=city.crs)
            )
            buildings_gdf, parts_gdf, _ = apply_redactions(buildings_gdf, empty_bp, empty_pl, zones)

    # Apply deterministic bake-time cleanup before terrain snapping and tile bucketing
    cleanup_report: CleanupReport | None = None
    if apply_cleanup:
        areas_path = city_path.parent / city.config_files.areas
        cleanup_res = run_cleanup(
            buildings_gdf,
            parts_gdf,
            roads_gdf,
            trees_gdf,
            lamps_gdf,
            areas_yaml_path=areas_path if areas_path.is_file() else None,
            crs=city.crs,
        )
        buildings_gdf = cleanup_res.buildings
        parts_gdf = cleanup_res.parts
        trees_gdf = cleanup_res.trees
        lamps_gdf = cleanup_res.lamps
        cleanup_report = cleanup_res.report
        if cleanup_report_path is not None:
            write_cleanup_report(cleanup_report, cleanup_report_path)

    snapper = build_terrain_snapper(terrain_path, water_gdf, roads_gdf)

    roadgraph_path = data_dir / "roadgraph.json"
    roadgraph_data: dict[str, Any] | None = None
    if roadgraph_path.is_file():
        roadgraph_data = json.loads(roadgraph_path.read_text(encoding="utf-8"))

    # Bucket spatial items per tile
    buildings_by_tile = bucket_buildings_by_tile(
        buildings_gdf,
        parts_gdf,
        origin_easting=origin_e,
        origin_northing=origin_n,
        tile_size_m=tile_size_m,
    )
    trees_by_tile = _bucket_trees(trees_gdf, snapper, origin_e, origin_n, tile_size_m)
    lamps_by_tile = _bucket_lamps(lamps_gdf, snapper, origin_e, origin_n, tile_size_m)
    landmarks_path = data_dir / "landmarks.resolved.json"
    ground_classifier = build_ground_classifier(
        land_gdf,
        water_gdf,
        buildings_gdf=buildings_gdf,
        roads_gdf=roads_gdf,
        rail_gdf=rail_gdf,
        origin_easting=origin_e,
        origin_northing=origin_n,
        landmarks_path=landmarks_path if landmarks_path.is_file() else None,
    )
    props_by_tile, bake_warnings = extract_landmark_and_signal_props(
        landmarks_path if landmarks_path.is_file() else None,
        roadgraph_data,
        origin_easting=origin_e,
        origin_northing=origin_n,
        crs=city.crs,
        tile_size_m=tile_size_m,
        sample_ground_y=snapper.sample_point,
    )
    qn_lamps = extract_marine_drive_lamps(
        landmarks_path if landmarks_path.is_file() else None,
        origin_easting=origin_e,
        origin_northing=origin_n,
        tile_size_m=tile_size_m,
        sample_ground_y=snapper.sample_point,
    )
    for tkey, recs in qn_lamps.items():
        bucket = lamps_by_tile.setdefault(tkey, [])
        bucket.extend(recs)
        bucket.sort(key=lambda r: (round(r.x, 3), round(r.z, 3), r.type_id, r.seed16))
    for w in bake_warnings:
        logger.warning(w)

    rg_chunks = (
        slice_roadgraph_by_tile(roadgraph_data, tile_size_m=tile_size_m)
        if roadgraph_data is not None
        else {}
    )
    all_crossings = roadgraph_data.get("crossings", []) if roadgraph_data else []
    crossings_by_tile: dict[tuple[int, int], list[dict[str, Any]]] = {}
    for cx_rec in all_crossings:
        c_tx, c_tz = world_to_tile(float(cx_rec["x"]), float(cx_rec["z"]), tile_size_m=tile_size_m)
        crossings_by_tile.setdefault((c_tx, c_tz), []).append(cx_rec)

    profiles_by_tile: dict[tuple[int, int], list[Any]] = {}
    for prof in list(snapper.ground_profiles) + list(snapper.bridge_profiles):
        px, _, pz = utm_to_local(prof.stations_x, prof.stations_y, origin_e, origin_n)
        pad = max(prof.width_m, 4.0)
        p_min_tx, p_min_tz = world_to_tile(
            float(px.min()) - pad, float(pz.min()) - pad, tile_size_m
        )
        p_max_tx, p_max_tz = world_to_tile(
            float(px.max()) + pad, float(pz.max()) + pad, tile_size_m
        )
        for ptx in range(p_min_tx, p_max_tx + 1):
            for ptz in range(p_min_tz, p_max_tz + 1):
                profiles_by_tile.setdefault((ptx, ptz), []).append(prof)

    rail_by_tile: dict[tuple[int, int], gpd.GeoDataFrame] = {}
    if rail_gdf is not None and not rail_gdf.empty:
        rail_buckets: dict[tuple[int, int], list[int]] = {}
        for r_idx, geom in enumerate(rail_gdf.geometry):
            if geom is None or geom.is_empty:
                continue
            b = geom.bounds
            wx0, _, wz0 = utm_to_local(b[0], b[3], origin_e, origin_n)
            wx1, _, wz1 = utm_to_local(b[2], b[1], origin_e, origin_n)
            r_min_tx, r_min_tz = world_to_tile(
                min(wx0, wx1) - 4.0, min(wz0, wz1) - 4.0, tile_size_m
            )
            r_max_tx, r_max_tz = world_to_tile(
                max(wx0, wx1) + 4.0, max(wz0, wz1) + 4.0, tile_size_m
            )
            for rtx in range(r_min_tx, r_max_tx + 1):
                for rtz in range(r_min_tz, r_max_tz + 1):
                    rail_buckets.setdefault((rtx, rtz), []).append(r_idx)
        for tkey, idxs in rail_buckets.items():
            rail_by_tile[tkey] = rail_gdf.iloc[idxs]

    water_geoms = (
        [g for g in water_gdf.geometry if g is not None and not g.is_empty]
        if water_gdf is not None and not water_gdf.empty
        else []
    )
    sea_union = (
        shapely.unary_union(
            [
                g
                for g in water_gdf.loc[water_gdf["water_type"].isin(["sea", "harbour"]), "geometry"]
                if g is not None and not g.is_empty
            ]
        )
        if water_gdf is not None and not water_gdf.empty
        else None
    )

    # Determine tile grid bounds from terrain.tif intersected with active city bbox
    with rasterio.open(terrain_path) as t_src:
        tb = t_src.bounds
    target_bbox = city.smoke_bbox if scope == "smoke" else city.bbox
    c_sw = latlon_to_utm(target_bbox.south, target_bbox.west, crs=city.crs)
    c_ne = latlon_to_utm(target_bbox.north, target_bbox.east, crs=city.crs)
    utm_min_e = max(float(tb.left), float(c_sw[0]))
    utm_min_n = max(float(tb.bottom), float(c_sw[1]))
    utm_max_e = min(float(tb.right), float(c_ne[0]))
    utm_max_n = min(float(tb.top), float(c_ne[1]))
    if utm_min_e >= utm_max_e or utm_min_n >= utm_max_n:
        # Fallback to terrain.tif bounds (e.g. synthetic fixtures)
        utm_min_e, utm_min_n, utm_max_e, utm_max_n = (
            float(tb.left),
            float(tb.bottom),
            float(tb.right),
            float(tb.top),
        )

    lx_a, _, lz_a = utm_to_local(utm_min_e, utm_max_n, origin_e, origin_n)  # NW corner
    lx_b, _, lz_b = utm_to_local(utm_max_e, utm_min_n, origin_e, origin_n)  # SE corner
    min_tx = math.floor(min(lx_a, lx_b) / tile_size_m)
    max_tx = math.floor((max(lx_a, lx_b) - 1e-6) / tile_size_m)
    min_tz = math.floor(min(lz_a, lz_b) / tile_size_m)
    max_tz = math.floor((max(lz_a, lz_b) - 1e-6) / tile_size_m)

    # Clear previous tiles directory cleanly if present
    tiles_root = out_dir / "tiles"
    if tiles_root.exists():
        shutil.rmtree(tiles_root)
    out_dir.mkdir(parents=True, exist_ok=True)

    macro_src = rasterio.open(macro_path) if macro_path.is_file() else None
    tile_entries: list[TileEntry] = []
    manifest_hash_acc = hashlib.sha256()
    total_world_bytes = 0

    try:
        for tx in range(min_tx, max_tx + 1):
            for tz in range(min_tz, max_tz + 1):
                tile_dir = tiles_root / f"t_{tx}_{tz}"
                t_min_x = tx * tile_size_m
                t_max_x = (tx + 1) * tile_size_m
                t_min_z = tz * tile_size_m
                t_max_z = (tz + 1) * tile_size_m
                w_e, n_n = local_to_utm(t_min_x, t_min_z, origin_e, origin_n)
                e_e, s_n = local_to_utm(t_max_x, t_max_z, origin_e, origin_n)
                tile_box_utm = box(min(w_e, e_e), min(s_n, n_n), max(w_e, e_e), max(s_n, n_n))

                tile_buildings = buildings_by_tile.get((tx, tz), [])
                tile_trees = trees_by_tile.get((tx, tz), [])
                tile_lamps = lamps_by_tile.get((tx, tz), [])
                tile_props = list(props_by_tile.get((tx, tz), []))
                if tile_buildings:
                    tile_props.extend(
                        extract_roof_props_for_tile(
                            tx,
                            tz,
                            tile_buildings,
                            snapper,
                            origin_easting=origin_e,
                            origin_northing=origin_n,
                            tile_size_m=tile_size_m,
                        )
                    )
                tile_rg = rg_chunks.get((tx, tz))

                has_water = any(g.intersects(tile_box_utm) for g in water_geoms)
                sea_cov = 0.0
                if sea_union is not None and sea_union.intersects(tile_box_utm):
                    sea_cov = float(sea_union.intersection(tile_box_utm).area) / (
                        tile_size_m * tile_size_m
                    )

                tile_crossings = crossings_by_tile.get((tx, tz), [])
                tile_profiles = profiles_by_tile.get((tx, tz), [])
                tile_rail = rail_by_tile.get((tx, tz))

                has_any_overlay = bool(
                    tile_buildings
                    or tile_trees
                    or tile_lamps
                    or tile_props
                    or tile_rg
                    or tile_profiles
                    or tile_rail is not None
                )
                has_land = (sea_cov < 0.995) or has_any_overlay
                if not has_land and not has_water:
                    continue

                tile_seed_hash = hashlib.sha256(f"{city.id}:{tx}:{tz}".encode()).hexdigest()[:16]
                l0_files: list[TileFile] = []
                l1_files: list[TileFile] = []
                l2_files: list[TileFile] = []

                def _record_file(
                    target_list: list[TileFile],
                    kind: str,
                    fpath: Path,
                    triangles: int | None = None,
                ) -> None:
                    rel_path = fpath.relative_to(out_dir).as_posix()
                    b_cnt = fpath.stat().st_size
                    f_sha = _sha256_file(fpath)
                    manifest_hash_acc.update(f"{rel_path}:{f_sha}".encode())
                    target_list.append(
                        TileFile(
                            kind=kind,  # type: ignore[arg-type]
                            path=rel_path,
                            bytes=b_cnt,
                            sha256=f_sha,
                            triangles=triangles,
                        )
                    )

                # --- LOD0 ---
                if has_land:
                    t_l0_node = build_terrain_node(
                        tx,
                        tz,
                        snapper,
                        origin_easting=origin_e,
                        origin_northing=origin_n,
                        tile_size_m=tile_size_m,
                        lod="l0",
                        content_hash=tile_seed_hash,
                        ground_classifier=ground_classifier,
                    )
                    if t_l0_node is not None:
                        t_l0_path = tile_dir / "l0_terrain.glb"
                        _, t_l0_tris = write_glb(t_l0_path, [t_l0_node])
                        _record_file(l0_files, "terrain_glb", t_l0_path, t_l0_tris)

                    if macro_src is not None and t_l0_node is not None:
                        mc_path = tile_dir / "macrocolor.webp"
                        slice_macrocolor_webp(
                            tx,
                            tz,
                            macro_src,
                            origin_easting=origin_e,
                            origin_northing=origin_n,
                            tile_size_m=tile_size_m,
                            out_size_px=32,
                            out_path=mc_path,
                        )
                        _record_file(l0_files, "macrocolor_ktx2", mc_path, None)

                if tile_buildings:
                    b_l0_nodes = build_buildings_nodes(
                        tx,
                        tz,
                        tile_buildings,
                        snapper,
                        origin_easting=origin_e,
                        origin_northing=origin_n,
                        tile_size_m=tile_size_m,
                        lod="l0",
                        content_hash=tile_seed_hash,
                    )
                    if b_l0_nodes:
                        b_l0_path = tile_dir / "l0_buildings.glb"
                        _, b_l0_tris = write_glb(b_l0_path, b_l0_nodes)
                        _record_file(l0_files, "buildings_glb", b_l0_path, b_l0_tris)

                r_l0_nodes = build_roads_and_rail_nodes(
                    tx,
                    tz,
                    snapper,
                    tile_rail,
                    tile_crossings,
                    origin_easting=origin_e,
                    origin_northing=origin_n,
                    tile_size_m=tile_size_m,
                    lod="l0",
                    content_hash=tile_seed_hash,
                    tile_profiles=tile_profiles,
                )
                if r_l0_nodes:
                    r_l0_path = tile_dir / "l0_roads.glb"
                    _, r_l0_tris = write_glb(r_l0_path, r_l0_nodes)
                    _record_file(l0_files, "roads_glb", r_l0_path, r_l0_tris)

                if has_water:
                    w_node = build_water_node(
                        tx,
                        tz,
                        water_geoms,
                        origin_easting=origin_e,
                        origin_northing=origin_n,
                        tile_size_m=tile_size_m,
                        content_hash=tile_seed_hash,
                        ground_classifier=ground_classifier,
                    )
                    if w_node is not None:
                        w_path = tile_dir / "l0_water.glb"
                        _, w_tris = write_glb(w_path, [w_node])
                        _record_file(l0_files, "water_glb", w_path, w_tris)

                c_nodes = build_collider_nodes(
                    tx,
                    tz,
                    snapper,
                    tile_buildings,
                    has_land=has_land,
                    origin_easting=origin_e,
                    origin_northing=origin_n,
                    tile_size_m=tile_size_m,
                    content_hash=tile_seed_hash,
                )
                if c_nodes:
                    c_path = tile_dir / "l0_collider.glb"
                    _, c_tris = write_glb(c_path, c_nodes)
                    _record_file(l0_files, "collider_glb", c_path, c_tris)

                if tile_trees:
                    tr_path = tile_dir / "trees.bin"
                    write_bdin(tr_path, tile_trees)
                    _record_file(l0_files, "trees_bin", tr_path, None)

                if tile_lamps:
                    lm_path = tile_dir / "lamps.bin"
                    write_bdin(lm_path, tile_lamps)
                    _record_file(l0_files, "lamps_bin", lm_path, None)

                if tile_props:
                    pr_path = tile_dir / "props.bin"
                    write_bdin(pr_path, tile_props)
                    _record_file(l0_files, "props_bin", pr_path, None)

                if tile_rg is not None:
                    rg_path = tile_dir / "roadgraph.json"
                    write_roadgraph_chunk(rg_path, tile_rg, validate=False)
                    _record_file(l0_files, "roadgraph_json", rg_path, None)

                # --- LOD1 ---
                if has_land:
                    t_l1_node = build_terrain_node(
                        tx,
                        tz,
                        snapper,
                        origin_easting=origin_e,
                        origin_northing=origin_n,
                        tile_size_m=tile_size_m,
                        lod="l1",
                        content_hash=tile_seed_hash,
                        ground_classifier=ground_classifier,
                    )
                    if t_l1_node is not None:
                        t_l1_path = tile_dir / "l1_terrain.glb"
                        _, t_l1_tris = write_glb(t_l1_path, [t_l1_node])
                        _record_file(l1_files, "terrain_glb", t_l1_path, t_l1_tris)

                if tile_buildings:
                    b_l1_nodes = build_buildings_nodes(
                        tx,
                        tz,
                        tile_buildings,
                        snapper,
                        origin_easting=origin_e,
                        origin_northing=origin_n,
                        tile_size_m=tile_size_m,
                        lod="l1",
                        content_hash=tile_seed_hash,
                    )
                    if b_l1_nodes:
                        b_l1_path = tile_dir / "l1_buildings.glb"
                        _, b_l1_tris = write_glb(b_l1_path, b_l1_nodes)
                        _record_file(l1_files, "buildings_glb", b_l1_path, b_l1_tris)

                r_l1_nodes = build_roads_and_rail_nodes(
                    tx,
                    tz,
                    snapper,
                    None,
                    [],
                    origin_easting=origin_e,
                    origin_northing=origin_n,
                    tile_size_m=tile_size_m,
                    lod="l1",
                    content_hash=tile_seed_hash,
                    tile_profiles=tile_profiles,
                )
                if r_l1_nodes:
                    r_l1_path = tile_dir / "l1_roads.glb"
                    _, r_l1_tris = write_glb(r_l1_path, r_l1_nodes)
                    _record_file(l1_files, "roads_glb", r_l1_path, r_l1_tris)

                # --- LOD2 ---
                if tile_buildings:
                    b_l2_nodes = build_buildings_nodes(
                        tx,
                        tz,
                        tile_buildings,
                        snapper,
                        origin_easting=origin_e,
                        origin_northing=origin_n,
                        tile_size_m=tile_size_m,
                        lod="l2",
                        content_hash=tile_seed_hash,
                    )
                    if b_l2_nodes:
                        b_l2_path = tile_dir / "l2_buildings.glb"
                        _, b_l2_tris = write_glb(b_l2_path, b_l2_nodes)
                        _record_file(l2_files, "buildings_glb", b_l2_path, b_l2_tris)

                if not l0_files:
                    continue

                l0_total = sum(f.bytes for f in l0_files)
                l1_total = sum(f.bytes for f in l1_files)
                l2_total = sum(f.bytes for f in l2_files)
                total_world_bytes += l0_total + l1_total + l2_total

                tile_entries.append(
                    TileEntry(
                        tx=tx,
                        tz=tz,
                        bounds_local=TileLocalBounds(
                            min_x=t_min_x, max_x=t_max_x, min_z=t_min_z, max_z=t_max_z
                        ),
                        has_land=has_land,
                        has_water=has_water,
                        lods=TileLods(
                            l0=TileLodPayload(files=l0_files, total_bytes=l0_total),
                            l1=TileLodPayload(files=l1_files, total_bytes=l1_total)
                            if l1_files
                            else None,
                            l2=TileLodPayload(files=l2_files, total_bytes=l2_total)
                            if l2_files
                            else None,
                        ),
                    )
                )
    finally:
        if macro_src is not None:
            macro_src.close()

    if not tile_entries:
        raise RuntimeError(f"No tiles produced for {data_dir}")

    actual_min_tx = min(t.tx for t in tile_entries)
    actual_max_tx = max(t.tx for t in tile_entries)
    actual_min_tz = min(t.tz for t in tile_entries)
    actual_max_tz = max(t.tz for t in tile_entries)

    manifest = TileManifest(
        version=1,
        city_id=city.id,
        crs=city.crs,
        origin=TileOrigin(
            lat=city.origin.lat,
            lon=city.origin.lon,
            utm_easting=round(origin_e, 3),
            utm_northing=round(origin_n, 3),
        ),
        tile_size_m=tile_size_m,
        traffic_side=city.traffic_side,
        content_hash=manifest_hash_acc.hexdigest()[:16],
        lod_thresholds=LodThresholds(
            lod0_max_m=400.0,
            lod1_max_m=1200.0,
            lod2_max_m=float(city.quality_presets.ultra.draw_distance_m),
            hysteresis_m=40.0,
        ),
        bounds=TileBoundsIndex(
            min_tx=actual_min_tx,
            max_tx=actual_max_tx,
            min_tz=actual_min_tz,
            max_tz=actual_max_tz,
        ),
        tiles=tile_entries,
    )

    manifest_dict = manifest.model_dump(exclude_none=True)
    if contracts_dir is None:
        candidate = Path(__file__).resolve().parents[4] / "contracts"
        if candidate.is_dir():
            contracts_dir = candidate
    if contracts_dir is not None and (contracts_dir / "tile-manifest.schema.json").is_file():
        schema = json.loads(
            (contracts_dir / "tile-manifest.schema.json").read_text(encoding="utf-8")
        )
        Draft202012Validator(schema, format_checker=FormatChecker()).validate(manifest_dict)

    manifest_path = out_dir / "manifest.json"
    tmp_manifest = manifest_path.with_suffix(".json.part")
    tmp_manifest.write_text(
        json.dumps(manifest_dict, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    os.replace(tmp_manifest, manifest_path)

    return BakeSummary(
        out_dir=out_dir,
        tile_count=len(tile_entries),
        total_bytes=total_world_bytes,
        max_snap_residual_m=snapper.max_snap_residual_m,
        raw_dem_min_m=round(snapper.raw_min_m, 3),
        raw_dem_max_m=round(snapper.raw_max_m, 3),
        clamped_dem_min_m=round(snapper.clamped_min_m, 3),
        clamped_dem_max_m=round(snapper.clamped_max_m, 3),
        warnings=bake_warnings,
        peak_ram_mb=get_peak_rss_mb(),
        manifest_path=manifest_path,
        max_corridor_clearance_residual_m=snapper.max_corridor_clearance_residual_m,
        cleanup_report=cleanup_report,
    )
