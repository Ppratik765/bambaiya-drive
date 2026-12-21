import type {
  AutodriveRoute,
  KeyActionMatcher,
  LandmarkTeleportItem,
  MinimapTrafficDot,
  NavigationHudState,
  TeleportPose,
  TurnInstruction,
} from '../core/worldInterfaces.ts';

export interface MapOrigin {
  readonly lat: number;
  readonly lon: number;
  readonly utm_easting: number;
  readonly utm_northing: number;
}

export interface MapBounds {
  readonly min_x: number;
  readonly max_x: number;
  readonly min_z: number;
  readonly max_z: number;
}

export interface MapRoadFeature {
  readonly c: string;
  readonly p: readonly number[];
  readonly n?: string;
  readonly hi?: string;
  readonly mr?: string;
  readonly o?: 1;
  readonly b?: 1;
}

export interface MapWaterFeature {
  readonly t: string;
  readonly p: readonly number[];
  readonly h?: readonly (readonly number[])[];
}

export interface MapParkFeature {
  readonly t: string;
  readonly p: readonly number[];
  readonly n?: string;
}

export interface MapRailFeature {
  readonly p: readonly number[];
  readonly n?: string;
}

export interface MapAreaFeature {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly p: readonly number[];
}

export interface MapLandmarkFeature {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly lat: number;
  readonly lon: number;
  readonly imp: number;
  readonly heading: number;
}

export interface MapPlaceFeature {
  readonly n: string;
  readonly hi?: string;
  readonly mr?: string;
  readonly c: string;
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

export interface VectorMapData {
  readonly v: number;
  readonly city_id: string;
  readonly crs: string;
  readonly traffic_side: 'left' | 'right';
  readonly origin: MapOrigin;
  readonly bounds: MapBounds;
  readonly roads: readonly MapRoadFeature[];
  readonly water: readonly MapWaterFeature[];
  readonly parks: readonly MapParkFeature[];
  readonly rail: readonly MapRailFeature[];
  readonly buildings: readonly (readonly number[])[];
  readonly areas: readonly MapAreaFeature[];
  readonly landmarks: readonly MapLandmarkFeature[];
  readonly places: readonly MapPlaceFeature[];
}

/**
 * Compact edge tuple exported by ``sb_pipeline.tiler.map_export``:
 * [from_idx, to_idx, highway_idx, lane_index, lanes, speed_kph, oneway, bridge, tunnel,
 *  width_m, length_m, name_idx, osm_id, mid_pts_xz?]
 */
export type NavEdgeTuple = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  (readonly number[])?,
];

/** [from_edge_idx, via_node_idx, to_edge_idx, restriction_str] */
export type NavTurnRestrictionTuple = readonly [number, number, number, string];

/** [node_idx, x, z, cycle_s, green_s, amber_s, phase_offset_s] */
export type NavSignalTuple = readonly [number, number, number, number, number, number, number];

/** [x, z, edge_idx, controlled_01, width_m] */
export type NavCrossingTuple = readonly [number, number, number, number, number];

export interface NavGraphData {
  readonly v: number;
  readonly city_id: string;
  readonly traffic_side: 'left' | 'right';
  readonly highways: readonly string[];
  readonly names: readonly string[];
  readonly names_hi: readonly string[];
  readonly names_mr: readonly string[];
  readonly nodes: readonly number[];
  readonly edges: readonly NavEdgeTuple[];
  readonly turn_restrictions: readonly NavTurnRestrictionTuple[];
  readonly signals: readonly NavSignalTuple[];
  readonly crossings: readonly NavCrossingTuple[];
}

export interface RouteStep {
  readonly edgeIndex: number;
  readonly startDistM: number;
  readonly endDistM: number;
  readonly turn: TurnInstruction;
  readonly roadName: string | null;
  readonly speedKph: number;
  readonly x: number;
  readonly z: number;
}

export interface RouteResult {
  readonly edgeIndices: readonly number[];
  /** Interleaved local XZ coords: [x0, z0, x1, z1, ...]. */
  readonly polyline: readonly number[];
  readonly totalDistanceM: number;
  readonly etaSec: number;
  readonly steps: readonly RouteStep[];
  readonly destinationX: number;
  readonly destinationZ: number;
  readonly label: string | null;
}

export interface SnapResult {
  readonly edgeIndex: number;
  readonly x: number;
  readonly z: number;
  readonly headingRad: number;
  readonly distanceM: number;
  readonly roadName: string | null;
  readonly speedKph: number;
}

export interface MapSystemOptions {
  /** Mount container for minimap & full-screen map overlay. Defaults to document.body. */
  readonly container?: HTMLElement;
  /** Asset prefix under baseUrl (default: 'world' or 'fixture'). */
  readonly prefix?: 'world' | 'fixture';
  /** Base URL for map assets (default: '/map'). */
  readonly baseUrl?: string;
  /** Preloaded map & nav data (for tests or SSR). */
  readonly mapData?: VectorMapData;
  readonly navData?: NavGraphData;
  /** Initial action key matcher (defaults to M=map, T=travel, Delete/Backspace=clear). */
  readonly actionKeyMatcher?: KeyActionMatcher;
  /** Called when user triggers Travel (T) or clicks a Landmark teleport item. */
  readonly onTeleport?: (pose: TeleportPose) => void;
  /** Optional Phase C hook: "Taxi, Take Me There" autodrive along active waypoint route. */
  readonly onAutodriveRoute?: (route: AutodriveRoute) => void;
  /** Called whenever navigation HUD state updates. */
  readonly onNavigationChange?: (state: NavigationHudState) => void;
  /** Called when full map opens or closes so caller can pause/unlock pointer. */
  readonly onFullMapToggle?: (isOpen: boolean) => void;
}

export interface MapSystemHandle {
  update(
    playerPos: { readonly x: number; readonly z: number },
    headingRad: number,
    speedMps: number,
  ): void;
  openFullMap(): void;
  closeFullMap(): void;
  toggleFullMap(): boolean;
  isFullMapOpen(): boolean;
  setMinimapVisible(visible: boolean): void;
  setWaypoint(x: number, z: number, label?: string | null): boolean;
  clearWaypoint(): void;
  travelToWaypoint(): boolean;
  getNavigationState(): NavigationHudState;
  getLandmarks(): readonly LandmarkTeleportItem[];
  getActiveRoute(): RouteResult | null;
  setTrafficDots(dots: readonly MinimapTrafficDot[]): void;
  setActionKeyMatcher(matcher: KeyActionMatcher | null): void;
  /** Returns the raw nav graph so Phase C traffic/peds can reuse it without re-fetching. */
  getNavGraph(): NavGraphData | null;
  /** Returns the loaded vector map data (buildings/areas) for zero-duplicate reuse. */
  getMapData(): VectorMapData | null;
  ready(): Promise<void>;
  dispose(): void;
}
