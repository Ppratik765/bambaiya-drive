import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ENV_CITY_ORIGIN,
  MUMBAI_ORIGIN_UTM,
  envToLocal,
  getEnvOffset,
  localToEnv,
} from '../../src/env/coords.ts';
import { getQualityConfig, mapWeatherKind } from '../../src/env/envRenderer.ts';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const PLACES_PATH = path.join(REPO_ROOT, 'web', 'public', 'env', 'data', 'places.json');

describe('env coords', () => {
  it('matches ADR-0011 offset for default Mumbai CITY.origin', () => {
    const [ox, oz] = getEnvOffset(DEFAULT_ENV_CITY_ORIGIN);
    expect(ox).toBeCloseTo(3.015, 6);
    expect(oz).toBeCloseTo(-1254.31, 6);
  });

  it('round-trips local <-> env coordinates with zero error and supports out buffer', () => {
    const origins: Array<readonly [number, number]> = [
      [271500, 2096000],
      [271500, 2097500],
      MUMBAI_ORIGIN_UTM,
    ];
    const scratch = { x: 0, y: 0, z: 0 };
    const back = { x: 0, y: 0, z: 0 };

    for (const origin of origins) {
      const sample = { x: 435.629, y: 12.5, z: 3663.449 };
      const env = localToEnv(sample.x, sample.y, sample.z, origin, scratch);
      expect(env).toBe(scratch);
      const local = envToLocal(env.x, env.y, env.z, origin, back);
      expect(local).toBe(back);
      expect(local.x).toBeCloseTo(sample.x, 9);
      expect(local.y).toBeCloseTo(sample.y, 9);
      expect(local.z).toBeCloseTo(sample.z, 9);
    }
  });

  it('maps Gateway of India local coordinates within 5 m of places.json when data exists', () => {
    if (!fs.existsSync(PLACES_PATH)) {
      return;
    }
    const places = JSON.parse(fs.readFileSync(PLACES_PATH, 'utf-8')) as Array<
      [string, string, number, number, number, string]
    >;
    const gwPlace =
      places.find((p) => p[0].toLowerCase() === 'gateway of india') ??
      places.find((p) => p[0].toLowerCase().includes('gateway of india'));
    expect(gwPlace).toBeDefined();
    if (!gwPlace) return;

    // From data/processed/landmarks.resolved.json: Gateway of India local_x=435.629, local_z=3663.449
    const env = localToEnv(435.629, 0, 3663.449, DEFAULT_ENV_CITY_ORIGIN);
    const placeEnvX = gwPlace[2];
    const placeEnvZ = -gwPlace[3];
    const delta = Math.hypot(env.x - placeEnvX, env.z - placeEnvZ);
    expect(delta).toBeLessThan(5.0);
  });
});

describe('env weather & quality mappings', () => {
  it('maps all Bambaiya weather identifiers to flyaroundbkk weather kinds', () => {
    expect(mapWeatherKind('clear')).toBe('clear');
    expect(mapWeatherKind('overcast')).toBe('haze');
    expect(mapWeatherKind('drizzle')).toBe('rain');
    expect(mapWeatherKind('monsoon')).toBe('storm');
    expect(mapWeatherKind('mist')).toBe('haze');
  });

  it('sets low tier to the Phase C sharp iGPU budget', () => {
    const low = getQualityConfig('low');
    expect(low).toEqual({
      near: 950,
      mid: 1900,
      load: 1400,
      trees: 600,
      shadow: 512,
      tier: 0,
      mirror: false,
      scale: 0.66,
      taa: false,
    });
    expect(getQualityConfig('ultra').near).toBeGreaterThan(getQualityConfig('high').near);
    expect(getQualityConfig('high').near).toBeGreaterThan(getQualityConfig('medium').near);
    expect(getQualityConfig('medium').near).toBeGreaterThan(low.near);
  });
});
