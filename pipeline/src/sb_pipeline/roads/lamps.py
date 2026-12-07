"""Street lamp extraction (OSM) and procedural placement along lit arterial roads."""

from __future__ import annotations

import math
from typing import Any

import geopandas as gpd
import pandas as pd
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree

from sb_pipeline.contracts import CityConfig, LampRecord
from sb_pipeline.roads.defaults import (
    LAMP_HIGHWAY_TIER,
    classify_lamp_style,
    normalize_yaw_rad,
    stable_seed_u32,
)
from sb_pipeline.roads.extract import OsmExtractedData


def _yaw_toward_road(lamp_pt: tuple[float, float], road_line: LineString) -> float:
    """Compute yaw in radians (``[0, 2*pi)``) pointing from lamp toward nearest point on road."""
    nearest_pt = road_line.interpolate(road_line.project(Point(lamp_pt)))
    dx = nearest_pt.x - lamp_pt[0]
    dy = nearest_pt.y - lamp_pt[1]
    if abs(dx) < 1e-6 and abs(dy) < 1e-6:
        return 0.0
    return normalize_yaw_rad(math.atan2(dy, dx))


def build_lamps_gdf(
    data: OsmExtractedData,
    roads_gdf: gpd.GeoDataFrame,
    city: CityConfig,
) -> gpd.GeoDataFrame:
    """Merge OSM ``highway=street_lamp`` nodes with procedural lamps on ``lit=yes`` roads."""
    crs = city.crs
    spacing_by_tier = {
        "primary": float(city.street_lamps.primary_spacing_m),
        "secondary": float(city.street_lamps.secondary_spacing_m),
        "tertiary": float(city.street_lamps.tertiary_spacing_m),
    }
    setback_m = float(city.street_lamps.setback_m)

    records: list[dict[str, Any]] = []
    points_geom: list[Point] = []
    placed_coords: list[tuple[float, float]] = []

    road_geoms = list(roads_gdf.geometry) if len(roads_gdf) > 0 else []
    road_tree = STRtree(road_geoms) if road_geoms else None

    # 1. OSM street_lamp nodes
    for lamp in sorted(data.osm_lamps, key=lambda item: item.osm_id):
        pt = Point(lamp.easting, lamp.northing)
        road_osm_id: int | None = None
        road_name: str | None = None
        road_hw: str | None = None
        road_lanes = 2
        yaw = 0.0

        if road_tree is not None:
            nearest_idx = int(road_tree.nearest(pt))
            nearest_line = road_geoms[nearest_idx]
            if pt.distance(nearest_line) <= 35.0:
                row = roads_gdf.iloc[nearest_idx]
                road_osm_id = int(row["osm_id"])
                road_name = row["name"] if pd.notna(row["name"]) else None
                road_hw = str(row["highway"])
                road_lanes = int(row["lanes"])
                yaw = _yaw_toward_road((lamp.easting, lamp.northing), nearest_line)

        style, height_m = classify_lamp_style(
            road_name=road_name,
            highway=road_hw,
            lanes=road_lanes,
            osm_lamp_type=lamp.lamp_type,
        )
        lamp_id = f"osm-lamp-{lamp.osm_id}"
        rec = LampRecord(
            id=lamp_id,
            x=round(lamp.easting, 3),
            y=round(lamp.northing, 3),
            yaw_rad=round(yaw, 6),
            height_m=height_m,
            style=style,
            source="osm",
            road_osm_id=road_osm_id,
            seed=stable_seed_u32(lamp_id),
        )
        records.append(rec.model_dump())
        points_geom.append(pt)
        placed_coords.append((rec.x, rec.y))

    # 2. Procedural lamps along lit=yes primary/secondary/tertiary (and trunk/motorway) roads
    cell_size = 15.0
    spatial_grid: dict[tuple[int, int], list[tuple[float, float]]] = {}

    def _register_coord(x: float, y: float) -> None:
        gx, gy = int(math.floor(x / cell_size)), int(math.floor(y / cell_size))
        spatial_grid.setdefault((gx, gy), []).append((x, y))

    def _has_nearby_lamp(x: float, y: float, min_dist_m: float) -> bool:
        r_cells = int(math.ceil(min_dist_m / cell_size)) + 1
        gx, gy = int(math.floor(x / cell_size)), int(math.floor(y / cell_size))
        min_d2 = min_dist_m * min_dist_m
        for ix in range(gx - r_cells, gx + r_cells + 1):
            for iy in range(gy - r_cells, gy + r_cells + 1):
                for ox, oy in spatial_grid.get((ix, iy), ()):
                    dx = ox - x
                    dy = oy - y
                    if dx * dx + dy * dy < min_d2:
                        return True
        return False

    for px, py in placed_coords:
        _register_coord(px, py)

    if len(roads_gdf) > 0:
        lit_roads = roads_gdf[roads_gdf["lit"].astype(bool)]
        for row_idx in range(len(lit_roads)):
            row = lit_roads.iloc[row_idx]
            hw = str(row["highway"])
            tier = LAMP_HIGHWAY_TIER.get(hw)
            if tier is None:
                continue

            spacing_m = spacing_by_tier[tier]
            min_dedupe_dist = spacing_m * 0.4
            line: LineString = row.geometry
            length_m = float(line.length)
            if length_m < spacing_m * 0.5:
                continue

            road_osm_id = int(row["osm_id"])
            road_name = row["name"] if pd.notna(row["name"]) else None
            lanes = int(row["lanes"])
            width_m = float(row["width_m"])
            oneway = bool(row["oneway"])
            style, height_m = classify_lamp_style(
                road_name=road_name,
                highway=hw,
                lanes=lanes,
            )

            # Median twin lamps on wide undivided/divided multi-lane arterials (except Marine Drive)
            if style == "arterial_twin" and not oneway and width_m >= 12.0:
                lateral_offsets = [0.0]
            elif width_m >= 10.0 and not oneway:
                off = 0.5 * width_m + setback_m
                lateral_offsets = [off, -off]
            else:
                off = 0.5 * width_m + setback_m
                lateral_offsets = [off]

            n_steps = max(1, int(math.floor(length_m / spacing_m)))
            start_dist = 0.5 * (length_m - (n_steps - 1) * spacing_m)
            for step in range(n_steps):
                d = start_dist + step * spacing_m
                center_pt = line.interpolate(d)
                d_prev = max(0.0, d - 0.5)
                d_next = min(length_m, d + 0.5)
                p_prev = line.interpolate(d_prev)
                p_next = line.interpolate(d_next)
                tx = p_next.x - p_prev.x
                ty = p_next.y - p_prev.y
                tlen = math.hypot(tx, ty)
                if tlen < 1e-6:
                    continue
                tx /= tlen
                ty /= tlen
                # Left normal in UTM (x east, y north): (-ty, tx)
                nx, ny = -ty, tx

                for side_idx, lat_off in enumerate(lateral_offsets):
                    lx = round(center_pt.x + nx * lat_off, 3)
                    ly = round(center_pt.y + ny * lat_off, 3)
                    if not data.clip_box_utm.contains(Point(lx, ly)):
                        continue
                    if _has_nearby_lamp(lx, ly, min_dedupe_dist):
                        continue

                    if abs(lat_off) < 1e-6:
                        yaw = normalize_yaw_rad(math.atan2(ty, tx))
                    else:
                        yaw = normalize_yaw_rad(math.atan2(center_pt.y - ly, center_pt.x - lx))

                    lamp_id = f"proc-lamp-{road_osm_id}-{row_idx}-{step}-{side_idx}"
                    rec = LampRecord(
                        id=lamp_id,
                        x=lx,
                        y=ly,
                        yaw_rad=round(yaw, 6),
                        height_m=height_m,
                        style=style,
                        source="procedural",
                        road_osm_id=road_osm_id,
                        seed=stable_seed_u32(lamp_id),
                    )
                    records.append(rec.model_dump())
                    points_geom.append(Point(lx, ly))
                    _register_coord(lx, ly)

    if not records:
        empty_cols = list(LampRecord.model_fields.keys())
        df = pd.DataFrame(columns=empty_cols)
        return gpd.GeoDataFrame(df, geometry=gpd.GeoSeries([], crs=crs), crs=crs)

    gdf = gpd.GeoDataFrame(records, geometry=points_geom, crs=crs)
    gdf["x"] = gdf["x"].astype("float64")
    gdf["y"] = gdf["y"].astype("float64")
    gdf["yaw_rad"] = gdf["yaw_rad"].astype("float64")
    gdf["height_m"] = gdf["height_m"].astype("float64")
    gdf["road_osm_id"] = pd.array(gdf["road_osm_id"], dtype="Int64")
    gdf["seed"] = gdf["seed"].astype("int64")
    return gdf
