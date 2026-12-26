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
