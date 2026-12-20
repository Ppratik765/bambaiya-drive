import * as THREE from 'three';
import type {
  BuildingMaterialGroup,
  DebugColorMode,
  InstanceBufferData,
  RoadSurfaceKind,
  TileMaterialFactory,
} from '../core/worldInterfaces.ts';
import type { WeatherState } from '../weather/index.ts';
import type { ComputedSkyState } from './sky.ts';

/**
 * Depth-bias ordering for road surface materials to prevent z-fighting with terrain
 * and keep layer order deterministic: crosswalk > marking/road > sidewalk.
 */
export const ROAD_POLYGON_OFFSETS: Readonly<
  Record<
    RoadSurfaceKind,
    { readonly polygonOffset: boolean; readonly factor: number; readonly units: number }
  >
> = {
  sidewalk: { polygonOffset: true, factor: -1, units: -1 },
  asphalt: { polygonOffset: true, factor: -2, units: -2 },
  concrete: { polygonOffset: true, factor: -2, units: -2 },
  bridge_deck: { polygonOffset: true, factor: -2, units: -2 },
  crosswalk: { polygonOffset: true, factor: -3, units: -4 },
  rail: { polygonOffset: true, factor: -2, units: -2 },
  bridge_pier: { polygonOffset: false, factor: 0, units: 0 },
};

export const ARCHETYPE_DEBUG_PALETTE: readonly {
  readonly id: number;
  readonly name: string;
  readonly hex: string;
}[] = [
  { id: 0, name: 'art_deco', hex: '#f59e0b' },
  { id: 1, name: 'victorian_gothic', hex: '#8b5cf6' },
  { id: 2, name: 'chawl', hex: '#ec4899' },
  { id: 3, name: 'midrise_concrete', hex: '#06b6d4' },
  { id: 4, name: 'highrise_glass', hex: '#3b82f6' },
  { id: 5, name: 'informal', hex: '#ef4444' },
  { id: 6, name: 'industrial', hex: '#78716c' },
  { id: 7, name: 'heritage_landmark', hex: '#eab308' },
  { id: 8, name: 'religious', hex: '#10b981' },
  { id: 9, name: 'generic', hex: '#94a3b8' },
];

export const HEIGHT_SOURCE_DEBUG_PALETTE: readonly {
  readonly id: number;
  readonly name: string;
  readonly label: string;
  readonly hex: string;
}[] = [
  { id: 0, name: 'overture', label: 'Overture', hex: '#22c55e' },
  { id: 1, name: 'osm', label: 'OSM Levels', hex: '#3b82f6' },
  { id: 2, name: 'google25d', label: 'Google 2.5D', hex: '#eab308' },
  { id: 3, name: 'heuristic', label: 'Heuristic', hex: '#f97316' },
];

export const BUILDING_VERTEX_PREAMBLE = /* glsl */ `
attribute float _ARCHETYPE_ID;
attribute float _ROOF_ID;
attribute float _BUILDING_HEIGHT;
attribute float _BUILDING_SEED;
attribute float _HEIGHT_SOURCE;

varying float vArchetypeId;
varying float vRoofId;
varying float vBuildingHeight;
varying float vBuildingSeed;
varying float vHeightSource;
varying vec3 vBambaiyaLocalPos;
varying vec3 vBambaiyaLocalNormal;
`;

export const BUILDING_VERTEX_BODY = /* glsl */ `
vArchetypeId = _ARCHETYPE_ID;
vRoofId = _ROOF_ID;
vBuildingHeight = _BUILDING_HEIGHT;
vBuildingSeed = _BUILDING_SEED;
vHeightSource = _HEIGHT_SOURCE;
vBambaiyaLocalPos = transformed;
vBambaiyaLocalNormal = normalize(objectNormal);
`;

export function buildBuildingFragmentPreamble(group: BuildingMaterialGroup): string {
  const modeConst = group === 'facade' ? 0 : group === 'roof' ? 1 : 2;
  return /* glsl */ `
#define BAMBAIYA_BLDG_GROUP ${modeConst}
uniform float uTimeSec;
uniform float uNightFactor;
uniform float uWetness;
uniform int uDebugColorMode;

varying float vArchetypeId;
varying float vRoofId;
varying float vBuildingHeight;
varying float vBuildingSeed;
varying float vHeightSource;
varying vec3 vBambaiyaLocalPos;
varying vec3 vBambaiyaLocalNormal;

float bldgHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 bldgArchetypePalette(int archId, float seed) {
  if (archId == 0) {
    // Art Deco pastel (Marine Drive / Churchgate)
    vec3 a = vec3(0.92, 0.85, 0.72);
    vec3 b = vec3(0.88, 0.75, 0.66);
    vec3 c = vec3(0.78, 0.85, 0.80);
    return seed < 0.34 ? a : (seed < 0.67 ? b : c);
  }
  if (archId == 1) {
    // Victorian Gothic / Basalt & Porbandar stone (Fort / CSMT)
    return mix(vec3(0.46, 0.43, 0.39), vec3(0.68, 0.60, 0.48), seed);
  }
  if (archId == 2) {
    // Chawl mustard / terracotta / damp plaster
    vec3 a = vec3(0.76, 0.56, 0.28);
    vec3 b = vec3(0.72, 0.40, 0.27);
    vec3 c = vec3(0.70, 0.63, 0.49);
    return seed < 0.34 ? a : (seed < 0.67 ? b : c);
  }
  if (archId == 3) {
    // Mid-rise concrete 80s-2000s
    return mix(vec3(0.64, 0.66, 0.69), vec3(0.76, 0.73, 0.68), seed);
  }
  if (archId == 4) {
    // High-rise teal-blue curtain glass
    return mix(vec3(0.11, 0.28, 0.39), vec3(0.18, 0.37, 0.47), seed);
  }
  if (archId == 5) {
    // Informal brick / weathered plaster
    return mix(vec3(0.55, 0.33, 0.24), vec3(0.48, 0.42, 0.36), seed);
  }
  if (archId == 6) {
    // Industrial mill concrete / brick
    return mix(vec3(0.44, 0.46, 0.49), vec3(0.52, 0.38, 0.33), seed);
  }
  if (archId == 7) {
    // Heritage landmark sandstone
    return mix(vec3(0.76, 0.69, 0.55), vec3(0.84, 0.78, 0.66), seed);
  }
  if (archId == 8) {
    // Religious marble / sandstone
    return mix(vec3(0.86, 0.83, 0.76), vec3(0.79, 0.72, 0.60), seed);
  }
  // Generic fallback
  return mix(vec3(0.60, 0.63, 0.66), vec3(0.72, 0.70, 0.67), seed);
}

vec3 bldgDebugArchetypeColor(int archId) {
  if (archId == 0) return vec3(0.96, 0.62, 0.04);
  if (archId == 1) return vec3(0.55, 0.36, 0.96);
  if (archId == 2) return vec3(0.93, 0.28, 0.60);
  if (archId == 3) return vec3(0.02, 0.71, 0.83);
  if (archId == 4) return vec3(0.23, 0.51, 0.96);
  if (archId == 5) return vec3(0.94, 0.27, 0.27);
  if (archId == 6) return vec3(0.47, 0.44, 0.42);
  if (archId == 7) return vec3(0.92, 0.70, 0.03);
  if (archId == 8) return vec3(0.06, 0.73, 0.51);
  return vec3(0.58, 0.64, 0.72);
}

vec3 bldgDebugHeightSourceColor(int srcId) {
  if (srcId == 0) return vec3(0.13, 0.77, 0.37); // overture -> green
  if (srcId == 1) return vec3(0.23, 0.51, 0.96); // osm -> blue
  if (srcId == 2) return vec3(0.92, 0.70, 0.03); // google25d -> yellow
  return vec3(0.98, 0.45, 0.09);               // heuristic -> orange-red
}

vec3 bldgRoofColor(int roofId, float seed) {
  if (roofId == 1) return mix(vec3(0.58, 0.24, 0.16), vec3(0.68, 0.31, 0.20), seed); // gabled tile
  if (roofId == 2) return mix(vec3(0.48, 0.27, 0.21), vec3(0.40, 0.36, 0.33), seed); // hipped
  if (roofId == 3) return mix(vec3(0.09, 0.27, 0.76), vec3(0.14, 0.36, 0.88), seed); // blue tarp #1d4ed8
  if (roofId == 4) return mix(vec3(0.42, 0.46, 0.50), vec3(0.50, 0.35, 0.27), seed); // corrugated metal
  if (roofId == 5) return mix(vec3(0.56, 0.67, 0.60), vec3(0.78, 0.74, 0.65), seed); // dome
  return mix(vec3(0.42, 0.44, 0.47), vec3(0.52, 0.53, 0.55), seed);                  // flat terrace
}
`;
}

export const BUILDING_FRAGMENT_COLOR = /* glsl */ `
int bArchId = int(clamp(floor(vArchetypeId + 0.5), 0.0, 9.0));
int bRoofId = int(clamp(floor(vRoofId + 0.5), 0.0, 5.0));
int bSrcId = int(clamp(floor(vHeightSource + 0.5), 0.0, 3.0));

vec3 bNrm = normalize(vBambaiyaLocalNormal);
bool bIsRoofFace = (BAMBAIYA_BLDG_GROUP == 1) || (BAMBAIYA_BLDG_GROUP == 2 && bNrm.y >= 0.65);

float bViewDist = length(vViewPosition);
float bDetailFade = 1.0 - smoothstep(280.0, 620.0, bViewDist);

float bWindowMask = 0.0;
float bWindowLit = 0.0;
vec3 bWindowEmitColor = vec3(1.0, 0.83, 0.48);

if (uDebugColorMode == 1) {
  diffuseColor.rgb = bldgDebugArchetypeColor(bArchId);
} else if (uDebugColorMode == 2) {
  diffuseColor.rgb = bldgDebugHeightSourceColor(bSrcId);
} else if (bIsRoofFace) {
  vec3 rCol = bldgRoofColor(bRoofId, vBuildingSeed);
  if (bRoofId == 3) {
    float fold = sin(vBambaiyaLocalPos.x * 2.3 + vBambaiyaLocalPos.z * 1.9) * 0.5 + 0.5;
    rCol *= 0.85 + 0.25 * fold;
  } else if (bRoofId == 4) {
    float ribs = sin((vBambaiyaLocalPos.x + vBambaiyaLocalPos.z) * 14.0) * 0.5 + 0.5;
    rCol *= 0.86 + 0.22 * ribs;
  } else if (bRoofId == 0) {
    float grime = bldgHash12(floor(vBambaiyaLocalPos.xz * 0.4));
    rCol *= 0.88 + 0.20 * grime;
  }
  diffuseColor.rgb = rCol * mix(1.0, 0.70, uWetness);
} else {
  vec3 wallBase = bldgArchetypePalette(bArchId, vBuildingSeed);

  // Subtle monsoon vertical weathering near plinth & parapet
  float hRatio = clamp(vBambaiyaLocalPos.y / max(vBuildingHeight, 3.0), 0.0, 1.0);
  float baseStain = smoothstep(2.4, 0.0, vBambaiyaLocalPos.y) * 0.20;
  float topStain = smoothstep(0.82, 1.0, hRatio) * 0.14;
  wallBase *= (1.0 - baseStain - topStain);

  // Tangent coordinate along arbitrary wall polygon
  float wallU = vBambaiyaLocalPos.x * (-bNrm.z) + vBambaiyaLocalPos.z * (bNrm.x);
  float floorH = (bArchId == 5) ? 2.6 : ((bArchId == 1 || bArchId == 6) ? 4.0 : 3.2);
  float bayW = (bArchId == 5) ? 2.0 : ((bArchId == 4) ? 2.3 : 2.9);

  float row = floor(vBambaiyaLocalPos.y / floorH);
  float col = floor(wallU / bayW);
  float fy = fract(vBambaiyaLocalPos.y / floorH);
  float fx = fract(wallU / bayW);

  float padX = (bArchId == 4) ? 0.08 : 0.23;
  float padBot = (bArchId == 4) ? 0.14 : 0.26;
  float padTop = (bArchId == 4) ? 0.88 : 0.76;

  float inX = step(padX, fx) * step(fx, 1.0 - padX);
  float inY = step(padBot, fy) * step(fy, padTop);
  float abovePlinth = step(1.6, vBambaiyaLocalPos.y);
  float belowParapet = step(vBambaiyaLocalPos.y, max(vBuildingHeight - 0.55, 2.2));

  bWindowMask = inX * inY * abovePlinth * belowParapet * bDetailFade;

  vec3 glassDay = (bArchId == 4) ? vec3(0.08, 0.23, 0.33) : vec3(0.11, 0.15, 0.21);
  wallBase = mix(wallBase, glassDay, bWindowMask * ((bArchId == 4) ? 0.85 : 0.72));

  float winRand = bldgHash12(vec2(col + vBuildingSeed * 19.0, row + vBuildingSeed * 37.0));
  float litThreshold = (bArchId == 4) ? 0.45 : ((bArchId == 5) ? 0.65 : 0.55);
  bWindowLit = step(litThreshold, winRand);
  bWindowEmitColor = mix(vec3(1.0, 0.78, 0.42), vec3(0.84, 0.94, 1.0), step(0.82, winRand));

  diffuseColor.rgb = wallBase * mix(1.0, 0.76, uWetness);
}
`;

export const BUILDING_FRAGMENT_ROUGHNESS = /* glsl */ `
if (uDebugColorMode == 0) {
  if (bIsRoofFace) {
    if (bRoofId == 3) {
      roughnessFactor = mix(0.38, 0.14, uWetness);
    } else if (bRoofId == 4) {
      roughnessFactor = mix(0.55, 0.22, uWetness);
    } else {
      roughnessFactor = mix(0.88, 0.35, uWetness);
    }
  } else {
    float wallRough = (bArchId == 4) ? 0.24 : 0.84;
    roughnessFactor = mix(wallRough, 0.16, bWindowMask);
    roughnessFactor = mix(roughnessFactor, max(roughnessFactor * 0.52, 0.12), uWetness);
  }
}
`;

export const BUILDING_FRAGMENT_METALNESS = /* glsl */ `
if (uDebugColorMode == 0) {
  if (bIsRoofFace) {
    metalnessFactor = (bRoofId == 4) ? 0.42 : 0.04;
  } else {
    metalnessFactor = mix((bArchId == 4) ? 0.35 : 0.04, 0.25, bWindowMask);
  }
}
`;

export const BUILDING_FRAGMENT_EMISSIVE = /* glsl */ `
if (uDebugColorMode == 0 && !bIsRoofFace) {
  totalEmissiveRadiance += bWindowEmitColor * bWindowMask * bWindowLit * uNightFactor * 1.65;
}
`;

export const TERRAIN_VERTEX_PREAMBLE = /* glsl */ `
varying vec3 vTerrainLocalPos;
`;

export const TERRAIN_VERTEX_BODY = /* glsl */ `
vTerrainLocalPos = transformed;
`;

export const TERRAIN_FRAGMENT_PREAMBLE = /* glsl */ `
uniform float uWetness;
varying vec3 vTerrainLocalPos;

float terrainHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float terrainValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(terrainHash12(i + vec2(0.0, 0.0)), terrainHash12(i + vec2(1.0, 0.0)), u.x),
    mix(terrainHash12(i + vec2(0.0, 1.0)), terrainHash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;

export const TERRAIN_FRAGMENT_COLOR = /* glsl */ `
float tNoiseFine = terrainValueNoise(vTerrainLocalPos.xz * 0.28);
float tNoiseCoarse = terrainValueNoise(vTerrainLocalPos.xz * 0.055);
float tMicro = 0.88 + 0.24 * (tNoiseFine * 0.65 + tNoiseCoarse * 0.35);
diffuseColor.rgb *= tMicro * mix(1.0, 0.64, uWetness);
`;

export const TERRAIN_FRAGMENT_ROUGHNESS = /* glsl */ `
float tPuddle = smoothstep(0.56, 0.78, tNoiseCoarse) * uWetness;
roughnessFactor = mix(0.94, 0.18, tPuddle);
`;

export const ROAD_VERTEX_PREAMBLE = /* glsl */ `
varying vec3 vRoadLocalPos;
varying vec2 vRoadUv;
`;

export const ROAD_VERTEX_BODY = /* glsl */ `
vRoadLocalPos = transformed;
vRoadUv = uv;
`;

export function buildRoadFragmentPreamble(surface: RoadSurfaceKind): string {
  const kindIndex: Record<RoadSurfaceKind, number> = {
    asphalt: 0,
    concrete: 1,
    sidewalk: 2,
    crosswalk: 3,
    bridge_deck: 4,
    bridge_pier: 5,
    rail: 6,
  };
  return /* glsl */ `
#define BAMBAIYA_ROAD_KIND ${kindIndex[surface]}
uniform float uWetness;

varying vec3 vRoadLocalPos;
varying vec2 vRoadUv;

float roadHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float roadNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(roadHash12(i + vec2(0.0, 0.0)), roadHash12(i + vec2(1.0, 0.0)), u.x),
    mix(roadHash12(i + vec2(0.0, 1.0)), roadHash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;
}

export const ROAD_FRAGMENT_COLOR = /* glsl */ `
float rGrain = roadNoise(vRoadLocalPos.xz * 0.85);
float rPuddle = smoothstep(0.52, 0.76, roadNoise(vRoadLocalPos.xz * 0.09)) * uWetness;

#if BAMBAIYA_ROAD_KIND == 0 || BAMBAIYA_ROAD_KIND == 1 || BAMBAIYA_ROAD_KIND == 4
  float across = fract(vRoadUv.x);
  float centerBand = 1.0 - smoothstep(0.015, 0.032, abs(across - 0.5));
  float dash = step(0.45, fract(vRoadUv.y * 0.14));
  float edgeLines = (1.0 - smoothstep(0.012, 0.025, abs(across - 0.07))) +
                    (1.0 - smoothstep(0.012, 0.025, abs(across - 0.93)));
  float distFade = 1.0 - smoothstep(180.0, 420.0, length(vViewPosition));
  vec3 paintCol = vec3(0.88, 0.87, 0.80);
  vec3 yellowCenter = vec3(0.92, 0.74, 0.22);
  diffuseColor.rgb *= (0.90 + 0.18 * rGrain);
  diffuseColor.rgb = mix(diffuseColor.rgb, yellowCenter, centerBand * dash * 0.78 * distFade);
  diffuseColor.rgb = mix(diffuseColor.rgb, paintCol, clamp(edgeLines, 0.0, 1.0) * 0.65 * distFade);
  diffuseColor.rgb *= mix(1.0, 0.58, uWetness);
#elif BAMBAIYA_ROAD_KIND == 2
  // Mumbai interlocking paver blocks
  vec2 paver = abs(fract(vRoadLocalPos.xz * 2.2) - 0.5);
  float joint = smoothstep(0.42, 0.49, max(paver.x, paver.y));
  diffuseColor.rgb *= (0.92 + 0.14 * rGrain) * (1.0 - 0.18 * joint);
  diffuseColor.rgb *= mix(1.0, 0.66, uWetness);
#elif BAMBAIYA_ROAD_KIND == 3
  // Zebra crosswalk stripes
  float stripe = step(0.45, fract(vRoadUv.x * 5.0));
  diffuseColor.rgb = mix(vec3(0.14, 0.16, 0.20), vec3(0.88, 0.89, 0.91), stripe);
  diffuseColor.rgb *= mix(1.0, 0.64, uWetness);
#elif BAMBAIYA_ROAD_KIND == 5
  // Bridge pier dampness at base
  float damp = smoothstep(2.5, 0.0, vRoadLocalPos.y);
  diffuseColor.rgb *= (0.88 + 0.18 * rGrain) * (1.0 - 0.25 * damp);
  diffuseColor.rgb *= mix(1.0, 0.72, uWetness);
#elif BAMBAIYA_ROAD_KIND == 6
  // Railway ballast + sleepers + twin steel rails
  float railU = fract(vRoadUv.x);
  float rails = (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.30))) +
                (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.70)));
  float sleepers = step(0.65, fract(vRoadUv.y * 1.4));
  vec3 bed = mix(vec3(0.29, 0.27, 0.25), vec3(0.20, 0.16, 0.14), sleepers * 0.65);
  diffuseColor.rgb = mix(bed * (0.88 + 0.24 * rGrain), vec3(0.62, 0.65, 0.70), clamp(rails, 0.0, 1.0));
#endif
`;

export const ROAD_FRAGMENT_ROUGHNESS = /* glsl */ `
#if BAMBAIYA_ROAD_KIND == 0 || BAMBAIYA_ROAD_KIND == 1 || BAMBAIYA_ROAD_KIND == 3 || BAMBAIYA_ROAD_KIND == 4
  float wetBase = mix(roughnessFactor, 0.34, uWetness);
  roughnessFactor = mix(wetBase, 0.07, rPuddle);
#elif BAMBAIYA_ROAD_KIND == 2 || BAMBAIYA_ROAD_KIND == 5
  roughnessFactor = mix(roughnessFactor, 0.42, uWetness);
#endif
`;

export const WATER_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldPos;
varying vec2 vWaterUv;

void main() {
  vWaterUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const WATER_FRAGMENT_SHADER = /* glsl */ `
uniform float uTimeSec;
uniform float uWetness;
uniform float uNightFactor;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSkyZenithColor;
uniform vec3 uFogColor;
uniform float uFogDensity;

varying vec3 vWorldPos;
varying vec2 vWaterUv;

void main() {
  vec2 p = vWorldPos.xz;
  float chop = 1.0 + 0.85 * uWetness;

  // Multi-directional Gerstner-inspired slope perturbation
  float w1 = sin(p.x * 0.19 + p.y * 0.13 + uTimeSec * 1.35);
  float w2 = cos(p.x * -0.11 + p.y * 0.27 + uTimeSec * 1.85);
  float w3 = sin(p.x * 0.47 - p.y * 0.39 + uTimeSec * 2.65);
  float w4 = cos(p.x * 0.92 + p.y * 0.74 - uTimeSec * 3.20);

  float dx = (0.045 * cos(p.x * 0.19 + p.y * 0.13 + uTimeSec * 1.35) -
              0.032 * sin(p.x * -0.11 + p.y * 0.27 + uTimeSec * 1.85) +
              0.024 * cos(p.x * 0.47 - p.y * 0.39 + uTimeSec * 2.65) -
              0.014 * sin(p.x * 0.92 + p.y * 0.74 - uTimeSec * 3.20)) * chop;
  float dz = (0.035 * cos(p.x * 0.19 + p.y * 0.13 + uTimeSec * 1.35) +
              0.042 * sin(p.x * -0.11 + p.y * 0.27 + uTimeSec * 1.85) -
              0.021 * cos(p.x * 0.47 - p.y * 0.39 + uTimeSec * 2.65) -
              0.012 * sin(p.x * 0.92 + p.y * 0.74 - uTimeSec * 3.20)) * chop;

  vec3 N = normalize(vec3(-dx, 1.0, -dz));
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunDir);

  float ndotv = max(dot(N, V), 0.001);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.2);

  // Arabian Sea depth/coastal teal-navy tint
  vec3 seaDay = vec3(0.04, 0.17, 0.23);
  vec3 seaNight = vec3(0.015, 0.04, 0.08);
  vec3 seaMonsoon = vec3(0.06, 0.13, 0.17);
  vec3 deepColor = mix(seaDay, seaNight, uNightFactor);
  deepColor = mix(deepColor, seaMonsoon, uWetness * 0.75);

  vec3 R = reflect(-V, N);
  vec3 skyReflect = mix(uSkyHorizonColor, uSkyZenithColor, clamp(R.y * 1.2, 0.0, 1.0));
  vec3 color = mix(deepColor, skyReflect, clamp(fresnel * 0.85, 0.0, 0.92));

  // Sun specular shimmer streak across Marine Drive horizon
  float sunAbove = smoothstep(-0.06, 0.06, L.y);
  float specTight = pow(max(dot(R, L), 0.0), 110.0) * 2.6;
  float specBroad = pow(max(dot(R, L), 0.0), 18.0) * 0.38;
  color += uSunColor * (specTight + specBroad) * sunAbove * (1.0 - 0.65 * uWetness);

  // Subtle whitecap foam on monsoon swells
  float crest = smoothstep(0.68, 0.98, (w1 + w2 + w3 * 0.5 + w4 * 0.25) * 0.38) * uWetness;
  color = mix(color, vec3(0.75, 0.82, 0.86), crest * 0.32);

  // Match Three.js FogExp2 exactly
  float dist = length(cameraPosition - vWorldPos);
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

  gl_FragColor = vec4(color, 1.0);
}
`;

export const LAMP_VERTEX_PREAMBLE = /* glsl */ `
attribute float aLampEmissive;
varying float vLampEmissive;
`;

export const LAMP_VERTEX_BODY = /* glsl */ `
vLampEmissive = aLampEmissive;
`;

export const LAMP_FRAGMENT_PREAMBLE = /* glsl */ `
uniform float uNightFactor;
varying float vLampEmissive;
`;

export const LAMP_FRAGMENT_EMISSIVE = /* glsl */ `
totalEmissiveRadiance += vec3(1.0, 0.78, 0.38) * vLampEmissive * (0.25 + 2.8 * uNightFactor);
`;

interface ColoredPart {
  geometry: THREE.BufferGeometry;
  colorHex: number;
  emissive?: number;
}

function mergeColoredParts(
  parts: readonly ColoredPart[],
  withLampEmissive = false,
): THREE.BufferGeometry {
  let totalVerts = 0;
  const nonIndexed = parts.map((part) => {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    totalVerts += g.getAttribute('position').count;
    return { g, colorHex: part.colorHex, emissive: part.emissive ?? 0 };
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const emissives = withLampEmissive ? new Float32Array(totalVerts) : null;

  const tmpColor = new THREE.Color();
  let offset = 0;

  for (const item of nonIndexed) {
    const posAttr = item.g.getAttribute('position');
    const nrmAttr = item.g.getAttribute('normal');
    const uvAttr = item.g.getAttribute('uv');
    const count = posAttr.count;
    tmpColor.setHex(item.colorHex);

    for (let i = 0; i < count; i += 1) {
      const idx = offset + i;
      positions[idx * 3] = posAttr.getX(i);
      positions[idx * 3 + 1] = posAttr.getY(i);
      positions[idx * 3 + 2] = posAttr.getZ(i);

      if (nrmAttr) {
        normals[idx * 3] = nrmAttr.getX(i);
        normals[idx * 3 + 1] = nrmAttr.getY(i);
        normals[idx * 3 + 2] = nrmAttr.getZ(i);
      } else {
        normals[idx * 3 + 1] = 1;
      }

      if (uvAttr) {
        uvs[idx * 2] = uvAttr.getX(i);
        uvs[idx * 2 + 1] = uvAttr.getY(i);
      }

      colors[idx * 3] = tmpColor.r;
      colors[idx * 3 + 1] = tmpColor.g;
      colors[idx * 3 + 2] = tmpColor.b;

      if (emissives) {
        emissives[idx] = item.emissive;
      }
    }

    offset += count;
    item.g.dispose();
  }

  for (const p of parts) {
    p.geometry.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (emissives) {
    merged.setAttribute('aLampEmissive', new THREE.BufferAttribute(emissives, 1));
  }
  merged.computeBoundingSphere();
  return merged;
}

function createTreeGeometries(): Map<number, THREE.BufferGeometry> {
  const map = new Map<number, THREE.BufferGeometry>();

  // 0: Palm (curved multi-segment trunk + splayed frond crown)
  {
    const parts: ColoredPart[] = [];
    const seg1 = new THREE.CylinderGeometry(0.18, 0.26, 3.4, 6);
    seg1.translate(0, 1.7, 0);
    parts.push({ geometry: seg1, colorHex: 0x6e543b });

    const seg2 = new THREE.CylinderGeometry(0.13, 0.18, 3.6, 6);
    seg2.rotateZ(-0.14);
    seg2.translate(0.24, 5.1, 0);
    parts.push({ geometry: seg2, colorHex: 0x765a40 });

    for (let f = 0; f < 6; f += 1) {
      const frond = new THREE.ConeGeometry(0.75, 2.5, 4);
      frond.scale(0.6, 1.0, 0.25);
      frond.rotateX(Math.PI * 0.58);
      frond.translate(0, 0, 1.15);
      frond.rotateY((f / 6) * Math.PI * 2);
      frond.translate(0.48, 6.75, 0);
      parts.push({ geometry: frond, colorHex: f % 2 === 0 ? 0x2f7c31 : 0x3b8c3b });
    }
    map.set(0, mergeColoredParts(parts));
  }

  // 1: Rain tree (broad umbrella canopy)
  {
    const trunk = new THREE.CylinderGeometry(0.28, 0.42, 4.2, 6);
    trunk.translate(0, 2.1, 0);
    const crown = new THREE.DodecahedronGeometry(3.2, 0);
    crown.scale(1.35, 0.55, 1.35);
    crown.translate(0, 5.3, 0);
    map.set(
      1,
      mergeColoredParts([
        { geometry: trunk, colorHex: 0x5c4433 },
        { geometry: crown, colorHex: 0x2d6d34 },
      ]),
    );
  }

  // 2: Gulmohar (flame-of-the-forest crimson-orange blossoms + canopy)
  {
    const trunk = new THREE.CylinderGeometry(0.22, 0.34, 3.6, 6);
    trunk.translate(0, 1.8, 0);
    const foliage = new THREE.DodecahedronGeometry(2.5, 0);
    foliage.scale(1.2, 0.55, 1.2);
    foliage.translate(0, 4.4, 0);
    const blossoms = new THREE.DodecahedronGeometry(2.3, 0);
    blossoms.scale(1.15, 0.45, 1.15);
    blossoms.rotateY(0.5);
    blossoms.translate(0, 4.75, 0);
    map.set(
      2,
      mergeColoredParts([
        { geometry: trunk, colorHex: 0x5f4634 },
        { geometry: foliage, colorHex: 0x367532 },
        { geometry: blossoms, colorHex: 0xdd4a22 },
      ]),
    );
  }

  // 3: Banyan (wide multi-prop trunk + dense dome)
  {
    const trunk = new THREE.CylinderGeometry(0.45, 0.65, 4.0, 6);
    trunk.translate(0, 2.0, 0);
    const prop1 = new THREE.CylinderGeometry(0.15, 0.2, 3.5, 5);
    prop1.translate(1.3, 1.75, 0.4);
    const prop2 = new THREE.CylinderGeometry(0.15, 0.2, 3.5, 5);
    prop2.translate(-1.2, 1.75, -0.6);
    const crown = new THREE.DodecahedronGeometry(3.4, 0);
    crown.scale(1.25, 0.72, 1.25);
    crown.translate(0, 5.2, 0);
    map.set(
      3,
      mergeColoredParts([
        { geometry: trunk, colorHex: 0x553f2f },
        { geometry: prop1, colorHex: 0x5d4635 },
        { geometry: prop2, colorHex: 0x5d4635 },
        { geometry: crown, colorHex: 0x24592c },
      ]),
    );
  }

  // 4: Mangrove (low multi-stem coastal shrub)
  {
    const stem = new THREE.CylinderGeometry(0.14, 0.25, 1.6, 5);
    stem.translate(0, 0.8, 0);
    const bush1 = new THREE.DodecahedronGeometry(1.5, 0);
    bush1.scale(1.2, 0.8, 1.2);
    bush1.translate(0, 2.1, 0);
    map.set(
      4,
      mergeColoredParts([
        { geometry: stem, colorHex: 0x4d3f31 },
        { geometry: bush1, colorHex: 0x387240 },
      ]),
    );
  }

  // 5: Generic broadleaf
  {
    const trunk = new THREE.CylinderGeometry(0.22, 0.32, 3.4, 6);
    trunk.translate(0, 1.7, 0);
    const crown = new THREE.DodecahedronGeometry(2.2, 0);
    crown.scale(1.0, 1.05, 1.0);
    crown.translate(0, 4.4, 0);
    map.set(
      5,
      mergeColoredParts([
        { geometry: trunk, colorHex: 0x5c4434 },
        { geometry: crown, colorHex: 0x327538 },
      ]),
    );
  }

  return map;
}

function createLampGeometries(): Map<number, THREE.BufferGeometry> {
  const map = new Map<number, THREE.BufferGeometry>();

  // 0: Marine Drive double-arm Art Deco arc
  {
    const pole = new THREE.CylinderGeometry(0.09, 0.14, 6.2, 6);
    pole.translate(0, 3.1, 0);
    const cross = new THREE.BoxGeometry(2.2, 0.12, 0.14);
    cross.translate(0, 6.15, 0);
    const bulbL = new THREE.BoxGeometry(0.45, 0.16, 0.24);
    bulbL.translate(-1.05, 6.02, 0);
    const bulbR = new THREE.BoxGeometry(0.45, 0.16, 0.24);
    bulbR.translate(1.05, 6.02, 0);
    map.set(
      0,
      mergeColoredParts(
        [
          { geometry: pole, colorHex: 0x323b46, emissive: 0 },
          { geometry: cross, colorHex: 0x323b46, emissive: 0 },
          { geometry: bulbL, colorHex: 0xffd27d, emissive: 1 },
          { geometry: bulbR, colorHex: 0xffd27d, emissive: 1 },
        ],
        true,
      ),
    );
  }

  // 1: Arterial twin
  {
    const pole = new THREE.CylinderGeometry(0.11, 0.16, 8.0, 6);
    pole.translate(0, 4.0, 0);
    const arm = new THREE.BoxGeometry(2.6, 0.14, 0.14);
    arm.translate(0, 7.95, 0);
    const b1 = new THREE.BoxGeometry(0.5, 0.14, 0.24);
    b1.translate(-1.2, 7.82, 0);
    const b2 = new THREE.BoxGeometry(0.5, 0.14, 0.24);
    b2.translate(1.2, 7.82, 0);
    map.set(
      1,
      mergeColoredParts(
        [
          { geometry: pole, colorHex: 0x475569, emissive: 0 },
          { geometry: arm, colorHex: 0x475569, emissive: 0 },
          { geometry: b1, colorHex: 0xffe4a0, emissive: 1 },
          { geometry: b2, colorHex: 0xffe4a0, emissive: 1 },
        ],
        true,
      ),
    );
  }

  // 2: Street single
  {
    const pole = new THREE.CylinderGeometry(0.08, 0.12, 6.0, 6);
    pole.translate(0, 3.0, 0);
    const arm = new THREE.BoxGeometry(1.2, 0.1, 0.1);
    arm.translate(0.55, 5.95, 0);
    const bulb = new THREE.BoxGeometry(0.42, 0.14, 0.22);
    bulb.translate(1.05, 5.84, 0);
    map.set(
      2,
      mergeColoredParts(
        [
          { geometry: pole, colorHex: 0x4b5563, emissive: 0 },
          { geometry: arm, colorHex: 0x4b5563, emissive: 0 },
          { geometry: bulb, colorHex: 0xffd98e, emissive: 1 },
        ],
        true,
      ),
    );
  }

  // 3: Heritage lantern post
  {
    const pole = new THREE.CylinderGeometry(0.1, 0.18, 4.6, 6);
    pole.translate(0, 2.3, 0);
    const lantern = new THREE.CylinderGeometry(0.26, 0.18, 0.55, 6);
    lantern.translate(0, 4.85, 0);
    const cap = new THREE.ConeGeometry(0.32, 0.28, 6);
    cap.translate(0, 5.25, 0);
    map.set(
      3,
      mergeColoredParts(
        [
          { geometry: pole, colorHex: 0x26292e, emissive: 0 },
          { geometry: lantern, colorHex: 0xffcb70, emissive: 1 },
          { geometry: cap, colorHex: 0x26292e, emissive: 0 },
        ],
        true,
      ),
    );
  }

  // 4: High mast
  {
    const pole = new THREE.CylinderGeometry(0.16, 0.28, 14.0, 6);
    pole.translate(0, 7.0, 0);
    const ring = new THREE.CylinderGeometry(0.85, 0.85, 0.22, 8);
    ring.translate(0, 13.9, 0);
    const glow = new THREE.CylinderGeometry(0.9, 0.9, 0.18, 8);
    glow.translate(0, 13.72, 0);
    map.set(
      4,
      mergeColoredParts(
        [
          { geometry: pole, colorHex: 0x64748b, emissive: 0 },
          { geometry: ring, colorHex: 0x475569, emissive: 0 },
          { geometry: glow, colorHex: 0xfff0c2, emissive: 1 },
        ],
        true,
      ),
    );
  }

  return map;
}

function createPropGeometries(): Map<number, THREE.BufferGeometry> {
  const map = new Map<number, THREE.BufferGeometry>();

  // 0: BEST bus stop shelter
  {
    const postL = new THREE.BoxGeometry(0.14, 2.4, 0.14);
    postL.translate(-1.6, 1.2, -0.5);
    const postR = new THREE.BoxGeometry(0.14, 2.4, 0.14);
    postR.translate(1.6, 1.2, -0.5);
    const back = new THREE.BoxGeometry(3.4, 1.8, 0.08);
    back.translate(0, 1.2, -0.55);
    const roof = new THREE.BoxGeometry(3.7, 0.14, 1.6);
    roof.translate(0, 2.45, 0.1);
    map.set(
      0,
      mergeColoredParts([
        { geometry: postL, colorHex: 0x475569 },
        { geometry: postR, colorHex: 0x475569 },
        { geometry: back, colorHex: 0x94a3b8 },
        { geometry: roof, colorHex: 0xdc2626 },
      ]),
    );
  }

  // 1: Chai stall (tapri)
  {
    const counter = new THREE.BoxGeometry(2.0, 1.0, 1.1);
    counter.translate(0, 0.5, 0);
    const awning = new THREE.BoxGeometry(2.4, 0.1, 1.6);
    awning.rotateX(0.15);
    awning.translate(0, 2.15, 0.1);
    const p1 = new THREE.BoxGeometry(0.08, 2.1, 0.08);
    p1.translate(-0.95, 1.05, -0.5);
    const p2 = new THREE.BoxGeometry(0.08, 2.1, 0.08);
    p2.translate(0.95, 1.05, -0.5);
    map.set(
      1,
      mergeColoredParts([
        { geometry: counter, colorHex: 0x7c4a24 },
        { geometry: awning, colorHex: 0x1d4ed8 },
        { geometry: p1, colorHex: 0x5c3a1e },
        { geometry: p2, colorHex: 0x5c3a1e },
      ]),
    );
  }

  // 2: Marine Drive coastal concrete tetrapod (4 symmetric tetrahedral legs)
  {
    const legDirs: readonly [number, number, number][] = [
      [0, 1, 0],
      [0.9428, -0.3333, 0],
      [-0.4714, -0.3333, 0.8165],
      [-0.4714, -0.3333, -0.8165],
    ];
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const parts: ColoredPart[] = [];
    for (const [dx, dy, dz] of legDirs) {
      dir.set(dx, dy, dz).normalize();
      quat.setFromUnitVectors(up, dir);
      const leg = new THREE.CylinderGeometry(0.24, 0.42, 1.25, 6);
      leg.translate(0, 0.58, 0);
      leg.applyQuaternion(quat);
      leg.translate(0, 0.45, 0);
      parts.push({ geometry: leg, colorHex: 0x8e8c84 });
    }
    map.set(2, mergeColoredParts(parts));
  }

  // 3: Small hoarding
  {
    const post = new THREE.CylinderGeometry(0.14, 0.16, 4.5, 6);
    post.translate(0, 2.25, 0);
    const board = new THREE.BoxGeometry(4.2, 2.2, 0.18);
    board.translate(0, 4.8, 0);
    map.set(
      3,
      mergeColoredParts([
        { geometry: post, colorHex: 0x475569 },
        { geometry: board, colorHex: 0xf59e0b },
      ]),
    );
  }

  // 4: Parked scooter silhouette
  {
    const body = new THREE.BoxGeometry(0.6, 0.75, 1.55);
    body.translate(0, 0.5, 0);
    const handle = new THREE.BoxGeometry(0.68, 0.45, 0.2);
    handle.translate(0, 1.0, 0.52);
    map.set(
      4,
      mergeColoredParts([
        { geometry: body, colorHex: 0x334155 },
        { geometry: handle, colorHex: 0x64748b },
      ]),
    );
  }

  // 5: Traffic signal post
  {
    const post = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6);
    post.translate(0, 2.1, 0);
    const head = new THREE.BoxGeometry(0.32, 0.85, 0.28);
    head.translate(0, 4.0, 0);
    map.set(
      5,
      mergeColoredParts([
        { geometry: post, colorHex: 0x334155 },
        { geometry: head, colorHex: 0x1e293b },
      ]),
    );
  }

  return map;
}

export class MumbaiMaterialFactory implements TileMaterialFactory {
  private readonly uTimeSec = { value: 0 };
  private readonly uNightFactor = { value: 0 };
  private readonly uWetness = { value: 0 };
  private readonly uDebugColorMode = { value: 0 };
  private readonly uSunDir = { value: new THREE.Vector3(0.46, 0.84, 0.3) };
  private readonly uSunColor = { value: new THREE.Color(0xfff2d8) };
  private readonly uSkyHorizonColor = { value: new THREE.Color(0xc9dfee) };
  private readonly uSkyZenithColor = { value: new THREE.Color(0x1c5ea8) };
  private readonly uFogColor = { value: new THREE.Color(0xc9dfee) };
  private readonly uFogDensity = { value: 0.0012 };

  private readonly buildingMaterials = new Map<BuildingMaterialGroup, THREE.MeshStandardMaterial>();
  private readonly roadMaterials = new Map<RoadSurfaceKind, THREE.MeshStandardMaterial>();
  private readonly perTileTerrainCleanup = new Map<THREE.MeshStandardMaterial, () => void>();
  private readonly terrainPlainMaterial: THREE.MeshStandardMaterial;
  private readonly waterMaterial: THREE.ShaderMaterial;
  private readonly treeMaterial: THREE.MeshStandardMaterial;
  private readonly lampMaterial: THREE.MeshStandardMaterial;
  private readonly propMaterial: THREE.MeshStandardMaterial;

  private readonly treeGeometries: Map<number, THREE.BufferGeometry>;
  private readonly lampGeometries: Map<number, THREE.BufferGeometry>;
  private readonly propGeometries: Map<number, THREE.BufferGeometry>;

  private readonly scratchDummy = new THREE.Object3D();
  private readonly scratchBucketCounts = new Map<number, number>();
  private readonly scratchBucketIndices = new Map<number, number>();

  constructor() {
    this.terrainPlainMaterial = this.createTerrainStandardMaterial(null);
    this.waterMaterial = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      uniforms: {
        uTimeSec: this.uTimeSec,
        uWetness: this.uWetness,
        uNightFactor: this.uNightFactor,
        uSunDir: this.uSunDir,
        uSunColor: this.uSunColor,
        uSkyHorizonColor: this.uSkyHorizonColor,
        uSkyZenithColor: this.uSkyZenithColor,
        uFogColor: this.uFogColor,
        uFogDensity: this.uFogDensity,
      },
    });

    this.treeMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.treeMaterial.customProgramCacheKey = () => 'bambaiya-instanced-tree';
    this.treeMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uWetness = this.uWetness;
      shader.fragmentShader =
        `uniform float uWetness;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.72, uWetness);`,
        );
    };

    this.lampMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.35,
    });
    this.lampMaterial.customProgramCacheKey = () => 'bambaiya-instanced-lamp';
    this.lampMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uNightFactor = this.uNightFactor;
      shader.vertexShader =
        LAMP_VERTEX_PREAMBLE +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n${LAMP_VERTEX_BODY}`,
        );
      shader.fragmentShader =
        LAMP_FRAGMENT_PREAMBLE +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\n${LAMP_FRAGMENT_EMISSIVE}`,
        );
    };

    this.propMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.06,
    });
    this.propMaterial.customProgramCacheKey = () => 'bambaiya-instanced-prop';
    this.propMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uWetness = this.uWetness;
      shader.fragmentShader =
        `uniform float uWetness;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.70, uWetness);`,
        );
    };

    this.treeGeometries = createTreeGeometries();
    this.lampGeometries = createLampGeometries();
    this.propGeometries = createPropGeometries();
  }

  private createTerrainStandardMaterial(
    macroTexture: THREE.Texture | null,
  ): THREE.MeshStandardMaterial {
    if (macroTexture) {
      macroTexture.colorSpace = THREE.SRGBColorSpace;
      macroTexture.wrapS = THREE.ClampToEdgeWrapping;
      macroTexture.wrapT = THREE.ClampToEdgeWrapping;
    }
    const mat = new THREE.MeshStandardMaterial({
      color: macroTexture ? 0xffffff : 0x5c6458,
      map: macroTexture,
      roughness: 0.94,
      metalness: 0.02,
    });
    const cacheKey = macroTexture ? 'bambaiya-terrain-mapped' : 'bambaiya-terrain-plain';
    mat.customProgramCacheKey = () => cacheKey;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWetness = this.uWetness;
      shader.vertexShader =
        TERRAIN_VERTEX_PREAMBLE +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n${TERRAIN_VERTEX_BODY}`,
        );
      shader.fragmentShader =
        TERRAIN_FRAGMENT_PREAMBLE +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>\n${TERRAIN_FRAGMENT_COLOR}`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>\n${TERRAIN_FRAGMENT_ROUGHNESS}`,
          );
    };
    return mat;
  }

  getTerrainMaterial(macroTexture: THREE.Texture | null): THREE.Material {
    if (!macroTexture) {
      return this.terrainPlainMaterial;
    }
    const mat = this.createTerrainStandardMaterial(macroTexture);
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

  getBuildingMaterial(group: BuildingMaterialGroup, _lod: 'l0' | 'l1' | 'l2'): THREE.Material {
    const existing = this.buildingMaterials.get(group);
    if (existing) {
      return existing;
    }
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.8,
      metalness: 0.05,
    });
    mat.customProgramCacheKey = () => `bambaiya-building-${group}`;
    const preamble = buildBuildingFragmentPreamble(group);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTimeSec = this.uTimeSec;
      shader.uniforms.uNightFactor = this.uNightFactor;
      shader.uniforms.uWetness = this.uWetness;
      shader.uniforms.uDebugColorMode = this.uDebugColorMode;
      shader.vertexShader =
        BUILDING_VERTEX_PREAMBLE +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n${BUILDING_VERTEX_BODY}`,
        );
      shader.fragmentShader =
        preamble +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>\n${BUILDING_FRAGMENT_COLOR}`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>\n${BUILDING_FRAGMENT_ROUGHNESS}`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `#include <metalnessmap_fragment>\n${BUILDING_FRAGMENT_METALNESS}`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>\n${BUILDING_FRAGMENT_EMISSIVE}`,
          );
    };
    this.buildingMaterials.set(group, mat);
    return mat;
  }

  getRoadMaterial(surface: RoadSurfaceKind): THREE.Material {
    const existing = this.roadMaterials.get(surface);
    if (existing) {
      return existing;
    }
    const baseColors: Record<RoadSurfaceKind, number> = {
      asphalt: 0x262b33,
      concrete: 0x6b7076,
      sidewalk: 0x857f76,
      crosswalk: 0x262b33,
      bridge_deck: 0x5c6169,
      bridge_pier: 0x6f747c,
      rail: 0x4b4844,
    };
    const offsetCfg = ROAD_POLYGON_OFFSETS[surface];
    const mat = new THREE.MeshStandardMaterial({
      color: baseColors[surface],
      roughness: surface === 'rail' ? 0.65 : 0.88,
      metalness: surface === 'rail' ? 0.25 : 0.04,
      polygonOffset: offsetCfg.polygonOffset,
      polygonOffsetFactor: offsetCfg.factor,
      polygonOffsetUnits: offsetCfg.units,
    });
    mat.customProgramCacheKey = () => `bambaiya-road-${surface}`;
    const preamble = buildRoadFragmentPreamble(surface);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWetness = this.uWetness;
      shader.vertexShader =
        ROAD_VERTEX_PREAMBLE +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n${ROAD_VERTEX_BODY}`,
        );
      shader.fragmentShader =
        preamble +
        shader.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>\n${ROAD_FRAGMENT_COLOR}`)
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>\n${ROAD_FRAGMENT_ROUGHNESS}`,
          );
    };
    this.roadMaterials.set(surface, mat);
    return mat;
  }

  getWaterMaterial(): THREE.Material {
    return this.waterMaterial;
  }

  /**
   * Create the large Arabian Sea / harbour plane at sea level covering the visible slice.
   */
  createSeaPlane(sizeM = 28000): THREE.Mesh {
    const geometry = new THREE.PlaneGeometry(sizeM, sizeM, 1, 1);
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, this.waterMaterial);
    mesh.name = 'bambaiya-arabian-sea';
    mesh.position.set(0, -0.05, 0);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    return mesh;
  }

  private buildGroupedInstances(
    data: InstanceBufferData,
    geometries: Map<number, THREE.BufferGeometry>,
    fallbackType: number,
    material: THREE.Material,
    namePrefix: string,
    castShadow: boolean,
  ): THREE.InstancedMesh[] {
    if (data.count <= 0) {
      return [];
    }

    this.scratchBucketCounts.clear();
    for (let i = 0; i < data.count; i += 1) {
      const rawType = data.types[i] ?? fallbackType;
      const resolvedType = geometries.has(rawType) ? rawType : fallbackType;
      this.scratchBucketCounts.set(
        resolvedType,
        (this.scratchBucketCounts.get(resolvedType) ?? 0) + 1,
      );
    }

    const meshes = new Map<number, THREE.InstancedMesh>();
    this.scratchBucketIndices.clear();

    for (const [typeId, count] of this.scratchBucketCounts) {
      const geom = geometries.get(typeId);
      if (!geom || count <= 0) {
        continue;
      }
      const mesh = new THREE.InstancedMesh(geom, material, count);
      mesh.name = `${namePrefix}_type_${typeId}`;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      meshes.set(typeId, mesh);
      this.scratchBucketIndices.set(typeId, 0);
    }

    for (let i = 0; i < data.count; i += 1) {
      const rawType = data.types[i] ?? fallbackType;
      const resolvedType = geometries.has(rawType) ? rawType : fallbackType;
      const mesh = meshes.get(resolvedType);
      if (!mesh) {
        continue;
      }
      const writeIdx = this.scratchBucketIndices.get(resolvedType) ?? 0;
      this.scratchBucketIndices.set(resolvedType, writeIdx + 1);

      const x = data.positions[i * 3] ?? 0;
      const y = data.positions[i * 3 + 1] ?? 0;
      const z = data.positions[i * 3 + 2] ?? 0;
      const yaw = data.yaws[i] ?? 0;
      const scale = data.scales[i] ?? 1;

      this.scratchDummy.position.set(x, y, z);
      this.scratchDummy.rotation.set(0, yaw, 0);
      this.scratchDummy.scale.setScalar(scale > 0 ? scale : 1);
      this.scratchDummy.updateMatrix();
      mesh.setMatrixAt(writeIdx, this.scratchDummy.matrix);
    }

    const result: THREE.InstancedMesh[] = [];
    for (const mesh of meshes.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      result.push(mesh);
    }
    return result;
  }

  createTreeInstances(
    data: InstanceBufferData,
    _tileCenter: { readonly x: number; readonly z: number },
  ): THREE.InstancedMesh[] {
    return this.buildGroupedInstances(
      data,
      this.treeGeometries,
      5,
      this.treeMaterial,
      'trees',
      true,
    );
  }

  createLampInstances(
    data: InstanceBufferData,
    _tileCenter: { readonly x: number; readonly z: number },
  ): THREE.InstancedMesh[] {
    return this.buildGroupedInstances(
      data,
      this.lampGeometries,
      2,
      this.lampMaterial,
      'lamps',
      false,
    );
  }

  createPropInstances(
    data: InstanceBufferData,
    _tileCenter: { readonly x: number; readonly z: number },
  ): THREE.InstancedMesh[] {
    return this.buildGroupedInstances(
      data,
      this.propGeometries,
      2,
      this.propMaterial,
      'props',
      true,
    );
  }

  /**
   * Update shared shader uniforms once per frame (zero heap allocations).
   */
  update(
    timeSec: number,
    timeOfDay: number,
    weatherState: Pick<WeatherState, 'wetness'>,
    debugColorMode: DebugColorMode,
    skyState?: Readonly<ComputedSkyState>,
  ): void {
    this.uTimeSec.value = timeSec;
    this.uWetness.value = weatherState.wetness;
    this.uDebugColorMode.value =
      debugColorMode === 'archetype' ? 1 : debugColorMode === 'height_source' ? 2 : 0;

    if (skyState) {
      this.uNightFactor.value = skyState.nightFactor;
      this.uSunDir.value.copy(skyState.sunDirection);
      this.uSunColor.value.copy(skyState.sunColor);
      this.uSkyHorizonColor.value.copy(skyState.horizonColor);
      this.uSkyZenithColor.value.copy(skyState.zenithColor);
      this.uFogColor.value.copy(skyState.fogColor);
      this.uFogDensity.value = skyState.fogDensity;
    } else {
      const tod = ((timeOfDay % 24) + 24) % 24;
      const solarPhase = ((tod - 6.2) / 12.4) * Math.PI;
      const sunY = Math.sin(solarPhase) * 0.93;
      const t = Math.max(0, Math.min(1, (0.16 - sunY) / 0.26));
      this.uNightFactor.value = t * t * (3 - 2 * t);
    }
  }

  getDebugUniformValues(): {
    timeSec: number;
    nightFactor: number;
    wetness: number;
    debugColorMode: number;
  } {
    return {
      timeSec: this.uTimeSec.value,
      nightFactor: this.uNightFactor.value,
      wetness: this.uWetness.value,
      debugColorMode: this.uDebugColorMode.value,
    };
  }

  /**
   * Dispose all shared factory geometries and materials on teardown.
   */
  disposeShared(): void {
    for (const mat of this.buildingMaterials.values()) {
      mat.dispose();
    }
    this.buildingMaterials.clear();

    for (const mat of this.roadMaterials.values()) {
      mat.dispose();
    }
    this.roadMaterials.clear();

    for (const [mat, detach] of this.perTileTerrainCleanup) {
      detach();
      mat.dispose();
    }
    this.perTileTerrainCleanup.clear();

    this.terrainPlainMaterial.dispose();
    this.waterMaterial.dispose();
    this.treeMaterial.dispose();
    this.lampMaterial.dispose();
    this.propMaterial.dispose();

    for (const geom of this.treeGeometries.values()) {
      geom.dispose();
    }
    this.treeGeometries.clear();

    for (const geom of this.lampGeometries.values()) {
      geom.dispose();
    }
    this.lampGeometries.clear();

    for (const geom of this.propGeometries.values()) {
      geom.dispose();
    }
    this.propGeometries.clear();
  }
}
