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

export const ALL_HERO_SHOTS = [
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

function parseArgs(argv) {
  let phase = 'baseline';
  let world = 'world';
  let preset = 'low';
  let shots = ALL_HERO_SHOTS;
  let settleMs = 3200;
  let outRoot = path.join(REPO_ROOT, 'docs', 'reports', 'm7-screens');

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--phase=')) phase = arg.slice('--phase='.length);
    else if (arg.startsWith('--world=')) world = arg.slice('--world='.length);
    else if (arg.startsWith('--preset=')) preset = arg.slice('--preset='.length);
    else if (arg.startsWith('--settle-ms=')) settleMs = Number(arg.slice('--settle-ms='.length));
    else if (arg.startsWith('--out-root=')) outRoot = path.resolve(arg.slice('--out-root='.length));
    else if (arg === '--all') shots = ALL_HERO_SHOTS;
    else if (arg.startsWith('--shots=')) {
      shots = arg
        .slice('--shots='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  return { phase, world, preset, shots, settleMs, outDir: path.join(outRoot, phase) };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`Missing web/dist at ${DIST_DIR}. Run pnpm --dir web run build first.`);
  }
  fs.mkdirSync(opts.outDir, { recursive: true });

  const preview = await startPreviewServer({ distDir: DIST_DIR });
  const baseUrl = preview.baseUrl.replace(/\/$/, '');
  const browser = await launchHeadlessBrowser();
  const results = [];
  let hasFailure = false;

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const collector = attachErrorCollectors(page, DEFAULT_ERROR_ALLOW_LIST);

    for (const shotId of opts.shots) {
      collector.clear();
      const targetUrl = `${baseUrl}/?world=${encodeURIComponent(opts.world)}&preset=${encodeURIComponent(opts.preset)}&bm=${encodeURIComponent(shotId)}&mode=fly&debug=1`;
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });

      // Wait for at least 1 tile (or timeout gracefully on distant/sea shots)
      await page
        .waitForFunction(
          () => {
            const s = window.__BAMBAIYA_STREAM_STATS__;
            return s && s.loadedTiles > 0;
          },
          null,
          { timeout: 15000 },
        )
        .catch(() => {});

      // Wait until queue settles or settleMs elapses
      const settleStart = Date.now();
      while (Date.now() - settleStart < opts.settleMs) {
        await page.waitForTimeout(250);
        const queueState = await page.evaluate(() => {
          const s = window.__BAMBAIYA_STREAM_STATS__;
          return s ? { loaded: s.loadedTiles, loading: s.loadingTiles, q: s.queueLength } : null;
        });
        if (queueState && queueState.loaded >= 6 && queueState.loading === 0 && queueState.q === 0) {
          await page.waitForTimeout(350);
          break;
        }
      }

      // Collapse debug panel & hide overlay right before clean hero capture? Keep metrics from DOM/window!
      const metrics = await readRuntimeMetrics(page);
      const extraStats = await page.evaluate(() => {
        const s = window.__BAMBAIYA_STREAM_STATS__;
        const m5 = window.__BAMBAIYA_M5_STATE__;
        return {
          loadedTiles: s?.loadedTiles ?? 0,
          gpuEstimatedMb: s?.gpuEstimatedMb ?? 0,
          gpuTextureMb: s?.gpuTextureMb ?? 0,
          firstTileMs: s?.firstTileMs ?? null,
          clockHour: m5?.clockHour ?? null,
          weatherKind: m5?.weatherKind ?? null,
        };
      });

      // Collapse top-right debug panel and hide top-left overlay for clean visual inspection
      await page.evaluate(() => {
        const ov = document.getElementById('debug-overlay');
        if (ov) ov.style.display = 'none';
        const panel = document.getElementById('bambaiya-debug-panel');
        if (panel) panel.style.display = 'none';
      });
      await page.waitForTimeout(120);

      const outPath = path.join(opts.outDir, `${shotId}.png`);
      await page.screenshot({ path: outPath, timeout: 30000 });
      const fileBytes = fs.statSync(outPath).size;

      const overlayText = metrics.overlayText ?? '';
      const fpsMatch = overlayText.match(/FPS:\s*([\d.]+)/i);
      const frameMatch = overlayText.match(/Frame:\s*([\d.]+)\s*ms/i);
      const shotErrors = collector.getErrors();

      const entry = {
        id: shotId,
        file: path.relative(REPO_ROOT, outPath).replace(/\\/g, '/'),
        bytes: fileBytes,
        fps: fpsMatch?.[1] ? Number(fpsMatch[1]) : null,
        frameMs: frameMatch?.[1] ? Number(frameMatch[1]) : null,
        draws: metrics.drawCalls,
        tris: metrics.triangles,
        geometries: metrics.geometries,
        textures: metrics.textures,
        loadedTiles: extraStats.loadedTiles,
        gpuEstimatedMb: Number(extraStats.gpuEstimatedMb.toFixed(2)),
        gpuTextureMb: Number(extraStats.gpuTextureMb.toFixed(2)),
        firstTileMs: extraStats.firstTileMs !== null ? Number(extraStats.firstTileMs.toFixed(1)) : null,
        clockHour: extraStats.clockHour,
        weatherKind: extraStats.weatherKind,
        errors: shotErrors,
      };
      results.push(entry);

      const status = shotErrors.length === 0 && fileBytes > 4096 ? 'OK' : 'WARN';
      if (shotErrors.length > 0 || fileBytes <= 4096) hasFailure = true;
      console.log(
        `[hero:${opts.phase}] ${status} ${shotId.padEnd(20)} ` +
          `fps=${entry.fps ?? 'n/a'} draws=${entry.draws ?? 'n/a'} tris=${entry.tris ?? 'n/a'} ` +
          `tiles=${entry.loadedTiles} texMB=${entry.gpuTextureMb} bytes=${fileBytes} errs=${shotErrors.length}`,
      );
    }

    await context.close();
  } finally {
    await browser.close();
    preview.close();
  }

  const metricsPath = path.join(opts.outDir, 'metrics.json');
  fs.writeFileSync(
    metricsPath,
    JSON.stringify(
      {
        phase: opts.phase,
        world: opts.world,
        preset: opts.preset,
        capturedAt: new Date().toISOString(),
        shots: results,
      },
      null,
      2,
    ),
  );
  console.log(`[hero:${opts.phase}] Wrote ${results.length} shots and ${metricsPath}`);
  if (hasFailure) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
