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
  readonly scene?: THREE.Scene;
  readonly loader?: GLTFLoader;
}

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
  private readonly loaded = new Map<string, THREE.Object3D>();
  private readonly loading = new Set<string>();
  private readonly failed = new Set<string>();
  private entries: LandmarkManifestEntry[] = [];
  private colliders: LandmarkColliderBox[] = [];
  private manifestPromise: Promise<LandmarkManifest | null> | null = null;
  private disposed = false;

  constructor(options: LandmarkManagerOptions = {}) {
    this.group = new THREE.Group();
    this.group.name = 'bambaiya-landmarks';
    this.manifestUrl = options.manifestUrl ?? '/models/landmarks/manifest.json';
    this.drawRadiusM = options.drawRadiusM ?? 2200;
    this.unloadRadiusM = options.unloadRadiusM ?? this.drawRadiusM + 450;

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
      this.entries = [...customManifest.landmarks];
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
        this.entries = [...(landmarks as readonly LandmarkManifestEntry[])];
        this.colliders = buildLandmarkColliderBoxes(this.entries);
        return json as LandmarkManifest;
      } catch {
        return null;
      }
    })();
    return this.manifestPromise;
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
    this.loading.clear();
    this.failed.clear();
    this.entries = [];
    this.colliders = [];
    this.group.removeFromParent();
  }
}
