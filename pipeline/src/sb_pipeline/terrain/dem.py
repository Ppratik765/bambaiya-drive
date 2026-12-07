"""Copernicus GLO-30 DEM acquisition, mosaicking, reprojection, and 10 m export."""

from __future__ import annotations

import argparse
import math
from pathlib import Path

import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject

from sb_pipeline.contracts import BBox, CityConfig
from sb_pipeline.terrain.config import (
    DEFAULT_MARGIN_M,
    bbox_to_utm_bounds,
    download_cached,
    find_repo_root,
    http_session,
    load_city_config,
    snap_grid_bounds,
    utm_bounds_to_wgs84,
)

COPERNICUS_DEM_BASE_URL = "https://copernicus-dem-30m.s3.amazonaws.com"
DEM_NODATA = -9999.0


def copernicus_tile_names(bbox: BBox) -> list[str]:
    """Return sorted Copernicus GLO-30 1x1 deg tile names intersecting ``bbox``."""
    lat_min = math.floor(bbox.south)
    lat_max = math.floor(bbox.north - 1e-12) if bbox.north > lat_min else lat_min
    lon_min = math.floor(bbox.west)
    lon_max = math.floor(bbox.east - 1e-12) if bbox.east > lon_min else lon_min

    tiles: list[str] = []
    for lat in range(lat_min, lat_max + 1):
        ns = f"N{lat:02d}" if lat >= 0 else f"S{abs(lat):02d}"
        for lon in range(lon_min, lon_max + 1):
            ew = f"E{lon:03d}" if lon >= 0 else f"W{abs(lon):03d}"
            tiles.append(f"Copernicus_DSM_COG_10_{ns}_00_{ew}_00_DEM")
    return sorted(tiles)


def fetch_copernicus_tiles(bbox: BBox, raw_dir: Path) -> list[Path]:
    """Download and cache Copernicus GLO-30 GeoTIFFs covering ``bbox``."""
    tiles = copernicus_tile_names(bbox)
    dem_dir = raw_dir / "dem"
    paths: list[Path] = []
    with http_session() as sess:
        for tile in tiles:
            url = f"{COPERNICUS_DEM_BASE_URL}/{tile}/{tile}.tif"
            dest = dem_dir / f"{tile}.tif"
            paths.append(download_cached(url, dest, session=sess))
    return paths


def build_dem(
    city: CityConfig,
    out_dir: Path,
    raw_dir: Path,
    *,
    smoke: bool = False,
    margin_m: float = DEFAULT_MARGIN_M,
    resolution_m: float = 10.0,
    source_rasters: list[Path] | None = None,
) -> Path:
    """Mosaic Copernicus GLO-30 DEM tiles, reproject to city CRS at 10 m, and write terrain.tif."""
    target_bbox = city.smoke_bbox if smoke else city.bbox
    utm_bounds = bbox_to_utm_bounds(target_bbox, margin_m=margin_m, crs=city.crs)
    min_x, min_y, max_x, max_y, width, height = snap_grid_bounds(utm_bounds, resolution_m)
    dst_transform = from_origin(min_x, max_y, resolution_m, resolution_m)

    if source_rasters is None:
        wgs84_expanded = utm_bounds_to_wgs84((min_x, min_y, max_x, max_y), crs=city.crs)
        source_rasters = fetch_copernicus_tiles(wgs84_expanded, raw_dir)

    if not source_rasters:
        raise ValueError("No source DEM rasters found for target bounding box")

    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "terrain.tif"

    dst_acc = np.full((height, width), np.nan, dtype=np.float32)

    for src_path in source_rasters:
        with rasterio.open(src_path) as src:
            # Reproject directly from source tile window overlapping target bounds.
            tile_buf = np.full((height, width), np.nan, dtype=np.float32)
            reproject(
                source=rasterio.band(src, 1),
                destination=tile_buf,
                src_transform=src.transform,
                src_crs=src.crs,
                src_nodata=src.nodata,
                dst_transform=dst_transform,
                dst_crs=city.crs,
                dst_nodata=np.nan,
                resampling=Resampling.bilinear,
                num_threads=2,
            )
            valid = np.isfinite(tile_buf)
            fill_mask = valid & ~np.isfinite(dst_acc)
            dst_acc[fill_mask] = tile_buf[fill_mask]

    # Clamp non-finite pixels to DEM_NODATA cleanly.
    out_arr = np.where(np.isfinite(dst_acc), dst_acc, np.float32(DEM_NODATA)).astype(np.float32)

    profile = {
        "driver": "GTiff",
        "height": height,
        "width": width,
        "count": 1,
        "dtype": "float32",
        "crs": city.crs,
        "transform": dst_transform,
        "nodata": DEM_NODATA,
        "tiled": True,
        "blockxsize": 256,
        "blockysize": 256,
        "compress": "deflate",
        "predictor": 3,
    }
    tmp_path = out_path.with_suffix(".tif.part")
    try:
        with rasterio.open(tmp_path, "w", **profile) as dst:
            dst.write(out_arr, 1)
        tmp_path.replace(out_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)

    return out_path


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for DEM extraction."""
    repo_root = find_repo_root()
    parser = argparse.ArgumentParser(description="Build 10 m terrain.tif from Copernicus GLO-30")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--raw-dir", type=Path, default=repo_root / "data" / "raw")
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--margin-m", type=float, default=DEFAULT_MARGIN_M)
    args = parser.parse_args(argv)

    city = load_city_config(args.city)
    out_dir = args.out_dir or (repo_root / "data" / "processed" / ("smoke" if args.smoke else ""))
    out_path = build_dem(
        city,
        out_dir=out_dir,
        raw_dir=args.raw_dir,
        smoke=args.smoke,
        margin_m=args.margin_m,
    )
    with rasterio.open(out_path) as src:
        arr = src.read(1, masked=True)
        print(
            f"DEM written: {out_path} ({src.width}x{src.height}, crs={src.crs}, "
            f"min={float(arr.min()):.2f} m, max={float(arr.max()):.2f} m)"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
