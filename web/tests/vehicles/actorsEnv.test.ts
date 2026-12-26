import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EnvActorsBridge, type EnvActorUniforms } from '../../src/env/actorsBridge.ts';
import type { NavGraphData } from '../../src/map/types.ts';
import { initPedestrianSystem } from '../../src/pedestrians/index.ts';
import { initTrafficSystem } from '../../src/traffic/index.ts';
import {
  ParkedTaxiManager,
  PlayerSessionController,
  createTaxiModel,
  VEHICLE_PROFILES,
} from '../../src/vehicles/index.ts';
import type { PhysicsWorldHandle } from '../../src/core/worldInterfaces.ts';

function makeEnvUniforms(): EnvActorUniforms {
  return {
    uSun: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
    uSunCol: { value: new THREE.Vector3(4.5, 4.2, 3.8) },
    uSkyCol: { value: new THREE.Vector3(0.8, 1.0, 1.3) },
    uGndCol: { value: new THREE.Vector3(0.35, 0.35, 0.3) },
    uNight: { value: 0 },
    uWet: { value: 0 },
    uRain: { value: 0 },
    uFlash: { value: 0 },
    uCam: { value: new THREE.Vector3(0, 2, 0) },
    tLoc: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) },
    uLocA: {
      value: [
        new THREE.Vector4(-500, -500, 1 / 1000, 1 / 1000),
        new THREE.Vector4(1e6, 0, 1, 1),
        new THREE.Vector4(1e6, 0, 1, 1),
        new THREE.Vector4(1e6, 0, 1, 1),
      ],
    },
    uLocB: {
      value: [
        new THREE.Vector4(0, 0, 0.5, 0.5),
        new THREE.Vector4(0, 0, 0, 0),
        new THREE.Vector4(0, 0, 0, 0),
        new THREE.Vector4(0, 0, 0, 0),
      ],
    },
  };
}

function makeSimpleNav(): NavGraphData {
  return {
    v: 1,
    city_id: 'mumbai',
    traffic_side: 'left',
    highways: ['primary'],
    names: ['Marine Drive'],
    names_hi: [''],
    names_mr: [''],
    nodes: [0, 0, 120, 0, 120, 120, 0, 120],
    edges: [
      [0, 1, 0, 0, 2, 40, 1, 0, 0, 3.5, 120, 0, 1],
      [1, 2, 0, 0, 2, 40, 1, 0, 0, 3.5, 120, 0, 2],
      [2, 3, 0, 0, 2, 40, 1, 0, 0, 3.5, 120, 0, 3],
      [3, 0, 0, 0, 2, 40, 1, 0, 0, 3.5, 120, 0, 4],
    ],
    turn_restrictions: [],
    signals: [],
    crossings: [],
  };
}

function makeMockPhysics(): PhysicsWorldHandle {
  const dummyBody = {
    translation: () => ({ x: 10, y: 0.72, z: 10 }),
    rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }),
    linvel: () => ({ x: 0, y: 0, z: 0 }),
    angvel: () => ({ x: 0, y: 0, z: 0 }),
    setTranslation: () => {},
    setRotation: () => {},
    setLinvel: () => {},
    setAngvel: () => {},
    applyImpulse: () => {},
  };
  const dummyController = {
    indexUpAxis: 1,
    setIndexForwardAxis: 2,
    addWheel: () => {},
    setWheelMaxSuspensionTravel: () => {},
    setWheelSuspensionStiffness: () => {},
    setWheelSuspensionCompression: () => {},
    setWheelSuspensionRelaxation: () => {},
    setWheelMaxSuspensionForce: () => {},
    setWheelFrictionSlip: () => {},
    setWheelSideFrictionStiffness: () => {},
    setWheelSteering: () => {},
    setWheelEngineForce: () => {},
    setWheelBrake: () => {},
    updateVehicle: () => {},
    wheelIsInContact: () => true,
    numWheels: () => 4,
    wheelChassisConnectionPointCs: () => ({ x: 0, y: -0.1, z: 0 }),
    wheelSuspensionLength: () => 0.34,
    wheelSteering: () => 0,
    wheelRotation: () => 0,
    free: () => {},
  };
  return {
    step: () => {},
    attachTileLifecycle: () => () => {},
    setFocusPosition: () => {},
    createVehicleChassis: () => ({
      body: dummyBody as never,
      collider: { handle: 1 } as never,
      getInterpolatedPose: (_a, outPos, outQuat) => {
        outPos.set(10, 0.72, 10);
        outQuat.identity();
      },
      dispose: () => {},
    }),
    getRawWorld: () =>
      ({
        createVehicleController: () => dummyController,
        removeVehicleController: () => {},
      }) as never,
    registerFixedStepCallback: () => () => {},
    getInterpolationAlpha: () => 1,
    raycastGround: () => ({ y: 0, normalY: 1 }),
    getStats: () => ({
      activeTileColliders: 0,
      totalColliders: 0,
      lastStepMs: 0,
      physicsRadiusTiles: 2,
      maxColliders: 16,
    }),
    dispose: () => {},
  };
}

describe('EnvActorsBridge uniform sync, light pools, near plane, and disposal', () => {
  it('syncs uNight, uWet, and uFlash across taxi, traffic, and pedestrian materials and cleans up on dispose', () => {
    const scene = new THREE.Scene();
    const shadowScene = new THREE.Scene();
    const actorsRoot = new THREE.Group();
    scene.add(actorsRoot);

    const uniforms = makeEnvUniforms();
    const parkedTaxis = new ParkedTaxiManager(actorsRoot, [
      { id: 'taxi-test', x: 10, z: 10, headingRad: 0, label: 'Test Stand' },
    ]);
    const nav = makeSimpleNav();
    const traffic = initTrafficSystem({
      parentGroup: actorsRoot,
      navGraph: nav,
      preset: 'low',
      spawnMinM: 0,
      spawnMaxM: 200,
      despawnRadiusM: 400,
      seed: 11,
    });
    const pedestrians = initPedestrianSystem({
      scene,
      preset: 'low',
      navData: nav,
      seed: 12,
    });

    // Step traffic & pedestrians once so instances populate
    traffic.update(0.1, { x: 0, z: 0 }, null, 0);
    traffic.update(0.1, { x: 0, z: 0 }, null, 0);
    pedestrians.update(0.1, { x: 0, z: 0 }, 0, 12);

    const bridge = new EnvActorsBridge({
      scene,
      shadowScene,
      uniforms,
      envOffset: [100, -50],
      parkedTaxis,
      traffic,
      pedestrians,
    });

    const shared = parkedTaxis.getSharedResources();
    const pedBundle = pedestrians.getMeshBundle?.();
    const trafficBatches = traffic.getRenderBatches?.();
    expect(pedBundle).toBeTruthy();
    expect(trafficBatches).toBeTruthy();

    // Shadow proxies mounted directly inside E.shadowScene
    expect(shadowScene.children.length).toBeGreaterThanOrEqual(3);
    expect(bridge.getState().shadowProxyCount).toBe(3);

    // Day/dry baseline
    bridge.update(0.016);
    const dayBlackRough = shared.blackBodyMat.roughness;
    const daySignEmissive = shared.taxiSignMat.emissiveIntensity;
    const dayPedFog = pedBundle!.material.uniforms.uFogDensity!.value as number;

    // Night + wet monsoon + lightning flash
    uniforms.uNight.value = 1.0;
    uniforms.uWet.value = 1.0;
    uniforms.uRain.value = 0.85;
    uniforms.uFlash.value = 0.8;
    uniforms.uSkyCol.value.set(0.12, 0.16, 0.28);
    uniforms.uSunCol.value.set(0.05, 0.06, 0.1);
    bridge.update(0.016);

    expect(shared.blackBodyMat.roughness).toBeLessThan(dayBlackRough);
    expect(shared.taxiSignMat.emissiveIntensity).toBeGreaterThan(daySignEmissive);
    expect(trafficBatches!.bodyMaterial.roughness).toBeLessThan(0.3);
    expect(trafficBatches!.bodyMaterial.emissiveIntensity).toBeGreaterThan(0.05);
    expect(pedBundle!.material.uniforms.uNight!.value).toBeCloseTo(1.0);
    expect(pedBundle!.material.uniforms.uWet!.value).toBeCloseTo(1.0);
    expect(pedBundle!.material.uniforms.uFlash!.value).toBeCloseTo(0.8);
    expect(pedBundle!.material.uniforms.uFogDensity!.value as number).toBeGreaterThan(dayPedFog);
    expect(bridge.getState().localLightGain).toBeGreaterThan(0.5);

    // Dispose removes all shadow proxies from E.shadowScene and restores clean material defaults
    bridge.dispose();
    expect(shadowScene.children.length).toBe(0);
    expect(bridge.getState().shadowProxyCount).toBe(0);
    expect(shared.blackBodyMat.emissiveIntensity).toBe(0);

    (uniforms.tLoc.value as THREE.DataTexture).dispose();
    pedestrians.dispose();
    traffic.dispose();
    parkedTaxis.dispose();
  });

  it('modulates taxi ground headlight, taillight, and wet-streak pools across night and wet states', () => {
    const taxi = createTaxiModel(undefined, VEHICLE_PROFILES.taxi);
    const headPool = taxi.root.getObjectByName('taxi_headlight_pool') as THREE.Mesh;
    const tailPool = taxi.root.getObjectByName('taxi_taillight_pool') as THREE.Mesh;
    const wetFront = taxi.root.getObjectByName('taxi_wet_streak_front') as THREE.Mesh;
    const wetRear = taxi.root.getObjectByName('taxi_wet_streak_rear') as THREE.Mesh;

    expect(headPool).toBeDefined();
    expect(tailPool).toBeDefined();
    expect(wetFront).toBeDefined();
    expect(wetRear).toBeDefined();

    // Lights off -> all pools hidden
    taxi.setHeadlights(false);
    taxi.setBrakeLights(false);
    taxi.setEnvironmentState(1.0, 1.0, 1.0, 0);
    expect(headPool.visible).toBe(false);
    expect(wetFront.visible).toBe(false);

    // Lights on, dry day -> modest headlight pool, no wet streaks
    taxi.setHeadlights(true);
    taxi.setEnvironmentState(0.0, 0.0, 0.0, 0);
    const dayHeadOpacity = (headPool.material as THREE.MeshBasicMaterial).opacity;
    expect(headPool.visible).toBe(true);
    expect(dayHeadOpacity).toBeGreaterThan(0);
    expect(wetFront.visible).toBe(false);

    // Lights on, wet night -> brighter pool + visible wet streaks
    taxi.setEnvironmentState(1.0, 1.0, 0.7, 0);
    const nightWetHeadOpacity = (headPool.material as THREE.MeshBasicMaterial).opacity;
    expect(nightWetHeadOpacity).toBeGreaterThan(dayHeadOpacity);
    expect(wetFront.visible).toBe(true);
    expect(wetRear.visible).toBe(true);

    // Braking amplifies rear taillight pool
    const tailNormalOpacity = (tailPool.material as THREE.MeshBasicMaterial).opacity;
    taxi.setBrakeLights(true);
    const tailBrakeOpacity = (tailPool.material as THREE.MeshBasicMaterial).opacity;
    expect(tailBrakeOpacity).toBeGreaterThan(tailNormalOpacity);

    taxi.dispose();
  });

  it('returns recommended near plane 0.2 for hood camera and 0.5 for chase, bumper, and on-foot', () => {
    const worldGroup = new THREE.Group();
    const parkedTaxis = new ParkedTaxiManager(worldGroup, [
      { id: 'taxi-near', x: 10, z: 10, headingRad: 0, label: 'Near Test' },
    ]);
    const session = new PlayerSessionController({
      physics: makeMockPhysics(),
      worldGroup,
      parkedTaxis,
      enableKeyboard: false,
      initialMode: 'on_foot',
    });

    // On foot -> 0.5
    expect(session.getMode()).toBe('on_foot');
    expect(session.getRecommendedNearPlane()).toBe(0.5);

    // Enter driving -> default chase camera -> 0.5
    const vehicle = session.enterTaxiEntry('taxi-near', 10, 0, 10, 0);
    expect(vehicle.getCameraMode()).toBe('chase');
    expect(session.getRecommendedNearPlane()).toBe(0.5);

    // Hood camera -> 0.2 (avoids dashboard Z-clipping)
    vehicle.setCameraMode('hood');
    expect(session.getRecommendedNearPlane()).toBe(0.2);

    // Bumper camera -> 0.5
    vehicle.setCameraMode('bumper');
    expect(session.getRecommendedNearPlane()).toBe(0.5);

    // Verify hood camera sits cleanly behind RHD steering wheel and dash (> 0.2 m clearance)
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, session.getRecommendedNearPlane(), 1000);
    vehicle.setCameraMode('hood');
    vehicle.updateRender(0.016, 1, cam, true, 0);
    const wheelWorld = new THREE.Vector3();
    const wheelObj = vehicle.model.root.getObjectByName('rhd_steering_wheel')!;
    vehicle.model.root.updateMatrixWorld(true);
    wheelObj.getWorldPosition(wheelWorld);
    expect(cam.position.distanceTo(wheelWorld)).toBeGreaterThan(0.2);

    session.dispose();
    parkedTaxis.dispose();
  });
});
