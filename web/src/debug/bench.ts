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

export interface BenchOptions {
  enabled: boolean;
  durationSec: number;
}

export function parseBenchOptions(search: string): BenchOptions {
  const params = new URLSearchParams(search);
  const enabled = params.has('bench');
  const rawDuration = Number(params.get('benchDuration') ?? '20');
  const durationSec = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 20;
  return { enabled, durationSec };
}

/**
 * Scripted 20 s benchmark loop that drives camera poses and prints frame percentiles.
 */
export class BenchRunner {
  readonly enabled: boolean;
  readonly durationSec: number;
  private elapsedSec = 0;
  private finished = false;
  private readonly samplesMs: number[] = [];
  private result: BenchReport | null = null;

  constructor(options: BenchOptions) {
    this.enabled = options.enabled;
    this.durationSec = options.durationSec;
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
    if (rawFrameMs > 0) {
      this.samplesMs.push(rawFrameMs);
    }

    sampleBenchPose(this.elapsedSec, outPos, outLookAt);
    camera.position.copy(outPos);
    camera.lookAt(outLookAt);

    if (this.elapsedSec >= this.durationSec) {
      this.finished = true;
      const stats = computePercentiles(this.samplesMs);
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
