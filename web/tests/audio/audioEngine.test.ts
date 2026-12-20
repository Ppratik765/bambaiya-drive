import { describe, expect, it, vi } from 'vitest';
import {
  AudioEngine,
  clampUnit,
  computeAmbientGains,
  createSeededNoise,
  EXTERIOR_CUTOFF_HZ,
  HORN_PROFILES,
  INTERIOR_MUSIC_CUTOFF_HZ,
  INTERIOR_WORLD_CUTOFF_HZ,
  interiorMusicCutoffHz,
  interiorWorldCutoffHz,
  rpmToEngineParams,
} from '../../src/audio/index.ts';

function createMockAudioContext() {
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  const createdGains: ReturnType<typeof makeNode>[] = [];
  const createdFilters: ReturnType<typeof makeNode>[] = [];
  const createdOscs: ReturnType<typeof makeNode>[] = [];
  const createdMediaSources: ReturnType<typeof makeNode>[] = [];

  const makeNode = (kind: string) => ({
    kind,
    type: '',
    loop: false,
    buffer: null as unknown,
    gain: param(),
    frequency: param(),
    Q: param(),
    onended: null as null | (() => void),
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });

  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 44100,
    destination: { kind: 'destination' },
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createGain: vi.fn(() => {
      const n = makeNode('gain');
      createdGains.push(n);
      return n;
    }),
    createBiquadFilter: vi.fn(() => {
      const n = makeNode('filter');
      createdFilters.push(n);
      return n;
    }),
    createOscillator: vi.fn(() => {
      const n = makeNode('osc');
      createdOscs.push(n);
      return n;
    }),
    createBuffer: vi.fn((_ch: number, len: number) => {
      const data = new Float32Array(len);
      return {
        getChannelData: () => data,
      };
    }),
    createBufferSource: vi.fn(() => makeNode('bufferSource')),
    createMediaElementSource: vi.fn(() => {
      const n = makeNode('mediaSource');
      createdMediaSources.push(n);
      return n;
    }),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    raw: ctx,
    createdGains,
    createdFilters,
    createdOscs,
    createdMediaSources,
  };
}

describe('audioGraph pure helpers', () => {
  it('clamps unit values safely', () => {
    expect(clampUnit(-0.5)).toBe(0);
    expect(clampUnit(0.42)).toBe(0.42);
    expect(clampUnit(2.5)).toBe(1);
    expect(clampUnit(Number.NaN)).toBe(0);
  });

  it('scales engine synth parameters monotonically with RPM and load', () => {
    const idle = rpmToEngineParams(800, 0);
    const cruise = rpmToEngineParams(3500, 0.5);
    const redline = rpmToEngineParams(7200, 1);

    expect(cruise.baseFreqHz).toBeGreaterThan(idle.baseFreqHz);
    expect(redline.baseFreqHz).toBeGreaterThan(cruise.baseFreqHz);
    expect(redline.noiseCutoffHz).toBeGreaterThan(idle.noiseCutoffHz);
    expect(redline.masterEngineGain).toBeGreaterThan(idle.masterEngineGain);
    expect(redline.masterEngineGain).toBeLessThanOrEqual(0.24);
  });

  it('defines distinct horn profiles for taxi, bus, and scooter', () => {
    expect(HORN_PROFILES.bus.freqAHz).toBeLessThan(HORN_PROFILES.taxi.freqAHz);
    expect(HORN_PROFILES.taxi.freqAHz).toBeLessThan(HORN_PROFILES.scooter.freqAHz);
  });

  it('computes interior vs exterior filter cutoffs', () => {
    expect(interiorWorldCutoffHz(true)).toBe(INTERIOR_WORLD_CUTOFF_HZ);
    expect(interiorWorldCutoffHz(false)).toBe(EXTERIOR_CUTOFF_HZ);
    expect(interiorMusicCutoffHz(true)).toBe(INTERIOR_MUSIC_CUTOFF_HZ);
    expect(interiorMusicCutoffHz(false)).toBe(EXTERIOR_CUTOFF_HZ);
  });

  it('computes ambient gains clamped to [0, 1] inputs', () => {
    const dry = computeAmbientGains({ seaLevel: 1, trafficLevel: 0.5, rainIntensity: 0 });
    expect(dry.sea).toBeGreaterThan(0);
    expect(dry.traffic).toBeGreaterThan(0);
    expect(dry.rain).toBe(0);

    const monsoon = computeAmbientGains({ seaLevel: 1, trafficLevel: 1, rainIntensity: 2 });
    expect(monsoon.rain).toBeCloseTo(0.24, 5);
  });

  it('generates deterministic seeded noise buffers', () => {
    const a = createSeededNoise(64, 1234, true);
    const b = createSeededNoise(64, 1234, true);
    const c = createSeededNoise(64, 9999, true);
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(a)).not.toEqual(Array.from(c));
    for (const sample of a) {
      expect(sample).toBeGreaterThanOrEqual(-1);
      expect(sample).toBeLessThanOrEqual(1);
    }
  });
});

describe('AudioEngine', () => {
  it('manages master/music/sfx/ambient bus volumes and interior filter', () => {
    const mock = createMockAudioContext();
    const engine = new AudioEngine({ contextFactory: () => mock.ctx });

    expect(engine.unlock()).toBe(true);
    engine.setBusVolume('master', 0.5);
    engine.setBusVolume('music', 0.25);
    engine.setBusVolume('sfx', 1.4);
    engine.setBusVolume('ambient', -0.2);

    const snap = engine.getSnapshot();
    expect(snap.unlocked).toBe(true);
    expect(snap.volumes).toEqual({ master: 0.5, music: 0.25, sfx: 1, ambient: 0 });

    engine.setInterior(true);
    expect(engine.getSnapshot().interior).toBe(true);
    // worldInteriorFilter and musicInteriorFilter received interior cutoff updates
    const worldFilter = mock.createdFilters[1];
    const musicFilter = mock.createdFilters[0];
    expect(musicFilter?.frequency.setTargetAtTime).toHaveBeenCalledWith(
      INTERIOR_MUSIC_CUTOFF_HZ,
      0,
      0.08,
    );
    expect(worldFilter?.frequency.setTargetAtTime).toHaveBeenCalledWith(
      INTERIOR_WORLD_CUTOFF_HZ,
      0,
      0.08,
    );

    engine.dispose();
    expect(mock.raw.close).toHaveBeenCalled();
  });

  it('tracks engine, skid, ambient mix, horn, and thunder one-shots', () => {
    vi.useFakeTimers();
    try {
      const mock = createMockAudioContext();
      const engine = new AudioEngine({ contextFactory: () => mock.ctx });
      engine.unlock();

      engine.setEngine(4200, 0.7);
      engine.setTireSkid(0.8);
      engine.setAmbientMix({ seaLevel: 0.9, trafficLevel: 0.3, rainIntensity: 0.75 });
      engine.triggerThunder(0.95);

      const snap = engine.getSnapshot();
      expect(snap.rpm).toBe(4200);
      expect(snap.load).toBe(0.7);
      expect(snap.skidIntensity).toBe(0.8);
      expect(snap.ambientMix).toEqual({ seaLevel: 0.9, trafficLevel: 0.3, rainIntensity: 0.75 });
      expect(snap.thunderCount).toBe(1);

      engine.horn('bus');
      expect(engine.getSnapshot().hornActive).toBe(true);
      expect(engine.getSnapshot().hornType).toBe('bus');

      vi.advanceTimersByTime(300);
      expect(engine.getSnapshot().hornActive).toBe(false);

      engine.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it('connects a media element only once to avoid InvalidStateError', () => {
    const mock = createMockAudioContext();
    const engine = new AudioEngine({ contextFactory: () => mock.ctx });
    const fakeEl = {} as HTMLMediaElement;

    const first = engine.connectMediaElement(fakeEl);
    const second = engine.connectMediaElement(fakeEl);
    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(mock.raw.createMediaElementSource).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().musicConnectedViaWebAudio).toBe(true);

    engine.dispose();
  });
});
