import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type {
  AutodriveRoute,
  PhysicsStats,
  PhysicsWorldHandle,
  TileLifecycleEvents,
  VehicleChassisHandle,
  VehicleProfile,
} from '../../src/core/worldInterfaces.ts';
import {
  AutodriveController,
  computePurePursuitControl,
  createTaxiModel,
  ParkedTaxiManager,
  PlayerSessionController,
  type PurePursuitOutput,
  VEHICLE_PROFILES,
  VehicleController,
} from '../../src/vehicles/index.ts';

function createTestPhysicsWorld(groundY = 0): PhysicsWorldHandle {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.integrationParameters.maxCcdSubsteps = 4;

  // Large static flat ground box covering full South Mumbai slice at top surface y = groundY
  const groundBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, groundY - 0.5, 0),
  );
  const groundCol = world.createCollider(RAPIER.ColliderDesc.cuboid(10000, 0.5, 10000), groundBody);

  const callbacks = new Set<(fixedDtSec: number) => void>();
  let accumulator = 0;
  const fixedDt = 1 / 60;

  return {
    step(dtSec: number): void {
      accumulator += Math.min(Math.max(dtSec, 0), 0.1);
      let steps = 0;
      while (accumulator >= fixedDt && steps < 4) {
        for (const cb of callbacks) {
          cb(fixedDt);
        }
        world.step();
        accumulator -= fixedDt;
        steps += 1;
      }
    },
    attachTileLifecycle(_events: TileLifecycleEvents): () => void {
      return () => {};
    },
    setFocusPosition(): void {},
    createVehicleChassis(
      pos: { readonly x: number; readonly y: number; readonly z: number },
      yawRad: number,
      profile: VehicleProfile,
    ): VehicleChassisHandle {
      const halfYaw = yawRad * 0.5;
      const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y, pos.z)
        .setRotation({ x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) })
        .setCcdEnabled(true)
        .setLinearDamping(0.08)
        .setAngularDamping(0.45);
      const body = world.createRigidBody(bodyDesc);
      const colDesc = RAPIER.ColliderDesc.cuboid(
        profile.chassisHalfExtents[0],
        profile.chassisHalfExtents[1],
        profile.chassisHalfExtents[2],
      )
        .setMass(profile.massKg)
        .setFriction(0.6);
      const collider = world.createCollider(colDesc, body);

      return {
        body,
        collider,
        getInterpolatedPose(
          _alpha: number,
          outPos: THREE.Vector3,
          outQuat: THREE.Quaternion,
        ): void {
          const t = body.translation();
          const r = body.rotation();
          outPos.set(t.x, t.y, t.z);
          outQuat.set(r.x, r.y, r.z, r.w);
        },
        dispose(): void {
          world.removeRigidBody(body);
        },
      };
    },
    getRawWorld(): RAPIER.World {
      return world;
    },
    registerFixedStepCallback(cb: (fixedDtSec: number) => void): () => void {
      callbacks.add(cb);
      return () => callbacks.delete(cb);
    },
    getInterpolationAlpha(): number {
      return accumulator / fixedDt;
    },
    raycastGround(x: number, z: number, fromY = 200) {
      const ray = new RAPIER.Ray({ x, y: fromY, z }, { x: 0, y: -1, z: 0 });
      const hit = world.castRayAndGetNormal(
        ray,
        400,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        (col) => col.handle === groundCol.handle,
      );
      if (!hit) return null;
      return { y: fromY - hit.timeOfImpact, normalY: hit.normal.y };
    },
    getStats(): PhysicsStats {
      return {
        activeTileColliders: 1,
        totalColliders: world.colliders.len(),
        lastStepMs: 0.5,
        physicsRadiusTiles: 2,
        maxColliders: 64,
      };
    },
    dispose(): void {
      world.free();
    },
  };
}

describe('Rapier VehicleController, PlayerSessionController, and Autodrive', () => {
  beforeAll(async () => {
    await RAPIER.init();
  });

  it('accelerates forward (+z), steers left (+x), engages handbrake, cycles cameras, and flips upright (B)', () => {
    const physics = createTestPhysicsWorld(0);
    const profile = VEHICLE_PROFILES.taxi;
    const chassis = physics.createVehicleChassis({ x: 0, y: 0.78, z: 0 }, 0, profile);
    const model = createTaxiModel(undefined, profile);
    const vehicle = new VehicleController({
      physics,
      chassis,
      model,
      profile,
      enableKeyboard: false,
    });
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.2, 1000);

    // Settle onto ground
    for (let i = 0; i < 20; i += 1) {
      physics.step(1 / 60);
    }

    // Drive straight forward along +z
    vehicle.setExternalInput({ throttle: 1, brakeOrReverse: 0, steer: 0, handbrake: false });
    for (let i = 0; i < 120; i += 1) {
      physics.step(1 / 60);
    }
    const speedAfterAccel = vehicle.getForwardSpeedMps();
    expect(speedAfterAccel).toBeGreaterThan(7);
    expect(chassis.body.translation().z).toBeGreaterThan(5);

    // Steer left (steer = +1) -> turns +z toward +x
    vehicle.setExternalInput({ throttle: 0.8, brakeOrReverse: 0, steer: 1, handbrake: false });
    for (let i = 0; i < 70; i += 1) {
      physics.step(1 / 60);
    }
    expect(chassis.body.translation().x).toBeGreaterThan(1.0);
    expect(vehicle.getHeadingRad()).toBeGreaterThan(0.1);

    // Engage handbrake -> drops rear wheelFrictionSlip for drift/slide and slows down
    vehicle.setExternalInput({ throttle: 0, brakeOrReverse: 0, steer: 1, handbrake: true });
    physics.step(1 / 60);
    expect(vehicle.rapierController.wheelFrictionSlip(2)).toBeCloseTo(0.85, 3);
    for (let i = 0; i < 90; i += 1) {
      physics.step(1 / 60);
    }
    expect(vehicle.getForwardSpeedMps()).toBeLessThan(speedAfterAccel);

    // Check hood camera sits on RIGHT side (-x) behind the RHD steering wheel/dash with >= 0.2m near-plane clearance
    expect(vehicle.getCameraMode()).toBe('chase');
    expect(vehicle.cycleCameraMode()).toBe('hood');
    chassis.body.setTranslation({ x: 0, y: 0.78, z: 0 }, true);
    chassis.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    chassis.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    chassis.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    vehicle.updateRender(1 / 60, 1, camera, true, 0);
    expect(camera.position.x).toBeCloseTo(profile.driverSeatOffset[0], 3);
    expect(camera.position.x).toBeLessThan(0);
    const steeringWheel = vehicle.model.root.getObjectByName('rhd_steering_wheel')!;
    expect(camera.position.z).toBeLessThan(steeringWheel.position.z);
    expect(steeringWheel.position.z - camera.position.z).toBeGreaterThan(0.2);
    expect(camera.position.y).toBeLessThan(1.65);

    expect(vehicle.cycleCameraMode()).toBe('bumper');
    expect(vehicle.cycleCameraMode()).toBe('chase');

    // Roll taxi upside down and verify flipUpright (B)
    chassis.body.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true);
    vehicle.flipUpright();
    const afterRot = chassis.body.rotation();
    const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(
      new THREE.Quaternion(afterRot.x, afterRot.y, afterRot.z, afterRot.w),
    );
    expect(upVec.y).toBeGreaterThan(0.99);
    expect(chassis.body.translation().y).toBeGreaterThan(1.5);

    vehicle.dispose();
    physics.dispose();
  });

  it('supports F enter/exit within 5 m and exits player on left kerb', () => {
    const physics = createTestPhysicsWorld(0);
    const worldGroup = new THREE.Group();
    const parked = new ParkedTaxiManager(worldGroup, [
      { id: 'gw', x: 100, z: 200, headingRad: 0, label: 'Gateway' },
    ]);
    const session = new PlayerSessionController({
      physics,
      worldGroup,
      parkedTaxis: parked,
      enableKeyboard: false,
    });
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.2, 1000);

    expect(session.getMode()).toBe('on_foot');
    // Spawns ~3.7 m from taxi -> within 5 m
    expect(session.toggleEnterExit()).toBe(true);
    expect(session.getMode()).toBe('driving');
    expect(parked.entries[0]?.visible).toBe(false);

    session.update(1 / 60, camera, 0);
    const taxiPos = session.getActiveVehicle()!.chassis.body.translation();

    // Exit -> returns to on_foot on LEFT kerb (+x relative to yaw=0)
    expect(session.toggleEnterExit()).toBe(true);
    expect(session.getMode()).toBe('on_foot');
    expect(parked.entries[0]?.visible).toBe(true);
    expect(session.onFoot.position.x).toBeCloseTo(
      taxiPos.x + VEHICLE_PROFILES.taxi.exitKerbOffset[0],
      2,
    );

    // Move far away (> 5 m) -> F should fail to enter
    session.onFoot.setPose(taxiPos.x + 20, 0, taxiPos.z, 0);
    expect(session.toggleEnterExit()).toBe(false);
    expect(session.getMode()).toBe('on_foot');

    session.dispose();
    parked.dispose();
    physics.dispose();
  });

  it('pure-pursuit steers toward waypoints and drives a curved Rapier route cleanly', () => {
    const out: PurePursuitOutput = {
      steer: 0,
      throttle: 0,
      brakeOrReverse: 0,
      handbrake: false,
      targetSpeedKph: 0,
      headingErrorRad: 0,
      lookaheadX: 0,
      lookaheadZ: 0,
      nextWaypointIndex: 0,
    };

    const leftTurnWps = [
      { x: 0, z: 8, speedKph: 40 },
      { x: 25, z: 24, speedKph: 40 },
    ];
    computePurePursuitControl(0, 0, 0, 5, leftTurnWps, 0, 0.52, out);
    expect(out.steer).toBeGreaterThan(0);

    const rightTurnWps = [
      { x: 0, z: 8, speedKph: 40 },
      { x: -25, z: 24, speedKph: 40 },
    ];
    computePurePursuitControl(0, 0, 0, 5, rightTurnWps, 0, 0.52, out);
    expect(out.steer).toBeLessThan(0);

    // Closed-loop Rapier autodrive test
    const physics = createTestPhysicsWorld(0);
    const profile = VEHICLE_PROFILES.taxi;
    const chassis = physics.createVehicleChassis({ x: 0, y: 0.78, z: 0 }, 0, profile);
    const model = createTaxiModel(undefined, profile);
    const vehicle = new VehicleController({
      physics,
      chassis,
      model,
      profile,
      enableKeyboard: false,
    });

    const route: AutodriveRoute = {
      name: 'test-curve',
      traffic_side: 'left',
      startHeadingRad: 0,
      waypoints: [
        { x: 0, z: 30, speedKph: 42 },
        { x: 10, z: 65, speedKph: 40 },
        { x: 35, z: 95, speedKph: 36 },
        { x: 70, z: 110, speedKph: 42 },
      ],
      parkedTaxis: [],
    };
    const autodrive = new AutodriveController(vehicle, route, false);

    for (let i = 0; i < 420; i += 1) {
      autodrive.update(1 / 60);
      physics.step(1 / 60);
    }

    const stats = autodrive.getStats();
    expect(stats.distanceTraveledM).toBeGreaterThan(40);
    expect(stats.tunnelCount).toBe(0);
    expect(stats.flyOffCount).toBe(0);
    expect(stats.stuckSec).toBeLessThan(2);

    vehicle.dispose();
    physics.dispose();
  });

  it('tracks real gateway-smoke.json route without tunnels or fly-offs', () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const smokePath = path.resolve(testDir, '../fixtures/routes/gateway-smoke.json');
    const smokeRoute = JSON.parse(fs.readFileSync(smokePath, 'utf-8')) as AutodriveRoute;

    expect(smokeRoute.traffic_side).toBe('left');
    expect(smokeRoute.waypoints.length).toBeGreaterThan(5);

    const startWp = smokeRoute.waypoints[0]!;
    const physics = createTestPhysicsWorld(0);
    const profile = VEHICLE_PROFILES.taxi;
    const chassis = physics.createVehicleChassis(
      { x: startWp.x, y: 0.78, z: startWp.z },
      smokeRoute.startHeadingRad,
      profile,
    );
    const model = createTaxiModel(undefined, profile);
    const vehicle = new VehicleController({
      physics,
      chassis,
      model,
      profile,
      enableKeyboard: false,
    });
    const autodrive = new AutodriveController(vehicle, smokeRoute, false);

    for (let i = 0; i < 360; i += 1) {
      autodrive.update(1 / 60);
      physics.step(1 / 60);
    }

    const stats = autodrive.getStats();
    expect(stats.distanceTraveledM).toBeGreaterThan(35);
    expect(stats.waypointIndex).toBeGreaterThan(1);
    expect(stats.tunnelCount).toBe(0);
    expect(stats.flyOffCount).toBe(0);

    vehicle.dispose();
    physics.dispose();
  });

  it('applies lateral obstacle bypass and progressive Attempt 3 reposition without resetting stuckSec early', () => {
    const outBypassRight: PurePursuitOutput = {
      steer: 0,
      throttle: 0,
      brakeOrReverse: 0,
      handbrake: false,
      targetSpeedKph: 0,
      headingErrorRad: 0,
      lookaheadX: 0,
      lookaheadZ: 0,
      nextWaypointIndex: 0,
    };
    const outBypassLeft: PurePursuitOutput = { ...outBypassRight };
    const straightWps = [
      { x: 0, z: 0, speedKph: 40 },
      { x: 0, z: 30, speedKph: 40 },
    ];
    computePurePursuitControl(0, 5, 0, 4, straightWps, 1, 0.52, outBypassRight, 3.5);
    computePurePursuitControl(0, 5, 0, 4, straightWps, 1, 0.52, outBypassLeft, -4.5);
    expect(outBypassRight.lookaheadX).toBeGreaterThan(3.0);
    expect(outBypassRight.steer).toBeGreaterThan(0);
    expect(outBypassLeft.lookaheadX).toBeLessThan(-4.0);
    expect(outBypassLeft.steer).toBeLessThan(0);

    // Block taxi completely with a wide static barrier wall across +z = 5 m
    const physics = createTestPhysicsWorld(0);
    const rawWorld = physics.getRawWorld();
    const wallBody = rawWorld.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(0, 1.5, 5.2),
    );
    rawWorld.createCollider(RAPIER.ColliderDesc.cuboid(14, 2.0, 1.0), wallBody);

    const profile = VEHICLE_PROFILES.taxi;
    const chassis = physics.createVehicleChassis({ x: 0, y: 0.78, z: 0 }, 0, profile);
    const model = createTaxiModel(undefined, profile);
    const vehicle = new VehicleController({
      physics,
      chassis,
      model,
      profile,
      enableKeyboard: false,
    });

    const blockedRoute: AutodriveRoute = {
      name: 'blocked-test',
      traffic_side: 'left',
      startHeadingRad: 0,
      waypoints: [
        { x: 0, z: 18, speedKph: 40 },
        { x: 0, z: 38, speedKph: 40 },
        { x: 0, z: 58, speedKph: 40 },
      ],
      parkedTaxis: [],
    };
    const autodrive = new AutodriveController(vehicle, blockedRoute, false);

    let maxStuckObserved = 0;
    let sawAttempt1ReverseKeepStuck = false;
    for (let i = 0; i < 1100; i += 1) {
      const s = autodrive.update(1 / 60);
      physics.step(1 / 60);
      if (s.stuckSec > maxStuckObserved) {
        maxStuckObserved = s.stuckSec;
      }
      if (s.stuckSec > 4.2 && s.recoveryRepositions === 0) {
        sawAttempt1ReverseKeepStuck = true;
      }
    }

    const finalStats = autodrive.getStats();
    // stuckSec did not reset prematurely during reverse/bypass recovery
    expect(sawAttempt1ReverseKeepStuck).toBe(true);
    expect(maxStuckObserved).toBeGreaterThan(8);
    // Attempt 3 repositioned past the barrier onto the next clear waypoint and resumed driving
    expect(finalStats.recoveryRepositions).toBeGreaterThanOrEqual(1);
    expect(chassis.body.translation().z).toBeGreaterThan(20);

    vehicle.dispose();
    physics.dispose();
  });
});
