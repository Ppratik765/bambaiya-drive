import {
  pickWheelIndexFromAngle,
  stationDiscPosition,
  stationMonogram,
} from '../../radio/backoff.ts';
import type { RadioStation } from '../../contracts/types.ts';
import type { RadioStreamManager } from '../../radio/streamManager.ts';
import {
  DEFAULT_RADIO_WHEEL_CONFIG,
  VOLUME_LABELS,
  type RadioState,
  type RadioWheelConfig,
} from '../../radio/types.ts';
import './radioWheel.css';

export interface RadioWheelOptions {
  readonly manager: RadioStreamManager;
  readonly container?: HTMLElement;
  readonly config?: Partial<RadioWheelConfig>;
  readonly enableKeyboard?: boolean;
}

/**
 * True when a station is web-only / internet relay rather than a real terrestrial FM band broadcast.
 * Avoids displaying fabricated FM frequencies on the dial or HUD toast.
 */
export function isWebRadioStation(
  station: Pick<RadioStation, 'region' | 'frequency_mhz'>,
): boolean {
  return station.region.startsWith('Web') || station.frequency_mhz < 87.5;
}

/**
 * Format a station's honest frequency or `"WEB RADIO"` badge for dial/HUD display.
 */
export function formatStationDialLabel(
  station: Pick<RadioStation, 'region' | 'frequency_mhz'>,
): string {
  return isWebRadioStation(station) ? 'WEB RADIO' : `${station.frequency_mhz.toFixed(1)} FM`;
}

/**
 * Format the compact badge shown inside a radio wheel disc (`WEB` or `102.8`).
 */
export function formatStationDiscLabel(
  station: Pick<RadioStation, 'region' | 'frequency_mhz'>,
): string {
  return isWebRadioStation(station) ? 'WEB' : station.frequency_mhz.toFixed(1);
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target.isContentEditable;
}

function statusLabel(state: RadioState): { readonly text: string; readonly cls: string } {
  if (state.killSwitch) return { text: 'DISABLED (KILL-SWITCH)', cls: 'is-error' };
  if (!state.powerOn) return { text: 'POWER OFF', cls: '' };
  if (state.volumeLevel === 'off') return { text: 'MUTED', cls: '' };
  if (state.status === 'playing') return { text: 'LIVE', cls: 'is-live' };
  if (state.status === 'buffering') return { text: 'BUFFERING…', cls: 'is-warn' };
  if (state.status === 'reconnecting') {
    return { text: `RECONNECTING (${state.retryAttempt})…`, cls: 'is-warn' };
  }
  if (state.status === 'error' || state.status === 'offline') {
    return { text: state.errorMessage ?? 'OFFLINE', cls: 'is-error' };
  }
  return { text: state.unlocked ? 'READY' : 'CLICK OR PRESS Q TO PLAY', cls: '' };
}

/**
 * Plain TypeScript + DOM radial radio wheel UI:
 * - Hold Q: open wheel over blurred backdrop
 * - Mouse angle: highlight station disc around the circle
 * - Release Q: confirm highlighted station and close wheel
 * - N: next station
 * - TAB: cycle volume (OFF / LOW / MEDIUM / HIGH)
 * - Neutral typographic wordmark discs by default (`use_logos = false`)
 */
export class RadioWheelController {
  private readonly manager: RadioStreamManager;
  private readonly config: RadioWheelConfig;
  private readonly enableKeyboard: boolean;
  private readonly container: HTMLElement;

  private readonly backdrop: HTMLDivElement;
  private readonly wheel: HTMLDivElement;
  private readonly discContainer: HTMLDivElement;
  private readonly centerName: HTMLDivElement;
  private readonly centerFreq: HTMLDivElement;
  private readonly centerTagline: HTMLDivElement;
  private readonly centerStatus: HTMLDivElement;
  private readonly volumeHintBtn: HTMLButtonElement;
  private readonly powerBtn: HTMLButtonElement;
  private readonly attributionEl: HTMLDivElement;

  private readonly toast: HTMLDivElement;
  private readonly toastMeta: HTMLDivElement;
  private readonly toastName: HTMLDivElement;
  private readonly toastSub: HTMLDivElement;

  private discButtons: HTMLButtonElement[] = [];
  private isOpen = false;
  private holdingQ = false;
  private hoveredIndex: number | null = null;
  private lastState: RadioState;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly unsubscribe: () => void;

  constructor(options: RadioWheelOptions) {
    this.manager = options.manager;
    this.config = { ...DEFAULT_RADIO_WHEEL_CONFIG, ...options.config };
    this.enableKeyboard = options.enableKeyboard ?? true;
    this.container = options.container ?? document.body;

    // Build backdrop + wheel DOM
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'bd-radio-backdrop';
    this.backdrop.setAttribute('role', 'dialog');
    this.backdrop.setAttribute('aria-modal', 'true');
    this.backdrop.setAttribute('aria-label', 'Mumbai FM Radio Wheel');
    this.backdrop.setAttribute('aria-hidden', 'true');
    this.backdrop.dataset.testid = 'radio-wheel-backdrop';

    this.wheel = document.createElement('div');
    this.wheel.className = 'bd-radio-wheel';
    this.wheel.dataset.testid = 'radio-wheel';

    const ring = document.createElement('div');
    ring.className = 'bd-radio-ring-accent';
    this.wheel.appendChild(ring);

    this.discContainer = document.createElement('div');
    this.wheel.appendChild(this.discContainer);

    const center = document.createElement('div');
    center.className = 'bd-radio-center';

    const kicker = document.createElement('div');
    kicker.className = 'bd-radio-center-kicker';
    kicker.textContent = 'BAMBAIYA FM';

    this.centerName = document.createElement('div');
    this.centerName.className = 'bd-radio-center-name';
    this.centerName.dataset.testid = 'radio-center-name';

    this.centerFreq = document.createElement('div');
    this.centerFreq.className = 'bd-radio-center-freq';
    this.centerFreq.dataset.testid = 'radio-center-freq';

    this.centerTagline = document.createElement('div');
    this.centerTagline.className = 'bd-radio-center-tagline';

    this.centerStatus = document.createElement('div');
    this.centerStatus.className = 'bd-radio-center-status';

    this.volumeHintBtn = document.createElement('button');
    this.volumeHintBtn.type = 'button';
    this.volumeHintBtn.className = 'bd-radio-volume-hint';
    this.volumeHintBtn.dataset.testid = 'radio-volume-hint';
    this.volumeHintBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.manager.unlock();
      this.manager.cycleVolume();
    });

    this.powerBtn = document.createElement('button');
    this.powerBtn.type = 'button';
    this.powerBtn.className = 'bd-radio-power-btn';
    this.powerBtn.dataset.testid = 'radio-power-btn';
    this.powerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.manager.unlock();
      this.manager.togglePower();
    });

    center.append(
      kicker,
      this.centerName,
      this.centerFreq,
      this.centerTagline,
      this.centerStatus,
      this.volumeHintBtn,
      this.powerBtn,
    );
    this.wheel.appendChild(center);

    this.attributionEl = document.createElement('div');
    this.attributionEl.className = 'bd-radio-attribution';

    this.backdrop.append(this.wheel, this.attributionEl);

    // Compact non-intrusive toast for station/volume changes when wheel is closed
    this.toast = document.createElement('div');
    this.toast.className = 'bd-radio-toast';
    this.toast.dataset.testid = 'radio-toast';
    this.toastMeta = document.createElement('div');
    this.toastMeta.className = 'bd-radio-toast-top';
    this.toastName = document.createElement('div');
    this.toastName.className = 'bd-radio-toast-name';
    this.toastSub = document.createElement('div');
    this.toastSub.className = 'bd-radio-toast-sub';
    this.toast.append(this.toastMeta, this.toastName, this.toastSub);

    this.container.append(this.backdrop, this.toast);

    this.wheel.addEventListener('pointermove', this.onPointerMove);
    this.backdrop.addEventListener('click', this.onBackdropClick);

    if (this.enableKeyboard) {
      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('keyup', this.onKeyUp);
      window.addEventListener('blur', this.onBlur);
    }

    this.lastState = this.manager.getState();
    this.unsubscribe = this.manager.subscribe((state) => {
      this.render(state);
    });
  }

  private readonly onBackdropClick = (event: MouseEvent): void => {
    if (event.target === this.backdrop) {
      this.close(false);
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.isOpen) return;
    const count = this.lastState.stations.length;
    if (count === 0) return;
    const rect = this.wheel.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const idx = pickWheelIndexFromAngle(dx, dy, count, 60);
    if (idx !== null && idx !== this.hoveredIndex) {
      this.hoveredIndex = idx;
      this.updateSelectionVisuals();
    }
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (isEditableElement(event.target)) return;

    if (event.code === 'KeyQ' && !event.repeat && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      this.manager.unlock();
      this.holdingQ = true;
      this.open();
      return;
    }

    if (event.code === 'KeyN' && !event.repeat && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      this.manager.unlock();
      this.manager.nextStation();
      this.showToast();
      return;
    }

    if (event.code === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      this.manager.unlock();
      this.manager.cycleVolume();
      this.showToast();
      return;
    }

    if (!this.isOpen) return;

    if (event.code === 'Escape') {
      event.preventDefault();
      this.close(false);
    } else if (event.code === 'ArrowRight' || event.code === 'ArrowDown') {
      event.preventDefault();
      const count = this.lastState.stations.length;
      if (count > 0) {
        const base = this.hoveredIndex ?? Math.max(0, this.lastState.selectedStationIndex);
        this.hoveredIndex = (base + 1) % count;
        this.updateSelectionVisuals();
      }
    } else if (event.code === 'ArrowLeft' || event.code === 'ArrowUp') {
      event.preventDefault();
      const count = this.lastState.stations.length;
      if (count > 0) {
        const base = this.hoveredIndex ?? Math.max(0, this.lastState.selectedStationIndex);
        this.hoveredIndex = (base - 1 + count) % count;
        this.updateSelectionVisuals();
      }
    } else if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      this.close(true);
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (event.code === 'KeyQ' && this.holdingQ) {
      this.holdingQ = false;
      this.close(true);
    }
  };

  private readonly onBlur = (): void => {
    if (this.isOpen) {
      this.holdingQ = false;
      this.close(false);
    }
  };

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.hoveredIndex =
      this.lastState.selectedStationIndex >= 0 ? this.lastState.selectedStationIndex : 0;
    this.backdrop.classList.add('is-open');
    this.backdrop.setAttribute('aria-hidden', 'false');
    this.layoutDiscs();
    this.updateSelectionVisuals();
  }

  close(confirmSelection: boolean): void {
    if (!this.isOpen) return;
    const picked = this.hoveredIndex;
    this.isOpen = false;
    this.holdingQ = false;
    this.backdrop.classList.remove('is-open');
    this.backdrop.setAttribute('aria-hidden', 'true');

    if (confirmSelection && picked !== null && picked >= 0 && this.lastState.stations.length > 0) {
      this.manager.selectStation(picked, true);
      this.showToast();
    }
    this.hoveredIndex = null;
  }

  isWheelOpen(): boolean {
    return this.isOpen;
  }

  showToast(): void {
    if (this.isOpen) return;
    const st = this.lastState.currentStation;
    const vol = VOLUME_LABELS[this.lastState.volumeLevel];
    this.toastMeta.textContent = st
      ? `${formatStationDialLabel(st)} · VOL ${vol}`
      : `RADIO · VOL ${vol}`;
    this.toastName.textContent = this.lastState.killSwitch
      ? 'Radio disabled'
      : st
        ? st.name
        : 'No station';
    this.toastSub.textContent = this.lastState.powerOn
      ? statusLabel(this.lastState).text
      : 'OFF (Q wheel · N next · TAB vol)';

    this.toast.classList.add('is-visible');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastTimer = null;
      this.toast.classList.remove('is-visible');
    }, 2400);
  }

  private render(state: RadioState): void {
    const stationCountChanged = state.stations.length !== this.discButtons.length;
    const idsChanged =
      !stationCountChanged &&
      state.stations.some((s, i) => this.discButtons[i]?.dataset.stationId !== s.id);
    this.lastState = state;

    if (stationCountChanged || idsChanged) {
      this.rebuildDiscs();
    }
    this.attributionEl.textContent = state.attributionNotice;
    this.volumeHintBtn.textContent = `TAB VOLUME ${VOLUME_LABELS[state.volumeLevel]}`;
    this.powerBtn.textContent = state.powerOn ? 'POWER ON' : 'POWER OFF';
    this.powerBtn.classList.toggle('is-on', state.powerOn && !state.killSwitch);
    this.powerBtn.setAttribute('aria-pressed', String(state.powerOn));
    this.updateSelectionVisuals();
  }

  private rebuildDiscs(): void {
    this.discContainer.innerHTML = '';
    this.discButtons = [];
    const stations = this.lastState.stations;

    stations.forEach((station, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bd-radio-disc';
      btn.dataset.stationId = station.id;
      btn.dataset.testid = `radio-disc-${idx}`;
      btn.setAttribute('aria-label', `${station.name} ${formatStationDialLabel(station)}`);
      btn.style.background = station.wordmark_color;

      // Respect use_logos=false default: neutral typographic wordmark discs only.
      if (this.config.use_logos && station.logo_url) {
        const img = document.createElement('img');
        img.src = station.logo_url;
        img.alt = station.name;
        img.width = 48;
        img.height = 48;
        btn.appendChild(img);
      } else {
        const mono = document.createElement('span');
        mono.className = 'bd-radio-disc-monogram';
        mono.textContent = stationMonogram(station.name);
        const freq = document.createElement('span');
        freq.className = isWebRadioStation(station)
          ? 'bd-radio-disc-freq is-web'
          : 'bd-radio-disc-freq';
        freq.textContent = formatStationDiscLabel(station);
        btn.append(mono, freq);
      }

      btn.addEventListener('pointerenter', () => {
        this.hoveredIndex = idx;
        this.updateSelectionVisuals();
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.manager.unlock();
        this.hoveredIndex = idx;
        this.close(true);
      });

      this.discContainer.appendChild(btn);
      this.discButtons.push(btn);
    });

    this.layoutDiscs();
  }

  private layoutDiscs(): void {
    const count = this.discButtons.length;
    if (count === 0) return;
    const width = this.wheel.clientWidth || 560;
    const radiusPx = Math.max(150, width * 0.36);

    for (let i = 0; i < count; i += 1) {
      const btn = this.discButtons[i]!;
      const pos = stationDiscPosition(i, count, radiusPx);
      btn.style.left = `${50 + (pos.x / width) * 100}%`;
      btn.style.top = `${50 + (pos.y / width) * 100}%`;
    }
  }

  private updateSelectionVisuals(): void {
    const stations = this.lastState.stations;
    const activeIdx = this.lastState.selectedStationIndex;
    const previewIdx =
      this.isOpen && this.hoveredIndex !== null && stations[this.hoveredIndex]
        ? this.hoveredIndex
        : activeIdx;
    const previewStation = previewIdx >= 0 ? (stations[previewIdx] ?? null) : null;

    for (let i = 0; i < this.discButtons.length; i += 1) {
      const btn = this.discButtons[i]!;
      btn.classList.toggle('is-active', i === activeIdx);
      btn.classList.toggle('is-hovered', this.isOpen && i === this.hoveredIndex);
      btn.setAttribute('aria-pressed', String(i === activeIdx));
    }

    if (this.lastState.killSwitch) {
      this.centerName.textContent = 'Radio Disabled';
      this.centerFreq.textContent = '--';
      this.centerFreq.classList.remove('is-web');
      this.centerTagline.textContent = 'Temporarily unavailable by manifest kill-switch.';
    } else if (previewStation) {
      const webOnly = isWebRadioStation(previewStation);
      this.centerName.textContent = previewStation.name;
      this.centerFreq.textContent = formatStationDialLabel(previewStation);
      this.centerFreq.classList.toggle('is-web', webOnly);
      this.centerTagline.textContent = previewStation.tagline;
    } else {
      this.centerName.textContent = 'No Stations';
      this.centerFreq.textContent = '--';
      this.centerFreq.classList.remove('is-web');
      this.centerTagline.textContent = 'Hold Q or press N when online.';
    }

    const status = statusLabel(this.lastState);
    this.centerStatus.textContent = status.text;
    this.centerStatus.className = `bd-radio-center-status ${status.cls}`;
  }

  dispose(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.unsubscribe();
    this.wheel.removeEventListener('pointermove', this.onPointerMove);
    this.backdrop.removeEventListener('click', this.onBackdropClick);
    if (this.enableKeyboard) {
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('blur', this.onBlur);
    }
    this.backdrop.remove();
    this.toast.remove();
  }
}
