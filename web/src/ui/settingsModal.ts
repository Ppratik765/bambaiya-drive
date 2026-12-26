import { STRINGS_EN } from '../game/strings.en.ts';
import { formatClockTime } from '../game/worldClock.ts';
import {
  ACTION_IDS,
  ACTION_LABELS,
  detectKeyConflicts,
  formatKeyCode,
  type ActionId,
  type GameSettings,
  type QualityPresetSetting,
  type SettingsStore,
} from '../settings/index.ts';

export interface SettingsModalHandle {
  open(): void;
  close(): void;
  isOpen(): boolean;
  setMeasuredFps?(fps: number | null): void;
  dispose(): void;
}

export function createSettingsModal(
  container: HTMLElement,
  store: SettingsStore,
): SettingsModalHandle {
  const backdrop = document.createElement('div');
  backdrop.className = 'bd-modal-backdrop is-hidden';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', STRINGS_EN.settings.heading);
  backdrop.dataset.testid = 'settings-modal';

  const card = document.createElement('div');
  card.className = 'bd-modal-card';

  const header = document.createElement('div');
  header.className = 'bd-modal-header';
  const title = document.createElement('h2');
  title.className = 'bd-modal-title';
  title.textContent = STRINGS_EN.settings.heading;
  const closeTop = document.createElement('button');
  closeTop.type = 'button';
  closeTop.className = 'bd-btn bd-btn-small';
  closeTop.textContent = STRINGS_EN.settings.close;
  header.append(title, closeTop);

  const body = document.createElement('div');
  body.className = 'bd-modal-body';

  const footer = document.createElement('div');
  footer.className = 'bd-modal-footer';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'bd-btn bd-btn-small';
  resetBtn.dataset.testid = 'settings-reset';
  resetBtn.textContent = STRINGS_EN.settings.resetDefaults;
  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'bd-btn bd-btn-primary bd-btn-small';
  doneBtn.dataset.testid = 'settings-done';
  doneBtn.textContent = STRINGS_EN.settings.close;
  footer.append(resetBtn, doneBtn);

  card.append(header, body, footer);
  backdrop.appendChild(card);
  container.appendChild(backdrop);

  let listeningAction: ActionId | null = null;
  let openState = false;
  let measuredFps: number | null = null;

  const mkSection = (heading: string): HTMLElement => {
    const sec = document.createElement('section');
    const h = document.createElement('h3');
    h.className = 'bd-section-title';
    h.textContent = heading;
    sec.appendChild(h);
    body.appendChild(sec);
    return sec;
  };

  const renderRange = (
    parent: HTMLElement,
    label: string,
    min: number,
    max: number,
    step: number,
    value: number,
    formatValue: (v: number) => string,
    onChange: (v: number) => void,
    testId?: string,
  ): void => {
    const field = document.createElement('div');
    field.className = 'bd-field';
    const row = document.createElement('div');
    row.className = 'bd-field-row';
    const lab = document.createElement('span');
    lab.textContent = label;
    const valEl = document.createElement('span');
    valEl.style.color = '#fde68a';
    valEl.style.fontVariantNumeric = 'tabular-nums';
    valEl.textContent = formatValue(value);
    row.append(lab, valEl);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    if (testId) input.dataset.testid = testId;
    input.addEventListener('input', () => {
      const num = Number(input.value);
      valEl.textContent = formatValue(num);
      onChange(num);
    });
    field.append(row, input);
    parent.appendChild(field);
  };

  const renderCheckbox = (
    parent: HTMLElement,
    label: string,
    checked: boolean,
    onChange: (checked: boolean) => void,
    testId?: string,
  ): void => {
    const lab = document.createElement('label');
    lab.className = 'bd-checkbox-row';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    if (testId) input.dataset.testid = testId;
    input.addEventListener('change', () => onChange(input.checked));
    const txt = document.createElement('span');
    txt.textContent = label;
    lab.append(input, txt);
    parent.appendChild(lab);
  };

  const renderBody = (s: GameSettings): void => {
    body.innerHTML = '';

    // Audio volumes
    const audioSec = mkSection(STRINGS_EN.settings.sections.audio);
    const audioGrid = document.createElement('div');
    audioGrid.className = 'bd-field-grid';
    renderRange(
      audioGrid,
      STRINGS_EN.settings.labels.master,
      0,
      1,
      0.05,
      s.volumes.master,
      (v) => `${Math.round(v * 100)}%`,
      (v) => store.setVolume('master', v),
      'settings-vol-master',
    );
    renderRange(
      audioGrid,
      STRINGS_EN.settings.labels.music,
      0,
      1,
      0.05,
      s.volumes.music,
      (v) => `${Math.round(v * 100)}%`,
      (v) => store.setVolume('music', v),
      'settings-vol-music',
    );
    renderRange(
      audioGrid,
      STRINGS_EN.settings.labels.sfx,
      0,
      1,
      0.05,
      s.volumes.sfx,
      (v) => `${Math.round(v * 100)}%`,
      (v) => store.setVolume('sfx', v),
    );
    renderRange(
      audioGrid,
      STRINGS_EN.settings.labels.ambient,
      0,
      1,
      0.05,
      s.volumes.ambient,
      (v) => `${Math.round(v * 100)}%`,
      (v) => store.setVolume('ambient', v),
    );
    audioSec.appendChild(audioGrid);

    // Graphics & camera
    const gfxSec = mkSection(STRINGS_EN.settings.sections.graphics);
    const gfxGrid = document.createElement('div');
    gfxGrid.className = 'bd-field-grid';

    const presetField = document.createElement('div');
    presetField.className = 'bd-field';
    const presetLab = document.createElement('span');
    presetLab.textContent = STRINGS_EN.settings.labels.qualityPreset;
    const presetSelect = document.createElement('select');
    presetSelect.dataset.testid = 'settings-preset';
    const presetEntries: readonly [QualityPresetSetting, string][] = [
      ['auto', STRINGS_EN.settings.presets.auto],
      ['low', STRINGS_EN.settings.presets.low],
      ['medium', STRINGS_EN.settings.presets.medium],
      ['high', STRINGS_EN.settings.presets.high],
      ['ultra', STRINGS_EN.settings.presets.ultra],
    ];
    for (const [val, text] of presetEntries) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      opt.selected = s.qualityPreset === val;
      presetSelect.appendChild(opt);
    }
    presetSelect.addEventListener('change', () => {
      store.update({ qualityPreset: presetSelect.value as QualityPresetSetting });
    });
    presetField.append(presetLab, presetSelect);
    gfxGrid.appendChild(presetField);

    renderRange(
      gfxGrid,
      STRINGS_EN.settings.labels.renderScale,
      0.5,
      1.5,
      0.05,
      s.renderScale,
      (v) => `${v.toFixed(2)}x`,
      (v) => store.update({ renderScale: v }),
    );
    renderRange(
      gfxGrid,
      STRINGS_EN.settings.labels.mouseSensitivity,
      0.2,
      3.0,
      0.1,
      s.mouseSensitivity,
      (v) => `${v.toFixed(1)}x`,
      (v) => store.update({ mouseSensitivity: v }),
    );
    renderRange(
      gfxGrid,
      STRINGS_EN.settings.labels.fov,
      45,
      95,
      1,
      s.fov,
      (v) => `${Math.round(v)}°`,
      (v) => store.update({ fov: v }),
    );
    renderCheckbox(gfxGrid, STRINGS_EN.settings.labels.invertY, s.invertY, (checked) =>
      store.update({ invertY: checked }),
    );
    renderCheckbox(
      gfxGrid,
      STRINGS_EN.settings.labels.vignette,
      s.vignette,
      (checked) => store.update({ vignette: checked }),
      'settings-vignette',
    );

    const fpsInfo = document.createElement('div');
    fpsInfo.className = 'bd-field';
    fpsInfo.dataset.testid = 'settings-measured-fps';
    fpsInfo.style.color = '#94a3b8';
    fpsInfo.textContent =
      measuredFps !== null && Number.isFinite(measuredFps)
        ? STRINGS_EN.settings.labels.measuredFps(measuredFps)
        : STRINGS_EN.settings.labels.measuredFpsNone;
    gfxGrid.appendChild(fpsInfo);

    const unitsInfo = document.createElement('div');
    unitsInfo.className = 'bd-field';
    unitsInfo.textContent = `${STRINGS_EN.settings.labels.units}: ${STRINGS_EN.settings.labels.unitsKphOnly}`;
    unitsInfo.style.color = '#94a3b8';
    gfxGrid.appendChild(unitsInfo);
    gfxSec.appendChild(gfxGrid);

    // Time & weather
    const twSec = mkSection(STRINGS_EN.settings.sections.timeWeather);
    const twGrid = document.createElement('div');
    twGrid.className = 'bd-field-grid';
    renderRange(
      twGrid,
      STRINGS_EN.settings.labels.startTimeOfDay,
      0,
      23.9,
      0.25,
      s.startTimeOfDay,
      (v) => formatClockTime(v),
      (v) => store.update({ startTimeOfDay: v }),
    );
    renderRange(
      twGrid,
      STRINGS_EN.settings.labels.clockScale,
      0,
      60,
      1,
      s.clockScale,
      (v) => `${Math.round(v)}x`,
      (v) => store.update({ clockScale: v }),
    );
    renderCheckbox(twGrid, STRINGS_EN.settings.labels.clockPaused, s.clockPaused, (checked) =>
      store.update({ clockPaused: checked }),
    );
    renderCheckbox(
      twGrid,
      STRINGS_EN.settings.labels.monsoonSchedule,
      s.monsoonSchedule,
      (checked) => store.update({ monsoonSchedule: checked }),
      'settings-monsoon-schedule',
    );
    twSec.appendChild(twGrid);

    // Accessibility
    const accSec = mkSection(STRINGS_EN.settings.sections.accessibility);
    const accGrid = document.createElement('div');
    accGrid.className = 'bd-field-grid';
    renderCheckbox(
      accGrid,
      STRINGS_EN.settings.labels.reduceFlashes,
      s.reduceFlashes,
      (checked) => store.update({ reduceFlashes: checked }),
      'settings-reduce-flashes',
    );
    renderCheckbox(
      accGrid,
      STRINGS_EN.settings.labels.reduceMotion,
      s.reduceMotion,
      (checked) => store.update({ reduceMotion: checked }),
      'settings-reduce-motion',
    );
    accSec.appendChild(accGrid);

    // Key bindings with conflict detection
    const keySec = mkSection(STRINGS_EN.settings.sections.controls);
    const keyGrid = document.createElement('div');
    keyGrid.className = 'bd-key-grid';
    const conflicts = detectKeyConflicts(s.keyBindings);

    for (const action of ACTION_IDS) {
      const conflictWith = conflicts.get(action);
      const row = document.createElement('div');
      row.className = conflictWith ? 'bd-key-row is-conflict' : 'bd-key-row';
      row.dataset.testid = `key-row-${action}`;

      const labelWrap = document.createElement('div');
      const lab = document.createElement('div');
      lab.textContent = ACTION_LABELS[action];
      labelWrap.appendChild(lab);
      if (conflictWith && conflictWith.length > 0) {
        const note = document.createElement('div');
        note.className = 'bd-conflict-note';
        note.textContent = STRINGS_EN.settings.remap.conflictWarning(
          conflictWith.map((c) => ACTION_LABELS[c]).join(', '),
        );
        labelWrap.appendChild(note);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      const isListening = listeningAction === action;
      btn.className = isListening ? 'bd-key-btn is-listening' : 'bd-key-btn';
      btn.dataset.testid = `key-btn-${action}`;
      btn.textContent = isListening
        ? STRINGS_EN.settings.remap.pressAnyKey
        : formatKeyCode(s.keyBindings[action]);
      btn.addEventListener('click', () => {
        listeningAction = isListening ? null : action;
        renderBody(store.get());
      });

      row.append(labelWrap, btn);
      keyGrid.appendChild(row);
    }
    keySec.appendChild(keyGrid);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!openState) return;
    if (listeningAction) {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') {
        listeningAction = null;
        renderBody(store.get());
        return;
      }
      const action = listeningAction;
      listeningAction = null;
      store.setKeyBinding(action, event.code);
      return;
    }
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  const open = (): void => {
    openState = true;
    listeningAction = null;
    backdrop.classList.remove('is-hidden');
    renderBody(store.get());
  };

  const close = (): void => {
    openState = false;
    listeningAction = null;
    backdrop.classList.add('is-hidden');
  };

  closeTop.addEventListener('click', close);
  doneBtn.addEventListener('click', close);
  resetBtn.addEventListener('click', () => {
    listeningAction = null;
    store.resetDefaults();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  window.addEventListener('keydown', onKeyDown, true);

  const unsub = store.subscribe((next) => {
    if (openState) {
      renderBody(next);
    }
  });

  return {
    open,
    close,
    isOpen: () => openState,
    setMeasuredFps: (fps: number | null) => {
      measuredFps = fps !== null && Number.isFinite(fps) && fps >= 0 ? fps : null;
      if (openState) {
        renderBody(store.get());
      }
    },
    dispose: () => {
      unsub();
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
    },
  };
}
