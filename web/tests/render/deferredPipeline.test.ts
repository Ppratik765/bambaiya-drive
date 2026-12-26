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
  classifyObjectPass,
  collectScenePasses,
  computeCsmSplits,
  computeSkyVisibility,
  computeTexelSnappedCascadeMatrix,
  createScenePassLists,
  getCsmAtlasRect,
  getHaltonJitterNdc,
  halton,
  isDeferredGbufferMaterial,
} from '../../src/render/deferred/index.ts';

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

const DEFERRED_TEST_HTML = `<!doctype html>
<html>
<head><link rel="icon" href="data:,"></head>
<body>
  <div id="mount" style="width:256px;height:256px"></div>
  <script type="module">
    import * as THREE from 'three';
    import { getQualityPreset } from '/src/core/cityConfig.ts';
    import { OCTAHEDRAL_GLSL3 } from '/src/render/deferred/index.ts';
    import { createWorldScene } from '/src/render/worldScene.ts';

    function makeGbufferTestMaterial(sharedUniforms, baseColor, roughness, metalness, flag, emissive) {
      return new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        userData: { m7rGbuffer: true },
        uniforms: {
          uPrevViewProj: sharedUniforms.uPrevViewProj,
          uJitterOffset: sharedUniforms.uJitterOffset,
          uTimeSec: sharedUniforms.uTimeSec,
          uNightFactor: sharedUniforms.uNightFactor,
          uWetness: sharedUniforms.uWetness,
          uDebugColorMode: sharedUniforms.uDebugColorMode,
          uBaseColor: { value: new THREE.Color(baseColor) },
          uRoughness: { value: roughness },
          uMetalness: { value: metalness },
          uFlag: { value: flag },
          uEmissive: { value: new THREE.Color(emissive) },
        },
        vertexShader: /* glsl */ \`
          uniform mat4 uPrevViewProj;
          uniform vec2 uJitterOffset;
          out vec3 vWorldNormal;
          out vec4 vCurrClip;
          out vec4 vPrevClip;

          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vec4 curr = projectionMatrix * viewMatrix * worldPos;
            vCurrClip = curr;
            vPrevClip = uPrevViewProj * worldPos;
            gl_Position = curr;
          }
        \`,
        fragmentShader: /* glsl */ \`
          precision highp float;
          in vec3 vWorldNormal;
          in vec4 vCurrClip;
          in vec4 vPrevClip;

          uniform vec3 uBaseColor;
          uniform float uRoughness;
          uniform float uMetalness;
          uniform float uFlag;
          uniform vec3 uEmissive;

          layout(location = 0) out vec4 gAlbedoAo;
          layout(location = 1) out vec4 gNormalRoughMetal;
          layout(location = 2) out vec4 gEmissiveFlags;
          layout(location = 3) out vec4 gVelocity;

          \${OCTAHEDRAL_GLSL3}

          void main() {
            vec2 currNdc = vCurrClip.xy / max(vCurrClip.w, 1e-6);
            vec2 prevNdc = vPrevClip.xy / max(vPrevClip.w, 1e-6);
            vec2 vel = (currNdc - prevNdc) * 0.5;
            gAlbedoAo = vec4(uBaseColor, 0.9);
            gNormalRoughMetal = vec4(octEncode(normalize(vWorldNormal)), clamp(uRoughness, 0.04, 1.0), clamp(uMetalness, 0.0, 1.0));
            gEmissiveFlags = vec4(uEmissive, uFlag);
            gVelocity = vec4(vel, 0.0, 1.0);
          }
        \`,
      });
    }

    try {
      const mount = document.getElementById('mount');
      const world = createWorldScene(mount, getQualityPreset('low'));

      // 1. Verify Low tier allocates ZERO deferred render targets
      const lowStats = world.deferred.getStats();
      world.render();
      const baseTexCount = world.renderer.info.memory.textures;

      // Build synthetic scene mixing MRT deferred meshes + non-MRT fallback mesh
      const boxGeo = new THREE.BoxGeometry(12, 18, 12);
      const groundGeo = new THREE.PlaneGeometry(120, 120);
      groundGeo.rotateX(-Math.PI / 2);

      const shared = world.deferred.getSharedUniforms();
      const gbufBuildingMat = makeGbufferTestMaterial(shared, 0xd8c3a5, 0.65, 0.05, 0.0, 0x000000);
      const gbufGlassMat = makeGbufferTestMaterial(shared, 0x6ea0c8, 0.08, 0.85, 0.75, 0x081018);
      const gbufRoadMat = makeGbufferTestMaterial(shared, 0x2a2d32, 0.42, 0.02, 0.50, 0x000000);
      const gbufFoliageMat = makeGbufferTestMaterial(shared, 0x3f6e33, 0.78, 0.0, 0.25, 0x000000);
      const stdFallbackMat = new THREE.MeshStandardMaterial({ color: 0xff9933, roughness: 0.4 });

      const anchor = new THREE.Vector3(435.63, 8, 3663.45);
      const b1 = new THREE.Mesh(boxGeo, gbufBuildingMat);
      b1.position.copy(anchor);
      b1.userData.m7rPass = 'gbuffer';

      const b2 = new THREE.Mesh(boxGeo, gbufGlassMat);
      b2.position.set(anchor.x - 18, anchor.y + 4, anchor.z - 8);
      b2.userData.m7rPass = 'gbuffer';

      const b3 = new THREE.Mesh(boxGeo, gbufFoliageMat);
      b3.position.set(anchor.x + 18, anchor.y - 2, anchor.z + 6);
      b3.userData.m7rPass = 'gbuffer';

      const road = new THREE.Mesh(groundGeo, gbufRoadMat);
      road.position.set(anchor.x, anchor.y - 9, anchor.z);
      road.userData.m7rPass = 'gbuffer';

      // Standard non-MRT material intentionally tagged 'gbuffer' -> must fall back safely to forward
      const fallbackMesh = new THREE.Mesh(boxGeo, stdFallbackMat);
      fallbackMesh.scale.set(0.5, 0.5, 0.5);
      fallbackMesh.position.set(anchor.x, anchor.y + 12, anchor.z + 18);
      fallbackMesh.userData.m7rPass = 'gbuffer';

      world.worldRoot.add(b1, b2, b3, road, fallbackMesh);

      // 2. Switch Low -> High (deferred with 3 CSM cascades, GTAO, volumetrics, TAA, bloom, AgX, CAS)
      const progressEvents = [];
      world.setPreset('high');
      world.weather.setWeather('drizzle', true);
      world.setTimeOfDay(16.8);
      world.update(0.016);
      await world.warmUp((frac, label) => progressEvents.push({ frac, label }));

      const highStats = world.deferred.getStats();

      // Render a few frames with AgX
      world.update(0.016);
      world.render();
      world.update(0.016);
      world.render();

      // Read a center pixel from the WebGL2 default framebuffer to confirm non-black output
      const gl = world.renderer.getContext();
      const pxAgx = new Uint8Array(4);
      gl.readPixels(128, 128, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxAgx);

      // Test ACES tone mapper + custom env texture hook + resize
      world.setToneMapper('aces');
      const toneAfterSet = world.getToneMapper();
      const envTex = new THREE.DataTexture(new Uint8Array([120, 160, 220, 255]), 1, 1);
      envTex.needsUpdate = true;
      world.deferred.setEnvironmentTexture(envTex);
      const extProbeActive = world.deferred.getProbeTexture() === envTex;
      world.deferred.setEnvironmentTexture(null);

      world.resize(320, 200);
      world.update(0.016);
      world.render();

      const pxAces = new Uint8Array(4);
      gl.readPixels(160, 100, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxAces);

      // 3. Switch High -> Medium (2 cascades) -> Ultra (4 cascades, full GTAO) -> Low (0 RTs!)
      world.setPreset('medium');
      world.update(0.016);
      world.render();
      const medStats = world.deferred.getStats();

      world.setPreset('ultra');
      world.update(0.016);
      world.render();
      const ultraStats = world.deferred.getStats();

      world.setPreset('low');
      world.update(0.016);
      world.render();
      const lowAfterCycleStats = world.deferred.getStats();

      // Cleanup user meshes & check texture count delta (zero RT leak across tier switches!)
      world.worldRoot.remove(b1, b2, b3, road, fallbackMesh);
      boxGeo.dispose();
      groundGeo.dispose();
      gbufBuildingMat.dispose();
      gbufGlassMat.dispose();
      gbufRoadMat.dispose();
      gbufFoliageMat.dispose();
      stdFallbackMat.dispose();
      envTex.dispose();

      // Measure leaks after cycling Low -> High -> Med -> Ultra -> Low (and a 2nd cycle!)
      const texAfterCycle1Low = world.renderer.info.memory.textures;
      world.setPreset('high');
      world.update(0.016);
      world.render();
      const texAfterCycle2High = world.renderer.info.memory.textures;

      // Verify G-buffer survival with scene.background=Color AND forward depth occlusion:
      // Red unlit G-buffer box directly in front of camera, bright blue forward box behind it.
      const testBgActive = world.scene.background && world.scene.background.isColor === true;
      const occluderMat = makeGbufferTestMaterial(shared, 0xff1010, 0.5, 0.0, 1.0, 0x000000);
      const occludedBlueMat = new THREE.MeshBasicMaterial({ color: 0x0040ff });
      const occGeo = new THREE.BoxGeometry(20, 20, 2);
      const occluder = new THREE.Mesh(occGeo, occluderMat);
      const behindBlue = new THREE.Mesh(occGeo, occludedBlueMat);
      behindBlue.scale.set(1.5, 1.5, 1);

      const camFwd = new THREE.Vector3();
      world.camera.getWorldDirection(camFwd);
      occluder.position.copy(world.camera.position).addScaledVector(camFwd, 12);
      occluder.lookAt(world.camera.position);
      occluder.userData.m7rPass = 'gbuffer';

      behindBlue.position.copy(world.camera.position).addScaledVector(camFwd, 24);
      behindBlue.lookAt(world.camera.position);
      behindBlue.userData.m7rPass = 'forward-transparent';

      world.worldRoot.add(occluder, behindBlue);
      world.deferred.resetTemporalHistory();
      world.update(0.016);
      world.render();
      const wOcc = world.renderer.domElement.width;
      const hOcc = world.renderer.domElement.height;
      const pxOcclusion = new Uint8Array(4);
      gl.readPixels(Math.floor(wOcc / 2), Math.floor(hOcc / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxOcclusion);

      world.worldRoot.remove(occluder, behindBlue);
      occGeo.dispose();
      occluderMat.dispose();
      occludedBlueMat.dispose();

      world.setPreset('low');
      world.update(0.016);
      world.render();
      const texAfterCycle2Low = world.renderer.info.memory.textures;
      world.dispose();

      window.__DEFERRED_TEST_DONE__ = {
        ok: true,
        lowStats,
        highStats,
        medStats,
        ultraStats,
        lowAfterCycleStats,
        toneAfterSet,
        extProbeActive,
        progressCount: progressEvents.length,
        lastProgressFrac: progressEvents.length > 0 ? progressEvents[progressEvents.length - 1].frac : 0,
        pxAgx: Array.from(pxAgx),
        pxAces: Array.from(pxAces),
        testBgActive,
        pxOcclusion: Array.from(pxOcclusion),
        baseTexCount,
        texAfterCycle1Low,
        texAfterCycle2High,
        texAfterCycle2Low,
        texDelta: texAfterCycle2Low - texAfterCycle1Low,
        programsCount: world.renderer.info.programs?.length ?? 0,
      };
    } catch (err) {
      window.__DEFERRED_TEST_DONE__ = { ok: false, error: String(err && err.stack ? err.stack : err) };
    }
  </script>
</body>
</html>`;

describe('Deferred pipeline pure math & routing helpers', () => {
  it('computes strictly ascending PSSM CSM splits for 1..4 cascades', () => {
    for (const count of [1, 2, 3, 4]) {
      const splits = computeCsmSplits(0.25, 240, count, 0.72);
      expect(splits.length).toBe(count);
      expect(splits[splits.length - 1]).toBeCloseTo(240, 5);
      for (let i = 1; i < splits.length; i++) {
        expect(splits[i]!).toBeGreaterThan(splits[i - 1]!);
      }
      expect(splits[0]!).toBeGreaterThan(0.25);
    }

    const lowLambda = computeCsmSplits(1, 200, 3, 0.0);
    const highLambda = computeCsmSplits(1, 200, 3, 1.0);
    // Logarithmic splits bias much closer to camera than uniform splits
    expect(highLambda[0]!).toBeLessThan(lowLambda[0]!);
  });

  it('produces non-overlapping CSM atlas UV tiles covering [0,1]^2', () => {
    for (const count of [1, 2, 3, 4]) {
      const rects = Array.from({ length: count }, (_, i) => getCsmAtlasRect(i, count));
      for (let i = 0; i < rects.length; i++) {
        const a = rects[i]!;
        expect(a.uOffset).toBeGreaterThanOrEqual(0);
        expect(a.vOffset).toBeGreaterThanOrEqual(0);
        expect(a.uOffset + a.uScale).toBeLessThanOrEqual(1.0001);
        expect(a.vOffset + a.vScale).toBeLessThanOrEqual(1.0001);
        for (let j = i + 1; j < rects.length; j++) {
          const b = rects[j]!;
          const overlapX =
            Math.min(a.uOffset + a.uScale, b.uOffset + b.uScale) - Math.max(a.uOffset, b.uOffset);
          const overlapY =
            Math.min(a.vOffset + a.vScale, b.vOffset + b.vScale) - Math.max(a.vOffset, b.vOffset);
          expect(overlapX <= 0 || overlapY <= 0).toBe(true);
        }
      }
    }
  });

  it('computes finite texel-snapped orthographic cascade matrices', () => {
    const cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.25, 3600);
    cam.position.set(100, 20, 200);
    cam.lookAt(120, 0, 160);
    cam.updateMatrixWorld();

    const lightDir = new THREE.Vector3(0.45, 0.82, 0.35).normalize();
    const mat = new THREE.Matrix4();
    const texelSize = { value: 0 };
    computeTexelSnappedCascadeMatrix(cam, lightDir, 0.25, 35, 1024, mat, texelSize);

    expect(texelSize.value).toBeGreaterThan(0);
    for (const el of mat.elements) {
      expect(Number.isFinite(el)).toBe(true);
    }
  });

  it('generates valid Halton(2,3) sub-pixel NDC jitter sequence', () => {
    expect(halton(1, 2)).toBeCloseTo(0.5, 6);
    expect(halton(2, 2)).toBeCloseTo(0.25, 6);
    expect(halton(1, 3)).toBeCloseTo(1 / 3, 6);
    expect(halton(2, 3)).toBeCloseTo(2 / 3, 6);

    const out = new THREE.Vector2();
    const w = 1280;
    const h = 720;
    for (let i = 0; i < 16; i++) {
      getHaltonJitterNdc(i, w, h, out);
      expect(Math.abs(out.x)).toBeLessThanOrEqual(1 / w + 1e-9);
      expect(Math.abs(out.y)).toBeLessThanOrEqual(1 / h + 1e-9);
    }
  });

  it('evaluates hemisphere sky visibility monotonically', () => {
    const topOpen = computeSkyVisibility({ normalY: 1, bakedAo: 1, gtao: 1 });
    const sideHalf = computeSkyVisibility({ normalY: 0, bakedAo: 0.7, gtao: 0.6 });
    const underOcc = computeSkyVisibility({ normalY: -1, bakedAo: 0.2, gtao: 0.2 });

    expect(topOpen).toBeCloseTo(1.0, 5);
    expect(sideHalf).toBeGreaterThan(underOcc);
    expect(topOpen).toBeGreaterThan(sideHalf);
    expect(underOcc).toBeGreaterThanOrEqual(0.08);
  });

  it('segregates GLSL3 MRT gbuffer meshes from non-MRT standard meshes safely', () => {
    const mrtMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3 });
    const stdMat = new THREE.MeshStandardMaterial();
    const glsl3ForwardMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      userData: { m7rPass: 'forward-transparent', m7rGbuffer: false },
    });

    expect(isDeferredGbufferMaterial(mrtMat)).toBe(true);
    expect(isDeferredGbufferMaterial(stdMat)).toBe(false);
    expect(isDeferredGbufferMaterial(glsl3ForwardMat)).toBe(false);

    const gMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mrtMat);
    gMesh.userData.m7rPass = 'gbuffer';

    const badGMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), stdMat);
    badGMesh.userData.m7rPass = 'gbuffer';

    const glsl3FwdMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glsl3ForwardMat);
    glsl3FwdMesh.userData.m7rPass = 'gbuffer';

    const fwdMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mrtMat);
    fwdMesh.userData.m7rPass = 'forward-transparent';

    const scene = new THREE.Scene();
    scene.add(gMesh, badGMesh, glsl3FwdMesh, fwdMesh);

    expect(classifyObjectPass(gMesh)).toBe('gbuffer');
    expect(classifyObjectPass(badGMesh)).toBe('forward');
    expect(classifyObjectPass(glsl3FwdMesh)).toBe('forward');
    expect(classifyObjectPass(fwdMesh)).toBe('forward');

    const lists = createScenePassLists();
    collectScenePasses(scene, lists);
    expect(lists.gbufferObjects).toEqual([gMesh]);
    expect(lists.forwardObjects).toEqual([badGMesh, glsl3FwdMesh, fwdMesh]);

    gMesh.geometry.dispose();
    badGMesh.geometry.dispose();
    glsl3FwdMesh.geometry.dispose();
    fwdMesh.geometry.dispose();
    mrtMat.dispose();
    stdMat.dispose();
    glsl3ForwardMat.dispose();
  });
});

describe('Headless WebGL2 deferred pipeline', () => {
  const browserPath = findBrowserExecutable();

  it.skipIf(!browserPath)(
    'compiles and executes MRT G-buffer, CSM, Probe, GTAO, Volumetrics, Lighting, TAA, Bloom, AgX/ACES, CAS with zero warnings and zero RT leaks',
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
        if (req.url === '/__deferred_test__.html') {
          void viteServer
            .transformIndexHtml(req.url, DEFERRED_TEST_HTML)
            .then((html) => {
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

      const url = `http://127.0.0.1:${address.port}/__deferred_test__.html`;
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
        const page = await browser.newPage({ viewport: { width: 320, height: 256 } });
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
          const text = msg.text();
          // Ignore ANGLE/SwiftShader's benign performance hint triggered by our test's readPixels()
          if (text.includes('GPU stall due to ReadPixels')) {
            return;
          }
          if (
            msg.type() === 'error' ||
            text.includes('SHADER') ||
            text.includes('GL_') ||
            text.includes('X4000') ||
            text.includes('X3595') ||
            text.includes('Program Info Log') ||
            text.includes('WebGLProgram') ||
            text.includes('INVALID_') ||
            text.includes('FRAMEBUFFER')
          ) {
            errors.push(`console(${msg.type()}): ${text}`);
          }
        });

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForFunction(
          () => Boolean((window as unknown as Record<string, unknown>).__DEFERRED_TEST_DONE__),
          null,
          { timeout: 30000 },
        );

        const result = await page.evaluate(() => {
          return (
            window as unknown as {
              __DEFERRED_TEST_DONE__: {
                ok: boolean;
                error?: string;
                lowStats: { rendererMode: string; rtMemoryMb: number; cascadeCount: number };
                highStats: {
                  rendererMode: string;
                  rtMemoryMb: number;
                  cascadeCount: number;
                  activePasses: string[];
                  gbufferObjectCount: number;
                  forwardObjectCount: number;
                };
                medStats: { cascadeCount: number; activePasses: string[] };
                ultraStats: { cascadeCount: number; activePasses: string[] };
                lowAfterCycleStats: { rendererMode: string; rtMemoryMb: number };
                toneAfterSet: string;
                extProbeActive: boolean;
                progressCount: number;
                lastProgressFrac: number;
                pxAgx: number[];
                pxAces: number[];
                testBgActive: boolean;
                pxOcclusion: number[];
                baseTexCount: number;
                texAfterCycle1Low: number;
                texAfterCycle2High: number;
                texAfterCycle2Low: number;
                texDelta: number;
              };
            }
          ).__DEFERRED_TEST_DONE__;
        });

        expect(errors).toEqual([]);
        expect(result.ok, result.error).toBe(true);

        // Zero deferred allocations on Low
        expect(result.lowStats.rendererMode).toBe('forward');
        expect(result.lowStats.rtMemoryMb).toBe(0);
        expect(result.lowStats.cascadeCount).toBe(0);

        // High deferred tier stats + segregation (4 MRT meshes, fallback mesh routed to forward)
        expect(result.highStats.rendererMode).toBe('deferred');
        expect(result.highStats.rtMemoryMb).toBeGreaterThan(0);
        expect(result.highStats.cascadeCount).toBe(3);
        expect(result.highStats.gbufferObjectCount).toBe(4);
        expect(result.highStats.forwardObjectCount).toBeGreaterThanOrEqual(4); // sky, sea, rain, fallbackMesh
        expect(result.highStats.activePasses).toContain('csm');
        expect(result.highStats.activePasses).toContain('gbuffer');
        expect(result.highStats.activePasses).toContain('gtao');
        expect(result.highStats.activePasses).toContain('volumetrics');
        expect(result.highStats.activePasses).toContain('taa');
        expect(result.highStats.activePasses).toContain('bloom');
        expect(result.highStats.activePasses).toContain('tonemap-agx');
        expect(result.highStats.activePasses).toContain('cas');

        // Tier transitions
        expect(result.medStats.cascadeCount).toBe(2);
        expect(result.medStats.activePasses).not.toContain('volumetrics');
        expect(result.ultraStats.cascadeCount).toBe(4);
        expect(result.lowAfterCycleStats.rendererMode).toBe('forward');
        expect(result.lowAfterCycleStats.rtMemoryMb).toBe(0);

        // Hooks and warmUp
        expect(result.toneAfterSet).toBe('aces');
        expect(result.extProbeActive).toBe(true);
        expect(result.progressCount).toBeGreaterThanOrEqual(3);
        expect(result.lastProgressFrac).toBe(1);

        // Non-black rendered pixels in both AgX and ACES paths
        expect(result.pxAgx[0]! + result.pxAgx[1]! + result.pxAgx[2]!).toBeGreaterThan(0);
        expect(result.pxAces[0]! + result.pxAces[1]! + result.pxAces[2]!).toBeGreaterThan(0);

        // With scene.background = sky.fog.color, red G-buffer box must survive AND occlude blue forward box behind it
        expect(result.testBgActive).toBe(true);
        const [rOcc, gOcc, bOcc] = result.pxOcclusion;
        expect(rOcc!).toBeGreaterThan((gOcc ?? 0) + 40);
        expect(rOcc!).toBeGreaterThan((bOcc ?? 0) + 40);

        // Zero leaked textures after cycling low -> high -> med -> ultra -> low -> high -> low
        expect(result.texDelta).toBe(0);
      } finally {
        await browser.close();
        server.close();
        await viteServer.close();
      }
    },
    60000,
  );
});
