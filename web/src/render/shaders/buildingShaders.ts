import type { BuildingMaterialGroup } from '../../core/worldInterfaces.ts';

export const BUILDING_ARCHETYPE_PALETTE_DEBUG: readonly {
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

export const BUILDING_HEIGHT_SOURCE_PALETTE_DEBUG: readonly {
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

/**
 * Vertex preamble declaring base building attributes plus additive ADR-0008 attributes.
 * Missing attributes on older tiles default safely to (0,0,0,1) in WebGL2 and are
 * guarded inside the fragment shader.
 */
export const FACADE_VERTEX_PREAMBLE = /* glsl */ `
attribute float _ARCHETYPE_ID;
attribute float _ROOF_ID;
attribute float _BUILDING_HEIGHT;
attribute float _BUILDING_SEED;
attribute float _HEIGHT_SOURCE;
attribute float _STOREY_COUNT;
attribute float _GROUND_FLOOR;
attribute float _FACADE_WIDTH;
attribute float _BASE_AO;

varying float vArchetypeId;
varying float vRoofId;
varying float vBuildingHeight;
varying float vBuildingSeed;
varying float vHeightSource;
varying float vStoreyCount;
varying float vGroundFloorFlag;
varying float vFacadeWidth;
varying float vBaseAoAttr;
varying vec3 vBambaiyaLocalPos;
varying vec3 vBambaiyaLocalNormal;
varying vec2 vWallUv;
`;

export const FACADE_VERTEX_BODY = /* glsl */ `
vArchetypeId = _ARCHETYPE_ID;
vRoofId = _ROOF_ID;
vBuildingHeight = _BUILDING_HEIGHT;
vBuildingSeed = _BUILDING_SEED;
vHeightSource = _HEIGHT_SOURCE;
vStoreyCount = _STOREY_COUNT;
vGroundFloorFlag = _GROUND_FLOOR;
vFacadeWidth = _FACADE_WIDTH;
vBaseAoAttr = _BASE_AO;
vBambaiyaLocalPos = transformed;
vBambaiyaLocalNormal = normalize(objectNormal);
vWallUv = uv;
`;

/**
 * Build fragment preamble specialized for facade / roof / generic material group.
 */
export function buildFacadeFragmentPreamble(group: BuildingMaterialGroup): string {
  const modeConst = group === 'facade' ? 0 : group === 'roof' ? 1 : 2;
  return /* glsl */ `
#define BAMBAIYA_BLDG_GROUP ${modeConst}
uniform float uTimeSec;
uniform float uNightFactor;
uniform float uWetness;
uniform int uDebugColorMode;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSkyZenithColor;
uniform sampler2D uFacadeAlbedo;
uniform sampler2D uFacadeMask;

varying float vArchetypeId;
varying float vRoofId;
varying float vBuildingHeight;
varying float vBuildingSeed;
varying float vHeightSource;
varying float vStoreyCount;
varying float vGroundFloorFlag;
varying float vFacadeWidth;
varying float vBaseAoAttr;
varying vec3 vBambaiyaLocalPos;
varying vec3 vBambaiyaLocalNormal;
varying vec2 vWallUv;

vec3 bldgSrgbToLinear(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

float bldgHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Compute cell UV rectangle (col, row) matching scripts/assets/facade-atlas.mjs (4x4 grid, flipY=true)
vec4 bldgCellRect(vec2 cellColRow) {
  float stepUv = 0.25;
  float u0 = cellColRow.x * stepUv;
  float v1 = 1.0 - cellColRow.y * stepUv;
  float v0 = v1 - stepUv;
  return vec4(u0, v0, u0 + stepUv, v1);
}

// Return (col, row) for building archetype upper facade bay
vec2 bldgArchetypeCell(int archId) {
  if (archId == 0) return vec2(0.0, 0.0); // art_deco
  if (archId == 1) return vec2(1.0, 0.0); // victorian_gothic
  if (archId == 2) return vec2(0.0, 1.0); // chawl
  if (archId == 3) return vec2(1.0, 1.0); // midrise_concrete
  if (archId == 4) return vec2(3.0, 0.0); // highrise_glass
  if (archId == 5) return vec2(2.0, 1.0); // informal
  if (archId == 6) return vec2(3.0, 1.0); // industrial
  if (archId == 7) return vec2(2.0, 0.0); // heritage_landmark
  if (archId == 8) return vec2(0.0, 2.0); // religious
  return vec2(1.0, 2.0);                  // generic
}

// Sample sub-cell cleanly with clamped derivatives to prevent mipmap bleed between cells
vec4 bldgSampleAtlasCell(
  sampler2D tex,
  vec4 rect,
  float rawU,
  float rawV,
  vec2 rawUvCont
) {
  float pad = 0.0025; // ~2.5 px guard band inside 1024x1024 atlas
  float uSpan = (rect.z - rect.x) - 2.0 * pad;
  float vSpan = (rect.w - rect.y) - 2.0 * pad;
  vec2 cellUv = vec2(
    rect.x + pad + fract(rawU) * uSpan,
    rect.y + pad + clamp(rawV, 0.0, 1.0) * vSpan
  );
  vec2 gradScale = vec2(uSpan, vSpan);
  vec2 dx = clamp(dFdx(rawUvCont) * gradScale, vec2(-0.045), vec2(0.045));
  vec2 dy = clamp(dFdy(rawUvCont) * gradScale, vec2(-0.045), vec2(0.045));
  return textureGrad(tex, cellUv, dx, dy);
}

// Seeded sRGB tint palette multiplied over neutral-light atlas bays -> converted to linear
vec3 bldgArchetypeTint(int archId, float seed) {
  if (archId == 0) {
    // Art Deco South Mumbai pastels: cream, seafoam mint, peach, sky-blue, faded pink
    if (seed < 0.22) return bldgSrgbToLinear(vec3(0.96, 0.90, 0.77));
    if (seed < 0.42) return bldgSrgbToLinear(vec3(0.81, 0.90, 0.84));
    if (seed < 0.62) return bldgSrgbToLinear(vec3(0.95, 0.80, 0.71));
    if (seed < 0.82) return bldgSrgbToLinear(vec3(0.79, 0.87, 0.92));
    return bldgSrgbToLinear(vec3(0.91, 0.80, 0.82));
  }
  if (archId == 1) {
    // Victorian Gothic basalt grey & buff sandstone (subtle variation preserving stone texture)
    return bldgSrgbToLinear(mix(vec3(0.82, 0.79, 0.76), vec3(1.00, 0.94, 0.84), seed));
  }
  if (archId == 2) {
    // Chawl colour-wash: ochre, turquoise, faded green, faded rose, terracotta
    if (seed < 0.22) return bldgSrgbToLinear(vec3(0.91, 0.72, 0.39));
    if (seed < 0.42) return bldgSrgbToLinear(vec3(0.54, 0.79, 0.78));
    if (seed < 0.62) return bldgSrgbToLinear(vec3(0.67, 0.80, 0.66));
    if (seed < 0.82) return bldgSrgbToLinear(vec3(0.86, 0.66, 0.68));
    return bldgSrgbToLinear(vec3(0.85, 0.60, 0.46));
  }
  if (archId == 3) {
    // Mid-rise concrete: warm off-white, pale cream, cool light grey, muted peach-beige
    if (seed < 0.28) return bldgSrgbToLinear(vec3(0.90, 0.88, 0.83));
    if (seed < 0.56) return bldgSrgbToLinear(vec3(0.82, 0.85, 0.88));
    if (seed < 0.80) return bldgSrgbToLinear(vec3(0.93, 0.84, 0.74));
    return bldgSrgbToLinear(vec3(0.80, 0.86, 0.82));
  }
  if (archId == 4) {
    // High-rise glass curtain wall tint variation: teal, sapphire-slate, bronze-grey, silver-green
    if (seed < 0.28) return bldgSrgbToLinear(vec3(0.68, 0.92, 0.98));
    if (seed < 0.56) return bldgSrgbToLinear(vec3(0.72, 0.84, 1.00));
    if (seed < 0.80) return bldgSrgbToLinear(vec3(0.88, 0.84, 0.78));
    return bldgSrgbToLinear(vec3(0.78, 0.94, 0.88));
  }
  if (archId == 5) {
    // Informal limewash / weathered brick tint
    if (seed < 0.34) return bldgSrgbToLinear(vec3(0.88, 0.76, 0.64));
    if (seed < 0.67) return bldgSrgbToLinear(vec3(0.66, 0.80, 0.84));
    return bldgSrgbToLinear(vec3(0.86, 0.70, 0.66));
  }
  if (archId == 6) {
    // Industrial mill concrete / brick / steel
    return bldgSrgbToLinear(mix(vec3(0.86, 0.86, 0.88), vec3(0.96, 0.82, 0.74), seed));
  }
  if (archId == 7) {
    // Heritage landmark Porbandar sandstone
    return bldgSrgbToLinear(mix(vec3(0.94, 0.89, 0.80), vec3(1.00, 0.96, 0.88), seed));
  }
  if (archId == 8) {
    // Religious marble / clean sandstone (respectful, luminous)
    return bldgSrgbToLinear(mix(vec3(0.96, 0.94, 0.90), vec3(0.99, 0.97, 0.93), seed));
  }
  // Generic urban bay
  return bldgSrgbToLinear(mix(vec3(0.82, 0.84, 0.86), vec3(0.95, 0.89, 0.80), seed));
}

// Seeded shopfront canvas awning tint (generic colours, zero real brand logos)
vec3 bldgAwningColor(float seed) {
  float s = fract(seed * 7.31);
  if (s < 0.20) return bldgSrgbToLinear(vec3(0.76, 0.26, 0.22)); // maroon red
  if (s < 0.40) return bldgSrgbToLinear(vec3(0.14, 0.46, 0.48)); // coastal teal
  if (s < 0.60) return bldgSrgbToLinear(vec3(0.18, 0.36, 0.64)); // royal blue
  if (s < 0.80) return bldgSrgbToLinear(vec3(0.82, 0.48, 0.14)); // warm saffron-ochre
  return bldgSrgbToLinear(vec3(0.18, 0.44, 0.28));               // forest green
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

vec3 bldgRoofFallbackColor(int roofId, float seed) {
  if (roofId == 1) return bldgSrgbToLinear(mix(vec3(0.66, 0.30, 0.20), vec3(0.76, 0.38, 0.25), seed));
  if (roofId == 2) return bldgSrgbToLinear(mix(vec3(0.58, 0.32, 0.24), vec3(0.48, 0.43, 0.39), seed));
  if (roofId == 3) return bldgSrgbToLinear(mix(vec3(0.11, 0.33, 0.82), vec3(0.17, 0.42, 0.91), seed)); // blue tarp
  if (roofId == 4) return bldgSrgbToLinear(mix(vec3(0.50, 0.54, 0.58), vec3(0.58, 0.42, 0.34), seed));
  if (roofId == 5) return bldgSrgbToLinear(mix(vec3(0.68, 0.77, 0.70), vec3(0.86, 0.82, 0.74), seed));
  return bldgSrgbToLinear(mix(vec3(0.50, 0.52, 0.54), vec3(0.60, 0.61, 0.63), seed));
}

float bldgArchetypeFloorHeight(int archId) {
  if (archId == 0) return 3.4;
  if (archId == 1) return 4.2;
  if (archId == 2) return 3.0;
  if (archId == 3) return 3.2;
  if (archId == 4) return 3.5;
  if (archId == 5) return 2.7;
  if (archId == 6) return 4.2;
  if (archId == 7) return 4.4;
  if (archId == 8) return 4.5;
  return 3.2;
}

float bldgArchetypeCellWidthM(int archId) {
  // Each atlas cell depicts 2 window bays (4 panes for high-rise glass)
  if (archId == 4) return 6.4;
  if (archId == 5) return 4.8;
  if (archId == 2) return 5.8;
  if (archId == 1 || archId == 7) return 8.4;
  if (archId == 6) return 8.0;
  if (archId == 8) return 7.6;
  return 6.6;
}
`;
}

export const FACADE_FRAGMENT_COLOR = /* glsl */ `
int bArchId = int(clamp(floor(vArchetypeId + 0.5), 0.0, 9.0));
int bRoofId = int(clamp(floor(vRoofId + 0.5), 0.0, 5.0));
int bSrcId = int(clamp(floor(vHeightSource + 0.5), 0.0, 3.0));

vec3 bNrm = normalize(vBambaiyaLocalNormal);
bool bIsRoofFace = (BAMBAIYA_BLDG_GROUP == 1) || (BAMBAIYA_BLDG_GROUP == 2 && bNrm.y >= 0.65);

float bViewDist = length(vViewPosition);
float bDetailFade = 1.0 - smoothstep(320.0, 720.0, bViewDist);
float bSafeHeight = max(vBuildingHeight, 3.0);

float bWindowMask = 0.0;
float bWindowLit = 0.0;
float bTexRough = 0.84;
float bGlassFactor = 0.0;
float bBaseAo = 1.0;
float bBeaconGlow = 0.0;
float bNightWallUplight = 0.0;
vec3 bWindowEmitColor = vec3(1.0, 0.82, 0.46);
vec3 bSkyReflectHint = vec3(0.0);

if (uDebugColorMode == 1) {
  diffuseColor.rgb = bldgDebugArchetypeColor(bArchId);
} else if (uDebugColorMode == 2) {
  diffuseColor.rgb = bldgDebugHeightSourceColor(bSrcId);
} else if (bIsRoofFace) {
  vec3 rCol = bldgRoofFallbackColor(bRoofId, vBuildingSeed);
  vec2 roofUv = vBambaiyaLocalPos.xz * 0.085;
  if (bRoofId == 0) {
    vec4 flatRect = bldgCellRect(vec2(1.0, 3.0));
    vec3 flatTex = bldgSampleAtlasCell(uFacadeAlbedo, flatRect, roofUv.x, fract(roofUv.y), roofUv).rgb;
    vec4 flatMask = bldgSampleAtlasCell(uFacadeMask, flatRect, roofUv.x, fract(roofUv.y), roofUv);
    rCol = mix(rCol, flatTex * mix(0.86, 1.08, vBuildingSeed), 0.85 * bDetailFade + 0.35);
    bTexRough = mix(0.88, flatMask.b, 0.7);
  } else if (bRoofId == 1 || bRoofId == 2) {
    // Terracotta Mangalore tile top half of cell (2,3)
    vec4 roofRect = bldgCellRect(vec2(2.0, 3.0));
    float tileV = mix(0.54, 0.96, fract(roofUv.y * 1.4));
    vec3 tileTex = bldgSampleAtlasCell(uFacadeAlbedo, roofRect, roofUv.x * 1.4, tileV, roofUv).rgb;
    rCol = mix(rCol, tileTex * mix(0.88, 1.08, vBuildingSeed), 0.78);
    bTexRough = 0.84;
  } else if (bRoofId == 4) {
    // Galvanized corrugated sheet bottom half of cell (2,3)
    vec4 roofRect = bldgCellRect(vec2(2.0, 3.0));
    float corrV = mix(0.04, 0.46, fract(roofUv.y * 1.2));
    vec3 corrTex = bldgSampleAtlasCell(uFacadeAlbedo, roofRect, roofUv.x * 1.2, corrV, roofUv).rgb;
    rCol = mix(rCol, corrTex, 0.82);
    bTexRough = 0.56;
  } else if (bRoofId == 3) {
    // Monsoon blue tarp folds
    float fold = sin(vBambaiyaLocalPos.x * 2.2 + vBambaiyaLocalPos.z * 1.7) * 0.5 + 0.5;
    rCol *= 0.82 + 0.30 * fold;
    bTexRough = 0.36;
  } else if (bRoofId == 5) {
    // Respectful dome shading
    float rib = abs(sin(atan(vBambaiyaLocalPos.z, vBambaiyaLocalPos.x) * 8.0)) * 0.08;
    rCol *= 0.94 + rib;
    bTexRough = 0.58;
  }
  diffuseColor.rgb = rCol * mix(1.0, 0.68, uWetness);
} else {
  // ---- Wall Facade Evaluation ----
  float defaultFloorH = bldgArchetypeFloorHeight(bArchId);
  float cellW = bldgArchetypeCellWidthM(bArchId);

  // Tangent arc-length along polygon wall (detect metric UVs cleanly via screen-space derivative ratio)
  float wallUWorld = dot(vBambaiyaLocalPos.xz, vec2(-bNrm.z, bNrm.x));
  float uvToWorldScale = length(fwidth(vWallUv)) / max(length(fwidth(vBambaiyaLocalPos)), 1e-5);
  bool hasMetricUv = (uvToWorldScale > 0.35);
  float wallU = hasMetricUv ? vWallUv.x : wallUWorld;
  float hAboveBase = hasMetricUv ? max(vWallUv.y, 0.0) : max(vBambaiyaLocalPos.y, 0.0);

  // Additive _STOREY_COUNT with safe fallback
  float effStoreys = (vStoreyCount > 0.5)
    ? vStoreyCount
    : max(1.0, floor(bSafeHeight / defaultFloorH + 0.5));
  float floorH = clamp(bSafeHeight / effStoreys, 2.5, 5.2);

  // Additive _BASE_AO with safe contact-shadow fallback near plinth
  float aoFallback = mix(0.48, 1.0, smoothstep(0.0, 4.2, hAboveBase));
  bBaseAo = (vBaseAoAttr > 0.01) ? clamp(vBaseAoAttr, 0.45, 1.0) : aoFallback;

  // Additive _GROUND_FLOOR combined with metric band check so un-split legacy tiles still render shopfronts
  bool eligibleShopfront =
    (bArchId == 0 || bArchId == 1 || bArchId == 2 || bArchId == 3 || bArchId == 5 || bArchId == 9);
  bool isGroundFloorBand = eligibleShopfront && (bSafeHeight >= 5.5) && (
    (vGroundFloorFlag > 0.72 && hAboveBase <= 4.6) ||
    (hasMetricUv && hAboveBase <= 4.0)
  );

  // Fit clean integer cells horizontally if _FACADE_WIDTH is provided
  float segWidth = (vFacadeWidth > 0.25) ? vFacadeWidth : 0.0;
  float rawCellU = (segWidth > 2.4)
    ? (wallU / segWidth) * max(1.0, floor(segWidth / cellW + 0.5))
    : (wallU / cellW);
  float rawCellV = isGroundFloorBand
    ? clamp(hAboveBase / 4.0, 0.0, 1.0)
    : (hAboveBase / floorH);
  float localCellV = isGroundFloorBand ? rawCellV : fract(rawCellV);

  // Subtle parapet crown strip on tall Art Deco buildings (cleanly centered full top band)
  bool isDecoParapet = (bArchId == 0) && !isGroundFloorBand && (hAboveBase >= bSafeHeight - floorH);

  vec2 cellCoord = bldgArchetypeCell(bArchId);
  if (isGroundFloorBand) {
    cellCoord = (bArchId == 0 || bArchId == 1) ? vec2(3.0, 2.0) : vec2(2.0, 2.0);
  } else if (isDecoParapet) {
    cellCoord = vec2(0.0, 3.0);
  }

  vec4 rect = bldgCellRect(cellCoord);
  vec2 contUv = vec2(rawCellU, rawCellV);
  vec3 atlasCol = bldgSampleAtlasCell(uFacadeAlbedo, rect, rawCellU, localCellV, contUv).rgb;
  vec4 atlasMask = bldgSampleAtlasCell(uFacadeMask, rect, rawCellU, localCellV, contUv);

  float texWinMask = atlasMask.r;
  float texRough = atlasMask.b;
  float texRelief = atlasMask.a;

  // Apply per-building seed tint (keep dark glass panes & deep shutters richer than bright walls)
  vec3 archTint = bldgArchetypeTint(bArchId, vBuildingSeed);
  vec3 tintedAlbedo = atlasCol * mix(archTint, vec3(1.0), 0.16);

  // Colourful seeded canvas awning stripe band on standard ground-floor shopfronts
  if (isGroundFloorBand && bArchId != 0 && bArchId != 1 && localCellV >= 0.60 && localCellV <= 0.74) {
    tintedAlbedo = atlasCol * bldgAwningColor(vBuildingSeed);
  }

  // Subtle directional micro-shading from packed relief channel (eyebrows, cornices, window reveals)
  float sunAlign = clamp(dot(bNrm, normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0);
  float reliefShade = mix(0.76, 1.12, texRelief);
  tintedAlbedo *= mix(1.0, reliefShade, 0.55 + 0.25 * sunAlign);

  // Art Deco horizontal corner rounding shading hint (smooth falloff near edges of wall run)
  if (bArchId == 0 && segWidth > 3.0) {
    float edgeDistM = min(mod(abs(wallU), segWidth), segWidth - mod(abs(wallU), segWidth));
    float cornerSoft = smoothstep(0.0, 1.15, edgeDistM);
    tintedAlbedo *= mix(0.86, 1.04, cornerSoft);
  }

  // Monsoon vertical weathering & stain strip (intensifies with seed weathering + uWetness)
  float weatherSeed = fract(vBuildingSeed * 13.7 + 0.21);
  float stainWeight = (bArchId == 2 || bArchId == 5) ? 0.52 : ((bArchId == 3 || bArchId == 6) ? 0.36 : 0.18);
  stainWeight *= mix(0.55, 1.35, weatherSeed) * (0.65 + 0.55 * uWetness);
  vec4 stainRect = bldgCellRect(vec2(3.0, 3.0));
  vec2 stainContUv = vec2(wallU * 0.075, hAboveBase / bSafeHeight);
  float stainSample = bldgSampleAtlasCell(
    uFacadeAlbedo,
    stainRect,
    stainContUv.x,
    clamp(stainContUv.y, 0.0, 1.0),
    stainContUv
  ).r;
  float hRatio = clamp(hAboveBase / bSafeHeight, 0.0, 1.0);
  float stainHeightMask = smoothstep(0.65, 1.0, hRatio) * 0.72 + smoothstep(0.24, 0.0, hRatio) * 0.85 + 0.18;
  tintedAlbedo *= mix(1.0, mix(0.52, 1.0, stainSample), clamp(stainWeight * stainHeightMask, 0.0, 0.65));

  // Suppress window mask slightly at extreme horizon distance to prevent aliasing shimmer
  float crispWinMask = smoothstep(0.55, 0.88, texWinMask);
  bWindowMask = crispWinMask * bDetailFade;
  bGlassFactor = (bArchId == 4) ? mix(0.55, 1.0, crispWinMask) : bWindowMask;
  bTexRough = texRough;

  // Analytical sky reflection tint on glass panes (and curtain walls) without cubemap renders
  vec3 viewDirApprox = normalize(vec3(0.0, 0.18, 1.0));
  float fresnel = pow(1.0 - clamp(abs(dot(bNrm, viewDirApprox)), 0.0, 1.0), 2.5);
  vec3 skyCol = mix(uSkyHorizonColor, uSkyZenithColor, clamp(0.22 + hRatio * 0.48, 0.0, 1.0));
  bSkyReflectHint = skyCol * (0.28 + 0.45 * fresnel) * ((bArchId == 4) ? 0.85 : 0.42);
  tintedAlbedo = mix(tintedAlbedo, tintedAlbedo * 0.55 + bSkyReflectHint, bGlassFactor * (1.0 - 0.55 * uNightFactor));

  // ---- Per-room rich night window emissive lighting (using cell-space room indices, never bilinear mask G) ----
  float panesPerCell = (bArchId == 4) ? 4.0 : 2.0;
  float paneCol = floor(rawCellU * panesPerCell);
  float floorIdx = isGroundFloorBand ? -1.0 : floor(rawCellV);
  float roomRand = bldgHash12(vec2(
    paneCol * 1.37 + vBuildingSeed * 41.0,
    floorIdx * 2.19 + vBuildingSeed * 67.0
  ));
  float litChance = 0.28;
  if (bArchId == 4) litChance = 0.26;        // realistic sparse office towers at night
  else if (bArchId == 0) litChance = 0.34;   // Marine Drive Art Deco apartments
  else if (bArchId == 3) litChance = 0.32;   // mid-rise residential
  else if (bArchId == 2 || bArchId == 5) litChance = 0.30;
  else if (bArchId == 6) litChance = 0.16;
  else if (bArchId == 8) litChance = 0.28;
  if (isGroundFloorBand) litChance = 0.72;   // lively evening shopfronts

  bWindowLit = step(1.0 - litChance, roomRand) * step(0.15, crispWinMask);
  float roomIntensity = mix(0.45, 1.05, fract(roomRand * 17.3));

  // Mix warm incandescent (2700K), warm CFL (3500K), and cool office LED (6000K)
  // Authored rich enough to preserve warm golden hues under ACESFilmic tone mapping
  vec3 warmIncand = vec3(1.00, 0.54, 0.16);
  vec3 warmCfl = vec3(0.98, 0.76, 0.42);
  vec3 coolLed = vec3(0.56, 0.78, 1.00);
  float tempRoll = fract(roomRand * 31.7 + paneCol * 0.37);
  if (bArchId == 4) {
    // Towers skew toward cool LED & warm-white office glow
    bWindowEmitColor = mix(warmCfl, coolLed, smoothstep(0.25, 0.72, tempRoll));
  } else if (bArchId == 8 || bArchId == 7 || bArchId == 1) {
    // Heritage & religious favour dignified warm amber/gold
    bWindowEmitColor = mix(warmIncand, warmCfl, tempRoll * 0.55);
  } else {
    bWindowEmitColor = (tempRoll < 0.52)
      ? warmIncand
      : ((tempRoll < 0.80) ? warmCfl : coolLed);
  }
  bWindowEmitColor *= roomIntensity;

  // Subtle vertical blind/curtain fade inside lit pane so rooms feel lived-in
  float interiorDim = mix(0.72, 1.0, clamp(atlasCol.r * 2.5 + 0.55, 0.0, 1.0));
  bWindowEmitColor *= interiorDim;

  // Gentle architectural night silhouette / uplight so dark buildings never collapse to pitch black
  if (bArchId == 7 || bArchId == 1 || bArchId == 8) {
    bNightWallUplight = 0.20 * (1.0 - smoothstep(0.0, 0.78, hRatio)) + 0.07;
  } else if (bArchId == 0) {
    bNightWallUplight = 0.11 + 0.06 * smoothstep(0.75, 1.0, hRatio);
  } else {
    bNightWallUplight = 0.065;
  }

  // Tall high-rise blinking red aviation warning beacons near parapet (> 60 m)
  if (vBuildingHeight > 60.0 && hAboveBase > bSafeHeight - 2.6) {
    float edgeMod = abs(fract(wallU * 0.08) - 0.5);
    float dotSpot = (1.0 - smoothstep(0.03, 0.09, edgeMod)) * smoothstep(bSafeHeight - 2.6, bSafeHeight - 0.8, hAboveBase);
    float blink = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(uTimeSec * 2.8 + vBuildingSeed * 12.56));
    bBeaconGlow = dotSpot * blink * mix(0.25, 1.0, uNightFactor);
  }

  // Apply vertical contact AO darkening + monsoon wetness darkening
  diffuseColor.rgb = tintedAlbedo * bBaseAo * mix(1.0, mix(0.74, 0.90, bGlassFactor), uWetness);
}
`;

export const FACADE_FRAGMENT_ROUGHNESS = /* glsl */ `
if (uDebugColorMode == 0) {
  if (bIsRoofFace) {
    roughnessFactor = mix(bTexRough, max(bTexRough * 0.42, 0.12), uWetness);
  } else {
    float wallR = mix(bTexRough, 0.11, bGlassFactor);
    roughnessFactor = mix(wallR, max(wallR * 0.48, 0.08), uWetness);
  }
}
`;

export const FACADE_FRAGMENT_METALNESS = /* glsl */ `
if (uDebugColorMode == 0) {
  if (bIsRoofFace) {
    metalnessFactor = (bRoofId == 4) ? 0.46 : 0.04;
  } else {
    float baseM = (bArchId == 4) ? 0.38 : 0.05;
    metalnessFactor = mix(baseM, 0.28, bGlassFactor);
  }
}
`;

export const FACADE_FRAGMENT_EMISSIVE = /* glsl */ `
if (uDebugColorMode == 0 && !bIsRoofFace) {
  // Lit apartment / office / shopfront windows (balanced so golden amber stays rich under ACESFilmic)
  totalEmissiveRadiance += bWindowEmitColor * bWindowMask * bWindowLit * uNightFactor * 0.92;

  // Warm heritage/Art Deco uplight + subtle city night-sky bounce so silhouettes stay crisp
  vec3 upliftCol = (bArchId == 1 || bArchId == 7 || bArchId == 8)
    ? vec3(0.95, 0.74, 0.46)
    : vec3(0.46, 0.56, 0.78);
  totalEmissiveRadiance += diffuseColor.rgb * upliftCol * (bNightWallUplight * uNightFactor);

  // Red blinking aviation beacon on towers > 60 m
  totalEmissiveRadiance += vec3(1.0, 0.12, 0.06) * (bBeaconGlow * 2.2);
} else if (uDebugColorMode == 0 && bIsRoofFace) {
  // Subtle night-sky bounce on roofs so skylines separate from dark sky
  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.32, 0.40, 0.58) * (0.06 * uNightFactor);
}
`;
