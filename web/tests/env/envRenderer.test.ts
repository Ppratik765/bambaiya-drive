import { describe, expect, it } from 'vitest';
import { EnvRenderer, getQualityConfig, mapWeatherKind } from '../../src/env/envRenderer.ts';

describe('EnvRenderer Phase C quality, toggles, and warmup API', () => {
  it('configures the low-tier iGPU preset with sharp non-TAA settings', () => {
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

    expect(getQualityConfig('medium').taa).toBe(true);
    expect(getQualityConfig('high').taa).toBe(true);
    expect(getQualityConfig('ultra').taa).toBe(true);
  });

  it('maps Bambaiya Drive weather states to flyaroundbkk kinds', () => {
    expect(mapWeatherKind('clear')).toBe('clear');
    expect(mapWeatherKind('overcast')).toBe('haze');
    expect(mapWeatherKind('drizzle')).toBe('rain');
    expect(mapWeatherKind('monsoon')).toBe('storm');
    expect(mapWeatherKind('mist')).toBe('haze');
  });

  it('returns pre-init engine stage progress from stepWarmup() and accepts toggles safely', () => {
    const env = new EnvRenderer();
    const p = env.stepWarmup();
    expect(p.stage).toBe('engine');
    expect(p.ready).toBe(false);
    expect(p.percent).toBeGreaterThanOrEqual(0);
    expect(p.percent).toBeLessThan(100);
    expect(typeof p.shadersLeft).toBe('number');
    expect(typeof p.shadersTotal).toBe('number');
    expect(typeof p.filesWanted).toBe('number');
    expect(typeof p.idle).toBe('boolean');

    // Toggles are safe before init and store state for init().
    expect(() => env.setMinNear(0.2)).not.toThrow();
    expect(() => env.setVignette(false)).not.toThrow();
    expect(() => env.setReducedLightning(true)).not.toThrow();
    env.dispose();
  });
});
