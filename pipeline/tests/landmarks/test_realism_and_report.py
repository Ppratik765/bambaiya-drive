"""Offline tests for landmark overlay report and realism audit anomaly checks."""

from __future__ import annotations

from pathlib import Path

import geopandas as gpd
import yaml
from shapely.geometry import LineString, Point, Polygon

from sb_pipeline.contracts import CityConfig, LandmarksConfig
from sb_pipeline.geo import latlon_to_utm
from sb_pipeline.landmarks.realism import _compute_anomalies, generate_realism_audit
from sb_pipeline.landmarks.report import generate_landmarks_report
from sb_pipeline.landmarks.resolver import load_anchors_config, resolve_landmarks_from_anchors

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURES_DIR = REPO_ROOT / "pipeline" / "tests" / "fixtures" / "landmarks"


def test_landmarks_report_writes_markdown_and_pngs(tmp_path: Path) -> None:
    city_cfg = CityConfig.model_validate(
        yaml.safe_load((REPO_ROOT / "cities" / "mumbai.yaml").read_text(encoding="utf-8"))
    )
    lm_cfg = LandmarksConfig.model_validate(
        yaml.safe_load(
            (REPO_ROOT / "cities" / "mumbai" / "landmarks.yaml").read_text(encoding="utf-8")
        )
    )
    anchors_cfg = load_anchors_config(REPO_ROOT / "cities" / "mumbai" / "landmark_anchors.yaml")

    buildings = gpd.read_parquet(FIXTURES_DIR / "buildings_sample.parquet")
    places = gpd.read_parquet(FIXTURES_DIR / "places_sample.parquet")
    roads = gpd.read_parquet(FIXTURES_DIR / "roads_sample.parquet")
    land = gpd.read_parquet(FIXTURES_DIR / "land_sample.parquet")
    water = gpd.read_parquet(FIXTURES_DIR / "water_sample.parquet")

    processed_dir = tmp_path / "processed"
    processed_dir.mkdir(parents=True, exist_ok=True)
    buildings, payload = resolve_landmarks_from_anchors(
        city_cfg=city_cfg,
        landmarks_cfg=lm_cfg,
        anchors_cfg=anchors_cfg,
        buildings_gdf=buildings,
        places_gdf=places,
        roads_gdf=roads,
        land_gdf=land,
        water_gdf=water,
        scope="full",
    )
    buildings.to_parquet(processed_dir / "buildings.parquet", index=False)
    roads.to_parquet(processed_dir / "roads.parquet", index=False)
    land.to_parquet(processed_dir / "land.parquet", index=False)
    water.to_parquet(processed_dir / "water.parquet", index=False)
    import json

    (processed_dir / "landmarks.resolved.json").write_text(
        json.dumps(payload, indent=2), encoding="utf-8"
    )

    png_dir = tmp_path / "pngs"
    md_path = tmp_path / "landmarks.md"
    summary = generate_landmarks_report(
        city_cfg=city_cfg,
        anchors_cfg=anchors_cfg,
        processed_dir=processed_dir,
        png_dir=png_dir,
        report_md_path=md_path,
    )

    assert summary["total"] == 14
    assert md_path.is_file()
    assert len(list(png_dir.glob("*.png"))) == 14


def test_realism_anomaly_detectors_flag_known_offenders(tmp_path: Path) -> None:
    city_cfg = CityConfig.model_validate(
        yaml.safe_load((REPO_ROOT / "cities" / "mumbai.yaml").read_text(encoding="utf-8"))
    )
    crs = city_cfg.crs
    # Spot inside Colaba (not a >120 m highrise zone)
    cx, cy = latlon_to_utm(18.9220, 72.8347, crs=crs)

    b_poly = Polygon(
        [(cx - 10, cy - 10), (cx + 10, cy - 10), (cx + 10, cy + 10), (cx - 10, cy + 10)]
    )
    buildings = gpd.GeoDataFrame(
        [
            {
                "id": "b-tall-colaba",
                "height_m": 145.0,
                "height_source": "heuristic",
                "levels": None,
                "min_height_m": 0.0,
                "class": "residential",
                "subtype": None,
                "archetype": "highrise_glass",
                "roof": "flat",
                "is_landmark_id": None,
                "name": None,
                "footprint_area_m2": 400.0,
                "seed": 1,
                "is_part": False,
                "geometry": b_poly,
            }
        ],
        crs=crs,
    )
    roads = gpd.GeoDataFrame(
        [
            {
                "osm_id": 1001,
                "highway": "primary",
                "name": "Test Primary",
                "name_hi": None,
                "name_mr": None,
                "lanes": 1,
                "oneway": False,
                "maxspeed_kph": 50,
                "surface": "asphalt",
                "lit": True,
                "bridge": False,
                "tunnel": False,
                "layer": 0,
                "width_m": 6.0,
                "sidewalk": "both",
                "junction": None,
                "ref": None,
                "geometry": LineString([(cx - 40, cy), (cx + 40, cy)]),
            }
        ],
        crs=crs,
    )
    water = gpd.GeoDataFrame(
        [
            {
                "id": "w-pond",
                "water_type": "pond",
                "name": None,
                "source": "osm",
                "is_tidal": False,
                "area_m2": 400.0,
                "geometry": Polygon(
                    [(cx + 15, cy - 10), (cx + 35, cy - 10), (cx + 35, cy + 10), (cx + 15, cy + 10)]
                ),
            }
        ],
        crs=crs,
    )
    land = gpd.GeoDataFrame(
        [
            {
                "id": "l-park",
                "land_class": "park",
                "name": "Test Park",
                "source": "osm",
                "area_m2": 100000.0,
                "geometry": Polygon(
                    [
                        (cx + 400, cy + 400),
                        (cx + 900, cy + 400),
                        (cx + 900, cy + 900),
                        (cx + 400, cy + 900),
                    ]
                ),
            }
        ],
        crs=crs,
    )
    trees = gpd.GeoDataFrame(
        [
            {
                "id": "t-on-road",
                "x": cx - 20.0,
                "y": cy,
                "height_m": 8.0,
                "crown_radius_m": 2.5,
                "species_class": "palm",
                "source": "canopy_raster",
                "seed": 11,
                "geometry": Point(cx - 20.0, cy),
            }
        ],
        crs=crs,
    )
    lamps = gpd.GeoDataFrame(
        [
            {
                "id": "lamp-in-bldg",
                "x": cx,
                "y": cy,
                "yaw_rad": 0.0,
                "height_m": 8.0,
                "style": "street_single",
                "source": "procedural",
                "road_osm_id": 1001,
                "seed": 22,
                "geometry": Point(cx, cy),
            }
        ],
        crs=crs,
    )

    anomalies = _compute_anomalies(
        city_cfg=city_cfg,
        areas_yaml_path=REPO_ROOT / "cities" / "mumbai" / "areas.yaml",
        buildings_gdf=buildings,
        roads_gdf=roads,
        water_gdf=water,
        land_gdf=land,
        trees_gdf=trees,
        lamps_gdf=lamps,
    )

    assert anomalies["tall_outside_highrise_zones"]["count"] == 1
    assert anomalies["empty_250m_land_tiles"]["count"] >= 1
    assert anomalies["primary_single_lane"]["count"] == 1
    assert anomalies["roads_crossing_water"]["count"] == 1
    assert anomalies["roads_crossing_buildings"]["count"] == 1
    assert anomalies["trees_on_roads"]["count"] == 1
    assert anomalies["lamps_inside_buildings"]["count"] == 1

    proc = tmp_path / "proc"
    proc.mkdir()
    buildings.to_parquet(proc / "buildings.parquet", index=False)
    roads.to_parquet(proc / "roads.parquet", index=False)
    water.to_parquet(proc / "water.parquet", index=False)
    land.to_parquet(proc / "land.parquet", index=False)
    trees.to_parquet(proc / "trees.parquet", index=False)
    lamps.to_parquet(proc / "lamps.parquet", index=False)

    audit = generate_realism_audit(
        city_cfg=city_cfg,
        areas_yaml_path=REPO_ROOT / "cities" / "mumbai" / "areas.yaml",
        processed_dir=proc,
        png_dir=tmp_path / "realism_pngs",
        report_md_path=tmp_path / "realism.md",
    )
    assert len(audit["spots"]) == 12
    assert len(list((tmp_path / "realism_pngs").glob("*.png"))) == 12
    assert (tmp_path / "realism.md").is_file()
