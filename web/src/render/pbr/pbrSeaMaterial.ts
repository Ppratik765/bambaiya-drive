import * as THREE from 'three';
import { PBR_COMMON_GLSL } from './pbrCommon.glsl.ts';
import { M7R_PASS_FORWARD_TRANSPARENT, type PbrSharedUniforms } from './pbrTypes.ts';

function createFallbackProbeTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([120, 165, 215, 255]), 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const FALLBACK_ENV_PROBE = createFallbackProbeTexture();

export const PBR_SEA_VERT = /* glsl */ `
in float _SHORE_DIST;

out vec3 vWorldPos;
out vec2 vWaterUv;
out float vShoreDist;

void main() {
  vWaterUv = uv;
  vShoreDist = _SHORE_DIST;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const PBR_SEA_FRAG = /* glsl */ `
precision highp float;

out vec4 fragColor;

uniform float uTimeSec;
uniform float uWetness;
uniform float uNightFactor;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSkyZenithColor;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform sampler2D uEnvProbe;
uniform float uHasEnvProbe;

in vec3 vWorldPos;
in vec2 vWaterUv;
in float vShoreDist;

${PBR_COMMON_GLSL}

// Sample equirectangular environment probe (with procedural sky fallback when unset).
vec3 sampleSeaReflection(vec3 dir, vec3 horizonCol, vec3 zenithCol) {
  vec3 res = mix(horizonCol, zenithCol, pow(clamp(dir.y * 1.15, 0.0, 1.0), 0.65));
  if (uHasEnvProbe > 0.5) {
    float invTwoPi = 0.15915494;
    float invPi = 0.31830989;
    float u = atan(dir.z, dir.x) * invTwoPi + 0.5;
    float v = asin(clamp(dir.y, -1.0, 1.0)) * invPi + 0.5;
    res = textureLod(uEnvProbe, vec2(u, v), 0.0).rgb;
  }
  return res;
}

// 6-octave non-collinear Gerstner-inspired slope evaluator (zero parallel wave stripes).
vec3 evalPbrSeaNormal(vec2 p, float t, float chop, float distFade) {
  vec2 warp = vec2(
    pbrValueNoise(p * 0.018 + vec2(t * 0.04, -t * 0.02)),
    pbrValueNoise(p * 0.018 + vec2(-t * 0.03, t * 0.05) + 17.3)
  ) * 6.5;
  vec2 wp = p + warp;

  float dx = 0.0;
  float dz = 0.0;

  float p1 = dot(wp, vec2(0.11, 0.08)) + t * 1.15;
  dx += 0.040 * 0.11 * cos(p1) * 4.0;
  dz += 0.040 * 0.08 * cos(p1) * 4.0;

  float p2 = dot(wp, vec2(-0.09, 0.16)) + t * 1.55;
  dx += 0.036 * -0.09 * cos(p2) * 3.8;
  dz += 0.036 * 0.16 * cos(p2) * 3.8;

  float p3 = dot(wp, vec2(0.27, -0.19)) + t * 2.15;
  dx += 0.028 * 0.27 * cos(p3) * 2.2;
  dz += 0.028 * -0.19 * cos(p3) * 2.2;

  float p4 = dot(wp, vec2(-0.34, -0.28)) - t * 2.65;
  dx += 0.022 * -0.34 * cos(p4) * 1.8;
  dz += 0.022 * -0.28 * cos(p4) * 1.8;

  float p5 = dot(p + warp * 0.35, vec2(0.73, 0.54)) + t * 3.45;
  float p6 = dot(p - warp * 0.25, vec2(-0.62, 0.85)) - t * 3.90;
  dx += (0.024 * cos(p5) - 0.020 * cos(p6)) * distFade;
  dz += (0.018 * cos(p5) + 0.025 * cos(p6)) * distFade;

  float nA = pbrValueNoise(p * 0.075 + vec2(t * 0.18, -t * 0.11));
  float nB = pbrValueNoise(p * 0.075 + vec2(0.2, 0.0) + vec2(t * 0.18, -t * 0.11));
  float nC = pbrValueNoise(p * 0.075 + vec2(0.0, 0.2) + vec2(t * 0.18, -t * 0.11));
  dx += (nB - nA) * 0.38;
  dz += (nC - nA) * 0.38;

  float amp = chop * (0.45 + 0.55 * distFade);
  vec3 res = normalize(vec3(-dx * amp, 1.0, -dz * amp));
  return res;
}

void main() {
  vec2 p = vWorldPos.xz;
  float dist = length(cameraPosition - vWorldPos);
  float distFade = 1.0 - smoothstep(140.0, 900.0, dist);
  float chop = 0.88 + 0.85 * uWetness;

  vec3 N = evalPbrSeaNormal(p, uTimeSec, chop, distFade);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunDir);
  vec3 M = normalize(uMoonDir);

  float ndotv = max(dot(N, V), 0.001);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.6);

  bool hasShoreAttr = vShoreDist > 0.01;
  float coastalFactor = hasShoreAttr ? (1.0 - smoothstep(0.0, 95.0, vShoreDist)) : 0.0;
  float shallowFactor = hasShoreAttr ? (1.0 - smoothstep(0.0, 26.0, vShoreDist)) : 0.0;

  // Depth absorption tinting: murky green-brown Mumbai coastline -> deep sapphire Arabian Sea
  vec3 deepDay = vec3(0.018, 0.115, 0.245);
  vec3 coastalDay = vec3(0.095, 0.195, 0.165);
  vec3 deepNight = vec3(0.014, 0.042, 0.095);
  vec3 coastalNight = vec3(0.025, 0.055, 0.078);
  vec3 deepMonsoon = vec3(0.055, 0.115, 0.155);
  vec3 coastalMonsoon = vec3(0.115, 0.145, 0.120);

  vec3 baseDay = mix(deepDay, coastalDay, coastalFactor * 0.92);
  vec3 baseNight = mix(deepNight, coastalNight, coastalFactor * 0.75);
  vec3 baseMonsoon = mix(deepMonsoon, coastalMonsoon, coastalFactor * 0.85);

  vec3 waterBody = mix(baseDay, baseNight, uNightFactor);
  waterBody = mix(waterBody, baseMonsoon, uWetness * 0.72);

  // Fresnel reflection via equirectangular probe (or procedural sky fallback)
  vec3 R = reflect(-V, N);
  vec3 reflCol = sampleSeaReflection(R, uSkyHorizonColor, uSkyZenithColor);
  vec3 color = mix(waterBody, reflCol, clamp(fresnel * (0.80 + 0.12 * (1.0 - uNightFactor)), 0.0, 0.92));

  // Crisp sun glitter across Marine Drive / Back Bay sunset horizon
  float sunAbove = smoothstep(-0.08, 0.05, L.y);
  float specTight = pow(max(dot(R, L), 0.0), 220.0) * 4.2;
  float specMid = pow(max(dot(R, L), 0.0), 36.0) * 0.70;
  float specWide = pow(max(dot(R, L), 0.0), 8.0) * 0.14;
  color += uSunColor * (specTight + specMid + specWide) * sunAbove * (1.0 - 0.62 * uWetness);

  // Silver-blue moonlight glitter + warm Queen's Necklace coastal bounce
  float moonAbove = smoothstep(0.02, 0.25, M.y) * uNightFactor;
  float moonTight = pow(max(dot(R, M), 0.0), 150.0) * 1.7;
  float moonSoft = pow(max(dot(R, M), 0.0), 24.0) * 0.28;
  color += vec3(0.76, 0.87, 1.0) * (moonTight + moonSoft) * moonAbove * (1.0 - 0.55 * uWetness);
  color += vec3(0.45, 0.28, 0.12) * uNightFactor * coastalFactor * 0.18;

  // Lacy animated shoreline foam along _SHORE_DIST
  if (hasShoreAttr && shallowFactor > 0.01) {
    float wavePhase = vShoreDist * 0.72 - uTimeSec * 2.1 + pbrValueNoise(p * 0.14 + uTimeSec * 0.2) * 3.4;
    float surfBand = smoothstep(0.42, 0.92, sin(wavePhase)) * shallowFactor;
    float laceNoise = pbrValueNoise(p * 0.85 - vec2(uTimeSec * 0.25, uTimeSec * 0.15));
    float shoreLip = (1.0 - smoothstep(0.0, 5.5, vShoreDist)) * (0.55 + 0.45 * laceNoise);
    float foam = clamp(surfBand * laceNoise * 0.85 + shoreLip * 0.95, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.84, 0.89, 0.88), vec3(0.42, 0.48, 0.54), uNightFactor * 0.78);
    color = mix(color, foamCol, foam * (0.72 + 0.20 * uWetness));
  }

  // Monsoon offshore whitecaps
  float whitecapNoise = pbrValueNoise(p * 0.22 + vec2(uTimeSec * 0.45, -uTimeSec * 0.35));
  float crest = smoothstep(0.74, 0.96, whitecapNoise) * uWetness * distFade;
  color = mix(color, vec3(0.74, 0.81, 0.86), crest * 0.34);

  // Seamless horizon haze blend matched to sky horizon
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  float horizonBlend = smoothstep(0.32, 0.95, fogFactor);
  vec3 hazeTarget = mix(uFogColor, uSkyHorizonColor, 0.65 + 0.35 * horizonBlend);
  color = mix(color, hazeTarget, clamp(fogFactor, 0.0, 1.0));

  float alpha = hasShoreAttr ? mix(0.82, 1.0, smoothstep(0.0, 2.5, vShoreDist)) : 1.0;
  fragColor = vec4(color, alpha);
}
`;

/**
 * Create the upgraded Arabian Sea `ShaderMaterial` (`forward-transparent` pass).
 * Samples an optional equirectangular reflection probe texture (`uEnvProbe`) when provided
 * by `DeferredPipeline` or Phase B HDRI loading.
 */
export function createPbrSeaMaterial(
  shared: PbrSharedUniforms,
  envProbeRef?: { value: THREE.Texture | null },
): THREE.ShaderMaterial {
  const initialProbe = envProbeRef?.value ?? FALLBACK_ENV_PROBE;
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: PBR_SEA_VERT,
    fragmentShader: PBR_SEA_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    uniforms: {
      uTimeSec: shared.uTimeSec,
      uWetness: shared.uWetness,
      uNightFactor: shared.uNightFactor,
      uSunDir: shared.uSunDir,
      uSunColor: shared.uSunColor,
      uMoonDir: shared.uMoonDir,
      uSkyHorizonColor: shared.uSkyHorizonColor,
      uSkyZenithColor: shared.uSkyZenithColor,
      uFogColor: shared.uFogColor,
      uFogDensity: shared.uFogDensity,
      uEnvProbe: { value: initialProbe },
      uHasEnvProbe: { value: envProbeRef?.value ? 1.0 : 0.0 },
    },
  });
  mat.name = 'm7r-pbr-sea';
  mat.userData.m7rPass = M7R_PASS_FORWARD_TRANSPARENT;
  mat.userData.m7rGbuffer = false;
  return mat;
}

/**
 * Helper to update the equirectangular reflection probe texture on a `createPbrSeaMaterial` material.
 */
export function setPbrSeaEnvironmentProbe(
  material: THREE.ShaderMaterial,
  tex: THREE.Texture | null,
): void {
  const probeUniform = material.uniforms.uEnvProbe;
  const hasUniform = material.uniforms.uHasEnvProbe;
  if (probeUniform) {
    probeUniform.value = tex ?? FALLBACK_ENV_PROBE;
  }
  if (hasUniform) {
    hasUniform.value = tex ? 1.0 : 0.0;
  }
}

/**
 * Create the far Arabian Sea plane with offshore `_SHORE_DIST = 250 m` routed to
 * `forward-transparent` so it composites cleanly against G-buffer hardware depth.
 */
export function createPbrSeaPlaneMesh(material: THREE.ShaderMaterial, sizeM = 28000): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(sizeM, sizeM, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  const vertCount = geometry.getAttribute('position').count;
  geometry.setAttribute(
    '_SHORE_DIST',
    new THREE.BufferAttribute(new Float32Array(vertCount).fill(250), 1),
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'bambaiya-arabian-sea-pbr';
  mesh.userData.m7rPass = M7R_PASS_FORWARD_TRANSPARENT;
  mesh.position.set(0, -0.05, 0);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  return mesh;
}
