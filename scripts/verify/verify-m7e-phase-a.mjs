import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'web');
const DEFAULT_DIST_DIR = process.env.BAMBAIYA_DIST_DIR
  ? path.resolve(process.env.BAMBAIYA_DIST_DIR)
  : path.join(WEB_DIR, 'dist');

const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright-core');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gz': 'application/gzip',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.hdr': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

const VIEWS = [
  { name: 'gateway', bm: 'gateway' },
  { name: 'marine-drive', bm: 'marine-drive-night' },
  { name: 'csmt', bm: 'csmt' },
  { name: 'oval-maidan', bm: 'oval-maidan' },
  { name: 'worli-seaface', bm: 'worli-seaface' },
  { name: 'kemps-corner', bm: 'kemps-flyover' },
];

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const absRoot = path.resolve(rootDir);
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let rel = decodeURIComponent(reqUrl.pathname);
      if (rel === '/') rel = '/index.html';
      const candidate = path.resolve(absRoot, rel.replace(/^\/+/, ''));
      if (!candidate.startsWith(absRoot)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(candidate).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      fs.createReadStream(candidate).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

function parseArgs(argv) {
  let distDir = DEFAULT_DIST_DIR;
  let outDir = path.join(REPO_ROOT, 'docs', 'reports', 'm7e-screens', 'phase-a');
  let jsonOut = null;
  let driveOnly = false;
  for (const a of argv) {
    if (a.startsWith('--dist-dir=')) distDir = path.resolve(a.slice('--dist-dir='.length));
    else if (a.startsWith('--out-dir=')) outDir = path.resolve(a.slice('--out-dir='.length));
    else if (a.startsWith('--json-out=')) jsonOut = path.resolve(a.slice('--json-out='.length));
    else if (a === '--drive-only') driveOnly = true;
  }
  return { distDir, outDir, jsonOut, driveOnly };
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function attachCollectors(page) {
  const fatalErrors = [];
  const shaderWarnings = [];
  const radioCorsIgnored = [];

  const classify = (text) => {
    if (/cloudfront\.net.*\.m3u8|net::ERR_FAILED/i.test(text)) {
      radioCorsIgnored.push(text);
      return;
    }
    if (/warning X\d+:/i.test(text)) {
      shaderWarnings.push(text);
      return;
    }
    fatalErrors.push(text);
  };

  page.on('pageerror', (err) => classify(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (type === 'error') {
      classify(`console.error: ${text}`);
    } else if (
      type === 'warning' &&
      /(webgl|glsl|shader|program info log|warning X\d+|gl_|framebuffer|context lost)/i.test(text)
    ) {
      classify(`console.warn(webgl): ${text}`);
    }
  });

  return {
    clear: () => {
      fatalErrors.length = 0;
      shaderWarnings.length = 0;
      radioCorsIgnored.length = 0;
    },
    snapshot: () => ({
      fatalErrors: [...fatalErrors],
      shaderWarnings: [...shaderWarnings],
      radioCorsIgnored: [...radioCorsIgnored],
    }),
  };
}

async function waitForEnvIdle(page, timeoutMs = 45000) {
  await page.waitForFunction(
    () => {
      const s = window.__BAMBAIYA_ENV_STATE__;
      return Boolean(s && s.ready === true && s.filesWanted === 0);
    },
    null,
    { timeout: timeoutMs },
  );
  await page.waitForTimeout(800);
}

async function waitForLegacyIdle(page, timeoutMs = 30000) {
  await page
    .waitForFunction(
      () => {
        const s = window.__BAMBAIYA_STREAM_STATS__;
        return Boolean(s && s.loadedTiles > 0 && s.loadingTiles === 0 && s.queueLength === 0);
      },
      null,
      { timeout: timeoutMs },
    )
    .catch(async () => {
      await page.waitForFunction(
        () => Boolean(window.__BAMBAIYA_STREAM_STATS__?.loadedTiles > 0),
        null,
        { timeout: 10000 },
      );
    });
  await page.waitForTimeout(700);
}

async function dismissControlsCard(page) {
  const btn = page.locator('[data-testid="controls-card"]:not(.is-hidden) button');
  if ((await btn.count()) > 0) {
    await btn.first().click();
    await page.waitForTimeout(150);
  }
}

async function measureRaf(page, durationMs = 5000) {
  return page.evaluate(
    (dur) =>
      new Promise((resolve) => {
        const deltas = [];
        let last = performance.now();
        const start = last;
        const step = (now) => {
          deltas.push(now - last);
          last = now;
          if (now - start >= dur) {
            const st = window.__BAMBAIYA_ENV_STATE__ ?? null;
            resolve({ deltas, envState: st });
          } else {
            requestAnimationFrame(step);
          }
        };
        requestAnimationFrame(step);
      }),
    durationMs,
  );
}

async function main() {
  const { distDir, outDir, jsonOut, driveOnly } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`Missing dist index.html at ${distDir}`);
  }
  fs.mkdirSync(outDir, { recursive: true });

  const server = await startStaticServer(distDir);
  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  });

  const report = {
    distDir,
    unmaskedRenderer: null,
    envStateCheck: null,
    driveCheck: null,
    flyovers: {},
    rafBench: {},
    memoryLeakCheck: null,
    screenshots: [],
    errors: [],
    shaderWarnings: [],
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const collector = attachCollectors(page);

    // 1. Query UNMASKED_RENDERER_WEBGL + Integrated Drive Mode Check + Teleport Rule F + Flyovers
    const driveUrl = `${server.baseUrl}/?env=on&bypassTitle=1&autostart=1&world=world&preset=low`;
    console.log(`[m7e] 1/5 Integrated drive mode: ${driveUrl}`);
    await page.goto(driveUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(
      () => {
        const e = window.__BAMBAIYA_ENV_STATE__;
        const t = window.__BAMBAIYA_DRIVE_TELEMETRY__;
        return Boolean(e && e.ready === true && e.filesWanted === 0 && t && t.mode === 'driving');
      },
      null,
      { timeout: 60000 },
    );
    await page.waitForTimeout(800);

    const probeInfo = await page.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      let unmasked = 'unavailable';
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        unmasked = dbg
          ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : String(gl.getParameter(gl.RENDERER));
      }
      return {
        unmasked,
        env: window.__BAMBAIYA_ENV_STATE__,
        tel: window.__BAMBAIYA_DRIVE_TELEMETRY__,
      };
    });
    report.unmaskedRenderer = probeInfo.unmasked;
    report.envStateCheck = probeInfo.env;
    console.log(`[m7e]   UNMASKED_RENDERER_WEBGL = ${probeInfo.unmasked}`);
    console.log(
      `[m7e]   envState: ready=${probeInfo.env?.ready}, singleThree=${probeInfo.env?.singleThreeInstance}, visualsEnabled=${probeInfo.env?.visualsEnabled}, envFlatMode=${probeInfo.env?.envFlatMode}`,
    );

    if (
      !probeInfo.env?.ready ||
      !probeInfo.env?.singleThreeInstance ||
      probeInfo.env?.visualsEnabled !== false ||
      probeInfo.env?.envFlatMode !== true
    ) {
      throw new Error(`Invalid env state: ${JSON.stringify(probeInfo.env)}`);
    }

    await dismissControlsCard(page);
    const startPos = probeInfo.tel;
    await page.keyboard.down('KeyW');
    let maxSpeed = 0;
    for (let i = 0; i < 16; i += 1) {
      await page.waitForTimeout(500);
      const t = await page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__);
      if (t && t.speedKph > maxSpeed) maxSpeed = t.speedKph;
    }
    await page.keyboard.up('KeyW');
    const endPos = await page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__);
    const movedM = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);
    const gwPath = path.join(outDir, 'drive-gateway.png');
    await page.screenshot({ path: gwPath });
    report.driveCheck = {
      startY: Number(startPos.y.toFixed(2)),
      movedM: Number(movedM.toFixed(1)),
      maxSpeedKph: Number(maxSpeed.toFixed(1)),
      y: Number(endPos.y.toFixed(2)),
      file: path.relative(REPO_ROOT, gwPath).replace(/\\/g, '/'),
    };
    console.log(
      `[m7e]   driven dist=${movedM.toFixed(1)}m maxSpeed=${maxSpeed.toFixed(1)}kph startY=${startPos.y.toFixed(2)}m endY=${endPos.y.toFixed(2)}m`,
    );
    if (startPos.y < 0.3 || endPos.y < 0.3 || movedM < 3 || maxSpeed <= 10) {
      throw new Error(
        `Drive check failed gate (startY>=0.3, endY>=0.3, movedM>=3, maxSpeed>10): ${JSON.stringify(report.driveCheck)}`,
      );
    }

    // 2. Flyover checks (Kemps Corner Flyover + JJ Flyover via Pause Teleport)
    for (const [label, key, outName] of [
      ['Kemps Corner Flyover', 'kemps', 'drive-kemps-flyover.png'],
      ['JJ Flyover', 'jj', 'drive-jj-flyover.png'],
    ]) {
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-testid="pause-menu"]:not(.is-hidden)', { timeout: 5000 });
      await page.locator('[data-testid="pause-teleport-list"] button', { hasText: label }).click();
      await page.waitForTimeout(1500);
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(2200);
      await page.keyboard.up('KeyW');
      await page.waitForTimeout(400);
      const telFly = await page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__);
      const outPath = path.join(outDir, outName);
      await page.screenshot({ path: outPath });
      report.flyovers[key] = {
        x: Number(telFly.x.toFixed(1)),
        y: Number(telFly.y.toFixed(2)),
        z: Number(telFly.z.toFixed(1)),
        speedKph: Number(telFly.speedKph.toFixed(1)),
        file: path.relative(REPO_ROOT, outPath).replace(/\\/g, '/'),
      };
      console.log(`[m7e]   flyover ${label}: pos=(${telFly.x.toFixed(1)}, ${telFly.y.toFixed(2)}, ${telFly.z.toFixed(1)}) speed=${telFly.speedKph.toFixed(1)}kph`);
      if (telFly.y < 0.3) {
        throw new Error(`Flyover ${label} dropped below ground y=${telFly.y.toFixed(2)}m`);
      }
    }

    if (driveOnly) {
      const adUrl = `${server.baseUrl}/?env=on&autodrive=gateway-marine-worli&world=world&preset=low`;
      console.log(`[m7e]   checking autodrive: ${adUrl}`);
      await page.goto(adUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForFunction(
        () => {
          const e = window.__BAMBAIYA_ENV_STATE__;
          const t = window.__BAMBAIYA_DRIVE_TELEMETRY__;
          return Boolean(e && e.ready && t && t.mode === 'driving');
        },
        null,
        { timeout: 60000 },
      );
      await page.waitForTimeout(6000);
      const adTel = await page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__);
      report.autodriveCheck = {
        distanceTraveledM: Number(adTel.distanceTraveledM.toFixed(1)),
        speedKph: Number(adTel.speedKph.toFixed(1)),
        y: Number(adTel.y.toFixed(2)),
        tunnels: adTel.tunnelCount,
        flyOff: adTel.flyOffCount,
      };
      console.log(`[m7e]   autodrive 6s: ${JSON.stringify(report.autodriveCheck)}`);
      const driveSnap = collector.snapshot();
      report.errors.push(...driveSnap.fatalErrors);
      report.shaderWarnings.push(...driveSnap.shaderWarnings);
      report.errors = [...new Set(report.errors)];
      report.shaderWarnings = [...new Set(report.shaderWarnings)];
      if (jsonOut) {
        fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
        fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));
      }
      if (report.errors.length > 0) {
        throw new Error(`Fatal runtime/WebGL errors:\n- ${report.errors.join('\n- ')}`);
      }
      console.log('[m7e] PASS: drive-only check green, 0 fatal errors.');
      return;
    }

    // 3. Rule F memory check: 10 landmark teleports across map
    console.log('[m7e] 2/5 Rule F memory check across 10 teleports...');
    const lmCount = await page.locator('[data-testid="pause-teleport-list"] button').count().catch(() => 0);
    await page.keyboard.press('Escape');
    await page.waitForSelector('[data-testid="pause-menu"]:not(.is-hidden)', { timeout: 5000 });
    const btnCount = await page.locator('[data-testid="pause-teleport-list"] button').count();
    await page.keyboard.press('Escape');
    const memTrace = [];
    for (let i = 0; i < 10; i += 1) {
      const idx = i % btnCount;
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-testid="pause-menu"]:not(.is-hidden)', { timeout: 5000 });
      const btn = page.locator('[data-testid="pause-teleport-list"] button').nth(idx);
      const name = (await btn.textContent())?.trim() ?? `lm-${idx}`;
      await btn.click();
      await waitForEnvIdle(page, 25000);
      const st = await page.evaluate(() => window.__BAMBAIYA_ENV_STATE__);
      memTrace.push({
        step: i + 1,
        landmark: name,
        geometries: st?.geometries ?? 0,
        textures: st?.textures ?? 0,
        calls: st?.calls ?? 0,
        triangles: st?.triangles ?? 0,
      });
    }
    report.memoryLeakCheck = {
      first: memTrace[0],
      tenth: memTrace[memTrace.length - 1],
      trace: memTrace,
    };
    console.log(
      `[m7e]   Rule F: #1 geom=${memTrace[0].geometries} tex=${memTrace[0].textures} -> #10 geom=${memTrace[9].geometries} tex=${memTrace[9].textures}`,
    );

    const driveIssues = collector.snapshot();
    report.errors.push(...driveIssues.fatalErrors);
    report.shaderWarnings.push(...driveIssues.shaderWarnings);

    // 4. Real RAF benchmark at Low + Medium (Gateway dusk-rain)
    console.log('[m7e] 3/5 Measuring real RAF frame times at gateway dusk-rain...');
    for (const preset of ['low', 'medium']) {
      collector.clear();
      const url = `${server.baseUrl}/?env=on&mode=fly&world=world&preset=${preset}&bm=gateway&tod=19.0&weather=drizzle`;
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await waitForEnvIdle(page, 45000);
      const { deltas, envState } = await measureRaf(page, 5000);
      const sorted = [...deltas].sort((a, b) => a - b);
      const p50 = percentile(sorted, 0.5);
      const p95 = percentile(sorted, 0.95);
      const avgMs = deltas.reduce((a, b) => a + b, 0) / Math.max(deltas.length, 1);
      report.rafBench[preset] = {
        frames: deltas.length,
        avgFps: Number((1000 / Math.max(avgMs, 0.01)).toFixed(1)),
        p50Ms: Number(p50.toFixed(2)),
        p95Ms: Number(p95.toFixed(2)),
        calls: envState?.calls ?? 0,
        triangles: envState?.triangles ?? 0,
        geometries: envState?.geometries ?? 0,
        textures: envState?.textures ?? 0,
      };
      const snap = collector.snapshot();
      report.errors.push(...snap.fatalErrors);
      report.shaderWarnings.push(...snap.shaderWarnings);
      console.log(
        `[m7e]   RAF [${preset}]: avgFps=${report.rafBench[preset].avgFps} p50=${p50.toFixed(2)}ms p95=${p95.toFixed(2)}ms calls=${envState?.calls} tris=${envState?.triangles} geom=${envState?.geometries} tex=${envState?.textures}`,
      );
    }

    // 5. Capture 6 views x (env=on dusk, env=on day, env=off dusk)
    console.log('[m7e] 4/5 Capturing 6 views x 3 modes (18 screenshots)...');
    for (const view of VIEWS) {
      for (const cfg of [
        { tag: 'env-on-dusk', env: 'on', tod: '19.0', weather: 'drizzle' },
        { tag: 'env-on-day', env: 'on', tod: '10.5', weather: 'clear' },
        { tag: 'env-off-dusk', env: 'off', tod: '19.0', weather: 'drizzle' },
      ]) {
        collector.clear();
        const url = `${server.baseUrl}/?env=${cfg.env}&mode=fly&world=world&preset=low&bm=${view.bm}&tod=${cfg.tod}&weather=${cfg.weather}`;
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        if (cfg.env === 'on') {
          await waitForEnvIdle(page, 45000);
        } else {
          await waitForLegacyIdle(page, 30000);
        }
        const filename = `${cfg.tag}-${view.name}.png`;
        const filePath = path.join(outDir, filename);
        await page.screenshot({ path: filePath });
        const stats = await page.evaluate((isEnv) => {
          return isEnv ? window.__BAMBAIYA_ENV_STATE__ : window.__BAMBAIYA_STREAM_STATS__;
        }, cfg.env === 'on');
        const snap = collector.snapshot();
        report.errors.push(...snap.fatalErrors);
        report.shaderWarnings.push(...snap.shaderWarnings);
        report.screenshots.push({
          view: view.name,
          mode: cfg.tag,
          file: filename,
          bytes: fs.statSync(filePath).size,
          errs: snap.fatalErrors.length,
          stats,
        });
        console.log(
          `[m7e]   ${filename} (${(fs.statSync(filePath).size / 1024).toFixed(1)} KB, errs=${snap.fatalErrors.length})`,
        );
      }
    }

    report.errors = [...new Set(report.errors)];
    report.shaderWarnings = [...new Set(report.shaderWarnings)];

    if (jsonOut) {
      fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
      fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));
    }

    console.log(`[m7e] 5/5 Summary: fatalErrors=${report.errors.length}, shaderWarnings=${report.shaderWarnings.length}`);
    if (report.errors.length > 0) {
      throw new Error(`Fatal runtime/WebGL errors (${report.errors.length}):\n- ${report.errors.join('\n- ')}`);
    }
    console.log('[m7e] PASS: all M7E Phase A checks complete.');
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error(`[m7e] FAIL: ${err.message}`);
  process.exit(1);
});
