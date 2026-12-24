"""Unit tests for M7 ground classification, additive glTF attrs, Queen's Necklace & road seams."""

from __future__ import annotations

import json
import struct
from pathlib import Path

import geopandas as gpd
import numpy as np
import pytest
import rasterio
from rasterio.transform import from_origin
from shapely.geometry import LineString, Polygon

from sb_pipeline.ground import (
    GROUND_CLASS_BEACH_SAND,
    GROUND_CLASS_BUILT_UP,
    GROUND_CLASS_INDUSTRIAL_DIRT,
    GROUND_CLASS_MAIDAN_TURF,
    GROUND_CLASS_PARK_GRASS,
    GROUND_CLASS_PLAZA_PAVED,
    GROUND_CLASS_RAIL_BALLAST,
    GROUND_CLASS_WET_SAND,
    build_ground_classifier,
    classify_land_class_name,
)
from sb_pipeline.tiler.glb import GLTF_MAGIC, write_glb
from sb_pipeline.tiler.instances import (
    LAMP_TYPE_IDS,
    PROP_TYPE_IDS,
    extract_landmark_and_signal_props,
    extract_marine_drive_lamps,
)
from sb_pipeline.tiler.roads_mesh import build_roads_and_rail_nodes
from sb_pipeline.tiler.terrain_mesh import build_terrain_node
from sb_pipeline.tiler.terrain_snap import build_terrain_snapper
from sb_pipeline.tiler.water_collider_mesh import build_water_node


def _parse_glb(path: Path) -> tuple[dict, bytes]:
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from("<III", raw, 0)
    assert magic == GLTF_MAGIC
    assert version == 2
    assert length == len(raw)
    json_len, json_type = struct.unpack_from("<II", raw, 12)
    assert json_type == 0x4E4F534A
    doc = json.loads(raw[20 : 20 + json_len].decode("utf-8"))
    bin_off = 20 + json_len
    bin_len, bin_type = struct.unpack_from("<II", raw, bin_off)
    assert bin_type == 0x004E4942
    return doc, raw[bin_off + 8 : bin_off + 8 + bin_len]


def test_classify_land_class_name_covers_all_mumbai_types() -> None:
    assert classify_land_class_name("other", None) == GROUND_CLASS_BUILT_UP
    assert classify_land_class_name("park", "Hanging Gardens") == GROUND_CLASS_PARK_GRASS
    assert classify_land_class_name("garden", None) == GROUND_CLASS_PARK_GRASS
    assert classify_land_class_name("maidan", "Oval Maidan") == GROUND_CLASS_MAIDAN_TURF
    assert (
        classify_land_class_name("recreation", "Mahalaxmi Racecourse") == GROUND_CLASS_MAIDAN_TURF
    )
    assert classify_land_class_name("beach", "Girgaum Chowpatty") == GROUND_CLASS_BEACH_SAND
    assert classify_land_class_name("plaza", "Horniman Circle Plaza") == GROUND_CLASS_PLAZA_PAVED
    assert classify_land_class_name("industrial", None) == GROUND_CLASS_INDUSTRIAL_DIRT
    assert classify_land_class_name("port", None) == GROUND_CLASS_INDUSTRIAL_DIRT


def test_ground_classifier_attributes_shore_wet_sand_and_base_ao(tmp_path: Path) -> None:
    base_e, base_n = 1000.0, 2000.0
    land_gdf = gpd.GeoDataFrame(
        [
            {"land_class": "maidan", "name": "Oval Maidan"},
            {"land_class": "park", "name": "Kamala Nehru Park"},
            {"land_class": "beach", "name": "Chowpatty Beach"},
            {"land_class": "industrial", "name": "Dockyard"},
        ],
        geometry=[
            Polygon(
                [
                    (base_e + 50, base_n + 50),
                    (base_e + 120, base_n + 50),
                    (base_e + 120, base_n + 120),
                    (base_e + 50, base_n + 120),
                ]
            ),
            Polygon(
                [
                    (base_e + 140, base_n + 50),
                    (base_e + 200, base_n + 50),
                    (base_e + 200, base_n + 120),
                    (base_e + 140, base_n + 120),
                ]
            ),
            Polygon(
                [
                    (base_e + 0, base_n + 0),
                    (base_e + 45, base_n + 0),
                    (base_e + 45, base_n + 200),
                    (base_e + 0, base_n + 200),
                ]
            ),
            Polygon(
                [
                    (base_e + 140, base_n + 140),
                    (base_e + 220, base_n + 140),
                    (base_e + 220, base_n + 220),
                    (base_e + 140, base_n + 220),
                ]
            ),
        ],
        crs="EPSG:32643",
    )
    water_gdf = gpd.GeoDataFrame(
        [{"water_type": "sea", "name": "Arabian Sea"}],
        geometry=[
            Polygon(
                [
                    (base_e - 100, base_n - 50),
                    (base_e + 10, base_n - 50),
                    (base_e + 10, base_n + 250),
                    (base_e - 100, base_n + 250),
                ]
            )
        ],
        crs="EPSG:32643",
    )
    buildings_gdf = gpd.GeoDataFrame(
        [{"id": "b1"}],
        geometry=[
            Polygon(
                [
                    (base_e + 80, base_n + 160),
                    (base_e + 100, base_n + 160),
                    (base_e + 100, base_n + 180),
                    (base_e + 80, base_n + 180),
                ]
            )
        ],
        crs="EPSG:32643",
    )
    roads_gdf = gpd.GeoDataFrame(
        [{"osm_id": 1, "highway": "primary", "bridge": True, "layer": 1, "width_m": 12.0}],
        geometry=[LineString([(base_e + 40, base_n + 210), (base_e + 120, base_n + 210)])],
        crs="EPSG:32643",
    )
    rail_gdf = gpd.GeoDataFrame(
        [{"osm_id": 2, "tunnel": False, "layer": 0}],
        geometry=[LineString([(base_e + 20, base_n + 230), (base_e + 240, base_n + 230)])],
        crs="EPSG:32643",
    )

    gc = build_ground_classifier(
        land_gdf,
        water_gdf,
        buildings_gdf=buildings_gdf,
        roads_gdf=roads_gdf,
        rail_gdf=rail_gdf,
        origin_easting=base_e,
        origin_northing=base_n,
        add_known_mumbai_greens=False,
    )

    pts_e = np.array(
        [
            base_e + 85.0,  # 0: inside Oval Maidan
            base_e + 170.0,  # 1: inside Kamala Nehru Park
            base_e + 15.0,  # 2: wet sand near shoreline (5 m from water x=10)
            base_e + 35.0,  # 3: dry beach sand (25 m from water x=10)
            base_e + 180.0,  # 4: industrial dirt
            base_e + 80.0,  # 5: right at building edge (AO darkened)
            base_e + 80.0,  # 6: directly under bridge deck (AO darkened)
            base_e + 100.0,  # 7: directly on rail line
        ]
    )
    pts_n = np.array(
        [
            base_n + 85.0,
            base_n + 85.0,
            base_n + 100.0,
            base_n + 100.0,
            base_n + 180.0,
            base_n + 170.0,
            base_n + 210.0,
            base_n + 230.0,
        ]
    )
    pts_y = np.array([2.0, 5.0, 0.8, 1.8, 3.0, 3.0, 3.0, 3.0])

    attrs = gc.evaluate(pts_e, pts_n, pts_y)
    assert attrs.ground_class[0] == GROUND_CLASS_MAIDAN_TURF
    assert attrs.ground_blend[0, 0] > 0.7  # strong grass weight
    assert attrs.ground_class[1] == GROUND_CLASS_PARK_GRASS
    assert attrs.ground_blend[1, 0] > 0.7
    assert attrs.ground_class[2] == GROUND_CLASS_WET_SAND
    assert attrs.shore_dist[2] == pytest.approx(5.0, abs=0.5)
    assert attrs.ground_class[3] == GROUND_CLASS_BEACH_SAND
    assert attrs.ground_class[4] == GROUND_CLASS_INDUSTRIAL_DIRT
    assert attrs.ground_blend[4, 3] > 0.6
    assert attrs.base_ao[5] < 0.75  # building contact AO
    assert attrs.base_ao[6] < 0.60  # under bridge/flyover AO
    assert attrs.ground_class[7] == GROUND_CLASS_RAIL_BALLAST

    # Blend rows stay bounded [0, 1] and sum <= 1.001
    assert np.all(attrs.ground_blend >= 0.0)
    assert np.all(attrs.ground_blend.sum(axis=1) <= 1.001)

    # Export terrain + water glTF and verify exact ADR-0008 attributes including VEC4 _GROUND_BLEND
    dem_path = tmp_path / "terrain.tif"
    arr = np.full((32, 32), 2.5, dtype=np.float32)
    with rasterio.open(
        dem_path,
        "w",
        driver="GTiff",
        height=32,
        width=32,
        count=1,
        dtype="float32",
        crs="EPSG:32643",
        transform=from_origin(base_e, base_n + 320.0, 10.0, 10.0),
    ) as dst:
        dst.write(arr, 1)
    snapper = build_terrain_snapper(dem_path, water_gdf, roads_gdf)

    t_node = build_terrain_node(
        0,
        0,
        snapper,
        origin_easting=base_e,
        origin_northing=base_n + 256.0,
        tile_size_m=256.0,
        lod="l0",
        content_hash="m7test",
        ground_classifier=gc,
    )
    assert t_node is not None
    t_glb = tmp_path / "l0_terrain.glb"
    write_glb(t_glb, [t_node])
    t_doc, _ = _parse_glb(t_glb)
    t_attrs = t_doc["meshes"][0]["primitives"][0]["attributes"]
    for req in ("_GROUND_CLASS", "_GROUND_BLEND", "_SHORE_DIST", "_BASE_AO"):
        assert req in t_attrs
    blend_acc = t_doc["accessors"][t_attrs["_GROUND_BLEND"]]
    assert blend_acc["type"] == "VEC4"

    w_node = build_water_node(
        0,
        0,
        list(water_gdf.geometry),
        origin_easting=base_e,
        origin_northing=base_n + 256.0,
        tile_size_m=256.0,
        content_hash="m7test",
        ground_classifier=gc,
    )
    assert w_node is not None
    w_glb = tmp_path / "l0_water.glb"
    write_glb(w_glb, [w_node])
    w_doc, _ = _parse_glb(w_glb)
    assert "_SHORE_DIST" in w_doc["meshes"][0]["primitives"][0]["attributes"]


def test_queens_necklace_lamps_tetrapods_bollards_and_kerb_risers(tmp_path: Path) -> None:
    origin_e, origin_n = 271500.0, 2093500.0
    lm_path = tmp_path / "landmarks.resolved.json"
    lm_path.write_text(
        json.dumps(
            {
                "city_id": "mumbai",
                "landmarks": [
                    {
                        "id": "marine-drive-promenade",
                        "resolved": True,
                        "promenade_seawall_epsg32643_wkt": (
                            f"LINESTRING ({origin_e} {origin_n}, {origin_e + 100} {origin_n + 60})"
                        ),
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    lamps = extract_marine_drive_lamps(
        lm_path,
        origin_easting=origin_e,
        origin_northing=origin_n,
        tile_size_m=256.0,
        sample_ground_y=lambda _x, _y: 2.0,
    )
    all_lamps = [r for recs in lamps.values() for r in recs]
    assert len(all_lamps) >= 5
    assert all(r.type_id == LAMP_TYPE_IDS["marine_drive"] for r in all_lamps)

    props, _ = extract_landmark_and_signal_props(
        lm_path,
        None,
        origin_easting=origin_e,
        origin_northing=origin_n,
        crs="EPSG:32643",
        tile_size_m=256.0,
        sample_ground_y=lambda _x, _y: 2.0,
    )
    all_props = [r for recs in props.values() for r in recs]
    assert any(r.type_id == PROP_TYPE_IDS["tetrapod"] for r in all_props)
    assert any(r.type_id == PROP_TYPE_IDS["promenade_bollard"] for r in all_props)

    # Verify sidewalk emits vertical kerb riser faces (horizontal normal.y == 0)
    dem_path = tmp_path / "terrain.tif"
    arr = np.full((32, 32), 2.5, dtype=np.float32)
    with rasterio.open(
        dem_path,
        "w",
        driver="GTiff",
        height=32,
        width=32,
        count=1,
        dtype="float32",
        crs="EPSG:32643",
        transform=from_origin(origin_e, origin_n + 320.0, 10.0, 10.0),
    ) as dst:
        dst.write(arr, 1)
    roads_gdf = gpd.GeoDataFrame(
        [
            {
                "osm_id": 77,
                "highway": "primary",
                "width_m": 10.0,
                "bridge": False,
                "tunnel": False,
                "layer": 0,
                "surface": "asphalt",
                "sidewalk": "both",
                "elevation_transition_start_m": None,
                "elevation_transition_end_m": None,
            }
        ],
        geometry=[LineString([(origin_e + 20, origin_n + 80), (origin_e + 220, origin_n + 140)])],
        crs="EPSG:32643",
    )
    snapper = build_terrain_snapper(dem_path, None, roads_gdf)
    nodes = build_roads_and_rail_nodes(
        0,
        0,
        snapper,
        None,
        [],
        origin_easting=origin_e,
        origin_northing=origin_n + 256.0,
        tile_size_m=256.0,
        lod="l0",
        content_hash="kerbtest",
    )
    sw = next(n for n in nodes if n.name.startswith("roads_sidewalk_"))
    assert sw.mesh.normals is not None
    # Horizontal normals on vertical kerb risers
    assert np.any(np.abs(sw.mesh.normals[:, 1]) < 0.1)
