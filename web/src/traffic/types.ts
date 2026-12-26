import type * as THREE from 'three';
import type {
  MinimapTrafficDot,
  QualityPreset,
  QualityPresetName,
  VehicleAudioHook,
} from '../core/worldInterfaces.ts';
import type { NavGraphData } from '../map/types.ts';

/** Supported South Mumbai ambient vehicle archetypes (no auto-rickshaws in v1). */
export type TrafficVehicleKind = 'taxi' | 'car' | 'bus' | 'scooter';

export type SignalLightState = 'green' | 'amber' | 'red';

export const TRAFFIC_BUDGETS: Readonly<Record<QualityPresetName, number>> = {
  low: 40,
  medium: 80,
  high: 140,
  ultra: 160,
};

export const MAX_TRAFFIC_BUDGET = 160;
export const DEFAULT_SPAWN_MIN_M = 120;
export const DEFAULT_SPAWN_MAX_M = 350;
export const DEFAULT_DESPAWN_M = 380;
export const DEFAULT_PHYSICS_ACTIVE_M = 90;
export const SIGNAL_DRAW_RADIUS_M = 420;
export const MAX_VISIBLE_SIGNALS = 128;

export interface KinematicBodyHandle {
  setNextPose(x: number, y: number, z: number, headingRad: number): void;
  dispose(): void;
}

export interface KinematicBodySpec {
  readonly id: number;
  readonly kind: TrafficVehicleKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly headingRad: number;
  readonly halfExtents: readonly [number, number, number];
}

export interface TrafficStats {
  readonly activeCount: number;
  readonly budget: number;
  readonly wrongWayCount: number;
  readonly signalCount: number;
  readonly kinematicBodyCount: number;
  readonly hornCount: number;
}

export interface TrafficSystemOptions {
  /** Three.js parent group for instanced vehicles & signal meshes. Optional for headless tests. */
  readonly parentGroup?: THREE.Group;
  /** Initial navigation graph (can also be supplied lazily via `setNavGraph`). */
  readonly navGraph?: NavGraphData | null;
  /** Initial quality preset (default `'low'`). */
  readonly preset?: QualityPreset | QualityPresetName;
  /** Optional ground height raycaster so vehicles and signal poles hug terrain/roads. */
  readonly raycastGround?: (x: number, z: number, fromY?: number) => { readonly y: number } | null;
  /** Optional audio hook for rate-limited proximity honking. */
  readonly audio?: VehicleAudioHook | null;
  /** Optional factory to attach kinematic Rapier bodies only within <= 90 m of player. */
  readonly createKinematicBody?: (spec: KinematicBodySpec) => KinematicBodyHandle | null;
  /** Override ring distances (useful for compact synthetic test graphs). */
  readonly spawnMinM?: number;
  readonly spawnMaxM?: number;
  readonly despawnRadiusM?: number;
  readonly physicsRadiusM?: number;
  /** Deterministic seed for repeatable spawning & mix. */
  readonly seed?: number;
}

import type { TrafficRenderBatches } from './meshes.ts';

export interface TrafficSystemHandle {
  update(
    dtSec: number,
    playerPos: { readonly x: number; readonly y?: number; readonly z: number },
    camera: THREE.Camera | null,
    playerSpeedMps: number,
    nightFactor?: number,
  ): void;
  setNavGraph(nav: NavGraphData | null): void;
  getMinimapDots(): readonly MinimapTrafficDot[];
  getStats(): TrafficStats;
  setPreset(preset: QualityPreset | QualityPresetName): void;
  setAudioHook(audio: VehicleAudioHook | null): void;
  getRenderBatches?(): TrafficRenderBatches | null;
  dispose(): void;
}
