import type { DriveTelemetry } from '../core/worldInterfaces.ts';

export interface SpeedHudHandle {
  update(telemetry: DriveTelemetry): void;
  dispose(): void;
}

function formatGear(gear: number): string {
  if (gear < 0) return 'R';
  if (gear === 0) return 'N';
  return String(gear);
}

/**
 * Minimal bottom-right driving & on-foot HUD positioned cleanly away from
 * `#debug-overlay` (top-left) and `#bambaiya-debug-panel` (top-right).
 */
export function createSpeedHud(container: HTMLElement): SpeedHudHandle {
  const root = document.createElement('div');
  root.id = 'bambaiya-speed-hud';
  root.style.cssText = [
    'position:absolute',
    'bottom:12px',
    'right:12px',
    'min-width:210px',
    'padding:8px 12px',
    'background:rgba(10, 15, 28, 0.82)',
    'color:#e2e8f0',
    'border:1px solid rgba(148, 163, 184, 0.35)',
    'border-radius:8px',
    'font-family:system-ui, -apple-system, sans-serif',
    'pointer-events:none',
    'z-index:15',
    'backdrop-filter:blur(5px)',
    'display:flex',
    'flex-direction:column',
    'gap:4px',
  ].join(';');

  const topRow = document.createElement('div');
  topRow.style.cssText =
    'display:flex;align-items:baseline;justify-content:space-between;gap:12px;';

  const speedEl = document.createElement('span');
  speedEl.style.cssText =
    'font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;color:#facc15;';
  speedEl.textContent = '0 km/h';

  const modeEl = document.createElement('span');
  modeEl.style.cssText =
    'font-size:11px;font-weight:600;letter-spacing:0.04em;color:#94a3b8;text-transform:uppercase;';
  modeEl.textContent = 'ON FOOT';

  topRow.append(speedEl, modeEl);

  const badgeEl = document.createElement('div');
  badgeEl.style.cssText = 'font-size:11px;color:#cbd5e1;min-height:14px;';
  badgeEl.textContent = '';

  const hintsEl = document.createElement('div');
  hintsEl.style.cssText =
    'font-size:10px;color:#94a3b8;border-top:1px solid rgba(148,163,184,0.2);padding-top:3px;';
  hintsEl.textContent = 'WASD Move | F Taxi';

  root.append(topRow, badgeEl, hintsEl);
  container.appendChild(root);

  let prevSpeedText = '0 km/h';
  let prevModeText = 'ON FOOT';
  let prevBadgeText = '';
  let prevHintsText = 'WASD Move | F Taxi';

  const update = (telemetry: DriveTelemetry): void => {
    const speedRounded = Math.round(telemetry.speedKph);
    const speedText = `${speedRounded} km/h`;
    if (speedText !== prevSpeedText) {
      speedEl.textContent = speedText;
      prevSpeedText = speedText;
    }

    const modeText =
      telemetry.mode === 'driving'
        ? `TAXI · G${formatGear(telemetry.gear)}`
        : telemetry.mode === 'fly'
          ? 'FLY CAM'
          : 'ON FOOT';
    if (modeText !== prevModeText) {
      modeEl.textContent = modeText;
      prevModeText = modeText;
    }

    let badgeText = '';
    if (telemetry.mode === 'driving') {
      const lights = telemetry.headlightsOn ? 'LIGHTS' : 'DIM';
      const brake = telemetry.handbrake ? ' · BRAKE' : '';
      badgeText = `CAM: ${telemetry.cameraMode.toUpperCase()} · ${lights}${brake}`;
    } else if (telemetry.nearestTaxiDistM !== null && telemetry.nearestTaxiDistM <= 5.0) {
      badgeText = `Press F to enter taxi (${telemetry.nearestTaxiDistM.toFixed(1)} m)`;
    } else if (telemetry.nearestTaxiDistM !== null) {
      badgeText = `Nearest taxi: ${telemetry.nearestTaxiDistM.toFixed(0)} m`;
    }
    if (badgeText !== prevBadgeText) {
      badgeEl.textContent = badgeText;
      prevBadgeText = badgeText;
    }

    const hintsText =
      telemetry.mode === 'driving'
        ? 'WASD Drive | Space Slide | E Horn | H Lights | B Flip | V/C Cam | F Exit'
        : 'WASD Walk | Shift Run | F Enter Taxi';
    if (hintsText !== prevHintsText) {
      hintsEl.textContent = hintsText;
      prevHintsText = hintsText;
    }
  };

  const dispose = (): void => {
    root.remove();
  };

  return { update, dispose };
}
