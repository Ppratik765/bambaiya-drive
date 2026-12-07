"""Pydantic v2 contract models mirroring contracts/*.schema.json."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TrafficSide = Literal["left", "right"]

BuildingHeightSource = Literal["overture", "osm", "google25d", "heuristic"]

BuildingArchetype = Literal[
    "art_deco",
    "victorian_gothic",
    "chawl",
    "midrise_concrete",
    "highrise_glass",
    "informal",
    "industrial",
    "heritage_landmark",
    "religious",
    "generic",
]

BuildingRoof = Literal["flat", "gabled", "hipped", "tarp", "corrugated", "dome"]

HighwayClass = Literal[
    "motorway",
    "trunk",
    "primary",
    "secondary",
    "tertiary",
    "unclassified",
    "residential",
    "service",
    "living_street",
    "pedestrian",
    "footway",
    "cycleway",
    "motorway_link",
    "trunk_link",
    "primary_link",
    "secondary_link",
    "tertiary_link",
    "track",
]

RailwayClass = Literal["rail", "subway", "light_rail", "monorail", "tram", "platform"]

WaterType = Literal[
    "sea",
    "harbour",
    "creek",
    "lake",
    "pond",
    "river",
    "canal",
    "reservoir",
    "basin",
]

WaterSource = Literal["overture", "osm", "derived"]

LandClass = Literal[
    "park",
    "garden",
    "maidan",
    "beach",
    "cemetery",
    "industrial",
    "port",
    "residential",
    "commercial",
    "institutional",
    "military",
    "wetland",
    "forest",
    "grass",
    "recreation",
    "other",
]

LandSource = Literal["overture", "osm"]

TurnRestrictionKind = Literal[
    "no_left_turn",
    "no_right_turn",
    "no_u_turn",
    "no_straight_on",
    "only_left_turn",
    "only_right_turn",
    "only_straight_on",
]

TreeSpeciesClass = Literal[
    "palm",
    "rain_tree",
    "gulmohar",
    "banyan",
    "mangrove",
    "generic_broadleaf",
]

TreeSource = Literal["osm", "canopy_raster", "procedural"]

LampStyle = Literal["marine_drive", "arterial_twin", "street_single", "heritage", "high_mast"]

LampSource = Literal["osm", "procedural", "hand_authored"]

PlaceSource = Literal["overture", "osm"]

TileFileKind = Literal[
    "terrain_glb",
    "buildings_glb",
    "roads_glb",
    "water_glb",
    "collider_glb",
    "trees_bin",
    "lamps_bin",
    "props_bin",
    "roadgraph_json",
    "macrocolor_ktx2",
]

StreamCodec = Literal["aac", "mp3", "hls", "ogg", "opus"]


class ContractModel(BaseModel):
    """Base model enforcing strict contract fields."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class BBox(ContractModel):
    """WGS84 geographic bounding box."""

    south: float = Field(ge=-90, le=90)
    north: float = Field(ge=-90, le=90)
    west: float = Field(ge=-180, le=180)
    east: float = Field(ge=-180, le=180)


class OriginLatLon(ContractModel):
    """City local coordinate origin in WGS84 degrees."""

    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


class StreetLampDefaults(ContractModel):
    """Default spacing and setback parameters for procedural street lamps."""

    primary_spacing_m: float = Field(gt=0)
    secondary_spacing_m: float = Field(gt=0)
    tertiary_spacing_m: float = Field(gt=0)
    setback_m: float = Field(ge=0)


class QualityPreset(ContractModel):
    """Graphics and simulation quality preset."""

    render_scale: float = Field(gt=0, le=2)
    draw_distance_m: float = Field(gt=0)
    shadow_distance_m: float = Field(ge=0)
    shadow_cascades: int = Field(ge=0, le=4)
    traffic_density: float = Field(ge=0, le=1)
    reflections: bool


class QualityPresets(ContractModel):
    """Named runtime quality presets."""

    low: QualityPreset
    medium: QualityPreset
    high: QualityPreset
    ultra: QualityPreset


class ConfigFiles(ContractModel):
    """Relative paths to per-city supplementary config files."""

    landmarks: str = Field(min_length=1)
    redact: str = Field(min_length=1)
    areas: str = Field(min_length=1)


class CityConfig(ContractModel):
    """City configuration schema for cities/<city>.yaml."""

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    v1_slice: str = Field(min_length=1)
    crs: str = Field(pattern=r"^EPSG:[0-9]+$")
    bbox: BBox
    smoke_bbox: BBox
    origin: OriginLatLon
    traffic_side: TrafficSide
    tile_size_m: float = Field(gt=0)
    street_lamps: StreetLampDefaults
    quality_presets: QualityPresets
    config_files: ConfigFiles


class BuildingRecord(ContractModel):
    """Row schema for buildings.parquet and building_parts.parquet."""

    id: str = Field(min_length=1)
    height_m: float = Field(gt=0)
    height_source: BuildingHeightSource
    levels: int | None = Field(ge=0)
    min_height_m: float = Field(ge=0)
    building_class: str | None = Field(alias="class")
    subtype: str | None
    archetype: BuildingArchetype
    roof: BuildingRoof
    is_landmark_id: str | None
    name: str | None
    footprint_area_m2: float = Field(gt=0)
    seed: int = Field(ge=0, le=4294967295)
    is_part: bool = False


class RoadRecord(ContractModel):
    """Row schema for roads.parquet."""

    osm_id: int = Field(ge=1)
    highway: HighwayClass
    name: str | None
    name_hi: str | None
    name_mr: str | None
    lanes: int = Field(ge=1)
    oneway: bool
    maxspeed_kph: int = Field(ge=5, le=140)
    surface: str | None
    lit: bool
    bridge: bool
    tunnel: bool
    layer: int = Field(ge=-5, le=10)
    width_m: float = Field(gt=0)
    sidewalk: str | None
    junction: str | None
    ref: str | None
    elevation_transition_start_m: float | None = Field(default=None, ge=0)
    elevation_transition_end_m: float | None = Field(default=None, ge=0)


class RailRecord(ContractModel):
    """Row schema for rail.parquet."""

    osm_id: int = Field(ge=1)
    railway: RailwayClass
    name: str | None
    name_hi: str | None
    name_mr: str | None
    line: str | None
    electrified: bool
    bridge: bool
    tunnel: bool
    layer: int = Field(ge=-5, le=10)
    gauge_mm: int | None = Field(ge=600)
    tracks: int = Field(ge=1)


class WaterRecord(ContractModel):
    """Row schema for water.parquet."""

    id: str = Field(min_length=1)
    water_type: WaterType
    name: str | None
    source: WaterSource
    is_tidal: bool
    area_m2: float = Field(ge=0)


class LandRecord(ContractModel):
    """Row schema for land.parquet."""

    id: str = Field(min_length=1)
    land_class: LandClass
    name: str | None
    source: LandSource
    area_m2: float = Field(ge=0)


class RoadNode(ContractModel):
    """Graph node in local coordinates."""

    id: str = Field(min_length=1)
    x: float
    y: float
    z: float
    is_junction: bool
    signal_id: str | None


class RoadEdge(ContractModel):
    """Directed lane-level road edge."""

    id: str = Field(min_length=1)
    osm_id: int = Field(ge=1)
    from_node: str = Field(min_length=1)
    to_node: str = Field(min_length=1)
    geometry: list[list[float]] = Field(min_length=2)
    length_m: float = Field(gt=0)
    lanes: int = Field(ge=1)
    lane_index: int = Field(ge=0)
    speed_kph: float = Field(gt=0)
    side: TrafficSide
    highway: str = Field(min_length=1)
    oneway: bool
    layer: int = Field(ge=-5, le=10)
    bridge: bool
    tunnel: bool
    width_m: float = Field(gt=0)


class TrafficSignal(ContractModel):
    """Signalized junction controller timing."""

    id: str = Field(min_length=1)
    node_id: str = Field(min_length=1)
    x: float
    z: float
    cycle_s: float = Field(gt=0)
    green_s: float = Field(gt=0)
    amber_s: float = Field(ge=0)
    phase_offset_s: float = Field(ge=0)


class Crossing(ContractModel):
    """Pedestrian crossing attached to a road edge/node."""

    id: str = Field(min_length=1)
    node_id: str = Field(min_length=1)
    edge_id: str = Field(min_length=1)
    x: float
    z: float
    controlled: bool
    width_m: float = Field(gt=0)


class TurnRestriction(ContractModel):
    """Turn restriction between directed edges at a via node."""

    id: str = Field(min_length=1)
    from_edge: str = Field(min_length=1)
    via_node: str = Field(min_length=1)
    to_edge: str = Field(min_length=1)
    restriction: TurnRestrictionKind


class RoadGraph(ContractModel):
    """Lane-level directed navigation graph."""

    version: int = Field(ge=1)
    city_id: str = Field(min_length=1)
    crs: str = Field(pattern=r"^EPSG:[0-9]+$")
    traffic_side: TrafficSide
    nodes: list[RoadNode]
    edges: list[RoadEdge]
    signals: list[TrafficSignal]
    crossings: list[Crossing]
    turn_restrictions: list[TurnRestriction]


class TreeRecord(ContractModel):
    """Row schema for trees.parquet."""

    id: str = Field(min_length=1)
    x: float
    y: float
    height_m: float = Field(gt=0)
    crown_radius_m: float = Field(gt=0)
    species_class: TreeSpeciesClass
    source: TreeSource
    seed: int = Field(ge=0, le=4294967295)


class LampRecord(ContractModel):
    """Row schema for lamps.parquet."""

    id: str = Field(min_length=1)
    x: float
    y: float
    yaw_rad: float
    height_m: float = Field(gt=0)
    style: LampStyle
    source: LampSource
    road_osm_id: int | None = Field(ge=1)
    seed: int = Field(ge=0, le=4294967295)


class PlaceRecord(ContractModel):
    """Row schema for places.parquet."""

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    name_hi: str | None
    name_mr: str | None
    category: str = Field(min_length=1)
    confidence: float = Field(ge=0, le=1)
    x: float
    y: float
    building_id: str | None
    source: PlaceSource


class TileOrigin(ContractModel):
    """World origin in both WGS84 and projected UTM metres."""

    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    utm_easting: float
    utm_northing: float


class LodThresholds(ContractModel):
    """LOD switch distances and hysteresis in metres."""

    lod0_max_m: float = Field(gt=0)
    lod1_max_m: float = Field(gt=0)
    lod2_max_m: float = Field(gt=0)
    hysteresis_m: float = Field(ge=0)


class TileBoundsIndex(ContractModel):
    """Inclusive min/max tile grid indices."""

    min_tx: int
    max_tx: int
    min_tz: int
    max_tz: int


class TileFile(ContractModel):
    """Single asset file inside a tile LOD payload."""

    kind: TileFileKind
    path: str = Field(min_length=1)
    bytes: int = Field(ge=0)
    sha256: str = Field(pattern=r"^[a-f0-9]{64}$")
    triangles: int | None = Field(default=None, ge=0)


class TileLodPayload(ContractModel):
    """Files belonging to one LOD level of a tile."""

    files: list[TileFile]
    total_bytes: int = Field(ge=0)


class TileLocalBounds(ContractModel):
    """Tile bounds in local world metres."""

    min_x: float
    max_x: float
    min_z: float
    max_z: float


class TileLods(ContractModel):
    """Available LOD payloads for a tile."""

    l0: TileLodPayload
    l1: TileLodPayload | None = None
    l2: TileLodPayload | None = None


class TileEntry(ContractModel):
    """Tile manifest entry."""

    tx: int
    tz: int
    bounds_local: TileLocalBounds
    has_land: bool
    has_water: bool
    lods: TileLods


class TileManifest(ContractModel):
    """Streaming manifest for baked world tiles."""

    version: int = Field(ge=1)
    city_id: str = Field(min_length=1)
    crs: str = Field(pattern=r"^EPSG:[0-9]+$")
    origin: TileOrigin
    tile_size_m: float = Field(gt=0)
    traffic_side: TrafficSide
    content_hash: str = Field(min_length=8)
    lod_thresholds: LodThresholds
    bounds: TileBoundsIndex
    tiles: list[TileEntry]


class RadioStream(ContractModel):
    """Audio stream endpoint metadata."""

    url: str = Field(min_length=1)
    codec: StreamCodec
    bitrate_kbps: int | None = Field(ge=16)
    https: bool
    cors: bool


class RadioStation(ContractModel):
    """Radio station entry in stations.json."""

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    frequency_mhz: float = Field(gt=0)
    tagline: str
    logo_url: str | None
    wordmark_color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    streams: list[RadioStream] = Field(min_length=1)
    now_playing: bool
    enabled: bool
    region: str = Field(min_length=1)


class StationsManifest(ContractModel):
    """Remote radio stations manifest."""

    version: int = Field(ge=1)
    updated_at: str = Field(min_length=1)
    kill_switch: bool
    attribution_notice: str = Field(min_length=1)
    stations: list[RadioStation]


class LandmarkEntry(ContractModel):
    """Hero landmark configuration entry."""

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    osm_name_query: str = Field(min_length=1)
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    importance: int = Field(ge=1, le=10)
    model: str | None
    collision_proxy: str | None
    height_override_m: float | None = Field(gt=0)
    respectful_no_jokes: bool
    notes: str


class LandmarksConfig(ContractModel):
    """Hero landmarks registry schema for cities/<city>/landmarks.yaml."""

    city_id: str = Field(min_length=1)
    landmarks: list[LandmarkEntry] = Field(min_length=1)


CONTRACT_MODELS: dict[str, type[ContractModel]] = {
    "city": CityConfig,
    "buildings": BuildingRecord,
    "roads": RoadRecord,
    "rail": RailRecord,
    "water": WaterRecord,
    "land": LandRecord,
    "roadgraph": RoadGraph,
    "trees": TreeRecord,
    "lamps": LampRecord,
    "places": PlaceRecord,
    "tile-manifest": TileManifest,
    "stations": StationsManifest,
    "landmarks": LandmarksConfig,
}
