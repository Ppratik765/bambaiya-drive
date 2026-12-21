import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_ERROR_ALLOW_LIST,
  DIST_DIR,
  REPO_ROOT,
  attachErrorCollectors,
  launchHeadlessBrowser,
  startPreviewServer,
} from './browser-harness.mjs';

const MIN_SCREENSHOT_BYTES = 4096;
const SETTINGS_STORAGE_KEY = 'bambaiya.settings';

function parseArgs(argv) {
  let world = 'world';
  let preset = 'low';
  let distDir = DIST_DIR;
  let outDir = path.join(REPO_ROOT, 'docs', 'reports', 'm5-screens');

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
    } else if (arg.startsWith('--dist-dir=')) {
      distDir = path.resolve(arg.slice('--dist-dir='.length));
    } else if (arg === '--dist-dir' && argv[i + 1]) {
      distDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--out-dir=')) {
      outDir = path.resolve(arg.slice('--out-dir='.length));
    } else if (arg === '--out-dir' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }

  return { world, preset, distDir, outDir };
}

async function captureAndVerifyPng(page, filePath) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: filePath });
  const stat = fs.statSync(filePath);
  if (stat.size < MIN_SCREENSHOT_BYTES) {
    throw new Error(`Screenshot ${filePath} looks blank (${stat.size} bytes)`);
  }
  return stat.size;
}

async function readM5State(page) {
  return page.evaluate(() => window.__BAMBAIYA_M5_STATE__ ?? null);
}

async function readDriveTelemetry(page) {
  return page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__ ?? null);
}

async function setSettingsRangeByLabel(page, labelText, value) {
  const updated = await page.evaluate(
    ({ targetLabel, nextVal }) => {
      const fields = Array.from(document.querySelectorAll('.bd-field'));
      for (const field of fields) {
        const label = field.querySelector('.bd-field-row span');
        if (label && label.textContent?.trim() === targetLabel) {
          const input = field.querySelector('input[type="range"]');
          if (input) {
            input.value = String(nextVal);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            return Number(input.value);
          }
        }
      }
      return null;
    },
    { targetLabel: labelText, nextVal: value },
  );
  if (updated === null) {
    throw new Error(`Could not locate range setting "${labelText}"`);
  }
  return updated;
}

async function readSettingsRangeByLabel(page, labelText) {
  return page.evaluate((targetLabel) => {
    const fields = Array.from(document.querySelectorAll('.bd-field'));
    for (const field of fields) {
      const label = field.querySelector('.bd-field-row span');
      if (label && label.textContent?.trim() === targetLabel) {
        const input = field.querySelector('input[type="range"]');
        return input ? Number(input.value) : null;
      }
    }
    return null;
  }, labelText);
}

async function sampleLightningWindow(page, durationMs, pollMs = 50) {
  const samples = [];
  const startMs = Date.now();
  while (Date.now() - startMs < durationMs) {
    const st = await readM5State(page);
    if (st) {
      samples.push({
        tSec: (Date.now() - startMs) / 1000,
        flash: Number(st.lightningFlash ?? 0),
        reduceFlashes: Boolean(st.reduceFlashes),
        weatherKind: st.weatherKind,
        rainIntensity: Number(st.rainIntensity ?? 0),
        activeRainCount: Number(st.activeRainCount ?? 0),
      });
    }
    await page.waitForTimeout(pollMs);
  }

  let maxFlash = 0;
  const flashOnsetsSec = [];
  let prevFlash = 0;
  for (const s of samples) {
    if (s.flash > maxFlash) maxFlash = s.flash;
    // Detect distinct flash onset (jump up from quiet or step spike > 0.05)
    if ((prevFlash <= 0.005 && s.flash > 0.02) || s.flash - prevFlash > 0.05) {
      flashOnsetsSec.push(s.tSec);
    }
    prevFlash = s.flash;
  }

  const minSpacingSec = [];
  for (let i = 1; i < flashOnsetsSec.length; i += 1) {
    minSpacingSec.push(flashOnsetsSec[i] - flashOnsetsSec[i - 1]);
  }

  return {
    sampleCount: samples.length,
    maxFlash,
    flashOnsetsSec,
    minSpacingSec,
    lastSample: samples[samples.length - 1] ?? null,
  };
}

async function main() {
  const { world, preset, distDir, outDir } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`distDir missing index.html: ${distDir}`);
  }
  fs.mkdirSync(outDir, { recursive: true });

  const server = await startPreviewServer({ distDir });
  const browser = await launchHeadlessBrowser();
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const collector = attachErrorCollectors(page, DEFAULT_ERROR_ALLOW_LIST);

  try {
    // Clear persisted settings so we start clean from defaults (reduceFlashes: true, fov: 62)
    await page.addInitScript((key) => {
      if (!window.sessionStorage.getItem('__e2e_m5_cleared__')) {
        window.localStorage.removeItem(key);
        window.sessionStorage.setItem('__e2e_m5_cleared__', '1');
      }
    }, SETTINGS_STORAGE_KEY);

    // 1. Load ?world=<world>&preset=<preset> without title bypass -> loading.png -> title.png
    const startUrl = `${server.baseUrl}?world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}`;
    console.log(`[e2e-m5] 1/6 Opening ${startUrl}`);
    await page.goto(startUrl, { waitUntil: 'domcontentloaded' });

    await page.waitForSelector('[data-testid="loading-screen"]:not(.is-hidden)', {
      timeout: 15000,
    });
    const loadingPath = path.join(outDir, 'loading.png');
    await page.screenshot({ path: loadingPath });
    const loadingSize = fs.statSync(loadingPath).size;
    if (loadingSize < MIN_SCREENSHOT_BYTES) {
      throw new Error(`loading.png looks blank (${loadingSize} bytes)`);
    }
    console.log(`[e2e-m5]   captured loading.png (${(loadingSize / 1024).toFixed(1)} KB)`);

    await page.waitForSelector('[data-testid="title-screen"]:not(.is-hidden)', {
      timeout: 30000,
    });
    const titleBytes = await captureAndVerifyPng(page, path.join(outDir, 'title.png'));
    console.log(`[e2e-m5]   captured title.png (${(titleBytes / 1024).toFixed(1)} KB)`);

    // 2. Click Play -> taxi spawn -> hold W 10s
    console.log('[e2e-m5] 2/6 Clicking Play and driving for 10 s...');
    await page.click('[data-testid="title-play"]');
    await page.waitForFunction(
      () => {
        const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
        const stream = window.__BAMBAIYA_STREAM_STATS__;
        const m5 = window.__BAMBAIYA_M5_STATE__;
        return Boolean(
          tel &&
            tel.mode === 'driving' &&
            stream &&
            stream.loadedTiles > 0 &&
            m5 &&
            !m5.isPaused,
        );
      },
      null,
      { timeout: 25000 },
    );
    await page.waitForTimeout(400);
    const startTel = await readDriveTelemetry(page);

    let maxSpeedKph = 0;
    let maxMovedM = 0;
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 20; i += 1) {
      await page.waitForTimeout(500);
      const t = await readDriveTelemetry(page);
      if (t) {
        if (t.speedKph > maxSpeedKph) maxSpeedKph = t.speedKph;
        const d = Math.hypot(t.x - startTel.x, t.z - startTel.z);
        if (d > maxMovedM) maxMovedM = d;
        console.log(
          `[e2e-m5]   t=${((i + 1) * 0.5).toFixed(1)}s pos=(${t.x.toFixed(1)},${t.z.toFixed(1)}) speed=${t.speedKph.toFixed(1)} kph dist=${d.toFixed(1)}m`,
        );
      }
    }
    await page.keyboard.up('KeyW');
    const endTel = await readDriveTelemetry(page);
    const movedM = Math.hypot(endTel.x - startTel.x, endTel.z - startTel.z);
    if (maxMovedM < 5 || maxSpeedKph < 5) {
      throw new Error(
        `Drive check failed: moved=${movedM.toFixed(1)} m, maxMoved=${maxMovedM.toFixed(1)} m, maxSpeed=${maxSpeedKph.toFixed(1)} kph`,
      );
    }
    console.log(
      `[e2e-m5]   driven endDist=${movedM.toFixed(1)} m, maxDist=${maxMovedM.toFixed(1)} m, maxSpeed=${maxSpeedKph.toFixed(1)} kph`,
    );

    // 3. Press M -> full map opens -> click nearby road point -> verify waypoint & route -> full-map.png
    console.log('[e2e-m5] 3/6 Opening full map (M) and clicking nearby road...');
    await page.keyboard.press('KeyM');
    await page.waitForFunction(
      () => window.__BAMBAIYA_M5_STATE__?.isFullMapOpen === true,
      null,
      { timeout: 5000 },
    );
    await page.waitForTimeout(300);

    const canvasBox = await page.locator('.bm-full-canvas').boundingBox();
    if (!canvasBox || canvasBox.width < 200 || canvasBox.height < 200) {
      throw new Error(`Full map canvas invalid box: ${JSON.stringify(canvasBox)}`);
    }

    const offsets = [
      [75, -55],
      [-75, 55],
      [110, 20],
      [-110, -25],
      [45, 70],
      [0, -85],
    ];
    let routeReadyState = null;
    for (const [dx, dy] of offsets) {
      await page.mouse.click(
        canvasBox.x + canvasBox.width * 0.5 + dx,
        canvasBox.y + canvasBox.height * 0.5 + dy,
      );
      await page.waitForTimeout(200);
      const st = await readM5State(page);
      if (st?.nav?.hasWaypoint && Number(st.nav.distanceM) > 0 && Number(st.nav.etaSec) > 0) {
        routeReadyState = st;
        break;
      }
    }
    if (!routeReadyState) {
      const lastSt = await readM5State(page);
      throw new Error(`Failed to set routed waypoint on full map: ${JSON.stringify(lastSt?.nav)}`);
    }
    const footerText = (await page.locator('.bm-footer').textContent()) ?? '';
    if (!footerText.includes('km')) {
      throw new Error(`Full map footer missing distance/ETA: "${footerText}"`);
    }
    const fullMapBytes = await captureAndVerifyPng(page, path.join(outDir, 'full-map.png'));
    console.log(
      `[e2e-m5]   waypoint routed (${routeReadyState.nav.distanceM.toFixed(0)} m, ${routeReadyState.nav.etaSec.toFixed(0)} s), captured full-map.png (${(fullMapBytes / 1024).toFixed(1)} KB)`,
    );

    // 4. Press Esc to close full map -> assert NO unexpected pause menu -> minimap-route.png
    console.log('[e2e-m5] 4/6 Closing full map with Esc and verifying minimap + nav HUD...');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const afterEscState = await readM5State(page);
    if (!afterEscState || afterEscState.isFullMapOpen !== false || afterEscState.isPaused !== false) {
      throw new Error(
        `Unexpected state after Esc on full map: ${JSON.stringify({
          isFullMapOpen: afterEscState?.isFullMapOpen,
          isPaused: afterEscState?.isPaused,
        })}`,
      );
    }
    const pauseHidden = await page.locator('[data-testid="pause-menu"]').evaluate((el) =>
      el.classList.contains('is-hidden'),
    );
    if (!pauseHidden) {
      throw new Error('Pause menu became visible after closing full map with Esc');
    }
    const minimapBox = await page.locator('.bm-minimap-canvas').boundingBox();
    if (!minimapBox || minimapBox.width < 100 || minimapBox.height < 100) {
      throw new Error(`Minimap canvas not visible: ${JSON.stringify(minimapBox)}`);
    }
    if (!afterEscState.nav?.hasWaypoint) {
      throw new Error('Active waypoint lost after closing full map');
    }
    const minimapBytes = await captureAndVerifyPng(page, path.join(outDir, 'minimap-route.png'));
    console.log(
      `[e2e-m5]   captured minimap-route.png (${(minimapBytes / 1024).toFixed(1)} KB)`,
    );

    // 5. Press Esc -> open Settings -> change FOV, master volume, toggle reduceFlashes -> reload & verify
    console.log('[e2e-m5] 5/6 Opening Pause -> Settings, mutating & verifying persistence...');
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      () => window.__BAMBAIYA_M5_STATE__?.isPaused === true,
      null,
      { timeout: 5000 },
    );
    await page.locator('[data-testid="pause-menu"] button', { hasText: 'Settings' }).click();
    await page.waitForSelector('[data-testid="settings-reduce-flashes"]', {
      state: 'visible',
      timeout: 5000,
    });

    await page.locator('[data-testid="settings-vol-master"]').evaluate((el) => {
      el.value = '0.55';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await setSettingsRangeByLabel(page, 'Field of View', 74);
    const rfCheckbox = page.locator('[data-testid="settings-reduce-flashes"]');
    const wasChecked = await rfCheckbox.isChecked();
    await rfCheckbox.click();
    const expectedReduceFlashes = !wasChecked;
    await page.waitForTimeout(150);

    const savedRaw = await page.evaluate((k) => window.localStorage.getItem(k), SETTINGS_STORAGE_KEY);
    const savedBeforeReload = savedRaw ? JSON.parse(savedRaw) : null;
    if (
      !savedBeforeReload ||
      Math.abs(savedBeforeReload.volumes?.master - 0.55) > 0.01 ||
      savedBeforeReload.fov !== 74 ||
      savedBeforeReload.reduceFlashes !== expectedReduceFlashes
    ) {
      throw new Error(`Settings not persisted before reload: ${savedRaw}`);
    }

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="title-screen"]:not(.is-hidden)', {
      timeout: 30000,
    });
    await page.click('[data-testid="title-settings"]');
    await page.waitForSelector('[data-testid="settings-reduce-flashes"]', {
      state: 'visible',
      timeout: 5000,
    });

    const masterValAfter = await page
      .locator('[data-testid="settings-vol-master"]')
      .evaluate((el) => Number(el.value));
    const fovValAfter = await readSettingsRangeByLabel(page, 'Field of View');
    const rfAfter = await page.locator('[data-testid="settings-reduce-flashes"]').isChecked();
    if (
      Math.abs(masterValAfter - 0.55) > 0.01 ||
      fovValAfter !== 74 ||
      rfAfter !== expectedReduceFlashes
    ) {
      throw new Error(
        `Settings mismatch after reload: master=${masterValAfter}, fov=${fovValAfter}, reduceFlashes=${rfAfter}`,
      );
    }
    console.log(
      `[e2e-m5]   persistence verified after reload: master=${masterValAfter}, fov=${fovValAfter}, reduceFlashes=${rfAfter}`,
    );

    // 6. Monsoon rain + lightning rate cap check on Marine Drive sunset
    console.log('[e2e-m5] 6/6 Verifying monsoon rain + lightning flash cap...');
    const monsoonUrl =
      `${server.baseUrl}?world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}` +
      `&tod=18.25&weather=monsoon&bm=marine-drive`;

    // 6a: reduceFlashes: true -> 0 flashes over 10.5s + screenshot
    await page.evaluate((k) => {
      const cur = JSON.parse(window.localStorage.getItem(k) || '{}');
      cur.reduceFlashes = true;
      window.localStorage.setItem(k, JSON.stringify(cur));
    }, SETTINGS_STORAGE_KEY);
    await page.goto(monsoonUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const s = window.__BAMBAIYA_STREAM_STATS__;
        const m5 = window.__BAMBAIYA_M5_STATE__;
        return Boolean(
          s &&
            s.loadedTiles > 0 &&
            m5 &&
            m5.weatherKind === 'monsoon' &&
            m5.rainIntensity > 0.5 &&
            m5.reduceFlashes === true,
        );
      },
      null,
      { timeout: 25000 },
    );

    await page.waitForTimeout(1500);
    const sunsetBytes = await captureAndVerifyPng(
      page,
      path.join(outDir, 'marine-drive-sunset-rain.png'),
    );
    console.log(
      `[e2e-m5]   captured marine-drive-sunset-rain.png (${(sunsetBytes / 1024).toFixed(1)} KB)`,
    );

    const reducedSample = await sampleLightningWindow(page, 10500);
    if (reducedSample.maxFlash !== 0) {
      throw new Error(
        `reduceFlashes=true emitted non-zero flash: maxFlash=${reducedSample.maxFlash}`,
      );
    }
    console.log(
      `[e2e-m5]   reduceFlashes=true (${reducedSample.sampleCount} samples, 10.5s): maxFlash=${reducedSample.maxFlash}`,
    );

    // 6b: reduceFlashes: false -> flash <= 0.35 and >= 4.0s apart over 12s
    await page.evaluate((k) => {
      const cur = JSON.parse(window.localStorage.getItem(k) || '{}');
      cur.reduceFlashes = false;
      window.localStorage.setItem(k, JSON.stringify(cur));
    }, SETTINGS_STORAGE_KEY);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const s = window.__BAMBAIYA_STREAM_STATS__;
        const m5 = window.__BAMBAIYA_M5_STATE__;
        return Boolean(
          s &&
            s.loadedTiles > 0 &&
            m5 &&
            m5.weatherKind === 'monsoon' &&
            m5.reduceFlashes === false,
        );
      },
      null,
      { timeout: 25000 },
    );

    const activeSample = await sampleLightningWindow(page, 12000);
    if (activeSample.maxFlash > 0.35 + 1e-6) {
      throw new Error(
        `Lightning intensity exceeded cap 0.35: maxFlash=${activeSample.maxFlash.toFixed(4)}`,
      );
    }
    for (const gapSec of activeSample.minSpacingSec) {
      if (gapSec < 3.95) {
        throw new Error(
          `Lightning flash spacing violated >= 4.0s cap: gap=${gapSec.toFixed(2)}s (onsets=${JSON.stringify(activeSample.flashOnsetsSec)})`,
        );
      }
    }
    console.log(
      `[e2e-m5]   reduceFlashes=false (${activeSample.sampleCount} samples, 12.0s): maxFlash=${activeSample.maxFlash.toFixed(3)}, onsets=${JSON.stringify(activeSample.flashOnsetsSec.map((t) => Number(t.toFixed(2))))}, gaps=${JSON.stringify(activeSample.minSpacingSec.map((g) => Number(g.toFixed(2))))}`,
    );

    const unexpectedErrors = collector.getErrors();
    if (unexpectedErrors.length > 0) {
      throw new Error(
        `Unexpected console/page errors (${unexpectedErrors.length}):\n- ${unexpectedErrors.join('\n- ')}`,
      );
    }
    console.log('[e2e-m5] PASS: all M5 E2E checks green, 0 console/WebGL errors.');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(`[e2e-m5] FAIL: ${err.message}`);
  process.exit(1);
});
