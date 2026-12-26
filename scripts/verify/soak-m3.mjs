import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_ERROR_ALLOW_LIST,
  DIST_DIR,
  REPO_ROOT,
  attachErrorCollectors,
  launchHeadlessBrowser,
  readRuntimeMetrics,
  startPreviewServer,
} from './browser-harness.mjs';

const LOW_DRIVING_P50_GATE_MS = 25.0; // >= 40 fps
const MAX_DRAW_CALLS = 1500;
const MAX_TRIANGLES = 3_000_000;
const MAX_SOAK_GEOM_DELTA = 48;
const MAX_SOAK_TEX_DELTA = 32;
const MAX_SOAK_HEAP_DELTA_MB = 150;
const MAX_STUCK_SEC_GATE = 30;
const MIN_SCREENSHOT_BYTES = 4096;

function parseArgs(argv) {
  let mode = 'bench';
  let world = 'world-fixture';
  let preset = 'low';
  let durationSec = null;
  let route = null;
  let assertPerf = false;
  let assertM6 = false;
  let weather = null;
  let envMode = null;
  let jsonOutPath = null;
  let outDir = path.join(REPO_ROOT, 'docs', 'reports', 'm3-screens');

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--mode=')) {
      mode = arg.slice('--mode='.length);
    } else if (arg === '--mode' && argv[i + 1]) {
      mode = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--world=')) {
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
    } else if (arg.startsWith('--route=')) {
      route = arg.slice('--route='.length);
    } else if (arg === '--route' && argv[i + 1]) {
      route = argv[i + 1];
      i += 1;
    } else if (arg === '--assert-perf') {
      assertPerf = true;
    } else if (arg === '--assert-m6') {
      assertM6 = true;
    } else if (arg.startsWith('--weather=')) {
      weather = arg.slice('--weather='.length);
    } else if (arg === '--weather' && argv[i + 1]) {
      weather = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--env=')) {
      envMode = arg.slice('--env='.length);
    } else if (arg === '--env' && argv[i + 1]) {
      envMode = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--json-out=')) {
      jsonOutPath = path.resolve(arg.slice('--json-out='.length));
    } else if (arg === '--json-out' && argv[i + 1]) {
      jsonOutPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--out-dir=')) {
      outDir = path.resolve(arg.slice('--out-dir='.length));
    } else if (arg === '--out-dir' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }

  if (mode !== 'soak' && mode !== 'bench' && mode !== 'gallery') {
    throw new Error(`Invalid --mode "${mode}"; expected soak | bench | gallery`);
  }
  const resolvedDuration =
    durationSec !== null ? durationSec : mode === 'soak' ? 600 : 30;
  if (!Number.isFinite(resolvedDuration) || resolvedDuration <= 0) {
    throw new Error(`Invalid --duration value: ${resolvedDuration}`);
  }
  const resolvedRoute =
    route ?? (world === 'world' ? 'gateway-marine-worli' : 'gateway-smoke');

  return {
    mode,
    world,
    preset,
    durationSec: resolvedDuration,
    route: resolvedRoute,
    weather,
    envMode,
    assertPerf,
    assertM6,
    jsonOutPath,
    outDir,
  };
}

function percentileFromSorted(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const loVal = sorted[lo] ?? 0;
  const hiVal = sorted[hi] ?? loVal;
  return loVal + (hiVal - loVal) * (idx - lo);
}

function computeFrameStats(samplesMs, durationSec) {
  if (samplesMs.length === 0) {
    return {
      count: 0,
      meanMs: 0,
      minMs: 0,
      maxMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      avgFps: 0,
    };
  }
  const sorted = [...samplesMs].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    sum += sorted[i];
  }
  const meanMs = sum / sorted.length;
  return {
    count: sorted.length,
    meanMs,
    minMs: sorted[0],
    maxMs: sorted[sorted.length - 1],
    p50Ms: percentileFromSorted(sorted, 0.5),
    p95Ms: percentileFromSorted(sorted, 0.95),
    p99Ms: percentileFromSorted(sorted, 0.99),
    avgFps: durationSec > 0 ? sorted.length / durationSec : meanMs > 0 ? 1000 / meanMs : 0,
  };
}

async function installFrameProbe(page) {
  await page.addInitScript(() => {
    const samples = [];
    let lastTs = 0;
    let recording = false;
    window.__BAMBAIYA_RAF_PROBE__ = {
      start() {
        samples.length = 0;
        lastTs = performance.now();
        recording = true;
      },
      stop() {
        recording = false;
        return samples.slice();
      },
      count() {
        return samples.length;
      },
    };
    const tick = (now) => {
      if (recording && lastTs > 0) {
        const dt = now - lastTs;
        if (dt > 0 && dt < 2000) {
          samples.push(dt);
        }
      }
      lastTs = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function readDriveTelemetry(page) {
  return page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__ ?? null);
}

async function waitForDrivingReady(page, timeoutMs = 20000) {
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('canvas');
      const stats = window.__BAMBAIYA_STREAM_STATS__;
      const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
      return Boolean(
        canvas &&
          canvas.width > 0 &&
          canvas.height > 0 &&
          stats &&
          stats.loadedTiles > 0 &&
          tel &&
          tel.mode === 'driving',
      );
    },
    null,
    { timeout: timeoutMs },
  );
}

async function waitForOnFootReady(page, timeoutMs = 15000) {
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('canvas');
      const stats = window.__BAMBAIYA_STREAM_STATS__;
      const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
      return Boolean(
        canvas &&
          canvas.width > 0 &&
          canvas.height > 0 &&
          stats &&
          stats.loadedTiles > 0 &&
          tel &&
          tel.mode === 'on_foot',
      );
    },
    null,
    { timeout: timeoutMs },
  );
}

async function captureAndVerifyPng(page, filePath) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: filePath });
  const stat = fs.statSync(filePath);
  if (stat.size < MIN_SCREENSHOT_BYTES) {
    throw new Error(`Screenshot ${filePath} looks blank (${stat.size} bytes)`);
  }
  return stat.size;
}

async function readM6State(page) {
  return page.evaluate(() => window.__BAMBAIYA_M6_STATE__ ?? null);
}

async function runSoakOrBench(page, server, opts, collector) {
  const { mode, world, preset, durationSec, route, weather, envMode, assertPerf, assertM6, jsonOutPath } = opts;
  await installFrameProbe(page);

  const weatherQuery = weather ? `&weather=${encodeURIComponent(weather)}` : '';
  const envQuery = envMode ? `&env=${encodeURIComponent(envMode)}` : '';
  const url =
    `${server.baseUrl}?autodrive=${encodeURIComponent(route)}` +
    `&world=${encodeURIComponent(world)}` +
    `&preset=${encodeURIComponent(preset)}` +
    weatherQuery +
    envQuery;

  console.log(
    `[soak-m3] mode=${mode} world=${world} preset=${preset} route=${route}${weather ? ` weather=${weather}` : ''}${envMode ? ` env=${envMode}` : ''} duration=${durationSec}s (assertPerf=${assertPerf})`,
  );
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await waitForDrivingReady(page, 45000);
  if (envMode === 'on') {
    await page.waitForFunction(
      () => Boolean(window.__BAMBAIYA_ENV_STATE__?.ready && window.__BAMBAIYA_ENV_STATE__?.filesWanted === 0),
      null,
      { timeout: 45000 },
    );
    const gpuInfo = await page.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      let unmasked = 'unavailable';
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      }
      const e = window.__BAMBAIYA_ENV_STATE__;
      return { unmasked, singleThree: e?.singleThreeInstance ?? null };
    });
    console.log(`[soak-m3] UNMASKED_RENDERER_WEBGL=${gpuInfo.unmasked} | singleThreeInstance=${gpuInfo.singleThree}`);
  }

  // Brief warmup so initial ring colliders & shaders finish compiling
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__BAMBAIYA_RAF_PROBE__.start());

  const startMs = Date.now();
  const endMs = startMs + durationSec * 1000;
  const sampleIntervalMs = mode === 'soak' ? 5000 : 2000;
  const steadyTargetMs = startMs + Math.min(60, Math.max(10, durationSec * 0.15)) * 1000;

  const samples = [];
  let steadyBaseline = null;
  let maxStuckSec = 0;
  let minLoadedTiles = Infinity;
  let maxWrongWayCount = 0;
  let maxPedInBuildingCount = 0;
  let maxActiveTraffic = 0;
  let maxActivePeds = 0;
  let maxSignalCount = 0;
  let maxKinematicBodyCount = 0;
  let lastM6State = null;

  while (Date.now() < endMs) {
    const remainingMs = endMs - Date.now();
    await page.waitForTimeout(Math.min(sampleIntervalMs, Math.max(100, remainingMs)));
    const elapsedSec = (Date.now() - startMs) / 1000;
    const tel = await readDriveTelemetry(page);
    const rt = await readRuntimeMetrics(page);
    const m6 = await readM6State(page);
    if (m6) {
      lastM6State = m6;
      maxWrongWayCount = Math.max(maxWrongWayCount, m6.wrongWayCount ?? 0);
      maxPedInBuildingCount = Math.max(maxPedInBuildingCount, m6.pedInBuildingCount ?? 0);
      maxActiveTraffic = Math.max(maxActiveTraffic, m6.activeTraffic ?? 0);
      maxActivePeds = Math.max(maxActivePeds, m6.activePeds ?? 0);
      maxSignalCount = Math.max(maxSignalCount, m6.signalCount ?? 0);
      maxKinematicBodyCount = Math.max(maxKinematicBodyCount, m6.kinematicBodyCount ?? 0);
    }
    if (envMode === 'on') {
      const envSt = await page.evaluate(() => window.__BAMBAIYA_ENV_STATE__ ?? null);
      if (envSt) {
        rt.drawCalls = envSt.calls;
        rt.triangles = envSt.triangles;
        rt.geometries = envSt.geometries;
        rt.textures = envSt.textures;
      }
    }
    if (!tel) {
      throw new Error(`Missing __BAMBAIYA_DRIVE_TELEMETRY__ at t=${elapsedSec.toFixed(1)}s`);
    }

    maxStuckSec = Math.max(maxStuckSec, tel.stuckSec ?? 0);
    minLoadedTiles = Math.min(minLoadedTiles, tel.loadedTiles ?? rt.loadedTiles ?? 0);

    const sample = {
      elapsedSec: Number(elapsedSec.toFixed(1)),
      speedKph: tel.speedKph,
      x: tel.x,
      y: tel.y,
      z: tel.z,
      loadedTiles: tel.loadedTiles,
      activeTileColliders: tel.activeTileColliders,
      physicsStepMs: tel.physicsStepMs,
      stuckSec: tel.stuckSec,
      tunnelCount: tel.tunnelCount,
      flyOffCount: tel.flyOffCount,
      waypointIndex: tel.waypointIndex,
      distanceTraveledM: tel.distanceTraveledM,
      recoveryRepositions: typeof tel.recoveryRepositions === 'number' ? tel.recoveryRepositions : null,
      geometries: rt.geometries,
      textures: rt.textures,
      drawCalls: rt.drawCalls,
      triangles: rt.triangles,
      jsHeapMb: rt.jsHeapMb,
    };
    samples.push(sample);

    if (!steadyBaseline && Date.now() >= steadyTargetMs) {
      steadyBaseline = sample;
    }

    if (mode === 'soak') {
      const recStr =
        typeof tel.recoveryRepositions === 'number' ? ` recov=${tel.recoveryRepositions}` : '';
      console.log(
        `  [t=${sample.elapsedSec}s] wp=${tel.waypointIndex}/${tel.totalWaypoints} ` +
          `dist=${tel.distanceTraveledM.toFixed(0)}m speed=${tel.speedKph.toFixed(1)}kph ` +
          `tiles=${tel.loadedTiles} colliders=${tel.activeTileColliders} ` +
          `geom=${rt.geometries ?? '?'} tex=${rt.textures ?? '?'} heap=${rt.jsHeapMb !== null ? rt.jsHeapMb.toFixed(1) : '?'}MB ` +
          `tunnels=${tel.tunnelCount} flyOff=${tel.flyOffCount} stuck=${tel.stuckSec.toFixed(1)}s${recStr}`,
      );
    }
  }

  const rawFrameSamples = await page.evaluate(() => window.__BAMBAIYA_RAF_PROBE__.stop());
  const frameStats = computeFrameStats(rawFrameSamples, durationSec);
  const finalTel = await readDriveTelemetry(page);
  const finalRt = await readRuntimeMetrics(page);
  if (envMode === 'on') {
    const finalEnv = await page.evaluate(() => window.__BAMBAIYA_ENV_STATE__ ?? null);
    if (finalEnv) {
      finalRt.drawCalls = finalEnv.calls;
      finalRt.triangles = finalEnv.triangles;
      finalRt.geometries = finalEnv.geometries;
      finalRt.textures = finalEnv.textures;
    }
  }
  const errors = collector.getErrors();

  const initialSample = samples[0] ?? null;
  const baseline = steadyBaseline ?? initialSample;
  const lateBaseline = samples.find((s) => s.elapsedSec >= 90 && s.geometries != null) ?? baseline;
  const geomDelta =
    baseline?.geometries != null && finalRt.geometries != null
      ? finalRt.geometries - baseline.geometries
      : null;
  const lateGeomDelta =
    lateBaseline?.geometries != null && finalRt.geometries != null
      ? finalRt.geometries - lateBaseline.geometries
      : null;
  const texDelta =
    baseline?.textures != null && finalRt.textures != null
      ? finalRt.textures - baseline.textures
      : null;
  const heapDelta =
    baseline?.jsHeapMb != null && finalRt.jsHeapMb != null
      ? finalRt.jsHeapMb - baseline.jsHeapMb
      : null;

  console.log(`Bambaiya Drive M3 ${mode} report:`);
  console.log(
    `  world=${world} | preset=${preset} | route=${route} | duration=${durationSec}s | frames=${frameStats.count} | avgFps=${frameStats.avgFps.toFixed(1)}`,
  );
  console.log(
    `  frame time ms: p50=${frameStats.p50Ms.toFixed(2)} | p95=${frameStats.p95Ms.toFixed(2)} | p99=${frameStats.p99Ms.toFixed(2)} | min=${frameStats.minMs.toFixed(2)} | max=${frameStats.maxMs.toFixed(2)}`,
  );
  console.log(
    `  renderer.info: draws=${finalRt.drawCalls ?? 'n/a'} | tris=${finalRt.triangles ?? 'n/a'} | physicsStepMs=${finalTel ? finalTel.physicsStepMs.toFixed(3) : 'n/a'}`,
  );
  console.log(
    `  GPU memory: geom steady=${baseline?.geometries ?? 'n/a'} t90=${lateBaseline?.geometries ?? 'n/a'} final=${finalRt.geometries ?? 'n/a'} (delta=${geomDelta ?? 'n/a'}, lateDelta=${lateGeomDelta ?? 'n/a'}) | ` +
      `tex steady=${baseline?.textures ?? 'n/a'} final=${finalRt.textures ?? 'n/a'} (delta=${texDelta ?? 'n/a'}) | ` +
      `heap=${finalRt.jsHeapMb !== null ? finalRt.jsHeapMb.toFixed(2) : 'n/a'} MB (delta=${heapDelta !== null ? heapDelta.toFixed(2) : 'n/a'})`,
  );
  if (finalTel) {
    const recStr =
      typeof finalTel.recoveryRepositions === 'number'
        ? ` | recoveryRepositions=${finalTel.recoveryRepositions}`
        : '';
    console.log(
      `  drive: dist=${finalTel.distanceTraveledM.toFixed(1)}m | wp=${finalTel.waypointIndex}/${finalTel.totalWaypoints} | ` +
        `tunnels=${finalTel.tunnelCount} | flyOff=${finalTel.flyOffCount} | maxStuck=${maxStuckSec.toFixed(1)}s${recStr}`,
    );
  }
  if (lastM6State) {
    console.log(
      `  m6: maxTraffic=${maxActiveTraffic}/${lastM6State.trafficBudget} | maxPeds=${maxActivePeds}/${lastM6State.pedBudget} | ` +
        `signals=${maxSignalCount} | wrongWay=${maxWrongWayCount} | pedInBuilding=${maxPedInBuildingCount} | maxKinBodies=${maxKinematicBodyCount}`,
    );
  }

  if (jsonOutPath) {
    fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
    fs.writeFileSync(
      jsonOutPath,
      JSON.stringify(
        {
          mode,
          world,
          preset,
          route,
          durationSec,
          frameStats,
          finalTelemetry: finalTel,
          finalRuntime: finalRt,
          baseline,
          deltas: { geometries: geomDelta, textures: texDelta, jsHeapMb: heapDelta },
          maxStuckSec,
          minLoadedTiles: Number.isFinite(minLoadedTiles) ? minLoadedTiles : 0,
          samples,
          errors,
        },
        null,
        2,
      ),
    );
  }

  if (errors.length > 0) {
    throw new Error(`Browser errors during ${mode}:\n${errors.join('\n')}`);
  }

  if (assertPerf) {
    const failures = [];
    if (!finalTel) {
      failures.push('Missing final __BAMBAIYA_DRIVE_TELEMETRY__');
    } else {
      if (finalTel.tunnelCount !== 0) {
        failures.push(`tunnelCount=${finalTel.tunnelCount} !== 0`);
      }
      if (finalTel.flyOffCount !== 0) {
        failures.push(`flyOffCount=${finalTel.flyOffCount} !== 0`);
      }
      if (maxStuckSec >= MAX_STUCK_SEC_GATE) {
        failures.push(`maxStuckSec=${maxStuckSec.toFixed(1)}s >= ${MAX_STUCK_SEC_GATE}s`);
      }
      if (finalTel.loadedTiles <= 0 || minLoadedTiles <= 0) {
        failures.push(`loadedTiles dropped to <= 0 (min=${minLoadedTiles}, final=${finalTel.loadedTiles})`);
      }
      if (finalTel.distanceTraveledM <= 5) {
        failures.push(`vehicle barely moved (${finalTel.distanceTraveledM.toFixed(1)}m)`);
      }
      if (mode === 'soak' && world === 'world' && durationSec >= 600) {
        if (finalTel.distanceTraveledM < 1500) {
          failures.push(
            `600s full-world soak forward progress too low: distanceTraveledM=${finalTel.distanceTraveledM.toFixed(1)}m < 1500m`,
          );
        }
        if (finalTel.waypointIndex < 60) {
          failures.push(
            `600s full-world soak waypoint progress too low: waypointIndex=${finalTel.waypointIndex} < 60`,
          );
        }
      }
    }

    if (finalRt.drawCalls !== null && finalRt.drawCalls > MAX_DRAW_CALLS) {
      failures.push(`drawCalls ${finalRt.drawCalls} > ${MAX_DRAW_CALLS}`);
    }
    if (finalRt.triangles !== null && finalRt.triangles > MAX_TRIANGLES) {
      failures.push(`triangles ${finalRt.triangles} > ${MAX_TRIANGLES}`);
    }
    if (mode === 'bench' && preset === 'low' && frameStats.p50Ms > LOW_DRIVING_P50_GATE_MS) {
      failures.push(`Low driving p50=${frameStats.p50Ms.toFixed(2)} ms > ${LOW_DRIVING_P50_GATE_MS} ms (< 40 fps)`);
    }
    if (assertM6) {
      if (preset === 'low' && frameStats.p50Ms > LOW_DRIVING_P50_GATE_MS) {
        failures.push(`Low M6 soak p50=${frameStats.p50Ms.toFixed(2)} ms > ${LOW_DRIVING_P50_GATE_MS} ms (< 40 fps)`);
      }
      if (!lastM6State) {
        failures.push('Missing __BAMBAIYA_M6_STATE__');
      } else {
        if (maxWrongWayCount !== 0) {
          failures.push(`wrongWayCount=${maxWrongWayCount} !== 0`);
        }
        if (maxPedInBuildingCount !== 0) {
          failures.push(`pedInBuildingCount=${maxPedInBuildingCount} !== 0`);
        }
        if (maxActiveTraffic <= 0) {
          failures.push(`maxActiveTraffic=${maxActiveTraffic} <= 0`);
        }
        if (maxActivePeds <= 0) {
          failures.push(`maxActivePeds=${maxActivePeds} <= 0`);
        }
        if (maxSignalCount < 500) {
          failures.push(`signalCount=${maxSignalCount} < 500`);
        }
      }
    }
    if (mode === 'soak') {
      const checkedGeomDelta = (assertM6 || envMode === 'on') && lateGeomDelta !== null ? lateGeomDelta : geomDelta;
      if (checkedGeomDelta !== null && checkedGeomDelta > MAX_SOAK_GEOM_DELTA) {
        failures.push(
          `soak geometry delta ${checkedGeomDelta} > ${MAX_SOAK_GEOM_DELTA}` +
            (assertM6 || envMode === 'on' ? ` (late t>=90s->final; full=${geomDelta})` : ''),
        );
      }
      if (texDelta !== null && texDelta > MAX_SOAK_TEX_DELTA) {
        failures.push(`soak texture delta ${texDelta} > ${MAX_SOAK_TEX_DELTA}`);
      }
      if (heapDelta !== null && heapDelta > MAX_SOAK_HEAP_DELTA_MB) {
        failures.push(`soak jsHeap delta ${heapDelta.toFixed(1)} MB > ${MAX_SOAK_HEAP_DELTA_MB} MB`);
      }
    }

    if (failures.length > 0) {
      throw new Error(`M3 ${mode} gate failed:\n- ${failures.join('\n- ')}`);
    }
    console.log(`[soak-m3] PASS: all ${mode} gates satisfied.`);
  }
}

async function cycleCameraTo(page, targetMode) {
  for (let i = 0; i < 4; i += 1) {
    const tel = await readDriveTelemetry(page);
    if (tel?.cameraMode === targetMode) {
      return;
    }
    await page.keyboard.press('KeyV');
    await page.waitForTimeout(200);
  }
  const finalTel = await readDriveTelemetry(page);
  throw new Error(`Failed to cycle cameraMode to "${targetMode}" (got "${finalTel?.cameraMode}")`);
}

async function runGallery(page, server, opts, collector) {
  const { world, preset, weather, outDir } = opts;
  fs.mkdirSync(outDir, { recursive: true });

  const weatherQuery = weather ? `&weather=${encodeURIComponent(weather)}` : '';
  const baseQuery = `world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}${weatherQuery}`;
  const gatewayUrl = `${server.baseUrl}?${baseQuery}&mode=drive&bm=gateway`;
  console.log(`[soak-m3] Gallery: opening ${gatewayUrl}`);
  await page.goto(gatewayUrl, { waitUntil: 'domcontentloaded' });
  await waitForOnFootReady(page, 20000);

  // 1. On-foot spawn at Gateway beside parked taxi
  const onFootShot = path.join(outDir, 'gateway-onfoot.png');
  const onFootBytes = await captureAndVerifyPng(page, onFootShot);
  const telOnFoot = await readDriveTelemetry(page);
  console.log(
    `[soak-m3]   gateway-onfoot.png (${(onFootBytes / 1024).toFixed(1)} KB, mode=${telOnFoot?.mode})`,
  );

  // 2. Press F to enter taxi + test chase/hood/bumper camera modes
  await page.keyboard.press('KeyF');
  await waitForDrivingReady(page, 5000);
  await cycleCameraTo(page, 'chase');
  const chaseBytes = await captureAndVerifyPng(page, path.join(outDir, 'gateway-chase.png'));
  console.log(`[soak-m3]   gateway-chase.png (${(chaseBytes / 1024).toFixed(1)} KB)`);

  await cycleCameraTo(page, 'hood');
  const hoodBytes = await captureAndVerifyPng(page, path.join(outDir, 'gateway-hood.png'));
  console.log(`[soak-m3]   gateway-hood.png (${(hoodBytes / 1024).toFixed(1)} KB)`);

  await cycleCameraTo(page, 'bumper');
  const bumperBytes = await captureAndVerifyPng(page, path.join(outDir, 'gateway-bumper.png'));
  console.log(`[soak-m3]   gateway-bumper.png (${(bumperBytes / 1024).toFixed(1)} KB)`);

  await cycleCameraTo(page, 'chase');

  // 3. Key interaction checks: W throttle, Space handbrake, B flip upright, F exit to left kerb
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1200);
  const accelTel = await readDriveTelemetry(page);
  await page.keyboard.up('KeyW');
  if (!accelTel || accelTel.speedKph < 1.0) {
    throw new Error(`Throttle W check failed: speedKph=${accelTel?.speedKph ?? 'null'}`);
  }

  await page.keyboard.down('Space');
  await page.waitForTimeout(250);
  const hbTel = await readDriveTelemetry(page);
  await page.keyboard.up('Space');
  if (!hbTel || !hbTel.handbrake) {
    throw new Error(`Handbrake Space check failed: handbrake=${hbTel?.handbrake ?? 'null'}`);
  }

  await page.keyboard.press('KeyB');
  await page.waitForTimeout(250);
  const flipTel = await readDriveTelemetry(page);
  if (!flipTel || !Number.isFinite(flipTel.y) || flipTel.mode !== 'driving') {
    throw new Error(`Flip B check failed: telemetry=${JSON.stringify(flipTel)}`);
  }

  await page.keyboard.press('KeyF');
  await waitForOnFootReady(page, 5000);
  const exitTel = await readDriveTelemetry(page);
  console.log(
    `[soak-m3]   Key checks OK: accel=${accelTel.speedKph.toFixed(1)}kph, handbrake=${hbTel.handbrake}, flipY=${flipTel.y.toFixed(2)}, exited=${exitTel?.mode}`,
  );

  // 4. Marine Drive chase/hood/bumper gallery (when world has Marine Drive)
  if (world === 'world') {
    const mdUrl = `${server.baseUrl}?${baseQuery}&mode=drive&bm=marine-drive`;
    console.log(`[soak-m3] Gallery: opening ${mdUrl}`);
    await page.goto(mdUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const stats = window.__BAMBAIYA_STREAM_STATS__;
        const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
        return Boolean(stats && stats.loadedTiles > 0 && tel);
      },
      null,
      { timeout: 20000 },
    );

    const mdInitial = await readDriveTelemetry(page);
    if (mdInitial?.mode === 'on_foot') {
      await page.keyboard.press('KeyF');
      await waitForDrivingReady(page, 5000);
    }

    await cycleCameraTo(page, 'chase');
    const mdChase = await captureAndVerifyPng(page, path.join(outDir, 'marine-drive-chase.png'));
    console.log(`[soak-m3]   marine-drive-chase.png (${(mdChase / 1024).toFixed(1)} KB)`);

    await cycleCameraTo(page, 'hood');
    const mdHood = await captureAndVerifyPng(page, path.join(outDir, 'marine-drive-hood.png'));
    console.log(`[soak-m3]   marine-drive-hood.png (${(mdHood / 1024).toFixed(1)} KB)`);

    await cycleCameraTo(page, 'bumper');
    const mdBumper = await captureAndVerifyPng(page, path.join(outDir, 'marine-drive-bumper.png'));
    console.log(`[soak-m3]   marine-drive-bumper.png (${(mdBumper / 1024).toFixed(1)} KB)`);
  }

  const errors = collector.getErrors();
  if (errors.length > 0) {
    throw new Error(`Browser errors during gallery:\n${errors.join('\n')}`);
  }
  console.log('[soak-m3] PASS: gallery screenshots & driving key tests completed with 0 errors.');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const manifestPath = path.join(DIST_DIR, opts.world, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Missing world manifest at ${manifestPath}. Ensure web/public/${opts.world}/manifest.json exists and run "make build".`,
    );
  }

  const server = await startPreviewServer();
  let browser;
  try {
    browser = await launchHeadlessBrowser();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const allowList =
      opts.envMode === 'on'
        ? [...DEFAULT_ERROR_ALLOW_LIST, /warning X\d+:/i, /cloudfront\.net.*\.m3u8|net::ERR_FAILED/i]
        : DEFAULT_ERROR_ALLOW_LIST;
    const collector = attachErrorCollectors(page, allowList);

    if (opts.mode === 'gallery') {
      await runGallery(page, server, opts, collector);
    } else {
      await runSoakOrBench(page, server, opts, collector);
    }
  } catch (err) {
    console.error('[soak-m3] FAIL:', err);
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
