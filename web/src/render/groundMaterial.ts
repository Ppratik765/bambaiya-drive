import * as THREE from 'three';

export const GROUND_ATLAS_URL = './textures/ground-atlas.png';

/**
 * Fallback 1x1 neutral white texture so shader branching stays well-defined
 * before the PNG finishes loading (or in headless/Node Vitest runs).
 */
export function createFallbackGroundAtlasTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lazily load the deterministic 1024x512 ground detail atlas (4x2 seamless 256x256 slots).
 * Safe in Node/Vitest where `Image` / `HTMLCanvasElement` are unavailable.
 */
export function loadGroundAtlasTexture(
  url: string = GROUND_ATLAS_URL,
  onReady?: (tex: THREE.Texture) => void,
): THREE.Texture | null {
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const loader = new THREE.TextureLoader();
  const tex = loader.load(
    url,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.wrapS = THREE.ClampToEdgeWrapping;
      loaded.wrapT = THREE.ClampToEdgeWrapping;
      loaded.flipY = false;
      loaded.generateMipmaps = true;
      loaded.minFilter = THREE.LinearMipmapLinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      loaded.needsUpdate = true;
      onReady?.(loaded);
    },
    undefined,
    () => {
      // Keep fallback color shader active if atlas fails to fetch in offline/fixture tests.
    },
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export const TERRAIN_VERTEX_PREAMBLE = /* glsl */ `
attribute float _GROUND_CLASS;
attribute vec4 _GROUND_BLEND;
attribute float _SHORE_DIST;
attribute float _BASE_AO;

varying vec3 vTerrainLocalPos;
varying vec3 vTerrainWorldPos;
varying float vGroundClass;
varying vec4 vGroundBlend;
varying float vShoreDist;
varying float vBaseAo;
`;

export const TERRAIN_VERTEX_BODY = /* glsl */ `
vTerrainLocalPos = transformed;
vec4 tWp = modelMatrix * vec4(transformed, 1.0);
vTerrainWorldPos = tWp.xyz;
vGroundClass = _GROUND_CLASS;
vGroundBlend = _GROUND_BLEND;
vShoreDist = _SHORE_DIST;
vBaseAo = _BASE_AO;
`;

export const TERRAIN_FRAGMENT_PREAMBLE = /* glsl */ `
uniform float uWetness;
uniform float uHasGroundAtlas;
uniform float uHasMacroMap;
uniform sampler2D uGroundAtlas;

varying vec3 vTerrainLocalPos;
varying vec3 vTerrainWorldPos;
varying float vGroundClass;
varying vec4 vGroundBlend;
varying float vShoreDist;
varying float vBaseAo;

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

// Sample a single 256x256 slot inside the 4x2 (1024x512) ground-atlas.png with half-texel clamp
// and explicit clamped gradients to eliminate mipmap-wrap grid seams across fract() boundaries.
vec3 sampleGroundSlot(int slotIdx, vec2 worldUv) {
  float col = mod(float(slotIdx), 4.0);
  float row = floor(float(slotIdx) / 4.0);
  vec2 cellSize = vec2(0.25, 0.5);
  vec2 halfTexel = vec2(0.5 / 1024.0, 0.5 / 512.0);
  vec2 innerSpan = cellSize - 2.0 * halfTexel;
  vec2 fuv = fract(worldUv);
  vec2 localUv = clamp(fuv, vec2(0.008), vec2(0.992));
  vec2 atlasUv = vec2(col, row) * cellSize + halfTexel + localUv * innerSpan;
  vec2 dx = clamp(dFdx(worldUv) * innerSpan, vec2(-0.04), vec2(0.04));
  vec2 dy = clamp(dFdy(worldUv) * innerSpan, vec2(-0.04), vec2(0.04));
  return textureGrad(uGroundAtlas, atlasUv, dx, dy).rgb;
}

// Dual-scale sampling suppresses visible tiling at both street level and aerial views.
vec3 sampleGroundClassColor(int slotIdx, vec2 worldXZ) {
  vec3 fallbackCol = vec3(0.42, 0.40, 0.37);
  if (slotIdx == 1) fallbackCol = vec3(0.14, 0.34, 0.11);
  else if (slotIdx == 2) fallbackCol = vec3(0.18, 0.38, 0.12);
  else if (slotIdx == 3) fallbackCol = vec3(0.56, 0.46, 0.30);
  else if (slotIdx == 4) fallbackCol = vec3(0.22, 0.18, 0.13);
  else if (slotIdx == 5) fallbackCol = vec3(0.46, 0.42, 0.37);
  else if (slotIdx == 6) fallbackCol = vec3(0.20, 0.18, 0.17);
  else if (slotIdx == 7) fallbackCol = vec3(0.36, 0.24, 0.16);

  if (uHasGroundAtlas < 0.5) {
    return fallbackCol;
  }
  vec3 nearS = sampleGroundSlot(slotIdx, worldXZ * 0.062);
  vec3 farS = sampleGroundSlot(slotIdx, worldXZ * 0.017 + vec2(0.37, 0.61));
  return mix(nearS, farS, 0.42);
}
`;

export const TERRAIN_FRAGMENT_COLOR = /* glsl */ `
float tNoiseFine = terrainValueNoise(vTerrainWorldPos.xz * 0.24);
float tNoiseCoarse = terrainValueNoise(vTerrainWorldPos.xz * 0.042);
float tMicro = 0.90 + 0.20 * (tNoiseFine * 0.6 + tNoiseCoarse * 0.4);

// Detect whether ADR-0008 vertex attributes exist on this geometry (missing attrs default to 0,0,0,1).
bool tHasBakedAttrs = (vBaseAo > 0.05) || (vGroundClass > 0.5) || (vShoreDist > 0.05);
vec3 tMacroCol = diffuseColor.rgb;
float tBaseAo = 1.0;
float tWetShore = 0.0;
float tGrassFactor = 0.0;

if (tHasBakedAttrs) {
  int gCls = int(clamp(floor(vGroundClass + 0.5), 0.0, 7.0));
  tBaseAo = clamp(vBaseAo, 0.35, 1.0);

  vec3 builtUpCol = sampleGroundClassColor(0, vTerrainWorldPos.xz);
  vec3 grassSlotCol = sampleGroundClassColor(gCls == 2 ? 2 : 1, vTerrainWorldPos.xz);
  vec3 sandSlotCol = sampleGroundClassColor(gCls == 4 ? 4 : 3, vTerrainWorldPos.xz);
  vec3 pavedSlotCol = sampleGroundClassColor(5, vTerrainWorldPos.xz);
  vec3 dirtSlotCol = sampleGroundClassColor(gCls == 6 ? 6 : 7, vTerrainWorldPos.xz);

  // Softly blend classes across tile edges using _GROUND_BLEND (grass, sand, paved, industrial_dirt)
  float wGrass = clamp(vGroundBlend.x, 0.0, 1.0);
  float wSand = clamp(vGroundBlend.y, 0.0, 1.0);
  float wPaved = clamp(vGroundBlend.z, 0.0, 1.0);
  float wDirt = clamp(vGroundBlend.w, 0.0, 1.0);
  float wSum = wGrass + wSand + wPaved + wDirt;
  float wBuilt = max(0.0, 1.0 - wSum);

  vec3 groundCol = builtUpCol * wBuilt
    + grassSlotCol * wGrass
    + sandSlotCol * wSand
    + pavedSlotCol * wPaved
    + dirtSlotCol * wDirt;
  groundCol /= max(1.0, wBuilt + wSum);

  // Ensure explicit park_grass / maidan_turf vertices read vividly green even at distance
  if (gCls == 1 || gCls == 2) {
    groundCol = mix(groundCol, grassSlotCol, 0.55);
    tGrassFactor = max(wGrass, 0.85);
  } else {
    tGrassFactor = wGrass;
  }

  // Wet-sand darkening along tide line (_SHORE_DIST < 14 m)
  tWetShore = (1.0 - smoothstep(0.0, 14.0, vShoreDist)) * smoothstep(2.8, 0.4, vTerrainWorldPos.y);
  if (gCls == 4) {
    tWetShore = max(tWetShore, 0.72);
  }
  vec3 wetSandCol = sampleGroundClassColor(4, vTerrainWorldPos.xz);
  groundCol = mix(groundCol, wetSandCol * 0.72, tWetShore * 0.85);

  // Blend Sentinel-2 macrocolor subtly in urban zones only; keep L0 and L1 seamless (zero corner notch!)
  if (uHasMacroMap > 0.5) {
    float macroInfluence = mix(0.24, 0.04, tGrassFactor);
    groundCol = mix(groundCol, tMacroCol, macroInfluence);
  }

  // Slight monsoon richness boost on green maidans & parks
  groundCol = mix(groundCol, groundCol * vec3(0.86, 1.06, 0.82), tGrassFactor * 0.35);

  diffuseColor.rgb = groundCol;
} else {
  // Safe fallback for older tiles lacking ADR-0008 attrs: match L0 & L1 warm neutral urban tone
  vec3 urbanBase = sampleGroundClassColor(0, vTerrainWorldPos.xz);
  diffuseColor.rgb = (uHasMacroMap > 0.5) ? mix(urbanBase, tMacroCol, 0.55) : urbanBase;
}

diffuseColor.rgb *= tMicro * tBaseAo * mix(1.0, 0.64, uWetness);
`;

export const TERRAIN_FRAGMENT_ROUGHNESS = /* glsl */ `
float tPuddle = smoothstep(0.56, 0.78, tNoiseCoarse) * uWetness;
float tBaseRough = mix(0.94, 0.86, tGrassFactor);
roughnessFactor = mix(tBaseRough, 0.20, max(tPuddle, tWetShore * 0.85));
`;

export interface TerrainUniforms {
  readonly uWetness: { value: number };
  readonly uHasGroundAtlas: { value: number };
  readonly uHasMacroMap: { value: number };
  readonly uGroundAtlas: { value: THREE.Texture };
}

/**
 * Create a MeshStandardMaterial for terrain tiles (`l0` with macrocolor or `l1` without).
 * Both share the exact same fallback base color when `_GROUND_CLASS` is absent so L0/L1
 * tile boundaries never exhibit a sharp square corner notch.
 */
export function createTerrainStandardMaterial(
  macroTexture: THREE.Texture | null,
  uniforms: TerrainUniforms,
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
  const cacheKey = hasMacro ? 'bambaiya-terrain-mapped-m7' : 'bambaiya-terrain-plain-m7';
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = uniforms.uWetness;
    shader.uniforms.uHasGroundAtlas = uniforms.uHasGroundAtlas;
    shader.uniforms.uHasMacroMap = { value: hasMacro ? 1.0 : 0.0 };
    shader.uniforms.uGroundAtlas = uniforms.uGroundAtlas;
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
