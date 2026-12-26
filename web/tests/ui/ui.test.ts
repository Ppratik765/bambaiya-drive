import { afterEach, describe, expect, it } from 'vitest';
import { initGameUi } from '../../src/game/initGameUi.ts';
import { createCreditsModal } from '../../src/ui/creditsModal.ts';
import { createSettingsModal } from '../../src/ui/settingsModal.ts';
import { createSpeedHud } from '../../src/ui/speedHud.ts';
import { SettingsStore } from '../../src/settings/index.ts';

interface FakeEl {
  id: string;
  tagName: string;
  type: string;
  value: string;
  min: string;
  max: string;
  step: string;
  checked: boolean;
  disabled: boolean;
  href: string;
  target: string;
  rel: string;
  textContent: string;
  innerHTML: string;
  className: string;
  style: Record<string, string>;
  dataset: Record<string, string>;
  attributes: Record<string, string>;
  children: FakeEl[];
  classList: {
    add(...names: string[]): void;
    remove(...names: string[]): void;
    toggle(name: string, force?: boolean): boolean;
    contains(name: string): boolean;
  };
  listeners: Map<string, Array<(ev: unknown) => void>>;
  append(...nodes: FakeEl[]): void;
  appendChild(node: FakeEl): void;
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
  removeAttribute(name: string): void;
  addEventListener(type: string, fn: (ev: unknown) => void): void;
  removeEventListener(type: string, fn: (ev: unknown) => void): void;
  click(): void;
  remove(): void;
}

function makeFakeElement(tag = 'div'): FakeEl {
  const classes = new Set<string>();
  const syncClass = (el: FakeEl) => {
    el.className = [...classes].join(' ');
  };
  const el: FakeEl = {
    id: '',
    tagName: tag.toUpperCase(),
    type: '',
    value: '',
    min: '',
    max: '',
    step: '',
    checked: false,
    disabled: false,
    href: '',
    target: '',
    rel: '',
    textContent: '',
    get innerHTML() {
      return '';
    },
    set innerHTML(val: string) {
      if (val === '') this.children = [];
    },
    className: '',
    style: {},
    dataset: {},
    attributes: {},
    children: [],
    listeners: new Map(),
    classList: {
      add(...names: string[]) {
        for (const n of names) if (n) classes.add(n);
        syncClass(el);
      },
      remove(...names: string[]) {
        for (const n of names) classes.delete(n);
        syncClass(el);
      },
      toggle(name: string, force?: boolean) {
        const next = force !== undefined ? force : !classes.has(name);
        if (next) classes.add(name);
        else classes.delete(name);
        syncClass(el);
        return next;
      },
      contains(name: string) {
        return classes.has(name);
      },
    },
    append(...nodes: FakeEl[]) {
      this.children.push(...nodes);
    },
    appendChild(node: FakeEl) {
      this.children.push(node);
    },
    setAttribute(name: string, value: string) {
      this.attributes[name] = value;
    },
    getAttribute(name: string) {
      return this.attributes[name] ?? null;
    },
    removeAttribute(name: string) {
      delete this.attributes[name];
    },
    addEventListener(type: string, fn: (ev: unknown) => void) {
      const list = this.listeners.get(type) ?? [];
      list.push(fn);
      this.listeners.set(type, list);
    },
    removeEventListener(type: string, fn: (ev: unknown) => void) {
      const list = this.listeners.get(type);
      if (!list) return;
      this.listeners.set(
        type,
        list.filter((f) => f !== fn),
      );
    },
    click() {
      for (const fn of this.listeners.get('click') ?? []) {
        fn({ target: el });
      }
    },
    remove() {
      // no-op
    },
  };
  Object.defineProperty(el, 'className', {
    get: () => [...classes].join(' '),
    set: (v: string) => {
      classes.clear();
      for (const part of String(v).split(/\s+/)) {
        if (part) classes.add(part);
      }
    },
    enumerable: true,
  });
  return el;
}

function findByTestId(root: FakeEl, testId: string): FakeEl | null {
  if (root.dataset.testid === testId) return root;
  for (const child of root.children) {
    const found = findByTestId(child, testId);
    if (found) return found;
  }
  return null;
}

function collectText(el: FakeEl): string {
  return [el.textContent, ...el.children.map(collectText)].filter(Boolean).join(' ');
}

function installFakeGlobals(): FakeEl {
  const container = makeFakeElement('body');
  (globalThis as { document?: unknown }).document = {
    body: container,
    createElement: (tag: string) => makeFakeElement(tag),
  };
  (globalThis as { window?: unknown }).window = {
    location: { search: '' },
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
      getItem: () => null,
      setItem: () => {},
    },
  };
  return container;
}

describe('createSpeedHud (M5 upgraded HUD)', () => {
  const originalDoc = (globalThis as { document?: unknown }).document;
  const originalWin = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    if (originalDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDoc;
    }
    if (originalWin === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWin;
    }
  });

  it('renders gear-less TAXI, km/h speed, clock, weather, street/place, and navigation ETA', () => {
    const container = makeFakeElement();
    (globalThis as { document?: unknown }).document = {
      createElement: () => makeFakeElement(),
    };

    const hud = createSpeedHud(container as unknown as HTMLElement);
    expect(container.children.length).toBe(1);
    const root = container.children[0]!;

    hud.update({
      mode: 'driving',
      speedKph: 48.2,
      gear: 3,
      steeringRad: 0,
      handbrake: false,
      headlightsOn: true,
      cameraMode: 'chase',
      nearestTaxiDistM: null,
    });
    hud.updateClock?.(18.5);
    hud.updateWeather?.('monsoon');
    hud.updateNavigation?.({
      placeName: 'Marine Drive',
      roadName: 'Netaji Subhash Chandra Bose Rd',
      hasWaypoint: true,
      waypointLabel: 'Worli Sea Face',
      distanceM: 4250,
      etaSec: 320,
      nextTurn: 'left',
      nextTurnDistM: 180,
    });

    const text = collectText(root);
    expect(text).toContain('48 km/h');
    expect(text).toContain('TAXI');
    // Gear-less taxi readout (should NOT show "G3")
    expect(text).not.toContain('G3');
    expect(text).toContain('18:30');
    expect(text).toContain('Monsoon');
    expect(text).toContain('Marine Drive');
    expect(text).toContain('Worli Sea Face');
    expect(text).toContain('4.3 km');
    expect(text).toContain('ETA 5m 20s');
    expect(text).toContain('Turn left');

    hud.setVisible?.(false);
    expect(root.style.display).toBe('none');
    hud.dispose();
  });

  it('shows enter-taxi prompt when walking within 5 m', () => {
    const container = makeFakeElement();
    (globalThis as { document?: unknown }).document = {
      createElement: () => makeFakeElement(),
    };

    const hud = createSpeedHud(container as unknown as HTMLElement);
    hud.update({
      mode: 'on_foot',
      speedKph: 4,
      gear: 0,
      steeringRad: 0,
      handbrake: false,
      headlightsOn: false,
      cameraMode: 'chase',
      nearestTaxiDistM: 2.3,
    });

    const text = collectText(container.children[0]!);
    expect(text).toContain('Press F to enter taxi (2.3 m)');
    hud.dispose();
  });
});

describe('M7E Phase C UI: loading gate, credits modal, and vignette setting', () => {
  const originalDoc = (globalThis as { document?: unknown }).document;
  const originalWin = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    if (originalDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDoc;
    }
    if (originalWin === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWin;
    }
  });

  it('gates Press to Start until readyToStart===true and opens Credits from both title and pause menu', () => {
    const container = installFakeGlobals();
    let played = 0;
    const ui = initGameUi({
      container: container as unknown as HTMLElement,
      bypassTitle: false,
      onPlay: () => {
        played += 1;
      },
    });

    const startBtn = findByTestId(container, 'loading-start')!;
    const pctEl = findByTestId(container, 'loading-percent')!;
    const detailEl = findByTestId(container, 'loading-detail')!;
    expect(startBtn.disabled).toBe(true);

    ui.setDetailedLoadingProgress({
      stage: 'Compiling Shaders',
      percent: 42,
      detail: 'Building terrain & sky programs',
      readyToStart: false,
    });
    expect(startBtn.disabled).toBe(true);
    expect(pctEl.textContent).toBe('42%');
    expect(detailEl.textContent).toContain('Compiling Shaders');
    startBtn.click();
    expect(played).toBe(0);

    ui.setDetailedLoadingProgress({
      stage: 'Ready',
      percent: 100,
      detail: 'Core tiles ready',
      readyToStart: true,
    });
    expect(startBtn.disabled).toBe(false);
    expect(pctEl.textContent).toBe('100%');

    // Open Credits from title screen
    ui.showTitleScreen();
    const creditsModal = findByTestId(container, 'credits-modal')!;
    expect(creditsModal.classList.contains('is-hidden')).toBe(true);
    findByTestId(container, 'title-credits')!.click();
    expect(creditsModal.classList.contains('is-hidden')).toBe(false);
    creditsModal.click(); // close backdrop
    expect(creditsModal.classList.contains('is-hidden')).toBe(true);

    // Enter playing via Press to Start, pause, and open Credits from pause menu
    startBtn.click();
    expect(played).toBe(1);
    ui.setPaused(true);
    findByTestId(container, 'pause-credits')!.click();
    expect(creditsModal.classList.contains('is-hidden')).toBe(false);

    ui.dispose();
  });

  it('lists all required M7E credits in createCreditsModal', () => {
    const container = installFakeGlobals();
    const modal = createCreditsModal(container as unknown as HTMLElement);
    modal.open();
    const text = collectText(container);
    expect(text).toContain('flyaroundbkk');
    expect(text).toContain('d8bcd562d879fd5d26343ec099de0c035b338ce8');
    expect(text).toContain('three.js');
    expect(text).toContain('earcut');
    expect(text).toContain('Rapier');
    expect(text).toContain('Poly Haven');
    expect(text).toContain('Overture Maps Foundation');
    expect(text).toContain('Google Open Buildings 2.5D Temporal');
    expect(text).toContain('Sentinel-2');
    expect(text).toContain('Canopy Height');
    modal.dispose();
  });

  it('toggles vignette and displays truthful measured FPS in settingsModal', () => {
    const container = installFakeGlobals();
    const store = new SettingsStore(null);
    const modal = createSettingsModal(container as unknown as HTMLElement, store);
    modal.open();

    const vignetteCb = findByTestId(container, 'settings-vignette')!;
    expect(vignetteCb.checked).toBe(true);
    vignetteCb.checked = false;
    for (const fn of vignetteCb.listeners.get('change') ?? []) {
      fn({ target: vignetteCb });
    }
    expect(store.get().vignette).toBe(false);

    expect(findByTestId(container, 'settings-measured-fps')!.textContent).toContain(
      'not benchmarked yet',
    );
    modal.setMeasuredFps?.(42.3);
    expect(findByTestId(container, 'settings-measured-fps')!.textContent).toContain('42.3 fps');

    modal.dispose();
  });
});
