import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { TileManifest } from '../../src/contracts/types.ts';
import type {
  TileColliderData,
  TileEvictedEvent,
  TileLifecycleEvents,
  TileLoadedEvent,
  VehicleProfile,
} from '../../src/core/worldInterfaces.ts';
import { createPhysicsWorld } from '../../src/physics/index.ts';
import { parseGlbBuffer } from '../../src/world/tileBinaryDecoders.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const FIXTURE_DIR = path.join(REPO_ROOT, 'web', 'public', 'world-fixture');

const TEST_TAXI_PROFILE: VehicleProfile = {
  id: 'taxi',
  displayName: 'Kaali-Peeli Taxi',
  driverSeatOffset: [-0.42, 1.15, -0.15],
  exitKerbOffset: [1.75, 0.9, 0],
  chassisHalfExtents: [0.9, 0.45, 2.05],
  massKg: 1150,
  wheelRadiusM: 0.32,
  wheelBaseM: 2.55,
  trackWidthM: 1.5,
  maxEngineForce: 3400,
  maxBrakeForce: 90,
  maxSteerRad: 0.55,
  topSpeedKph: 110,
};

function createLifecycleBus(): TileLifecycleEvents & {
  emitLoaded: (ev: TileLoadedEvent) => void;
  emitEvicted: (ev: TileEvictedEvent) => void;
} {
  const loaded = new Set<(ev: TileLoadedEvent) => void>();
  const evicted = new Set<(ev: TileEvictedEvent) => void>();
  return {
    onTileLoaded(cb) {
      loaded.add(cb);
      return () => loaded.delete(cb);
    },
    onTileEvicted(cb) {
      evicted.add(cb);
      return () => evicted.delete(cb);
    },
    emitLoaded(ev) {
      for (const cb of loaded) cb(ev);
    },
    emitEvicted(ev) {
      for (const cb of evicted) cb(ev);
    },
  };
}

function makeProceduralTileCollider(tx: number, tz: number, elevationM: number): TileColliderData {
  // 256x256 tile-local quad at y = elevationM, plus a 20 m tall building block over [-20, 20]
  return {
    tx,
    tz,
    centerX: (tx + 0.5) * 256,
    centerZ: (tz + 0.5) * 256,
    groundPositions: new Float32Array([
      -128,
      elevationM,
      -128,
      128,
      elevationM,
      -128,
      128,
      elevationM,
      128,
      -128,
      elevationM,
      128,
    ]),
    groundIndices: new Uint32Array([0, 2, 1, 0, 3, 2]),
    buildingPositions: new Float32Array([
      -20,
      elevationM + 20,
      -20,
      20,
      elevationM + 20,
      -20,
      20,
      elevationM + 20,
      20,
      -20,
      elevationM + 20,
      20,
    ]),
    buildingIndices: new Uint32Array([0, 2, 1, 0, 3, 2]),
  };
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

describe('ground contact & raycastGround', () => {
  it('raycasts ground accurately across 20 procedural and fixture tiles while ignoring buildings and vehicles', async () => {
    const physics = await createPhysicsWorld();
    const bus = createLifecycleBus();
    const unsub = physics.attachTileLifecycle(bus);

    try {
      // Load real world-fixture collider tiles near Gateway (up to 6 tiles)
      const manifestPath = path.join(FIXTURE_DIR, 'manifest.json');
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as TileManifest;
      await MeshoptDecoder.ready;

      const fixtureSamples: Array<{ tx: number; tz: number; centerX: number; centerZ: number }> =
        [];
      for (const tile of manifest.tiles) {
        const colFile = tile.lods.l0.files.find((f) => f.kind === 'collider_glb');
        if (!colFile) continue;
        const glbBuf = fs.readFileSync(path.join(FIXTURE_DIR, colFile.path));
        const ab = glbBuf.buffer.slice(glbBuf.byteOffset, glbBuf.byteOffset + glbBuf.byteLength);
        const decoded = await parseGlbBuffer(
          ab,
          MeshoptDecoder,
          tile.tx,
          tile.tz,
          manifest.tile_size_m,
        );
        if (!decoded.colliderData || decoded.colliderData.groundPositions.length < 9) continue;

        const centerX = decoded.colliderData.centerX;
        const centerZ = decoded.colliderData.centerZ;
        physics.setFocusPosition(centerX, centerZ);
        bus.emitLoaded({
          tx: tile.tx,
          tz: tile.tz,
          centerX,
          centerZ,
          colliderData: decoded.colliderData,
        });
        fixtureSamples.push({ tx: tile.tx, tz: tile.tz, centerX, centerZ });
        if (fixtureSamples.length >= 6) break;
      }

      expect(fixtureSamples.length).toBeGreaterThanOrEqual(4);
      for (const sample of fixtureSamples) {
        physics.setFocusPosition(sample.centerX, sample.centerZ);
        const hit = physics.raycastGround(sample.centerX, sample.centerZ, 200);
        expect(hit).not.toBeNull();
        expect(Number.isFinite(hit!.y)).toBe(true);
        expect(hit!.y).toBeGreaterThanOrEqual(-5);
        expect(hit!.y).toBeLessThanOrEqual(100);
        expect(hit!.normalY).toBeGreaterThan(0.5);
        bus.emitEvicted({ tx: sample.tx, tz: sample.tz });
      }

      // Now test 20 random procedural tiles (including building roof + vehicle chassis exclusion)
      for (let i = 0; i < 20; i += 1) {
        const tx = Math.floor(seededUnit(i + 1) * 40) - 20;
        const tz = Math.floor(seededUnit(i + 101) * 40) - 20;
        const expectedY = Number((seededUnit(i + 201) * 30).toFixed(2));
        const colliderData = makeProceduralTileCollider(tx, tz, expectedY);

        physics.setFocusPosition(colliderData.centerX, colliderData.centerZ);
        bus.emitLoaded({
          tx,
          tz,
          centerX: colliderData.centerX,
          centerZ: colliderData.centerZ,
          colliderData,
        });

        // Place a dynamic vehicle directly under the raycast point to confirm raycast ignores dynamic bodies
        const chassis = physics.createVehicleChassis(
          { x: colliderData.centerX, y: expectedY + 5, z: colliderData.centerZ },
          0,
          TEST_TAXI_PROFILE,
        );

        // Raycast at tile center where building roof (+20 m) and vehicle (+5 m) both sit above ground
        const hit = physics.raycastGround(colliderData.centerX, colliderData.centerZ, 200);
        expect(hit).not.toBeNull();
        expect(hit!.y).toBeCloseTo(expectedY, 3);
        expect(Math.abs(hit!.normalY)).toBeCloseTo(1, 3);

        chassis.dispose();
        bus.emitEvicted({ tx, tz });
      }

      // Dynamic chassis settles cleanly onto ground under gravity and interpolates pose
      const tile0 = makeProceduralTileCollider(0, 0, 2.0);
      physics.setFocusPosition(tile0.centerX, tile0.centerZ);
      bus.emitLoaded({
        tx: 0,
        tz: 0,
        centerX: tile0.centerX,
        centerZ: tile0.centerZ,
        colliderData: tile0,
      });

      const dropChassis = physics.createVehicleChassis(
        { x: tile0.centerX + 50, y: 4.0, z: tile0.centerZ + 50 },
        Math.PI * 0.25,
        TEST_TAXI_PROFILE,
      );

      for (let f = 0; f < 90; f += 1) {
        physics.step(1 / 60);
      }

      const outPos = new THREE.Vector3();
      const outQuat = new THREE.Quaternion();
      dropChassis.getInterpolatedPose(physics.getInterpolationAlpha(), outPos, outQuat);
      // Chassis half-height is 0.45 m on ground at y = 2.0 m -> rests near 2.45 m
      expect(outPos.y).toBeGreaterThan(2.3);
      expect(outPos.y).toBeLessThan(2.65);

      dropChassis.dispose();
      bus.emitEvicted({ tx: 0, tz: 0 });
    } finally {
      unsub();
      physics.dispose();
    }
  });
});
