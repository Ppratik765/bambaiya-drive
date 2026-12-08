import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeSkyState,
  createDefaultSkyState,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
  SkyController,
} from '../../src/render/sky.ts';
import {
  parseWeatherKind,
  RAIN_FRAGMENT_SHADER,
  RAIN_VERTEX_SHADER,
  WEATHER_KINDS,
  WEATHER_PRESETS,
  WeatherController,
} from '../../src/weather/index.ts';

describe('WeatherController and weather presets', () => {
  it('supports all 5 Mumbai weather states with expected wetness, fog, and sun multipliers', () => {
    const ctrl = new WeatherController({ initialWeather: 'clear', particleCount: 128 });
    expect(ctrl.getKind()).toBe('clear');
    expect(ctrl.getRainMesh().visible).toBe(false);

    for (const kind of WEATHER_KINDS) {
      ctrl.setWeather(kind, true);
      const state = ctrl.getState();
      const expected = WEATHER_PRESETS[kind];
      expect(state.kind).toBe(kind);
      expect(state.wetness).toBeCloseTo(expected.wetness, 5);
      expect(state.fogDensityMultiplier).toBeCloseTo(expected.fogDensityMultiplier, 5);
      expect(state.sunIntensityMultiplier).toBeCloseTo(expected.sunIntensityMultiplier, 5);
      expect(state.rainIntensity).toBeCloseTo(expected.rainIntensity, 5);
      expect(ctrl.getRainMesh().visible).toBe(expected.rainIntensity > 0.01);
    }

    expect(WEATHER_PRESETS.monsoon.wetness).toBe(1);
    expect(WEATHER_PRESETS.monsoon.fogDensityMultiplier).toBeGreaterThan(
      WEATHER_PRESETS.clear.fogDensityMultiplier,
    );
    expect(WEATHER_PRESETS.monsoon.sunIntensityMultiplier).toBeLessThan(
      WEATHER_PRESETS.clear.sunIntensityMultiplier,
    );

    ctrl.dispose();
  });

  it('smoothly interpolates weather, caps monsoon lightning, and updates rain overlay with camera', () => {
    const ctrl = new WeatherController({ initialWeather: 'clear', particleCount: 64 });
    const camPos = new THREE.Vector3(120, 25, -340);

    ctrl.setWeather('monsoon', false);
    for (let i = 0; i < 40; i += 1) {
      const state = ctrl.update(0.1, camPos, i * 0.1);
      expect(state.lightningFlash).toBeLessThanOrEqual(0.35);
      expect(state.lightningFlash).toBeGreaterThanOrEqual(0);
    }

    const afterTransition = ctrl.getState();
    expect(afterTransition.wetness).toBeGreaterThan(0.95);
    expect(afterTransition.rainIntensity).toBeGreaterThan(0.95);
    expect(ctrl.getRainMesh().visible).toBe(true);

    // Reduced lightning option disables flash strictly
    ctrl.setReducedLightning(true);
    for (let i = 0; i < 80; i += 1) {
      const state = ctrl.update(0.1, camPos, 10 + i * 0.1);
      expect(state.lightningFlash).toBe(0);
    }

    expect(parseWeatherKind('monsoon')).toBe('monsoon');
    expect(parseWeatherKind('unknown')).toBe('clear');
    expect(RAIN_VERTEX_SHADER).toContain('uCameraPos');
    expect(RAIN_FRAGMENT_SHADER).toContain('uRainIntensity');

    ctrl.dispose();
  });
});

describe('SkyController and time-of-day math (0h..24h)', () => {
  it('places morning sun high, Marine Drive 18.3h sunset low in the west (-x), and 22h at night', () => {
    const out = createDefaultSkyState();
    const clear = WEATHER_PRESETS.clear;
    const clearWeather = {
      cloudCover: clear.cloudCover,
      fogDensityMultiplier: clear.fogDensityMultiplier,
      sunIntensityMultiplier: clear.sunIntensityMultiplier,
      lightningFlash: 0,
    };

    // 10.5h morning
    computeSkyState(10.5, clearWeather, 1200, out);
    expect(out.sunDirection.y).toBeGreaterThan(0.7);
    expect(out.sunDirection.x).toBeGreaterThan(0.3);
    expect(out.nightFactor).toBe(0);
    expect(out.directionalIntensity).toBeGreaterThan(1.5);

    // 18.3h west-facing Marine Drive sunset (-x)
    computeSkyState(18.3, clearWeather, 1200, out);
    expect(out.sunDirection.x).toBeLessThan(-0.9);
    expect(out.sunDirection.y).toBeGreaterThan(0);
    expect(out.sunDirection.y).toBeLessThan(0.15);
    expect(out.sunsetFactor).toBeGreaterThan(0.7);

    // 22.0h night
    computeSkyState(22.0, clearWeather, 1200, out);
    expect(out.sunDirection.y).toBeLessThan(-0.5);
    expect(out.nightFactor).toBe(1);
    expect(out.moonDirection.y).toBeGreaterThan(0.3);
  });

  it('scales exponential fog inversely with QualityPreset.drawDistanceM and wraps 0..24h cleanly', () => {
    const outA = createDefaultSkyState();
    const outB = createDefaultSkyState();
    const haze = {
      cloudCover: WEATHER_PRESETS.haze.cloudCover,
      fogDensityMultiplier: WEATHER_PRESETS.haze.fogDensityMultiplier,
      sunIntensityMultiplier: WEATHER_PRESETS.haze.sunIntensityMultiplier,
      lightningFlash: 0,
    };

    computeSkyState(14.0, haze, 600, outA);
    computeSkyState(14.0, haze, 1800, outB);
    expect(outA.fogDensity).toBeCloseTo(outB.fogDensity * 3, 6);

    computeSkyState(-2.0, haze, 1200, outA);
    computeSkyState(22.0, haze, 1200, outB);
    expect(outA.nightFactor).toBeCloseTo(outB.nightFactor, 6);
    expect(outA.sunDirection.distanceTo(outB.sunDirection)).toBeLessThan(1e-6);
  });

  it('attaches sky, lights, and fog to a Scene and disposes cleanly', () => {
    const sky = new SkyController();
    const scene = new THREE.Scene();
    sky.attachToScene(scene);

    expect(scene.children).toContain(sky.skyMesh);
    expect(scene.children).toContain(sky.sunLight);
    expect(scene.children).toContain(sky.hemiLight);
    expect(scene.fog).toBe(sky.fog);

    const camPos = new THREE.Vector3(-1070, 26, 1340);
    const monsoon = {
      cloudCover: WEATHER_PRESETS.monsoon.cloudCover,
      fogDensityMultiplier: WEATHER_PRESETS.monsoon.fogDensityMultiplier,
      sunIntensityMultiplier: WEATHER_PRESETS.monsoon.sunIntensityMultiplier,
      lightningFlash: 0.25,
    };
    const state = sky.update(18.3, monsoon, 600, camPos, 12.5);
    expect(sky.skyMesh.position.equals(camPos)).toBe(true);
    expect(state.fogDensity).toBeGreaterThan(0.005);

    expect(SKY_VERTEX_SHADER).toContain('vWorldDirection');
    expect(SKY_FRAGMENT_SHADER).toContain('uSunsetFactor');

    let sunDisposed = false;
    let hemiDisposed = false;
    sky.sunLight.addEventListener('dispose', () => {
      sunDisposed = true;
    });
    sky.hemiLight.addEventListener('dispose', () => {
      hemiDisposed = true;
    });
    sky.dispose();
    expect(sunDisposed).toBe(true);
    expect(hemiDisposed).toBe(true);
  });
});
