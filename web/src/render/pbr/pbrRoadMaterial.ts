import * as THREE from 'three';
import type { RoadSurfaceKind } from '../../core/worldInterfaces.ts';
import { ROAD_POLYGON_OFFSETS } from '../roadMaterial.ts';
import { PBR_COMMON_GLSL, PBR_MRT_OUTPUTS_GLSL } from './pbrCommon.glsl.ts';
import {
  M7R_MAT_FLAG_ROAD_WET,
  M7R_MAT_FLAG_STANDARD,
  M7R_MAT_FLAG_UNLIT,
  M7R_PASS_GBUFFER,
  SURFACE_LAYER_INDEX,
  type PbrRendererMode,
  type PbrSharedUniforms,
  type TextureArrayBank,
} from './pbrTypes.ts';

const ROAD_KIND_INDEX: Readonly<Record<RoadSurfaceKind, number>> = {
  asphalt: 0,
  concrete: 1,
  sidewalk: 2,
  crosswalk: 3,
  bridge_deck: 4,
  bridge_pier: 5,
  rail: 6,
};

const ROAD_BASE_LAYER: Readonly<Record<RoadSurfaceKind, number>> = {
  asphalt: SURFACE_LAYER_INDEX.asphalt,
  concrete: SURFACE_LAYER_INDEX.concrete_road,
  sidewalk: SURFACE_LAYER_INDEX.sidewalk_paver,
  crosswalk: SURFACE_LAYER_INDEX.asphalt,
  bridge_deck: SURFACE_LAYER_INDEX.concrete_road,
  bridge_pier: SURFACE_LAYER_INDEX.concrete_road,
  rail: SURFACE_LAYER_INDEX.rail_ballast,
};

export const PBR_ROAD_DEFERRED_VERT = /* glsl */ `
uniform mat4 uPrevViewProj;

out vec3 vLocalPos;
out vec3 vWorldPos;
out vec3 vWorldNormal;
out vec2 vRoadUv;
out vec4 vCurrClip;
out vec4 vPrevClip;

void main() {
  vLocalPos = position;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vRoadUv = uv;

  vPrevClip = uPrevViewProj * worldPos;
  vCurrClip = projectionMatrix * viewMatrix * worldPos;
  gl_Position = vCurrClip;
}
`;

export function buildPbrRoadDeferredFrag(surface: RoadSurfaceKind): string {
  const kindIdx = ROAD_KIND_INDEX[surface];
  const baseLayer = ROAD_BASE_LAYER[surface];
  const kerbLayer = SURFACE_LAYER_INDEX.kerb_stone;
  return /* glsl */ `
precision highp float;
precision highp sampler2DArray;

#define M7R_ROAD_KIND ${kindIdx}

${PBR_MRT_OUTPUTS_GLSL}

uniform sampler2DArray uSurfaceAlbedo;
uniform sampler2DArray uSurfaceNormal;
uniform sampler2DArray uSurfaceOrmh;
uniform float uTimeSec;
uniform float uNightFactor;
uniform float uWetness;
uniform vec2 uJitterOffset;
uniform int uDebugColorMode;

in vec3 vLocalPos;
in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec2 vRoadUv;
in vec4 vCurrClip;
in vec4 vPrevClip;

${PBR_COMMON_GLSL}

void main() {
  vec3 geomN = normalize(vWorldNormal);
  float distCam = length(cameraPosition - vWorldPos);
  float distFade = 1.0 - smoothstep(180.0, 440.0, distCam);

  vec2 tileUv = vWorldPos.xz * 0.28;
  float layerIdx = ${baseLayer.toFixed(1)};
#if M7R_ROAD_KIND == 2
  if (abs(geomN.y) < 0.5) {
    layerIdx = ${kerbLayer.toFixed(1)};
    tileUv = vec2(vRoadUv.y * 0.55, vLocalPos.y * 1.4);
  }
#elif M7R_ROAD_KIND == 5
  tileUv = vec2((vWorldPos.x + vWorldPos.z) * 0.22, vLocalPos.y * 0.22);
#endif

  vec3 texAlb = texture(uSurfaceAlbedo, vec3(tileUv, layerIdx)).rgb;
  vec3 texNrmMap = texture(uSurfaceNormal, vec3(tileUv, layerIdx)).xyz;
  vec4 texOrmh = texture(uSurfaceOrmh, vec3(tileUv, layerIdx));

  vec3 albedo = texAlb;
  vec3 worldN = pbrPerturbWorldNormal(geomN, texNrmMap, 0.85);
  float ao = clamp(texOrmh.r, 0.25, 1.0);
  float roughness = clamp(texOrmh.g, 0.08, 1.0);
  float metalness = clamp(texOrmh.b, 0.0, 1.0);
  vec3 emissive = vec3(0.0);
  float matFlag = ${M7R_MAT_FLAG_STANDARD.toFixed(2)};

  float rMacro = pbrValueNoise(vWorldPos.xz * 0.11);
  float rGrain = pbrValueNoise(vWorldPos.xz * 1.15);

  if (uDebugColorMode != 0) {
    albedo = vec3(0.24, 0.26, 0.30);
    matFlag = ${M7R_MAT_FLAG_UNLIT.toFixed(2)};
  } else {
#if M7R_ROAD_KIND == 0 || M7R_ROAD_KIND == 1 || M7R_ROAD_KIND == 4
    float across = fract(vRoadUv.x);
    // Wheel-track polish & darker ruts
    float trackL = exp(-pow((across - 0.28) / 0.085, 2.0));
    float trackR = exp(-pow((across - 0.72) / 0.085, 2.0));
    float wheelWear = (trackL + trackR) * 0.22;
    albedo *= (0.90 + 0.18 * rMacro) * (1.0 - wheelWear);
    roughness = mix(roughness, max(0.32, roughness * 0.62), clamp(wheelWear * 2.2, 0.0, 1.0));

    // Sparse tar repair patches
    float patchCell = pbrHash12(floor(vec2(vRoadUv.x * 2.0, vRoadUv.y * 0.055)));
    float patchMask = smoothstep(0.76, 0.88, patchCell * pbrValueNoise(vWorldPos.xz * 0.35 + 4.1)) * distFade;
    albedo = mix(albedo, albedo * 0.52, patchMask * 0.72);
    roughness = mix(roughness, 0.42, patchMask * 0.65);

    // Faded amber dashed centreline + worn white shoulder lines
    float paintWear = 0.68 + 0.32 * pbrValueNoise(vWorldPos.xz * 0.9);
    float centerBand = 1.0 - smoothstep(0.014, 0.032, abs(across - 0.5));
    float dash = step(0.45, fract(vRoadUv.y * 0.135));
    float edgeLines = (1.0 - smoothstep(0.011, 0.025, abs(across - 0.065))) +
                      (1.0 - smoothstep(0.011, 0.025, abs(across - 0.935)));
    vec3 whitePaint = pbrSrgbToLinear(vec3(0.86, 0.85, 0.78));
    vec3 amberPaint = pbrSrgbToLinear(vec3(0.92, 0.74, 0.20));
    albedo = mix(albedo, amberPaint, centerBand * dash * 0.76 * paintWear * distFade);
    albedo = mix(albedo, whitePaint, clamp(edgeLines, 0.0, 1.0) * 0.64 * paintWear * distFade);

    // Deterministic cast-iron manhole covers (~34 m spacing)
    float mhCellY = floor(vRoadUv.y / 34.0);
    float mhLocalY = fract(vRoadUv.y / 34.0) * 34.0 - 17.0;
    float mhShift = (pbrHash12(vec2(mhCellY, 3.7)) - 0.5) * 0.42;
    float mhDist = length(vec2((across - (0.5 + mhShift)) * 8.0, mhLocalY));
    float mhMask = (1.0 - smoothstep(0.32, 0.42, mhDist)) * distFade;
    float mhRing = smoothstep(0.24, 0.30, mhDist) * (1.0 - smoothstep(0.32, 0.38, mhDist)) * distFade;
    albedo = mix(albedo, pbrSrgbToLinear(vec3(0.11, 0.10, 0.10)), mhMask * 0.84);
    albedo = mix(albedo, pbrSrgbToLinear(vec3(0.26, 0.22, 0.20)), mhRing * 0.55);
    metalness = mix(metalness, 0.72, mhMask);

    matFlag = ${M7R_MAT_FLAG_ROAD_WET.toFixed(2)};
    applyWetnessAndPuddles(vWorldPos.xz, uWetness, geomN.y, 0.85, albedo, worldN, roughness, matFlag);
    emissive = pbrSrgbToLinear(vec3(0.12, 0.07, 0.03)) * uNightFactor * (0.18 + 0.55 * uWetness);
#elif M7R_ROAD_KIND == 2
    if (abs(geomN.y) < 0.5) {
      // Classic Mumbai yellow/black kerb stripes on vertical riser faces
      float stripe = step(0.5, fract(vRoadUv.y * 0.62));
      float grime = 0.72 + 0.28 * rGrain;
      vec3 kerbY = pbrSrgbToLinear(vec3(0.88, 0.68, 0.12)) * grime;
      vec3 kerbB = pbrSrgbToLinear(vec3(0.10, 0.11, 0.13)) * grime;
      albedo = mix(kerbB, kerbY, stripe) * mix(vec3(1.0), texAlb * 1.45, 0.32);
    }
    applyWetnessAndPuddles(vWorldPos.xz, uWetness, geomN.y, 0.62, albedo, worldN, roughness, matFlag);
#elif M7R_ROAD_KIND == 3
    // Skewed weathered zebra crosswalk stripes over asphalt aggregate
    float skewU = vRoadUv.x + (vRoadUv.y * 0.045);
    float stripe = step(0.44, fract(skewU * 5.0));
    float wear = 0.74 + 0.26 * pbrValueNoise(vWorldPos.xz * 1.6);
    vec3 zebraWhite = pbrSrgbToLinear(vec3(0.88, 0.87, 0.82)) * wear;
    albedo = mix(albedo, zebraWhite, stripe);
    matFlag = ${M7R_MAT_FLAG_ROAD_WET.toFixed(2)};
    applyWetnessAndPuddles(vWorldPos.xz, uWetness, geomN.y, 0.82, albedo, worldN, roughness, matFlag);
#elif M7R_ROAD_KIND == 5
    // Damp moss-tinted bridge pier base
    float damp = smoothstep(2.8, 0.0, vLocalPos.y);
    albedo *= (0.86 + 0.20 * rGrain) * (1.0 - 0.30 * damp);
    roughness = mix(roughness, 0.38, max(damp * 0.5, uWetness * 0.7));
#elif M7R_ROAD_KIND == 6
    // Crushed ballast + weathered sleepers + twin steel rails
    float railU = fract(vRoadUv.x);
    float rails = (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.30))) +
                  (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.70)));
    float railMask = clamp(rails, 0.0, 1.0);
    float sleepers = step(0.65, fract(vRoadUv.y * 1.4));
    vec3 sleeperCol = pbrSrgbToLinear(vec3(0.19, 0.15, 0.13));
    vec3 steelCol = pbrSrgbToLinear(vec3(0.68, 0.70, 0.74));
    albedo = mix(albedo, sleeperCol, sleepers * 0.65);
    albedo = mix(albedo, steelCol, railMask);
    roughness = mix(roughness, 0.26, railMask);
    metalness = mix(metalness, 0.88, railMask);
#endif
  }

  vec2 velocity = pbrComputeVelocity(vCurrClip, vPrevClip, uJitterOffset);
  gAlbedoAo = vec4(max(albedo, vec3(0.0)), ao);
  gNormalRoughMetal = vec4(octEncode(worldN), clamp(roughness, 0.04, 1.0), metalness);
  gEmissiveFlags = vec4(emissive, matFlag);
  gVelocity = vec4(velocity, 0.0, 1.0);
}
`;
}

const FORWARD_ROAD_VERT_PREAMBLE = /* glsl */ `
varying vec3 vPbrRoadLocalPos;
varying vec3 vPbrRoadWorldPos;
varying vec3 vPbrRoadWorldN;
varying vec2 vPbrRoadUv;
`;

const FORWARD_ROAD_VERT_BODY = /* glsl */ `
vPbrRoadLocalPos = transformed;
vec4 pbrRWp = modelMatrix * vec4(transformed, 1.0);
vPbrRoadWorldPos = pbrRWp.xyz;
vPbrRoadWorldN = normalize(mat3(modelMatrix) * objectNormal);
vPbrRoadUv = uv;
`;

function buildForwardRoadFragPreamble(surface: RoadSurfaceKind): string {
  const kindIdx = ROAD_KIND_INDEX[surface];
  const baseLayer = ROAD_BASE_LAYER[surface];
  return /* glsl */ `
precision highp sampler2DArray;
#define M7R_FWD_ROAD_KIND ${kindIdx}
#define M7R_FWD_ROAD_LAYER ${baseLayer.toFixed(1)}
uniform sampler2DArray uSurfaceAlbedo;
uniform sampler2DArray uSurfaceOrmh;
uniform float uWetness;
uniform float uNightFactor;

varying vec3 vPbrRoadLocalPos;
varying vec3 vPbrRoadWorldPos;
varying vec3 vPbrRoadWorldN;
varying vec2 vPbrRoadUv;

${PBR_COMMON_GLSL}
`;
}

const FORWARD_ROAD_FRAG_COLOR = /* glsl */ `
vec2 pRUv = vPbrRoadWorldPos.xz * 0.28;
vec3 pRTex = texture(uSurfaceAlbedo, vec3(pRUv, M7R_FWD_ROAD_LAYER)).rgb;
float pRRoughOut = texture(uSurfaceOrmh, vec3(pRUv, M7R_FWD_ROAD_LAYER)).g;
diffuseColor.rgb = pRTex;
float pRMacro = pbrValueNoise(vPbrRoadWorldPos.xz * 0.11);
float pRGrain = pbrValueNoise(vPbrRoadWorldPos.xz * 1.15);

#if M7R_FWD_ROAD_KIND == 0 || M7R_FWD_ROAD_KIND == 1 || M7R_FWD_ROAD_KIND == 4
  float across = fract(vPbrRoadUv.x);
  float distFade = 1.0 - smoothstep(180.0, 440.0, length(vViewPosition));
  float centerBand = 1.0 - smoothstep(0.014, 0.032, abs(across - 0.5));
  float dash = step(0.45, fract(vPbrRoadUv.y * 0.135));
  diffuseColor.rgb *= (0.90 + 0.18 * pRMacro);
  diffuseColor.rgb = mix(diffuseColor.rgb, pbrSrgbToLinear(vec3(0.92, 0.74, 0.20)), centerBand * dash * 0.72 * distFade);
#elif M7R_FWD_ROAD_KIND == 2
  if (abs(vPbrRoadWorldN.y) < 0.5) {
    float stripe = step(0.5, fract(vPbrRoadUv.y * 0.62));
    diffuseColor.rgb = mix(pbrSrgbToLinear(vec3(0.10, 0.11, 0.13)), pbrSrgbToLinear(vec3(0.88, 0.68, 0.12)), stripe) * (0.72 + 0.28 * pRGrain);
  }
#elif M7R_FWD_ROAD_KIND == 3
  float stripe = step(0.44, fract((vPbrRoadUv.x + vPbrRoadUv.y * 0.045) * 5.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, pbrSrgbToLinear(vec3(0.88, 0.87, 0.82)), stripe);
#elif M7R_FWD_ROAD_KIND == 6
  float railU = fract(vPbrRoadUv.x);
  float rails = clamp((1.0 - smoothstep(0.015, 0.03, abs(railU - 0.30))) + (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.70))), 0.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, pbrSrgbToLinear(vec3(0.68, 0.70, 0.74)), rails);
#endif

vec3 pRDummyN = normalize(vPbrRoadWorldN);
float pRDummyFlag = 0.0;
applyWetnessAndPuddles(vPbrRoadWorldPos.xz, uWetness, pRDummyN.y, 0.8, diffuseColor.rgb, pRDummyN, pRRoughOut, pRDummyFlag);
`;

/**
 * Create a deferred GLSL3 MRT road material (`asphalt`, `concrete`, `sidewalk`, `crosswalk`,
 * `bridge_deck`, `bridge_pier`, `rail`).
 */
export function createPbrRoadDeferredMaterial(
  surface: RoadSurfaceKind,
  surfaceBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.ShaderMaterial {
  const offsetCfg = ROAD_POLYGON_OFFSETS[surface];
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: PBR_ROAD_DEFERRED_VERT,
    fragmentShader: buildPbrRoadDeferredFrag(surface),
    polygonOffset: offsetCfg.polygonOffset,
    polygonOffsetFactor: offsetCfg.factor,
    polygonOffsetUnits: offsetCfg.units,
    uniforms: {
      uPrevViewProj: shared.uPrevViewProj,
      uJitterOffset: shared.uJitterOffset,
      uTimeSec: shared.uTimeSec,
      uNightFactor: shared.uNightFactor,
      uWetness: shared.uWetness,
      uDebugColorMode: shared.uDebugColorMode,
      uSurfaceAlbedo: { value: surfaceBank.albedoArray },
      uSurfaceNormal: { value: surfaceBank.normalArray },
      uSurfaceOrmh: { value: surfaceBank.ormhArray },
    },
  });
  mat.name = `m7r-pbr-road-deferred-${surface}`;
  mat.userData.m7rPass = M7R_PASS_GBUFFER;
  mat.userData.m7rGbuffer = true;
  return mat;
}

/**
 * Create a forward Low-tier PBR road material reading the shared surface `DataArrayTexture` bank.
 */
export function createPbrRoadForwardMaterial(
  surface: RoadSurfaceKind,
  surfaceBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.MeshStandardMaterial {
  const offsetCfg = ROAD_POLYGON_OFFSETS[surface];
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: surface === 'rail' ? 0.65 : 0.88,
    metalness: surface === 'rail' ? 0.25 : 0.04,
    polygonOffset: offsetCfg.polygonOffset,
    polygonOffsetFactor: offsetCfg.factor,
    polygonOffsetUnits: offsetCfg.units,
  });
  mat.name = `m7r-pbr-road-forward-${surface}`;
  mat.userData.m7rPass = M7R_PASS_GBUFFER;
  mat.userData.m7rGbuffer = false;
  mat.customProgramCacheKey = () => `m7r-pbr-road-fwd-${surface}`;
  const preamble = buildForwardRoadFragPreamble(surface);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSurfaceAlbedo = { value: surfaceBank.albedoArray };
    shader.uniforms.uSurfaceOrmh = { value: surfaceBank.ormhArray };
    shader.uniforms.uWetness = shared.uWetness;
    shader.uniforms.uNightFactor = shared.uNightFactor;
    shader.vertexShader =
      FORWARD_ROAD_VERT_PREAMBLE +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${FORWARD_ROAD_VERT_BODY}`,
      );
    shader.fragmentShader =
      preamble +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\n${FORWARD_ROAD_FRAG_COLOR}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\nroughnessFactor = clamp(pRRoughOut, 0.04, 1.0);`,
        );
  };
  return mat;
}

/**
 * Dual-mode road surface material constructor (`deferred` MRT or `forward` Low fallback).
 */
export function createPbrRoadMaterial(
  mode: PbrRendererMode,
  surface: RoadSurfaceKind,
  surfaceBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.Material {
  return mode === 'deferred'
    ? createPbrRoadDeferredMaterial(surface, surfaceBank, shared)
    : createPbrRoadForwardMaterial(surface, surfaceBank, shared);
}
