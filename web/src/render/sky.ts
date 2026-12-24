import * as THREE from 'three';
import type { WeatherState } from '../weather/index.ts';

export const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDirection;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDirection = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const SKY_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uZenithColor;
uniform vec3 uHorizonColor;
uniform vec3 uGroundColor;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uNightFactor;
uniform float uSunsetFactor;
uniform float uCloudCover;
uniform float uTimeSec;
uniform float uLightningFlash;

varying vec3 vWorldDirection;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float skyNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float skyFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * skyNoise(p);
    p = rot * p * 2.06 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize(vWorldDirection);
  float h = clamp(dir.y, -1.0, 1.0);

  // Smooth gradient from zenith to horizon (no flat band seam at h=0)
  float upperT = pow(max(h, 0.0), 0.46);
  vec3 skyCol = mix(uHorizonColor, uZenithColor, upperT);
  if (h < 0.0) {
    skyCol = mix(uHorizonColor, uGroundColor, smoothstep(0.0, 0.35, -h));
  }

  // Richer Mumbai golden/rose sunset & sunrise atmospheric belt
  vec3 sunN = normalize(uSunDir);
  float sunDot = max(dot(dir, sunN), 0.0);
  float horizonBelt = exp(-abs(h) * 5.2);
  float midRoseBelt = exp(-pow((h - 0.14) / 0.16, 2.0));
  float mieGlow = pow(sunDot, 7.5) * (0.28 + 0.85 * uSunsetFactor) * (1.0 - 0.60 * uCloudCover);
  float wideSunset = pow(sunDot, 1.8) * horizonBelt * uSunsetFactor * 0.78;
  vec3 amberTint = mix(vec3(1.0, 0.74, 0.38), vec3(1.0, 0.42, 0.14), uSunsetFactor);
  vec3 roseTint = vec3(0.92, 0.38, 0.42) * midRoseBelt * uSunsetFactor * (0.25 + 0.45 * pow(sunDot, 1.2));
  skyCol += (amberTint * (mieGlow + wideSunset) + roseTint) * (1.0 - uNightFactor * 0.85);

  // Warm city sky-glow near the horizon at night (keeps city silhouette readable)
  float nightCityGlow = exp(-max(h, 0.0) * 5.0) * uNightFactor * 0.24;
  skyCol += vec3(0.55, 0.36, 0.22) * nightCityGlow;

  // Crisp solar disc + tight corona above horizon
  float sunVisibility = smoothstep(-0.04, 0.03, sunN.y) * (1.0 - 0.85 * uCloudCover);
  float sunDisc = smoothstep(0.9985, 0.99945, sunDot) * smoothstep(-0.015, 0.015, h);
  float sunCorona = pow(sunDot, 96.0) * 0.85 * smoothstep(-0.03, 0.03, h);
  skyCol += uSunColor * (sunDisc * 3.4 + sunCorona) * sunVisibility;

  // Multi-layer drifting procedural clouds (high cirrus + lower sunlit cumulus)
  if (h > 0.015) {
    vec2 cloudUv = dir.xz / (h + 0.18);
    float fadeHoriz = smoothstep(0.015, 0.22, h);

    // Layer 1: high drifting wispy cirrus
    float cirrus = skyFbm(cloudUv * 0.75 + vec2(uTimeSec * 0.008, uTimeSec * 0.003));
    float cirrusMask = smoothstep(0.46 - 0.24 * uCloudCover, 0.82, cirrus) * fadeHoriz * (0.22 + 0.35 * uCloudCover);

    // Layer 2: lower soft cumulus
    float cum = skyFbm(cloudUv * 1.45 + vec2(-uTimeSec * 0.014, uTimeSec * 0.006) + 9.2);
    float cumCov = clamp(0.18 + uCloudCover * 0.72, 0.0, 1.0);
    float cumMask = smoothstep(0.66 - cumCov * 0.38, 0.88, cum) * fadeHoriz;

    vec3 dayCloud = vec3(0.95, 0.96, 0.98);
    vec3 sunsetCloud = mix(vec3(0.96, 0.62, 0.38), vec3(0.66, 0.32, 0.38), 1.0 - pow(sunDot, 0.7));
    vec3 nightCloud = vec3(0.14, 0.19, 0.30);
    vec3 monsoonCloud = vec3(0.42, 0.46, 0.52);

    vec3 cloudTint = mix(dayCloud, sunsetCloud, uSunsetFactor * 0.88);
    cloudTint = mix(cloudTint, monsoonCloud, uCloudCover * 0.62 * (1.0 - uNightFactor));
    cloudTint = mix(cloudTint, nightCloud, uNightFactor * 0.88);

    // Slight bright silver-gold rim toward the sun/moon
    float sunRim = pow(sunDot, 4.0) * (1.0 - uNightFactor) * 0.28;
    cloudTint += amberTint * sunRim;

    skyCol = mix(skyCol, cloudTint * 1.04, cirrusMask * 0.42);
    skyCol = mix(skyCol, cloudTint, cumMask * (0.38 + 0.42 * uCloudCover));
  }

  // Night stars + moon
  float starMask = smoothstep(0.05, 0.35, h) * smoothstep(0.32, 0.90, uNightFactor) * (1.0 - uCloudCover * 0.9);
  if (starMask > 0.01) {
    vec3 grid = floor(dir * 260.0);
    float starHash = hash31(grid);
    if (starHash > 0.992) {
      vec3 cellCenter = normalize(grid + 0.5);
      float dist = length(dir - cellCenter) * 260.0;
      float twinkle = 0.65 + 0.35 * sin(uTimeSec * 2.1 + starHash * 100.0);
      float star = smoothstep(0.45, 0.05, dist) * twinkle * starMask;
      skyCol += vec3(0.86, 0.93, 1.0) * star * 1.2;
    }
  }

  float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
  float moonVis = smoothstep(0.12, 0.72, uNightFactor) * smoothstep(-0.02, 0.05, h) * (1.0 - 0.75 * uCloudCover);
  float moonDisc = smoothstep(0.99905, 0.99945, moonDot);
  float moonHalo = pow(moonDot, 36.0) * 0.30;
  skyCol += vec3(0.80, 0.89, 1.0) * (moonDisc * 1.85 + moonHalo) * moonVis;

  // Seamless aerial horizon haze tie-in with fog color (removes crisp horizontal horizon seam)
  float aerialHaze = exp(-abs(h) * 14.0);
  skyCol = mix(skyCol, uHorizonColor, aerialHaze * 0.55);

  // Capped monsoon lightning sky flash
  skyCol += vec3(0.65, 0.75, 0.95) * uLightningFlash * (0.35 + 0.65 * smoothstep(0.0, 0.6, h));

  gl_FragColor = vec4(skyCol, 1.0);
}
`;

export interface ComputedSkyState {
  timeOfDay: number;
  nightFactor: number;
  sunsetFactor: number;
  sunDirection: THREE.Vector3;
  moonDirection: THREE.Vector3;
  zenithColor: THREE.Color;
  horizonColor: THREE.Color;
  groundColor: THREE.Color;
  sunColor: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  directionalIntensity: number;
  hemiIntensity: number;
  hemiSkyColor: THREE.Color;
  hemiGroundColor: THREE.Color;
}

export function createDefaultSkyState(): ComputedSkyState {
  return {
    timeOfDay: 10.5,
    nightFactor: 0,
    sunsetFactor: 0,
    sunDirection: new THREE.Vector3(0.46, 0.84, 0.3),
    moonDirection: new THREE.Vector3(-0.4, 0.8, -0.3),
    zenithColor: new THREE.Color(0x1e60a8),
    horizonColor: new THREE.Color(0xcde0ee),
    groundColor: new THREE.Color(0x27303d),
    sunColor: new THREE.Color(0xfff1d6),
    fogColor: new THREE.Color(0xcde0ee),
    fogDensity: 0.0012,
    directionalIntensity: 2.2,
    hemiIntensity: 0.85,
    hemiSkyColor: new THREE.Color(0xdceeff),
    hemiGroundColor: new THREE.Color(0x3b4250),
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Pre-allocated scratch palette colors to keep computeSkyState zero-allocation
const DAY_ZENITH = new THREE.Color(0x1b60b0);
const SUNSET_ZENITH = new THREE.Color(0x28366c);
const NIGHT_ZENITH = new THREE.Color(0x0c1732);
const OVERCAST_ZENITH = new THREE.Color(0x4f5d6b);

const DAY_HORIZON = new THREE.Color(0xc9dfee);
const SUNSET_HORIZON = new THREE.Color(0xf69a50);
const NIGHT_HORIZON = new THREE.Color(0x1f3150);
const OVERCAST_HORIZON = new THREE.Color(0x7c8a96);

const DAY_GROUND = new THREE.Color(0x2b3340);
const NIGHT_GROUND = new THREE.Color(0x121928);

const DAY_SUN = new THREE.Color(0xfff2d8);
const SUNSET_SUN = new THREE.Color(0xff9438);
const MOON_LIGHT = new THREE.Color(0x9ac0f2);

/**
 * Pure deterministic sky, lighting, and exponential haze calculation (zero allocations).
 * `10.5` = bright morning, `18.3` = golden Marine Drive sunset toward `-x`, `22.0` = night.
 */
export function computeSkyState(
  timeOfDay: number,
  weather: Pick<
    WeatherState,
    'cloudCover' | 'fogDensityMultiplier' | 'sunIntensityMultiplier' | 'lightningFlash'
  >,
  drawDistanceM: number,
  out: ComputedSkyState,
): ComputedSkyState {
  const tod = ((timeOfDay % 24) + 24) % 24;
  out.timeOfDay = tod;

  // Sun arc: sunrise ~6.2 East (+x), solar noon ~12.4 (+y, slight +z), sunset ~18.6 West (-x)
  const solarPhase = ((tod - 6.2) / 12.4) * Math.PI;
  const rawX = Math.cos(solarPhase);
  const elevSin = Math.sin(solarPhase);
  const rawY = elevSin * 0.93;
  const rawZ = Math.max(elevSin, -0.3) * 0.36;
  out.sunDirection.set(rawX, rawY, rawZ).normalize();

  // Moon opposite across sky at night
  out.moonDirection
    .set(
      -out.sunDirection.x * 0.85,
      Math.max(-out.sunDirection.y, 0.18),
      -out.sunDirection.z * 0.85 + 0.25,
    )
    .normalize();

  const sunY = out.sunDirection.y;
  const nightFactor = smoothstep(0.16, -0.1, sunY);
  const rawSunset = Math.exp(-Math.pow((sunY - 0.025) / 0.145, 2));
  const sunsetFactor = rawSunset * (1 - weather.cloudCover * 0.72);

  out.nightFactor = nightFactor;
  out.sunsetFactor = sunsetFactor;

  // Sky zenith / horizon / ground colors
  out.zenithColor
    .copy(DAY_ZENITH)
    .lerp(SUNSET_ZENITH, sunsetFactor * 0.85)
    .lerp(NIGHT_ZENITH, nightFactor);
  out.horizonColor
    .copy(DAY_HORIZON)
    .lerp(SUNSET_HORIZON, sunsetFactor * 0.92)
    .lerp(NIGHT_HORIZON, nightFactor);

  const cloudDesat = weather.cloudCover * (1 - nightFactor * 0.75) * 0.72;
  out.zenithColor.lerp(OVERCAST_ZENITH, cloudDesat);
  out.horizonColor.lerp(OVERCAST_HORIZON, cloudDesat);
  out.groundColor.copy(DAY_GROUND).lerp(NIGHT_GROUND, nightFactor);

  // Sun/moon directional color & intensity
  out.sunColor.copy(DAY_SUN).lerp(SUNSET_SUN, sunsetFactor);
  const daySunVisibility = smoothstep(-0.04, 0.14, sunY);
  const sunStrength =
    (1.1 + 1.35 * daySunVisibility) * daySunVisibility * weather.sunIntensityMultiplier;
  const moonStrength = 0.64 * nightFactor * (1 - weather.cloudCover * 0.45);
  out.directionalIntensity = Math.max(sunStrength, moonStrength) + weather.lightningFlash * 1.8;

  if (sunStrength < moonStrength) {
    out.sunColor.lerp(MOON_LIGHT, 0.85);
  }

  // Hemisphere lighting (lifted slightly at night so city skyline & sea stay readable)
  out.hemiSkyColor.copy(out.horizonColor).lerp(out.zenithColor, 0.35);
  out.hemiGroundColor.copy(out.groundColor).lerp(out.horizonColor, 0.25);
  out.hemiIntensity =
    (0.95 * (1 - nightFactor) + 0.50 * nightFactor) * (1 - weather.cloudCover * 0.22);

  // Exponential distance fog calibrated to QualityPreset.drawDistanceM
  const baseFogDensity = 1.55 / Math.max(drawDistanceM, 200);
  out.fogDensity = baseFogDensity * weather.fogDensityMultiplier;
  out.fogColor.copy(out.horizonColor);

  return out;
}

export class SkyController {
  readonly skyGeometry: THREE.SphereGeometry;
  readonly skyMaterial: THREE.ShaderMaterial;
  readonly skyMesh: THREE.Mesh;
  readonly sunLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly fog: THREE.FogExp2;
  readonly state: ComputedSkyState;

  private readonly uZenithColor: { value: THREE.Color };
  private readonly uHorizonColor: { value: THREE.Color };
  private readonly uGroundColor: { value: THREE.Color };
  private readonly uSunDir: { value: THREE.Vector3 };
  private readonly uSunColor: { value: THREE.Color };
  private readonly uMoonDir: { value: THREE.Vector3 };
  private readonly uNightFactor: { value: number };
  private readonly uSunsetFactor: { value: number };
  private readonly uCloudCover: { value: number };
  private readonly uTimeSec: { value: number };
  private readonly uLightningFlash: { value: number };

  constructor() {
    this.state = createDefaultSkyState();

    this.uZenithColor = { value: this.state.zenithColor.clone() };
    this.uHorizonColor = { value: this.state.horizonColor.clone() };
    this.uGroundColor = { value: this.state.groundColor.clone() };
    this.uSunDir = { value: this.state.sunDirection.clone() };
    this.uSunColor = { value: this.state.sunColor.clone() };
    this.uMoonDir = { value: this.state.moonDirection.clone() };
    this.uNightFactor = { value: 0 };
    this.uSunsetFactor = { value: 0 };
    this.uCloudCover = { value: 0.1 };
    this.uTimeSec = { value: 0 };
    this.uLightningFlash = { value: 0 };

    this.skyGeometry = new THREE.SphereGeometry(2800, 32, 20);
    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenithColor: this.uZenithColor,
        uHorizonColor: this.uHorizonColor,
        uGroundColor: this.uGroundColor,
        uSunDir: this.uSunDir,
        uSunColor: this.uSunColor,
        uMoonDir: this.uMoonDir,
        uNightFactor: this.uNightFactor,
        uSunsetFactor: this.uSunsetFactor,
        uCloudCover: this.uCloudCover,
        uTimeSec: this.uTimeSec,
        uLightningFlash: this.uLightningFlash,
      },
    });

    this.skyMesh = new THREE.Mesh(this.skyGeometry, this.skyMaterial);
    this.skyMesh.name = 'bambaiya-sky-dome';
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -10;

    this.hemiLight = new THREE.HemisphereLight(
      this.state.hemiSkyColor.getHex(),
      this.state.hemiGroundColor.getHex(),
      this.state.hemiIntensity,
    );

    this.sunLight = new THREE.DirectionalLight(
      this.state.sunColor.getHex(),
      this.state.directionalIntensity,
    );
    this.sunLight.position.copy(this.state.sunDirection).multiplyScalar(260);

    this.fog = new THREE.FogExp2(this.state.fogColor.getHex(), this.state.fogDensity);
  }

  attachToScene(scene: THREE.Scene): void {
    scene.add(this.skyMesh);
    scene.add(this.hemiLight);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);
    scene.fog = this.fog;
    scene.background = this.fog.color;
  }

  /**
   * Update sky dome, directional/hemisphere lights, and fog (zero heap allocations).
   */
  update(
    timeOfDay: number,
    weather: Pick<
      WeatherState,
      'cloudCover' | 'fogDensityMultiplier' | 'sunIntensityMultiplier' | 'lightningFlash'
    >,
    drawDistanceM: number,
    cameraPosition: THREE.Vector3,
    timeSec: number,
  ): Readonly<ComputedSkyState> {
    computeSkyState(timeOfDay, weather, drawDistanceM, this.state);

    this.skyMesh.position.copy(cameraPosition);

    this.uZenithColor.value.copy(this.state.zenithColor);
    this.uHorizonColor.value.copy(this.state.horizonColor);
    this.uGroundColor.value.copy(this.state.groundColor);
    this.uSunDir.value.copy(this.state.sunDirection);
    this.uSunColor.value.copy(this.state.sunColor);
    this.uMoonDir.value.copy(this.state.moonDirection);
    this.uNightFactor.value = this.state.nightFactor;
    this.uSunsetFactor.value = this.state.sunsetFactor;
    this.uCloudCover.value = weather.cloudCover;
    this.uTimeSec.value = timeSec;
    this.uLightningFlash.value = weather.lightningFlash;

    const lightDir =
      this.state.sunDirection.y > -0.02 ? this.state.sunDirection : this.state.moonDirection;
    this.sunLight.target.position.set(cameraPosition.x, 0, cameraPosition.z);
    this.sunLight.position.copy(this.sunLight.target.position).addScaledVector(lightDir, 240);
    this.sunLight.color.copy(this.state.sunColor);
    this.sunLight.intensity = this.state.directionalIntensity;

    this.hemiLight.color.copy(this.state.hemiSkyColor);
    this.hemiLight.groundColor.copy(this.state.hemiGroundColor);
    this.hemiLight.intensity = this.state.hemiIntensity;

    this.fog.color.copy(this.state.fogColor);
    this.fog.density = this.state.fogDensity;

    return this.state;
  }

  dispose(): void {
    this.skyGeometry.dispose();
    this.skyMaterial.dispose();
    this.sunLight.dispose();
    this.hemiLight.dispose();
  }
}
