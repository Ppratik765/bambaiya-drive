import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'web');
const DIST_DIR = path.join(WEB_DIR, 'dist');
const OUT_DIR = path.join(REPO_ROOT, 'docs/reports/m7e-screens/final');
const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright-core');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.hdr': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

function findChrome() {
  return [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].find((p) => fs.existsSync(p));
}

function startServer(rootDir, host = '127.0.0.1', cacheMaxAge = 3600) {
  return new Promise((resolve) => {
    const absRoot = path.resolve(rootDir);
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', `http://${host}`);
      let rel = decodeURIComponent(reqUrl.pathname);
      if (rel === '/') rel = '/index.html';
      const candidate = path.resolve(absRoot, rel.replace(/^\/+/, ''));
      if (!candidate.startsWith(absRoot) || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      const ext = path.extname(candidate).toLowerCase();
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      if (rel.startsWith('/env/data/') || rel.startsWith('/assets/')) {
        res.setHeader('Cache-Control', `public, max-age=${cacheMaxAge}`);
      } else {
        res.setHeader('Cache-Control', 'no-cache');
      }
      fs.createReadStream(candidate).pipe(res);
    });
    server.listen(0, host, () => {
      resolve({
        url: `http://${host}:${server.address().port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

function pct(sorted, p) {
  if (!sorted.length) return 0;
  return +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(2);
}

async function sampleRaf(page, durationMs = 5000) {
  return await page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const samples = [];
        const t0 = performance.now();
        let last = t0;
        function step(now) {
          samples.push(now - last);
          last = now;
          if (now - t0 >= ms) {
            samples.sort((a, b) => a - b);
            const avg = samples.reduce((s, x) => s + x, 0) / Math.max(1, samples.length);
            const env = window.__BAMBAIYA_ENV_STATE__;
            const tel = window.__BAMBAIYA_DRIVE_TELEMETRY__;
            resolve({
              frames: samples.length,
              avgFps: +(1000 / Math.max(0.001, avg)).toFixed(1),
              p50Ms: +samples[Math.floor(samples.length * 0.5)].toFixed(2),
              p95Ms: +samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.95))].toFixed(2),
              maxMs: +samples[samples.length - 1].toFixed(2),
              hitchesOver50Ms: samples.filter((x) => x > 50).length,
              calls: env?.calls ?? 0,
              triangles: env?.triangles ?? 0,
              geometries: env?.geometries ?? 0,
              textures: env?.textures ?? 0,
              distanceTraveledM: tel?.distanceTraveledM ?? 0,
              wrongWayCount: window.__BAMBAIYA_M6_STATE__?.wrongWayCount ?? 0,
              pedInBuildingCount: window.__BAMBAIYA_M6_STATE__?.pedInBuildingCount ?? 0,
              tunnelCount: tel?.tunnelCount ?? 0,
              flyOffCount: tel?.flyOffCount ?? 0,
            });
            return;
          }
          requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }),
    durationMs,
  );
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const srv = await startServer(DIST_DIR, '127.0.0.1', 86400);
  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  const result = {
    unmaskedRenderer: null,
    singleThreeInstance: false,
    tiers: {},
    loadTimes: {},
    creditsAndRadio: {},
    memoryCheck: {},
    hitchDrive60s: null,
    errors: [],
  };

  try {
    // 1. Cold & cached start times (warmup gate + Press to Start)
    const ctx1 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p1 = await ctx1.newPage();
    p1.on('pageerror', (e) => result.errors.push(e.message));

    const tCold = Date.now();
    await p1.goto(`${srv.url}/?env=on&world=world&preset=low`, { waitUntil: 'domcontentloaded' });
    await p1.waitForFunction(() => Boolean(window.__BAMBAIYA_ENV_STATE__?.ready), null, { timeout: 60000 });
    const readyMs = Date.now() - tCold;
    await p1.waitForFunction(() => Boolean(window.__BAMBAIYA_ENV_STATE__?.warmupReady), null, { timeout: 60000 }).catch(() => {});
    const coldWarmupMs = Date.now() - tCold;

    const envMeta = await p1.evaluate(() => ({
      gl: window.__BAMBAIYA_ENV_STATE__?.glRenderer,
      singleThree: window.__BAMBAIYA_ENV_STATE__?.singleThreeInstance,
    }));
    result.unmaskedRenderer = envMeta.gl;
    result.singleThreeInstance = Boolean(envMeta.singleThree);

    // Check title Credits modal opens cleanly
    const creditsBtn = p1.locator('[data-testid="title-credits"], button:has-text("Credits")').first();
    let titleCreditsOk = false;
    if ((await creditsBtn.count()) > 0 && (await creditsBtn.isVisible().catch(() => false))) {
      await creditsBtn.click().catch(() => {});
      await p1.waitForTimeout(200);
      titleCreditsOk = (await p1.locator(':text("flyaroundbkk")').count()) > 0;
    }

    // Cached reload
    const tCached = Date.now();
    await p1.goto(`${srv.url}/?env=on&world=world&preset=low`, { waitUntil: 'domcontentloaded' });
    await p1.waitForFunction(() => Boolean(window.__BAMBAIYA_ENV_STATE__?.ready), null, { timeout: 60000 });
    const cachedReadyMs = Date.now() - tCached;
    await p1.waitForFunction(() => Boolean(window.__BAMBAIYA_ENV_STATE__?.warmupReady), null, { timeout: 60000 }).catch(() => {});
    const cachedWarmupMs = Date.now() - tCached;

    result.loadTimes = {
      localhostColdReadyMs: readyMs,
      localhostColdWarmupMs: coldWarmupMs,
      localhostCachedReadyMs: cachedReadyMs,
      localhostCachedWarmupMs: cachedWarmupMs,
    };
    result.creditsAndRadio.titleCreditsShowsFlyaroundbkk = titleCreditsOk;
    await ctx1.close();

    // 2. Per-tier RAF bench (gateway dusk-rain, 5s each)
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p2 = await ctx2.newPage();
    for (const tier of ['low', 'medium', 'high']) {
      await p2.goto(`${srv.url}/?env=on&mode=fly&world=world&preset=${tier}&bm=gateway&tod=19.0&weather=drizzle`, {
        waitUntil: 'domcontentloaded',
      });
      await p2.waitForFunction(
        () => window.__BAMBAIYA_ENV_STATE__?.ready === true && window.__BAMBAIYA_ENV_STATE__?.filesWanted === 0,
        null,
        { timeout: 60000 },
      );
      await p2.waitForTimeout(1000);
      result.tiers[tier] = await sampleRaf(p2, 5000);
      console.log(`[final] tier=${tier} ${JSON.stringify(result.tiers[tier])}`);
    }

    // 3. Rule F memory check (10 teleports across landmarks)
    const bms = ['gateway', 'taj', 'csmt', 'oval-maidan', 'marine-drive-night', 'haji-ali', 'worli-seaface', 'wankhede', 'racecourse', 'kemps-flyover'];
    const memTrace = [];
    for (const bm of bms) {
      await p2.goto(`${srv.url}/?env=on&mode=fly&world=world&preset=low&bm=${bm}`, { waitUntil: 'domcontentloaded' });
      await p2.waitForFunction(
        () => window.__BAMBAIYA_ENV_STATE__?.ready === true && window.__BAMBAIYA_ENV_STATE__?.filesWanted === 0,
        null,
        { timeout: 60000 },
      );
      await p2.waitForTimeout(400);
      const m = await p2.evaluate(() => ({
        geom: window.__BAMBAIYA_ENV_STATE__?.geometries ?? 0,
        tex: window.__BAMBAIYA_ENV_STATE__?.textures ?? 0,
      }));
      memTrace.push({ bm, ...m });
    }
    result.memoryCheck = { first: memTrace[0], last: memTrace[memTrace.length - 1], trace: memTrace };

    // 4. Post-start autodrive hitch test (60s live)
    await p2.goto(`${srv.url}/?env=on&autodrive=gateway-marine-worli&world=world&preset=low&tod=19.0&weather=drizzle`, {
      waitUntil: 'domcontentloaded',
    });
    await p2.waitForFunction(
      () => window.__BAMBAIYA_ENV_STATE__?.ready === true && window.__BAMBAIYA_DRIVE_TELEMETRY__?.mode === 'driving',
      null,
      { timeout: 60000 },
    );
    await p2.waitForTimeout(1500);
    result.hitchDrive60s = await sampleRaf(p2, 60000);
    console.log('[final] hitchDrive60s=' + JSON.stringify(result.hitchDrive60s));
    await ctx2.close();

    // Verify radio manifest honesty directly
    const stations = JSON.parse(fs.readFileSync(path.join(WEB_DIR, 'public/stations.json'), 'utf8'));
    result.creditsAndRadio.hasChennaiRelayLabel = stations.stations.some((s) => s.name === 'Radio City Chennai (relay)');
    result.creditsAndRadio.noMumbaiRadioCity911 = !stations.stations.some(
      (s) => /radio city/i.test(s.name) && s.frequency_mhz === 91.1 && /mumbai/i.test(s.region),
    );
    result.creditsAndRadio.webRadioCount = stations.stations.filter(
      (s) => /^web/i.test(s.region) || s.frequency_mhz < 87.5,
    ).length;

    fs.writeFileSync(path.join(OUT_DIR, 'final-metrics.json'), JSON.stringify(result, null, 2));
    console.log('[final] DONE ' + JSON.stringify({
      unmaskedRenderer: result.unmaskedRenderer,
      singleThreeInstance: result.singleThreeInstance,
      loadTimes: result.loadTimes,
      creditsAndRadio: result.creditsAndRadio,
      memFirst: result.memoryCheck.first,
      memLast: result.memoryCheck.last,
      errors: result.errors.length,
    }));
  } finally {
    await browser.close();
    await srv.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
