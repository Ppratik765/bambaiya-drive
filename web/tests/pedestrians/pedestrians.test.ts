import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { NavGraphData, VectorMapData } from '../../src/map/types.ts';
import {
  BuildingSpatialIndex,
  DEFAULT_ISSUE_REPORT_URL,
  createPedestrianInstancedMeshes,
  initPedestrianSystem,
  isPedestrianCrossingAllowed,
  neighbourhoodDensityWeight,
  PEDESTRIAN_BUDGETS,
  pointInFlatPolygon,
  resolveMapBaseUrl,
  resolveWorldBaseUrl,
} from '../../src/pedestrians/index.ts';

function makeTestNavAndMap(): { nav: NavGraphData; map: VectorMapData } {
  const nodes: number[] = [];
  const edges: NavGraphData['edges'][number][] = [];
  for (let i = 0; i < 12; i += 1) {
    nodes.push(i * 20, 0);
  }
  for (let i = 0; i < 11; i += 1) {
    edges.push([i, i + 1, 0, 0, 2, 40, 0, 0, 0, 8, 20, 0, 100 + i]);
  }
  const nav: NavGraphData = {
    v: 1,
    city_id: 'mumbai',
    traffic_side: 'left',
    highways: ['primary'],
    names: ['Marine Drive'],
    names_hi: [],
    names_mr: [],
    nodes,
    edges,
    turn_restrictions: [],
    signals: [[5, 100, 0, 40, 20, 4, 0]],
    crossings: [
      [100, 0, 4, 1, 8],
      [160, 0, 7, 0, 8],
    ],
  };

  // Building polygons placed tightly along the north sidewalk side (z = -6..-20)
  // to confirm pedestrians shift/reject building interiors and stay collision-free.
  const buildings: number[][] = [];
  for (let i = 0; i < 5; i += 1) {
    const x0 = i * 40 + 4;
    const x1 = x0 + 28;
    buildings.push([x0, -6, x1, -6, x1, -20, x0, -20]);
  }

  const map: VectorMapData = {
    v: 1,
    city_id: 'mumbai',
    crs: 'EPSG:32643',
    traffic_side: 'left',
    origin: { lat: 18.95, lon: 72.83, utm_easting: 0, utm_northing: 0 },
    bounds: { min_x: -100, max_x: 300, min_z: -100, max_z: 100 },
    roads: [],
    water: [],
    parks: [],
    rail: [],
    buildings,
    areas: [
      { id: 'csmt', name: 'CSMT', x: 0, z: 0, p: [] },
      { id: 'marine-drive', name: 'Marine Drive', x: 200, z: 0, p: [] },
    ],
    landmarks: [],
    places: [],
  };
  return { nav, map };
}

describe('deployConfig base URL resolution', () => {
  it('resolves ?world= URL, local dir, VITE_WORLD_BASE_URL, and sibling /map', () => {
    expect(resolveWorldBaseUrl('?world=https://cdn.example.com/world/', '', 'world-fixture')).toBe(
      'https://cdn.example.com/world',
    );
    expect(resolveWorldBaseUrl('?world=world', '', 'world-fixture')).toBe('/world');
    expect(resolveWorldBaseUrl('', 'https://r2.example.com/world', 'world-fixture')).toBe(
      'https://r2.example.com/world',
    );
    expect(resolveWorldBaseUrl('', '', 'world-fixture')).toBe('/world-fixture');

    expect(resolveMapBaseUrl('https://cdn.example.com/world')).toBe('https://cdn.example.com/map');
    expect(resolveMapBaseUrl('/world')).toBe('/map');
    expect(resolveMapBaseUrl('/world-fixture')).toBe('/map');
    expect(DEFAULT_ISSUE_REPORT_URL).toContain('github.com');
  });
});

describe('pedestrians geometry, density, and signals', () => {
  it('detects polygons accurately via pointInFlatPolygon and BuildingSpatialIndex', () => {
    const square = [0, 0, 10, 0, 10, 10, 0, 10];
    expect(pointInFlatPolygon(5, 5, square)).toBe(true);
    expect(pointInFlatPolygon(15, 5, square)).toBe(false);

    const idx = new BuildingSpatialIndex([square]);
    expect(idx.contains(2, 8)).toBe(true);
    expect(idx.contains(-1, 5)).toBe(false);
  });

  it('weights density higher at CSMT and lifts Marine Drive at sunset', () => {
    const areas = [
      { id: 'csmt', name: 'CSMT', x: 0, z: 0, p: [] },
      { id: 'marine', name: 'Marine Drive', x: 500, z: 0, p: [] },
    ];
    expect(neighbourhoodDensityWeight(10, 0, 12, areas)).toBeGreaterThan(
      neighbourhoodDensityWeight(500, 0, 12, areas),
    );
    expect(neighbourhoodDensityWeight(500, 0, 18.5, areas)).toBeGreaterThan(
      neighbourhoodDensityWeight(500, 0, 12, areas),
    );
  });

  it('allows crossing only when vehicle signal is in red phase', () => {
    const signal = [5, 100, 0, 40, 20, 4, 0] as const;
    expect(isPedestrianCrossingAllowed(signal, 5)).toBe(false); // vehicle green
    expect(isPedestrianCrossingAllowed(signal, 22)).toBe(false); // vehicle amber
    expect(isPedestrianCrossingAllowed(signal, 30)).toBe(true); // vehicle red -> walk
  });
});

describe('initPedestrianSystem', () => {
  it('respects preset budgets (60/120/200/240) and keeps pedestrians out of buildings', () => {
    const { nav, map } = makeTestNavAndMap();
    const scene = new THREE.Scene();
    const sys = initPedestrianSystem({
      scene,
      preset: 'low',
      navData: nav,
      mapData: map,
      seed: 123,
    });

    expect(PEDESTRIAN_BUDGETS).toEqual({ low: 60, medium: 120, high: 200, ultra: 240 });

    // Run 40 frames with approaching vehicles right beside sidewalks
    const vehicles = [
      { x: 40, z: -5 },
      { x: 100, z: 5 },
    ];
    for (let i = 0; i < 40; i += 1) {
      sys.update(0.1, { x: 80, z: 0 }, 5, 18.2, vehicles);
    }

    const lowStats = sys.getStats();
    expect(lowStats.budget).toBe(60);
    expect(lowStats.activeCount).toBeGreaterThan(0);
    expect(lowStats.activeCount).toBeLessThanOrEqual(60);
    expect(lowStats.crossingCount).toBe(2);
    expect(lowStats.inBuildingCount).toBe(0);

    sys.setPreset('medium');
    sys.update(0.1, { x: 80, z: 0 }, 5, 18.2, vehicles);
    expect(sys.getStats().budget).toBe(120);
    expect(sys.getStats().inBuildingCount).toBe(0);

    sys.setPreset('high');
    sys.update(0.1, { x: 80, z: 0 }, 5, 18.2, vehicles);
    expect(sys.getStats().budget).toBe(200);
    expect(sys.getStats().inBuildingCount).toBe(0);

    sys.dispose();
    expect(scene.children.length).toBe(0);
  });

  it('creates 4 instanced Mumbai silhouette meshes sharing 1 vertex-animated ShaderMaterial', () => {
    const bundle = createPedestrianInstancedMeshes(240);
    expect(bundle.meshes.length).toBeLessThanOrEqual(4);
    expect(bundle.meshes.length).toBe(4);
    expect(bundle.instancedDrawCallCount).toBe(4);
    expect(bundle.maxPerVariant).toBe(60);
    expect(bundle.material.uniforms.uFadeStartM).toBeDefined();
    expect(bundle.material.uniforms.uFadeEndM).toBeDefined();
    expect(bundle.material.uniforms.uNight).toBeDefined();
    expect(bundle.material.uniforms.uWet).toBeDefined();
    expect(bundle.material.uniforms.uFlash).toBeDefined();
    expect(bundle.material.uniforms.uFogColor).toBeDefined();
    expect(bundle.material.uniforms.uFogDensity).toBeDefined();
    for (const mesh of bundle.meshes) {
      expect(mesh.geometry.getAttribute('aPartKind')).toBeDefined();
      expect(mesh.userData.m7rPass).toBe('forward-transparent');
      expect(mesh.userData.m7rGbuffer).toBe(false);
    }
    bundle.dispose();
  });
});
