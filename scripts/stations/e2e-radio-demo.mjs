#!/usr/bin/env node
/**
 * Playwright E2E test for Bambaiya Drive `?radio-demo`.
 *
 * Serves a local fake WAV audio stream + test stations.json (no external network needed),
 * tests hold Q -> mouse angle select -> release Q -> N (next station) -> TAB (cycle volume).
 *
 * Usage:
 *   node scripts/stations/e2e-radio-demo.mjs
 *   node scripts/stations/e2e-radio-demo.mjs --url=http://127.0.0.1:4173/?radio-demo
 */

import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const WEB_DIR = path.join(REPO_ROOT, 'web');

const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright-core');

function findBrowserExecutable() {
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
  return candidates.find((c) => fs.existsSync(c));
}

function parseUrlArg(argv) {
  for (const arg of argv) {
    if (arg.startsWith('--url=')) return arg.slice('--url='.length);
  }
  return null;
}

/** Generate a tiny valid 0.5 s mono PCM WAV sine tone for local fake radio playback. */
function makeFakeWavBuffer(freqHz = 440, durationSec = 0.5, sampleRate = 8000) {
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34); // 8-bit unsigned PCM
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < numSamples; i += 1) {
    const sample = Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
    buf.writeUInt8(Math.max(0, Math.min(255, Math.round(128 + sample * 40))), 44 + i);
  }
  return buf;
}

function startFakeStreamServer() {
  const wavA = makeFakeWavBuffer(392);
  const wavB = makeFakeWavBuffer(494);
  const wavC = makeFakeWavBuffer(587);

  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.url === '/stream-a.wav') {
        res.writeHead(200, { 'Content-Type': 'audio/wav' });
        res.end(wavA);
        return;
      }
      if (req.url === '/stream-b.wav') {
        res.writeHead(200, { 'Content-Type': 'audio/wav' });
        res.end(wavB);
        return;
      }
      if (req.url === '/stream-c.wav') {
        res.writeHead(200, { 'Content-Type': 'audio/wav' });
        res.end(wavC);
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function createViteInlineServer(fakeStreamPort) {
  const { createServer } = await import(
    new URL('../../web/node_modules/vite/dist/node/index.js', import.meta.url).href
  );
  const fakeManifest = {
    version: 1,
    updated_at: '2026-12-20T00:00:00Z',
    kill_switch: false,
    attribution_notice: 'Local fake audio streams for Playwright verification.',
    stations: [
      {
        id: 'fake-1',
        name: 'Apollo FM',
        frequency_mhz: 91.1,
        tagline: 'Harbour breeze',
        logo_url: null,
        wordmark_color: '#d97706',
        streams: [
          {
            url: `http://127.0.0.1:${fakeStreamPort}/stream-a.wav`,
            codec: 'mp3',
            bitrate_kbps: 64,
            https: false,
            cors: true,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
      {
        id: 'fake-2',
        name: 'Marine FM',
        frequency_mhz: 98.3,
        tagline: 'Queen necklace beats',
        logo_url: null,
        wordmark_color: '#dc2626',
        streams: [
          {
            url: `http://127.0.0.1:${fakeStreamPort}/stream-b.wav`,
            codec: 'mp3',
            bitrate_kbps: 64,
            https: false,
            cors: true,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
      {
        id: 'fake-3',
        name: 'Worli Beats',
        frequency_mhz: 102.8,
        tagline: 'Sea Link night drive',
        logo_url: null,
        wordmark_color: '#0284c7',
        streams: [
          {
            url: `http://127.0.0.1:${fakeStreamPort}/stream-c.wav`,
            codec: 'mp3',
            bitrate_kbps: 64,
            https: false,
            cors: false,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
      {
        id: 'fake-4',
        name: 'Colaba Wave',
        frequency_mhz: 107.1,
        tagline: 'Late-night indie',
        logo_url: null,
        wordmark_color: '#16a34a',
        streams: [
          {
            url: `http://127.0.0.1:${fakeStreamPort}/stream-a.wav`,
            codec: 'mp3',
            bitrate_kbps: 64,
            https: false,
            cors: true,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
    ],
  };

  const vite = await createServer({
    root: WEB_DIR,
    logLevel: 'error',
    server: { port: 0, host: '127.0.0.1' },
    plugins: [
      {
        name: 'radio-demo-fixture',
        configureServer(server) {
          server.middlewares.use('/__radio-demo-stations.json', (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(fakeManifest));
          });
          server.middlewares.use('/__radio-demo', (_req, res) => {
            res.setHeader('Content-Type', 'text/html');
            res.end(`<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Radio Demo</title></head>
  <body>
    <div id="app"></div>
    <script type="module">
      import { initRadioDemo } from '/src/radio/index.ts';
      initRadioDemo(document.getElementById('app'), {
        stationsUrl: '/__radio-demo-stations.json',
        allowHttp: true,
      });
    </script>
  </body>
</html>`);
          });
        },
      },
    ],
  });

  await vite.listen();
  const port = vite.httpServer.address().port;
  return { vite, url: `http://127.0.0.1:${port}/__radio-demo` };
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERT FAIL: ${msg}`);
  }
}

async function main() {
  const customUrl = parseUrlArg(process.argv.slice(2));
  const { server: streamServer, port: streamPort } = await startFakeStreamServer();
  let viteServer = null;
  let browser = null;

  try {
    let targetUrl = customUrl;
    if (!targetUrl) {
      const started = await createViteInlineServer(streamPort);
      viteServer = started.vite;
      targetUrl = started.url;
    }

    const executablePath = findBrowserExecutable();
    browser = await chromium.launch({
      headless: true,
      executablePath,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    console.log(`Opening radio demo: ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="radio-demo-status"]');
    await page.waitForSelector('[data-testid="demo-station-0"]');

    const initialStatus = await page.textContent('[data-testid="radio-demo-status"]');
    console.log(`  Initial status: ${initialStatus}`);
    assert(initialStatus?.includes('MEDIUM'), 'Expected initial volume MEDIUM');

    // Hold Q to open wheel
    await page.keyboard.down('KeyQ');
    await page.waitForSelector('[data-testid="radio-wheel-backdrop"].is-open');

    // Move mouse to the right (3 o'clock -> station index 1 for 4 stations)
    const box = await page.locator('[data-testid="radio-wheel"]').boundingBox();
    assert(box, 'Wheel bounding box missing');
    await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2);
    await page.waitForTimeout(80);
    const hoveredName = await page.textContent('[data-testid="radio-center-name"]');
    console.log(`  Hovered station (3 o'clock): ${hoveredName}`);

    // Release Q to confirm
    await page.keyboard.up('KeyQ');
    await page.waitForTimeout(120);
    const isStillOpen = await page
      .locator('[data-testid="radio-wheel-backdrop"]')
      .evaluate((el) => el.classList.contains('is-open'));
    assert(!isStillOpen, 'Wheel should close when Q is released');

    const afterQStatus = await page.textContent('[data-testid="radio-demo-status"]');
    console.log(`  After hold-Q select: ${afterQStatus}`);
    assert(afterQStatus?.includes(hoveredName || ''), 'Station should match hovered selection');

    // Press N for next station
    await page.keyboard.press('KeyN');
    await page.waitForTimeout(120);
    const afterNStatus = await page.textContent('[data-testid="radio-demo-status"]');
    console.log(`  After N (next): ${afterNStatus}`);
    assert(afterNStatus !== afterQStatus, 'N should advance to the next station');

    // Press TAB to cycle volume MEDIUM -> HIGH -> OFF -> LOW
    await page.keyboard.press('Tab');
    await page.waitForTimeout(80);
    const volHigh = await page.textContent('[data-testid="radio-demo-status"]');
    assert(volHigh?.includes('HIGH'), `Expected HIGH after TAB, got: ${volHigh}`);

    await page.keyboard.press('Tab');
    await page.waitForTimeout(80);
    const volOff = await page.textContent('[data-testid="radio-demo-status"]');
    assert(volOff?.includes('OFF'), `Expected OFF after 2nd TAB, got: ${volOff}`);

    assert(errors.length === 0, `Page errors occurred: ${errors.join('; ')}`);
    console.log('PASS: radio-demo Playwright E2E checks passed (Q wheel, mouse angle, release, N, TAB).');
  } finally {
    await browser?.close().catch(() => {});
    await viteServer?.close().catch(() => {});
    streamServer.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
