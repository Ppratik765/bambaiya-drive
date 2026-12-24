import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { InstanceBufferData, RoadSurfaceKind } from '../../src/core/worldInterfaces.ts';
import {
  ARCHETYPE_DEBUG_PALETTE,
  BUILDING_FRAGMENT_COLOR,
  BUILDING_FRAGMENT_EMISSIVE,
  BUILDING_FRAGMENT_METALNESS,
  BUILDING_FRAGMENT_ROUGHNESS,
  BUILDING_VERTEX_BODY,
  BUILDING_VERTEX_PREAMBLE,
  buildBuildingFragmentPreamble,
  buildRoadFragmentPreamble,
  HEIGHT_SOURCE_DEBUG_PALETTE,
  LAMP_FRAGMENT_EMISSIVE,
  LAMP_FRAGMENT_PREAMBLE,
  LAMP_VERTEX_BODY,
  LAMP_VERTEX_PREAMBLE,
  MumbaiMaterialFactory,
  ROAD_FRAGMENT_COLOR,
  ROAD_FRAGMENT_ROUGHNESS,
  ROAD_POLYGON_OFFSETS,
  ROAD_VERTEX_BODY,
  ROAD_VERTEX_PREAMBLE,
  TERRAIN_FRAGMENT_COLOR,
  TERRAIN_FRAGMENT_PREAMBLE,
  TERRAIN_FRAGMENT_ROUGHNESS,
  TERRAIN_VERTEX_BODY,
  TERRAIN_VERTEX_PREAMBLE,
  WATER_FRAGMENT_SHADER,
  WATER_VERTEX_SHADER,
} from '../../src/render/materials.ts';
import { createDefaultSkyState } from '../../src/render/sky.ts';

function makeSampleInstances(types: readonly number[]): InstanceBufferData {
  const count = types.length;
  const positions = new Float32Array(count * 3);
  const yaws = new Float32Array(count);
  const scales = new Float32Array(count);
  const typeArr = new Uint16Array(count);
  const seeds = new Uint16Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (i - count * 0.5) * 8;
    positions[i * 3 + 1] = 0.5;
    positions[i * 3 + 2] = i * 3;
    yaws[i] = i * 0.4;
    scales[i] = 1.0 + (i % 3) * 0.15;
    typeArr[i] = types[i] ?? 0;
    seeds[i] = i + 100;
  }
  return {
    count,
    flags: 0,
    positions,
    yaws,
    scales,
    types: typeArr,
    seeds,
  };
}

describe('MumbaiMaterialFactory', () => {
  it('defines all required custom building attributes and debug palettes', () => {
    expect(BUILDING_VERTEX_PREAMBLE).toContain('_ARCHETYPE_ID');
    expect(BUILDING_VERTEX_PREAMBLE).toContain('_ROOF_ID');
    expect(BUILDING_VERTEX_PREAMBLE).toContain('_BUILDING_HEIGHT');
    expect(BUILDING_VERTEX_PREAMBLE).toContain('_BUILDING_SEED');
    expect(BUILDING_VERTEX_PREAMBLE).toContain('_HEIGHT_SOURCE');
    expect(BUILDING_VERTEX_BODY).toContain('vHeightSource = _HEIGHT_SOURCE;');

    expect(ARCHETYPE_DEBUG_PALETTE).toHaveLength(10);
    expect(HEIGHT_SOURCE_DEBUG_PALETTE).toHaveLength(4);
    expect(HEIGHT_SOURCE_DEBUG_PALETTE.map((x) => x.name)).toEqual([
      'overture',
      'osm',
      'google25d',
      'heuristic',
    ]);

    const preamble = buildBuildingFragmentPreamble('facade');
    expect(preamble).toContain('uDebugColorMode');
    expect(preamble).toContain('uNightFactor');
    expect(preamble).toContain('uWetness');
    expect(BUILDING_FRAGMENT_COLOR).toContain('bldgDebugArchetypeColor');
    expect(BUILDING_FRAGMENT_COLOR).toContain('bldgDebugHeightSourceColor');
    expect(BUILDING_FRAGMENT_EMISSIVE).toContain('totalEmissiveRadiance');
    expect(BUILDING_FRAGMENT_ROUGHNESS).toContain('roughnessFactor');
    expect(BUILDING_FRAGMENT_METALNESS).toContain('metalnessFactor');
  });

  it('caches shared building/road/water materials and configures sRGB terrain textures', () => {
    const factory = new MumbaiMaterialFactory();

    const facadeL0 = factory.getBuildingMaterial('facade', 'l0');
    const facadeL1 = factory.getBuildingMaterial('facade', 'l1');
    const roof = factory.getBuildingMaterial('roof', 'l0');
    const generic = factory.getBuildingMaterial('generic', 'l2');

    expect(facadeL0).toBe(facadeL1);
    expect(facadeL0).not.toBe(roof);
    expect(roof).not.toBe(generic);

    const surfaces: readonly RoadSurfaceKind[] = [
      'asphalt',
      'concrete',
      'sidewalk',
      'crosswalk',
      'bridge_deck',
      'bridge_pier',
      'rail',
    ];
    for (const s of surfaces) {
      const m1 = factory.getRoadMaterial(s);
      const m2 = factory.getRoadMaterial(s);
      expect(m1).toBe(m2);
      expect(m1).toBeInstanceOf(THREE.MeshStandardMaterial);
    }

    // Verify deterministic polygonOffset ordering: crosswalk < road/marking < sidewalk
    const sidewalkMat = factory.getRoadMaterial('sidewalk') as THREE.MeshStandardMaterial;
    const asphaltMat = factory.getRoadMaterial('asphalt') as THREE.MeshStandardMaterial;
    const concreteMat = factory.getRoadMaterial('concrete') as THREE.MeshStandardMaterial;
    const crosswalkMat = factory.getRoadMaterial('crosswalk') as THREE.MeshStandardMaterial;
    expect(sidewalkMat.polygonOffset).toBe(true);
    expect(asphaltMat.polygonOffset).toBe(true);
    expect(concreteMat.polygonOffset).toBe(true);
    expect(crosswalkMat.polygonOffset).toBe(true);
    expect(crosswalkMat.polygonOffsetFactor).toBeLessThan(asphaltMat.polygonOffsetFactor);
    expect(asphaltMat.polygonOffsetFactor).toBeLessThan(sidewalkMat.polygonOffsetFactor);
    expect(crosswalkMat.polygonOffsetUnits).toBeLessThan(asphaltMat.polygonOffsetUnits);
    expect(ROAD_POLYGON_OFFSETS.bridge_pier.polygonOffset).toBe(false);

    const plainTerrain = factory.getTerrainMaterial(null);
    expect(plainTerrain).toBeInstanceOf(THREE.MeshStandardMaterial);

    const macroTex = new THREE.DataTexture(new Uint8Array([120, 140, 110, 255]), 1, 1);
    const mappedTerrain = factory.getTerrainMaterial(macroTex) as THREE.MeshStandardMaterial;
    expect(mappedTerrain.map).toBe(macroTex);
    expect(macroTex.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(macroTex.wrapS).toBe(THREE.ClampToEdgeWrapping);
    expect(macroTex.wrapT).toBe(THREE.ClampToEdgeWrapping);

    let mappedDisposed = false;
    mappedTerrain.addEventListener('dispose', () => {
      mappedDisposed = true;
    });
    macroTex.dispose();
    expect(mappedDisposed).toBe(true);

    // Remaining per-tile terrain material is disposed on factory.disposeShared()
    const macroTex2 = new THREE.DataTexture(new Uint8Array([80, 90, 70, 255]), 1, 1);
    const mappedTerrain2 = factory.getTerrainMaterial(macroTex2) as THREE.MeshStandardMaterial;
    let mapped2Disposed = false;
    mappedTerrain2.addEventListener('dispose', () => {
      mapped2Disposed = true;
    });

    const sea = factory.createSeaPlane(12000);
    expect(sea.material).toBe(factory.getWaterMaterial());
    expect(sea.position.y).toBeCloseTo(-0.05, 5);
    sea.geometry.dispose();

    factory.disposeShared();
    expect(mapped2Disposed).toBe(true);
    macroTex2.dispose();
  });

  it('updates uniforms cleanly for normal, archetype, and height_source modes', () => {
    const factory = new MumbaiMaterialFactory();
    const skyState = createDefaultSkyState();
    skyState.nightFactor = 0.85;

    factory.update(12.5, 21.5, { wetness: 0.75 }, 'normal', skyState);
    expect(factory.getDebugUniformValues()).toEqual({
      timeSec: 12.5,
      nightFactor: 0.85,
      wetness: 0.75,
      debugColorMode: 0,
    });

    factory.update(13.0, 10.5, { wetness: 0.0 }, 'archetype');
    expect(factory.getDebugUniformValues().debugColorMode).toBe(1);
    expect(factory.getDebugUniformValues().nightFactor).toBe(0);

    factory.update(14.0, 18.3, { wetness: 0.2 }, 'height_source');
    expect(factory.getDebugUniformValues().debugColorMode).toBe(2);

    factory.disposeShared();
  });

  it('splits tree, lamp, and prop instances by type ID into InstancedMesh batches', () => {
    const factory = new MumbaiMaterialFactory();
    const center = { x: -1024, z: 1280 };

    // Trees: 0=palm (2), 2=gulmohar (1), 5=generic (1), unknown 99 -> fallback 5 (1)
    const treeMeshes = factory.createTreeInstances(makeSampleInstances([0, 2, 0, 5, 99]), center);
    expect(treeMeshes.length).toBe(3);
    const treeCounts = treeMeshes.map((m) => m.count).sort((a, b) => a - b);
    expect(treeCounts).toEqual([1, 2, 2]);
    for (const mesh of treeMeshes) {
      expect(mesh.geometry.boundingSphere).not.toBeNull();
      mesh.dispose();
    }

    // Lamps: 0=marine_drive (2), 3=heritage (1), plus companion Queen's Necklace glow mesh
    const lampMeshes = factory.createLampInstances(makeSampleInstances([0, 3, 0]), center);
    expect(lampMeshes.length).toBe(3);
    const marineLamp = lampMeshes.find((m) => m.name === 'lamps_type_0');
    expect(marineLamp?.count).toBe(2);
    expect(marineLamp?.geometry.getAttribute('aLampEmissive')).toBeDefined();
    const marineGlow = lampMeshes.find((m) => m.name === 'lamps_queens_necklace_glow');
    expect(marineGlow?.count).toBe(2);
    for (const mesh of lampMeshes) {
      mesh.dispose();
    }

    // Props: 2=tetrapod (3), 1=chai_stall (1), 0=best_bus_stop (1)
    const propMeshes = factory.createPropInstances(makeSampleInstances([2, 2, 1, 2, 0]), center);
    expect(propMeshes.length).toBe(3);
    const tetrapods = propMeshes.find((m) => m.name === 'props_type_2');
    expect(tetrapods?.count).toBe(3);
    for (const mesh of propMeshes) {
      mesh.dispose();
    }

    // Empty buffer produces zero draw calls
    expect(factory.createTreeInstances(makeSampleInstances([]), center)).toEqual([]);

    factory.disposeShared();
  });

  it('ensures all GLSL shader snippets contain valid Three.js Standard chunks and no syntax placeholders', () => {
    const chunks = [
      BUILDING_VERTEX_PREAMBLE,
      BUILDING_VERTEX_BODY,
      buildBuildingFragmentPreamble('facade'),
      buildBuildingFragmentPreamble('roof'),
      buildBuildingFragmentPreamble('generic'),
      BUILDING_FRAGMENT_COLOR,
      BUILDING_FRAGMENT_ROUGHNESS,
      BUILDING_FRAGMENT_METALNESS,
      BUILDING_FRAGMENT_EMISSIVE,
      TERRAIN_VERTEX_PREAMBLE,
      TERRAIN_VERTEX_BODY,
      TERRAIN_FRAGMENT_PREAMBLE,
      TERRAIN_FRAGMENT_COLOR,
      TERRAIN_FRAGMENT_ROUGHNESS,
      ROAD_VERTEX_PREAMBLE,
      ROAD_VERTEX_BODY,
      buildRoadFragmentPreamble('asphalt'),
      buildRoadFragmentPreamble('crosswalk'),
      buildRoadFragmentPreamble('rail'),
      ROAD_FRAGMENT_COLOR,
      ROAD_FRAGMENT_ROUGHNESS,
      WATER_VERTEX_SHADER,
      WATER_FRAGMENT_SHADER,
      LAMP_VERTEX_PREAMBLE,
      LAMP_VERTEX_BODY,
      LAMP_FRAGMENT_PREAMBLE,
      LAMP_FRAGMENT_EMISSIVE,
    ];

    for (const src of chunks) {
      expect(src).not.toContain('undefined');
      expect(src).not.toContain('NaN');
      // Balanced braces within each full shader/snippet block that has braces
      const open = (src.match(/\{/g) ?? []).length;
      const close = (src.match(/\}/g) ?? []).length;
      expect(open).toBe(close);
    }

    // Verify Three.js ShaderLib.standard contains every anchor we replace in onBeforeCompile
    const stdVert = THREE.ShaderLib.standard.vertexShader;
    const stdFrag = THREE.ShaderLib.standard.fragmentShader;
    expect(stdVert).toContain('#include <begin_vertex>');
    expect(stdFrag).toContain('#include <color_fragment>');
    expect(stdFrag).toContain('#include <roughnessmap_fragment>');
    expect(stdFrag).toContain('#include <metalnessmap_fragment>');
    expect(stdFrag).toContain('#include <emissivemap_fragment>');
  });
});
