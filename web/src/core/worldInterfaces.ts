import type * as RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';

export type QualityPresetName = 'low' | 'medium' | 'high' | 'ultra';

export type RendererMode = 'forward' | 'deferred';

export interface QualityPreset {
  readonly name: QualityPresetName;
  readonly renderScale: number;
  readonly drawDistanceM: number;
  readonly shadowDistanceM: number;
  readonly shadowCascades: number;
  readonly trafficDensity: number;
  readonly reflections: boolean;
  readonly rendererMode: RendererMode;
  readonly gpuMemoryBudgetMb: number;
  readonly textureBudgetMb: number;
  readonly gtaoEnabled: boolean;
  readonly taaEnabled: boolean;
  readonly volumetricsEnabled: boolean;
  readonly bloomEnabled: boolean;
  readonly pbrTextureResolution: 512 | 1024 | 2048;
}

export type DebugColorMode = 'normal' | 'archetype' | 'height_source';

export type WeatherKind = 'clear' | 'haze' | 'mist' | 'overcast' | 'drizzle' | 'rain' | 'monsoon';

export type HeroBookmarkId =
  | 'gateway'
  | 'taj'
  | 'csmt'
  | 'rajabai-highcourt'
  | 'flora-fountain'
  | 'oval-maidan'
  | 'marine-drive-sunset'
  | 'marine-drive-night'
  | 'queens-necklace'
  | 'haji-ali'
  | 'worli-seaface'
  | 'wankhede'
  | 'racecourse'
  | 'kemps-flyover';

export interface BookmarkPose {
  readonly id: HeroBookmarkId;
  readonly label: string;
  readonly position: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
  readonly defaultTimeOfDay: number;
  readonly defaultWeather: WeatherKind;
}

export interface InstanceBufferData {
  readonly count: number;
  readonly flags: number;
  /** Interleaved tile-local positions: [x0, y0, z0, x1, y1, z1, ...]. */
  readonly positions: Float32Array;
  readonly yaws: Float32Array;
  readonly scales: Float32Array;
  readonly types: Uint16Array;
  readonly seeds: Uint16Array;
}

export interface TileColliderData {
  readonly tx: number;
  readonly tz: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly groundPositions: Float32Array;
  readonly groundIndices: Uint32Array;
  readonly buildingPositions: Float32Array;
  readonly buildingIndices: Uint32Array;
}

export interface TileLoadedEvent {
  readonly tx: number;
  readonly tz: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly colliderData: TileColliderData | null;
}

export interface TileEvictedEvent {
  readonly tx: number;
  readonly tz: number;
}

export interface TileLifecycleEvents {
  onTileLoaded(listener: (event: TileLoadedEvent) => void): () => void;
  onTileEvicted(listener: (event: TileEvictedEvent) => void): () => void;
}

export interface TileStreamStats {
  readonly loadedTiles: number;
  readonly loadingTiles: number;
  readonly evictedTiles: number;
  readonly queueLength: number;
  readonly lastDecodeMs: number;
  readonly lastUploadMs: number;
  readonly gpuEstimatedMb: number;
  readonly gpuTextureMb: number;
  readonly manifestHash: string;
  readonly firstTileMs: number | null;
}

export type BuildingMaterialGroup = 'facade' | 'roof' | 'generic';

export type RoadSurfaceKind =
  'asphalt' | 'concrete' | 'sidewalk' | 'crosswalk' | 'bridge_deck' | 'bridge_pier' | 'rail';

export interface TileMaterialFactory {
  getTerrainMaterial(macroTexture: THREE.Texture | null): THREE.Material;
  getBuildingMaterial(group: BuildingMaterialGroup, lod: 'l0' | 'l1' | 'l2'): THREE.Material;
  getRoadMaterial(surface: RoadSurfaceKind): THREE.Material;
  getWaterMaterial(): THREE.Material;
  getSharedTextureBytes?(): number;
  createTreeInstances(
    data: InstanceBufferData,
    tileCenter: { readonly x: number; readonly z: number },
  ): THREE.InstancedMesh[];
  createLampInstances(
    data: InstanceBufferData,
    tileCenter: { readonly x: number; readonly z: number },
  ): THREE.InstancedMesh[];
  createPropInstances(
    data: InstanceBufferData,
    tileCenter: { readonly x: number; readonly z: number },
  ): THREE.InstancedMesh[];
}

export type CameraMode = 'chase' | 'hood' | 'bumper';

export interface DriveTelemetry {
  readonly mode: 'on_foot' | 'driving' | 'fly';
  readonly speedKph: number;
  readonly gear: number;
  readonly steeringRad: number;
  readonly handbrake: boolean;
  readonly headlightsOn: boolean;
  readonly cameraMode: CameraMode;
  readonly nearestTaxiDistM: number | null;
}

export interface VehicleProfile {
  readonly id: 'taxi' | 'scooter' | 'bicycle';
  readonly displayName: string;
  readonly driverSeatOffset: readonly [number, number, number];
  readonly exitKerbOffset: readonly [number, number, number];
  readonly chassisHalfExtents: readonly [number, number, number];
  readonly massKg: number;
  readonly wheelRadiusM: number;
  readonly wheelBaseM: number;
  readonly trackWidthM: number;
  readonly maxEngineForce: number;
  readonly maxBrakeForce: number;
  readonly maxSteerRad: number;
  readonly topSpeedKph: number;
}

export interface VehicleModel {
  readonly root: THREE.Group;
  readonly wheelMeshes: readonly THREE.Object3D[];
  setHeadlights(enabled: boolean): void;
  setBrakeLights(braking: boolean): void;
  dispose(): void;
}

export interface GroundHit {
  readonly y: number;
  readonly normalY: number;
}

export interface AutodriveWaypoint {
  readonly x: number;
  readonly z: number;
  readonly speedKph: number;
}

export interface ParkedSpawnPose {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly headingRad: number;
  readonly label: string;
}

export interface AutodriveRoute {
  readonly name: string;
  readonly traffic_side: 'left' | 'right';
  readonly startHeadingRad: number;
  readonly waypoints: readonly AutodriveWaypoint[];
  readonly parkedTaxis: readonly ParkedSpawnPose[];
}

export interface VehicleChassisHandle {
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  getInterpolatedPose(alpha: number, outPos: THREE.Vector3, outQuat: THREE.Quaternion): void;
  dispose(): void;
}

export interface SoakTelemetrySnapshot {
  readonly mode: 'on_foot' | 'driving' | 'fly';
  readonly speedKph: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly headingRad: number;
  readonly cameraMode: CameraMode;
  readonly handbrake: boolean;
  readonly headlightsOn: boolean;
  readonly loadedTiles: number;
  readonly activeTileColliders: number;
  readonly physicsStepMs: number;
  readonly stuckSec: number;
  readonly tunnelCount: number;
  readonly flyOffCount: number;
  readonly waypointIndex: number;
  readonly totalWaypoints: number;
  readonly distanceTraveledM: number;
  readonly recoveryRepositions?: number;
}

export interface PhysicsStats {
  readonly activeTileColliders: number;
  readonly totalColliders: number;
  readonly lastStepMs: number;
  readonly physicsRadiusTiles: number;
  readonly maxColliders: number;
}

export interface AmbientMixParams {
  readonly seaLevel?: number;
  readonly trafficLevel?: number;
  readonly rainIntensity?: number;
}

export interface VehicleAudioHook {
  setEngine(rpm: number, load: number): void;
  setHorn(active: boolean, type?: 'taxi' | 'bus' | 'scooter'): void;
  horn(type?: 'taxi' | 'bus' | 'scooter'): void;
  setInterior(interior: boolean): void;
  setTireSkid(intensity: number): void;
  setAmbientMix?(mix: AmbientMixParams): void;
  triggerThunder?(intensity?: number): void;
}

export type TurnInstruction = 'straight' | 'left' | 'right' | 'uturn' | 'arrive';

export interface NavigationHudState {
  readonly placeName: string;
  readonly roadName: string | null;
  readonly hasWaypoint: boolean;
  readonly waypointLabel: string | null;
  readonly distanceM: number | null;
  readonly etaSec: number | null;
  readonly nextTurn: TurnInstruction | null;
  readonly nextTurnDistM: number | null;
}

export interface MinimapTrafficDot {
  readonly x: number;
  readonly z: number;
  readonly headingRad: number;
  readonly kind: 'taxi' | 'car' | 'bus' | 'two_wheeler';
}

export interface TeleportPose {
  readonly x: number;
  readonly z: number;
  readonly headingRad: number;
  readonly label?: string;
}

export interface LandmarkTeleportItem {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly headingRad: number;
}

export type KeyActionMatcher = (action: string, code: string) => boolean;

export interface PhysicsWorldHandle {
  step(dtSec: number): void;
  attachTileLifecycle(events: TileLifecycleEvents): () => void;
  setFocusPosition(x: number, z: number): void;
  createVehicleChassis(
    pos: { readonly x: number; readonly y: number; readonly z: number },
    yawRad: number,
    profile: VehicleProfile,
  ): VehicleChassisHandle;
  getRawWorld(): RAPIER.World;
  registerFixedStepCallback(cb: (fixedDtSec: number) => void): () => void;
  getInterpolationAlpha(): number;
  raycastGround(x: number, z: number, fromY?: number): GroundHit | null;
  getStats(): PhysicsStats;
  dispose(): void;
}
