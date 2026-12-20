import { describe, expect, it } from 'vitest';
import type {
  TileColliderData,
  TileEvictedEvent,
  TileLifecycleEvents,
  TileLoadedEvent,
  VehicleProfile,
} from '../../src/core/worldInterfaces.ts';
import { createPhysicsWorld, sanitizeTrimesh } from '../../src/physics/index.ts';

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
  };
}

function makeThinWallTileCollider(): TileColliderData {
  // Large flat ground at y = 0 and a thin single-plane vertical building wall at z = 0 (thickness = 0!)
  // spanning x in [-80, 80], y in [0, 30].
  return {
    tx: 0,
    tz: 0,
    centerX: 128,
    centerZ: 128,
    groundPositions: new Float32Array([-128, 0, -128, 128, 0, -128, 128, 0, 128, -128, 0, 128]),
    groundIndices: new Uint32Array([0, 2, 1, 0, 3, 2]),
    buildingPositions: new Float32Array([-80, 0, 0, 80, 0, 0, 80, 30, 0, -80, 30, 0]),
    buildingIndices: new Uint32Array([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]),
  };
}

describe('anti-tunnelling CCD and trimesh sanitization', () => {
  it('prevents tunnelling in 200 high-speed (80 km/h) impacts against thin building trimesh walls', async () => {
    const physics = await createPhysicsWorld();
    const bus = createLifecycleBus();
    const unsub = physics.attachTileLifecycle(bus);

    try {
      expect(physics.getRawWorld().integrationParameters.maxCcdSubsteps).toBeGreaterThanOrEqual(4);

      const tile = makeThinWallTileCollider();
      physics.setFocusPosition(tile.centerX, tile.centerZ);
      bus.emitLoaded({
        tx: 0,
        tz: 0,
        centerX: tile.centerX,
        centerZ: tile.centerZ,
        colliderData: tile,
      });

      const speedMps = 80 / 3.6; // 22.222 m/s
      const wallWorldZ = tile.centerZ; // z = 128

      let tunnelCount = 0;
      for (let i = 0; i < 200; i += 1) {
        // Vary lateral offset along the wall and yaw impact angle (-25 deg .. +25 deg)
        const offsetX = ((i % 20) - 9.5) * 4.0;
        const yawAngle = (((i % 11) - 5) / 5) * (Math.PI / 7);
        const startZ = wallWorldZ + 4.5;

        const chassis = physics.createVehicleChassis(
          { x: tile.centerX + offsetX, y: 0.65, z: startZ },
          yawAngle,
          TEST_TAXI_PROFILE,
        );

        const vx = -Math.sin(yawAngle) * speedMps;
        const vz = -Math.cos(yawAngle) * speedMps;
        chassis.body.setLinvel({ x: vx, y: 0, z: vz }, true);

        // Step ~0.6 s so the vehicle travels ~13.3 m (well past the wall if it were to tunnel)
        for (let stepIdx = 0; stepIdx < 36; stepIdx += 1) {
          physics.step(1 / 60);
          // Re-assert forward drive impulse during approach so it hits hard
          if (stepIdx < 8) {
            chassis.body.setLinvel({ x: vx, y: chassis.body.linvel().y, z: vz }, true);
          }
          const p = chassis.body.translation();
          if (p.z < wallWorldZ - 0.1) {
            tunnelCount += 1;
            break;
          }
        }

        chassis.dispose();
      }

      expect(tunnelCount).toBe(0);
    } finally {
      unsub();
      physics.dispose();
    }
  }, 15_000);

  it('safely filters degenerate, NaN, and out-of-range trimesh data without crashing', async () => {
    expect(sanitizeTrimesh(new Float32Array([0, 0, 0]), new Uint32Array([0, 1, 2]))).toBeNull();
    expect(
      sanitizeTrimesh(
        new Float32Array([0, Number.NaN, 0, 1, 0, 0, 0, 0, 1]),
        new Uint32Array([0, 1, 2]),
      ),
    ).toBeNull();

    // Mix of 1 degenerate triangle (0,0,1) + 1 out-of-range triangle (0,1,99) + 1 valid triangle (0,1,2)
    const mixed = sanitizeTrimesh(
      new Float32Array([0, 0, 0, 10, 0, 0, 0, 0, 10]),
      new Uint32Array([0, 0, 1, 0, 1, 99, 0, 1, 2]),
    );
    expect(mixed).not.toBeNull();
    expect(Array.from(mixed!.indices)).toEqual([0, 1, 2]);

    const physics = await createPhysicsWorld();
    const bus = createLifecycleBus();
    const unsub = physics.attachTileLifecycle(bus);
    try {
      bus.emitLoaded({
        tx: 0,
        tz: 0,
        centerX: 128,
        centerZ: 128,
        colliderData: {
          tx: 0,
          tz: 0,
          centerX: 128,
          centerZ: 128,
          groundPositions: new Float32Array(0),
          groundIndices: new Uint32Array(0),
          buildingPositions: new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0]), // collinear degenerate
          buildingIndices: new Uint32Array([0, 1, 2]),
        },
      });
      expect(physics.getStats().activeTileColliders).toBe(0);
    } finally {
      unsub();
      physics.dispose();
    }
  }, 15_000);
});
