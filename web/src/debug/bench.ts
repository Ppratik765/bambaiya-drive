import type * as THREE from 'three';

export interface BenchPercentiles {
  count: number;
  meanMs: number;
  minMs: number;
  maxMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
}

export interface BenchReport extends BenchPercentiles {
  durationSec: number;
  avgFps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  jsHeapMb: number | null;
  initialGeometries?: number;
  initialTextures?: number;
  initialJsHeapMb?: number | null;
}

declare global {
  interface Window {
    __BAMBAIYA_BENCH_RESULT__?: BenchReport;
  }
}

function percentileFromSorted(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) {
    return 0;
  }
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const loVal = sorted[lo] ?? 0;
  const hiVal = sorted[hi] ?? loVal;
  return loVal + (hiVal - loVal) * (idx - lo);
}

/**
 * Compute summary frame-time percentiles from millisecond frame samples.
 */
export function computePercentiles(samplesMs: readonly number[]): BenchPercentiles {
  if (samplesMs.length === 0) {
    return {
      count: 0,
      meanMs: 0,
      minMs: 0,
      maxMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
    };
  }
  const sorted = [...samplesMs].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    sum += sorted[i] ?? 0;
  }
  const meanMs = sum / sorted.length;
  return {
    count: sorted.length,
    meanMs,
    minMs: sorted[0] ?? 0,
    maxMs: sorted[sorted.length - 1] ?? 0,
    p50Ms: percentileFromSorted(sorted, 0.5),
    p95Ms: percentileFromSorted(sorted, 0.95),
    p99Ms: percentileFromSorted(sorted, 0.99),
  };
}

/**
 * Deterministic figure-eight camera flight pose for `?bench` (zero allocations).
 */
export function sampleBenchPose(
  elapsedSec: number,
  outPos: THREE.Vector3,
  outLookAt: THREE.Vector3,
): void {
  const angularSpeed = (Math.PI * 2) / 20;
  const t = elapsedSec * angularSpeed;
  const x = Math.sin(t) * 140;
  const z = Math.sin(t * 2) * 85;
  const y = 28 + Math.cos(t * 2) * 10;
  outPos.set(x, y, z);

  const lookT = (elapsedSec + 0.4) * angularSpeed;
  outLookAt.set(Math.sin(lookT) * 90, 8, Math.sin(lookT * 2) * 55);
}

// Waypoints along Gateway -> Marine Drive -> Haji Ali -> Worli Sea Face -> Worli Sea Link approach
const CORRIDOR_WAYPOINTS: readonly (readonly [number, number, number])[] = [
  [510, 38, 3720], // Gateway of India
  [-40, 40, 2860], // Oval Maidan / Churchgate
  [-995, 36, 1250], // Marine Drive Promenade
  [-1550, 38, -200], // Girgaon Chowpatty
  [-2340, 44, -1040], // Kemps Corner
  [-2190, 42, -3100], // Haji Ali
  [-1760, 42, -5500], // Worli Sea Face south
  [-1715, 48, -7220], // Bandra-Worli Sea Link south pylon
];

/**
 * Smooth Colaba -> Worli free-fly corridor pose (loops smoothly for long soak tests; zero allocations).
 */
export function sampleColabaWorliPose(
  elapsedSec: number,
  durationSec: number,
  outPos: THREE.Vector3,
  outLookAt: THREE.Vector3,
): void {
  const cycleSec = Math.min(Math.max(durationSec, 20), 60);
  const rawPhase = ((elapsedSec % cycleSec) + cycleSec) % cycleSec;
  const halfCycle = cycleSec * 0.5;
  const tNorm = rawPhase <= halfCycle ? rawPhase / halfCycle : (cycleSec - rawPhase) / halfCycle;

  const maxSeg = CORRIDOR_WAYPOINTS.length - 1;
  const f = Math.min(Math.max(tNorm * maxSeg, 0), maxSeg - 1e-4);
  const idx = Math.floor(f);
  const alpha = f - idx;

  const p0 = CORRIDOR_WAYPOINTS[idx]!;
  const p1 = CORRIDOR_WAYPOINTS[idx + 1]!;
  outPos.set(
    p0[0] + (p1[0] - p0[0]) * alpha,
    p0[1] + (p1[1] - p0[1]) * alpha,
    p0[2] + (p1[2] - p0[2]) * alpha,
  );

  const lookF = Math.min(f + 0.35, maxSeg);
  const lookIdx = Math.min(Math.floor(lookF), maxSeg - 1);
  const lookAlpha = lookF - lookIdx;
  const l0 = CORRIDOR_WAYPOINTS[lookIdx]!;
  const l1 = CORRIDOR_WAYPOINTS[lookIdx + 1]!;
  outLookAt.set(l0[0] + (l1[0] - l0[0]) * lookAlpha, 10, l0[2] + (l1[2] - l0[2]) * lookAlpha);
}

export interface BenchOptions {
  enabled: boolean;
  durationSec: number;
}

export type BenchRouteMode = 'loop' | 'colaba-worli';

export function parseBenchOptions(search: string): BenchOptions {
  const params = new URLSearchParams(search);
  const enabled = params.has('bench');
  const rawDuration = Number(params.get('benchDuration') ?? '20');
  const durationSec = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 20;
  return { enabled, durationSec };
}

export function parseBenchRoute(search: string): BenchRouteMode {
  const params = new URLSearchParams(search);
  return params.get('route') === 'colaba-worli' ? 'colaba-worli' : 'loop';
}

/**
 * Scripted benchmark loop that drives camera poses and prints frame percentiles.
 */
export class BenchRunner {
  readonly enabled: boolean;
  readonly durationSec: number;
  readonly route: BenchRouteMode;
  private elapsedSec = 0;
  private warmupCaptured = false;
  private initialGeometries: number | undefined;
  private initialTextures: number | undefined;
  private initialJsHeapMb: number | null | undefined;
  private finished = false;
  private readonly samplesMs: number[] = [];
  private result: BenchReport | null = null;

  constructor(options: BenchOptions, route: BenchRouteMode = 'loop') {
    this.enabled = options.enabled;
    this.durationSec = options.durationSec;
    this.route = route;
  }

  get isFinished(): boolean {
    return this.finished;
  }

  get progressRatio(): number {
    return Math.min(this.elapsedSec / this.durationSec, 1);
  }

  get report(): BenchReport | null {
    return this.result;
  }

  step(
    dtSec: number,
    rawFrameMs: number,
    camera: THREE.PerspectiveCamera,
    outPos: THREE.Vector3,
    outLookAt: THREE.Vector3,
    renderer: THREE.WebGLRenderer,
    jsHeapMb: number | null,
  ): void {
    if (!this.enabled || this.finished) {
      return;
    }

    this.elapsedSec += dtSec;
    if (this.elapsedSec >= 1.0 && rawFrameMs > 0) {
      this.samplesMs.push(rawFrameMs);
    }

    if (!this.warmupCaptured && this.elapsedSec >= 2.0) {
      this.warmupCaptured = true;
      this.initialGeometries = renderer.info.memory.geometries;
      this.initialTextures = renderer.info.memory.textures;
      this.initialJsHeapMb = jsHeapMb;
    }

    if (this.route === 'colaba-worli') {
      sampleColabaWorliPose(this.elapsedSec, this.durationSec, outPos, outLookAt);
    } else {
      sampleBenchPose(this.elapsedSec, outPos, outLookAt);
    }
    camera.position.copy(outPos);
    camera.lookAt(outLookAt);

    if (this.elapsedSec >= this.durationSec) {
      this.finished = true;
      const stats = computePercentiles(
        this.samplesMs.length > 0 ? this.samplesMs : [Math.max(rawFrameMs, 1)],
      );
      const avgFps = stats.meanMs > 0 ? 1000 / stats.meanMs : 0;
      const report: BenchReport = {
        ...stats,
        durationSec: this.durationSec,
        avgFps,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        jsHeapMb,
        initialGeometries: this.initialGeometries ?? renderer.info.memory.geometries,
        initialTextures: this.initialTextures ?? renderer.info.memory.textures,
        initialJsHeapMb: this.initialJsHeapMb ?? jsHeapMb,
      };
      this.result = report;
      window.__BAMBAIYA_BENCH_RESULT__ = report;
      console.log(
        `[bench] ${report.count} frames in ${report.durationSec.toFixed(1)}s | ` +
          `p50=${report.p50Ms.toFixed(2)}ms p95=${report.p95Ms.toFixed(2)}ms p99=${report.p99Ms.toFixed(2)}ms | ` +
          `avgFps=${report.avgFps.toFixed(1)} draws=${report.drawCalls} tris=${report.triangles}`,
      );
      console.log(`[BENCH_RESULT] ${JSON.stringify(report)}`);
    }
  }
}
