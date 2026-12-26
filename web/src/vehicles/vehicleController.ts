import type * as RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type {
  CameraMode,
  DriveTelemetry,
  KeyActionMatcher,
  PhysicsWorldHandle,
  VehicleAudioHook,
  VehicleChassisHandle,
  VehicleModel,
  VehicleProfile,
} from '../core/worldInterfaces.ts';

export interface VehicleInputState {
  throttle: number;
  brakeOrReverse: number;
  steer: number;
  handbrake: boolean;
}

class HornSynth {
  private ctx: AudioContext | null = null;
  private oscA: OscillatorNode | null = null;
  private oscB: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private active = false;

  setHonking(honking: boolean): void {
    if (honking === this.active) {
      return;
    }
    this.active = honking;
    if (typeof window === 'undefined') {
      return;
    }
    try {
      if (honking) {
        const AudioCtor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) {
          return;
        }
        if (!this.ctx) {
          this.ctx = new AudioCtor();
        }
        if (this.ctx.state === 'suspended') {
          void this.ctx.resume();
        }
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.11, this.ctx.currentTime + 0.025);
        gain.connect(this.ctx.destination);

        const oscA = this.ctx.createOscillator();
        oscA.type = 'sawtooth';
        oscA.frequency.setValueAtTime(392, this.ctx.currentTime);

        const oscB = this.ctx.createOscillator();
        oscB.type = 'triangle';
        oscB.frequency.setValueAtTime(493.88, this.ctx.currentTime);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, this.ctx.currentTime);

        oscA.connect(filter);
        oscB.connect(filter);
        filter.connect(gain);

        oscA.start();
        oscB.start();
        this.oscA = oscA;
        this.oscB = oscB;
        this.gain = gain;
      } else {
        this.stopOscillators();
      }
    } catch {
      // Safe no-op in headless/restricted audio contexts
    }
  }

  private stopOscillators(): void {
    try {
      this.oscA?.stop();
      this.oscB?.stop();
      this.oscA?.disconnect();
      this.oscB?.disconnect();
      this.gain?.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
    this.oscA = null;
    this.oscB = null;
    this.gain = null;
  }

  dispose(): void {
    this.active = false;
    this.stopOscillators();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

const CAMERA_MODES: readonly CameraMode[] = ['chase', 'hood', 'bumper'];

export interface VehicleControllerOptions {
  readonly physics: PhysicsWorldHandle;
  readonly chassis: VehicleChassisHandle;
  readonly model: VehicleModel;
  readonly profile: VehicleProfile;
  readonly enableKeyboard?: boolean;
  readonly initiallyActive?: boolean;
  readonly audio?: VehicleAudioHook | null;
}

/**
 * Wraps Rapier DynamicRayCastVehicleController with arcade-tuned Mumbai driving feel,
 * handbrake drift, dual-tone WebAudio horn, auto/manual headlights, flip recovery,
 * and zero-allocation chase/hood/bumper camera tracking.
 */
export class VehicleController {
  readonly physics: PhysicsWorldHandle;
  readonly chassis: VehicleChassisHandle;
  readonly model: VehicleModel;
  readonly profile: VehicleProfile;
  readonly rapierController: RAPIER.DynamicRayCastVehicleController;

  private active: boolean;
  private readonly enableKeyboard: boolean;
  private readonly keys = new Set<string>();
  private readonly externalInput: VehicleInputState = {
    throttle: 0,
    brakeOrReverse: 0,
    steer: 0,
    handbrake: false,
  };
  private useExternalInput = false;

  private currentSteerRad = 0;
  private cameraMode: CameraMode = 'chase';
  private lookBehind = false;
  private manualHeadlightsOverride: boolean | null = null;
  private headlightsOn = false;
  private brakingVisual = false;
  private latestSpeedKph = 0;
  private latestGear = 1;
  private latestHandbrake = false;

  private readonly horn = new HornSynth();
  private audioHook: VehicleAudioHook | null = null;
  private actionKeyMatcher: KeyActionMatcher | null = null;
  private readonly unregisterFixedStep: () => void;

  // Pre-allocated scratch math objects (zero per-frame heap allocations)
  private readonly scratchPos = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly scratchForward = new THREE.Vector3();
  private readonly scratchCamTarget = new THREE.Vector3();
  private readonly scratchCamLook = new THREE.Vector3();
  private readonly smoothedCamPos = new THREE.Vector3();
  private hasSmoothedCam = false;
  private readonly telemetryState: {
    mode: 'on_foot' | 'driving' | 'fly';
    speedKph: number;
    gear: number;
    steeringRad: number;
    handbrake: boolean;
    headlightsOn: boolean;
    cameraMode: CameraMode;
    nearestTaxiDistM: number | null;
  } = {
    mode: 'driving',
    speedKph: 0,
    gear: 1,
    steeringRad: 0,
    handbrake: false,
    headlightsOn: false,
    cameraMode: 'chase',
    nearestTaxiDistM: null,
  };
  private readonly scratchVec = { x: 0, y: 0, z: 0 };
  private readonly scratchDownImpulse = { x: 0, y: 0, z: 0 };
  private readonly scratchZeroVec = { x: 0, y: 0, z: 0 };
  private readonly scratchFlipQuat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly scratchWheelConn = { x: 0, y: 0, z: 0 };
  private readonly wheelFilterPredicate: (collider: RAPIER.Collider) => boolean;

  constructor(options: VehicleControllerOptions) {
    this.physics = options.physics;
    this.chassis = options.chassis;
    this.model = options.model;
    this.profile = options.profile;
    this.enableKeyboard = options.enableKeyboard ?? true;
    this.active = options.initiallyActive ?? true;
    this.audioHook = options.audio ?? null;

    const rawWorld = this.physics.getRawWorld();
    const controller = rawWorld.createVehicleController(this.chassis.body);
    controller.indexUpAxis = 1;
    // Rapier 0.21 setter typo: setIndexForwardAxis
    controller.setIndexForwardAxis = 2;

    const halfTrack = this.profile.trackWidthM * 0.5;
    const halfBase = this.profile.wheelBaseM * 0.5;
    const connY = -0.1;
    const directionCs = { x: 0, y: -1, z: 0 };
    const axleCs = { x: -1, y: 0, z: 0 };
    const restLength = 0.34;
    const radius = this.profile.wheelRadiusM;

    const wheelCoords: readonly [number, number, number][] = [
      [halfTrack, connY, halfBase],
      [-halfTrack, connY, halfBase],
      [halfTrack, connY, -halfBase],
      [-halfTrack, connY, -halfBase],
    ];

    for (let i = 0; i < wheelCoords.length; i += 1) {
      const [wx, wy, wz] = wheelCoords[i]!;
      controller.addWheel({ x: wx, y: wy, z: wz }, directionCs, axleCs, restLength, radius);
      controller.setWheelMaxSuspensionTravel(i, 0.24);
      controller.setWheelSuspensionStiffness(i, 40);
      controller.setWheelSuspensionCompression(i, 4.4);
      controller.setWheelSuspensionRelaxation(i, 4.8);
      controller.setWheelMaxSuspensionForce(i, 14000);
      controller.setWheelFrictionSlip(i, i < 2 ? 3.4 : 3.1);
      controller.setWheelSideFrictionStiffness(i, i < 2 ? 1.5 : 1.35);
    }

    this.rapierController = controller;
    this.wheelFilterPredicate = (collider: RAPIER.Collider): boolean =>
      collider.handle !== this.chassis.collider.handle;

    this.unregisterFixedStep = this.physics.registerFixedStepCallback((fixedDt) => {
      this.stepFixed(fixedDt);
    });

    if (this.enableKeyboard && typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('keyup', this.onKeyUp);
      window.addEventListener('blur', this.onBlur);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.active) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
    ) {
      return;
    }

    this.keys.add(event.code);

    if (this.matches('horn', event.code, 'KeyE')) {
      this.setHornActive(true);
    } else if (this.matches('headlights', event.code, 'KeyH') && !event.repeat) {
      this.toggleHeadlights();
    } else if (this.matches('flip', event.code, 'KeyB') && !event.repeat) {
      this.flipUpright();
    } else if (this.matches('camera', event.code, 'KeyV') && !event.repeat) {
      this.cycleCameraMode();
    } else if (this.matches('lookBehind', event.code, 'KeyC')) {
      this.lookBehind = true;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
    if (this.matches('horn', event.code, 'KeyE')) {
      this.setHornActive(false);
    } else if (this.matches('lookBehind', event.code, 'KeyC')) {
      this.lookBehind = false;
    }
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
    this.lookBehind = false;
    this.setHornActive(false);
  };

  setAudioHook(audio: VehicleAudioHook | null): void {
    if (this.audioHook === audio) {
      return;
    }
    this.setHornActive(false);
    this.audioHook = audio;
  }

  setActionKeyMatcher(matcher: KeyActionMatcher | null): void {
    this.actionKeyMatcher = matcher;
  }

  private matches(action: string, code: string, fallback: string): boolean {
    if (this.actionKeyMatcher) {
      return this.actionKeyMatcher(action, code);
    }
    return code === fallback;
  }

  private hasActionKey(action: string, defaultA: string, defaultB?: string): boolean {
    if (this.actionKeyMatcher) {
      for (const code of this.keys) {
        if (this.actionKeyMatcher(action, code)) {
          return true;
        }
      }
      return false;
    }
    return this.keys.has(defaultA) || (defaultB !== undefined && this.keys.has(defaultB));
  }

  private setHornActive(active: boolean): void {
    if (this.audioHook) {
      const hornType =
        this.profile.id === 'scooter' || this.profile.id === 'bicycle' ? 'scooter' : 'taxi';
      this.audioHook.setHorn(active, hornType);
    } else {
      this.horn.setHonking(active);
    }
  }

  setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.keys.clear();
      this.lookBehind = false;
      this.setHornActive(false);
      this.hasSmoothedCam = false;
    }
  }

  isActive(): boolean {
    return this.active;
  }

  setExternalInput(input: Partial<VehicleInputState> | null): void {
    if (!input) {
      this.useExternalInput = false;
      this.externalInput.throttle = 0;
      this.externalInput.brakeOrReverse = 0;
      this.externalInput.steer = 0;
      this.externalInput.handbrake = false;
      return;
    }
    this.useExternalInput = true;
    this.externalInput.throttle = input.throttle ?? 0;
    this.externalInput.brakeOrReverse = input.brakeOrReverse ?? 0;
    this.externalInput.steer = input.steer ?? 0;
    this.externalInput.handbrake = input.handbrake ?? false;
  }

  toggleHeadlights(): void {
    this.manualHeadlightsOverride = !this.headlightsOn;
    this.headlightsOn = this.manualHeadlightsOverride;
    this.model.setHeadlights(this.headlightsOn);
  }

  setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.hasSmoothedCam = false;
  }

  cycleCameraMode(): CameraMode {
    const idx = CAMERA_MODES.indexOf(this.cameraMode);
    this.cameraMode = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length] ?? 'chase';
    this.hasSmoothedCam = false;
    return this.cameraMode;
  }

  getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  /**
   * Recommended camera near plane to prevent dashboard Z-clipping in hood/cockpit mode
   * while maximizing depth buffer precision in chase/bumper views.
   */
  getRecommendedNearPlane(): number {
    return this.cameraMode === 'hood' ? 0.2 : 0.5;
  }

  getHeadingRad(): number {
    const rot = this.chassis.body.rotation();
    this.scratchQuat.set(rot.x, rot.y, rot.z, rot.w);
    this.scratchForward.set(0, 0, 1).applyQuaternion(this.scratchQuat);
    return Math.atan2(this.scratchForward.x, this.scratchForward.z);
  }

  getForwardSpeedMps(): number {
    const rot = this.chassis.body.rotation();
    const vel = this.chassis.body.linvel();
    this.scratchQuat.set(rot.x, rot.y, rot.z, rot.w);
    this.scratchForward.set(0, 0, 1).applyQuaternion(this.scratchQuat);
    return (
      vel.x * this.scratchForward.x + vel.y * this.scratchForward.y + vel.z * this.scratchForward.z
    );
  }

  /**
   * Flip a rolled or stuck vehicle upright (+1.2 m lift, keep yaw, zero roll/pitch & spin).
   */
  flipUpright(): void {
    const yaw = this.getHeadingRad();
    const pos = this.chassis.body.translation();
    this.scratchVec.x = pos.x;
    this.scratchVec.y = pos.y + 1.2;
    this.scratchVec.z = pos.z;
    this.chassis.body.setTranslation(this.scratchVec, true);

    const halfYaw = yaw * 0.5;
    this.scratchFlipQuat.x = 0;
    this.scratchFlipQuat.y = Math.sin(halfYaw);
    this.scratchFlipQuat.z = 0;
    this.scratchFlipQuat.w = Math.cos(halfYaw);
    this.chassis.body.setRotation(this.scratchFlipQuat, true);
    this.chassis.body.setLinvel(this.scratchZeroVec, true);
    this.chassis.body.setAngvel(this.scratchZeroVec, true);
  }

  private resolveInputs(): void {
    if (this.useExternalInput) {
      return;
    }
    if (!this.active) {
      this.externalInput.throttle = 0;
      this.externalInput.brakeOrReverse = 0;
      this.externalInput.steer = 0;
      this.externalInput.handbrake = false;
      return;
    }
    const fwd = this.hasActionKey('throttle', 'KeyW', 'ArrowUp') ? 1 : 0;
    const rev = this.hasActionKey('brake', 'KeyS', 'ArrowDown') ? 1 : 0;
    const left = this.hasActionKey('steerLeft', 'KeyA', 'ArrowLeft') ? 1 : 0;
    const right = this.hasActionKey('steerRight', 'KeyD', 'ArrowRight') ? 1 : 0;
    this.externalInput.throttle = fwd;
    this.externalInput.brakeOrReverse = rev;
    this.externalInput.steer = left - right;
    this.externalInput.handbrake = this.hasActionKey('handbrake', 'Space');
  }

  private stepFixed(fixedDtSec: number): void {
    this.resolveInputs();

    const throttle = Math.max(0, Math.min(1, this.externalInput.throttle));
    const brakeOrReverse = Math.max(0, Math.min(1, this.externalInput.brakeOrReverse));
    const steerInput = Math.max(-1, Math.min(1, this.externalInput.steer));
    const handbrake = this.externalInput.handbrake;

    const forwardSpeedMps = this.getForwardSpeedMps();
    const absSpeedMps = Math.abs(forwardSpeedMps);
    const topSpeedMps = this.profile.topSpeedKph / 3.6;

    // Speed-sensitive steering (left = +steer turns +z toward +x)
    const speedFactor = 1 / (1 + absSpeedMps * 0.055);
    const targetSteer = steerInput * this.profile.maxSteerRad * speedFactor;
    const steerDelta = targetSteer - this.currentSteerRad;
    const maxSteerStep = 9.0 * fixedDtSec;
    if (Math.abs(steerDelta) <= maxSteerStep) {
      this.currentSteerRad = targetSteer;
    } else {
      this.currentSteerRad += Math.sign(steerDelta) * maxSteerStep;
    }

    this.rapierController.setWheelSteering(0, this.currentSteerRad);
    this.rapierController.setWheelSteering(1, this.currentSteerRad);

    let engineForce = 0;
    let serviceBrake = 0;
    let brakingVisual = false;

    if (throttle > 0) {
      if (forwardSpeedMps < -1.0) {
        serviceBrake = this.profile.maxBrakeForce * throttle;
        brakingVisual = true;
      } else {
        const speedRatio = Math.max(0, Math.min(1, forwardSpeedMps / topSpeedMps));
        const taper = speedRatio >= 1 ? 0 : 1 - speedRatio * speedRatio * 0.75;
        engineForce = this.profile.maxEngineForce * throttle * taper;
      }
    } else if (brakeOrReverse > 0) {
      if (forwardSpeedMps > 0.8) {
        serviceBrake = this.profile.maxBrakeForce * brakeOrReverse;
        brakingVisual = true;
      } else if (forwardSpeedMps > -8.0) {
        engineForce = -this.profile.maxEngineForce * 0.58 * brakeOrReverse;
        brakingVisual = true;
      }
    } else {
      serviceBrake = 1.6;
    }

    // Apply AWD torque split (35% front / 65% rear) for responsive Mumbai driving
    this.rapierController.setWheelEngineForce(0, engineForce * 0.35);
    this.rapierController.setWheelEngineForce(1, engineForce * 0.35);
    this.rapierController.setWheelEngineForce(2, handbrake ? 0 : engineForce * 0.65);
    this.rapierController.setWheelEngineForce(3, handbrake ? 0 : engineForce * 0.65);

    const rearBrake = handbrake ? this.profile.maxBrakeForce * 0.9 : serviceBrake;
    this.rapierController.setWheelBrake(0, serviceBrake);
    this.rapierController.setWheelBrake(1, serviceBrake);
    this.rapierController.setWheelBrake(2, rearBrake);
    this.rapierController.setWheelBrake(3, rearBrake);

    // Handbrake reduces rear tire lateral grip for forgiving slides
    const rearFrictionSlip = handbrake ? 0.85 : 3.1;
    const rearSideStiffness = handbrake ? 0.45 : 1.35;
    this.rapierController.setWheelFrictionSlip(2, rearFrictionSlip);
    this.rapierController.setWheelFrictionSlip(3, rearFrictionSlip);
    this.rapierController.setWheelSideFrictionStiffness(2, rearSideStiffness);
    this.rapierController.setWheelSideFrictionStiffness(3, rearSideStiffness);

    this.rapierController.updateVehicle(
      fixedDtSec,
      undefined,
      undefined,
      this.wheelFilterPredicate,
    );

    // Mild aerodynamic downforce when wheels contact ground
    if (absSpeedMps > 2.0 && this.rapierController.wheelIsInContact(0)) {
      this.scratchDownImpulse.y = -this.profile.massKg * 0.14 * absSpeedMps * fixedDtSec;
      this.chassis.body.applyImpulse(this.scratchDownImpulse, true);
    }

    this.brakingVisual = brakingVisual || handbrake;
    this.latestHandbrake = handbrake;
    this.latestSpeedKph = absSpeedMps * 3.6;
    if (forwardSpeedMps < -0.5) {
      this.latestGear = -1;
    } else if (this.latestSpeedKph < 2) {
      this.latestGear = 0;
    } else if (this.latestSpeedKph < 22) {
      this.latestGear = 1;
    } else if (this.latestSpeedKph < 42) {
      this.latestGear = 2;
    } else if (this.latestSpeedKph < 66) {
      this.latestGear = 3;
    } else if (this.latestSpeedKph < 88) {
      this.latestGear = 4;
    } else {
      this.latestGear = 5;
    }
  }

  /**
   * Sync interpolated Three.js taxi mesh, wheels, lights, and camera (zero heap allocations).
   */
  updateRender(
    dtSec: number,
    alpha: number,
    camera: THREE.PerspectiveCamera,
    driveCameraEnabled: boolean,
    nightFactor = 0,
  ): void {
    this.chassis.getInterpolatedPose(alpha, this.scratchPos, this.scratchQuat);
    this.model.root.position.copy(this.scratchPos);
    this.model.root.quaternion.copy(this.scratchQuat);

    // Update wheel visual transforms (steering + rolling + suspension travel)
    const wheelCount = Math.min(this.model.wheelMeshes.length, this.rapierController.numWheels());
    for (let i = 0; i < wheelCount; i += 1) {
      const mesh = this.model.wheelMeshes[i]!;
      const conn = this.rapierController.wheelChassisConnectionPointCs(i, this.scratchWheelConn);
      const suspLen = this.rapierController.wheelSuspensionLength(i) ?? 0.34;
      if (conn) {
        mesh.position.set(conn.x, conn.y - suspLen, conn.z);
      }
      const steer = this.rapierController.wheelSteering(i) ?? 0;
      const spin = this.rapierController.wheelRotation(i) ?? 0;
      mesh.rotation.y = steer;
      mesh.rotation.x = spin;
    }

    // Auto-headlights at dusk/night unless manually overridden
    const desiredLights =
      this.manualHeadlightsOverride !== null ? this.manualHeadlightsOverride : nightFactor > 0.35;
    if (desiredLights !== this.headlightsOn) {
      this.headlightsOn = desiredLights;
      this.model.setHeadlights(desiredLights);
    }
    this.model.setBrakeLights(this.brakingVisual);

    if (this.audioHook) {
      const speedNorm = Math.min(1, this.latestSpeedKph / Math.max(1, this.profile.topSpeedKph));
      const gearFrac =
        this.latestGear <= 0
          ? speedNorm * 0.25
          : ((this.latestSpeedKph % 24) / 24) * 0.72 + speedNorm * 0.28;
      const rpm = 850 + gearFrac * 5200;
      const load = Math.max(this.externalInput.throttle, speedNorm * 0.35);
      this.audioHook.setEngine(rpm, load);
      this.audioHook.setInterior(driveCameraEnabled && this.cameraMode === 'hood');
      const skid =
        this.latestHandbrake && this.latestSpeedKph > 6
          ? Math.min(1, this.latestSpeedKph / 45)
          : this.externalInput.brakeOrReverse > 0.5 && this.latestSpeedKph > 35
            ? Math.min(0.65, (this.latestSpeedKph - 35) / 60)
            : 0;
      this.audioHook.setTireSkid(skid);
    }

    if (!driveCameraEnabled) {
      return;
    }

    this.scratchForward.set(0, 0, 1).applyQuaternion(this.scratchQuat).normalize();
    const lookSign = this.lookBehind ? -1 : 1;

    if (this.cameraMode === 'chase') {
      this.scratchCamTarget
        .copy(this.scratchPos)
        .addScaledVector(this.scratchForward, -6.2 * lookSign);
      this.scratchCamTarget.y += 2.6;

      this.scratchCamLook
        .copy(this.scratchPos)
        .addScaledVector(this.scratchForward, 3.2 * lookSign);
      this.scratchCamLook.y += 1.05;

      if (!this.hasSmoothedCam) {
        this.smoothedCamPos.copy(this.scratchCamTarget);
        this.hasSmoothedCam = true;
      } else {
        const lerpAlpha = 1 - Math.exp(-Math.max(dtSec, 0.001) * 10);
        this.smoothedCamPos.lerp(this.scratchCamTarget, lerpAlpha);
      }
      camera.position.copy(this.smoothedCamPos);
      camera.lookAt(this.scratchCamLook);
    } else if (this.cameraMode === 'hood') {
      // RHD driver eye-line: behind steering wheel (z=0.32) & dash (z=0.58) so they frame cleanly
      // with > 0.30 m clearance (> 0.20 m near plane, zero Z-clipping).
      const seat = this.profile.driverSeatOffset;
      const hoodY = Math.min(seat[1], 0.68);
      const hoodZ = -0.02;
      this.scratchCamTarget
        .set(seat[0], hoodY, hoodZ)
        .applyQuaternion(this.scratchQuat)
        .add(this.scratchPos);

      this.scratchCamLook
        .copy(this.scratchCamTarget)
        .addScaledVector(this.scratchForward, 20 * lookSign);
      this.scratchCamLook.y -= 0.06;
      camera.position.copy(this.scratchCamTarget);
      camera.lookAt(this.scratchCamLook);
    } else {
      const bumperZ = this.profile.chassisHalfExtents[2] + 0.16;
      this.scratchCamTarget
        .set(0, 0.72, bumperZ * lookSign)
        .applyQuaternion(this.scratchQuat)
        .add(this.scratchPos);

      this.scratchCamLook
        .copy(this.scratchCamTarget)
        .addScaledVector(this.scratchForward, 20 * lookSign);
      camera.position.copy(this.scratchCamTarget);
      camera.lookAt(this.scratchCamLook);
    }
  }

  getTelemetry(nearestTaxiDistM: number | null = null): DriveTelemetry {
    this.telemetryState.speedKph = this.latestSpeedKph;
    this.telemetryState.gear = this.latestGear;
    this.telemetryState.steeringRad = this.currentSteerRad;
    this.telemetryState.handbrake = this.latestHandbrake;
    this.telemetryState.headlightsOn = this.headlightsOn;
    this.telemetryState.cameraMode = this.cameraMode;
    this.telemetryState.nearestTaxiDistM = nearestTaxiDistM;
    return this.telemetryState;
  }

  dispose(): void {
    this.setActive(false);
    this.unregisterFixedStep();
    this.horn.dispose();

    if (this.enableKeyboard && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('blur', this.onBlur);
    }

    try {
      this.physics.getRawWorld().removeVehicleController(this.rapierController);
    } catch {
      try {
        this.rapierController.free();
      } catch {
        // Ignore if world already freed
      }
    }

    this.model.root.removeFromParent();
    this.model.dispose();
    this.chassis.dispose();
  }
}
