import * as THREE from 'three';
import type {
  LodThresholds,
  TileEntry,
  TileFile,
  TileFileKind,
  TileLodPayload,
  TileManifest,
} from '../contracts/types.ts';
import { getQualityPreset } from '../core/cityConfig.ts';
import { FloatingOriginState } from '../core/floatingOrigin.ts';
import type {
  BuildingMaterialGroup,
  InstanceBufferData,
  QualityPreset,
  RoadSurfaceKind,
  TileColliderData,
  TileEvictedEvent,
  TileLifecycleEvents,
  TileLoadedEvent,
  TileMaterialFactory,
  TileStreamStats,
} from '../core/worldInterfaces.ts';
import { isDeferredGbufferMaterial } from '../render/deferred/gbuffer.ts';
import {
  parseBdinBuffer,
  parseGlbBuffer,
  type DecodedGlbResult,
  type DecodedPrimitive,
  type MeshoptDecodeAdapter,
} from './tileBinaryDecoders.ts';
import { TileCache, type TileCacheStorageLike } from './tileCache.ts';
import type { WorkerDecodeRequest, WorkerDecodeResponse } from './tileDecodeWorker.ts';

export type TileLodLevel = 'l0' | 'l1' | 'l2';

export interface TileDecodeService {
  decodeGlb(
    buffer: ArrayBuffer,
    fileKind: TileFileKind,
    tx: number,
    tz: number,
    tileSizeM: number,
  ): Promise<{ result: DecodedGlbResult; decodeMs: number }>;
  decodeBdin(
    buffer: ArrayBuffer,
    fileKind: TileFileKind,
    tx: number,
    tz: number,
    tileSizeM: number,
  ): Promise<{ result: InstanceBufferData; decodeMs: number }>;
  dispose(): void;
}

export type MacroTextureLoaderFn = (
  url: string,
  signal: AbortSignal,
  cache: TileCache,
) => Promise<THREE.Texture | null>;

export interface TileManagerOptions {
  readonly baseUrl?: string;
  readonly manifest?: TileManifest;
  readonly qualityPreset?: QualityPreset;
  readonly materialFactory?: TileMaterialFactory | null;
  readonly floatingOrigin?: FloatingOriginState;
  readonly gpuBudgetMb?: number;
  readonly maxLoadedTiles?: number;
  readonly maxConcurrentFetches?: number;
  readonly uploadBudgetMs?: number;
  readonly cacheStorage?: TileCacheStorageLike | null;
  readonly fetchFn?: typeof fetch;
  readonly decoder?: TileDecodeService;
  readonly macroTextureLoader?: MacroTextureLoaderFn;
  readonly ktx2Transcoder?: (buffer: ArrayBuffer, url: string) => Promise<THREE.Texture | null>;
}

interface PendingWorkerRequest {
  readonly resolve: (value: WorkerDecodeResponse) => void;
  readonly reject: (reason: unknown) => void;
}

/**
 * Default decode client using a dedicated Web Worker in browser environments,
 * with a direct async fallback when `Worker` is unavailable (e.g. Node/Vitest).
 */
export class DefaultTileDecodeService implements TileDecodeService {
  private worker: Worker | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, PendingWorkerRequest>();
  private meshoptFallback: Promise<MeshoptDecodeAdapter> | null = null;

  private ensureWorker(): Worker | null {
    if (this.worker) {
      return this.worker;
    }
    if (typeof Worker === 'undefined') {
      return null;
    }
    try {
      const worker = new Worker(new URL('./tileDecodeWorker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<WorkerDecodeResponse>) => {
        const msg = event.data;
        const entry = this.pending.get(msg.id);
        if (!entry) {
          return;
        }
        this.pending.delete(msg.id);
        entry.resolve(msg);
      };
      worker.onerror = (err) => {
        for (const entry of this.pending.values()) {
          entry.reject(new Error(err.message || 'Tile decode worker error'));
        }
        this.pending.clear();
      };
      this.worker = worker;
      return worker;
    } catch {
      return null;
    }
  }

  private async getMeshoptFallback(): Promise<MeshoptDecodeAdapter> {
    if (!this.meshoptFallback) {
      this.meshoptFallback = import('meshoptimizer').then(async (mod) => {
        await mod.MeshoptDecoder.ready;
        return mod.MeshoptDecoder;
      });
    }
    return this.meshoptFallback;
  }

  async decodeGlb(
    buffer: ArrayBuffer,
    fileKind: TileFileKind,
    tx: number,
    tz: number,
    tileSizeM: number,
  ): Promise<{ result: DecodedGlbResult; decodeMs: number }> {
    const worker = this.ensureWorker();
    if (worker) {
      const resp = await this.postToWorker(worker, {
        id: this.nextId++,
        kind: 'glb',
        fileKind,
        tx,
        tz,
        tileSizeM,
        buffer,
      });
      if (!resp.ok) {
        throw new Error(resp.error);
      }
      if (resp.kind !== 'glb') {
        throw new Error(`Unexpected worker response kind: ${resp.kind}`);
      }
      return { result: resp.result, decodeMs: resp.decodeMs };
    }

    const start = performance.now();
    const meshopt = await this.getMeshoptFallback();
    const result = await parseGlbBuffer(buffer, meshopt, tx, tz, tileSizeM);
    return { result, decodeMs: performance.now() - start };
  }

  async decodeBdin(
    buffer: ArrayBuffer,
    fileKind: TileFileKind,
    tx: number,
    tz: number,
    tileSizeM: number,
  ): Promise<{ result: InstanceBufferData; decodeMs: number }> {
    const worker = this.ensureWorker();
    if (worker) {
      const resp = await this.postToWorker(worker, {
        id: this.nextId++,
        kind: 'bdin',
        fileKind,
        tx,
        tz,
        tileSizeM,
        buffer,
      });
      if (!resp.ok) {
        throw new Error(resp.error);
      }
      if (resp.kind !== 'bdin') {
        throw new Error(`Unexpected worker response kind: ${resp.kind}`);
      }
      return { result: resp.result, decodeMs: resp.decodeMs };
    }

    const start = performance.now();
    const result = parseBdinBuffer(buffer);
    return { result, decodeMs: performance.now() - start };
  }

  private postToWorker(
    worker: Worker,
    request: WorkerDecodeRequest,
  ): Promise<WorkerDecodeResponse> {
    return new Promise((resolve, reject) => {
      this.pending.set(request.id, { resolve, reject });
      worker.postMessage(request, [request.buffer]);
    });
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const entry of this.pending.values()) {
      entry.reject(new Error('TileDecodeService disposed'));
    }
    this.pending.clear();
  }
}

/**
 * Select target LOD (`l0` / `l1` / `l2`) with `hysteresis_m` band around nominal thresholds
 * to prevent flickering when the camera hovers near a transition distance.
 */
export function selectTileLod(
  distM: number,
  currentLod: TileLodLevel | null,
  thresholds: LodThresholds,
): TileLodLevel {
  const halfH = Math.max(0, thresholds.hysteresis_m) * 0.5;
  const l0Max = thresholds.lod0_max_m;
  const l1Max = thresholds.lod1_max_m;

  if (currentLod === null) {
    if (distM <= l0Max) {
      return 'l0';
    }
    if (distM <= l1Max) {
      return 'l1';
    }
    return 'l2';
  }

  if (currentLod === 'l0') {
    if (distM <= l0Max + halfH) {
      return 'l0';
    }
    if (distM <= l1Max + halfH) {
      return 'l1';
    }
    return 'l2';
  }

  if (currentLod === 'l1') {
    if (distM <= l0Max - halfH) {
      return 'l0';
    }
    if (distM <= l1Max + halfH) {
      return 'l1';
    }
    return 'l2';
  }

  // currentLod === 'l2'
  if (distM <= l0Max - halfH) {
    return 'l0';
  }
  if (distM <= l1Max - halfH) {
    return 'l1';
  }
  return 'l2';
}

/**
 * Compute tile streaming priority score from horizontal distance and forward view cosine.
 * Higher score means higher priority (closer tiles and tiles in front of the camera win).
 */
export function computeTilePriority(
  camX: number,
  camZ: number,
  fwdX: number,
  fwdZ: number,
  tileCenterX: number,
  tileCenterZ: number,
  drawDistanceM: number,
): number {
  const dx = tileCenterX - camX;
  const dz = tileCenterZ - camZ;
  const dist = Math.hypot(dx, dz);
  const safeDraw = Math.max(drawDistanceM, 1);

  let cosAngle = 0;
  if (dist < 1e-4) {
    cosAngle = 1;
  } else {
    const fwdLen = Math.hypot(fwdX, fwdZ);
    if (fwdLen > 1e-4) {
      cosAngle = (dx * fwdX + dz * fwdZ) / (dist * fwdLen);
    }
  }

  return -(dist / safeDraw) + 0.25 * cosAngle;
}

/**
 * Compute horizontal Euclidean distance from point `(x, z)` to an axis-aligned 2D tile box.
 */
export function horizontalDistToBox(
  x: number,
  z: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): number {
  const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
  const dz = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
  return Math.hypot(dx, dz);
}

interface DecodedTilePayload {
  readonly tileIndex: number;
  readonly lod: TileLodLevel;
  readonly glbLayers: Array<{ fileKind: TileFileKind; decoded: DecodedGlbResult }>;
  readonly instances: Array<{ fileKind: TileFileKind; data: InstanceBufferData }>;
  readonly macroTexture: THREE.Texture | null;
  readonly colliderData: TileColliderData | null;
}

interface OwnedLodResources {
  readonly group: THREE.Group;
  readonly geometries: THREE.BufferGeometry[];
  readonly instancedMeshes: THREE.InstancedMesh[];
  readonly macroTexture: THREE.Texture | null;
  readonly estimatedBytes: number;
  readonly textureBytes: number;
}

interface UploadJob {
  readonly payload: DecodedTilePayload;
  readonly lodResources: OwnedLodResources;
  readonly steps: Array<() => void>;
  cursor: number;
  cancelled: boolean;
}

interface TileRuntimeState {
  readonly index: number;
  readonly entry: TileEntry;
  readonly centerX: number;
  readonly centerZ: number;
  readonly root: THREE.Group;
  activeLod: TileLodLevel | null;
  activeResources: OwnedLodResources | null;
  hasVisuals: boolean;
  fetchingLod: TileLodLevel | null;
  abortController: AbortController | null;
  inUploadQueue: boolean;
  lastUsedFrame: number;
  inRange: boolean;
  priorityScore: number;
}

function resolveAvailableLod(entry: TileEntry, desired: TileLodLevel): TileLodLevel {
  if (desired === 'l2') {
    if (entry.lods.l2) {
      return 'l2';
    }
    if (entry.lods.l1) {
      return 'l1';
    }
    return 'l0';
  }
  if (desired === 'l1') {
    if (entry.lods.l1) {
      return 'l1';
    }
    return 'l0';
  }
  return 'l0';
}

function getLodPayload(entry: TileEntry, lod: TileLodLevel): TileLodPayload | null {
  if (lod === 'l2') {
    return entry.lods.l2 ?? null;
  }
  if (lod === 'l1') {
    return entry.lods.l1 ?? null;
  }
  return entry.lods.l0;
}

function resolveAssetUrl(baseUrl: string, relPath: string): string {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanRel = relPath.startsWith('/') ? relPath.slice(1) : relPath;
  return cleanBase ? `${cleanBase}/${cleanRel}` : cleanRel;
}

function stripUrlQuery(url: string): string {
  const q = url.indexOf('?');
  return q >= 0 ? url.slice(0, q) : url;
}

function inferBuildingGroup(materialName: string | null, nodeName: string): BuildingMaterialGroup {
  if (materialName === 'mat_building_roof' || nodeName.includes('_roof_')) {
    return 'roof';
  }
  if (materialName === 'mat_building_facade' || nodeName.includes('_facade_')) {
    return 'facade';
  }
  return 'generic';
}

function inferRoadSurface(materialName: string | null, nodeName: string): RoadSurfaceKind {
  if (nodeName.startsWith('rail_') || materialName === 'mat_rail') {
    return 'rail';
  }
  if (materialName === 'mat_road_concrete' || nodeName.includes('roads_concrete_')) {
    return 'concrete';
  }
  if (materialName === 'mat_road_sidewalk' || nodeName.includes('roads_sidewalk_')) {
    return 'sidewalk';
  }
  if (
    materialName === 'mat_road_marking' ||
    nodeName.includes('roads_crosswalk_') ||
    nodeName.includes('crosswalk')
  ) {
    return 'crosswalk';
  }
  if (materialName === 'mat_road_bridge_deck' || nodeName.includes('roads_bridge_deck_')) {
    return 'bridge_deck';
  }
  if (materialName === 'mat_road_bridge_pier' || nodeName.includes('roads_bridge_pier_')) {
    return 'bridge_pier';
  }
  return 'asphalt';
}

function estimateGeometryBytes(geometry: THREE.BufferGeometry): number {
  let bytes = 0;
  for (const attrName of Object.keys(geometry.attributes)) {
    const attr = geometry.attributes[attrName];
    if (attr && 'array' in attr && attr.array) {
      bytes += attr.array.byteLength;
    }
  }
  if (geometry.index) {
    bytes += geometry.index.array.byteLength;
  }
  return bytes;
}

function estimateTextureBytes(texture: THREE.Texture): number {
  const img = texture.image as { width?: number; height?: number } | undefined;
  const w = img?.width ?? 256;
  const h = img?.height ?? 256;
  return Math.round(w * h * 4 * 1.33);
}

function estimateInstancedMeshBytes(mesh: THREE.InstancedMesh): number {
  let bytes = mesh.instanceMatrix.array.byteLength;
  if (mesh.instanceColor) {
    bytes += mesh.instanceColor.array.byteLength;
  }
  return bytes;
}

function disposeTexture(texture: THREE.Texture): void {
  const img = texture.image as { close?: () => void } | undefined;
  texture.dispose();
  if (img && typeof img.close === 'function') {
    img.close();
  }
}

function disposeLodResources(res: OwnedLodResources): void {
  for (const geom of res.geometries) {
    geom.dispose();
  }
  for (const inst of res.instancedMeshes) {
    // Disposes per-tile instanceMatrix/instanceColor buffers without disposing shared factory geometry/material.
    inst.dispose();
  }
  if (res.macroTexture) {
    disposeTexture(res.macroTexture);
  }
  res.group.clear();
}

function configureMacroTexture(texture: THREE.Texture): THREE.Texture {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.flipY = false;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function buildGeometryFromPrimitive(prim: DecodedPrimitive): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(prim.positions, 3));
  if (prim.normals) {
    geometry.setAttribute('normal', new THREE.BufferAttribute(prim.normals, 3));
  }
  if (prim.uvs) {
    geometry.setAttribute('uv', new THREE.BufferAttribute(prim.uvs, 2));
  }
  if (prim.archetypeId) {
    geometry.setAttribute('_ARCHETYPE_ID', new THREE.BufferAttribute(prim.archetypeId, 1));
  }
  if (prim.roofId) {
    geometry.setAttribute('_ROOF_ID', new THREE.BufferAttribute(prim.roofId, 1));
  }
  if (prim.buildingHeight) {
    geometry.setAttribute('_BUILDING_HEIGHT', new THREE.BufferAttribute(prim.buildingHeight, 1));
  }
  if (prim.buildingSeed) {
    geometry.setAttribute('_BUILDING_SEED', new THREE.BufferAttribute(prim.buildingSeed, 1));
  }
  if (prim.heightSource) {
    geometry.setAttribute('_HEIGHT_SOURCE', new THREE.BufferAttribute(prim.heightSource, 1));
  }
  for (const [attrName, extra] of Object.entries(prim.extraAttributes)) {
    geometry.setAttribute(attrName, new THREE.BufferAttribute(extra.data, extra.itemSize));
  }
  if (prim.indices) {
    geometry.setIndex(new THREE.BufferAttribute(prim.indices, 1));
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Streaming world TileManager: non-blocking manifest init, view-frustum + distance/direction
 * prioritized tile fetching, Worker decoding, 2 ms main-thread upload budgeting, LOD hysteresis,
 * Cache Storage integration, floating-origin alignment, and strict LRU GPU resource disposal.
 */
export class TileManager implements TileLifecycleEvents {
  readonly tilesRoot = new THREE.Group();
  readonly floatingOrigin: FloatingOriginState;

  private readonly baseUrl: string;
  private readonly materialFactory: TileMaterialFactory | null;
  private readonly cache: TileCache;
  private readonly fetchFn: typeof fetch;
  private readonly decoder: TileDecodeService;
  private readonly macroTextureLoaderOverride: MacroTextureLoaderFn | null;
  private readonly ktx2Transcoder:
    ((buffer: ArrayBuffer, url: string) => Promise<THREE.Texture | null>) | null;

  private qualityPreset: QualityPreset;
  private gpuBudgetBytes: number;
  private maxLoadedTiles: number;
  private maxConcurrentFetches: number;
  private uploadBudgetMs: number;

  private manifest: TileManifest | null = null;
  private allTiles: TileRuntimeState[] = [];
  private initPromise: Promise<void> | null = null;
  private initStartMs = 0;
  private firstTileMs: number | null = null;
  private visualsEnabled = true;
  private disposed = false;

  // Headless fallback shared material (never disposed on tile eviction; disposed only in TileManager.dispose)
  private headlessSharedMaterial: THREE.MeshBasicMaterial | null = null;

  // Pre-allocated per-frame work structures (zero per-frame heap allocations)
  private readonly frustum = new THREE.Frustum();
  private readonly projScreenMatrix = new THREE.Matrix4();
  private readonly tempBox = new THREE.Box3();
  private readonly tempForward = new THREE.Vector3();
  private readonly camWorldPoint = { x: 0, z: 0 };
  private readonly pendingIndices: number[] = [];
  private readonly loadedIndices: number[] = [];
  private readonly uploadQueue: UploadJob[] = [];

  private readonly comparePendingIndices = (aIdx: number, bIdx: number): number => {
    const a = this.allTiles[aIdx]!;
    const b = this.allTiles[bIdx]!;
    return b.priorityScore - a.priorityScore;
  };

  private readonly loadedListeners = new Set<(event: TileLoadedEvent) => void>();
  private readonly evictedListeners = new Set<(event: TileEvictedEvent) => void>();

  private frameCounter = 0;
  private loadingCount = 0;
  private queuedCount = 0;
  private evictedCount = 0;
  private loadedTileCount = 0;
  private gpuEstimatedBytes = 0;
  private gpuTextureBytes = 0;
  private lastDecodeMs = 0;
  private lastUploadMs = 0;

  constructor(options: TileManagerOptions = {}) {
    this.baseUrl = options.baseUrl ?? '/world';
    this.qualityPreset = options.qualityPreset ?? getQualityPreset('medium');
    this.materialFactory = options.materialFactory ?? null;
    this.floatingOrigin = options.floatingOrigin ?? new FloatingOriginState();
    this.gpuBudgetBytes = (options.gpuBudgetMb ?? 256) * 1024 * 1024;
    this.maxLoadedTiles = options.maxLoadedTiles ?? 128;
    this.maxConcurrentFetches = Math.max(1, options.maxConcurrentFetches ?? 4);
    this.uploadBudgetMs = Math.max(0.1, options.uploadBudgetMs ?? 2.0);
    this.cache = new TileCache(options.cacheStorage);
    this.fetchFn = options.fetchFn ?? globalThis.fetch.bind(globalThis);
    this.decoder = options.decoder ?? new DefaultTileDecodeService();
    this.macroTextureLoaderOverride = options.macroTextureLoader ?? null;
    this.ktx2Transcoder = options.ktx2Transcoder ?? null;

    this.tilesRoot.name = 'bambaiya-tiles-root';

    if (options.manifest) {
      this.applyManifest(options.manifest);
    }
  }

  onTileLoaded(listener: (event: TileLoadedEvent) => void): () => void {
    this.loadedListeners.add(listener);
    return () => {
      this.loadedListeners.delete(listener);
    };
  }

  onTileEvicted(listener: (event: TileEvictedEvent) => void): () => void {
    this.evictedListeners.add(listener);
    return () => {
      this.evictedListeners.delete(listener);
    };
  }

  /**
   * Non-blocking async initialization: fetches `manifest.json` and warms the versioned Cache Storage.
   * Frame 0 can render immediately without awaiting this promise.
   */
  init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initStartMs = performance.now();

    this.initPromise = (async () => {
      if (this.manifest) {
        await this.cache.init(this.manifest.content_hash);
        return;
      }
      const manifestUrl = resolveAssetUrl(this.baseUrl, 'manifest.json');
      const res = await this.fetchFn(manifestUrl);
      if (!res.ok) {
        throw new Error(`Failed to fetch manifest ${manifestUrl}: HTTP ${res.status}`);
      }
      const manifest = (await res.json()) as TileManifest;
      if (this.disposed) {
        return;
      }
      this.applyManifest(manifest);
      await this.cache.init(manifest.content_hash);
    })();

    return this.initPromise;
  }

  setQualityPreset(preset: QualityPreset): void {
    this.qualityPreset = preset;
  }

  setGpuBudgetMb(gpuBudgetMb: number, maxLoadedTiles?: number): void {
    this.gpuBudgetBytes = Math.max(0, gpuBudgetMb) * 1024 * 1024;
    if (maxLoadedTiles !== undefined) {
      this.maxLoadedTiles = Math.max(0, maxLoadedTiles);
    }
  }

  /**
   * Toggle visual mesh/texture/instance uploads. When disabled (env mode active),
   * `tilesRoot.visible` stays `false` and only `collider_glb` payloads are fetched and
   * emitted via `tileLoaded` / `tileEvicted` events for Rapier physics.
   */
  setVisualsEnabled(enabled: boolean): void {
    if (this.visualsEnabled === enabled) {
      return;
    }
    this.visualsEnabled = enabled;
    this.tilesRoot.visible = enabled;

    // Abort in-flight fetches so stale payloads matching the previous mode cannot commit.
    for (let i = 0; i < this.allTiles.length; i += 1) {
      const tile = this.allTiles[i]!;
      if (tile.abortController !== null) {
        tile.abortController.abort();
        tile.abortController = null;
        tile.fetchingLod = null;
        this.loadingCount = Math.max(0, this.loadingCount - 1);
      }
    }
    for (let i = 0; i < this.uploadQueue.length; i += 1) {
      const job = this.uploadQueue[i]!;
      job.cancelled = true;
    }

    if (!enabled) {
      // Drop visual GPU buffers while keeping active collider lifecycle entries alive.
      for (let i = 0; i < this.loadedIndices.length; i += 1) {
        const tile = this.allTiles[this.loadedIndices[i]!]!;
        if (tile.activeResources) {
          this.gpuEstimatedBytes = Math.max(
            0,
            this.gpuEstimatedBytes - tile.activeResources.estimatedBytes,
          );
          this.gpuTextureBytes = Math.max(
            0,
            this.gpuTextureBytes - tile.activeResources.textureBytes,
          );
          tile.root.remove(tile.activeResources.group);
          disposeLodResources(tile.activeResources);
          tile.activeResources = null;
        }
        tile.root.visible = false;
        tile.hasVisuals = false;
      }
    } else {
      // Force reload of visual layers for any tiles streamed while visuals were disabled.
      for (let i = 0; i < this.loadedIndices.length; i += 1) {
        const tile = this.allTiles[this.loadedIndices[i]!]!;
        if (!tile.hasVisuals) {
          tile.activeLod = null;
        }
      }
    }
  }

  isVisualsEnabled(): boolean {
    return this.visualsEnabled;
  }

  getManifest(): TileManifest | null {
    return this.manifest;
  }

  getStats(): TileStreamStats {
    return {
      loadedTiles: this.loadedTileCount,
      loadingTiles: this.loadingCount,
      evictedTiles: this.evictedCount,
      queueLength: this.queuedCount + this.uploadQueue.length,
      lastDecodeMs: this.lastDecodeMs,
      lastUploadMs: this.lastUploadMs,
      gpuEstimatedMb: this.gpuEstimatedBytes / (1024 * 1024),
      gpuTextureMb:
        (this.gpuTextureBytes + (this.materialFactory?.getSharedTextureBytes?.() ?? 0)) /
        (1024 * 1024),
      manifestHash: this.manifest?.content_hash ?? '',
      firstTileMs: this.firstTileMs,
    };
  }

  /**
   * Per-frame streaming update: updates frustum culling, prioritizes visible tiles,
   * cancels out-of-range in-flight fetches, starts bounded concurrent downloads,
   * uploads decoded GPU buffers within `uploadBudgetMs`, and runs LRU eviction.
   */
  update(camera: THREE.Camera): void {
    if (this.disposed || !this.manifest) {
      return;
    }

    this.frameCounter += 1;

    const offsetX = this.floatingOrigin.offsetX;
    const offsetZ = this.floatingOrigin.offsetZ;
    this.tilesRoot.position.set(-offsetX, 0, -offsetZ);

    camera.updateMatrixWorld();
    this.projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);
    camera.getWorldDirection(this.tempForward);

    this.floatingOrigin.renderToWorld(camera.position.x, camera.position.z, this.camWorldPoint);
    const camWorldX = this.camWorldPoint.x;
    const camWorldZ = this.camWorldPoint.z;
    const fwdX = this.tempForward.x;
    const fwdZ = this.tempForward.z;
    const drawDistanceM = this.qualityPreset.drawDistanceM;
    const thresholds = this.manifest.lod_thresholds;

    this.pendingIndices.length = 0;

    for (let i = 0; i < this.allTiles.length; i += 1) {
      const tile = this.allTiles[i]!;
      const bounds = tile.entry.bounds_local;
      const distToBox = horizontalDistToBox(
        camWorldX,
        camWorldZ,
        bounds.min_x,
        bounds.max_x,
        bounds.min_z,
        bounds.max_z,
      );
      const inRange = distToBox <= drawDistanceM;
      tile.inRange = inRange;

      if (tile.activeLod !== null) {
        if (inRange) {
          tile.lastUsedFrame = this.frameCounter;
          if (this.visualsEnabled && tile.activeResources !== null) {
            this.tempBox.min.set(bounds.min_x - offsetX, -100, bounds.min_z - offsetZ);
            this.tempBox.max.set(bounds.max_x - offsetX, 500, bounds.max_z - offsetZ);
            tile.root.visible = this.frustum.intersectsBox(this.tempBox);
          } else {
            tile.root.visible = false;
          }
        } else {
          tile.root.visible = false;
        }
      }

      if (!inRange) {
        if (tile.abortController !== null) {
          tile.abortController.abort();
          tile.abortController = null;
          tile.fetchingLod = null;
          this.loadingCount = Math.max(0, this.loadingCount - 1);
        }
        continue;
      }

      const distToCenter = Math.hypot(tile.centerX - camWorldX, tile.centerZ - camWorldZ);
      const desiredLod = resolveAvailableLod(
        tile.entry,
        selectTileLod(distToCenter, tile.activeLod, thresholds),
      );

      if (
        tile.activeLod === desiredLod &&
        tile.abortController === null &&
        (!this.visualsEnabled || tile.hasVisuals)
      ) {
        continue;
      }

      if (tile.abortController !== null) {
        if (tile.fetchingLod !== desiredLod) {
          tile.abortController.abort();
          tile.abortController = null;
          tile.fetchingLod = null;
          this.loadingCount = Math.max(0, this.loadingCount - 1);
        } else {
          continue;
        }
      }

      if (tile.inUploadQueue) {
        continue;
      }

      tile.priorityScore = computeTilePriority(
        camWorldX,
        camWorldZ,
        fwdX,
        fwdZ,
        tile.centerX,
        tile.centerZ,
        drawDistanceM,
      );
      this.pendingIndices.push(i);
    }

    if (this.pendingIndices.length > 1) {
      this.pendingIndices.sort(this.comparePendingIndices);
    }

    let queueCursor = 0;
    while (
      this.loadingCount < this.maxConcurrentFetches &&
      queueCursor < this.pendingIndices.length
    ) {
      const tileIdx = this.pendingIndices[queueCursor++]!;
      const tile = this.allTiles[tileIdx]!;
      const distToCenter = Math.hypot(tile.centerX - camWorldX, tile.centerZ - camWorldZ);
      const targetLod = resolveAvailableLod(
        tile.entry,
        selectTileLod(distToCenter, tile.activeLod, thresholds),
      );
      this.startTileFetch(tile, targetLod);
    }
    this.queuedCount = Math.max(0, this.pendingIndices.length - queueCursor);

    this.processUploadQueue();
    this.evictIfOverBudget();
  }

  /**
   * Exposed for deterministic tests and manual inspection of active tile LODs.
   */
  getLoadedTileLod(tx: number, tz: number): TileLodLevel | null {
    for (let i = 0; i < this.allTiles.length; i += 1) {
      const t = this.allTiles[i]!;
      if (t.entry.tx === tx && t.entry.tz === tz) {
        return t.activeLod;
      }
    }
    return null;
  }

  /**
   * Exposed for deterministic tests checking frustum visibility of a loaded tile.
   */
  isTileVisible(tx: number, tz: number): boolean {
    for (let i = 0; i < this.allTiles.length; i += 1) {
      const t = this.allTiles[i]!;
      if (t.entry.tx === tx && t.entry.tz === tz) {
        return t.activeResources !== null && t.root.visible;
      }
    }
    return false;
  }

  /**
   * Dispose all loaded GPU resources, abort pending fetches, terminate decoder worker,
   * and clean up headless shared material if created.
   */
  dispose(): void {
    this.disposed = true;
    for (let i = 0; i < this.allTiles.length; i += 1) {
      const tile = this.allTiles[i]!;
      if (tile.abortController) {
        tile.abortController.abort();
        tile.abortController = null;
      }
      if (tile.activeResources) {
        disposeLodResources(tile.activeResources);
        tile.activeResources = null;
        tile.activeLod = null;
      }
      this.tilesRoot.remove(tile.root);
    }
    for (let i = 0; i < this.uploadQueue.length; i += 1) {
      const job = this.uploadQueue[i]!;
      job.cancelled = true;
      disposeLodResources(job.lodResources);
    }
    this.uploadQueue.length = 0;
    this.pendingIndices.length = 0;
    this.loadedIndices.length = 0;
    this.loadedTileCount = 0;
    this.loadingCount = 0;
    this.queuedCount = 0;
    this.gpuEstimatedBytes = 0;
    this.gpuTextureBytes = 0;
    this.decoder.dispose();
    if (this.headlessSharedMaterial) {
      this.headlessSharedMaterial.dispose();
      this.headlessSharedMaterial = null;
    }
    this.loadedListeners.clear();
    this.evictedListeners.clear();
  }

  private applyManifest(manifest: TileManifest): void {
    this.manifest = manifest;
    this.allTiles = new Array<TileRuntimeState>(manifest.tiles.length);
    for (let i = 0; i < manifest.tiles.length; i += 1) {
      const entry = manifest.tiles[i]!;
      const centerX = (entry.bounds_local.min_x + entry.bounds_local.max_x) * 0.5;
      const centerZ = (entry.bounds_local.min_z + entry.bounds_local.max_z) * 0.5;
      const root = new THREE.Group();
      root.name = `tile_t_${entry.tx}_${entry.tz}`;
      root.position.set(centerX, 0, centerZ);
      this.allTiles[i] = {
        index: i,
        entry,
        centerX,
        centerZ,
        root,
        activeLod: null,
        activeResources: null,
        hasVisuals: false,
        fetchingLod: null,
        abortController: null,
        inUploadQueue: false,
        lastUsedFrame: 0,
        inRange: false,
        priorityScore: 0,
      };
    }
  }

  private startTileFetch(tile: TileRuntimeState, lod: TileLodLevel): void {
    const lodPayload = getLodPayload(tile.entry, lod);
    if (!lodPayload) {
      return;
    }

    const controller = new AbortController();
    tile.abortController = controller;
    tile.fetchingLod = lod;
    this.loadingCount += 1;

    void this.fetchAndDecodeTile(tile, lod, lodPayload, controller);
  }

  private async fetchAndDecodeTile(
    tile: TileRuntimeState,
    lod: TileLodLevel,
    lodPayload: TileLodPayload,
    controller: AbortController,
  ): Promise<void> {
    const signal = controller.signal;
    const tileSizeM = this.manifest?.tile_size_m ?? 256;
    const tx = tile.entry.tx;
    const tz = tile.entry.tz;

    const visualsAtStart = this.visualsEnabled;

    let macroTexture: THREE.Texture | null = null;
    const glbLayers: Array<{ fileKind: TileFileKind; decoded: DecodedGlbResult }> = [];
    const instances: Array<{ fileKind: TileFileKind; data: InstanceBufferData }> = [];
    let colliderData: TileColliderData | null = null;

    try {
      const tasks = lodPayload.files.map(async (file) => {
        if (signal.aborted || this.disposed) {
          return;
        }
        if (file.kind === 'roadgraph_json') {
          return;
        }
        if (!visualsAtStart && file.kind !== 'collider_glb') {
          return;
        }

        const url = resolveAssetUrl(this.baseUrl, file.path);

        if (file.kind === 'macrocolor_ktx2') {
          macroTexture = await this.loadMacroTexture(url, signal);
          return;
        }

        const buffer = await this.fetchArrayBuffer(url, signal, file);
        if (signal.aborted || this.disposed) {
          return;
        }

        if (file.kind === 'trees_bin' || file.kind === 'lamps_bin' || file.kind === 'props_bin') {
          const decoded = await this.decoder.decodeBdin(buffer, file.kind, tx, tz, tileSizeM);
          this.lastDecodeMs = decoded.decodeMs;
          if (signal.aborted || this.disposed) {
            return;
          }
          instances.push({ fileKind: file.kind, data: decoded.result });
          return;
        }

        const decoded = await this.decoder.decodeGlb(buffer, file.kind, tx, tz, tileSizeM);
        this.lastDecodeMs = decoded.decodeMs;
        if (signal.aborted || this.disposed) {
          return;
        }
        if (decoded.result.colliderData) {
          colliderData = decoded.result.colliderData;
        }
        if (file.kind !== 'collider_glb' && visualsAtStart) {
          glbLayers.push({ fileKind: file.kind, decoded: decoded.result });
        }
      });

      await Promise.all(tasks);

      if (
        signal.aborted ||
        this.disposed ||
        tile.abortController !== controller ||
        visualsAtStart !== this.visualsEnabled
      ) {
        if (macroTexture) {
          disposeTexture(macroTexture);
        }
        return;
      }

      tile.abortController = null;
      tile.fetchingLod = null;
      this.loadingCount = Math.max(0, this.loadingCount - 1);

      const job = this.createUploadJob({
        tileIndex: tile.index,
        lod,
        glbLayers,
        instances,
        macroTexture,
        colliderData,
      });
      tile.inUploadQueue = true;
      this.uploadQueue.push(job);
    } catch {
      if (macroTexture) {
        disposeTexture(macroTexture);
      }
      if (tile.abortController === controller) {
        tile.abortController = null;
        tile.fetchingLod = null;
        this.loadingCount = Math.max(0, this.loadingCount - 1);
      }
    }
  }

  private async fetchArrayBuffer(
    url: string,
    signal: AbortSignal,
    file: TileFile,
  ): Promise<ArrayBuffer> {
    const cached = await this.cache.matchArrayBuffer(url);
    if (cached) {
      return cached;
    }
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const res = await this.fetchFn(url, { signal });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${file.path}: HTTP ${res.status}`);
    }
    const buffer = await res.arrayBuffer();
    if (!signal.aborted) {
      void this.cache.putArrayBuffer(url, buffer);
    }
    return buffer;
  }

  private async loadMacroTexture(url: string, signal: AbortSignal): Promise<THREE.Texture | null> {
    if (this.macroTextureLoaderOverride) {
      const tex = await this.macroTextureLoaderOverride(url, signal, this.cache);
      return tex ? configureMacroTexture(tex) : null;
    }

    const clean = stripUrlQuery(url).toLowerCase();
    if (clean.endsWith('.ktx2')) {
      const buffer = await this.fetchArrayBuffer(url, signal, {
        kind: 'macrocolor_ktx2',
        path: url,
        bytes: 0,
        sha256: '',
      });
      if (signal.aborted) {
        return null;
      }
      if (this.ktx2Transcoder) {
        const tex = await this.ktx2Transcoder(buffer, url);
        return tex ? configureMacroTexture(tex) : null;
      }
      return null;
    }

    // .webp, .png, .jpg
    let blob = await this.cache.matchBlob(url);
    if (!blob) {
      if (signal.aborted) {
        return null;
      }
      const res = await this.fetchFn(url, { signal });
      if (!res.ok) {
        throw new Error(`Failed to fetch macrocolor ${url}: HTTP ${res.status}`);
      }
      blob = await res.blob();
      if (!signal.aborted) {
        void this.cache.putBlob(url, blob);
      }
    }
    if (signal.aborted) {
      return null;
    }

    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: 'from-image',
        premultiplyAlpha: 'none',
      });
      if (signal.aborted) {
        bitmap.close();
        return null;
      }
      return configureMacroTexture(new THREE.Texture(bitmap));
    }

    return null;
  }

  private getMaterialForPrimitive(
    fileKind: TileFileKind,
    prim: DecodedPrimitive,
    lod: TileLodLevel,
    macroTexture: THREE.Texture | null,
  ): THREE.Material {
    if (!this.materialFactory) {
      if (!this.headlessSharedMaterial) {
        this.headlessSharedMaterial = new THREE.MeshBasicMaterial();
      }
      return this.headlessSharedMaterial;
    }

    if (fileKind === 'terrain_glb' || prim.nodeName.startsWith('terrain_')) {
      return this.materialFactory.getTerrainMaterial(macroTexture);
    }
    if (fileKind === 'buildings_glb' || prim.nodeName.startsWith('buildings_')) {
      const group = inferBuildingGroup(prim.materialName, prim.nodeName);
      return this.materialFactory.getBuildingMaterial(group, lod);
    }
    if (
      fileKind === 'roads_glb' ||
      prim.nodeName.startsWith('roads_') ||
      prim.nodeName.startsWith('rail_')
    ) {
      const surface = inferRoadSurface(prim.materialName, prim.nodeName);
      return this.materialFactory.getRoadMaterial(surface);
    }
    if (fileKind === 'water_glb' || prim.nodeName.startsWith('water_')) {
      return this.materialFactory.getWaterMaterial();
    }
    return this.materialFactory.getBuildingMaterial('generic', lod);
  }

  private createUploadJob(payload: DecodedTilePayload): UploadJob {
    const group = new THREE.Group();
    group.name = `lod_${payload.lod}_t_${this.allTiles[payload.tileIndex]!.entry.tx}_${this.allTiles[payload.tileIndex]!.entry.tz}`;
    const geometries: THREE.BufferGeometry[] = [];
    const instancedMeshes: THREE.InstancedMesh[] = [];
    const textureBytes = payload.macroTexture ? estimateTextureBytes(payload.macroTexture) : 0;
    let estimatedBytes = textureBytes;

    const lodResources: OwnedLodResources = {
      group,
      geometries,
      instancedMeshes,
      macroTexture: payload.macroTexture,
      get estimatedBytes() {
        return estimatedBytes;
      },
      textureBytes,
    };

    const tile = this.allTiles[payload.tileIndex]!;
    const tileCenter = { x: tile.centerX, z: tile.centerZ };
    const steps: Array<() => void> = [];

    if (!this.visualsEnabled) {
      return {
        payload,
        lodResources,
        steps,
        cursor: 0,
        cancelled: false,
      };
    }

    for (const layer of payload.glbLayers) {
      for (const prim of layer.decoded.primitives) {
        if (
          prim.nodeName.startsWith('collider_ground_') ||
          prim.nodeName.startsWith('collider_buildings_')
        ) {
          continue;
        }
        steps.push(() => {
          const geom = buildGeometryFromPrimitive(prim);
          const mat = this.getMaterialForPrimitive(
            layer.fileKind,
            prim,
            payload.lod,
            payload.macroTexture,
          );
          const mesh = new THREE.Mesh(geom, mat);
          mesh.name = prim.nodeName;
          mesh.userData.m7rPass = isDeferredGbufferMaterial(mat)
            ? 'gbuffer'
            : 'forward-transparent';
          geometries.push(geom);
          estimatedBytes += estimateGeometryBytes(geom);
          group.add(mesh);
        });
      }
    }

    if (this.materialFactory) {
      const factory = this.materialFactory;
      for (const inst of payload.instances) {
        steps.push(() => {
          let meshes: THREE.InstancedMesh[];
          if (inst.fileKind === 'trees_bin') {
            meshes = factory.createTreeInstances(inst.data, tileCenter);
          } else if (inst.fileKind === 'lamps_bin') {
            meshes = factory.createLampInstances(inst.data, tileCenter);
          } else {
            meshes = factory.createPropInstances(inst.data, tileCenter);
          }
          for (const m of meshes) {
            instancedMeshes.push(m);
            estimatedBytes += estimateInstancedMeshBytes(m);
            group.add(m);
          }
        });
      }
    }

    return {
      payload,
      lodResources,
      steps,
      cursor: 0,
      cancelled: false,
    };
  }

  private processUploadQueue(): void {
    const startMs = performance.now();
    let uploadedAny = false;

    while (this.uploadQueue.length > 0) {
      if (uploadedAny && performance.now() - startMs >= this.uploadBudgetMs) {
        break;
      }

      const job = this.uploadQueue[0]!;
      const tile = this.allTiles[job.payload.tileIndex]!;

      if (!tile.inRange || job.cancelled) {
        this.uploadQueue.shift();
        tile.inUploadQueue = false;
        disposeLodResources(job.lodResources);
        continue;
      }

      while (job.cursor < job.steps.length) {
        if (uploadedAny && performance.now() - startMs >= this.uploadBudgetMs) {
          this.lastUploadMs = performance.now() - startMs;
          return;
        }
        const step = job.steps[job.cursor++]!;
        step();
        uploadedAny = true;
      }

      // Finalize tile swap/attachment
      this.uploadQueue.shift();
      tile.inUploadQueue = false;

      if (tile.activeResources !== null) {
        this.gpuEstimatedBytes = Math.max(
          0,
          this.gpuEstimatedBytes - tile.activeResources.estimatedBytes,
        );
        this.gpuTextureBytes = Math.max(
          0,
          this.gpuTextureBytes - tile.activeResources.textureBytes,
        );
        tile.root.remove(tile.activeResources.group);
        disposeLodResources(tile.activeResources);
        tile.activeResources = null;
      }
      if (!this.loadedIndices.includes(tile.index)) {
        this.loadedTileCount += 1;
        this.loadedIndices.push(tile.index);
        this.tilesRoot.add(tile.root);
      }

      const hasVisuals = this.visualsEnabled && job.steps.length > 0;
      if (hasVisuals) {
        tile.activeResources = job.lodResources;
        tile.root.add(job.lodResources.group);
        this.gpuEstimatedBytes += job.lodResources.estimatedBytes;
        this.gpuTextureBytes += job.lodResources.textureBytes;
      } else {
        disposeLodResources(job.lodResources);
      }
      tile.hasVisuals = hasVisuals;
      tile.activeLod = job.payload.lod;
      tile.lastUsedFrame = this.frameCounter;

      if (this.firstTileMs === null) {
        this.firstTileMs = performance.now() - this.initStartMs;
      }

      const loadedEvent: TileLoadedEvent = {
        tx: tile.entry.tx,
        tz: tile.entry.tz,
        centerX: tile.centerX,
        centerZ: tile.centerZ,
        colliderData: job.payload.colliderData,
      };
      for (const listener of this.loadedListeners) {
        listener(loadedEvent);
      }
      uploadedAny = true;
    }

    this.lastUploadMs = uploadedAny ? performance.now() - startMs : 0;
  }

  private evictIfOverBudget(): void {
    while (
      this.loadedTileCount > 0 &&
      (this.gpuEstimatedBytes > this.gpuBudgetBytes || this.loadedTileCount > this.maxLoadedTiles)
    ) {
      let victimSlot = -1;
      let victimFrame = Infinity;

      // Prefer evicting out-of-range tiles first; fall back to oldest LRU tile overall
      for (let slot = 0; slot < this.loadedIndices.length; slot += 1) {
        const tile = this.allTiles[this.loadedIndices[slot]!]!;
        if (!tile.inRange && tile.lastUsedFrame < victimFrame) {
          victimFrame = tile.lastUsedFrame;
          victimSlot = slot;
        }
      }

      if (victimSlot === -1) {
        for (let slot = 0; slot < this.loadedIndices.length; slot += 1) {
          const tile = this.allTiles[this.loadedIndices[slot]!]!;
          if (tile.lastUsedFrame < victimFrame) {
            victimFrame = tile.lastUsedFrame;
            victimSlot = slot;
          }
        }
      }

      if (victimSlot === -1) {
        break;
      }

      const victimIndex = this.loadedIndices[victimSlot]!;
      const lastSlot = this.loadedIndices.length - 1;
      if (victimSlot !== lastSlot) {
        this.loadedIndices[victimSlot] = this.loadedIndices[lastSlot]!;
      }
      this.loadedIndices.pop();

      const victim = this.allTiles[victimIndex]!;
      if (victim.activeResources) {
        this.gpuEstimatedBytes = Math.max(
          0,
          this.gpuEstimatedBytes - victim.activeResources.estimatedBytes,
        );
        this.gpuTextureBytes = Math.max(
          0,
          this.gpuTextureBytes - victim.activeResources.textureBytes,
        );
        victim.root.remove(victim.activeResources.group);
        disposeLodResources(victim.activeResources);
        victim.activeResources = null;
      }
      victim.activeLod = null;
      victim.hasVisuals = false;
      this.tilesRoot.remove(victim.root);
      this.loadedTileCount = Math.max(0, this.loadedTileCount - 1);
      this.evictedCount += 1;

      const evictedEvent: TileEvictedEvent = {
        tx: victim.entry.tx,
        tz: victim.entry.tz,
      };
      for (const listener of this.evictedListeners) {
        listener(evictedEvent);
      }
    }
  }
}
