import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');
export const WEB_DIR = path.join(REPO_ROOT, 'web');
export const DIST_DIR = process.env.BAMBAIYA_DIST_DIR
  ? path.resolve(process.env.BAMBAIYA_DIST_DIR)
  : path.join(WEB_DIR, 'dist');
export const VITE_BIN = path.join(WEB_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright-core');

export function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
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

export async function getFreePort() {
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

export async function waitForServer(url, timeoutMs = 15000) {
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

export async function startPreviewServer(options = {}) {
  const distDir = options.distDir ? path.resolve(options.distDir) : DIST_DIR;
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`index.html not found in ${distDir}. Run "make build" first.`);
  }

  const candidateWebDir = path.dirname(distDir);
  const previewCwd = fs.existsSync(path.join(candidateWebDir, 'vite.config.ts'))
    ? candidateWebDir
    : WEB_DIR;
  const viteArgs = [VITE_BIN, 'preview', '--host', '127.0.0.1', '--port', '0', '--strictPort'];
  const port = await getFreePort();
  viteArgs[5] = String(port);
  if (distDir !== path.join(previewCwd, 'dist')) {
    viteArgs.push('--outDir', distDir);
  }
  const baseUrl = `http://127.0.0.1:${port}/`;
  const preview = spawn(process.execPath, viteArgs, {
    cwd: previewCwd,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let previewOutput = '';
  preview.stdout.on('data', (d) => {
    previewOutput += d.toString();
  });
  preview.stderr.on('data', (d) => {
    previewOutput += d.toString();
  });

  try {
    await waitForServer(baseUrl);
  } catch (err) {
    preview.kill();
    throw new Error(`${err.message}\nPreview output:\n${previewOutput}`);
  }

  return {
    baseUrl,
    getOutput: () => previewOutput,
    close: () => {
      preview.kill();
    },
  };
}

export async function launchHeadlessBrowser() {
  const executablePath = findBrowserExecutable();
  const glArgs = process.env.CI
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
    : process.platform === 'win32'
      ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist']
      : ['--enable-webgl', '--ignore-gpu-blocklist'];

  return chromium.launch({
    executablePath,
    headless: true,
    args: glArgs,
  });
}

/**
 * Explicit allow-list of benign console/page messages (empty by default).
 * Add RegExp entries only with justification.
 */
export const DEFAULT_ERROR_ALLOW_LIST = [];

const WEBGL_SHADER_ERROR_RE =
  /(webgl|glsl|shader|three\.webglprogram|context lost|framebuffer|uniform|attribute)/i;

export function attachErrorCollectors(page, allowList = DEFAULT_ERROR_ALLOW_LIST) {
  const errors = [];

  const isAllowed = (text) => allowList.some((re) => re.test(text));

  page.on('pageerror', (err) => {
    const msg = `pageerror: ${err.message}`;
    if (!isAllowed(msg)) errors.push(msg);
  });

  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (type === 'error') {
      const formatted = `console.error: ${text}`;
      if (!isAllowed(formatted)) errors.push(formatted);
    } else if (type === 'warning' && WEBGL_SHADER_ERROR_RE.test(text)) {
      const formatted = `console.warn(webgl): ${text}`;
      if (!isAllowed(formatted)) errors.push(formatted);
    }
  });

  return {
    getErrors: () => [...errors],
    clear: () => {
      errors.length = 0;
    },
  };
}

/**
 * Read live streaming / renderer metrics from window globals or #debug-overlay text.
 */
export async function readRuntimeMetrics(page) {
  return page.evaluate(() => {
    const w = window;
    const streamStats = w.__BAMBAIYA_STREAM_STATS__ ?? w.__BAMBAIYA_WORLD_STATS__ ?? null;
    const overlayEl = document.getElementById('debug-overlay');
    const overlayText = overlayEl?.textContent ?? '';
    const canvas = document.querySelector('canvas');
    const canvasRect = canvas ? canvas.getBoundingClientRect() : null;

    let parsedLoadedTiles = null;
    const tileMatch =
      overlayText.match(/Tiles?\s*:\s*(\d+)\s*loaded/i) ??
      overlayText.match(/loadedTiles?\s*[:=]\s*(\d+)/i) ??
      overlayText.match(/loaded\s*[:=]\s*(\d+)/i);
    if (tileMatch?.[1]) {
      parsedLoadedTiles = Number(tileMatch[1]);
    }

    let parsedGeometries = null;
    let parsedTextures = null;
    const gpuMatch = overlayText.match(/(\d+)\s*geom\w*,\s*(\d+)\s*tex/i);
    if (gpuMatch?.[1] && gpuMatch?.[2]) {
      parsedGeometries = Number(gpuMatch[1]);
      parsedTextures = Number(gpuMatch[2]);
    }

    let parsedDraws = null;
    let parsedTris = null;
    const drawMatch = overlayText.match(/Draws:\s*(\d+)/i);
    if (drawMatch?.[1]) parsedDraws = Number(drawMatch[1]);
    const trisMatch = overlayText.match(/Tris:\s*(\d+)/i);
    if (trisMatch?.[1]) parsedTris = Number(trisMatch[1]);

    const loadedTiles =
      typeof streamStats?.loadedTiles === 'number'
        ? streamStats.loadedTiles
        : (parsedLoadedTiles ?? 0);

    const perfMem = performance.memory;
    const jsHeapMb = perfMem ? perfMem.usedJSHeapSize / (1024 * 1024) : null;

    return {
      hasCanvas: Boolean(canvas && canvas.width > 0 && canvas.height > 0),
      canvasWidth: canvas?.width ?? 0,
      canvasHeight: canvas?.height ?? 0,
      canvasCssWidth: canvasRect?.width ?? 0,
      canvasCssHeight: canvasRect?.height ?? 0,
      loadedTiles,
      firstTileMs:
        typeof streamStats?.firstTileMs === 'number' ? streamStats.firstTileMs : null,
      geometries: parsedGeometries,
      textures: parsedTextures,
      drawCalls: parsedDraws,
      triangles: parsedTris,
      jsHeapMb,
      overlayText,
    };
  });
}
