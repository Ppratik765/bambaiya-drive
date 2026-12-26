import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type * as Playwright from 'playwright-core';
import * as THREE from 'three';
import { createServer } from 'vite';
import { describe, expect, it } from 'vitest';
import { getQualityPreset } from '../../src/core/cityConfig.ts';
import type { QualityPresetName } from '../../src/core/worldInterfaces.ts';
import {
  createHdrDataTexture,
  estimateArrayTextureGpuBytes,
  FACADE_LAYER_NAMES,
  getPbrTierResolutions,
  HDRI_SLOTS,
  HdriEnvironmentBank,
  parseRgbeHdr,
  PbrMaterialFactory,
  selectHdriSlot,
  SURFACE_LAYER_NAMES,
  type HdriManifest,
  type PbrTextureManifest,
} from '../../src/render/pbr/index.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(TEST_DIR, '../..');
const PBR_DIR = path.join(WEB_DIR, 'public/pbr');
const HDRI_DIR = path.join(WEB_DIR, 'public/hdri');

function dirSizeBytes(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      total += dirSizeBytes(full);
    } else if (entry.isFile()) {
      total += fs.statSync(full).size;
    }
  }
  return total;
}

function findBrowserExecutable(): string | undefined {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter((x): x is string => Boolean(x));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

describe('PBR CC0 WebP packs & HDRI manifests on disk', () => {
  it('contains valid surface (12) and facade (16) WebP manifests within 14 MB budget', () => {
    const surfaceManifestPath = path.join(PBR_DIR, 'surface/surface-manifest.json');
    const facadeManifestPath = path.join(PBR_DIR, 'facade/facade-manifest.json');
    expect(fs.existsSync(surfaceManifestPath)).toBe(true);
    expect(fs.existsSync(facadeManifestPath)).toBe(true);

    const surface = JSON.parse(fs.readFileSync(surfaceManifestPath, 'utf-8')) as PbrTextureManifest;
    const facade = JSON.parse(fs.readFileSync(facadeManifestPath, 'utf-8')) as PbrTextureManifest;

    expect(surface.layers).toHaveLength(SURFACE_LAYER_NAMES.length);
    for (const layer of surface.layers) {
      expect(fs.existsSync(path.join(PBR_DIR, 'surface', layer.albedo))).toBe(true);
      expect(layer.normal && fs.existsSync(path.join(PBR_DIR, 'surface', layer.normal))).toBe(true);
      expect(layer.ormh && fs.existsSync(path.join(PBR_DIR, 'surface', layer.ormh))).toBe(true);
    }

    expect(facade.layers).toHaveLength(FACADE_LAYER_NAMES.length);
    for (const layer of facade.layers) {
      expect(fs.existsSync(path.join(PBR_DIR, 'facade', layer.albedo))).toBe(true);
      expect(layer.normal && fs.existsSync(path.join(PBR_DIR, 'facade', layer.normal))).toBe(true);
      expect(layer.ormh && fs.existsSync(path.join(PBR_DIR, 'facade', layer.ormh))).toBe(true);
      expect(layer.mask && fs.existsSync(path.join(PBR_DIR, 'facade', layer.mask))).toBe(true);
    }

    const totalMb = dirSizeBytes(PBR_DIR) / (1024 * 1024);
    expect(totalMb).toBeGreaterThan(0.2);
    expect(totalMb).toBeLessThanOrEqual(14.0);
  });

  it('contains all 5 HDRI slots within 8 MB budget and parses Radiance RGBE .hdr cleanly', () => {
    const manifestPath = path.join(HDRI_DIR, 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as HdriManifest;
    expect(manifest.hdris).toHaveLength(HDRI_SLOTS.length);

    for (const slot of HDRI_SLOTS) {
      const file = path.join(HDRI_DIR, `${slot}.hdr`);
      expect(fs.existsSync(file)).toBe(true);
      expect(fs.statSync(file).size).toBeGreaterThan(10000);
    }

    const totalHdriMb = dirSizeBytes(HDRI_DIR) / (1024 * 1024);
    expect(totalHdriMb).toBeLessThanOrEqual(8.0);

    // Parse real downloaded clear.hdr
    const raw = fs.readFileSync(path.join(HDRI_DIR, 'clear.hdr'));
    const parsed = parseRgbeHdr(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    expect(parsed.width).toBe(1024);
    expect(parsed.height).toBe(512);
    expect(parsed.data).toHaveLength(1024 * 512 * 4);
    let maxVal = 0;
    let allFinite = true;
    for (let i = 0; i < parsed.data.length; i += 4) {
      const v = parsed.data[i] ?? 0;
      if (!Number.isFinite(v)) allFinite = false;
      if (v > maxVal) maxVal = v;
    }
    expect(allFinite).toBe(true);
    expect(maxVal).toBeGreaterThan(0.5);

    const tex = createHdrDataTexture(parsed, true);
    expect(tex.mapping).toBe(THREE.EquirectangularReflectionMapping);
    expect(tex.type).toBe(THREE.HalfFloatType);
    expect(tex.generateMipmaps).toBe(true);
    tex.dispose();
  });
});

describe('RGBE parser, HDRI selector, and tier VRAM budgets', () => {
  it('round-trips a synthetic RLE Radiance RGBE buffer accurately', () => {
    // 1x8 raw RGBE image: value (1.0, 0.5, 0.25) -> mantissa (128, 64, 32), exp 128+1=129
    const header = new TextEncoder().encode('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 4\n');
    const pixels = new Uint8Array(4 * 4);
    for (let i = 0; i < 4; i += 1) {
      pixels[i * 4 + 0] = 128;
      pixels[i * 4 + 1] = 64;
      pixels[i * 4 + 2] = 32;
      pixels[i * 4 + 3] = 129; // f = 2^(129-136) = 2^-7 = 1/128
    }
    const buf = new Uint8Array(header.length + pixels.length);
    buf.set(header, 0);
    buf.set(pixels, header.length);
    const parsed = parseRgbeHdr(buf.buffer);
    expect(parsed.width).toBe(4);
    expect(parsed.height).toBe(1);
    expect(parsed.data[0]).toBeCloseTo(1.0, 4);
    expect(parsed.data[1]).toBeCloseTo(0.5, 4);
    expect(parsed.data[2]).toBeCloseTo(0.25, 4);
    expect(parsed.data[3]).toBe(1.0);
  });

  it('selects appropriate HDRI slot for Mumbai time-of-day and weather', () => {
    expect(selectHdriSlot(12.0, 'clear')).toBe('clear');
    expect(selectHdriSlot(13.0, 'haze')).toBe('hazy');
    expect(selectHdriSlot(13.0, 'mist')).toBe('hazy');
    expect(selectHdriSlot(18.1, 'clear')).toBe('sunset');
    expect(selectHdriSlot(6.2, 'clear')).toBe('sunset');
    expect(selectHdriSlot(22.0, 'clear')).toBe('night');
    expect(selectHdriSlot(2.5, 'clear')).toBe('night');
    expect(selectHdriSlot(14.0, 'monsoon')).toBe('monsoon');
    expect(selectHdriSlot(18.0, 'rain')).toBe('monsoon');
    expect(selectHdriSlot(11.0, 'overcast')).toBe('monsoon');
  });

  it('keeps every tier texture-array VRAM strictly within ADR-0009 budget', () => {
    const tiers: readonly QualityPresetName[] = ['low', 'medium', 'high', 'ultra'];
    for (const name of tiers) {
      const preset = getQualityPreset(name);
      const res = getPbrTierResolutions(name);
      const surfBytes =
        estimateArrayTextureGpuBytes(
          res.surfaceResolution,
          res.surfaceResolution,
          SURFACE_LAYER_NAMES.length,
          true,
        ) * 3;
      const facBytes =
        estimateArrayTextureGpuBytes(
          res.facadeResolution,
          res.facadeResolution,
          FACADE_LAYER_NAMES.length,
          true,
        ) * 4;
      const totalMb = (surfBytes + facBytes) / (1024 * 1024);
      expect(totalMb).toBeLessThan(preset.textureBudgetMb);
    }
  });

  it('handles offline HdriEnvironmentBank & PbrMaterialFactory.loadPbrPacks gracefully', async () => {
    const bank = new HdriEnvironmentBank({ baseUrl: 'http://127.0.0.1:1/missing-hdri' });
    const loaded = await bank.loadSlot('clear');
    expect(loaded).toBeNull();
    expect(bank.getEstimatedTextureBytes()).toBe(0);
    bank.dispose();
    bank.dispose();

    const factory = new PbrMaterialFactory({ surfaceResolution: 32, facadeResolution: 32 });
    const res = await factory.loadPbrPacks('http://127.0.0.1:1/missing-pbr');
    expect(res.ok).toBe(false);
    expect(res.surfaceLoaded).toBe(0);
    expect(res.facadeLoaded).toBe(0);
    factory.dispose();
  });
});

const PBR_LOAD_WEBGL2_HTML = `<!doctype html>
<html>
<head><link rel="icon" href="data:,"></head>
<body>
  <canvas id="c" width="128" height="128"></canvas>
  <script type="module">
    import * as THREE from 'three';
    import { PbrMaterialFactory, HdriEnvironmentBank } from '/src/render/pbr/index.ts';

    try {
      const canvas = document.getElementById('c');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
      renderer.setSize(128, 128, false);
      const gl = renderer.getContext();

      const factory = new PbrMaterialFactory({
        mode: 'deferred',
        surfaceResolution: 64,
        facadeResolution: 64,
      });
      const packRes = await factory.loadPbrPacks('/pbr', 4);
      const hdriBank = new HdriEnvironmentBank({ baseUrl: '/hdri', useHalfFloat: true });
      const clearHdr = await hdriBank.loadSlot('clear');
      if (clearHdr) factory.setEnvironmentProbe(clearHdr);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 200);
      camera.position.set(0, 8, 20);
      camera.lookAt(0, 0, 0);

      const sea = factory.createSeaPlane(100);
      scene.add(sea);
      renderer.render(scene, camera);

      const glErr = gl.getError();
      sea.geometry.dispose();
      hdriBank.dispose();
      factory.dispose();
      renderer.dispose();

      window.__PBR_LOAD_DONE__ = {
        ok: glErr === 0 && packRes.surfaceLoaded === 12 && packRes.facadeLoaded === 16 && Boolean(clearHdr),
        glErr,
        surfaceLoaded: packRes.surfaceLoaded,
        facadeLoaded: packRes.facadeLoaded,
        hasHdri: Boolean(clearHdr),
      };
    } catch (err) {
      window.__PBR_LOAD_DONE__ = { ok: false, error: String(err) };
    }
  </script>
</body>
</html>`;

describe('Headless WebGL2 CC0 PBR pack & HDRI upload', () => {
  const browserPath = findBrowserExecutable();

  it.skipIf(!browserPath)(
    'uploads real Poly Haven WebP packs and HDRI into WebGL2 with zero GL/ANGLE warnings',
    async () => {
      const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
      const playwrightMod = requireFromWeb('playwright-core') as typeof Playwright;

      const viteServer = await createServer({
        configFile: false,
        root: WEB_DIR,
        publicDir: path.join(WEB_DIR, 'public'),
        logLevel: 'silent',
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: null,
        },
        appType: 'custom',
      });

      const server = http.createServer((req, res) => {
        if (req.url === '/__pbr_load_test__.html') {
          void viteServer
            .transformIndexHtml(req.url, PBR_LOAD_WEBGL2_HTML)
            .then((html) => {
              const stripped = html.replace(
                /<script[^>]+src="\/@vite\/client"[^>]*><\/script>/g,
                '',
              );
              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(stripped);
            })
            .catch((err: unknown) => {
              res.statusCode = 500;
              res.end(String(err));
            });
          return;
        }
        viteServer.middlewares(req, res, () => {
          res.statusCode = 404;
          res.end('Not found');
        });
      });

      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        await viteServer.close();
        throw new Error('Failed to bind PBR load test server');
      }

      const url = `http://127.0.0.1:${address.port}/__pbr_load_test__.html`;
      const browser = await playwrightMod.chromium.launch({
        executablePath: browserPath,
        headless: true,
        args: [
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
        ],
      });

      try {
        const page = await browser.newPage({ viewport: { width: 128, height: 128 } });
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
          const text = msg.text();
          if (text.includes('GPU stall due to ReadPixels')) return;
          if (
            msg.type() === 'error' ||
            text.includes('SHADER') ||
            text.includes('GL_') ||
            text.includes('X4000') ||
            text.includes('X3595') ||
            text.includes('Program Info Log')
          ) {
            errors.push(`console(${msg.type()}): ${text}`);
          }
        });

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForFunction(
          () => Boolean((window as unknown as Record<string, unknown>).__PBR_LOAD_DONE__),
          null,
          { timeout: 45000 },
        );

        const result = await page.evaluate(() => {
          return (
            window as unknown as {
              __PBR_LOAD_DONE__: {
                ok: boolean;
                glErr?: number;
                surfaceLoaded?: number;
                facadeLoaded?: number;
                hasHdri?: boolean;
                error?: string;
              };
            }
          ).__PBR_LOAD_DONE__;
        });

        expect(errors).toEqual([]);
        expect(result.ok, result.error).toBe(true);
        expect(result.surfaceLoaded).toBe(12);
        expect(result.facadeLoaded).toBe(16);
        expect(result.hasHdri).toBe(true);
      } finally {
        await browser.close();
        server.close();
        await viteServer.close();
      }
    },
    60000,
  );
});
