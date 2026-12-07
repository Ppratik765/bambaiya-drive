import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const WEB_DIR = path.join(REPO_ROOT, 'web');
const DIST_DIR = path.join(WEB_DIR, 'dist');
const VITE_BIN = path.join(WEB_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright-core');

function parseArgs(argv) {
  let screenshotPath = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--screenshot' && argv[i + 1]) {
      screenshotPath = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { screenshotPath };
}

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close(() => reject(new Error('Failed to allocate port')));
        return;
      }
      const { port } = addr;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

async function main() {
  const { screenshotPath } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('web/dist/index.html not found. Run "make build" first.');
    process.exit(1);
  }

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}/`;
  const preview = spawn(
    process.execPath,
    [VITE_BIN, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: WEB_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  let previewOutput = '';
  preview.stdout.on('data', (d) => {
    previewOutput += d.toString();
  });
  preview.stderr.on('data', (d) => {
    previewOutput += d.toString();
  });

  let browser;
  try {
    await waitForServer(baseUrl);
    const executablePath = findBrowserExecutable();
    const glArgs = process.env.CI
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
      : ['--enable-webgl', '--ignore-gpu-blocklist'];
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: glArgs,
    });

    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto(`${baseUrl}?bench`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__BAMBAIYA_BENCH_RESULT__), null, {
      timeout: 60000,
    });

    const report = await page.evaluate(() => window.__BAMBAIYA_BENCH_RESULT__);
    if (!report) {
      throw new Error('Bench finished without __BAMBAIYA_BENCH_RESULT__');
    }

    if (screenshotPath) {
      fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
      await page.screenshot({ path: screenshotPath });
      console.log(`Saved bench screenshot to ${screenshotPath}`);
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors during bench:\n${errors.join('\n')}`);
    }

    console.log('Bambaiya Drive ?bench report:');
    console.log(
      `  duration: ${report.durationSec.toFixed(1)}s | frames: ${report.count} | avgFps: ${report.avgFps.toFixed(1)}`,
    );
    console.log(
      `  frame time ms: p50=${report.p50Ms.toFixed(2)} | p95=${report.p95Ms.toFixed(2)} | p99=${report.p99Ms.toFixed(2)} | min=${report.minMs.toFixed(2)} | max=${report.maxMs.toFixed(2)}`,
    );
    console.log(
      `  renderer.info: draws=${report.drawCalls} | tris=${report.triangles} | geometries=${report.geometries} | textures=${report.textures}`,
    );
    console.log(
      `  jsHeapMb: ${report.jsHeapMb !== null ? report.jsHeapMb.toFixed(2) : 'n/a'}`,
    );
  } catch (err) {
    console.error(err);
    if (previewOutput.trim()) {
      console.error('Preview server output:\n' + previewOutput);
    }
    process.exitCode = 1;
  } finally {
    if (browser) {
      await browser.close();
    }
    preview.kill();
  }
}

await main();
