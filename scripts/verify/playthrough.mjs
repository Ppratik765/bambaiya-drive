import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_ERROR_ALLOW_LIST,
  DIST_DIR,
  REPO_ROOT,
  attachErrorCollectors,
  getFreePort,
  launchHeadlessBrowser,
  startPreviewServer,
  waitForServer,
} from './browser-harness.mjs';

const MIN_SCREENSHOT_BYTES = 4096;
const SETTINGS_STORAGE_KEY = 'bambaiya.settings';
const EXPECTED_ISSUE_URL_SUBSTR = 'github.com/Ppratik765/bambaiya-drive/issues/new';

function parseArgs(argv) {
  let world = 'world';
  let preset = 'low';
  let distDir = DIST_DIR;
  let outDir = path.join(REPO_ROOT, 'docs', 'reports', 'm6-screens');
  let skipCors = false;
  let skipGallery = false;
  let galleryOnly = false;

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
    } else if (arg === '--skip-cors') {
      skipCors = true;
    } else if (arg === '--skip-gallery') {
      skipGallery = true;
    } else if (arg === '--gallery-only') {
      galleryOnly = true;
    }
  }

  return { world, preset, distDir, outDir, skipCors, skipGallery, galleryOnly };
}

async function readM5State(page) {
  return page.evaluate(() => window.__BAMBAIYA_M5_STATE__ ?? null);
}

async function readM6State(page) {
  return page.evaluate(() => window.__BAMBAIYA_M6_STATE__ ?? null);
}

async function readDriveTelemetry(page) {
  return page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__ ?? null);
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

async function dismissControlsCardIfVisible(page) {
  const dismissBtn = page.locator('[data-testid="controls-card"]:not(.is-hidden) button');
  if ((await dismissBtn.count()) > 0) {
    await dismissBtn.first().click();
    await page.waitForTimeout(150);
  }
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
      });
    }
    await page.waitForTimeout(pollMs);
  }

  let maxFlash = 0;
  const flashOnsetsSec = [];
  let prevFlash = 0;
  for (const s of samples) {
    if (s.flash > maxFlash) maxFlash = s.flash;
    if ((prevFlash <= 0.005 && s.flash > 0.02) || s.flash - prevFlash > 0.05) {
      flashOnsetsSec.push(s.tSec);
    }
    prevFlash = s.flash;
  }

  const minSpacingSec = [];
  for (let i = 1; i < flashOnsetsSec.length; i += 1) {
    minSpacingSec.push(flashOnsetsSec[i] - flashOnsetsSec[i - 1]);
  }
  return { sampleCount: samples.length, maxFlash, flashOnsetsSec, minSpacingSec };
}

async function runPlayableAlphaFlow(browser, server, { world, preset }) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const collector = attachErrorCollectors(page, DEFAULT_ERROR_ALLOW_LIST);

  try {
    await page.addInitScript((key) => {
      if (!window.sessionStorage.getItem('__playthrough_cleared__')) {
        window.localStorage.removeItem(key);
        window.sessionStorage.setItem('__playthrough_cleared__', '1');
      }
    }, SETTINGS_STORAGE_KEY);

    const startUrl = `${server.baseUrl}?world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}`;
    console.log(`[playthrough] 1/7 Title & Credits check: ${startUrl}`);
    await page.goto(startUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="title-screen"]:not(.is-hidden)', { timeout: 30000 });

    // Credits modal + issue report link check from title screen
    await page.click('[data-testid="title-credits"]');
    await page.waitForSelector('[data-testid="credits-modal"]:not(.is-hidden)', { timeout: 5000 });
    const issueHref = await page
      .locator('[data-testid="credits-modal"] a')
      .first()
      .getAttribute('href');
    if (!issueHref || !issueHref.includes(EXPECTED_ISSUE_URL_SUBSTR)) {
      throw new Error(`Credits modal missing expected issue link: got "${issueHref}"`);
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('[data-testid="credits-modal"].is-hidden', {
      state: 'attached',
      timeout: 5000,
    });
    console.log(`[playthrough]   Credits modal verified (issue link: ${issueHref})`);

    // Click Play -> taxi spawn -> drive forward -> verify traffic & pedestrians active
    console.log('[playthrough] 2/7 Clicking Play, driving taxi & verifying traffic/pedestrians...');
    await page.click('[data-testid="title-play"]');
    await page.waitForFunction(
      () => {
        const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
        const s = window.__BAMBAIYA_STREAM_STATS__;
        const m6 = window.__BAMBAIYA_M6_STATE__;
        return Boolean(
          tel &&
            tel.mode === 'driving' &&
            s &&
            s.loadedTiles > 0 &&
            m6 &&
            m6.signalCount >= 500 &&
            m6.activeTraffic > 0 &&
            m6.activePeds > 0,
        );
      },
      null,
      { timeout: 30000 },
    );

    const startTel = await readDriveTelemetry(page);
    let maxSpeedKph = 0;
    let maxMovedM = 0;
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 14; i += 1) {
      await page.waitForTimeout(500);
      const t = await readDriveTelemetry(page);
      const m6 = await readM6State(page);
      if (t) {
        maxSpeedKph = Math.max(maxSpeedKph, t.speedKph);
        maxMovedM = Math.max(maxMovedM, Math.hypot(t.x - startTel.x, t.z - startTel.z));
      }
      if (m6) {
        if (m6.wrongWayCount !== 0) {
          throw new Error(`wrongWayCount became ${m6.wrongWayCount}`);
        }
        if (m6.pedInBuildingCount !== 0) {
          throw new Error(`pedInBuildingCount became ${m6.pedInBuildingCount}`);
        }
      }
    }
    await page.keyboard.up('KeyW');
    const m6AfterDrive = await readM6State(page);
    if (maxSpeedKph < 5 || maxMovedM < 3) {
      throw new Error(`Drive check failed: maxSpeed=${maxSpeedKph.toFixed(1)}, maxMoved=${maxMovedM.toFixed(1)}`);
    }
    console.log(
      `[playthrough]   driven maxDist=${maxMovedM.toFixed(1)}m maxSpeed=${maxSpeedKph.toFixed(1)}kph | ` +
        `traffic=${m6AfterDrive?.activeTraffic}/${m6AfterDrive?.trafficBudget} peds=${m6AfterDrive?.activePeds}/${m6AfterDrive?.pedBudget} signals=${m6AfterDrive?.signalCount}`,
    );

    // Hold Q radio wheel -> release
    console.log('[playthrough] 3/7 Testing radio wheel (hold/release Q)...');
    await page.keyboard.down('KeyQ');
    await page.waitForSelector('[data-testid="radio-wheel-backdrop"].is-open', { timeout: 5000 });
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyQ');
    await page.waitForFunction(
      () => !document.querySelector('[data-testid="radio-wheel-backdrop"]')?.classList.contains('is-open'),
      null,
      { timeout: 5000 },
    );

    // Full map M -> click road waypoint -> Esc closes cleanly without Pause
    console.log('[playthrough] 4/7 Testing full map (M) waypoint + Esc close...');
    await page.keyboard.press('KeyM');
    await page.waitForFunction(() => window.__BAMBAIYA_M5_STATE__?.isFullMapOpen === true, null, {
      timeout: 5000,
    });
    await page.waitForTimeout(250);
    const canvasBox = await page.locator('.bm-full-canvas').boundingBox();
    let routed = null;
    for (const [dx, dy] of [
      [75, -55],
      [-75, 55],
      [110, 20],
      [-110, -25],
    ]) {
      await page.mouse.click(
        canvasBox.x + canvasBox.width * 0.5 + dx,
        canvasBox.y + canvasBox.height * 0.5 + dy,
      );
      await page.waitForTimeout(200);
      const st = await readM5State(page);
      if (st?.nav?.hasWaypoint && Number(st.nav.distanceM) > 0) {
        routed = st;
        break;
      }
    }
    if (!routed) {
      throw new Error('Failed to click a routed waypoint on full map');
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const afterEsc = await readM5State(page);
    if (!afterEsc || afterEsc.isFullMapOpen || afterEsc.isPaused) {
      throw new Error(`Unexpected state after Esc closing map: ${JSON.stringify(afterEsc)}`);
    }

    // Pause -> Settings mutation -> reload -> verify persisted
    console.log('[playthrough] 5/7 Testing Pause -> Settings persistence across reload...');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__BAMBAIYA_M5_STATE__?.isPaused === true, null, {
      timeout: 5000,
    });
    await page.locator('[data-testid="pause-menu"] button', { hasText: 'Settings' }).click();
    await page.waitForSelector('[data-testid="settings-reduce-flashes"]', {
      state: 'visible',
      timeout: 5000,
    });
    await setSettingsRangeByLabel(page, 'Field of View', 76);
    const rfBox = page.locator('[data-testid="settings-reduce-flashes"]');
    const wasRf = await rfBox.isChecked();
    await rfBox.click();
    await page.waitForTimeout(150);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="title-screen"]:not(.is-hidden)', { timeout: 30000 });
    await page.click('[data-testid="title-settings"]');
    await page.waitForSelector('[data-testid="settings-reduce-flashes"]', {
      state: 'visible',
      timeout: 5000,
    });
    const fovReloaded = await readSettingsRangeByLabel(page, 'Field of View');
    const rfReloaded = await page.locator('[data-testid="settings-reduce-flashes"]').isChecked();
    if (fovReloaded !== 76 || rfReloaded !== !wasRf) {
      throw new Error(`Settings reload mismatch: fov=${fovReloaded}, reduceFlashes=${rfReloaded}`);
    }

    // Monsoon rain reduceFlashes cap check
    console.log('[playthrough] 6/7 Verifying monsoon rain reduceFlashes cap...');
    const monsoonUrl =
      `${server.baseUrl}?world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}` +
      `&tod=18.25&weather=monsoon&bm=marine-drive`;
    await page.evaluate((k) => {
      const cur = JSON.parse(window.localStorage.getItem(k) || '{}');
      cur.reduceFlashes = true;
      window.localStorage.setItem(k, JSON.stringify(cur));
    }, SETTINGS_STORAGE_KEY);
    await page.goto(monsoonUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () =>
        Boolean(
          window.__BAMBAIYA_STREAM_STATS__?.loadedTiles > 0 &&
            window.__BAMBAIYA_M5_STATE__?.weatherKind === 'monsoon' &&
            window.__BAMBAIYA_M5_STATE__?.reduceFlashes === true,
        ),
      null,
      { timeout: 25000 },
    );
    const rfTrueStats = await sampleLightningWindow(page, 10200);
    if (rfTrueStats.maxFlash !== 0) {
      throw new Error(`reduceFlashes=true had maxFlash=${rfTrueStats.maxFlash}`);
    }

    await page.evaluate((k) => {
      const cur = JSON.parse(window.localStorage.getItem(k) || '{}');
      cur.reduceFlashes = false;
      window.localStorage.setItem(k, JSON.stringify(cur));
    }, SETTINGS_STORAGE_KEY);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () =>
        Boolean(
          window.__BAMBAIYA_STREAM_STATS__?.loadedTiles > 0 &&
            window.__BAMBAIYA_M5_STATE__?.weatherKind === 'monsoon' &&
            window.__BAMBAIYA_M5_STATE__?.reduceFlashes === false,
        ),
      null,
      { timeout: 25000 },
    );
    const rfFalseStats = await sampleLightningWindow(page, 10500);
    if (rfFalseStats.maxFlash > 0.35 + 1e-6) {
      throw new Error(`reduceFlashes=false exceeded 0.35: ${rfFalseStats.maxFlash}`);
    }
    for (const gap of rfFalseStats.minSpacingSec) {
      if (gap < 3.95) {
        throw new Error(`Flash gap < 4.0s: ${gap.toFixed(2)}s`);
      }
    }
    console.log(
      `[playthrough]   monsoon caps OK (rf=true max=${rfTrueStats.maxFlash}; rf=false max=${rfFalseStats.maxFlash.toFixed(3)}, onsets=${JSON.stringify(rfFalseStats.flashOnsetsSec.map((t) => Number(t.toFixed(2))))})`,
    );

    const errors = collector.getErrors();
    if (errors.length > 0) {
      throw new Error(`Console/WebGL errors during Playable Alpha flow:\n- ${errors.join('\n- ')}`);
    }
  } finally {
    await context.close();
  }
}

async function runSecondOriginCorsTest(browser, server, { distDir, preset }) {
  console.log('[playthrough] 7/7 Running second-origin CORS load + cold/warm metrics...');
  const worldDir = path.join(distDir, 'world');
  const mapDir = path.join(distDir, 'map');
  if (!fs.existsSync(path.join(worldDir, 'manifest.json'))) {
    throw new Error(`CORS worldDir missing manifest.json: ${worldDir}`);
  }
  const corsPort = await getFreePort();
  const corsScript = path.join(REPO_ROOT, 'scripts', 'deploy', 'serve-world-cors.mjs');
  const corsProc = spawn(
    process.execPath,
    [corsScript, `--port=${corsPort}`, `--world-dir=${worldDir}`, `--map-dir=${mapDir}`],
    { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
  );

  let corsLogs = '';
  corsProc.stdout.on('data', (d) => {
    corsLogs += d.toString();
  });
  corsProc.stderr.on('data', (d) => {
    corsLogs += d.toString();
  });

  const remoteWorldUrl = `http://127.0.0.1:${corsPort}/world`;
  const remoteMapUrl = `http://127.0.0.1:${corsPort}/map`;
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  try {
    await waitForServer(`${remoteWorldUrl}/manifest.json`, 10000);
    const page = await context.newPage();
    const collector = attachErrorCollectors(page, DEFAULT_ERROR_ALLOW_LIST);

    let coldBytes = 0;
    let remoteOkCount = 0;
    let measuringCold = true;
    page.on('response', async (res) => {
      if (!measuringCold) return;
      const url = res.url();
      if (url.startsWith(remoteWorldUrl) || url.startsWith(remoteMapUrl)) {
        if (res.ok()) remoteOkCount += 1;
      }
      try {
        const buf = await res.body();
        coldBytes += buf.byteLength;
      } catch {
        const lenHdr = res.headers()['content-length'];
        if (lenHdr) coldBytes += Number(lenHdr) || 0;
      }
    });

    const targetUrl =
      `${server.baseUrl}?world=${encodeURIComponent(remoteWorldUrl)}` +
      `&preset=${encodeURIComponent(preset)}&autostart=1`;

    const coldStartMs = Date.now();
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const s = window.__BAMBAIYA_STREAM_STATS__;
        const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
        const m6 = window.__BAMBAIYA_M6_STATE__;
        return Boolean(s && s.loadedTiles > 0 && tel && tel.mode === 'driving' && m6);
      },
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(400);
    measuringCold = false;
    const coldMs = Date.now() - coldStartMs;

    const m6Cors = await readM6State(page);
    if (
      !m6Cors ||
      m6Cors.worldBaseUrl !== remoteWorldUrl ||
      m6Cors.mapBaseUrl !== remoteMapUrl ||
      remoteOkCount <= 0
    ) {
      throw new Error(
        `CORS base URL mismatch or zero remote fetches: m6=${JSON.stringify(m6Cors)}, remoteOk=${remoteOkCount}`,
      );
    }

    // Warm/cached second visit on same browser context
    const warmStartMs = Date.now();
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const s = window.__BAMBAIYA_STREAM_STATS__;
        const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
        return Boolean(s && s.loadedTiles > 0 && tel && tel.mode === 'driving');
      },
      null,
      { timeout: 30000 },
    );
    const warmMs = Date.now() - warmStartMs;

    const errors = collector.getErrors();
    if (errors.length > 0) {
      throw new Error(`CORS test errors:\n- ${errors.join('\n- ')}`);
    }

    const startViewMb = coldBytes / (1024 * 1024);
    console.log(
      `[playthrough]   CORS OK (${remoteOkCount} remote 200s): worldBaseUrl=${m6Cors.worldBaseUrl} | ` +
        `startViewDownload=${startViewMb.toFixed(2)} MB | coldReady=${coldMs} ms | cachedReload=${warmMs} ms`,
    );
    return {
      worldBaseUrl: m6Cors.worldBaseUrl,
      mapBaseUrl: m6Cors.mapBaseUrl,
      remoteOkCount,
      startViewMb: Number(startViewMb.toFixed(2)),
      coldMs,
      warmMs,
    };
  } catch (err) {
    throw new Error(`${err.message}\nCORS server logs:\n${corsLogs}`);
  } finally {
    await context.close();
    corsProc.kill();
  }
}

async function captureM6Gallery(browser, server, { world, preset, outDir }) {
  console.log(`[playthrough] Capturing M6 screenshot gallery in ${outDir}...`);
  fs.mkdirSync(outDir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const collector = attachErrorCollectors(page, DEFAULT_ERROR_ALLOW_LIST);

  try {
    // 1. gateway-pedestrians.png (use Title -> Play at default Gateway spawn so colliders are ready)
    const gwUrl =
      `${server.baseUrl}?world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}` +
      `&tod=10.5&weather=clear`;
    await page.goto(gwUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="title-screen"]:not(.is-hidden)', { timeout: 30000 });
    await page.click('[data-testid="title-play"]');
    await page.waitForFunction(
      () =>
        Boolean(
          window.__BAMBAIYA_STREAM_STATS__?.loadedTiles >= 6 &&
            window.__BAMBAIYA_M6_STATE__?.activePeds > 0 &&
            window.__BAMBAIYA_DRIVE_TELEMETRY__?.mode === 'driving',
        ),
      null,
      { timeout: 30000 },
    );
    await dismissControlsCardIfVisible(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1600);
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(800);
    const gwBytes = await captureAndVerifyPng(page, path.join(outDir, 'gateway-pedestrians.png'));
    console.log(`[playthrough]   gateway-pedestrians.png (${(gwBytes / 1024).toFixed(1)} KB)`);

    // Helper for Marine Drive driving captures (enter taxi if on foot, drive forward briefly)
    const driveMarineScene = async (tod, weather, filename, ensureHeadlights = false) => {
      const url =
        `${server.baseUrl}?world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}` +
        `&mode=drive&autostart=1&bm=marine-drive&tod=${tod}&weather=${weather}`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(
        () =>
          Boolean(
            window.__BAMBAIYA_STREAM_STATS__?.loadedTiles >= 6 &&
              window.__BAMBAIYA_M6_STATE__?.activeTraffic > 0 &&
              window.__BAMBAIYA_DRIVE_TELEMETRY__,
          ),
        null,
        { timeout: 30000 },
      );
      await dismissControlsCardIfVisible(page);
      const tel0 = await readDriveTelemetry(page);
      if (tel0?.mode === 'on_foot') {
        await page.keyboard.press('KeyF');
        await page.waitForFunction(() => window.__BAMBAIYA_DRIVE_TELEMETRY__?.mode === 'driving', null, {
          timeout: 5000,
        });
      }
      if (ensureHeadlights) {
        const telH = await readDriveTelemetry(page);
        if (telH && !telH.headlightsOn) {
          await page.keyboard.press('KeyH');
          await page.waitForTimeout(150);
        }
      }
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(2200);
      await page.keyboard.up('KeyW');
      const shotBytes = await captureAndVerifyPng(page, path.join(outDir, filename));
      console.log(`[playthrough]   ${filename} (${(shotBytes / 1024).toFixed(1)} KB)`);
    };

    await driveMarineScene('11.0', 'clear', 'marine-drive-traffic.png', false);
    await driveMarineScene('16.5', 'monsoon', 'monsoon-rain-drive.png', false);
    await driveMarineScene('21.5', 'clear', 'marine-drive-night.png', true);

    const errors = collector.getErrors();
    if (errors.length > 0) {
      throw new Error(`Gallery errors:\n- ${errors.join('\n- ')}`);
    }
  } finally {
    await context.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(opts.distDir, 'index.html'))) {
    throw new Error(`distDir missing index.html: ${opts.distDir}`);
  }

  const server = await startPreviewServer({ distDir: opts.distDir });
  const browser = await launchHeadlessBrowser();

  try {
    let corsMetrics = null;
    if (!opts.galleryOnly) {
      await runPlayableAlphaFlow(browser, server, opts);
      if (!opts.skipCors) {
        corsMetrics = await runSecondOriginCorsTest(browser, server, opts);
      }
    }
    if (!opts.skipGallery) {
      await captureM6Gallery(browser, server, opts);
    }
    console.log('[playthrough] PASS: Playable Alpha E2E + CORS + M6 gallery green.');
    if (corsMetrics) {
      console.log(`[playthrough] CORS summary: ${JSON.stringify(corsMetrics)}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(`[playthrough] FAIL: ${err.message}`);
  process.exit(1);
});
