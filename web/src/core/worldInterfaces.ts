import type * as THREE from 'three';

export type QualityPresetName = 'low' | 'medium' | 'high' | 'ultra';

export interface QualityPreset {
  readonly name: QualityPresetName;
  readonly renderScale: number;
  readonly drawDistanceM: number;
  readonly shadowDistanceM: number;
  readonly shadowCascades: number;
  readonly trafficDensity: number;
  readonly reflections: boolean;
}

export type DebugColorMode = 'normal' | 'archetype' | 'height_source';

export type WeatherKind = 'clear' | 'haze' | 'overcast' | 'rain' | 'monsoon';

export interface BookmarkPose {
  readonly id: 'gateway' | 'marine-drive' | 'worli' | 'csmt';
  readonly label: string;
  readonly position: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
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

export interface PhysicsWorldHandle {
  step(dtSec: number): void;
  raycastGround(x: number, z: number, fromY?: number): GroundHit | null;
  getStats(): {
    readonly activeTileColliders: number;
    readonly totalColliders: number;
    readonly lastStepMs: number;
  };
  dispose(): void;
}
