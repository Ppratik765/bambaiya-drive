import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
  formatClockTime,
  GENERATED_CREDIT_SOURCES,
  RADIO_LEGAL_NOTICE,
  shouldBypassTitleScreen,
  SOFTWARE_AND_MODEL_CREDITS,
  STATIC_ATTRIBUTION_BLOCK,
  STRINGS_EN,
  WorldClock,
  wrapHour24,
} from '../../src/game/index.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '..', '..', '..');

describe('WorldClock', () => {
  it('advances at 1 real min = 10 game min by default and wraps around 24:00', () => {
    const clock = new WorldClock({ initialHour: 23.9, clockScale: 10 });
    expect(clock.getFormatted()).toBe('23:54');

    // 60 real seconds at 10x -> +10 game minutes (+0.1667 h)
    clock.step(60);
    expect(clock.getHour()).toBeCloseTo((23.9 + 10 / 60) % 24, 5);
    expect(clock.getFormatted()).toBe('00:04');
  });

  it('respects pause state and formatting helper', () => {
    const clock = new WorldClock({ initialHour: 14.5, clockScale: 30, paused: true });
    clock.step(60);
    expect(clock.getHour()).toBeCloseTo(14.5, 5);
    expect(formatClockTime(0)).toBe('00:00');
    expect(formatClockTime(18.75)).toBe('18:45');
    expect(wrapHour24(-1)).toBeCloseTo(23, 5);
  });
});

describe('shouldBypassTitleScreen', () => {
  it('bypasses title screen for automated/direct URL flags only', () => {
    expect(shouldBypassTitleScreen('')).toBe(false);
    expect(shouldBypassTitleScreen('?debug=1')).toBe(false);
    expect(shouldBypassTitleScreen('?bench')).toBe(true);
    expect(shouldBypassTitleScreen('?bm=gateway')).toBe(true);
    expect(shouldBypassTitleScreen('?autodrive=gateway-smoke')).toBe(true);
    expect(shouldBypassTitleScreen('?autodrive=')).toBe(true);
    expect(shouldBypassTitleScreen('?radio-demo')).toBe(true);
    expect(shouldBypassTitleScreen('?bypassTitle=1')).toBe(true);
    expect(shouldBypassTitleScreen('?autostart=1')).toBe(true);
  });
});

describe('credits generation and brand hygiene', () => {
  it('matches data/SOURCES.yaml entry count and ids and includes all M7E credits', () => {
    const sourcesYaml = yaml.load(
      fs.readFileSync(path.join(REPO_ROOT, 'data', 'SOURCES.yaml'), 'utf8'),
    ) as { sources: { id: string }[] };
    expect(GENERATED_CREDIT_SOURCES.length).toBe(sourcesYaml.sources.length);
    expect(GENERATED_CREDIT_SOURCES.map((s) => s.id)).toEqual(sourcesYaml.sources.map((s) => s.id));
    expect(STATIC_ATTRIBUTION_BLOCK.length).toBeGreaterThanOrEqual(6);
    const staticJoined = STATIC_ATTRIBUTION_BLOCK.join(' ');
    expect(staticJoined).toContain('Overture Maps Foundation');
    expect(staticJoined).toContain('OpenStreetMap');
    expect(staticJoined).toContain('Google Open Buildings 2.5D Temporal');
    expect(staticJoined).toContain('Sentinel-2');
    expect(staticJoined).toContain('Canopy Height');

    const swIds = SOFTWARE_AND_MODEL_CREDITS.map((c) => c.id);
    expect(swIds).toContain('flyaroundbkk');
    expect(swIds).toContain('threejs');
    expect(swIds).toContain('earcut');
    expect(swIds).toContain('rapier3d');
    expect(swIds).toContain('poly-haven-cc0');
    const bkk = SOFTWARE_AND_MODEL_CREDITS.find((c) => c.id === 'flyaroundbkk')!;
    expect(bkk.licence).toBe('MIT');
    expect(bkk.version).toContain('d8bcd562d879fd5d26343ec099de0c035b338ce8');
    expect(RADIO_LEGAL_NOTICE.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps STRINGS_EN free of prohibited third-party branding', () => {
    const serialized = JSON.stringify(STRINGS_EN);
    const forbidden = new RegExp(`\\b${String.fromCharCode(103, 116, 97)}\\b`, 'i');
    expect(serialized).not.toMatch(forbidden);
    expect(serialized.toLowerCase()).not.toContain(String.fromCharCode(103, 116, 97));
    expect(STRINGS_EN.loading.tips.length).toBeGreaterThanOrEqual(10);
    expect(STRINGS_EN.loading.stages).toEqual([
      'Engine Init',
      'Compiling Shaders',
      'City Data',
      'Near-Ring Tiles',
      'Ready',
    ]);
  });
});
