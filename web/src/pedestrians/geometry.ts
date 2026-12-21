import type { MapAreaFeature, NavGraphData, NavSignalTuple } from '../map/types.ts';

export interface FlatPolygonBounds {
  readonly flatXZ: readonly number[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Ray-casting point-in-polygon check over flat interleaved [x0, z0, x1, z1, ...].
 */
export function pointInFlatPolygon(x: number, z: number, flatXZ: readonly number[]): boolean {
  const n = Math.floor(flatXZ.length / 2);
  if (n < 3) return false;
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = flatXZ[i * 2]!;
    const zi = flatXZ[i * 2 + 1]!;
    const xj = flatXZ[j * 2]!;
    const zj = flatXZ[j * 2 + 1]!;
    const intersects = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Spatial hash grid over simplified building polygons for fast O(1) containment queries.
 */
export class BuildingSpatialIndex {
  private readonly cellSize: number;
  private readonly cells = new Map<string, FlatPolygonBounds[]>();
  readonly count: number;

  constructor(buildings: readonly (readonly number[])[], cellSize = 64) {
    this.cellSize = cellSize;
    this.count = buildings.length;
    for (const flatXZ of buildings) {
      if (flatXZ.length < 6) continue;
      let minX = Number.POSITIVE_INFINITY;
      let maxX = Number.NEGATIVE_INFINITY;
      let minZ = Number.POSITIVE_INFINITY;
      let maxZ = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < flatXZ.length - 1; i += 2) {
        const px = flatXZ[i]!;
        const pz = flatXZ[i + 1]!;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      const entry: FlatPolygonBounds = { flatXZ, minX, maxX, minZ, maxZ };
      const cMinX = Math.floor(minX / cellSize);
      const cMaxX = Math.floor(maxX / cellSize);
      const cMinZ = Math.floor(minZ / cellSize);
      const cMaxZ = Math.floor(maxZ / cellSize);
      for (let cx = cMinX; cx <= cMaxX; cx += 1) {
        for (let cz = cMinZ; cz <= cMaxZ; cz += 1) {
          const key = `${cx},${cz}`;
          let list = this.cells.get(key);
          if (!list) {
            list = [];
            this.cells.set(key, list);
          }
          list.push(entry);
        }
      }
    }
  }

  contains(x: number, z: number): boolean {
    if (this.count === 0) return false;
    const key = `${Math.floor(x / this.cellSize)},${Math.floor(z / this.cellSize)}`;
    const list = this.cells.get(key);
    if (!list) return false;
    for (let i = 0; i < list.length; i += 1) {
      const b = list[i]!;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      if (pointInFlatPolygon(x, z, b.flatXZ)) return true;
    }
    return false;
  }
}

export interface WalkSegment {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  readonly nx: number;
  readonly nz: number;
  readonly lengthM: number;
  readonly isCrossing: boolean;
  readonly signalIndex: number;
  readonly weight: number;
}

const HIGH_DENSITY_NAMES = /csmt|fort|colaba|churchgate|flora/i;
const PROMENADE_NAMES = /marine drive|chowpatty|worli/i;

/**
 * Compute neighbourhood density multiplier (higher around CSMT/Fort/Colaba Causeway,
 * pleasant evening promenade lift along Marine Drive between 17:30 and 19:30).
 */
export function neighbourhoodDensityWeight(
  x: number,
  z: number,
  todHour: number,
  areas: readonly MapAreaFeature[],
): number {
  let base = 1.0;
  let bestDistSq = Number.POSITIVE_INFINITY;
  let nearestName = '';

  for (let i = 0; i < areas.length; i += 1) {
    const a = areas[i]!;
    const dx = x - a.x;
    const dz = z - a.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      nearestName = a.name;
    }
  }

  if (HIGH_DENSITY_NAMES.test(nearestName)) {
    base = 1.9;
  } else if (PROMENADE_NAMES.test(nearestName)) {
    const isSunsetWindow = todHour >= 17.5 && todHour <= 19.5;
    base = isSunsetWindow ? 1.55 : 0.75;
  }

  return base;
}

/**
 * Return true if pedestrians can safely cross a signalized crossing at simTimeSec.
 */
export function isPedestrianCrossingAllowed(
  signal: NavSignalTuple | undefined,
  simTimeSec: number,
): boolean {
  if (!signal) return true;
  const [, , , cycleS, greenS, amberS, phaseOffsetS] = signal;
  const safeCycle = Math.max(10, cycleS || 60);
  const t = (((simTimeSec + (phaseOffsetS || 0)) % safeCycle) + safeCycle) % safeCycle;
  // Pedestrians cross perpendicular when vehicle phase is red (past green + amber)
  return t >= greenS + amberS;
}

/**
 * Build collision-free sidewalk and marked-crossing walk segments from NavGraphData.
 * Rejects any segment whose endpoints or midpoint fall inside a building footprint.
 */
export function extractWalkSegments(
  nav: NavGraphData,
  buildingIndex: BuildingSpatialIndex | null,
  areas: readonly MapAreaFeature[] = [],
  todHour = 10.5,
): WalkSegment[] {
  const segments: WalkSegment[] = [];
  const signalByNode = new Map<number, number>();
  for (let i = 0; i < nav.signals.length; i += 1) {
    signalByNode.set(nav.signals[i]![0], i);
  }

  // Sidewalk offset polylines along edges
  const stride = Math.max(1, Math.floor(nav.edges.length / 4000));
  for (let i = 0; i < nav.edges.length; i += stride) {
    const edge = nav.edges[i]!;
    const fromIdx = edge[0];
    const toIdx = edge[1];
    const widthM = edge[9] || 7;
    const xA = nav.nodes[fromIdx * 2];
    const zA = nav.nodes[fromIdx * 2 + 1];
    const xB = nav.nodes[toIdx * 2];
    const zB = nav.nodes[toIdx * 2 + 1];
    if (xA === undefined || zA === undefined || xB === undefined || zB === undefined) continue;

    const dx = xB - xA;
    const dz = zB - zA;
    const len = Math.hypot(dx, dz);
    if (len < 6) continue;

    // Left-hand kerb normal for vector (dx, dz) in XZ where +X east, +Z south: (dz, -dx)
    const nx = dz / len;
    const nz = -dx / len;
    const offset = Math.min(8, widthM * 0.5 + 1.35);

    const trySide = (sign: number): WalkSegment | null => {
      const sx0 = xA + nx * offset * sign;
      const sz0 = zA + nz * offset * sign;
      const sx1 = xB + nx * offset * sign;
      const sz1 = zB + nz * offset * sign;
      if (buildingIndex) {
        const mx = (sx0 + sx1) * 0.5;
        const mz = (sz0 + sz1) * 0.5;
        if (
          buildingIndex.contains(sx0, sz0) ||
          buildingIndex.contains(sx1, sz1) ||
          buildingIndex.contains(mx, mz)
        ) {
          return null;
        }
      }
      const weight = neighbourhoodDensityWeight(
        (sx0 + sx1) * 0.5,
        (sz0 + sz1) * 0.5,
        todHour,
        areas,
      );
      return {
        x0: sx0,
        z0: sz0,
        x1: sx1,
        z1: sz1,
        nx: nx * sign,
        nz: nz * sign,
        lengthM: len,
        isCrossing: false,
        signalIndex: -1,
        weight,
      };
    };

    const leftSeg = trySide(1);
    if (leftSeg) {
      segments.push(leftSeg);
    } else {
      const rightSeg = trySide(-1);
      if (rightSeg) segments.push(rightSeg);
    }
  }

  // Marked pedestrian crossings from NavGraphData.crossings (175 in full slice)
  for (let i = 0; i < nav.crossings.length; i += 1) {
    const [cx, cz, edgeIdx, , widthM] = nav.crossings[i]!;
    const edge = nav.edges[edgeIdx];
    let nx = 1;
    let nz = 0;
    let signalIndex = -1;
    let halfSpan = Math.max(3.5, (widthM || 7) * 0.65);

    if (edge) {
      const xA = nav.nodes[edge[0] * 2] ?? cx;
      const zA = nav.nodes[edge[0] * 2 + 1] ?? cz;
      const xB = nav.nodes[edge[1] * 2] ?? cx + 1;
      const zB = nav.nodes[edge[1] * 2 + 1] ?? cz;
      const len = Math.hypot(xB - xA, zB - zA);
      if (len > 0.5) {
        nx = (zB - zA) / len;
        nz = -(xB - xA) / len;
      }
      halfSpan = Math.max(3.5, (edge[9] || 7) * 0.5 + 0.9);
      const sA = signalByNode.get(edge[0]);
      const sB = signalByNode.get(edge[1]);
      signalIndex = sA !== undefined ? sA : sB !== undefined ? sB : -1;
    }

    const sx0 = cx - nx * halfSpan;
    const sz0 = cz - nz * halfSpan;
    const sx1 = cx + nx * halfSpan;
    const sz1 = cz + nz * halfSpan;
    if (buildingIndex && (buildingIndex.contains(sx0, sz0) || buildingIndex.contains(sx1, sz1))) {
      continue;
    }
    segments.push({
      x0: sx0,
      z0: sz0,
      x1: sx1,
      z1: sz1,
      nx,
      nz,
      lengthM: halfSpan * 2,
      isCrossing: true,
      signalIndex,
      weight: 1.35,
    });
  }

  return segments;
}
