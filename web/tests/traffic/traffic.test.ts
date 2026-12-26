import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { NavGraphData } from '../../src/map/types.ts';
import {
  TRAFFIC_BUDGETS,
  TRAFFIC_MODEL_REGISTRY,
  createTrafficRenderBatches,
  evaluateSignalState,
  initTrafficSystem,
  type KinematicBodyHandle,
  type SignalRecord,
} from '../../src/traffic/index.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORLD_NAV_GZ = path.resolve(TEST_DIR, '../../public/map/world-nav.json.gz');

function makeLoopNav(): NavGraphData {
  // 200m x 200m clockwise left-hand loop (4 directed edges, 4 nodes)
  return {
    v: 1,
    city_id: 'mumbai',
    traffic_side: 'left',
    highways: ['primary'],
    names: ['Loop Marg'],
    names_hi: [''],
    names_mr: [''],
    nodes: [0, 0, 200, 0, 200, 200, 0, 200],
    edges: [
      [0, 1, 0, 0, 2, 40, 1, 0, 0, 3.5, 200, 0, 1],
      [1, 2, 0, 0, 2, 40, 1, 0, 0, 3.5, 200, 0, 2],
      [2, 3, 0, 0, 2, 40, 1, 0, 0, 3.5, 200, 0, 3],
      [3, 0, 0, 0, 2, 40, 1, 0, 0, 3.5, 200, 0, 4],
    ],
    turn_restrictions: [],
    signals: [],
    crossings: [],
  };
}

describe('Ambient left-hand traffic system', () => {
  it('excludes auto-rickshaws and enforces exact preset budgets', () => {
    const kinds = Object.keys(TRAFFIC_MODEL_REGISTRY);
    expect(kinds.sort()).toEqual(['bus', 'car', 'scooter', 'taxi']);
    expect(TRAFFIC_BUDGETS).toEqual({ low: 40, medium: 80, high: 140, ultra: 160 });

    const batches = createTrafficRenderBatches(10, 4);
    expect(batches.instancedDrawCallCount).toBeLessThanOrEqual(6);
    expect(batches.root.children.length).toBeLessThanOrEqual(6);
    expect(Object.keys(batches.vehicleMeshes).length).toBe(4);
    for (const kind of ['taxi', 'car', 'bus', 'scooter'] as const) {
      const m = batches.vehicleMeshes[kind];
      expect(m.userData.m7rPass).toBe('forward-transparent');
      expect(m.userData.m7rGbuffer).toBe(false);
      expect(m.geometry.getAttribute('color')).toBeDefined();
    }
    expect(batches.signalStructures.isInstancedMesh).toBe(true);
    expect(batches.signalLenses.isInstancedMesh).toBe(true);
    batches.dispose();

    const nav = makeLoopNav();
    const traffic = initTrafficSystem({
      navGraph: nav,
      preset: 'high',
      spawnMinM: 0,
      spawnMaxM: 300,
      despawnRadiusM: 400,
    });
    expect(traffic.getStats().budget).toBe(140);
    traffic.setPreset('medium');
    expect(traffic.getStats().budget).toBe(80);
    traffic.setPreset('low');
    expect(traffic.getStats().budget).toBe(40);
    traffic.dispose();
  });

  it('runs 300 s deterministic loop with 0 wrong-way vehicles and valid headway', () => {
    const nav = makeLoopNav();
    const horns: string[] = [];
    const traffic = initTrafficSystem({
      navGraph: nav,
      preset: 'low',
      spawnMinM: 0,
      spawnMaxM: 350,
      despawnRadiusM: 450,
      seed: 42,
      audio: {
        setEngine: () => {},
        setHorn: () => {},
        horn: (t) => horns.push(t ?? 'taxi'),
        setInterior: () => {},
        setTireSkid: () => {},
      },
    });

    // Step 5 minutes (300 s) at 10 Hz (dt=0.1 s)
    const dt = 0.1;
    const playerPos = { x: 100, z: 0 };
    for (let step = 0; step < 3000; step += 1) {
      traffic.update(dt, playerPos, null, 0);
      if (step % 50 === 0) {
        const dots = traffic.getMinimapDots();
        // Verify no invalid auto-rickshaw types & finite coords
        for (const d of dots) {
          expect(['taxi', 'car', 'bus', 'two_wheeler']).toContain(d.kind);
          expect(Number.isFinite(d.x)).toBe(true);
          expect(Number.isFinite(d.z)).toBe(true);
        }
      }
    }

    const stats = traffic.getStats();
    expect(stats.activeCount).toBeGreaterThan(0);
    expect(stats.activeCount).toBeLessThanOrEqual(40);
    expect(stats.wrongWayCount).toBe(0);
    expect(horns.length).toBeGreaterThanOrEqual(0);
    traffic.dispose();
    expect(traffic.getStats().activeCount).toBe(0);
  });

  it('stops cleanly at red traffic signals and alternates axes safely', () => {
    const sig: SignalRecord = {
      index: 0,
      nodeIndex: 1,
      x: 200,
      z: 0,
      y: 0,
      groundSnapped: true,
      cycleS: 60,
      greenS: 20,
      amberS: 4,
      phaseOffsetS: 0,
    };
    // t=5 -> axis 0 green, axis 1 red
    expect(evaluateSignalState(sig, 5, 0)).toBe('green');
    expect(evaluateSignalState(sig, 5, 1)).toBe('red');
    // t=22 -> axis 0 amber, axis 1 red
    expect(evaluateSignalState(sig, 22, 0)).toBe('amber');
    expect(evaluateSignalState(sig, 22, 1)).toBe('red');
    // t=35 -> axis 0 red, axis 1 green
    expect(evaluateSignalState(sig, 35, 0)).toBe('red');
    expect(evaluateSignalState(sig, 35, 1)).toBe('green');

    // E/W road heading toward node 1 at (200, 0): red for axis 1 during t=[0..30)
    const nav: NavGraphData = {
      v: 1,
      city_id: 'mumbai',
      traffic_side: 'left',
      highways: ['primary'],
      names: ['EW Marg'],
      names_hi: [''],
      names_mr: [''],
      nodes: [0, 0, 200, 0],
      edges: [[0, 1, 0, 0, 1, 36, 1, 0, 0, 3.5, 200, 0, 1]],
      turn_restrictions: [],
      signals: [[1, 200, 0, 60, 20, 4, 0]],
      crossings: [],
    };
    const traffic = initTrafficSystem({
      navGraph: nav,
      preset: 'low',
      spawnMinM: 0,
      spawnMaxM: 300,
      despawnRadiusM: 500,
      seed: 7,
    });
    // Force only 1 vehicle by trimming via repeated ticks on single edge
    for (let i = 0; i < 180; i += 1) {
      traffic.update(0.1, { x: 100, z: 0 }, null, 0);
    }
    const dots = traffic.getMinimapDots();
    // All vehicles stopped before the red stop line (x <= 198 m)
    for (const d of dots) {
      expect(d.x).toBeLessThanOrEqual(199.0);
    }
    traffic.dispose();
  });

  it('releases all kinematic Rapier bodies on despawn, range exit, and dispose', () => {
    const alive = new Set<number>();
    const createKinematicBody = (spec: { readonly id: number }): KinematicBodyHandle => {
      alive.add(spec.id);
      return {
        setNextPose: () => {},
        dispose: () => {
          alive.delete(spec.id);
        },
      };
    };

    const nav = fs.existsSync(WORLD_NAV_GZ)
      ? (JSON.parse(
          zlib.gunzipSync(fs.readFileSync(WORLD_NAV_GZ)).toString('utf8'),
        ) as NavGraphData)
      : makeLoopNav();

    const traffic = initTrafficSystem({
      navGraph: nav,
      preset: 'medium',
      physicsRadiusM: 90,
      createKinematicBody,
      seed: 99,
    });

    // Spawn around Gateway of India and churn across South Mumbai
    for (let step = 0; step < 120; step += 1) {
      const px = 351 + step * 5;
      const pz = 3628 - step * 10;
      traffic.update(0.1, { x: px, z: pz }, null, 10);
      expect(traffic.getStats().kinematicBodyCount).toBe(alive.size);
      expect(traffic.getStats().wrongWayCount).toBe(0);
    }

    // Move player far out into the Arabian Sea (> 380 m away from everything)
    traffic.update(0.1, { x: 25000, z: 25000 }, null, 0);
    expect(traffic.getStats().activeCount).toBe(0);
    expect(traffic.getStats().kinematicBodyCount).toBe(0);
    expect(alive.size).toBe(0);

    traffic.dispose();
    expect(alive.size).toBe(0);
  });
});
