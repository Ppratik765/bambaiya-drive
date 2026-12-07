"""Unit tests for Meta/WRI canopy raster and tree point extraction."""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio
import shapely
from jsonschema import Draft202012Validator
from pyproj import Transformer
from rasterio.transform import from_origin
from shapely.geometry import Point, box
from shapely.ops import transform as shp_transform

from sb_pipeline.contracts import TreeRecord
from sb_pipeline.environment.canopy_trees import (
    build_canopy_and_trees,
    canopy_quadkeys_for_bbox,
)
from sb_pipeline.environment.osm_extract import OsmTreePoint
from sb_pipeline.terrain.config import find_repo_root, load_city_config, stable_seed

REPO_ROOT = find_repo_root(Path(__file__))
MUMBAI_YAML = REPO_ROOT / "cities" / "mumbai.yaml"
CONTRACTS_DIR = REPO_ROOT / "contracts"


def test_canopy_quadkey_and_stable_seed() -> None:
    """Verify quadkey calculation for Mumbai and deterministic uint32 seed."""
    city = load_city_config(MUMBAI_YAML)
    assert canopy_quadkeys_for_bbox(city.bbox, zoom=9) == ["123300311"]
    s1 = stable_seed("tree-osm-101")
    s2 = stable_seed("tree-osm-101")
    assert s1 == s2
    assert 0 <= s1 <= 4294967295


def test_build_canopy_and_trees_excludes_buildings_and_water(tmp_path: Path) -> None:
    """Verify trees exclude building footprints & water, keep >3 m canopy, and merge OSM."""
    city = load_city_config(MUMBAI_YAML)
    to_3857 = Transformer.from_crs("EPSG:4326", "EPSG:3857", always_xy=True)
    to_utm = Transformer.from_crs("EPSG:4326", city.crs, always_xy=True)

    # Synthetic canopy raster in EPSG:3857 covering smoke_bbox + 500 m
    wx0, wy0 = to_3857.transform(72.820, 18.910)
    wx1, wy1 = to_3857.transform(72.845, 18.934)
    res_3857 = 10.0
    w = int((wx1 - wx0) / res_3857) + 2
    h = int((wy1 - wy0) / res_3857) + 2
    tf_3857 = from_origin(wx0, wy1, res_3857, res_3857)
    canopy_arr = np.zeros((h, w), dtype=np.uint8)

    def _paint_peak(lon: float, lat: float, height_val: int) -> None:
        mx, my = to_3857.transform(lon, lat)
        col = int((mx - wx0) / res_3857)
        row = int((wy1 - my) / res_3857)
        canopy_arr[max(0, row - 1) : row + 2, max(0, col - 1) : col + 2] = height_val

    # Peak 1: valid tall park tree (14 m)
    _paint_peak(72.8310, 18.9210, 14)
    # Peak 2: inside building footprint (must be excluded!)
    _paint_peak(72.8330, 18.9220, 18)
    # Peak 3: inside sea polygon (must be excluded!)
    _paint_peak(72.8365, 18.9220, 15)
    # Peak 4: low shrub <= 3 m (must be excluded!)
    _paint_peak(72.8300, 18.9195, 2)

    canopy_src = tmp_path / "canopy_3857.tif"
    with rasterio.open(
        canopy_src,
        "w",
        driver="GTiff",
        height=h,
        width=w,
        count=1,
        dtype="uint8",
        crs="EPSG:3857",
        transform=tf_3857,
        nodata=255,
    ) as dst:
        dst.write(canopy_arr, 1)

    out_dir = tmp_path / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Write water.parquet with sea on east side covering Peak 3
    sea_utm = shp_transform(to_utm.transform, box(72.8355, 18.915, 72.842, 18.930))
    water_gdf = gpd.GeoDataFrame(
        [
            {
                "id": "water-sea-1",
                "water_type": "sea",
                "name": "Arabian Sea",
                "source": "overture",
                "is_tidal": True,
                "area_m2": float(sea_utm.area),
            }
        ],
        geometry=[sea_utm],
        crs=city.crs,
    )
    water_gdf.to_parquet(out_dir / "water.parquet", index=False)

    # Building covering Peak 2
    bldg_wgs = box(72.8325, 18.9215, 72.8335, 18.9225)
    bldg_utm = shp_transform(to_utm.transform, bldg_wgs)
    buildings_df = pd.DataFrame([{"id": "bldg-1", "wkb": shapely.to_wkb(bldg_wgs)}])

    # OSM tree inside Marine Drive area (to test palm species assignment) + one near Peak 1
    osm_trees = [
        OsmTreePoint(osm_id=501, lon=72.8235, lat=18.9260, height_m=11.0, tags={"natural": "tree"}),
        OsmTreePoint(osm_id=502, lon=72.8310, lat=18.9210, height_m=None, tags={"natural": "tree"}),
    ]

    canopy_out, trees_out = build_canopy_and_trees(
        city,
        city_path=MUMBAI_YAML,
        out_dir=out_dir,
        raw_dir=tmp_path / "raw",
        smoke=True,
        margin_m=500.0,
        resolution_m=2.0,
        canopy_sources=[canopy_src],
        buildings_df=buildings_df,
        osm_trees=osm_trees,
    )

    with rasterio.open(canopy_out) as src:
        assert str(src.crs) == "EPSG:32643"
        assert src.dtypes == ("uint8",)

    trees_schema = json.loads((CONTRACTS_DIR / "trees.schema.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(trees_schema)

    gdf = gpd.read_parquet(trees_out)
    assert gdf.crs is not None and gdf.crs.to_epsg() == 32643
    assert len(gdf) >= 2
    assert "tree-osm-501" in set(gdf["id"])
    assert "tree-osm-502" in set(gdf["id"])

    # Peak 2 (building) and Peak 3 (sea) must have no canopy trees
    canopy_rows = gdf[gdf["source"] == "canopy_raster"]
    for _, row in canopy_rows.iterrows():
        pt = Point(row["x"], row["y"])
        assert not bldg_utm.buffer(0.5).contains(pt)
        assert not sea_utm.contains(pt)
        assert row["height_m"] > 3.0

    # OSM tree 502 overlaps Peak 1 (14 m) and inherits canopy height >= 10 m
    osm_502 = gdf[gdf["id"] == "tree-osm-502"].iloc[0]
    assert osm_502["height_m"] >= 10.0

    for _, row in gdf.iterrows():
        rec = {k: row[k] for k in gdf.columns if k != "geometry"}
        validator.validate(rec)
        TreeRecord.model_validate(rec)
