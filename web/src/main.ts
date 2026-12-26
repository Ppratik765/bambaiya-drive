import * as THREE from 'three';
import { CAMERA_BOOKMARKS, getQualityPreset, parsePresetName } from './core/cityConfig.ts';
import type {
  AutodriveRoute,
  BookmarkPose,
  NavigationHudState,
  PhysicsStats,
  PhysicsWorldHandle,
  QualityPresetName,
  SoakTelemetrySnapshot,
  TileStreamStats,
  WeatherKind,
} from './core/worldInterfaces.ts';
import { BenchRunner, parseBenchOptions, parseBenchRoute } from './debug/bench.ts';
import { createDebugOverlay, readJsHeapMb } from './debug/overlay.ts';
import type { GameUiHandle, WorldClock } from './game/index.ts';
import { shouldBypassTitleScreen } from './game/urlFlags.ts';
import type { MapSystemHandle } from './map/index.ts';
import {
  DEFAULT_ISSUE_REPORT_URL,
  resolveMapBaseUrl,
  resolveWorldBaseUrl,
} from './pedestrians/deployConfig.ts';
import type { PedestrianSystemHandle } from './pedestrians/index.ts';
import type { RadioSystemHandle } from './radio/index.ts';
import { createDebugPanel } from './render/debugPanel.ts';
import { createFlyCamera } from './render/flyCamera.ts';
import {
  createWorldScene,
  parseBookmarkId,
  parseDebugColorMode,
  parseTimeOfDay,
} from './render/worldScene.ts';
import type { GameSettings } from './settings/index.ts';
import { runAutoQualityBenchmark, runAutoQualityBenchmarkDetailed } from './settings/index.ts';
import type {
  KinematicBodyHandle,
  KinematicBodySpec,
  TrafficSystemHandle,
} from './traffic/index.ts';
import type {
  AutodriveController,
  ParkedTaxiManager,
  PlayerSessionController,
} from './vehicles/index.ts';
import { MonsoonWeatherScheduler, parseWeatherKind } from './weather/index.ts';
import { LandmarkManager } from './world/landmarkLoader.ts';
import { TileManager } from './world/tileManager.ts';
import type { EnvActorsBridge, EnvRenderer, EnvWeatherInput } from './env/index.ts';

declare global {
  interface Window {
    __BAMBAIYA_STREAM_STATS__?: TileStreamStats;
    __BAMBAIYA_DRIVE_TELEMETRY__?: SoakTelemetrySnapshot;
    __BAMBAIYA_ENV_STATE__?: {
      readonly enabled: boolean;
      readonly ready: boolean;
      readonly singleThreeInstance: boolean;
      readonly glRenderer: string;
      readonly cityOrigin: readonly [number, number];
      readonly hour: number;
      readonly weather: EnvWeatherInput;
      readonly preset: QualityPresetName;
      readonly calls: number;
      readonly triangles: number;
      readonly geometries: number;
      readonly textures: number;
      readonly programs: number;
      readonly filesLoaded: number;
      readonly filesWanted: number;
      readonly idle: boolean;
      readonly warmupReady: boolean;
      readonly envFlatMode: boolean;
      readonly visualsEnabled: boolean;
    };
    __BAMBAIYA_M5_STATE__?: {
      readonly clockHour: number;
      readonly weatherKind: WeatherKind;
      readonly lightningFlash: number;
      readonly rainIntensity: number;
      readonly activeRainCount: number;
      readonly qualityPreset: QualityPresetName;
      readonly reduceFlashes: boolean;
      readonly nav: NavigationHudState | null;
      readonly isFullMapOpen: boolean;
      readonly isPaused: boolean;
    };
    __BAMBAIYA_M6_STATE__?: {
      readonly activeTraffic: number;
      readonly trafficBudget: number;
      readonly wrongWayCount: number;
      readonly signalCount: number;
      readonly kinematicBodyCount: number;
      readonly hornCount: number;
      readonly activePeds: number;
      readonly pedBudget: number;
      readonly crossingCount: number;
      readonly pedInBuildingCount: number;
      readonly worldBaseUrl: string;
      readonly mapBaseUrl: string;
    };
  }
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
  if (bookmarkId === 'marine-drive-sunset' || bookmarkId === 'marine-drive-night') {
    return 'taxi-marine-drive';
  }
  if (bookmarkId === 'worli-seaface') return 'taxi-worli';
  if (bookmarkId === 'csmt') return 'taxi-csmt';
  if (bookmarkId === 'gateway' || bookmarkId === 'taj') return 'taxi-gateway';
  return null;
}

function isDebugQueryEnabled(params: URLSearchParams): boolean {
  return params.has('debug') || params.has('bench') || params.has('autodrive');
}

function readSavedReduceFlashes(): boolean {
  try {
    const raw = window.localStorage.getItem('bambaiya.settings');
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { reduceFlashes?: unknown };
    return typeof parsed.reduceFlashes === 'boolean' ? parsed.reduceFlashes : true;
  } catch {
    return true;
  }
}

interface ActiveDrivingRuntime {
  readonly physics: PhysicsWorldHandle;
  readonly parkedTaxis: ParkedTaxiManager;
  readonly radio: RadioSystemHandle | null;
  readonly map: MapSystemHandle | null;
  readonly traffic: TrafficSystemHandle | null;
  readonly peds: PedestrianSystemHandle | null;
  readonly gameUi: GameUiHandle;
  readonly clock: WorldClock;
  readonly detachLifecycle: () => void;
  session: PlayerSessionController | null;
  autodrive: AutodriveController | null;
  disposed: boolean;
}

function mapToEnvWeather(kind: WeatherKind): EnvWeatherInput {
  if (kind === 'haze') return 'mist';
  if (kind === 'rain') return 'drizzle';
  return kind;
}

function readGlRendererString(renderer: THREE.WebGLRenderer): string {
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  if (dbg) {
    return String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
  }
  return String(gl.getParameter(gl.RENDERER));
}

function bootstrapEnvMode(container: HTMLElement, params: URLSearchParams): void {
  const hasExplicitPreset = params.has('preset');
  const hasExplicitTod = params.has('tod');
  const hasExplicitWeather = params.has('weather');
  const initialPresetName = parsePresetName(params.get('preset'));
  const explicitBookmark = parseBookmarkId(params.get('bm'));
  const initialBookmark = explicitBookmark ?? 'gateway';
  const bmPose = CAMERA_BOOKMARKS[initialBookmark];
  const initialTod = parseTimeOfDay(
    params.get('tod'),
    explicitBookmark ? bmPose.defaultTimeOfDay : 19.0,
  );
  const initialWeather: WeatherKind = hasExplicitWeather
    ? parseWeatherKind(params.get('weather'))
    : explicitBookmark
      ? bmPose.defaultWeather
      : 'drizzle';
  const autodriveParam = params.get('autodrive')?.trim() ?? null;
  const modeParam = params.get('mode')?.trim() ?? null;
  const bypassTitle = shouldBypassTitleScreen(window.location.search);
  const useDriveMode =
    modeParam !== 'fly' &&
    (autodriveParam !== null || modeParam === 'drive' || explicitBookmark === null);

  const defaultWorldDir =
    typeof __DEFAULT_WORLD_DIR__ !== 'undefined' ? __DEFAULT_WORLD_DIR__ : 'world-fixture';
  const envWorldBaseUrl =
    typeof __VITE_WORLD_BASE_URL__ !== 'undefined' ? __VITE_WORLD_BASE_URL__ : '';
  const worldBaseUrl = resolveWorldBaseUrl(
    window.location.search,
    envWorldBaseUrl,
    defaultWorldDir,
  );
  const mapBaseUrl = resolveMapBaseUrl(worldBaseUrl);
  const mapPrefix: 'world' | 'fixture' = /world-fixture$/i.test(worldBaseUrl) ? 'fixture' : 'world';

  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-label', 'Bambaiya Drive 3D view');
  container.appendChild(canvas);

  const camera = new THREE.PerspectiveCamera(
    55,
    Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
    0.5,
    90000,
  );
  const focusPos = new THREE.Vector3(bmPose.lookAt[0], bmPose.lookAt[1], bmPose.lookAt[2]);
  camera.position.set(bmPose.position[0], bmPose.position[1], bmPose.position[2]);
  camera.lookAt(focusPos);

  const tileManager = new TileManager({
    baseUrl: worldBaseUrl,
    qualityPreset: getQualityPreset(initialPresetName),
    materialFactory: null,
  });
  tileManager.setVisualsEnabled(false);

  void tileManager.init().catch((err: unknown) => {
    console.warn('[world] TileManager colliders-only init failed:', err);
  });

  const flyCamera = useDriveMode ? null : createFlyCamera(camera, canvas);
  const disabledBench = new BenchRunner(parseBenchOptions(''), parseBenchRoute(''));
  const overlay = createDebugOverlay(container);
  let debugVisible = isDebugQueryEnabled(params) || (!useDriveMode && explicitBookmark !== null);
  overlay.setVisible(debugVisible);

  let envRenderer: EnvRenderer | null = null;
  let actorsBridge: EnvActorsBridge | null = null;
  let envLandmarks: LandmarkManager | null = null;
  let envWarmupReady = false;
  let glRendererStr = 'pending';
  let activeHour = initialTod;
  let activeWeather: EnvWeatherInput = mapToEnvWeather(initialWeather);
  let activePreset: QualityPresetName = initialPresetName;
  let driveRuntime: ActiveDrivingRuntime | null = null;
  let playerInTitle = useDriveMode && !bypassTitle;
  let spawnTimerSec = 0;
  let lastHookedVehicle: unknown = null;
  let lastNearestRoad: { x: number; z: number; headingRad: number } | null = null;
  let latestNavState: NavigationHudState | null = null;
  let disposed = false;

  const envStateSnapshot = {
    enabled: true,
    ready: false,
    singleThreeInstance: false,
    glRenderer: glRendererStr,
    cityOrigin: [271500, 2096000] as readonly [number, number],
    hour: activeHour,
    weather: activeWeather,
    preset: activePreset,
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    programs: 0,
    filesLoaded: 0,
    filesWanted: 0,
    idle: false,
    warmupReady: false,
    envFlatMode: true,
    visualsEnabled: false,
  };
  window.__BAMBAIYA_ENV_STATE__ = envStateSnapshot;

  const m5StateSnapshot = {
    clockHour: initialTod,
    weatherKind: initialWeather,
    lightningFlash: 0,
    rainIntensity: initialWeather === 'monsoon' ? 1 : initialWeather === 'drizzle' ? 0.55 : 0,
    activeRainCount: 0,
    qualityPreset: initialPresetName,
    reduceFlashes: readSavedReduceFlashes(),
    nav: null as NavigationHudState | null,
    isFullMapOpen: false,
    isPaused: false,
  };
  window.__BAMBAIYA_M5_STATE__ = m5StateSnapshot;

  const m6StateSnapshot = {
    activeTraffic: 0,
    trafficBudget: 0,
    wrongWayCount: 0,
    signalCount: 0,
    kinematicBodyCount: 0,
    hornCount: 0,
    activePeds: 0,
    pedBudget: 0,
    crossingCount: 0,
    pedInBuildingCount: 0,
    worldBaseUrl,
    mapBaseUrl,
  };
  window.__BAMBAIYA_M6_STATE__ = m6StateSnapshot;

  const applyBookmark = (bmId: BookmarkPose['id']): void => {
    const pose = CAMERA_BOOKMARKS[bmId];
    camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    focusPos.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
    camera.lookAt(focusPos);
    if (!hasExplicitTod) {
      activeHour = pose.defaultTimeOfDay;
      envRenderer?.setTimeOfDay(activeHour);
    }
    if (!hasExplicitWeather) {
      activeWeather = mapToEnvWeather(pose.defaultWeather);
      envRenderer?.setWeather(activeWeather, 0);
    }
  };

  const debugPanel = createDebugPanel(container, canvas, {
    initialTimeOfDay: initialTod,
    initialWeather,
    initialPreset: initialPresetName,
    initialColorMode: 'normal',
    initiallyCollapsed: autodriveParam !== null || !debugVisible,
    onTimeOfDayChange: (tod) => {
      activeHour = tod;
      envRenderer?.setTimeOfDay(tod);
      driveRuntime?.clock.setHour(tod);
    },
    onWeatherChange: (weatherKind) => {
      activeWeather = mapToEnvWeather(weatherKind);
      envRenderer?.setWeather(activeWeather, 4);
    },
    onPresetChange: (presetName) => {
      activePreset = presetName;
      envRenderer?.setQuality(presetName);
      const nextPreset = getQualityPreset(presetName);
      tileManager.setQualityPreset(nextPreset);
      driveRuntime?.traffic?.setPreset(nextPreset);
      driveRuntime?.peds?.setPreset(nextPreset.name);
    },
    onBookmarkSelect: (bmId) => applyBookmark(bmId),
    onColorModeChange: () => {
      // Debug attribute tinting is only active in ?env=off mode.
    },
  });

  const onDebugToggleKey = (ev: KeyboardEvent): void => {
    if (ev.code === 'Backquote' && !ev.repeat) {
      debugVisible = !debugVisible;
      overlay.setVisible(debugVisible);
    }
  };
  window.addEventListener('keydown', onDebugToggleKey);

  const onResize = (): void => {
    const w = Math.max(2, window.innerWidth);
    const h = Math.max(2, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    envRenderer?.resize(w, h);
  };
  window.addEventListener('resize', onResize);

  const onPointerLockChange = (): void => {
    if (!driveRuntime || driveRuntime.disposed || playerInTitle) return;
    const locked = document.pointerLockElement === canvas;
    if (
      !locked &&
      driveRuntime.session?.getMode() === 'on_foot' &&
      !driveRuntime.gameUi.isPaused()
    ) {
      driveRuntime.gameUi.setPointerLockLost(true);
    } else if (locked) {
      driveRuntime.gameUi.setPointerLockLost(false);
    }
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);

  const respawnPlayer = (rt: ActiveDrivingRuntime): void => {
    if (!rt.session) return;
    const target = lastNearestRoad ?? {
      x: rt.parkedTaxis.entries[0]?.x ?? 351.008,
      z: rt.parkedTaxis.entries[0]?.z ?? 3628.808,
      headingRad: rt.parkedTaxis.entries[0]?.headingRad ?? -0.005,
    };
    rt.session.teleportTo(target.x, target.z, target.headingRad);
  };

  void (async () => {
    const envMod = await import('./env/index.ts');
    const instance = new envMod.EnvRenderer();
    await instance.init(canvas, {
      preset: initialPresetName,
      hour: initialTod,
      weather: activeWeather,
    });
    if (disposed) {
      instance.dispose();
      return;
    }
    envRenderer = instance;
    glRendererStr = readGlRendererString(instance.getRenderer());
    envStateSnapshot.ready = true;
    envStateSnapshot.singleThreeInstance = instance.singleThreeInstance;
    envStateSnapshot.glRenderer = glRendererStr;
    envStateSnapshot.cityOrigin = instance.getCityOrigin();
    instance.resize(window.innerWidth, window.innerHeight);

    const actorsRoot = instance.getActorsRoot();
    const landmarks = new LandmarkManager({
      scene: actorsRoot,
      envMode: true,
      drawRadiusM: 2800,
    });
    envLandmarks = landmarks;
    let syncEnvLandmarkColliders: (() => void) | null = null;
    void landmarks
      .loadManifest()
      .then(() => {
        syncEnvLandmarkColliders?.();
        landmarks.update(camera.position);
      })
      .catch((err: unknown) => {
        console.warn('[env-landmarks] Manifest load failed:', err);
      });

    if (!useDriveMode) {
      return;
    }

    const routeName =
      autodriveParam ?? (mapPrefix === 'world' ? 'gateway-marine-worli' : 'gateway-smoke');

    const [
      physicsMod,
      vehiclesMod,
      gameMod,
      mapMod,
      radioMod,
      trafficMod,
      pedsMod,
      rapierMod,
      route,
    ] = await Promise.all([
      import('./physics/index.ts'),
      import('./vehicles/index.ts'),
      import('./game/index.ts'),
      import('./map/index.ts'),
      import('./radio/index.ts'),
      import('./traffic/index.ts'),
      import('./pedestrians/index.ts'),
      import('@dimforge/rapier3d-compat'),
      loadAutodriveRoute(routeName),
    ]);
    if (disposed) return;

    const physics = await physicsMod.createPhysicsWorld();
    physics.setEnvFlatMode(true);
    const rawWorld = physics.getRawWorld();
    const detachLifecycle = physics.attachTileLifecycle(tileManager);
    const parkedTaxis = new vehiclesMod.ParkedTaxiManager(actorsRoot, route.parkedTaxis);
    const radio =
      autodriveParam === null
        ? radioMod.initRadioSystem({ container, enableKeyboard: true })
        : null;

    const createKinematicBody = (spec: KinematicBodySpec): KinematicBodyHandle => {
      const halfYaw = spec.headingRad * 0.5;
      const bodyDesc = rapierMod.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(spec.x, spec.y, spec.z)
        .setRotation({ x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) });
      const body = rawWorld.createRigidBody(bodyDesc);
      const colDesc = rapierMod.ColliderDesc.cuboid(
        spec.halfExtents[0],
        spec.halfExtents[1],
        spec.halfExtents[2],
      )
        .setFriction(0.6)
        .setRestitution(0.05);
      rawWorld.createCollider(colDesc, body);
      const scratchPos = { x: spec.x, y: spec.y, z: spec.z };
      const scratchRot = { x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) };
      return {
        setNextPose(x: number, y: number, z: number, headingRad: number): void {
          scratchPos.x = x;
          scratchPos.y = y;
          scratchPos.z = z;
          const h = headingRad * 0.5;
          scratchRot.y = Math.sin(h);
          scratchRot.w = Math.cos(h);
          body.setNextKinematicTranslation(scratchPos);
          body.setNextKinematicRotation(scratchRot);
        },
        dispose(): void {
          rawWorld.removeRigidBody(body);
        },
      };
    };

    const traffic = trafficMod.initTrafficSystem({
      parentGroup: actorsRoot,
      preset: getQualityPreset(activePreset),
      raycastGround: (x, z, fromY) => physics.raycastGround(x, z, fromY),
      audio: radio?.audio ?? null,
      createKinematicBody,
    });

    const peds = pedsMod.initPedestrianSystem({
      scene: actorsRoot as unknown as THREE.Scene,
      preset: activePreset,
      raycastGround: (x, z, fromY) => physics.raycastGround(x, z, fromY),
    });

    let envLandmarkCollidersRegistered = false;
    syncEnvLandmarkColliders = (): void => {
      if (envLandmarkCollidersRegistered || disposed) return;
      const boxes = landmarks.getCollisionBoxes();
      if (boxes.length === 0) return;
      envLandmarkCollidersRegistered = true;
      for (const box of boxes) {
        if (
          box.id === 'oval-maidan-frontage' ||
          box.id === 'mahalaxmi-racecourse' ||
          box.id === 'kemps-corner-flyover' ||
          box.id === 'jj-flyover' ||
          box.id === 'worli-sea-face-sea-link-south'
        ) {
          continue;
        }
        const bodyDesc = rapierMod.RigidBodyDesc.fixed().setTranslation(
          box.center[0],
          box.center[1],
          box.center[2],
        );
        const body = rawWorld.createRigidBody(bodyDesc);
        const colDesc = rapierMod.ColliderDesc.cuboid(
          box.halfExtents[0],
          box.halfExtents[1],
          box.halfExtents[2],
        ).setFriction(0.7);
        rawWorld.createCollider(colDesc, body);
      }
    };
    syncEnvLandmarkColliders();

    let runtimeRef: ActiveDrivingRuntime | null = null;

    const gameUi = gameMod.initGameUi({
      container,
      bypassTitle,
      issueReportUrl: DEFAULT_ISSUE_REPORT_URL,
      onPlay: () => {
        playerInTitle = false;
        radio?.audio.unlock();
        radio?.stream.unlock();
        if (runtimeRef) {
          runtimeRef.map?.setMinimapVisible(true);
          runtimeRef.gameUi.setPaused(false);
          if (
            runtimeRef.session &&
            runtimeRef.session.getMode() === 'on_foot' &&
            modeParam !== 'drive'
          ) {
            const firstTaxi = runtimeRef.parkedTaxis.entries[0];
            if (firstTaxi) {
              runtimeRef.session.enterTaxiEntry(
                firstTaxi.id,
                firstTaxi.x,
                firstTaxi.y,
                firstTaxi.z,
                firstTaxi.headingRad,
              );
            }
          }
        }
      },
      onResume: () => {
        if (runtimeRef && !runtimeRef.map?.isFullMapOpen()) {
          runtimeRef.map?.setMinimapVisible(true);
        }
      },
      onQuitToTitle: () => {
        playerInTitle = true;
        runtimeRef?.map?.closeFullMap();
        runtimeRef?.map?.setMinimapVisible(false);
      },
      onRespawn: () => {
        if (runtimeRef) respawnPlayer(runtimeRef);
      },
      onTeleportLandmark: (lm) => {
        runtimeRef?.session?.teleportTo(lm.x, lm.z, lm.headingRad);
        runtimeRef?.map?.closeFullMap();
      },
      onSettingsChanged: (settings) => {
        if (!runtimeRef) return;
        if (runtimeRef.radio) {
          runtimeRef.radio.audio.setBusVolume('master', settings.volumes.master);
          runtimeRef.radio.audio.setBusVolume('music', settings.volumes.music);
          runtimeRef.radio.audio.setBusVolume('sfx', settings.volumes.sfx);
          runtimeRef.radio.audio.setBusVolume('ambient', settings.volumes.ambient);
        }
        if (!hasExplicitPreset && settings.qualityPreset !== 'auto') {
          activePreset = settings.qualityPreset;
          instance.setQuality(activePreset);
          const nextPreset = getQualityPreset(activePreset);
          tileManager.setQualityPreset(nextPreset);
          runtimeRef.traffic?.setPreset(nextPreset);
          runtimeRef.peds?.setPreset(nextPreset.name);
          debugPanel.syncValues({ preset: activePreset });
        }
        if (Math.abs(camera.fov - settings.fov) > 0.25) {
          camera.fov = settings.fov;
          camera.updateProjectionMatrix();
        }
        instance.setVignette(settings.vignette);
        instance.setReducedLightning(settings.reduceFlashes);
        runtimeRef.clock.setClockScale(settings.clockScale);
        runtimeRef.clock.setPaused(settings.clockPaused);
        const matcher = runtimeRef.gameUi.settingsStore.getActionMatcher();
        runtimeRef.session?.setActionKeyMatcher(matcher);
        runtimeRef.session?.onFoot.setMouseSettings(settings.mouseSensitivity, settings.invertY);
        runtimeRef.map?.setActionKeyMatcher(matcher);
      },
      onRequestPointerLock: () => {
        void canvas.requestPointerLock?.();
      },
    });

    const savedSettings = gameUi.settingsStore.get();
    instance.setVignette(savedSettings.vignette);
    instance.setReducedLightning(savedSettings.reduceFlashes);
    if (Math.abs(camera.fov - savedSettings.fov) > 0.25) {
      camera.fov = savedSettings.fov;
      camera.updateProjectionMatrix();
    }
    const clock = new gameMod.WorldClock({
      initialHour: activeHour,
      clockScale: hasExplicitTod ? 0 : savedSettings.clockScale,
      paused: hasExplicitTod ? true : savedSettings.clockPaused,
    });
    if (!hasExplicitPreset && savedSettings.qualityPreset === 'auto' && !autodriveParam) {
      void runAutoQualityBenchmarkDetailed({ durationMs: 2500 }).then((result) => {
        gameUi.setMeasuredFps?.(result.measuredFps);
        if (!disposed && !hasExplicitPreset) {
          activePreset = result.preset;
          instance.setQuality(activePreset);
          const nextPreset = getQualityPreset(activePreset);
          tileManager.setQualityPreset(nextPreset);
          traffic.setPreset(nextPreset);
          peds.setPreset(nextPreset.name);
          debugPanel.syncValues({ preset: activePreset });
        }
      });
    }

    const map = mapMod.initMapSystem({
      container,
      prefix: mapPrefix,
      baseUrl: mapBaseUrl,
      actionKeyMatcher: gameUi.settingsStore.getActionMatcher(),
      onTeleport: (pose) => {
        runtimeRef?.session?.teleportTo(pose.x, pose.z, pose.headingRad);
        lastNearestRoad = { x: pose.x, z: pose.z, headingRad: pose.headingRad };
      },
      onNavigationChange: (nav) => {
        latestNavState = nav;
        gameUi.setNavigationState(nav);
      },
      onFullMapToggle: (isOpen) => {
        if (isOpen && document.pointerLockElement) {
          document.exitPointerLock?.();
        }
      },
    });
    map.setMinimapVisible(bypassTitle && autodriveParam === null);
    void map.ready().then(() => {
      if (!runtimeRef?.disposed) {
        gameUi.setLandmarks(map.getLandmarks());
        const nav = map.getNavGraph();
        if (nav) {
          traffic.setNavGraph(nav);
          peds.setNavGraph(nav, map.getMapData());
        }
      }
    });

    const runtime: ActiveDrivingRuntime = {
      physics,
      parkedTaxis,
      radio,
      map,
      traffic,
      peds,
      gameUi,
      clock,
      detachLifecycle,
      session: null,
      autodrive: null,
      disposed: false,
    };
    runtimeRef = runtime;
    driveRuntime = runtime;

    const finishSpawn = (): void => {
      if (runtime.disposed || runtime.session) return;
      const isAutodrive = autodriveParam !== null;
      if (isAutodrive && route.waypoints.length > 0) {
        const wp0 = route.waypoints[0]!;
        const spawnGround = physics.raycastGround(wp0.x, wp0.z, 30);
        const spawnY = (spawnGround ? spawnGround.y : 0) + 0.72;
        const session = new vehiclesMod.PlayerSessionController({
          physics,
          worldGroup: actorsRoot,
          parkedTaxis,
          domElement: canvas,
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
        runtime.session = session;
        runtime.autodrive = new vehiclesMod.AutodriveController(taxi, route, true);
        const uniforms = instance.getUniforms();
        if (uniforms) {
          actorsBridge?.dispose();
          actorsBridge = new envMod.EnvActorsBridge({
            scene: instance.getScene(),
            shadowScene: instance.getShadowScene(),
            uniforms,
            envOffset: instance.getEnvOffset(),
            playerSession: session,
            parkedTaxis,
            traffic,
            pedestrians: peds,
          });
        }
        gameUi.setLoadingProgress(tileManager.getStats().loadedTiles, 16, true);
        return;
      }

      const startInTaxi = !bypassTitle || params.get('autostart') === '1';
      const session = new vehiclesMod.PlayerSessionController({
        physics,
        worldGroup: actorsRoot,
        parkedTaxis,
        domElement: canvas,
        initialMode: 'on_foot',
        enableKeyboard: true,
      });
      session.setActionKeyMatcher(gameUi.settingsStore.getActionMatcher());
      session.onFoot.setMouseSettings(
        gameUi.settingsStore.get().mouseSensitivity,
        gameUi.settingsStore.get().invertY,
      );

      const preferredTaxiId = findBookmarkTaxiId(explicitBookmark);
      const preferred =
        (preferredTaxiId ? parkedTaxis.entries.find((e) => e.id === preferredTaxiId) : null) ??
        parkedTaxis.entries[0];
      if (preferred) {
        lastNearestRoad = {
          x: preferred.x,
          z: preferred.z,
          headingRad: preferred.headingRad,
        };
        if (startInTaxi) {
          const spawnGround = physics.raycastGround(preferred.x, preferred.z, 30);
          const spawnY = (spawnGround ? spawnGround.y : 0) + 0.72;
          session.enterTaxiEntry(
            preferred.id,
            preferred.x,
            spawnY,
            preferred.z,
            preferred.headingRad,
          );
        } else {
          const spawnX = preferred.x + 3.6;
          const spawnZ = preferred.z + 1.0;
          const hit = physics.raycastGround(spawnX, spawnZ, 30);
          const spawnY = hit ? hit.y : 0;
          const spawnYaw = Math.atan2(spawnX - preferred.x, spawnZ - preferred.z);
          session.onFoot.setPose(spawnX, spawnY, spawnZ, spawnYaw);
        }
      }
      runtime.session = session;
      const uniforms = instance.getUniforms();
      if (uniforms) {
        actorsBridge?.dispose();
        actorsBridge = new envMod.EnvActorsBridge({
          scene: instance.getScene(),
          shadowScene: instance.getShadowScene(),
          uniforms,
          envOffset: instance.getEnvOffset(),
          playerSession: session,
          parkedTaxis,
          traffic,
          pedestrians: peds,
        });
      }
      gameUi.setLoadingProgress(tileManager.getStats().loadedTiles, 16, true);
    };

    const focusTarget =
      autodriveParam !== null && route.waypoints.length > 0
        ? route.waypoints[0]!
        : (() => {
            const preferredTaxiId = findBookmarkTaxiId(explicitBookmark);
            const match = preferredTaxiId
              ? route.parkedTaxis.find((p) => p.id === preferredTaxiId)
              : route.parkedTaxis[0];
            return match ?? { x: 351.008, z: 3628.808 };
          })();
    physics.setFocusPosition(focusTarget.x, focusTarget.z);
    camera.position.set(focusTarget.x + 6, 10, focusTarget.z + 12);
    focusPos.set(focusTarget.x, 1, focusTarget.z);
    camera.lookAt(focusPos);

    (runtime as unknown as { tryFinishSpawn: () => void }).tryFinishSpawn = () => {
      if (runtime.session || runtime.disposed) return;
      const loaded = tileManager.getStats().loadedTiles;
      gameUi.setLoadingProgress(loaded, 16, false);
      const groundReady = physics.raycastGround(focusTarget.x, focusTarget.z, 30) !== null;
      if (groundReady || spawnTimerSec > 8.0) {
        finishSpawn();
      }
    };
  })().catch((err: unknown) => {
    console.error('[env] Failed to initialize env mode:', err);
  });

  let lastTimeMs = performance.now();
  let rafId = 0;

  const tick = (nowMs: number): void => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(tick);
    const rawFrameMs = Math.max(nowMs - lastTimeMs, 0.001);
    const dtSec = Math.min(rawFrameMs / 1000, 0.1);
    lastTimeMs = nowMs;

    if (flyCamera) {
      flyCamera.update(dtSec);
    }

    tileManager.update(camera);

    let physicsStats: PhysicsStats | null = null;
    if (driveRuntime && !driveRuntime.disposed) {
      const uiPaused = driveRuntime.gameUi.isPaused();
      const mapOpen = driveRuntime.map?.isFullMapOpen() ?? false;
      const simActive = !playerInTitle && !uiPaused && !mapOpen;

      const nextHour = driveRuntime.clock.step(simActive ? dtSec : 0);
      if (simActive && !hasExplicitTod) {
        activeHour = nextHour;
        envRenderer?.setTimeOfDay(activeHour);
      }
      driveRuntime.gameUi.setClockTime(activeHour);
      driveRuntime.gameUi.setWeatherKind(initialWeather);

      if (!driveRuntime.session) {
        spawnTimerSec += dtSec;
        const rt = driveRuntime as unknown as { tryFinishSpawn?: () => void };
        rt.tryFinishSpawn?.();
      }
      if (driveRuntime.session) {
        if (simActive) {
          driveRuntime.autodrive?.update(dtSec);
          driveRuntime.physics.step(dtSec);
          const isNight = activeHour < 6 || activeHour >= 18.5 ? 1 : 0;
          driveRuntime.session.update(dtSec, camera, isNight);
        }

        const tel = driveRuntime.session.getTelemetry();
        driveRuntime.gameUi.setTelemetry(tel);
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
        focusPos.set(bodyPos.x, bodyPos.y, bodyPos.z);
        driveRuntime.physics.setFocusPosition(bodyPos.x, bodyPos.z);

        driveRuntime.map?.update(bodyPos, headingRad, tel.speedKph / 3.6);

        if (simActive && driveRuntime.traffic) {
          const isNight = activeHour < 6 || activeHour >= 18.5 ? 1 : 0;
          driveRuntime.traffic.update(dtSec, bodyPos, camera, tel.speedKph / 3.6, isNight);
          const dots = driveRuntime.traffic.getMinimapDots();
          driveRuntime.map?.setTrafficDots(dots);
          driveRuntime.peds?.update(dtSec, bodyPos, tel.speedKph / 3.6, activeHour, dots);
        }

        if (driveRuntime.traffic) {
          const tStats = driveRuntime.traffic.getStats();
          m6StateSnapshot.activeTraffic = tStats.activeCount;
          m6StateSnapshot.trafficBudget = tStats.budget;
          m6StateSnapshot.wrongWayCount = tStats.wrongWayCount;
          m6StateSnapshot.signalCount = tStats.signalCount;
          m6StateSnapshot.kinematicBodyCount = tStats.kinematicBodyCount;
          m6StateSnapshot.hornCount = tStats.hornCount;
        }
        if (driveRuntime.peds) {
          const pStats = driveRuntime.peds.getStats();
          m6StateSnapshot.activePeds = pStats.activeCount;
          m6StateSnapshot.pedBudget = pStats.budget;
          m6StateSnapshot.crossingCount = pStats.crossingCount;
          m6StateSnapshot.pedInBuildingCount = pStats.inBuildingCount;
        }

        const adStats = driveRuntime.autodrive?.getStats();
        const streamStatsNow = tileManager.getStats();
        window.__BAMBAIYA_DRIVE_TELEMETRY__ = {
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
      } else {
        physicsStats = driveRuntime.physics.getStats();
      }
    }

    if (envRenderer) {
      if (!envWarmupReady) {
        const wu = envRenderer.stepWarmup();
        envWarmupReady = wu.ready;
        envStateSnapshot.warmupReady = wu.ready;
        if (driveRuntime && !bypassTitle) {
          driveRuntime.gameUi.setDetailedLoadingProgress({
            stage: wu.stage,
            percent: wu.percent,
            detail: wu.detail,
            readyToStart: wu.ready,
          });
        }
      }
      if (envLandmarks) {
        envLandmarks.update(camera.position);
        const nightFactor = envRenderer.getUniforms()?.uNight.value ?? 0;
        envLandmarks.setNightFactor(nightFactor);
      }
      actorsBridge?.update(dtSec);
      const nearPlane = driveRuntime?.session?.getRecommendedNearPlane() ?? 0.5;
      envRenderer.setMinNear(nearPlane);
      envRenderer.setCamera(
        camera.position,
        camera.quaternion,
        camera.fov,
        useDriveMode ? focusPos : undefined,
      );
      envRenderer.update(dtSec);
      const stats = envRenderer.getStats();
      envStateSnapshot.hour = activeHour;
      envStateSnapshot.weather = activeWeather;
      envStateSnapshot.preset = activePreset;
      envStateSnapshot.calls = stats.calls;
      envStateSnapshot.triangles = stats.triangles;
      envStateSnapshot.geometries = stats.geometries;
      envStateSnapshot.textures = stats.textures;
      envStateSnapshot.programs = stats.programs;
      envStateSnapshot.filesLoaded = stats.filesLoaded;
      envStateSnapshot.filesWanted = stats.filesWanted;
      envStateSnapshot.idle = stats.idle;

      const streamStats = tileManager.getStats();
      window.__BAMBAIYA_STREAM_STATS__ = streamStats;
      overlay.update(
        dtSec,
        envRenderer.getRenderer(),
        camera,
        disabledBench,
        streamStats,
        activePreset,
        physicsStats,
      );
    }

    m5StateSnapshot.clockHour = activeHour;
    m5StateSnapshot.qualityPreset = activePreset;
    m5StateSnapshot.nav = latestNavState;
    m5StateSnapshot.isFullMapOpen = driveRuntime?.map?.isFullMapOpen() ?? false;
    m5StateSnapshot.isPaused = driveRuntime?.gameUi.isPaused() ?? false;
  };

  rafId = window.requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onDebugToggleKey);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
    if (driveRuntime) {
      driveRuntime.disposed = true;
      driveRuntime.session?.dispose();
      driveRuntime.parkedTaxis.dispose();
      driveRuntime.traffic?.dispose();
      driveRuntime.peds?.dispose();
      driveRuntime.map?.dispose();
      driveRuntime.radio?.dispose();
      driveRuntime.gameUi.dispose();
      driveRuntime.detachLifecycle();
      driveRuntime.physics.dispose();
      driveRuntime = null;
    }
    flyCamera?.dispose();
    debugPanel.dispose();
    overlay.dispose();
    tileManager.dispose();
    actorsBridge?.dispose();
    actorsBridge = null;
    envLandmarks?.dispose();
    envLandmarks = null;
    envRenderer?.dispose();
    envRenderer = null;
  });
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

  // Default to flyaroundbkk env mode unless ?env=off (Rule D) or ?renderer=classic is requested.
  if (params.get('env') !== 'off' && params.get('renderer') !== 'classic' && !params.has('bench')) {
    bootstrapEnvMode(container, params);
    return;
  }

  const hasExplicitPreset = params.has('preset');
  const hasExplicitTod = params.has('tod');
  const hasExplicitWeather = params.has('weather');
  const initialPresetName = parsePresetName(params.get('preset'));
  const initialPreset = getQualityPreset(initialPresetName);
  const explicitBookmark = parseBookmarkId(params.get('bm'));
  const initialBookmark = explicitBookmark ?? 'gateway';
  const bmPose = CAMERA_BOOKMARKS[initialBookmark];
  const initialTod = parseTimeOfDay(
    params.get('tod'),
    explicitBookmark ? bmPose.defaultTimeOfDay : 10.5,
  );
  const initialColorMode = parseDebugColorMode(params.get('colorMode'));
  const initialWeather = hasExplicitWeather
    ? parseWeatherKind(params.get('weather'))
    : explicitBookmark
      ? bmPose.defaultWeather
      : parseWeatherKind(params.get('weather'));
  const autodriveParam = params.get('autodrive')?.trim() ?? null;
  const modeParam = params.get('mode')?.trim() ?? null;
  const bypassTitle = shouldBypassTitleScreen(window.location.search);

  const defaultWorldDir =
    typeof __DEFAULT_WORLD_DIR__ !== 'undefined' ? __DEFAULT_WORLD_DIR__ : 'world-fixture';
  const envWorldBaseUrl =
    typeof __VITE_WORLD_BASE_URL__ !== 'undefined' ? __VITE_WORLD_BASE_URL__ : '';
  const worldBaseUrl = resolveWorldBaseUrl(
    window.location.search,
    envWorldBaseUrl,
    defaultWorldDir,
  );
  const mapBaseUrl = resolveMapBaseUrl(worldBaseUrl);
  const mapPrefix: 'world' | 'fixture' = /world-fixture$/i.test(worldBaseUrl) ? 'fixture' : 'world';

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
  sceneHandle.weather.setWeather(initialWeather, hasExplicitWeather || explicitBookmark !== null);
  sceneHandle.weather.setQualityPreset(initialPreset.name);
  sceneHandle.weather.setReducedLightning(readSavedReduceFlashes());
  sceneHandle.applyBookmark(initialBookmark);

  const monsoonScheduler = new MonsoonWeatherScheduler({ enabled: false });

  const tileManager = new TileManager({
    baseUrl: worldBaseUrl,
    qualityPreset: initialPreset,
    materialFactory: sceneHandle.materials,
  });
  sceneHandle.worldRoot.add(tileManager.tilesRoot);

  // Non-blocking startup: render sky, sea, and initial frame immediately while manifest & Phase B assets load.
  void tileManager.init().catch((err: unknown) => {
    console.warn('[world] TileManager manifest initialization failed:', err);
  });
  void sceneHandle.loadAssets().catch((err: unknown) => {
    console.warn('[assets] PBR/HDRI load failed (falling back to starter arrays):', err);
  });

  const landmarks = new LandmarkManager({
    scene: sceneHandle.scene,
    drawRadiusM: Math.max(sceneHandle.getPreset().drawDistanceM, 1800),
  });
  let syncLandmarkColliders: (() => void) | null = null;
  void landmarks
    .loadManifest()
    .then(() => {
      syncLandmarkColliders?.();
      landmarks.update(sceneHandle.camera.position);
    })
    .catch((err: unknown) => {
      console.warn('[landmarks] Manifest load failed:', err);
    });

  const flyCamera =
    bench.enabled || useDriveMode
      ? null
      : createFlyCamera(sceneHandle.camera, sceneHandle.renderer.domElement);

  const overlay = createDebugOverlay(container);
  let debugVisible = isDebugQueryEnabled(params) || (!useDriveMode && explicitBookmark !== null);
  overlay.setVisible(debugVisible);

  const debugPanel = createDebugPanel(container, sceneHandle.renderer.domElement, {
    initialTimeOfDay: initialTod,
    initialWeather,
    initialPreset: initialPresetName,
    initialColorMode,
    initiallyCollapsed: bench.enabled || autodriveParam !== null || !debugVisible,
    onTimeOfDayChange: (tod) => {
      sceneHandle.setTimeOfDay(tod);
      if (driveRuntime) {
        driveRuntime.clock.setHour(tod);
      }
    },
    onWeatherChange: (weatherKind) => {
      sceneHandle.weather.setWeather(weatherKind);
    },
    onPresetChange: (presetName) => {
      const nextPreset = getQualityPreset(presetName);
      sceneHandle.setPreset(nextPreset);
      sceneHandle.weather.setQualityPreset(nextPreset.name);
      tileManager.setQualityPreset(nextPreset);
      landmarks.setDrawRadius(Math.max(nextPreset.drawDistanceM, 1800));
      driveRuntime?.traffic?.setPreset(nextPreset);
      driveRuntime?.peds?.setPreset(nextPreset.name);
    },
    onBookmarkSelect: (bookmarkId) => {
      sceneHandle.applyBookmark(bookmarkId);
    },
    onColorModeChange: (mode) => {
      sceneHandle.setDebugColorMode(mode);
    },
  });

  // Keep debug overlay in sync behind backtick key in release builds
  const onDebugToggleKey = (ev: KeyboardEvent): void => {
    if (ev.code === 'Backquote' && !ev.repeat) {
      debugVisible = !debugVisible;
      overlay.setVisible(debugVisible);
    }
  };
  window.addEventListener('keydown', onDebugToggleKey);

  let driveRuntime: ActiveDrivingRuntime | null = null;
  let telemetrySnapshot: SoakTelemetrySnapshot | null = null;
  let spawnTimerSec = 0;
  let playerInTitle = useDriveMode && !bypassTitle;
  let autoBenchActive = false;
  let lastAmbientSyncSec = 0;
  let lastHookedVehicle: unknown = null;
  let lastNearestRoad: { x: number; z: number; headingRad: number } | null = null;
  let latestNavState: NavigationHudState | null = null;
  const benchFrameSamplesMs: number[] = [];
  const m5StateSnapshot = {
    clockHour: initialTod,
    weatherKind: initialWeather,
    lightningFlash: 0,
    rainIntensity: 0,
    activeRainCount: 0,
    qualityPreset: initialPreset.name,
    reduceFlashes: sceneHandle.weather.isReducedLightning(),
    nav: null as NavigationHudState | null,
    isFullMapOpen: false,
    isPaused: false,
  };
  window.__BAMBAIYA_M5_STATE__ = m5StateSnapshot;
  const m6StateSnapshot = {
    activeTraffic: 0,
    trafficBudget: 0,
    wrongWayCount: 0,
    signalCount: 0,
    kinematicBodyCount: 0,
    hornCount: 0,
    activePeds: 0,
    pedBudget: 0,
    crossingCount: 0,
    pedInBuildingCount: 0,
    worldBaseUrl,
    mapBaseUrl,
  };
  window.__BAMBAIYA_M6_STATE__ = m6StateSnapshot;

  const applySettings = (settings: GameSettings, rt: ActiveDrivingRuntime): void => {
    if (rt.radio) {
      rt.radio.audio.setBusVolume('master', settings.volumes.master);
      rt.radio.audio.setBusVolume('music', settings.volumes.music);
      rt.radio.audio.setBusVolume('sfx', settings.volumes.sfx);
      rt.radio.audio.setBusVolume('ambient', settings.volumes.ambient);
    }
    if (!hasExplicitPreset && settings.qualityPreset !== 'auto') {
      const nextPreset = getQualityPreset(settings.qualityPreset);
      sceneHandle.setPreset(nextPreset);
      sceneHandle.weather.setQualityPreset(nextPreset.name);
      tileManager.setQualityPreset(nextPreset);
      rt.traffic?.setPreset(nextPreset);
      rt.peds?.setPreset(nextPreset.name);
      debugPanel.syncValues({ preset: nextPreset.name });
    }
    sceneHandle.renderer.setPixelRatio(
      Math.min(Math.max(window.devicePixelRatio || 1, 1), 2) * settings.renderScale,
    );
    if (Math.abs(sceneHandle.camera.fov - settings.fov) > 0.25) {
      sceneHandle.camera.fov = settings.fov;
      sceneHandle.camera.updateProjectionMatrix();
    }
    sceneHandle.weather.setReducedLightning(settings.reduceFlashes);
    monsoonScheduler.setEnabled(!hasExplicitWeather && settings.monsoonSchedule);
    rt.clock.setClockScale(settings.clockScale);
    rt.clock.setPaused(settings.clockPaused);
    const matcher = rt.gameUi.settingsStore.getActionMatcher();
    rt.session?.setActionKeyMatcher(matcher);
    rt.session?.onFoot.setMouseSettings(settings.mouseSensitivity, settings.invertY);
    rt.map?.setActionKeyMatcher(matcher);
  };

  const respawnPlayer = (rt: ActiveDrivingRuntime): void => {
    if (!rt.session) return;
    const target = lastNearestRoad ?? {
      x: rt.parkedTaxis.entries[0]?.x ?? 351.008,
      z: rt.parkedTaxis.entries[0]?.z ?? 3628.808,
      headingRad: rt.parkedTaxis.entries[0]?.headingRad ?? -0.005,
    };
    rt.session.teleportTo(target.x, target.z, target.headingRad);
  };

  const onPointerLockChange = (): void => {
    if (!driveRuntime || driveRuntime.disposed || playerInTitle) return;
    const locked = document.pointerLockElement === sceneHandle.renderer.domElement;
    if (
      !locked &&
      driveRuntime.session?.getMode() === 'on_foot' &&
      !driveRuntime.gameUi.isPaused()
    ) {
      driveRuntime.gameUi.setPointerLockLost(true);
    } else if (locked) {
      driveRuntime.gameUi.setPointerLockLost(false);
    }
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);

  if (useDriveMode) {
    const routeName =
      autodriveParam ?? (mapPrefix === 'world' ? 'gateway-marine-worli' : 'gateway-smoke');

    void (async () => {
      const [
        physicsMod,
        vehiclesMod,
        gameMod,
        mapMod,
        radioMod,
        trafficMod,
        pedsMod,
        rapierMod,
        route,
      ] = await Promise.all([
        import('./physics/index.ts'),
        import('./vehicles/index.ts'),
        import('./game/index.ts'),
        import('./map/index.ts'),
        import('./radio/index.ts'),
        import('./traffic/index.ts'),
        import('./pedestrians/index.ts'),
        import('@dimforge/rapier3d-compat'),
        loadAutodriveRoute(routeName),
      ]);

      const physics = await physicsMod.createPhysicsWorld();
      const rawWorld = physics.getRawWorld();
      const detachLifecycle = physics.attachTileLifecycle(tileManager);
      const parkedTaxis = new vehiclesMod.ParkedTaxiManager(
        sceneHandle.worldRoot,
        route.parkedTaxis,
      );
      const radio =
        autodriveParam === null
          ? radioMod.initRadioSystem({ container, enableKeyboard: true })
          : null;

      const createKinematicBody = (spec: KinematicBodySpec): KinematicBodyHandle => {
        const halfYaw = spec.headingRad * 0.5;
        const bodyDesc = rapierMod.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(spec.x, spec.y, spec.z)
          .setRotation({ x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) });
        const body = rawWorld.createRigidBody(bodyDesc);
        const colDesc = rapierMod.ColliderDesc.cuboid(
          spec.halfExtents[0],
          spec.halfExtents[1],
          spec.halfExtents[2],
        )
          .setFriction(0.6)
          .setRestitution(0.05);
        rawWorld.createCollider(colDesc, body);
        const scratchPos = { x: spec.x, y: spec.y, z: spec.z };
        const scratchRot = { x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) };
        return {
          setNextPose(x: number, y: number, z: number, headingRad: number): void {
            scratchPos.x = x;
            scratchPos.y = y;
            scratchPos.z = z;
            const h = headingRad * 0.5;
            scratchRot.y = Math.sin(h);
            scratchRot.w = Math.cos(h);
            body.setNextKinematicTranslation(scratchPos);
            body.setNextKinematicRotation(scratchRot);
          },
          dispose(): void {
            rawWorld.removeRigidBody(body);
          },
        };
      };

      const traffic = trafficMod.initTrafficSystem({
        parentGroup: sceneHandle.worldRoot,
        preset: sceneHandle.getPreset(),
        raycastGround: (x, z, fromY) => physics.raycastGround(x, z, fromY),
        audio: radio?.audio ?? null,
        createKinematicBody,
      });

      const landmarkBodies: unknown[] = [];
      let landmarkCollidersRegistered = false;
      syncLandmarkColliders = (): void => {
        if (landmarkCollidersRegistered) return;
        const boxes = landmarks.getCollisionBoxes();
        if (boxes.length === 0) return;
        landmarkCollidersRegistered = true;
        for (const box of boxes) {
          // Skip giant open-space / long flyover AABBs that span drivable roads or maidans
          if (
            box.id === 'oval-maidan-frontage' ||
            box.id === 'mahalaxmi-racecourse' ||
            box.id === 'kemps-corner-flyover' ||
            box.id === 'jj-flyover' ||
            box.id === 'worli-sea-face-sea-link-south'
          ) {
            continue;
          }
          const bodyDesc = rapierMod.RigidBodyDesc.fixed().setTranslation(
            box.center[0],
            box.center[1],
            box.center[2],
          );
          const body = rawWorld.createRigidBody(bodyDesc);
          const colDesc = rapierMod.ColliderDesc.cuboid(
            box.halfExtents[0],
            box.halfExtents[1],
            box.halfExtents[2],
          ).setFriction(0.7);
          rawWorld.createCollider(colDesc, body);
          landmarkBodies.push(body);
        }
      };
      syncLandmarkColliders();

      const peds = pedsMod.initPedestrianSystem({
        scene: sceneHandle.scene,
        preset: sceneHandle.getPreset().name,
        raycastGround: (x, z, fromY) => physics.raycastGround(x, z, fromY),
      });

      let runtimeRef: ActiveDrivingRuntime | null = null;

      const gameUi = gameMod.initGameUi({
        container,
        bypassTitle,
        issueReportUrl: DEFAULT_ISSUE_REPORT_URL,
        onPlay: () => {
          playerInTitle = false;
          radio?.audio.unlock();
          radio?.stream.unlock();
          if (runtimeRef) {
            runtimeRef.map?.setMinimapVisible(true);
            runtimeRef.gameUi.setPaused(false);
            if (
              runtimeRef.session &&
              runtimeRef.session.getMode() === 'on_foot' &&
              modeParam !== 'drive'
            ) {
              const firstTaxi = runtimeRef.parkedTaxis.entries[0];
              if (firstTaxi) {
                runtimeRef.session.enterTaxiEntry(
                  firstTaxi.id,
                  firstTaxi.x,
                  firstTaxi.y,
                  firstTaxi.z,
                  firstTaxi.headingRad,
                );
              }
            }
          }
        },
        onResume: () => {
          if (runtimeRef && !runtimeRef.map?.isFullMapOpen()) {
            runtimeRef.map?.setMinimapVisible(true);
          }
        },
        onQuitToTitle: () => {
          playerInTitle = true;
          runtimeRef?.map?.closeFullMap();
          runtimeRef?.map?.setMinimapVisible(false);
        },
        onRespawn: () => {
          if (runtimeRef) respawnPlayer(runtimeRef);
        },
        onTeleportLandmark: (lm) => {
          runtimeRef?.session?.teleportTo(lm.x, lm.z, lm.headingRad);
          runtimeRef?.map?.closeFullMap();
        },
        onSettingsChanged: (settings) => {
          if (runtimeRef) applySettings(settings, runtimeRef);
        },
        onRequestPointerLock: () => {
          void sceneHandle.renderer.domElement.requestPointerLock?.();
        },
      });

      const savedSettings = gameUi.settingsStore.get();
      const startHour = hasExplicitTod ? initialTod : savedSettings.startTimeOfDay;
      const clock = new gameMod.WorldClock({
        initialHour: startHour,
        clockScale: hasExplicitTod ? 0 : savedSettings.clockScale,
        paused: hasExplicitTod ? true : savedSettings.clockPaused,
      });
      sceneHandle.setTimeOfDay(clock.getHour());
      debugPanel.syncValues({ timeOfDay: clock.getHour() });

      const map = mapMod.initMapSystem({
        container,
        prefix: mapPrefix,
        baseUrl: mapBaseUrl,
        actionKeyMatcher: gameUi.settingsStore.getActionMatcher(),
        onTeleport: (pose) => {
          runtimeRef?.session?.teleportTo(pose.x, pose.z, pose.headingRad);
          lastNearestRoad = { x: pose.x, z: pose.z, headingRad: pose.headingRad };
        },
        onNavigationChange: (nav) => {
          latestNavState = nav;
          gameUi.setNavigationState(nav);
        },
        onFullMapToggle: (isOpen) => {
          if (isOpen && document.pointerLockElement) {
            document.exitPointerLock?.();
          }
        },
      });

      map.setMinimapVisible(bypassTitle && autodriveParam === null);
      void map.ready().then(() => {
        if (!runtimeRef?.disposed) {
          gameUi.setLandmarks(map.getLandmarks());
          const nav = map.getNavGraph();
          traffic.setNavGraph(nav);
          if (nav) {
            peds.setNavGraph(nav, map.getMapData());
          }
        }
      });

      const runtime: ActiveDrivingRuntime = {
        physics,
        parkedTaxis,
        radio,
        map,
        traffic,
        peds,
        gameUi,
        clock,
        detachLifecycle,
        session: null,
        autodrive: null,
        disposed: false,
      };
      runtimeRef = runtime;
      driveRuntime = runtime;
      applySettings(savedSettings, runtime);

      if (!hasExplicitPreset && savedSettings.qualityPreset === 'auto' && !autodriveParam) {
        autoBenchActive = true;
        benchFrameSamplesMs.length = 0;
        void runAutoQualityBenchmark({ durationMs: 3000 }).then((picked) => {
          autoBenchActive = false;
          if (!runtime.disposed && !hasExplicitPreset) {
            const preset = getQualityPreset(picked);
            sceneHandle.setPreset(preset);
            sceneHandle.weather.setQualityPreset(preset.name);
            tileManager.setQualityPreset(preset);
            runtime.traffic?.setPreset(preset);
            runtime.peds?.setPreset(preset.name);
            debugPanel.syncValues({ preset: preset.name });
          }
        });
      }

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
          gameUi.setLoadingProgress(tileManager.getStats().loadedTiles, 16, true);
          return;
        }

        const startInTaxi = !bypassTitle || params.get('autostart') === '1';
        const session = new vehiclesMod.PlayerSessionController({
          physics,
          worldGroup: sceneHandle.worldRoot,
          parkedTaxis,
          domElement: sceneHandle.renderer.domElement,
          initialMode: 'on_foot',
          enableKeyboard: true,
        });
        session.setActionKeyMatcher(gameUi.settingsStore.getActionMatcher());
        session.onFoot.setMouseSettings(
          gameUi.settingsStore.get().mouseSensitivity,
          gameUi.settingsStore.get().invertY,
        );

        const preferredTaxiId = findBookmarkTaxiId(explicitBookmark);
        const preferred =
          (preferredTaxiId ? parkedTaxis.entries.find((e) => e.id === preferredTaxiId) : null) ??
          parkedTaxis.entries[0];
        if (preferred) {
          lastNearestRoad = {
            x: preferred.x,
            z: preferred.z,
            headingRad: preferred.headingRad,
          };
          if (startInTaxi) {
            const spawnGround = physics.raycastGround(preferred.x, preferred.z, 200);
            const spawnY = spawnGround ? spawnGround.y + 0.72 : Math.max(preferred.y, 1.5);
            session.enterTaxiEntry(
              preferred.id,
              preferred.x,
              spawnY,
              preferred.z,
              preferred.headingRad,
            );
          } else {
            const spawnX = preferred.x + 3.6;
            const spawnZ = preferred.z + 1.0;
            const hit = physics.raycastGround(spawnX, spawnZ, 200);
            const spawnY = hit ? hit.y : preferred.y - 0.72;
            const spawnYaw = Math.atan2(spawnX - preferred.x, spawnZ - preferred.z);
            session.onFoot.setPose(spawnX, spawnY, spawnZ, spawnYaw);
          }
        }
        runtime.session = session;
        gameUi.setLoadingProgress(tileManager.getStats().loadedTiles, 16, true);
      };

      const focusTarget =
        autodriveParam !== null && route.waypoints.length > 0
          ? route.waypoints[0]!
          : (() => {
              const preferredTaxiId = findBookmarkTaxiId(explicitBookmark);
              const match = preferredTaxiId
                ? route.parkedTaxis.find((p) => p.id === preferredTaxiId)
                : route.parkedTaxis[0];
              return match ?? { x: 351.008, z: 3628.808 };
            })();

      physics.setFocusPosition(focusTarget.x, focusTarget.z);
      sceneHandle.camera.position.set(focusTarget.x + 6, 12, focusTarget.z + 12);
      sceneHandle.camera.lookAt(focusTarget.x, 1, focusTarget.z);

      (runtime as unknown as { tryFinishSpawn: () => void }).tryFinishSpawn = () => {
        if (runtime.session || runtime.disposed) return;
        const loaded = tileManager.getStats().loadedTiles;
        gameUi.setLoadingProgress(loaded, 16, false);
        const groundReady = physics.raycastGround(focusTarget.x, focusTarget.z, 200) !== null;
        if (groundReady || spawnTimerSec > 10.0) {
          finishSpawn();
        }
      };
    })().catch((err: unknown) => {
      console.error('[m5] Failed to initialize driving runtime:', err);
    });
  }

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

    if (autoBenchActive) {
      benchFrameSamplesMs.push(rawFrameMs);
    }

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

    const scheduledWeather = monsoonScheduler.step(dtSec);
    if (scheduledWeather) {
      sceneHandle.weather.setWeather(scheduledWeather);
      debugPanel.syncValues({ weather: scheduledWeather });
    }

    tileManager.update(sceneHandle.camera);
    landmarks.update(sceneHandle.camera.position);
    sceneHandle.update(dtSec);

    const thunder = sceneHandle.weather.consumeThunderEvent();
    if (thunder !== null && driveRuntime?.radio) {
      driveRuntime.radio.audio.triggerThunder(thunder);
    }
    if (driveRuntime?.radio && nowMs - lastAmbientSyncSec > 250) {
      lastAmbientSyncSec = nowMs;
      driveRuntime.radio.audio.setAmbientMix(sceneHandle.weather.getAudioAmbientMix());
    }

    let physicsStats: PhysicsStats | null = null;
    if (driveRuntime && !driveRuntime.disposed) {
      const uiPaused = driveRuntime.gameUi.isPaused();
      const mapOpen = driveRuntime.map?.isFullMapOpen() ?? false;
      const simActive = !playerInTitle && !uiPaused && !mapOpen;

      const nextHour = driveRuntime.clock.step(simActive ? dtSec : 0);
      if (simActive && !hasExplicitTod) {
        sceneHandle.setTimeOfDay(nextHour);
      }
      driveRuntime.gameUi.setClockTime(sceneHandle.getTimeOfDay());
      driveRuntime.gameUi.setWeatherKind(sceneHandle.weather.getKind());

      if (!driveRuntime.session) {
        spawnTimerSec += dtSec;
        const rt = driveRuntime as unknown as { tryFinishSpawn?: () => void };
        rt.tryFinishSpawn?.();
      }
      if (driveRuntime.session) {
        if (simActive) {
          if (driveRuntime.autodrive) {
            driveRuntime.autodrive.update(dtSec);
          }
          driveRuntime.physics.step(dtSec);
          driveRuntime.session.update(dtSec, sceneHandle.camera, sceneHandle.sky.state.nightFactor);
        }

        const tel = driveRuntime.session.getTelemetry();
        driveRuntime.gameUi.setTelemetry(tel);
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

        if (driveRuntime.map) {
          driveRuntime.map.update(bodyPos, headingRad, tel.speedKph / 3.6);
        }

        if (simActive && driveRuntime.traffic) {
          driveRuntime.traffic.update(
            dtSec,
            bodyPos,
            sceneHandle.camera,
            tel.speedKph / 3.6,
            sceneHandle.sky.state.nightFactor,
          );
          const dots = driveRuntime.traffic.getMinimapDots();
          driveRuntime.map?.setTrafficDots(dots);
          driveRuntime.peds?.update(
            dtSec,
            bodyPos,
            tel.speedKph / 3.6,
            sceneHandle.getTimeOfDay(),
            dots,
          );
        }

        if (driveRuntime.traffic) {
          const tStats = driveRuntime.traffic.getStats();
          m6StateSnapshot.activeTraffic = tStats.activeCount;
          m6StateSnapshot.trafficBudget = tStats.budget;
          m6StateSnapshot.wrongWayCount = tStats.wrongWayCount;
          m6StateSnapshot.signalCount = tStats.signalCount;
          m6StateSnapshot.kinematicBodyCount = tStats.kinematicBodyCount;
          m6StateSnapshot.hornCount = tStats.hornCount;
        }
        if (driveRuntime.peds) {
          const pStats = driveRuntime.peds.getStats();
          m6StateSnapshot.activePeds = pStats.activeCount;
          m6StateSnapshot.pedBudget = pStats.budget;
          m6StateSnapshot.crossingCount = pStats.crossingCount;
          m6StateSnapshot.pedInBuildingCount = pStats.inBuildingCount;
        }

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

    const wState = sceneHandle.weather.getState();
    m5StateSnapshot.clockHour = sceneHandle.getTimeOfDay();
    m5StateSnapshot.weatherKind = wState.kind;
    m5StateSnapshot.lightningFlash = wState.lightningFlash;
    m5StateSnapshot.rainIntensity = wState.rainIntensity;
    m5StateSnapshot.activeRainCount = sceneHandle.weather.getActiveRainCount();
    m5StateSnapshot.qualityPreset = sceneHandle.getPreset().name;
    m5StateSnapshot.reduceFlashes = sceneHandle.weather.isReducedLightning();
    m5StateSnapshot.nav = latestNavState;
    m5StateSnapshot.isFullMapOpen = driveRuntime?.map?.isFullMapOpen() ?? false;
    m5StateSnapshot.isPaused = driveRuntime?.gameUi.isPaused() ?? false;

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
    window.removeEventListener('keydown', onDebugToggleKey);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
    if (driveRuntime) {
      driveRuntime.disposed = true;
      driveRuntime.session?.dispose();
      driveRuntime.parkedTaxis.dispose();
      driveRuntime.traffic?.dispose();
      driveRuntime.peds?.dispose();
      driveRuntime.map?.dispose();
      driveRuntime.radio?.dispose();
      driveRuntime.gameUi.dispose();
      driveRuntime.detachLifecycle();
      driveRuntime.physics.dispose();
      driveRuntime = null;
    }
    flyCamera?.dispose();
    debugPanel.dispose();
    overlay.dispose();
    landmarks.dispose();
    tileManager.dispose();
    sceneHandle.dispose();
  });
}

bootstrap();
