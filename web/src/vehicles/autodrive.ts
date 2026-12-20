import * as THREE from 'three';
import type { AutodriveRoute, AutodriveWaypoint } from '../core/worldInterfaces.ts';
import type { VehicleController } from './vehicleController.ts';

export function wrapAnglePi(angleRad: number): number {
  let a = angleRad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export interface PurePursuitOutput {
  steer: number;
  throttle: number;
  brakeOrReverse: number;
  handbrake: boolean;
  targetSpeedKph: number;
  headingErrorRad: number;
  lookaheadX: number;
  lookaheadZ: number;
  nextWaypointIndex: number;
}

/**
 * Compute pure-pursuit steering and throttle/brake commands (zero heap allocations).
 * Positive steer turns +z forward toward +x (left).
 */
export function computePurePursuitControl(
  posX: number,
  posZ: number,
  headingRad: number,
  speedMps: number,
  waypoints: readonly AutodriveWaypoint[],
  currentWaypointIndex: number,
  maxSteerRad: number,
  out: PurePursuitOutput,
): PurePursuitOutput {
  if (waypoints.length === 0) {
    out.steer = 0;
    out.throttle = 0;
    out.brakeOrReverse = 1;
    out.handbrake = true;
    out.targetSpeedKph = 0;
    out.headingErrorRad = 0;
    out.lookaheadX = posX;
    out.lookaheadZ = posZ;
    out.nextWaypointIndex = 0;
    return out;
  }

  let idx = Math.max(0, Math.min(currentWaypointIndex, waypoints.length - 1));
  const advanceRadiusSq = 14 * 14;
  while (idx < waypoints.length - 1) {
    const wp = waypoints[idx]!;
    const dx = wp.x - posX;
    const dz = wp.z - posZ;
    if (dx * dx + dz * dz <= advanceRadiusSq) {
      idx += 1;
    } else {
      break;
    }
  }

  const lookaheadDist = Math.max(8, Math.min(22, 8 + Math.abs(speedMps) * 0.65));
  let targetIdx = idx;
  let accumDist = 0;
  let prevX = posX;
  let prevZ = posZ;
  let targetX = waypoints[idx]!.x;
  let targetZ = waypoints[idx]!.z;

  while (targetIdx < waypoints.length) {
    const wp = waypoints[targetIdx]!;
    const segDx = wp.x - prevX;
    const segDz = wp.z - prevZ;
    const segLen = Math.hypot(segDx, segDz);
    if (accumDist + segLen >= lookaheadDist || targetIdx === waypoints.length - 1) {
      const rem = Math.max(0, lookaheadDist - accumDist);
      const t = segLen > 0.001 ? Math.min(1, rem / segLen) : 1;
      targetX = prevX + segDx * t;
      targetZ = prevZ + segDz * t;
      break;
    }
    accumDist += segLen;
    prevX = wp.x;
    prevZ = wp.z;
    targetIdx += 1;
  }

  const toTargetX = targetX - posX;
  const toTargetZ = targetZ - posZ;
  const distToTarget = Math.hypot(toTargetX, toTargetZ);
  const desiredYaw = distToTarget > 0.05 ? Math.atan2(toTargetX, toTargetZ) : headingRad;
  const headingError = wrapAnglePi(desiredYaw - headingRad);

  const steer = Math.max(-1, Math.min(1, headingError / Math.max(maxSteerRad * 0.85, 0.15)));

  const baseSpeedKph = waypoints[idx]?.speedKph ?? 35;
  const turnFactor = Math.max(0.38, 1 - Math.abs(headingError) * 0.65);
  const targetSpeedKph = baseSpeedKph * turnFactor;
  const targetSpeedMps = targetSpeedKph / 3.6;

  const speedErr = targetSpeedMps - speedMps;
  let throttle = 0;
  let brakeOrReverse = 0;
  if (speedErr > 0.4) {
    throttle = Math.min(1, speedErr * 0.28 + 0.2);
  } else if (speedErr < -2.2) {
    brakeOrReverse = Math.min(1, (-speedErr - 2.0) * 0.22);
  }

  out.steer = steer;
  out.throttle = throttle;
  out.brakeOrReverse = brakeOrReverse;
  out.handbrake = false;
  out.targetSpeedKph = targetSpeedKph;
  out.headingErrorRad = headingError;
  out.lookaheadX = targetX;
  out.lookaheadZ = targetZ;
  out.nextWaypointIndex = idx;
  return out;
}

export interface AutodriveStats {
  readonly stuckSec: number;
  readonly tunnelCount: number;
  readonly flyOffCount: number;
  readonly waypointIndex: number;
  readonly totalWaypoints: number;
  readonly distanceTraveledM: number;
  readonly completed: boolean;
}

/**
 * Pure-pursuit autonomous route driver for M3 corridor benchmarks and soak tests.
 */
export class AutodriveController {
  readonly route: AutodriveRoute;
  private readonly vehicle: VehicleController;
  private readonly loopRoute: boolean;

  private waypointIndex = 0;
  private stuckSec = 0;
  private recoveryTimerSec = 0;
  private tunnelCount = 0;
  private flyOffCount = 0;
  private tunnelCooldownSec = 0;
  private flyOffCooldownSec = 0;
  private distanceTraveledM = 0;
  private prevX: number;
  private prevZ: number;
  private completed = false;

  private readonly pursuitOut: PurePursuitOutput = {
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
  private readonly scratchUpVec = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();

  constructor(vehicle: VehicleController, route: AutodriveRoute, loopRoute = true) {
    this.vehicle = vehicle;
    this.route = route;
    this.loopRoute = loopRoute;
    const pos = vehicle.chassis.body.translation();
    this.prevX = pos.x;
    this.prevZ = pos.z;
  }

  update(dtSec: number): AutodriveStats {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    const body = this.vehicle.chassis.body;
    const pos = body.translation();
    const vel = body.linvel();
    const rot = body.rotation();

    const stepDist = Math.hypot(pos.x - this.prevX, pos.z - this.prevZ);
    if (stepDist < 30) {
      this.distanceTraveledM += stepDist;
    }
    this.prevX = pos.x;
    this.prevZ = pos.z;

    // Anomaly counters with cooldown so a single incident isn't double-counted every frame
    if (this.tunnelCooldownSec > 0) this.tunnelCooldownSec -= dt;
    if (this.flyOffCooldownSec > 0) this.flyOffCooldownSec -= dt;

    if (pos.y < -3.0 && this.tunnelCooldownSec <= 0) {
      this.tunnelCount += 1;
      this.tunnelCooldownSec = 2.0;
    }
    if ((pos.y > 85.0 || Math.abs(vel.y) > 28.0) && this.flyOffCooldownSec <= 0) {
      this.flyOffCount += 1;
      this.flyOffCooldownSec = 2.0;
    }

    // Check rolled state
    this.scratchQuat.set(rot.x, rot.y, rot.z, rot.w);
    this.scratchUpVec.set(0, 1, 0).applyQuaternion(this.scratchQuat);
    if (this.scratchUpVec.y < 0.35) {
      this.vehicle.flipUpright();
    }

    const forwardSpeed = this.vehicle.getForwardSpeedMps();
    const heading = this.vehicle.getHeadingRad();

    computePurePursuitControl(
      pos.x,
      pos.z,
      heading,
      forwardSpeed,
      this.route.waypoints,
      this.waypointIndex,
      this.vehicle.profile.maxSteerRad,
      this.pursuitOut,
    );

    this.waypointIndex = this.pursuitOut.nextWaypointIndex;

    // Loop or mark complete at final waypoint
    const lastWp = this.route.waypoints[this.route.waypoints.length - 1];
    if (
      lastWp &&
      this.waypointIndex >= this.route.waypoints.length - 1 &&
      Math.hypot(lastWp.x - pos.x, lastWp.z - pos.z) < 16
    ) {
      if (this.loopRoute) {
        this.waypointIndex = 0;
      } else {
        this.completed = true;
      }
    }

    if (this.completed) {
      this.vehicle.setExternalInput({
        throttle: 0,
        brakeOrReverse: 1,
        steer: 0,
        handbrake: true,
      });
      return this.getStats();
    }

    // Stuck detection & automatic reverse-steer recovery
    if (this.recoveryTimerSec > 0) {
      this.recoveryTimerSec -= dt;
      this.vehicle.setExternalInput({
        throttle: 0,
        brakeOrReverse: 0.75,
        steer: -Math.sign(this.pursuitOut.steer || 1),
        handbrake: false,
      });
      return this.getStats();
    }

    if (Math.abs(forwardSpeed) < 0.8) {
      this.stuckSec += dt;
      if (this.stuckSec > 4.0) {
        this.recoveryTimerSec = 1.8;
      }
    } else if (Math.abs(forwardSpeed) > 1.5) {
      this.stuckSec = 0;
    }

    this.vehicle.setExternalInput({
      throttle: this.pursuitOut.throttle,
      brakeOrReverse: this.pursuitOut.brakeOrReverse,
      steer: this.pursuitOut.steer,
      handbrake: this.pursuitOut.handbrake,
    });

    return this.getStats();
  }

  getStats(): AutodriveStats {
    return {
      stuckSec: this.stuckSec,
      tunnelCount: this.tunnelCount,
      flyOffCount: this.flyOffCount,
      waypointIndex: this.waypointIndex,
      totalWaypoints: this.route.waypoints.length,
      distanceTraveledM: this.distanceTraveledM,
      completed: this.completed,
    };
  }
}
