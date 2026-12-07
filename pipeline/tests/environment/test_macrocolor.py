"""Unit tests for Sentinel-2 dry-season RGB8 macrocolor composite."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pytest
import rasterio
from rasterio.transform import from_origin

from sb_pipeline.environment.macrocolor import SentinelSceneInputs, build_macrocolor
from sb_pipeline.terrain.config import bbox_to_utm_bounds, find_repo_root, load_city_config

REPO_ROOT = find_repo_root(Path(__file__))
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"


def _write_band(path: Path, arr: np.ndarray, crs: str, transform: rasterio.Affine) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with rasterio.open(
        path,
        "w",
        driver="GTiff",
        height=arr.shape[0],
        width=arr.shape[1],
        count=1,
        dtype=str(arr.dtype),
        crs=crs,
        transform=transform,
        nodata=0,
    ) as dst:
        dst.write(arr, 1)
    return path


def test_build_macrocolor_cloud_mask_and_rgb8(tmp_path: Path) -> None:
    """Verify SCL cloud masking removes bright clouds and writes 10 m RGB8 in EPSG:32643."""
    city = load_city_config(MUMBAI_YAML)
    min_x, min_y, max_x, max_y = bbox_to_utm_bounds(city.smoke_bbox, margin_m=600.0, crs=city.crs)
    res = 20.0
    w = int((max_x - min_x) / res) + 4
    h = int((max_y - min_y) / res) + 4
    tf = from_origin(min_x - 20.0, max_y + 20.0, res, res)

    # Scene 1: left half cloudy (SCL=9, DN=9500), right half clear vegetation (DN=2000/2400/1600)
    s1_dir = tmp_path / "s1"
    s1_scl = np.full((h, w), 4, dtype=np.uint8)
    s1_scl[:, : w // 2] = 9
    s1_b04 = np.full((h, w), 2000, dtype=np.uint16)
    s1_b03 = np.full((h, w), 2400, dtype=np.uint16)
    s1_b02 = np.full((h, w), 1600, dtype=np.uint16)
    s1_b04[:, : w // 2] = 9500
    s1_b03[:, : w // 2] = 9500
    s1_b02[:, : w // 2] = 9500

    # Scene 2: completely cloud-free (SCL=4, DN=2000/2400/1600)
    s2_dir = tmp_path / "s2"
    s2_scl = np.full((h, w), 4, dtype=np.uint8)
    s2_b04 = np.full((h, w), 2000, dtype=np.uint16)
    s2_b03 = np.full((h, w), 2400, dtype=np.uint16)
    s2_b02 = np.full((h, w), 1600, dtype=np.uint16)

    scenes = [
        SentinelSceneInputs(
            scene_id="S2_SYNTH_1",
            b04_path=_write_band(s1_dir / "B04.tif", s1_b04, city.crs, tf),
            b03_path=_write_band(s1_dir / "B03.tif", s1_b03, city.crs, tf),
            b02_path=_write_band(s1_dir / "B02.tif", s1_b02, city.crs, tf),
            scl_path=_write_band(s1_dir / "SCL.tif", s1_scl, city.crs, tf),
            boa_offset=-1000.0,
        ),
        SentinelSceneInputs(
            scene_id="S2_SYNTH_2",
            b04_path=_write_band(s2_dir / "B04.tif", s2_b04, city.crs, tf),
            b03_path=_write_band(s2_dir / "B03.tif", s2_b03, city.crs, tf),
            b02_path=_write_band(s2_dir / "B02.tif", s2_b02, city.crs, tf),
            scl_path=_write_band(s2_dir / "SCL.tif", s2_scl, city.crs, tf),
            boa_offset=-1000.0,
        ),
    ]

    out_path, meta = build_macrocolor(
        city,
        out_dir=tmp_path / "out",
        raw_dir=tmp_path / "raw",
        smoke=True,
        margin_m=500.0,
        scene_inputs=scenes,
    )
    assert len(meta) == 2

    with rasterio.open(out_path) as src:
        assert str(src.crs) == "EPSG:32643"
        assert src.count == 3
        assert src.dtypes == ("uint8", "uint8", "uint8")
        assert src.res == pytest.approx((10.0, 10.0))
        rgb = src.read()
        # Cloud pixels in Scene 1 must not blow out the left half to 255
        assert rgb[:, :, : src.width // 2].max() < 220
        # Green (B03) > Red (B04) > Blue (B02) everywhere
        assert int(np.median(rgb[1])) > int(np.median(rgb[0])) > int(np.median(rgb[2]))
