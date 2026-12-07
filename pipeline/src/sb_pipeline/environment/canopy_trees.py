"""Meta/WRI canopy height raster (canopy.tif) and tree point extraction (trees.parquet)."""

from __future__ import annotations

import argparse
import math
from pathlib import Path
from typing import Any

import duckdb
import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio
import shapely
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from shapely.geometry import Point, box
from shapely.geometry.base import BaseGeometry
from shapely.ops import transform as shp_transform

from sb_pipeline.contracts import BBox, CityConfig, TreeRecord, TreeSpeciesClass
from sb_pipeline.environment.osm_extract import (
    OsmTreePoint,
    ensure_osm_pbf_clip,
    extract_osm_environment,
)
from sb_pipeline.environment.water_land import OVERTURE_RELEASE, OVERTURE_S3_BUCKET
from sb_pipeline.terrain.cog_range import fetch_cog_crop
from sb_pipeline.terrain.config import (
    DEFAULT_MARGIN_M,
    bbox_to_utm_bounds,
    find_repo_root,
    http_session,
    load_areas_config,
    load_city_config,
    setup_duckdb_s3,
    snap_grid_bounds,
    stable_seed,
    utm_bounds_to_wgs84,
)

META_CANOPY_BASE_URL = (
    "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm"
)
CANOPY_NODATA = 255
DEFAULT_CANOPY_RES_M = 2.0
MIN_CANOPY_HEIGHT_M = 3.0


def _lonlat_to_tile(lat_deg: float, lon_deg: float, zoom: int) -> tuple[int, int]:
    lat_rad = math.radians(max(-85.05112878, min(85.05112878, lat_deg)))
    n = 2.0**zoom
    xtile = int((lon_deg + 180.0) / 360.0 * n)
    ytile = int((1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n)
    return xtile, ytile


def _tile_to_quadkey(x: int, y: int, zoom: int) -> str:
    qk: list[str] = []
    for i in range(zoom, 0, -1):
        digit = 0
        mask = 1 << (i - 1)
        if x & mask:
            digit += 1
        if y & mask:
            digit += 2
        qk.append(str(digit))
    return "".join(qk)


def canopy_quadkeys_for_bbox(bbox: BBox, zoom: int = 9) -> list[str]:
    """Return sorted Bing quadkeys at ``zoom`` intersecting ``bbox``."""
    x0, y1 = _lonlat_to_tile(bbox.south, bbox.west, zoom)
    x1, y0 = _lonlat_to_tile(bbox.north, bbox.east, zoom)
    qks = {
        _tile_to_quadkey(tx, ty, zoom)
        for tx in range(min(x0, x1), max(x0, x1) + 1)
        for ty in range(min(y0, y1), max(y0, y1) + 1)
    }
    return sorted(qks)


def fetch_canopy_crops(bbox: BBox, raw_dir: Path, mode: str) -> list[Path]:
    """Download cropped Meta/WRI canopy height COGs covering ``bbox``."""
    qks = canopy_quadkeys_for_bbox(bbox, zoom=9)
    canopy_dir = raw_dir / "canopy"
    paths: list[Path] = []
    with http_session() as sess:
        for qk in qks:
            url = f"{META_CANOPY_BASE_URL}/{qk}.tif"
            dest = canopy_dir / f"{qk}_{mode}.tif"
            paths.append(
                fetch_cog_crop(
                    url,
                    bbox,
                    dest=dest,
                    crs_epsg=3857,
                    session=sess,
                    pad_pixels=16,
                )
            )
    return paths


def fetch_overture_building_footprints(
    bbox: BBox,
    cache_path: Path,
    release: str = OVERTURE_RELEASE,
) -> pd.DataFrame:
    """Fetch Overture buildings/building geometries directly via DuckDB and cache locally."""
    if cache_path.exists() and cache_path.stat().st_size > 0:
        return pd.read_parquet(cache_path)

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    s3_glob = f"{OVERTURE_S3_BUCKET}/{release}/theme=buildings/type=building/*"
    con = duckdb.connect()
    try:
        setup_duckdb_s3(con, memory_limit="2GB")
        query = f"""
        SELECT
            id,
            ST_AsWKB(geometry) AS wkb
        FROM read_parquet('{s3_glob}', hive_partitioning=1)
        WHERE bbox.xmin <= ?
          AND bbox.xmax >= ?
          AND bbox.ymin <= ?
          AND bbox.ymax >= ?
        """
        df = con.execute(query, [bbox.east, bbox.west, bbox.north, bbox.south]).df()
    finally:
        con.close()

    tmp_path = cache_path.with_suffix(".parquet.part")
    try:
        df.to_parquet(tmp_path, index=False)
        tmp_path.replace(cache_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
    return df


def _local_max_5x5_mask(arr: np.ndarray) -> np.ndarray:
    """Return boolean mask of strict/plateau 5x5 local maxima without scipy."""
    padded = np.pad(arr, 2, mode="edge")
    h, w = arr.shape
    max_nb = np.zeros_like(arr)
    for dy in range(5):
        for dx in range(5):
            view = padded[dy : dy + h, dx : dx + w]
            max_nb = np.maximum(max_nb, view)
    return arr >= max_nb


def _assign_species(
    x: float,
    y: float,
    height_m: float,
    seed: int,
    *,
    coastal_zone: BaseGeometry | None,
    wetland_zone: BaseGeometry | None,
    marine_drive_zone: BaseGeometry | None,
) -> TreeSpeciesClass:
    pt = Point(x, y)
    if wetland_zone is not None and wetland_zone.contains(pt):
        return "mangrove"
    bucket = seed % 100
    if marine_drive_zone is not None and marine_drive_zone.contains(pt):
        if bucket < 85:
            return "palm"
        return "rain_tree" if bucket < 93 else "gulmohar"
    if coastal_zone is not None and coastal_zone.contains(pt):
        if bucket < 75:
            return "palm"
        return "rain_tree" if bucket < 90 else "gulmohar"
    if height_m >= 16.0:
        if bucket < 50:
            return "rain_tree"
        if bucket < 80:
            return "banyan"
        return "generic_broadleaf"
    if bucket < 35:
        return "rain_tree"
    if bucket < 60:
        return "gulmohar"
    if bucket < 75:
        return "banyan"
    if bucket < 85:
        return "palm"
    return "generic_broadleaf"


def _build_canopy_raster(
    city: CityConfig,
    canopy_sources: list[Path],
    out_path: Path,
    bounds_utm: tuple[float, float, float, float],
    resolution_m: float,
) -> tuple[Path, Any, int, int]:
    min_x, min_y, max_x, max_y, width, height = snap_grid_bounds(bounds_utm, resolution_m)
    dst_transform = from_origin(min_x, max_y, resolution_m, resolution_m)
    acc = np.zeros((height, width), dtype=np.float32)

    for src_path in canopy_sources:
        with rasterio.open(src_path) as src:
            buf = np.full((height, width), np.nan, dtype=np.float32)
            reproject(
                source=rasterio.band(src, 1),
                destination=buf,
                src_transform=src.transform,
                src_crs=src.crs,
                src_nodata=src.nodata,
                dst_transform=dst_transform,
                dst_crs=city.crs,
                dst_nodata=np.nan,
                resampling=Resampling.bilinear,
                num_threads=2,
            )
            acc = np.maximum(acc, np.nan_to_num(buf, nan=0.0))

    out_u8 = np.clip(np.rint(acc), 0, 250).astype(np.uint8)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    profile = {
        "driver": "GTiff",
        "height": height,
        "width": width,
        "count": 1,
        "dtype": "uint8",
        "crs": city.crs,
        "transform": dst_transform,
        "nodata": CANOPY_NODATA,
        "tiled": True,
        "blockxsize": 256,
        "blockysize": 256,
        "compress": "deflate",
    }
    tmp = out_path.with_suffix(".tif.part")
    try:
        with rasterio.open(tmp, "w", **profile) as dst:
            dst.write(out_u8, 1)
        tmp.replace(out_path)
    finally:
        if tmp.exists():
            tmp.unlink(missing_ok=True)

    return out_path, dst_transform, width, height


def build_canopy_and_trees(
    city: CityConfig,
    city_path: Path,
    out_dir: Path,
    raw_dir: Path,
    *,
    smoke: bool = False,
    margin_m: float = DEFAULT_MARGIN_M,
    resolution_m: float = DEFAULT_CANOPY_RES_M,
    min_height_m: float = MIN_CANOPY_HEIGHT_M,
    min_spacing_m: float = 6.0,
    canopy_sources: list[Path] | None = None,
    buildings_df: pd.DataFrame | None = None,
    osm_trees: list[OsmTreePoint] | None = None,
    osm_pbf_path: Path | None = None,
) -> tuple[Path, Path]:
    """Generate ``canopy.tif`` and ``trees.parquet`` in ``city.crs``."""
    mode = "smoke" if smoke else "full"
    target_bbox = city.smoke_bbox if smoke else city.bbox
    utm_bounds = bbox_to_utm_bounds(target_bbox, margin_m=margin_m, crs=city.crs)
    wgs84_expanded = utm_bounds_to_wgs84(utm_bounds, crs=city.crs)
    to_utm = Transformer.from_crs("EPSG:4326", city.crs, always_xy=True)

    if canopy_sources is None:
        canopy_sources = fetch_canopy_crops(wgs84_expanded, raw_dir, mode=mode)
    if buildings_df is None:
        buildings_df = fetch_overture_building_footprints(
            wgs84_expanded,
            raw_dir / "overture" / f"buildings_{mode}.parquet",
        )
    if osm_trees is None:
        if osm_pbf_path is None:
            osm_pbf_path = ensure_osm_pbf_clip(wgs84_expanded, raw_dir, f"mumbai-{mode}")
        _, _, osm_trees = extract_osm_environment(osm_pbf_path, wgs84_expanded)

    out_dir.mkdir(parents=True, exist_ok=True)
    canopy_path, dst_transform, width, height = _build_canopy_raster(
        city,
        canopy_sources,
        out_dir / "canopy.tif",
        utm_bounds,
        resolution_m,
    )

    # Project building footprints (buffered by 1 m) and rasterize exclusion mask.
    excl_shapes: list[tuple[BaseGeometry, int]] = []
    for wkb_bytes in buildings_df["wkb"]:
        geom_wgs = shapely.from_wkb(bytes(wkb_bytes))
        geom_utm = shp_transform(to_utm.transform, geom_wgs)
        if not geom_utm.is_empty:
            excl_shapes.append((geom_utm.buffer(1.0), 1))

    water_path = out_dir / "water.parquet"
    water_gdf = gpd.read_parquet(water_path) if water_path.exists() else gpd.GeoDataFrame()
    water_geoms_list: list[BaseGeometry] = []
    if not water_gdf.empty:
        for geom in water_gdf.geometry:
            if geom is not None and not geom.is_empty:
                excl_shapes.append((geom, 1))
                water_geoms_list.append(geom)
    water_union = shapely.unary_union(water_geoms_list) if water_geoms_list else None

    if excl_shapes:
        excl_mask = rasterize(
            excl_shapes,
            out_shape=(height, width),
            transform=dst_transform,
            fill=0,
            dtype=np.uint8,
        ).astype(bool)
    else:
        excl_mask = np.zeros((height, width), dtype=bool)

    # Build coastal / Marine Drive / wetland zones for deterministic species class.
    areas = load_areas_config(city_path, city)
    marine_polys: list[BaseGeometry] = []
    for area in areas:
        if area.get("id") == "marine-drive" and area.get("polygon_wgs84"):
            poly = shp_transform(to_utm.transform, shapely.Polygon(area["polygon_wgs84"]))
            marine_polys.append(poly)
    marine_drive_zone = shapely.unary_union(marine_polys) if marine_polys else None

    coastal_parts: list[BaseGeometry] = []
    if not water_gdf.empty:
        sea_rows = water_gdf[water_gdf["water_type"].isin(["sea", "harbour"])]
        for geom in sea_rows.geometry:
            if geom is not None and not geom.is_empty:
                coastal_parts.append(geom.buffer(120.0))

    land_path = out_dir / "land.parquet"
    land_gdf = gpd.read_parquet(land_path) if land_path.exists() else gpd.GeoDataFrame()
    wetland_parts: list[BaseGeometry] = []
    if not land_gdf.empty:
        for row in land_gdf.itertuples(index=False):
            if getattr(row, "land_class", None) == "beach":
                coastal_parts.append(row.geometry.buffer(60.0))
            elif getattr(row, "land_class", None) == "wetland":
                wetland_parts.append(row.geometry)

    coastal_zone = shapely.unary_union(coastal_parts) if coastal_parts else None
    wetland_zone = shapely.unary_union(wetland_parts) if wetland_parts else None

    # Spatial hash grid for deterministic minimum spacing enforcement.
    cell_m = max(min_spacing_m, 1.0)
    occupied: dict[tuple[int, int], list[tuple[float, float]]] = {}

    def _is_occupied(x: float, y: float, min_dist: float) -> bool:
        gx, gy = math.floor(x / cell_m), math.floor(y / cell_m)
        min_d2 = min_dist * min_dist
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for ox, oy in occupied.get((gx + dx, gy + dy), ()):
                    if (x - ox) ** 2 + (y - oy) ** 2 < min_d2:
                        return True
        return False

    def _mark_occupied(x: float, y: float) -> None:
        gx, gy = math.floor(x / cell_m), math.floor(y / cell_m)
        occupied.setdefault((gx, gy), []).append((x, y))

    tree_rows: list[dict[str, Any]] = []
    tree_geoms: list[Point] = []

    with rasterio.open(canopy_path) as canopy_src:
        canopy_arr = canopy_src.read(1)

    clip_box = box(*utm_bounds)

    # 1. Merge OSM natural=tree points first (authoritative locations).
    for ot in osm_trees:
        x, y = to_utm.transform(ot.lon, ot.lat)
        pt = Point(x, y)
        if not clip_box.contains(pt):
            continue
        if water_union is not None and water_union.contains(pt):
            continue
        col, row = ~dst_transform @ (x, y)
        ri, ci = int(math.floor(row)), int(math.floor(col))
        canopy_h = (
            float(canopy_arr[ri, ci])
            if 0 <= ri < height and 0 <= ci < width and canopy_arr[ri, ci] != CANOPY_NODATA
            else 0.0
        )
        tid = f"tree-osm-{ot.osm_id}"
        seed = stable_seed(tid)
        if ot.height_m is not None:
            h_m = ot.height_m
        elif canopy_h >= min_height_m:
            h_m = canopy_h
        else:
            h_m = round(6.0 + (seed % 60) * 0.1, 2)
        crown_r = round(min(9.0, max(1.5, 0.28 * h_m)), 2)
        species = _assign_species(
            x,
            y,
            h_m,
            seed,
            coastal_zone=coastal_zone,
            wetland_zone=wetland_zone,
            marine_drive_zone=marine_drive_zone,
        )
        rec = TreeRecord(
            id=tid,
            x=round(float(x), 3),
            y=round(float(y), 3),
            height_m=round(float(h_m), 2),
            crown_radius_m=crown_r,
            species_class=species,
            source="osm",
            seed=seed,
        )
        tree_rows.append(rec.model_dump())
        tree_geoms.append(Point(rec.x, rec.y))
        _mark_occupied(rec.x, rec.y)

    # 2. Sample canopy peaks > min_height_m outside building & water masks in chunks.
    chunk_sz = 1024
    halo = 2
    candidates: list[tuple[float, int, int]] = []
    for r0 in range(0, height, chunk_sz):
        r1 = min(height, r0 + chunk_sz)
        pr0, pr1 = max(0, r0 - halo), min(height, r1 + halo)
        for c0 in range(0, width, chunk_sz):
            c1 = min(width, c0 + chunk_sz)
            pc0, pc1 = max(0, c0 - halo), min(width, c1 + halo)

            sub = canopy_arr[pr0:pr1, pc0:pc1].astype(np.float32)
            sub_excl = excl_mask[pr0:pr1, pc0:pc1]
            sub = np.where((sub == CANOPY_NODATA) | sub_excl, 0.0, sub)
            peaks = _local_max_5x5_mask(sub) & (sub > min_height_m)

            # Restrict to inner non-halo region
            ir0, ir1 = r0 - pr0, (r1 - r0) + (r0 - pr0)
            ic0, ic1 = c0 - pc0, (c1 - c0) + (c0 - pc0)
            inner_peaks = peaks[ir0:ir1, ic0:ic1]
            ys_idx, xs_idx = np.nonzero(inner_peaks)
            for ry, cx in zip(ys_idx.tolist(), xs_idx.tolist(), strict=True):
                gr = r0 + ry
                gc = c0 + cx
                candidates.append((float(canopy_arr[gr, gc]), gr, gc))

    # Deterministic priority order: tallest canopy peaks first, then row/col.
    candidates.sort(key=lambda item: (-item[0], item[1], item[2]))

    for h_val, gr, gc in candidates:
        x, y = dst_transform @ (gc + 0.5, gr + 0.5)
        if _is_occupied(x, y, min_spacing_m):
            continue
        _mark_occupied(x, y)
        tid = f"tree-canopy-{int(round(x))}-{int(round(y))}"
        seed = stable_seed(tid)
        # Deterministic sub-metre jitter up to +/-0.35 * res_m inside cell
        jx = ((seed & 0xFF) / 255.0 - 0.5) * 0.7 * resolution_m
        jy = (((seed >> 8) & 0xFF) / 255.0 - 0.5) * 0.7 * resolution_m
        px = round(float(x + jx), 3)
        py = round(float(y + jy), 3)
        h_m = round(float(h_val), 2)
        crown_r = round(min(9.0, max(1.5, 0.28 * h_m)), 2)
        species = _assign_species(
            px,
            py,
            h_m,
            seed,
            coastal_zone=coastal_zone,
            wetland_zone=wetland_zone,
            marine_drive_zone=marine_drive_zone,
        )
        rec = TreeRecord(
            id=tid,
            x=px,
            y=py,
            height_m=h_m,
            crown_radius_m=crown_r,
            species_class=species,
            source="canopy_raster",
            seed=seed,
        )
        tree_rows.append(rec.model_dump())
        tree_geoms.append(Point(rec.x, rec.y))

    cols = ["id", "x", "y", "height_m", "crown_radius_m", "species_class", "source", "seed"]
    if tree_rows:
        trees_gdf = gpd.GeoDataFrame(tree_rows, geometry=tree_geoms, crs=city.crs)
        trees_gdf = trees_gdf.sort_values("id", kind="mergesort").reset_index(drop=True)
    else:
        trees_gdf = gpd.GeoDataFrame(
            {c: pd.Series(dtype="object") for c in cols},
            geometry=gpd.GeoSeries([], crs=city.crs),
            crs=city.crs,
        )

    trees_out = out_dir / "trees.parquet"
    trees_gdf.to_parquet(trees_out, index=False, compression="zstd")
    return canopy_path, trees_out


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for canopy raster and tree points."""
    repo_root = find_repo_root()
    parser = argparse.ArgumentParser(description="Build canopy.tif and trees.parquet")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--raw-dir", type=Path, default=repo_root / "data" / "raw")
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--margin-m", type=float, default=DEFAULT_MARGIN_M)
    args = parser.parse_args(argv)

    city = load_city_config(args.city)
    out_dir = args.out_dir or (repo_root / "data" / "processed" / ("smoke" if args.smoke else ""))
    canopy_path, trees_out = build_canopy_and_trees(
        city,
        city_path=args.city,
        out_dir=out_dir,
        raw_dir=args.raw_dir,
        smoke=args.smoke,
        margin_m=args.margin_m,
    )
    gdf = gpd.read_parquet(trees_out)
    print(f"Canopy written: {canopy_path}")
    print(f"Trees written: {trees_out} ({len(gdf)} rows)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
