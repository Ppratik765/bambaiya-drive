import type * as THREE from 'three';
import type { QualityPresetName } from '../core/worldInterfaces.ts';
import type { NavGraphData, VectorMapData } from '../map/types.ts';

export const PEDESTRIAN_BUDGETS: Readonly<Record<QualityPresetName, number>> = {
  low: 60,
  medium: 120,
  high: 200,
  ultra: 240,
};

export interface PedestrianStats {
  readonly activeCount: number;
  readonly budget: number;
  readonly crossingCount: number;
  readonly inBuildingCount: number;
}

export interface VehicleAvoidancePoint {
  readonly x: number;
  readonly z: number;
}

export interface PedestrianSystemOptions {
  readonly scene?: THREE.Scene;
  readonly preset?: QualityPresetName;
  readonly navData?: NavGraphData | null;
  readonly mapData?: VectorMapData | null;
  readonly raycastGround?: (x: number, z: number, fromY?: number) => { readonly y: number } | null;
  readonly seed?: number;
}

import type { PedestrianMeshBundle } from './pedestrianMesh.ts';

export interface PedestrianSystemHandle {
  update(
    dtSec: number,
    playerPos: { readonly x: number; readonly y?: number; readonly z: number },
    playerSpeedMps: number,
    todHour: number,
    vehiclePositions?: readonly VehicleAvoidancePoint[],
  ): void;
  setNavGraph(nav: NavGraphData, mapData?: VectorMapData | null): void;
  getStats(): PedestrianStats;
  setPreset(preset: QualityPresetName): void;
  getMeshBundle?(): PedestrianMeshBundle | null;
  dispose(): void;
}
