import * as THREE from 'three';
import { BenchRunner, parseBenchOptions } from './debug/bench.ts';
import { createDebugOverlay, readJsHeapMb } from './debug/overlay.ts';
import { createFlyCamera } from './render/flyCamera.ts';
import { createPlaceholderScene } from './render/scene.ts';

function bootstrap(): void {
  const container = document.getElementById('app');
  if (!container) {
    throw new Error('Missing #app mount container');
  }

  const sceneHandle = createPlaceholderScene(container);
  const bench = new BenchRunner(parseBenchOptions(window.location.search));
  const flyCamera = bench.enabled
    ? null
    : createFlyCamera(sceneHandle.camera, sceneHandle.renderer.domElement);
  const overlay = createDebugOverlay(container);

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

    sceneHandle.render();
    overlay.update(dtSec, sceneHandle.renderer, sceneHandle.camera, bench);
  };

  rafId = window.requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    flyCamera?.dispose();
    overlay.dispose();
    sceneHandle.dispose();
  });
}

bootstrap();
