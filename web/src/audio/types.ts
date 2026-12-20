import type { AmbientMixParams } from '../core/worldInterfaces.ts';

export type AudioBusName = 'master' | 'music' | 'sfx' | 'ambient';
export type HornType = 'taxi' | 'bus' | 'scooter';

export interface AudioBusVolumes {
  readonly master: number;
  readonly music: number;
  readonly sfx: number;
  readonly ambient: number;
}

export interface EngineSynthParams {
  readonly baseFreqHz: number;
  readonly harmonicFreqHz: number;
  readonly oscGain: number;
  readonly noiseCutoffHz: number;
  readonly noiseGain: number;
  readonly masterEngineGain: number;
}

export interface HornProfile {
  readonly freqAHz: number;
  readonly freqBHz: number;
  readonly waveA: OscillatorType;
  readonly waveB: OscillatorType;
  readonly filterFreqHz: number;
  readonly gain: number;
}

export interface AmbientGains {
  readonly sea: number;
  readonly traffic: number;
  readonly rain: number;
}

export interface AudioEngineSnapshot {
  readonly unlocked: boolean;
  readonly interior: boolean;
  readonly volumes: AudioBusVolumes;
  readonly rpm: number;
  readonly load: number;
  readonly skidIntensity: number;
  readonly hornActive: boolean;
  readonly hornType: HornType;
  readonly ambientMix: Required<AmbientMixParams>;
  readonly thunderCount: number;
  readonly musicConnectedViaWebAudio: boolean;
}

export const DEFAULT_BUS_VOLUMES: AudioBusVolumes = {
  master: 0.85,
  music: 0.6,
  sfx: 0.75,
  ambient: 0.55,
};
