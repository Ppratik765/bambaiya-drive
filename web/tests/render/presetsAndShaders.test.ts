import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type * as Playwright from 'playwright-core';
import * as THREE from 'three';
import { createServer } from 'vite';
import { describe, expect, it } from 'vitest';
import { getQualityPreset, MUMBAI_CONFIG } from '../../src/core/cityConfig.ts';
import type { QualityPresetName } from '../../src/core/worldInterfaces.ts';
import { formatTimeOfDay } from '../../src/render/debugPanel.ts';
import {
  applyPresetToRenderer,
  computeRendererPixelRatio,
  computeShadowConfig,
  parseBookmarkId,
  parseDebugColorMode,
  parseTimeOfDay,
  type RendererLike,
} from '../../src/render/worldScene.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(TEST_DIR, '../..');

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

const SHADER_TEST_HTML = `<!doctype html>
<html>
<head><link rel="icon" href="data:,"></head>
<body>
  <div id="mount" style="width:256px;height:256px"></div>
  <script type="module">
    import * as THREE from 'three';
    import { createDebugPanel } from '/src/render/debugPanel.ts';
    import { createWorldScene } from '/src/render/worldScene.ts';
    import { getQualityPreset } from '/src/core/cityConfig.ts';

    try {
      const mount = document.getElementById('mount');
      const world = createWorldScene(mount, getQualityPreset('medium'));
      const panel = createDebugPanel(mount, world.renderer.domElement, {
        initialTimeOfDay: world.getTimeOfDay(),
        initialWeather: world.weather.getKind(),
        initialPreset: world.getPreset().name,
        initialColorMode: world.getDebugColorMode(),
        onTimeOfDayChange: (t) => world.setTimeOfDay(t),
        onWeatherChange: (w) => world.weather.setWeather(w),
        onPresetChange: (p) => world.setPreset(p),
        onBookmarkSelect: (b) => world.applyBookmark(b),
        onColorModeChange: (m) => world.setDebugColorMode(m),
      });

      const bGeom = new THREE.BoxGeometry(10, 20, 10);
      const count = bGeom.getAttribute('position').count;
      bGeom.setAttribute('_ARCHETYPE_ID', new THREE.BufferAttribute(new Float32Array(count).fill(4), 1));
      bGeom.setAttribute('_ROOF_ID', new THREE.BufferAttribute(new Float32Array(count).fill(3), 1));
      bGeom.setAttribute('_BUILDING_HEIGHT', new THREE.BufferAttribute(new Float32Array(count).fill(20), 1));
      bGeom.setAttribute('_BUILDING_SEED', new THREE.BufferAttribute(new Float32Array(count).fill(0.42), 1));
      bGeom.setAttribute('_HEIGHT_SOURCE', new THREE.BufferAttribute(new Float32Array(count).fill(3), 1));

      const lookPos = new THREE.Vector3(435.63, 8, 3663.45);
      for (const grp of ['facade', 'roof', 'generic']) {
        const m = new THREE.Mesh(bGeom, world.materials.getBuildingMaterial(grp, 'l0'));
        m.position.copy(lookPos);
        world.worldRoot.add(m);
      }

      const tGeom = new THREE.PlaneGeometry(32, 32);
      tGeom.rotateX(-Math.PI / 2);
      const tGeomBaked = tGeom.clone();
      const tCnt = tGeomBaked.getAttribute('position').count;
      tGeomBaked.setAttribute('_GROUND_CLASS', new THREE.BufferAttribute(new Float32Array(tCnt).fill(2), 1));
      tGeomBaked.setAttribute('_GROUND_BLEND', new THREE.BufferAttribute(new Float32Array(tCnt * 4).fill(0.25), 4));
      tGeomBaked.setAttribute('_SHORE_DIST', new THREE.BufferAttribute(new Float32Array(tCnt).fill(8.0), 1));
      tGeomBaked.setAttribute('_BASE_AO', new THREE.BufferAttribute(new Float32Array(tCnt).fill(0.75), 1));
      const macroTex = new THREE.DataTexture(new Uint8Array([90, 110, 95, 255]), 1, 1);
      macroTex.needsUpdate = true;
      const tMappedMat = world.materials.getTerrainMaterial(macroTex);
      const t1 = new THREE.Mesh(tGeom, world.materials.getTerrainMaterial(null));
      t1.position.copy(lookPos);
      const t2 = new THREE.Mesh(tGeomBaked, tMappedMat);
      t2.position.copy(lookPos);
      world.worldRoot.add(t1, t2);

      const surfaces = [
        'asphalt',
        'concrete',
        'sidewalk',
        'crosswalk',
        'bridge_deck',
        'bridge_pier',
        'rail',
      ];
      for (const s of surfaces) {
        const rm = new THREE.Mesh(tGeom, world.materials.getRoadMaterial(s));
        rm.position.copy(lookPos);
        world.worldRoot.add(rm);
      }

      const instData = {
        count: 2,
        flags: 0,
        positions: new Float32Array([435, 8, 3663, 440, 8, 3666]),
        yaws: new Float32Array([0, 1]),
        scales: new Float32Array([1, 1]),
        types: new Uint16Array([0, 2]),
        seeds: new Uint16Array([1, 2]),
      };
      const trees = world.materials.createTreeInstances(instData, { x: 0, z: 0 });
      const lamps = world.materials.createLampInstances(instData, { x: 0, z: 0 });
      const props = world.materials.createPropInstances(instData, { x: 0, z: 0 });
      for (const mesh of [...trees, ...lamps, ...props]) {
        world.worldRoot.add(mesh);
      }

      world.weather.setWeather('monsoon', true);
      world.setTimeOfDay(18.3);
      world.setDebugColorMode('normal');
      world.update(0.016);
      world.renderer.compile(world.scene, world.camera);
      world.render();

      world.setDebugColorMode('height_source');
      panel.syncValues({ colorMode: 'height_source', timeOfDay: 18.3, weather: 'monsoon', preset: 'low' });
      const panelEl = document.getElementById('bambaiya-debug-panel');
      const panelHasLegend = Boolean(panelEl && panelEl.textContent && panelEl.textContent.includes('Heuristic'));

      // Verify canvas mousedown collapses panel
      world.renderer.domElement.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      const collapsedAfterCanvasClick = panel.isCollapsed();

      world.update(0.016);
      world.render();

      const programsCount = world.renderer.info.programs?.length ?? 0;

      bGeom.dispose();
      tGeom.dispose();
      tGeomBaked.dispose();
      tMappedMat.dispose();
      macroTex.dispose();
      for (const mesh of [...trees, ...lamps, ...props]) {
        mesh.dispose();
      }
      panel.dispose();
      world.dispose();

      window.__SHADER_TEST_DONE__ = {
        ok: true,
        programsCount,
        panelHasLegend,
        collapsedAfterCanvasClick,
      };
    } catch (err) {
      window.__SHADER_TEST_DONE__ = { ok: false, error: String(err) };
    }
  </script>
</body>
</html>`;

describe('QualityPreset application and URL helpers', () => {
  it('applies renderScale, shadowDistanceM, and drawDistanceM for all Mumbai presets', () => {
    const presetNames: readonly QualityPresetName[] = ['low', 'medium', 'high', 'ultra'];

    for (const name of presetNames) {
      const preset = getQualityPreset(name);
      expect(preset).toBe(MUMBAI_CONFIG.qualityPresets[name]);

      let recordedRatio = 0;
      const mockRenderer: RendererLike = {
        setPixelRatio: (v: number) => {
          recordedRatio = v;
        },
        shadowMap: {
          enabled: false,
          type: THREE.PCFShadowMap,
        },
      };

      const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.25, 1000);
      const sunLight = new THREE.DirectionalLight(0xffffff, 2);

      applyPresetToRenderer(mockRenderer, camera, sunLight, preset, 1.5);

      expect(recordedRatio).toBeCloseTo(1.5 * preset.renderScale, 5);
      expect(computeRendererPixelRatio(4, preset)).toBeCloseTo(2 * preset.renderScale, 5);

      const shadowCfg = computeShadowConfig(preset);
      if (name === 'low') {
        expect(shadowCfg.enabled).toBe(false);
        expect(mockRenderer.shadowMap.enabled).toBe(false);
        expect(sunLight.castShadow).toBe(false);
      } else {
        expect(shadowCfg.enabled).toBe(true);
        expect(mockRenderer.shadowMap.enabled).toBe(true);
        expect(sunLight.castShadow).toBe(true);
        expect(sunLight.shadow.camera.right).toBe(preset.shadowDistanceM);
        expect(sunLight.shadow.camera.left).toBe(-preset.shadowDistanceM);
      }

      expect(camera.far).toBeGreaterThanOrEqual(preset.drawDistanceM * 2.4);
    }
  });

  it('parses debug panel and URL query parameters safely', () => {
    expect(parseDebugColorMode('archetype')).toBe('archetype');
    expect(parseDebugColorMode('height_source')).toBe('height_source');
    expect(parseDebugColorMode('anything-else')).toBe('normal');
    expect(parseDebugColorMode(null)).toBe('normal');

    expect(parseTimeOfDay('18.3')).toBeCloseTo(18.3, 5);
    expect(parseTimeOfDay('26.5')).toBeCloseTo(2.5, 5);
    expect(parseTimeOfDay('bad', 10.5)).toBe(10.5);

    expect(parseBookmarkId('marine-drive')).toBe('marine-drive-sunset');
    expect(parseBookmarkId('worli')).toBe('worli-seaface');
    expect(parseBookmarkId('queens-necklace')).toBe('queens-necklace');
    expect(parseBookmarkId('invalid')).toBeNull();

    expect(formatTimeOfDay(10.5)).toBe('10:30');
    expect(formatTimeOfDay(18.3)).toBe('18:18');
    expect(formatTimeOfDay(22.0)).toBe('22:00');
  });
});

describe('Headless WebGL2 shader compilation', () => {
  const browserPath = findBrowserExecutable();

  it.skipIf(!browserPath)(
    'compiles sky, rain, water, terrain, building, road, tree, lamp, and prop shaders with zero WebGL errors',
    async () => {
      const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
      const playwrightMod = requireFromWeb('playwright-core') as typeof Playwright;

      const viteServer = await createServer({
        configFile: false,
        root: WEB_DIR,
        publicDir: false,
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
        if (req.url === '/__shader_test__.html') {
          void viteServer
            .transformIndexHtml(req.url, SHADER_TEST_HTML)
            .then((html) => {
              // Strip @vite/client HMR socket script so parallel Vite workers don't collide on :24678
              const cleanHtml = html.replace(/<script[^>]*\/@vite\/client[^>]*><\/script>\s*/i, '');
              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(cleanHtml);
            })
            .catch((err: unknown) => {
              res.statusCode = 500;
              res.end(String(err));
            });
          return;
        }
        if (req.url && /^\/(textures|pbr|hdri)\/[a-z0-9_/.-]+$/i.test(req.url)) {
          const safeRel = req.url.split('?')[0]!.replace(/^\/+/, '');
          const assetPath = path.join(WEB_DIR, 'public', safeRel);
          if (fs.existsSync(assetPath) && fs.statSync(assetPath).isFile()) {
            const ext = path.extname(assetPath).toLowerCase();
            const mime =
              ext === '.png'
                ? 'image/png'
                : ext === '.webp'
                  ? 'image/webp'
                  : ext === '.json'
                    ? 'application/json'
                    : 'application/octet-stream';
            res.writeHead(200, { 'Content-Type': mime });
            res.end(fs.readFileSync(assetPath));
            return;
          }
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
        throw new Error('Failed to bind test HTTP server');
      }

      const url = `http://127.0.0.1:${address.port}/__shader_test__.html`;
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
        const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
          if (
            msg.type() === 'error' ||
            msg.text().includes('SHADER') ||
            msg.text().includes('GL_')
          ) {
            errors.push(`console(${msg.type()}): ${msg.text()}`);
          }
        });

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForFunction(
          () => Boolean((window as unknown as Record<string, unknown>).__SHADER_TEST_DONE__),
          null,
          { timeout: 30000 },
        );

        const result = await page.evaluate(() => {
          return (
            window as unknown as {
              __SHADER_TEST_DONE__: {
                ok: boolean;
                programsCount?: number;
                panelHasLegend?: boolean;
                collapsedAfterCanvasClick?: boolean;
                error?: string;
              };
            }
          ).__SHADER_TEST_DONE__;
        });

        expect(errors).toEqual([]);
        expect(result.ok, result.error).toBe(true);
        expect(result.programsCount).toBeGreaterThanOrEqual(12);
        expect(result.panelHasLegend).toBe(true);
        expect(result.collapsedAfterCanvasClick).toBe(true);
      } finally {
        await browser.close();
        server.close();
        await viteServer.close();
      }
    },
    60000,
  );
});
