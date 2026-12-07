"""Sentinel-2 L2A dry-season median RGB8 composite (macrocolor.tif)."""

from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import planetary_computer
import rasterio
import shapely
from pystac_client import Client
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject

from sb_pipeline.contracts import BBox, CityConfig
from sb_pipeline.terrain.cog_range import fetch_cog_crop
from sb_pipeline.terrain.config import (
    DEFAULT_MARGIN_M,
    bbox_to_utm_bounds,
    find_repo_root,
    http_session,
    load_city_config,
    snap_grid_bounds,
    utm_bounds_to_wgs84,
)

PLANETARY_COMPUTER_STAC = "https://planetarycomputer.microsoft.com/api/stac/v1"
DEFAULT_S2_DATETIME = "2025-01-01/2025-03-31"
# Sentinel-2 SCL classes to mask out: 0=nodata, 1=saturated, 3=cloud_shadow,
# 8=cloud_med, 9=cloud_high, 10=thin_cirrus, 11=snow_ice.
MASKED_SCL_CLASSES = (0, 1, 3, 8, 9, 10, 11)


@dataclass(frozen=True, slots=True)
class SentinelSceneInputs:
    """Local cropped band paths and radiometric metadata for one Sentinel-2 L2A scene."""

    scene_id: str
    b04_path: Path
    b03_path: Path
    b02_path: Path
    scl_path: Path
    boa_offset: float = -1000.0


def _infer_boa_offset(item_props: dict[str, Any]) -> float:
    baseline = str(item_props.get("s2:processing_baseline", "04.00"))
    try:
        return -1000.0 if float(baseline) >= 4.0 else 0.0
    except ValueError:
        return -1000.0


def fetch_sentinel2_scenes(
    bbox_wgs84: BBox,
    raw_dir: Path,
    *,
    mode: str,
    datetime_range: str = DEFAULT_S2_DATETIME,
    max_scenes: int = 4,
    max_cloud_cover: float = 15.0,
) -> tuple[list[SentinelSceneInputs], list[dict[str, Any]]]:
    """Search Planetary Computer STAC for dry-season Sentinel-2 L2A scenes and crop bands."""
    s2_dir = raw_dir / "sentinel2"
    manifest_path = s2_dir / f"scenes_{mode}.json"

    if manifest_path.exists() and manifest_path.stat().st_size > 0:
        cached = json.loads(manifest_path.read_text(encoding="utf-8"))
        scenes: list[SentinelSceneInputs] = []
        all_present = True
        for meta in cached:
            sc_dir = s2_dir / meta["id"]
            paths = [sc_dir / f"{b}_{mode}.tif" for b in ("B04", "B03", "B02", "SCL")]
            if not all(p.exists() and p.stat().st_size > 0 for p in paths):
                all_present = False
                break
            scenes.append(
                SentinelSceneInputs(
                    scene_id=meta["id"],
                    b04_path=paths[0],
                    b03_path=paths[1],
                    b02_path=paths[2],
                    scl_path=paths[3],
                    boa_offset=float(meta.get("boa_offset", -1000.0)),
                )
            )
        if all_present and scenes:
            return scenes, cached

    client = Client.open(PLANETARY_COMPUTER_STAC, modifier=planetary_computer.sign_inplace)
    search = client.search(
        collections=["sentinel-2-l2a"],
        bbox=[bbox_wgs84.west, bbox_wgs84.south, bbox_wgs84.east, bbox_wgs84.north],
        datetime=datetime_range,
        query={"eo:cloud_cover": {"lt": max_cloud_cover}},
        max_items=30,
    )
    items = list(search.items())
    if not items:
        raise RuntimeError(f"No Sentinel-2 L2A scenes found for {bbox_wgs84} in {datetime_range}")

    target_box = shapely.geometry.box(
        bbox_wgs84.west, bbox_wgs84.south, bbox_wgs84.east, bbox_wgs84.north
    )

    def _sort_key(it: Any) -> tuple[int, float, str]:
        geom = shapely.geometry.shape(it.geometry)
        covers = 0 if geom.contains(target_box) else 1
        cloud = float(it.properties.get("eo:cloud_cover", 100.0))
        return (covers, cloud, str(it.id))

    items.sort(key=_sort_key)
    selected = items[:max_scenes]

    scenes = []
    metadata: list[dict[str, Any]] = []
    with http_session() as sess:
        for it in selected:
            sc_dir = s2_dir / it.id
            boa_offset = _infer_boa_offset(it.properties)
            band_paths: dict[str, Path] = {}
            for band in ("B04", "B03", "B02", "SCL"):
                href = it.assets[band].href
                band_paths[band] = fetch_cog_crop(
                    href,
                    bbox_wgs84,
                    dest=sc_dir / f"{band}_{mode}.tif",
                    session=sess,
                    pad_pixels=8,
                )
            scenes.append(
                SentinelSceneInputs(
                    scene_id=str(it.id),
                    b04_path=band_paths["B04"],
                    b03_path=band_paths["B03"],
                    b02_path=band_paths["B02"],
                    scl_path=band_paths["SCL"],
                    boa_offset=boa_offset,
                )
            )
            metadata.append(
                {
                    "id": str(it.id),
                    "datetime": it.properties.get("datetime"),
                    "cloud_cover": float(it.properties.get("eo:cloud_cover", 0.0)),
                    "mgrs_tile": it.properties.get("s2:mgrs_tile"),
                    "boa_offset": boa_offset,
                }
            )

    s2_dir.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return scenes, metadata


def _reproject_band(
    src_path: Path,
    dst_shape: tuple[int, int],
    dst_transform: Any,
    dst_crs: str,
    resampling: Resampling,
    dtype: Any,
    nodata: float | int,
) -> np.ndarray:
    dst = np.full(dst_shape, nodata, dtype=dtype)
    with rasterio.open(src_path) as src:
        reproject(
            source=rasterio.band(src, 1),
            destination=dst,
            src_transform=src.transform,
            src_crs=src.crs,
            src_nodata=src.nodata if src.nodata is not None else 0,
            dst_transform=dst_transform,
            dst_crs=dst_crs,
            dst_nodata=nodata,
            resampling=resampling,
            num_threads=2,
        )
    return dst


def build_macrocolor(
    city: CityConfig,
    out_dir: Path,
    raw_dir: Path,
    *,
    smoke: bool = False,
    margin_m: float = DEFAULT_MARGIN_M,
    resolution_m: float = 10.0,
    datetime_range: str = DEFAULT_S2_DATETIME,
    max_scenes: int = 4,
    scene_inputs: list[SentinelSceneInputs] | None = None,
) -> tuple[Path, list[dict[str, Any]]]:
    """Build RGB8 10 m dry-season median composite ``macrocolor.tif`` in ``city.crs``."""
    mode = "smoke" if smoke else "full"
    target_bbox = city.smoke_bbox if smoke else city.bbox
    utm_bounds = bbox_to_utm_bounds(target_bbox, margin_m=margin_m, crs=city.crs)
    min_x, min_y, max_x, max_y, width, height = snap_grid_bounds(utm_bounds, resolution_m)
    dst_transform = from_origin(min_x, max_y, resolution_m, resolution_m)
    wgs84_expanded = utm_bounds_to_wgs84((min_x, min_y, max_x, max_y), crs=city.crs)

    metadata: list[dict[str, Any]] = []
    if scene_inputs is None:
        scene_inputs, metadata = fetch_sentinel2_scenes(
            wgs84_expanded,
            raw_dir,
            mode=mode,
            datetime_range=datetime_range,
            max_scenes=max_scenes,
        )
    else:
        metadata = [{"id": s.scene_id} for s in scene_inputs]

    if not scene_inputs:
        raise ValueError("No Sentinel-2 scenes provided for macrocolor composite")

    n_scenes = len(scene_inputs)
    masked_stack = np.full((n_scenes, 3, height, width), np.nan, dtype=np.float32)
    raw_stack = np.full((n_scenes, 3, height, width), np.nan, dtype=np.float32)

    for idx, sc in enumerate(scene_inputs):
        scl = _reproject_band(
            sc.scl_path,
            (height, width),
            dst_transform,
            city.crs,
            Resampling.nearest,
            np.uint8,
            0,
        )
        cloud_mask = np.isin(scl, MASKED_SCL_CLASSES)

        for b_idx, band_path in enumerate((sc.b04_path, sc.b03_path, sc.b02_path)):
            dn = _reproject_band(
                band_path,
                (height, width),
                dst_transform,
                city.crs,
                Resampling.bilinear,
                np.float32,
                np.nan,
            )
            valid_dn = np.isfinite(dn) & (dn > 0)
            refl = np.where(valid_dn, np.maximum(0.0, (dn + sc.boa_offset) / 10000.0), np.nan)
            raw_stack[idx, b_idx] = refl
            masked_stack[idx, b_idx] = np.where(~cloud_mask, refl, np.nan)

    # Pixel-wise median across cloud-free observations; fall back to unmasked median if needed.
    with np.errstate(all="ignore"):
        median_refl = np.nanmedian(masked_stack, axis=0)
        fallback = np.nanmedian(raw_stack, axis=0)
    median_refl = np.where(np.isfinite(median_refl), median_refl, fallback)
    median_refl = np.where(np.isfinite(median_refl), median_refl, 0.0)

    # True-colour reflectance -> sRGB-like uint8 (0..0.30 reflectance mapped with gamma 2.2).
    scaled = np.clip(median_refl / 0.30, 0.0, 1.0) ** (1.0 / 2.2)
    rgb_u8 = np.clip(np.rint(scaled * 255.0), 0, 255).astype(np.uint8)

    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "macrocolor.tif"
    profile = {
        "driver": "GTiff",
        "height": height,
        "width": width,
        "count": 3,
        "dtype": "uint8",
        "crs": city.crs,
        "transform": dst_transform,
        "photometric": "RGB",
        "tiled": True,
        "blockxsize": 256,
        "blockysize": 256,
        "compress": "deflate",
    }
    tmp_path = out_path.with_suffix(".tif.part")
    try:
        with rasterio.open(tmp_path, "w", **profile) as dst:
            dst.write(rgb_u8)
        tmp_path.replace(out_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)

    return out_path, metadata


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for Sentinel-2 macrocolor composite."""
    repo_root = find_repo_root()
    parser = argparse.ArgumentParser(description="Build 10 m RGB8 Sentinel-2 macrocolor.tif")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--raw-dir", type=Path, default=repo_root / "data" / "raw")
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--margin-m", type=float, default=DEFAULT_MARGIN_M)
    args = parser.parse_args(argv)

    city = load_city_config(args.city)
    out_dir = args.out_dir or (repo_root / "data" / "processed" / ("smoke" if args.smoke else ""))
    out_path, meta = build_macrocolor(
        city,
        out_dir=out_dir,
        raw_dir=args.raw_dir,
        smoke=args.smoke,
        margin_m=args.margin_m,
    )
    print(f"Macrocolor written: {out_path} from {len(meta)} scenes: {[m['id'] for m in meta]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
