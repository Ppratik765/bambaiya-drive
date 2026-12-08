import * as THREE from 'three';
import { getQualityPreset, parsePresetName } from './core/cityConfig.ts';
import type { TileStreamStats, WeatherKind } from './core/worldInterfaces.ts';
import { BenchRunner, parseBenchOptions, parseBenchRoute } from './debug/bench.ts';
import { createDebugOverlay, readJsHeapMb } from './debug/overlay.ts';
import { createDebugPanel } from './render/debugPanel.ts';
import { createFlyCamera } from './render/flyCamera.ts';
import {
  createWorldScene,
  parseBookmarkId,
  parseDebugColorMode,
  parseTimeOfDay,
} from './render/worldScene.ts';
import { TileManager } from './world/tileManager.ts';

declare global {
  interface Window {
    __BAMBAIYA_STREAM_STATS__?: TileStreamStats;
  }
}

function parseWeatherKind(raw: string | null): WeatherKind {
  if (
    raw === 'clear' ||
    raw === 'haze' ||
    raw === 'overcast' ||
    raw === 'rain' ||
    raw === 'monsoon'
  ) {
    return raw;
  }
  return 'clear';
}

function bootstrap(): void {
  const container = document.getElementById('app');
  if (!container) {
    throw new Error('Missing #app mount container');
  }

  const params = new URLSearchParams(window.location.search);
  const initialPresetName = parsePresetName(params.get('preset'));
  const initialPreset = getQualityPreset(initialPresetName);
  const initialTod = parseTimeOfDay(params.get('tod'), 10.5);
  const initialColorMode = parseDebugColorMode(params.get('colorMode'));
  const initialWeather = parseWeatherKind(params.get('weather'));
  const initialBookmark = parseBookmarkId(params.get('bm')) ?? 'gateway';

  const defaultWorldDir =
    typeof __DEFAULT_WORLD_DIR__ !== 'undefined' ? __DEFAULT_WORLD_DIR__ : 'world-fixture';
  const rawWorld = params.get('world')?.trim();
  const worldBaseUrl = `/${rawWorld && rawWorld.length > 0 ? rawWorld.replace(/^\/+|\/+$/g, '') : defaultWorldDir}`;

  const sceneHandle = createWorldScene(container, initialPreset);
  sceneHandle.setTimeOfDay(initialTod);
  sceneHandle.setDebugColorMode(initialColorMode);
  sceneHandle.weather.setWeather(initialWeather);
  sceneHandle.applyBookmark(initialBookmark);

  const tileManager = new TileManager({
    baseUrl: worldBaseUrl,
    qualityPreset: initialPreset,
    materialFactory: sceneHandle.materials,
  });
  sceneHandle.worldRoot.add(tileManager.tilesRoot);

  // Non-blocking startup: render sky, sea, and initial frame immediately while manifest loads.
  void tileManager.init().catch((err: unknown) => {
    console.warn('[world] TileManager manifest initialization failed:', err);
  });

  const bench = new BenchRunner(
    parseBenchOptions(window.location.search),
    parseBenchRoute(window.location.search),
  );
  const flyCamera = bench.enabled
    ? null
    : createFlyCamera(sceneHandle.camera, sceneHandle.renderer.domElement);
  const overlay = createDebugOverlay(container);

  const debugPanel = createDebugPanel(container, sceneHandle.renderer.domElement, {
    initialTimeOfDay: initialTod,
    initialWeather,
    initialPreset: initialPresetName,
    initialColorMode,
    initiallyCollapsed: bench.enabled,
    onTimeOfDayChange: (tod) => {
      sceneHandle.setTimeOfDay(tod);
    },
    onWeatherChange: (weatherKind) => {
      sceneHandle.weather.setWeather(weatherKind);
    },
    onPresetChange: (presetName) => {
      const nextPreset = getQualityPreset(presetName);
      sceneHandle.setPreset(nextPreset);
      tileManager.setQualityPreset(nextPreset);
    },
    onBookmarkSelect: (bookmarkId) => {
      sceneHandle.applyBookmark(bookmarkId);
    },
    onColorModeChange: (mode) => {
      sceneHandle.setDebugColorMode(mode);
    },
  });

  const benchPos = new THREE.Vector3();
  const benchLookAt = new THREE.Vector3();

  const onResize = (): void => {
    sceneHandle.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  let lastTimeMs = performance.now();
  let rafId = 0;

  const tick = (nowMs: number): void => {
    rafId = window.requestAnimationFrame(tick);
    const rawFrameMs = Math.max(nowMs - lastTimeMs, 0.001);
    const dtSec = Math.min(rawFrameMs / 1000, 0.1);
    lastTimeMs = nowMs;

    if (bench.enabled) {
      bench.step(
        rawFrameMs / 1000,
        rawFrameMs,
        sceneHandle.camera,
        benchPos,
        benchLookAt,
        sceneHandle.renderer,
        readJsHeapMb(),
      );
    } else if (flyCamera) {
      flyCamera.update(dtSec);
    }

    tileManager.update(sceneHandle.camera);
    sceneHandle.update(dtSec);
    sceneHandle.render();

    const streamStats = tileManager.getStats();
    window.__BAMBAIYA_STREAM_STATS__ = streamStats;
    overlay.update(
      dtSec,
      sceneHandle.renderer,
      sceneHandle.camera,
      bench,
      streamStats,
      sceneHandle.getPreset().name,
    );
  };

  rafId = window.requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    flyCamera?.dispose();
    debugPanel.dispose();
    overlay.dispose();
    tileManager.dispose();
    sceneHandle.dispose();
  });
}

bootstrap();
