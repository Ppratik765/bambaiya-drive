import * as THREE from 'three';
import type { WeatherKind } from '../core/worldInterfaces.ts';

export interface WeatherState {
  kind: WeatherKind;
  wetness: number;
  fogDensityMultiplier: number;
  sunIntensityMultiplier: number;
  cloudCover: number;
  rainIntensity: number;
  lightningFlash: number;
}

export interface WeatherTarget {
  readonly wetness: number;
  readonly fogDensityMultiplier: number;
  readonly sunIntensityMultiplier: number;
  readonly cloudCover: number;
  readonly rainIntensity: number;
}

export const WEATHER_KINDS: readonly WeatherKind[] = [
  'clear',
  'haze',
  'mist',
  'overcast',
  'drizzle',
  'rain',
  'monsoon',
];

export const WEATHER_PRESETS: Readonly<Record<WeatherKind, WeatherTarget>> = {
  clear: {
    wetness: 0.0,
    fogDensityMultiplier: 1.0,
    sunIntensityMultiplier: 1.0,
    cloudCover: 0.08,
    rainIntensity: 0.0,
  },
  haze: {
    wetness: 0.0,
    fogDensityMultiplier: 1.85,
    sunIntensityMultiplier: 0.82,
    cloudCover: 0.25,
    rainIntensity: 0.0,
  },
  mist: {
    wetness: 0.12,
    fogDensityMultiplier: 2.55,
    sunIntensityMultiplier: 0.65,
    cloudCover: 0.65,
    rainIntensity: 0.0,
  },
  overcast: {
    wetness: 0.18,
    fogDensityMultiplier: 1.45,
    sunIntensityMultiplier: 0.5,
    cloudCover: 0.88,
    rainIntensity: 0.0,
  },
  drizzle: {
    wetness: 0.48,
    fogDensityMultiplier: 1.75,
    sunIntensityMultiplier: 0.42,
    cloudCover: 0.9,
    rainIntensity: 0.35,
  },
  rain: {
    wetness: 0.75,
    fogDensityMultiplier: 2.15,
    sunIntensityMultiplier: 0.32,
    cloudCover: 0.94,
    rainIntensity: 0.65,
  },
  monsoon: {
    wetness: 1.0,
    fogDensityMultiplier: 2.9,
    sunIntensityMultiplier: 0.2,
    cloudCover: 1.0,
    rainIntensity: 1.0,
  },
};

export const RAIN_VERTEX_SHADER = /* glsl */ `
attribute vec3 aOffset;
attribute float aSeed;

uniform vec3 uCameraPos;
uniform float uTime;
uniform float uRainIntensity;

varying vec2 vUv;
varying float vSeed;

void main() {
  vUv = uv;
  vSeed = aSeed;

  vec3 boxSize = vec3(48.0, 26.0, 48.0);
  float fallSpeed = (16.0 + aSeed * 8.0) * (0.75 + 0.35 * uRainIntensity);
  vec3 animated = aOffset;
  animated.y -= uTime * fallSpeed;
  animated.x += uTime * (1.2 + uRainIntensity * 2.6);

  vec3 wrapped = mod(animated - uCameraPos + boxSize * 0.5, boxSize) - boxSize * 0.5;
  vec3 worldBase = uCameraPos + wrapped;

  vec2 toCamXZ = uCameraPos.xz - worldBase.xz;
  float lenSq = dot(toCamXZ, toCamXZ);
  vec2 dirXZ = lenSq > 0.0001 ? toCamXZ * inversesqrt(lenSq) : vec2(0.0, 1.0);
  vec3 right = vec3(-dirXZ.y, 0.0, dirXZ.x);

  float streakWidth = 0.018 + uRainIntensity * 0.008;
  float streakHeight = 0.65 + aSeed * 0.45 + uRainIntensity * 0.45;
  vec3 tilt = vec3(0.09 * uRainIntensity, 1.0, 0.02);

  vec3 worldPos =
    worldBase +
    right * (position.x * streakWidth) +
    tilt * (position.y * streakHeight);

  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
}
`;

export const RAIN_FRAGMENT_SHADER = /* glsl */ `
uniform float uRainIntensity;
uniform vec3 uFogColor;

varying vec2 vUv;
varying float vSeed;

void main() {
  float radial = max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0);
  float vertical = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
  float alpha = radial * vertical * (0.16 + 0.28 * uRainIntensity) * (0.65 + 0.35 * vSeed);
  if (alpha < 0.01) {
    discard;
  }
  vec3 dropColor = mix(vec3(0.74, 0.82, 0.90), uFogColor * 1.15 + vec3(0.15), 0.45);
  gl_FragColor = vec4(dropColor, alpha);
}
`;

export function parseWeatherKind(raw: string | null): WeatherKind {
  if (
    raw === 'clear' ||
    raw === 'haze' ||
    raw === 'mist' ||
    raw === 'overcast' ||
    raw === 'drizzle' ||
    raw === 'rain' ||
    raw === 'monsoon'
  ) {
    return raw;
  }
  return 'clear';
}

function deterministicHash01(index: number): number {
  const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export interface WeatherControllerOptions {
  readonly initialWeather?: WeatherKind;
  readonly reducedLightning?: boolean;
  readonly particleCount?: number;
}

/**
 * Controls Mumbai weather presets (clear, haze, overcast, rain, monsoon),
 * smooth state interpolation, capped lightning pulses, and a pooled instanced
 * GPU rain-streak overlay with zero per-frame heap allocations.
 */
export class WeatherController {
  private currentKind: WeatherKind;
  private reducedLightning: boolean;
  private readonly state: WeatherState;
  private readonly rainGeometry: THREE.InstancedBufferGeometry;
  private readonly rainMaterial: THREE.ShaderMaterial;
  private readonly rainMesh: THREE.Mesh;
  private readonly uCameraPos: { value: THREE.Vector3 };
  private readonly uTime: { value: number };
  private readonly uRainIntensity: { value: number };
  private readonly uFogColor: { value: THREE.Color };
  private nextLightningSec = 6.5;
  private lightningTimerSec = 0;

  constructor(options: WeatherControllerOptions = {}) {
    this.currentKind = options.initialWeather ?? 'clear';
    this.reducedLightning = options.reducedLightning ?? false;
    const preset = WEATHER_PRESETS[this.currentKind];

    this.state = {
      kind: this.currentKind,
      wetness: preset.wetness,
      fogDensityMultiplier: preset.fogDensityMultiplier,
      sunIntensityMultiplier: preset.sunIntensityMultiplier,
      cloudCover: preset.cloudCover,
      rainIntensity: preset.rainIntensity,
      lightningFlash: 0,
    };

    const count = Math.max(64, options.particleCount ?? 1200);
    this.rainGeometry = this.buildRainGeometry(count);

    this.uCameraPos = { value: new THREE.Vector3() };
    this.uTime = { value: 0 };
    this.uRainIntensity = { value: preset.rainIntensity };
    this.uFogColor = { value: new THREE.Color(0xc7d6e6) };

    this.rainMaterial = new THREE.ShaderMaterial({
      vertexShader: RAIN_VERTEX_SHADER,
      fragmentShader: RAIN_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uCameraPos: this.uCameraPos,
        uTime: this.uTime,
        uRainIntensity: this.uRainIntensity,
        uFogColor: this.uFogColor,
      },
    });

    this.rainMesh = new THREE.Mesh(this.rainGeometry, this.rainMaterial);
    this.rainMesh.name = 'bambaiya-rain-overlay';
    this.rainMesh.frustumCulled = false;
    this.rainMesh.renderOrder = 10;
    this.rainMesh.visible = preset.rainIntensity > 0.01;
  }

  private buildRainGeometry(count: number): THREE.InstancedBufferGeometry {
    const geom = new THREE.InstancedBufferGeometry();
    const positions = new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]);
    const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex([0, 1, 2, 0, 2, 3]);

    const offsets = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      offsets[i * 3] = (deterministicHash01(i * 3 + 1) - 0.5) * 48;
      offsets[i * 3 + 1] = deterministicHash01(i * 3 + 2) * 26;
      offsets[i * 3 + 2] = (deterministicHash01(i * 3 + 3) - 0.5) * 48;
      seeds[i] = deterministicHash01(i * 7 + 5);
    }

    geom.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    geom.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    geom.instanceCount = count;
    return geom;
  }

  getKind(): WeatherKind {
    return this.currentKind;
  }

  getState(): Readonly<WeatherState> {
    return this.state;
  }

  getRainMesh(): THREE.Mesh {
    return this.rainMesh;
  }

  setWeather(kind: WeatherKind, immediate = false): void {
    this.currentKind = kind;
    this.state.kind = kind;
    if (immediate) {
      const target = WEATHER_PRESETS[kind];
      this.state.wetness = target.wetness;
      this.state.fogDensityMultiplier = target.fogDensityMultiplier;
      this.state.sunIntensityMultiplier = target.sunIntensityMultiplier;
      this.state.cloudCover = target.cloudCover;
      this.state.rainIntensity = target.rainIntensity;
      this.state.lightningFlash = 0;
      this.uRainIntensity.value = target.rainIntensity;
      this.rainMesh.visible = target.rainIntensity > 0.01;
    }
  }

  setReducedLightning(enabled: boolean): void {
    this.reducedLightning = enabled;
    if (enabled) {
      this.state.lightningFlash = 0;
    }
  }

  /**
   * Advance weather interpolation and rain overlay uniforms (zero heap allocations).
   */
  update(
    dtSec: number,
    cameraPosition: THREE.Vector3,
    timeSec: number,
    fogColor?: THREE.Color,
  ): Readonly<WeatherState> {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    const target = WEATHER_PRESETS[this.currentKind];
    const blend = dt > 0 ? 1 - Math.exp(-dt * 2.2) : 0;

    if (blend > 0) {
      this.state.wetness += (target.wetness - this.state.wetness) * blend;
      this.state.fogDensityMultiplier +=
        (target.fogDensityMultiplier - this.state.fogDensityMultiplier) * blend;
      this.state.sunIntensityMultiplier +=
        (target.sunIntensityMultiplier - this.state.sunIntensityMultiplier) * blend;
      this.state.cloudCover += (target.cloudCover - this.state.cloudCover) * blend;
      this.state.rainIntensity += (target.rainIntensity - this.state.rainIntensity) * blend;
    }

    if (this.currentKind === 'monsoon' && !this.reducedLightning) {
      this.lightningTimerSec += dt;
      if (this.lightningTimerSec >= this.nextLightningSec) {
        this.lightningTimerSec = 0;
        // Deterministic interval in [6, 13] seconds
        this.nextLightningSec = 6 + deterministicHash01(Math.floor(timeSec * 10) + 17) * 7;
        // Capped at 0.35 for photosensitivity safety (PLAN.md §7.4)
        this.state.lightningFlash = 0.35;
      } else {
        this.state.lightningFlash *= Math.exp(-dt * 8.0);
      }
    } else {
      this.state.lightningFlash = 0;
    }

    this.uCameraPos.value.copy(cameraPosition);
    this.uTime.value = timeSec;
    this.uRainIntensity.value = this.state.rainIntensity;
    if (fogColor) {
      this.uFogColor.value.copy(fogColor);
    }
    this.rainMesh.visible = this.state.rainIntensity > 0.01;

    return this.state;
  }

  dispose(): void {
    this.rainGeometry.dispose();
    this.rainMaterial.dispose();
  }
}
