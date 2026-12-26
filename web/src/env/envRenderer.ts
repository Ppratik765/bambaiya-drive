/**
 * Adapter around the vendored `flyaroundbkk` environment renderer hosted under
 * `/env/` as unbundled ES modules sharing the single `three@0.187.0` runtime.
 *
 * Ownership boundary (ADR-0011):
 * - Bambaiya Drive owns `<canvas>`, rAF loop, camera, input, Rapier physics,
 *   vehicles, roadgraph traffic AI, pedestrians, HUD, audio, and loading gate.
 * - Vendored `controls.js`, `page.js`, `ui.js`, `spots.js`, `traffic.js`,
 *   `mod/bird.js`, `mod/people.js`, and `mod/sound.js` are NEVER started.
 */

import * as THREE from 'three';
import type { EnvActorUniforms } from './actorsBridge.ts';
import { DEFAULT_ENV_CITY_ORIGIN, getEnvOffset, localToEnv, type Vec3Like } from './coords.ts';

/** Bambaiya Drive weather identifiers accepted by the adapter. */
export type EnvWeatherInput = 'clear' | 'overcast' | 'drizzle' | 'monsoon' | 'mist';

/** Weather identifiers understood by `flyaroundbkk/js/mod/weather.js`. */
export type FlyaroundWeatherKind = 'clear' | 'haze' | 'rain' | 'storm';

/** Quality preset tiers matching `cities/mumbai.yaml`. */
export type EnvQualityTier = 'low' | 'medium' | 'high' | 'ultra';

/** Quality parameters pushed onto `flyaroundbkk` engine `Q`. */
export interface EnvQualityConfig {
  near: number;
  mid: number;
  load: number;
  trees: number;
  shadow: number;
  tier: number;
  mirror: boolean;
  scale: number;
  taa: boolean;
}

/** Progress snapshot returned by `EnvRenderer.stepWarmup()` for the pre-start loading gate. */
export interface EnvWarmupProgress {
  stage: 'engine' | 'shaders' | 'data' | 'tiles' | 'ready';
  percent: number;
  detail: string;
  shadersLeft: number;
  shadersTotal: number;
  filesWanted: number;
  idle: boolean;
  ready: boolean;
}

/** Options passed to `EnvRenderer.init()`. */
export interface EnvInitOptions {
  preset?: EnvQualityTier;
  hour?: number;
  weather?: EnvWeatherInput;
}

/** Per-frame multi-pass render telemetry (Rule A: captured after `E.frame()`). */
export interface EnvRenderStats {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  filesLoaded: number;
  filesWanted: number;
  idle: boolean;
  singleThreeInstance: boolean;
}

interface UniformValue<T> {
  value: T;
}

interface EnvUniformBag {
  uSun: UniformValue<THREE.Vector3>;
  uSunCol: UniformValue<THREE.Vector3>;
  uSkyCol: UniformValue<THREE.Vector3>;
  uGndCol: UniformValue<THREE.Vector3>;
  uNight: UniformValue<number>;
  uWet: UniformValue<number>;
  uRain: UniformValue<number>;
  uFlash: UniformValue<number>;
  uCam: UniformValue<THREE.Vector3>;
  tLoc: UniformValue<THREE.Texture | null>;
  uLocA: UniformValue<readonly THREE.Vector4[]>;
  uLocB: UniformValue<readonly THREE.Vector4[]>;
}

interface EnvQualityMutable {
  scale: number;
  out: number;
  shadow: number;
  mirror: boolean;
  taa: boolean;
  trees: number;
  near: number;
  mid: number;
  load: number;
  jobs: number;
  photo: number;
  wide: number;
  early: boolean;
  tier: number;
  keen: boolean;
}

interface EnvStatBag {
  files: number;
  want: number;
  first: number;
  bytes: number;
  calls?: number;
  tris?: number;
}

interface FlyaroundEngine {
  G: EnvUniformBag;
  Q: EnvQualityMutable;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  shadowScene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  stat: EnvStatBag;
  hour: number;
  init(canvas: HTMLCanvasElement, small?: boolean): Promise<void>;
  resize(w: number, h: number): void;
  setHour(h: number): void;
  stream(eye: THREE.Vector3, focus: THREE.Vector3): void;
  frame(dt: number, focus: THREE.Vector3, dist: number): number;
  idle(): boolean;
  prepare(): { left: number; total: number; fine: boolean };
  loadPhoto(
    url: string,
    crop?: number[] | null,
    size?: number[] | { step: number; half: number } | null,
  ): Promise<THREE.Texture>;
  ground(list: Array<[THREE.Texture | undefined, number, number, number, number, number]>): void;
  reground(list: Array<THREE.Texture | undefined>): void;
  farSky(data: unknown): void;
  farRoads(data: unknown): void;
  water(data: unknown): void;
  lamps(positions: Float32Array, colors: Float32Array): THREE.Points;
  setRiver(points: unknown[]): void;
}

interface FlyaroundCityModule {
  CITY: {
    id: string;
    origin: [number, number];
    ground?: number[][];
    grid: { x: number; y: number; nx: number; ny: number };
  };
}

interface FlyaroundGroundModule {
  surveyed: Promise<void>;
}

interface FlyaroundWeatherModule {
  init(ctx: { still: boolean }): void;
  set(kind: FlyaroundWeatherKind, seconds?: number): void;
  update(dt: number, eye?: THREE.Vector3): void;
  setReducedLightning?(enabled: boolean): void;
}

interface FlyaroundLensModule extends FlyaroundBasicMod {
  set(settings: Record<string, number | null>): void;
}

interface FlyaroundHooksModule {
  waiting(eye: THREE.Vector3, reach: number): boolean;
}

interface FlyaroundBasicMod {
  init?(ctx?: { still: boolean }): void | Promise<void>;
  update?(dt: number, eye: THREE.Vector3): void;
}

interface FlyaroundLightmapModule {
  setAvenues(avenues: unknown): void;
}

interface FlyaroundPropsModule {
  updateProps(eye: THREE.Vector3): void;
}

interface StaticWorkerMessage {
  err?: string;
  rails?: unknown;
  lamps?: [Float32Array, Float32Array];
  avenues?: unknown;
  sky?: unknown;
  major?: unknown;
  water?: unknown;
}

/** Map Bambaiya Drive weather enum to `flyaroundbkk` weather enum. */
export function mapWeatherKind(kind: EnvWeatherInput): FlyaroundWeatherKind {
  switch (kind) {
    case 'clear':
      return 'clear';
    case 'overcast':
      return 'haze';
    case 'drizzle':
      return 'rain';
    case 'monsoon':
      return 'storm';
    case 'mist':
      return 'haze';
  }
}

const QUALITY_PRESETS: Record<EnvQualityTier, EnvQualityConfig> = {
  // Low-tier iGPU preset: sharp driving frame (no DOF/TAA/grain) and reduced draw distance/shadow map.
  low: {
    near: 950,
    mid: 1900,
    load: 1400,
    trees: 600,
    shadow: 512,
    tier: 0,
    mirror: false,
    scale: 0.66,
    taa: false,
  },
  medium: {
    near: 1800,
    mid: 4200,
    load: 4500,
    trees: 1200,
    shadow: 1024,
    tier: 1,
    mirror: true,
    scale: 1.0,
    taa: true,
  },
  high: {
    near: 2600,
    mid: 6500,
    load: 7000,
    trees: 1800,
    shadow: 2048,
    tier: 2,
    mirror: true,
    scale: 1.0,
    taa: true,
  },
  ultra: {
    near: 3200,
    mid: 8000,
    load: 9000,
    trees: 2300,
    shadow: 2048,
    tier: 2,
    mirror: true,
    scale: 1.25,
    taa: true,
  },
};

// Resolved Mumbai local coordinates derived directly from `data/processed/landmarks.resolved.json`
// (EPSG:32643 origin [271503.015, 2097254.310], +x east, +z south).
const OVAL_MAIDAN_POLYGON: readonly (readonly [number, number])[] = [
  [-215, 2806.7],
  [-215, 2805.5],
  [-199.1, 2550.7],
  [-175, 2471.6],
  [-158.8, 2465.3],
  [-132.2, 2467.7],
  [-101.7, 2473.2],
  [-89.2, 2480.9],
  [-76.3, 2494.3],
  [-68.6, 2509.4],
  [-60.9, 2538.4],
  [-59.9, 2562.9],
  [-61.9, 2595],
  [-68.9, 2640],
  [-78.2, 2771.4],
  [-78.1, 2807.2],
  [-78.1, 2814.9],
  [-76.5, 2874.2],
  [-74.6, 3081],
  [-74.6, 3101.8],
  [-76.9, 3124],
  [-79.9, 3141.4],
  [-88.3, 3154.7],
  [-111.2, 3160.1],
  [-138.4, 3160.6],
  [-167.2, 3158.3],
  [-189.9, 3151],
  [-206.9, 3139.1],
  [-215.8, 3125.5],
  [-224, 3110.4],
  [-228, 3098.2],
  [-215.1, 2807.9],
];

const MAHALAXMI_RACECOURSE_POLYGON: readonly (readonly [number, number])[] = [
  [-1508.8, -3252.5],
  [-1289, -3389],
  [-1296.2, -3400.2],
  [-1284.3, -3406.2],
  [-1368.6, -3670.1],
  [-1372.8, -3692.6],
  [-1383.8, -3714.1],
  [-1389.2, -3734.4],
  [-1395.9, -3748],
  [-1397.9, -3761.5],
  [-1396.6, -3777.2],
  [-1388.9, -3806.8],
  [-1316.9, -3829],
  [-1309.3, -3830.2],
  [-951, -4036.1],
  [-942.5, -4038.5],
  [-988.5, -3832.4],
  [-859.1, -3878],
  [-826.5, -3864.1],
  [-549, -3322.6],
  [-545.2, -3264.1],
  [-560.8, -3189.1],
  [-614.5, -3098.7],
  [-767.4, -2887.2],
  [-802.8, -2839.8],
  [-821.1, -2820.6],
  [-835.7, -2814.2],
  [-869, -2804.7],
  [-1457.8, -2675],
  [-1533.7, -3069.1],
  [-1533.5, -3084.8],
  [-1516.4, -3138.6],
  [-1505.9, -3211.4],
];

const MARINE_DRIVE_CURVE: readonly (readonly [number, number])[] = [
  [-905.7, 2806],
  [-899.8, 2795.9],
  [-850.9, 2711.5],
  [-819.6, 2652.4],
  [-806, 2623.5],
  [-792, 2593.6],
  [-785.7, 2580.2],
  [-774.3, 2554.7],
  [-758.5, 2519.3],
  [-735.7, 2457.5],
  [-719.1, 2402.5],
  [-704.5, 2351.3],
  [-681.4, 2260.9],
  [-663.7, 2176.2],
  [-645.7, 2032.7],
  [-639.5, 1982.7],
  [-638.3, 1930.1],
  [-637.5, 1840.6],
  [-637.3, 1812.3],
  [-639.4, 1764.7],
  [-647.1, 1680.4],
  [-660.2, 1599.9],
  [-681.8, 1490.5],
  [-702.7, 1404.4],
  [-714.1, 1366.1],
  [-722.7, 1348.7],
  [-735.4, 1311.2],
  [-757.4, 1249.6],
  [-788.5, 1178.4],
  [-821.2, 1106],
  [-854.1, 1032.6],
  [-942, 889.1],
  [-974.3, 840.7],
  [-1012, 788.1],
  [-1072.4, 700.7],
  [-1126.3, 621],
  [-1169.4, 566.4],
  [-1276.4, 435.4],
  [-1334.7, 366.7],
  [-1420.8, 267.8],
  [-1466.6, 214.9],
  [-1514.2, 152.2],
  [-1543.1, 108.4],
  [-1574.4, 73.1],
  [-1608.7, 43.2],
  [-1663.6, 2.2],
  [-1719.9, -38.6],
  [-1767.3, -64],
  [-1848.1, -97.5],
];

// South approach viaduct polyline continuing from `worli-sea-face-sea-link-south` GLB south end
// (-1714.8, -7115.5) toward the Worli peninsula shoreline.
const WORLI_SOUTH_APPROACH_CURVE: readonly (readonly [number, number])[] = [
  [-1714.8, -7115.5],
  [-1748.7, -7004.8],
  [-1775.6, -6900.4],
  [-1784.0, -6786.2],
];

/** Deterministic pseudo-random helper seeded from instance index (Rule 8). */
function seededUnit(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Build a flat ground turf `ShapeGeometry` lying on the XZ plane at `y = 0.03`. */
function createTurfGeometry(polygon: readonly (readonly [number, number])[]): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < polygon.length; i += 1) {
    const [x, z] = polygon[i]!;
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.03, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Sample evenly spaced `[x, z, nx, nz, tx, tz]` frames along a polyline (normal points seaward/west). */
function sampleCurveFrames(
  curve: readonly (readonly [number, number])[],
  spacingM: number,
): Array<[number, number, number, number, number, number]> {
  const out: Array<[number, number, number, number, number, number]> = [];
  if (curve.length < 2) return out;
  let carry = 0;
  for (let i = 0; i < curve.length - 1; i += 1) {
    const [x0, z0] = curve[i]!;
    const [x1, z1] = curve[i + 1]!;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 1e-3) continue;
    const tx = dx / segLen;
    const tz = dz / segLen;
    // Left-of-northward-travel normal points seaward (west) along Back Bay.
    const nx = tz;
    const nz = -tx;
    let d = carry;
    while (d < segLen) {
      const t = d / segLen;
      out.push([x0 + dx * t, z0 + dz * t, nx, nz, tx, tz]);
      d += spacingM;
    }
    carry = d - segLen;
  }
  return out;
}

/** Build a lightweight merged concrete deck + parapets geometry along a viaduct curve. */
function createApproachDeckGeometry(
  curve: readonly (readonly [number, number])[],
  width = 24,
  height = 2.6,
  deckCenterY = 14.0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const pushBox = (
    cx: number,
    cy: number,
    cz: number,
    len: number,
    w: number,
    h: number,
    yaw: number,
  ): void => {
    const base = positions.length / 3;
    const hw = w * 0.5;
    const hl = len * 0.5;
    const hh = h * 0.5;
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    const corners: readonly [number, number, number][] = [
      [-hw, -hh, -hl],
      [hw, -hh, -hl],
      [hw, hh, -hl],
      [-hw, hh, -hl],
      [-hw, -hh, hl],
      [hw, -hh, hl],
      [hw, hh, hl],
      [-hw, hh, hl],
    ];
    for (const [lx, ly, lz] of corners) {
      positions.push(cx + lx * cs + lz * sn, cy + ly, cz - lx * sn + lz * cs);
    }
    const faces: readonly number[] = [
      0,
      2,
      1,
      0,
      3,
      2, // back
      4,
      5,
      6,
      4,
      6,
      7, // front
      3,
      7,
      6,
      3,
      6,
      2, // top
      0,
      1,
      5,
      0,
      5,
      4, // bottom
      0,
      4,
      7,
      0,
      7,
      3, // left
      1,
      2,
      6,
      1,
      6,
      5, // right
    ];
    for (const idx of faces) indices.push(base + idx);
  };

  for (let i = 0; i < curve.length - 1; i += 1) {
    const [x0, z0] = curve[i]!;
    const [x1, z1] = curve[i + 1]!;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz) + 2.0; // slight overlap avoids hairline cracks at joints
    const yaw = Math.atan2(dx, dz);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    pushBox(mx, deckCenterY, mz, len, width, height, yaw);
    // Twin low-profile pier columns near each segment midpoint
    pushBox(mx, deckCenterY * 0.5 - 0.5, mz, 3.4, 14.0, deckCenterY, yaw);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Return the `flyaroundbkk` quality configuration for a given tier. */
export function getQualityConfig(tier: EnvQualityTier): EnvQualityConfig {
  const cfg = QUALITY_PRESETS[tier];
  return { ...cfg };
}

const DEFAULT_HOUR = 19.0;
const DEFAULT_WEATHER: EnvWeatherInput = 'drizzle';
const ENV_BASE = '/env';

async function importEnvModule<T>(subpath: string): Promise<T> {
  const url = `${ENV_BASE}${subpath}`;
  return (await import(/* @vite-ignore */ url)) as T;
}

/**
 * Runtime wrapper around the vendored `flyaroundbkk` environment renderer.
 */
export class EnvRenderer {
  private engine: FlyaroundEngine | null = null;
  private weatherMod: FlyaroundWeatherModule | null = null;
  private lensMod: FlyaroundLensModule | null = null;
  private hooksMod: FlyaroundHooksModule | null = null;
  private propsMod: FlyaroundPropsModule | null = null;
  private mods: FlyaroundBasicMod[] = [];
  private staticWorker: Worker | null = null;
  private actorsRoot: THREE.Group | null = null;
  private dressingsGroup: THREE.Group | null = null;
  private queensNecklaceMesh: THREE.InstancedMesh | null = null;
  private queensNecklaceMat: THREE.MeshBasicMaterial | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private sunLight: THREE.DirectionalLight | null = null;
  private cityOrigin: [number, number] = [DEFAULT_ENV_CITY_ORIGIN[0], DEFAULT_ENV_CITY_ORIGIN[1]];
  private currentTier: EnvQualityTier = 'low';
  private vignetteEnabled = true;
  private reducedLightning = false;
  private minNearPlane = 0.5;
  private viewportW = 1;
  private viewportH = 1;
  private initialized = false;
  private disposed = false;

  // Scratch vectors reused every frame (zero per-frame allocations).
  private readonly focusEnv = new THREE.Vector3(0, 0, 0);
  private readonly forwardScratch = new THREE.Vector3(0, 0, -1);
  private readonly tempVec = new THREE.Vector3();
  private lastCamDist = 60;

  // Multi-pass stats captured immediately after E.frame().
  private readonly stats: EnvRenderStats = {
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    programs: 0,
    filesLoaded: 0,
    filesWanted: 0,
    idle: false,
    singleThreeInstance: false,
  };

  /** True when app `THREE` and `/env/lib/three.module.js` are the exact same object (Rule E). */
  public get singleThreeInstance(): boolean {
    return this.stats.singleThreeInstance;
  }

  /**
   * Initialize the vendored environment engine on an existing canvas.
   */
  public async init(canvas: HTMLCanvasElement, options: EnvInitOptions = {}): Promise<void> {
    if (this.initialized) return;

    const preset = options.preset ?? 'low';
    const hour = options.hour ?? DEFAULT_HOUR;
    const weather = options.weather ?? DEFAULT_WEATHER;

    this.currentTier = preset;
    this.viewportW = Math.max(2, canvas.clientWidth || canvas.width || window.innerWidth || 1280);
    this.viewportH = Math.max(2, canvas.clientHeight || canvas.height || window.innerHeight || 720);

    // Load only the permitted environment modules (NO controls/page/ui/spots/traffic/bird/people/sound).
    const [
      envThree,
      engine,
      cityMod,
      groundMod,
      weatherMod,
      rooftopsMod,
      signsMod,
      streetsMod,
      airMod,
      lensMod,
      hooksMod,
      lightmapMod,
      propsMod,
    ] = await Promise.all([
      importEnvModule<typeof THREE>('/lib/three.module.js'),
      importEnvModule<FlyaroundEngine>('/js/engine.js'),
      importEnvModule<FlyaroundCityModule>('/js/city.js'),
      importEnvModule<FlyaroundGroundModule>('/js/extras/ground.js'),
      importEnvModule<FlyaroundWeatherModule>('/js/mod/weather.js'),
      importEnvModule<FlyaroundBasicMod>('/js/mod/rooftops.js'),
      importEnvModule<FlyaroundBasicMod>('/js/mod/signs.js'),
      importEnvModule<FlyaroundBasicMod>('/js/mod/streets.js'),
      importEnvModule<FlyaroundBasicMod>('/js/mod/air.js'),
      importEnvModule<FlyaroundLensModule>('/js/mod/lens.js'),
      importEnvModule<FlyaroundHooksModule>('/js/hooks.js'),
      importEnvModule<FlyaroundLightmapModule>('/js/lightmap.js'),
      importEnvModule<FlyaroundPropsModule>('/js/props.js'),
    ]);

    this.stats.singleThreeInstance = Object.is(THREE, envThree);
    if (!this.stats.singleThreeInstance) {
      throw new Error(
        'Multiple three.js instances detected: app THREE !== /env/lib/three.module.js (ADR-0011 Rule E).',
      );
    }

    await groundMod.surveyed;
    // Register Mumbai extras hooks (e.g. hooks.data suppressing distant stand-in boxes under landmark GLBs).
    await importEnvModule<unknown>('/js/extras/mumbai/page.js').catch(() => undefined);

    this.cityOrigin = [cityMod.CITY.origin[0], cityMod.CITY.origin[1]];
    this.engine = engine;
    this.weatherMod = weatherMod;
    this.lensMod = lensMod;
    this.hooksMod = hooksMod;
    this.propsMod = propsMod;

    // Apply quality settings before E.init() so sky/shadow sizes match the tier.
    this.applyQualityValues(preset);

    await engine.init(canvas, false);
    engine.camera.userData.minNear = this.minNearPlane;
    engine.resize(this.viewportW, this.viewportH);
    engine.setHour(hour);

    // Load low-res ground sheets immediately, upgrade to sharp sheets asynchronously.
    const { x: gx, y: gy, nx, ny } = cityMod.CITY.grid;
    const whole: [number, number, number, number] = [gx, -gy - ny * 5000, nx * 5000, ny * 5000];
    const g0Raw = cityMod.CITY.ground?.[0] ?? whole;
    const g1Raw = cityMod.CITY.ground?.[1] ?? g0Raw;
    const g0: [number, number, number, number] = [
      g0Raw[0] ?? whole[0],
      g0Raw[1] ?? whole[1],
      g0Raw[2] ?? whole[2],
      g0Raw[3] ?? whole[3],
    ];
    const g1: [number, number, number, number] = [
      g1Raw[0] ?? g0[0],
      g1Raw[1] ?? g0[1],
      g1Raw[2] ?? g0[2],
      g1Raw[3] ?? g0[3],
    ];

    const loadGroundPair = async (
      suffix: '' | 's',
      size: { step: number; half: number },
    ): Promise<[THREE.Texture | undefined, THREE.Texture | undefined]> => {
      const pair = await Promise.all([
        engine.loadPhoto(`${ENV_BASE}/data/g0${suffix}.webp`, null, size).catch(() => undefined),
        engine.loadPhoto(`${ENV_BASE}/data/g1${suffix}.webp`, null, size).catch(() => undefined),
      ]);
      return [pair[0], pair[1]];
    };

    void loadGroundPair('s', { step: 16, half: 0 }).then(([a, b]) => {
      if (this.disposed || !this.engine) return;
      this.engine.ground([
        [a, g0[0], g0[1], g0[2], g0[3], 0],
        [b, g1[0], g1[1], g1[2], g1[3], 1],
      ]);
      const half = this.engine.Q.photo < 2048 ? 1 : 0;
      void loadGroundPair('', { step: 64, half }).then(([sa, sb]) => {
        if (this.disposed || !this.engine) return;
        this.engine.reground([sa, sb]);
      });
    });

    // Spawn static.js worker to supply sea water, distant skyline, major roads, lamps, and avenue lightmap.
    this.startStaticWorker(engine, lightmapMod);

    // Optional river.json for inland water mirror culling.
    void fetch(`${ENV_BASE}/data/river.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((pts: unknown) => {
        if (!this.disposed && this.engine && Array.isArray(pts)) {
          this.engine.setRiver(pts);
        }
      })
      .catch(() => {
        // Coastal cities without river.json rely on index.json wet squares.
      });

    // Initialize permitted environment mods only.
    const modList: FlyaroundBasicMod[] = [
      weatherMod,
      rooftopsMod,
      signsMod,
      streetsMod,
      airMod,
      lensMod,
    ];
    this.mods = modList;
    const modCtx = { still: false };
    for (const mod of modList) {
      if (mod.init) {
        try {
          await mod.init(modCtx);
        } catch (err) {
          console.error('[EnvRenderer] mod init failed:', err);
        }
      }
    }
    weatherMod.set(mapWeatherKind(weather), 0);
    weatherMod.setReducedLightning?.(this.reducedLightning);
    this.applyLensForTier(preset);

    // Mount Bambaiya Drive actor root at [offsetX, 0, offsetZ] with lightweight synced lights (zero shadow map).
    const [offsetX, offsetZ] = getEnvOffset(this.cityOrigin);
    const actorsRoot = new THREE.Group();
    actorsRoot.name = 'bambaiya-actors-root';
    actorsRoot.position.set(offsetX, 0, offsetZ);

    const hemiLight = new THREE.HemisphereLight(0xb8d0ff, 0x3b3530, 1.0);
    hemiLight.name = 'bambaiya-actors-hemi';
    const sunLight = new THREE.DirectionalLight(0xfff1dc, 1.5);
    sunLight.name = 'bambaiya-actors-sun';
    sunLight.castShadow = false;
    actorsRoot.add(hemiLight, sunLight);

    // Mount matte green maidans, Marine Drive tetrapods / Queen's Necklace globes,
    // and Worli Sea Link south approach deck inside actorsRoot (all disposed cleanly).
    const dressingsGroup = this.buildMumbaiDressings();
    actorsRoot.add(dressingsGroup);
    this.dressingsGroup = dressingsGroup;

    engine.scene.add(actorsRoot);
    this.actorsRoot = actorsRoot;
    this.hemiLight = hemiLight;
    this.sunLight = sunLight;
    this.syncActorLights();

    this.initialized = true;
  }

  private buildMumbaiDressings(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'bambaiya-mumbai-dressings';

    // 1. Matte green turf polygons for Oval Maidan & Mahalaxmi Racecourse (replaces dry-season brown soil).
    const ovalGeo = createTurfGeometry(OVAL_MAIDAN_POLYGON);
    const ovalMat = new THREE.MeshStandardMaterial({
      color: 0x4c6b3d,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      side: THREE.DoubleSide,
    });
    const ovalMesh = new THREE.Mesh(ovalGeo, ovalMat);
    ovalMesh.name = 'turf-oval-maidan';
    ovalMesh.receiveShadow = true;
    group.add(ovalMesh);

    const raceGeo = createTurfGeometry(MAHALAXMI_RACECOURSE_POLYGON);
    const raceMat = new THREE.MeshStandardMaterial({
      color: 0x466238,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      side: THREE.DoubleSide,
    });
    const raceMesh = new THREE.Mesh(raceGeo, raceMat);
    raceMesh.name = 'turf-mahalaxmi-racecourse';
    raceMesh.receiveShadow = true;
    group.add(raceMesh);

    // 2. Instanced coastal concrete tetrapods along Marine Drive seaward edge (1 draw call).
    const tetrapodFrames = sampleCurveFrames(MARINE_DRIVE_CURVE, 16);
    if (tetrapodFrames.length > 0) {
      const podGeo = new THREE.OctahedronGeometry(1.45, 0);
      const podMat = new THREE.MeshStandardMaterial({
        color: 0x8e8d87,
        roughness: 0.92,
        metalness: 0.02,
      });
      const podMesh = new THREE.InstancedMesh(podGeo, podMat, tetrapodFrames.length);
      podMesh.name = 'marine-drive-tetrapods';
      const dummy = new THREE.Object3D();
      for (let i = 0; i < tetrapodFrames.length; i += 1) {
        const [x, z, nx, nz] = tetrapodFrames[i]!;
        const jitter = (seededUnit(i + 1) - 0.5) * 1.4;
        const offset = 9.5 + jitter;
        dummy.position.set(x + nx * offset, 0.55 + seededUnit(i + 17) * 0.25, z + nz * offset);
        dummy.rotation.set(
          seededUnit(i + 3) * Math.PI,
          seededUnit(i + 7) * Math.PI * 2,
          seededUnit(i + 11) * Math.PI,
        );
        const s = 0.85 + seededUnit(i + 23) * 0.35;
        dummy.scale.set(s * 1.15, s * 0.9, s * 1.15);
        dummy.updateMatrix();
        podMesh.setMatrixAt(i, dummy.matrix);
      }
      podMesh.instanceMatrix.needsUpdate = true;
      group.add(podMesh);
    }

    // 3. Instanced warm amber-gold Queen's Necklace lamp globes along Marine Drive (1 draw call).
    const lampFrames = sampleCurveFrames(MARINE_DRIVE_CURVE, 34);
    if (lampFrames.length > 0) {
      const globeGeo = new THREE.SphereGeometry(0.95, 8, 6);
      const globeMat = new THREE.MeshBasicMaterial({
        color: 0xffcc6e,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const globeMesh = new THREE.InstancedMesh(globeGeo, globeMat, lampFrames.length);
      globeMesh.name = 'marine-drive-queens-necklace';
      const dummy = new THREE.Object3D();
      for (let i = 0; i < lampFrames.length; i += 1) {
        const [x, z, nx, nz] = lampFrames[i]!;
        dummy.position.set(x + nx * 2.8, 6.2, z + nz * 2.8);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        globeMesh.setMatrixAt(i, dummy.matrix);
      }
      globeMesh.instanceMatrix.needsUpdate = true;
      globeMesh.visible = false;
      this.queensNecklaceMesh = globeMesh;
      this.queensNecklaceMat = globeMat;
      group.add(globeMesh);
    }

    // 4. Worli Sea Link south approach deck extension joining GLB end (-1714.8, -7115.5) toward shore.
    const approachGeo = createApproachDeckGeometry(WORLI_SOUTH_APPROACH_CURVE, 24, 2.6, 14.0);
    const approachMat = new THREE.MeshStandardMaterial({
      color: 0x5d636b,
      roughness: 0.86,
      metalness: 0.05,
    });
    const approachMesh = new THREE.Mesh(approachGeo, approachMat);
    approachMesh.name = 'worli-sealink-south-approach';
    group.add(approachMesh);

    return group;
  }

  private applyLensForTier(tier: EnvQualityTier): void {
    if (!this.lensMod) return;
    if (tier === 'low') {
      this.lensMod.set({
        dof: 0,
        motion: 0,
        halation: 0,
        streak: 0,
        fringe: 0,
        grain: 0,
        soft: 0,
        bloom: 0.45,
        vignette: this.vignetteEnabled ? 0.35 : 0,
      });
    } else {
      this.lensMod.set({
        dof: 0,
        motion: 0.35,
        halation: 0.7,
        streak: 0.65,
        fringe: 0.4,
        grain: 0.25,
        soft: 0.2,
        bloom: 0.75,
        vignette: this.vignetteEnabled ? 0.55 : 0,
      });
    }
  }

  private startStaticWorker(engine: FlyaroundEngine, lightmapMod: FlyaroundLightmapModule): void {
    const worker = new Worker(`${ENV_BASE}/js/static.js`, { type: 'module', name: 'env-static' });
    let due = 6;
    worker.onerror = (e) => {
      console.error('[EnvRenderer] static worker error:', e.message);
    };
    worker.onmessage = (e: MessageEvent<StaticWorkerMessage>) => {
      if (this.disposed) return;
      const d = e.data;
      if (d.err) {
        console.error('[EnvRenderer] static layer error:', d.err);
        return;
      }
      if (--due === 0) {
        worker.terminate();
        if (this.staticWorker === worker) this.staticWorker = null;
      }
      if (d.rails) return; // Traffic/rail handled by Bambaiya Drive.
      if (d.lamps) {
        engine.lamps(d.lamps[0], d.lamps[1]);
        return;
      }
      if (d.avenues) {
        lightmapMod.setAvenues(d.avenues);
        return;
      }
      if (d.sky) engine.farSky(d.sky);
      if (d.major) engine.farRoads(d.major);
      if (d.water) engine.water(d.water);
    };
    this.staticWorker = worker;
  }

  private applyQualityValues(tier: EnvQualityTier): void {
    if (!this.engine) return;
    const cfg = getQualityConfig(tier);
    const q = this.engine.Q;
    q.near = cfg.near;
    q.mid = cfg.mid;
    q.load = cfg.load;
    q.trees = cfg.trees;
    q.shadow = cfg.shadow;
    q.tier = cfg.tier;
    q.mirror = cfg.mirror;
    q.scale = cfg.scale;
    q.taa = cfg.taa;
    this.currentTier = tier;
    this.applyLensForTier(tier);
  }

  private syncActorLights(): void {
    if (!this.engine || !this.hemiLight || !this.sunLight) return;
    const g = this.engine.G;
    const sunDir = g.uSun.value;
    const sunCol = g.uSunCol.value;
    const skyCol = g.uSkyCol.value;
    const gndCol = g.uGndCol.value;
    const night = g.uNight.value;

    this.sunLight.position.set(sunDir.x * 120, Math.max(sunDir.y, 0.08) * 120, sunDir.z * 120);
    // Tone linear HDR engine colors gently for standard MeshStandardMaterial actors.
    const sunMax = Math.max(sunCol.x, sunCol.y, sunCol.z, 1e-4);
    this.sunLight.color.setRGB(sunCol.x / sunMax, sunCol.y / sunMax, sunCol.z / sunMax);
    this.sunLight.intensity = Math.min(2.6, Math.max(0.15, sunMax * 0.42));

    const skyMax = Math.max(skyCol.x, skyCol.y, skyCol.z, 1e-4);
    this.hemiLight.color.setRGB(skyCol.x / skyMax, skyCol.y / skyMax, skyCol.z / skyMax);
    const gndMax = Math.max(gndCol.x, gndCol.y, gndCol.z, 1e-4);
    this.hemiLight.groundColor.setRGB(gndCol.x / gndMax, gndCol.y / gndMax, gndCol.z / gndMax);
    this.hemiLight.intensity = Math.min(1.6, Math.max(0.45, skyMax * 0.9 + night * 0.45));

    // Modulate Marine Drive Queen's Necklace amber pearls smoothly with night factor (zero allocations).
    if (this.queensNecklaceMesh && this.queensNecklaceMat) {
      const glow = Math.max(0, Math.min(1, (night - 0.08) / 0.45));
      this.queensNecklaceMesh.visible = glow > 0.02;
      this.queensNecklaceMat.opacity = glow * 0.88;
    }
  }

  /**
   * Update the environment camera from Bambaiya Drive local coordinates.
   * Zero per-frame allocations.
   */
  public setCamera(
    pos: Vec3Like,
    quat: THREE.Quaternion,
    fov: number,
    focusLocal?: Vec3Like,
    dist?: number,
  ): void {
    if (!this.engine) return;
    const cam = this.engine.camera;
    localToEnv(pos.x, pos.y, pos.z, this.cityOrigin, cam.position);
    cam.quaternion.copy(quat);
    if (Math.abs(cam.fov - fov) > 1e-4) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();

    if (focusLocal) {
      localToEnv(focusLocal.x, focusLocal.y, focusLocal.z, this.cityOrigin, this.focusEnv);
      this.lastCamDist =
        dist !== undefined ? dist : Math.max(10, cam.position.distanceTo(this.focusEnv));
    } else {
      const lookDist = dist ?? 60;
      this.forwardScratch.set(0, 0, -1).applyQuaternion(quat);
      this.focusEnv.copy(cam.position).addScaledVector(this.forwardScratch, lookDist);
      this.lastCamDist = lookDist;
    }
  }

  /** Set time of day (local clock hours `0..24`). */
  public setTimeOfDay(hour: number): void {
    if (!this.engine) return;
    const wrapped = ((hour % 24) + 24) % 24;
    this.engine.setHour(wrapped);
    this.syncActorLights();
  }

  /** Transition weather using Bambaiya Drive weather identifiers. */
  public setWeather(kind: EnvWeatherInput, transitionSec = 6): void {
    if (!this.weatherMod) return;
    this.weatherMod.set(mapWeatherKind(kind), transitionSec);
  }

  /** Apply a quality tier (`low` matches sharp iGPU preset) and re-allocate targets if scale changed. */
  public setQuality(tier: EnvQualityTier): void {
    if (!this.engine) return;
    const prevScale = this.engine.Q.scale;
    this.applyQualityValues(tier);
    if (Math.abs(this.engine.Q.scale - prevScale) > 1e-4) {
      this.engine.resize(this.viewportW, this.viewportH);
    }
  }

  /** Set the minimum near-clip plane distance used by `engine.frame()` (e.g. `0.2` for hood cam). */
  public setMinNear(near: number): void {
    const clamped = Math.max(0.05, Math.min(5.0, near));
    this.minNearPlane = clamped;
    if (this.engine) {
      this.engine.camera.userData.minNear = clamped;
    }
  }

  /** Toggle camera lens vignette cleanly without affecting sharpness/DOF settings. */
  public setVignette(enabled: boolean): void {
    this.vignetteEnabled = enabled;
    this.applyLensForTier(this.currentTier);
  }

  /** Accessibility toggle suppressing bright monsoon lightning bolts and capping cloud flash. */
  public setReducedLightning(enabled: boolean): void {
    this.reducedLightning = enabled;
    this.weatherMod?.setReducedLightning?.(enabled);
  }

  /**
   * Advance pre-start shader compilation, tile data loading, and near-ring builds so the
   * loading screen can remain visible until the first interactive frame is ready.
   */
  public stepWarmup(): EnvWarmupProgress {
    if (!this.initialized || !this.engine || this.disposed) {
      return {
        stage: 'engine',
        percent: 10,
        detail: 'Initializing renderer',
        shadersLeft: 0,
        shadersTotal: 0,
        filesWanted: 0,
        idle: false,
        ready: false,
      };
    }

    const eye = this.engine.camera.position;
    this.tempVec.copy(eye);
    this.engine.stream(this.tempVec, this.focusEnv);
    const prep = this.engine.prepare();
    const filesLoaded = this.engine.stat.files;
    const filesWanted = this.engine.stat.want;
    const isIdle = this.engine.idle();
    const waiting = this.hooksMod ? this.hooksMod.waiting(eye, this.engine.Q.near) : false;

    if (prep.left > 0 && !prep.fine) {
      const doneRatio =
        prep.total > 0 ? Math.max(0, Math.min(1, (prep.total - prep.left) / prep.total)) : 0;
      return {
        stage: 'shaders',
        percent: Math.round(20 + doneRatio * 35),
        detail: `Compiling shaders (${prep.left} left)`,
        shadersLeft: prep.left,
        shadersTotal: prep.total,
        filesWanted,
        idle: isIdle,
        ready: false,
      };
    }

    if (filesWanted > 0 && filesLoaded < filesWanted) {
      const dataRatio = Math.max(0, Math.min(1, filesLoaded / filesWanted));
      return {
        stage: 'data',
        percent: Math.round(55 + dataRatio * 25),
        detail: `Loading city data (${filesLoaded}/${filesWanted})`,
        shadersLeft: prep.left,
        shadersTotal: prep.total,
        filesWanted,
        idle: isIdle,
        ready: false,
      };
    }

    if (!isIdle || waiting) {
      return {
        stage: 'tiles',
        percent: waiting ? 84 : 92,
        detail: 'Building nearby streets',
        shadersLeft: prep.left,
        shadersTotal: prep.total,
        filesWanted,
        idle: isIdle,
        ready: false,
      };
    }

    return {
      stage: 'ready',
      percent: 100,
      detail: 'Ready',
      shadersLeft: prep.left,
      shadersTotal: prep.total,
      filesWanted,
      idle: true,
      ready: true,
    };
  }

  /** Resize internal render targets to match viewport CSS dimensions. */
  public resize(width: number, height: number): void {
    this.viewportW = Math.max(2, width);
    this.viewportH = Math.max(2, height);
    if (!this.engine) return;
    this.engine.resize(this.viewportW, this.viewportH);
  }

  /** Advance mods, stream tiles, sync actor lights, render one frame, and snapshot Rule A stats. */
  public update(dt: number): void {
    if (!this.engine || this.disposed) return;
    const clampedDt = Math.max(0, Math.min(0.1, dt));
    const eye = this.engine.camera.position;

    for (let i = 0; i < this.mods.length; i++) {
      this.mods[i]?.update?.(clampedDt, eye);
    }
    this.propsMod?.updateProps(eye);

    this.tempVec.copy(eye);
    this.engine.stream(this.tempVec, this.focusEnv);
    this.syncActorLights();
    this.engine.frame(clampedDt, this.focusEnv, this.lastCamDist);

    // Rule A: capture multi-pass renderer.info.render totals right AFTER E.frame().
    const info = this.engine.renderer.info;
    this.stats.calls = info.render.calls;
    this.stats.triangles = info.render.triangles;
    this.stats.geometries = info.memory.geometries;
    this.stats.textures = info.memory.textures;
    this.stats.programs = info.programs ? info.programs.length : 0;
    this.stats.filesLoaded = this.engine.stat.files;
    this.stats.filesWanted = this.engine.stat.want;
    this.stats.idle = this.engine.idle();
  }

  /** Current Rule A multi-pass frame stats (returns internal snapshot reference; do not mutate). */
  public getStats(): Readonly<EnvRenderStats> {
    return this.stats;
  }

  /** Active `flyaroundbkk` `THREE.Scene`. */
  public getScene(): THREE.Scene {
    if (!this.engine) {
      throw new Error('EnvRenderer not initialized');
    }
    return this.engine.scene;
  }

  /** Active `flyaroundbkk` shadow-caster `THREE.Scene`. */
  public getShadowScene(): THREE.Scene | null {
    return this.engine?.shadowScene ?? null;
  }

  /** Active `flyaroundbkk` global uniform bag (`E.G`). */
  public getUniforms(): EnvActorUniforms | null {
    return this.engine?.G ?? null;
  }

  /** `[offsetX, offsetZ]` converting Bambaiya Drive local coordinates to env scene coordinates. */
  public getEnvOffset(): readonly [number, number] {
    return getEnvOffset(this.cityOrigin);
  }

  /**
   * Group mounted inside `E.scene` at `[offsetX, 0, offsetZ]` so Bambaiya Drive
   * actors (vehicles, traffic, pedestrians, custom landmarks) can use local coords directly.
   */
  public getActorsRoot(): THREE.Group {
    if (!this.actorsRoot) {
      throw new Error('EnvRenderer not initialized');
    }
    return this.actorsRoot;
  }

  /** Underlying `THREE.WebGLRenderer` owned by the engine. */
  public getRenderer(): THREE.WebGLRenderer {
    if (!this.engine) {
      throw new Error('EnvRenderer not initialized');
    }
    return this.engine.renderer;
  }

  /** Active `CITY.origin` `[easting, northing]` in EPSG:32643. */
  public getCityOrigin(): readonly [number, number] {
    return this.cityOrigin;
  }

  /** Active quality preset tier. */
  public getQualityTier(): EnvQualityTier {
    return this.currentTier;
  }

  /** Release worker, actor lights, and references cleanly. */
  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.staticWorker) {
      this.staticWorker.terminate();
      this.staticWorker = null;
    }
    if (this.dressingsGroup) {
      this.dressingsGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) mat?.dispose();
      });
      this.dressingsGroup.removeFromParent();
      this.dressingsGroup = null;
      this.queensNecklaceMesh = null;
      this.queensNecklaceMat = null;
    }
    if (this.actorsRoot && this.engine) {
      this.engine.scene.remove(this.actorsRoot);
    }
    if (this.hemiLight) {
      this.hemiLight.dispose();
      this.hemiLight = null;
    }
    if (this.sunLight) {
      this.sunLight.dispose();
      this.sunLight = null;
    }
    this.actorsRoot = null;
    this.engine = null;
    this.weatherMod = null;
    this.lensMod = null;
    this.hooksMod = null;
    this.propsMod = null;
    this.mods = [];
    this.initialized = false;
  }
}
