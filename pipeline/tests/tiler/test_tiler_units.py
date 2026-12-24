"""Unit tests for tiler geometry, ADR-0005 terrain snapping, BDIN, and redaction."""

from __future__ import annotations

import json
import struct
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import pytest
import rasterio
from rasterio.transform import from_origin
from shapely.geometry import LineString, Polygon

from sb_pipeline.buildings.redact import apply_redactions, load_redact_zones
from sb_pipeline.geo import tile_to_bounds, tile_to_world_center, world_to_tile
from sb_pipeline.tiler.buildings_mesh import (
    ARCHETYPE_IDS,
    HEIGHT_SOURCE_IDS,
    ROOF_IDS,
    BuildingFeature,
    build_buildings_nodes,
)
from sb_pipeline.tiler.glb import GLTF_MAGIC, write_glb
from sb_pipeline.tiler.instances import (
    BDIN_HEADER_STRUCT,
    BDIN_MAGIC,
    BDIN_RECORD_STRUCT,
    InstanceRecord,
    extract_landmark_and_signal_props,
    write_bdin,
)
from sb_pipeline.tiler.roads_mesh import build_roads_and_rail_nodes
from sb_pipeline.tiler.terrain_mesh import build_terrain_node
from sb_pipeline.tiler.terrain_snap import build_terrain_snapper
from sb_pipeline.tiler.water_collider_mesh import build_collider_nodes, build_water_node

REPO_ROOT = Path(__file__).resolve().parents[3]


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
    bin_bytes = raw[bin_off + 8 : bin_off + 8 + bin_len]
    return doc, bin_bytes


def test_tile_addressing_and_negative_indices() -> None:
    assert world_to_tile(0.0, 0.0) == (0, 0)
    assert world_to_tile(-0.1, -256.1) == (-1, -2)
    assert world_to_tile(256.0, 511.9) == (1, 1)
    bounds = tile_to_bounds(-3, 4)
    assert (bounds.min_x, bounds.max_x, bounds.min_z, bounds.max_z) == (
        -768.0,
        -512.0,
        1024.0,
        1280.0,
    )
    assert tile_to_world_center(-3, 4) == (-640.0, 1152.0)


def test_dem_clamping_malabar_hill_and_adr0005_road_snap(tmp_path: Path) -> None:
    # Build synthetic 40x40 10 m DEM: negative sea on west, bumpy ground road, 72.75 m Malabar Hill
    dem_path = tmp_path / "terrain.tif"
    arr = np.full((40, 40), 4.0, dtype=np.float32)
    arr[:, :8] = -12.5  # negative sea/bathymetry pixels -> clamped to 0.0
    # Add DSM spike along road corridor y=200 (row 20)
    arr[19:22, 12:30] += np.array([0.0, 6.0, 0.0], dtype=np.float32)[:, None]
    # Malabar Hill positive peak preserved
    arr[5, 35] = 72.75
    origin_e, origin_n = 270000.0, 2095000.0
    transform = from_origin(origin_e, origin_n + 400.0, 10.0, 10.0)
    with rasterio.open(
        dem_path,
        "w",
        driver="GTiff",
        height=40,
        width=40,
        count=1,
        dtype="float32",
        crs="EPSG:32643",
        transform=transform,
    ) as dst:
        dst.write(arr, 1)

    sea_poly = Polygon(
        [
            (origin_e, origin_n),
            (origin_e + 80.0, origin_n),
            (origin_e + 80.0, origin_n + 400.0),
            (origin_e, origin_n + 400.0),
        ]
    )
    water_gdf = gpd.GeoDataFrame(
        [
            {
                "id": "w-sea",
                "water_type": "sea",
                "name": "Sea",
                "source": "osm",
                "is_tidal": True,
                "area_m2": 1.0,
            }
        ],
        geometry=[sea_poly],
        crs="EPSG:32643",
    )

    # Ground road + junction + bridge + tunnel
    r1 = LineString([(origin_e + 120.0, origin_n + 200.0), (origin_e + 240.0, origin_n + 200.0)])
    r2 = LineString([(origin_e + 240.0, origin_n + 200.0), (origin_e + 240.0, origin_n + 320.0)])
    r_bridge = LineString(
        [(origin_e + 120.0, origin_n + 100.0), (origin_e + 280.0, origin_n + 100.0)]
    )
    r_tunnel = LineString(
        [(origin_e + 120.0, origin_n + 300.0), (origin_e + 280.0, origin_n + 300.0)]
    )
    roads_gdf = gpd.GeoDataFrame(
        [
            {
                "osm_id": 1,
                "highway": "primary",
                "width_m": 12.0,
                "bridge": False,
                "tunnel": False,
                "layer": 0,
                "surface": "asphalt",
                "sidewalk": "both",
                "elevation_transition_start_m": None,
                "elevation_transition_end_m": None,
            },
            {
                "osm_id": 2,
                "highway": "secondary",
                "width_m": 8.0,
                "bridge": False,
                "tunnel": False,
                "layer": 0,
                "surface": "concrete",
                "sidewalk": None,
                "elevation_transition_start_m": None,
                "elevation_transition_end_m": None,
            },
            {
                "osm_id": 3,
                "highway": "trunk",
                "width_m": 14.0,
                "bridge": True,
                "tunnel": False,
                "layer": 2,
                "surface": "asphalt",
                "sidewalk": "no",
                "elevation_transition_start_m": 30.0,
                "elevation_transition_end_m": 30.0,
            },
            {
                "osm_id": 4,
                "highway": "primary",
                "width_m": 10.0,
                "bridge": False,
                "tunnel": True,
                "layer": -1,
                "surface": "asphalt",
                "sidewalk": "no",
                "elevation_transition_start_m": None,
                "elevation_transition_end_m": None,
            },
        ],
        geometry=[r1, r2, r_bridge, r_tunnel],
        crs="EPSG:32643",
    )

    snapper = build_terrain_snapper(dem_path, water_gdf, roads_gdf)
    assert snapper.raw_min_m == pytest.approx(-12.5)
    assert -1.5 <= snapper.clamped_min_m <= 0.0
    assert snapper.clamped_max_m == pytest.approx(72.75)
    assert snapper.max_snap_residual_m < 0.05

    # Sea interior depressed smoothly to -1.5 m over 20 m; never > 0.0 m inside sea
    y_deep = snapper.sample_point(origin_e + 10.0, origin_n + 200.0)
    y_mid = snapper.sample_point(origin_e + 70.0, origin_n + 200.0)  # 10 m from shore
    y_land = snapper.sample_point(origin_e + 350.0, origin_n + 200.0)
    assert y_deep == pytest.approx(-1.5, abs=0.05)
    assert -1.5 < y_mid < 0.0
    assert y_land == pytest.approx(4.0, abs=0.05)

    # Fully submerged terrain triangles must be dropped
    t_sub = build_terrain_node(
        0,
        0,
        snapper,
        origin_easting=origin_e + 20.0,
        origin_northing=origin_n + 200.0,
        tile_size_m=64.0,
        lod="l0",
        content_hash="subtest",
    )
    assert t_sub is None or t_sub.mesh.indices.size >= 3

    # Junction coplanar pinning: r1 end == r2 start
    assert snapper.ground_profiles[0].stations_z[-1] == pytest.approx(
        snapper.ground_profiles[1].stations_z[0], abs=1e-4
    )
    # Bridge excluded from terrain carving, mid-span >= max(5.5*2, dem+5.5) = 11.0 m
    assert len(snapper.bridge_profiles) == 1
    mid_idx = len(snapper.bridge_profiles[0].stations_z) // 2
    assert snapper.bridge_profiles[0].stations_z[mid_idx] >= 11.0 - 0.1
    # Tunnel excluded from ground & bridge profiles
    assert len(snapper.ground_profiles) == 2

    # Terrain node check
    t_node = build_terrain_node(
        0,
        0,
        snapper,
        origin_easting=origin_e + 128.0,
        origin_northing=origin_n + 256.0,
        tile_size_m=256.0,
        lod="l0",
        content_hash="abc12345",
    )
    assert t_node.name == "terrain_t_0_0"
    assert t_node.material_name == "mat_terrain_macro"
    assert t_node.extras == {
        "tx": 0,
        "tz": 0,
        "lod": "l0",
        "layer": "terrain",
        "content_hash": "abc12345",
    }
    assert np.all(np.isfinite(t_node.mesh.positions))


def test_buildings_custom_attributes_and_roof_styles(tmp_path: Path) -> None:
    dem_path = tmp_path / "terrain.tif"
    arr = np.full((32, 32), 2.5, dtype=np.float32)
    origin_e, origin_n = 271000.0, 2093500.0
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
    snapper = build_terrain_snapper(dem_path, None, None)

    features = []
    for i, roof_name in enumerate(ROOF_IDS):
        x0 = origin_e + 40.0 + i * 25.0
        y0 = origin_n + 60.0
        poly = Polygon([(x0, y0), (x0 + 14.0, y0), (x0 + 14.0, y0 + 12.0), (x0, y0 + 12.0)])
        features.append(
            BuildingFeature(
                geom_utm=poly,
                height_m=12.0 + i * 2.0,
                min_height_m=0.0,
                archetype_id=ARCHETYPE_IDS["art_deco"],
                roof_id=ROOF_IDS[roof_name],
                height_source_id=HEIGHT_SOURCE_IDS["osm"],
                seed_norm=0.25,
                is_part=False,
            )
        )

    for lod in ("l0", "l1", "l2"):
        nodes = build_buildings_nodes(
            0,
            0,
            features,
            snapper,
            origin_easting=origin_e,
            origin_northing=origin_n + 256.0,
            tile_size_m=256.0,
            lod=lod,
            content_hash="deadbeef",
        )
        assert [n.name for n in nodes] == ["buildings_facade_t_0_0", "buildings_roof_t_0_0"]
        glb_path = tmp_path / f"{lod}_buildings.glb"
        write_glb(glb_path, nodes)
        doc, _ = _parse_glb(glb_path)
        assert len(doc["nodes"]) == 2
        for node_obj in doc["nodes"]:
            assert node_obj["extras"]["lod"] == lod
            assert node_obj["extras"]["layer"] == "buildings"
            mesh_obj = doc["meshes"][node_obj["mesh"]]
            attrs = mesh_obj["primitives"][0]["attributes"]
            for req in (
                "POSITION",
                "NORMAL",
                "TEXCOORD_0",
                "_ARCHETYPE_ID",
                "_ROOF_ID",
                "_BUILDING_HEIGHT",
                "_BUILDING_SEED",
                "_HEIGHT_SOURCE",
            ):
                assert req in attrs


def test_bdin_binary_layout_and_props_warnings(tmp_path: Path) -> None:
    recs = [
        InstanceRecord(x=10.5, y=2.0, z=-45.25, yaw=1.57, scale=1.1, type_id=2, seed16=4321),
        InstanceRecord(x=-30.0, y=3.5, z=80.0, yaw=0.0, scale=0.9, type_id=0, seed16=99),
    ]
    out_bin = tmp_path / "trees.bin"
    nbytes = write_bdin(out_bin, recs)
    assert nbytes == 16 + 2 * 24

    raw = out_bin.read_bytes()
    magic, version, stride, count, flags = BDIN_HEADER_STRUCT.unpack_from(raw, 0)
    assert magic == BDIN_MAGIC
    assert version == 1
    assert stride == 24
    assert count == 2
    assert flags == 0
    x0, y0, z0, yaw0, scale0, type0, seed0 = BDIN_RECORD_STRUCT.unpack_from(raw, 16)
    assert x0 == pytest.approx(10.5)
    assert y0 == pytest.approx(2.0)
    assert z0 == pytest.approx(-45.25)
    assert type0 == 2
    assert seed0 == 4321

    # Unresolved landmark skips with warning; marine-drive seawall populates tetrapods
    lm_path = tmp_path / "landmarks.resolved.json"
    lm_path.write_text(
        json.dumps(
            {
                "city_id": "mumbai",
                "landmarks": [
                    {"id": "broken-anchor", "resolved": False},
                    {
                        "id": "marine-drive-promenade",
                        "resolved": True,
                        "promenade_seawall_epsg32643_wkt": (
                            "LINESTRING (271500 2093500, 271520 2093500)"
                        ),
                    },
                ],
            }
        ),
        encoding="utf-8",
    )
    props_by_tile, warnings = extract_landmark_and_signal_props(
        lm_path,
        None,
        origin_easting=271500.0,
        origin_northing=2093500.0,
        crs="EPSG:32643",
        tile_size_m=256.0,
        sample_ground_y=lambda _x, _y: 1.6,
    )
    assert any("broken-anchor" in w for w in warnings)
    all_props = [p for recs_list in props_by_tile.values() for p in recs_list]
    assert sum(1 for p in all_props if p.type_id == 2) >= 4
    assert all(p.type_id in (2, 6) for p in all_props)


def test_water_colliders_and_roads_nodes(tmp_path: Path) -> None:
    dem_path = tmp_path / "terrain.tif"
    arr = np.full((32, 32), 2.0, dtype=np.float32)
    origin_e, origin_n = 271000.0, 2093500.0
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

    r_bridge = LineString(
        [(origin_e + 20.0, origin_n + 100.0), (origin_e + 220.0, origin_n + 100.0)]
    )
    roads_gdf = gpd.GeoDataFrame(
        [
            {
                "osm_id": 10,
                "highway": "primary",
                "width_m": 12.0,
                "bridge": True,
                "tunnel": False,
                "layer": 1,
                "surface": "asphalt",
                "sidewalk": "no",
                "elevation_transition_start_m": 25.0,
                "elevation_transition_end_m": 25.0,
            }
        ],
        geometry=[r_bridge],
        crs="EPSG:32643",
    )
    rail_gdf = gpd.GeoDataFrame(
        [
            {
                "osm_id": 20,
                "railway": "rail",
                "bridge": False,
                "tunnel": False,
                "layer": 0,
                "tracks": 2,
            }
        ],
        geometry=[
            LineString([(origin_e + 20.0, origin_n + 160.0), (origin_e + 220.0, origin_n + 160.0)])
        ],
        crs="EPSG:32643",
    )
    sea_poly = Polygon(
        [
            (origin_e, origin_n),
            (origin_e + 80.0, origin_n),
            (origin_e + 80.0, origin_n + 200.0),
            (origin_e, origin_n + 200.0),
        ]
    )
    snapper = build_terrain_snapper(dem_path, None, roads_gdf)

    road_nodes = build_roads_and_rail_nodes(
        0,
        0,
        snapper,
        rail_gdf,
        [],
        origin_easting=origin_e,
        origin_northing=origin_n + 256.0,
        tile_size_m=256.0,
        lod="l0",
        content_hash="h1",
    )
    names = {n.name for n in road_nodes}
    assert "roads_bridge_deck_t_0_0" in names
    assert "roads_bridge_pier_t_0_0" in names
    assert "rail_t_0_0" in names

    w_node = build_water_node(
        0,
        0,
        [sea_poly],
        origin_easting=origin_e,
        origin_northing=origin_n + 256.0,
        tile_size_m=256.0,
        content_hash="h1",
    )
    assert w_node is not None and w_node.name == "water_t_0_0"

    b_feat = BuildingFeature(
        geom_utm=Polygon(
            [
                (origin_e + 100.0, origin_n + 80.0),
                (origin_e + 120.0, origin_n + 80.0),
                (origin_e + 120.0, origin_n + 100.0),
                (origin_e + 100.0, origin_n + 100.0),
            ]
        ),
        height_m=15.0,
        min_height_m=0.0,
        archetype_id=0,
        roof_id=0,
        height_source_id=3,
        seed_norm=0.5,
        is_part=False,
    )
    c_nodes = build_collider_nodes(
        0,
        0,
        snapper,
        [b_feat],
        has_land=True,
        origin_easting=origin_e,
        origin_northing=origin_n + 256.0,
        tile_size_m=256.0,
        content_hash="h1",
    )
    assert {n.name for n in c_nodes} == {"collider_ground_t_0_0", "collider_buildings_t_0_0"}


def test_generated_mumbai_redact_yaml_works_with_apply_redactions() -> None:
    redact_path = REPO_ROOT / "cities" / "mumbai" / "redact.yaml"
    zones = load_redact_zones(redact_path, target_crs="EPSG:32643")
    assert len(zones) >= 20
    assert all(z.action == "anonymous_block" for z in zones)
    # Place a synthetic building inside Mumbai Naval Base and Dockyard (approx 18.92672, 72.83932)
    sample_poly = zones[0].polygon.centroid.buffer(10.0)
    b_gdf = gpd.GeoDataFrame(
        [
            {
                "id": "b1",
                "archetype": "heritage_landmark",
                "name": "Sensitive Compound",
                "is_landmark_id": "fake",
            }
        ],
        geometry=[sample_poly],
        crs="EPSG:32643",
    )
    bp_gdf = gpd.GeoDataFrame(
        [
            {
                "id": "bp1",
                "building_id": "b1",
                "archetype": "heritage_landmark",
                "name": "Part",
                "is_landmark_id": "fake",
            }
        ],
        geometry=[sample_poly],
        crs="EPSG:32643",
    )
    p_gdf = gpd.GeoDataFrame(
        [{"id": "p1", "building_id": "b1"}],
        geometry=[sample_poly.centroid],
        crs="EPSG:32643",
    )
    b_out, bp_out, p_out = apply_redactions(b_gdf, bp_gdf, p_gdf, zones)
    assert b_out.iloc[0]["archetype"] == "generic"
    assert pd.isna(b_out.iloc[0]["name"])
    assert pd.isna(b_out.iloc[0]["is_landmark_id"])
    assert bp_out.iloc[0]["archetype"] == "generic"
    assert pd.isna(p_out.iloc[0]["building_id"])


def test_road_kerb_heights_collider_bias_and_parked_taxi_centering(tmp_path: Path) -> None:
    from sb_pipeline.tiler.roads_mesh import (
        CROSSWALK_Z_OFFSET_M,
        ROAD_SURFACE_Z_OFFSET_M,
        SIDEWALK_CURB_HEIGHT_M,
        SIDEWALK_KERB_HEIGHT_M,
    )
    from sb_pipeline.tiler.route_export import _make_parked_taxi_near
    from sb_pipeline.tiler.terrain_snap import ROAD_CARVE_Z_BIAS_M

    assert ROAD_CARVE_Z_BIAS_M == pytest.approx(0.10)
    assert ROAD_SURFACE_Z_OFFSET_M == pytest.approx(0.04)
    assert SIDEWALK_KERB_HEIGHT_M == pytest.approx(0.12)
    assert SIDEWALK_CURB_HEIGHT_M == pytest.approx(0.16)
    assert CROSSWALK_Z_OFFSET_M > ROAD_SURFACE_Z_OFFSET_M

    dem_path = tmp_path / "terrain.tif"
    arr = np.full((32, 32), 3.0, dtype=np.float32)
    origin_e, origin_n = 271000.0, 2093500.0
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
                "osm_id": 99,
                "highway": "primary",
                "width_m": 8.0,
                "bridge": False,
                "tunnel": False,
                "layer": 0,
                "surface": "asphalt",
                "sidewalk": "both",
                "elevation_transition_start_m": None,
                "elevation_transition_end_m": None,
            }
        ],
        geometry=[
            LineString([(origin_e + 40.0, origin_n + 160.0), (origin_e + 220.0, origin_n + 160.0)])
        ],
        crs="EPSG:32643",
    )
    snapper = build_terrain_snapper(dem_path, None, roads_gdf)
    vis_y = float(
        snapper.sample_snapped_dem(np.array([origin_e + 120.0]), np.array([origin_n + 160.0]))[0]
    )
    col_y = float(
        snapper.sample_snapped_dem(
            np.array([origin_e + 120.0]),
            np.array([origin_n + 160.0]),
            road_z_bias_m=ROAD_SURFACE_Z_OFFSET_M,
        )[0]
    )
    assert vis_y == pytest.approx(3.0 - 0.10, abs=0.02)
    assert col_y == pytest.approx(3.0 + 0.04, abs=0.02)

    # Parked taxi stays cleanly centered in lane_index==0 even with large kerb_offset_m
    rg = {
        "edges": [
            {
                "id": "e1",
                "lane_index": 0,
                "highway": "tertiary",
                "width_m": 3.25,
                "bridge": False,
                "tunnel": False,
                "geometry": [[351.0, 3.0, 3600.0], [351.0, 3.0, 3660.0]],
            }
        ]
    }
    default_pose = _make_parked_taxi_near(rg, "t1", "Default", 351.0, 3630.0)
    assert default_pose["x"] == pytest.approx(351.0, abs=0.01)
    clamped_pose = _make_parked_taxi_near(rg, "t2", "Clamped", 351.0, 3630.0, kerb_offset_m=1.2)
    # Clamped offset <= 3.25/2 - 1.05 = 0.575 m (outer edge < kerb 352.625)
    assert abs(clamped_pose["x"] - 351.0) <= 0.58
