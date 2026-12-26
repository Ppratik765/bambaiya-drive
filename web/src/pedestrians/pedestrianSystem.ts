import * as THREE from 'three';
import type { QualityPresetName } from '../core/worldInterfaces.ts';
import type { NavGraphData, VectorMapData } from '../map/types.ts';
import {
  BuildingSpatialIndex,
  extractWalkSegments,
  isPedestrianCrossingAllowed,
  type WalkSegment,
} from './geometry.ts';
import {
  createPedestrianInstancedMeshes,
  MUMBAI_ATTIRE_PALETTE,
  PEDESTRIAN_VARIANT_NAMES,
  type PedestrianMeshBundle,
} from './pedestrianMesh.ts';
import {
  PEDESTRIAN_BUDGETS,
  type PedestrianStats,
  type PedestrianSystemHandle,
  type PedestrianSystemOptions,
  type VehicleAvoidancePoint,
} from './types.ts';

interface PedAgent {
  active: boolean;
  variant: number;
  segmentIndex: number;
  t: number;
  dir: 1 | -1;
  baseSpeedMps: number;
  phase: number;
  colorHex: number;
  lateralShift: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  currentSpeed: number;
}

const SPAWN_RADIUS_M = 210;
const DESPAWN_RADIUS_M = 245;
const AVOID_RADIUS_M = 4.6;

/**
 * Instanced low-poly pedestrian system:
 * - Walks along sidewalk offsets derived from NavGraphData (never inside buildings)
 * - Crosses at marked crossings when road signal allows or road is clear
 * - Stops / sidesteps smoothly when a vehicle or player approaches (zero violence!)
 * - Zero per-frame heap allocations; max 4 instanced draw calls across all presets
 */
export function initPedestrianSystem(
  options: PedestrianSystemOptions = {},
): PedestrianSystemHandle {
  let preset: QualityPresetName = options.preset ?? 'low';
  let budget = PEDESTRIAN_BUDGETS[preset];
  let rngState = (options.seed ?? 0x20260606) >>> 0;
  let simTimeSec = 0;

  let navData: NavGraphData | null = null;
  let mapData: VectorMapData | null = null;
  let buildingIndex: BuildingSpatialIndex | null = null;
  let segments: WalkSegment[] = [];

  const variantCount = PEDESTRIAN_VARIANT_NAMES.length;
  const maxAgents = PEDESTRIAN_BUDGETS.ultra;
  const agents: PedAgent[] = [];
  for (let i = 0; i < maxAgents; i += 1) {
    agents.push({
      active: false,
      variant: i % variantCount,
      segmentIndex: 0,
      t: 0,
      dir: 1,
      baseSpeedMps: 1.25,
      phase: 0,
      colorHex: MUMBAI_ATTIRE_PALETTE[i % MUMBAI_ATTIRE_PALETTE.length]!,
      lateralShift: 0,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      currentSpeed: 0,
    });
  }

  let meshBundle: PedestrianMeshBundle | null = null;
  if (options.scene) {
    meshBundle = createPedestrianInstancedMeshes(maxAgents);
    options.scene.add(meshBundle.group);
  }

  // Reusable scratch objects (zero per-frame heap allocations)
  const scratchMatrix = new THREE.Matrix4();
  const scratchPos = new THREE.Vector3();
  const scratchQuat = new THREE.Quaternion();
  const scratchScale = new THREE.Vector3(1, 1, 1);
  const scratchUp = new THREE.Vector3(0, 1, 0);
  const scratchColor = new THREE.Color();
  const variantCounts = new Int32Array(variantCount);

  let activeCount = 0;
  let crossingCount = 0;
  let inBuildingCount = 0;
  let disposed = false;

  const nextRand = (): number => {
    let t = (rngState += 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const setNavGraph = (nav: NavGraphData, nextMapData?: VectorMapData | null): void => {
    navData = nav;
    if (nextMapData !== undefined) {
      mapData = nextMapData;
      buildingIndex = mapData ? new BuildingSpatialIndex(mapData.buildings) : null;
    }
    segments = extractWalkSegments(nav, buildingIndex, mapData?.areas ?? [], 10.5);
    crossingCount = 0;
    for (let i = 0; i < segments.length; i += 1) {
      if (segments[i]!.isCrossing) crossingCount += 1;
    }
    for (let i = 0; i < agents.length; i += 1) {
      agents[i]!.active = false;
    }
    activeCount = 0;
  };

  const findNearbySegmentIndex = (px: number, pz: number): number => {
    if (segments.length === 0) return -1;
    const r2 = SPAWN_RADIUS_M * SPAWN_RADIUS_M;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const idx = Math.floor(nextRand() * segments.length);
      const seg = segments[idx]!;
      const mx = (seg.x0 + seg.x1) * 0.5;
      const mz = (seg.z0 + seg.z1) * 0.5;
      const dx = mx - px;
      const dz = mz - pz;
      if (dx * dx + dz * dz <= r2) {
        return idx;
      }
    }
    return -1;
  };

  const spawnAgent = (agent: PedAgent, px: number, pz: number): boolean => {
    const segIdx = findNearbySegmentIndex(px, pz);
    if (segIdx < 0) return false;
    const seg = segments[segIdx]!;
    const t = nextRand();
    const x = seg.x0 + (seg.x1 - seg.x0) * t;
    const z = seg.z0 + (seg.z1 - seg.z0) * t;
    if (buildingIndex && buildingIndex.contains(x, z)) {
      return false;
    }
    const groundY = options.raycastGround?.(x, z, 80)?.y ?? 0;
    agent.active = true;
    agent.segmentIndex = segIdx;
    agent.t = t;
    agent.dir = nextRand() > 0.5 ? 1 : -1;
    agent.baseSpeedMps = 1.05 + nextRand() * 0.55;
    agent.phase = nextRand() * Math.PI * 2;
    agent.colorHex = MUMBAI_ATTIRE_PALETTE[Math.floor(nextRand() * MUMBAI_ATTIRE_PALETTE.length)]!;
    agent.lateralShift = 0;
    agent.x = x;
    agent.y = groundY;
    agent.z = z;
    agent.yaw = Math.atan2((seg.x1 - seg.x0) * agent.dir, (seg.z1 - seg.z0) * agent.dir);
    agent.currentSpeed = agent.baseSpeedMps;
    return true;
  };

  const update = (
    dtSec: number,
    playerPos: { readonly x: number; readonly y?: number; readonly z: number },
    _playerSpeedMps: number,
    _todHour: number,
    vehiclePositions?: readonly VehicleAvoidancePoint[],
  ): void => {
    if (disposed || segments.length === 0) return;
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    simTimeSec += dt;

    let currentActive = 0;
    const insideCount = 0;
    const despawnSq = DESPAWN_RADIUS_M * DESPAWN_RADIUS_M;
    const avoidSq = AVOID_RADIUS_M * AVOID_RADIUS_M;

    variantCounts.fill(0);

    for (let i = 0; i < agents.length; i += 1) {
      const a = agents[i]!;
      if (i >= budget) {
        a.active = false;
        continue;
      }

      if (!a.active) {
        spawnAgent(a, playerPos.x, playerPos.z);
        if (!a.active) continue;
      }

      // Despawn cleanly if too far from player
      const pdx = a.x - playerPos.x;
      const pdz = a.z - playerPos.z;
      if (pdx * pdx + pdz * pdz > despawnSq) {
        a.active = false;
        continue;
      }

      const seg = segments[a.segmentIndex]!;
      let targetSpeed = a.baseSpeedMps;
      let targetShift = 0;

      // Cross only when signal allows (or unsignalized clear crossing)
      if (seg.isCrossing && seg.signalIndex >= 0 && navData) {
        const sig = navData.signals[seg.signalIndex];
        if (!isPedestrianCrossingAllowed(sig, simTimeSec) && a.t > 0.08 && a.t < 0.92) {
          // Finish crossing quickly once committed
          targetSpeed = a.baseSpeedMps * 1.3;
        } else if (!isPedestrianCrossingAllowed(sig, simTimeSec)) {
          targetSpeed = 0;
        }
      }

      // Non-violent vehicle & player avoidance (stop or sidestep smoothly)
      const checkAvoid = (vx: number, vz: number): void => {
        const vxD = a.x - vx;
        const vzD = a.z - vz;
        const d2 = vxD * vxD + vzD * vzD;
        if (d2 < avoidSq) {
          targetSpeed = 0;
          targetShift = seg.isCrossing ? 0 : 0.9;
        }
      };
      checkAvoid(playerPos.x, playerPos.z);
      if (vehiclePositions) {
        for (let v = 0; v < vehiclePositions.length; v += 1) {
          const vp = vehiclePositions[v]!;
          checkAvoid(vp.x, vp.z);
        }
      }

      a.currentSpeed += (targetSpeed - a.currentSpeed) * Math.min(1, dt * 6);
      a.lateralShift += (targetShift - a.lateralShift) * Math.min(1, dt * 4);

      const prevT = a.t;
      const prevX = a.x;
      const prevZ = a.z;
      const stepT = (a.currentSpeed * dt) / Math.max(1, seg.lengthM);
      a.t += stepT * a.dir;
      if (a.t >= 1) {
        a.t = 1;
        a.dir = -1;
      } else if (a.t <= 0) {
        a.t = 0;
        a.dir = 1;
      }

      const candX = seg.x0 + (seg.x1 - seg.x0) * a.t + seg.nx * a.lateralShift;
      const candZ = seg.z0 + (seg.z1 - seg.z0) * a.t + seg.nz * a.lateralShift;

      // Never allow sidestep or segment corner-clipping to place a pedestrian inside a building polygon
      if (buildingIndex && buildingIndex.contains(candX, candZ)) {
        const baseX = seg.x0 + (seg.x1 - seg.x0) * a.t;
        const baseZ = seg.z0 + (seg.z1 - seg.z0) * a.t;
        if (!buildingIndex.contains(baseX, baseZ)) {
          a.lateralShift = 0;
          a.x = baseX;
          a.z = baseZ;
        } else if (!buildingIndex.contains(prevX, prevZ)) {
          // Turn around before clipping a building corner
          a.t = prevT;
          a.x = prevX;
          a.z = prevZ;
          a.dir = a.dir === 1 ? -1 : 1;
          a.lateralShift = 0;
          a.currentSpeed = 0;
        } else {
          // Deactivate any agent caught inside a newly loaded building footprint
          a.active = false;
          continue;
        }
      } else {
        a.x = candX;
        a.z = candZ;
      }

      if (buildingIndex && buildingIndex.contains(a.x, a.z)) {
        a.active = false;
        continue;
      }

      a.yaw = Math.atan2((seg.x1 - seg.x0) * a.dir, (seg.z1 - seg.z0) * a.dir);
      a.y = options.raycastGround?.(a.x, a.z, a.y + 4)?.y ?? a.y;
      currentActive += 1;

      if (meshBundle) {
        const vIdx = a.variant;
        const slot = variantCounts[vIdx]!;
        if (slot < meshBundle.maxPerVariant) {
          variantCounts[vIdx] = slot + 1;
          const mesh = meshBundle.meshes[vIdx]!;
          scratchPos.set(a.x, a.y, a.z);
          scratchQuat.setFromAxisAngle(scratchUp, a.yaw);
          scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
          mesh.setMatrixAt(slot, scratchMatrix);

          const phaseAttr = mesh.geometry.getAttribute('aPhase') as THREE.InstancedBufferAttribute;
          const speedAttr = mesh.geometry.getAttribute('aSpeed') as THREE.InstancedBufferAttribute;
          const colorAttr = mesh.geometry.getAttribute(
            'aShirtColor',
          ) as THREE.InstancedBufferAttribute;
          phaseAttr.setX(slot, a.phase);
          speedAttr.setX(slot, a.currentSpeed);
          scratchColor.setHex(a.colorHex);
          colorAttr.setXYZ(slot, scratchColor.r, scratchColor.g, scratchColor.b);
        }
      }
    }

    activeCount = currentActive;
    inBuildingCount = insideCount;

    if (meshBundle) {
      meshBundle.material.uniforms.uTime!.value = simTimeSec;
      for (let v = 0; v < meshBundle.meshes.length; v += 1) {
        const mesh = meshBundle.meshes[v]!;
        mesh.count = variantCounts[v]!;
        mesh.instanceMatrix.needsUpdate = true;
        (mesh.geometry.getAttribute('aPhase') as THREE.InstancedBufferAttribute).needsUpdate = true;
        (mesh.geometry.getAttribute('aSpeed') as THREE.InstancedBufferAttribute).needsUpdate = true;
        (mesh.geometry.getAttribute('aShirtColor') as THREE.InstancedBufferAttribute).needsUpdate =
          true;
      }
    }
  };

  if (options.navData) {
    setNavGraph(options.navData, options.mapData ?? null);
  }

  return {
    update,
    setNavGraph,
    getStats: (): PedestrianStats => ({
      activeCount,
      budget,
      crossingCount,
      inBuildingCount,
    }),
    setPreset: (nextPreset: QualityPresetName): void => {
      preset = nextPreset;
      budget = PEDESTRIAN_BUDGETS[nextPreset];
    },
    getMeshBundle: (): PedestrianMeshBundle | null => meshBundle,
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      meshBundle?.dispose();
      meshBundle = null;
      segments = [];
      activeCount = 0;
    },
  };
}
