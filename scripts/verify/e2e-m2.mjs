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

const FIRST_TILE_BUDGET_MS = 3000;
const MIN_SCREENSHOT_BYTES = 4096;

const BOOKMARK_CASES = [
  { name: 'gateway', query: 'bm=gateway' },
  { name: 'marine-drive', query: 'bm=marine-drive' },
  { name: 'worli', query: 'bm=worli' },
  { name: 'csmt', query: 'bm=csmt' },
  { name: 'marine-drive-sunset', query: 'bm=marine-drive&tod=18.3' },
  { name: 'gateway-height-source', query: 'bm=gateway&colorMode=height_source' },
];

function parseArgs(argv) {
  let world = 'world-fixture';
  let preset = 'low';
  let outDir = path.join(REPO_ROOT, 'docs', 'reports', 'm2-screens');
  let skipScreenshots = false;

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
    } else if (arg.startsWith('--out-dir=')) {
      outDir = path.resolve(arg.slice('--out-dir='.length));
    } else if (arg === '--out-dir' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--skip-screenshots') {
      skipScreenshots = true;
    }
  }

  return { world, preset, outDir, skipScreenshots };
}

async function waitForCanvasAndFirstTile(page, waitTimeoutMs) {
  const start = performance.now();
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('canvas');
      return Boolean(canvas && canvas.width > 0 && canvas.height > 0);
    },
    null,
    { timeout: waitTimeoutMs },
  );

  await page.waitForFunction(
    () => {
      const w = window;
      const stats = w.__BAMBAIYA_STREAM_STATS__ ?? w.__BAMBAIYA_WORLD_STATS__ ?? null;
      if (stats && typeof stats.loadedTiles === 'number' && stats.loadedTiles > 0) {
        return true;
      }
      const overlay = document.getElementById('debug-overlay')?.textContent ?? '';
      return (
        /Tiles?\s*:\s*[1-9]\d*\s*loaded/i.test(overlay) ||
        /loadedTiles?\s*[:=]\s*[1-9]\d*/i.test(overlay) ||
        /\bloaded\s*[:=]\s*[1-9]\d*/i.test(overlay)
      );
    },
    null,
    { timeout: waitTimeoutMs },
  );

  const elapsedMs = performance.now() - start;
  // Let a few frames render after tile upload
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      ),
  );
  const metrics = await readRuntimeMetrics(page);
  return { elapsedMs, metrics };
}

async function main() {
  const { world, preset, outDir, skipScreenshots } = parseArgs(process.argv.slice(2));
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

    // 1. Default view: first tile <= 3000 ms + canvas renders
    const baseQuery = `world=${encodeURIComponent(world)}&preset=${encodeURIComponent(preset)}`;
    const defaultUrl = `${server.baseUrl}?${baseQuery}`;
    console.log(`[e2e-m2] Opening ${defaultUrl}`);
    const navStart = performance.now();
    await page.goto(defaultUrl, { waitUntil: 'domcontentloaded' });
    const navMs = performance.now() - navStart;
    const { elapsedMs, metrics } = await waitForCanvasAndFirstTile(page, 10000);

    if (!metrics.hasCanvas) {
      throw new Error('Canvas did not initialize with non-zero dimensions.');
    }
    const reportedFirstTileMs = metrics.firstTileMs ?? elapsedMs;
    if (reportedFirstTileMs > FIRST_TILE_BUDGET_MS) {
      throw new Error(
        `First tile exceeded ${FIRST_TILE_BUDGET_MS} ms budget: reported=${reportedFirstTileMs.toFixed(1)} ms (postNav=${elapsedMs.toFixed(1)} ms)`,
      );
    }

    const probePng = await page.screenshot();
    if (probePng.byteLength < MIN_SCREENSHOT_BYTES) {
      throw new Error(`Canvas appears blank (screenshot only ${probePng.byteLength} bytes).`);
    }

    console.log(
      `[e2e-m2] Default view OK: canvas=${metrics.canvasWidth}x${metrics.canvasHeight}, ` +
        `loadedTiles=${metrics.loadedTiles}, firstTileMs=${reportedFirstTileMs.toFixed(1)} ms (postNav=${elapsedMs.toFixed(1)} ms, goto=${navMs.toFixed(1)} ms)`,
    );

    if (!skipScreenshots) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    // 2. Bookmarks, time-of-day sunset, and height_source debug colour mode.
    // Fixture world only covers the Colaba/Gateway smoke bbox; full world covers all 4 landmarks.
    const activeCases =
      world === 'world-fixture'
        ? BOOKMARK_CASES.filter((c) => c.query.startsWith('bm=gateway'))
        : BOOKMARK_CASES;
    for (const testCase of activeCases) {
      const url = `${server.baseUrl}?${baseQuery}&${testCase.query}`;
      console.log(`[e2e-m2] Checking ${testCase.name}: ${url}`);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const res = await waitForCanvasAndFirstTile(page, 10000);
      await page.waitForTimeout(300);

      if (!skipScreenshots) {
        const shotPath = path.join(outDir, `${testCase.name}.png`);
        await page.screenshot({ path: shotPath });
        const stat = fs.statSync(shotPath);
        if (stat.size < MIN_SCREENSHOT_BYTES) {
          throw new Error(`Screenshot ${shotPath} looks blank (${stat.size} bytes).`);
        }
        console.log(
          `[e2e-m2]   saved ${path.relative(REPO_ROOT, shotPath)} (${(stat.size / 1024).toFixed(1)} KB, loadedTiles=${res.metrics.loadedTiles})`,
        );
      }
    }

    const errors = collector.getErrors();
    if (errors.length > 0) {
      throw new Error(`Browser console/page/WebGL errors detected:\n${errors.join('\n')}`);
    }

    console.log('[e2e-m2] PASS: all views rendered with 0 errors and first tile within 3000 ms.');
  } catch (err) {
    console.error('[e2e-m2] FAIL:', err);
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
