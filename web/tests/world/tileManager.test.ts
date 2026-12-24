import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { TileEntry, TileManifest } from '../../src/contracts/types.ts';
import type { InstanceBufferData, TileMaterialFactory } from '../../src/core/worldInterfaces.ts';
import type { DecodedGlbResult } from '../../src/world/tileBinaryDecoders.ts';
import {
  TileManager,
  computeTilePriority,
  selectTileLod,
  type TileDecodeService,
} from '../../src/world/tileManager.ts';

function makeTileEntry(tx: number, tz: number, includeL1 = true, includeL2 = true): TileEntry {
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
            kind: 'buildings_glb',
            path: `tiles/t_${tx}_${tz}/l0_buildings.glb`,
            bytes: 1024,
            sha256: dummyHash,
            triangles: 12,
          },
          {
            kind: 'collider_glb',
            path: `tiles/t_${tx}_${tz}/l0_collider.glb`,
            bytes: 512,
            sha256: dummyHash,
            triangles: 4,
          },
          {
            kind: 'macrocolor_ktx2',
            path: `tiles/t_${tx}_${tz}/macrocolor.webp`,
            bytes: 256,
            sha256: dummyHash,
            triangles: null,
          },
        ],
        total_bytes: 1792,
      },
      l1: includeL1
        ? {
            files: [
              {
                kind: 'buildings_glb',
                path: `tiles/t_${tx}_${tz}/l1_buildings.glb`,
                bytes: 512,
                sha256: dummyHash,
                triangles: 4,
              },
            ],
            total_bytes: 512,
          }
        : null,
      l2: includeL2
        ? {
            files: [
              {
                kind: 'buildings_glb',
                path: `tiles/t_${tx}_${tz}/l2_buildings.glb`,
                bytes: 256,
                sha256: dummyHash,
                triangles: 2,
              },
            ],
            total_bytes: 256,
          }
        : null,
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
    content_hash: 'testhash1234',
    lod_thresholds: {
      lod0_max_m: 400,
      lod1_max_m: 1200,
      lod2_max_m: 2500,
      hysteresis_m: 40,
    },
    bounds: {
      min_tx: -20,
      max_tx: 220,
      min_tz: -20,
      max_tz: 20,
    },
    tiles,
  };
}

function makeMockDecoder(): TileDecodeService {
  return {
    decodeGlb(_buffer, fileKind, tx, tz): Promise<{ result: DecodedGlbResult; decodeMs: number }> {
      if (fileKind === 'collider_glb') {
        return Promise.resolve({
          decodeMs: 0.2,
          result: {
            primitives: [],
            colliderData: {
              tx,
              tz,
              centerX: (tx + 0.5) * 256,
              centerZ: (tz + 0.5) * 256,
              groundPositions: new Float32Array([0, 0, 0, 10, 0, 0, 0, 0, 10]),
              groundIndices: new Uint32Array([0, 1, 2]),
              buildingPositions: new Float32Array([0, 0, 0, 5, 0, 0, 0, 15, 0]),
              buildingIndices: new Uint32Array([0, 1, 2]),
            },
          },
        });
      }
      return Promise.resolve({
        decodeMs: 0.4,
        result: {
          colliderData: null,
          primitives: [
            {
              nodeName: `buildings_facade_t_${tx}_${tz}`,
              materialName: 'mat_building_facade',
              extras: { tx, tz },
              mode: 4,
              positions: new Float32Array([-10, 0, -10, 10, 0, -10, 0, 20, 10]),
              normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
              uvs: new Float32Array([0, 0, 1, 0, 0.5, 1]),
              archetypeId: new Float32Array([1, 1, 1]),
              roofId: new Float32Array([0, 0, 0]),
              buildingHeight: new Float32Array([20, 20, 20]),
              buildingSeed: new Float32Array([0.25, 0.25, 0.25]),
              heightSource: new Float32Array([3, 3, 3]),
              extraAttributes: {},
              indices: new Uint16Array([0, 1, 2]),
            },
          ],
        },
      });
    },
    decodeBdin(): Promise<{ result: InstanceBufferData; decodeMs: number }> {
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
}

function makeCameraAt(x: number, z: number, lookX: number, lookZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.25, 3000);
  cam.position.set(x, 20, z);
  cam.lookAt(lookX, 20, lookZ);
  cam.updateMatrixWorld();
  return cam;
}

async function flushMicrotasks(rounds = 8): Promise<void> {
  for (let i = 0; i < rounds; i += 1) {
    await Promise.resolve();
  }
}

describe('LOD selection & priority scoring', () => {
  const thresholds = { lod0_max_m: 400, lod1_max_m: 1200, lod2_max_m: 2500, hysteresis_m: 40 };

  it('prevents LOD flicker across the 40 m hysteresis band', () => {
    // Initial selection at 390 m -> l0
    let lod = selectTileLod(390, null, thresholds);
    expect(lod).toBe('l0');

    // Cross nominal 400 m boundary to 415 m (within 400 + 20 = 420 m): stays l0
    lod = selectTileLod(415, lod, thresholds);
    expect(lod).toBe('l0');

    // Move back to 395 m: still l0
    lod = selectTileLod(395, lod, thresholds);
    expect(lod).toBe('l0');

    // Exceed 420 m -> switches to l1
    lod = selectTileLod(425, lod, thresholds);
    expect(lod).toBe('l1');

    // Move back into [380, 420] band at 395 m: stays l1
    lod = selectTileLod(395, lod, thresholds);
    expect(lod).toBe('l1');

    // Cross below 380 m -> switches back to l0
    lod = selectTileLod(375, lod, thresholds);
    expect(lod).toBe('l0');
  });

  it('prioritizes closer tiles and tiles in front of the camera over behind/far tiles', () => {
    const camX = 0;
    const camZ = 0;
    const fwdX = 0;
    const fwdZ = -1; // Looking north (-z)
    const drawDist = 1200;

    const aheadClose = computeTilePriority(camX, camZ, fwdX, fwdZ, 0, -256, drawDist);
    const behindClose = computeTilePriority(camX, camZ, fwdX, fwdZ, 0, 256, drawDist);
    const aheadFar = computeTilePriority(camX, camZ, fwdX, fwdZ, 0, -1000, drawDist);

    expect(aheadClose).toBeGreaterThan(behindClose);
    expect(behindClose).toBeGreaterThan(aheadFar);
  });
});

describe('TileManager streaming lifecycle', () => {
  it('fetches visible tiles in priority order and respects frustum culling', async () => {
    const manifest = makeManifest([
      makeTileEntry(0, -1), // center (128, -128) -> ahead
      makeTileEntry(0, 1), // center (128, 384) -> behind
      makeTileEntry(0, -4), // center (128, -896) -> far ahead
    ]);

    const fetchedUrls: string[] = [];
    const manager = new TileManager({
      baseUrl: '/world',
      manifest,
      qualityPreset: {
        name: 'medium',
        renderScale: 1,
        drawDistanceM: 1200,
        shadowDistanceM: 160,
        shadowCascades: 2,
        trafficDensity: 0.7,
        reflections: true,
      },
      maxConcurrentFetches: 1,
      cacheStorage: null,
      decoder: makeMockDecoder(),
      macroTextureLoader: () =>
        Promise.resolve(new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1)),
      fetchFn: (input) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        fetchedUrls.push(url);
        return Promise.resolve(new Response(new ArrayBuffer(16), { status: 200 }));
      },
    });

    await manager.init();
    const cam = makeCameraAt(128, 128, 128, -500);
    manager.update(cam);
    await flushMicrotasks();

    // First tile started under concurrency=1 must be (0, -1) (ahead & close)
    expect(fetchedUrls[0]).toContain('t_0_-1');

    // Pump remaining frames until all 3 tiles finish
    for (let i = 0; i < 6; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }

    expect(manager.getStats().loadedTiles).toBe(3);
    expect(manager.isTileVisible(0, -1)).toBe(true);
    expect(manager.isTileVisible(0, -4)).toBe(true);
    expect(manager.isTileVisible(0, 1)).toBe(false); // behind camera -> frustum culled
    manager.dispose();
  });

  it('cancels in-flight fetches with AbortController when a tile drops out of range', async () => {
    const manifest = makeManifest([makeTileEntry(0, -3)]); // z in [-768, -512]
    let abortedCount = 0;

    const pendingResolvers: Array<() => void> = [];
    const manager = new TileManager({
      baseUrl: '/world',
      manifest,
      qualityPreset: {
        name: 'low',
        renderScale: 0.75,
        drawDistanceM: 600,
        shadowDistanceM: 80,
        shadowCascades: 1,
        trafficDensity: 0.35,
        reflections: false,
      },
      cacheStorage: null,
      decoder: makeMockDecoder(),
      macroTextureLoader: () => Promise.resolve(null),
      fetchFn: (_input, init) =>
        new Promise<Response>((resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            abortedCount += 1;
            reject(new DOMException('Aborted', 'AbortError'));
          });
          pendingResolvers.push(() => resolve(new Response(new ArrayBuffer(16), { status: 200 })));
        }),
    });

    await manager.init();
    const cam = makeCameraAt(128, -100, 128, -700); // dist to box = 412 <= 600 -> starts fetch
    manager.update(cam);
    await flushMicrotasks();
    expect(manager.getStats().loadingTiles).toBe(1);

    // Move camera far south so tile (0, -3) is out of 600 m range
    cam.position.set(128, 20, 500);
    cam.lookAt(128, 20, 1000);
    manager.update(cam);
    await flushMicrotasks();

    expect(abortedCount).toBeGreaterThanOrEqual(1);
    expect(manager.getStats().loadingTiles).toBe(0);
    expect(manager.getStats().loadedTiles).toBe(0);

    // Resolve any leftover mocked promises cleanly
    for (const r of pendingResolvers) {
      r();
    }
    manager.dispose();
  });

  it('passes 200-cycle load/evict GPU leak test with renderer.info.memory returning strictly to baseline', async () => {
    // 220 tiles arranged along +X so each camera step loads a new tile and LRU-evicts an old one
    const tiles: TileEntry[] = [];
    for (let tx = 0; tx < 220; tx += 1) {
      tiles.push(makeTileEntry(tx, 0, false, false));
    }
    const manifest = makeManifest(tiles);

    // Track Three.js geometries and textures just like WebGLRenderer.info.memory
    const liveGeometries = new Set<THREE.BufferGeometry>();
    const liveTextures = new Set<THREE.Texture>();
    let sharedMaterialDisposeCalls = 0;

    const sharedFactoryMaterial = new THREE.MeshBasicMaterial();
    const origMatDispose = sharedFactoryMaterial.dispose.bind(sharedFactoryMaterial);
    sharedFactoryMaterial.dispose = () => {
      sharedMaterialDisposeCalls += 1;
      origMatDispose();
    };

    const mockFactory: TileMaterialFactory = {
      getTerrainMaterial: () => sharedFactoryMaterial,
      getBuildingMaterial: () => sharedFactoryMaterial,
      getRoadMaterial: () => sharedFactoryMaterial,
      getWaterMaterial: () => sharedFactoryMaterial,
      createTreeInstances: () => [],
      createLampInstances: () => [],
      createPropInstances: () => [],
    };

    // Mock WebGLRenderer-like memory inspector tied to geometry/texture dispose hooks
    const rendererInfo = {
      memory: {
        get geometries(): number {
          return liveGeometries.size;
        },
        get textures(): number {
          return liveTextures.size;
        },
      },
    };

    // Intercept geometry/texture creation via scene attachment + dispose tracking
    const trackUploadedResources = (root: THREE.Object3D): void => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const geom = obj.geometry as THREE.BufferGeometry;
          if (!liveGeometries.has(geom)) {
            liveGeometries.add(geom);
            const origDispose = geom.dispose.bind(geom);
            geom.dispose = () => {
              liveGeometries.delete(geom);
              origDispose();
            };
          }
        }
      });
    };

    const manager = new TileManager({
      baseUrl: '/world',
      manifest,
      materialFactory: mockFactory,
      qualityPreset: {
        name: 'low',
        renderScale: 0.75,
        drawDistanceM: 300,
        shadowDistanceM: 80,
        shadowCascades: 1,
        trafficDensity: 0.35,
        reflections: false,
      },
      maxLoadedTiles: 4,
      gpuBudgetMb: 64,
      cacheStorage: null,
      decoder: makeMockDecoder(),
      macroTextureLoader: () => {
        const tex = new THREE.DataTexture(new Uint8Array([120, 130, 110, 255]), 1, 1);
        liveTextures.add(tex);
        const origTexDispose = tex.dispose.bind(tex);
        tex.dispose = () => {
          liveTextures.delete(tex);
          origTexDispose();
        };
        return Promise.resolve(tex);
      },
      fetchFn: () => Promise.resolve(new Response(new ArrayBuffer(16), { status: 200 })),
    });

    const loadedEvents: Array<{ tx: number; tz: number }> = [];
    const evictedEvents: Array<{ tx: number; tz: number }> = [];
    manager.onTileLoaded((e) => {
      loadedEvents.push({ tx: e.tx, tz: e.tz });
      expect(e.colliderData).not.toBeNull();
      trackUploadedResources(manager.tilesRoot);
    });
    manager.onTileEvicted((e) => {
      evictedEvents.push({ tx: e.tx, tz: e.tz });
    });

    await manager.init();

    const baselineGeometries = rendererInfo.memory.geometries;
    const baselineTextures = rendererInfo.memory.textures;
    expect(baselineGeometries).toBe(0);
    expect(baselineTextures).toBe(0);

    const cam = makeCameraAt(128, 128, 384, 128);
    // Run >200 load/evict cycles by marching along +X
    for (let step = 0; step < 210; step += 1) {
      cam.position.set(step * 256 + 128, 20, 128);
      cam.lookAt(step * 256 + 384, 20, 128);
      manager.update(cam);
      await flushMicrotasks();
      manager.update(cam); // upload + LRU evict
      await flushMicrotasks();
    }

    const midStats = manager.getStats();
    expect(loadedEvents.length).toBeGreaterThanOrEqual(205);
    expect(evictedEvents.length).toBeGreaterThanOrEqual(200);
    expect(midStats.evictedTiles).toBeGreaterThanOrEqual(200);
    expect(midStats.loadedTiles).toBeLessThanOrEqual(4);
    expect(sharedMaterialDisposeCalls).toBe(0);

    // Drop budget to 0 to evict all remaining active tiles and verify strict return to baseline
    manager.setGpuBudgetMb(0, 0);
    manager.update(cam);
    expect(manager.getStats().loadedTiles).toBe(0);
    expect(rendererInfo.memory.geometries).toBe(baselineGeometries);
    expect(rendererInfo.memory.textures).toBe(baselineTextures);
    expect(sharedMaterialDisposeCalls).toBe(0);

    manager.dispose();
    origMatDispose();
  });

  it('swaps LOD groups cleanly with hysteresis, configures macro textures, and respects upload budget', async () => {
    const manifest = makeManifest([makeTileEntry(0, 0, true, true)]);
    let capturedMacroTex: THREE.Texture | null = null;

    const manager = new TileManager({
      baseUrl: '/world',
      manifest,
      qualityPreset: {
        name: 'high',
        renderScale: 1,
        drawDistanceM: 1800,
        shadowDistanceM: 240,
        shadowCascades: 3,
        trafficDensity: 1,
        reflections: true,
      },
      uploadBudgetMs: 0.01, // force time-slicing across multiple frames
      cacheStorage: null,
      decoder: makeMockDecoder(),
      macroTextureLoader: () => {
        const tex = new THREE.DataTexture(new Uint8Array([10, 20, 30, 255]), 1, 1);
        capturedMacroTex = tex;
        return Promise.resolve(tex);
      },
      fetchFn: () => Promise.resolve(new Response(new ArrayBuffer(16), { status: 200 })),
    });

    await manager.init();

    // Start within 400 m of tile (0,0) center (128, 128) -> l0
    const cam = makeCameraAt(128, 128, 128, -200);
    for (let i = 0; i < 4; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }
    expect(manager.getLoadedTileLod(0, 0)).toBe('l0');
    expect(capturedMacroTex).not.toBeNull();
    expect(capturedMacroTex!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(capturedMacroTex!.wrapS).toBe(THREE.ClampToEdgeWrapping);
    expect(capturedMacroTex!.wrapT).toBe(THREE.ClampToEdgeWrapping);
    expect(capturedMacroTex!.flipY).toBe(false);

    // Move to 415 m from center (inside 400+20=420 m hysteresis): should stay l0
    cam.position.set(128, 20, 128 + 415);
    cam.lookAt(128, 20, 128);
    for (let i = 0; i < 3; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }
    expect(manager.getLoadedTileLod(0, 0)).toBe('l0');

    // Move to 450 m from center (> 420 m): should swap smoothly to l1
    cam.position.set(128, 20, 128 + 450);
    cam.lookAt(128, 20, 128);
    for (let i = 0; i < 4; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }
    expect(manager.getLoadedTileLod(0, 0)).toBe('l1');

    // Move back to 395 m from center (> 380 m): stays l1 due to hysteresis
    cam.position.set(128, 20, 128 + 395);
    cam.lookAt(128, 20, 128);
    for (let i = 0; i < 3; i += 1) {
      manager.update(cam);
      await flushMicrotasks();
    }
    expect(manager.getLoadedTileLod(0, 0)).toBe('l1');

    manager.dispose();
  });
});
