import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_ERROR_ALLOW_LIST,
  DIST_DIR,
  attachErrorCollectors,
  launchHeadlessBrowser,
  readRuntimeMetrics,
  startPreviewServer,
} from './browser-harness.mjs';

const LOW_P50_GATE_MS = 22.22; // >= 45 fps
const LOW_P95_GATE_MS = 33.0;
const MAX_DRAW_CALLS = 1500;
const MAX_TRIANGLES = 3_000_000;
const MAX_SOAK_GPU_DELTA = 32;
const MAX_SOAK_HEAP_DELTA_MB = 150;

function parseArgs(argv) {
  let world = 'world-fixture';
  let preset = 'low';
  let durationSec = 20;
  let assertPerf = false;
  let screenshotPath = null;
  let jsonOutPath = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--world=')) {
      world = arg.slice('--world='.length);
    } else if (arg === '--world' && argv[i + 1]) {
      world = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--preset=')) {
      preset = arg.slice('--preset='.length);
    } else if (arg === '--preset' && argv[i + 1]) {
      preset = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--duration=')) {
      durationSec = Number(arg.slice('--duration='.length));
    } else if (arg === '--duration' && argv[i + 1]) {
      durationSec = Number(argv[i + 1]);
      i += 1;
    } else if (arg === '--assert-perf') {
      assertPerf = true;
    } else if (arg.startsWith('--screenshot=')) {
      screenshotPath = path.resolve(arg.slice('--screenshot='.length));
    } else if (arg === '--screenshot' && argv[i + 1]) {
      screenshotPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--json-out=')) {
      jsonOutPath = path.resolve(arg.slice('--json-out='.length));
    } else if (arg === '--json-out' && argv[i + 1]) {
      jsonOutPath = path.resolve(argv[i + 1]);
      i += 1;
    }
  }

  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error(`Invalid --duration value: ${durationSec}`);
  }
  return { world, preset, durationSec, assertPerf, screenshotPath, jsonOutPath };
}

async function main() {
  const { world, preset, durationSec, assertPerf, screenshotPath, jsonOutPath } = parseArgs(
    process.argv.slice(2),
  );
  const manifestPath = path.join(DIST_DIR, world, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Missing world manifest at ${manifestPath}. Ensure web/public/${world}/manifest.json exists and run "make build".`,
    );
  }

  const server = await startPreviewServer();
  let browser;

  try {
    browser = await launchHeadlessBrowser();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const collector = attachErrorCollectors(page, DEFAULT_ERROR_ALLOW_LIST);

    const url =
      `${server.baseUrl}?bench=1` +
      `&world=${encodeURIComponent(world)}` +
      `&preset=${encodeURIComponent(preset)}` +
      `&benchDuration=${encodeURIComponent(String(durationSec))}` +
      `&route=colaba-worli`;

    console.log(
      `[bench-m2] Running world=${world} preset=${preset} duration=${durationSec}s (assertPerf=${assertPerf})`,
    );
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    await page.waitForFunction(
      () => {
        const canvas = document.querySelector('canvas');
        return Boolean(canvas && canvas.width > 0 && canvas.height > 0);
      },
      null,
      { timeout: 15000 },
    );

    // Sample initial GPU / heap stats shortly after startup
    await page.waitForTimeout(Math.min(2500, Math.max(500, durationSec * 100)));
    const initialSample = await readRuntimeMetrics(page);

    // On long soaks (>= 120s), sample steady-state after one full 60s corridor cycle (~60s)
    // so steadySample and final report compare matching camera positions/tile working sets.
    let steadySample = null;
    if (durationSec >= 120) {
      await page.waitForTimeout(57500);
      steadySample = await readRuntimeMetrics(page);
    } else if (durationSec >= 60) {
      await page.waitForTimeout(28000);
      steadySample = await readRuntimeMetrics(page);
    }

    const waitTimeoutMs = Math.max(60000, (durationSec + 90) * 1000);
    await page.waitForFunction(() => Boolean(window.__BAMBAIYA_BENCH_RESULT__), null, {
      timeout: waitTimeoutMs,
    });

    const report = await page.evaluate(() => window.__BAMBAIYA_BENCH_RESULT__);
    if (!report) {
      throw new Error('Bench finished without __BAMBAIYA_BENCH_RESULT__');
    }

    if (screenshotPath) {
      fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
      await page.screenshot({ path: screenshotPath });
      console.log(`[bench-m2] Saved screenshot to ${screenshotPath}`);
    }

    const errors = collector.getErrors();
    if (errors.length > 0) {
      throw new Error(`Browser errors during bench:\n${errors.join('\n')}`);
    }

    const initGeom =
      typeof report.initialGeometries === 'number'
        ? report.initialGeometries
        : initialSample.geometries;
    const initTex =
      typeof report.initialTextures === 'number'
        ? report.initialTextures
        : initialSample.textures;
    const initHeap =
      typeof report.initialJsHeapMb === 'number'
        ? report.initialJsHeapMb
        : initialSample.jsHeapMb;

    const baselineGeom = steadySample?.geometries ?? initGeom;
    const baselineTex = steadySample?.textures ?? initTex;
    const baselineHeap = steadySample?.jsHeapMb ?? initHeap;

    const geomDelta = baselineGeom !== null ? report.geometries - baselineGeom : null;
    const texDelta = baselineTex !== null ? report.textures - baselineTex : null;
    const heapDelta =
      baselineHeap !== null && report.jsHeapMb !== null ? report.jsHeapMb - baselineHeap : null;

    console.log('Bambaiya Drive M2 ?bench report:');
    console.log(
      `  world: ${world} | preset: ${preset} | duration: ${report.durationSec.toFixed(1)}s | frames: ${report.count} | avgFps: ${report.avgFps.toFixed(1)}`,
    );
    console.log(
      `  frame time ms: p50=${report.p50Ms.toFixed(2)} | p95=${report.p95Ms.toFixed(2)} | p99=${report.p99Ms.toFixed(2)} | min=${report.minMs.toFixed(2)} | max=${report.maxMs.toFixed(2)}`,
    );
    console.log(
      `  renderer.info: draws=${report.drawCalls} | tris=${report.triangles}`,
    );
    console.log(
      `  GPU memory: geometries initial=${initGeom ?? 'n/a'} steady=${steadySample?.geometries ?? 'n/a'} final=${report.geometries} (delta=${geomDelta ?? 'n/a'}) | ` +
        `textures initial=${initTex ?? 'n/a'} steady=${steadySample?.textures ?? 'n/a'} final=${report.textures} (delta=${texDelta ?? 'n/a'})`,
    );
    console.log(
      `  jsHeapMb: initial=${initHeap !== null ? initHeap.toFixed(2) : 'n/a'} final=${report.jsHeapMb !== null ? report.jsHeapMb.toFixed(2) : 'n/a'} (delta=${heapDelta !== null ? heapDelta.toFixed(2) : 'n/a'})`,
    );

    if (jsonOutPath) {
      fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
      fs.writeFileSync(
        jsonOutPath,
        JSON.stringify(
          {
            world,
            preset,
            report,
            initialSample,
            steadySample,
            deltas: { geometries: geomDelta, textures: texDelta, jsHeapMb: heapDelta },
          },
          null,
          2,
        ),
      );
    }

    if (assertPerf) {
      const failures = [];
      if (report.drawCalls > MAX_DRAW_CALLS) {
        failures.push(`drawCalls ${report.drawCalls} > ${MAX_DRAW_CALLS}`);
      }
      if (report.triangles > MAX_TRIANGLES) {
        failures.push(`triangles ${report.triangles} > ${MAX_TRIANGLES}`);
      }
      if (preset === 'low') {
        if (report.p50Ms > LOW_P50_GATE_MS) {
          failures.push(`Low preset p50=${report.p50Ms.toFixed(2)} ms > ${LOW_P50_GATE_MS} ms (< 45 fps)`);
        }
        if (report.p95Ms >= LOW_P95_GATE_MS) {
          failures.push(`Low preset p95=${report.p95Ms.toFixed(2)} ms >= ${LOW_P95_GATE_MS} ms`);
        }
      } else if (preset === 'medium') {
        if (report.p95Ms >= LOW_P95_GATE_MS) {
          failures.push(`Medium preset p95=${report.p95Ms.toFixed(2)} ms >= ${LOW_P95_GATE_MS} ms`);
        }
      }
      if (durationSec >= 300) {
        if (geomDelta === null || texDelta === null) {
          failures.push('300s soak missing initial/steady GPU geometry/texture counts');
        } else {
          if (geomDelta > MAX_SOAK_GPU_DELTA) {
            failures.push(`300s soak geometry delta ${geomDelta} > ${MAX_SOAK_GPU_DELTA}`);
          }
          if (texDelta > MAX_SOAK_GPU_DELTA) {
            failures.push(`300s soak texture delta ${texDelta} > ${MAX_SOAK_GPU_DELTA}`);
          }
        }
        if (heapDelta !== null && heapDelta > MAX_SOAK_HEAP_DELTA_MB) {
          failures.push(`300s soak jsHeap delta ${heapDelta.toFixed(1)} MB > ${MAX_SOAK_HEAP_DELTA_MB} MB`);
        }
      }
      if (failures.length > 0) {
        throw new Error(`Performance gate failed:\n- ${failures.join('\n- ')}`);
      }
      console.log('[bench-m2] PASS: all performance gates satisfied.');
    }
  } catch (err) {
    console.error('[bench-m2] FAIL:', err);
    const out = server.getOutput().trim();
    if (out) {
      console.error('Preview server output:\n' + out);
    }
    process.exitCode = 1;
  } finally {
    if (browser) {
      await browser.close();
    }
    server.close();
  }
}

await main();
