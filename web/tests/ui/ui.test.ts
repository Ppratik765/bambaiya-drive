import { afterEach, describe, expect, it } from 'vitest';
import { createSpeedHud } from '../../src/ui/speedHud.ts';

interface FakeEl {
  id: string;
  textContent: string;
  style: Record<string, string>;
  children: FakeEl[];
  append(...nodes: FakeEl[]): void;
  appendChild(node: FakeEl): void;
  remove(): void;
}

function makeFakeElement(): FakeEl {
  const el: FakeEl = {
    id: '',
    textContent: '',
    style: {},
    children: [],
    append(...nodes: FakeEl[]) {
      this.children.push(...nodes);
    },
    appendChild(node: FakeEl) {
      this.children.push(node);
    },
    remove() {
      // no-op
    },
  };
  return el;
}

function collectText(el: FakeEl): string {
  return [el.textContent, ...el.children.map(collectText)].filter(Boolean).join(' ');
}

describe('createSpeedHud (M5 upgraded HUD)', () => {
  const originalDoc = (globalThis as { document?: unknown }).document;

  afterEach(() => {
    if (originalDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = originalDoc;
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
