import * as THREE from 'three';
import { CAMERA_BOOKMARKS, getQualityPreset } from '../core/cityConfig.ts';
import type {
  BookmarkPose,
  DebugColorMode,
  QualityPreset,
  QualityPresetName,
} from '../core/worldInterfaces.ts';
import { WeatherController } from '../weather/index.ts';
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
  getPreset(): QualityPreset;
  setPreset(presetOrName: QualityPreset | QualityPresetName): void;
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
  sky.attachToScene(scene);

  const materials = new MumbaiMaterialFactory();
  const seaMesh = materials.createSeaPlane(28000);
  scene.add(seaMesh);

  const weather = new WeatherController({ initialWeather: 'clear' });
  scene.add(weather.getRainMesh());

  const postFx = createPostFxPipeline(renderer, initialPreset, width, height);

  let currentPreset = initialPreset;
  let timeOfDay = 10.5;
  let debugColorMode: DebugColorMode = 'normal';
  let elapsedSec = 0;

  applyPresetToRenderer(renderer, camera, sky.sunLight, currentPreset);
  postFx.resize(width, height, renderer.getPixelRatio());
  renderer.setSize(width, height, false);
  container.appendChild(canvas);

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
  renderer.toneMappingExposure = 1.05 + initialSky.nightFactor * 0.28;

  const setPreset = (presetOrName: QualityPreset | QualityPresetName): void => {
    currentPreset =
      typeof presetOrName === 'string' ? getQualityPreset(presetOrName) : presetOrName;
    applyPresetToRenderer(renderer, camera, sky.sunLight, currentPreset);
    postFx.setPreset(currentPreset);
    postFx.resize(
      canvas.clientWidth || width,
      canvas.clientHeight || height,
      renderer.getPixelRatio(),
    );
  };

  const applyBookmark = (bookmarkId: BookmarkPose['id']): void => {
    const bm = CAMERA_BOOKMARKS[bookmarkId];
    camera.position.set(bm.position[0], bm.position[1], bm.position[2]);
    camera.lookAt(bm.lookAt[0], bm.lookAt[1], bm.lookAt[2]);
    camera.updateMatrixWorld();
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
    renderer.toneMappingExposure = 1.05 + skyState.nightFactor * 0.28;
    seaMesh.position.set(camera.position.x, -0.05, camera.position.z);
  };

  const resize = (nextW: number, nextH: number): void => {
    const safeW = Math.max(nextW, 1);
    const safeH = Math.max(nextH, 1);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    applyPresetToRenderer(renderer, camera, sky.sunLight, currentPreset);
    postFx.resize(safeW, safeH, renderer.getPixelRatio());
    renderer.setSize(safeW, safeH, false);
  };

  const render = (): void => {
    postFx.render(scene, camera);
  };

  const dispose = (): void => {
    postFx.dispose();
    sky.dispose();
    seaMesh.geometry.dispose();
    weather.dispose();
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
    getPreset: () => currentPreset,
    setPreset,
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
