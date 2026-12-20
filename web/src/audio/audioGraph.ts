import type { AmbientMixParams } from '../core/worldInterfaces.ts';
import type { AmbientGains, EngineSynthParams, HornProfile, HornType } from './types.ts';

export const INTERIOR_WORLD_CUTOFF_HZ = 760;
export const INTERIOR_MUSIC_CUTOFF_HZ = 1450;
export const EXTERIOR_CUTOFF_HZ = 20000;

export const HORN_PROFILES: Record<HornType, HornProfile> = {
  // Classic Mumbai kaali-peeli dual-tone electric horn
  taxi: {
    freqAHz: 392.0,
    freqBHz: 493.88,
    waveA: 'sawtooth',
    waveB: 'triangle',
    filterFreqHz: 1450,
    gain: 0.14,
  },
  // Deep BEST-style double-decker air horn
  bus: {
    freqAHz: 185.0,
    freqBHz: 233.08,
    waveA: 'sawtooth',
    waveB: 'sawtooth',
    filterFreqHz: 880,
    gain: 0.18,
  },
  // Compact bright scooter horn
  scooter: {
    freqAHz: 523.25,
    freqBHz: 587.33,
    waveA: 'square',
    waveB: 'triangle',
    filterFreqHz: 2200,
    gain: 0.11,
  },
};

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function interiorWorldCutoffHz(interior: boolean): number {
  return interior ? INTERIOR_WORLD_CUTOFF_HZ : EXTERIOR_CUTOFF_HZ;
}

export function interiorMusicCutoffHz(interior: boolean): number {
  return interior ? INTERIOR_MUSIC_CUTOFF_HZ : EXTERIOR_CUTOFF_HZ;
}

/**
 * Map normalized/raw engine RPM (600..7500) and throttle load (0..1) into
 * procedural oscillator + filtered-noise synthesis parameters.
 */
export function rpmToEngineParams(rpm: number, load: number): EngineSynthParams {
  const safeRpm = Number.isFinite(rpm) ? Math.max(600, Math.min(7500, rpm)) : 800;
  const safeLoad = clampUnit(load);
  const rpmNorm = (safeRpm - 600) / (7500 - 600);

  // 4-cylinder firing frequency approximation scaled down to warm range
  const baseFreqHz = 36 + rpmNorm * 118;
  const harmonicFreqHz = baseFreqHz * 2.02;
  const oscGain = 0.045 + rpmNorm * 0.06 + safeLoad * 0.035;
  const noiseCutoffHz = 260 + rpmNorm * 950 + safeLoad * 520;
  const noiseGain = 0.015 + rpmNorm * 0.035 + safeLoad * 0.03;
  const masterEngineGain = Math.min(0.24, 0.04 + rpmNorm * 0.12 + safeLoad * 0.06);

  return {
    baseFreqHz,
    harmonicFreqHz,
    oscGain,
    noiseCutoffHz,
    noiseGain,
    masterEngineGain,
  };
}

/**
 * Compute target ambient bed loop gains from normalized weather/location mix.
 */
export function computeAmbientGains(mix: AmbientMixParams): AmbientGains {
  const seaLevel = clampUnit(mix.seaLevel ?? 0);
  const trafficLevel = clampUnit(mix.trafficLevel ?? 0);
  const rainIntensity = clampUnit(mix.rainIntensity ?? 0);

  return {
    sea: seaLevel * 0.16,
    traffic: trafficLevel * 0.11,
    rain: rainIntensity * 0.24,
  };
}

/**
 * Deterministic seeded PRNG (Mulberry32) for repeatable procedural noise buffers.
 */
export function createSeededNoise(length: number, seed: number, pink = false): Float32Array {
  const out = new Float32Array(length);
  let state = seed >>> 0;
  const nextRand = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  if (!pink) {
    for (let i = 0; i < length; i += 1) {
      out[i] = nextRand() * 2 - 1;
    }
    return out;
  }

  // Paul Kellet-style warm pink/brownish noise approximation for sea/traffic beds
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = nextRand() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    out[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }
  return out;
}
