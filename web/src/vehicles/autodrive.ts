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
  lateralBypassOffsetM = 0,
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

  // Apply lateral perpendicular obstacle-bypass offset when recovering around a blockage
  if (Math.abs(lateralBypassOffsetM) > 0.01) {
    const segPrev = idx > 0 ? waypoints[idx - 1]! : null;
    const segNext = waypoints[idx]!;
    const dirX = segPrev ? segNext.x - segPrev.x : targetX - posX;
    const dirZ = segPrev ? segNext.z - segPrev.z : targetZ - posZ;
    const dirLen = Math.hypot(dirX, dirZ);
    if (dirLen > 0.01) {
      const perpX = dirZ / dirLen;
      const perpZ = -dirX / dirLen;
      targetX += perpX * lateralBypassOffsetM;
      targetZ += perpZ * lateralBypassOffsetM;
    }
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
  readonly recoveryRepositions: number;
  readonly completed: boolean;
}

type RecoveryPhase = 'none' | 'reverse' | 'bypass';

/**
 * Pure-pursuit autonomous route driver for M3 corridor benchmarks and soak tests,
 * with progressive obstacle-bypass recovery and zero per-frame allocations.
 */
export class AutodriveController {
  readonly route: AutodriveRoute;
  private readonly vehicle: VehicleController;
  private readonly loopRoute: boolean;

  private waypointIndex = 0;
  private stuckSec = 0;
  private hasStuckOrigin = false;
  private stuckOriginX = 0;
  private stuckOriginZ = 0;
  private stuckOriginWp = -1;
  private consecutiveStallsAtWp = 0;
  private recoveryPhase: RecoveryPhase = 'none';
  private recoveryTimerSec = 0;
  private recoverySteer = 0;
  private lateralBypassM = 0;
  private recoveryRepositions = 0;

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
  private readonly scratchSnapPos = { x: 0, y: 0, z: 0 };
  private readonly scratchSnapQuat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly scratchZeroVec = { x: 0, y: 0, z: 0 };
  private readonly statsSnapshot: {
    stuckSec: number;
    tunnelCount: number;
    flyOffCount: number;
    waypointIndex: number;
    totalWaypoints: number;
    distanceTraveledM: number;
    recoveryRepositions: number;
    completed: boolean;
  };

  constructor(vehicle: VehicleController, route: AutodriveRoute, loopRoute = true) {
    this.vehicle = vehicle;
    this.route = route;
    this.loopRoute = loopRoute;
    const pos = vehicle.chassis.body.translation();
    this.prevX = pos.x;
    this.prevZ = pos.z;
    this.statsSnapshot = {
      stuckSec: 0,
      tunnelCount: 0,
      flyOffCount: 0,
      waypointIndex: 0,
      totalWaypoints: route.waypoints.length,
      distanceTraveledM: 0,
      recoveryRepositions: 0,
      completed: false,
    };
  }

  private repositionToNextClearWaypoint(posX: number, posY: number, posZ: number): void {
    const waypoints = this.route.waypoints;
    if (waypoints.length === 0) {
      return;
    }

    let nextIdx = this.waypointIndex + 1;
    if (nextIdx < waypoints.length - 1) {
      const candidate = waypoints[nextIdx]!;
      if (Math.hypot(candidate.x - posX, candidate.z - posZ) < 12) {
        nextIdx += 1;
      }
    }
    if (nextIdx >= waypoints.length) {
      if (this.loopRoute) {
        nextIdx = 0;
      } else {
        this.completed = true;
        return;
      }
    }

    const wp = waypoints[nextIdx]!;
    const hit = this.vehicle.physics.raycastGround(wp.x, wp.z, 200);
    const targetY = hit ? hit.y + 0.72 : Math.max(posY + 0.5, 1.0);

    let dirX = 0;
    let dirZ = 1;
    if (nextIdx + 1 < waypoints.length) {
      const nxt = waypoints[nextIdx + 1]!;
      dirX = nxt.x - wp.x;
      dirZ = nxt.z - wp.z;
    } else if (nextIdx > 0) {
      const prv = waypoints[nextIdx - 1]!;
      dirX = wp.x - prv.x;
      dirZ = wp.z - prv.z;
    }
    const roadYaw = Math.hypot(dirX, dirZ) > 0.01 ? Math.atan2(dirX, dirZ) : 0;

    const body = this.vehicle.chassis.body;
    this.scratchSnapPos.x = wp.x;
    this.scratchSnapPos.y = targetY;
    this.scratchSnapPos.z = wp.z;
    body.setTranslation(this.scratchSnapPos, true);

    const halfYaw = roadYaw * 0.5;
    this.scratchSnapQuat.x = 0;
    this.scratchSnapQuat.y = Math.sin(halfYaw);
    this.scratchSnapQuat.z = 0;
    this.scratchSnapQuat.w = Math.cos(halfYaw);
    body.setRotation(this.scratchSnapQuat, true);
    body.setLinvel(this.scratchZeroVec, true);
    body.setAngvel(this.scratchZeroVec, true);

    this.vehicle.physics.setFocusPosition(wp.x, wp.z);
    this.waypointIndex = nextIdx;
    this.prevX = wp.x;
    this.prevZ = wp.z;
    this.recoveryRepositions += 1;

    this.stuckSec = 0;
    this.hasStuckOrigin = false;
    this.stuckOriginWp = -1;
    this.consecutiveStallsAtWp = 0;
    this.recoveryPhase = 'none';
    this.recoveryTimerSec = 0;
    this.lateralBypassM = 0;
  }

  private startNextRecoveryAttempt(posX: number, posY: number, posZ: number): boolean {
    if (!this.hasStuckOrigin) {
      this.hasStuckOrigin = true;
      this.stuckOriginX = posX;
      this.stuckOriginZ = posZ;
      this.stuckOriginWp = this.waypointIndex;
    }
    this.consecutiveStallsAtWp += 1;

    if (this.consecutiveStallsAtWp === 1) {
      // Attempt 1: reverse 2.0 s steering right (+1), then +3.5 m lateral bypass for 3.5 s
      this.recoveryPhase = 'reverse';
      this.recoveryTimerSec = 2.0;
      this.recoverySteer = 1;
      this.lateralBypassM = 3.5;
      return false;
    }

    if (this.consecutiveStallsAtWp === 2) {
      // Attempt 2: reverse 2.4 s steering left (-1), then -4.5 m opposite lateral bypass for 3.5 s
      this.recoveryPhase = 'reverse';
      this.recoveryTimerSec = 2.4;
      this.recoverySteer = -1;
      this.lateralBypassM = -4.5;
      return false;
    }

    // Attempt >= 3: truly blocked M1 building/road overlap -> clean waypoint reposition
    this.repositionToNextClearWaypoint(posX, posY, posZ);
    return true;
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
      this.recoveryPhase === 'bypass' ? this.lateralBypassM : 0,
    );

    this.waypointIndex = this.pursuitOut.nextWaypointIndex;

    // Reset stuck origin & counters ONLY when waypoint advances AND vehicle clears > 6 m
    if (this.hasStuckOrigin) {
      const distFromOrigin = Math.hypot(pos.x - this.stuckOriginX, pos.z - this.stuckOriginZ);
      if (this.waypointIndex > this.stuckOriginWp && distFromOrigin > 6.0) {
        this.hasStuckOrigin = false;
        this.stuckOriginWp = -1;
        this.consecutiveStallsAtWp = 0;
        this.stuckSec = 0;
        this.recoveryPhase = 'none';
        this.recoveryTimerSec = 0;
        this.lateralBypassM = 0;
      }
    }

    // Loop or mark complete at final waypoint
    const lastWp = this.route.waypoints[this.route.waypoints.length - 1];
    if (
      lastWp &&
      this.waypointIndex >= this.route.waypoints.length - 1 &&
      Math.hypot(lastWp.x - pos.x, lastWp.z - pos.z) < 16
    ) {
      if (this.loopRoute) {
        this.waypointIndex = 0;
        this.hasStuckOrigin = false;
        this.stuckOriginWp = -1;
        this.consecutiveStallsAtWp = 0;
        this.stuckSec = 0;
        this.recoveryPhase = 'none';
        this.lateralBypassM = 0;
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

    // Active progressive recovery: do NOT reset stuckSec until cleared > 6 m
    if (this.recoveryPhase === 'reverse') {
      this.stuckSec += dt;
      this.recoveryTimerSec -= dt;
      this.vehicle.setExternalInput({
        throttle: 0,
        brakeOrReverse: 0.78,
        steer: this.recoverySteer,
        handbrake: false,
      });
      if (this.recoveryTimerSec <= 0) {
        this.recoveryPhase = 'bypass';
        this.recoveryTimerSec = 3.5;
      }
      return this.getStats();
    }

    if (this.recoveryPhase === 'bypass') {
      this.stuckSec += dt;
      this.recoveryTimerSec -= dt;
      this.vehicle.setExternalInput({
        throttle: Math.max(this.pursuitOut.throttle, 0.55),
        brakeOrReverse: 0,
        steer: this.pursuitOut.steer,
        handbrake: false,
      });
      if (this.recoveryTimerSec <= 0) {
        this.recoveryPhase = 'none';
        this.lateralBypassM = 0;
        // If still stalled/blocked at end of bypass attempt, escalate immediately
        if (Math.abs(forwardSpeed) < 1.2 || this.hasStuckOrigin) {
          this.startNextRecoveryAttempt(pos.x, pos.y, pos.z);
        }
      }
      return this.getStats();
    }

    // Detect stall and preserve stuckOrigin until cleared > 6 m (once recovery starts)
    if (Math.abs(forwardSpeed) < 0.8) {
      this.stuckSec += dt;
      if (!this.hasStuckOrigin) {
        this.hasStuckOrigin = true;
        this.stuckOriginX = pos.x;
        this.stuckOriginZ = pos.z;
        this.stuckOriginWp = this.waypointIndex;
      }
      if (this.stuckSec > 3.0) {
        this.startNextRecoveryAttempt(pos.x, pos.y, pos.z);
        return this.getStats();
      }
    } else if (this.consecutiveStallsAtWp === 0 && Math.abs(forwardSpeed) > 1.5) {
      this.stuckSec = 0;
      this.hasStuckOrigin = false;
      this.stuckOriginWp = -1;
    } else if (this.hasStuckOrigin) {
      // Keep counting true stuckSec while still recovering within 6 m / same waypoint
      this.stuckSec += dt;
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
    this.statsSnapshot.stuckSec = this.stuckSec;
    this.statsSnapshot.tunnelCount = this.tunnelCount;
    this.statsSnapshot.flyOffCount = this.flyOffCount;
    this.statsSnapshot.waypointIndex = this.waypointIndex;
    this.statsSnapshot.totalWaypoints = this.route.waypoints.length;
    this.statsSnapshot.distanceTraveledM = this.distanceTraveledM;
    this.statsSnapshot.recoveryRepositions = this.recoveryRepositions;
    this.statsSnapshot.completed = this.completed;
    return this.statsSnapshot;
  }
}
