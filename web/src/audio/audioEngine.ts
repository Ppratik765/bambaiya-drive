import type { AmbientMixParams, VehicleAudioHook } from '../core/worldInterfaces.ts';
import {
  clampUnit,
  computeAmbientGains,
  createSeededNoise,
  EXTERIOR_CUTOFF_HZ,
  HORN_PROFILES,
  interiorMusicCutoffHz,
  interiorWorldCutoffHz,
  rpmToEngineParams,
} from './audioGraph.ts';
import {
  DEFAULT_BUS_VOLUMES,
  type AudioBusName,
  type AudioBusVolumes,
  type AudioEngineSnapshot,
  type HornType,
} from './types.ts';

type AudioContextCtor = new () => AudioContext;

export interface AudioEngineOptions {
  readonly contextFactory?: () => AudioContext | null;
  readonly initialVolumes?: Partial<AudioBusVolumes>;
}

function defaultContextFactory(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

/**
 * Procedural WebAudio engine implementing VehicleAudioHook with separate
 * master / music / sfx / ambient buses, interior low-pass filtering,
 * RPM/load engine synth, multi-vehicle two-tone horn, tire-skid noise,
 * Arabian Sea + traffic + rain ambient bed, and synthesized thunder one-shot.
 *
 * Requires zero downloaded audio asset files.
 */
export class AudioEngine implements VehicleAudioHook {
  private readonly contextFactory: () => AudioContext | null;
  private ctx: AudioContext | null = null;
  private initialized = false;
  private disposed = false;

  // Bus nodes
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private musicInteriorFilter: BiquadFilterNode | null = null;
  private worldInteriorFilter: BiquadFilterNode | null = null;

  // Reusable noise buffers
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  // Engine synth nodes
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineOscGain: GainNode | null = null;
  private engineNoiseFilter: BiquadFilterNode | null = null;
  private engineNoiseGain: GainNode | null = null;
  private engineMasterGain: GainNode | null = null;

  // Tire skid nodes
  private skidFilter: BiquadFilterNode | null = null;
  private skidGain: GainNode | null = null;

  // Horn nodes
  private hornOscA: OscillatorNode | null = null;
  private hornOscB: OscillatorNode | null = null;
  private hornFilter: BiquadFilterNode | null = null;
  private hornGain: GainNode | null = null;
  private hornOneShotTimer: ReturnType<typeof setTimeout> | null = null;

  // Ambient nodes
  private seaGain: GainNode | null = null;
  private trafficGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private seaLfo: OscillatorNode | null = null;
  private readonly loopSources: AudioBufferSourceNode[] = [];

  // Connected CORS-safe media elements (prevents duplicate createMediaElementSource)
  private readonly mediaSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
  private musicConnectedViaWebAudio = false;

  // Tracked state (works cleanly even before unlock or in headless Node tests)
  private volumes: { master: number; music: number; sfx: number; ambient: number };
  private interior = false;
  private currentRpm = 850;
  private currentLoad = 0;
  private currentSkid = 0;
  private hornActive = false;
  private hornType: HornType = 'taxi';
  private ambientMix: { seaLevel: number; trafficLevel: number; rainIntensity: number } = {
    seaLevel: 0.35,
    trafficLevel: 0.45,
    rainIntensity: 0,
  };
  private thunderCount = 0;

  constructor(options: AudioEngineOptions = {}) {
    this.contextFactory = options.contextFactory ?? defaultContextFactory;
    this.volumes = {
      master: clampUnit(options.initialVolumes?.master ?? DEFAULT_BUS_VOLUMES.master),
      music: clampUnit(options.initialVolumes?.music ?? DEFAULT_BUS_VOLUMES.music),
      sfx: clampUnit(options.initialVolumes?.sfx ?? DEFAULT_BUS_VOLUMES.sfx),
      ambient: clampUnit(options.initialVolumes?.ambient ?? DEFAULT_BUS_VOLUMES.ambient),
    };
  }

  /**
   * Create/resume AudioContext on first user gesture (autoplay-policy safe).
   */
  unlock(): boolean {
    if (this.disposed) return false;
    if (!this.ctx) {
      this.ctx = this.contextFactory();
      if (!this.ctx) return false;
    }
    if (!this.initialized) {
      this.buildGraph(this.ctx);
      this.initialized = true;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private buildGraph(ctx: AudioContext): void {
    const now = ctx.currentTime;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volumes.master, now);
    this.masterGain.connect(ctx.destination);

    this.musicInteriorFilter = ctx.createBiquadFilter();
    this.musicInteriorFilter.type = 'lowpass';
    this.musicInteriorFilter.frequency.setValueAtTime(interiorMusicCutoffHz(this.interior), now);
    this.musicInteriorFilter.Q.setValueAtTime(0.6, now);
    this.musicInteriorFilter.connect(this.masterGain);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.volumes.music, now);
    this.musicGain.connect(this.musicInteriorFilter);

    this.worldInteriorFilter = ctx.createBiquadFilter();
    this.worldInteriorFilter.type = 'lowpass';
    this.worldInteriorFilter.frequency.setValueAtTime(interiorWorldCutoffHz(this.interior), now);
    this.worldInteriorFilter.Q.setValueAtTime(0.7, now);
    this.worldInteriorFilter.connect(this.masterGain);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.volumes.sfx, now);
    this.sfxGain.connect(this.worldInteriorFilter);

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this.volumes.ambient, now);
    this.ambientGain.connect(this.worldInteriorFilter);

    this.createNoiseBuffers(ctx);
    this.buildEngineSynth(ctx);
    this.buildSkidSynth(ctx);
    this.buildAmbientBed(ctx);
    this.applyEngineParams();
    this.applyAmbientParams();
  }

  private createNoiseBuffers(ctx: AudioContext): void {
    const sampleRate = ctx.sampleRate || 44100;
    const len = sampleRate * 2;

    const whiteData = createSeededNoise(len, 0xba3b1a01, false);
    const whiteBuf = ctx.createBuffer(1, len, sampleRate);
    whiteBuf.getChannelData(0).set(whiteData);
    this.whiteNoiseBuffer = whiteBuf;

    const pinkData = createSeededNoise(len, 0xba3b1a02, true);
    const pinkBuf = ctx.createBuffer(1, len, sampleRate);
    pinkBuf.getChannelData(0).set(pinkData);
    this.pinkNoiseBuffer = pinkBuf;
  }

  private createLoopSource(ctx: AudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    this.loopSources.push(src);
    return src;
  }

  private buildEngineSynth(ctx: AudioContext): void {
    if (!this.sfxGain || !this.pinkNoiseBuffer) return;

    const now = ctx.currentTime;
    this.engineMasterGain = ctx.createGain();
    this.engineMasterGain.gain.setValueAtTime(0, now);
    this.engineMasterGain.connect(this.sfxGain);

    this.engineOscGain = ctx.createGain();
    this.engineOscGain.gain.setValueAtTime(0.05, now);

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.setValueAtTime(650, now);
    this.engineOscGain.connect(engineFilter);
    engineFilter.connect(this.engineMasterGain);

    this.engineOscA = ctx.createOscillator();
    this.engineOscA.type = 'sawtooth';
    this.engineOscA.frequency.setValueAtTime(42, now);
    this.engineOscA.connect(this.engineOscGain);
    this.engineOscA.start();

    this.engineOscB = ctx.createOscillator();
    this.engineOscB.type = 'triangle';
    this.engineOscB.frequency.setValueAtTime(84, now);
    this.engineOscB.connect(this.engineOscGain);
    this.engineOscB.start();

    const noiseSrc = this.createLoopSource(ctx, this.pinkNoiseBuffer);
    this.engineNoiseFilter = ctx.createBiquadFilter();
    this.engineNoiseFilter.type = 'bandpass';
    this.engineNoiseFilter.frequency.setValueAtTime(320, now);
    this.engineNoiseFilter.Q.setValueAtTime(1.1, now);

    this.engineNoiseGain = ctx.createGain();
    this.engineNoiseGain.gain.setValueAtTime(0.02, now);

    noiseSrc.connect(this.engineNoiseFilter);
    this.engineNoiseFilter.connect(this.engineNoiseGain);
    this.engineNoiseGain.connect(this.engineMasterGain);
  }

  private buildSkidSynth(ctx: AudioContext): void {
    if (!this.sfxGain || !this.whiteNoiseBuffer) return;

    const now = ctx.currentTime;
    const skidSrc = this.createLoopSource(ctx, this.whiteNoiseBuffer);

    this.skidFilter = ctx.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.setValueAtTime(1650, now);
    this.skidFilter.Q.setValueAtTime(4.2, now);

    this.skidGain = ctx.createGain();
    this.skidGain.gain.setValueAtTime(0, now);

    skidSrc.connect(this.skidFilter);
    this.skidFilter.connect(this.skidGain);
    this.skidGain.connect(this.sfxGain);
  }

  private buildAmbientBed(ctx: AudioContext): void {
    if (!this.ambientGain || !this.pinkNoiseBuffer || !this.whiteNoiseBuffer) return;
    const now = ctx.currentTime;

    // Arabian Sea gentle surf loop with slow wave LFO
    const seaSrc = this.createLoopSource(ctx, this.pinkNoiseBuffer);
    const seaFilter = ctx.createBiquadFilter();
    seaFilter.type = 'lowpass';
    seaFilter.frequency.setValueAtTime(420, now);

    const seaWaveMod = ctx.createGain();
    seaWaveMod.gain.setValueAtTime(190, now);
    this.seaLfo = ctx.createOscillator();
    this.seaLfo.type = 'sine';
    this.seaLfo.frequency.setValueAtTime(0.14, now);
    this.seaLfo.connect(seaWaveMod);
    seaWaveMod.connect(seaFilter.frequency);
    this.seaLfo.start();

    this.seaGain = ctx.createGain();
    this.seaGain.gain.setValueAtTime(0, now);
    seaSrc.connect(seaFilter);
    seaFilter.connect(this.seaGain);
    this.seaGain.connect(this.ambientGain);

    // Distant city traffic bed
    const trafficSrc = this.createLoopSource(ctx, this.pinkNoiseBuffer);
    const trafficFilter = ctx.createBiquadFilter();
    trafficFilter.type = 'bandpass';
    trafficFilter.frequency.setValueAtTime(240, now);
    trafficFilter.Q.setValueAtTime(0.6, now);

    this.trafficGain = ctx.createGain();
    this.trafficGain.gain.setValueAtTime(0, now);
    trafficSrc.connect(trafficFilter);
    trafficFilter.connect(this.trafficGain);
    this.trafficGain.connect(this.ambientGain);

    // Monsoon rain loop (high-passed white noise)
    const rainSrc = this.createLoopSource(ctx, this.whiteNoiseBuffer);
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(2100, now);
    rainFilter.Q.setValueAtTime(0.45, now);

    this.rainGain = ctx.createGain();
    this.rainGain.gain.setValueAtTime(0, now);
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambientGain);
  }

  /**
   * Connect a CORS-enabled <audio> element into the WebAudio `music` bus
   * so interior cabin low-pass filtering applies. NEVER call for `cors: false`.
   */
  connectMediaElement(element: HTMLMediaElement): MediaElementAudioSourceNode | null {
    if (!this.unlock() || !this.ctx || !this.musicGain) return null;
    try {
      const existing = this.mediaSources.get(element);
      if (existing) {
        this.musicConnectedViaWebAudio = true;
        return existing;
      }
      const source = this.ctx.createMediaElementSource(element);
      source.connect(this.musicGain);
      this.mediaSources.set(element, source);
      this.musicConnectedViaWebAudio = true;
      return source;
    } catch {
      return null;
    }
  }

  setBusVolume(bus: AudioBusName, volume: number): void {
    const clamped = clampUnit(volume);
    this.volumes[bus] = clamped;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const target =
      bus === 'master'
        ? this.masterGain
        : bus === 'music'
          ? this.musicGain
          : bus === 'sfx'
            ? this.sfxGain
            : this.ambientGain;
    target?.gain.setTargetAtTime(clamped, now, 0.04);
  }

  getBusVolume(bus: AudioBusName): number {
    return this.volumes[bus];
  }

  setEngine(rpm: number, load: number): void {
    this.currentRpm = Number.isFinite(rpm) ? Math.max(600, Math.min(7500, rpm)) : 800;
    this.currentLoad = clampUnit(load);
    this.applyEngineParams();
  }

  private applyEngineParams(): void {
    if (!this.ctx || !this.engineMasterGain) return;
    const p = rpmToEngineParams(this.currentRpm, this.currentLoad);
    const now = this.ctx.currentTime;
    this.engineOscA?.frequency.setTargetAtTime(p.baseFreqHz, now, 0.05);
    this.engineOscB?.frequency.setTargetAtTime(p.harmonicFreqHz, now, 0.05);
    this.engineOscGain?.gain.setTargetAtTime(p.oscGain, now, 0.05);
    this.engineNoiseFilter?.frequency.setTargetAtTime(p.noiseCutoffHz, now, 0.06);
    this.engineNoiseGain?.gain.setTargetAtTime(p.noiseGain, now, 0.06);
    this.engineMasterGain.gain.setTargetAtTime(p.masterEngineGain, now, 0.06);
  }

  setTireSkid(intensity: number): void {
    this.currentSkid = clampUnit(intensity);
    if (!this.ctx || !this.skidGain) return;
    const now = this.ctx.currentTime;
    this.skidGain.gain.setTargetAtTime(this.currentSkid * 0.14, now, 0.04);
    this.skidFilter?.frequency.setTargetAtTime(1400 + this.currentSkid * 700, now, 0.05);
  }

  setHorn(active: boolean, type: HornType = 'taxi'): void {
    this.hornType = type;
    if (active === this.hornActive) return;
    this.hornActive = active;

    if (active) {
      if (!this.unlock() || !this.ctx || !this.sfxGain) return;
      this.stopHornNodes();
      const profile = HORN_PROFILES[type];
      const now = this.ctx.currentTime;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(profile.gain, now + 0.025);
      gain.connect(this.sfxGain);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(profile.filterFreqHz, now);
      filter.connect(gain);

      const oscA = this.ctx.createOscillator();
      oscA.type = profile.waveA;
      oscA.frequency.setValueAtTime(profile.freqAHz, now);
      oscA.connect(filter);

      const oscB = this.ctx.createOscillator();
      oscB.type = profile.waveB;
      oscB.frequency.setValueAtTime(profile.freqBHz, now);
      oscB.connect(filter);

      oscA.start(now);
      oscB.start(now);
      this.hornOscA = oscA;
      this.hornOscB = oscB;
      this.hornFilter = filter;
      this.hornGain = gain;
    } else {
      this.stopHornNodes();
    }
  }

  horn(type: HornType = 'taxi'): void {
    if (this.hornOneShotTimer) {
      clearTimeout(this.hornOneShotTimer);
      this.hornOneShotTimer = null;
    }
    this.setHorn(true, type);
    this.hornOneShotTimer = setTimeout(() => {
      this.hornOneShotTimer = null;
      this.setHorn(false, type);
    }, 240);
  }

  private stopHornNodes(): void {
    try {
      this.hornOscA?.stop();
      this.hornOscB?.stop();
      this.hornOscA?.disconnect();
      this.hornOscB?.disconnect();
      this.hornFilter?.disconnect();
      this.hornGain?.disconnect();
    } catch {
      // Ignore already stopped nodes
    }
    this.hornOscA = null;
    this.hornOscB = null;
    this.hornFilter = null;
    this.hornGain = null;
  }

  setInterior(interior: boolean): void {
    if (this.interior === interior) return;
    this.interior = interior;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.worldInteriorFilter?.frequency.setTargetAtTime(interiorWorldCutoffHz(interior), now, 0.08);
    this.musicInteriorFilter?.frequency.setTargetAtTime(
      interiorMusicCutoffHz(interior) || EXTERIOR_CUTOFF_HZ,
      now,
      0.08,
    );
  }

  setAmbientMix(mix: AmbientMixParams): void {
    if (mix.seaLevel !== undefined) this.ambientMix.seaLevel = clampUnit(mix.seaLevel);
    if (mix.trafficLevel !== undefined) this.ambientMix.trafficLevel = clampUnit(mix.trafficLevel);
    if (mix.rainIntensity !== undefined) {
      this.ambientMix.rainIntensity = clampUnit(mix.rainIntensity);
    }
    this.applyAmbientParams();
  }

  private applyAmbientParams(): void {
    if (!this.ctx) return;
    const gains = computeAmbientGains(this.ambientMix);
    const now = this.ctx.currentTime;
    this.seaGain?.gain.setTargetAtTime(gains.sea, now, 0.15);
    this.trafficGain?.gain.setTargetAtTime(gains.traffic, now, 0.15);
    this.rainGain?.gain.setTargetAtTime(gains.rain, now, 0.15);
  }

  /**
   * Synthesize a one-shot monsoon thunder clap and low rolling rumble.
   */
  triggerThunder(intensity = 0.85): void {
    const clamped = clampUnit(intensity);
    this.thunderCount += 1;
    if (!this.ctx || !this.ambientGain || !this.pinkNoiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380 + clamped * 480, now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 2.6);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.45 * clamped, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.16 * clamped, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.9);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambientGain);
    src.start(now);
    src.stop(now + 3.0);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  getSnapshot(): AudioEngineSnapshot {
    return {
      unlocked: Boolean(this.ctx && this.ctx.state === 'running'),
      interior: this.interior,
      volumes: { ...this.volumes },
      rpm: this.currentRpm,
      load: this.currentLoad,
      skidIntensity: this.currentSkid,
      hornActive: this.hornActive,
      hornType: this.hornType,
      ambientMix: { ...this.ambientMix },
      thunderCount: this.thunderCount,
      musicConnectedViaWebAudio: this.musicConnectedViaWebAudio,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.hornOneShotTimer) {
      clearTimeout(this.hornOneShotTimer);
      this.hornOneShotTimer = null;
    }
    this.stopHornNodes();

    for (const src of this.loopSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    this.loopSources.length = 0;

    try {
      this.engineOscA?.stop();
      this.engineOscB?.stop();
      this.seaLfo?.stop();
      this.engineOscA?.disconnect();
      this.engineOscB?.disconnect();
      this.seaLfo?.disconnect();
      this.masterGain?.disconnect();
      this.musicGain?.disconnect();
      this.sfxGain?.disconnect();
      this.ambientGain?.disconnect();
      this.musicInteriorFilter?.disconnect();
      this.worldInteriorFilter?.disconnect();
    } catch {
      // Ignore
    }

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
