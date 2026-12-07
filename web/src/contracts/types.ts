/**
 * TypeScript contract definitions mirroring contracts/*.schema.json.
 * Frozen at M0; changes require an ADR and matching updates to contracts/.
 */

export type TrafficSide = 'left' | 'right';

export type BuildingHeightSource = 'overture' | 'osm' | 'google25d' | 'heuristic';

export type BuildingArchetype =
  | 'art_deco'
  | 'victorian_gothic'
  | 'chawl'
  | 'midrise_concrete'
  | 'highrise_glass'
  | 'informal'
  | 'industrial'
  | 'heritage_landmark'
  | 'religious'
  | 'generic';

export type BuildingRoof = 'flat' | 'gabled' | 'hipped' | 'tarp' | 'corrugated' | 'dome';

export type HighwayClass =
  | 'motorway'
  | 'trunk'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'unclassified'
  | 'residential'
  | 'service'
  | 'living_street'
  | 'pedestrian'
  | 'footway'
  | 'cycleway'
  | 'motorway_link'
  | 'trunk_link'
  | 'primary_link'
  | 'secondary_link'
  | 'tertiary_link'
  | 'track';

export type RailwayClass = 'rail' | 'subway' | 'light_rail' | 'monorail' | 'tram' | 'platform';

export type WaterType =
  'sea' | 'harbour' | 'creek' | 'lake' | 'pond' | 'river' | 'canal' | 'reservoir' | 'basin';

export type WaterSource = 'overture' | 'osm' | 'derived';

export type LandClass =
  | 'park'
  | 'garden'
  | 'maidan'
  | 'beach'
  | 'cemetery'
  | 'industrial'
  | 'port'
  | 'residential'
  | 'commercial'
  | 'institutional'
  | 'military'
  | 'wetland'
  | 'forest'
  | 'grass'
  | 'recreation'
  | 'other';

export type LandSource = 'overture' | 'osm';

export type TurnRestrictionKind =
  | 'no_left_turn'
  | 'no_right_turn'
  | 'no_u_turn'
  | 'no_straight_on'
  | 'only_left_turn'
  | 'only_right_turn'
  | 'only_straight_on';

export type TreeSpeciesClass =
  'palm' | 'rain_tree' | 'gulmohar' | 'banyan' | 'mangrove' | 'generic_broadleaf';

export type TreeSource = 'osm' | 'canopy_raster' | 'procedural';

export type LampStyle =
  'marine_drive' | 'arterial_twin' | 'street_single' | 'heritage' | 'high_mast';

export type LampSource = 'osm' | 'procedural' | 'hand_authored';

export type PlaceSource = 'overture' | 'osm';

export type TileFileKind =
  | 'terrain_glb'
  | 'buildings_glb'
  | 'roads_glb'
  | 'water_glb'
  | 'collider_glb'
  | 'trees_bin'
  | 'lamps_bin'
  | 'props_bin'
  | 'roadgraph_json'
  | 'macrocolor_ktx2';

export type StreamCodec = 'aac' | 'mp3' | 'hls' | 'ogg' | 'opus';

export interface BBox {
  south: number;
  north: number;
  west: number;
  east: number;
}

export interface OriginLatLon {
  lat: number;
  lon: number;
}

export interface StreetLampDefaults {
  primary_spacing_m: number;
  secondary_spacing_m: number;
  tertiary_spacing_m: number;
  setback_m: number;
}

export interface QualityPreset {
  render_scale: number;
  draw_distance_m: number;
  shadow_distance_m: number;
  shadow_cascades: number;
  traffic_density: number;
  reflections: boolean;
}

export interface QualityPresets {
  low: QualityPreset;
  medium: QualityPreset;
  high: QualityPreset;
  ultra: QualityPreset;
}

export interface ConfigFiles {
  landmarks: string;
  redact: string;
  areas: string;
}

export interface CityConfig {
  id: string;
  name: string;
  v1_slice: string;
  crs: string;
  bbox: BBox;
  smoke_bbox: BBox;
  origin: OriginLatLon;
  traffic_side: TrafficSide;
  tile_size_m: number;
  street_lamps: StreetLampDefaults;
  quality_presets: QualityPresets;
  config_files: ConfigFiles;
}

export interface BuildingRecord {
  id: string;
  height_m: number;
  height_source: BuildingHeightSource;
  levels: number | null;
  min_height_m: number;
  class: string | null;
  subtype: string | null;
  archetype: BuildingArchetype;
  roof: BuildingRoof;
  is_landmark_id: string | null;
  name: string | null;
  footprint_area_m2: number;
  seed: number;
  is_part?: boolean;
}

export interface RoadRecord {
  osm_id: number;
  highway: HighwayClass;
  name: string | null;
  name_hi: string | null;
  name_mr: string | null;
  lanes: number;
  oneway: boolean;
  maxspeed_kph: number;
  surface: string | null;
  lit: boolean;
  bridge: boolean;
  tunnel: boolean;
  layer: number;
  width_m: number;
  sidewalk: string | null;
  junction: string | null;
  ref: string | null;
  elevation_transition_start_m?: number | null;
  elevation_transition_end_m?: number | null;
}

export interface RailRecord {
  osm_id: number;
  railway: RailwayClass;
  name: string | null;
  name_hi: string | null;
  name_mr: string | null;
  line: string | null;
  electrified: boolean;
  bridge: boolean;
  tunnel: boolean;
  layer: number;
  gauge_mm: number | null;
  tracks: number;
}

export interface WaterRecord {
  id: string;
  water_type: WaterType;
  name: string | null;
  source: WaterSource;
  is_tidal: boolean;
  area_m2: number;
}

export interface LandRecord {
  id: string;
  land_class: LandClass;
  name: string | null;
  source: LandSource;
  area_m2: number;
}

export interface RoadNode {
  id: string;
  x: number;
  y: number;
  z: number;
  is_junction: boolean;
  signal_id: string | null;
}

export interface RoadEdge {
  id: string;
  osm_id: number;
  from_node: string;
  to_node: string;
  geometry: number[][];
  length_m: number;
  lanes: number;
  lane_index: number;
  speed_kph: number;
  side: TrafficSide;
  highway: string;
  oneway: boolean;
  layer: number;
  bridge: boolean;
  tunnel: boolean;
  width_m: number;
}

export interface TrafficSignal {
  id: string;
  node_id: string;
  x: number;
  z: number;
  cycle_s: number;
  green_s: number;
  amber_s: number;
  phase_offset_s: number;
}

export interface Crossing {
  id: string;
  node_id: string;
  edge_id: string;
  x: number;
  z: number;
  controlled: boolean;
  width_m: number;
}

export interface TurnRestriction {
  id: string;
  from_edge: string;
  via_node: string;
  to_edge: string;
  restriction: TurnRestrictionKind;
}

export interface RoadGraph {
  version: number;
  city_id: string;
  crs: string;
  traffic_side: TrafficSide;
  nodes: RoadNode[];
  edges: RoadEdge[];
  signals: TrafficSignal[];
  crossings: Crossing[];
  turn_restrictions: TurnRestriction[];
}

export interface TreeRecord {
  id: string;
  x: number;
  y: number;
  height_m: number;
  crown_radius_m: number;
  species_class: TreeSpeciesClass;
  source: TreeSource;
  seed: number;
}

export interface LampRecord {
  id: string;
  x: number;
  y: number;
  yaw_rad: number;
  height_m: number;
  style: LampStyle;
  source: LampSource;
  road_osm_id: number | null;
  seed: number;
}

export interface PlaceRecord {
  id: string;
  name: string;
  name_hi: string | null;
  name_mr: string | null;
  category: string;
  confidence: number;
  x: number;
  y: number;
  building_id: string | null;
  source: PlaceSource;
}

export interface TileOrigin {
  lat: number;
  lon: number;
  utm_easting: number;
  utm_northing: number;
}

export interface LodThresholds {
  lod0_max_m: number;
  lod1_max_m: number;
  lod2_max_m: number;
  hysteresis_m: number;
}

export interface TileBoundsIndex {
  min_tx: number;
  max_tx: number;
  min_tz: number;
  max_tz: number;
}

export interface TileFile {
  kind: TileFileKind;
  path: string;
  bytes: number;
  sha256: string;
  triangles?: number | null;
}

export interface TileLodPayload {
  files: TileFile[];
  total_bytes: number;
}

export interface TileLocalBounds {
  min_x: number;
  max_x: number;
  min_z: number;
  max_z: number;
}

export interface TileLods {
  l0: TileLodPayload;
  l1?: TileLodPayload | null;
  l2?: TileLodPayload | null;
}

export interface TileEntry {
  tx: number;
  tz: number;
  bounds_local: TileLocalBounds;
  has_land: boolean;
  has_water: boolean;
  lods: TileLods;
}

export interface TileManifest {
  version: number;
  city_id: string;
  crs: string;
  origin: TileOrigin;
  tile_size_m: number;
  traffic_side: TrafficSide;
  content_hash: string;
  lod_thresholds: LodThresholds;
  bounds: TileBoundsIndex;
  tiles: TileEntry[];
}

export interface RadioStream {
  url: string;
  codec: StreamCodec;
  bitrate_kbps: number | null;
  https: boolean;
  cors: boolean;
}

export interface RadioStation {
  id: string;
  name: string;
  frequency_mhz: number;
  tagline: string;
  logo_url: string | null;
  wordmark_color: string;
  streams: RadioStream[];
  now_playing: boolean;
  enabled: boolean;
  region: string;
}

export interface StationsManifest {
  version: number;
  updated_at: string;
  kill_switch: boolean;
  attribution_notice: string;
  stations: RadioStation[];
}

export interface LandmarkEntry {
  id: string;
  name: string;
  osm_name_query: string;
  lat: number | null;
  lon: number | null;
  importance: number;
  model: string | null;
  collision_proxy: string | null;
  height_override_m: number | null;
  respectful_no_jokes: boolean;
  notes: string;
}

export interface LandmarksConfig {
  city_id: string;
  landmarks: LandmarkEntry[];
}
