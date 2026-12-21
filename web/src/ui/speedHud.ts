import type { DriveTelemetry, NavigationHudState, WeatherKind } from '../core/worldInterfaces.ts';
import { STRINGS_EN } from '../game/strings.en.ts';
import { formatClockTime } from '../game/worldClock.ts';

export interface SpeedHudHandle {
  update(telemetry: DriveTelemetry): void;
  updateNavigation?(nav: NavigationHudState): void;
  updateClock?(hour: number): void;
  updateWeather?(kind: WeatherKind): void;
  setVisible?(visible: boolean): void;
  dispose(): void;
}

function formatDistance(distanceM: number | null): string {
  if (distanceM === null || !Number.isFinite(distanceM)) return '';
  if (distanceM >= 1000) return `${(distanceM / 1000).toFixed(1)} km`;
  return `${Math.round(distanceM)} m`;
}

function formatEta(etaSec: number | null): string {
  if (etaSec === null || !Number.isFinite(etaSec)) return '';
  const totalSec = Math.max(0, Math.round(etaSec));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min <= 0) return `${sec}s`;
  return `${min}m ${String(sec).padStart(2, '0')}s`;
}

/**
 * Cohesive bottom-right driving & on-foot HUD (speed km/h, gear-less TAXI,
 * street/neighbourhood, world clock, weather badge, waypoint distance/ETA,
 * next-turn arrow, and interaction prompts).
 */
export function createSpeedHud(container: HTMLElement): SpeedHudHandle {
  const root = document.createElement('div');
  root.id = 'bambaiya-speed-hud';
  root.style.cssText = [
    'position:absolute',
    'bottom:14px',
    'right:14px',
    'min-width:238px',
    'max-width:300px',
    'padding:10px 14px',
    'background:rgba(12, 16, 24, 0.88)',
    'color:#f8fafc',
    'border:1px solid rgba(251, 191, 36, 0.38)',
    'border-radius:12px',
    'font-family:"Segoe UI", system-ui, -apple-system, sans-serif',
    'pointer-events:none',
    'z-index:15',
    'backdrop-filter:blur(8px)',
    'display:flex',
    'flex-direction:column',
    'gap:4px',
    'box-shadow:0 10px 28px rgba(0, 0, 0, 0.42)',
  ].join(';');

  const metaRow = document.createElement('div');
  metaRow.style.cssText =
    'order:-2;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#fbbf24;';

  const placeEl = document.createElement('span');
  placeEl.style.cssText =
    'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fde68a;';
  placeEl.textContent = 'South Mumbai';

  const clockWeatherEl = document.createElement('span');
  clockWeatherEl.style.cssText = 'white-space:nowrap;font-variant-numeric:tabular-nums;';
  clockWeatherEl.textContent = '10:30';

  metaRow.append(placeEl, clockWeatherEl);

  const topRow = document.createElement('div');
  topRow.style.cssText =
    'order:-1;display:flex;align-items:baseline;justify-content:space-between;gap:12px;';

  const speedEl = document.createElement('span');
  speedEl.style.cssText =
    'font-size:24px;font-weight:800;font-variant-numeric:tabular-nums;color:#fbbf24;line-height:1.1;';
  speedEl.textContent = '0 km/h';

  const modeEl = document.createElement('span');
  modeEl.style.cssText =
    'font-size:11px;font-weight:700;letter-spacing:0.08em;color:#cbd5e1;text-transform:uppercase;';
  modeEl.textContent = STRINGS_EN.hud.onFootLabel;

  topRow.append(speedEl, modeEl);

  const navEl = document.createElement('div');
  navEl.style.cssText =
    'order:0;font-size:11px;font-weight:600;color:#93c5fd;display:none;line-height:1.3;';

  const badgeEl = document.createElement('div');
  badgeEl.style.cssText = 'order:1;font-size:11px;color:#cbd5e1;min-height:14px;';
  badgeEl.textContent = '';

  const hintsEl = document.createElement('div');
  hintsEl.style.cssText =
    'order:2;font-size:10px;color:#94a3b8;border-top:1px solid rgba(148,163,184,0.2);padding-top:4px;';
  hintsEl.textContent = STRINGS_EN.hud.onFootHint;

  // Keep [topRow, badgeEl, hintsEl] in indices 0..2 for existing DOM assertions
  root.append(topRow, badgeEl, hintsEl, metaRow, navEl);
  container.appendChild(root);

  let prevSpeedText = '0 km/h';
  let prevModeText: string = STRINGS_EN.hud.onFootLabel;
  let prevBadgeText = '';
  let prevHintsText: string = STRINGS_EN.hud.onFootHint;
  let currentClockText = '10:30';
  let currentWeatherText = '';

  const renderClockWeather = (): void => {
    clockWeatherEl.textContent = currentWeatherText
      ? `${currentClockText} · ${currentWeatherText}`
      : currentClockText;
  };

  const update = (telemetry: DriveTelemetry): void => {
    const speedRounded = Math.round(telemetry.speedKph);
    const speedText = `${speedRounded} ${STRINGS_EN.hud.unitsKph}`;
    if (speedText !== prevSpeedText) {
      speedEl.textContent = speedText;
      prevSpeedText = speedText;
    }

    // Gear-less kaali-peeli TAXI readout
    const modeText =
      telemetry.mode === 'driving'
        ? STRINGS_EN.hud.taxiLabel
        : telemetry.mode === 'fly'
          ? STRINGS_EN.hud.flyLabel
          : STRINGS_EN.hud.onFootLabel;
    if (modeText !== prevModeText) {
      modeEl.textContent = modeText;
      prevModeText = modeText;
    }

    let badgeText = '';
    if (telemetry.mode === 'driving') {
      const lights = telemetry.headlightsOn ? STRINGS_EN.hud.lightsOn : STRINGS_EN.hud.lightsDim;
      const brake = telemetry.handbrake ? ` · ${STRINGS_EN.hud.handbrakeOn}` : '';
      badgeText = `CAM: ${telemetry.cameraMode.toUpperCase()} · ${lights}${brake}`;
    } else if (telemetry.nearestTaxiDistM !== null && telemetry.nearestTaxiDistM <= 5.0) {
      badgeText = STRINGS_EN.hud.enterPrompt(telemetry.nearestTaxiDistM);
    } else if (telemetry.nearestTaxiDistM !== null) {
      badgeText = STRINGS_EN.hud.nearestTaxi(telemetry.nearestTaxiDistM);
    }
    if (badgeText !== prevBadgeText) {
      badgeEl.textContent = badgeText;
      prevBadgeText = badgeText;
    }

    const hintsText =
      telemetry.mode === 'driving' ? STRINGS_EN.hud.drivingHint : STRINGS_EN.hud.onFootHint;
    if (hintsText !== prevHintsText) {
      hintsEl.textContent = hintsText;
      prevHintsText = hintsText;
    }
  };

  const updateNavigation = (nav: NavigationHudState): void => {
    const locationText = nav.roadName ? `${nav.roadName} · ${nav.placeName}` : nav.placeName;
    placeEl.textContent = locationText || 'South Mumbai';

    if (nav.hasWaypoint) {
      const parts: string[] = [];
      if (nav.nextTurn) {
        const turnStr = STRINGS_EN.hud.turnLabels[nav.nextTurn];
        const turnDist = formatDistance(nav.nextTurnDistM);
        parts.push(turnDist ? `${turnStr} (${turnDist})` : turnStr);
      }
      const dist = formatDistance(nav.distanceM);
      const eta = formatEta(nav.etaSec);
      const wpLabel = nav.waypointLabel ?? STRINGS_EN.hud.waypointLabel;
      const tail = [dist, eta ? `${STRINGS_EN.hud.etaPrefix} ${eta}` : '']
        .filter(Boolean)
        .join(' · ');
      parts.push(tail ? `${wpLabel}: ${tail}` : wpLabel);
      navEl.textContent = parts.join(' — ');
      navEl.style.display = 'block';
    } else {
      navEl.style.display = 'none';
      navEl.textContent = '';
    }
  };

  const updateClock = (hour: number): void => {
    const next = formatClockTime(hour);
    if (next !== currentClockText) {
      currentClockText = next;
      renderClockWeather();
    }
  };

  const updateWeather = (kind: WeatherKind): void => {
    const next = STRINGS_EN.hud.weatherLabels[kind];
    if (next !== currentWeatherText) {
      currentWeatherText = next;
      renderClockWeather();
    }
  };

  const setVisible = (visible: boolean): void => {
    root.style.display = visible ? 'flex' : 'none';
  };

  const dispose = (): void => {
    root.remove();
  };

  return { update, updateNavigation, updateClock, updateWeather, setVisible, dispose };
}
