import * as THREE from 'three';
import { CAMERA_BOOKMARKS, getQualityPreset } from '../core/cityConfig.ts';
import type {
  BookmarkPose,
  DebugColorMode,
  QualityPreset,
  QualityPresetName,
  RendererMode,
} from '../core/worldInterfaces.ts';
import { WeatherController } from '../weather/index.ts';
import {
  DeferredPipeline,
  isDeferredGbufferMaterial,
  type DeferredFrameContext,
  type ToneMapperMode,
} from './deferred/index.ts';
import { HdriEnvironmentBank, selectHdriSlot, type HdriSlot } from './pbr/hdriLoader.ts';
import { MumbaiMaterialFactory } from './materials.ts';
import { createPostFxPipeline } from './postfx.ts';
import { SkyController } from './sky.ts';

export interface ShadowConfig {
  readonly enabled: boolean;
  readonly mapSize: number;
  readonly frustumHalfExtent: number;
}

export function computeShadowConfig(preset: QualityPreset): ShadowConfig {
  if (preset.name === 'low') {
    return {
      enabled: false,
      mapSize: 512,
      frustumHalfExtent: preset.shadowDistanceM,
    };
  }
  const mapSize = preset.name === 'medium' ? 1024 : 2048;
  return {
    enabled: true,
    mapSize,
    frustumHalfExtent: preset.shadowDistanceM,
  };
}

export function computeRendererPixelRatio(devicePixelRatio: number, preset: QualityPreset): number {
  const clampedDpr = Math.min(Math.max(devicePixelRatio || 1, 1), 2);
  return clampedDpr * preset.renderScale;
}

export interface RendererLike {
  setPixelRatio(value: number): void;
  shadowMap: {
    enabled: boolean;
    type: THREE.ShadowMapType;
  };
}

/**
 * Apply QualityPreset render scale, shadow budget, and draw-distance far plane.
 */
export function applyPresetToRenderer(
  renderer: RendererLike,
  camera: THREE.PerspectiveCamera,
  sunLight: THREE.DirectionalLight,
  preset: QualityPreset,
  devicePixelRatio = typeof window !== 'undefined' ? window.devicePixelRatio : 1,
): void {
  renderer.setPixelRatio(computeRendererPixelRatio(devicePixelRatio, preset));

  const shadowCfg = computeShadowConfig(preset);
  renderer.shadowMap.enabled = shadowCfg.enabled;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  sunLight.castShadow = shadowCfg.enabled;

  if (shadowCfg.enabled) {
    const ext = shadowCfg.frustumHalfExtent;
    sunLight.shadow.camera.left = -ext;
    sunLight.shadow.camera.right = ext;
    sunLight.shadow.camera.top = ext;
    sunLight.shadow.camera.bottom = -ext;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = Math.max(ext * 4, 480);
    sunLight.shadow.camera.updateProjectionMatrix();
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    if (
      sunLight.shadow.mapSize.width !== shadowCfg.mapSize ||
      sunLight.shadow.mapSize.height !== shadowCfg.mapSize
    ) {
      sunLight.shadow.mapSize.set(shadowCfg.mapSize, shadowCfg.mapSize);
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
    }
  } else if (sunLight.shadow.map) {
    sunLight.shadow.map.dispose();
    sunLight.shadow.map = null;
  }

  const targetFar = Math.max(preset.drawDistanceM * 2.4, 3200);
  if (Math.abs(camera.far - targetFar) > 0.5) {
    camera.far = targetFar;
    camera.updateProjectionMatrix();
  }
}

export function parseDebugColorMode(raw: string | null): DebugColorMode {
  if (raw === 'archetype' || raw === 'height_source') {
    return raw;
  }
  return 'normal';
}

export function parseTimeOfDay(raw: string | null, fallback = 10.5): number {
  if (raw === null || raw.trim() === '') {
    return fallback;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return ((num % 24) + 24) % 24;
}

const BOOKMARK_ALIASES: Readonly<Record<string, BookmarkPose['id']>> = {
  'marine-drive': 'marine-drive-sunset',
  worli: 'worli-seaface',
};

export function parseBookmarkId(raw: string | null): BookmarkPose['id'] | null {
  if (!raw) {
    return null;
  }
  const key = raw.trim().toLowerCase();
  const aliased = BOOKMARK_ALIASES[key];
  if (aliased) {
    return aliased;
  }
  if (key in CAMERA_BOOKMARKS) {
    return key as BookmarkPose['id'];
  }
  return null;
}

export interface WorldSceneHandle {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly worldRoot: THREE.Group;
  readonly sky: SkyController;
  readonly materials: MumbaiMaterialFactory;
  readonly weather: WeatherController;
  readonly seaMesh: THREE.Mesh;
  readonly deferred: DeferredPipeline;
  getPreset(): QualityPreset;
  setPreset(presetOrName: QualityPreset | QualityPresetName): void;
  setRendererMode(mode: RendererMode): void;
  getToneMapper(): ToneMapperMode;
  setToneMapper(mode: ToneMapperMode): void;
  warmUp(onProgress?: (fraction: number, label: string) => void): Promise<void>;
  loadAssets(onProgress?: (fraction: number, label: string) => void): Promise<void>;
  getTimeOfDay(): number;
  setTimeOfDay(timeOfDay: number): void;
  getDebugColorMode(): DebugColorMode;
  setDebugColorMode(mode: DebugColorMode): void;
  applyBookmark(bookmarkId: BookmarkPose['id']): void;
  update(dtSec: number): void;
  resize(width: number, height: number): void;
  render(): void;
  dispose(): void;
}

/**
 * Create the M2 WebGL2 Mumbai world scene with procedural sky, Arabian Sea,
 * weather overlay, shared material factory, and quality-preset tuning.
 */
export function createWorldScene(
  container: HTMLElement,
  initialPreset: QualityPreset = getQualityPreset('low'),
): WorldSceneHandle {
  const canvas = document.createElement('canvas');
  const gl2 = canvas.getContext('webgl2', {
    antialias: initialPreset.name !== 'low',
    powerPreference: 'high-performance',
  });
  if (!gl2) {
    throw new Error('WebGL2 context is unavailable on this device.');
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl2,
    antialias: initialPreset.name !== 'low',
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const width = container.clientWidth || window.innerWidth || 1280;
  const height = container.clientHeight || window.innerHeight || 720;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(65, width / Math.max(height, 1), 0.25, 3600);
  const gateway = CAMERA_BOOKMARKS.gateway;
  camera.position.set(gateway.position[0], gateway.position[1], gateway.position[2]);
  camera.lookAt(gateway.lookAt[0], gateway.lookAt[1], gateway.lookAt[2]);

  const worldRoot = new THREE.Group();
  worldRoot.name = 'bambaiya-world-root';
  scene.add(worldRoot);

  const sky = new SkyController();
  sky.skyMesh.userData.m7rPass = 'forward-transparent';
  sky.attachToScene(scene);

  let currentPreset = initialPreset;
  let timeOfDay = 10.5;
  let debugColorMode: DebugColorMode = 'normal';
  let elapsedSec = 0;

  applyPresetToRenderer(renderer, camera, sky.sunLight, currentPreset);
  const deferred = new DeferredPipeline(renderer, currentPreset, width, height);

  const materials = new MumbaiMaterialFactory({
    usePbr: true,
    pbrMode: currentPreset.rendererMode,
    presetName: currentPreset.name,
    sharedDeferredUniforms: deferred.getSharedUniforms(),
  });
  const hdriBank = new HdriEnvironmentBank({
    baseUrl: '/hdri',
    useHalfFloat: true,
  });
  let activeHdriSlot: HdriSlot | null = null;
  let hdriPendingSlot: HdriSlot | null = null;
  let assetsLoadPromise: Promise<void> | null = null;
  const seaMesh = materials.createSeaPlane(28000);
  seaMesh.userData.m7rPass = 'forward-transparent';
  scene.add(seaMesh);

  const weather = new WeatherController({ initialWeather: 'clear' });
  const rainMesh = weather.getRainMesh();
  rainMesh.userData.m7rPass = 'forward-transparent';
  scene.add(rainMesh);

  const forwardFallbackPreset =
    currentPreset.rendererMode === 'deferred' ? getQualityPreset('low') : currentPreset;
  const postFx = createPostFxPipeline(renderer, forwardFallbackPreset, width, height);
  postFx.resize(width, height, renderer.getPixelRatio());
  deferred.resize(width, height, renderer.getPixelRatio());
  renderer.setSize(width, height, false);
  container.appendChild(canvas);

  const deferredCtx: { -readonly [K in keyof DeferredFrameContext]: DeferredFrameContext[K] } = {
    timeSec: 0,
    dtSec: 0.016,
    nightFactor: 0,
    sunsetFactor: 0,
    wetness: 0,
    cloudCover: 0.1,
    debugColorMode: 0,
    sunDirection: new THREE.Vector3(),
    sunColor: new THREE.Color(),
    sunIntensity: 2.2,
    moonDirection: new THREE.Vector3(),
    zenithColor: new THREE.Color(),
    horizonColor: new THREE.Color(),
    groundColor: new THREE.Color(),
    fogColor: new THREE.Color(),
    fogDensity: 0.0012,
    drawDistanceM: currentPreset.drawDistanceM,
    lightningFlash: 0,
  };

  const syncDeferredCtx = (
    dtSec: number,
    skyState: ReturnType<SkyController['update']>,
    weatherState: ReturnType<WeatherController['update']>,
  ): void => {
    deferredCtx.timeSec = elapsedSec;
    deferredCtx.dtSec = dtSec;
    deferredCtx.nightFactor = skyState.nightFactor;
    deferredCtx.sunsetFactor = skyState.sunsetFactor;
    deferredCtx.wetness = weatherState.wetness;
    deferredCtx.cloudCover = weatherState.cloudCover;
    deferredCtx.debugColorMode =
      debugColorMode === 'archetype' ? 1 : debugColorMode === 'height_source' ? 2 : 0;
    deferredCtx.sunDirection.copy(
      skyState.sunDirection.y > -0.02 ? skyState.sunDirection : skyState.moonDirection,
    );
    deferredCtx.sunColor.copy(skyState.sunColor);
    deferredCtx.sunIntensity = skyState.directionalIntensity;
    deferredCtx.moonDirection.copy(skyState.moonDirection);
    deferredCtx.zenithColor.copy(skyState.zenithColor);
    deferredCtx.horizonColor.copy(skyState.horizonColor);
    deferredCtx.groundColor.copy(skyState.groundColor);
    deferredCtx.fogColor.copy(skyState.fogColor);
    deferredCtx.fogDensity = skyState.fogDensity;
    deferredCtx.drawDistanceM = currentPreset.drawDistanceM;
    deferredCtx.lightningFlash = weatherState.lightningFlash;
    deferred.syncFrameContext(deferredCtx);
  };

  // Run one initial zero-dt update so frame 0 has synced uniforms, fog, and lights
  const initialWeather = weather.update(0, camera.position, 0, sky.fog.color);
  const initialSky = sky.update(
    timeOfDay,
    initialWeather,
    currentPreset.drawDistanceM,
    camera.position,
    0,
  );
  materials.update(0, timeOfDay, initialWeather, debugColorMode, initialSky);
  postFx.setNightFactor(initialSky.nightFactor);
  syncDeferredCtx(0.016, initialSky, initialWeather);
  materials.setEnvironmentProbe(deferred.getProbeTexture());
  renderer.toneMappingExposure = 1.05 + initialSky.nightFactor * 0.28;

  const syncWorldPassTags = (): void => {
    worldRoot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const rawMat = obj.material as THREE.Material | THREE.Material[];
      const isGbuffer =
        currentPreset.rendererMode === 'deferred' && isDeferredGbufferMaterial(rawMat);
      obj.userData.m7rPass = isGbuffer ? 'gbuffer' : 'forward-transparent';
    });
  };

  const applyCurrentPreset = (): void => {
    applyPresetToRenderer(renderer, camera, sky.sunLight, currentPreset);
    const rw = canvas.clientWidth || width;
    const rh = canvas.clientHeight || height;
    const dpr = renderer.getPixelRatio();
    deferred.setPreset(currentPreset);
    deferred.resize(rw, rh, dpr);
    materials.setPbrMode(currentPreset.rendererMode);
    materials.setEnvironmentProbe(deferred.getProbeTexture());
    syncWorldPassTags();
    // Keep legacy forward postFx strictly disabled when deferred pipeline is active
    postFx.setPreset(
      currentPreset.rendererMode === 'deferred' ? getQualityPreset('low') : currentPreset,
    );
    postFx.resize(rw, rh, dpr);
  };

  const setPreset = (presetOrName: QualityPreset | QualityPresetName): void => {
    currentPreset =
      typeof presetOrName === 'string' ? getQualityPreset(presetOrName) : presetOrName;
    applyCurrentPreset();
  };

  const setRendererMode = (mode: RendererMode): void => {
    if (currentPreset.rendererMode === mode) {
      return;
    }
    currentPreset = { ...currentPreset, rendererMode: mode };
    applyCurrentPreset();
  };

  const applyBookmark = (bookmarkId: BookmarkPose['id']): void => {
    const bm = CAMERA_BOOKMARKS[bookmarkId];
    camera.position.set(bm.position[0], bm.position[1], bm.position[2]);
    camera.lookAt(bm.lookAt[0], bm.lookAt[1], bm.lookAt[2]);
    camera.updateMatrixWorld();
    deferred.resetTemporalHistory();
  };

  const applyHdriSlot = (slot: HdriSlot): void => {
    if (slot === activeHdriSlot || slot === hdriPendingSlot) {
      return;
    }
    const cached = hdriBank.getTexture(slot);
    if (cached) {
      activeHdriSlot = slot;
      deferred.setEnvironmentTexture(cached);
      materials.setEnvironmentProbe(cached);
      return;
    }
    hdriPendingSlot = slot;
    void hdriBank
      .loadSlot(slot)
      .then((tex) => {
        if (hdriPendingSlot === slot) {
          hdriPendingSlot = null;
        }
        if (!tex) return;
        const desired = selectHdriSlot(timeOfDay, weather.getState().kind);
        if (desired === slot || activeHdriSlot === null) {
          activeHdriSlot = slot;
          deferred.setEnvironmentTexture(tex);
          materials.setEnvironmentProbe(tex);
        }
      })
      .catch(() => {
        if (hdriPendingSlot === slot) {
          hdriPendingSlot = null;
        }
      });
  };

  const loadAssets = (onProgress?: (fraction: number, label: string) => void): Promise<void> => {
    if (assetsLoadPromise) {
      return assetsLoadPromise;
    }
    assetsLoadPromise = (async () => {
      onProgress?.(0.1, 'Loading CC0 PBR texture packs');
      const slot = selectHdriSlot(timeOfDay, weather.getState().kind);
      const [, envTex] = await Promise.all([
        materials.loadPbrPacks('/pbr', 4),
        hdriBank.loadSlot(slot).catch(() => null),
      ]);
      if (envTex) {
        activeHdriSlot = slot;
        deferred.setEnvironmentTexture(envTex);
        materials.setEnvironmentProbe(envTex);
      }
      onProgress?.(1.0, 'PBR textures and HDRI ready');
    })();
    return assetsLoadPromise;
  };

  const update = (dtSec: number): void => {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    elapsedSec += dt;

    const weatherState = weather.update(dt, camera.position, elapsedSec, sky.fog.color);
    const skyState = sky.update(
      timeOfDay,
      weatherState,
      currentPreset.drawDistanceM,
      camera.position,
      elapsedSec,
    );
    materials.update(elapsedSec, timeOfDay, weatherState, debugColorMode, skyState);
    postFx.setNightFactor(skyState.nightFactor);
    syncDeferredCtx(dt > 0 ? dt : 0.016, skyState, weatherState);
    applyHdriSlot(selectHdriSlot(timeOfDay, weatherState.kind));
    if (!activeHdriSlot) {
      materials.setEnvironmentProbe(deferred.getProbeTexture());
    }
    renderer.toneMappingExposure = 1.05 + skyState.nightFactor * 0.28;
    seaMesh.position.set(camera.position.x, -0.05, camera.position.z);
  };

  const resize = (nextW: number, nextH: number): void => {
    const safeW = Math.max(nextW, 1);
    const safeH = Math.max(nextH, 1);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    applyPresetToRenderer(renderer, camera, sky.sunLight, currentPreset);
    const dpr = renderer.getPixelRatio();
    deferred.resize(safeW, safeH, dpr);
    postFx.resize(safeW, safeH, dpr);
    renderer.setSize(safeW, safeH, false);
  };

  const render = (): void => {
    if (deferred.render(scene, camera)) {
      return;
    }
    postFx.render(scene, camera);
  };

  const dispose = (): void => {
    deferred.dispose();
    postFx.dispose();
    sky.dispose();
    seaMesh.geometry.dispose();
    weather.dispose();
    hdriBank.dispose();
    materials.disposeShared();
    renderer.dispose();
    canvas.remove();
  };

  return {
    renderer,
    scene,
    camera,
    worldRoot,
    sky,
    materials,
    weather,
    seaMesh,
    deferred,
    getPreset: () => currentPreset,
    setPreset,
    setRendererMode,
    getToneMapper: () => deferred.getToneMapper(),
    setToneMapper: (mode: ToneMapperMode) => {
      deferred.setToneMapper(mode);
    },
    warmUp: (onProgress?: (fraction: number, label: string) => void) =>
      loadAssets(onProgress).then(() => deferred.warmUp(scene, camera, onProgress)),
    loadAssets,
    getTimeOfDay: () => timeOfDay,
    setTimeOfDay: (tod: number) => {
      timeOfDay = ((tod % 24) + 24) % 24;
    },
    getDebugColorMode: () => debugColorMode,
    setDebugColorMode: (mode: DebugColorMode) => {
      debugColorMode = mode;
    },
    applyBookmark,
    update,
    resize,
    render,
    dispose,
  };
}
