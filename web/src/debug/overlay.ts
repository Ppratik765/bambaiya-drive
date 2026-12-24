import type * as THREE from 'three';
import { DEFAULT_TILE_SIZE_M, worldToTile } from '../core/geo.ts';
import type { PhysicsStats, QualityPresetName, TileStreamStats } from '../core/worldInterfaces.ts';
import type { BenchRunner } from './bench.ts';

interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: PerformanceMemory;
}

export function readJsHeapMb(): number | null {
  const perf = performance as PerformanceWithMemory;
  if (!perf.memory) {
    return null;
  }
  return perf.memory.usedJSHeapSize / (1024 * 1024);
}

export interface DebugOverlayHandle {
  setVisible: (visible: boolean) => void;
  update: (
    dtSec: number,
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera,
    bench: BenchRunner,
    streamStats?: TileStreamStats | null,
    presetName?: QualityPresetName,
    physicsStats?: PhysicsStats | null,
  ) => void;
  dispose: () => void;
}

/**
 * Lightweight FPS, frame-time, draw-call, triangle, GPU memory, streaming, physics, and heap overlay.
 */
export function createDebugOverlay(container: HTMLElement): DebugOverlayHandle {
  const el = document.createElement('div');
  el.id = 'debug-overlay';
  el.style.cssText = [
    'position:absolute',
    'top:12px',
    'left:12px',
    'padding:10px 12px',
    'background:rgba(10, 15, 28, 0.78)',
    'color:#e2e8f0',
    'border:1px solid rgba(148, 163, 184, 0.35)',
    'border-radius:8px',
    'font-size:12px',
    'line-height:1.45',
    'pointer-events:none',
    'white-space:pre',
    'z-index:10',
    'backdrop-filter:blur(4px)',
  ].join(';');
  container.appendChild(el);

  let smoothedMs = 16.67;
  let lastDomUpdateMs = -1000;

  const update = (
    dtSec: number,
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera,
    bench: BenchRunner,
    streamStats?: TileStreamStats | null,
    presetName: QualityPresetName = 'low',
    physicsStats?: PhysicsStats | null,
  ): void => {
    const frameMs = dtSec * 1000;
    smoothedMs = smoothedMs * 0.9 + frameMs * 0.1;

    const now = performance.now();
    if (now - lastDomUpdateMs < 150 && !bench.isFinished) {
      return;
    }
    lastDomUpdateMs = now;

    const fps = smoothedMs > 0 ? 1000 / smoothedMs : 0;
    const tile = worldToTile(camera.position.x, camera.position.z, DEFAULT_TILE_SIZE_M);
    const heapMb = readJsHeapMb();
    const heapText = heapMb !== null ? `${heapMb.toFixed(1)} MB` : 'n/a (non-Chromium)';

    let benchLine = 'Mode: FLY (Click canvas: look | WASD+Shift | `: controls)';
    if (physicsStats) {
      benchLine = `Physics: ${physicsStats.activeTileColliders} tiles / ${physicsStats.totalColliders} col | step=${physicsStats.lastStepMs.toFixed(2)} ms`;
    }
    if (bench.enabled) {
      if (bench.report) {
        const r = bench.report;
        benchLine =
          `Bench DONE (${r.count} frames): ` +
          `p50=${r.p50Ms.toFixed(2)}ms p95=${r.p95Ms.toFixed(2)}ms p99=${r.p99Ms.toFixed(2)}ms`;
      } else {
        benchLine = `Mode: BENCH ${(bench.progressRatio * 100).toFixed(0)}% (${bench.durationSec}s)`;
      }
    }

    const gpuMb = streamStats ? streamStats.gpuEstimatedMb.toFixed(1) : '0.0';
    const texMb = streamStats ? streamStats.gpuTextureMb.toFixed(1) : '0.0';
    const tilesLine = streamStats
      ? `Tiles: ${streamStats.loadedTiles} loaded | ${streamStats.loadingTiles} loading | ${streamStats.evictedTiles} evicted | q=${streamStats.queueLength}\n` +
        `Decode/Upload: ${streamStats.lastDecodeMs.toFixed(2)} ms / ${streamStats.lastUploadMs.toFixed(2)} ms | 1st=${streamStats.firstTileMs !== null ? `${streamStats.firstTileMs.toFixed(0)}ms` : '...'}`
      : 'Tiles: n/a';

    el.textContent =
      `Bambaiya Drive [M3 | ${presetName.toUpperCase()}]\n` +
      `${benchLine}\n` +
      `FPS: ${fps.toFixed(1)} | Frame: ${smoothedMs.toFixed(2)} ms\n` +
      `Draws: ${renderer.info.render.calls} / 1500 | Tris: ${renderer.info.render.triangles} / 3M\n` +
      `GPU info: ${renderer.info.memory.geometries} geom, ${renderer.info.memory.textures} tex (${gpuMb} MB total, ${texMb} MB tex)\n` +
      `${tilesLine}\n` +
      `JS heap: ${heapText}\n` +
      `Pos: (${camera.position.x.toFixed(1)}, ${camera.position.y.toFixed(1)}, ${camera.position.z.toFixed(1)}) m | Tile (${tile.tx}, ${tile.tz})`;
  };

  const setVisible = (visible: boolean): void => {
    el.style.display = visible ? 'block' : 'none';
  };

  const dispose = (): void => {
    el.remove();
  };

  return { setVisible, update, dispose };
}
