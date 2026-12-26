import type * as THREE from 'three';
import type { ParkedSpawnPose, PhysicsWorldHandle } from '../core/worldInterfaces.ts';
import {
  createTaxiModel,
  createTaxiSharedResources,
  type TaxiSharedResources,
  type TaxiVehicleModel,
} from './taxiModel.ts';
import { VEHICLE_PROFILES } from './vehicleProfiles.ts';

export const DEFAULT_PARKED_TAXIS: readonly ParkedSpawnPose[] = [
  {
    id: 'taxi-gateway',
    x: 351.008,
    z: 3628.808,
    headingRad: -0.00525,
    label: 'Gateway of India Stand',
  },
  {
    id: 'taxi-csmt',
    x: 667.7,
    z: 1673.9,
    headingRad: -0.2,
    label: 'CSMT Heritage Stand',
  },
  {
    id: 'taxi-marine-drive',
    x: -985.9,
    z: 1247.9,
    headingRad: 0.15,
    label: 'Marine Drive Promenade',
  },
  {
    id: 'taxi-girgaon',
    x: -1020.0,
    z: 420.0,
    headingRad: 0.1,
    label: 'Girgaon Chowpatty',
  },
  {
    id: 'taxi-haji-ali',
    x: -1620.0,
    z: -3280.0,
    headingRad: -0.15,
    label: 'Haji Ali Corner',
  },
  {
    id: 'taxi-worli',
    x: -1714.8,
    z: -7235.5,
    headingRad: 0.05,
    label: 'Worli Sea Face',
  },
];

export interface ParkedTaxiEntry {
  readonly id: string;
  readonly label: string;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  visible: boolean;
  snappedToGround: boolean;
  readonly model: TaxiVehicleModel;
}

export interface NearestParkedTaxiMatch {
  readonly entry: ParkedTaxiEntry;
  readonly distanceM: number;
}

/**
 * Manages idle kaali-peeli taxis parked along South Mumbai left-hand lanes
 * using shared geometries and materials.
 */
export class ParkedTaxiManager {
  readonly shared: TaxiSharedResources;
  readonly entries: ParkedTaxiEntry[] = [];
  private readonly nearestResult: { entry: ParkedTaxiEntry | null; distanceM: number } = {
    entry: null,
    distanceM: Infinity,
  };

  constructor(parentGroup: THREE.Group, poses: readonly ParkedSpawnPose[] = DEFAULT_PARKED_TAXIS) {
    this.shared = createTaxiSharedResources(VEHICLE_PROFILES.taxi);
    const list = poses.length > 0 ? poses : DEFAULT_PARKED_TAXIS;

    for (const pose of list) {
      const model = createTaxiModel(this.shared, VEHICLE_PROFILES.taxi);
      const y = 0.72;
      model.root.position.set(pose.x, y, pose.z);
      model.root.rotation.set(0, pose.headingRad, 0);
      parentGroup.add(model.root);

      this.entries.push({
        id: pose.id,
        label: pose.label,
        x: pose.x,
        y,
        z: pose.z,
        headingRad: pose.headingRad,
        visible: true,
        snappedToGround: false,
        model,
      });
    }
  }

  /**
   * Snap unsnapped parked taxis onto streamed physics terrain/road colliders.
   */
  snapToGround(physics: PhysicsWorldHandle): void {
    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i]!;
      if (!entry.visible || entry.snappedToGround) {
        continue;
      }
      const isEnvFlat = Boolean((physics as { isEnvFlatMode?: () => boolean }).isEnvFlatMode?.());
      const fromY = isEnvFlat ? Math.max(entry.y + 3.5, 4.0) : 120;
      const hit = physics.raycastGround(entry.x, entry.z, fromY);
      if (hit) {
        entry.y = hit.y + 0.72;
        entry.snappedToGround = true;
        entry.model.root.position.set(entry.x, entry.y, entry.z);
      }
    }
  }

  setNightLights(nightFactor: number): void {
    const on = nightFactor > 0.45;
    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i]!;
      if (entry.visible) {
        entry.model.setHeadlights(on);
      }
    }
  }

  /**
   * Forward environment state (`uNight`, `uWet`, `uRain`, `uFlash`) to all visible parked taxis.
   */
  setEnvironmentState(night: number, wet: number, rain = 0, flash = 0): void {
    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i]!;
      if (entry.visible) {
        entry.model.setEnvironmentState(night, wet, rain, flash);
      }
    }
  }

  getSharedResources(): TaxiSharedResources {
    return this.shared;
  }

  findNearest(x: number, z: number, maxDistanceM = 5.0): NearestParkedTaxiMatch | null {
    let best: ParkedTaxiEntry | null = null;
    let bestDistSq = maxDistanceM * maxDistanceM;

    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i]!;
      if (!entry.visible) {
        continue;
      }
      const dx = entry.x - x;
      const dz = entry.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        best = entry;
      }
    }

    if (!best) {
      return null;
    }
    this.nearestResult.entry = best;
    this.nearestResult.distanceM = Math.sqrt(bestDistSq);
    return this.nearestResult as NearestParkedTaxiMatch;
  }

  hideForDriving(id: string): void {
    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i]!;
      if (entry.id === id) {
        entry.visible = false;
        entry.model.root.visible = false;
        return;
      }
    }
  }

  parkAt(id: string, x: number, y: number, z: number, headingRad: number): void {
    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i]!;
      if (entry.id === id) {
        entry.x = x;
        entry.y = y;
        entry.z = z;
        entry.headingRad = headingRad;
        entry.visible = true;
        entry.snappedToGround = true;
        entry.model.root.visible = true;
        entry.model.root.position.set(x, y, z);
        entry.model.root.rotation.set(0, headingRad, 0);
        entry.model.setBrakeLights(false);
        return;
      }
    }
  }

  dispose(): void {
    for (const entry of this.entries) {
      entry.model.root.removeFromParent();
      entry.model.dispose();
    }
    this.entries.length = 0;
    this.shared.dispose();
  }
}
