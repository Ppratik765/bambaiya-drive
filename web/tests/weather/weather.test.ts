import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  MAX_LIGHTNING_FLASH_INTENSITY,
  MIN_LIGHTNING_INTERVAL_SEC,
  MonsoonWeatherScheduler,
  parseWeatherKind,
  RAIN_COUNTS_BY_PRESET,
  WEATHER_KINDS,
  WEATHER_PRESETS,
  WeatherController,
} from '../../src/weather/index.ts';

describe('weather presets and state machine', () => {
  it('supports all 7 weather kinds and parses unknown strings to clear', () => {
    expect(WEATHER_KINDS).toEqual([
      'clear',
      'haze',
      'mist',
      'overcast',
      'drizzle',
      'rain',
      'monsoon',
    ]);
    for (const kind of WEATHER_KINDS) {
      expect(parseWeatherKind(kind)).toBe(kind);
      expect(WEATHER_PRESETS[kind].rainIntensity).toBeGreaterThanOrEqual(0);
      expect(WEATHER_PRESETS[kind].rainIntensity).toBeLessThanOrEqual(1);
    }
    expect(parseWeatherKind('invalid')).toBe('clear');
    expect(parseWeatherKind(null)).toBe('clear');
  });

  it('defaults reducedLightning to true and scales rain count by preset', () => {
    const wc = new WeatherController();
    expect(wc.isReducedLightning()).toBe(true);

    expect(wc.setQualityPreset('low')).toBe(RAIN_COUNTS_BY_PRESET.low);
    expect(wc.getActiveRainCount()).toBe(RAIN_COUNTS_BY_PRESET.low);
    expect(wc.setQualityPreset('high')).toBe(RAIN_COUNTS_BY_PRESET.high);
    expect(wc.getActiveRainCount()).toBe(RAIN_COUNTS_BY_PRESET.high);

    wc.dispose();
  });

  it('enforces >= 4.0 s lightning flash interval and <= 0.35 max intensity', () => {
    const wc = new WeatherController({ initialWeather: 'monsoon', reducedLightning: false });
    const cam = new THREE.Vector3();
    const flashTimes: number[] = [];
    let thunderEvents = 0;
    let peakFlash = 0;

    // Simulate 45 seconds of heavy monsoon at 0.1 s steps
    let prevFlash = 0;
    for (let step = 0; step < 450; step += 1) {
      const t = step * 0.1;
      const state = wc.update(0.1, cam, t);
      if (state.lightningFlash > peakFlash) peakFlash = state.lightningFlash;
      if (state.lightningFlash > 0.2 && prevFlash <= 0.2) {
        flashTimes.push(t);
      }
      prevFlash = state.lightningFlash;
      if (wc.consumeThunderEvent() !== null) {
        thunderEvents += 1;
      }
    }

    expect(flashTimes.length).toBeGreaterThanOrEqual(2);
    expect(thunderEvents).toBeGreaterThanOrEqual(flashTimes.length);
    expect(peakFlash).toBeLessThanOrEqual(MAX_LIGHTNING_FLASH_INTENSITY + 1e-6);

    for (let i = 1; i < flashTimes.length; i += 1) {
      const gap = flashTimes[i]! - flashTimes[i - 1]!;
      expect(gap).toBeGreaterThanOrEqual(MIN_LIGHTNING_INTERVAL_SEC - 1e-6);
    }

    // With reduceFlashes=true (default), visual flash stays strictly 0
    wc.setReducedLightning(true);
    for (let step = 0; step < 200; step += 1) {
      const state = wc.update(0.1, cam, 50 + step * 0.1);
      expect(state.lightningFlash).toBe(0);
    }

    wc.dispose();
  });

  it('exposes weather-driven audio ambient mix parameters', () => {
    const wc = new WeatherController({ initialWeather: 'clear' });
    wc.setWeather('clear', true);
    expect(wc.getAudioAmbientMix().rainIntensity).toBe(0);

    wc.setWeather('monsoon', true);
    expect(wc.getAudioAmbientMix().rainIntensity).toBe(1);
    wc.dispose();
  });

  it('steps MonsoonWeatherScheduler deterministically when enabled', () => {
    const schedA = new MonsoonWeatherScheduler({
      enabled: true,
      seed: 42,
      minSegmentSec: 10,
      maxSegmentSec: 20,
    });
    const schedB = new MonsoonWeatherScheduler({
      enabled: true,
      seed: 42,
      minSegmentSec: 10,
      maxSegmentSec: 20,
    });

    const seqA: string[] = [];
    const seqB: string[] = [];
    for (let i = 0; i < 120; i += 1) {
      const a = schedA.step(1);
      const b = schedB.step(1);
      if (a) seqA.push(a);
      if (b) seqB.push(b);
    }

    expect(seqA.length).toBeGreaterThanOrEqual(4);
    expect(seqA).toEqual(seqB);

    schedA.setEnabled(false);
    expect(schedA.step(50)).toBeNull();
  });
});
