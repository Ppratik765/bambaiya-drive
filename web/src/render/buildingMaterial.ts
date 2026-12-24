import * as THREE from 'three';
import type { BuildingMaterialGroup, DebugColorMode } from '../core/worldInterfaces.ts';
import type { FacadeAtlasSet } from './facadeAtlas.ts';
import { loadFacadeAtlasSet } from './facadeAtlas.ts';
import {
  BUILDING_ARCHETYPE_PALETTE_DEBUG,
  BUILDING_HEIGHT_SOURCE_PALETTE_DEBUG,
  buildFacadeFragmentPreamble,
  FACADE_FRAGMENT_COLOR,
  FACADE_FRAGMENT_EMISSIVE,
  FACADE_FRAGMENT_METALNESS,
  FACADE_FRAGMENT_ROUGHNESS,
  FACADE_VERTEX_BODY,
  FACADE_VERTEX_PREAMBLE,
} from './shaders/buildingShaders.ts';

export {
  BUILDING_ARCHETYPE_PALETTE_DEBUG,
  BUILDING_HEIGHT_SOURCE_PALETTE_DEBUG,
  buildFacadeFragmentPreamble,
  FACADE_FRAGMENT_COLOR,
  FACADE_FRAGMENT_EMISSIVE,
  FACADE_FRAGMENT_METALNESS,
  FACADE_FRAGMENT_ROUGHNESS,
  FACADE_VERTEX_BODY,
  FACADE_VERTEX_PREAMBLE,
};

export interface BuildingShaderUniforms {
  uTimeSec: { value: number };
  uNightFactor: { value: number };
  uWetness: { value: number };
  uDebugColorMode: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSkyHorizonColor: { value: THREE.Color };
  uSkyZenithColor: { value: THREE.Color };
  uFacadeAlbedo: { value: THREE.Texture };
  uFacadeMask: { value: THREE.Texture };
}

export interface CreateBuildingMaterialSetOptions {
  /** Optional pre-loaded atlas set (caller keeps ownership if passed). */
  readonly atlasSet?: FacadeAtlasSet;
  /** Optional shared uniform refs (e.g. owned by MumbaiMaterialFactory). */
  readonly sharedUniforms?: Partial<
    Pick<
      BuildingShaderUniforms,
      | 'uTimeSec'
      | 'uNightFactor'
      | 'uWetness'
      | 'uDebugColorMode'
      | 'uSunDir'
      | 'uSunColor'
      | 'uSkyHorizonColor'
      | 'uSkyZenithColor'
    >
  >;
  /** Force procedural DataTexture fallback (useful for unit tests). */
  readonly forceFallbackAtlas?: boolean;
  /** Max anisotropic filtering clamped to [1, 4]. */
  readonly maxAnisotropy?: number;
  /** Optional callback fired once real atlas PNGs finish loading. */
  readonly onAtlasLoaded?: (atlas: FacadeAtlasSet) => void;
}

export interface BuildingMaterialSet {
  readonly facade: THREE.MeshStandardMaterial;
  readonly roof: THREE.MeshStandardMaterial;
  readonly generic: THREE.MeshStandardMaterial;
  readonly atlas: FacadeAtlasSet;
  readonly uniforms: BuildingShaderUniforms;
  getMaterial(group: BuildingMaterialGroup): THREE.MeshStandardMaterial;
  getEstimatedTextureBytes(): number;
  getEstimatedTextureMb(): number;
  update(
    timeSec: number,
    nightFactor: number,
    wetness: number,
    debugColorMode: DebugColorMode,
    sky?: {
      readonly sunDirection: THREE.Vector3;
      readonly sunColor: THREE.Color;
      readonly horizonColor: THREE.Color;
      readonly zenithColor: THREE.Color;
    },
  ): void;
  dispose(): void;
}

function makeBuildingGroupMaterial(
  group: BuildingMaterialGroup,
  uniforms: BuildingShaderUniforms,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: group === 'roof' ? 0.86 : 0.80,
    metalness: 0.06,
  });
  mat.name = `bambaiya-building-${group}`;
  mat.customProgramCacheKey = () => `bambaiya-m7-building-${group}`;
  const preamble = buildFacadeFragmentPreamble(group);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTimeSec = uniforms.uTimeSec;
    shader.uniforms.uNightFactor = uniforms.uNightFactor;
    shader.uniforms.uWetness = uniforms.uWetness;
    shader.uniforms.uDebugColorMode = uniforms.uDebugColorMode;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.uniforms.uSkyHorizonColor = uniforms.uSkyHorizonColor;
    shader.uniforms.uSkyZenithColor = uniforms.uSkyZenithColor;
    shader.uniforms.uFacadeAlbedo = uniforms.uFacadeAlbedo;
    shader.uniforms.uFacadeMask = uniforms.uFacadeMask;

    shader.vertexShader =
      FACADE_VERTEX_PREAMBLE +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${FACADE_VERTEX_BODY}`,
      );
    shader.fragmentShader =
      preamble +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\n${FACADE_FRAGMENT_COLOR}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\n${FACADE_FRAGMENT_ROUGHNESS}`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>\n${FACADE_FRAGMENT_METALNESS}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\n${FACADE_FRAGMENT_EMISSIVE}`,
        );
  };
  return mat;
}

/**
 * Create the 3 shared atlas-backed building materials (`facade`, `roof`, `generic`).
 * Zero per-building draw calls; safe fallbacks for missing additive ADR-0008 attributes.
 */
export function createBuildingMaterialSet(
  options: CreateBuildingMaterialSetOptions = {},
): BuildingMaterialSet {
  const ownsAtlas = !options.atlasSet;
  let uniformsRef: BuildingShaderUniforms | null = null;
  const atlas =
    options.atlasSet ??
    loadFacadeAtlasSet({
      forceFallback: options.forceFallbackAtlas,
      maxAnisotropy: options.maxAnisotropy,
      onLoaded: (loadedSet) => {
        if (uniformsRef) {
          uniformsRef.uFacadeAlbedo.value = loadedSet.albedo;
          uniformsRef.uFacadeMask.value = loadedSet.mask;
        }
        options.onAtlasLoaded?.(loadedSet);
      },
    });

  const s = options.sharedUniforms;
  const uniforms: BuildingShaderUniforms = {
    uTimeSec: s?.uTimeSec ?? { value: 0 },
    uNightFactor: s?.uNightFactor ?? { value: 0 },
    uWetness: s?.uWetness ?? { value: 0 },
    uDebugColorMode: s?.uDebugColorMode ?? { value: 0 },
    uSunDir: s?.uSunDir ?? { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
    uSunColor: s?.uSunColor ?? { value: new THREE.Color(0xfff1d6) },
    uSkyHorizonColor: s?.uSkyHorizonColor ?? { value: new THREE.Color(0xb6c9dc) },
    uSkyZenithColor: s?.uSkyZenithColor ?? { value: new THREE.Color(0x3a6399) },
    uFacadeAlbedo: { value: atlas.albedo },
    uFacadeMask: { value: atlas.mask },
  };
  uniformsRef = uniforms;

  const facade = makeBuildingGroupMaterial('facade', uniforms);
  const roof = makeBuildingGroupMaterial('roof', uniforms);
  const generic = makeBuildingGroupMaterial('generic', uniforms);

  let disposed = false;

  return {
    facade,
    roof,
    generic,
    atlas,
    uniforms,
    getMaterial(group: BuildingMaterialGroup): THREE.MeshStandardMaterial {
      if (group === 'facade') return facade;
      if (group === 'roof') return roof;
      return generic;
    },
    getEstimatedTextureBytes(): number {
      return disposed ? 0 : atlas.getEstimatedTextureBytes();
    },
    getEstimatedTextureMb(): number {
      return disposed ? 0 : atlas.getEstimatedTextureMb();
    },
    update(timeSec, nightFactor, wetness, debugColorMode, sky) {
      uniforms.uTimeSec.value = timeSec;
      uniforms.uNightFactor.value = nightFactor;
      uniforms.uWetness.value = wetness;
      uniforms.uDebugColorMode.value =
        debugColorMode === 'archetype' ? 1 : debugColorMode === 'height_source' ? 2 : 0;
      if (sky) {
        uniforms.uSunDir.value.copy(sky.sunDirection);
        uniforms.uSunColor.value.copy(sky.sunColor);
        uniforms.uSkyHorizonColor.value.copy(sky.horizonColor);
        uniforms.uSkyZenithColor.value.copy(sky.zenithColor);
      }
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      facade.dispose();
      roof.dispose();
      generic.dispose();
      if (ownsAtlas) {
        atlas.dispose();
      }
    },
  };
}
