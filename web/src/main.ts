import * as THREE from 'three';
import { getQualityPreset, parsePresetName } from './core/cityConfig.ts';
import type {
  AutodriveRoute,
  BookmarkPose,
  PhysicsStats,
  PhysicsWorldHandle,
  SoakTelemetrySnapshot,
  TileStreamStats,
  WeatherKind,
} from './core/worldInterfaces.ts';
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
import type { RadioSystemHandle } from './radio/index.ts';
import type { SpeedHudHandle } from './ui/speedHud.ts';
import type {
  AutodriveController,
  ParkedTaxiManager,
  PlayerSessionController,
} from './vehicles/index.ts';
import { TileManager } from './world/tileManager.ts';

declare global {
  interface Window {
    __BAMBAIYA_STREAM_STATS__?: TileStreamStats;
    __BAMBAIYA_DRIVE_TELEMETRY__?: SoakTelemetrySnapshot;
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

async function loadAutodriveRoute(routeName: string): Promise<AutodriveRoute> {
  if (routeName === 'gateway-smoke') {
    const mod = await import('../tests/fixtures/routes/gateway-smoke.json');
    return mod.default as AutodriveRoute;
  }
  const mod = await import('../tests/fixtures/routes/gateway-marine-worli.json');
  return mod.default as AutodriveRoute;
}

function findBookmarkTaxiId(bookmarkId: BookmarkPose['id'] | null): string | null {
  if (bookmarkId === 'marine-drive') return 'taxi-marine-drive';
  if (bookmarkId === 'worli') return 'taxi-worli';
  if (bookmarkId === 'csmt') return 'taxi-csmt';
  if (bookmarkId === 'gateway') return 'taxi-gateway';
  return null;
}

interface ActiveDrivingRuntime {
  readonly physics: PhysicsWorldHandle;
  readonly parkedTaxis: ParkedTaxiManager;
  readonly speedHud: SpeedHudHandle;
  readonly radio: RadioSystemHandle | null;
  readonly detachLifecycle: () => void;
  session: PlayerSessionController | null;
  autodrive: AutodriveController | null;
  disposed: boolean;
}

function bootstrap(): void {
  const container = document.getElementById('app');
  if (!container) {
    throw new Error('Missing #app mount container');
  }

  const params = new URLSearchParams(window.location.search);
  if (params.has('radio-demo')) {
    let demoHandle: RadioSystemHandle | null = null;
    void import('./radio/index.ts').then((radioMod) => {
      demoHandle = radioMod.initRadioDemo(container);
    });
    window.addEventListener('beforeunload', () => {
      demoHandle?.dispose();
      demoHandle = null;
    });
    return;
  }
  const initialPresetName = parsePresetName(params.get('preset'));
  const initialPreset = getQualityPreset(initialPresetName);
  const initialTod = parseTimeOfDay(params.get('tod'), 10.5);
  const initialColorMode = parseDebugColorMode(params.get('colorMode'));
  const initialWeather = parseWeatherKind(params.get('weather'));
  const explicitBookmark = parseBookmarkId(params.get('bm'));
  const initialBookmark = explicitBookmark ?? 'gateway';
  const autodriveParam = params.get('autodrive')?.trim() ?? null;
  const modeParam = params.get('mode')?.trim() ?? null;

  const defaultWorldDir =
    typeof __DEFAULT_WORLD_DIR__ !== 'undefined' ? __DEFAULT_WORLD_DIR__ : 'world-fixture';
  const rawWorld = params.get('world')?.trim();
  const worldDir =
    rawWorld && rawWorld.length > 0 ? rawWorld.replace(/^\/+|\/+$/g, '') : defaultWorldDir;
  const worldBaseUrl = `/${worldDir}`;

  const bench = new BenchRunner(
    parseBenchOptions(window.location.search),
    parseBenchRoute(window.location.search),
  );

  // Preserve M2 free-fly compatibility for `?bench`, explicit `?mode=fly`, and bare `?bm=...` views.
  const useDriveMode =
    !bench.enabled &&
    modeParam !== 'fly' &&
    (autodriveParam !== null || modeParam === 'drive' || explicitBookmark === null);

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

  const flyCamera =
    bench.enabled || useDriveMode
      ? null
      : createFlyCamera(sceneHandle.camera, sceneHandle.renderer.domElement);
  const overlay = createDebugOverlay(container);

  const debugPanel = createDebugPanel(container, sceneHandle.renderer.domElement, {
    initialTimeOfDay: initialTod,
    initialWeather,
    initialPreset: initialPresetName,
    initialColorMode,
    initiallyCollapsed: bench.enabled || autodriveParam !== null,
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

  let driveRuntime: ActiveDrivingRuntime | null = null;
  let telemetrySnapshot: SoakTelemetrySnapshot | null = null;
  let spawnTimerSec = 0;

  if (useDriveMode) {
    const routeName =
      autodriveParam ?? (worldDir === 'world' ? 'gateway-marine-worli' : 'gateway-smoke');

    void (async () => {
      const [physicsMod, vehiclesMod, uiMod, radioMod, route] = await Promise.all([
        import('./physics/index.ts'),
        import('./vehicles/index.ts'),
        import('./ui/index.ts'),
        import('./radio/index.ts'),
        loadAutodriveRoute(routeName),
      ]);

      const physics = await physicsMod.createPhysicsWorld();
      const detachLifecycle = physics.attachTileLifecycle(tileManager);
      const parkedTaxis = new vehiclesMod.ParkedTaxiManager(
        sceneHandle.worldRoot,
        route.parkedTaxis,
      );
      const speedHud = uiMod.createSpeedHud(container);
      const radio =
        autodriveParam === null
          ? radioMod.initRadioSystem({ container, enableKeyboard: true })
          : null;

      const runtime: ActiveDrivingRuntime = {
        physics,
        parkedTaxis,
        speedHud,
        radio,
        detachLifecycle,
        session: null,
        autodrive: null,
        disposed: false,
      };
      driveRuntime = runtime;

      const finishSpawn = (): void => {
        if (runtime.disposed || runtime.session) {
          return;
        }
        const isAutodrive = autodriveParam !== null;
        if (isAutodrive && route.waypoints.length > 0) {
          const wp0 = route.waypoints[0]!;
          const spawnGround = physics.raycastGround(wp0.x, wp0.z, 200);
          const spawnY = spawnGround ? spawnGround.y + 0.72 : 1.5;

          const session = new vehiclesMod.PlayerSessionController({
            physics,
            worldGroup: sceneHandle.worldRoot,
            parkedTaxis,
            domElement: sceneHandle.renderer.domElement,
            initialMode: 'on_foot',
            enableKeyboard: false,
          });
          const taxi = session.enterTaxiEntry(
            'taxi-autodrive',
            wp0.x,
            spawnY,
            wp0.z,
            route.startHeadingRad,
          );
          const autodrive = new vehiclesMod.AutodriveController(taxi, route, true);
          runtime.session = session;
          runtime.autodrive = autodrive;
          return;
        }

        const session = new vehiclesMod.PlayerSessionController({
          physics,
          worldGroup: sceneHandle.worldRoot,
          parkedTaxis,
          domElement: sceneHandle.renderer.domElement,
          initialMode: 'on_foot',
          enableKeyboard: true,
        });

        const preferredTaxiId = findBookmarkTaxiId(explicitBookmark);
        const preferred = preferredTaxiId
          ? parkedTaxis.entries.find((e) => e.id === preferredTaxiId)
          : parkedTaxis.entries[0];
        if (preferred) {
          const spawnX = preferred.x + 3.6;
          const spawnZ = preferred.z + 1.0;
          const hit = physics.raycastGround(spawnX, spawnZ, 200);
          const spawnY = hit ? hit.y : preferred.y - 0.72;
          const spawnYaw = Math.atan2(spawnX - preferred.x, spawnZ - preferred.z);
          session.onFoot.setPose(spawnX, spawnY, spawnZ, spawnYaw);
        }
        runtime.session = session;
      };

      // Pre-focus camera & physics near spawn point so core tiles stream immediately.
      const focusTarget =
        autodriveParam !== null && route.waypoints.length > 0
          ? route.waypoints[0]!
          : (() => {
              const preferredTaxiId = findBookmarkTaxiId(explicitBookmark);
              const match = preferredTaxiId
                ? route.parkedTaxis.find((p) => p.id === preferredTaxiId)
                : route.parkedTaxis[0];
              return match ?? { x: 435.6, z: 3663.5 };
            })();

      physics.setFocusPosition(focusTarget.x, focusTarget.z);
      sceneHandle.camera.position.set(focusTarget.x + 6, 12, focusTarget.z + 12);
      sceneHandle.camera.lookAt(focusTarget.x, 1, focusTarget.z);

      // Expose spawn helper invoked once ground collider is ready (or timeout fallback).
      (runtime as unknown as { tryFinishSpawn: () => void }).tryFinishSpawn = () => {
        if (runtime.session || runtime.disposed) return;
        const groundReady = physics.raycastGround(focusTarget.x, focusTarget.z, 200) !== null;
        if (groundReady || spawnTimerSec > 10.0) {
          finishSpawn();
        }
      };
    })().catch((err: unknown) => {
      console.error('[m3] Failed to initialize driving runtime:', err);
    });
  }

  const benchPos = new THREE.Vector3();
  const benchLookAt = new THREE.Vector3();

  const onResize = (): void => {
    sceneHandle.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  let lastTimeMs = performance.now();
  let lastHookedVehicle: unknown = null;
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

    let physicsStats: PhysicsStats | null = null;
    if (driveRuntime && !driveRuntime.disposed) {
      if (!driveRuntime.session) {
        spawnTimerSec += dtSec;
        const rt = driveRuntime as unknown as { tryFinishSpawn?: () => void };
        rt.tryFinishSpawn?.();
      }
      if (driveRuntime.session) {
        if (driveRuntime.autodrive) {
          driveRuntime.autodrive.update(dtSec);
        }
        driveRuntime.physics.step(dtSec);
        driveRuntime.session.update(dtSec, sceneHandle.camera, sceneHandle.sky.state.nightFactor);

        const tel = driveRuntime.session.getTelemetry();
        driveRuntime.speedHud.update(tel);
        physicsStats = driveRuntime.physics.getStats();

        const activeVehicle = driveRuntime.session.getActiveVehicle();
        if (driveRuntime.radio && activeVehicle && activeVehicle !== lastHookedVehicle) {
          activeVehicle.setAudioHook(driveRuntime.radio.audio);
          lastHookedVehicle = activeVehicle;
        }
        const bodyPos = activeVehicle
          ? activeVehicle.chassis.body.translation()
          : driveRuntime.session.onFoot.position;
        const headingRad = activeVehicle ? activeVehicle.getHeadingRad() : 0;
        const adStats = driveRuntime.autodrive?.getStats();
        const streamStatsNow = tileManager.getStats();

        telemetrySnapshot = {
          mode: tel.mode,
          speedKph: tel.speedKph,
          x: bodyPos.x,
          y: bodyPos.y,
          z: bodyPos.z,
          headingRad,
          cameraMode: tel.cameraMode,
          handbrake: tel.handbrake,
          headlightsOn: tel.headlightsOn,
          loadedTiles: streamStatsNow.loadedTiles,
          activeTileColliders: physicsStats.activeTileColliders,
          physicsStepMs: physicsStats.lastStepMs,
          stuckSec: adStats?.stuckSec ?? 0,
          tunnelCount: adStats?.tunnelCount ?? 0,
          flyOffCount: adStats?.flyOffCount ?? 0,
          waypointIndex: adStats?.waypointIndex ?? 0,
          totalWaypoints: adStats?.totalWaypoints ?? 0,
          distanceTraveledM: adStats?.distanceTraveledM ?? 0,
          recoveryRepositions: adStats?.recoveryRepositions ?? 0,
        };
        window.__BAMBAIYA_DRIVE_TELEMETRY__ = telemetrySnapshot;
      } else {
        physicsStats = driveRuntime.physics.getStats();
      }
    }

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
      physicsStats,
    );
  };

  rafId = window.requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    if (driveRuntime) {
      driveRuntime.disposed = true;
      driveRuntime.session?.dispose();
      driveRuntime.parkedTaxis.dispose();
      driveRuntime.speedHud.dispose();
      driveRuntime.radio?.dispose();
      driveRuntime.detachLifecycle();
      driveRuntime.physics.dispose();
      driveRuntime = null;
    }
    flyCamera?.dispose();
    debugPanel.dispose();
    overlay.dispose();
    tileManager.dispose();
    sceneHandle.dispose();
  });
}

bootstrap();
