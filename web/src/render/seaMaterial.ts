import * as THREE from 'three';

export const WATER_VERTEX_SHADER = /* glsl */ `
attribute float _SHORE_DIST;

varying vec3 vWorldPos;
varying vec2 vWaterUv;
varying float vShoreDist;

void main() {
  vWaterUv = uv;
  vShoreDist = _SHORE_DIST;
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
uniform vec3 uMoonDir;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSkyZenithColor;
uniform vec3 uFogColor;
uniform float uFogDensity;

varying vec3 vWorldPos;
varying vec2 vWaterUv;
varying float vShoreDist;

float seaHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float seaNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), u.x),
    mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Rotated multi-octave Gerstner-inspired slope evaluator (eliminates repetitive parallel stripes)
vec3 evalSeaNormal(vec2 p, float t, float chop, float distFade) {
  // Slight organic domain warp so swell crests break naturally across the bay
  vec2 warp = vec2(
    seaNoise(p * 0.018 + vec2(t * 0.04, -t * 0.02)),
    seaNoise(p * 0.018 + vec2(-t * 0.03, t * 0.05) + 17.3)
  ) * 6.5;
  vec2 wp = p + warp;

  float dx = 0.0;
  float dz = 0.0;

  // 6 non-collinear directional wave octaves (swell -> chop -> micro-ripple)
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

  // Fine isotropic ripple detail fades cleanly with distance to avoid aliasing/banding
  float p5 = dot(p + warp * 0.35, vec2(0.73, 0.54)) + t * 3.45;
  float p6 = dot(p - warp * 0.25, vec2(-0.62, 0.85)) - t * 3.90;
  float fineScale = distFade;
  dx += (0.024 * cos(p5) - 0.020 * cos(p6)) * fineScale;
  dz += (0.018 * cos(p5) + 0.025 * cos(p6)) * fineScale;

  // Soft low-frequency swell noise perturbation
  float nA = seaNoise(p * 0.075 + vec2(t * 0.18, -t * 0.11));
  float nB = seaNoise(p * 0.075 + vec2(0.2, 0.0) + vec2(t * 0.18, -t * 0.11));
  float nC = seaNoise(p * 0.075 + vec2(0.0, 0.2) + vec2(t * 0.18, -t * 0.11));
  dx += (nB - nA) * 0.38;
  dz += (nC - nA) * 0.38;

  float amp = chop * (0.45 + 0.55 * distFade);
  return normalize(vec3(-dx * amp, 1.0, -dz * amp));
}

void main() {
  vec2 p = vWorldPos.xz;
  float dist = length(cameraPosition - vWorldPos);
  float distFade = 1.0 - smoothstep(140.0, 900.0, dist);
  float chop = 0.88 + 0.85 * uWetness;

  vec3 N = evalSeaNormal(p, uTimeSec, chop, distFade);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunDir);
  vec3 M = normalize(uMoonDir);

  float ndotv = max(dot(N, V), 0.001);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.4);

  // _SHORE_DIST drives coastal murky green-brown Arabian Sea -> deep sapphire offshore.
  // Missing attribute on unbaked tiles defaults to 0.0; sea plane carries 250.0.
  bool hasShoreAttr = vShoreDist > 0.01;
  float coastalFactor = hasShoreAttr ? (1.0 - smoothstep(0.0, 95.0, vShoreDist)) : 0.0;
  float shallowFactor = hasShoreAttr ? (1.0 - smoothstep(0.0, 26.0, vShoreDist)) : 0.0;

  vec3 deepDay = vec3(0.025, 0.14, 0.27);
  vec3 coastalDay = vec3(0.11, 0.22, 0.19); // Murky green-brown Mumbai coastline
  vec3 deepNight = vec3(0.020, 0.055, 0.115);
  vec3 coastalNight = vec3(0.032, 0.068, 0.095);
  vec3 deepMonsoon = vec3(0.065, 0.13, 0.17);
  vec3 coastalMonsoon = vec3(0.14, 0.17, 0.14);

  vec3 baseDay = mix(deepDay, coastalDay, coastalFactor * 0.92);
  vec3 baseNight = mix(deepNight, coastalNight, coastalFactor * 0.75);
  vec3 baseMonsoon = mix(deepMonsoon, coastalMonsoon, coastalFactor * 0.85);

  vec3 waterBody = mix(baseDay, baseNight, uNightFactor);
  waterBody = mix(waterBody, baseMonsoon, uWetness * 0.72);

  // Subtle sky reflection tinted slightly warmer near sunset horizon
  vec3 R = reflect(-V, N);
  float reflUp = clamp(R.y * 1.15, 0.0, 1.0);
  vec3 skyReflect = mix(uSkyHorizonColor, uSkyZenithColor, pow(reflUp, 0.65));
  vec3 color = mix(waterBody, skyReflect, clamp(fresnel * (0.76 + 0.14 * (1.0 - uNightFactor)), 0.0, 0.90));

  // Crisp sun glitter streak across Marine Drive / Back Bay sunset horizon
  float sunAbove = smoothstep(-0.08, 0.05, L.y);
  float specTight = pow(max(dot(R, L), 0.0), 190.0) * 3.8;
  float specMid = pow(max(dot(R, L), 0.0), 34.0) * 0.65;
  float specWide = pow(max(dot(R, L), 0.0), 8.0) * 0.14;
  color += uSunColor * (specTight + specMid + specWide) * sunAbove * (1.0 - 0.62 * uWetness);

  // Silver-blue moonlight glitter + faint Queen's Necklace warm bounce at night
  float moonAbove = smoothstep(0.02, 0.25, M.y) * uNightFactor;
  float moonTight = pow(max(dot(R, M), 0.0), 140.0) * 1.6;
  float moonSoft = pow(max(dot(R, M), 0.0), 22.0) * 0.28;
  color += vec3(0.76, 0.87, 1.0) * (moonTight + moonSoft) * moonAbove * (1.0 - 0.55 * uWetness);

  // Warm ambient bounce on dark coastal water near Marine Drive / city shoreline at night
  color += vec3(0.45, 0.28, 0.12) * uNightFactor * coastalFactor * 0.16;

  // Animated lacy shoreline foam along _SHORE_DIST
  if (hasShoreAttr && shallowFactor > 0.01) {
    float wavePhase = vShoreDist * 0.72 - uTimeSec * 2.1 + seaNoise(p * 0.14 + uTimeSec * 0.2) * 3.4;
    float surfBand = smoothstep(0.42, 0.92, sin(wavePhase)) * shallowFactor;
    float laceNoise = seaNoise(p * 0.85 - vec2(uTimeSec * 0.25, uTimeSec * 0.15));
    float shoreLip = (1.0 - smoothstep(0.0, 5.5, vShoreDist)) * (0.55 + 0.45 * laceNoise);
    float foam = clamp(surfBand * laceNoise * 0.85 + shoreLip * 0.95, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.84, 0.89, 0.88), vec3(0.42, 0.48, 0.54), uNightFactor * 0.78);
    color = mix(color, foamCol, foam * (0.72 + 0.20 * uWetness));
  }

  // Monsoon offshore whitecaps
  float whitecapNoise = seaNoise(p * 0.22 + vec2(uTimeSec * 0.45, -uTimeSec * 0.35));
  float crest = smoothstep(0.74, 0.96, whitecapNoise) * uWetness * distFade;
  color = mix(color, vec3(0.74, 0.81, 0.86), crest * 0.34);

  // Seamless horizon haze blend matched to sky horizon (eliminates flat horizontal band seam)
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  float horizonBlend = smoothstep(0.32, 0.95, fogFactor);
  vec3 hazeTarget = mix(uFogColor, uSkyHorizonColor, 0.65 + 0.35 * horizonBlend);
  color = mix(color, hazeTarget, clamp(fogFactor, 0.0, 1.0));

  gl_FragColor = vec4(color, 1.0);
}
`;

export interface SeaUniforms {
  readonly uTimeSec: { value: number };
  readonly uWetness: { value: number };
  readonly uNightFactor: { value: number };
  readonly uSunDir: { value: THREE.Vector3 };
  readonly uSunColor: { value: THREE.Color };
  readonly uMoonDir: { value: THREE.Vector3 };
  readonly uSkyHorizonColor: { value: THREE.Color };
  readonly uSkyZenithColor: { value: THREE.Color };
  readonly uFogColor: { value: THREE.Color };
  readonly uFogDensity: { value: number };
}

export function createSeaMaterial(uniforms: SeaUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    uniforms: {
      uTimeSec: uniforms.uTimeSec,
      uWetness: uniforms.uWetness,
      uNightFactor: uniforms.uNightFactor,
      uSunDir: uniforms.uSunDir,
      uSunColor: uniforms.uSunColor,
      uMoonDir: uniforms.uMoonDir,
      uSkyHorizonColor: uniforms.uSkyHorizonColor,
      uSkyZenithColor: uniforms.uSkyZenithColor,
      uFogColor: uniforms.uFogColor,
      uFogDensity: uniforms.uFogDensity,
    },
  });
}

/**
 * Create the far Arabian Sea plane with offshore `_SHORE_DIST = 250 m` so it shares the
 * exact same `ShaderMaterial` as `l0_water.glb` tiles without triggering shoreline foam.
 */
export function createSeaPlaneMesh(material: THREE.ShaderMaterial, sizeM = 28000): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(sizeM, sizeM, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  const vertCount = geometry.getAttribute('position').count;
  geometry.setAttribute(
    '_SHORE_DIST',
    new THREE.BufferAttribute(new Float32Array(vertCount).fill(250), 1),
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'bambaiya-arabian-sea';
  mesh.position.set(0, -0.05, 0);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  return mesh;
}
