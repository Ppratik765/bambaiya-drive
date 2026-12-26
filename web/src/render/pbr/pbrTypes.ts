import type * as THREE from 'three';

/**
 * Mesh pass routing tag read by DeferredPipeline (`userData.m7rPass`).
 * Must match ADR-0009 and `web/src/render/deferred/`.
 */
export type M7rPassTag = 'gbuffer' | 'forward-transparent';

export const M7R_PASS_GBUFFER: M7rPassTag = 'gbuffer';
export const M7R_PASS_FORWARD_TRANSPARENT: M7rPassTag = 'forward-transparent';

/**
 * Material renderer mode (`deferred` for Medium/High/Ultra MRT, `forward` for Low fallback).
 */
export type PbrRendererMode = 'deferred' | 'forward';

/**
 * G-Buffer `gEmissiveFlags.a` material classification flags matching ADR-0009.
 */
export const M7R_MAT_FLAG_STANDARD = 0.0;
export const M7R_MAT_FLAG_FOLIAGE = 0.25;
export const M7R_MAT_FLAG_ROAD_WET = 0.5;
export const M7R_MAT_FLAG_GLASS = 0.75;
export const M7R_MAT_FLAG_UNLIT = 1.0;

/**
 * Surface texture-array layer indices (ground classes 0..7 match ADR-0008 `_GROUND_CLASS`,
 * followed by dedicated road/sidewalk/kerb layers).
 */
export const SURFACE_LAYER_NAMES = [
  'built_up',
  'park_grass',
  'maidan_turf',
  'beach_sand',
  'wet_sand',
  'plaza_paved',
  'rail_ballast',
  'industrial_dirt',
  'asphalt',
  'concrete_road',
  'sidewalk_paver',
  'kerb_stone',
] as const;

export type SurfaceLayerName = (typeof SURFACE_LAYER_NAMES)[number];

export const SURFACE_LAYER_INDEX: Readonly<Record<SurfaceLayerName, number>> = {
  built_up: 0,
  park_grass: 1,
  maidan_turf: 2,
  beach_sand: 3,
  wet_sand: 4,
  plaza_paved: 5,
  rail_ballast: 6,
  industrial_dirt: 7,
  asphalt: 8,
  concrete_road: 9,
  sidewalk_paver: 10,
  kerb_stone: 11,
};

/**
 * Building facade / shopfront / roof texture-array layer indices.
 * Indices 0..9 align directly with `_ARCHETYPE_ID`.
 */
export const FACADE_LAYER_NAMES = [
  'art_deco',
  'victorian_gothic',
  'chawl',
  'midrise_concrete',
  'highrise_glass',
  'informal',
  'industrial',
  'heritage_landmark',
  'religious',
  'generic',
  'shopfront_std',
  'shopfront_deco',
  'deco_parapet',
  'flat_roof',
  'mangalore_tile',
  'corrugated_roof',
] as const;

export type FacadeLayerName = (typeof FACADE_LAYER_NAMES)[number];

export const FACADE_LAYER_INDEX: Readonly<Record<FacadeLayerName, number>> = {
  art_deco: 0,
  victorian_gothic: 1,
  chawl: 2,
  midrise_concrete: 3,
  highrise_glass: 4,
  informal: 5,
  industrial: 6,
  heritage_landmark: 7,
  religious: 8,
  generic: 9,
  shopfront_std: 10,
  shopfront_deco: 11,
  deco_parapet: 12,
  flat_roof: 13,
  mangalore_tile: 14,
  corrugated_roof: 15,
};

/**
 * Shared uniforms bound across deferred G-buffer materials (matches `engine` contract).
 */
export interface PbrSharedUniforms {
  readonly uPrevViewProj: { value: THREE.Matrix4 };
  readonly uJitterOffset: { value: THREE.Vector2 };
  readonly uTimeSec: { value: number };
  readonly uNightFactor: { value: number };
  readonly uWetness: { value: number };
  readonly uDebugColorMode: { value: number };
  readonly uSunDir: { value: THREE.Vector3 };
  readonly uSunColor: { value: THREE.Color };
  readonly uMoonDir: { value: THREE.Vector3 };
  readonly uSkyHorizonColor: { value: THREE.Color };
  readonly uSkyZenithColor: { value: THREE.Color };
  readonly uFogColor: { value: THREE.Color };
  readonly uFogDensity: { value: number };
}

/**
 * Optional partial overrides accepted by `syncUniforms(...)` (zero-allocation in-place copy).
 */
export interface PbrSyncParams {
  readonly prevViewProj?: THREE.Matrix4;
  readonly jitterOffset?: THREE.Vector2;
  readonly timeSec?: number;
  readonly nightFactor?: number;
  readonly wetness?: number;
  readonly debugColorMode?: number | 'normal' | 'archetype' | 'height_source';
  readonly sunDir?: THREE.Vector3;
  readonly sunColor?: THREE.Color;
  readonly moonDir?: THREE.Vector3;
  readonly skyHorizonColor?: THREE.Color;
  readonly skyZenithColor?: THREE.Color;
  readonly fogColor?: THREE.Color;
  readonly fogDensity?: number;
}

/**
 * Raw pixel maps used to populate or replace a single layer inside a `TextureArrayBank`.
 * All buffers must be RGBA8 `Uint8Array` / `Uint8ClampedArray` matching `width * height * 4`
 * (or `ImageData`-compatible objects from `<canvas>` / decoded WebP/JPEG).
 */
export interface PbrLayerMaps {
  readonly albedo: Uint8Array | Uint8ClampedArray;
  readonly normal: Uint8Array | Uint8ClampedArray;
  readonly ormh: Uint8Array | Uint8ClampedArray;
  /** Optional facade mask layer: R=window mask, G=lit room ID, B=roughness hint, A=relief. */
  readonly mask?: Uint8Array | Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

export interface PbrManifestLayerEntry {
  readonly name: string;
  readonly index?: number;
  readonly albedo: string;
  readonly normal?: string;
  readonly ormh?: string;
  readonly mask?: string;
  /** Fallback linear/sRGB tint when optional map URLs are omitted. */
  readonly defaultRoughness?: number;
  readonly defaultMetalness?: number;
}

/**
 * Manifest schema for Phase B CC0 photographic PBR texture replacement.
 */
export interface PbrTextureManifest {
  readonly version: number;
  readonly resolution: number;
  readonly layers: readonly PbrManifestLayerEntry[];
}

/**
 * Texture array bank holding aligned WebGL2 `DataArrayTexture` objects.
 */
export interface TextureArrayBank {
  readonly id: string;
  readonly size: number;
  readonly layerCount: number;
  readonly layerNames: readonly string[];
  readonly albedoArray: THREE.DataArrayTexture;
  readonly normalArray: THREE.DataArrayTexture;
  readonly ormhArray: THREE.DataArrayTexture;
  readonly maskArray: THREE.DataArrayTexture | null;
  getLayerIndex(name: string): number;
  getEstimatedTextureBytes(): number;
  getEstimatedTextureMb(): number;
  replaceLayer(layerIdx: number, maps: PbrLayerMaps): void;
  dispose(): void;
}
