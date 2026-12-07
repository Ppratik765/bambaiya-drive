"""Unit tests for Copernicus GLO-30 DEM acquisition and 10 m reprojection."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pytest
import rasterio
from rasterio.transform import from_origin

from sb_pipeline.contracts import BBox
from sb_pipeline.terrain.config import (
    bbox_to_utm_bounds,
    find_repo_root,
    load_city_config,
    snap_grid_bounds,
    utm_bounds_to_wgs84,
)
from sb_pipeline.terrain.dem import build_dem, copernicus_tile_names

REPO_ROOT = find_repo_root(Path(__file__))
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"


def test_copernicus_tile_names_mumbai_and_hemispheres() -> None:
    """Verify 1x1 deg Copernicus tile naming across hemispheres."""
    city = load_city_config(MUMBAI_YAML)
    tiles = copernicus_tile_names(city.bbox)
    assert tiles == [
        "Copernicus_DSM_COG_10_N18_00_E072_00_DEM",
        "Copernicus_DSM_COG_10_N19_00_E072_00_DEM",
    ]
    sw = copernicus_tile_names(BBox(south=-12.5, north=-11.8, west=-77.2, east=-76.9))
    assert sw == [
        "Copernicus_DSM_COG_10_S12_00_W077_00_DEM",
        "Copernicus_DSM_COG_10_S12_00_W078_00_DEM",
        "Copernicus_DSM_COG_10_S13_00_W077_00_DEM",
        "Copernicus_DSM_COG_10_S13_00_W078_00_DEM",
    ]


def test_bounds_snap_and_round_trip() -> None:
    """Verify grid snapping aligns to exact 10 m multiples and covers input bbox."""
    city = load_city_config(MUMBAI_YAML)
    utm = bbox_to_utm_bounds(city.smoke_bbox, margin_m=500.0, crs=city.crs)
    min_x, min_y, max_x, max_y, w, h = snap_grid_bounds(utm, 10.0)
    assert min_x % 10.0 == 0.0
    assert min_y % 10.0 == 0.0
    assert max_x % 10.0 == 0.0
    assert max_y % 10.0 == 0.0
    assert min_x <= utm[0] and max_x >= utm[2]
    assert min_y <= utm[1] and max_y >= utm[3]
    assert w * 10.0 == pytest.approx(max_x - min_x)
    assert h * 10.0 == pytest.approx(max_y - min_y)

    wgs = utm_bounds_to_wgs84((min_x, min_y, max_x, max_y), crs=city.crs)
    assert wgs.south < city.smoke_bbox.south
    assert wgs.north > city.smoke_bbox.north
    assert wgs.west < city.smoke_bbox.west
    assert wgs.east > city.smoke_bbox.east


def test_build_dem_from_synthetic_fixture(tmp_path: Path) -> None:
    """Verify DEM mosaicking, EPSG:32643 10 m resampling, and determinism."""
    city = load_city_config(MUMBAI_YAML)

    # Create a small synthetic WGS84 DEM covering smoke_bbox + 500 m margin.
    src_tif = tmp_path / "synthetic_dem.tif"
    w, h = 80, 80
    west, north = 72.815, 18.940
    res_deg = 0.0004
    ys, xs = np.mgrid[0:h, 0:w]
    elev = (5.0 + 0.3 * ys + 0.2 * xs).astype(np.float32)

    with rasterio.open(
        src_tif,
        "w",
        driver="GTiff",
        height=h,
        width=w,
        count=1,
        dtype="float32",
        crs="EPSG:4326",
        transform=from_origin(west, north, res_deg, res_deg),
        nodata=-9999.0,
    ) as dst:
        dst.write(elev, 1)

    out1 = build_dem(
        city,
        out_dir=tmp_path / "run1",
        raw_dir=tmp_path / "raw",
        smoke=True,
        margin_m=500.0,
        source_rasters=[src_tif],
    )
    out2 = build_dem(
        city,
        out_dir=tmp_path / "run2",
        raw_dir=tmp_path / "raw",
        smoke=True,
        margin_m=500.0,
        source_rasters=[src_tif],
    )

    with rasterio.open(out1) as ds1, rasterio.open(out2) as ds2:
        assert str(ds1.crs) == "EPSG:32643"
        assert ds1.res == pytest.approx((10.0, 10.0))
        assert ds1.dtypes == ("float32",)
        arr1 = ds1.read(1)
        arr2 = ds2.read(1)
        assert np.array_equal(arr1, arr2)
        valid = arr1[arr1 != ds1.nodata]
        assert valid.size > 0
        assert float(valid.min()) >= 0.0
        assert float(valid.max()) <= 60.0
