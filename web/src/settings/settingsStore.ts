import type { KeyActionMatcher, QualityPresetName } from '../core/worldInterfaces.ts';
import {
  ACTION_IDS,
  createDefaultSettings,
  DEFAULT_KEY_BINDINGS,
  SETTINGS_SCHEMA_VERSION,
  SETTINGS_STORAGE_KEY,
  type ActionId,
  type GameSettings,
  type KeyBindings,
  type QualityPresetSetting,
  type StorageLike,
} from './types.ts';

const VALID_PRESETS = new Set<QualityPresetSetting>(['auto', 'low', 'medium', 'high', 'ultra']);

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readNum(obj: Record<string, unknown>, key: string, fallback: number): number {
  const val = obj[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function readBool(obj: Record<string, unknown>, key: string, fallback: boolean): boolean {
  const val = obj[key];
  return typeof val === 'boolean' ? val : fallback;
}

/**
 * Migrate legacy (v0/v1) or partial persisted settings JSON into a validated v2 GameSettings object.
 * Handles missing keys, out-of-range values, and renamed v1 fields gracefully.
 */
export function migrateSettings(raw: unknown): GameSettings {
  const defaults = createDefaultSettings();
  if (!isRecord(raw)) {
    return defaults;
  }

  const rawVolumes = isRecord(raw.volumes) ? raw.volumes : {};
  // v1 legacy flat volume fields support
  const legacyMaster =
    typeof raw.masterVolume === 'number' ? raw.masterVolume : defaults.volumes.master;
  const legacyMusic =
    typeof raw.musicVolume === 'number' ? raw.musicVolume : defaults.volumes.music;
  const legacySfx = typeof raw.sfxVolume === 'number' ? raw.sfxVolume : defaults.volumes.sfx;
  const legacyAmbient =
    typeof raw.ambientVolume === 'number' ? raw.ambientVolume : defaults.volumes.ambient;

  const rawPreset = typeof raw.qualityPreset === 'string' ? raw.qualityPreset : raw.quality;
  const qualityPreset: QualityPresetSetting =
    typeof rawPreset === 'string' && VALID_PRESETS.has(rawPreset as QualityPresetSetting)
      ? (rawPreset as QualityPresetSetting)
      : defaults.qualityPreset;

  const rawKeys = isRecord(raw.keyBindings) ? raw.keyBindings : {};
  const keyBindings: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  for (const action of ACTION_IDS) {
    const candidate = rawKeys[action];
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      keyBindings[action] = candidate.trim();
    }
  }

  // v1 stored "reducedLightning" instead of "reduceFlashes"
  const reduceFlashes =
    typeof raw.reduceFlashes === 'boolean'
      ? raw.reduceFlashes
      : typeof raw.reducedLightning === 'boolean'
        ? raw.reducedLightning
        : defaults.reduceFlashes;

  return {
    version: SETTINGS_SCHEMA_VERSION,
    volumes: {
      master: clamp(readNum(rawVolumes, 'master', legacyMaster), 0, 1, defaults.volumes.master),
      music: clamp(readNum(rawVolumes, 'music', legacyMusic), 0, 1, defaults.volumes.music),
      sfx: clamp(readNum(rawVolumes, 'sfx', legacySfx), 0, 1, defaults.volumes.sfx),
      ambient: clamp(readNum(rawVolumes, 'ambient', legacyAmbient), 0, 1, defaults.volumes.ambient),
    },
    qualityPreset,
    renderScale: clamp(readNum(raw, 'renderScale', defaults.renderScale), 0.5, 1.5, 1.0),
    vignette: readBool(raw, 'vignette', defaults.vignette),
    mouseSensitivity: clamp(
      readNum(raw, 'mouseSensitivity', defaults.mouseSensitivity),
      0.2,
      3.0,
      1.0,
    ),
    invertY: readBool(raw, 'invertY', defaults.invertY),
    fov: clamp(readNum(raw, 'fov', defaults.fov), 45, 95, 62),
    units: 'kph',
    keyBindings,
    reduceFlashes,
    reduceMotion: readBool(raw, 'reduceMotion', defaults.reduceMotion),
    startTimeOfDay: ((readNum(raw, 'startTimeOfDay', defaults.startTimeOfDay) % 24) + 24) % 24,
    clockScale: clamp(readNum(raw, 'clockScale', defaults.clockScale), 0, 120, 10),
    clockPaused: readBool(raw, 'clockPaused', defaults.clockPaused),
    monsoonSchedule: readBool(raw, 'monsoonSchedule', defaults.monsoonSchedule),
  };
}

export function cloneSettings(settings: GameSettings): GameSettings {
  return {
    ...settings,
    volumes: { ...settings.volumes },
    keyBindings: { ...settings.keyBindings },
  };
}

/**
 * Detect duplicate key codes assigned to more than one action.
 * Returns a map from ActionId -> list of conflicting ActionIds.
 */
export function detectKeyConflicts(bindings: KeyBindings): Map<ActionId, ActionId[]> {
  const byCode = new Map<string, ActionId[]>();
  for (const action of ACTION_IDS) {
    const code = bindings[action];
    const list = byCode.get(code) ?? [];
    list.push(action);
    byCode.set(code, list);
  }

  const conflicts = new Map<ActionId, ActionId[]>();
  for (const actions of byCode.values()) {
    if (actions.length > 1) {
      for (const action of actions) {
        conflicts.set(
          action,
          actions.filter((other) => other !== action),
        );
      }
    }
  }
  return conflicts;
}

/**
 * Build a KeyActionMatcher compatible with PlayerMode / MapSystem / GameUi.
 * Also honors arrow key aliases for WASD defaults so navigation always feels natural.
 */
export function createKeyActionMatcher(bindings: KeyBindings): KeyActionMatcher {
  return (action: string, code: string): boolean => {
    const bound = bindings[action as ActionId];
    if (bound === code) return true;
    if (action === 'throttle' && bound === 'KeyW' && code === 'ArrowUp') return true;
    if (action === 'brake' && bound === 'KeyS' && code === 'ArrowDown') return true;
    if (action === 'steerLeft' && bound === 'KeyA' && code === 'ArrowLeft') return true;
    if (action === 'steerRight' && bound === 'KeyD' && code === 'ArrowRight') return true;
    return false;
  };
}

/**
 * Human-friendly label for a KeyboardEvent.code (e.g. "KeyW" -> "W", "Escape" -> "Esc").
 */
export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Escape') return 'Esc';
  if (code === 'Space') return 'Space';
  if (code === 'Tab') return 'Tab';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  return code;
}

/**
 * 3-second startup auto-quality benchmark helper picking 'low' or 'medium'
 * based on measured frame time p50 (<= 22 ms -> 'medium', else 'low').
 */
export function pickQualityFromFrameTimes(frameTimesMs: readonly number[]): 'low' | 'medium' {
  if (frameTimesMs.length === 0) return 'low';
  const sorted = [...frameTimesMs]
    .filter((v) => Number.isFinite(v) && v >= 0)
    .sort((a, b) => a - b);
  if (sorted.length === 0) return 'low';
  const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 33;
  return p50 <= 22 ? 'medium' : 'low';
}

export interface AutoBenchmarkOptions {
  readonly durationMs?: number;
  readonly raf?: (cb: (ts: number) => void) => number;
  readonly now?: () => number;
}

export interface AutoBenchmarkResult {
  readonly preset: 'low' | 'medium';
  readonly medianFrameMs: number | null;
  readonly measuredFps: number | null;
  readonly sampleCount: number;
}

export function runAutoQualityBenchmarkDetailed(
  options: AutoBenchmarkOptions = {},
): Promise<AutoBenchmarkResult> {
  const durationMs = options.durationMs ?? 3000;
  const raf =
    options.raf ??
    (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : undefined);
  if (!raf) {
    return Promise.resolve({
      preset: 'low',
      medianFrameMs: null,
      measuredFps: null,
      sampleCount: 0,
    });
  }
  return new Promise((resolve) => {
    const samples: number[] = [];
    let startTs: number | null = null;
    let lastTs: number | null = null;

    const tick = (ts: number): void => {
      if (startTs === null) startTs = ts;
      if (lastTs !== null) {
        samples.push(ts - lastTs);
      }
      lastTs = ts;
      if (ts - startTs >= durationMs) {
        const clean = samples.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
        const medianFrameMs =
          clean.length > 0 ? (clean[Math.floor(clean.length * 0.5)] ?? null) : null;
        const measuredFps =
          medianFrameMs !== null && medianFrameMs > 0 ? 1000 / medianFrameMs : null;
        resolve({
          preset: pickQualityFromFrameTimes(samples),
          medianFrameMs,
          measuredFps,
          sampleCount: clean.length,
        });
        return;
      }
      raf(tick);
    };
    raf(tick);
  });
}

export function runAutoQualityBenchmark(
  options: AutoBenchmarkOptions = {},
): Promise<'low' | 'medium'> {
  return runAutoQualityBenchmarkDetailed(options).then((r) => r.preset);
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export type SettingsListener = (settings: GameSettings) => void;

/**
 * Persistent settings store backed by localStorage inside try/catch with schema migration
 * and live subscriber notification.
 */
export class SettingsStore {
  private readonly storage: StorageLike | null;
  private current: GameSettings;
  private readonly listeners = new Set<SettingsListener>();

  constructor(storage?: StorageLike | null) {
    this.storage = storage !== undefined ? storage : defaultStorage();
    this.current = this.load();
  }

  private load(): GameSettings {
    if (!this.storage) return createDefaultSettings();
    try {
      const raw = this.storage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return createDefaultSettings();
      const parsed: unknown = JSON.parse(raw);
      return migrateSettings(parsed);
    } catch {
      return createDefaultSettings();
    }
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.current));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }

  get(): GameSettings {
    return cloneSettings(this.current);
  }

  getEffectivePreset(autoResolved: QualityPresetName = 'low'): QualityPresetName {
    return this.current.qualityPreset === 'auto' ? autoResolved : this.current.qualityPreset;
  }

  getActionMatcher(): KeyActionMatcher {
    return createKeyActionMatcher(this.current.keyBindings);
  }

  getConflicts(): Map<ActionId, ActionId[]> {
    return detectKeyConflicts(this.current.keyBindings);
  }

  update(patch: Partial<GameSettings>): GameSettings {
    const merged: Record<string, unknown> = {
      ...this.current,
      ...patch,
      volumes: patch.volumes ? { ...this.current.volumes, ...patch.volumes } : this.current.volumes,
      keyBindings: patch.keyBindings
        ? { ...this.current.keyBindings, ...patch.keyBindings }
        : this.current.keyBindings,
    };
    this.current = migrateSettings(merged);
    this.persist();
    this.emit();
    return this.get();
  }

  setVolume(bus: keyof GameSettings['volumes'], value: number): GameSettings {
    return this.update({
      volumes: { ...this.current.volumes, [bus]: value },
    });
  }

  setKeyBinding(action: ActionId, code: string): GameSettings {
    return this.update({
      keyBindings: { ...this.current.keyBindings, [action]: code },
    });
  }

  resetDefaults(): GameSettings {
    this.current = createDefaultSettings();
    this.persist();
    this.emit();
    return this.get();
  }

  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    listener(this.get());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.get();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }
}
