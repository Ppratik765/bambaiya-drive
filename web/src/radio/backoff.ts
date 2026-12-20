import { VOLUME_GAINS, VOLUME_LEVELS, type VolumeLevel } from './types.ts';

/**
 * Compute capped exponential backoff delay in milliseconds for stream reconnects.
 */
export function computeBackoffMs(attempt: number, baseMs = 800, maxMs = 15000): number {
  const safeAttempt = Math.max(0, Math.floor(Number.isFinite(attempt) ? attempt : 0));
  const raw = baseMs * 2 ** safeAttempt;
  return Math.min(maxMs, Math.max(baseMs, Math.round(raw)));
}

/**
 * Cycle volume level: off -> low -> medium -> high -> off.
 */
export function nextVolumeLevel(current: VolumeLevel): VolumeLevel {
  const idx = VOLUME_LEVELS.indexOf(current);
  const nextIdx = idx < 0 ? 2 : (idx + 1) % VOLUME_LEVELS.length;
  return VOLUME_LEVELS[nextIdx] ?? 'medium';
}

export function volumeLevelToGain(level: VolumeLevel): number {
  return VOLUME_GAINS[level] ?? 0.55;
}

/**
 * Map pointer offset (dx, dy from wheel center, screen coords where +y is down)
 * to a station disc index. Slot 0 starts at 12 o'clock (-PI/2) and proceeds clockwise.
 */
export function pickWheelIndexFromAngle(
  dx: number,
  dy: number,
  stationCount: number,
  deadzonePx = 36,
): number | null {
  if (stationCount <= 0) return null;
  const dist = Math.hypot(dx, dy);
  if (!Number.isFinite(dist) || dist < deadzonePx) return null;

  // Angle clockwise from 12 o'clock (0 .. 2*PI)
  const raw = Math.atan2(dy, dx) + Math.PI / 2;
  const normalized = ((raw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const sector = (Math.PI * 2) / stationCount;
  return Math.floor((normalized + sector * 0.5) / sector) % stationCount;
}

/**
 * Compute screen-space (x, y) position of station disc `index` around a circle,
 * starting at 12 o'clock and moving clockwise.
 */
export function stationDiscPosition(
  index: number,
  stationCount: number,
  radiusPx: number,
): { readonly x: number; readonly y: number; readonly angleRad: number } {
  if (stationCount <= 0) {
    return { x: 0, y: 0, angleRad: 0 };
  }
  const angleRad = (index / stationCount) * Math.PI * 2 - Math.PI / 2;
  return {
    x: Math.cos(angleRad) * radiusPx,
    y: Math.sin(angleRad) * radiusPx,
    angleRad,
  };
}

/**
 * Short 2-3 character typographic monogram for neutral station discs (`use_logos = false`).
 */
export function stationMonogram(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'FM';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  const a = words[0]![0] ?? '';
  const b = words[1]![0] ?? '';
  return (a + b).toUpperCase();
}
