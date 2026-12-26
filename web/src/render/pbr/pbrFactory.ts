import * as THREE from 'three';
import type {
  BuildingMaterialGroup,
  QualityPresetName,
  RoadSurfaceKind,
} from '../../core/worldInterfaces.ts';
import { createPbrBuildingMaterial } from './pbrBuildingMaterial.ts';
import { createPbrGroundMaterial } from './pbrGroundMaterial.ts';
import { createPbrRoadMaterial } from './pbrRoadMaterial.ts';
import {
  createPbrSeaMaterial,
  createPbrSeaPlaneMesh,
  setPbrSeaEnvironmentProbe,
} from './pbrSeaMaterial.ts';
import {
  createFacadeTextureArrayBank,
  createTextureArrayBank,
  loadFromManifest,
} from './textureArrayBank.ts';
import type {
  PbrRendererMode,
  PbrSharedUniforms,
  PbrSyncParams,
  TextureArrayBank,
} from './pbrTypes.ts';

/**
 * Tier-aware texture-array resolutions keeping every preset safely inside its
 * ADR-0009 texture VRAM budget (see ADR-0010).
 */
export function getPbrTierResolutions(preset: QualityPresetName): {
  readonly surfaceResolution: 256 | 512 | 1024;
  readonly facadeResolution: 512 | 1024;
} {
  if (preset === 'low') {
    return { surfaceResolution: 256, facadeResolution: 512 };
  }
  if (preset === 'ultra') {
    return { surfaceResolution: 1024, facadeResolution: 1024 };
  }
  return { surfaceResolution: 512, facadeResolution: 512 };
}

export interface PbrPackLoadResult {
  readonly surfaceLoaded: number;
  readonly facadeLoaded: number;
  readonly ok: boolean;
}

export interface PbrMaterialFactoryOptions {
  /** Initial renderer mode (`deferred` for Medium/High/Ultra, `forward` for Low fallback). */
  readonly mode?: PbrRendererMode;
  /** Per-layer surface texture array resolution (default 256). */
  readonly surfaceResolution?: number;
  /** Per-layer facade texture array resolution (default 256). */
  readonly facadeResolution?: number;
  /** Clamped anisotropic filtering [1, 4] (default 4). */
  readonly maxAnisotropy?: number;
  /** Optional shared uniform refs owned by `DeferredPipeline` / `MumbaiMaterialFactory`. */
  readonly sharedUniforms?: Partial<PbrSharedUniforms>;
  /** Optional pre-built surface bank (caller keeps ownership if supplied). */
  readonly surfaceBank?: TextureArrayBank;
  /** Optional pre-built facade bank (caller keeps ownership if supplied). */
  readonly facadeBank?: TextureArrayBank;
}

/**
 * Unified dual-mode PBR material factory backed by WebGL2 `DataArrayTexture` banks.
 *
 * Manages shared G-buffer uniforms (`uPrevViewProj`, `uJitterOffset`, `uTimeSec`,
 * `uNightFactor`, `uWetness`, `uDebugColorMode`), cached per-mode road/building/ground
 * materials, optional reflection probe for the Arabian Sea, and strict disposal.
 */
export class PbrMaterialFactory {
  private mode: PbrRendererMode;
  private readonly shared: PbrSharedUniforms;
  private readonly surfaceBank: TextureArrayBank;
  private readonly facadeBank: TextureArrayBank;
  private readonly ownsSurfaceBank: boolean;
  private readonly ownsFacadeBank: boolean;
  private readonly envProbeRef: { value: THREE.Texture | null } = { value: null };

  private readonly terrainPlain = new Map<PbrRendererMode, THREE.Material>();
  private readonly perTileTerrainCleanup = new Map<THREE.Material, () => void>();
  private readonly buildingMats = new Map<string, THREE.Material>();
  private readonly roadMats = new Map<string, THREE.Material>();
  private readonly waterMaterial: THREE.ShaderMaterial;
  private disposed = false;

  constructor(options: PbrMaterialFactoryOptions = {}) {
    this.mode = options.mode ?? 'deferred';

    this.ownsSurfaceBank = !options.surfaceBank;
    this.ownsFacadeBank = !options.facadeBank;
    const maxAniso = options.maxAnisotropy ?? 4;

    this.surfaceBank =
      options.surfaceBank ??
      createTextureArrayBank({
        id: 'surface',
        size: options.surfaceResolution ?? 256,
        maxAnisotropy: maxAniso,
      });

    this.facadeBank =
      options.facadeBank ??
      createFacadeTextureArrayBank({
        id: 'facade',
        size: options.facadeResolution ?? 256,
        maxAnisotropy: maxAniso,
      });

    const s = options.sharedUniforms;
    this.shared = {
      uPrevViewProj: s?.uPrevViewProj ?? { value: new THREE.Matrix4() },
      uJitterOffset: s?.uJitterOffset ?? { value: new THREE.Vector2(0, 0) },
      uTimeSec: s?.uTimeSec ?? { value: 0 },
      uNightFactor: s?.uNightFactor ?? { value: 0 },
      uWetness: s?.uWetness ?? { value: 0 },
      uDebugColorMode: s?.uDebugColorMode ?? { value: 0 },
      uSunDir: s?.uSunDir ?? { value: new THREE.Vector3(0.46, 0.84, 0.3).normalize() },
      uSunColor: s?.uSunColor ?? { value: new THREE.Color(0xfff2d8) },
      uMoonDir: s?.uMoonDir ?? { value: new THREE.Vector3(-0.4, 0.8, -0.3).normalize() },
      uSkyHorizonColor: s?.uSkyHorizonColor ?? { value: new THREE.Color(0xc9dfee) },
      uSkyZenithColor: s?.uSkyZenithColor ?? { value: new THREE.Color(0x1c5ea8) },
      uFogColor: s?.uFogColor ?? { value: new THREE.Color(0xc9dfee) },
      uFogDensity: s?.uFogDensity ?? { value: 0.0012 },
    };

    this.waterMaterial = createPbrSeaMaterial(this.shared, this.envProbeRef);
  }

  getMode(): PbrRendererMode {
    return this.mode;
  }

  setMode(mode: PbrRendererMode): void {
    this.mode = mode;
  }

  setEnvironmentProbe(tex: THREE.Texture | null): void {
    this.envProbeRef.value = tex;
    setPbrSeaEnvironmentProbe(this.waterMaterial, tex);
  }

  getSharedUniforms(): PbrSharedUniforms {
    return this.shared;
  }

  /**
   * Synchronize shared uniforms in place (zero per-frame heap allocations).
   */
  syncUniforms(params: PbrSyncParams): void {
    if (params.prevViewProj) {
      this.shared.uPrevViewProj.value.copy(params.prevViewProj);
    }
    if (params.jitterOffset) {
      this.shared.uJitterOffset.value.copy(params.jitterOffset);
    }
    if (params.timeSec !== undefined) {
      this.shared.uTimeSec.value = params.timeSec;
    }
    if (params.nightFactor !== undefined) {
      this.shared.uNightFactor.value = params.nightFactor;
    }
    if (params.wetness !== undefined) {
      this.shared.uWetness.value = params.wetness;
    }
    if (params.debugColorMode !== undefined) {
      if (typeof params.debugColorMode === 'number') {
        this.shared.uDebugColorMode.value = params.debugColorMode;
      } else {
        this.shared.uDebugColorMode.value =
          params.debugColorMode === 'archetype'
            ? 1
            : params.debugColorMode === 'height_source'
              ? 2
              : 0;
      }
    }
    if (params.sunDir) {
      this.shared.uSunDir.value.copy(params.sunDir);
    }
    if (params.sunColor) {
      this.shared.uSunColor.value.copy(params.sunColor);
    }
    if (params.moonDir) {
      this.shared.uMoonDir.value.copy(params.moonDir);
    }
    if (params.skyHorizonColor) {
      this.shared.uSkyHorizonColor.value.copy(params.skyHorizonColor);
    }
    if (params.skyZenithColor) {
      this.shared.uSkyZenithColor.value.copy(params.skyZenithColor);
    }
    if (params.fogColor) {
      this.shared.uFogColor.value.copy(params.fogColor);
    }
    if (params.fogDensity !== undefined) {
      this.shared.uFogDensity.value = params.fogDensity;
    }
  }

  getSurfaceBank(): TextureArrayBank {
    return this.surfaceBank;
  }

  getFacadeBank(): TextureArrayBank {
    return this.facadeBank;
  }

  /**
   * Asynchronously upgrade starter procedural texture arrays with Phase B CC0 WebP packs.
   * Safe offline / on 404: retains procedural starter layers without throwing.
   */
  async loadPbrPacks(baseUrl = '/pbr', concurrency = 4): Promise<PbrPackLoadResult> {
    if (this.disposed) {
      return { surfaceLoaded: 0, facadeLoaded: 0, ok: false };
    }
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    let surfaceLoaded = 0;
    let facadeLoaded = 0;
    const [sRes, fRes] = await Promise.allSettled([
      loadFromManifest(`${cleanBase}/surface/surface-manifest.json`, this.surfaceBank, concurrency),
      loadFromManifest(`${cleanBase}/facade/facade-manifest.json`, this.facadeBank, concurrency),
    ]);
    if (sRes.status === 'fulfilled') {
      surfaceLoaded = sRes.value.loadedLayers;
    }
    if (fRes.status === 'fulfilled') {
      facadeLoaded = fRes.value.loadedLayers;
    }
    return {
      surfaceLoaded,
      facadeLoaded,
      ok: surfaceLoaded > 0 || facadeLoaded > 0,
    };
  }

  getTerrainMaterial(macroTexture: THREE.Texture | null): THREE.Material {
    if (!macroTexture) {
      const existing = this.terrainPlain.get(this.mode);
      if (existing) return existing;
      const mat = createPbrGroundMaterial(this.mode, null, this.surfaceBank, this.shared);
      this.terrainPlain.set(this.mode, mat);
      return mat;
    }
    const mat = createPbrGroundMaterial(this.mode, macroTexture, this.surfaceBank, this.shared);
    const onTextureDispose = (): void => {
      macroTexture.removeEventListener('dispose', onTextureDispose);
      this.perTileTerrainCleanup.delete(mat);
      mat.dispose();
    };
    macroTexture.addEventListener('dispose', onTextureDispose);
    this.perTileTerrainCleanup.set(mat, () => {
      macroTexture.removeEventListener('dispose', onTextureDispose);
    });
    return mat;
  }

  getBuildingMaterial(
    group: BuildingMaterialGroup,
    _lod: 'l0' | 'l1' | 'l2' = 'l0',
  ): THREE.Material {
    const key = `${this.mode}:${group}`;
    const existing = this.buildingMats.get(key);
    if (existing) return existing;
    const mat = createPbrBuildingMaterial(this.mode, group, this.facadeBank, this.shared);
    this.buildingMats.set(key, mat);
    return mat;
  }

  getRoadMaterial(surface: RoadSurfaceKind): THREE.Material {
    const key = `${this.mode}:${surface}`;
    const existing = this.roadMats.get(key);
    if (existing) return existing;
    const mat = createPbrRoadMaterial(this.mode, surface, this.surfaceBank, this.shared);
    this.roadMats.set(key, mat);
    return mat;
  }

  getWaterMaterial(): THREE.ShaderMaterial {
    return this.waterMaterial;
  }

  createSeaPlane(sizeM = 28000): THREE.Mesh {
    return createPbrSeaPlaneMesh(this.waterMaterial, sizeM);
  }

  getEstimatedTextureBytes(): number {
    if (this.disposed) return 0;
    return this.surfaceBank.getEstimatedTextureBytes() + this.facadeBank.getEstimatedTextureBytes();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    for (const mat of this.terrainPlain.values()) {
      mat.dispose();
    }
    this.terrainPlain.clear();

    for (const [mat, detach] of this.perTileTerrainCleanup) {
      detach();
      mat.dispose();
    }
    this.perTileTerrainCleanup.clear();

    for (const mat of this.buildingMats.values()) {
      mat.dispose();
    }
    this.buildingMats.clear();

    for (const mat of this.roadMats.values()) {
      mat.dispose();
    }
    this.roadMats.clear();

    this.waterMaterial.dispose();

    if (this.ownsSurfaceBank) {
      this.surfaceBank.dispose();
    }
    if (this.ownsFacadeBank) {
      this.facadeBank.dispose();
    }
  }
}
