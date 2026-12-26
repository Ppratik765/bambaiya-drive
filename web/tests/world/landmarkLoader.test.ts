import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import {
  createUpgradedPropGeometries,
  createUpgradedTreeGeometries,
  FICTIONAL_HOARDING_BRANDS,
} from '../../src/render/propModels.ts';
import {
  buildLandmarkColliderBoxes,
  LandmarkManager,
  tagLandmarkMeshesForward,
  type LandmarkManifest,
} from '../../src/world/landmarkLoader.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const LANDMARKS_DIR = path.resolve(TEST_DIR, '../../public/models/landmarks');
const MANIFEST_PATH = path.join(LANDMARKS_DIR, 'manifest.json');

describe('Landmark Meshopt GLB pack & LandmarkManager', () => {
  it('has a valid manifest with all 13 Mumbai landmarks within tri/material/size budgets', () => {
    expect(fs.existsSync(MANIFEST_PATH)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as LandmarkManifest;

    expect(manifest.version).toBe(1);
    expect(manifest.city_id).toBe('mumbai');
    expect(manifest.landmarks.length).toBe(13);
    expect(manifest.totalBytes).toBeLessThanOrEqual(12 * 1024 * 1024);

    const byId = new Map(manifest.landmarks.map((l) => [l.id, l]));
    expect(byId.get('haji-ali-dargah')?.respectful_no_jokes).toBe(true);
    expect(byId.get('mumbai-university-high-court')?.respectful_no_jokes).toBe(true);

    // Wankhede outfield deck must sit at y >= 0 (no sea-bleed)
    const wankhede = byId.get('wankhede-stadium');
    expect(wankhede).toBeDefined();
    expect(wankhede!.bounds.min[1]).toBeGreaterThanOrEqual(0);

    for (const entry of manifest.landmarks) {
      const glbPath = path.join(LANDMARKS_DIR, `${entry.id}.glb`);
      expect(fs.existsSync(glbPath), `Missing GLB ${glbPath}`).toBe(true);
      const stat = fs.statSync(glbPath);
      expect(stat.size).toBe(entry.bytes);
      expect(entry.triangles).toBeGreaterThan(0);
      expect(entry.triangles).toBeLessThanOrEqual(15000);
      expect(entry.materials).toBeGreaterThanOrEqual(1);
      expect(entry.materials).toBeLessThanOrEqual(2);
    }

    const colliders = buildLandmarkColliderBoxes(manifest.landmarks);
    expect(colliders.length).toBe(13);
    for (const box of colliders) {
      expect(box.halfExtents[0]).toBeGreaterThan(0);
      expect(box.halfExtents[1]).toBeGreaterThan(0);
      expect(box.halfExtents[2]).toBeGreaterThan(0);
    }
  });

  it('parses every generated Meshopt GLB with GLTFLoader + MeshoptDecoder', async () => {
    await MeshoptDecoder.ready;
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as LandmarkManifest;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    for (const entry of manifest.landmarks) {
      const glbPath = path.join(LANDMARKS_DIR, `${entry.id}.glb`);
      const buf = fs.readFileSync(glbPath);
      const arrayBuf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        loader.parse(arrayBuf, '', resolve, reject);
      });

      tagLandmarkMeshesForward(gltf.scene);
      let meshCount = 0;
      gltf.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          meshCount += 1;
          expect(mesh.userData.m7rPass).toBe('forward-transparent');
          expect(mesh.userData.m7rGbuffer).toBe(false);
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) m?.dispose();
        }
      });
      expect(meshCount).toBeGreaterThanOrEqual(1);
    }
  });

  it('streams landmarks within draw radius, evicts outside unload radius, and disposes cleanly', async () => {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as LandmarkManifest;
    const scene = new THREE.Scene();

    let disposedGeoms = 0;
    const mockLoader = {
      load: (_url: string, onLoad: (gltf: { scene: THREE.Group }) => void) => {
        const g = new THREE.Group();
        const geo = new THREE.BoxGeometry(1, 1, 1);
        geo.addEventListener('dispose', () => {
          disposedGeoms += 1;
        });
        g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial()));
        onLoad({ scene: g });
      },
    } as unknown as GLTFLoader;

    const mgr = new LandmarkManager({
      scene,
      drawRadiusM: 400,
      unloadRadiusM: 600,
      loader: mockLoader,
    });

    await mgr.loadManifest(manifest);
    expect(mgr.getStats().manifestCount).toBe(13);
    expect(mgr.getCollisionBoxes().length).toBe(13);

    // Near Gateway of India + Taj Mahal Palace
    mgr.update({ x: 435, z: 3663 });
    expect(mgr.getStats().loadedCount).toBeGreaterThanOrEqual(2);

    // Verify all loaded meshes are tagged forward-transparent
    mgr.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        expect(obj.userData.m7rPass).toBe('forward-transparent');
        expect(obj.userData.m7rGbuffer).toBe(false);
      }
    });

    // Move far out into Arabian Sea -> evicts & disposes all loaded landmarks
    mgr.update({ x: 30000, z: 30000 });
    expect(mgr.getStats().loadedCount).toBe(0);
    expect(disposedGeoms).toBeGreaterThanOrEqual(2);

    mgr.dispose();
    expect(scene.children.length).toBe(0);
  });

  it('envMode mounts onto a THREE.Group, skips flyovers, loads 11 landmarks, and applies gentle night emissive', async () => {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as LandmarkManifest;
    const actorsRoot = new THREE.Group();
    const loadedMats = new Map<string, THREE.MeshStandardMaterial>();

    const mockLoader = {
      load: (url: string, onLoad: (gltf: { scene: THREE.Group }) => void) => {
        const g = new THREE.Group();
        const geo = new THREE.BoxGeometry(1, 1, 1);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x000000,
          emissiveIntensity: 0,
        });
        loadedMats.set(url, mat);
        g.add(new THREE.Mesh(geo, mat));
        onLoad({ scene: g });
      },
    } as unknown as GLTFLoader;

    const mgr = new LandmarkManager({
      scene: actorsRoot,
      envMode: true,
      drawRadiusM: 20000,
      unloadRadiusM: 25000,
      loader: mockLoader,
    });

    await mgr.loadManifest(manifest);
    expect(mgr.getStats().manifestCount).toBe(11);
    expect(mgr.getCollisionBoxes().length).toBe(11);

    const ids = mgr.getEntries().map((e) => e.id);
    expect(ids).not.toContain('jj-flyover');
    expect(ids).not.toContain('kemps-corner-flyover');
    expect(ids).toContain('gateway-of-india');
    expect(ids).toContain('taj-mahal-palace');
    expect(ids).toContain('csmt');
    expect(ids).toContain('rajabai-clock-tower');
    expect(ids).toContain('mumbai-university-high-court');
    expect(ids).toContain('flora-fountain');
    expect(ids).toContain('wankhede-stadium');
    expect(ids).toContain('haji-ali-dargah');
    expect(ids).toContain('oval-maidan-frontage');
    expect(ids).toContain('mahalaxmi-racecourse');
    expect(ids).toContain('worli-sea-face-sea-link-south');

    mgr.update({ x: 0, z: 0 });
    expect(mgr.getStats().loadedCount).toBe(11);
    expect(actorsRoot.children.includes(mgr.group)).toBe(true);

    // Dusk/night glow: fixed Taj over-bloom by NOT adding baseEmissiveIntensity (1.0)
    mgr.setNightFactor(1);
    const gwMat = loadedMats.get('/models/landmarks/gateway-of-india.glb')!;
    const tajMat = loadedMats.get('/models/landmarks/taj-mahal-palace.glb')!;
    const hajiMat = loadedMats.get('/models/landmarks/haji-ali-dargah.glb')!;
    expect(gwMat.emissiveIntensity).toBeCloseTo(0.045, 4);
    expect(tajMat.emissiveIntensity).toBeCloseTo(0.045, 4);
    expect(hajiMat.emissiveIntensity).toBeCloseTo(0.015, 4);
    expect(hajiMat.emissiveIntensity).toBeLessThan(gwMat.emissiveIntensity);

    // Daylight restores original emissive intensity cleanly
    mgr.setNightFactor(0);
    expect(gwMat.emissiveIntensity).toBeCloseTo(0, 5);
    expect(tajMat.emissiveIntensity).toBeCloseTo(0, 5);
    expect(hajiMat.emissiveIntensity).toBeCloseTo(0, 5);

    mgr.dispose();
    expect(actorsRoot.children.length).toBe(0);
  });

  it('caps night emissive on materials that start with Three.js default emissiveIntensity = 1.0', async () => {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as LandmarkManifest;
    const actorsRoot = new THREE.Group();
    const loadedMats = new Map<string, THREE.MeshStandardMaterial>();

    const mockLoader = {
      load: (url: string, onLoad: (gltf: { scene: THREE.Group }) => void) => {
        const g = new THREE.Group();
        const geo = new THREE.BoxGeometry(1, 1, 1);
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        // Default MeshStandardMaterial has emissive = 0x000000 and emissiveIntensity = 1.0
        loadedMats.set(url, mat);
        g.add(new THREE.Mesh(geo, mat));
        onLoad({ scene: g });
      },
    } as unknown as GLTFLoader;

    const mgr = new LandmarkManager({
      scene: actorsRoot,
      envMode: true,
      drawRadiusM: 20000,
      unloadRadiusM: 25000,
      loader: mockLoader,
    });

    await mgr.loadManifest(manifest);
    mgr.update({ x: 0, z: 0 });
    mgr.setNightFactor(1);

    const tajMat = loadedMats.get('/models/landmarks/taj-mahal-palace.glb')!;
    const hajiMat = loadedMats.get('/models/landmarks/haji-ali-dargah.glb')!;
    const gwMat = loadedMats.get('/models/landmarks/gateway-of-india.glb')!;
    expect(tajMat.emissiveIntensity).toBeCloseTo(0.045, 4);
    expect(hajiMat.emissiveIntensity).toBeCloseTo(0.015, 4);
    // Heritage stone albedo lift brightens Gateway shaded faces while Haji Ali stays crisp white
    expect(gwMat.color.r).toBeGreaterThan(1.0);
    expect(hajiMat.color.r).toBeCloseTo(1.0, 5);

    mgr.setNightFactor(0);
    expect(tajMat.emissiveIntensity).toBeCloseTo(1.0, 5);
    expect(tajMat.emissive.r).toBeCloseTo(0, 5);
    mgr.dispose();
  });

  it('trims the duplicate east causeway stub from haji-ali-dargah.glb while keeping Dargah sanctuary intact', async () => {
    await MeshoptDecoder.ready;
    const { trimHajiAliStubCauseway } = await import('../../src/world/landmarkLoader.ts');
    const glbPath = path.join(LANDMARKS_DIR, 'haji-ali-dargah.glb');
    const buf = fs.readFileSync(glbPath);
    const arrayBuf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      loader.parse(arrayBuf, '', resolve, reject);
    });

    const removed = trimHajiAliStubCauseway(gltf.scene);
    expect(removed).toBeGreaterThanOrEqual(24);
    expect(removed).toBeLessThanOrEqual(48);

    // Remaining *indexed* rendered vertices must stay within islet plinth + sanctuary + minarets (x <= 33)
    gltf.scene.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
    const relMat = new THREE.Matrix4();
    const v = new THREE.Vector3();
    let maxIndexedX = -Infinity;
    let maxIndexedY = -Infinity;
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
      const pos = mesh.geometry.getAttribute('position');
      const idx = mesh.geometry.getIndex()!;
      for (let i = 0; i < idx.count; i += 1) {
        v.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(relMat);
        maxIndexedX = Math.max(maxIndexedX, v.x);
        maxIndexedY = Math.max(maxIndexedY, v.y);
      }
      mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m?.dispose();
    });
    expect(maxIndexedX).toBeLessThanOrEqual(33.1);
    expect(maxIndexedY).toBeGreaterThan(25); // dome + finial preserved
  });
});

describe('Mumbai flyaroundbkk extras and zero-Thai-script guard', () => {
  const REPO_ROOT = path.resolve(TEST_DIR, '../../..');

  it('clears all 8 building landmark centres and the stray Worli ramp building', async () => {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as LandmarkManifest;
    const groundModPath = path.join(
      REPO_ROOT,
      'third_party/flyaroundbkk/js/extras/mumbai/ground.js',
    );
    const groundMod = (await import(groundModPath)) as {
      cleared: (x: number, y: number) => boolean;
      PLOTS: Array<[number, number, number, number]>;
    };

    expect(groundMod.PLOTS.length).toBe(9);

    const OFF_X = 3.015;
    const OFF_Z = 1254.31;
    const buildingLandmarks = manifest.landmarks.filter((l) => l.kind === 'building');
    expect(buildingLandmarks.length).toBe(8);

    for (const entry of buildingLandmarks) {
      const localCx = entry.position[0] + (entry.bounds.min[0] + entry.bounds.max[0]) * 0.5;
      const localCz = entry.position[2] + (entry.bounds.min[2] + entry.bounds.max[2]) * 0.5;
      const bkkX = localCx + OFF_X;
      const bkkYNorth = -(localCz - OFF_Z);
      expect(
        groundMod.cleared(bkkX, bkkYNorth),
        `Expected cleared() === true for ${entry.id} at (${bkkX.toFixed(1)}, ${bkkYNorth.toFixed(1)})`,
      ).toBe(true);
    }

    // Stray Worli ramp building: bkk_x = -1628.1, bkk_z = -7114.9 (bkk_y_north = +7114.9)
    expect(groundMod.cleared(-1628.1, 7114.9)).toBe(true);

    // Far away points must NOT be cleared
    expect(groundMod.cleared(10000, 10000)).toBe(false);
    expect(groundMod.cleared(-10000, -10000)).toBe(false);
    expect(groundMod.cleared(0, 0)).toBe(false);
  });

  it('contains zero Thai Unicode characters (U+0E00..U+0E7F) across vendored and synced env files', () => {
    const thaiRe = /[\u0E00-\u0E7F]/;
    const scanDirs = [
      path.join(REPO_ROOT, 'third_party/flyaroundbkk/js'),
      path.join(REPO_ROOT, 'web/public/env/js'),
      path.join(REPO_ROOT, 'web/public/env/data'),
    ];
    const offending: string[] = [];

    const walk = (dir: string): void => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(js|mjs|json|html|css|txt|md)$/i.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          if (thaiRe.test(content)) {
            offending.push(path.relative(REPO_ROOT, full).replace(/\\/g, '/'));
          }
        }
      }
    };

    for (const dir of scanDirs) {
      walk(dir);
    }
    expect(offending).toEqual([]);
  });
});

describe('Upgraded Mumbai trees and props', () => {
  it('builds and cleanly disposes all 6 tree types and 8 fictional-brand props', () => {
    const trees = createUpgradedTreeGeometries();
    expect(trees.palmTrunk.getAttribute('position').count).toBeGreaterThan(20);
    expect(trees.palmCrown.getAttribute('position').count).toBeGreaterThan(100);
    expect(trees.banyanTrunk.getAttribute('position').count).toBeGreaterThan(40);
    trees.dispose();

    const props = createUpgradedPropGeometries();
    expect(props.tetrapod.getAttribute('color')).toBeDefined();
    expect(props.busShelter.getAttribute('color')).toBeDefined();
    expect(props.chaiTapri.getAttribute('color')).toBeDefined();
    expect(props.hoarding.getAttribute('color')).toBeDefined();
    props.dispose();

    // Ensure fictional hoarding brands avoid real/disallowed names
    expect(FICTIONAL_HOARDING_BRANDS.length).toBeGreaterThanOrEqual(4);
    for (const b of FICTIONAL_HOARDING_BRANDS) {
      expect(b.toLowerCase()).not.toContain('gta');
    }
  });
});
