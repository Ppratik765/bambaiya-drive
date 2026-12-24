import { CAMERA_BOOKMARKS } from '../core/cityConfig.ts';
import type {
  BookmarkPose,
  DebugColorMode,
  QualityPresetName,
  WeatherKind,
} from '../core/worldInterfaces.ts';
import { WEATHER_KINDS } from '../weather/index.ts';
import { ARCHETYPE_DEBUG_PALETTE, HEIGHT_SOURCE_DEBUG_PALETTE } from './materials.ts';

export interface DebugPanelCallbacks {
  readonly initialTimeOfDay?: number;
  readonly initialWeather?: WeatherKind;
  readonly initialPreset?: QualityPresetName;
  readonly initialColorMode?: DebugColorMode;
  readonly initiallyCollapsed?: boolean;
  readonly onTimeOfDayChange: (timeOfDay: number) => void;
  readonly onWeatherChange: (weather: WeatherKind) => void;
  readonly onPresetChange: (preset: QualityPresetName) => void;
  readonly onBookmarkSelect: (bookmarkId: BookmarkPose['id']) => void;
  readonly onColorModeChange: (mode: DebugColorMode) => void;
}

export interface DebugPanelHandle {
  setCollapsed(collapsed: boolean): void;
  isCollapsed(): boolean;
  syncValues(values: {
    timeOfDay?: number;
    weather?: WeatherKind;
    preset?: QualityPresetName;
    colorMode?: DebugColorMode;
  }): void;
  dispose(): void;
}

const PRESET_NAMES: readonly QualityPresetName[] = ['low', 'medium', 'high', 'ultra'];
const COLOR_MODES: readonly { readonly id: DebugColorMode; readonly label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'archetype', label: 'Archetype' },
  { id: 'height_source', label: 'Height Source' },
];
const BOOKMARK_IDS: readonly BookmarkPose['id'][] = [
  'gateway',
  'taj',
  'csmt',
  'rajabai-highcourt',
  'flora-fountain',
  'oval-maidan',
  'marine-drive-sunset',
  'marine-drive-night',
  'queens-necklace',
  'haji-ali',
  'worli-seaface',
  'wankhede',
  'racecourse',
  'kemps-flyover',
];

export function formatTimeOfDay(hours: number): string {
  const totalMinutes = Math.round((((hours % 24) + 24) % 24) * 60) % (24 * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Compact top-right look/environment debug panel for time-of-day, weather,
 * quality preset, landmarks bookmarks, and building colour diagnostics.
 */
export function createDebugPanel(
  container: HTMLElement,
  canvas: HTMLElement,
  callbacks: DebugPanelCallbacks,
): DebugPanelHandle {
  let collapsed = callbacks.initiallyCollapsed ?? false;
  let currentColorMode: DebugColorMode = callbacks.initialColorMode ?? 'normal';

  const root = document.createElement('div');
  root.id = 'bambaiya-debug-panel';
  root.style.cssText = [
    'position:absolute',
    'top:12px',
    'right:12px',
    'width:248px',
    'background:rgba(10, 15, 28, 0.84)',
    'color:#e2e8f0',
    'border:1px solid rgba(148, 163, 184, 0.35)',
    'border-radius:8px',
    'font-family:system-ui, -apple-system, sans-serif',
    'font-size:12px',
    'z-index:20',
    'backdrop-filter:blur(6px)',
    'box-shadow:0 6px 20px rgba(0,0,0,0.35)',
    'user-select:none',
  ].join(';');

  const header = document.createElement('div');
  header.style.cssText = [
    'display:flex',
    'align-items:center',
    'justify-content:space-between',
    'padding:7px 10px',
    'cursor:pointer',
    'font-weight:600',
    'letter-spacing:0.02em',
  ].join(';');

  const titleSpan = document.createElement('span');
  titleSpan.textContent = 'Controls [~]';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.style.cssText = [
    'background:rgba(51, 65, 85, 0.75)',
    'color:#e2e8f0',
    'border:1px solid rgba(148, 163, 184, 0.3)',
    'border-radius:4px',
    'padding:1px 7px',
    'font-size:11px',
    'cursor:pointer',
  ].join(';');

  header.append(titleSpan, toggleBtn);
  root.appendChild(header);

  const body = document.createElement('div');
  body.style.cssText = [
    'padding:6px 10px 10px',
    'border-top:1px solid rgba(148, 163, 184, 0.2)',
    'display:flex',
    'flex-direction:column',
    'gap:8px',
  ].join(';');
  root.appendChild(body);

  // 1. Time of Day
  const todWrap = document.createElement('div');
  const todLabelRow = document.createElement('div');
  todLabelRow.style.cssText = 'display:flex;justify-content:space-between;margin-bottom:3px;';
  const todTitle = document.createElement('span');
  todTitle.textContent = 'Time of Day';
  const todValue = document.createElement('span');
  const initTod = callbacks.initialTimeOfDay ?? 10.5;
  todValue.textContent = formatTimeOfDay(initTod);
  todLabelRow.append(todTitle, todValue);

  const todSlider = document.createElement('input');
  todSlider.type = 'range';
  todSlider.min = '0';
  todSlider.max = '24';
  todSlider.step = '0.1';
  todSlider.value = String(initTod);
  todSlider.style.cssText = 'width:100%;margin:0;cursor:pointer;';

  const todQuickRow = document.createElement('div');
  todQuickRow.style.cssText = 'display:flex;gap:4px;margin-top:4px;';
  const quickTimes: readonly [string, number][] = [
    ['Morning', 10.5],
    ['Sunset', 18.3],
    ['Night', 22.0],
  ];
  for (const [label, hrs] of quickTimes) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.style.cssText =
      'flex:1;padding:2px 4px;font-size:11px;background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:4px;cursor:pointer;';
    btn.addEventListener('click', () => {
      todSlider.value = String(hrs);
      todValue.textContent = formatTimeOfDay(hrs);
      callbacks.onTimeOfDayChange(hrs);
    });
    todQuickRow.appendChild(btn);
  }
  todWrap.append(todLabelRow, todSlider, todQuickRow);
  body.appendChild(todWrap);

  // 2. Weather & Quality Preset row
  const selectRow = document.createElement('div');
  selectRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';

  const makeSelectGroup = (labelText: string): { wrap: HTMLElement; select: HTMLSelectElement } => {
    const wrap = document.createElement('div');
    const lbl = document.createElement('div');
    lbl.textContent = labelText;
    lbl.style.cssText = 'margin-bottom:2px;color:#94a3b8;font-size:11px;';
    const select = document.createElement('select');
    select.style.cssText =
      'width:100%;padding:3px 4px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;font-size:11px;';
    wrap.append(lbl, select);
    return { wrap, select };
  };

  const weatherGroup = makeSelectGroup('Weather');
  for (const w of WEATHER_KINDS) {
    const opt = document.createElement('option');
    opt.value = w;
    opt.textContent = w;
    weatherGroup.select.appendChild(opt);
  }
  weatherGroup.select.value = callbacks.initialWeather ?? 'clear';

  const presetGroup = makeSelectGroup('Quality');
  for (const p of PRESET_NAMES) {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    presetGroup.select.appendChild(opt);
  }
  presetGroup.select.value = callbacks.initialPreset ?? 'low';

  selectRow.append(weatherGroup.wrap, presetGroup.wrap);
  body.appendChild(selectRow);

  // 3. Bookmarks
  const bmWrap = document.createElement('div');
  const bmLbl = document.createElement('div');
  bmLbl.textContent = 'Bookmarks';
  bmLbl.style.cssText = 'margin-bottom:3px;color:#94a3b8;font-size:11px;';
  const bmGrid = document.createElement('div');
  bmGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;';
  for (const bmId of BOOKMARK_IDS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = CAMERA_BOOKMARKS[bmId].label.split(' ')[0] ?? bmId;
    btn.title = CAMERA_BOOKMARKS[bmId].label;
    btn.style.cssText =
      'padding:3px 5px;font-size:11px;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:4px;cursor:pointer;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;';
    btn.addEventListener('click', () => {
      callbacks.onBookmarkSelect(bmId);
    });
    bmGrid.appendChild(btn);
  }
  bmWrap.append(bmLbl, bmGrid);
  body.appendChild(bmWrap);

  // 4. Color Mode & Legend
  const cmWrap = document.createElement('div');
  const cmLbl = document.createElement('div');
  cmLbl.textContent = 'Colour Mode';
  cmLbl.style.cssText = 'margin-bottom:3px;color:#94a3b8;font-size:11px;';
  const cmRow = document.createElement('div');
  cmRow.style.cssText = 'display:flex;gap:3px;';
  const cmButtons = new Map<DebugColorMode, HTMLButtonElement>();

  const legend = document.createElement('div');
  legend.style.cssText =
    'margin-top:5px;display:none;flex-wrap:wrap;gap:4px 8px;padding:5px;background:rgba(15,23,42,0.85);border-radius:4px;border:1px solid #334155;font-size:10px;';

  const renderLegendAndButtons = (): void => {
    for (const [mode, btn] of cmButtons) {
      const active = mode === currentColorMode;
      btn.style.background = active ? '#2563eb' : '#1e293b';
      btn.style.borderColor = active ? '#60a5fa' : '#334155';
      btn.style.color = active ? '#ffffff' : '#cbd5e1';
    }

    legend.replaceChildren();
    if (currentColorMode === 'normal') {
      legend.style.display = 'none';
      return;
    }

    legend.style.display = 'flex';
    const items =
      currentColorMode === 'height_source'
        ? HEIGHT_SOURCE_DEBUG_PALETTE.map((item) => ({ label: item.label, hex: item.hex }))
        : ARCHETYPE_DEBUG_PALETTE.map((item) => ({ label: item.name, hex: item.hex }));

    for (const item of items) {
      const chip = document.createElement('span');
      chip.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
      const swatch = document.createElement('span');
      swatch.style.cssText = `width:8px;height:8px;border-radius:2px;display:inline-block;background:${item.hex};`;
      const txt = document.createElement('span');
      txt.textContent = item.label;
      chip.append(swatch, txt);
      legend.appendChild(chip);
    }
  };

  for (const modeSpec of COLOR_MODES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = modeSpec.label;
    btn.style.cssText =
      'flex:1;padding:3px 2px;font-size:10px;border:1px solid #334155;border-radius:4px;cursor:pointer;';
    btn.addEventListener('click', () => {
      currentColorMode = modeSpec.id;
      renderLegendAndButtons();
      callbacks.onColorModeChange(modeSpec.id);
    });
    cmButtons.set(modeSpec.id, btn);
    cmRow.appendChild(btn);
  }
  cmWrap.append(cmLbl, cmRow, legend);
  body.appendChild(cmWrap);

  const applyCollapseState = (): void => {
    body.style.display = collapsed ? 'none' : 'flex';
    toggleBtn.textContent = collapsed ? 'Open' : 'Hide';
  };

  const setCollapsed = (next: boolean): void => {
    collapsed = next;
    applyCollapseState();
  };

  // Event listeners
  const onTodInput = (): void => {
    const hrs = Number(todSlider.value);
    todValue.textContent = formatTimeOfDay(hrs);
    callbacks.onTimeOfDayChange(hrs);
  };
  const onWeatherInput = (): void => {
    callbacks.onWeatherChange(weatherGroup.select.value as WeatherKind);
  };
  const onPresetInput = (): void => {
    callbacks.onPresetChange(presetGroup.select.value as QualityPresetName);
  };
  const onHeaderClick = (): void => {
    setCollapsed(!collapsed);
  };
  const onCanvasMouseDown = (): void => {
    if (!collapsed) {
      setCollapsed(true);
    }
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
    ) {
      return;
    }
    if (event.code === 'Backquote') {
      setCollapsed(!collapsed);
    }
  };

  todSlider.addEventListener('input', onTodInput);
  weatherGroup.select.addEventListener('change', onWeatherInput);
  presetGroup.select.addEventListener('change', onPresetInput);
  header.addEventListener('click', onHeaderClick);
  canvas.addEventListener('mousedown', onCanvasMouseDown);
  window.addEventListener('keydown', onKeyDown);

  renderLegendAndButtons();
  applyCollapseState();
  container.appendChild(root);

  const syncValues: DebugPanelHandle['syncValues'] = (values) => {
    if (values.timeOfDay !== undefined) {
      todSlider.value = String(values.timeOfDay);
      todValue.textContent = formatTimeOfDay(values.timeOfDay);
    }
    if (values.weather !== undefined) {
      weatherGroup.select.value = values.weather;
    }
    if (values.preset !== undefined) {
      presetGroup.select.value = values.preset;
    }
    if (values.colorMode !== undefined) {
      currentColorMode = values.colorMode;
      renderLegendAndButtons();
    }
  };

  const dispose = (): void => {
    todSlider.removeEventListener('input', onTodInput);
    weatherGroup.select.removeEventListener('change', onWeatherInput);
    presetGroup.select.removeEventListener('change', onPresetInput);
    header.removeEventListener('click', onHeaderClick);
    canvas.removeEventListener('mousedown', onCanvasMouseDown);
    window.removeEventListener('keydown', onKeyDown);
    root.remove();
  };

  return {
    setCollapsed,
    isCollapsed: () => collapsed,
    syncValues,
    dispose,
  };
}
