import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getQualityPreset } from '../../src/core/cityConfig.ts';
import type { InstanceBufferData } from '../../src/core/worldInterfaces.ts';
import {
  TERRAIN_FRAGMENT_COLOR,
  TERRAIN_FRAGMENT_PREAMBLE,
  TERRAIN_VERTEX_PREAMBLE,
} from '../../src/render/groundMaterial.ts';
import {
  createHeadlightPoolMesh,
  createMarineDriveGlowGeometry,
  HEADLIGHT_POOL_FRAGMENT_SHADER,
  LAMP_GLOW_FRAGMENT_SHADER,
  LAMP_GLOW_VERTEX_SHADER,
} from '../../src/render/lighting.ts';
import { MumbaiMaterialFactory } from '../../src/render/materials.ts';
import { createPostFxPipeline } from '../../src/render/postfx.ts';
import { ROAD_FRAGMENT_COLOR, ROAD_VERTEX_PREAMBLE } from '../../src/render/roadMaterial.ts';
import {
  createSeaMaterial,
  createSeaPlaneMesh,
  WATER_FRAGMENT_SHADER,
  WATER_VERTEX_SHADER,
} from '../../src/render/seaMaterial.ts';

function makeInstances(types: readonly number[]): InstanceBufferData {
  const count = types.length;
  const positions = new Float32Array(count * 3);
  const yaws = new Float32Array(count);
  const scales = new Float32Array(count);
  const typeArr = new Uint16Array(count);
  const seeds = new Uint16Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = i * 20;
    positions[i * 3 + 1] = 2.0;
    positions[i * 3 + 2] = 0;
    scales[i] = 1.0;
    typeArr[i] = types[i] ?? 0;
    seeds[i] = i + 1;
  }
  return { count, flags: 0, positions, yaws, scales, types: typeArr, seeds };
}

describe('M7 ground, sea, road, headlight pool & lighting modules', () => {
  it('declares all ADR-0008 terrain attributes with safe missing-attribute fallback', () => {
    expect(TERRAIN_VERTEX_PREAMBLE).toContain('_GROUND_CLASS');
    expect(TERRAIN_VERTEX_PREAMBLE).toContain('_GROUND_BLEND');
    expect(TERRAIN_VERTEX_PREAMBLE).toContain('_SHORE_DIST');
    expect(TERRAIN_VERTEX_PREAMBLE).toContain('_BASE_AO');
    expect(TERRAIN_FRAGMENT_PREAMBLE).toContain('uGroundAtlas');
    expect(TERRAIN_FRAGMENT_COLOR).toContain('tHasBakedAttrs');
    expect(TERRAIN_FRAGMENT_COLOR).toContain('tWetShore');
  });

  it('gives the distant sea plane offshore _SHORE_DIST so foam only triggers on coastlines', () => {
    const mat = createSeaMaterial({
      uTimeSec: { value: 0 },
      uWetness: { value: 0 },
      uNightFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.2) },
      uSunColor: { value: new THREE.Color(0xffffff) },
      uMoonDir: { value: new THREE.Vector3(-0.4, 0.8, -0.2) },
      uSkyHorizonColor: { value: new THREE.Color(0xc9dfee) },
      uSkyZenithColor: { value: new THREE.Color(0x1b60b0) },
      uFogColor: { value: new THREE.Color(0xc9dfee) },
      uFogDensity: { value: 0.0012 },
    });
    const sea = createSeaPlaneMesh(mat, 8000);
    const shoreAttr = sea.geometry.getAttribute('_SHORE_DIST');
    expect(shoreAttr).toBeDefined();
    expect(shoreAttr.getX(0)).toBeGreaterThanOrEqual(200);
    expect(WATER_VERTEX_SHADER).toContain('_SHORE_DIST');
    expect(WATER_FRAGMENT_SHADER).toContain('evalSeaNormal');
    expect(WATER_FRAGMENT_SHADER).toContain('moonTight');
    expect(WATER_FRAGMENT_SHADER).toContain('shoreLip');
    sea.geometry.dispose();
    mat.dispose();
  });

  it('builds smooth ground-projected additive headlight pools (zero cone geometry)', () => {
    const pool = createHeadlightPoolMesh({ lengthM: 12, widthM: 5.5, intensity: 0.6 });
    expect(pool).toBeInstanceOf(THREE.Mesh);
    expect(pool.geometry).toBeInstanceOf(THREE.PlaneGeometry);
    expect(pool.geometry.type).not.toBe('ConeGeometry');
    const mat = pool.material as THREE.ShaderMaterial;
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(mat.uniforms.uIntensity!.value).toBeCloseTo(0.6, 5);
    expect(HEADLIGHT_POOL_FRAGMENT_SHADER).toContain('beamL');
    expect(HEADLIGHT_POOL_FRAGMENT_SHADER).toContain('beamR');
    pool.geometry.dispose();
    mat.dispose();
  });

  it('emits Queen’s Necklace glow pools/halos for marine_drive lamps and promenade bollard props', () => {
    const factory = new MumbaiMaterialFactory({ loadGroundAtlas: false });
    const lampMeshes = factory.createLampInstances(makeInstances([0, 0, 2]), { x: 0, z: 0 });
    const glow = lampMeshes.find((m) => m.name === 'lamps_queens_necklace_glow');
    expect(glow).toBeDefined();
    expect(glow?.count).toBe(2);
    expect(glow?.geometry.getAttribute('aGlowKind')).toBeDefined();
    expect(LAMP_GLOW_VERTEX_SHADER).toContain('aGlowKind');
    expect(LAMP_GLOW_FRAGMENT_SHADER).toContain('uNightFactor');

    const propMeshes = factory.createPropInstances(makeInstances([2, 6, 6]), { x: 0, z: 0 });
    const bollards = propMeshes.find((m) => m.name === 'props_type_6');
    expect(bollards?.count).toBe(2);

    const glowGeo = createMarineDriveGlowGeometry();
    expect(glowGeo.getAttribute('aGlowKind').count).toBeGreaterThan(0);
    glowGeo.dispose();

    for (const m of [...lampMeshes, ...propMeshes]) {
      m.dispose();
    }
    factory.disposeShared();
  });

  it('keeps road shader kerb bands, manhole decals, and monsoon wetness intact', () => {
    expect(ROAD_VERTEX_PREAMBLE).toContain('vRoadWorldNormal');
    expect(ROAD_FRAGMENT_COLOR).toContain('kerbYellow');
    expect(ROAD_FRAGMENT_COLOR).toContain('mhMask');
    expect(ROAD_FRAGMENT_COLOR).toContain('rPatchMask');
    expect(ROAD_FRAGMENT_COLOR).toContain('skewU');
  });

  it('disables bloom postfx on Low preset with zero eager render-target allocation', () => {
    const fakeRenderer = {
      setRenderTarget() {},
      render() {},
    } as unknown as THREE.WebGLRenderer;
    const fx = createPostFxPipeline(fakeRenderer, getQualityPreset('low'), 1280, 720);
    expect(fx.enabled).toBe(false);
    fx.render(new THREE.Scene(), new THREE.Camera());
    fx.setPreset(getQualityPreset('medium'));
    expect(fx.enabled).toBe(true);
    fx.dispose();
  });
});
