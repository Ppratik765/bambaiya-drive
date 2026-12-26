import { describe, expect, it } from 'vitest';
import {
  createDefaultSettings,
  createKeyActionMatcher,
  DEFAULT_KEY_BINDINGS,
  detectKeyConflicts,
  formatKeyCode,
  migrateSettings,
  pickQualityFromFrameTimes,
  runAutoQualityBenchmark,
  runAutoQualityBenchmarkDetailed,
  SETTINGS_SCHEMA_VERSION,
  SettingsStore,
  type StorageLike,
} from '../../src/settings/index.ts';

function makeMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
}

describe('settings defaults, persistence, and migration', () => {
  it('defaults reduceFlashes and vignette to true and units to kph', () => {
    const s = createDefaultSettings();
    expect(s.version).toBe(SETTINGS_SCHEMA_VERSION);
    expect(s.reduceFlashes).toBe(true);
    expect(s.vignette).toBe(true);
    expect(s.units).toBe('kph');
    expect(s.clockScale).toBe(10);
    expect(s.qualityPreset).toBe('auto');
  });

  it('migrates legacy settings missing vignette safely to default true', () => {
    const migrated = migrateSettings({ version: 2, qualityPreset: 'medium' });
    expect(migrated.vignette).toBe(true);
    expect(migrateSettings({ version: 2, vignette: false }).vignette).toBe(false);
  });

  it('migrates legacy v1 flat fields and clamps out-of-range values', () => {
    const migrated = migrateSettings({
      version: 1,
      masterVolume: 1.8,
      musicVolume: -0.2,
      sfxVolume: 0.4,
      ambientVolume: 0.9,
      quality: 'high',
      reducedLightning: false,
      fov: 150,
      renderScale: 0.1,
      mouseSensitivity: 10,
      startTimeOfDay: 26.5,
      clockScale: 500,
    });

    expect(migrated.version).toBe(SETTINGS_SCHEMA_VERSION);
    expect(migrated.volumes).toEqual({ master: 1, music: 0, sfx: 0.4, ambient: 0.9 });
    expect(migrated.qualityPreset).toBe('high');
    expect(migrated.reduceFlashes).toBe(false);
    expect(migrated.fov).toBe(95);
    expect(migrated.renderScale).toBe(0.5);
    expect(migrated.mouseSensitivity).toBe(3);
    expect(migrated.startTimeOfDay).toBeCloseTo(2.5, 5);
    expect(migrated.clockScale).toBe(120);
  });

  it('persists updates across SettingsStore reloads and resets to defaults', () => {
    const storage = makeMemoryStorage();
    const s1 = new SettingsStore(storage);
    s1.setVolume('music', 0.3);
    s1.update({ qualityPreset: 'medium', monsoonSchedule: true, clockPaused: true });
    s1.setKeyBinding('horn', 'KeyG');

    const s2 = new SettingsStore(storage);
    const loaded = s2.get();
    expect(loaded.volumes.music).toBeCloseTo(0.3, 5);
    expect(loaded.qualityPreset).toBe('medium');
    expect(loaded.monsoonSchedule).toBe(true);
    expect(loaded.clockPaused).toBe(true);
    expect(loaded.keyBindings.horn).toBe('KeyG');

    s2.resetDefaults();
    expect(s2.get().keyBindings.horn).toBe(DEFAULT_KEY_BINDINGS.horn);
    expect(s2.get().reduceFlashes).toBe(true);
  });

  it('falls back safely when storage throws or holds corrupt JSON', () => {
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    const store = new SettingsStore(throwing);
    expect(store.get().reduceFlashes).toBe(true);
    expect(() => store.setVolume('master', 0.5)).not.toThrow();

    const corrupt = makeMemoryStorage();
    corrupt.setItem('bambaiya.settings', '{not-json');
    expect(new SettingsStore(corrupt).get().units).toBe('kph');
  });
});

describe('key remapping, conflicts, and auto benchmark', () => {
  it('detects key binding conflicts accurately', () => {
    expect(detectKeyConflicts({ ...DEFAULT_KEY_BINDINGS }).size).toBe(0);

    const dup = { ...DEFAULT_KEY_BINDINGS, horn: 'KeyM' };
    const conflicts = detectKeyConflicts(dup);
    expect(conflicts.get('horn')).toEqual(['map']);
    expect(conflicts.get('map')).toEqual(['horn']);
  });

  it('creates an action matcher supporting custom bindings and WASD arrow aliases', () => {
    const matcher = createKeyActionMatcher({ ...DEFAULT_KEY_BINDINGS, horn: 'KeyG' });
    expect(matcher('horn', 'KeyG')).toBe(true);
    expect(matcher('horn', 'KeyE')).toBe(false);
    expect(matcher('throttle', 'KeyW')).toBe(true);
    expect(matcher('throttle', 'ArrowUp')).toBe(true);
    expect(formatKeyCode('KeyM')).toBe('M');
    expect(formatKeyCode('Escape')).toBe('Esc');
  });

  it('picks medium for fast frame times and low for slow frame times', async () => {
    expect(pickQualityFromFrameTimes([16.5, 16.7, 17.0, 18.2])).toBe('medium');
    expect(pickQualityFromFrameTimes([28, 32, 35, 40])).toBe('low');
    expect(pickQualityFromFrameTimes([])).toBe('low');

    let ts = 0;
    const picked = await runAutoQualityBenchmark({
      durationMs: 100,
      raf: (cb) => {
        ts += 16.6;
        queueMicrotask(() => cb(ts));
        return 1;
      },
    });
    expect(picked).toBe('medium');

    let tsSlow = 0;
    const detailed = await runAutoQualityBenchmarkDetailed({
      durationMs: 100,
      raf: (cb) => {
        tsSlow += 40;
        queueMicrotask(() => cb(tsSlow));
        return 1;
      },
    });
    expect(detailed.preset).toBe('low');
    expect(detailed.medianFrameMs).toBeCloseTo(40, 2);
    expect(detailed.measuredFps).toBeCloseTo(25, 1);
    expect(detailed.sampleCount).toBeGreaterThanOrEqual(2);
  });
});
