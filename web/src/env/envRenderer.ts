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
  // Matches `?lite` verified baseline on Intel Iris Plus D3D11 (ADR-0011).
  low: {
    near: 1100,
    mid: 2200,
    load: 1500,
    trees: 700,
    shadow: 1024,
    tier: 1,
    mirror: false,
    scale: 0.75,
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
  },
};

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
  private propsMod: FlyaroundPropsModule | null = null;
  private mods: FlyaroundBasicMod[] = [];
  private staticWorker: Worker | null = null;
  private actorsRoot: THREE.Group | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private sunLight: THREE.DirectionalLight | null = null;
  private cityOrigin: [number, number] = [DEFAULT_ENV_CITY_ORIGIN[0], DEFAULT_ENV_CITY_ORIGIN[1]];
  private currentTier: EnvQualityTier = 'low';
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
      importEnvModule<FlyaroundBasicMod>('/js/mod/lens.js'),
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
    this.propsMod = propsMod;

    // Apply quality settings before E.init() so sky/shadow sizes match the tier.
    this.applyQualityValues(preset);

    await engine.init(canvas, false);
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

    engine.scene.add(actorsRoot);
    this.actorsRoot = actorsRoot;
    this.hemiLight = hemiLight;
    this.sunLight = sunLight;
    this.syncActorLights();

    this.initialized = true;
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
    this.currentTier = tier;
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

  /** Apply a quality tier (`low` matches `?lite`) and re-allocate targets if scale changed. */
  public setQuality(tier: EnvQualityTier): void {
    if (!this.engine) return;
    const prevScale = this.engine.Q.scale;
    this.applyQualityValues(tier);
    if (Math.abs(this.engine.Q.scale - prevScale) > 1e-4) {
      this.engine.resize(this.viewportW, this.viewportH);
    }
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
    this.propsMod = null;
    this.mods = [];
    this.initialized = false;
  }
}
