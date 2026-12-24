import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type * as Playwright from 'playwright-core';
import * as THREE from 'three';
import { createServer } from 'vite';
import { describe, expect, it } from 'vitest';
import {
  BUILDING_ARCHETYPE_PALETTE_DEBUG,
  BUILDING_HEIGHT_SOURCE_PALETTE_DEBUG,
  buildFacadeFragmentPreamble,
  createBuildingMaterialSet,
  FACADE_FRAGMENT_COLOR,
  FACADE_FRAGMENT_EMISSIVE,
  FACADE_FRAGMENT_METALNESS,
  FACADE_FRAGMENT_ROUGHNESS,
  FACADE_VERTEX_BODY,
  FACADE_VERTEX_PREAMBLE,
} from '../../src/render/buildingMaterial.ts';
import {
  estimateTextureGpuBytes,
  FACADE_ATLAS_CELLS,
  FACADE_ATLAS_GRID,
  FACADE_ATLAS_SIZE,
  getDefaultFacadeAtlasUrls,
  loadFacadeAtlasSet,
} from '../../src/render/facadeAtlas.ts';
import {
  buildRoofPropInstances,
  createRoofPropGeometries,
  createRoofPropMaterial,
  ROOF_PROP_TYPE_IDS,
  RoofPropManager,
} from '../../src/render/roofProps.ts';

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

describe('facadeAtlas', () => {
  it('defines matching 4x4 atlas grid cells and PNG assets on disk', () => {
    expect(FACADE_ATLAS_SIZE).toBe(1024);
    expect(FACADE_ATLAS_GRID).toBe(4);
    expect(Object.keys(FACADE_ATLAS_CELLS)).toHaveLength(16);

    // Row 0 top of PNG -> V in [0.75, 1.0] for flipY=true
    expect(FACADE_ATLAS_CELLS.art_deco).toEqual({
      col: 0,
      row: 0,
      u0: 0,
      v0: 0.75,
      u1: 0.25,
      v1: 1,
    });
    expect(FACADE_ATLAS_CELLS.clutter_stains).toEqual({
      col: 3,
      row: 3,
      u0: 0.75,
      v0: 0,
      u1: 1,
      v1: 0.25,
    });

    const urls = getDefaultFacadeAtlasUrls('/bambaiya/');
    expect(urls.albedo).toBe('/bambaiya/textures/facade-atlas-albedo.png');
    expect(urls.mask).toBe('/bambaiya/textures/facade-atlas-mask.png');

    const albedoPath = path.join(WEB_DIR, 'public/textures/facade-atlas-albedo.png');
    const maskPath = path.join(WEB_DIR, 'public/textures/facade-atlas-mask.png');
    expect(fs.existsSync(albedoPath)).toBe(true);
    expect(fs.existsSync(maskPath)).toBe(true);
    expect(fs.statSync(albedoPath).size).toBeLessThan(2 * 1024 * 1024);
    expect(fs.statSync(maskPath).size).toBeLessThan(2 * 1024 * 1024);

    // Two 1024x1024 mip-mapped RGBA8 atlases ~11.18 MB GPU RAM (well under 160 MB Low)
    const twoAtlasGpuMb = (2 * estimateTextureGpuBytes(1024, 1024, true)) / (1024 * 1024);
    expect(twoAtlasGpuMb).toBeGreaterThan(10);
    expect(twoAtlasGpuMb).toBeLessThan(12);
  });

  it('loads safe fallback DataTextures in Node/Vitest and disposes cleanly', async () => {
    const atlas = loadFacadeAtlasSet();
    await atlas.whenReady();
    expect(atlas.isLoaded).toBe(true);
    expect(atlas.isFallback).toBe(true);
    expect(atlas.albedo.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(atlas.mask.colorSpace).toBe(THREE.NoColorSpace);
    expect(atlas.getEstimatedTextureBytes()).toBeGreaterThan(0);

    let albedoDisposed = false;
    let maskDisposed = false;
    atlas.albedo.addEventListener('dispose', () => {
      albedoDisposed = true;
    });
    atlas.mask.addEventListener('dispose', () => {
      maskDisposed = true;
    });

    atlas.dispose();
    atlas.dispose(); // idempotent
    expect(albedoDisposed).toBe(true);
    expect(maskDisposed).toBe(true);
    expect(atlas.getEstimatedTextureBytes()).toBe(0);
    expect(atlas.getEstimatedTextureMb()).toBe(0);
  });
});

describe('buildingMaterial', () => {
  it('declares base and additive ADR-0008 attributes with balanced GLSL snippets', () => {
    for (const attr of [
      '_ARCHETYPE_ID',
      '_ROOF_ID',
      '_BUILDING_HEIGHT',
      '_BUILDING_SEED',
      '_HEIGHT_SOURCE',
      '_STOREY_COUNT',
      '_GROUND_FLOOR',
      '_FACADE_WIDTH',
      '_BASE_AO',
    ]) {
      expect(FACADE_VERTEX_PREAMBLE).toContain(attr);
    }

    expect(BUILDING_ARCHETYPE_PALETTE_DEBUG).toHaveLength(10);
    expect(BUILDING_HEIGHT_SOURCE_PALETTE_DEBUG).toHaveLength(4);

    const snippets = [
      FACADE_VERTEX_PREAMBLE,
      FACADE_VERTEX_BODY,
      buildFacadeFragmentPreamble('facade'),
      buildFacadeFragmentPreamble('roof'),
      buildFacadeFragmentPreamble('generic'),
      FACADE_FRAGMENT_COLOR,
      FACADE_FRAGMENT_ROUGHNESS,
      FACADE_FRAGMENT_METALNESS,
      FACADE_FRAGMENT_EMISSIVE,
    ];
    for (const src of snippets) {
      expect(src).not.toContain('undefined');
      expect(src).not.toContain('NaN');
      const open = (src.match(/\{/g) ?? []).length;
      const close = (src.match(/\}/g) ?? []).length;
      expect(open).toBe(close);
    }

    const stdVert = THREE.ShaderLib.standard.vertexShader;
    const stdFrag = THREE.ShaderLib.standard.fragmentShader;
    expect(stdVert).toContain('#include <begin_vertex>');
    expect(stdFrag).toContain('#include <color_fragment>');
    expect(stdFrag).toContain('#include <roughnessmap_fragment>');
    expect(stdFrag).toContain('#include <metalnessmap_fragment>');
    expect(stdFrag).toContain('#include <emissivemap_fragment>');
  });

  it('creates 3 shared materials, updates uniforms, and disposes owned atlas cleanly', () => {
    const set = createBuildingMaterialSet({ forceFallbackAtlas: true });
    expect(set.getMaterial('facade')).toBe(set.facade);
    expect(set.getMaterial('roof')).toBe(set.roof);
    expect(set.getMaterial('generic')).toBe(set.generic);
    expect(set.facade).not.toBe(set.roof);

    const sky = {
      sunDirection: new THREE.Vector3(0.2, 0.9, 0.3).normalize(),
      sunColor: new THREE.Color(0xffdca8),
      horizonColor: new THREE.Color(0xdf9e78),
      zenithColor: new THREE.Color(0x28436e),
    };
    set.update(42.5, 0.8, 0.6, 'archetype', sky);
    expect(set.uniforms.uTimeSec.value).toBe(42.5);
    expect(set.uniforms.uNightFactor.value).toBe(0.8);
    expect(set.uniforms.uWetness.value).toBe(0.6);
    expect(set.uniforms.uDebugColorMode.value).toBe(1);
    expect(set.uniforms.uSkyZenithColor.value.getHex()).toBe(0x28436e);

    set.update(43.0, 0.1, 0.0, 'height_source');
    expect(set.uniforms.uDebugColorMode.value).toBe(2);

    set.update(44.0, 0.0, 0.0, 'normal');
    expect(set.uniforms.uDebugColorMode.value).toBe(0);

    let disposedCount = 0;
    for (const m of [set.facade, set.roof, set.generic]) {
      m.addEventListener('dispose', () => {
        disposedCount += 1;
      });
    }
    set.dispose();
    set.dispose();
    expect(disposedCount).toBe(3);
    expect(set.getEstimatedTextureBytes()).toBe(0);
  });
});

describe('roofProps', () => {
  it('builds shared instanced batches for all 5 rooftop prop types and disposes cleanly', () => {
    const geoms = createRoofPropGeometries();
    expect(geoms.size).toBe(5);
    for (const id of Object.values(ROOF_PROP_TYPE_IDS)) {
      const g = geoms.get(id);
      expect(g).toBeDefined();
      expect(g?.getAttribute('aRoofBeacon')).toBeDefined();
      expect(g?.boundingSphere).not.toBeNull();
      g?.dispose();
    }

    const mgr = new RoofPropManager();
    const instances = mgr.createInstances({
      count: 6,
      flags: 0,
      positions: new Float32Array([
        0, 12, 0,
        3, 12, 0,
        6, 12, 0,
        0, 12, 4,
        3, 12, 4,
        6, 12, 4,
      ]),
      yaws: new Float32Array([0, 0.5, 1.0, 1.5, 2.0, 2.5]),
      scales: new Float32Array([1, 1.1, 0.9, 1, 1.2, 1]),
      types: new Uint16Array([0, 0, 1, 2, 3, 4]),
      seeds: new Uint16Array([1, 2, 3, 4, 5, 6]),
    });
    expect(instances).toHaveLength(5);
    const cylBatch = instances.find((m) => m.name === 'roof_props_type_0');
    expect(cylBatch?.count).toBe(2);
    for (const mesh of instances) {
      mesh.dispose();
    }

    // Empty input -> zero draw calls
    const empty = buildRoofPropInstances(
      {
        count: 0,
        flags: 0,
        positions: new Float32Array(0),
        yaws: new Float32Array(0),
        scales: new Float32Array(0),
        types: new Uint16Array(0),
        seeds: new Uint16Array(0),
      },
      mgr.geometries,
      mgr.material,
    );
    expect(empty).toEqual([]);

    mgr.update(10.0, 0.9, 0.4);
    expect(mgr.uniforms.uTimeSec.value).toBe(10.0);
    expect(mgr.uniforms.uNightFactor.value).toBe(0.9);
    expect(mgr.uniforms.uWetness.value).toBe(0.4);

    const standaloneMat = createRoofPropMaterial();
    standaloneMat.dispose();
    mgr.dispose();
    mgr.dispose();
  });
});

const FACADE_SHADER_TEST_HTML = `<!doctype html>
<html>
<head><link rel="icon" href="data:,"></head>
<body>
  <canvas id="c" width="256" height="256"></canvas>
  <script type="module">
    import * as THREE from 'three';
    import { createBuildingMaterialSet } from '/src/render/buildingMaterial.ts';
    import { RoofPropManager } from '/src/render/roofProps.ts';

    try {
      const canvas = document.getElementById('c');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
      renderer.setSize(256, 256, false);

      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xffffff, 0.7));
      const dir = new THREE.DirectionalLight(0xfff1d6, 1.4);
      dir.position.set(10, 20, 12);
      scene.add(dir);

      const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 500);
      camera.position.set(0, 18, 46);
      camera.lookAt(0, 12, 0);

      const bSet = createBuildingMaterialSet({ forceFallbackAtlas: true });
      const rpMgr = new RoofPropManager();

      // 1) Full ADR-0008 building geometry
      const fullGeom = new THREE.BoxGeometry(10, 26, 10);
      const count = fullGeom.getAttribute('position').count;
      fullGeom.setAttribute('_ARCHETYPE_ID', new THREE.BufferAttribute(new Float32Array(count).fill(0), 1));
      fullGeom.setAttribute('_ROOF_ID', new THREE.BufferAttribute(new Float32Array(count).fill(0), 1));
      fullGeom.setAttribute('_BUILDING_HEIGHT', new THREE.BufferAttribute(new Float32Array(count).fill(72), 1));
      fullGeom.setAttribute('_BUILDING_SEED', new THREE.BufferAttribute(new Float32Array(count).fill(0.35), 1));
      fullGeom.setAttribute('_HEIGHT_SOURCE', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1));
      fullGeom.setAttribute('_STOREY_COUNT', new THREE.BufferAttribute(new Float32Array(count).fill(21), 1));
      fullGeom.setAttribute('_GROUND_FLOOR', new THREE.BufferAttribute(new Float32Array(count).fill(0), 1));
      fullGeom.setAttribute('_FACADE_WIDTH', new THREE.BufferAttribute(new Float32Array(count).fill(10), 1));
      fullGeom.setAttribute('_BASE_AO', new THREE.BufferAttribute(new Float32Array(count).fill(0.78), 1));

      for (const grp of ['facade', 'roof', 'generic']) {
        const mesh = new THREE.Mesh(fullGeom, bSet.getMaterial(grp));
        mesh.position.set((grp === 'facade' ? -14 : grp === 'roof' ? 0 : 14), 13, 0);
        scene.add(mesh);
      }

      // 2) Legacy geometry missing additive ADR-0008 attrs (safe fallback test)
      const legacyGeom = new THREE.BoxGeometry(8, 16, 8);
      const lCount = legacyGeom.getAttribute('position').count;
      legacyGeom.setAttribute('_ARCHETYPE_ID', new THREE.BufferAttribute(new Float32Array(lCount).fill(3), 1));
      legacyGeom.setAttribute('_ROOF_ID', new THREE.BufferAttribute(new Float32Array(lCount).fill(4), 1));
      legacyGeom.setAttribute('_BUILDING_HEIGHT', new THREE.BufferAttribute(new Float32Array(lCount).fill(16), 1));
      legacyGeom.setAttribute('_BUILDING_SEED', new THREE.BufferAttribute(new Float32Array(lCount).fill(0.62), 1));
      legacyGeom.setAttribute('_HEIGHT_SOURCE', new THREE.BufferAttribute(new Float32Array(lCount).fill(3), 1));
      const legacyMesh = new THREE.Mesh(legacyGeom, bSet.facade);
      legacyMesh.position.set(0, 8, -16);
      scene.add(legacyMesh);

      // 3) Rooftop prop instanced batches
      const rpMeshes = rpMgr.createInstances({
        count: 5,
        flags: 0,
        positions: new Float32Array([-4, 26, 0, -2, 26, 0, 0, 26, 0, 2, 26, 0, 4, 26, 0]),
        yaws: new Float32Array([0, 0.4, 0.8, 1.2, 1.6]),
        scales: new Float32Array([1, 1, 1, 1, 1]),
        types: new Uint16Array([0, 1, 2, 3, 4]),
        seeds: new Uint16Array([1, 2, 3, 4, 5]),
      });
      for (const m of rpMeshes) scene.add(m);

      // Render day, night, monsoon, archetype debug, height_source debug
      bSet.update(5.0, 0.0, 0.0, 'normal');
      rpMgr.update(5.0, 0.0, 0.0);
      renderer.compile(scene, camera);
      renderer.render(scene, camera);

      bSet.update(6.2, 1.0, 0.85, 'normal');
      rpMgr.update(6.2, 1.0, 0.85);
      renderer.render(scene, camera);

      bSet.update(7.0, 0.0, 0.0, 'archetype');
      renderer.render(scene, camera);

      bSet.update(8.0, 0.0, 0.0, 'height_source');
      renderer.render(scene, camera);

      const gl = renderer.getContext();
      const glErr = gl.getError();
      const programsCount = renderer.info.programs?.length ?? 0;

      fullGeom.dispose();
      legacyGeom.dispose();
      for (const m of rpMeshes) m.dispose();
      rpMgr.dispose();
      bSet.dispose();
      renderer.dispose();

      window.__FACADE_TEST_DONE__ = { ok: glErr === 0, glErr, programsCount };
    } catch (err) {
      window.__FACADE_TEST_DONE__ = { ok: false, error: String(err) };
    }
  </script>
</body>
</html>`;

describe('Facade & roof prop headless WebGL2 compilation', () => {
  const browserPath = findBrowserExecutable();

  it.skipIf(!browserPath)(
    'compiles facade/roof/generic/roof-prop shaders with full & missing ADR-0008 attrs and zero GL errors',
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
          watch: null,
        },
        appType: 'custom',
      });

      const server = http.createServer((req, res) => {
        if (req.url === '/__facade_shader_test__.html') {
          void viteServer
            .transformIndexHtml(req.url, FACADE_SHADER_TEST_HTML)
            .then((html) => {
              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(html);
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
        throw new Error('Failed to bind facade test server');
      }

      const url = `http://127.0.0.1:${address.port}/__facade_shader_test__.html`;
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
          const text = msg.text();
          if (text.includes('GPU stall due to ReadPixels')) {
            return;
          }
          if (
            msg.type() === 'error' ||
            text.includes('SHADER') ||
            text.includes('GL_')
          ) {
            errors.push(`console(${msg.type()}): ${text}`);
          }
        });

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForFunction(
          () => Boolean((window as unknown as Record<string, unknown>).__FACADE_TEST_DONE__),
          null,
          { timeout: 30000 },
        );

        const result = await page.evaluate(() => {
          return (
            window as unknown as {
              __FACADE_TEST_DONE__: {
                ok: boolean;
                glErr?: number;
                programsCount?: number;
                error?: string;
              };
            }
          ).__FACADE_TEST_DONE__;
        });

        expect(errors).toEqual([]);
        expect(result.ok, result.error).toBe(true);
        expect(result.glErr).toBe(0);
        expect(result.programsCount).toBeGreaterThanOrEqual(4);
      } finally {
        await browser.close();
        server.close();
        await viteServer.close();
      }
    },
    60000,
  );
});
