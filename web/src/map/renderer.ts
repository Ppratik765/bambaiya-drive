import type { MinimapTrafficDot } from '../core/worldInterfaces.ts';
import type { RouteResult, VectorMapData } from './types.ts';

export const MAP_PALETTE = {
  sea: '#123244',
  land: '#232830',
  building: '#2e3540',
  park: '#264435',
  beach: '#5c5240',
  rail: '#69727e',
  roadMinor: '#3e4652',
  roadTertiary: '#4f5866',
  roadSecondary: '#66707f',
  roadPrimary: '#8a7e67',
  roadTrunk: '#a89262',
  route: '#f5b041',
  routeOutline: '#2a1d06',
  waypoint: '#ef4444',
  player: '#facc15',
  playerStroke: '#14171c',
  landmark: '#facc15',
  place: '#cbd5e1',
  areaLabel: 'rgba(248, 232, 198, 0.72)',
  streetLabel: 'rgba(226, 232, 240, 0.78)',
  compassBg: '#11161d',
  compassN: '#f59e0b',
} as const;

export const MINIMAP_SIZE_PX = 188;
export const MINIMAP_ZOOM_PX_PER_M = 0.55;

export interface FullMapViewState {
  centerX: number;
  centerZ: number;
  zoomPxPerM: number;
}

export interface LabelBox {
  readonly id: string;
  readonly text: string;
  /** Top-left screen X in CSS pixels. */
  readonly x: number;
  /** Top-left screen Y in CSS pixels. */
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Higher priority wins when two labels overlap. */
  readonly priority: number;
}

export function estimateLabelWidthPx(text: string, fontSizePx: number): number {
  return Math.max(fontSizePx, text.length * fontSizePx * 0.62);
}

/**
 * Greedy 2D AABB label collision culling sorted by descending priority (input order on ties).
 * Rejects any label whose padded bounding box overlaps an already accepted label.
 */
export function cullOverlappingLabels<T extends LabelBox>(
  candidates: readonly T[],
  paddingPx = 4,
): T[] {
  const indexed = candidates.map((box, index) => ({ box, index }));
  indexed.sort((a, b) => {
    if (b.box.priority !== a.box.priority) {
      return b.box.priority - a.box.priority;
    }
    return a.index - b.index;
  });

  const accepted: T[] = [];
  for (let i = 0; i < indexed.length; i += 1) {
    const cur = indexed[i]!.box;
    const ax0 = cur.x - paddingPx;
    const ay0 = cur.y - paddingPx;
    const ax1 = cur.x + cur.width + paddingPx;
    const ay1 = cur.y + cur.height + paddingPx;

    let overlaps = false;
    for (let j = 0; j < accepted.length; j += 1) {
      const other = accepted[j]!;
      if (
        ax0 < other.x + other.width + paddingPx &&
        ax1 > other.x - paddingPx &&
        ay0 < other.y + other.height + paddingPx &&
        ay1 > other.y - paddingPx
      ) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      accepted.push(cur);
    }
  }
  return accepted;
}

function measureLabelWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSizePx: number,
): number {
  if (typeof ctx.measureText === 'function') {
    const measured = ctx.measureText(text).width;
    if (Number.isFinite(measured) && measured > 0) {
      return measured;
    }
  }
  return estimateLabelWidthPx(text, fontSizePx);
}

/**
 * Pure projection helper for heading-up minimap:
 * Forward vector at heading `h` is `(sin(h), cos(h))` in `(x east, z south)`.
 * Screen `+sx` = RIGHT, screen `-sy` = UP (forward).
 */
export function worldToMinimapScreen(
  wx: number,
  wz: number,
  px: number,
  pz: number,
  headingRad: number,
  scalePxPerM: number,
  halfSizePx: number,
): { readonly sx: number; readonly sy: number } {
  const dx = wx - px;
  const dz = wz - pz;
  const sinH = Math.sin(headingRad);
  const cosH = Math.cos(headingRad);
  const forwardDist = dx * sinH + dz * cosH;
  const rightDist = -dx * cosH + dz * sinH;
  return {
    sx: halfSizePx + rightDist * scalePxPerM,
    sy: halfSizePx - forwardDist * scalePxPerM,
  };
}

/**
 * Compass North rim unit vector on heading-up minimap (`N` is world `(0, -1)`).
 */
export function minimapNorthUnitVector(headingRad: number): {
  readonly nx: number;
  readonly ny: number;
} {
  return {
    nx: -Math.sin(headingRad),
    ny: Math.cos(headingRad),
  };
}

export function screenToFullMapWorld(
  sx: number,
  sy: number,
  view: FullMapViewState,
  canvasWidth: number,
  canvasHeight: number,
): { readonly wx: number; readonly wz: number } {
  return {
    wx: view.centerX + (sx - canvasWidth * 0.5) / view.zoomPxPerM,
    wz: view.centerZ + (sy - canvasHeight * 0.5) / view.zoomPxPerM,
  };
}

function traceFlatRing(
  ctx: CanvasRenderingContext2D,
  flat: readonly number[],
  close: boolean,
): void {
  if (flat.length < 4) {
    return;
  }
  ctx.moveTo(flat[0]!, flat[1]!);
  for (let i = 2; i < flat.length; i += 2) {
    ctx.lineTo(flat[i]!, flat[i + 1]!);
  }
  if (close) {
    ctx.closePath();
  }
}

function drawRoadBatch(
  ctx: CanvasRenderingContext2D,
  mapData: VectorMapData,
  classes: ReadonlySet<string>,
  strokeStyle: string,
  lineWidthWorld: number,
): void {
  ctx.beginPath();
  let count = 0;
  for (let i = 0; i < mapData.roads.length; i += 1) {
    const r = mapData.roads[i]!;
    if (!classes.has(r.c)) {
      continue;
    }
    traceFlatRing(ctx, r.p, false);
    count += 1;
  }
  if (count > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidthWorld;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

const MINOR_CLASSES = new Set(['residential', 'living_street', 'unclassified', 'pedestrian']);
const TERTIARY_CLASSES = new Set(['tertiary', 'tertiary_link']);
const SECONDARY_CLASSES = new Set(['secondary', 'secondary_link']);
const PRIMARY_CLASSES = new Set(['primary', 'primary_link']);
const TRUNK_CLASSES = new Set(['trunk', 'trunk_link', 'motorway', 'motorway_link']);

function drawMapLayersWorldSpace(
  ctx: CanvasRenderingContext2D,
  mapData: VectorMapData,
  zoomPxPerM: number,
  detailed: boolean,
): void {
  // 1. Water polygons
  if (mapData.water.length > 0) {
    ctx.beginPath();
    for (let i = 0; i < mapData.water.length; i += 1) {
      const w = mapData.water[i]!;
      traceFlatRing(ctx, w.p, true);
      if (w.h) {
        for (let h = 0; h < w.h.length; h += 1) {
          traceFlatRing(ctx, w.h[h]!, true);
        }
      }
    }
    ctx.fillStyle = MAP_PALETTE.sea;
    ctx.fill('evenodd');
  }

  // 2. Parks & beaches
  if (mapData.parks.length > 0) {
    ctx.beginPath();
    for (let i = 0; i < mapData.parks.length; i += 1) {
      const p = mapData.parks[i]!;
      if (p.t === 'beach' || p.t === 'wetland') {
        continue;
      }
      traceFlatRing(ctx, p.p, true);
    }
    ctx.fillStyle = MAP_PALETTE.park;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < mapData.parks.length; i += 1) {
      const p = mapData.parks[i]!;
      if (p.t !== 'beach' && p.t !== 'wetland') {
        continue;
      }
      traceFlatRing(ctx, p.p, true);
    }
    ctx.fillStyle = MAP_PALETTE.beach;
    ctx.fill();
  }

  // 3. Simplified buildings (for block context)
  if ((detailed || zoomPxPerM >= 0.25) && mapData.buildings.length > 0) {
    ctx.beginPath();
    for (let i = 0; i < mapData.buildings.length; i += 1) {
      traceFlatRing(ctx, mapData.buildings[i]!, true);
    }
    ctx.fillStyle = MAP_PALETTE.building;
    ctx.fill();
  }

  // 4. Railways
  if (mapData.rail.length > 0) {
    ctx.beginPath();
    for (let i = 0; i < mapData.rail.length; i += 1) {
      traceFlatRing(ctx, mapData.rail[i]!.p, false);
    }
    ctx.strokeStyle = MAP_PALETTE.rail;
    ctx.lineWidth = Math.max(1.0 / zoomPxPerM, 1.5);
    ctx.setLineDash([6 / zoomPxPerM, 4 / zoomPxPerM]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 5. Roads by hierarchy
  const inv = 1 / zoomPxPerM;
  if (zoomPxPerM >= 0.14) {
    drawRoadBatch(ctx, mapData, MINOR_CLASSES, MAP_PALETTE.roadMinor, Math.max(1.2 * inv, 2.2));
  }
  drawRoadBatch(ctx, mapData, TERTIARY_CLASSES, MAP_PALETTE.roadTertiary, Math.max(1.7 * inv, 4.0));
  drawRoadBatch(
    ctx,
    mapData,
    SECONDARY_CLASSES,
    MAP_PALETTE.roadSecondary,
    Math.max(2.3 * inv, 6.0),
  );
  drawRoadBatch(ctx, mapData, PRIMARY_CLASSES, MAP_PALETTE.roadPrimary, Math.max(3.0 * inv, 8.5));
  drawRoadBatch(ctx, mapData, TRUNK_CLASSES, MAP_PALETTE.roadTrunk, Math.max(3.6 * inv, 11.0));
}

function drawRouteWorldSpace(
  ctx: CanvasRenderingContext2D,
  route: RouteResult | null,
  zoomPxPerM: number,
): void {
  if (!route || route.polyline.length < 4) {
    return;
  }
  const inv = 1 / zoomPxPerM;
  ctx.beginPath();
  traceFlatRing(ctx, route.polyline, false);
  ctx.strokeStyle = MAP_PALETTE.routeOutline;
  ctx.lineWidth = Math.max(6.5 * inv, 9.0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  traceFlatRing(ctx, route.polyline, false);
  ctx.strokeStyle = MAP_PALETTE.route;
  ctx.lineWidth = Math.max(3.8 * inv, 5.0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function renderMinimap(
  ctx: CanvasRenderingContext2D,
  sizePx: number,
  mapData: VectorMapData | null,
  playerX: number,
  playerZ: number,
  headingRad: number,
  route: RouteResult | null,
  waypoint: { readonly x: number; readonly z: number } | null,
  trafficDots: readonly MinimapTrafficDot[],
): void {
  const half = sizePx * 0.5;
  const radius = half - 4;
  ctx.clearRect(0, 0, sizePx, sizePx);

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, radius, 0, Math.PI * 2);
  ctx.clip();

  // Background fill (land base outside sea polygons)
  ctx.fillStyle = MAP_PALETTE.land;
  ctx.fillRect(0, 0, sizePx, sizePx);

  if (mapData) {
    ctx.save();
    // Apply heading-up transform:
    // rotate world so forward (sinH, cosH) aligns with screen (0, -1).
    // Matrix: sx = half + scale*(-cosH*dx + sinH*dz)
    //         sy = half + scale*(-sinH*dx - cosH*dz)
    const s = MINIMAP_ZOOM_PX_PER_M;
    const sinH = Math.sin(headingRad);
    const cosH = Math.cos(headingRad);
    ctx.setTransform(
      -cosH * s,
      -sinH * s,
      sinH * s,
      -cosH * s,
      half + s * (cosH * playerX - sinH * playerZ),
      half + s * (sinH * playerX + cosH * playerZ),
    );
    drawMapLayersWorldSpace(ctx, mapData, s, true);
    drawRouteWorldSpace(ctx, route, s);

    // Phase C traffic dots
    if (trafficDots.length > 0) {
      const dotR = 3.0 / s;
      for (let i = 0; i < trafficDots.length; i += 1) {
        const d = trafficDots[i]!;
        ctx.fillStyle = d.kind === 'taxi' ? '#facc15' : d.kind === 'bus' ? '#ef4444' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(d.x, d.z, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Waypoint marker
    if (waypoint) {
      ctx.fillStyle = MAP_PALETTE.waypoint;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 / s;
      ctx.beginPath();
      ctx.arc(waypoint.x, waypoint.z, 6.0 / s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Player directional arrow (always points UP at center)
  ctx.save();
  ctx.translate(half, half);
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 3.5);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fillStyle = MAP_PALETTE.player;
  ctx.strokeStyle = MAP_PALETTE.playerStroke;
  ctx.lineWidth = 1.8;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Art Deco outer ring
  ctx.beginPath();
  ctx.arc(half, half, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245, 176, 65, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Rotating North 'N' rim badge
  const nVec = minimapNorthUnitVector(headingRad);
  const bx = half + nVec.nx * (radius - 2);
  const by = half + nVec.ny * (radius - 2);
  ctx.beginPath();
  ctx.arc(bx, by, 9, 0, Math.PI * 2);
  ctx.fillStyle = MAP_PALETTE.compassBg;
  ctx.fill();
  ctx.strokeStyle = MAP_PALETTE.compassN;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = MAP_PALETTE.compassN;
  ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', bx, by + 0.5);
}

export function renderFullMap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mapData: VectorMapData,
  view: FullMapViewState,
  playerX: number,
  playerZ: number,
  headingRad: number,
  route: RouteResult | null,
  waypoint: { readonly x: number; readonly z: number; readonly label: string | null } | null,
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = MAP_PALETTE.sea;
  ctx.fillRect(0, 0, width, height);

  // Subtle land frame under South Mumbai bounds so coastal bays contrast cleanly
  ctx.save();
  ctx.setTransform(
    view.zoomPxPerM,
    0,
    0,
    view.zoomPxPerM,
    width * 0.5 - view.centerX * view.zoomPxPerM,
    height * 0.5 - view.centerZ * view.zoomPxPerM,
  );
  // Subtle land tint where there is no water (draw area bounds faintly)
  ctx.fillStyle = MAP_PALETTE.land;
  const b = mapData.bounds;
  ctx.fillRect(b.min_x - 350, b.min_z - 350, b.max_x - b.min_x + 700, b.max_z - b.min_z + 700);
  drawMapLayersWorldSpace(ctx, mapData, view.zoomPxPerM, true);
  drawRouteWorldSpace(ctx, route, view.zoomPxPerM);
  ctx.restore();

  const toScreen = (wx: number, wz: number): [number, number] => [
    width * 0.5 + (wx - view.centerX) * view.zoomPxPerM,
    height * 0.5 + (wz - view.centerZ) * view.zoomPxPerM,
  ];

  // Build collision-culled label list across landmarks, neighbourhood areas, and arterial streets.
  interface DrawableLabel extends LabelBox {
    readonly kind: 'landmark' | 'area' | 'street';
    readonly anchorX: number;
    readonly anchorY: number;
  }

  const labelCandidates: DrawableLabel[] = [];

  // Landmarks (highest priority; pins always render, text is collision-culled).
  const landmarkFont = '600 11px system-ui, -apple-system, sans-serif';
  ctx.font = landmarkFont;
  const visibleLandmarks: Array<{
    readonly name: string;
    readonly sx: number;
    readonly sy: number;
  }> = [];
  for (let i = 0; i < mapData.landmarks.length; i += 1) {
    const lm = mapData.landmarks[i]!;
    const [sx, sy] = toScreen(lm.x, lm.z);
    if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) {
      continue;
    }
    visibleLandmarks.push({ name: lm.name, sx, sy });
    const w = measureLabelWidth(ctx, lm.name, 11);
    labelCandidates.push({
      id: `lm:${lm.id}`,
      text: lm.name,
      kind: 'landmark',
      anchorX: sx + 8,
      anchorY: sy,
      x: sx + 8,
      y: sy - 7,
      width: w,
      height: 14,
      priority: 100,
    });
  }

  // Area neighbourhood labels (medium priority).
  const areaFont = '600 12px system-ui, -apple-system, sans-serif';
  ctx.font = areaFont;
  for (let i = 0; i < mapData.areas.length; i += 1) {
    const a = mapData.areas[i]!;
    const [sx, sy] = toScreen(a.x, a.z);
    if (sx < -60 || sx > width + 60 || sy < -20 || sy > height + 20) {
      continue;
    }
    const text = a.name.toUpperCase();
    const w = measureLabelWidth(ctx, text, 12);
    labelCandidates.push({
      id: `area:${a.id}`,
      text,
      kind: 'area',
      anchorX: sx,
      anchorY: sy,
      x: sx - w * 0.5,
      y: sy - 7,
      width: w,
      height: 14,
      priority: 60,
    });
  }

  // Named arterial street labels when zoomed in (lowest priority).
  const streetFont = '500 10px system-ui, -apple-system, sans-serif';
  if (view.zoomPxPerM >= 0.35) {
    ctx.font = streetFont;
    const seen = new Set<string>();
    for (let i = 0; i < mapData.roads.length; i += 1) {
      const r = mapData.roads[i]!;
      if (
        !r.n ||
        seen.has(r.n) ||
        (!PRIMARY_CLASSES.has(r.c) && !TRUNK_CLASSES.has(r.c) && !SECONDARY_CLASSES.has(r.c))
      ) {
        continue;
      }
      const midIdx = ((r.p.length >> 1) >> 1) * 2;
      const mx = r.p[midIdx]!;
      const mz = r.p[midIdx + 1]!;
      const [sx, sy] = toScreen(mx, mz);
      if (sx < 10 || sx > width - 10 || sy < 10 || sy > height - 10) {
        continue;
      }
      seen.add(r.n);
      const w = measureLabelWidth(ctx, r.n, 10);
      labelCandidates.push({
        id: `street:${r.n}`,
        text: r.n,
        kind: 'street',
        anchorX: sx,
        anchorY: sy,
        x: sx - w * 0.5,
        y: sy - 6,
        width: w,
        height: 12,
        priority: 30,
      });
    }
  }

  // Draw landmark dots first so pins stay legible even when zoomed out.
  for (let i = 0; i < visibleLandmarks.length; i += 1) {
    const lm = visibleLandmarks[i]!;
    ctx.beginPath();
    ctx.arc(lm.sx, lm.sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = MAP_PALETTE.landmark;
    ctx.fill();
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const labelPadding = view.zoomPxPerM < 0.2 ? 6 : 4;
  const acceptedLabels = cullOverlappingLabels(labelCandidates, labelPadding);

  ctx.textBaseline = 'middle';
  for (let i = 0; i < acceptedLabels.length; i += 1) {
    const lbl = acceptedLabels[i]!;
    if (lbl.kind === 'area') {
      ctx.font = areaFont;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
      ctx.fillText(lbl.text, lbl.anchorX + 1, lbl.anchorY + 1);
      ctx.fillStyle = MAP_PALETTE.areaLabel;
      ctx.fillText(lbl.text, lbl.anchorX, lbl.anchorY);
    } else if (lbl.kind === 'street') {
      ctx.font = streetFont;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(12, 16, 22, 0.85)';
      ctx.fillText(lbl.text, lbl.anchorX + 1, lbl.anchorY + 1);
      ctx.fillStyle = MAP_PALETTE.streetLabel;
      ctx.fillText(lbl.text, lbl.anchorX, lbl.anchorY);
    } else {
      ctx.font = landmarkFont;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(12, 16, 22, 0.88)';
      ctx.fillText(lbl.text, lbl.anchorX + 1, lbl.anchorY + 1);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(lbl.text, lbl.anchorX, lbl.anchorY);
    }
  }

  // Waypoint pin
  if (waypoint) {
    const [wx, wy] = toScreen(waypoint.x, waypoint.z);
    ctx.beginPath();
    ctx.arc(wx, wy, 7, 0, Math.PI * 2);
    ctx.fillStyle = MAP_PALETTE.waypoint;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (waypoint.label) {
      ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(waypoint.label, wx + 10, wy);
    }
  }

  // Player directional arrow
  const [psx, psy] = toScreen(playerX, playerZ);
  ctx.save();
  ctx.translate(psx, psy);
  // World forward is (sin(h), cos(h)); in north-up full map, angle from screen-up (0,-1) is PI - h
  ctx.rotate(Math.PI - headingRad);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fillStyle = MAP_PALETTE.player;
  ctx.strokeStyle = MAP_PALETTE.playerStroke;
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
