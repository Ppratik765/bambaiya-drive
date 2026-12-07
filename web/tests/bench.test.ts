import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { computePercentiles, parseBenchOptions, sampleBenchPose } from '../src/debug/bench.ts';

describe('bench helpers', () => {
  it('computes p50, p95, p99 percentiles accurately', () => {
    const samples = Array.from({ length: 100 }, (_, i) => i + 1);
    const stats = computePercentiles(samples);
    expect(stats.count).toBe(100);
    expect(stats.minMs).toBe(1);
    expect(stats.maxMs).toBe(100);
    expect(stats.meanMs).toBeCloseTo(50.5, 6);
    expect(stats.p50Ms).toBeCloseTo(50.5, 6);
    expect(stats.p95Ms).toBeCloseTo(95.05, 6);
    expect(stats.p99Ms).toBeCloseTo(99.01, 6);
  });

  it('samples finite deterministic flight poses and parses query flags', () => {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    sampleBenchPose(4.5, pos, look);
    expect(Number.isFinite(pos.x)).toBe(true);
    expect(pos.y).toBeGreaterThan(10);
    expect(Number.isFinite(look.z)).toBe(true);

    expect(parseBenchOptions('?bench')).toEqual({ enabled: true, durationSec: 20 });
    expect(parseBenchOptions('?bench=1&benchDuration=5')).toEqual({
      enabled: true,
      durationSec: 5,
    });
    expect(parseBenchOptions('')).toEqual({ enabled: false, durationSec: 20 });
  });
});
