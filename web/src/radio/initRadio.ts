import { AudioEngine } from '../audio/audioEngine.ts';
import type { StationsManifest } from '../contracts/types.ts';
import { RadioWheelController } from '../ui/radio/radioWheel.ts';
import { fetchStationsManifest } from './stations.ts';
import { RadioStreamManager } from './streamManager.ts';
import { VOLUME_LABELS, type RadioState, type RadioWheelConfig } from './types.ts';

export interface RadioSystemContext {
  readonly audioEngine?: AudioEngine;
  readonly container?: HTMLElement;
  readonly stationsUrl?: string;
  readonly allowHttp?: boolean;
  readonly wheelConfig?: Partial<RadioWheelConfig>;
  readonly initialManifest?: StationsManifest;
  readonly enableKeyboard?: boolean;
}

export interface RadioSystemHandle {
  readonly audio: AudioEngine;
  readonly stream: RadioStreamManager;
  readonly wheel: RadioWheelController;
  readonly ready: Promise<void>;
  dispose(): void;
}

/**
 * Main integration entry point for Bambaiya Drive radio + audio engine.
 * Call once from web/src/main.ts and pass `handle.audio` to VehicleController.
 */
export function initRadioSystem(ctx: RadioSystemContext = {}): RadioSystemHandle {
  const ownsAudio = !ctx.audioEngine;
  const audio = ctx.audioEngine ?? new AudioEngine();
  const stream = new RadioStreamManager({
    audioEngine: audio,
    allowHttp: ctx.allowHttp ?? false,
  });
  const wheel = new RadioWheelController({
    manager: stream,
    container: ctx.container,
    config: ctx.wheelConfig,
    enableKeyboard: ctx.enableKeyboard ?? true,
  });

  const unlockOnGesture = (): void => {
    audio.unlock();
    stream.unlock();
  };
  window.addEventListener('pointerdown', unlockOnGesture, { once: true, passive: true });
  window.addEventListener('keydown', unlockOnGesture, { once: true });

  const ready = (async (): Promise<void> => {
    try {
      const manifest =
        ctx.initialManifest ?? (await fetchStationsManifest(ctx.stationsUrl ?? '/stations.json'));
      stream.loadManifest(manifest);
    } catch {
      // Leave radio safely offline without throwing into the 3D boot path
    }
  })();

  return {
    audio,
    stream,
    wheel,
    ready,
    dispose(): void {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      wheel.dispose();
      stream.dispose();
      if (ownsAudio) audio.dispose();
    },
  };
}

export interface RadioDemoOptions {
  readonly stationsUrl?: string;
  readonly allowHttp?: boolean;
  readonly initialManifest?: StationsManifest;
}

/**
 * Standalone `?radio-demo` view for testing the radial wheel, live playback,
 * volume cycling, and procedural WebAudio effects without booting the 3D world.
 */
export function initRadioDemo(
  container: HTMLElement,
  options: RadioDemoOptions = {},
): RadioSystemHandle {
  container.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'bd-radio-demo';
  root.dataset.testid = 'radio-demo';

  const card = document.createElement('div');
  card.className = 'bd-radio-demo-card';

  const title = document.createElement('h1');
  title.className = 'bd-radio-demo-title';
  title.textContent = 'Bambaiya Drive — Radio & Audio Demo';

  const subtitle = document.createElement('p');
  subtitle.className = 'bd-radio-demo-subtitle';
  subtitle.textContent =
    'Hold Q for the station wheel (move mouse to aim, release Q to tune). Press N for next station, TAB to cycle volume.';

  const controls = document.createElement('div');
  controls.className = 'bd-radio-demo-controls';

  const statusBox = document.createElement('div');
  statusBox.className = 'bd-radio-demo-status';
  statusBox.dataset.testid = 'radio-demo-status';

  const grid = document.createElement('div');
  grid.className = 'bd-radio-demo-grid';
  grid.dataset.testid = 'radio-demo-grid';

  card.append(title, subtitle, controls, statusBox, grid);
  root.appendChild(card);
  container.appendChild(root);

  const handle = initRadioSystem({
    container: root,
    stationsUrl: options.stationsUrl ?? '/stations.json',
    allowHttp: options.allowHttp ?? false,
    initialManifest: options.initialManifest,
  });

  const mkBtn = (label: string, testId: string, onClick: () => void, primary = false): void => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = primary ? 'bd-radio-demo-btn is-primary' : 'bd-radio-demo-btn';
    btn.textContent = label;
    btn.dataset.testid = testId;
    btn.addEventListener('click', () => {
      handle.audio.unlock();
      handle.stream.unlock();
      onClick();
    });
    controls.appendChild(btn);
  };

  let interiorOn = false;
  let rainOn = false;

  mkBtn('Open Wheel (Q)', 'demo-open-wheel', () => handle.wheel.open(), true);
  mkBtn('Next Station (N)', 'demo-next-station', () => handle.stream.nextStation());
  mkBtn('Cycle Volume (TAB)', 'demo-cycle-volume', () => handle.stream.cycleVolume());
  mkBtn('Toggle Power', 'demo-toggle-power', () => handle.stream.togglePower());
  mkBtn('Taxi Horn', 'demo-horn-taxi', () => handle.audio.horn('taxi'));
  mkBtn('BEST Bus Horn', 'demo-horn-bus', () => handle.audio.horn('bus'));
  mkBtn('Toggle Interior LPF', 'demo-interior', () => {
    interiorOn = !interiorOn;
    handle.audio.setInterior(interiorOn);
  });
  mkBtn('Toggle Monsoon Rain', 'demo-rain', () => {
    rainOn = !rainOn;
    handle.audio.setAmbientMix({
      seaLevel: 0.6,
      trafficLevel: 0.4,
      rainIntensity: rainOn ? 0.85 : 0,
    });
  });
  mkBtn('Thunder', 'demo-thunder', () => handle.audio.triggerThunder(0.9));

  const renderDemo = (state: RadioState): void => {
    const st = state.currentStation;
    const routing = state.currentStream
      ? state.currentStream.cors
        ? 'WebAudio (CORS=true, interior filter active)'
        : 'Plain <audio> (CORS=false, safe volume only)'
      : 'n/a';
    statusBox.textContent = [
      `Station: ${st ? `${st.name} (${st.frequency_mhz.toFixed(1)} FM)` : 'none'}`,
      `Status: ${state.status.toUpperCase()}`,
      `Volume: ${VOLUME_LABELS[state.volumeLevel]}`,
      `Power: ${state.powerOn ? 'ON' : 'OFF'}`,
      `Routing: ${routing}`,
    ].join('  |  ');

    grid.innerHTML = '';
    state.stations.forEach((station, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        idx === state.selectedStationIndex
          ? 'bd-radio-demo-station is-active'
          : 'bd-radio-demo-station';
      btn.dataset.testid = `demo-station-${idx}`;
      const nameEl = document.createElement('div');
      nameEl.className = 'bd-radio-demo-station-name';
      nameEl.textContent = `${station.frequency_mhz.toFixed(1)} · ${station.name}`;
      const metaEl = document.createElement('div');
      metaEl.className = 'bd-radio-demo-station-meta';
      const stream = station.streams[0];
      metaEl.textContent = `${station.region} · ${stream?.codec.toUpperCase() ?? ''} · CORS=${String(stream?.cors ?? false)}`;
      btn.append(nameEl, metaEl);
      btn.addEventListener('click', () => {
        handle.audio.unlock();
        handle.stream.unlock();
        handle.stream.selectStation(idx, true);
      });
      grid.appendChild(btn);
    });
  };

  const unsub = handle.stream.subscribe(renderDemo);
  const origDispose = handle.dispose.bind(handle);
  return {
    ...handle,
    dispose(): void {
      unsub();
      origDispose();
      root.remove();
    },
  };
}
