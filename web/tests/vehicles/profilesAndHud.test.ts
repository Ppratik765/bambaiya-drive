import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createSpeedHud } from '../../src/ui/index.ts';
import {
  computeLeftKerbExitPose,
  createTaxiModel,
  createTaxiSharedResources,
  VEHICLE_LOCAL_FORWARD,
  VEHICLE_LOCAL_UP,
  VEHICLE_PROFILES,
} from '../../src/vehicles/index.ts';

function dot3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): readonly [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

describe('Vehicle profiles and left-hand traffic conventions', () => {
  it('places taxi driver seat on RIGHT side and kerb exit on LEFT side without auto-rickshaw', () => {
    const profileKeys = Object.keys(VEHICLE_PROFILES);
    expect(profileKeys).toEqual(['taxi', 'scooter', 'bicycle']);
    expect(profileKeys.some((k) => k.includes('auto'))).toBe(false);

    const taxi = VEHICLE_PROFILES.taxi;
    const rightVec = cross3(VEHICLE_LOCAL_FORWARD, VEHICLE_LOCAL_UP); // (-1, 0, 0)
    const leftVec = cross3(VEHICLE_LOCAL_UP, VEHICLE_LOCAL_FORWARD); // (+1, 0, 0)

    // Right-hand drive driver seat must align with rightVec (-x)
    expect(dot3(taxi.driverSeatOffset, rightVec)).toBeGreaterThan(0);
    expect(taxi.driverSeatOffset[0]).toBeLessThan(0);

    // Left-hand traffic exit kerb must align with leftVec (+x)
    expect(dot3(taxi.exitKerbOffset, leftVec)).toBeGreaterThan(0);
    expect(taxi.exitKerbOffset[0]).toBeGreaterThan(0);

    // Typed scooter & bicycle stubs also exit to left kerb
    expect(dot3(VEHICLE_PROFILES.scooter.exitKerbOffset, leftVec)).toBeGreaterThan(0);
    expect(dot3(VEHICLE_PROFILES.bicycle.exitKerbOffset, leftVec)).toBeGreaterThan(0);
  });

  it('computes world-space left kerb exit poses across headings and ground raycast', () => {
    const taxi = VEHICLE_PROFILES.taxi;
    const mockPhysics = {
      raycastGround: () => ({ y: 4.5, normalY: 1 }),
    };

    // Yaw = 0 -> facing +z (south), left kerb is +x (east)
    const pose0 = computeLeftKerbExitPose({ x: 10, y: 5.2, z: 20 }, 0, taxi, mockPhysics);
    expect(pose0.x).toBeCloseTo(10 + taxi.exitKerbOffset[0], 5);
    expect(pose0.z).toBeCloseTo(20, 5);
    expect(pose0.y).toBeCloseTo(4.5, 5);

    // Yaw = +PI/2 -> facing +x (east), left kerb is -z (north)
    const poseEast = computeLeftKerbExitPose(
      { x: 10, y: 5.2, z: 20 },
      Math.PI / 2,
      taxi,
      mockPhysics,
    );
    expect(poseEast.x).toBeCloseTo(10, 4);
    expect(poseEast.z).toBeCloseTo(20 - taxi.exitKerbOffset[0], 4);
  });
});

describe('TaxiModel and disposal', () => {
  it('builds 4 wheel meshes, toggles headlights/brakes, and disposes cleanly', () => {
    const shared = createTaxiSharedResources(VEHICLE_PROFILES.taxi);
    const model = createTaxiModel(shared, VEHICLE_PROFILES.taxi);

    expect(model.wheelMeshes).toHaveLength(4);
    const steeringWheel = model.root.getObjectByName('rhd_steering_wheel');
    const gaugePod = model.root.getObjectByName('rhd_gauge_pod');
    const interior = model.root.getObjectByName('rhd_interior');
    expect(interior).toBeDefined();
    expect(gaugePod).toBeDefined();
    expect(steeringWheel).toBeDefined();
    // Right-hand drive steering wheel sits on RIGHT side (-x) matching driverSeatOffset
    expect(steeringWheel!.position.x).toBeLessThan(0);

    model.setHeadlights(true);
    model.setBrakeLights(true);
    model.setHeadlights(false);
    model.setBrakeLights(false);

    let sharedBodyDisposed = false;
    shared.lowerBodyGeom.addEventListener('dispose', () => {
      sharedBodyDisposed = true;
    });

    model.dispose();
    expect(sharedBodyDisposed).toBe(false);

    shared.dispose();
    expect(sharedBodyDisposed).toBe(true);

    // Standalone model owns and disposes its own shared resources
    const standalone = createTaxiModel();
    expect(standalone.root).toBeInstanceOf(THREE.Group);
    standalone.dispose();
  });
});

describe('SpeedHud', () => {
  it('renders telemetry updates and removes DOM element on dispose', () => {
    interface MockEl {
      id: string;
      tagName: string;
      textContent: string | null;
      style: { cssText: string };
      children: MockEl[];
      append: (...nodes: MockEl[]) => void;
      appendChild: (node: MockEl) => MockEl;
      remove: () => void;
    }

    const createMockEl = (tagName: string): MockEl => {
      const el: MockEl = {
        id: '',
        tagName: tagName.toUpperCase(),
        textContent: '',
        style: { cssText: '' },
        children: [],
        append: (...nodes) => {
          el.children.push(...nodes);
        },
        appendChild: (node) => {
          el.children.push(node);
          return node;
        },
        remove: () => {
          const idx = container.children.indexOf(el);
          if (idx >= 0) container.children.splice(idx, 1);
        },
      };
      return el;
    };

    const container = createMockEl('div');
    const prevDoc = globalThis.document;
    globalThis.document = {
      createElement: (tag: string) => createMockEl(tag),
    } as unknown as Document;

    try {
      const hud = createSpeedHud(container as unknown as HTMLElement);
      expect(container.children).toHaveLength(1);
      const hudEl = container.children[0]!;
      expect(hudEl.id).toBe('bambaiya-speed-hud');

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
      expect(hudEl.children[1]?.textContent).toContain('Press F to enter taxi');

      hud.update({
        mode: 'driving',
        speedKph: 48.2,
        gear: 3,
        steeringRad: 0.12,
        handbrake: true,
        headlightsOn: true,
        cameraMode: 'hood',
        nearestTaxiDistM: null,
      });
      expect(hudEl.children[0]?.children[0]?.textContent).toBe('48 km/h');
      expect(hudEl.children[0]?.children[1]?.textContent).toContain('TAXI');
      expect(hudEl.children[1]?.textContent).toContain('HOOD');
      expect(hudEl.children[1]?.textContent).toContain('LIGHTS');
      expect(hudEl.children[1]?.textContent).toContain('BRAKE');

      hud.dispose();
      expect(container.children).toHaveLength(0);
    } finally {
      globalThis.document = prevDoc;
    }
  });
});
