import * as THREE from 'three';
import type { RoadSurfaceKind } from '../core/worldInterfaces.ts';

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

export const ROAD_VERTEX_PREAMBLE = /* glsl */ `
varying vec3 vRoadLocalPos;
varying vec3 vRoadWorldPos;
varying vec3 vRoadWorldNormal;
varying vec2 vRoadUv;
`;

export const ROAD_VERTEX_BODY = /* glsl */ `
vRoadLocalPos = transformed;
vec4 rWp = modelMatrix * vec4(transformed, 1.0);
vRoadWorldPos = rWp.xyz;
vRoadWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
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
uniform float uNightFactor;

varying vec3 vRoadLocalPos;
varying vec3 vRoadWorldPos;
varying vec3 vRoadWorldNormal;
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
float rGrain = roadNoise(vRoadWorldPos.xz * 1.15);
float rMacro = roadNoise(vRoadWorldPos.xz * 0.11);
float rPuddle = smoothstep(0.50, 0.74, roadNoise(vRoadWorldPos.xz * 0.085)) * uWetness;
float rPatchMask = 0.0;

#if BAMBAIYA_ROAD_KIND == 0 || BAMBAIYA_ROAD_KIND == 1 || BAMBAIYA_ROAD_KIND == 4
  float across = fract(vRoadUv.x);
  float distFade = 1.0 - smoothstep(180.0, 440.0, length(vViewPosition));

  // Asphalt wear + darker polished wheel-track ruts
  float trackL = exp(-pow((across - 0.28) / 0.085, 2.0));
  float trackR = exp(-pow((across - 0.72) / 0.085, 2.0));
  float wheelWear = (trackL + trackR) * 0.20;
  diffuseColor.rgb *= (0.86 + 0.22 * rGrain) * (0.94 + 0.14 * rMacro) * (1.0 - wheelWear);

  // Sparse darker tar repair patches along older Mumbai asphalt
  float patchCell = roadHash12(floor(vec2(vRoadUv.x * 2.0, vRoadUv.y * 0.055)));
  rPatchMask = smoothstep(0.76, 0.88, patchCell * roadNoise(vRoadWorldPos.xz * 0.35 + 4.1));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.56, rPatchMask * 0.65 * distFade);

  // Faded weathered road markings (amber dashed centreline + worn white shoulder lines)
  float paintWear = 0.68 + 0.32 * roadNoise(vRoadWorldPos.xz * 0.9);
  float centerBand = 1.0 - smoothstep(0.014, 0.032, abs(across - 0.5));
  float dash = step(0.45, fract(vRoadUv.y * 0.135));
  float edgeLines = (1.0 - smoothstep(0.011, 0.025, abs(across - 0.065))) +
                    (1.0 - smoothstep(0.011, 0.025, abs(across - 0.935)));
  vec3 paintCol = vec3(0.86, 0.85, 0.78);
  vec3 yellowCenter = vec3(0.92, 0.74, 0.20);
  diffuseColor.rgb = mix(diffuseColor.rgb, yellowCenter, centerBand * dash * 0.74 * paintWear * distFade);
  diffuseColor.rgb = mix(diffuseColor.rgb, paintCol, clamp(edgeLines, 0.0, 1.0) * 0.62 * paintWear * distFade);

  // Deterministic cast-iron manhole decals spaced every ~34 m
  float mhCellY = floor(vRoadUv.y / 34.0);
  float mhLocalY = fract(vRoadUv.y / 34.0) * 34.0 - 17.0;
  float mhShift = (roadHash12(vec2(mhCellY, 3.7)) - 0.5) * 0.42;
  float mhDist = length(vec2((across - (0.5 + mhShift)) * 8.0, mhLocalY));
  float mhMask = (1.0 - smoothstep(0.32, 0.42, mhDist)) * distFade;
  float mhRing = smoothstep(0.24, 0.30, mhDist) * (1.0 - smoothstep(0.32, 0.38, mhDist)) * distFade;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.10, 0.10), mhMask * 0.82);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.20, 0.18), mhRing * 0.55);

  // Subtle wet monsoon darkening & soft warm night sky/lamp bounce on wet roads
  diffuseColor.rgb *= mix(1.0, 0.54, uWetness);
  diffuseColor.rgb += vec3(0.055, 0.036, 0.016) * uNightFactor * (0.35 + 0.65 * rPuddle);
#elif BAMBAIYA_ROAD_KIND == 2
  // Vertical kerb riser faces get classic Mumbai yellow/black kerb bands
  if (abs(vRoadWorldNormal.y) < 0.5) {
    float stripe = step(0.5, fract(vRoadUv.y * 0.62));
    float grime = 0.72 + 0.28 * rGrain;
    vec3 kerbYellow = vec3(0.88, 0.68, 0.12) * grime;
    vec3 kerbBlack = vec3(0.10, 0.11, 0.13) * grime;
    diffuseColor.rgb = mix(kerbBlack, kerbYellow, stripe);
    diffuseColor.rgb *= mix(1.0, 0.66, uWetness);
  } else {
    // Mumbai interlocking paver blocks
    vec2 paver = abs(fract(vRoadWorldPos.xz * 2.2) - 0.5);
    float joint = smoothstep(0.42, 0.49, max(paver.x, paver.y));
    diffuseColor.rgb *= (0.90 + 0.16 * rGrain) * (1.0 - 0.20 * joint);
    diffuseColor.rgb *= mix(1.0, 0.64, uWetness);
  }
#elif BAMBAIYA_ROAD_KIND == 3
  // Slightly skewed & weathered Mumbai zebra crosswalk stripes
  float skewU = vRoadUv.x + (vRoadUv.y * 0.045);
  float stripe = step(0.44, fract(skewU * 5.0));
  float wear = 0.74 + 0.26 * roadNoise(vRoadWorldPos.xz * 1.6);
  vec3 zebraBase = vec3(0.14, 0.16, 0.19) * (0.88 + 0.18 * rGrain);
  vec3 zebraWhite = vec3(0.88, 0.87, 0.82) * wear;
  diffuseColor.rgb = mix(zebraBase, zebraWhite, stripe);
  diffuseColor.rgb *= mix(1.0, 0.60, uWetness);
#elif BAMBAIYA_ROAD_KIND == 5
  // Bridge pier dampness & moss tint at base
  float damp = smoothstep(2.8, 0.0, vRoadLocalPos.y);
  diffuseColor.rgb *= (0.86 + 0.20 * rGrain) * (1.0 - 0.28 * damp);
  diffuseColor.rgb *= mix(1.0, 0.70, uWetness);
#elif BAMBAIYA_ROAD_KIND == 6
  // Railway ballast + weathered sleepers + twin steel rails
  float railU = fract(vRoadUv.x);
  float rails = (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.30))) +
                (1.0 - smoothstep(0.015, 0.03, abs(railU - 0.70)));
  float sleepers = step(0.65, fract(vRoadUv.y * 1.4));
  vec3 bed = mix(vec3(0.28, 0.26, 0.24), vec3(0.19, 0.15, 0.13), sleepers * 0.65);
  diffuseColor.rgb = mix(bed * (0.85 + 0.28 * rGrain), vec3(0.64, 0.66, 0.70), clamp(rails, 0.0, 1.0));
#endif
`;

export const ROAD_FRAGMENT_ROUGHNESS = /* glsl */ `
#if BAMBAIYA_ROAD_KIND == 0 || BAMBAIYA_ROAD_KIND == 1 || BAMBAIYA_ROAD_KIND == 3 || BAMBAIYA_ROAD_KIND == 4
  float wetBase = mix(roughnessFactor, 0.30, uWetness);
  float tarSmooth = mix(wetBase, 0.42, rPatchMask * 0.6);
  roughnessFactor = mix(tarSmooth, 0.055, rPuddle);
#elif BAMBAIYA_ROAD_KIND == 2 || BAMBAIYA_ROAD_KIND == 5
  roughnessFactor = mix(roughnessFactor, 0.40, uWetness);
#endif
`;

export interface RoadUniforms {
  readonly uWetness: { value: number };
  readonly uNightFactor: { value: number };
}

export function createRoadMaterial(
  surface: RoadSurfaceKind,
  uniforms: RoadUniforms,
): THREE.MeshStandardMaterial {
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
  mat.customProgramCacheKey = () => `bambaiya-road-m7-${surface}`;
  const preamble = buildRoadFragmentPreamble(surface);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = uniforms.uWetness;
    shader.uniforms.uNightFactor = uniforms.uNightFactor;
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
  return mat;
}
