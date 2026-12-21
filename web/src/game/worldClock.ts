export interface WorldClockOptions {
  readonly initialHour?: number;
  /** Game minutes elapsed per real minute (default: 10 = 1 real min -> 10 game min). */
  readonly clockScale?: number;
  readonly paused?: boolean;
}

/**
 * Normalize an arbitrary hour number into [0, 24).
 */
export function wrapHour24(hour: number): number {
  if (!Number.isFinite(hour)) return 10.5;
  return ((hour % 24) + 24) % 24;
}

/**
 * Format a fractional hour [0, 24) as 24-hour "HH:MM".
 */
export function formatClockTime(hour: number): string {
  const wrapped = wrapHour24(hour);
  const totalMinutes = Math.floor(wrapped * 60 + 1e-6) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Advancing world clock driving the sky / lighting time-of-day uniform.
 */
export class WorldClock {
  private hour: number;
  private clockScale: number;
  private paused: boolean;

  constructor(options: WorldClockOptions = {}) {
    this.hour = wrapHour24(options.initialHour ?? 10.5);
    this.clockScale = Number.isFinite(options.clockScale) ? Math.max(0, options.clockScale!) : 10;
    this.paused = options.paused ?? false;
  }

  getHour(): number {
    return this.hour;
  }

  setHour(hour: number): void {
    this.hour = wrapHour24(hour);
  }

  getClockScale(): number {
    return this.clockScale;
  }

  setClockScale(scale: number): void {
    this.clockScale = Number.isFinite(scale) ? Math.max(0, Math.min(120, scale)) : 10;
  }

  isPaused(): boolean {
    return this.paused;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  /**
   * Advance clock by real elapsed seconds.
   * Since clockScale = game minutes per real minute = game seconds per real second:
   * deltaHours = (dtSec * clockScale) / 3600.
   */
  step(dtSec: number): number {
    if (this.paused || this.clockScale <= 0 || !Number.isFinite(dtSec) || dtSec <= 0) {
      return this.hour;
    }
    const clampedDt = Math.min(dtSec, 60);
    this.hour = wrapHour24(this.hour + (clampedDt * this.clockScale) / 3600);
    return this.hour;
  }

  getFormatted(): string {
    return formatClockTime(this.hour);
  }
}
