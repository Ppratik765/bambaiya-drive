import * as THREE from 'three';
import { PBR_COMMON_GLSL, PBR_MRT_OUTPUTS_GLSL } from './pbrCommon.glsl.ts';
import {
  M7R_MAT_FLAG_STANDARD,
  M7R_MAT_FLAG_UNLIT,
  M7R_PASS_GBUFFER,
  type PbrRendererMode,
  type PbrSharedUniforms,
  type TextureArrayBank,
} from './pbrTypes.ts';

function createFallbackWhiteTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const SHARED_FALLBACK_MACRO = createFallbackWhiteTexture();

export const PBR_GROUND_DEFERRED_VERT = /* glsl */ `
in float _GROUND_CLASS;
in vec4 _GROUND_BLEND;
in float _SHORE_DIST;
in float _BASE_AO;

uniform mat4 uPrevViewProj;

out vec3 vWorldPos;
out vec3 vWorldNormal;
out vec2 vMacroUv;
out float vGroundClass;
out vec4 vGroundBlend;
out float vShoreDist;
out float vBaseAo;
out vec4 vCurrClip;
out vec4 vPrevClip;

void main() {
  vec4 localPos = vec4(position, 1.0);
  vec4 worldPos = modelMatrix * localPos;
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vMacroUv = uv;
  vGroundClass = _GROUND_CLASS;
  vGroundBlend = _GROUND_BLEND;
  vShoreDist = _SHORE_DIST;
  vBaseAo = _BASE_AO;

  vPrevClip = uPrevViewProj * worldPos;
  vCurrClip = projectionMatrix * viewMatrix * worldPos;
  gl_Position = vCurrClip;
}
`;

export const PBR_GROUND_DEFERRED_FRAG = /* glsl */ `
precision highp float;
precision highp sampler2DArray;

${PBR_MRT_OUTPUTS_GLSL}

uniform sampler2DArray uSurfaceAlbedo;
uniform sampler2DArray uSurfaceNormal;
uniform sampler2DArray uSurfaceOrmh;
uniform sampler2D uMacroMap;
uniform float uHasMacroMap;
uniform float uWetness;
uniform vec2 uJitterOffset;
uniform int uDebugColorMode;

in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec2 vMacroUv;
in float vGroundClass;
in vec4 vGroundBlend;
in float vShoreDist;
in float vBaseAo;
in vec4 vCurrClip;
in vec4 vPrevClip;

${PBR_COMMON_GLSL}

void sampleGroundLayer(
  float layerIdx,
  vec3 worldPos,
  vec3 worldN,
  vec3 dpdxPos,
  vec3 dpdyPos,
  float scale,
  float slopeTriplanar,
  out vec3 outAlbedo,
  out vec3 outNormal,
  out vec4 outOrmh
) {
  vec2 uv = worldPos.xz * scale;
  vec2 dpdx = clamp(dpdxPos.xz * scale, vec2(-0.18), vec2(0.18));
  vec2 dpdy = clamp(dpdyPos.xz * scale, vec2(-0.18), vec2(0.18));

  vec3 hexAlb = sampleArrayHexAntiTile(uSurfaceAlbedo, uv, layerIdx, dpdx, dpdy).rgb;
  vec3 hexNrmMap = sampleArrayHexAntiTile(uSurfaceNormal, uv, layerIdx, dpdx, dpdy).xyz;
  vec4 hexOrmh = sampleArrayHexAntiTile(uSurfaceOrmh, uv, layerIdx, dpdx, dpdy);
  vec3 hexNrm = pbrPerturbWorldNormal(worldN, hexNrmMap, 1.0);

  if (slopeTriplanar > 0.01) {
    vec3 triAlb;
    vec3 triNrm;
    vec4 triOrmh;
    sampleArrayTriplanar(
      uSurfaceAlbedo,
      uSurfaceNormal,
      uSurfaceOrmh,
      worldPos,
      worldN,
      dpdxPos,
      dpdyPos,
      scale,
      layerIdx,
      triAlb,
      triNrm,
      triOrmh
    );
    outAlbedo = mix(hexAlb, triAlb, slopeTriplanar);
    outNormal = normalize(mix(hexNrm, triNrm, slopeTriplanar));
    outOrmh = mix(hexOrmh, triOrmh, slopeTriplanar);
  } else {
    outAlbedo = hexAlb;
    outNormal = hexNrm;
    outOrmh = hexOrmh;
  }
}

void main() {
  vec3 posDx = dFdx(vWorldPos);
  vec3 posDy = dFdy(vWorldPos);
  vec3 macroSample = texture(uMacroMap, vMacroUv).rgb;
  vec3 geomN = normalize(vWorldNormal);
  float slopeTriplanar = 1.0 - smoothstep(0.58, 0.84, abs(geomN.y));
  float tNoiseFine = pbrValueNoise(vWorldPos.xz * 0.24);
  float tNoiseCoarse = pbrValueNoise(vWorldPos.xz * 0.042);
  float tMicro = 0.90 + 0.20 * (tNoiseFine * 0.6 + tNoiseCoarse * 0.4);

  bool hasBaked = (vBaseAo > 0.05) || (vGroundClass > 0.5) || (vShoreDist > 0.05);
  float baseAo = hasBaked ? clamp(vBaseAo, 0.35, 1.0) : 1.0;

  vec3 macroCol = (uHasMacroMap > 0.5) ? macroSample : vec3(0.55, 0.52, 0.47);
  vec3 outAlb = vec3(0.0);
  vec3 outNrm = geomN;
  vec4 outOrmh = vec4(1.0, 0.92, 0.02, 0.5);
  float matFlag = ${M7R_MAT_FLAG_STANDARD.toFixed(2)};
  float porosity = 0.72;
  float grassFactor = 0.0;

  if (uDebugColorMode != 0) {
    float gClsDbg = clamp(floor(vGroundClass + 0.5), 0.0, 7.0);
    outAlb = mix(vec3(0.20, 0.24, 0.28), vec3(0.16, 0.68, 0.28), gClsDbg / 7.0);
    matFlag = ${M7R_MAT_FLAG_UNLIT.toFixed(2)};
  } else if (hasBaked) {
    int gCls = int(clamp(floor(vGroundClass + 0.5), 0.0, 7.0));
    float grassIdx = (gCls == 2) ? 2.0 : 1.0;
    float sandIdx = (gCls == 4) ? 4.0 : 3.0;
    float dirtIdx = (gCls == 6) ? 6.0 : 7.0;

    vec3 aBuilt, nBuilt, aGrass, nGrass, aSand, nSand, aPaved, nPaved, aDirt, nDirt;
    vec4 oBuilt, oGrass, oSand, oPaved, oDirt;
    sampleGroundLayer(0.0, vWorldPos, geomN, posDx, posDy, 0.085, slopeTriplanar, aBuilt, nBuilt, oBuilt);
    sampleGroundLayer(grassIdx, vWorldPos, geomN, posDx, posDy, 0.11, slopeTriplanar, aGrass, nGrass, oGrass);
    sampleGroundLayer(sandIdx, vWorldPos, geomN, posDx, posDy, 0.095, slopeTriplanar, aSand, nSand, oSand);
    sampleGroundLayer(5.0, vWorldPos, geomN, posDx, posDy, 0.14, slopeTriplanar, aPaved, nPaved, oPaved);
    sampleGroundLayer(dirtIdx, vWorldPos, geomN, posDx, posDy, 0.10, slopeTriplanar, aDirt, nDirt, oDirt);

    float wGrass = clamp(vGroundBlend.x, 0.0, 1.0);
    float wSand = clamp(vGroundBlend.y, 0.0, 1.0);
    float wPaved = clamp(vGroundBlend.z, 0.0, 1.0);
    float wDirt = clamp(vGroundBlend.w, 0.0, 1.0);
    float wSum = wGrass + wSand + wPaved + wDirt;
    float wBuilt = max(0.0, 1.0 - wSum);
    float invTotal = 1.0 / max(1.0, wBuilt + wSum);

    outAlb = (aBuilt * wBuilt + aGrass * wGrass + aSand * wSand + aPaved * wPaved + aDirt * wDirt) * invTotal;
    outNrm = normalize((nBuilt * wBuilt + nGrass * wGrass + nSand * wSand + nPaved * wPaved + nDirt * wDirt) * invTotal);
    outOrmh = (oBuilt * wBuilt + oGrass * wGrass + oSand * wSand + oPaved * wPaved + oDirt * wDirt) * invTotal;

    if (gCls == 1 || gCls == 2) {
      outAlb = mix(outAlb, aGrass, 0.55);
      outNrm = normalize(mix(outNrm, nGrass, 0.55));
      outOrmh = mix(outOrmh, oGrass, 0.55);
      grassFactor = max(wGrass, 0.85);
    } else {
      grassFactor = wGrass;
    }

    // Wet-sand tide darkening along coastline (_SHORE_DIST < 14 m)
    float wetShore = (1.0 - smoothstep(0.0, 14.0, vShoreDist)) * smoothstep(2.8, 0.4, vWorldPos.y);
    if (gCls == 4) {
      wetShore = max(wetShore, 0.72);
    }
    if (wetShore > 0.01) {
      vec3 aWetSand, nWetSand;
      vec4 oWetSand;
      sampleGroundLayer(4.0, vWorldPos, geomN, posDx, posDy, 0.095, slopeTriplanar, aWetSand, nWetSand, oWetSand);
      outAlb = mix(outAlb, aWetSand * 0.78, wetShore * 0.85);
      outNrm = normalize(mix(outNrm, nWetSand, wetShore * 0.75));
      outOrmh = mix(outOrmh, oWetSand, wetShore * 0.85);
    }

    if (uHasMacroMap > 0.5) {
      float macroInfluence = mix(0.24, 0.04, grassFactor);
      outAlb = mix(outAlb, macroCol, macroInfluence);
    }

    // Slight monsoon green richness on maidans/parks
    outAlb = mix(outAlb, outAlb * vec3(0.86, 1.06, 0.82), grassFactor * 0.35);
    porosity = mix(0.75, 0.52, grassFactor);
  } else {
    sampleGroundLayer(0.0, vWorldPos, geomN, posDx, posDy, 0.085, slopeTriplanar, outAlb, outNrm, outOrmh);
    if (uHasMacroMap > 0.5) {
      outAlb = mix(outAlb, macroCol, 0.52);
    }
  }

  outAlb *= tMicro;
  float roughness = clamp(outOrmh.g, 0.04, 1.0);
  float metalness = clamp(outOrmh.b, 0.0, 1.0);
  float microAo = clamp(outOrmh.r, 0.2, 1.0);

  if (uDebugColorMode == 0) {
    applyWetnessAndPuddles(vWorldPos.xz, uWetness, geomN.y, porosity, outAlb, outNrm, roughness, matFlag);
  }

  vec2 velocity = pbrComputeVelocity(vCurrClip, vPrevClip, uJitterOffset);
  gAlbedoAo = vec4(max(outAlb, vec3(0.0)), clamp(baseAo * microAo, 0.0, 1.0));
  gNormalRoughMetal = vec4(octEncode(outNrm), clamp(roughness, 0.04, 1.0), metalness);
  gEmissiveFlags = vec4(0.0, 0.0, 0.0, matFlag);
  gVelocity = vec4(velocity, 0.0, 1.0);
}
`;

const FORWARD_GROUND_VERT_PREAMBLE = /* glsl */ `
attribute float _GROUND_CLASS;
attribute vec4 _GROUND_BLEND;
attribute float _SHORE_DIST;
attribute float _BASE_AO;

varying vec3 vPbrGroundWorldPos;
varying vec3 vPbrGroundWorldN;
varying float vPbrGroundClass;
varying vec4 vPbrGroundBlend;
varying float vPbrShoreDist;
varying float vPbrBaseAo;
`;

const FORWARD_GROUND_VERT_BODY = /* glsl */ `
vec4 pbrGWp = modelMatrix * vec4(transformed, 1.0);
vPbrGroundWorldPos = pbrGWp.xyz;
vPbrGroundWorldN = normalize(mat3(modelMatrix) * objectNormal);
vPbrGroundClass = _GROUND_CLASS;
vPbrGroundBlend = _GROUND_BLEND;
vPbrShoreDist = _SHORE_DIST;
vPbrBaseAo = _BASE_AO;
`;

const FORWARD_GROUND_FRAG_PREAMBLE = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uSurfaceAlbedo;
uniform sampler2DArray uSurfaceNormal;
uniform sampler2DArray uSurfaceOrmh;
uniform float uHasMacroMap;
uniform float uWetness;

varying vec3 vPbrGroundWorldPos;
varying vec3 vPbrGroundWorldN;
varying float vPbrGroundClass;
varying vec4 vPbrGroundBlend;
varying float vPbrShoreDist;
varying float vPbrBaseAo;

${PBR_COMMON_GLSL}
`;

const FORWARD_GROUND_FRAG_COLOR = /* glsl */ `
float pGNoiseFine = pbrValueNoise(vPbrGroundWorldPos.xz * 0.24);
float pGNoiseCoarse = pbrValueNoise(vPbrGroundWorldPos.xz * 0.042);
float pGMicro = 0.90 + 0.20 * (pGNoiseFine * 0.6 + pGNoiseCoarse * 0.4);
bool pGHasBaked = (vPbrBaseAo > 0.05) || (vPbrGroundClass > 0.5) || (vPbrShoreDist > 0.05);
float pGBaseAo = pGHasBaked ? clamp(vPbrBaseAo, 0.35, 1.0) : 1.0;
vec3 pGMacro = diffuseColor.rgb;
float pGWetShore = 0.0;
float pGGrassFactor = 0.0;
float pGRoughOut = 0.92;

vec2 pGUv = vPbrGroundWorldPos.xz * 0.095;
vec2 pGDx = clamp(dFdx(pGUv), vec2(-0.18), vec2(0.18));
vec2 pGDy = clamp(dFdy(pGUv), vec2(-0.18), vec2(0.18));

if (pGHasBaked) {
  int gCls = int(clamp(floor(vPbrGroundClass + 0.5), 0.0, 7.0));
  vec3 aBuilt = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, 0.0, pGDx, pGDy).rgb;
  vec3 aGrass = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, (gCls == 2) ? 2.0 : 1.0, pGDx, pGDy).rgb;
  vec3 aSand = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, (gCls == 4) ? 4.0 : 3.0, pGDx, pGDy).rgb;
  vec3 aPaved = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, 5.0, pGDx, pGDy).rgb;
  vec3 aDirt = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, (gCls == 6) ? 6.0 : 7.0, pGDx, pGDy).rgb;

  float wG = clamp(vPbrGroundBlend.x, 0.0, 1.0);
  float wS = clamp(vPbrGroundBlend.y, 0.0, 1.0);
  float wP = clamp(vPbrGroundBlend.z, 0.0, 1.0);
  float wD = clamp(vPbrGroundBlend.w, 0.0, 1.0);
  float wSum = wG + wS + wP + wD;
  float wB = max(0.0, 1.0 - wSum);
  float invW = 1.0 / max(1.0, wB + wSum);

  vec3 gCol = (aBuilt * wB + aGrass * wG + aSand * wS + aPaved * wP + aDirt * wD) * invW;
  if (gCls == 1 || gCls == 2) {
    gCol = mix(gCol, aGrass, 0.55);
    pGGrassFactor = max(wG, 0.85);
  } else {
    pGGrassFactor = wG;
  }

  pGWetShore = (1.0 - smoothstep(0.0, 14.0, vPbrShoreDist)) * smoothstep(2.8, 0.4, vPbrGroundWorldPos.y);
  if (gCls == 4) pGWetShore = max(pGWetShore, 0.72);
  vec3 aWet = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, 4.0, pGDx, pGDy).rgb;
  gCol = mix(gCol, aWet * 0.78, pGWetShore * 0.85);

  if (uHasMacroMap > 0.5) {
    gCol = mix(gCol, pGMacro, mix(0.24, 0.04, pGGrassFactor));
  }
  diffuseColor.rgb = gCol;
  pGRoughOut = mix(0.92, 0.84, pGGrassFactor);
} else {
  vec3 uBase = sampleArrayHexAntiTile(uSurfaceAlbedo, pGUv, 0.0, pGDx, pGDy).rgb;
  diffuseColor.rgb = (uHasMacroMap > 0.5) ? mix(uBase, pGMacro, 0.52) : uBase;
}

vec3 pGDummyN = normalize(vPbrGroundWorldN);
float pGDummyFlag = 0.0;
applyWetnessAndPuddles(
  vPbrGroundWorldPos.xz,
  uWetness,
  pGDummyN.y,
  mix(0.75, 0.52, pGGrassFactor),
  diffuseColor.rgb,
  pGDummyN,
  pGRoughOut,
  pGDummyFlag
);
diffuseColor.rgb *= pGMicro * pGBaseAo;
`;

/**
 * Create a deferred GLSL3 MRT terrain material backed by the surface `DataArrayTexture` bank.
 */
export function createPbrGroundDeferredMaterial(
  macroTexture: THREE.Texture | null,
  surfaceBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.ShaderMaterial {
  if (macroTexture) {
    macroTexture.colorSpace = THREE.SRGBColorSpace;
    macroTexture.wrapS = THREE.ClampToEdgeWrapping;
    macroTexture.wrapT = THREE.ClampToEdgeWrapping;
  }
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: PBR_GROUND_DEFERRED_VERT,
    fragmentShader: PBR_GROUND_DEFERRED_FRAG,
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
      uMacroMap: { value: macroTexture ?? SHARED_FALLBACK_MACRO },
      uHasMacroMap: { value: macroTexture ? 1.0 : 0.0 },
    },
  });
  mat.name = macroTexture ? 'm7r-pbr-ground-deferred-mapped' : 'm7r-pbr-ground-deferred-plain';
  mat.userData.m7rPass = M7R_PASS_GBUFFER;
  mat.userData.m7rGbuffer = true;
  return mat;
}

/**
 * Create a forward Low-tier PBR terrain material reading the same surface `DataArrayTexture` bank.
 */
export function createPbrGroundForwardMaterial(
  macroTexture: THREE.Texture | null,
  surfaceBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.MeshStandardMaterial {
  if (macroTexture) {
    macroTexture.colorSpace = THREE.SRGBColorSpace;
    macroTexture.wrapS = THREE.ClampToEdgeWrapping;
    macroTexture.wrapT = THREE.ClampToEdgeWrapping;
  }
  const hasMacro = macroTexture !== null;
  const mat = new THREE.MeshStandardMaterial({
    color: hasMacro ? 0xffffff : 0xc4beb0,
    map: macroTexture,
    roughness: 0.94,
    metalness: 0.02,
  });
  mat.name = hasMacro ? 'm7r-pbr-ground-forward-mapped' : 'm7r-pbr-ground-forward-plain';
  mat.userData.m7rPass = M7R_PASS_GBUFFER;
  mat.userData.m7rGbuffer = false;
  const cacheKey = hasMacro ? 'm7r-pbr-ground-fwd-mapped' : 'm7r-pbr-ground-fwd-plain';
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSurfaceAlbedo = { value: surfaceBank.albedoArray };
    shader.uniforms.uSurfaceNormal = { value: surfaceBank.normalArray };
    shader.uniforms.uSurfaceOrmh = { value: surfaceBank.ormhArray };
    shader.uniforms.uHasMacroMap = { value: hasMacro ? 1.0 : 0.0 };
    shader.uniforms.uWetness = shared.uWetness;
    shader.vertexShader =
      FORWARD_GROUND_VERT_PREAMBLE +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${FORWARD_GROUND_VERT_BODY}`,
      );
    shader.fragmentShader =
      FORWARD_GROUND_FRAG_PREAMBLE +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\n${FORWARD_GROUND_FRAG_COLOR}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\nroughnessFactor = clamp(pGRoughOut, 0.04, 1.0);`,
        );
  };
  return mat;
}

/**
 * Dual-mode terrain material constructor (`deferred` MRT or `forward` Low fallback).
 */
export function createPbrGroundMaterial(
  mode: PbrRendererMode,
  macroTexture: THREE.Texture | null,
  surfaceBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.Material {
  return mode === 'deferred'
    ? createPbrGroundDeferredMaterial(macroTexture, surfaceBank, shared)
    : createPbrGroundForwardMaterial(macroTexture, surfaceBank, shared);
}
