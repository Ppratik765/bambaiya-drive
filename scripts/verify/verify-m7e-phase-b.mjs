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

const HERO_SHOTS = [
  'gateway',
  'taj',
  'csmt',
  'rajabai-highcourt',
  'flora-fountain',
  'oval-maidan',
  'marine-drive-sunset',
  'marine-drive-night',
  'queens-necklace',
  'haji-ali',
  'worli-seaface',
  'wankhede',
  'racecourse',
  'kemps-flyover',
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
  let outDir = path.join(REPO_ROOT, 'docs', 'reports', 'm7e-screens', 'phase-b');
  let jsonOut = null;
  let skipHeroes = false;
  let skipTaxis = false;
  for (const a of argv) {
    if (a.startsWith('--dist-dir=')) distDir = path.resolve(a.slice('--dist-dir='.length));
    else if (a.startsWith('--out-dir=')) outDir = path.resolve(a.slice('--out-dir='.length));
    else if (a.startsWith('--json-out=')) jsonOut = path.resolve(a.slice('--json-out='.length));
    else if (a === '--skip-heroes') skipHeroes = true;
    else if (a === '--skip-taxis') skipTaxis = true;
  }
  return { distDir, outDir, jsonOut, skipHeroes, skipTaxis };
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
  // Allow landmark GLBs + 2 settle frames
  await page.waitForTimeout(1400);
}

async function dismissControlsCard(page) {
  const btn = page.locator('[data-testid="controls-card"]:not(.is-hidden) button');
  if ((await btn.count()) > 0) {
    await btn.first().click();
    await page.waitForTimeout(150);
  }
}

async function cycleCameraTo(page, targetMode) {
  for (let i = 0; i < 4; i += 1) {
    const mode = await page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__?.cameraMode);
    if (mode === targetMode) return;
    await page.keyboard.press('KeyV');
    await page.waitForTimeout(300);
  }
  throw new Error(`Could not cycle cameraMode to "${targetMode}"`);
}

async function main() {
  const { distDir, outDir, jsonOut, skipHeroes, skipTaxis } = parseArgs(process.argv.slice(2));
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
    singleThreeInstance: null,
    heroes: [],
    taxis: {},
    fatalErrors: [],
    shaderWarnings: [],
    radioCorsIgnoredCount: 0,
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const collector = attachCollectors(page);

    if (!skipHeroes) {
      console.log('[m7e-b] Capturing 14 Phase B hero shots (?env=on&mode=fly&preset=low)...');
      for (const shot of HERO_SHOTS) {
        collector.clear();
        const url = `${server.baseUrl}/?env=on&mode=fly&world=world&preset=low&bm=${encodeURIComponent(shot)}&debug=1`;
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await waitForEnvIdle(page, 45000);

        const probe = await page.evaluate(() => {
          const c = document.createElement('canvas');
          const gl = c.getContext('webgl2') || c.getContext('webgl');
          let unmasked = 'unavailable';
          if (gl) {
            const dbg = gl.getExtension('WEBGL_debug_renderer_info');
            unmasked = dbg
              ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
              : String(gl.getParameter(gl.RENDERER));
          }
          return { unmasked, env: window.__BAMBAIYA_ENV_STATE__ ?? null };
        });

        if (!report.unmaskedRenderer) {
          report.unmaskedRenderer = probe.unmasked;
          console.log(`[m7e-b] UNMASKED_RENDERER_WEBGL = ${probe.unmasked}`);
        }
        if (probe.env) {
          report.singleThreeInstance = probe.env.singleThreeInstance;
          if (!probe.env.singleThreeInstance) {
            throw new Error(`singleThreeInstance became false on ${shot}`);
          }
        }

        const outPath = path.join(outDir, `${shot}.png`);
        await page.screenshot({ path: outPath });
        const snap = collector.snapshot();
        report.fatalErrors.push(...snap.fatalErrors);
        report.shaderWarnings.push(...snap.shaderWarnings);
        report.radioCorsIgnoredCount += snap.radioCorsIgnored.length;

        const bytes = fs.statSync(outPath).size;
        report.heroes.push({
          id: shot,
          file: `${shot}.png`,
          bytes,
          calls: probe.env?.calls ?? 0,
          triangles: probe.env?.triangles ?? 0,
          geometries: probe.env?.geometries ?? 0,
          textures: probe.env?.textures ?? 0,
          hour: probe.env?.hour ?? null,
          weather: probe.env?.weather ?? null,
          errs: snap.fatalErrors.length,
        });
        console.log(
          `[m7e-b]   ${shot.padEnd(18)} bytes=${bytes} calls=${probe.env?.calls} tris=${probe.env?.triangles} geom=${probe.env?.geometries} tex=${probe.env?.textures} errs=${snap.fatalErrors.length}`,
        );
      }
    }

    if (!skipTaxis) {
      collector.clear();
      const taxiUrl = `${server.baseUrl}/?env=on&bypassTitle=1&autostart=1&world=world&preset=low&tod=19.0&weather=drizzle`;
      console.log(`[m7e-b] Capturing taxi close-ups (chase/hood/bumper): ${taxiUrl}`);
      await page.goto(taxiUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForFunction(
        () => {
          const e = window.__BAMBAIYA_ENV_STATE__;
          const t = window.__BAMBAIYA_DRIVE_TELEMETRY__;
          return Boolean(e && e.ready === true && e.filesWanted === 0 && t && t.mode === 'driving');
        },
        null,
        { timeout: 60000 },
      );
      await page.waitForTimeout(1200);
      await dismissControlsCard(page);

      // Move briefly forward so taxi headlights/pools illuminate wet Gateway road & traffic/peds populate
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(1400);
      await page.keyboard.up('KeyW');
      await page.waitForTimeout(400);

      for (const camMode of ['chase', 'hood', 'bumper']) {
        await cycleCameraTo(page, camMode);
        await page.waitForTimeout(300);
        const tel = await page.evaluate(() => window.__BAMBAIYA_DRIVE_TELEMETRY__);
        const m6 = await page.evaluate(() => window.__BAMBAIYA_M6_STATE__);
        const outPath = path.join(outDir, `taxi-${camMode}.png`);
        await page.screenshot({ path: outPath });
        const bytes = fs.statSync(outPath).size;
        report.taxis[camMode] = {
          file: `taxi-${camMode}.png`,
          bytes,
          headlightsOn: tel?.headlightsOn,
          y: Number((tel?.y ?? 0).toFixed(2)),
          activeTraffic: m6?.activeTraffic ?? null,
          activePeds: m6?.activePeds ?? null,
        };
        console.log(
          `[m7e-b]   taxi-${camMode}.png (${(bytes / 1024).toFixed(1)} KB, y=${tel?.y?.toFixed(2)}, lights=${tel?.headlightsOn}, traffic=${m6?.activeTraffic}, peds=${m6?.activePeds})`,
        );
      }

      const snap = collector.snapshot();
      report.fatalErrors.push(...snap.fatalErrors);
      report.shaderWarnings.push(...snap.shaderWarnings);
      report.radioCorsIgnoredCount += snap.radioCorsIgnored.length;
    }

    report.fatalErrors = [...new Set(report.fatalErrors)];
    report.shaderWarnings = [...new Set(report.shaderWarnings)];
    if (jsonOut) {
      fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
      fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));
    }

    console.log(
      `[m7e-b] Summary: fatalErrors=${report.fatalErrors.length}, shaderWarnings=${report.shaderWarnings.length}, radioCorsIgnored=${report.radioCorsIgnoredCount}`,
    );
    if (report.fatalErrors.length > 0) {
      throw new Error(`Fatal errors:\n- ${report.fatalErrors.join('\n- ')}`);
    }
    console.log('[m7e-b] PASS: Phase B hero + taxi captures green.');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(`[m7e-b] FAIL: ${err.message}`);
  process.exit(1);
});
