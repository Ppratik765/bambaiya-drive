"""Unit tests for HTTP Range COG cropper using mocked range responses."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pytest
import rasterio
from rasterio.transform import from_origin

from sb_pipeline.contracts import BBox
from sb_pipeline.terrain.cog_range import _extract_epsg_from_geokeys, fetch_cog_crop


class _MockRangeResponse:
    def __init__(self, data: bytes, status_code: int = 206) -> None:
        self.content = data
        self.status_code = status_code

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")


class _MockRangeSession:
    def __init__(self, payload: bytes) -> None:
        self._payload = payload
        self.requests_made: list[tuple[int, int]] = []

    def get(
        self, url: str, headers: dict[str, str] | None = None, timeout: float = 60.0
    ) -> _MockRangeResponse:
        _ = (url, timeout)
        rng = (headers or {}).get("Range", "")
        assert rng.startswith("bytes=")
        start_s, end_s = rng.removeprefix("bytes=").split("-")
        start, end = int(start_s), min(int(end_s), len(self._payload) - 1)
        self.requests_made.append((start, end))
        return _MockRangeResponse(self._payload[start : end + 1])

    def close(self) -> None:
        return None


def test_extract_epsg_from_geokeys() -> None:
    """Verify GeoKeyDirectoryTag parser extracts Projected and Geographic EPSG codes."""
    # Header (1, 1, 0, 2 keys): key 2048 -> 4326, key 3072 -> 32642
    geokeys = [1, 1, 0, 2, 2048, 0, 1, 4326, 3072, 0, 1, 32642]
    assert _extract_epsg_from_geokeys(geokeys) == 32642
    assert _extract_epsg_from_geokeys([1, 1, 0, 1, 2048, 0, 1, 4326]) == 4326
    assert _extract_epsg_from_geokeys([]) is None


def test_fetch_cog_crop_tiled_tiff(tmp_path: Path) -> None:
    """Verify fetch_cog_crop reads only intersecting tiles and produces a valid GeoTIFF."""
    src_tif = tmp_path / "full_tiled.tif"
    w, h = 512, 512
    arr = np.arange(w * h, dtype=np.uint16).reshape(h, w)
    # 512x512 in EPSG:32643 covering easting 270000..275120, northing 2090000..2095120
    with rasterio.open(
        src_tif,
        "w",
        driver="GTiff",
        height=h,
        width=w,
        count=1,
        dtype="uint16",
        crs="EPSG:32643",
        transform=from_origin(270000.0, 2095120.0, 10.0, 10.0),
        tiled=True,
        blockxsize=256,
        blockysize=256,
        compress="deflate",
    ) as dst:
        dst.write(arr, 1)

    full_bytes = src_tif.read_bytes()
    sess: Any = _MockRangeSession(full_bytes)

    # Small WGS84 box inside the top-left 256x256 tile.
    bbox = BBox(south=18.926, north=18.928, west=72.821, east=72.823)
    out_tif = tmp_path / "cropped.tif"
    fetch_cog_crop(
        "https://example.invalid/test.tif",
        bbox,
        dest=out_tif,
        session=sess,
        pad_pixels=2,
    )

    assert out_tif.exists()
    assert len(sess.requests_made) >= 2
    with rasterio.open(out_tif) as cropped, rasterio.open(src_tif) as orig:
        assert str(cropped.crs) == "EPSG:32643"
        assert cropped.transform == orig.transform
        win = rasterio.windows.from_bounds(270500.0, 2093500.0, 271500.0, 2094500.0, orig.transform)
        c_arr = cropped.read(1, window=win)
        o_arr = orig.read(1, window=win)
        assert np.array_equal(c_arr, o_arr)
        assert cropped.res == pytest.approx((10.0, 10.0))
