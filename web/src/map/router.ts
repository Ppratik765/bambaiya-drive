import type {
  AutodriveRoute,
  LandmarkTeleportItem,
  NavigationHudState,
  TeleportPose,
  TurnInstruction,
} from '../core/worldInterfaces.ts';
import type {
  MapAreaFeature,
  NavEdgeTuple,
  NavGraphData,
  RouteResult,
  RouteStep,
  SnapResult,
  VectorMapData,
} from './types.ts';

export const OFF_ROUTE_THRESHOLD_M = 35.0;

const HIGHWAY_COST_MULT: Readonly<Record<string, number>> = {
  motorway: 0.9,
  trunk: 0.95,
  primary: 1.0,
  primary_link: 1.05,
  secondary: 1.08,
  secondary_link: 1.12,
  tertiary: 1.22,
  tertiary_link: 1.28,
  unclassified: 1.45,
  residential: 1.7,
  living_street: 2.1,
  service: 3.0,
  track: 4.5,
};

const PEDESTRIAN_ONLY = new Set(['footway', 'pedestrian', 'cycleway', 'path', 'steps']);

function headingFromDir(dx: number, dz: number): number {
  return Math.atan2(dx, dz);
}

function classifyTurn(inDx: number, inDz: number, outDx: number, outDz: number): TurnInstruction {
  const len0 = Math.hypot(inDx, inDz);
  const len1 = Math.hypot(outDx, outDz);
  if (len0 < 1e-4 || len1 < 1e-4) {
    return 'straight';
  }
  const ux0 = inDx / len0;
  const uz0 = inDz / len0;
  const ux1 = outDx / len1;
  const uz1 = outDz / len1;
  const dot = ux0 * ux1 + uz0 * uz1;
  if (dot < -0.78) {
    return 'uturn';
  }
  if (dot > 0.82) {
    return 'straight';
  }
  // Right vector in (x east, z south) when looking along (ux0, uz0): (-uz0, ux0)
  const rightProj = -ux1 * uz0 + uz1 * ux0;
  return rightProj >= 0 ? 'right' : 'left';
}

function pointInFlatPolygon(x: number, z: number, flat: readonly number[]): boolean {
  const n = flat.length >> 1;
  if (n < 3) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i, i += 1) {
    const xi = flat[i * 2] ?? 0;
    const zi = flat[i * 2 + 1] ?? 0;
    const xj = flat[j * 2] ?? 0;
    const zj = flat[j * 2 + 1] ?? 0;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) {
      inside = !inside;
    }
  }
  return inside;
}

class MinHeap {
  private readonly items: { state: number; f: number }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(state: number, f: number): void {
    this.items.push({ state, f });
    let i = this.items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.items[p]!.f <= this.items[i]!.f) {
        break;
      }
      const tmp = this.items[p]!;
      this.items[p] = this.items[i]!;
      this.items[i] = tmp;
      i = p;
    }
  }

  pop(): { state: number; f: number } | undefined {
    const n = this.items.length;
    if (n === 0) {
      return undefined;
    }
    const top = this.items[0]!;
    const last = this.items.pop()!;
    if (n > 1) {
      this.items[0] = last;
      let i = 0;
      const len = this.items.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < len && this.items[l]!.f < this.items[smallest]!.f) {
          smallest = l;
        }
        if (r < len && this.items[r]!.f < this.items[smallest]!.f) {
          smallest = r;
        }
        if (smallest === i) {
          break;
        }
        const tmp = this.items[i]!;
        this.items[i] = this.items[smallest]!;
        this.items[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  }
}

export interface RoadRouterOptions {
  readonly trafficSide?: 'left' | 'right';
}

/**
 * Compact left-hand A* road router respecting `lane_index`, `oneway`, `no_*`,
 * and `only_*` turn restrictions over `NavGraphData`.
 */
export class RoadRouter {
  readonly nav: NavGraphData;
  readonly areas: readonly MapAreaFeature[];
  private readonly outgoing: number[][];
  private readonly forbidTurn = new Set<string>();
  private readonly onlyTurn = new Map<string, Set<number>>();
  private readonly edgePointsCache: Float32Array[];

  constructor(nav: NavGraphData, areas: readonly MapAreaFeature[] = [], _opts?: RoadRouterOptions) {
    this.nav = nav;
    this.areas = areas;

    const nodeCount = nav.nodes.length >> 1;
    this.outgoing = Array.from({ length: nodeCount }, () => []);
    this.edgePointsCache = new Array<Float32Array>(nav.edges.length);

    for (let eIdx = 0; eIdx < nav.edges.length; eIdx += 1) {
      const e = nav.edges[eIdx]!;
      const fromIdx = e[0];
      const toIdx = e[1];
      const hw = nav.highways[e[2]] ?? 'residential';
      const isTunnel = e[8] === 1;
      const mid = e[13];
      const fx = nav.nodes[fromIdx * 2] ?? 0;
      const fz = nav.nodes[fromIdx * 2 + 1] ?? 0;
      const tx = nav.nodes[toIdx * 2] ?? 0;
      const tz = nav.nodes[toIdx * 2 + 1] ?? 0;

      const midLen = mid ? mid.length : 0;
      const pts = new Float32Array(4 + midLen);
      pts[0] = fx;
      pts[1] = fz;
      if (mid && midLen > 0) {
        for (let k = 0; k < midLen; k += 1) {
          pts[2 + k] = mid[k]!;
        }
      }
      pts[2 + midLen] = tx;
      pts[3 + midLen] = tz;
      this.edgePointsCache[eIdx] = pts;

      if (!isTunnel && !PEDESTRIAN_ONLY.has(hw) && this.outgoing[fromIdx]) {
        this.outgoing[fromIdx].push(eIdx);
      }
    }

    for (let i = 0; i < nav.turn_restrictions.length; i += 1) {
      const [fromE, viaN, toE, kind] = nav.turn_restrictions[i]!;
      if (kind.startsWith('no_')) {
        this.forbidTurn.add(`${fromE}:${viaN}:${toE}`);
      } else if (kind.startsWith('only_')) {
        const key = `${fromE}:${viaN}`;
        let set = this.onlyTurn.get(key);
        if (!set) {
          set = new Set<number>();
          this.onlyTurn.set(key, set);
        }
        set.add(toE);
      }
    }
  }

  getEdgeRoadName(edgeIndex: number): string | null {
    const e = this.nav.edges[edgeIndex];
    if (!e) {
      return null;
    }
    const nameIdx = e[11];
    if (nameIdx < 0) {
      return null;
    }
    const name = this.nav.names[nameIdx];
    return name && name.length > 0 ? name : null;
  }

  findAreaName(x: number, z: number): string {
    for (let i = 0; i < this.areas.length; i += 1) {
      const a = this.areas[i]!;
      if (pointInFlatPolygon(x, z, a.p)) {
        return a.name;
      }
    }
    // Nearest area centroid fallback
    let bestName = 'South Mumbai';
    let bestDistSq = Infinity;
    for (let i = 0; i < this.areas.length; i += 1) {
      const a = this.areas[i]!;
      const dx = x - a.x;
      const dz = z - a.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestName = a.name;
      }
    }
    return bestName;
  }

  /**
   * Snap an arbitrary local `(x, z)` point onto the nearest drivable left-hand edge.
   * When `preferLeftLane` is true, gently favours `lane_index == 0` on ties.
   */
  snapToRoad(x: number, z: number, preferLeftLane = true): SnapResult | null {
    let bestEdge = -1;
    let bestScore = Infinity;
    let bestDist = Infinity;
    let bestX = x;
    let bestZ = z;
    let bestDx = 0;
    let bestDz = 1;

    for (let eIdx = 0; eIdx < this.nav.edges.length; eIdx += 1) {
      const e = this.nav.edges[eIdx]!;
      const hw = this.nav.highways[e[2]] ?? 'residential';
      if (e[8] === 1 || PEDESTRIAN_ONLY.has(hw)) {
        continue;
      }
      const laneIndex = e[3];
      const pts = this.edgePointsCache[eIdx]!;
      const segCount = (pts.length >> 1) - 1;
      for (let s = 0; s < segCount; s += 1) {
        const x0 = pts[s * 2]!;
        const z0 = pts[s * 2 + 1]!;
        const x1 = pts[(s + 1) * 2]!;
        const z1 = pts[(s + 1) * 2 + 1]!;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const l2 = dx * dx + dz * dz;
        if (l2 < 1e-6) {
          continue;
        }
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2));
        const px = x0 + t * dx;
        const pz = z0 + t * dz;
        const d = Math.hypot(x - px, z - pz);
        const laneBias = preferLeftLane ? laneIndex * 0.6 : 0;
        const hwBias = hw === 'service' || hw === 'track' ? 3.0 : 0;
        const score = d + laneBias + hwBias;
        if (score < bestScore) {
          bestScore = score;
          bestDist = d;
          bestEdge = eIdx;
          bestX = px;
          bestZ = pz;
          bestDx = dx;
          bestDz = dz;
        }
      }
    }

    if (bestEdge < 0) {
      return null;
    }
    const edge = this.nav.edges[bestEdge]!;
    return {
      edgeIndex: bestEdge,
      x: bestX,
      z: bestZ,
      headingRad: headingFromDir(bestDx, bestDz),
      distanceM: bestDist,
      roadName: this.getEdgeRoadName(bestEdge),
      speedKph: edge[5],
    };
  }

  /**
   * Plan a legal left-hand route from `(fromX, fromZ)` to `(toX, toZ)` via edge-state A*.
   * Guarantees zero violations of `no_*` and `only_*` turn restrictions.
   */
  findRoute(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    label: string | null = null,
  ): RouteResult | null {
    const startSnap = this.snapToRoad(fromX, fromZ, true);
    const goalSnap = this.snapToRoad(toX, toZ, true);
    if (!startSnap || !goalSnap) {
      return null;
    }

    if (startSnap.edgeIndex === goalSnap.edgeIndex) {
      return this.buildRouteResult(
        [startSnap.edgeIndex],
        startSnap.x,
        startSnap.z,
        goalSnap.x,
        goalSnap.z,
        label,
      );
    }

    const goalEdge = this.nav.edges[goalSnap.edgeIndex]!;
    const goalFromNode = goalEdge[0];
    const goalToNode = goalEdge[1];
    const goalX = this.nav.nodes[goalToNode * 2] ?? goalSnap.x;
    const goalZ = this.nav.nodes[goalToNode * 2 + 1] ?? goalSnap.z;

    // Max optimistic speed for admissible A* heuristic (65 kph = 18.06 m/s)
    const maxSpeedMps = 18.5;

    // State id = edgeIndex (the edge we just entered!)
    const gScore = new Map<number, number>();
    const parentEdge = new Map<number, number>();
    const heap = new MinHeap();

    gScore.set(startSnap.edgeIndex, 0);
    const startNodeEnd = this.nav.edges[startSnap.edgeIndex]![1];
    const h0 =
      Math.hypot(
        goalX - (this.nav.nodes[startNodeEnd * 2] ?? 0),
        goalZ - (this.nav.nodes[startNodeEnd * 2 + 1] ?? 0),
      ) / maxSpeedMps;
    heap.push(startSnap.edgeIndex, h0 * 0.9);

    let foundEdge = -1;
    let expanded = 0;
    const maxExpanded = 120000;

    while (heap.size > 0 && expanded < maxExpanded) {
      const top = heap.pop()!;
      const curEdgeIdx = top.state;
      expanded += 1;

      if (curEdgeIdx === goalSnap.edgeIndex) {
        foundEdge = curEdgeIdx;
        break;
      }

      const curG = gScore.get(curEdgeIdx) ?? Infinity;
      const curEdge = this.nav.edges[curEdgeIdx]!;
      const viaNode = curEdge[1];
      if (viaNode === goalFromNode) {
        // Check turn restriction legality directly onto goalSnap.edgeIndex
        if (this.isTurnLegal(curEdgeIdx, viaNode, goalSnap.edgeIndex)) {
          const gEdge = this.nav.edges[goalSnap.edgeIndex]!;
          const stepCost = this.edgeStepCost(curEdgeIdx, gEdge, curEdge);
          const nextG = curG + stepCost;
          if (nextG < (gScore.get(goalSnap.edgeIndex) ?? Infinity)) {
            gScore.set(goalSnap.edgeIndex, nextG);
            parentEdge.set(goalSnap.edgeIndex, curEdgeIdx);
            heap.push(goalSnap.edgeIndex, nextG);
          }
        }
      }

      const outs = this.outgoing[viaNode];
      if (!outs) {
        continue;
      }
      for (let i = 0; i < outs.length; i += 1) {
        const nextEdgeIdx = outs[i]!;
        if (nextEdgeIdx === curEdgeIdx) {
          continue;
        }
        if (!this.isTurnLegal(curEdgeIdx, viaNode, nextEdgeIdx)) {
          continue;
        }
        const nextEdge = this.nav.edges[nextEdgeIdx]!;
        const stepCost = this.edgeStepCost(curEdgeIdx, nextEdge, curEdge);
        const tentativeG = curG + stepCost;
        if (tentativeG + 1e-6 < (gScore.get(nextEdgeIdx) ?? Infinity)) {
          gScore.set(nextEdgeIdx, tentativeG);
          parentEdge.set(nextEdgeIdx, curEdgeIdx);
          const nt = nextEdge[1];
          const nx = this.nav.nodes[nt * 2] ?? 0;
          const nz = this.nav.nodes[nt * 2 + 1] ?? 0;
          const h = (Math.hypot(goalX - nx, goalZ - nz) / maxSpeedMps) * 0.9;
          heap.push(nextEdgeIdx, tentativeG + h);
        }
      }
    }

    if (foundEdge < 0) {
      return null;
    }

    const revEdges: number[] = [];
    let cur: number | undefined = foundEdge;
    while (cur !== undefined) {
      revEdges.push(cur);
      if (cur === startSnap.edgeIndex) {
        break;
      }
      cur = parentEdge.get(cur);
    }
    revEdges.reverse();

    return this.buildRouteResult(revEdges, startSnap.x, startSnap.z, goalSnap.x, goalSnap.z, label);
  }

  private isTurnLegal(fromEdgeIdx: number, viaNodeIdx: number, toEdgeIdx: number): boolean {
    if (this.forbidTurn.has(`${fromEdgeIdx}:${viaNodeIdx}:${toEdgeIdx}`)) {
      return false;
    }
    const onlySet = this.onlyTurn.get(`${fromEdgeIdx}:${viaNodeIdx}`);
    if (onlySet && !onlySet.has(toEdgeIdx)) {
      return false;
    }
    return true;
  }

  private edgeStepCost(
    prevEdgeIdx: number,
    nextEdge: NavEdgeTuple,
    prevEdge: NavEdgeTuple,
  ): number {
    const hw = this.nav.highways[nextEdge[2]] ?? 'residential';
    const mult = HIGHWAY_COST_MULT[hw] ?? 1.5;
    const lanePen = 1.0 + 0.08 * nextEdge[3]; // Prefer leftmost lane in LHT
    const speedMps = Math.max(10.0, nextEdge[5]) / 3.6;
    const lengthM = Math.max(0.5, nextEdge[10]);

    let turnPen = 0;
    const prevPts = this.edgePointsCache[prevEdgeIdx]!;
    const pLen = prevPts.length;
    const inDx = prevPts[pLen - 2]! - prevPts[pLen - 4]!;
    const inDz = prevPts[pLen - 1]! - prevPts[pLen - 3]!;
    const nextFrom = nextEdge[0];
    const nextTo = nextEdge[1];
    const outDx = (this.nav.nodes[nextTo * 2] ?? 0) - (this.nav.nodes[nextFrom * 2] ?? 0);
    const outDz = (this.nav.nodes[nextTo * 2 + 1] ?? 0) - (this.nav.nodes[nextFrom * 2 + 1] ?? 0);
    const d0 = Math.hypot(inDx, inDz);
    const d1 = Math.hypot(outDx, outDz);
    if (d0 > 1e-4 && d1 > 1e-4) {
      const dot = (inDx * outDx + inDz * outDz) / (d0 * d1);
      if (dot < -0.82) {
        turnPen = 120;
      } else if (dot < 0.25) {
        turnPen = 2.5;
      }
    }
    // Slight penalty if switching lane unnecessarily on same OSM way
    const laneSwitchPen = prevEdge[12] === nextEdge[12] && prevEdge[3] !== nextEdge[3] ? 1.5 : 0;
    return (lengthM / speedMps) * mult * lanePen + turnPen + laneSwitchPen;
  }

  private buildRouteResult(
    edgeIndices: readonly number[],
    startX: number,
    startZ: number,
    destX: number,
    destZ: number,
    label: string | null,
  ): RouteResult {
    const polyline: number[] = [startX, startZ];
    const steps: RouteStep[] = [];
    let totalDist = 0;
    let totalEta = 0;

    for (let i = 0; i < edgeIndices.length; i += 1) {
      const eIdx = edgeIndices[i]!;
      const edge = this.nav.edges[eIdx]!;
      const pts = this.edgePointsCache[eIdx]!;
      const speedMps = Math.max(12.0, edge[5] * 0.85) / 3.6;

      let turn: TurnInstruction = 'straight';
      if (i > 0) {
        const prevPts = this.edgePointsCache[edgeIndices[i - 1]!]!;
        const pLen = prevPts.length;
        const inDx = prevPts[pLen - 2]! - prevPts[pLen - 4]!;
        const inDz = prevPts[pLen - 1]! - prevPts[pLen - 3]!;
        const outDx = pts[2]! - pts[0]!;
        const outDz = pts[3]! - pts[1]!;
        turn = classifyTurn(inDx, inDz, outDx, outDz);
      }

      const startDist = totalDist;
      const nPts = pts.length >> 1;
      for (let p = 0; p < nPts; p += 1) {
        const px = pts[p * 2]!;
        const pz = pts[p * 2 + 1]!;
        const lastX = polyline[polyline.length - 2]!;
        const lastZ = polyline[polyline.length - 1]!;
        const segD = Math.hypot(px - lastX, pz - lastZ);
        if (segD > 0.5) {
          polyline.push(px, pz);
          totalDist += segD;
          totalEta += segD / speedMps;
        }
      }

      steps.push({
        edgeIndex: eIdx,
        startDistM: startDist,
        endDistM: totalDist,
        turn,
        roadName: this.getEdgeRoadName(eIdx),
        speedKph: edge[5],
        x: pts[0]!,
        z: pts[1]!,
      });
    }

    const lastX = polyline[polyline.length - 2]!;
    const lastZ = polyline[polyline.length - 1]!;
    const tailD = Math.hypot(destX - lastX, destZ - lastZ);
    if (tailD > 0.5) {
      polyline.push(destX, destZ);
      totalDist += tailD;
      totalEta += tailD / (30.0 / 3.6);
    }

    return {
      edgeIndices,
      polyline,
      totalDistanceM: totalDist,
      etaSec: totalEta,
      steps,
      destinationX: destX,
      destinationZ: destZ,
      label,
    };
  }
}

/**
 * Compute shortest distance from point `(px, pz)` to a flat polyline and return
 * both lateral deviation and approximate remaining distance along the polyline.
 */
export function projectOntoRoute(
  px: number,
  pz: number,
  route: RouteResult,
): { readonly deviationM: number; readonly traveledM: number; readonly remainingM: number } {
  const poly = route.polyline;
  const n = poly.length >> 1;
  if (n < 2) {
    const d = Math.hypot(px - (poly[0] ?? 0), pz - (poly[1] ?? 0));
    return { deviationM: d, traveledM: 0, remainingM: d };
  }

  let bestDev = Infinity;
  let bestTraveled = 0;
  let cum = 0;

  for (let i = 0; i < n - 1; i += 1) {
    const x0 = poly[i * 2]!;
    const z0 = poly[i * 2 + 1]!;
    const x1 = poly[(i + 1) * 2]!;
    const z1 = poly[(i + 1) * 2 + 1]!;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const l2 = dx * dx + dz * dz;
    const segLen = Math.sqrt(l2);
    if (l2 > 1e-6) {
      const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / l2));
      const qx = x0 + t * dx;
      const qz = z0 + t * dz;
      const dev = Math.hypot(px - qx, pz - qz);
      if (dev < bestDev) {
        bestDev = dev;
        bestTraveled = cum + t * segLen;
      }
    }
    cum += segLen;
  }

  const remaining = Math.max(0, cum - bestTraveled);
  return { deviationM: bestDev, traveledM: bestTraveled, remainingM: remaining };
}

export function buildNavigationState(
  px: number,
  pz: number,
  speedMps: number,
  router: RoadRouter | null,
  route: RouteResult | null,
): NavigationHudState {
  const placeName = router ? router.findAreaName(px, pz) : 'South Mumbai';
  const snap = router ? router.snapToRoad(px, pz, true) : null;
  const roadName = snap && snap.distanceM <= 28 ? snap.roadName : null;

  if (!route) {
    return {
      placeName,
      roadName,
      hasWaypoint: false,
      waypointLabel: null,
      distanceM: null,
      etaSec: null,
      nextTurn: null,
      nextTurnDistM: null,
    };
  }

  const proj = projectOntoRoute(px, pz, route);
  if (proj.remainingM <= 18) {
    return {
      placeName,
      roadName,
      hasWaypoint: true,
      waypointLabel: route.label,
      distanceM: proj.remainingM,
      etaSec: 0,
      nextTurn: 'arrive',
      nextTurnDistM: proj.remainingM,
    };
  }

  let nextTurn: TurnInstruction = 'straight';
  let nextTurnDistM: number = proj.remainingM;
  for (let i = 0; i < route.steps.length; i += 1) {
    const step = route.steps[i]!;
    if (step.turn !== 'straight' && step.startDistM > proj.traveledM + 5) {
      nextTurn = step.turn;
      nextTurnDistM = Math.max(0, step.startDistM - proj.traveledM);
      break;
    }
  }

  const estSpeedMps = Math.max(8.5, Math.min(20.0, speedMps > 2 ? speedMps * 0.9 + 4.5 : 10.5));
  const etaSec = proj.remainingM / estSpeedMps;

  return {
    placeName,
    roadName,
    hasWaypoint: true,
    waypointLabel: route.label,
    distanceM: Math.round(proj.remainingM),
    etaSec: Math.round(etaSec),
    nextTurn,
    nextTurnDistM: Math.round(nextTurnDistM),
  };
}

export function buildLandmarksList(
  mapData: VectorMapData,
  router: RoadRouter | null,
): LandmarkTeleportItem[] {
  return mapData.landmarks.map((lm) => {
    const snap = router ? router.snapToRoad(lm.x, lm.z, true) : null;
    if (snap && snap.distanceM <= 120) {
      return {
        id: lm.id,
        name: lm.name,
        x: Math.round(snap.x * 100) / 100,
        z: Math.round(snap.z * 100) / 100,
        headingRad: Math.round(snap.headingRad * 10000) / 10000,
      };
    }
    return {
      id: lm.id,
      name: lm.name,
      x: lm.x,
      z: lm.z,
      headingRad: lm.heading,
    };
  });
}

export function buildTeleportPose(
  x: number,
  z: number,
  router: RoadRouter | null,
  label?: string | null,
): TeleportPose {
  const snap = router ? router.snapToRoad(x, z, true) : null;
  if (snap) {
    return {
      x: snap.x,
      z: snap.z,
      headingRad: snap.headingRad,
      ...(label ? { label } : {}),
    };
  }
  return { x, z, headingRad: 0, ...(label ? { label } : {}) };
}

export function routeToAutodriveRoute(route: RouteResult, startHeadingRad: number): AutodriveRoute {
  const poly = route.polyline;
  const waypoints = [];
  for (let i = 0; i < poly.length; i += 2) {
    waypoints.push({
      x: Math.round(poly[i]! * 100) / 100,
      z: Math.round(poly[i + 1]! * 100) / 100,
      speedKph: 40,
    });
  }
  return {
    name: route.label ? `waypoint-${route.label.toLowerCase().replace(/\s+/g, '-')}` : 'waypoint',
    traffic_side: 'left',
    startHeadingRad,
    waypoints,
    parkedTaxis: [],
  };
}
