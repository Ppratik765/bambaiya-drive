import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it, vi } from 'vitest';
import type { StationsManifest } from '../../src/contracts/types.ts';
import {
  formatStationDialLabel,
  formatStationDiscLabel,
  isWebRadioStation,
} from '../../src/ui/radio/index.ts';
import {
  computeBackoffMs,
  getPlayableStations,
  nextVolumeLevel,
  parseStationsManifest,
  pickWheelIndexFromAngle,
  RadioStreamManager,
  stationDiscPosition,
  stationMonogram,
  volumeLevelToGain,
  type HlsModuleLike,
  type MediaAudioLike,
  type StorageLike,
} from '../../src/radio/index.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '..', '..', '..');

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

function makeFakeAudioElement(playImpl?: () => Promise<void>) {
  const listeners = new Map<string, Set<EventListener>>();
  const el: MediaAudioLike & {
    playCalls: number;
    pauseCalls: number;
    emit: (type: string) => void;
  } = {
    src: '',
    crossOrigin: null,
    volume: 1,
    preload: 'none',
    playCalls: 0,
    pauseCalls: 0,
    play: vi.fn(() => {
      el.playCalls += 1;
      return playImpl ? playImpl() : Promise.resolve();
    }),
    pause: vi.fn(() => {
      el.pauseCalls += 1;
    }),
    load: vi.fn(),
    addEventListener: vi.fn((type: string, listener: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: EventListener) => {
      listeners.get(type)?.delete(listener);
    }),
    emit: (type: string) => {
      for (const fn of listeners.get(type) ?? []) {
        fn(new Event(type));
      }
    },
  };
  return el;
}

function sampleManifest(overrides: Partial<StationsManifest> = {}): StationsManifest {
  return {
    version: 1,
    updated_at: '2026-12-20T00:00:00Z',
    kill_switch: false,
    attribution_notice: 'Streams belong to their broadcasters.',
    stations: [
      {
        id: 'cors-mp3',
        name: 'Marine Beats',
        frequency_mhz: 98.3,
        tagline: 'CORS-enabled test MP3',
        logo_url: null,
        wordmark_color: '#f59e0b',
        streams: [
          {
            url: 'https://example.invalid/cors.mp3',
            codec: 'mp3',
            bitrate_kbps: 128,
            https: true,
            cors: true,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
      {
        id: 'nocors-mp3',
        name: 'Colaba Classic',
        frequency_mhz: 100.1,
        tagline: 'No-CORS test MP3',
        logo_url: null,
        wordmark_color: '#0284c7',
        streams: [
          {
            url: 'https://example.invalid/nocors.mp3',
            codec: 'mp3',
            bitrate_kbps: 128,
            https: true,
            cors: false,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
      {
        id: 'hls-station',
        name: 'AIR Test HLS',
        frequency_mhz: 102.8,
        tagline: 'HLS lazy load test',
        logo_url: null,
        wordmark_color: '#ea580c',
        streams: [
          {
            url: 'https://example.invalid/live.m3u8',
            codec: 'hls',
            bitrate_kbps: 64,
            https: true,
            cors: true,
          },
        ],
        now_playing: false,
        enabled: true,
        region: 'Mumbai',
      },
    ],
    ...overrides,
  };
}

describe('radio wheel angle & volume math', () => {
  it('maps pointer angles clockwise starting at 12 o’clock', () => {
    expect(pickWheelIndexFromAngle(0, 0, 4, 36)).toBeNull();
    expect(pickWheelIndexFromAngle(0, -100, 4, 36)).toBe(0); // north
    expect(pickWheelIndexFromAngle(100, 0, 4, 36)).toBe(1); // east
    expect(pickWheelIndexFromAngle(0, 100, 4, 36)).toBe(2); // south
    expect(pickWheelIndexFromAngle(-100, 0, 4, 36)).toBe(3); // west
    expect(pickWheelIndexFromAngle(100, 0, 0, 36)).toBeNull();
  });

  it('positions station discs uniformly around the circle', () => {
    const top = stationDiscPosition(0, 4, 100);
    expect(top.x).toBeCloseTo(0, 5);
    expect(top.y).toBeCloseTo(-100, 5);

    const right = stationDiscPosition(1, 4, 100);
    expect(right.x).toBeCloseTo(100, 5);
    expect(right.y).toBeCloseTo(0, 5);
  });

  it('cycles volume levels off -> low -> medium -> high -> off', () => {
    expect(nextVolumeLevel('off')).toBe('low');
    expect(nextVolumeLevel('low')).toBe('medium');
    expect(nextVolumeLevel('medium')).toBe('high');
    expect(nextVolumeLevel('high')).toBe('off');
    expect(volumeLevelToGain('off')).toBe(0);
    expect(volumeLevelToGain('high')).toBeGreaterThan(volumeLevelToGain('medium'));
    expect(volumeLevelToGain('medium')).toBeGreaterThan(volumeLevelToGain('low'));
  });

  it('computes capped exponential backoff delays', () => {
    expect(computeBackoffMs(0, 800, 15000)).toBe(800);
    expect(computeBackoffMs(1, 800, 15000)).toBe(1600);
    expect(computeBackoffMs(2, 800, 15000)).toBe(3200);
    expect(computeBackoffMs(10, 800, 15000)).toBe(15000);
  });

  it('creates clean typographic monograms for wordmark discs', () => {
    expect(stationMonogram('Radio Mirchi')).toBe('RM');
    expect(stationMonogram('AIR Vividh Bharati')).toBe('AV');
    expect(stationMonogram('Fever')).toBe('FE');
  });
});

describe('stations manifest parsing, schema validation & kill-switch', () => {
  it('validates web/public/stations.json strictly against frozen contracts/stations.schema.json', () => {
    const schemaPath = path.join(REPO_ROOT, 'contracts', 'stations.schema.json');
    const manifestPath = path.join(REPO_ROOT, 'web', 'public', 'stations.json');

    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8')) as Record<string, unknown>;
    const rawManifest: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    const ajv = new Ajv2020({ strict: true, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(schema);
    expect(validate(rawManifest), JSON.stringify(validate.errors, null, 2)).toBe(true);

    const parsed = parseStationsManifest(rawManifest);
    const playable = getPlayableStations(parsed);
    expect(playable.length).toBeGreaterThanOrEqual(8);
    for (const station of playable) {
      for (const stream of station.streams) {
        expect(stream.https).toBe(true);
        expect(stream.url.startsWith('https://')).toBe(true);
      }
    }

    // Honesty checks: Chennai relay never masquerades as Mumbai 91.1 FM; web-only stations have no fake FM freq.
    const chennai = playable.find((s) => s.id === 'radio-city-chennai-feed');
    expect(chennai).toBeDefined();
    expect(chennai!.name).toBe('Radio City Chennai (relay)');
    expect(chennai!.name).not.toContain('91.1');
    expect(isWebRadioStation(chennai!)).toBe(true);
    expect(formatStationDialLabel(chennai!)).toBe('WEB RADIO');
    expect(formatStationDiscLabel(chennai!)).toBe('WEB');

    const vividh = playable.find((s) => s.id === 'air-vividh-bharati-mumbai');
    expect(vividh).toBeDefined();
    expect(isWebRadioStation(vividh!)).toBe(false);
    expect(formatStationDialLabel(vividh!)).toBe('102.8 FM');
    expect(formatStationDiscLabel(vividh!)).toBe('102.8');

    for (const station of playable) {
      if (station.region.startsWith('Web')) {
        expect(station.frequency_mhz).toBeGreaterThan(0);
        expect(station.frequency_mhz).toBeLessThan(87.5);
        expect(formatStationDialLabel(station)).toBe('WEB RADIO');
      }
    }
  });

  it('rejects extra properties (additionalProperties: false)', () => {
    const bad = { ...sampleManifest(), validated_on: '2026-12-20' };
    expect(() => parseStationsManifest(bad)).toThrow(/unexpected property "validated_on"/);
  });

  it('returns no playable stations when kill_switch is true or station disabled', () => {
    const killed = sampleManifest({ kill_switch: true });
    expect(getPlayableStations(killed)).toEqual([]);

    const mixed = sampleManifest();
    mixed.stations[0]!.enabled = false;
    const playable = getPlayableStations(mixed);
    expect(playable.map((s) => s.id)).toEqual(['nocors-mp3', 'hls-station']);
  });
});

describe('RadioStreamManager', () => {
  it('routes cors:true through WebAudio and cors:false through plain <audio>.volume only', async () => {
    const createdElements: ReturnType<typeof makeFakeAudioElement>[] = [];
    const audioEngine = {
      unlock: vi.fn(() => true),
      connectMediaElement: vi.fn(() => ({}) as MediaElementAudioSourceNode),
      setBusVolume: vi.fn(),
    };
    const storage = makeMemoryStorage();

    const mgr = new RadioStreamManager({
      audioEngine,
      audioElementFactory: () => {
        const el = makeFakeAudioElement();
        createdElements.push(el);
        return el;
      },
      storage,
    });

    mgr.loadManifest(sampleManifest());
    // Autoplay-policy safe: nothing played before unlock()
    expect(createdElements.length).toBe(0);

    mgr.unlock();
    await Promise.resolve();
    expect(createdElements.length).toBe(1);
    expect(createdElements[0]!.crossOrigin).toBe('anonymous');
    expect(audioEngine.connectMediaElement).toHaveBeenCalledTimes(1);
    expect(mgr.getState().usingWebAudio).toBe(true);

    // Switch to cors:false station -> must detach WebAudio element and use plain volume
    mgr.selectStation(1);
    await Promise.resolve();
    expect(createdElements.length).toBe(2);
    expect(createdElements[1]!.crossOrigin).toBeNull();
    expect(audioEngine.connectMediaElement).toHaveBeenCalledTimes(1); // NOT called again!
    expect(mgr.getState().usingWebAudio).toBe(false);
    expect(createdElements[1]!.volume).toBeCloseTo(volumeLevelToGain('medium'), 5);

    mgr.dispose();
  });

  it('lazy-loads hls.js only when playing an HLS stream', async () => {
    const mockHlsInstance = {
      loadSource: vi.fn(),
      attachMedia: vi.fn(),
      on: vi.fn(),
      destroy: vi.fn(),
    };
    class MockHls {
      static isSupported = () => true;
      static Events = { ERROR: 'error', MANIFEST_PARSED: 'manifestParsed' };
      constructor() {
        return mockHlsInstance;
      }
    }
    const hlsLoader = vi.fn(() => Promise.resolve(MockHls as unknown as HlsModuleLike));

    const mgr = new RadioStreamManager({
      audioElementFactory: () => makeFakeAudioElement(),
      hlsLoader,
      storage: makeMemoryStorage(),
    });

    mgr.loadManifest(sampleManifest());
    mgr.unlock();
    await Promise.resolve();
    expect(hlsLoader).not.toHaveBeenCalled();

    mgr.selectStation(2); // HLS station
    await Promise.resolve();
    await Promise.resolve();
    expect(hlsLoader).toHaveBeenCalledTimes(1);
    expect(mockHlsInstance.loadSource).toHaveBeenCalledWith('https://example.invalid/live.m3u8');

    mgr.dispose();
    expect(mockHlsInstance.destroy).toHaveBeenCalledTimes(1);
  });

  it('reconnects with backoff and auto-skips to the next station after repeated failures', async () => {
    vi.useFakeTimers();
    try {
      const el = makeFakeAudioElement(() => Promise.reject(new Error('network down')));
      const mgr = new RadioStreamManager({
        audioElementFactory: () => el,
        storage: makeMemoryStorage(),
        maxRetriesPerStream: 1,
        backoffBaseMs: 100,
        backoffMaxMs: 500,
      });

      const manifest = sampleManifest();
      manifest.stations = manifest.stations.slice(0, 2);
      mgr.loadManifest(manifest);
      mgr.unlock();
      await vi.advanceTimersByTimeAsync(1);
      expect(mgr.getState().status).toBe('reconnecting');
      expect(mgr.getState().selectedStationIndex).toBe(0);

      // Retry #1 fails -> auto-skips to station 1
      await vi.advanceTimersByTimeAsync(120);
      expect(mgr.getState().selectedStationIndex).toBe(1);

      mgr.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it('persists last station and volume inside try/catch storage', () => {
    const storage = makeMemoryStorage();
    const mgr1 = new RadioStreamManager({
      audioElementFactory: () => makeFakeAudioElement(),
      storage,
    });
    mgr1.loadManifest(sampleManifest());
    mgr1.setVolumeLevel('high');
    mgr1.selectStation(1);
    mgr1.dispose();

    const mgr2 = new RadioStreamManager({
      audioElementFactory: () => makeFakeAudioElement(),
      storage,
    });
    mgr2.loadManifest(sampleManifest());
    expect(mgr2.getState().volumeLevel).toBe('high');
    expect(mgr2.getState().currentStation?.id).toBe('nocors-mp3');
    mgr2.dispose();
  });

  it('stops playback immediately when kill_switch is enabled', async () => {
    const el = makeFakeAudioElement();
    const mgr = new RadioStreamManager({
      audioElementFactory: () => el,
      storage: makeMemoryStorage(),
    });
    mgr.loadManifest(sampleManifest());
    mgr.unlock();
    await Promise.resolve();
    expect(mgr.getState().status).toBe('playing');

    mgr.loadManifest(sampleManifest({ kill_switch: true }));
    expect(mgr.getState().status).toBe('killed');
    expect(mgr.getState().stations).toEqual([]);
    expect(el.pauseCalls).toBeGreaterThan(0);

    mgr.dispose();
  });
});
