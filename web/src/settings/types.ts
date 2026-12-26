import type { QualityPresetName } from '../core/worldInterfaces.ts';

export type QualityPresetSetting = 'auto' | QualityPresetName;

export type ActionId =
  | 'throttle'
  | 'brake'
  | 'steerLeft'
  | 'steerRight'
  | 'handbrake'
  | 'horn'
  | 'headlights'
  | 'flip'
  | 'camera'
  | 'lookBehind'
  | 'enterExit'
  | 'map'
  | 'travel'
  | 'respawn'
  | 'pause'
  | 'radioWheel'
  | 'radioNext'
  | 'radioVolume';

export type KeyBindings = Record<ActionId, string>;

export interface AudioVolumesSetting {
  master: number;
  music: number;
  sfx: number;
  ambient: number;
}

export interface GameSettings {
  version: number;
  volumes: AudioVolumesSetting;
  qualityPreset: QualityPresetSetting;
  renderScale: number;
  vignette: boolean;
  mouseSensitivity: number;
  invertY: boolean;
  fov: number;
  units: 'kph';
  keyBindings: KeyBindings;
  reduceFlashes: boolean;
  reduceMotion: boolean;
  startTimeOfDay: number;
  clockScale: number;
  clockPaused: boolean;
  monsoonSchedule: boolean;
}

export const SETTINGS_SCHEMA_VERSION = 2;
export const SETTINGS_STORAGE_KEY = 'bambaiya.settings';
export const CONTROLS_CARD_DISMISSED_KEY = 'bambaiya.controlsCard.dismissed';

export const ACTION_IDS: readonly ActionId[] = [
  'throttle',
  'brake',
  'steerLeft',
  'steerRight',
  'handbrake',
  'horn',
  'headlights',
  'flip',
  'camera',
  'lookBehind',
  'enterExit',
  'map',
  'travel',
  'respawn',
  'pause',
  'radioWheel',
  'radioNext',
  'radioVolume',
];

export const ACTION_LABELS: Readonly<Record<ActionId, string>> = {
  throttle: 'Accelerate / Forward',
  brake: 'Brake / Reverse',
  steerLeft: 'Steer / Move Left',
  steerRight: 'Steer / Move Right',
  handbrake: 'Handbrake Slide',
  horn: 'Horn',
  headlights: 'Toggle Headlights',
  flip: 'Flip Vehicle Upright',
  camera: 'Cycle Camera',
  lookBehind: 'Look Behind',
  enterExit: 'Enter / Exit Vehicle',
  map: 'Toggle Full Map',
  travel: 'Travel to Waypoint',
  respawn: 'Respawn on Nearest Road',
  pause: 'Pause Menu',
  radioWheel: 'Hold Radio Wheel',
  radioNext: 'Next Radio Station',
  radioVolume: 'Cycle Radio Volume',
};

export const DEFAULT_KEY_BINDINGS: Readonly<KeyBindings> = {
  throttle: 'KeyW',
  brake: 'KeyS',
  steerLeft: 'KeyA',
  steerRight: 'KeyD',
  handbrake: 'Space',
  horn: 'KeyE',
  headlights: 'KeyH',
  flip: 'KeyB',
  camera: 'KeyV',
  lookBehind: 'KeyC',
  enterExit: 'KeyF',
  map: 'KeyM',
  travel: 'KeyT',
  respawn: 'KeyR',
  pause: 'Escape',
  radioWheel: 'KeyQ',
  radioNext: 'KeyN',
  radioVolume: 'Tab',
};

export function createDefaultSettings(): GameSettings {
  return {
    version: SETTINGS_SCHEMA_VERSION,
    volumes: {
      master: 0.85,
      music: 0.6,
      sfx: 0.75,
      ambient: 0.55,
    },
    qualityPreset: 'auto',
    renderScale: 1.0,
    vignette: true,
    mouseSensitivity: 1.0,
    invertY: false,
    fov: 62,
    units: 'kph',
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
    // Accessibility-safe default: photosensitivity protection ON by default
    reduceFlashes: true,
    reduceMotion: false,
    startTimeOfDay: 10.5,
    // 1 real minute = 10 game minutes
    clockScale: 10,
    clockPaused: false,
    monsoonSchedule: false,
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
