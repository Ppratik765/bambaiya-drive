import type {
  KeyActionMatcher,
  LandmarkTeleportItem,
  MinimapTrafficDot,
  NavigationHudState,
} from '../core/worldInterfaces.ts';
import { loadMapAssets, localToWgs84 } from './loader.ts';
import {
  MINIMAP_SIZE_PX,
  renderFullMap,
  renderMinimap,
  screenToFullMapWorld,
  type FullMapViewState,
} from './renderer.ts';
import {
  OFF_ROUTE_THRESHOLD_M,
  RoadRouter,
  buildLandmarksList,
  buildNavigationState,
  buildTeleportPose,
  projectOntoRoute,
  routeToAutodriveRoute,
} from './router.ts';
import type {
  MapSystemHandle,
  MapSystemOptions,
  NavGraphData,
  RouteResult,
  VectorMapData,
} from './types.ts';

export * from './types.ts';
export { loadMapAssets, localToWgs84 } from './loader.ts';
export {
  MINIMAP_SIZE_PX,
  MINIMAP_ZOOM_PX_PER_M,
  cullOverlappingLabels,
  estimateLabelWidthPx,
  minimapNorthUnitVector,
  renderFullMap,
  renderMinimap,
  screenToFullMapWorld,
  worldToMinimapScreen,
  type LabelBox,
} from './renderer.ts';
export {
  OFF_ROUTE_THRESHOLD_M,
  RoadRouter,
  buildLandmarksList,
  buildNavigationState,
  buildTeleportPose,
  projectOntoRoute,
  routeToAutodriveRoute,
} from './router.ts';

const EMPTY_NAV_STATE: NavigationHudState = {
  placeName: 'South Mumbai',
  roadName: null,
  hasWaypoint: false,
  waypointLabel: null,
  distanceM: null,
  etaSec: null,
  nextTurn: null,
  nextTurnDistM: null,
};

function defaultMatchesAction(action: string, code: string): boolean {
  if (action === 'map') {
    return code === 'KeyM';
  }
  if (action === 'travel') {
    return code === 'KeyT';
  }
  if (action === 'clearWaypoint') {
    return code === 'Delete' || code === 'Backspace';
  }
  return false;
}

function injectMapStyles(): HTMLStyleElement {
  const style = document.createElement('style');
  style.id = 'bambaiya-map-styles';
  style.textContent = `
.bm-minimap-wrap {
  position: fixed;
  left: 16px;
  bottom: 16px;
  width: ${MINIMAP_SIZE_PX}px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  z-index: 25;
  pointer-events: auto;
  font-family: system-ui, -apple-system, sans-serif;
}
.bm-minimap-canvas {
  width: ${MINIMAP_SIZE_PX}px;
  height: ${MINIMAP_SIZE_PX}px;
  border-radius: 50%;
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.52);
  cursor: pointer;
}
.bm-minimap-badge {
  background: rgba(15, 20, 28, 0.88);
  border: 1px solid rgba(245, 176, 65, 0.45);
  color: #f8e8c6;
  border-radius: 8px;
  padding: 3px 10px;
  font-size: 11px;
  line-height: 1.3;
  text-align: center;
  max-width: ${MINIMAP_SIZE_PX + 28}px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bm-minimap-badge strong {
  color: #facc15;
  font-weight: 600;
}
.bm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(9, 13, 19, 0.9);
  backdrop-filter: blur(8px);
  z-index: 850;
  display: none;
  grid-template-columns: 1fr 290px;
  grid-template-rows: 52px 1fr 40px;
  color: #f1f5f9;
  font-family: system-ui, -apple-system, sans-serif;
}
.bm-overlay.open {
  display: grid;
}
.bm-header {
  grid-column: 1 / 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  border-bottom: 1px solid rgba(245, 176, 65, 0.35);
  background: rgba(15, 20, 28, 0.96);
}
.bm-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #facc15;
  text-transform: uppercase;
}
.bm-actions {
  display: flex;
  gap: 8px;
}
.bm-btn {
  background: rgba(30, 41, 59, 0.95);
  border: 1px solid rgba(245, 176, 65, 0.45);
  color: #fef3c7;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.bm-btn:hover:not(:disabled) {
  background: rgba(245, 176, 65, 0.22);
}
.bm-btn.primary {
  background: #f59e0b;
  color: #111827;
  border-color: #f59e0b;
}
.bm-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.bm-canvas-host {
  position: relative;
  overflow: hidden;
}
.bm-full-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
}
.bm-full-canvas:active {
  cursor: grabbing;
}
.bm-sidebar {
  background: rgba(15, 20, 28, 0.96);
  border-left: 1px solid rgba(245, 176, 65, 0.3);
  padding: 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bm-sidebar h3 {
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #f5b041;
}
.bm-lm-item {
  width: 100%;
  text-align: left;
  background: rgba(30, 41, 59, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 6px;
  padding: 7px 9px;
  color: #f1f5f9;
  font-size: 12px;
  cursor: pointer;
}
.bm-lm-item:hover {
  border-color: #f5b041;
  background: rgba(245, 176, 65, 0.16);
}
.bm-footer {
  grid-column: 1 / 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  border-top: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(15, 20, 28, 0.96);
  font-size: 11px;
  color: #cbd5e1;
}
`;
  return style;
}

/**
 * Initialize rotating Canvas 2D minimap, full-screen interactive Mumbai map,
 * left-hand turn-restriction-aware router, waypoint pin, and teleport hooks.
 */
export function initMapSystem(options: MapSystemOptions = {}): MapSystemHandle {
  const container = options.container ?? document.body;
  const prefix = options.prefix ?? 'world';
  const baseUrl = options.baseUrl ?? '/map';

  let mapData: VectorMapData | null = options.mapData ?? null;
  let navData: NavGraphData | null = options.navData ?? null;
  let router: RoadRouter | null = navData ? new RoadRouter(navData, mapData?.areas ?? []) : null;
  let landmarks: LandmarkTeleportItem[] = mapData ? buildLandmarksList(mapData, router) : [];

  let playerX = 351.0;
  let playerZ = 3628.8;
  let headingRad = 0;
  let speedMps = 0;
  let fullMapOpen = false;
  let minimapVisible = true;
  let actionKeyMatcher: KeyActionMatcher | null = options.actionKeyMatcher ?? null;
  let trafficDots: readonly MinimapTrafficDot[] = [];

  let waypoint: { x: number; z: number; label: string | null } | null = null;
  let activeRoute: RouteResult | null = null;
  let navState: NavigationHudState = EMPTY_NAV_STATE;
  let lastRerouteCheckPosX = playerX;
  let lastRerouteCheckPosZ = playerZ;
  let lastBadgeKey = '';

  const view: FullMapViewState = {
    centerX: 0,
    centerZ: 0,
    zoomPxPerM: 0.14,
  };

  // Build DOM elements
  const styleEl = injectMapStyles();
  document.head.appendChild(styleEl);

  const minimapWrap = document.createElement('div');
  minimapWrap.className = 'bm-minimap-wrap';
  const minimapCanvas = document.createElement('canvas');
  minimapCanvas.className = 'bm-minimap-canvas';
  minimapCanvas.width = MINIMAP_SIZE_PX;
  minimapCanvas.height = MINIMAP_SIZE_PX;
  const minimapCtx = minimapCanvas.getContext('2d');
  const badgeEl = document.createElement('div');
  badgeEl.className = 'bm-minimap-badge';
  badgeEl.textContent = 'South Mumbai';
  minimapWrap.append(minimapCanvas, badgeEl);
  container.appendChild(minimapWrap);

  const overlay = document.createElement('div');
  overlay.className = 'bm-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'South Mumbai Map');

  const header = document.createElement('div');
  header.className = 'bm-header';
  const title = document.createElement('div');
  title.className = 'bm-title';
  title.textContent = 'South Mumbai Map · Left-Hand Nav';
  const actions = document.createElement('div');
  actions.className = 'bm-actions';

  const zoomOutBtn = document.createElement('button');
  zoomOutBtn.className = 'bm-btn';
  zoomOutBtn.textContent = '−';
  zoomOutBtn.title = 'Zoom out (-)';
  const zoomInBtn = document.createElement('button');
  zoomInBtn.className = 'bm-btn';
  zoomInBtn.textContent = '+';
  zoomInBtn.title = 'Zoom in (+)';
  const clearBtn = document.createElement('button');
  clearBtn.className = 'bm-btn';
  clearBtn.textContent = 'Clear (Del)';
  clearBtn.disabled = true;
  const travelBtn = document.createElement('button');
  travelBtn.className = 'bm-btn primary';
  travelBtn.textContent = 'Travel (T)';
  travelBtn.disabled = true;
  const taxiBtn = document.createElement('button');
  taxiBtn.className = 'bm-btn';
  taxiBtn.textContent = 'Taxi, Take Me There';
  taxiBtn.disabled = true;
  taxiBtn.style.display = options.onAutodriveRoute ? '' : 'none';
  const closeBtn = document.createElement('button');
  closeBtn.className = 'bm-btn';
  closeBtn.textContent = 'Close (M)';
  actions.append(zoomOutBtn, zoomInBtn, clearBtn, travelBtn, taxiBtn, closeBtn);
  header.append(title, actions);

  const canvasHost = document.createElement('div');
  canvasHost.className = 'bm-canvas-host';
  const fullCanvas = document.createElement('canvas');
  fullCanvas.className = 'bm-full-canvas';
  const fullCtx = fullCanvas.getContext('2d');
  canvasHost.appendChild(fullCanvas);

  const sidebar = document.createElement('aside');
  sidebar.className = 'bm-sidebar';
  const sideHeading = document.createElement('h3');
  sideHeading.textContent = 'Teleport to Landmark';
  sidebar.appendChild(sideHeading);

  const footer = document.createElement('div');
  footer.className = 'bm-footer';
  const coordsEl = document.createElement('span');
  coordsEl.textContent = 'Click map to set waypoint · Right-click or Delete to clear · Drag to pan';
  const routeInfoEl = document.createElement('span');
  routeInfoEl.textContent = 'No waypoint set';
  footer.append(coordsEl, routeInfoEl);

  overlay.append(header, canvasHost, sidebar, footer);
  container.appendChild(overlay);

  const rebuildLandmarkSidebar = (): void => {
    while (sidebar.children.length > 1) {
      sidebar.removeChild(sidebar.lastChild!);
    }
    for (const lm of landmarks) {
      const btn = document.createElement('button');
      btn.className = 'bm-lm-item';
      btn.textContent = lm.name;
      btn.addEventListener('click', () => {
        setWaypoint(lm.x, lm.z, lm.name);
        view.centerX = lm.x;
        view.centerZ = lm.z;
        if (options.onTeleport) {
          options.onTeleport({ x: lm.x, z: lm.z, headingRad: lm.headingRad, label: lm.name });
          closeFullMap();
        }
      });
      sidebar.appendChild(btn);
    }
  };

  const syncButtonsAndInfo = (): void => {
    const hasWp = waypoint !== null;
    clearBtn.disabled = !hasWp;
    travelBtn.disabled = !hasWp;
    taxiBtn.disabled = !activeRoute;
    if (activeRoute) {
      const km = (activeRoute.totalDistanceM / 1000).toFixed(2);
      const mins = Math.max(1, Math.round(activeRoute.etaSec / 60));
      routeInfoEl.textContent = `${activeRoute.label ?? 'Waypoint'}: ${km} km · ~${mins} min`;
    } else if (waypoint) {
      routeInfoEl.textContent = `${waypoint.label ?? 'Waypoint'} (no road route)`;
    } else {
      routeInfoEl.textContent = 'No waypoint set';
    }
  };

  const resizeFullCanvas = (): void => {
    const rect = canvasHost.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (fullCanvas.width !== w || fullCanvas.height !== h) {
      fullCanvas.width = w;
      fullCanvas.height = h;
    }
  };

  const drawFullIfOpen = (): void => {
    if (!fullMapOpen || !fullCtx || !mapData) {
      return;
    }
    resizeFullCanvas();
    renderFullMap(
      fullCtx,
      fullCanvas.width,
      fullCanvas.height,
      mapData,
      view,
      playerX,
      playerZ,
      headingRad,
      activeRoute,
      waypoint,
    );
  };

  const emitNavState = (): void => {
    navState = buildNavigationState(playerX, playerZ, speedMps, router, activeRoute);
    const badgeKey = `${navState.placeName}|${navState.roadName ?? ''}`;
    if (badgeKey !== lastBadgeKey) {
      lastBadgeKey = badgeKey;
      badgeEl.innerHTML = navState.roadName
        ? `<strong>${navState.placeName}</strong> · ${navState.roadName}`
        : `<strong>${navState.placeName}</strong>`;
    }
    options.onNavigationChange?.(navState);
  };

  const setWaypoint = (x: number, z: number, label: string | null = null): boolean => {
    waypoint = { x, z, label };
    activeRoute = router ? router.findRoute(playerX, playerZ, x, z, label) : null;
    lastRerouteCheckPosX = playerX;
    lastRerouteCheckPosZ = playerZ;
    syncButtonsAndInfo();
    emitNavState();
    drawFullIfOpen();
    return activeRoute !== null;
  };

  const clearWaypoint = (): void => {
    waypoint = null;
    activeRoute = null;
    syncButtonsAndInfo();
    emitNavState();
    drawFullIfOpen();
  };

  const travelToWaypoint = (): boolean => {
    if (!waypoint || !options.onTeleport) {
      return false;
    }
    const pose = buildTeleportPose(waypoint.x, waypoint.z, router, waypoint.label);
    options.onTeleport(pose);
    closeFullMap();
    return true;
  };

  const openFullMap = (): void => {
    if (fullMapOpen) {
      return;
    }
    fullMapOpen = true;
    view.centerX = playerX;
    view.centerZ = playerZ;
    overlay.classList.add('open');
    syncButtonsAndInfo();
    drawFullIfOpen();
    options.onFullMapToggle?.(true);
  };

  const closeFullMap = (): void => {
    if (!fullMapOpen) {
      return;
    }
    fullMapOpen = false;
    overlay.classList.remove('open');
    options.onFullMapToggle?.(false);
  };

  const toggleFullMap = (): boolean => {
    if (fullMapOpen) {
      closeFullMap();
    } else {
      openFullMap();
    }
    return fullMapOpen;
  };

  // Drag / wheel / click interactions on full-screen map
  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragCenterX = 0;
  let dragCenterZ = 0;

  const onPointerDown = (ev: PointerEvent): void => {
    if (ev.button !== 0) {
      return;
    }
    dragging = true;
    dragMoved = false;
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;
    dragCenterX = view.centerX;
    dragCenterZ = view.centerZ;
    fullCanvas.setPointerCapture(ev.pointerId);
  };

  const onPointerMove = (ev: PointerEvent): void => {
    const rect = fullCanvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    if (dragging) {
      const dx = ev.clientX - dragStartX;
      const dy = ev.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 4) {
        dragMoved = true;
      }
      view.centerX = dragCenterX - dx / view.zoomPxPerM;
      view.centerZ = dragCenterZ - dy / view.zoomPxPerM;
      drawFullIfOpen();
    }
    if (mapData) {
      const { wx, wz } = screenToFullMapWorld(sx, sy, view, fullCanvas.width, fullCanvas.height);
      const { lat, lon } = localToWgs84(wx, wz, mapData.origin);
      coordsEl.textContent = `Local (${wx.toFixed(0)}, ${wz.toFixed(0)}) m · ${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E`;
    }
  };

  const onPointerUp = (ev: PointerEvent): void => {
    if (!dragging) {
      return;
    }
    dragging = false;
    if (!dragMoved && mapData) {
      const rect = fullCanvas.getBoundingClientRect();
      const { wx, wz } = screenToFullMapWorld(
        ev.clientX - rect.left,
        ev.clientY - rect.top,
        view,
        fullCanvas.width,
        fullCanvas.height,
      );
      setWaypoint(wx, wz, 'Map Pin');
    }
  };

  const onContextMenu = (ev: MouseEvent): void => {
    ev.preventDefault();
    clearWaypoint();
  };

  const onWheel = (ev: WheelEvent): void => {
    ev.preventDefault();
    const factor = ev.deltaY < 0 ? 1.25 : 0.8;
    view.zoomPxPerM = Math.max(0.04, Math.min(2.2, view.zoomPxPerM * factor));
    drawFullIfOpen();
  };

  const matches = (action: string, code: string): boolean => {
    if (actionKeyMatcher) {
      return actionKeyMatcher(action, code);
    }
    return defaultMatchesAction(action, code);
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    const tag = (ev.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return;
    }
    if (matches('map', ev.code)) {
      ev.preventDefault();
      toggleFullMap();
      return;
    }
    if (fullMapOpen && ev.code === 'Escape') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      closeFullMap();
      return;
    }
    if (matches('travel', ev.code) && waypoint) {
      ev.preventDefault();
      travelToWaypoint();
      return;
    }
    if (matches('clearWaypoint', ev.code) && fullMapOpen && waypoint) {
      ev.preventDefault();
      clearWaypoint();
      return;
    }
    if (fullMapOpen && (ev.key === '+' || ev.key === '=')) {
      view.zoomPxPerM = Math.min(2.2, view.zoomPxPerM * 1.25);
      drawFullIfOpen();
    } else if (fullMapOpen && ev.key === '-') {
      view.zoomPxPerM = Math.max(0.04, view.zoomPxPerM * 0.8);
      drawFullIfOpen();
    }
  };

  minimapCanvas.addEventListener('click', toggleFullMap);
  zoomInBtn.addEventListener('click', () => {
    view.zoomPxPerM = Math.min(2.2, view.zoomPxPerM * 1.25);
    drawFullIfOpen();
  });
  zoomOutBtn.addEventListener('click', () => {
    view.zoomPxPerM = Math.max(0.04, view.zoomPxPerM * 0.8);
    drawFullIfOpen();
  });
  clearBtn.addEventListener('click', clearWaypoint);
  travelBtn.addEventListener('click', travelToWaypoint);
  taxiBtn.addEventListener('click', () => {
    if (activeRoute && options.onAutodriveRoute) {
      options.onAutodriveRoute(routeToAutodriveRoute(activeRoute, headingRad));
      closeFullMap();
    }
  });
  closeBtn.addEventListener('click', closeFullMap);
  fullCanvas.addEventListener('pointerdown', onPointerDown);
  fullCanvas.addEventListener('pointermove', onPointerMove);
  fullCanvas.addEventListener('pointerup', onPointerUp);
  fullCanvas.addEventListener('contextmenu', onContextMenu);
  fullCanvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown, { capture: true });
  window.addEventListener('resize', drawFullIfOpen);

  if (mapData) {
    rebuildLandmarkSidebar();
  }

  let disposed = false;
  const readyPromise: Promise<void> =
    mapData && navData
      ? Promise.resolve()
      : loadMapAssets(baseUrl, prefix)
          .then((loaded) => {
            if (disposed) {
              return;
            }
            mapData = loaded.mapData;
            navData = loaded.navData;
            router = new RoadRouter(navData, mapData.areas);
            landmarks = buildLandmarksList(mapData, router);
            rebuildLandmarkSidebar();
            emitNavState();
            drawFullIfOpen();
          })
          .catch(() => {
            // Keep UI gracefully degraded if map assets aren't present
          });

  const update = (
    playerPos: { readonly x: number; readonly z: number },
    newHeadingRad: number,
    newSpeedMps: number,
  ): void => {
    playerX = playerPos.x;
    playerZ = playerPos.z;
    headingRad = newHeadingRad;
    speedMps = newSpeedMps;

    // Auto re-route when player deviates > 35 m from active route
    if (activeRoute && waypoint && router) {
      const movedSinceCheck = Math.hypot(
        playerX - lastRerouteCheckPosX,
        playerZ - lastRerouteCheckPosZ,
      );
      if (movedSinceCheck >= 8.0) {
        lastRerouteCheckPosX = playerX;
        lastRerouteCheckPosZ = playerZ;
        const proj = projectOntoRoute(playerX, playerZ, activeRoute);
        if (proj.deviationM > OFF_ROUTE_THRESHOLD_M) {
          activeRoute = router.findRoute(playerX, playerZ, waypoint.x, waypoint.z, waypoint.label);
          syncButtonsAndInfo();
        }
      }
    }

    emitNavState();

    if (minimapVisible && minimapCtx) {
      renderMinimap(
        minimapCtx,
        MINIMAP_SIZE_PX,
        mapData,
        playerX,
        playerZ,
        headingRad,
        activeRoute,
        waypoint,
        trafficDots,
      );
    }
    if (fullMapOpen) {
      drawFullIfOpen();
    }
  };

  return {
    update,
    openFullMap,
    closeFullMap,
    toggleFullMap,
    isFullMapOpen: () => fullMapOpen,
    setMinimapVisible: (visible: boolean) => {
      minimapVisible = visible;
      minimapWrap.style.display = visible ? '' : 'none';
    },
    setWaypoint,
    clearWaypoint,
    travelToWaypoint,
    getNavigationState: () => navState,
    getLandmarks: () => landmarks,
    getActiveRoute: () => activeRoute,
    setTrafficDots: (dots: readonly MinimapTrafficDot[]) => {
      trafficDots = dots;
    },
    setActionKeyMatcher: (matcher: KeyActionMatcher | null) => {
      actionKeyMatcher = matcher;
    },
    getNavGraph: () => navData,
    getMapData: () => mapData,
    ready: () => readyPromise,
    dispose: () => {
      disposed = true;
      minimapCanvas.removeEventListener('click', toggleFullMap);
      fullCanvas.removeEventListener('pointerdown', onPointerDown);
      fullCanvas.removeEventListener('pointermove', onPointerMove);
      fullCanvas.removeEventListener('pointerup', onPointerUp);
      fullCanvas.removeEventListener('contextmenu', onContextMenu);
      fullCanvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('resize', drawFullIfOpen);
      minimapWrap.remove();
      overlay.remove();
      styleEl.remove();
    },
  };
}
