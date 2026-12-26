import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type * as Playwright from 'playwright-core';
import * as THREE from 'three';
import { createServer } from 'vite';
import { describe, expect, it } from 'vitest';
import type { RoadSurfaceKind } from '../../src/core/worldInterfaces.ts';
import {
  buildPbrBuildingDeferredFrag,
  buildPbrRoadDeferredFrag,
  createFacadeTextureArrayBank,
  createTextureArrayBank,
  estimateArrayTextureGpuBytes,
  FACADE_LAYER_INDEX,
  FACADE_LAYER_NAMES,
  M7R_MAT_FLAG_GLASS,
  M7R_MAT_FLAG_ROAD_WET,
  M7R_PASS_FORWARD_TRANSPARENT,
  M7R_PASS_GBUFFER,
  PBR_COMMON_GLSL,
  PBR_GROUND_DEFERRED_FRAG,
  PBR_MRT_OUTPUTS_GLSL,
  PBR_SEA_FRAG,
  PbrMaterialFactory,
  replaceLayerFromImageData,
  SURFACE_LAYER_INDEX,
  SURFACE_LAYER_NAMES,
} from '../../src/render/pbr/index.ts';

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

describe('textureArrayBank', () => {
  it('builds aligned surface and facade DataArrayTexture banks with valid colorSpaces and mipmaps', () => {
    const surfaceBank = createTextureArrayBank({ size: 32, maxAnisotropy: 16 });
    expect(surfaceBank.layerCount).toBe(SURFACE_LAYER_NAMES.length);
    expect(surfaceBank.size).toBe(32);
    expect(surfaceBank.maskArray).toBeNull();
    expect(surfaceBank.albedoArray).toBeInstanceOf(THREE.DataArrayTexture);
    expect(surfaceBank.albedoArray.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(surfaceBank.normalArray.colorSpace).toBe(THREE.NoColorSpace);
    expect(surfaceBank.ormhArray.colorSpace).toBe(THREE.NoColorSpace);
    expect(surfaceBank.albedoArray.generateMipmaps).toBe(true);
    expect(surfaceBank.albedoArray.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    expect(surfaceBank.albedoArray.anisotropy).toBe(4); // clamped [1,4]
    expect(surfaceBank.getLayerIndex('asphalt')).toBe(SURFACE_LAYER_INDEX.asphalt);
    expect(surfaceBank.getLayerIndex('park_grass')).toBe(SURFACE_LAYER_INDEX.park_grass);

    const expectedSurfaceBytes =
      estimateArrayTextureGpuBytes(32, 32, SURFACE_LAYER_NAMES.length, true) * 3;
    expect(surfaceBank.getEstimatedTextureBytes()).toBe(expectedSurfaceBytes);

    const facadeBank = createFacadeTextureArrayBank({ size: 32, maxAnisotropy: 2 });
    expect(facadeBank.layerCount).toBe(FACADE_LAYER_NAMES.length);
    expect(facadeBank.maskArray).toBeInstanceOf(THREE.DataArrayTexture);
    expect(facadeBank.maskArray?.colorSpace).toBe(THREE.NoColorSpace);
    expect(facadeBank.albedoArray.anisotropy).toBe(2);
    expect(facadeBank.getLayerIndex('highrise_glass')).toBe(FACADE_LAYER_INDEX.highrise_glass);
    expect(facadeBank.getLayerIndex('corrugated_roof')).toBe(FACADE_LAYER_INDEX.corrugated_roof);

    // Replace a single layer in-place (simulating Phase B CC0 WebP/JPEG swap)
    const sliceLen = 32 * 32 * 4;
    const red = new Uint8Array(sliceLen);
    const flatN = new Uint8Array(sliceLen);
    const ormh = new Uint8Array(sliceLen);
    const msk = new Uint8Array(sliceLen);
    for (let i = 0; i < 32 * 32; i += 1) {
      red[i * 4] = 220;
      red[i * 4 + 1] = 20;
      red[i * 4 + 2] = 30;
      red[i * 4 + 3] = 255;
      flatN[i * 4] = 128;
      flatN[i * 4 + 1] = 128;
      flatN[i * 4 + 2] = 255;
      flatN[i * 4 + 3] = 255;
      ormh[i * 4] = 255;
      ormh[i * 4 + 1] = 64;
      ormh[i * 4 + 2] = 12;
      ormh[i * 4 + 3] = 200;
      msk[i * 4] = 255;
      msk[i * 4 + 3] = 255;
    }

    replaceLayerFromImageData(facadeBank, 4, {
      albedo: red,
      normal: flatN,
      ormh,
      mask: msk,
      width: 32,
      height: 32,
    });
    const albBuf = facadeBank.albedoArray.image.data as Uint8Array;
    expect(albBuf[4 * sliceLen]).toBe(220);
    expect(albBuf[4 * sliceLen + 1]).toBe(20);
    expect(facadeBank.albedoArray.layerUpdates.has(4)).toBe(true);
    expect(() =>
      replaceLayerFromImageData(facadeBank, 99, {
        albedo: red,
        normal: flatN,
        ormh,
        width: 32,
        height: 32,
      }),
    ).toThrow(RangeError);

    let disposedCount = 0;
    surfaceBank.albedoArray.addEventListener('dispose', () => {
      disposedCount += 1;
    });
    surfaceBank.normalArray.addEventListener('dispose', () => {
      disposedCount += 1;
    });
    surfaceBank.ormhArray.addEventListener('dispose', () => {
      disposedCount += 1;
    });
    surfaceBank.dispose();
    surfaceBank.dispose(); // idempotent
    expect(disposedCount).toBe(3);
    expect(surfaceBank.getEstimatedTextureBytes()).toBe(0);

    facadeBank.dispose();
    expect(facadeBank.getEstimatedTextureBytes()).toBe(0);
  });
});

describe('pbrCommon GLSL contract & material factory', () => {
  it('defines exact MRT layout, octahedral encode/decode, hex anti-tiling, triplanar & puddle helpers', () => {
    expect(PBR_MRT_OUTPUTS_GLSL).toContain('layout(location = 0) out vec4 gAlbedoAo;');
    expect(PBR_MRT_OUTPUTS_GLSL).toContain('layout(location = 1) out vec4 gNormalRoughMetal;');
    expect(PBR_MRT_OUTPUTS_GLSL).toContain('layout(location = 2) out vec4 gEmissiveFlags;');
    expect(PBR_MRT_OUTPUTS_GLSL).toContain('layout(location = 3) out vec4 gVelocity;');

    for (const sym of [
      'octEncode',
      'octDecode',
      'sampleArrayHexAntiTile',
      'sampleArrayTriplanar',
      'applyWetnessAndPuddles',
      'pbrComputeVelocity',
    ]) {
      expect(PBR_COMMON_GLSL).toContain(sym);
    }

    expect(PBR_GROUND_DEFERRED_FRAG).toContain('sampleArrayHexAntiTile');
    expect(PBR_GROUND_DEFERRED_FRAG).toContain('sampleArrayTriplanar');
    expect(PBR_GROUND_DEFERRED_FRAG).toContain('applyWetnessAndPuddles');
    expect(buildPbrRoadDeferredFrag('asphalt')).toContain(M7R_MAT_FLAG_ROAD_WET.toFixed(2));
    expect(buildPbrBuildingDeferredFrag('facade')).toContain(M7R_MAT_FLAG_GLASS.toFixed(2));
    expect(PBR_SEA_FRAG).toContain('sampleSeaReflection');

    const roadKinds: RoadSurfaceKind[] = [
      'asphalt',
      'concrete',
      'sidewalk',
      'crosswalk',
      'bridge_deck',
      'bridge_pier',
      'rail',
    ];
    for (const src of [
      PBR_COMMON_GLSL,
      PBR_GROUND_DEFERRED_FRAG,
      buildPbrBuildingDeferredFrag('facade'),
      buildPbrBuildingDeferredFrag('roof'),
      buildPbrBuildingDeferredFrag('generic'),
      PBR_SEA_FRAG,
      ...roadKinds.map((k) => buildPbrRoadDeferredFrag(k)),
    ]) {
      const open = (src.match(/\{/g) ?? []).length;
      const close = (src.match(/\}/g) ?? []).length;
      expect(open).toBe(close);
      expect(src).not.toContain('undefined');
      expect(src).not.toContain('NaN');
    }
  });

  it('switches cleanly between deferred and forward modes, tags m7rPass, syncs uniforms, and disposes', () => {
    const factory = new PbrMaterialFactory({
      mode: 'deferred',
      surfaceResolution: 32,
      facadeResolution: 32,
    });
    expect(factory.getMode()).toBe('deferred');
    expect(factory.getEstimatedTextureBytes()).toBeGreaterThan(0);

    const defGround = factory.getTerrainMaterial(null);
    const defRoad = factory.getRoadMaterial('asphalt');
    const defBldg = factory.getBuildingMaterial('facade', 'l0');
    const sea = factory.getWaterMaterial();

    expect(defGround).toBeInstanceOf(THREE.ShaderMaterial);
    expect(defRoad).toBeInstanceOf(THREE.ShaderMaterial);
    expect(defBldg).toBeInstanceOf(THREE.ShaderMaterial);
    expect(defGround.userData.m7rPass).toBe(M7R_PASS_GBUFFER);
    expect(defRoad.userData.m7rPass).toBe(M7R_PASS_GBUFFER);
    expect(defBldg.userData.m7rPass).toBe(M7R_PASS_GBUFFER);
    expect(defGround.userData.m7rGbuffer).toBe(true);
    expect(defRoad.userData.m7rGbuffer).toBe(true);
    expect(defBldg.userData.m7rGbuffer).toBe(true);
    expect(sea.userData.m7rPass).toBe(M7R_PASS_FORWARD_TRANSPARENT);
    expect(sea.userData.m7rGbuffer).toBe(false);

    // Sync uniforms in place
    const prevVp = new THREE.Matrix4().makeTranslation(1, 2, 3);
    const jitter = new THREE.Vector2(0.001, -0.002);
    factory.syncUniforms({
      prevViewProj: prevVp,
      jitterOffset: jitter,
      timeSec: 12.5,
      nightFactor: 0.75,
      wetness: 0.85,
      debugColorMode: 'archetype',
    });
    const shared = factory.getSharedUniforms();
    expect(shared.uPrevViewProj.value.equals(prevVp)).toBe(true);
    expect(shared.uJitterOffset.value.x).toBeCloseTo(0.001, 6);
    expect(shared.uTimeSec.value).toBe(12.5);
    expect(shared.uNightFactor.value).toBe(0.75);
    expect(shared.uWetness.value).toBe(0.85);
    expect(shared.uDebugColorMode.value).toBe(1);

    factory.syncUniforms({ debugColorMode: 2 });
    expect(shared.uDebugColorMode.value).toBe(2);
    factory.syncUniforms({ debugColorMode: 'normal' });
    expect(shared.uDebugColorMode.value).toBe(0);

    // Environment probe wiring on Arabian Sea
    const probeTex = new THREE.DataTexture(new Uint8Array([200, 150, 100, 255]), 1, 1);
    factory.setEnvironmentProbe(probeTex);
    expect(sea.uniforms.uHasEnvProbe?.value).toBe(1.0);
    expect(sea.uniforms.uEnvProbe?.value).toBe(probeTex);
    factory.setEnvironmentProbe(null);
    expect(sea.uniforms.uHasEnvProbe?.value).toBe(0.0);
    probeTex.dispose();

    const seaPlane = factory.createSeaPlane(4000);
    expect(seaPlane.userData.m7rPass).toBe(M7R_PASS_FORWARD_TRANSPARENT);
    expect(seaPlane.geometry.getAttribute('_SHORE_DIST').getX(0)).toBeGreaterThanOrEqual(200);
    seaPlane.geometry.dispose();

    // Forward fallback mode
    factory.setMode('forward');
    const fwdGround = factory.getTerrainMaterial(null);
    const fwdRoad = factory.getRoadMaterial('asphalt');
    const fwdBldg = factory.getBuildingMaterial('facade', 'l0');
    expect(fwdGround).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(fwdRoad).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(fwdBldg).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(fwdGround.userData.m7rGbuffer).toBe(false);
    expect(fwdRoad.userData.m7rGbuffer).toBe(false);
    expect(fwdBldg.userData.m7rGbuffer).toBe(false);

    factory.dispose();
    factory.dispose();
    expect(factory.getEstimatedTextureBytes()).toBe(0);
  });
});

const PBR_WEBGL2_TEST_HTML = `<!doctype html>
<html>
<head><link rel="icon" href="data:,"></head>
<body>
  <canvas id="c" width="256" height="256"></canvas>
  <script type="module">
    import * as THREE from 'three';
    import { PbrMaterialFactory } from '/src/render/pbr/index.ts';

    try {
      const canvas = document.getElementById('c');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
      renderer.setSize(256, 256, false);

      const gl = renderer.getContext();
      if (!(gl instanceof WebGL2RenderingContext)) {
        throw new Error('Expected WebGL2RenderingContext');
      }

      const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 500);
      camera.position.set(0, 16, 42);
      camera.lookAt(0, 6, 0);
      camera.updateMatrixWorld();

      const factory = new PbrMaterialFactory({
        mode: 'deferred',
        surfaceResolution: 32,
        facadeResolution: 32,
      });

      const prevVp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      factory.syncUniforms({
        prevViewProj: prevVp,
        jitterOffset: new THREE.Vector2(0.001, -0.001),
        timeSec: 4.5,
        nightFactor: 0.85,
        wetness: 0.9,
        debugColorMode: 0,
      });

      // 4-attachment MRT G-buffer target matching engine contract
      const mrtTarget = new THREE.WebGLRenderTarget(128, 128, {
        count: 4,
        type: THREE.HalfFloatType,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: true,
      });
      mrtTarget.depthTexture = new THREE.DepthTexture(128, 128);
      mrtTarget.depthTexture.format = THREE.DepthFormat;
      mrtTarget.depthTexture.type = THREE.UnsignedIntType;

      const deferredScene = new THREE.Scene();

      // Ground (with full ADR-0008 attrs + macro map)
      const groundGeom = new THREE.PlaneGeometry(60, 60, 4, 4);
      groundGeom.rotateX(-Math.PI / 2);
      const gc = groundGeom.getAttribute('position').count;
      groundGeom.setAttribute('_GROUND_CLASS', new THREE.BufferAttribute(new Float32Array(gc).fill(2), 1));
      groundGeom.setAttribute('_GROUND_BLEND', new THREE.BufferAttribute(new Float32Array(gc * 4).fill(0.25), 4));
      groundGeom.setAttribute('_SHORE_DIST', new THREE.BufferAttribute(new Float32Array(gc).fill(8), 1));
      groundGeom.setAttribute('_BASE_AO', new THREE.BufferAttribute(new Float32Array(gc).fill(0.9), 1));
      const macroTex = new THREE.DataTexture(new Uint8Array([140, 130, 110, 255]), 1, 1);
      macroTex.colorSpace = THREE.SRGBColorSpace;
      macroTex.needsUpdate = true;
      deferredScene.add(new THREE.Mesh(groundGeom, factory.getTerrainMaterial(macroTex)));

      // Ground plain (missing attrs)
      const plainGeom = new THREE.PlaneGeometry(20, 20);
      plainGeom.rotateX(-Math.PI / 2);
      const plainGround = new THREE.Mesh(plainGeom, factory.getTerrainMaterial(null));
      plainGround.position.set(25, 0.1, 0);
      deferredScene.add(plainGround);

      // All 7 road surface kinds
      const roadGeom = new THREE.PlaneGeometry(6, 12);
      roadGeom.rotateX(-Math.PI / 2);
      const roadKinds = ['asphalt', 'concrete', 'sidewalk', 'crosswalk', 'bridge_deck', 'bridge_pier', 'rail'];
      roadKinds.forEach((kind, idx) => {
        const m = new THREE.Mesh(roadGeom, factory.getRoadMaterial(kind));
        m.position.set(-20 + idx * 7, 0.25, 6);
        deferredScene.add(m);
      });

      // Buildings (facade, roof, generic) with full ADR-0008 attrs
      const bldgGeom = new THREE.BoxGeometry(8, 68, 8);
      const bc = bldgGeom.getAttribute('position').count;
      bldgGeom.setAttribute('_ARCHETYPE_ID', new THREE.BufferAttribute(new Float32Array(bc).fill(4), 1));
      bldgGeom.setAttribute('_ROOF_ID', new THREE.BufferAttribute(new Float32Array(bc).fill(0), 1));
      bldgGeom.setAttribute('_BUILDING_HEIGHT', new THREE.BufferAttribute(new Float32Array(bc).fill(68), 1));
      bldgGeom.setAttribute('_BUILDING_SEED', new THREE.BufferAttribute(new Float32Array(bc).fill(0.4), 1));
      bldgGeom.setAttribute('_HEIGHT_SOURCE', new THREE.BufferAttribute(new Float32Array(bc).fill(1), 1));
      bldgGeom.setAttribute('_STOREY_COUNT', new THREE.BufferAttribute(new Float32Array(bc).fill(19), 1));
      bldgGeom.setAttribute('_GROUND_FLOOR', new THREE.BufferAttribute(new Float32Array(bc).fill(0), 1));
      bldgGeom.setAttribute('_FACADE_WIDTH', new THREE.BufferAttribute(new Float32Array(bc).fill(8), 1));
      bldgGeom.setAttribute('_BASE_AO', new THREE.BufferAttribute(new Float32Array(bc).fill(0.82), 1));

      for (const [i, grp] of ['facade', 'roof', 'generic'].entries()) {
        const mesh = new THREE.Mesh(bldgGeom, factory.getBuildingMaterial(grp, 'l0'));
        mesh.position.set(-10 + i * 10, 34, -10);
        deferredScene.add(mesh);
      }

      // Render deferred MRT in debugColorMode 0, 1, 2
      renderer.setRenderTarget(mrtTarget);
      for (const mode of [0, 1, 2]) {
        factory.syncUniforms({ debugColorMode: mode });
        renderer.render(deferredScene, camera);
      }

      // Forward scene (Low fallback + Arabian Sea)
      factory.setMode('forward');
      factory.syncUniforms({ debugColorMode: 0, wetness: 0.7, nightFactor: 0.3 });
      const fwdScene = new THREE.Scene();
      fwdScene.add(new THREE.AmbientLight(0xffffff, 0.7));
      const dir = new THREE.DirectionalLight(0xfff1d6, 1.4);
      dir.position.set(10, 20, 12);
      fwdScene.add(dir);
      fwdScene.add(new THREE.Mesh(groundGeom, factory.getTerrainMaterial(macroTex)));
      roadKinds.forEach((kind, idx) => {
        const m = new THREE.Mesh(roadGeom, factory.getRoadMaterial(kind));
        m.position.set(-20 + idx * 7, 0.25, 6);
        fwdScene.add(m);
      });
      for (const [i, grp] of ['facade', 'roof', 'generic'].entries()) {
        const mesh = new THREE.Mesh(bldgGeom, factory.getBuildingMaterial(grp, 'l0'));
        mesh.position.set(-10 + i * 10, 34, -10);
        fwdScene.add(mesh);
      }
      const seaPlane = factory.createSeaPlane(200);
      fwdScene.add(seaPlane);

      const probeTex = new THREE.DataTexture(new Uint8Array([180, 200, 230, 255]), 1, 1);
      probeTex.colorSpace = THREE.SRGBColorSpace;
      probeTex.needsUpdate = true;
      factory.setEnvironmentProbe(probeTex);

      renderer.setRenderTarget(null);
      renderer.render(fwdScene, camera);

      const glErr = gl.getError();
      const programsCount = renderer.info.programs?.length ?? 0;

      // Cleanup
      groundGeom.dispose();
      plainGeom.dispose();
      roadGeom.dispose();
      bldgGeom.dispose();
      seaPlane.geometry.dispose();
      macroTex.dispose();
      probeTex.dispose();
      mrtTarget.depthTexture.dispose();
      mrtTarget.dispose();
      factory.dispose();
      renderer.dispose();

      window.__PBR_TEST_DONE__ = { ok: glErr === 0, glErr, programsCount };
    } catch (err) {
      window.__PBR_TEST_DONE__ = { ok: false, error: String(err) };
    }
  </script>
</body>
</html>`;

describe('PBR texture-array headless WebGL2 MRT & forward compilation', () => {
  const browserPath = findBrowserExecutable();

  it.skipIf(!browserPath)(
    'compiles deferred MRT (4 targets) and forward materials with zero GL/ANGLE warnings',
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
        if (req.url === '/__pbr_shader_test__.html') {
          void viteServer
            .transformIndexHtml(req.url, PBR_WEBGL2_TEST_HTML)
            .then((html) => {
              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(html.replace(/<script[^>]*\/@vite\/client[^>]*><\/script>\s*/i, ''));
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
        throw new Error('Failed to bind PBR test server');
      }

      const url = `http://127.0.0.1:${address.port}/__pbr_shader_test__.html`;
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
          () => Boolean((window as unknown as Record<string, unknown>).__PBR_TEST_DONE__),
          null,
          { timeout: 45000 },
        );

        const result = await page.evaluate(() => {
          return (
            window as unknown as {
              __PBR_TEST_DONE__: {
                ok: boolean;
                glErr?: number;
                programsCount?: number;
                error?: string;
              };
            }
          ).__PBR_TEST_DONE__;
        });

        expect(errors).toEqual([]);
        expect(result.ok, result.error).toBe(true);
        expect(result.glErr).toBe(0);
        expect(result.programsCount).toBeGreaterThanOrEqual(8);
      } finally {
        await browser.close();
        server.close();
        await viteServer.close();
      }
    },
    60000,
  );
});
