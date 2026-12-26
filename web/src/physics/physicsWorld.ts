import type * as RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';
import { DEFAULT_TILE_SIZE_M } from '../core/geo.ts';
import type {
  GroundHit,
  PhysicsStats,
  PhysicsWorldHandle,
  TileColliderData,
  TileLifecycleEvents,
  VehicleChassisHandle,
  VehicleProfile,
} from '../core/worldInterfaces.ts';
import { initPhysics, type RapierModule } from './index.ts';
import {
  flattenGroundPositionsForEnv,
  groundBuildingPositionsForEnv,
  type BridgeDeckOverride,
} from './envGroundAlign.ts';

export interface EnvAwarePhysicsWorldHandle extends PhysicsWorldHandle {
  setEnvFlatMode(enabled: boolean, deckOverrides?: readonly BridgeDeckOverride[]): void;
  isEnvFlatMode(): boolean;
}

export const DEFAULT_FIXED_DT_SEC = 1 / 60;
export const DEFAULT_MAX_FRAME_DT_SEC = 0.1;
export const DEFAULT_MAX_FIXED_STEPS = 4;
export const DEFAULT_MAX_CCD_SUBSTEPS = 4;
export const DEFAULT_NUM_SOLVER_ITERATIONS = 8;
export const DEFAULT_PHYSICS_RADIUS_TILES = 2;
export const DEFAULT_MAX_COLLIDERS = 64;

export interface PhysicsWorldOptions {
  readonly gravityY?: number;
  readonly fixedDtSec?: number;
  readonly maxFrameDtSec?: number;
  readonly maxFixedSteps?: number;
  readonly maxCcdSubsteps?: number;
  readonly numSolverIterations?: number;
  readonly physicsRadiusTiles?: number;
  readonly maxColliders?: number;
  readonly tileSizeM?: number;
}

interface SanitizedTrimesh {
  readonly vertices: Float32Array;
  readonly indices: Uint32Array;
}

interface TileColliderRecord {
  readonly key: string;
  readonly data: TileColliderData;
  body: RAPIER.RigidBody | null;
  groundCollider: RAPIER.Collider | null;
  buildingCollider: RAPIER.Collider | null;
  activeColliderCount: number;
}

interface InternalVehicleChassis extends VehicleChassisHandle {
  readonly prevPos: { x: number; y: number; z: number };
  readonly currPos: { x: number; y: number; z: number };
  readonly prevRot: { x: number; y: number; z: number; w: number };
  readonly currRot: { x: number; y: number; z: number; w: number };
  disposed: boolean;
}

function tileKey(tx: number, tz: number): string {
  return `${tx}:${tz}`;
}

/**
 * Validate and filter a trimesh buffer so degenerate, out-of-range, or non-finite triangles
 * never enter Rapier's BVH builder.
 */
export function sanitizeTrimesh(
  positions: Float32Array,
  indices: Uint32Array,
): SanitizedTrimesh | null {
  if (positions.length < 9 || positions.length % 3 !== 0) {
    return null;
  }
  if (indices.length < 3 || indices.length % 3 !== 0) {
    return null;
  }

  const vertexCount = positions.length / 3;
  for (let i = 0; i < positions.length; i += 1) {
    if (!Number.isFinite(positions[i])) {
      return null;
    }
  }

  let hasInvalidTriangle = false;
  let validTriangles = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    if (a >= vertexCount || b >= vertexCount || c >= vertexCount || a === b || b === c || a === c) {
      hasInvalidTriangle = true;
      continue;
    }
    const ax = positions[a * 3]!;
    const ay = positions[a * 3 + 1]!;
    const az = positions[a * 3 + 2]!;
    const abx = positions[b * 3]! - ax;
    const aby = positions[b * 3 + 1]! - ay;
    const abz = positions[b * 3 + 2]! - az;
    const acx = positions[c * 3]! - ax;
    const acy = positions[c * 3 + 1]! - ay;
    const acz = positions[c * 3 + 2]! - az;
    const cx = aby * acz - abz * acy;
    const cy = abz * acx - abx * acz;
    const cz = abx * acy - aby * acx;
    if (cx * cx + cy * cy + cz * cz <= 1e-12) {
      hasInvalidTriangle = true;
      continue;
    }
    validTriangles += 1;
  }

  if (validTriangles === 0) {
    return null;
  }
  if (!hasInvalidTriangle) {
    return { vertices: positions, indices };
  }

  const filtered = new Uint32Array(validTriangles * 3);
  let write = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    if (a >= vertexCount || b >= vertexCount || c >= vertexCount || a === b || b === c || a === c) {
      continue;
    }
    const ax = positions[a * 3]!;
    const ay = positions[a * 3 + 1]!;
    const az = positions[a * 3 + 2]!;
    const abx = positions[b * 3]! - ax;
    const aby = positions[b * 3 + 1]! - ay;
    const abz = positions[b * 3 + 2]! - az;
    const acx = positions[c * 3]! - ax;
    const acy = positions[c * 3 + 1]! - ay;
    const acz = positions[c * 3 + 2]! - az;
    const cx = aby * acz - abz * acy;
    const cy = abz * acx - abx * acz;
    const cz = abx * acy - aby * acx;
    if (cx * cx + cy * cy + cz * cz <= 1e-12) {
      continue;
    }
    filtered[write++] = a;
    filtered[write++] = b;
    filtered[write++] = c;
  }

  return { vertices: positions, indices: filtered };
}

function slerpQuatInto(
  ax: number,
  ay: number,
  az: number,
  aw: number,
  bx: number,
  by: number,
  bz: number,
  bw: number,
  t: number,
  outQuat: THREE.Quaternion,
): void {
  let dot = ax * bx + ay * by + az * bz + aw * bw;
  let tx = bx;
  let ty = by;
  let tz = bz;
  let tw = bw;
  if (dot < 0) {
    dot = -dot;
    tx = -tx;
    ty = -ty;
    tz = -tz;
    tw = -tw;
  }
  if (dot > 0.9995) {
    const x = ax + (tx - ax) * t;
    const y = ay + (ty - ay) * t;
    const z = az + (tz - az) * t;
    const w = aw + (tw - aw) * t;
    const invLen = 1 / (Math.hypot(x, y, z, w) || 1);
    outQuat.set(x * invLen, y * invLen, z * invLen, w * invLen);
    return;
  }
  const theta0 = Math.acos(Math.min(Math.max(dot, -1), 1));
  const theta = theta0 * t;
  const sinTheta = Math.sin(theta);
  const sinTheta0 = Math.sin(theta0);
  const s0 = Math.cos(theta) - (dot * sinTheta) / sinTheta0;
  const s1 = sinTheta / sinTheta0;
  outQuat.set(s0 * ax + s1 * tx, s0 * ay + s1 * ty, s0 * az + s1 * tz, s0 * aw + s1 * tw);
}

class BambaiyaPhysicsWorld implements EnvAwarePhysicsWorldHandle {
  private readonly rapier: RapierModule;
  private readonly world: RAPIER.World;
  private readonly fixedDtSec: number;
  private readonly maxFrameDtSec: number;
  private readonly maxFixedSteps: number;
  private readonly physicsRadiusTiles: number;
  private readonly maxColliders: number;
  private readonly tileSizeM: number;

  private readonly groundColliderHandles = new Set<number>();
  private readonly envDeckBodies: RAPIER.RigidBody[] = [];
  private readonly tiles = new Map<string, TileColliderRecord>();
  private readonly activeTileRecords: TileColliderRecord[] = [];
  private readonly candidateRecords: TileColliderRecord[] = [];
  private readonly fixedStepCallbacks = new Set<(fixedDtSec: number) => void>();
  private readonly vehicleHandles = new Set<InternalVehicleChassis>();
  private readonly groundRay: RAPIER.Ray;

  private readonly isGroundCollider = (collider: RAPIER.Collider): boolean =>
    this.groundColliderHandles.has(collider.handle);

  private readonly compareCandidatesByDist = (
    a: TileColliderRecord,
    b: TileColliderRecord,
  ): number => {
    const da = Math.max(Math.abs(a.data.tx - this.focusTx), Math.abs(a.data.tz - this.focusTz));
    const db = Math.max(Math.abs(b.data.tx - this.focusTx), Math.abs(b.data.tz - this.focusTz));
    if (da !== db) {
      return da - db;
    }
    const d2a =
      (a.data.tx - this.focusTx) * (a.data.tx - this.focusTx) +
      (a.data.tz - this.focusTz) * (a.data.tz - this.focusTz);
    const d2b =
      (b.data.tx - this.focusTx) * (b.data.tx - this.focusTx) +
      (b.data.tz - this.focusTz) * (b.data.tz - this.focusTz);
    return d2a - d2b;
  };

  private accumulator = 0;
  private lastStepMs = 0;
  private activeTileColliderCount = 0;
  private focusTx = 0;
  private focusTz = 0;
  private collidersDirty = false;
  private broadphaseDirty = false;
  private envFlatMode = false;
  private envDeckOverrides: readonly BridgeDeckOverride[] = [];
  private disposed = false;

  constructor(rapier: RapierModule, options: PhysicsWorldOptions = {}) {
    this.rapier = rapier;
    this.fixedDtSec = options.fixedDtSec ?? DEFAULT_FIXED_DT_SEC;
    this.maxFrameDtSec = options.maxFrameDtSec ?? DEFAULT_MAX_FRAME_DT_SEC;
    this.maxFixedSteps = options.maxFixedSteps ?? DEFAULT_MAX_FIXED_STEPS;
    this.physicsRadiusTiles = Math.max(
      0,
      options.physicsRadiusTiles ?? DEFAULT_PHYSICS_RADIUS_TILES,
    );
    this.maxColliders = Math.max(0, options.maxColliders ?? DEFAULT_MAX_COLLIDERS);
    this.tileSizeM = options.tileSizeM ?? DEFAULT_TILE_SIZE_M;

    const gravityY = options.gravityY ?? -9.81;
    this.world = new rapier.World({ x: 0, y: gravityY, z: 0 });
    this.world.timestep = this.fixedDtSec;
    this.world.integrationParameters.maxCcdSubsteps =
      options.maxCcdSubsteps ?? DEFAULT_MAX_CCD_SUBSTEPS;
    this.world.integrationParameters.numSolverIterations =
      options.numSolverIterations ?? DEFAULT_NUM_SOLVER_ITERATIONS;

    this.groundRay = new rapier.Ray({ x: 0, y: 200, z: 0 }, { x: 0, y: -1, z: 0 });
  }

  step(dtSec: number): void {
    if (this.disposed) {
      return;
    }

    if (this.collidersDirty) {
      this.reconcileTileColliders();
    }

    const startMs = performance.now();
    const clampedDt = Math.min(Math.max(dtSec, 0), this.maxFrameDtSec);
    this.accumulator += clampedDt;

    let steps = 0;
    while (this.accumulator >= this.fixedDtSec && steps < this.maxFixedSteps) {
      for (const vehicle of this.vehicleHandles) {
        if (!vehicle.disposed && vehicle.body.isValid()) {
          vehicle.body.translation(vehicle.prevPos);
          vehicle.body.rotation(vehicle.prevRot);
        }
      }

      for (const cb of this.fixedStepCallbacks) {
        cb(this.fixedDtSec);
      }

      this.world.step();
      this.broadphaseDirty = false;

      for (const vehicle of this.vehicleHandles) {
        if (!vehicle.disposed && vehicle.body.isValid()) {
          vehicle.body.translation(vehicle.currPos);
          vehicle.body.rotation(vehicle.currRot);
        }
      }

      this.accumulator -= this.fixedDtSec;
      steps += 1;
    }

    if (steps >= this.maxFixedSteps && this.accumulator >= this.fixedDtSec) {
      this.accumulator = this.fixedDtSec * 0.999;
    }

    this.lastStepMs = performance.now() - startMs;
  }

  attachTileLifecycle(events: TileLifecycleEvents): () => void {
    const unsubLoaded = events.onTileLoaded((ev) => {
      if (this.disposed || !ev.colliderData) {
        return;
      }
      const key = tileKey(ev.tx, ev.tz);
      const existing = this.tiles.get(key);
      if (existing) {
        this.deactivateRecord(existing);
      }
      const record: TileColliderRecord = {
        key,
        data: ev.colliderData,
        body: null,
        groundCollider: null,
        buildingCollider: null,
        activeColliderCount: 0,
      };
      this.tiles.set(key, record);
      this.collidersDirty = true;
      this.reconcileTileColliders();
    });

    const unsubEvicted = events.onTileEvicted((ev) => {
      if (this.disposed) {
        return;
      }
      const key = tileKey(ev.tx, ev.tz);
      const existing = this.tiles.get(key);
      if (!existing) {
        return;
      }
      this.deactivateRecord(existing);
      this.tiles.delete(key);
      this.collidersDirty = true;
      this.reconcileTileColliders();
    });

    return () => {
      unsubLoaded();
      unsubEvicted();
    };
  }

  setFocusPosition(x: number, z: number): void {
    if (this.disposed) {
      return;
    }
    const nextTx = Math.floor(x / this.tileSizeM);
    const nextTz = Math.floor(z / this.tileSizeM);
    if (nextTx === this.focusTx && nextTz === this.focusTz && !this.collidersDirty) {
      return;
    }
    this.focusTx = nextTx;
    this.focusTz = nextTz;
    this.reconcileTileColliders();
  }

  createVehicleChassis(
    pos: { readonly x: number; readonly y: number; readonly z: number },
    yawRad: number,
    profile: VehicleProfile,
  ): VehicleChassisHandle {
    if (this.disposed) {
      throw new Error('Cannot create vehicle chassis on a disposed PhysicsWorld');
    }

    const halfYaw = yawRad * 0.5;
    const sinHalf = Math.sin(halfYaw);
    const cosHalf = Math.cos(halfYaw);

    const bodyDesc = this.rapier.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setRotation({ x: 0, y: sinHalf, z: 0, w: cosHalf })
      .setCcdEnabled(true)
      .setLinearDamping(0.05)
      .setAngularDamping(0.35)
      .setCanSleep(false);

    const body = this.world.createRigidBody(bodyDesc);

    const [hx, hy, hz] = profile.chassisHalfExtents;
    const colliderDesc = this.rapier.ColliderDesc.cuboid(hx, hy, hz)
      .setMass(profile.massKg)
      .setFriction(0.3)
      .setRestitution(0.05);
    const collider = this.world.createCollider(colliderDesc, body);
    this.broadphaseDirty = true;

    const handle: InternalVehicleChassis = {
      body,
      collider,
      prevPos: { x: pos.x, y: pos.y, z: pos.z },
      currPos: { x: pos.x, y: pos.y, z: pos.z },
      prevRot: { x: 0, y: sinHalf, z: 0, w: cosHalf },
      currRot: { x: 0, y: sinHalf, z: 0, w: cosHalf },
      disposed: false,
      getInterpolatedPose: (alpha, outPos, outQuat) => {
        const clamped = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
        const p0 = handle.prevPos;
        const p1 = handle.currPos;
        outPos.set(
          p0.x + (p1.x - p0.x) * clamped,
          p0.y + (p1.y - p0.y) * clamped,
          p0.z + (p1.z - p0.z) * clamped,
        );
        const r0 = handle.prevRot;
        const r1 = handle.currRot;
        slerpQuatInto(r0.x, r0.y, r0.z, r0.w, r1.x, r1.y, r1.z, r1.w, clamped, outQuat);
      },
      dispose: () => {
        if (handle.disposed || this.disposed) {
          handle.disposed = true;
          this.vehicleHandles.delete(handle);
          return;
        }
        handle.disposed = true;
        this.vehicleHandles.delete(handle);
        if (body.isValid()) {
          this.world.removeRigidBody(body);
        }
      },
    };

    this.vehicleHandles.add(handle);
    return handle;
  }

  getRawWorld(): RAPIER.World {
    return this.world;
  }

  registerFixedStepCallback(cb: (fixedDtSec: number) => void): () => void {
    this.fixedStepCallbacks.add(cb);
    return () => {
      this.fixedStepCallbacks.delete(cb);
    };
  }

  getInterpolationAlpha(): number {
    if (this.fixedDtSec <= 0) {
      return 0;
    }
    const alpha = this.accumulator / this.fixedDtSec;
    return alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
  }

  raycastGround(x: number, z: number, fromY = 200): GroundHit | null {
    if (this.disposed || this.groundColliderHandles.size === 0) {
      return null;
    }

    if (this.broadphaseDirty) {
      this.world.timestep = 0;
      this.world.step();
      this.world.timestep = this.fixedDtSec;
      this.broadphaseDirty = false;
    }

    this.groundRay.origin.x = x;
    this.groundRay.origin.y = fromY;
    this.groundRay.origin.z = z;

    const maxToi = Math.max(400, fromY + 200);
    const hit = this.world.castRayAndGetNormal(
      this.groundRay,
      maxToi,
      true,
      this.rapier.QueryFilterFlags.ONLY_FIXED,
      undefined,
      undefined,
      undefined,
      this.isGroundCollider,
    );
    if (!hit) {
      return null;
    }

    return {
      y: fromY - hit.timeOfImpact,
      normalY: hit.normal.y,
    };
  }

  setEnvFlatMode(enabled: boolean, deckOverrides?: readonly BridgeDeckOverride[]): void {
    if (this.disposed) {
      return;
    }
    const nextOverrides = enabled ? (deckOverrides ?? this.envDeckOverrides) : [];
    const changed = this.envFlatMode !== enabled || this.envDeckOverrides !== nextOverrides;
    this.envFlatMode = enabled;
    this.envDeckOverrides = nextOverrides;
    if (!changed) {
      return;
    }

    this.clearEnvDeckColliders();

    for (let i = this.activeTileRecords.length - 1; i >= 0; i -= 1) {
      this.deactivateRecord(this.activeTileRecords[i]!);
    }
    if (this.envFlatMode) {
      this.rebuildEnvDeckColliders();
    }
    this.collidersDirty = true;
    this.reconcileTileColliders();
  }

  isEnvFlatMode(): boolean {
    return this.envFlatMode;
  }

  private clearEnvDeckColliders(): void {
    for (let i = 0; i < this.envDeckBodies.length; i += 1) {
      const body = this.envDeckBodies[i]!;
      if (body.isValid()) {
        for (let c = 0; c < body.numColliders(); c += 1) {
          this.groundColliderHandles.delete(body.collider(c).handle);
        }
        this.world.removeRigidBody(body);
        this.broadphaseDirty = true;
      }
    }
    this.envDeckBodies.length = 0;
  }

  private rebuildEnvDeckColliders(): void {
    // Continuous flat y = 0 safety floor matching flyaroundbkk's flat ground (ADR-0012).
    // Prevents vehicles from falling through coastal seams or before tile colliders stream in.
    const floorHalfThickness = 0.5;
    const floorBody = this.world.createRigidBody(
      this.rapier.RigidBodyDesc.fixed().setTranslation(0, -floorHalfThickness, 0),
    );
    const floorCollider = this.world.createCollider(
      this.rapier.ColliderDesc.cuboid(15000, floorHalfThickness, 15000)
        .setFriction(0.95)
        .setRestitution(0.0),
      floorBody,
    );
    this.groundColliderHandles.add(floorCollider.handle);
    this.envDeckBodies.push(floorBody);
    this.broadphaseDirty = true;

    const slabHalfThickness = 0.25;
    for (let i = 0; i < this.envDeckOverrides.length; i += 1) {
      const ov = this.envDeckOverrides[i]!;
      if (ov.spawnDeckSlab === false) {
        continue;
      }
      const hx = Math.max(0.5, (ov.maxX - ov.minX) * 0.5);
      const hz = Math.max(0.5, (ov.maxZ - ov.minZ) * 0.5);
      const cx = (ov.minX + ov.maxX) * 0.5;
      const cz = (ov.minZ + ov.maxZ) * 0.5;
      const bodyDesc = this.rapier.RigidBodyDesc.fixed().setTranslation(
        cx,
        ov.targetY - slabHalfThickness,
        cz,
      );
      const body = this.world.createRigidBody(bodyDesc);
      const desc = this.rapier.ColliderDesc.cuboid(hx, slabHalfThickness, hz)
        .setFriction(0.9)
        .setRestitution(0.0);
      const collider = this.world.createCollider(desc, body);
      this.groundColliderHandles.add(collider.handle);
      this.envDeckBodies.push(body);
      this.broadphaseDirty = true;
    }
  }

  getStats(): PhysicsStats {
    return {
      activeTileColliders: this.activeTileColliderCount,
      totalColliders: this.disposed ? 0 : this.world.colliders.len(),
      lastStepMs: this.lastStepMs,
      physicsRadiusTiles: this.physicsRadiusTiles,
      maxColliders: this.maxColliders,
    };
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    for (const vehicle of this.vehicleHandles) {
      vehicle.disposed = true;
    }
    this.vehicleHandles.clear();
    this.fixedStepCallbacks.clear();
    this.groundColliderHandles.clear();
    this.envDeckBodies.length = 0;
    this.activeTileRecords.length = 0;
    this.candidateRecords.length = 0;
    this.tiles.clear();
    this.activeTileColliderCount = 0;

    this.world.free();
  }

  private reconcileTileColliders(): void {
    this.collidersDirty = false;

    // 1. Deactivate any active tile outside physicsRadiusTiles
    for (let i = this.activeTileRecords.length - 1; i >= 0; i -= 1) {
      const rec = this.activeTileRecords[i]!;
      const chebyshev = Math.max(
        Math.abs(rec.data.tx - this.focusTx),
        Math.abs(rec.data.tz - this.focusTz),
      );
      if (chebyshev > this.physicsRadiusTiles) {
        this.deactivateRecord(rec);
      }
    }

    // 2. Collect in-radius inactive records sorted by distance to focus
    this.candidateRecords.length = 0;
    for (const rec of this.tiles.values()) {
      if (rec.body !== null) {
        continue;
      }
      const chebyshev = Math.max(
        Math.abs(rec.data.tx - this.focusTx),
        Math.abs(rec.data.tz - this.focusTz),
      );
      if (chebyshev <= this.physicsRadiusTiles) {
        this.candidateRecords.push(rec);
      }
    }

    if (this.candidateRecords.length > 1) {
      this.candidateRecords.sort(this.compareCandidatesByDist);
    }

    // 3. Activate closest tiles up to maxColliders budget
    for (let i = 0; i < this.candidateRecords.length; i += 1) {
      if (this.activeTileColliderCount >= this.maxColliders) {
        break;
      }
      const rec = this.candidateRecords[i]!;
      this.activateRecord(rec);
      if (rec.body !== null) {
        this.activeTileRecords.push(rec);
      }
    }
    this.candidateRecords.length = 0;
  }

  private activateRecord(rec: TileColliderRecord): void {
    const rawGround = this.envFlatMode
      ? flattenGroundPositionsForEnv(
          rec.data.groundPositions,
          rec.data.centerX,
          rec.data.centerZ,
          this.envDeckOverrides,
        )
      : rec.data.groundPositions;
    const rawBuildings = this.envFlatMode
      ? groundBuildingPositionsForEnv(rec.data.buildingPositions, rec.data.groundPositions)
      : rec.data.buildingPositions;
    const groundMesh = sanitizeTrimesh(rawGround, rec.data.groundIndices);
    const buildingMesh = sanitizeTrimesh(rawBuildings, rec.data.buildingIndices);
    if (!groundMesh && !buildingMesh) {
      return;
    }

    let created = 0;
    const bodyDesc = this.rapier.RigidBodyDesc.fixed().setTranslation(
      rec.data.centerX,
      0,
      rec.data.centerZ,
    );
    const body = this.world.createRigidBody(bodyDesc);

    if (groundMesh && this.activeTileColliderCount + created < this.maxColliders) {
      const groundFlags =
        this.rapier.TriMeshFlags.FIX_INTERNAL_EDGES |
        this.rapier.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES;
      const desc = this.rapier.ColliderDesc.trimesh(
        groundMesh.vertices,
        groundMesh.indices,
        groundFlags,
      )
        .setFriction(0.9)
        .setRestitution(0.0);
      const collider = this.world.createCollider(desc, body);
      rec.groundCollider = collider;
      this.groundColliderHandles.add(collider.handle);
      created += 1;
    }

    if (buildingMesh && this.activeTileColliderCount + created < this.maxColliders) {
      const buildingFlags = this.rapier.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES;
      const desc = this.rapier.ColliderDesc.trimesh(
        buildingMesh.vertices,
        buildingMesh.indices,
        buildingFlags,
      )
        .setFriction(0.3)
        .setRestitution(0.0);
      const collider = this.world.createCollider(desc, body);
      rec.buildingCollider = collider;
      created += 1;
    }

    if (created === 0) {
      this.world.removeRigidBody(body);
      return;
    }

    rec.body = body;
    rec.activeColliderCount = created;
    this.activeTileColliderCount += created;
    this.broadphaseDirty = true;
  }

  private deactivateRecord(rec: TileColliderRecord): void {
    if (rec.groundCollider) {
      this.groundColliderHandles.delete(rec.groundCollider.handle);
      rec.groundCollider = null;
    }
    rec.buildingCollider = null;
    if (rec.body) {
      if (rec.body.isValid()) {
        this.world.removeRigidBody(rec.body);
        this.broadphaseDirty = true;
      }
      rec.body = null;
    }
    if (rec.activeColliderCount > 0) {
      this.activeTileColliderCount = Math.max(
        0,
        this.activeTileColliderCount - rec.activeColliderCount,
      );
      rec.activeColliderCount = 0;
    }
    const idx = this.activeTileRecords.indexOf(rec);
    if (idx !== -1) {
      const lastIdx = this.activeTileRecords.length - 1;
      if (idx !== lastIdx) {
        this.activeTileRecords[idx] = this.activeTileRecords[lastIdx]!;
      }
      this.activeTileRecords.pop();
    }
  }
}

/**
 * Lazily initialize Rapier WASM and construct a `PhysicsWorldHandle` configured with
 * fixed 60 Hz stepping, 4 CCD substeps, and Chebyshev-radius tile collider streaming.
 */
export async function createPhysicsWorld(
  options?: PhysicsWorldOptions,
): Promise<EnvAwarePhysicsWorldHandle> {
  const rapier = await initPhysics();
  return new BambaiyaPhysicsWorld(rapier, options);
}
