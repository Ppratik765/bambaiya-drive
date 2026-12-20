import type { RadioStation, RadioStream, StationsManifest } from '../contracts/types.ts';
import type { AudioEngine } from '../audio/audioEngine.ts';
import { computeBackoffMs, nextVolumeLevel, volumeLevelToGain } from './backoff.ts';
import { getPlayableStations } from './stations.ts';
import {
  VOLUME_LEVELS,
  type RadioPlaybackStatus,
  type RadioState,
  type StorageLike,
  type VolumeLevel,
} from './types.ts';

const STORAGE_STATION_KEY = 'bambaiya.radio.stationId';
const STORAGE_VOLUME_KEY = 'bambaiya.radio.volumeLevel';

export interface MediaAudioLike {
  src: string;
  crossOrigin: string | null;
  volume: number;
  preload: string;
  play(): Promise<void>;
  pause(): void;
  load(): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

export interface HlsPlayerLike {
  loadSource(url: string): void;
  attachMedia(media: HTMLMediaElement): void;
  on(event: string, listener: (...args: unknown[]) => void): void;
  destroy(): void;
}

export interface HlsModuleLike {
  isSupported(): boolean;
  Events: {
    ERROR: string;
    MANIFEST_PARSED: string;
  };
  new (config?: Record<string, unknown>): HlsPlayerLike;
}

export interface RadioStreamManagerOptions {
  readonly audioEngine?: Pick<
    AudioEngine,
    'connectMediaElement' | 'setBusVolume' | 'unlock'
  > | null;
  readonly audioElementFactory?: () => MediaAudioLike | null;
  readonly hlsLoader?: () => Promise<HlsModuleLike>;
  readonly storage?: StorageLike | null;
  readonly allowHttp?: boolean;
  readonly maxRetriesPerStream?: number;
  readonly backoffBaseMs?: number;
  readonly backoffMaxMs?: number;
  readonly onVolumeChange?: (level: VolumeLevel, gain: number) => void;
}

type StateListener = (state: RadioState) => void;

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function defaultAudioElementFactory(): MediaAudioLike | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('audio');
  el.preload = 'none';
  return el;
}

async function defaultHlsLoader(): Promise<HlsModuleLike> {
  // MUST stay a dynamic import so hls.js remains in a lazy chunk, never main bundle.
  const mod = await import('hls.js');
  return mod.default;
}

/**
 * Manages live radio playback across HLS (lazy-loaded hls.js) and direct AAC/MP3 streams.
 *
 * Key guarantees:
 * - Autoplay-policy safe: never plays before unlock() from a user gesture.
 * - CORS safety rule:
 *   - stream.cors === true  -> routes <audio> through WebAudio music bus (enables interior filter)
 *   - stream.cors === false -> uses plain <audio>.volume only (NEVER WebAudio, prevents silence)
 * - Exponential backoff reconnect + stream fallback + auto-skip on repeated failure.
 * - Persists last station and volume level in localStorage inside try/catch.
 */
export class RadioStreamManager {
  private readonly audioEngine: Pick<
    AudioEngine,
    'connectMediaElement' | 'setBusVolume' | 'unlock'
  > | null;
  private readonly audioElementFactory: () => MediaAudioLike | null;
  private readonly hlsLoader: () => Promise<HlsModuleLike>;
  private readonly storage: StorageLike | null;
  private readonly allowHttp: boolean;
  private readonly maxRetriesPerStream: number;
  private readonly backoffBaseMs: number;
  private readonly backoffMaxMs: number;
  private readonly onVolumeChange: ((level: VolumeLevel, gain: number) => void) | null;

  private audioEl: MediaAudioLike | null = null;
  private audioElHasCorsWebAudio = false;
  private hlsInstance: HlsPlayerLike | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<StateListener>();

  private stations: RadioStation[] = [];
  private killSwitch = false;
  private attributionNotice =
    'Audio streams belong to their respective broadcasters and rights holders.';
  private selectedStationIndex = -1;
  private currentStreamIndex = 0;
  private retryAttempt = 0;
  private consecutiveStationFailures = 0;
  private playbackGeneration = 0;

  private status: RadioPlaybackStatus = 'idle';
  private powerOn = true;
  private unlocked = false;
  private usingWebAudio = false;
  private errorMessage: string | null = null;
  private volumeLevel: VolumeLevel = 'medium';
  private disposed = false;

  private readonly onElPlaying = (): void => {
    this.retryAttempt = 0;
    this.consecutiveStationFailures = 0;
    this.errorMessage = null;
    this.status = 'playing';
    this.emit();
  };

  private readonly onElWaiting = (): void => {
    if (this.powerOn && !this.killSwitch) {
      this.status = 'buffering';
      this.emit();
    }
  };

  private readonly onElError = (): void => {
    this.handleStreamFailure('Stream playback error');
  };

  constructor(options: RadioStreamManagerOptions = {}) {
    this.audioEngine = options.audioEngine ?? null;
    this.audioElementFactory = options.audioElementFactory ?? defaultAudioElementFactory;
    this.hlsLoader = options.hlsLoader ?? defaultHlsLoader;
    this.storage = options.storage !== undefined ? options.storage : defaultStorage();
    this.allowHttp = options.allowHttp ?? false;
    this.maxRetriesPerStream = options.maxRetriesPerStream ?? 2;
    this.backoffBaseMs = options.backoffBaseMs ?? 800;
    this.backoffMaxMs = options.backoffMaxMs ?? 15000;
    this.onVolumeChange = options.onVolumeChange ?? null;

    this.restoreVolume();
  }

  private restoreVolume(): void {
    if (!this.storage) return;
    try {
      const saved = this.storage.getItem(STORAGE_VOLUME_KEY);
      if (saved && (VOLUME_LEVELS as readonly string[]).includes(saved)) {
        this.volumeLevel = saved as VolumeLevel;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  private persistVolume(level: VolumeLevel): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_VOLUME_KEY, level);
    } catch {
      // Ignore storage quota/privacy errors
    }
  }

  private restoreStationId(): string | null {
    if (!this.storage) return null;
    try {
      return this.storage.getItem(STORAGE_STATION_KEY);
    } catch {
      return null;
    }
  }

  private persistStationId(id: string): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_STATION_KEY, id);
    } catch {
      // Ignore storage errors
    }
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getState();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  getState(): RadioState {
    const currentStation =
      this.selectedStationIndex >= 0 ? (this.stations[this.selectedStationIndex] ?? null) : null;
    const currentStream = currentStation?.streams[this.currentStreamIndex] ?? null;
    return {
      status: this.status,
      powerOn: this.powerOn,
      unlocked: this.unlocked,
      killSwitch: this.killSwitch,
      attributionNotice: this.attributionNotice,
      stations: this.stations,
      selectedStationIndex: this.selectedStationIndex,
      currentStation,
      currentStream,
      volumeLevel: this.volumeLevel,
      volumeGain: volumeLevelToGain(this.volumeLevel),
      retryAttempt: this.retryAttempt,
      usingWebAudio: this.usingWebAudio,
      errorMessage: this.errorMessage,
    };
  }

  loadManifest(manifest: StationsManifest): void {
    this.attributionNotice = manifest.attribution_notice;
    this.killSwitch = manifest.kill_switch;
    this.stations = getPlayableStations(manifest, { allowHttp: this.allowHttp });

    if (this.killSwitch) {
      this.stopPlayback();
      this.selectedStationIndex = -1;
      this.status = 'killed';
      this.errorMessage = 'Radio streams are temporarily disabled by the station kill-switch.';
      this.emit();
      return;
    }

    if (this.stations.length === 0) {
      this.stopPlayback();
      this.selectedStationIndex = -1;
      this.status = 'offline';
      this.errorMessage = 'No playable HTTPS radio stations available.';
      this.emit();
      return;
    }

    const savedId = this.restoreStationId();
    const savedIdx = savedId ? this.stations.findIndex((s) => s.id === savedId) : -1;
    this.selectedStationIndex = savedIdx >= 0 ? savedIdx : 0;
    this.currentStreamIndex = 0;
    this.status = 'idle';
    this.errorMessage = null;
    this.applyVolumeRouting();
    this.emit();

    if (this.unlocked && this.powerOn && this.volumeLevel !== 'off') {
      void this.startCurrentStream();
    }
  }

  unlock(): void {
    if (this.disposed) return;
    if (this.unlocked) return;
    this.unlocked = true;
    this.audioEngine?.unlock();
    this.applyVolumeRouting();
    this.emit();
    if (
      !this.killSwitch &&
      this.powerOn &&
      this.volumeLevel !== 'off' &&
      this.selectedStationIndex >= 0
    ) {
      void this.startCurrentStream();
    }
  }

  selectStation(index: number, autoPowerOn = true): void {
    if (this.disposed || this.stations.length === 0 || this.killSwitch) return;
    const normalized =
      ((index % this.stations.length) + this.stations.length) % this.stations.length;
    this.selectedStationIndex = normalized;
    this.currentStreamIndex = 0;
    this.retryAttempt = 0;
    this.consecutiveStationFailures = 0;
    this.errorMessage = null;

    const st = this.stations[normalized];
    if (st) this.persistStationId(st.id);

    if (autoPowerOn) {
      this.powerOn = true;
    }

    if (!this.powerOn || this.volumeLevel === 'off') {
      this.stopPlayback();
      this.status = 'idle';
      this.emit();
      return;
    }

    if (this.unlocked) {
      void this.startCurrentStream();
    } else {
      this.status = 'idle';
      this.emit();
    }
  }

  nextStation(): void {
    if (this.stations.length === 0 || this.killSwitch) return;
    const nextIdx = (this.selectedStationIndex + 1) % this.stations.length;
    this.selectStation(nextIdx, true);
  }

  togglePower(): void {
    this.setPower(!this.powerOn);
  }

  setPower(on: boolean): void {
    if (this.disposed) return;
    this.powerOn = on;
    if (!on) {
      this.stopPlayback();
      this.status = this.killSwitch ? 'killed' : 'idle';
      this.emit();
      return;
    }
    if (this.killSwitch) {
      this.status = 'killed';
      this.emit();
      return;
    }
    if (this.unlocked && this.volumeLevel !== 'off' && this.selectedStationIndex >= 0) {
      void this.startCurrentStream();
    } else {
      this.status = 'idle';
      this.emit();
    }
  }

  setVolumeLevel(level: VolumeLevel): void {
    this.volumeLevel = level;
    this.persistVolume(level);
    const gain = volumeLevelToGain(level);
    this.onVolumeChange?.(level, gain);
    this.applyVolumeRouting();

    if (level === 'off') {
      this.stopPlayback();
      this.status = this.killSwitch ? 'killed' : 'idle';
    } else if (
      this.unlocked &&
      this.powerOn &&
      !this.killSwitch &&
      this.selectedStationIndex >= 0 &&
      (this.status === 'idle' || this.status === 'error')
    ) {
      void this.startCurrentStream();
    }
    this.emit();
  }

  cycleVolume(): VolumeLevel {
    const next = nextVolumeLevel(this.volumeLevel);
    this.setVolumeLevel(next);
    return next;
  }

  private ensureAudioElement(cors: boolean): MediaAudioLike | null {
    // If we already bound a CORS element to WebAudio, a non-CORS stream MUST NOT
    // reuse that MediaElementAudioSourceNode (it would output silence!).
    if (this.audioEl && this.audioElHasCorsWebAudio && !cors) {
      this.detachAudioElement();
    }

    if (!this.audioEl) {
      const el = this.audioElementFactory();
      if (!el) return null;
      el.addEventListener('playing', this.onElPlaying);
      el.addEventListener('waiting', this.onElWaiting);
      el.addEventListener('error', this.onElError);
      this.audioEl = el;
      this.audioElHasCorsWebAudio = false;
    }

    if (cors) {
      this.audioEl.crossOrigin = 'anonymous';
      if (this.audioEngine && !this.audioElHasCorsWebAudio) {
        const node = this.audioEngine.connectMediaElement(this.audioEl as HTMLMediaElement);
        this.audioElHasCorsWebAudio = Boolean(node);
      }
    } else {
      // Strictly plain <audio>.volume routing for non-CORS streams
      this.audioEl.crossOrigin = null;
      this.usingWebAudio = false;
    }

    this.usingWebAudio = cors && this.audioElHasCorsWebAudio;
    this.applyVolumeRouting();
    return this.audioEl;
  }

  private applyVolumeRouting(): void {
    const gain = this.powerOn ? volumeLevelToGain(this.volumeLevel) : 0;
    if (this.usingWebAudio && this.audioEngine) {
      // WebAudio music bus owns gain; keep element full scale
      this.audioEngine.setBusVolume('music', gain);
      if (this.audioEl) this.audioEl.volume = 1;
    } else if (this.audioEl) {
      this.audioEl.volume = gain;
    }
  }

  private destroyHls(): void {
    if (this.hlsInstance) {
      try {
        this.hlsInstance.destroy();
      } catch {
        // Ignore teardown errors
      }
      this.hlsInstance = null;
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private stopPlayback(): void {
    this.playbackGeneration += 1;
    this.clearReconnectTimer();
    this.destroyHls();
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = '';
        this.audioEl.load();
      } catch {
        // Ignore in stubbed/headless environments
      }
    }
  }

  private detachAudioElement(): void {
    this.destroyHls();
    if (!this.audioEl) return;
    try {
      this.audioEl.pause();
      this.audioEl.removeEventListener('playing', this.onElPlaying);
      this.audioEl.removeEventListener('waiting', this.onElWaiting);
      this.audioEl.removeEventListener('error', this.onElError);
      this.audioEl.src = '';
      this.audioEl.load();
    } catch {
      // Ignore
    }
    this.audioEl = null;
    this.audioElHasCorsWebAudio = false;
    this.usingWebAudio = false;
  }

  private async startCurrentStream(): Promise<void> {
    if (this.disposed || this.killSwitch || !this.powerOn || !this.unlocked) return;
    const station = this.stations[this.selectedStationIndex];
    const stream = station?.streams[this.currentStreamIndex];
    if (!station || !stream) return;

    this.clearReconnectTimer();
    this.destroyHls();
    const gen = ++this.playbackGeneration;

    this.status = this.retryAttempt > 0 ? 'reconnecting' : 'buffering';
    this.errorMessage = null;
    this.emit();

    const el = this.ensureAudioElement(stream.cors);
    if (!el) {
      this.status = 'error';
      this.errorMessage = 'Audio playback is unavailable in this environment.';
      this.emit();
      return;
    }

    if (stream.codec === 'hls') {
      await this.playHlsStream(el, stream, gen);
    } else {
      await this.playDirectStream(el, stream, gen);
    }
  }

  private async playDirectStream(
    el: MediaAudioLike,
    stream: RadioStream,
    gen: number,
  ): Promise<void> {
    el.src = stream.url;
    try {
      await el.play();
      if (gen !== this.playbackGeneration || this.disposed) return;
      this.retryAttempt = 0;
      this.consecutiveStationFailures = 0;
      this.status = 'playing';
      this.emit();
    } catch (err) {
      if (gen !== this.playbackGeneration || this.disposed) return;
      const msg = err instanceof Error ? err.message : 'Unable to start audio stream';
      this.handleStreamFailure(msg);
    }
  }

  private async playHlsStream(el: MediaAudioLike, stream: RadioStream, gen: number): Promise<void> {
    try {
      const HlsCtor = await this.hlsLoader();
      if (gen !== this.playbackGeneration || this.disposed) return;

      if (HlsCtor.isSupported()) {
        const hls = new HlsCtor({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 30,
        });
        this.hlsInstance = hls;
        hls.on(HlsCtor.Events.ERROR, (...args: unknown[]) => {
          const data = args[1] as { fatal?: boolean } | undefined;
          if (data?.fatal && gen === this.playbackGeneration) {
            this.handleStreamFailure('HLS fatal stream error');
          }
        });
        hls.loadSource(stream.url);
        hls.attachMedia(el as HTMLMediaElement);
        await el.play();
        if (gen !== this.playbackGeneration || this.disposed) return;
        this.retryAttempt = 0;
        this.consecutiveStationFailures = 0;
        this.status = 'playing';
        this.emit();
        return;
      }

      // Native HLS fallback (e.g., Safari)
      await this.playDirectStream(el, stream, gen);
    } catch (err) {
      if (gen !== this.playbackGeneration || this.disposed) return;
      const msg = err instanceof Error ? err.message : 'HLS playback failed';
      this.handleStreamFailure(msg);
    }
  }

  private handleStreamFailure(reason: string): void {
    if (this.disposed || this.killSwitch || !this.powerOn || this.volumeLevel === 'off') return;
    const station = this.stations[this.selectedStationIndex];
    if (!station) return;

    this.errorMessage = reason;

    if (this.retryAttempt < this.maxRetriesPerStream) {
      const delayMs = computeBackoffMs(this.retryAttempt, this.backoffBaseMs, this.backoffMaxMs);
      this.retryAttempt += 1;
      this.status = 'reconnecting';
      this.emit();
      this.clearReconnectTimer();
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        void this.startCurrentStream();
      }, delayMs);
      return;
    }

    // Try alternate stream URL within same station
    if (this.currentStreamIndex + 1 < station.streams.length) {
      this.currentStreamIndex += 1;
      this.retryAttempt = 0;
      this.status = 'reconnecting';
      this.emit();
      void this.startCurrentStream();
      return;
    }

    // Auto-skip to next station after repeated failures
    this.consecutiveStationFailures += 1;
    if (this.consecutiveStationFailures >= this.stations.length) {
      this.stopPlayback();
      this.status = 'error';
      this.errorMessage = 'All radio stations failed to connect. Check your network.';
      this.emit();
      return;
    }

    const nextIdx = (this.selectedStationIndex + 1) % this.stations.length;
    this.selectedStationIndex = nextIdx;
    this.currentStreamIndex = 0;
    this.retryAttempt = 0;
    this.status = 'reconnecting';
    this.emit();
    const delayMs = computeBackoffMs(0, this.backoffBaseMs, this.backoffMaxMs);
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.startCurrentStream();
    }, delayMs);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopPlayback();
    this.detachAudioElement();
    this.listeners.clear();
  }
}
