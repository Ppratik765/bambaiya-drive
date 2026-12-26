import * as THREE from 'three';
import type { BuildingMaterialGroup } from '../../core/worldInterfaces.ts';
import { PBR_COMMON_GLSL, PBR_MRT_OUTPUTS_GLSL } from './pbrCommon.glsl.ts';
import {
  FACADE_LAYER_INDEX,
  M7R_MAT_FLAG_GLASS,
  M7R_MAT_FLAG_STANDARD,
  M7R_MAT_FLAG_UNLIT,
  M7R_PASS_GBUFFER,
  type PbrRendererMode,
  type PbrSharedUniforms,
  type TextureArrayBank,
} from './pbrTypes.ts';

const BUILDING_HELPER_GLSL = /* glsl */ `
vec3 pbrBldgArchetypeTint(int archId, float seed) {
  vec3 res = mix(vec3(0.82, 0.84, 0.86), vec3(0.95, 0.89, 0.80), seed);
  if (archId == 0) {
    if (seed < 0.22) res = vec3(0.96, 0.90, 0.77);
    else if (seed < 0.42) res = vec3(0.81, 0.90, 0.84);
    else if (seed < 0.62) res = vec3(0.95, 0.80, 0.71);
    else if (seed < 0.82) res = vec3(0.79, 0.87, 0.92);
    else res = vec3(0.91, 0.80, 0.82);
  } else if (archId == 1) {
    res = mix(vec3(0.82, 0.79, 0.76), vec3(1.00, 0.94, 0.84), seed);
  } else if (archId == 2) {
    if (seed < 0.22) res = vec3(0.91, 0.72, 0.39);
    else if (seed < 0.42) res = vec3(0.54, 0.79, 0.78);
    else if (seed < 0.62) res = vec3(0.67, 0.80, 0.66);
    else if (seed < 0.82) res = vec3(0.86, 0.66, 0.68);
    else res = vec3(0.85, 0.60, 0.46);
  } else if (archId == 3) {
    if (seed < 0.28) res = vec3(0.90, 0.88, 0.83);
    else if (seed < 0.56) res = vec3(0.82, 0.85, 0.88);
    else if (seed < 0.80) res = vec3(0.93, 0.84, 0.74);
    else res = vec3(0.80, 0.86, 0.82);
  } else if (archId == 4) {
    if (seed < 0.28) res = vec3(0.68, 0.92, 0.98);
    else if (seed < 0.56) res = vec3(0.72, 0.84, 1.00);
    else if (seed < 0.80) res = vec3(0.88, 0.84, 0.78);
    else res = vec3(0.78, 0.94, 0.88);
  } else if (archId == 5) {
    if (seed < 0.34) res = vec3(0.88, 0.76, 0.64);
    else if (seed < 0.67) res = vec3(0.66, 0.80, 0.84);
    else res = vec3(0.86, 0.70, 0.66);
  } else if (archId == 6) {
    res = mix(vec3(0.86, 0.86, 0.88), vec3(0.96, 0.82, 0.74), seed);
  } else if (archId == 7) {
    res = mix(vec3(0.94, 0.89, 0.80), vec3(1.00, 0.96, 0.88), seed);
  } else if (archId == 8) {
    res = mix(vec3(0.96, 0.94, 0.90), vec3(0.99, 0.97, 0.93), seed);
  }
  vec3 lin = pbrSrgbToLinear(res);
  return lin;
}

vec3 pbrBldgAwningColor(float seed) {
  float s = fract(seed * 7.31);
  vec3 res = vec3(0.18, 0.44, 0.28);
  if (s < 0.20) res = vec3(0.76, 0.26, 0.22);
  else if (s < 0.40) res = vec3(0.14, 0.46, 0.48);
  else if (s < 0.60) res = vec3(0.18, 0.36, 0.64);
  else if (s < 0.80) res = vec3(0.82, 0.48, 0.14);
  vec3 lin = pbrSrgbToLinear(res);
  return lin;
}

vec3 pbrBldgDebugArchetypeColor(int archId) {
  vec3 res = vec3(0.58, 0.64, 0.72);
  if (archId == 0) res = vec3(0.96, 0.62, 0.04);
  else if (archId == 1) res = vec3(0.55, 0.36, 0.96);
  else if (archId == 2) res = vec3(0.93, 0.28, 0.60);
  else if (archId == 3) res = vec3(0.02, 0.71, 0.83);
  else if (archId == 4) res = vec3(0.23, 0.51, 0.96);
  else if (archId == 5) res = vec3(0.94, 0.27, 0.27);
  else if (archId == 6) res = vec3(0.47, 0.44, 0.42);
  else if (archId == 7) res = vec3(0.92, 0.70, 0.03);
  else if (archId == 8) res = vec3(0.06, 0.73, 0.51);
  vec3 lin = pbrSrgbToLinear(res);
  return lin;
}

vec3 pbrBldgDebugHeightSourceColor(int srcId) {
  vec3 res = vec3(0.98, 0.45, 0.09);
  if (srcId == 0) res = vec3(0.13, 0.77, 0.37);
  else if (srcId == 1) res = vec3(0.23, 0.51, 0.96);
  else if (srcId == 2) res = vec3(0.92, 0.70, 0.03);
  vec3 lin = pbrSrgbToLinear(res);
  return lin;
}

vec3 pbrBldgRoofTint(int roofId, float seed) {
  vec3 res = mix(vec3(0.76, 0.78, 0.80), vec3(0.92, 0.90, 0.88), seed);
  if (roofId == 1) res = mix(vec3(0.86, 0.56, 0.44), vec3(0.96, 0.66, 0.50), seed);
  else if (roofId == 2) res = mix(vec3(0.78, 0.54, 0.44), vec3(0.68, 0.62, 0.56), seed);
  else if (roofId == 3) res = mix(vec3(0.11, 0.33, 0.82), vec3(0.17, 0.42, 0.91), seed);
  else if (roofId == 4) res = mix(vec3(0.78, 0.82, 0.86), vec3(0.82, 0.68, 0.58), seed);
  else if (roofId == 5) res = mix(vec3(0.72, 0.82, 0.74), vec3(0.90, 0.86, 0.78), seed);
  vec3 lin = pbrSrgbToLinear(res);
  return lin;
}

float pbrBldgFloorHeight(int archId) {
  float res = 3.2;
  if (archId == 0) res = 3.4;
  else if (archId == 1) res = 4.2;
  else if (archId == 2) res = 3.0;
  else if (archId == 3) res = 3.2;
  else if (archId == 4) res = 3.5;
  else if (archId == 5) res = 2.7;
  else if (archId == 6) res = 4.2;
  else if (archId == 7) res = 4.4;
  else if (archId == 8) res = 4.5;
  return res;
}

float pbrBldgBayWidthM(int archId) {
  float res = 6.6;
  if (archId == 4) res = 6.4;
  else if (archId == 5) res = 4.8;
  else if (archId == 2) res = 5.8;
  else if (archId == 1 || archId == 7) res = 8.4;
  else if (archId == 6) res = 8.0;
  else if (archId == 8) res = 7.6;
  return res;
}
`;

export const PBR_BUILDING_DEFERRED_VERT = /* glsl */ `
in float _ARCHETYPE_ID;
in float _ROOF_ID;
in float _BUILDING_HEIGHT;
in float _BUILDING_SEED;
in float _HEIGHT_SOURCE;
in float _STOREY_COUNT;
in float _GROUND_FLOOR;
in float _FACADE_WIDTH;
in float _BASE_AO;

uniform mat4 uPrevViewProj;

out float vArchetypeId;
out float vRoofId;
out float vBuildingHeight;
out float vBuildingSeed;
out float vHeightSource;
out float vStoreyCount;
out float vGroundFloorFlag;
out float vFacadeWidth;
out float vBaseAoAttr;
out vec3 vLocalPos;
out vec3 vWorldPos;
out vec3 vLocalNormal;
out vec3 vWorldNormal;
out vec2 vWallUv;
out vec4 vCurrClip;
out vec4 vPrevClip;

void main() {
  vArchetypeId = _ARCHETYPE_ID;
  vRoofId = _ROOF_ID;
  vBuildingHeight = _BUILDING_HEIGHT;
  vBuildingSeed = _BUILDING_SEED;
  vHeightSource = _HEIGHT_SOURCE;
  vStoreyCount = _STOREY_COUNT;
  vGroundFloorFlag = _GROUND_FLOOR;
  vFacadeWidth = _FACADE_WIDTH;
  vBaseAoAttr = _BASE_AO;
  vLocalPos = position;
  vLocalNormal = normalize(normal);
  vWallUv = uv;

  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);

  vPrevClip = uPrevViewProj * worldPos;
  vCurrClip = projectionMatrix * viewMatrix * worldPos;
  gl_Position = vCurrClip;
}
`;

export function buildPbrBuildingDeferredFrag(group: BuildingMaterialGroup): string {
  const modeConst = group === 'facade' ? 0 : group === 'roof' ? 1 : 2;
  const shopStd = FACADE_LAYER_INDEX.shopfront_std.toFixed(1);
  const shopDeco = FACADE_LAYER_INDEX.shopfront_deco.toFixed(1);
  const parapetIdx = FACADE_LAYER_INDEX.deco_parapet.toFixed(1);
  const flatRoofIdx = FACADE_LAYER_INDEX.flat_roof.toFixed(1);
  const tileRoofIdx = FACADE_LAYER_INDEX.mangalore_tile.toFixed(1);
  const corrRoofIdx = FACADE_LAYER_INDEX.corrugated_roof.toFixed(1);

  return /* glsl */ `
precision highp float;
precision highp sampler2DArray;

#define M7R_BLDG_GROUP ${modeConst}

${PBR_MRT_OUTPUTS_GLSL}

uniform sampler2DArray uFacadeAlbedo;
uniform sampler2DArray uFacadeNormal;
uniform sampler2DArray uFacadeOrmh;
uniform sampler2DArray uFacadeMask;
uniform float uTimeSec;
uniform float uNightFactor;
uniform float uWetness;
uniform vec2 uJitterOffset;
uniform int uDebugColorMode;

in float vArchetypeId;
in float vRoofId;
in float vBuildingHeight;
in float vBuildingSeed;
in float vHeightSource;
in float vStoreyCount;
in float vGroundFloorFlag;
in float vFacadeWidth;
in float vBaseAoAttr;
in vec3 vLocalPos;
in vec3 vWorldPos;
in vec3 vLocalNormal;
in vec3 vWorldNormal;
in vec2 vWallUv;
in vec4 vCurrClip;
in vec4 vPrevClip;

${PBR_COMMON_GLSL}
${BUILDING_HELPER_GLSL}

void main() {
  vec2 localPosXzDx = dFdx(vLocalPos.xz);
  vec2 localPosXzDy = dFdy(vLocalPos.xz);
  vec2 wallUvDx = dFdx(vWallUv);
  vec2 wallUvDy = dFdy(vWallUv);
  vec3 localPosDx = dFdx(vLocalPos);
  vec3 localPosDy = dFdy(vLocalPos);
  float uniformUvFw = length(abs(wallUvDx) + abs(wallUvDy));
  float uniformPosFw = length(abs(localPosDx) + abs(localPosDy));

  int archId = int(clamp(floor(vArchetypeId + 0.5), 0.0, 9.0));
  int roofId = int(clamp(floor(vRoofId + 0.5), 0.0, 5.0));
  int srcId = int(clamp(floor(vHeightSource + 0.5), 0.0, 3.0));

  vec3 localN = normalize(vLocalNormal);
  vec3 worldN = normalize(vWorldNormal);
  bool isRoofFace = (M7R_BLDG_GROUP == 1) || (M7R_BLDG_GROUP == 2 && localN.y >= 0.65);

  float viewDist = length(cameraPosition - vWorldPos);
  float detailFade = 1.0 - smoothstep(320.0, 720.0, viewDist);
  float safeHeight = max(vBuildingHeight, 3.0);

  vec3 albedo = vec3(0.5);
  vec3 emissive = vec3(0.0);
  float roughness = 0.84;
  float metalness = 0.05;
  float ao = 1.0;
  float matFlag = ${M7R_MAT_FLAG_STANDARD.toFixed(2)};

  if (uDebugColorMode == 1) {
    albedo = pbrBldgDebugArchetypeColor(archId);
    roughness = 0.9;
    metalness = 0.0;
    matFlag = ${M7R_MAT_FLAG_UNLIT.toFixed(2)};
  } else if (uDebugColorMode == 2) {
    albedo = pbrBldgDebugHeightSourceColor(srcId);
    roughness = 0.9;
    metalness = 0.0;
    matFlag = ${M7R_MAT_FLAG_UNLIT.toFixed(2)};
  } else if (isRoofFace) {
    vec2 roofUv = vLocalPos.xz * 0.095;
    float roofLayer = ${flatRoofIdx};
    if (roofId == 1 || roofId == 2) roofLayer = ${tileRoofIdx};
    else if (roofId == 4) roofLayer = ${corrRoofIdx};

    vec2 rDx = clamp(localPosXzDx * 0.095, vec2(-0.18), vec2(0.18));
    vec2 rDy = clamp(localPosXzDy * 0.095, vec2(-0.18), vec2(0.18));
    vec3 rTex = textureGrad(uFacadeAlbedo, vec3(roofUv, roofLayer), rDx, rDy).rgb;
    vec3 rNrmMap = textureGrad(uFacadeNormal, vec3(roofUv, roofLayer), rDx, rDy).xyz;
    vec4 rOrmh = textureGrad(uFacadeOrmh, vec3(roofUv, roofLayer), rDx, rDy);

    vec3 roofTint = pbrBldgRoofTint(roofId, vBuildingSeed);
    albedo = rTex * roofTint;
    worldN = pbrPerturbWorldNormal(worldN, rNrmMap, 0.85);
    ao = clamp(rOrmh.r, 0.3, 1.0);
    roughness = clamp(rOrmh.g, 0.12, 1.0);
    metalness = clamp(rOrmh.b, 0.0, 1.0);

    if (roofId == 3) {
      float fold = sin(vLocalPos.x * 2.2 + vLocalPos.z * 1.7) * 0.5 + 0.5;
      albedo = roofTint * (0.78 + 0.34 * fold);
      roughness = 0.34;
      metalness = 0.04;
    } else if (roofId == 5) {
      float rib = abs(sin(atan(vLocalPos.z, vLocalPos.x) * 8.0)) * 0.08;
      albedo = roofTint * (0.94 + rib);
      roughness = 0.56;
    }

    applyWetnessAndPuddles(vWorldPos.xz, uWetness, worldN.y, 0.65, albedo, worldN, roughness, matFlag);
    emissive = albedo * vec3(0.28, 0.36, 0.54) * (0.06 * uNightFactor);
  } else {
    float defaultFloorH = pbrBldgFloorHeight(archId);
    float bayW = pbrBldgBayWidthM(archId);

    float wallUWorld = dot(vLocalPos.xz, vec2(-localN.z, localN.x));
    float uvScale = uniformUvFw / max(uniformPosFw, 1e-5);
    bool hasMetricUv = (uvScale > 0.35);
    float wallU = hasMetricUv ? vWallUv.x : wallUWorld;
    float hAboveBase = hasMetricUv ? max(vWallUv.y, 0.0) : max(vLocalPos.y, 0.0);

    float effStoreys = (vStoreyCount > 0.5)
      ? vStoreyCount
      : max(1.0, floor(safeHeight / defaultFloorH + 0.5));
    float floorH = clamp(safeHeight / effStoreys, 2.5, 5.2);

    float aoFallback = mix(0.48, 1.0, smoothstep(0.0, 4.2, hAboveBase));
    float baseAo = (vBaseAoAttr > 0.01) ? clamp(vBaseAoAttr, 0.45, 1.0) : aoFallback;

    bool eligibleShop =
      (archId == 0 || archId == 1 || archId == 2 || archId == 3 || archId == 5 || archId == 9);
    bool isGroundBand = eligibleShop && (safeHeight >= 5.5) && (
      (vGroundFloorFlag > 0.72 && hAboveBase <= 4.6) ||
      (hasMetricUv && hAboveBase <= 4.0)
    );
    bool isDecoParapet = (archId == 0) && !isGroundBand && (hAboveBase >= safeHeight - floorH);

    float segWidth = (vFacadeWidth > 0.25) ? vFacadeWidth : 0.0;
    float rawCellU = (segWidth > 2.4)
      ? (wallU / segWidth) * max(1.0, floor(segWidth / bayW + 0.5))
      : (wallU / bayW);
    float rawCellV = isGroundBand ? clamp(hAboveBase / 4.0, 0.0, 1.0) : (hAboveBase / floorH);
    float localCellV = isGroundBand ? rawCellV : fract(rawCellV);

    float layerIdx = float(archId);
    if (isGroundBand) {
      layerIdx = (archId == 0 || archId == 1) ? ${shopDeco} : ${shopStd};
    } else if (isDecoParapet) {
      layerIdx = ${parapetIdx};
    }

    vec2 fDx = clamp(vec2(wallUvDx.x / bayW, wallUvDy.y / floorH), vec2(-0.12), vec2(0.12));
    vec2 fDy = clamp(vec2(wallUvDy.x / bayW, wallUvDx.y / floorH), vec2(-0.12), vec2(0.12));
    if (!hasMetricUv) {
      vec2 tDir = vec2(-localN.z, localN.x);
      fDx = clamp(vec2(dot(localPosXzDx, tDir) / bayW, localPosDx.y / floorH), vec2(-0.12), vec2(0.12));
      fDy = clamp(vec2(dot(localPosXzDy, tDir) / bayW, localPosDy.y / floorH), vec2(-0.12), vec2(0.12));
    }
    vec2 sampleUv = vec2(fract(rawCellU), clamp(localCellV, 0.004, 0.996));

    vec3 texAlb = textureGrad(uFacadeAlbedo, vec3(sampleUv, layerIdx), fDx, fDy).rgb;
    vec3 texNrmMap = textureGrad(uFacadeNormal, vec3(sampleUv, layerIdx), fDx, fDy).xyz;
    vec4 texOrmh = textureGrad(uFacadeOrmh, vec3(sampleUv, layerIdx), fDx, fDy);
    vec4 texMask = textureGrad(uFacadeMask, vec3(sampleUv, layerIdx), fDx, fDy);

    vec3 archTint = pbrBldgArchetypeTint(archId, vBuildingSeed);
    albedo = texAlb * mix(archTint, vec3(1.0), 0.16);

    if (isGroundBand && archId != 0 && archId != 1 && localCellV >= 0.60 && localCellV <= 0.74) {
      albedo = texAlb * pbrBldgAwningColor(vBuildingSeed);
    }

    // Art Deco corner softening shadow
    if (archId == 0 && segWidth > 3.0) {
      float edgeDistM = min(mod(abs(wallU), segWidth), segWidth - mod(abs(wallU), segWidth));
      albedo *= mix(0.86, 1.04, smoothstep(0.0, 1.15, edgeDistM));
    }

    // Monsoon vertical streak weathering
    float weatherSeed = fract(vBuildingSeed * 13.7 + 0.21);
    float stainWeight = (archId == 2 || archId == 5) ? 0.50 : ((archId == 3 || archId == 6) ? 0.34 : 0.16);
    stainWeight *= mix(0.55, 1.35, weatherSeed) * (0.65 + 0.55 * uWetness);
    float hRatio = clamp(hAboveBase / safeHeight, 0.0, 1.0);
    float streakNoise = pbrFbm2(vec2(wallU * 0.45 + vBuildingSeed * 11.0, hRatio * 2.2));
    float stainMask = (smoothstep(0.65, 1.0, hRatio) * 0.72 + smoothstep(0.24, 0.0, hRatio) * 0.85 + 0.15) * streakNoise;
    albedo *= mix(1.0, 0.58, clamp(stainWeight * stainMask, 0.0, 0.60));

    float crispWinMask = smoothstep(0.55, 0.88, texMask.r);
    float windowMask = crispWinMask * detailFade;
    float glassFactor = (archId == 4) ? mix(0.55, 1.0, crispWinMask) : windowMask;

    worldN = pbrPerturbWorldNormal(worldN, texNrmMap, 0.9);
    ao = clamp(baseAo * texOrmh.r, 0.25, 1.0);
    roughness = mix(texOrmh.g, 0.08, glassFactor);
    roughness = mix(roughness, max(roughness * 0.48, 0.06), uWetness);
    metalness = mix(archId == 4 ? 0.42 : texOrmh.b, 0.32, glassFactor);

    if (glassFactor > 0.25) {
      matFlag = ${M7R_MAT_FLAG_GLASS.toFixed(2)};
    }

    // Wet wall darkening (glass darkens less than porous plaster/stone)
    albedo *= mix(1.0, mix(0.72, 0.90, glassFactor), uWetness);

    // Night HDR window emissives (warm incandescent, warm CFL, cool LED)
    float panesPerCell = (archId == 4) ? 4.0 : 2.0;
    float paneCol = floor(rawCellU * panesPerCell);
    float floorIdx = isGroundBand ? -1.0 : floor(rawCellV);
    float roomRand = pbrHash12(vec2(
      paneCol * 1.37 + vBuildingSeed * 41.0,
      floorIdx * 2.19 + vBuildingSeed * 67.0
    ));
    float litChance = 0.28;
    if (archId == 4) litChance = 0.26;
    else if (archId == 0) litChance = 0.34;
    else if (archId == 3) litChance = 0.32;
    else if (archId == 6) litChance = 0.16;
    if (isGroundBand) litChance = 0.72;

    float windowLit = step(1.0 - litChance, roomRand) * step(0.15, crispWinMask);
    float roomIntensity = mix(0.55, 1.45, fract(roomRand * 17.3));

    vec3 warmIncand = vec3(1.00, 0.54, 0.16);
    vec3 warmCfl = vec3(0.98, 0.76, 0.42);
    vec3 coolLed = vec3(0.56, 0.78, 1.00);
    float tempRoll = fract(roomRand * 31.7 + paneCol * 0.37);
    vec3 emitCol = warmIncand;
    if (archId == 4) {
      emitCol = mix(warmCfl, coolLed, smoothstep(0.25, 0.72, tempRoll));
    } else if (archId == 8 || archId == 7 || archId == 1) {
      emitCol = mix(warmIncand, warmCfl, tempRoll * 0.55);
    } else {
      emitCol = (tempRoll < 0.52) ? warmIncand : ((tempRoll < 0.80) ? warmCfl : coolLed);
    }

    emissive += emitCol * roomIntensity * windowMask * windowLit * uNightFactor * 1.35;

    // Heritage & Art Deco uplight so dark skylines hold clean architectural silhouettes
    float uplight = 0.065;
    if (archId == 7 || archId == 1 || archId == 8) {
      uplight = 0.20 * (1.0 - smoothstep(0.0, 0.78, hRatio)) + 0.07;
    } else if (archId == 0) {
      uplight = 0.11 + 0.06 * smoothstep(0.75, 1.0, hRatio);
    }
    vec3 upliftCol = (archId == 1 || archId == 7 || archId == 8)
      ? vec3(0.95, 0.74, 0.46)
      : vec3(0.46, 0.56, 0.78);
    emissive += albedo * upliftCol * (uplight * uNightFactor);

    // Blinking red aviation warning beacon on high-rises (> 60 m)
    if (vBuildingHeight > 60.0 && hAboveBase > safeHeight - 2.6) {
      float edgeMod = abs(fract(wallU * 0.08) - 0.5);
      float dotSpot = (1.0 - smoothstep(0.03, 0.09, edgeMod)) * smoothstep(safeHeight - 2.6, safeHeight - 0.8, hAboveBase);
      float blink = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(uTimeSec * 2.8 + vBuildingSeed * 12.56));
      emissive += vec3(1.0, 0.12, 0.06) * (dotSpot * blink * mix(0.25, 1.0, uNightFactor) * 3.2);
    }
  }

  vec2 velocity = pbrComputeVelocity(vCurrClip, vPrevClip, uJitterOffset);
  gAlbedoAo = vec4(max(albedo, vec3(0.0)), ao);
  gNormalRoughMetal = vec4(octEncode(worldN), clamp(roughness, 0.04, 1.0), clamp(metalness, 0.0, 1.0));
  gEmissiveFlags = vec4(emissive, matFlag);
  gVelocity = vec4(velocity, 0.0, 1.0);
}
`;
}

const FORWARD_BLDG_VERT_PREAMBLE = /* glsl */ `
attribute float _ARCHETYPE_ID;
attribute float _ROOF_ID;
attribute float _BUILDING_HEIGHT;
attribute float _BUILDING_SEED;
attribute float _HEIGHT_SOURCE;
attribute float _STOREY_COUNT;
attribute float _GROUND_FLOOR;
attribute float _FACADE_WIDTH;
attribute float _BASE_AO;

varying float vPbrArchId;
varying float vPbrRoofId;
varying float vPbrBldgH;
varying float vPbrBldgSeed;
varying float vPbrHeightSrc;
varying float vPbrStoreys;
varying float vPbrGroundFloor;
varying float vPbrFacadeW;
varying float vPbrBaseAo;
varying vec3 vPbrLocalPos;
varying vec3 vPbrLocalN;
varying vec2 vPbrWallUv;
`;

const FORWARD_BLDG_VERT_BODY = /* glsl */ `
vPbrArchId = _ARCHETYPE_ID;
vPbrRoofId = _ROOF_ID;
vPbrBldgH = _BUILDING_HEIGHT;
vPbrBldgSeed = _BUILDING_SEED;
vPbrHeightSrc = _HEIGHT_SOURCE;
vPbrStoreys = _STOREY_COUNT;
vPbrGroundFloor = _GROUND_FLOOR;
vPbrFacadeW = _FACADE_WIDTH;
vPbrBaseAo = _BASE_AO;
vPbrLocalPos = transformed;
vPbrLocalN = normalize(objectNormal);
vPbrWallUv = uv;
`;

function buildForwardBldgFragPreamble(group: BuildingMaterialGroup): string {
  const modeConst = group === 'facade' ? 0 : group === 'roof' ? 1 : 2;
  return /* glsl */ `
precision highp sampler2DArray;
#define M7R_FWD_BLDG_GROUP ${modeConst}
uniform sampler2DArray uFacadeAlbedo;
uniform sampler2DArray uFacadeOrmh;
uniform sampler2DArray uFacadeMask;
uniform float uTimeSec;
uniform float uNightFactor;
uniform float uWetness;
uniform int uDebugColorMode;

varying float vPbrArchId;
varying float vPbrRoofId;
varying float vPbrBldgH;
varying float vPbrBldgSeed;
varying float vPbrHeightSrc;
varying float vPbrStoreys;
varying float vPbrGroundFloor;
varying float vPbrFacadeW;
varying float vPbrBaseAo;
varying vec3 vPbrLocalPos;
varying vec3 vPbrLocalN;
varying vec2 vPbrWallUv;

${PBR_COMMON_GLSL}
${BUILDING_HELPER_GLSL}
`;
}

const FORWARD_BLDG_FRAG_COLOR = /* glsl */ `
vec2 pRoofDx = clamp(dFdx(vPbrLocalPos.xz) * 0.095, vec2(-0.18), vec2(0.18));
vec2 pRoofDy = clamp(dFdy(vPbrLocalPos.xz) * 0.095, vec2(-0.18), vec2(0.18));
vec2 pPosXzDx = dFdx(vPbrLocalPos.xz);
vec2 pPosXzDy = dFdy(vPbrLocalPos.xz);
float pPosYDx = dFdx(vPbrLocalPos.y);
float pPosYDy = dFdy(vPbrLocalPos.y);
int pArch = int(clamp(floor(vPbrArchId + 0.5), 0.0, 9.0));
int pRoof = int(clamp(floor(vPbrRoofId + 0.5), 0.0, 5.0));
int pSrc = int(clamp(floor(vPbrHeightSrc + 0.5), 0.0, 3.0));
vec3 pLocalN = normalize(vPbrLocalN);
bool pIsRoof = (M7R_FWD_BLDG_GROUP == 1) || (M7R_FWD_BLDG_GROUP == 2 && pLocalN.y >= 0.65);
float pSafeH = max(vPbrBldgH, 3.0);
float pRoughOut = 0.84;
float pMetalOut = 0.05;
vec3 pEmitOut = vec3(0.0);

if (uDebugColorMode == 1) {
  diffuseColor.rgb = pbrBldgDebugArchetypeColor(pArch);
} else if (uDebugColorMode == 2) {
  diffuseColor.rgb = pbrBldgDebugHeightSourceColor(pSrc);
} else if (pIsRoof) {
  float rLayer = (pRoof == 1 || pRoof == 2) ? 14.0 : ((pRoof == 4) ? 15.0 : 13.0);
  vec2 rUv = vPbrLocalPos.xz * 0.095;
  diffuseColor.rgb = textureGrad(uFacadeAlbedo, vec3(rUv, rLayer), pRoofDx, pRoofDy).rgb * pbrBldgRoofTint(pRoof, vPbrBldgSeed);
  pRoughOut = mix(textureGrad(uFacadeOrmh, vec3(rUv, rLayer), pRoofDx, pRoofDy).g, 0.2, uWetness * 0.6);
  pMetalOut = (pRoof == 4) ? 0.48 : 0.04;
} else {
  float bayW = pbrBldgBayWidthM(pArch);
  float dFloorH = pbrBldgFloorHeight(pArch);
  vec2 pTan = vec2(-pLocalN.z, pLocalN.x);
  float wallU = dot(vPbrLocalPos.xz, pTan);
  float hBase = max(vPbrLocalPos.y, 0.0);
  float effStoreys = (vPbrStoreys > 0.5) ? vPbrStoreys : max(1.0, floor(pSafeH / dFloorH + 0.5));
  float floorH = clamp(pSafeH / effStoreys, 2.5, 5.2);
  bool isGround = (vPbrGroundFloor > 0.72 && hBase <= 4.6 && pSafeH >= 5.5);
  float fLayer = isGround ? ((pArch == 0 || pArch == 1) ? 11.0 : 10.0) : float(pArch);
  vec2 fUv = vec2(fract(wallU / bayW), clamp(isGround ? hBase / 4.0 : fract(hBase / floorH), 0.004, 0.996));
  vec2 fDx = clamp(vec2(dot(pPosXzDx, pTan) / bayW, pPosYDx / floorH), vec2(-0.12), vec2(0.12));
  vec2 fDy = clamp(vec2(dot(pPosXzDy, pTan) / bayW, pPosYDy / floorH), vec2(-0.12), vec2(0.12));
  vec3 texAlb = textureGrad(uFacadeAlbedo, vec3(fUv, fLayer), fDx, fDy).rgb;
  vec4 texOrmh = textureGrad(uFacadeOrmh, vec3(fUv, fLayer), fDx, fDy);
  vec4 texMask = textureGrad(uFacadeMask, vec3(fUv, fLayer), fDx, fDy);
  float winM = smoothstep(0.55, 0.88, texMask.r);
  float baseAo = (vPbrBaseAo > 0.01) ? clamp(vPbrBaseAo, 0.45, 1.0) : mix(0.48, 1.0, smoothstep(0.0, 4.2, hBase));
  diffuseColor.rgb = texAlb * mix(pbrBldgArchetypeTint(pArch, vPbrBldgSeed), vec3(1.0), 0.16) * baseAo * mix(1.0, 0.76, uWetness);
  pRoughOut = mix(texOrmh.g, 0.10, winM);
  pMetalOut = mix(pArch == 4 ? 0.38 : texOrmh.b, 0.28, winM);
  float roomRand = pbrHash12(vec2(floor(wallU / bayW) + vPbrBldgSeed * 41.0, floor(hBase / floorH) + vPbrBldgSeed * 67.0));
  pEmitOut = vec3(1.0, 0.68, 0.28) * winM * step(0.68, roomRand) * uNightFactor * 0.95;
}
`;

/**
 * Create a deferred GLSL3 MRT building material (`facade`, `roof`, `generic`).
 */
export function createPbrBuildingDeferredMaterial(
  group: BuildingMaterialGroup,
  facadeBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.ShaderMaterial {
  if (!facadeBank.maskArray) {
    throw new Error('createPbrBuildingDeferredMaterial requires a facadeBank with maskArray');
  }
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: PBR_BUILDING_DEFERRED_VERT,
    fragmentShader: buildPbrBuildingDeferredFrag(group),
    uniforms: {
      uPrevViewProj: shared.uPrevViewProj,
      uJitterOffset: shared.uJitterOffset,
      uTimeSec: shared.uTimeSec,
      uNightFactor: shared.uNightFactor,
      uWetness: shared.uWetness,
      uDebugColorMode: shared.uDebugColorMode,
      uFacadeAlbedo: { value: facadeBank.albedoArray },
      uFacadeNormal: { value: facadeBank.normalArray },
      uFacadeOrmh: { value: facadeBank.ormhArray },
      uFacadeMask: { value: facadeBank.maskArray },
    },
  });
  mat.name = `m7r-pbr-building-deferred-${group}`;
  mat.userData.m7rPass = M7R_PASS_GBUFFER;
  mat.userData.m7rGbuffer = true;
  return mat;
}

/**
 * Create a forward Low-tier PBR building material reading the shared facade `DataArrayTexture` bank.
 */
export function createPbrBuildingForwardMaterial(
  group: BuildingMaterialGroup,
  facadeBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.MeshStandardMaterial {
  if (!facadeBank.maskArray) {
    throw new Error('createPbrBuildingForwardMaterial requires a facadeBank with maskArray');
  }
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: group === 'roof' ? 0.86 : 0.8,
    metalness: 0.06,
  });
  mat.name = `m7r-pbr-building-forward-${group}`;
  mat.userData.m7rPass = M7R_PASS_GBUFFER;
  mat.userData.m7rGbuffer = false;
  mat.customProgramCacheKey = () => `m7r-pbr-bldg-fwd-${group}`;
  const preamble = buildForwardBldgFragPreamble(group);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFacadeAlbedo = { value: facadeBank.albedoArray };
    shader.uniforms.uFacadeOrmh = { value: facadeBank.ormhArray };
    shader.uniforms.uFacadeMask = { value: facadeBank.maskArray };
    shader.uniforms.uTimeSec = shared.uTimeSec;
    shader.uniforms.uNightFactor = shared.uNightFactor;
    shader.uniforms.uWetness = shared.uWetness;
    shader.uniforms.uDebugColorMode = shared.uDebugColorMode;
    shader.vertexShader =
      FORWARD_BLDG_VERT_PREAMBLE +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${FORWARD_BLDG_VERT_BODY}`,
      );
    shader.fragmentShader =
      preamble +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\n${FORWARD_BLDG_FRAG_COLOR}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\nroughnessFactor = clamp(pRoughOut, 0.04, 1.0);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>\nmetalnessFactor = clamp(pMetalOut, 0.0, 1.0);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\ntotalEmissiveRadiance += pEmitOut;`,
        );
  };
  return mat;
}

/**
 * Dual-mode building material constructor (`deferred` MRT or `forward` Low fallback).
 */
export function createPbrBuildingMaterial(
  mode: PbrRendererMode,
  group: BuildingMaterialGroup,
  facadeBank: TextureArrayBank,
  shared: PbrSharedUniforms,
): THREE.Material {
  return mode === 'deferred'
    ? createPbrBuildingDeferredMaterial(group, facadeBank, shared)
    : createPbrBuildingForwardMaterial(group, facadeBank, shared);
}
