import * as THREE from 'three';
import type {
  MinimapTrafficDot,
  QualityPreset,
  QualityPresetName,
  VehicleAudioHook,
} from '../core/worldInterfaces.ts';
import type { NavGraphData } from '../map/types.ts';
import {
  PRIVATE_CAR_COLORS,
  TRAFFIC_MODEL_REGISTRY,
  createTrafficRenderBatches,
  type TrafficRenderBatches,
} from './meshes.ts';
import {
  approachAxisFromDir,
  buildSignalRecords,
  evaluateSignalState,
  type SignalRecord,
} from './signals.ts';
import {
  DEFAULT_DESPAWN_M,
  DEFAULT_PHYSICS_ACTIVE_M,
  DEFAULT_SPAWN_MAX_M,
  DEFAULT_SPAWN_MIN_M,
  MAX_TRAFFIC_BUDGET,
  MAX_VISIBLE_SIGNALS,
  SIGNAL_DRAW_RADIUS_M,
  TRAFFIC_BUDGETS,
  type KinematicBodyHandle,
  type TrafficStats,
  type TrafficSystemHandle,
  type TrafficSystemOptions,
  type TrafficVehicleKind,
} from './types.ts';

const IDM_A = 1.8; // comfortable acceleration (m/s^2)
const IDM_B = 3.0; // comfortable braking deceleration (m/s^2)
const IDM_S0 = 3.2; // minimum standstill gap (m)
const IDM_T = 1.4; // desired time headway (s)
const STOP_LINE_OFFSET_M = 4.0;
const SIGNAL_LOOKAHEAD_M = 28.0;
const HORN_COOLDOWN_SEC = 3.0;
const GRID_CELL_M = 128.0;
const PEDESTRIAN_HIGHWAYS = new Set(['footway', 'pedestrian', 'cycleway', 'path', 'steps']);

const HIGHWAY_PRIORITY: Readonly<Record<string, number>> = {
  motorway: 6,
  trunk: 5,
  primary: 4,
  secondary: 3,
  tertiary: 2,
  unclassified: 1,
  residential: 1,
  living_street: 0,
  service: 0,
  track: 0,
};

interface CachedEdge {
  readonly index: number;
  readonly fromNode: number;
  readonly toNode: number;
  readonly laneIndex: number;
  readonly speedMps: number;
  readonly lengthM: number;
  readonly priority: number;
  readonly pts: Float32Array; // interleaved [x, z, ...]
  readonly cumS: Float32Array; // cumulative arc length per vertex
  readonly approachAxis: 0 | 1;
  readonly midX: number;
  readonly midZ: number;
  readonly dirX: number;
  readonly dirZ: number;
}

interface VehicleSlot {
  active: boolean;
  id: number;
  kind: TrafficVehicleKind;
  carColorHex: number;
  edgeIndex: number;
  nextEdgeIndex: number;
  sAlongEdge: number;
  speedMps: number;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  halfLenM: number;
  hornCooldown: number;
  kinematic: KinematicBodyHandle | null;
  lastGroundSnapX: number;
  lastGroundSnapZ: number;
  hasGroundSnap: boolean;
}

interface MutableDot {
  x: number;
  z: number;
  headingRad: number;
  kind: MinimapTrafficDot['kind'];
}

/** Deterministic Mulberry32 PRNG seeded from integer. */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickVehicleKind(r: number): TrafficVehicleKind {
  // South Mumbai realistic mix — NO auto-rickshaws!
  if (r < 0.5) return 'taxi';
  if (r < 0.75) return 'car';
  if (r < 0.85) return 'bus';
  return 'scooter';
}

function gridKey(cx: number, cz: number): number {
  return (cx + 2048) * 4096 + (cz + 2048);
}

function resolveBudget(preset: QualityPreset | QualityPresetName | undefined): number {
  const name: QualityPresetName =
    preset === undefined ? 'low' : typeof preset === 'string' ? preset : preset.name;
  return TRAFFIC_BUDGETS[name];
}

function createEmptySlot(): VehicleSlot {
  return {
    active: false,
    id: 0,
    kind: 'taxi',
    carColorHex: PRIVATE_CAR_COLORS[0]!,
    edgeIndex: -1,
    nextEdgeIndex: -1,
    sAlongEdge: 0,
    speedMps: 0,
    x: 0,
    y: 0,
    z: 0,
    headingRad: 0,
    halfLenM: TRAFFIC_MODEL_REGISTRY.taxi.lengthM * 0.5,
    hornCooldown: 0,
    kinematic: null,
    lastGroundSnapX: 0,
    lastGroundSnapZ: 0,
    hasGroundSnap: false,
  };
}

function sampleEdgePose(
  edge: CachedEdge,
  s: number,
  outPose: { x: number; z: number; dx: number; dz: number },
): void {
  const clampedS = s < 0 ? 0 : s > edge.lengthM ? edge.lengthM : s;
  const pts = edge.pts;
  const cum = edge.cumS;
  const nSeg = cum.length - 1;
  let seg = 0;
  for (let i = 0; i < nSeg; i += 1) {
    if (clampedS <= cum[i + 1]! || i === nSeg - 1) {
      seg = i;
      break;
    }
  }
  const s0 = cum[seg]!;
  const s1 = cum[seg + 1]!;
  const denom = s1 - s0;
  const t = denom > 1e-5 ? (clampedS - s0) / denom : 0;
  const x0 = pts[seg * 2]!;
  const z0 = pts[seg * 2 + 1]!;
  const x1 = pts[(seg + 1) * 2]!;
  const z1 = pts[(seg + 1) * 2 + 1]!;
  outPose.x = x0 + (x1 - x0) * t;
  outPose.z = z0 + (z1 - z0) * t;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len > 1e-5) {
    outPose.dx = dx / len;
    outPose.dz = dz / len;
  } else {
    outPose.dx = edge.dirX;
    outPose.dz = edge.dirZ;
  }
}

export class TrafficSystem implements TrafficSystemHandle {
  private readonly options: TrafficSystemOptions;
  private readonly rng: () => number;
  private readonly batches: TrafficRenderBatches | null;
  private readonly slots: VehicleSlot[];
  private readonly dotPool: MutableDot[];
  private readonly dotOutput: MinimapTrafficDot[] = [];
  private readonly spawnMinM: number;
  private readonly spawnMaxM: number;
  private readonly despawnM: number;
  private readonly physicsRadiusM: number;

  private budget: number;
  private audio: VehicleAudioHook | null;
  private simTimeSec = 0;
  private nextEntityId = 1;
  private activeCount = 0;
  private wrongWayCount = 0;
  private kinematicBodyCount = 0;
  private hornCount = 0;
  private spawnAccum = 0;

  // Nav graph index structures
  private nav: NavGraphData | null = null;
  private edges: (CachedEdge | null)[] = [];
  private drivableEdgeIndices: number[] = [];
  private outgoing: number[][] = [];
  private forbidTurn = new Set<string>();
  private onlyTurn = new Map<string, Set<number>>();
  private signals: SignalRecord[] = [];
  private signalByNode = new Map<number, SignalRecord>();
  private edgeGrid = new Map<number, number[]>();
  private edgeOccupants = new Map<number, number[]>(); // edgeIdx -> slot indices
  private candidateBuffer: number[] = [];

  // Reusable per-frame scratch math objects (zero allocations in update!)
  private readonly scratchMat = new THREE.Matrix4();
  private readonly scratchPos = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly scratchScale = new THREE.Vector3(1, 1, 1);
  private readonly scratchUp = new THREE.Vector3(0, 1, 0);
  private readonly scratchColor = new THREE.Color();
  private readonly scratchFrustum = new THREE.Frustum();
  private readonly scratchProjScreen = new THREE.Matrix4();
  private readonly scratchTestPt = new THREE.Vector3();
  private readonly scratchPose = { x: 0, z: 0, dx: 0, dz: 1 };
  private readonly scratchKindCounts: Record<TrafficVehicleKind, number> = {
    taxi: 0,
    car: 0,
    bus: 0,
    scooter: 0,
  };

  constructor(options: TrafficSystemOptions = {}) {
    this.options = options;
    this.rng = makeRng(options.seed ?? 20261221);
    this.budget = resolveBudget(options.preset);
    this.audio = options.audio ?? null;
    this.spawnMinM = options.spawnMinM ?? DEFAULT_SPAWN_MIN_M;
    this.spawnMaxM = options.spawnMaxM ?? DEFAULT_SPAWN_MAX_M;
    this.despawnM = options.despawnRadiusM ?? DEFAULT_DESPAWN_M;
    this.physicsRadiusM = options.physicsRadiusM ?? DEFAULT_PHYSICS_ACTIVE_M;

    this.slots = Array.from({ length: MAX_TRAFFIC_BUDGET }, () => createEmptySlot());
    this.dotPool = Array.from({ length: MAX_TRAFFIC_BUDGET }, () => ({
      x: 0,
      z: 0,
      headingRad: 0,
      kind: 'taxi',
    }));

    if (options.parentGroup) {
      this.batches = createTrafficRenderBatches(MAX_TRAFFIC_BUDGET, MAX_VISIBLE_SIGNALS);
      options.parentGroup.add(this.batches.root);
    } else {
      this.batches = null;
    }

    if (options.navGraph) {
      this.setNavGraph(options.navGraph);
    }
  }

  setNavGraph(nav: NavGraphData | null): void {
    // Despawn active vehicles cleanly when swapping graphs
    for (let i = 0; i < this.slots.length; i += 1) {
      this.despawnSlot(i);
    }
    this.nav = nav;
    this.edges = [];
    this.drivableEdgeIndices = [];
    this.outgoing = [];
    this.forbidTurn.clear();
    this.onlyTurn.clear();
    this.signals = [];
    this.signalByNode.clear();
    this.edgeGrid.clear();
    this.edgeOccupants.clear();

    if (!nav) {
      return;
    }

    const nodeCount = nav.nodes.length >> 1;
    this.outgoing = Array.from({ length: nodeCount }, () => []);
    this.edges = new Array<CachedEdge | null>(nav.edges.length).fill(null);

    for (let eIdx = 0; eIdx < nav.edges.length; eIdx += 1) {
      const e = nav.edges[eIdx]!;
      const hw = nav.highways[e[2]] ?? 'residential';
      const isTunnel = e[8] === 1;
      if (isTunnel || PEDESTRIAN_HIGHWAYS.has(hw)) {
        continue;
      }
      const fromIdx = e[0];
      const toIdx = e[1];
      const fx = nav.nodes[fromIdx * 2] ?? 0;
      const fz = nav.nodes[fromIdx * 2 + 1] ?? 0;
      const tx = nav.nodes[toIdx * 2] ?? 0;
      const tz = nav.nodes[toIdx * 2 + 1] ?? 0;
      const mid = e[13];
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

      const vCount = pts.length >> 1;
      const cumS = new Float32Array(vCount);
      let lenAcc = 0;
      for (let v = 1; v < vCount; v += 1) {
        lenAcc += Math.hypot(
          pts[v * 2]! - pts[(v - 1) * 2]!,
          pts[v * 2 + 1]! - pts[(v - 1) * 2 + 1]!,
        );
        cumS[v] = lenAcc;
      }
      if (lenAcc < 4.0) {
        continue;
      }
      const lastDx = pts[(vCount - 1) * 2]! - pts[(vCount - 2) * 2]!;
      const lastDz = pts[(vCount - 1) * 2 + 1]! - pts[(vCount - 2) * 2 + 1]!;
      const lLen = Math.hypot(lastDx, lastDz) || 1;
      const midX = (fx + tx) * 0.5;
      const midZ = (fz + tz) * 0.5;
      const cached: CachedEdge = {
        index: eIdx,
        fromNode: fromIdx,
        toNode: toIdx,
        laneIndex: e[3],
        speedMps: Math.max(5.5, Math.min(16.7, e[5] / 3.6)),
        lengthM: lenAcc,
        priority: HIGHWAY_PRIORITY[hw] ?? 1,
        pts,
        cumS,
        approachAxis: approachAxisFromDir(lastDx, lastDz),
        midX,
        midZ,
        dirX: lastDx / lLen,
        dirZ: lastDz / lLen,
      };
      this.edges[eIdx] = cached;
      this.drivableEdgeIndices.push(eIdx);
      this.outgoing[fromIdx]?.push(eIdx);

      const gk = gridKey(Math.floor(midX / GRID_CELL_M), Math.floor(midZ / GRID_CELL_M));
      let bucket = this.edgeGrid.get(gk);
      if (!bucket) {
        bucket = [];
        this.edgeGrid.set(gk, bucket);
      }
      bucket.push(eIdx);
    }

    for (let i = 0; i < nav.turn_restrictions.length; i += 1) {
      const [fe, vn, te, kind] = nav.turn_restrictions[i]!;
      if (kind.startsWith('no_')) {
        this.forbidTurn.add(`${fe}:${vn}:${te}`);
      } else if (kind.startsWith('only_')) {
        const key = `${fe}:${vn}`;
        let s = this.onlyTurn.get(key);
        if (!s) {
          s = new Set<number>();
          this.onlyTurn.set(key, s);
        }
        s.add(te);
      }
    }

    const sigRes = buildSignalRecords(nav);
    this.signals = sigRes.signals;
    this.signalByNode = sigRes.signalByNode;
  }

  setPreset(preset: QualityPreset | QualityPresetName): void {
    this.budget = resolveBudget(preset);
    // Immediately trim excess active vehicles if preset budget dropped
    if (this.activeCount > this.budget) {
      for (let i = this.slots.length - 1; i >= 0 && this.activeCount > this.budget; i -= 1) {
        if (this.slots[i]!.active) {
          this.despawnSlot(i);
        }
      }
    }
  }

  setAudioHook(audio: VehicleAudioHook | null): void {
    this.audio = audio;
  }

  private isTurnLegal(fromEdgeIdx: number, viaNode: number, toEdgeIdx: number): boolean {
    if (this.forbidTurn.has(`${fromEdgeIdx}:${viaNode}:${toEdgeIdx}`)) {
      return false;
    }
    const onlySet = this.onlyTurn.get(`${fromEdgeIdx}:${viaNode}`);
    if (onlySet && !onlySet.has(toEdgeIdx)) {
      return false;
    }
    return true;
  }

  private chooseNextEdge(edge: CachedEdge): number {
    const outs = this.outgoing[edge.toNode];
    if (!outs || outs.length === 0) {
      return -1;
    }
    let bestCount = 0;
    let chosen = -1;
    let fallback = -1;
    let fallbackCount = 0;

    for (let i = 0; i < outs.length; i += 1) {
      const candIdx = outs[i]!;
      const cand = this.edges[candIdx];
      if (!cand || candIdx === edge.index) {
        continue;
      }
      if (!this.isTurnLegal(edge.index, edge.toNode, candIdx)) {
        continue;
      }
      const dot = edge.dirX * cand.dirX + edge.dirZ * cand.dirZ;
      if (dot > -0.75) {
        bestCount += 1;
        // Uniform reservoir selection without allocating a list
        if (this.rng() * bestCount < 1.0) {
          chosen = candIdx;
        }
      } else {
        fallbackCount += 1;
        if (this.rng() * fallbackCount < 1.0) {
          fallback = candIdx;
        }
      }
    }
    return chosen >= 0 ? chosen : fallback;
  }

  private addOccupant(edgeIdx: number, slotIdx: number): void {
    let list = this.edgeOccupants.get(edgeIdx);
    if (!list) {
      list = [];
      this.edgeOccupants.set(edgeIdx, list);
    }
    list.push(slotIdx);
  }

  private removeOccupant(edgeIdx: number, slotIdx: number): void {
    const list = this.edgeOccupants.get(edgeIdx);
    if (!list) {
      return;
    }
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] === slotIdx) {
        const last = list.pop()!;
        if (i < list.length) {
          list[i] = last;
        }
        if (list.length === 0) {
          this.edgeOccupants.delete(edgeIdx);
        }
        return;
      }
    }
  }

  private detachKinematic(slot: VehicleSlot): void {
    if (slot.kinematic) {
      slot.kinematic.dispose();
      slot.kinematic = null;
      this.kinematicBodyCount -= 1;
    }
  }

  private despawnSlot(slotIdx: number): void {
    const slot = this.slots[slotIdx]!;
    if (!slot.active) {
      return;
    }
    this.removeOccupant(slot.edgeIndex, slotIdx);
    this.detachKinematic(slot);
    slot.active = false;
    slot.edgeIndex = -1;
    slot.nextEdgeIndex = -1;
    slot.hasGroundSnap = false;
    this.activeCount -= 1;
  }

  private trySpawnOne(playerX: number, playerZ: number, hasFrustum: boolean): boolean {
    if (this.drivableEdgeIndices.length === 0) {
      return false;
    }
    let freeIdx = -1;
    for (let i = 0; i < this.slots.length; i += 1) {
      if (!this.slots[i]!.active) {
        freeIdx = i;
        break;
      }
    }
    if (freeIdx < 0) {
      return false;
    }

    const rMinSq = this.spawnMinM * this.spawnMinM;
    const rMaxSq = this.spawnMaxM * this.spawnMaxM;
    const cellSpan = Math.ceil(this.spawnMaxM / GRID_CELL_M);
    const pCx = Math.floor(playerX / GRID_CELL_M);
    const pCz = Math.floor(playerZ / GRID_CELL_M);

    const cands = this.candidateBuffer;
    cands.length = 0;
    for (let dx = -cellSpan; dx <= cellSpan; dx += 1) {
      for (let dz = -cellSpan; dz <= cellSpan; dz += 1) {
        const bucket = this.edgeGrid.get(gridKey(pCx + dx, pCz + dz));
        if (!bucket) {
          continue;
        }
        for (let b = 0; b < bucket.length; b += 1) {
          const eIdx = bucket[b]!;
          const edge = this.edges[eIdx]!;
          const dSq = (edge.midX - playerX) ** 2 + (edge.midZ - playerZ) ** 2;
          if (dSq >= rMinSq && dSq <= rMaxSq) {
            cands.push(eIdx);
          }
        }
      }
    }
    if (cands.length === 0) {
      return false;
    }

    // Try up to 8 candidates, preferring outside camera frustum & uncrowded spots
    let chosenEdge: CachedEdge | null = null;
    let chosenS = 0;
    let fallbackEdge: CachedEdge | null = null;
    let fallbackS = 0;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const eIdx = cands[Math.floor(this.rng() * cands.length)]!;
      const edge = this.edges[eIdx]!;
      const s = Math.min(edge.lengthM * 0.5, 4 + this.rng() * Math.max(1, edge.lengthM - 8));
      sampleEdgePose(edge, s, this.scratchPose);

      // Ensure clear headway from any occupant already on this edge
      const occ = this.edgeOccupants.get(eIdx);
      let blocked = false;
      if (occ) {
        for (let k = 0; k < occ.length; k += 1) {
          const other = this.slots[occ[k]!]!;
          if (Math.abs(other.sAlongEdge - s) < 12.0) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) {
        continue;
      }

      if (!fallbackEdge) {
        fallbackEdge = edge;
        fallbackS = s;
      }
      if (!hasFrustum) {
        chosenEdge = edge;
        chosenS = s;
        break;
      }
      this.scratchTestPt.set(this.scratchPose.x, 1.5, this.scratchPose.z);
      if (!this.scratchFrustum.containsPoint(this.scratchTestPt)) {
        chosenEdge = edge;
        chosenS = s;
        break;
      }
    }

    const edge = chosenEdge ?? fallbackEdge;
    if (!edge) {
      return false;
    }
    const s = chosenEdge ? chosenS : fallbackS;
    const slot = this.slots[freeIdx]!;
    const kind = pickVehicleKind(this.rng());
    sampleEdgePose(edge, s, this.scratchPose);

    slot.active = true;
    slot.id = this.nextEntityId++;
    slot.kind = kind;
    slot.carColorHex =
      PRIVATE_CAR_COLORS[Math.floor(this.rng() * PRIVATE_CAR_COLORS.length)] ?? 0xe2e8f0;
    slot.edgeIndex = edge.index;
    slot.nextEdgeIndex = this.chooseNextEdge(edge);
    slot.sAlongEdge = s;
    slot.speedMps = edge.speedMps * (0.65 + 0.25 * this.rng());
    slot.x = this.scratchPose.x;
    slot.z = this.scratchPose.z;
    slot.y = 0;
    slot.hasGroundSnap = false;
    if (this.options.raycastGround) {
      const hit = this.options.raycastGround(slot.x, slot.z, 120);
      if (hit) {
        slot.y = hit.y;
        slot.hasGroundSnap = true;
        slot.lastGroundSnapX = slot.x;
        slot.lastGroundSnapZ = slot.z;
      }
    }
    slot.headingRad = Math.atan2(this.scratchPose.dx, this.scratchPose.dz);
    slot.halfLenM = TRAFFIC_MODEL_REGISTRY[kind].lengthM * 0.5;
    slot.hornCooldown = 0;
    this.addOccupant(edge.index, freeIdx);
    this.activeCount += 1;
    return true;
  }

  private computeIdmAccel(v: number, v0: number, gap: number, dv: number): number {
    const freeTerm = 1.0 - Math.pow(Math.max(0, v) / Math.max(2.0, v0), 4);
    if (gap <= 0.1) {
      return -IDM_B * 2.5;
    }
    const sStar = IDM_S0 + Math.max(0, v * IDM_T + (v * dv) / (2.0 * Math.sqrt(IDM_A * IDM_B)));
    const interact = (sStar / gap) * (sStar / gap);
    return Math.max(-IDM_B * 2.5, Math.min(IDM_A, IDM_A * (freeTerm - interact)));
  }

  private maybeHonk(slot: VehicleSlot): void {
    if (slot.hornCooldown > 0) {
      return;
    }
    slot.hornCooldown = HORN_COOLDOWN_SEC;
    this.hornCount += 1;
    if (this.audio) {
      this.audio.horn(TRAFFIC_MODEL_REGISTRY[slot.kind].hornType);
    }
  }

  update(
    dtSec: number,
    playerPos: { readonly x: number; readonly y?: number; readonly z: number },
    camera: THREE.Camera | null,
    playerSpeedMps: number,
    _nightFactor = 0,
  ): void {
    const dt = Math.max(0, Math.min(dtSec, 0.1));
    this.simTimeSec += dt;

    if (!this.nav) {
      return;
    }

    const px = playerPos.x;
    const pz = playerPos.z;
    const py = playerPos.y ?? 0;

    let hasFrustum = false;
    if (camera) {
      camera.updateMatrixWorld();
      this.scratchProjScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this.scratchFrustum.setFromProjectionMatrix(this.scratchProjScreen);
      hasFrustum = true;
    }

    // 1. Despawn out-of-range vehicles strictly (> despawnM)
    const despawnSq = this.despawnM * this.despawnM;
    for (let i = 0; i < this.slots.length; i += 1) {
      const slot = this.slots[i]!;
      if (!slot.active) {
        continue;
      }
      const dSq = (slot.x - px) ** 2 + (slot.z - pz) ** 2;
      if (dSq > despawnSq) {
        this.despawnSlot(i);
      }
    }

    // 2. Spawn steadily up to active preset budget
    this.spawnAccum += dt;
    if (this.activeCount < this.budget && this.spawnAccum >= 0.08) {
      this.spawnAccum = 0;
      const attempts = Math.min(4, this.budget - this.activeCount);
      for (let a = 0; a < attempts; a += 1) {
        if (!this.trySpawnOne(px, pz, hasFrustum)) {
          break;
        }
      }
    }

    // 3. Step IDM car-following, signal compliance, player yield/honk, and kinematic sync
    const physSq = this.physicsRadiusM * this.physicsRadiusM;
    this.dotOutput.length = 0;
    this.scratchKindCounts.taxi = 0;
    this.scratchKindCounts.car = 0;
    this.scratchKindCounts.bus = 0;
    this.scratchKindCounts.scooter = 0;

    for (let i = 0; i < this.slots.length; i += 1) {
      const slot = this.slots[i]!;
      if (!slot.active) {
        continue;
      }
      const edge = this.edges[slot.edgeIndex];
      if (!edge) {
        this.despawnSlot(i);
        continue;
      }

      if (slot.hornCooldown > 0) {
        slot.hornCooldown = Math.max(0, slot.hornCooldown - dt);
      }

      let nearestGap = Infinity;
      let leaderSpeed = edge.speedMps;

      // Leader on same edge
      const sameOcc = this.edgeOccupants.get(slot.edgeIndex);
      if (sameOcc) {
        for (let k = 0; k < sameOcc.length; k += 1) {
          const otherIdx = sameOcc[k]!;
          if (otherIdx === i) continue;
          const other = this.slots[otherIdx]!;
          if (other.sAlongEdge > slot.sAlongEdge) {
            const gap = other.sAlongEdge - slot.sAlongEdge - slot.halfLenM - other.halfLenM;
            if (gap < nearestGap) {
              nearestGap = gap;
              leaderSpeed = other.speedMps;
            }
          }
        }
      }

      // Leader lookahead on nextEdge
      const distToEnd = edge.lengthM - slot.sAlongEdge;
      if (slot.nextEdgeIndex >= 0 && distToEnd < 32.0) {
        const nextOcc = this.edgeOccupants.get(slot.nextEdgeIndex);
        if (nextOcc) {
          for (let k = 0; k < nextOcc.length; k += 1) {
            const other = this.slots[nextOcc[k]!]!;
            const gap = distToEnd + other.sAlongEdge - slot.halfLenM - other.halfLenM;
            if (gap < nearestGap) {
              nearestGap = gap;
              leaderSpeed = other.speedMps;
            }
          }
        }
      }

      // Signal stop-line check
      const sig = this.signalByNode.get(edge.toNode);
      if (sig && distToEnd <= SIGNAL_LOOKAHEAD_M) {
        const state = evaluateSignalState(sig, this.simTimeSec, edge.approachAxis);
        if (state === 'red' || (state === 'amber' && distToEnd > 8.0)) {
          const stopGap = distToEnd - STOP_LINE_OFFSET_M - slot.halfLenM;
          if (stopGap < nearestGap && stopGap > -1.5) {
            nearestGap = Math.max(0.05, stopGap);
            leaderSpeed = 0;
          }
        }
      } else if (!sig && distToEnd < 16.0 && slot.speedMps > 2.0) {
        // Simple priority yield at unsignalised junction if higher-priority vehicle is near
        const nodeX = this.nav.nodes[edge.toNode * 2] ?? edge.midX;
        const nodeZ = this.nav.nodes[edge.toNode * 2 + 1] ?? edge.midZ;
        for (let o = 0; o < this.slots.length; o += 1) {
          if (o === i) continue;
          const other = this.slots[o]!;
          if (!other.active || other.edgeIndex === slot.edgeIndex) continue;
          const oEdge = this.edges[other.edgeIndex];
          if (!oEdge || oEdge.toNode !== edge.toNode || oEdge.priority <= edge.priority) continue;
          const odSq = (other.x - nodeX) ** 2 + (other.z - nodeZ) ** 2;
          if (odSq < 12.0 * 12.0 && other.speedMps > 1.0) {
            const yieldGap = Math.max(0.1, distToEnd - 3.5 - slot.halfLenM);
            if (yieldGap < nearestGap) {
              nearestGap = yieldGap;
              leaderSpeed = 0;
            }
            break;
          }
        }
      }

      // Player proximity yield & rate-limited honking (zero violence / no launching!)
      const pdx = px - slot.x;
      const pdz = pz - slot.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 18.0) {
        const fwdX = Math.sin(slot.headingRad);
        const fwdZ = Math.cos(slot.headingRad);
        const fwdProj = pdx * fwdX + pdz * fwdZ;
        const latProj = Math.abs(-pdx * fwdZ + pdz * fwdX);
        if (fwdProj > 0.5 && latProj < 2.6) {
          const pGap = Math.max(0.05, fwdProj - slot.halfLenM - 2.2);
          if (pGap < nearestGap) {
            nearestGap = pGap;
            leaderSpeed = Math.max(0, playerSpeedMps * 0.5);
          }
          if (fwdProj < 9.5 && slot.speedMps > 0.3) {
            this.maybeHonk(slot);
          }
        }
      }

      const accel = this.computeIdmAccel(
        slot.speedMps,
        edge.speedMps,
        nearestGap,
        slot.speedMps - leaderSpeed,
      );
      slot.speedMps = Math.max(0, Math.min(edge.speedMps * 1.05, slot.speedMps + accel * dt));
      slot.sAlongEdge += slot.speedMps * dt;

      // Edge transition along directed left-hand lane
      if (slot.sAlongEdge >= edge.lengthM) {
        const overflow = slot.sAlongEdge - edge.lengthM;
        this.removeOccupant(slot.edgeIndex, i);
        const nextIdx = slot.nextEdgeIndex >= 0 ? slot.nextEdgeIndex : this.chooseNextEdge(edge);
        if (nextIdx < 0 || !this.edges[nextIdx]) {
          this.despawnSlot(i);
          continue;
        }
        slot.edgeIndex = nextIdx;
        const nextEdge = this.edges[nextIdx];
        if (!nextEdge) {
          this.despawnSlot(i);
          continue;
        }
        slot.nextEdgeIndex = this.chooseNextEdge(nextEdge);
        slot.sAlongEdge = Math.min(nextEdge.lengthM * 0.5, overflow);
        this.addOccupant(nextIdx, i);
      }

      const activeEdge = this.edges[slot.edgeIndex]!;
      sampleEdgePose(activeEdge, slot.sAlongEdge, this.scratchPose);
      slot.x = this.scratchPose.x;
      slot.z = this.scratchPose.z;
      const fx = Math.sin(Math.atan2(this.scratchPose.dx, this.scratchPose.dz));
      const fz = Math.cos(Math.atan2(this.scratchPose.dx, this.scratchPose.dz));
      // Explicit wrong-way invariant check against edge segment tangent
      if (fx * this.scratchPose.dx + fz * this.scratchPose.dz < 0) {
        this.wrongWayCount += 1;
      }
      slot.headingRad = Math.atan2(this.scratchPose.dx, this.scratchPose.dz);

      // Re-sample ground height lazily every ~4 m moved
      if (this.options.raycastGround) {
        const movedSq = (slot.x - slot.lastGroundSnapX) ** 2 + (slot.z - slot.lastGroundSnapZ) ** 2;
        if (!slot.hasGroundSnap || movedSq >= 16.0) {
          const hit = this.options.raycastGround(slot.x, slot.z, py + 40);
          if (hit) {
            slot.y = hit.y;
            slot.hasGroundSnap = true;
            slot.lastGroundSnapX = slot.x;
            slot.lastGroundSnapZ = slot.z;
          }
        }
      }

      // Kinematic Rapier body strictly within <= physicsRadiusM (90 m)
      const pDistSq = (slot.x - px) ** 2 + (slot.z - pz) ** 2;
      if (this.options.createKinematicBody) {
        if (pDistSq <= physSq) {
          if (!slot.kinematic) {
            const spec = TRAFFIC_MODEL_REGISTRY[slot.kind];
            const kb = this.options.createKinematicBody({
              id: slot.id,
              kind: slot.kind,
              x: slot.x,
              y: slot.y + spec.halfExtents[1],
              z: slot.z,
              headingRad: slot.headingRad,
              halfExtents: spec.halfExtents,
            });
            if (kb) {
              slot.kinematic = kb;
              this.kinematicBodyCount += 1;
            }
          } else {
            const halfH = TRAFFIC_MODEL_REGISTRY[slot.kind].halfExtents[1];
            slot.kinematic.setNextPose(slot.x, slot.y + halfH, slot.z, slot.headingRad);
          }
        } else if (slot.kinematic) {
          this.detachKinematic(slot);
        }
      }

      // Update pre-allocated minimap dot pool
      const dotIdx = this.dotOutput.length;
      const dot = this.dotPool[dotIdx]!;
      dot.x = slot.x;
      dot.z = slot.z;
      dot.headingRad = slot.headingRad;
      dot.kind = slot.kind === 'scooter' ? 'two_wheeler' : slot.kind;
      this.dotOutput.push(dot);

      // Update instanced vehicle mesh
      if (this.batches) {
        const writeIdx = this.scratchKindCounts[slot.kind];
        this.scratchKindCounts[slot.kind] = writeIdx + 1;
        this.scratchPos.set(slot.x, slot.y, slot.z);
        this.scratchQuat.setFromAxisAngle(this.scratchUp, slot.headingRad);
        this.scratchMat.compose(this.scratchPos, this.scratchQuat, this.scratchScale);
        const mesh = this.batches.vehicleMeshes[slot.kind];
        mesh.setMatrixAt(writeIdx, this.scratchMat);
        if (slot.kind === 'car') {
          this.scratchColor.setHex(slot.carColorHex);
          mesh.setColorAt(writeIdx, this.scratchColor);
        }
      }
    }

    if (this.batches) {
      for (const kind of ['taxi', 'car', 'bus', 'scooter'] as const) {
        const mesh = this.batches.vehicleMeshes[kind];
        mesh.count = this.scratchKindCounts[kind];
        mesh.instanceMatrix.needsUpdate = true;
        if (kind === 'car' && mesh.instanceColor) {
          mesh.instanceColor.needsUpdate = true;
        }
      }
      this.updateVisibleSignals(px, pz, py);
    }
  }

  private updateVisibleSignals(px: number, pz: number, py: number): void {
    if (!this.batches) {
      return;
    }
    const maxSq = SIGNAL_DRAW_RADIUS_M * SIGNAL_DRAW_RADIUS_M;
    let poleCount = 0;
    let redCount = 0;
    let amberCount = 0;
    let greenCount = 0;
    this.scratchQuat.identity();

    for (let i = 0; i < this.signals.length && poleCount < MAX_VISIBLE_SIGNALS; i += 1) {
      const sig = this.signals[i]!;
      const dSq = (sig.x - px) ** 2 + (sig.z - pz) ** 2;
      if (dSq > maxSq) {
        continue;
      }
      if (!sig.groundSnapped && this.options.raycastGround) {
        const hit = this.options.raycastGround(sig.x, sig.z, py + 40);
        if (hit) {
          sig.y = hit.y;
          sig.groundSnapped = true;
        }
      }

      this.scratchPos.set(sig.x + 2.4, sig.y, sig.z);
      this.scratchMat.compose(this.scratchPos, this.scratchQuat, this.scratchScale);
      this.batches.signalPoles.setMatrixAt(poleCount, this.scratchMat);
      this.batches.signalHousings.setMatrixAt(poleCount, this.scratchMat);
      poleCount += 1;

      const phase = evaluateSignalState(sig, this.simTimeSec, 0);
      if (phase === 'red') {
        this.scratchPos.set(sig.x + 2.4, sig.y + 5.5, sig.z + 0.16);
        this.scratchMat.compose(this.scratchPos, this.scratchQuat, this.scratchScale);
        this.batches.signalRed.setMatrixAt(redCount++, this.scratchMat);
      } else if (phase === 'amber') {
        this.scratchPos.set(sig.x + 2.4, sig.y + 5.15, sig.z + 0.16);
        this.scratchMat.compose(this.scratchPos, this.scratchQuat, this.scratchScale);
        this.batches.signalAmber.setMatrixAt(amberCount++, this.scratchMat);
      } else {
        this.scratchPos.set(sig.x + 2.4, sig.y + 4.8, sig.z + 0.16);
        this.scratchMat.compose(this.scratchPos, this.scratchQuat, this.scratchScale);
        this.batches.signalGreen.setMatrixAt(greenCount++, this.scratchMat);
      }
    }

    this.batches.signalPoles.count = poleCount;
    this.batches.signalHousings.count = poleCount;
    this.batches.signalRed.count = redCount;
    this.batches.signalAmber.count = amberCount;
    this.batches.signalGreen.count = greenCount;

    this.batches.signalPoles.instanceMatrix.needsUpdate = true;
    this.batches.signalHousings.instanceMatrix.needsUpdate = true;
    this.batches.signalRed.instanceMatrix.needsUpdate = true;
    this.batches.signalAmber.instanceMatrix.needsUpdate = true;
    this.batches.signalGreen.instanceMatrix.needsUpdate = true;
  }

  getMinimapDots(): readonly MinimapTrafficDot[] {
    return this.dotOutput;
  }

  getStats(): TrafficStats {
    return {
      activeCount: this.activeCount,
      budget: this.budget,
      wrongWayCount: this.wrongWayCount,
      signalCount: this.signals.length,
      kinematicBodyCount: this.kinematicBodyCount,
      hornCount: this.hornCount,
    };
  }

  dispose(): void {
    for (let i = 0; i < this.slots.length; i += 1) {
      this.despawnSlot(i);
    }
    this.dotOutput.length = 0;
    this.batches?.dispose();
  }
}

/**
 * Create the ambient left-hand Mumbai traffic simulation and instanced signal renderer.
 */
export function initTrafficSystem(options: TrafficSystemOptions = {}): TrafficSystemHandle {
  return new TrafficSystem(options);
}
