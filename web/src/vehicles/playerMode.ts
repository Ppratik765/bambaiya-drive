import * as THREE from 'three';
import type {
  DriveTelemetry,
  KeyActionMatcher,
  PhysicsWorldHandle,
  VehicleProfile,
} from '../core/worldInterfaces.ts';
import type { ParkedTaxiManager } from './parkedTaxis.ts';
import { createTaxiModel } from './taxiModel.ts';
import { VehicleController } from './vehicleController.ts';
import { VEHICLE_PROFILES } from './vehicleProfiles.ts';

export const VEHICLE_GROUND_CLEARANCE_M = 0.72;

export interface KerbExitPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawRad: number;
}

/**
 * Compute the left/kerb-side exit position relative to a vehicle's pose.
 * With +z forward and +y up, +x is LEFT (kerb side in left-hand traffic).
 */
export function computeLeftKerbExitPose(
  taxiPos: { readonly x: number; readonly y: number; readonly z: number },
  taxiYawRad: number,
  profile: VehicleProfile,
  physics?: Pick<PhysicsWorldHandle, 'raycastGround'> | null,
): KerbExitPose {
  const lx = profile.exitKerbOffset[0];
  const lz = profile.exitKerbOffset[2];
  const c = Math.cos(taxiYawRad);
  const s = Math.sin(taxiYawRad);
  const worldX = taxiPos.x + lx * c + lz * s;
  const worldZ = taxiPos.z - lx * s + lz * c;
  const hit = physics?.raycastGround(worldX, worldZ, taxiPos.y + 4.0) ?? null;
  const worldY = hit ? hit.y : Math.max(0, taxiPos.y - VEHICLE_GROUND_CLEARANCE_M);
  return { x: worldX, y: worldY, z: worldZ, yawRad: taxiYawRad };
}

export interface OnFootControllerOptions {
  readonly physics?: PhysicsWorldHandle | null;
  readonly domElement?: HTMLElement | null;
  readonly spawnX?: number;
  readonly spawnY?: number;
  readonly spawnZ?: number;
  readonly spawnYawRad?: number;
  readonly enableInput?: boolean;
}

/**
 * Simple ground-snapped capsule walker for exploring on foot and entering parked taxis.
 */
export class OnFootController {
  readonly meshGroup: THREE.Group;
  private readonly capsuleGeometry: THREE.CapsuleGeometry;
  private readonly capsuleMaterial: THREE.MeshStandardMaterial;
  private readonly physics: PhysicsWorldHandle | null;
  private readonly domElement: HTMLElement | null;
  private readonly enableInput: boolean;

  readonly position = new THREE.Vector3();
  private yawRad = 0;
  private pitchRad = -0.05;
  private active = true;
  private isDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private mouseSensitivity = 0.0024;
  private invertY = false;
  private actionKeyMatcher: KeyActionMatcher | null = null;

  private readonly keys = new Set<string>();
  private readonly scratchForward = new THREE.Vector3();
  private readonly scratchRight = new THREE.Vector3();
  private readonly scratchMove = new THREE.Vector3();
  private readonly scratchEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(options: OnFootControllerOptions = {}) {
    this.physics = options.physics ?? null;
    this.domElement = options.domElement ?? null;
    this.enableInput = options.enableInput ?? true;
    this.position.set(options.spawnX ?? 0, options.spawnY ?? 0, options.spawnZ ?? 0);
    this.yawRad = options.spawnYawRad ?? 0;

    this.meshGroup = new THREE.Group();
    this.meshGroup.name = 'bambaiya-on-foot-player';

    this.capsuleGeometry = new THREE.CapsuleGeometry(0.32, 0.96, 4, 10);
    this.capsuleMaterial = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.72,
      metalness: 0.08,
    });
    const capsule = new THREE.Mesh(this.capsuleGeometry, this.capsuleMaterial);
    capsule.position.set(0, 0.85, 0);
    capsule.castShadow = true;
    this.meshGroup.add(capsule);
    this.meshGroup.position.copy(this.position);

    if (this.enableInput && typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('keyup', this.onKeyUp);
      window.addEventListener('mouseup', this.onMouseUp);
      window.addEventListener('mousemove', this.onMouseMove);
      window.addEventListener('blur', this.onBlur);
      this.domElement?.addEventListener('mousedown', this.onMouseDown);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.active) return;
    this.keys.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly onMouseDown = (event: MouseEvent): void => {
    if (!this.active || event.button !== 0) return;
    this.isDragging = true;
    this.lastMouseX = event.clientX;
    this.lastMouseY = event.clientY;
  };

  private readonly onMouseUp = (): void => {
    this.isDragging = false;
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.active) return;
    let dx: number;
    let dy: number;
    if (typeof document !== 'undefined' && document.pointerLockElement === this.domElement) {
      dx = event.movementX;
      dy = event.movementY;
    } else if (this.isDragging) {
      dx = event.clientX - this.lastMouseX;
      dy = event.clientY - this.lastMouseY;
      this.lastMouseX = event.clientX;
      this.lastMouseY = event.clientY;
    } else {
      return;
    }
    this.yawRad -= dx * this.mouseSensitivity;
    const pitchSign = this.invertY ? 1 : -1;
    this.pitchRad = Math.max(
      -1.2,
      Math.min(1.1, this.pitchRad + dy * this.mouseSensitivity * pitchSign),
    );
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
    this.isDragging = false;
  };

  setActive(active: boolean): void {
    this.active = active;
    this.meshGroup.visible = active;
    if (!active) {
      this.keys.clear();
      this.isDragging = false;
    }
  }

  setMouseSettings(sensitivityMultiplier: number, invertY: boolean): void {
    this.mouseSensitivity = 0.0024 * Math.max(0.1, Math.min(4, sensitivityMultiplier));
    this.invertY = invertY;
  }

  setActionKeyMatcher(matcher: KeyActionMatcher | null): void {
    this.actionKeyMatcher = matcher;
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

  setPose(x: number, y: number, z: number, yawRad: number): void {
    this.position.set(x, y, z);
    this.yawRad = yawRad;
    this.meshGroup.position.copy(this.position);
    this.meshGroup.rotation.set(0, yawRad, 0);
  }

  /**
   * Step walking movement, ground raycast snap, and first/third-person camera (zero allocations).
   */
  update(dtSec: number, camera: THREE.PerspectiveCamera): void {
    if (!this.active) return;
    const dt = Math.min(Math.max(dtSec, 0), 0.1);

    this.scratchForward.set(-Math.sin(this.yawRad), 0, -Math.cos(this.yawRad));
    this.scratchRight.set(Math.cos(this.yawRad), 0, -Math.sin(this.yawRad));
    this.scratchMove.set(0, 0, 0);

    if (this.hasActionKey('throttle', 'KeyW', 'ArrowUp')) {
      this.scratchMove.add(this.scratchForward);
    }
    if (this.hasActionKey('brake', 'KeyS', 'ArrowDown')) {
      this.scratchMove.sub(this.scratchForward);
    }
    if (this.hasActionKey('steerRight', 'KeyD', 'ArrowRight')) {
      this.scratchMove.add(this.scratchRight);
    }
    if (this.hasActionKey('steerLeft', 'KeyA', 'ArrowLeft')) {
      this.scratchMove.sub(this.scratchRight);
    }

    if (this.scratchMove.lengthSq() > 0) {
      this.scratchMove.normalize();
      const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 8.5 : 4.8;
      this.position.addScaledVector(this.scratchMove, speed * dt);
    }

    const hit =
      this.physics?.raycastGround(this.position.x, this.position.z, this.position.y + 4) ?? null;
    if (hit) {
      this.position.y = hit.y;
    }

    this.meshGroup.position.copy(this.position);
    this.meshGroup.rotation.set(0, this.yawRad, 0);

    camera.position.set(this.position.x, this.position.y + 1.68, this.position.z);
    this.scratchEuler.set(this.pitchRad, this.yawRad, 0, 'YXZ');
    camera.quaternion.setFromEuler(this.scratchEuler);
  }

  dispose(): void {
    this.active = false;
    if (this.enableInput && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('mouseup', this.onMouseUp);
      window.removeEventListener('mousemove', this.onMouseMove);
      window.removeEventListener('blur', this.onBlur);
      this.domElement?.removeEventListener('mousedown', this.onMouseDown);
    }
    this.meshGroup.removeFromParent();
    this.capsuleGeometry.dispose();
    this.capsuleMaterial.dispose();
  }
}

export interface PlayerSessionOptions {
  readonly physics: PhysicsWorldHandle;
  readonly worldGroup: THREE.Group;
  readonly parkedTaxis: ParkedTaxiManager;
  readonly domElement?: HTMLElement | null;
  readonly enableKeyboard?: boolean;
  readonly initialMode?: 'on_foot' | 'driving';
}

/**
 * Coordinates player mode transitions (`on_foot` <-> `driving` via `F`),
 * spawning beside Gateway of India's parked taxi and exiting to the left kerb.
 */
export class PlayerSessionController {
  readonly physics: PhysicsWorldHandle;
  readonly worldGroup: THREE.Group;
  readonly parkedTaxis: ParkedTaxiManager;
  readonly onFoot: OnFootController;

  private mode: 'on_foot' | 'driving' | 'fly' = 'on_foot';
  private activeVehicle: VehicleController | null = null;
  private activeParkedTaxiId: string | null = null;
  private actionKeyMatcher: KeyActionMatcher | null = null;
  private readonly enableKeyboard: boolean;

  private readonly onFootTelemetry: {
    mode: 'on_foot' | 'driving' | 'fly';
    speedKph: number;
    gear: number;
    steeringRad: number;
    handbrake: boolean;
    headlightsOn: boolean;
    cameraMode: 'chase' | 'hood' | 'bumper';
    nearestTaxiDistM: number | null;
  } = {
    mode: 'on_foot',
    speedKph: 0,
    gear: 0,
    steeringRad: 0,
    handbrake: false,
    headlightsOn: false,
    cameraMode: 'chase',
    nearestTaxiDistM: null,
  };

  constructor(options: PlayerSessionOptions) {
    this.physics = options.physics;
    this.worldGroup = options.worldGroup;
    this.parkedTaxis = options.parkedTaxis;
    this.enableKeyboard = options.enableKeyboard ?? true;

    const firstTaxi = this.parkedTaxis.entries[0];
    const spawnX = firstTaxi ? firstTaxi.x + 3.6 : 439.2;
    const spawnZ = firstTaxi ? firstTaxi.z + 1.0 : 3664.5;
    const spawnYaw = firstTaxi ? Math.atan2(spawnX - firstTaxi.x, spawnZ - firstTaxi.z) : 0.8;

    this.onFoot = new OnFootController({
      physics: this.physics,
      domElement: options.domElement,
      spawnX,
      spawnY: 0,
      spawnZ,
      spawnYawRad: spawnYaw,
      enableInput: this.enableKeyboard,
    });
    this.worldGroup.add(this.onFoot.meshGroup);

    if (options.initialMode === 'driving' && firstTaxi) {
      this.enterTaxiEntry(
        firstTaxi.id,
        firstTaxi.x,
        firstTaxi.y,
        firstTaxi.z,
        firstTaxi.headingRad,
      );
    }

    if (this.enableKeyboard && typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onKeyDown);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) {
      return;
    }
    const isEnterExit = this.actionKeyMatcher
      ? this.actionKeyMatcher('enterExit', event.code)
      : event.code === 'KeyF';
    if (!isEnterExit) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
    ) {
      return;
    }
    this.toggleEnterExit();
  };

  setActionKeyMatcher(matcher: KeyActionMatcher | null): void {
    this.actionKeyMatcher = matcher;
    this.onFoot.setActionKeyMatcher(matcher);
    this.activeVehicle?.setActionKeyMatcher(matcher);
  }

  /**
   * Teleport the player (and active vehicle if driving) to a target pose safely.
   */
  teleportTo(x: number, z: number, headingRad: number): void {
    this.physics.setFocusPosition(x, z);
    const groundHit = this.physics.raycastGround(x, z, 200);
    if (this.mode === 'driving' && this.activeVehicle) {
      const y = groundHit ? groundHit.y + VEHICLE_GROUND_CLEARANCE_M : VEHICLE_GROUND_CLEARANCE_M;
      const body = this.activeVehicle.chassis.body;
      body.setTranslation({ x, y, z }, true);
      const halfYaw = headingRad * 0.5;
      body.setRotation({ x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.activeVehicle.model.root.position.set(x, y, z);
      this.activeVehicle.model.root.rotation.set(0, headingRad, 0);
    } else {
      const y = groundHit ? groundHit.y : 0;
      this.onFoot.setPose(x, y, z, headingRad);
    }
  }

  getMode(): 'on_foot' | 'driving' | 'fly' {
    return this.mode;
  }

  getActiveVehicle(): VehicleController | null {
    return this.activeVehicle;
  }

  /**
   * Recommended camera near plane for the active player mode and camera preset:
   * `0.2` in hood/cockpit camera (prevents dashboard Z-clipping), `0.5` for chase/bumper/on-foot.
   */
  getRecommendedNearPlane(): number {
    if (this.mode === 'driving' && this.activeVehicle) {
      return this.activeVehicle.getRecommendedNearPlane();
    }
    return 0.5;
  }

  enterTaxiEntry(
    id: string,
    x: number,
    y: number,
    z: number,
    headingRad: number,
  ): VehicleController {
    if (this.activeVehicle) {
      this.activeVehicle.dispose();
      this.activeVehicle = null;
    }
    const profile = VEHICLE_PROFILES.taxi;
    const isEnvFlat = Boolean(
      (this.physics as { isEnvFlatMode?: () => boolean }).isEnvFlatMode?.(),
    );
    const fromY = isEnvFlat ? Math.max(y + 3.5, 4.0) : Math.max(y + 4, 80);
    const groundHit = this.physics.raycastGround(x, z, fromY);
    const spawnY = groundHit
      ? groundHit.y + VEHICLE_GROUND_CLEARANCE_M
      : Math.max(y, VEHICLE_GROUND_CLEARANCE_M);

    const chassis = this.physics.createVehicleChassis({ x, y: spawnY, z }, headingRad, profile);
    const model = createTaxiModel(this.parkedTaxis.shared, profile);
    model.root.position.set(x, spawnY, z);
    model.root.rotation.set(0, headingRad, 0);
    this.worldGroup.add(model.root);

    const controller = new VehicleController({
      physics: this.physics,
      chassis,
      model,
      profile,
      enableKeyboard: this.enableKeyboard,
      initiallyActive: true,
    });

    this.parkedTaxis.hideForDriving(id);
    this.activeParkedTaxiId = id;
    controller.setActionKeyMatcher(this.actionKeyMatcher);
    this.activeVehicle = controller;
    this.mode = 'driving';
    this.onFoot.setActive(false);
    return controller;
  }

  /**
   * Toggle between on-foot and driving modes (`F`).
   * Entering requires a parked taxi within 5 m; exiting places the player on the left kerb.
   */
  toggleEnterExit(): boolean {
    if (this.mode === 'driving' && this.activeVehicle) {
      const pos = this.activeVehicle.chassis.body.translation();
      const yaw = this.activeVehicle.getHeadingRad();
      const exitPose = computeLeftKerbExitPose(pos, yaw, this.activeVehicle.profile, this.physics);

      const parkedId = this.activeParkedTaxiId ?? 'taxi-gateway';
      this.activeVehicle.dispose();
      this.activeVehicle = null;
      this.activeParkedTaxiId = null;

      this.parkedTaxis.parkAt(parkedId, pos.x, pos.y, pos.z, yaw);
      this.onFoot.setPose(exitPose.x, exitPose.y, exitPose.z, exitPose.yawRad);
      this.onFoot.setActive(true);
      this.mode = 'on_foot';
      return true;
    }

    if (this.mode === 'on_foot') {
      const match = this.parkedTaxis.findNearest(
        this.onFoot.position.x,
        this.onFoot.position.z,
        5.0,
      );
      if (!match) {
        return false;
      }
      this.enterTaxiEntry(
        match.entry.id,
        match.entry.x,
        match.entry.y,
        match.entry.z,
        match.entry.headingRad,
      );
      return true;
    }

    return false;
  }

  update(dtSec: number, camera: THREE.PerspectiveCamera, nightFactor = 0): void {
    this.parkedTaxis.snapToGround(this.physics);
    this.parkedTaxis.setNightLights(nightFactor);

    if (this.mode === 'driving' && this.activeVehicle) {
      const pos = this.activeVehicle.chassis.body.translation();
      this.physics.setFocusPosition(pos.x, pos.z);
      this.activeVehicle.updateRender(
        dtSec,
        this.physics.getInterpolationAlpha(),
        camera,
        true,
        nightFactor,
      );
    } else if (this.mode === 'on_foot') {
      this.physics.setFocusPosition(this.onFoot.position.x, this.onFoot.position.z);
      this.onFoot.update(dtSec, camera);
    }
  }

  getTelemetry(): DriveTelemetry {
    if (this.mode === 'driving' && this.activeVehicle) {
      return this.activeVehicle.getTelemetry(null);
    }
    const match = this.parkedTaxis.findNearest(
      this.onFoot.position.x,
      this.onFoot.position.z,
      25.0,
    );
    this.onFootTelemetry.mode = this.mode;
    this.onFootTelemetry.nearestTaxiDistM = match ? match.distanceM : null;
    return this.onFootTelemetry;
  }

  dispose(): void {
    if (this.enableKeyboard && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onKeyDown);
    }
    this.activeVehicle?.dispose();
    this.activeVehicle = null;
    this.onFoot.dispose();
  }
}
