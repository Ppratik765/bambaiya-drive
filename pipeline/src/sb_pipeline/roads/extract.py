"""Extract roads, rail, signals, crossings, lamps, and turn restrictions from OSM PBF."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import osmium
import pandas as pd
from pyproj import Transformer
from shapely.geometry import LineString, MultiLineString, Polygon, box

from sb_pipeline.contracts import (
    BBox,
    HighwayClass,
    RailRecord,
    RailwayClass,
    RoadRecord,
    TurnRestrictionKind,
)
from sb_pipeline.roads.defaults import (
    DRIVABLE_HIGHWAY_CLASSES,
    compute_elevation_transitions,
    normalize_highway,
    normalize_railway,
    parse_bool_flag,
    parse_gauge_mm,
    parse_lanes,
    parse_layer,
    parse_lit,
    parse_maxspeed_kph,
    parse_oneway,
    parse_sidewalk,
    parse_tracks,
    parse_turn_restriction,
    parse_width_m,
)


@dataclass(frozen=True, slots=True)
class RawRoadWay:
    """Extracted OSM road way prior to graph splitting and parquet serialization."""

    osm_id: int
    node_ids: tuple[int, ...]
    coords_utm: tuple[tuple[float, float], ...]
    highway: HighwayClass
    name: str | None
    name_hi: str | None
    name_mr: str | None
    lanes: int
    oneway: bool
    maxspeed_kph: int
    surface: str | None
    lit: bool
    bridge: bool
    tunnel: bool
    layer: int
    width_m: float
    sidewalk: str | None
    junction: str | None
    ref: str | None

    @property
    def is_drivable(self) -> bool:
        """Whether motor vehicles can travel along this road class."""
        return self.highway in DRIVABLE_HIGHWAY_CLASSES


@dataclass(frozen=True, slots=True)
class RawRailWay:
    """Extracted OSM railway way."""

    osm_id: int
    coords_utm: tuple[tuple[float, float], ...]
    railway: RailwayClass
    name: str | None
    name_hi: str | None
    name_mr: str | None
    line: str | None
    electrified: bool
    bridge: bool
    tunnel: bool
    layer: int
    gauge_mm: int | None
    tracks: int


@dataclass(frozen=True, slots=True)
class RawSignalNode:
    """Extracted OSM traffic_signals node."""

    osm_id: int
    easting: float
    northing: float


@dataclass(frozen=True, slots=True)
class RawCrossingNode:
    """Extracted OSM pedestrian crossing node."""

    osm_id: int
    easting: float
    northing: float
    controlled: bool


@dataclass(frozen=True, slots=True)
class RawLampNode:
    """Extracted OSM highway=street_lamp node."""

    osm_id: int
    easting: float
    northing: float
    lamp_type: str | None


@dataclass(frozen=True, slots=True)
class RawRestriction:
    """Extracted OSM turn restriction relation."""

    osm_id: int
    restriction: TurnRestrictionKind
    from_way_id: int
    via_node_id: int
    to_way_id: int


@dataclass(frozen=True, slots=True)
class OsmExtractedData:
    """All road/rail/graph/lamp primitives extracted from an OSM PBF."""

    roads: list[RawRoadWay]
    rails: list[RawRailWay]
    signals: dict[int, RawSignalNode]
    crossings: dict[int, RawCrossingNode]
    osm_lamps: list[RawLampNode]
    restrictions: list[RawRestriction]
    clip_box_utm: Polygon


def build_utm_clip_box(bbox: BBox, *, margin_m: float, crs: str) -> Polygon:
    """Build an axis-aligned UTM clipping box around ``bbox`` expanded by ``margin_m``."""
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    corners = [
        to_utm.transform(bbox.west, bbox.south),
        to_utm.transform(bbox.east, bbox.south),
        to_utm.transform(bbox.west, bbox.north),
        to_utm.transform(bbox.east, bbox.north),
    ]
    xs = [c[0] for c in corners]
    ys = [c[1] for c in corners]
    return box(min(xs) - margin_m, min(ys) - margin_m, max(xs) + margin_m, max(ys) + margin_m)


def _clean_tag(tags: dict[str, str], key: str) -> str | None:
    val = tags.get(key)
    if val is None:
        return None
    stripped = val.strip()
    return stripped if stripped else None


def _explode_linestrings(geom: Any, min_length_m: float = 0.5) -> list[LineString]:
    if geom is None or geom.is_empty:
        return []
    if isinstance(geom, LineString):
        return [geom] if geom.length >= min_length_m else []
    if isinstance(geom, MultiLineString):
        return [part for part in geom.geoms if part.length >= min_length_m]
    if hasattr(geom, "geoms"):
        out: list[LineString] = []
        for part in geom.geoms:
            out.extend(_explode_linestrings(part, min_length_m=min_length_m))
        return out
    return []


def extract_from_pbf(
    pbf_path: Path,
    bbox: BBox,
    *,
    crs: str = "EPSG:32643",
    margin_m: float = 450.0,
) -> OsmExtractedData:
    """Stream-extract roads, rail, signals, crossings, lamps, and restrictions from PBF."""
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    clip_box = build_utm_clip_box(bbox, margin_m=margin_m, crs=crs)
    minx, miny, maxx, maxy = clip_box.bounds

    roads: list[RawRoadWay] = []
    rails: list[RawRailWay] = []
    signals: dict[int, RawSignalNode] = {}
    crossings: dict[int, RawCrossingNode] = {}
    osm_lamps: list[RawLampNode] = []
    restrictions: list[RawRestriction] = []

    def _in_clip(easting: float, northing: float) -> bool:
        return minx <= easting <= maxx and miny <= northing <= maxy

    for obj in osmium.FileProcessor(str(pbf_path)).with_locations():
        if obj.is_node():
            loc = obj.location
            if not loc.valid():
                continue
            tags = dict(obj.tags)
            hw = tags.get("highway", "").strip().lower()
            has_crossing = hw == "crossing" or "crossing" in tags
            is_signal = hw == "traffic_signals"
            is_lamp = hw == "street_lamp"
            if not (has_crossing or is_signal or is_lamp):
                continue
            easting, northing = to_utm.transform(loc.lon, loc.lat)
            if not _in_clip(easting, northing):
                continue
            if is_signal:
                signals[obj.id] = RawSignalNode(osm_id=obj.id, easting=easting, northing=northing)
            if has_crossing:
                cx_val = tags.get("crossing", "").strip().lower()
                controlled = (
                    is_signal
                    or cx_val == "traffic_signals"
                    or tags.get("crossing:signals", "").strip().lower() in {"yes", "true", "1"}
                )
                crossings[obj.id] = RawCrossingNode(
                    osm_id=obj.id,
                    easting=easting,
                    northing=northing,
                    controlled=controlled,
                )
            if is_lamp:
                osm_lamps.append(
                    RawLampNode(
                        osm_id=obj.id,
                        easting=easting,
                        northing=northing,
                        lamp_type=_clean_tag(tags, "lamp_type") or _clean_tag(tags, "lamp:type"),
                    )
                )

        elif obj.is_way():
            tags = dict(obj.tags)
            hw_class = normalize_highway(tags.get("highway"))
            rw_class = normalize_railway(tags.get("railway"))
            if hw_class is None and rw_class is None:
                continue

            node_ids: list[int] = []
            lons: list[float] = []
            lats: list[float] = []
            for nd in obj.nodes:
                if nd.location.valid():
                    node_ids.append(nd.ref)
                    lons.append(nd.lon)
                    lats.append(nd.lat)

            if len(node_ids) < 2:
                continue

            eastings, northings = to_utm.transform(lons, lats)
            coords = tuple(
                zip((float(e) for e in eastings), (float(n) for n in northings), strict=True)
            )

            if hw_class is not None:
                junction = _clean_tag(tags, "junction")
                oneway, reverse_geom = parse_oneway(tags, hw_class, junction)
                if reverse_geom:
                    node_ids.reverse()
                    coords = tuple(reversed(coords))
                lanes = parse_lanes(tags, hw_class, oneway)
                maxspeed = parse_maxspeed_kph(tags, hw_class)
                bridge = parse_bool_flag(tags.get("bridge")) or tags.get("man_made") == "bridge"
                tunnel = parse_bool_flag(tags.get("tunnel"))
                layer = parse_layer(tags, bridge, tunnel)
                width_m = parse_width_m(tags, hw_class, lanes)
                roads.append(
                    RawRoadWay(
                        osm_id=obj.id,
                        node_ids=tuple(node_ids),
                        coords_utm=coords,
                        highway=hw_class,
                        name=_clean_tag(tags, "name") or _clean_tag(tags, "name:en"),
                        name_hi=_clean_tag(tags, "name:hi"),
                        name_mr=_clean_tag(tags, "name:mr"),
                        lanes=lanes,
                        oneway=oneway,
                        maxspeed_kph=maxspeed,
                        surface=_clean_tag(tags, "surface"),
                        lit=parse_lit(tags),
                        bridge=bridge,
                        tunnel=tunnel,
                        layer=layer,
                        width_m=width_m,
                        sidewalk=parse_sidewalk(tags),
                        junction=junction,
                        ref=_clean_tag(tags, "ref"),
                    )
                )

            if rw_class is not None:
                bridge = parse_bool_flag(tags.get("bridge"))
                tunnel = parse_bool_flag(tags.get("tunnel"))
                layer = parse_layer(tags, bridge, tunnel)
                elec_raw = tags.get("electrified")
                electrified = (
                    parse_bool_flag(elec_raw)
                    if elec_raw is not None
                    else rw_class in {"subway", "light_rail", "monorail", "tram"}
                )
                rails.append(
                    RawRailWay(
                        osm_id=obj.id,
                        coords_utm=coords,
                        railway=rw_class,
                        name=_clean_tag(tags, "name") or _clean_tag(tags, "name:en"),
                        name_hi=_clean_tag(tags, "name:hi"),
                        name_mr=_clean_tag(tags, "name:mr"),
                        line=_clean_tag(tags, "line") or _clean_tag(tags, "route"),
                        electrified=electrified,
                        bridge=bridge,
                        tunnel=tunnel,
                        layer=layer,
                        gauge_mm=parse_gauge_mm(tags, rw_class),
                        tracks=parse_tracks(tags),
                    )
                )

        elif obj.is_relation():
            tags = dict(obj.tags)
            if tags.get("type") != "restriction":
                continue
            r_kind = parse_turn_restriction(tags)
            if r_kind is None:
                continue
            from_ways: list[int] = []
            via_nodes: list[int] = []
            to_ways: list[int] = []
            for m in obj.members:
                if m.role == "from" and m.type == "w":
                    from_ways.append(m.ref)
                elif m.role == "via" and m.type == "n":
                    via_nodes.append(m.ref)
                elif m.role == "to" and m.type == "w":
                    to_ways.append(m.ref)
            if len(from_ways) == 1 and len(via_nodes) == 1 and len(to_ways) == 1:
                restrictions.append(
                    RawRestriction(
                        osm_id=obj.id,
                        restriction=r_kind,
                        from_way_id=from_ways[0],
                        via_node_id=via_nodes[0],
                        to_way_id=to_ways[0],
                    )
                )

    return OsmExtractedData(
        roads=roads,
        rails=rails,
        signals=signals,
        crossings=crossings,
        osm_lamps=osm_lamps,
        restrictions=restrictions,
        clip_box_utm=clip_box,
    )


def build_roads_gdf(
    data: OsmExtractedData,
    *,
    crs: str = "EPSG:32643",
) -> gpd.GeoDataFrame:
    """Clip roads to ``clip_box_utm``, validate against ``RoadRecord``, and build GeoDataFrame."""
    # Map each OSM node ID to whether any ground-level road touches it.
    node_has_ground: dict[int, bool] = {}
    for road in data.roads:
        is_ground = (not road.bridge) and (road.layer <= 0)
        if not is_ground:
            continue
        for nid in road.node_ids:
            node_has_ground[nid] = True

    rows: list[dict[str, Any]] = []
    geoms: list[LineString] = []

    for road in data.roads:
        full_line = LineString(road.coords_utm)
        clipped_parts = _explode_linestrings(full_line.intersection(data.clip_box_utm))
        if not clipped_parts:
            continue

        start_ground = node_has_ground.get(road.node_ids[0], False)
        end_ground = node_has_ground.get(road.node_ids[-1], False)

        for part in clipped_parts:
            start_m, end_m = compute_elevation_transitions(
                length_m=float(part.length),
                bridge=road.bridge,
                layer=road.layer,
                start_connects_ground=start_ground,
                end_connects_ground=end_ground,
            )
            record = RoadRecord(
                osm_id=road.osm_id,
                highway=road.highway,
                name=road.name,
                name_hi=road.name_hi,
                name_mr=road.name_mr,
                lanes=road.lanes,
                oneway=road.oneway,
                maxspeed_kph=road.maxspeed_kph,
                surface=road.surface,
                lit=road.lit,
                bridge=road.bridge,
                tunnel=road.tunnel,
                layer=road.layer,
                width_m=road.width_m,
                sidewalk=road.sidewalk,
                junction=road.junction,
                ref=road.ref,
                elevation_transition_start_m=start_m,
                elevation_transition_end_m=end_m,
            )
            rows.append(record.model_dump())
            geoms.append(part)

    if not rows:
        empty_cols = list(RoadRecord.model_fields.keys())
        df = pd.DataFrame(columns=empty_cols)
        return gpd.GeoDataFrame(df, geometry=gpd.GeoSeries([], crs=crs), crs=crs)

    gdf = gpd.GeoDataFrame(rows, geometry=geoms, crs=crs)
    gdf["osm_id"] = gdf["osm_id"].astype("int64")
    gdf["lanes"] = gdf["lanes"].astype("int32")
    gdf["maxspeed_kph"] = gdf["maxspeed_kph"].astype("int32")
    gdf["layer"] = gdf["layer"].astype("int32")
    gdf["oneway"] = gdf["oneway"].astype("bool")
    gdf["lit"] = gdf["lit"].astype("bool")
    gdf["bridge"] = gdf["bridge"].astype("bool")
    gdf["tunnel"] = gdf["tunnel"].astype("bool")
    gdf["width_m"] = gdf["width_m"].astype("float64")
    return gdf


def build_rail_gdf(
    data: OsmExtractedData,
    *,
    crs: str = "EPSG:32643",
) -> gpd.GeoDataFrame:
    """Clip railways to ``clip_box_utm`` and build a validated GeoDataFrame."""
    rows: list[dict[str, Any]] = []
    geoms: list[LineString] = []

    for rail in data.rails:
        full_line = LineString(rail.coords_utm)
        clipped_parts = _explode_linestrings(full_line.intersection(data.clip_box_utm))
        if not clipped_parts:
            continue
        for part in clipped_parts:
            record = RailRecord(
                osm_id=rail.osm_id,
                railway=rail.railway,
                name=rail.name,
                name_hi=rail.name_hi,
                name_mr=rail.name_mr,
                line=rail.line,
                electrified=rail.electrified,
                bridge=rail.bridge,
                tunnel=rail.tunnel,
                layer=rail.layer,
                gauge_mm=rail.gauge_mm,
                tracks=rail.tracks,
            )
            rows.append(record.model_dump())
            geoms.append(part)

    if not rows:
        empty_cols = list(RailRecord.model_fields.keys())
        df = pd.DataFrame(columns=empty_cols)
        return gpd.GeoDataFrame(df, geometry=gpd.GeoSeries([], crs=crs), crs=crs)

    gdf = gpd.GeoDataFrame(rows, geometry=geoms, crs=crs)
    gdf["osm_id"] = gdf["osm_id"].astype("int64")
    gdf["electrified"] = gdf["electrified"].astype("bool")
    gdf["bridge"] = gdf["bridge"].astype("bool")
    gdf["tunnel"] = gdf["tunnel"].astype("bool")
    gdf["layer"] = gdf["layer"].astype("int32")
    gdf["tracks"] = gdf["tracks"].astype("int32")
    gdf["gauge_mm"] = pd.array(gdf["gauge_mm"], dtype="Int64")
    return gdf
