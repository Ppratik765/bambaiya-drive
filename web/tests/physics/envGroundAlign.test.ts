import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { TileEntry, TileManifest } from '../../src/contracts/types.ts';
import { getQualityPreset } from '../../src/core/cityConfig.ts';
import type {
  InstanceBufferData,
  TileColliderData,
  TileEvictedEvent,
  TileLifecycleEvents,
  TileLoadedEvent,
  VehicleProfile,
} from '../../src/core/worldInterfaces.ts';
import {
  createPhysicsWorld,
  flattenGroundPositionsForEnv,
  groundBuildingPositionsForEnv,
  MUMBAI_ENV_DECK_OVERRIDES,
  quantizeDeckHeightRh,
  type BridgeDeckOverride,
} from '../../src/physics/index.ts';
import { VEHICLE_GROUND_CLEARANCE_M } from '../../src/vehicles/playerMode.ts';
import type { DecodedGlbResult } from '../../src/world/tileBinaryDecoders.ts';
import { TileManager, type TileDecodeService } from '../../src/world/tileManager.ts';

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

function makeTileColliderAt(
  tx: number,
  tz: number,
  elevationM: number,
  buildingHeightM = 18,
): TileColliderData {
  const centerX = (tx + 0.5) * 256;
  const centerZ = (tz + 0.5) * 256;
  return {
    tx,
    tz,
    centerX,
    centerZ,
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
      -10,
      elevationM - 0.5,
      -10,
      10,
      elevationM - 0.5,
      -10,
      10,
      elevationM + buildingHeightM,
      -10,
      -10,
      elevationM + buildingHeightM,
      -10,
    ]),
    buildingIndices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}

function makeTileEntry(tx: number, tz: number): TileEntry {
  const minX = tx * 256;
  const minZ = tz * 256;
  const dummyHash = '0'.repeat(64);
  return {
    tx,
    tz,
    bounds_local: {
      min_x: minX,
      max_x: minX + 256,
      min_z: minZ,
      max_z: minZ + 256,
    },
    has_land: true,
    has_water: false,
    lods: {
      l0: {
        files: [
          {
            kind: 'terrain_glb',
            path: `tiles/t_${tx}_${tz}/l0_terrain.glb`,
            bytes: 512,
            sha256: dummyHash,
            triangles: 8,
          },
          {
            kind: 'buildings_glb',
            path: `tiles/t_${tx}_${tz}/l0_buildings.glb`,
            bytes: 1024,
            sha256: dummyHash,
            triangles: 12,
          },
          {
            kind: 'roads_glb',
            path: `tiles/t_${tx}_${tz}/l0_roads.glb`,
            bytes: 512,
            sha256: dummyHash,
            triangles: 6,
          },
          {
            kind: 'water_glb',
            path: `tiles/t_${tx}_${tz}/l0_water.glb`,
            bytes: 256,
            sha256: dummyHash,
            triangles: 4,
          },
          {
            kind: 'trees_bin',
            path: `tiles/t_${tx}_${tz}/trees.bin`,
            bytes: 128,
            sha256: dummyHash,
            triangles: null,
          },
          {
            kind: 'lamps_bin',
            path: `tiles/t_${tx}_${tz}/lamps.bin`,
            bytes: 128,
            sha256: dummyHash,
            triangles: null,
          },
          {
            kind: 'props_bin',
            path: `tiles/t_${tx}_${tz}/props.bin`,
            bytes: 128,
            sha256: dummyHash,
            triangles: null,
          },
          {
            kind: 'macrocolor_ktx2',
            path: `tiles/t_${tx}_${tz}/macrocolor.webp`,
            bytes: 256,
            sha256: dummyHash,
            triangles: null,
          },
          {
            kind: 'collider_glb',
            path: `tiles/t_${tx}_${tz}/l0_collider.glb`,
            bytes: 512,
            sha256: dummyHash,
            triangles: 4,
          },
        ],
        total_bytes: 3456,
      },
      l1: null,
      l2: null,
    },
  };
}

function makeManifest(tiles: TileEntry[]): TileManifest {
  return {
    version: 1,
    city_id: 'mumbai',
    crs: 'EPSG:32643',
    origin: {
      lat: 18.955,
      lon: 72.83,
      utm_easting: 271474.12,
      utm_northing: 2097170.38,
    },
    tile_size_m: 256,
    traffic_side: 'left',
    content_hash: 'm7e-test-hash',
    lod_thresholds: {
      lod0_max_m: 400,
      lod1_max_m: 1200,
      lod2_max_m: 2500,
      hysteresis_m: 40,
    },
    bounds: { min_tx: -20, max_tx: 20, min_tz: -20, max_tz: 20 },
    tiles,
  };
}

async function flushMicrotasks(rounds = 8): Promise<void> {
  for (let i = 0; i < rounds; i += 1) {
    await Promise.resolve();
  }
}

describe('env vertical alignment & flat mode', () => {
  it('flattens hilly non-bridge tiles to y = 0 and seats buildings on y = 0 without mutating source buffers', async () => {
    const physics = await createPhysicsWorld();
    const bus = createLifecycleBus();
    const unsub = physics.attachTileLifecycle(bus);

    try {
      // Malabar Hill (~28 m) and Cumballa Hill (~19 m) and Colaba (~1.5 m)
      const tiles = [
        makeTileColliderAt(0, 0, 28.0, 24),
        makeTileColliderAt(1, 0, 19.0, 18),
        makeTileColliderAt(-1, 0, 1.5, 14),
      ];
      for (const t of tiles) {
        bus.emitLoaded({
          tx: t.tx,
          tz: t.tz,
          centerX: t.centerX,
          centerZ: t.centerZ,
          colliderData: t,
        });
      }

      // Default (?env=off): preserves real terrain height
      expect(physics.isEnvFlatMode()).toBe(false);
      physics.setFocusPosition(tiles[0]!.centerX, tiles[0]!.centerZ);
      const hillBefore = physics.raycastGround(tiles[0]!.centerX, tiles[0]!.centerZ, 200);
      expect(hillBefore).not.toBeNull();
      expect(hillBefore!.y).toBeCloseTo(28.0, 2);

      // Enable env flat mode: all non-bridge tiles flatten cleanly to y = 0
      physics.setEnvFlatMode(true);
      expect(physics.isEnvFlatMode()).toBe(true);
      for (const t of tiles) {
        physics.setFocusPosition(t.centerX, t.centerZ);
        const hit = physics.raycastGround(t.centerX, t.centerZ, 200);
        expect(hit).not.toBeNull();
        expect(hit!.y).toBeCloseTo(0, 3);
        expect(hit!.normalY).toBeCloseTo(1, 3);
      }

      // Source tile buffers must remain unmutated so toggling off restores original terrain
      expect(tiles[0]!.groundPositions[1]).toBeCloseTo(28.0, 3);
      const groundedBldgs = groundBuildingPositionsForEnv(
        tiles[0]!.buildingPositions,
        tiles[0]!.groundPositions,
      );
      expect(groundedBldgs[1]).toBeCloseTo(-0.5, 3);
      expect(groundedBldgs[7]).toBeCloseTo(24.0, 3);

      // Vehicle spawned at groundHit.y + VEHICLE_GROUND_CLEARANCE_M lands cleanly on y = 0 without sinking or large bounce
      physics.setFocusPosition(tiles[0]!.centerX, tiles[0]!.centerZ);
      const chassis = physics.createVehicleChassis(
        { x: tiles[0]!.centerX + 30, y: VEHICLE_GROUND_CLEARANCE_M, z: tiles[0]!.centerZ + 30 },
        0,
        TEST_TAXI_PROFILE,
      );
      for (let i = 0; i < 60; i += 1) {
        physics.step(1 / 60);
      }
      const pos = chassis.body.translation();
      // Chassis half-height is 0.45 m on y = 0 ground
      expect(pos.y).toBeGreaterThan(0.4);
      expect(pos.y).toBeLessThan(0.65);
      chassis.dispose();

      // Disable env flat mode: original 28 m terrain height returns immediately
      physics.setEnvFlatMode(false);
      expect(physics.isEnvFlatMode()).toBe(false);
      const hillAfter = physics.raycastGround(tiles[0]!.centerX, tiles[0]!.centerZ, 200);
      expect(hillAfter).not.toBeNull();
      expect(hillAfter!.y).toBeCloseTo(28.0, 2);
    } finally {
      unsub();
      physics.dispose();
    }
  });

  it('keeps Kemps Corner, JJ Flyover, and Coastal Road decks within 0.5 m of flyaroundbkk rh elevations', async () => {
    // Ground-truth continuous h values measured from third_party/flyaroundbkk/.work/mumbai/roads.parquet
    const bkkSamples: ReadonlyArray<{
      name: string;
      overrideId: string;
      continuousH: number;
      expectedRhM: number;
      sourceTestY: number;
    }> = [
      {
        name: 'Kemps Corner Flyover NB (line#1226)',
        overrideId: 'kemps-corner-flyover-nb',
        continuousH: 2.65,
        expectedRhM: 2.75,
        sourceTestY: 2.65,
      },
      {
        name: 'Kemps Corner Flyover SB (line#1270)',
        overrideId: 'kemps-corner-flyover-sb',
        continuousH: 2.09,
        expectedRhM: 2.0,
        sourceTestY: 2.09,
      },
      {
        name: 'J.J. Flyover (line#11005/#11027)',
        overrideId: 'jj-flyover',
        continuousH: 7.6,
        expectedRhM: 7.5,
        sourceTestY: 7.6,
      },
      {
        name: 'Worli Coastal Road L1 Ramp (line#2364)',
        overrideId: 'coastal-road-worli-l1',
        continuousH: 7.6,
        expectedRhM: 7.5,
        sourceTestY: 7.6,
      },
      {
        name: 'Worli Coastal Road L2 Ramp (line#2374)',
        overrideId: 'coastal-road-worli-l2',
        continuousH: 14.0,
        expectedRhM: 14.0,
        sourceTestY: 14.0,
      },
      {
        name: 'Coastal Road Haji Ali L4 Interchange (line#2410)',
        overrideId: 'coastal-road-haji-ali-l4',
        continuousH: 27.0,
        expectedRhM: 27.0,
        sourceTestY: 27.0,
      },
      {
        name: 'Rajiv Gandhi Sea Link South Approach',
        overrideId: 'sea-link-south-approach',
        continuousH: 11.93,
        expectedRhM: 12.0,
        sourceTestY: 11.93,
      },
    ];

    for (const s of bkkSamples) {
      const ov = MUMBAI_ENV_DECK_OVERRIDES.find((o) => o.id === s.overrideId);
      expect(ov, `missing override ${s.overrideId}`).toBeDefined();
      expect(quantizeDeckHeightRh(s.continuousH)).toBeCloseTo(s.expectedRhM, 4);
      expect(Math.abs(ov!.targetY - s.continuousH)).toBeLessThan(0.5);

      const cx = (ov!.minX + ov!.maxX) * 0.5;
      const cz = (ov!.minZ + ov!.maxZ) * 0.5;
      // Vertex on bridge deck stays aligned within 0.5 m of flyaroundbkk rh deck
      const deckVerts = flattenGroundPositionsForEnv(
        new Float32Array([0, s.sourceTestY, 0, 0, 0.2, 0]),
        cx,
        cz,
        MUMBAI_ENV_DECK_OVERRIDES,
      );
      expect(Math.abs(deckVerts[1]! - s.expectedRhM)).toBeLessThanOrEqual(0.5);
      // Ground vertex directly underneath the bridge stays flat at y = 0
      expect(deckVerts[4]).toBe(0);
    }

    // Verify PhysicsWorld deck slab collider hits the exact rh elevation and preserves y = 0 underneath
    const physics = await createPhysicsWorld();
    const bus = createLifecycleBus();
    const unsub = physics.attachTileLifecycle(bus);
    try {
      const slabOverrides: readonly BridgeDeckOverride[] = [
        {
          id: 'test-jj-slab',
          minX: 290,
          maxX: 310,
          minZ: 100,
          maxZ: 140,
          targetY: 7.5,
          minSourceY: 1.5,
          spawnDeckSlab: true,
        },
      ];
      const groundTile = makeTileColliderAt(1, 0, 12.0); // tile center (384, 128)
      physics.setFocusPosition(300, 120);
      bus.emitLoaded({
        tx: groundTile.tx,
        tz: groundTile.tz,
        centerX: groundTile.centerX,
        centerZ: groundTile.centerZ,
        colliderData: groundTile,
      });

      physics.setEnvFlatMode(true, slabOverrides);
      // From high above: hits the elevated deck slab at y = 7.5 m
      const deckHit = physics.raycastGround(300, 120, 80);
      expect(deckHit).not.toBeNull();
      expect(Math.abs(deckHit!.y - 7.5)).toBeLessThan(0.05);
      // From beneath the deck: hits the flat ground at y = 0 m
      const underHit = physics.raycastGround(300, 120, 4);
      expect(underHit).not.toBeNull();
      expect(Math.abs(underHit!.y - 0)).toBeLessThan(0.05);
    } finally {
      unsub();
      physics.dispose();
    }
  });
});

describe('TileManager colliders-only mode (env mode)', () => {
  it('hides tilesRoot, skips visual fetches/uploads, and emits tileLoaded/tileEvicted collider events', async () => {
    const manifest = makeManifest([makeTileEntry(0, 0), makeTileEntry(1, 0), makeTileEntry(2, 0)]);

    const fetchedUrls: string[] = [];
    let macroLoadCalls = 0;
    let glbVisualDecodeCalls = 0;
    let bdinDecodeCalls = 0;
    let colliderDecodeCalls = 0;

    const decoder: TileDecodeService = {
      decodeGlb(_buf, fileKind, tx, tz): Promise<{ result: DecodedGlbResult; decodeMs: number }> {
        if (fileKind === 'collider_glb') {
          colliderDecodeCalls += 1;
          return Promise.resolve({
            decodeMs: 0.1,
            result: {
              primitives: [],
              colliderData: makeTileColliderAt(tx, tz, 15.0),
            },
          });
        }
        glbVisualDecodeCalls += 1;
        return Promise.resolve({
          decodeMs: 0.2,
          result: {
            colliderData: null,
            primitives: [
              {
                nodeName: `buildings_facade_t_${tx}_${tz}`,
                materialName: 'mat_building_facade',
                extras: { tx, tz },
                mode: 4,
                positions: new Float32Array([0, 0, 0, 5, 0, 0, 0, 10, 0]),
                normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
                uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
                archetypeId: null,
                roofId: null,
                buildingHeight: null,
                buildingSeed: null,
                heightSource: null,
                extraAttributes: {},
                indices: new Uint16Array([0, 1, 2]),
              },
            ],
          },
        });
      },
      decodeBdin(): Promise<{ result: InstanceBufferData; decodeMs: number }> {
        bdinDecodeCalls += 1;
        return Promise.resolve({
          decodeMs: 0.1,
          result: {
            count: 0,
            flags: 0,
            positions: new Float32Array(0),
            yaws: new Float32Array(0),
            scales: new Float32Array(0),
            types: new Uint16Array(0),
            seeds: new Uint16Array(0),
          },
        });
      },
      dispose() {},
    };

    const manager = new TileManager({
      baseUrl: '/world',
      manifest,
      qualityPreset: getQualityPreset('medium'),
      maxLoadedTiles: 2,
      cacheStorage: null,
      decoder,
      macroTextureLoader: () => {
        macroLoadCalls += 1;
        return Promise.resolve(new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1));
      },
      fetchFn: (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        fetchedUrls.push(url);
        return Promise.resolve(new Response(new ArrayBuffer(16), { status: 200 }));
      },
    });

    const loadedEvents: TileLoadedEvent[] = [];
    const evictedEvents: TileEvictedEvent[] = [];
    manager.onTileLoaded((e) => loadedEvents.push(e));
    manager.onTileEvicted((e) => evictedEvents.push(e));

    // Disable visuals before streaming starts (env mode active)
    expect(manager.isVisualsEnabled()).toBe(true);
    manager.setVisualsEnabled(false);
    expect(manager.isVisualsEnabled()).toBe(false);
    expect(manager.tilesRoot.visible).toBe(false);

    await manager.init();

    const cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.25, 3000);
    cam.position.set(128, 20, 128);
    cam.lookAt(384, 20, 128);
    cam.updateMatrixWorld();

    for (let i = 0; i < 8; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }

    // Only collider_glb files should have been fetched and decoded
    expect(colliderDecodeCalls).toBeGreaterThanOrEqual(2);
    expect(glbVisualDecodeCalls).toBe(0);
    expect(bdinDecodeCalls).toBe(0);
    expect(macroLoadCalls).toBe(0);
    expect(fetchedUrls.every((u) => u.includes('manifest.json') || u.includes('collider'))).toBe(
      true,
    );

    // Zero GPU visual bytes uploaded; tilesRoot remains hidden
    expect(manager.tilesRoot.visible).toBe(false);
    expect(manager.getStats().gpuEstimatedMb).toBe(0);
    expect(manager.getStats().gpuTextureMb).toBe(0);
    expect(loadedEvents.length).toBeGreaterThanOrEqual(2);
    expect(loadedEvents.every((e) => e.colliderData !== null)).toBe(true);

    // Eviction event fires cleanly when maxLoadedTiles drops to 0
    manager.setGpuBudgetMb(0, 0);
    manager.update(cam);
    expect(evictedEvents.length).toBeGreaterThanOrEqual(2);
    expect(manager.getStats().loadedTiles).toBe(0);

    // Restoring visuals (?env=off) re-enables tilesRoot and fetches visual layers
    manager.setGpuBudgetMb(64, 16);
    manager.setVisualsEnabled(true);
    expect(manager.isVisualsEnabled()).toBe(true);
    expect(manager.tilesRoot.visible).toBe(true);
    for (let i = 0; i < 8; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }
    expect(glbVisualDecodeCalls).toBeGreaterThanOrEqual(1);
    expect(macroLoadCalls).toBeGreaterThanOrEqual(1);

    manager.dispose();
  });
});
