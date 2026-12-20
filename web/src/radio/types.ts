import type { RadioStation, RadioStream, StationsManifest } from '../contracts/types.ts';

export type VolumeLevel = 'off' | 'low' | 'medium' | 'high';

export const VOLUME_LEVELS: readonly VolumeLevel[] = ['off', 'low', 'medium', 'high'];

export const VOLUME_LABELS: Record<VolumeLevel, string> = {
  off: 'OFF',
  low: 'LOW',
  medium: 'MEDIUM',
  high: 'HIGH',
};

export const VOLUME_GAINS: Record<VolumeLevel, number> = {
  off: 0,
  low: 0.25,
  medium: 0.55,
  high: 0.9,
};

export type RadioPlaybackStatus =
  'idle' | 'buffering' | 'playing' | 'reconnecting' | 'error' | 'killed' | 'offline';

export interface RadioWheelConfig {
  /** Neutral typographic wordmarks only by default (no downloaded broadcaster logos). */
  readonly use_logos: boolean;
}

export const DEFAULT_RADIO_WHEEL_CONFIG: RadioWheelConfig = {
  use_logos: false,
};

export interface RadioState {
  readonly status: RadioPlaybackStatus;
  readonly powerOn: boolean;
  readonly unlocked: boolean;
  readonly killSwitch: boolean;
  readonly attributionNotice: string;
  readonly stations: readonly RadioStation[];
  readonly selectedStationIndex: number;
  readonly currentStation: RadioStation | null;
  readonly currentStream: RadioStream | null;
  readonly volumeLevel: VolumeLevel;
  readonly volumeGain: number;
  readonly retryAttempt: number;
  readonly usingWebAudio: boolean;
  readonly errorMessage: string | null;
}

export interface RadioManifestLoader {
  load(url?: string): Promise<StationsManifest>;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
