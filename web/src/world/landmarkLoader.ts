import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface LandmarkManifestEntry {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly position: readonly [number, number, number];
  readonly yawRad: number;
  readonly kind: string;
  readonly respectful_no_jokes: boolean;
  readonly triangles: number;
  readonly materials: number;
  readonly bytes: number;
  readonly source: 'procedural-parametric' | 'override';
  readonly bounds: {
    readonly min: readonly [number, number, number];
    readonly max: readonly [number, number, number];
  };
}

export interface LandmarkManifest {
  readonly version: number;
  readonly city_id: string;
  readonly totalBytes: number;
  readonly landmarks: readonly LandmarkManifestEntry[];
}

export interface LandmarkColliderBox {
  readonly id: string;
  readonly center: readonly [number, number, number];
  readonly halfExtents: readonly [number, number, number];
}

export interface LandmarkManagerOptions {
  readonly manifestUrl?: string;
  readonly drawRadiusM?: number;
  readonly unloadRadiusM?: number;
  readonly scene?: THREE.Object3D;
  readonly loader?: GLTFLoader;
  /**
   * When true (flyaroundbkk env mode), skip flyover GLBs that are already rendered
   * as viaducts by the env engine (`jj-flyover`, `kemps-corner-flyover`).
   */
  readonly envMode?: boolean;
}

const ENV_MODE_SKIP_IDS = new Set<string>(['jj-flyover', 'kemps-corner-flyover']);
const WARM_ARCHITECTURAL_EMISSIVE = new THREE.Color(0xffd79a);
const SOFT_RESPECTFUL_EMISSIVE = new THREE.Color(0xf4e8d2);

export interface LandmarkManagerStats {
  readonly manifestCount: number;
  readonly loadedCount: number;
  readonly loadingCount: number;
  readonly colliderCount: number;
}

function disposeObjectSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) {
      return;
    }
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) {
        continue;
      }
      const std = mat as THREE.MeshStandardMaterial;
      std.map?.dispose();
      std.normalMap?.dispose();
      std.roughnessMap?.dispose();
      std.metalnessMap?.dispose();
      std.emissiveMap?.dispose();
      std.aoMap?.dispose();
      mat.dispose();
    }
  });
}

/**
 * Tags every mesh inside a loaded landmark GLB for clean forward compositing in BOTH
 * `low` forward and `high` deferred modes (zero MRT output mismatch errors).
 */
export function tagLandmarkMeshesForward(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) {
      return;
    }
    mesh.userData.m7rPass = 'forward-transparent';
    mesh.userData.m7rGbuffer = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) {
        continue;
      }
      mat.userData.m7rPass = 'forward-transparent';
      mat.userData.m7rGbuffer = false;
      const std = mat as THREE.MeshStandardMaterial;
      // Enable vertexColors whenever geometry provides COLOR_0
      if (mesh.geometry?.getAttribute('color') && 'vertexColors' in std) {
        std.vertexColors = true;
        std.needsUpdate = true;
      }
    }
  });
}

/**
 * Builds axis-aligned collision boxes in world space from landmark manifest entries.
 */
export function buildLandmarkColliderBoxes(
  entries: readonly LandmarkManifestEntry[],
): LandmarkColliderBox[] {
  const boxes: LandmarkColliderBox[] = [];
  for (const entry of entries) {
    const bMin = entry.bounds.min;
    const bMax = entry.bounds.max;
    const hx = Math.max(0.5, (bMax[0] - bMin[0]) * 0.5);
    const hy = Math.max(0.5, (bMax[1] - bMin[1]) * 0.5);
    const hz = Math.max(0.5, (bMax[2] - bMin[2]) * 0.5);
    const cx = entry.position[0] + (bMin[0] + bMax[0]) * 0.5;
    const cy = entry.position[1] + (bMin[1] + bMax[1]) * 0.5;
    const cz = entry.position[2] + (bMin[2] + bMax[2]) * 0.5;
    boxes.push({
      id: entry.id,
      center: [cx, cy, cz],
      halfExtents: [hx, hy, hz],
    });
  }
  return boxes;
}

/**
 * Streams hero Mumbai landmark Meshopt GLBs around the camera/player position,
 * tagging every mesh for safe forward/deferred compositing and exposing AABB colliders.
 */
export class LandmarkManager {
  readonly group: THREE.Group;
  private readonly manifestUrl: string;
  private drawRadiusM: number;
  private unloadRadiusM: number;
  private readonly loader: GLTFLoader;
  private readonly envMode: boolean;
  private readonly loaded = new Map<string, THREE.Object3D>();
  private readonly loadedRespectful = new Map<string, boolean>();
  private readonly loading = new Set<string>();
  private readonly failed = new Set<string>();
  private entries: LandmarkManifestEntry[] = [];
  private colliders: LandmarkColliderBox[] = [];
  private manifestPromise: Promise<LandmarkManifest | null> | null = null;
  private nightFactor = 0;
  private disposed = false;

  constructor(options: LandmarkManagerOptions = {}) {
    this.group = new THREE.Group();
    this.group.name = 'bambaiya-landmarks';
    this.manifestUrl = options.manifestUrl ?? '/models/landmarks/manifest.json';
    this.drawRadiusM = options.drawRadiusM ?? 2200;
    this.unloadRadiusM = options.unloadRadiusM ?? this.drawRadiusM + 450;
    this.envMode = options.envMode ?? false;

    if (options.loader) {
      this.loader = options.loader;
    } else {
      this.loader = new GLTFLoader();
      this.loader.setMeshoptDecoder(MeshoptDecoder);
    }

    if (options.scene) {
      options.scene.add(this.group);
    }
  }

  /**
   * Loads the landmark manifest (idempotent). Returns `null` safely if unavailable/offline.
   */
  async loadManifest(customManifest?: LandmarkManifest): Promise<LandmarkManifest | null> {
    if (this.disposed) {
      return null;
    }
    if (customManifest) {
      this.entries = this.filterEntries(customManifest.landmarks);
      this.colliders = buildLandmarkColliderBoxes(this.entries);
      return customManifest;
    }
    if (this.manifestPromise) {
      return this.manifestPromise;
    }
    this.manifestPromise = (async () => {
      try {
        const res = await fetch(this.manifestUrl);
        if (!res.ok) {
          return null;
        }
        const json = (await res.json()) as Partial<LandmarkManifest>;
        const landmarks = json.landmarks;
        if (!Array.isArray(landmarks)) {
          return null;
        }
        if (this.disposed) {
          return null;
        }
        this.entries = this.filterEntries(landmarks as readonly LandmarkManifestEntry[]);
        this.colliders = buildLandmarkColliderBoxes(this.entries);
        return json as LandmarkManifest;
      } catch {
        return null;
      }
    })();
    return this.manifestPromise;
  }

  private filterEntries(landmarks: readonly LandmarkManifestEntry[]): LandmarkManifestEntry[] {
    if (!this.envMode) {
      return [...landmarks];
    }
    return landmarks.filter((entry) => !ENV_MODE_SKIP_IDS.has(entry.id));
  }

  /**
   * Adjusts subtle dusk/night architectural emissive illumination for loaded landmarks.
   * Respectful sites (`respectful_no_jokes: true`, e.g. Haji Ali Dargah) stay soft and understated.
   */
  setNightFactor(factor: number): void {
    const clamped = Math.max(0, Math.min(1, factor));
    this.nightFactor = clamped;
    for (const [id, root] of this.loaded) {
      this.applyNightFactorToRoot(root, this.loadedRespectful.get(id) === true, clamped);
    }
  }

  private applyNightFactorToRoot(root: THREE.Object3D, respectful: boolean, factor: number): void {
    const tint = respectful ? SOFT_RESPECTFUL_EMISSIVE : WARM_ARCHITECTURAL_EMISSIVE;
    const boost = respectful ? 0.08 * factor : 0.28 * factor;
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) {
        return;
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        if (!std || !('emissive' in std)) {
          continue;
        }
        const ud = std.userData as {
          baseEmissive?: THREE.Color;
          baseEmissiveIntensity?: number;
        };
        if (!ud.baseEmissive) {
          ud.baseEmissive = std.emissive.clone();
          ud.baseEmissiveIntensity = std.emissiveIntensity ?? 1;
        }
        if (factor <= 0.001) {
          std.emissive.copy(ud.baseEmissive);
          std.emissiveIntensity = ud.baseEmissiveIntensity ?? 1;
        } else {
          std.emissive.copy(ud.baseEmissive).lerp(tint, Math.min(1, factor));
          std.emissiveIntensity = (ud.baseEmissiveIntensity ?? 0) + boost;
        }
      }
    });
  }

  setDrawRadius(drawRadiusM: number): void {
    this.drawRadiusM = Math.max(200, drawRadiusM);
    this.unloadRadiusM = this.drawRadiusM + 450;
  }

  getCollisionBoxes(): readonly LandmarkColliderBox[] {
    return this.colliders;
  }

  getEntries(): readonly LandmarkManifestEntry[] {
    return this.entries;
  }

  getStats(): LandmarkManagerStats {
    return {
      manifestCount: this.entries.length,
      loadedCount: this.loaded.size,
      loadingCount: this.loading.size,
      colliderCount: this.colliders.length,
    };
  }

  /**
   * Streams in landmarks within `drawRadiusM` and evicts/disposes those past `unloadRadiusM`.
   */
  update(focusPos: { readonly x: number; readonly z: number }): void {
    if (this.disposed || this.entries.length === 0) {
      return;
    }
    const drawSq = this.drawRadiusM * this.drawRadiusM;
    const unloadSq = this.unloadRadiusM * this.unloadRadiusM;

    for (const entry of this.entries) {
      const dx = entry.position[0] - focusPos.x;
      const dz = entry.position[2] - focusPos.z;
      const distSq = dx * dx + dz * dz;

      const existing = this.loaded.get(entry.id);
      if (existing) {
        if (distSq > unloadSq) {
          this.group.remove(existing);
          disposeObjectSubtree(existing);
          this.loaded.delete(entry.id);
          this.loadedRespectful.delete(entry.id);
        }
        continue;
      }

      if (distSq <= drawSq && !this.loading.has(entry.id) && !this.failed.has(entry.id)) {
        this.loadEntry(entry);
      }
    }
  }

  private loadEntry(entry: LandmarkManifestEntry): void {
    this.loading.add(entry.id);
    this.loader.load(
      entry.url,
      (gltf) => {
        this.loading.delete(entry.id);
        if (this.disposed) {
          disposeObjectSubtree(gltf.scene);
          return;
        }
        const root = gltf.scene;
        root.name = `landmark_${entry.id}`;
        root.position.set(entry.position[0], entry.position[1], entry.position[2]);
        root.rotation.y = entry.yawRad;
        tagLandmarkMeshesForward(root);
        this.group.add(root);
        this.loaded.set(entry.id, root);
        this.loadedRespectful.set(entry.id, entry.respectful_no_jokes);
        if (this.nightFactor > 0.001) {
          this.applyNightFactorToRoot(root, entry.respectful_no_jokes, this.nightFactor);
        }
      },
      undefined,
      () => {
        this.loading.delete(entry.id);
        this.failed.add(entry.id);
      },
    );
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    for (const obj of this.loaded.values()) {
      this.group.remove(obj);
      disposeObjectSubtree(obj);
    }
    this.loaded.clear();
    this.loadedRespectful.clear();
    this.loading.clear();
    this.failed.clear();
    this.entries = [];
    this.colliders = [];
    this.group.removeFromParent();
  }
}
