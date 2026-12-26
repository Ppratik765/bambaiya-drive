import * as THREE from 'three';
import type { PedestrianSystemHandle } from '../pedestrians/types.ts';
import type { TrafficSystemHandle } from '../traffic/types.ts';
import type { ParkedTaxiManager } from '../vehicles/parkedTaxis.ts';
import type { PlayerSessionController } from '../vehicles/playerMode.ts';
import type { TaxiVehicleModel } from '../vehicles/taxiModel.ts';
import { MAX_TRAFFIC_BUDGET } from '../traffic/types.ts';

interface UniformRef<T> {
  value: T;
}

/**
 * Subset of `flyaroundbkk` global uniforms (`E.G`) consumed by `EnvActorsBridge`.
 */
export interface EnvActorUniforms {
  readonly uSun: UniformRef<THREE.Vector3>;
  readonly uSunCol: UniformRef<THREE.Vector3>;
  readonly uSkyCol: UniformRef<THREE.Vector3>;
  readonly uGndCol: UniformRef<THREE.Vector3>;
  readonly uNight: UniformRef<number>;
  readonly uWet: UniformRef<number>;
  readonly uRain: UniformRef<number>;
  readonly uFlash: UniformRef<number>;
  readonly uCam: UniformRef<THREE.Vector3>;
  readonly tLoc: UniformRef<THREE.Texture | null>;
  readonly uLocA: UniformRef<readonly THREE.Vector4[]>;
  readonly uLocB: UniformRef<readonly THREE.Vector4[]>;
}

/**
 * Shadow-caster mesh metadata read by `flyaroundbkk/js/shadows.js`.
 */
interface FlyaroundShadowMesh extends THREE.Mesh {
  grain?: number;
}

/**
 * Shadow-caster instanced mesh metadata read by `flyaroundbkk/js/shadows.js`.
 */
interface FlyaroundShadowInstancedMesh extends THREE.InstancedMesh {
  grain?: number;
}

/**
 * Runtime snapshot exposed by `EnvActorsBridge` for diagnostics and unit tests.
 */
export interface EnvActorsBridgeState {
  readonly night: number;
  readonly wet: number;
  readonly rain: number;
  readonly flash: number;
  readonly localLightGain: number;
  readonly blackBodyRoughness: number;
  readonly blackBodyMetalness: number;
  readonly yellowRoofRoughness: number;
  readonly taxiSignEmissive: number;
  readonly shadowProxyCount: number;
  readonly trafficShadowInstances: number;
}

/**
 * Configuration passed to `EnvActorsBridge`.
 * Leaves `flyaroundbkk` `js/traffic.js` and `js/mod/people.js` completely untouched.
 */
export interface EnvActorsBridgeOptions {
  readonly scene: THREE.Scene;
  readonly shadowScene?: THREE.Scene | null;
  readonly uniforms: EnvActorUniforms;
  /** `[offsetX, offsetZ]` shifting Bambaiya Drive local coordinates into engine env space. */
  readonly envOffset?: readonly [number, number];
  readonly playerSession?: PlayerSessionController | null;
  readonly parkedTaxis?: ParkedTaxiManager | null;
  readonly traffic?: TrafficSystemHandle | null;
  readonly pedestrians?: PedestrianSystemHandle | null;
  /** Mount lightweight depth-only shadow-caster proxies in `shadowScene` (default `true`). */
  readonly enableShadows?: boolean;
}

const DEFAULT_BLACK_COLOR = 0x111318;
const DEFAULT_YELLOW_COLOR = 0xf5c418;
const DEFAULT_TRAFFIC_COLOR = 0xffffff;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function isTaxiVehicleModel(model: unknown): model is TaxiVehicleModel {
  return (
    typeof model === 'object' &&
    model !== null &&
    typeof (model as TaxiVehicleModel).setEnvironmentState === 'function'
  );
}

/**
 * Bridges Bambaiya Drive's player taxi, parked taxis, ambient traffic, and pedestrians
 * to `flyaroundbkk`'s `E.scene`, `E.shadowScene`, and `E.G` uniforms without starting any
 * vendored traffic or crowd simulation.
 *
 * Zero per-frame heap allocations; all shadow proxies and helper materials are cleanly
 * removed and disposed in `dispose()`.
 */
export class EnvActorsBridge {
  private readonly shadowScene: THREE.Scene | null;
  private readonly uniforms: EnvActorUniforms;
  private readonly envOffsetX: number;
  private readonly envOffsetZ: number;
  private readonly playerSession: PlayerSessionController | null;
  private readonly parkedTaxis: ParkedTaxiManager | null;
  private readonly traffic: TrafficSystemHandle | null;
  private readonly pedestrians: PedestrianSystemHandle | null;
  private readonly enableShadows: boolean;

  // Lightweight depth-only shadow proxies mounted directly in E.shadowScene.
  private readonly shadowProxyMat: THREE.MeshBasicMaterial | null;
  private readonly taxiShadowGeom: THREE.BoxGeometry | null;
  private readonly playerShadowProxy: FlyaroundShadowMesh | null;
  private readonly parkedShadowProxies: FlyaroundShadowMesh[] = [];
  private readonly trafficShadowProxy: FlyaroundShadowInstancedMesh | null;

  // Reusable scratch objects (zero per-frame allocations).
  private readonly baseBlackColor = new THREE.Color(DEFAULT_BLACK_COLOR);
  private readonly baseYellowColor = new THREE.Color(DEFAULT_YELLOW_COLOR);
  private readonly baseTrafficColor = new THREE.Color(DEFAULT_TRAFFIC_COLOR);
  private readonly flashTint = new THREE.Color(0xa9c2ff);
  private readonly nightWarmTint = new THREE.Color(0xffbe7a);
  private readonly hazeTint = new THREE.Color(0x94a3b8);
  private readonly scratchColor = new THREE.Color();
  private readonly scratchMatrix = new THREE.Matrix4();
  private readonly scratchLocalPos = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly scratchScale = new THREE.Vector3(1, 1, 1);

  private readonly state: {
    night: number;
    wet: number;
    rain: number;
    flash: number;
    localLightGain: number;
    blackBodyRoughness: number;
    blackBodyMetalness: number;
    yellowRoofRoughness: number;
    taxiSignEmissive: number;
    shadowProxyCount: number;
    trafficShadowInstances: number;
  } = {
    night: 0,
    wet: 0,
    rain: 0,
    flash: 0,
    localLightGain: 0,
    blackBodyRoughness: 0.24,
    blackBodyMetalness: 0.38,
    yellowRoofRoughness: 0.28,
    taxiSignEmissive: 0.45,
    shadowProxyCount: 0,
    trafficShadowInstances: 0,
  };

  private disposed = false;

  constructor(options: EnvActorsBridgeOptions) {
    this.shadowScene = options.shadowScene ?? null;
    this.uniforms = options.uniforms;
    this.envOffsetX = options.envOffset?.[0] ?? 0;
    this.envOffsetZ = options.envOffset?.[1] ?? 0;
    this.playerSession = options.playerSession ?? null;
    this.parkedTaxis = options.parkedTaxis ?? null;
    this.traffic = options.traffic ?? null;
    this.pedestrians = options.pedestrians ?? null;
    this.enableShadows = options.enableShadows !== false && this.shadowScene !== null;

    if (this.enableShadows && this.shadowScene) {
      this.shadowProxyMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        side: THREE.FrontSide,
      });
      this.taxiShadowGeom = new THREE.BoxGeometry(1.72, 1.38, 3.88);
      this.taxiShadowGeom.translate(0, 0.08, 0);

      // Active player taxi proxy
      const playerProxy: FlyaroundShadowMesh = new THREE.Mesh(
        this.taxiShadowGeom,
        this.shadowProxyMat,
      );
      playerProxy.name = 'bambaiya-shadow-player-taxi';
      playerProxy.visible = false;
      playerProxy.frustumCulled = false;
      playerProxy.matrixAutoUpdate = false;
      playerProxy.grain = 2.0;
      this.shadowScene.add(playerProxy);
      this.playerShadowProxy = playerProxy;

      // Parked taxi proxies
      if (this.parkedTaxis) {
        for (let i = 0; i < this.parkedTaxis.entries.length; i += 1) {
          const proxy: FlyaroundShadowMesh = new THREE.Mesh(
            this.taxiShadowGeom,
            this.shadowProxyMat,
          );
          proxy.name = `bambaiya-shadow-parked-taxi-${i}`;
          proxy.visible = false;
          proxy.frustumCulled = false;
          proxy.matrixAutoUpdate = false;
          proxy.grain = 2.0;
          this.shadowScene.add(proxy);
          this.parkedShadowProxies.push(proxy);
        }
      }

      // Single instanced shadow proxy covering all active ambient traffic vehicles
      if (this.traffic) {
        const trafficGeom = new THREE.BoxGeometry(1.78, 1.48, 4.0);
        trafficGeom.translate(0, 0.74, 0);
        const trafficProxy: FlyaroundShadowInstancedMesh = new THREE.InstancedMesh(
          trafficGeom,
          this.shadowProxyMat,
          MAX_TRAFFIC_BUDGET,
        );
        trafficProxy.name = 'bambaiya-shadow-traffic';
        trafficProxy.count = 0;
        trafficProxy.frustumCulled = false;
        trafficProxy.matrixAutoUpdate = false;
        trafficProxy.grain = 2.5;
        this.shadowScene.add(trafficProxy);
        this.trafficShadowProxy = trafficProxy;
      } else {
        this.trafficShadowProxy = null;
      }
    } else {
      this.shadowProxyMat = null;
      this.taxiShadowGeom = null;
      this.playerShadowProxy = null;
      this.trafficShadowProxy = null;
    }

    this.state.shadowProxyCount =
      (this.playerShadowProxy ? 1 : 0) +
      this.parkedShadowProxies.length +
      (this.trafficShadowProxy ? 1 : 0);

    // Push initial state immediately so the first rendered frame matches engine uniforms.
    this.update(0);
  }

  /**
   * Estimate whether the camera sits inside a lit street/quarter using `uLocA`/`uLocB`
   * coverage (zero GPU readbacks, zero allocations).
   */
  private computeLocalLightGain(): number {
    const tLoc = this.uniforms.tLoc.value;
    if (!tLoc) return 0;
    const cam = this.uniforms.uCam.value;
    const locA = this.uniforms.uLocA.value;
    const locB = this.uniforms.uLocB.value;
    const count = Math.min(locA.length, locB.length);
    for (let i = 0; i < count; i += 1) {
      const a = locA[i]!;
      const b = locB[i]!;
      if (b.z <= 0 || b.w <= 0) continue;
      const u = (cam.x - a.x) * a.z;
      const v = (cam.z - a.y) * a.w;
      if (u > 0 && u < 1 && v > 0 && v < 1) {
        return i < 3 ? 1.0 : 0.55;
      }
    }
    return 0;
  }

  /**
   * Sync actor material shading, light pools, wet streaks, pedestrian uniforms,
   * and `E.shadowScene` caster proxies from `E.G`. Zero per-frame heap allocations.
   */
  update(_dtSec: number): void {
    if (this.disposed) return;

    const u = this.uniforms;
    const night = clamp01(u.uNight.value);
    const wet = clamp01(u.uWet.value);
    const rain = clamp01(u.uRain.value);
    const flash = clamp01(u.uFlash.value);
    const localLightGain = night * this.computeLocalLightGain();

    const sunCol = u.uSunCol.value;
    const skyCol = u.uSkyCol.value;
    const gndCol = u.uGndCol.value;
    const cam = u.uCam.value;

    // 1. Update shared kaali-peeli taxi materials (player + parked taxis).
    const shared = this.parkedTaxis?.getSharedResources();
    const blackRough = Math.max(0.08, 0.24 - wet * 0.14);
    const blackMetal = Math.min(0.62, 0.38 + wet * 0.18);
    const yellowRough = Math.max(0.1, 0.28 - wet * 0.14);
    const signEmissive = 0.28 + night * 2.12 + rain * 0.35;

    if (shared) {
      // Wetness deepens diffuse slightly while sharpening specular clearcoat sheen.
      const wetDarken = 1.0 - wet * 0.18;
      // Subtle night ambient lift + local sodium glow so black lower panels stay legible.
      const nightLift = night * (0.04 + localLightGain * 0.05);

      shared.blackBodyMat.color.copy(this.baseBlackColor).multiplyScalar(wetDarken);
      shared.blackBodyMat.color.offsetHSL(0, 0, nightLift);
      if (flash > 0.005) {
        shared.blackBodyMat.color.lerp(this.flashTint, flash * 0.18);
      }
      shared.blackBodyMat.roughness = blackRough;
      shared.blackBodyMat.metalness = blackMetal;
      shared.blackBodyMat.envMapIntensity = 1.0 + wet * 0.35 - night * 0.22 + flash * 0.45;
      shared.blackBodyMat.emissive.copy(flash > 0.05 ? this.flashTint : this.nightWarmTint);
      shared.blackBodyMat.emissiveIntensity = flash > 0.05 ? flash * 0.16 : localLightGain * 0.04;

      shared.yellowRoofMat.color.copy(this.baseYellowColor).multiplyScalar(1.0 - wet * 0.1);
      if (flash > 0.005) {
        shared.yellowRoofMat.color.lerp(this.flashTint, flash * 0.12);
      }
      shared.yellowRoofMat.roughness = yellowRough;
      shared.yellowRoofMat.metalness = 0.12 + wet * 0.12;
      shared.yellowRoofMat.envMapIntensity = 1.0 + wet * 0.28 - night * 0.18 + flash * 0.35;
      shared.yellowRoofMat.emissive.copy(flash > 0.05 ? this.flashTint : this.nightWarmTint);
      shared.yellowRoofMat.emissiveIntensity = flash > 0.05 ? flash * 0.14 : localLightGain * 0.03;

      shared.chromeMat.roughness = Math.max(0.08, 0.16 - wet * 0.06);
      shared.chromeMat.envMapIntensity = 1.05 + wet * 0.25 + flash * 0.4;
      shared.tintedGlassMat.roughness = Math.max(0.04, 0.1 - wet * 0.05);
      shared.tireMat.roughness = Math.max(0.45, 0.88 - wet * 0.34);
      shared.taxiSignMat.emissiveIntensity = signEmissive;
    }

    // 2. Drive light pools & wet-street reflection streaks on player and parked taxis.
    this.parkedTaxis?.setEnvironmentState(night, wet, rain, flash);
    const activeVehicle = this.playerSession?.getActiveVehicle() ?? null;
    if (activeVehicle && isTaxiVehicleModel(activeVehicle.model)) {
      activeVehicle.model.setEnvironmentState(night, wet, rain, flash);
    }

    // 3. Sync ambient traffic materials (wetness, night balance, lightning flash, distance haze).
    const trafficBatches = this.traffic?.getRenderBatches?.() ?? null;
    if (trafficBatches) {
      const bodyMat = trafficBatches.bodyMaterial;
      bodyMat.roughness = Math.max(0.14, 0.42 - wet * 0.24);
      bodyMat.metalness = Math.min(0.48, 0.22 + wet * 0.18);

      const skyNorm = clamp01(Math.max(skyCol.x, skyCol.y, skyCol.z, 0.08));
      this.scratchColor.setRGB(
        clamp01(skyCol.x / skyNorm),
        clamp01(skyCol.y / skyNorm),
        clamp01(skyCol.z / skyNorm),
      );
      bodyMat.color.copy(this.baseTrafficColor).multiplyScalar(1.0 - wet * 0.16);
      if (flash > 0.005) {
        bodyMat.color.lerp(this.flashTint, flash * 0.2);
      }
      bodyMat.emissive.copy(flash > 0.05 ? this.flashTint : this.nightWarmTint);
      bodyMat.emissiveIntensity =
        flash > 0.05 ? flash * 0.18 : night * (0.04 + localLightGain * 0.06);

      trafficBatches.signalStructureMaterial.roughness = Math.max(0.24, 0.56 - wet * 0.26);
    }

    // 4. Sync pedestrian ShaderMaterial uniforms (sun, sky, gnd, night, wet, flash, aerial haze).
    const pedBundle = this.pedestrians?.getMeshBundle?.() ?? null;
    if (pedBundle) {
      const pu = pedBundle.material.uniforms;
      const sunLen = Math.max(sunCol.x, sunCol.y, sunCol.z, 1e-4);
      const skyLen = Math.max(skyCol.x, skyCol.y, skyCol.z, 1e-4);
      const gndLen = Math.max(gndCol.x, gndCol.y, gndCol.z, 1e-4);

      if (pu.uSunDir) (pu.uSunDir.value as THREE.Vector3).copy(u.uSun.value);
      if (pu.uSunCol) {
        (pu.uSunCol.value as THREE.Vector3).set(
          Math.min(1.5, sunCol.x / Math.max(1, sunLen * 0.65)),
          Math.min(1.5, sunCol.y / Math.max(1, sunLen * 0.65)),
          Math.min(1.5, sunCol.z / Math.max(1, sunLen * 0.65)),
        );
      }
      if (pu.uSkyCol) {
        (pu.uSkyCol.value as THREE.Vector3).set(
          clamp01(skyCol.x / Math.max(0.5, skyLen)) * (0.55 + (1 - night) * 0.35),
          clamp01(skyCol.y / Math.max(0.5, skyLen)) * (0.55 + (1 - night) * 0.35),
          clamp01(skyCol.z / Math.max(0.5, skyLen)) * (0.55 + (1 - night) * 0.35),
        );
      }
      if (pu.uGndCol) {
        (pu.uGndCol.value as THREE.Vector3).set(
          clamp01(gndCol.x / Math.max(0.5, gndLen)) * 0.5,
          clamp01(gndCol.y / Math.max(0.5, gndLen)) * 0.5,
          clamp01(gndCol.z / Math.max(0.5, gndLen)) * 0.5,
        );
      }
      if (pu.uNight) pu.uNight.value = night;
      if (pu.uWet) pu.uWet.value = wet;
      if (pu.uFlash) pu.uFlash.value = flash;

      // Distance-based aerial haze tint driven by sky color, night, rain, and flash.
      this.hazeTint.setRGB(
        clamp01(skyCol.x * 0.45 + 0.08 + localLightGain * 0.08),
        clamp01(skyCol.y * 0.45 + 0.09 + localLightGain * 0.05),
        clamp01(skyCol.z * 0.48 + 0.12),
      );
      if (flash > 0.05) {
        this.hazeTint.lerp(this.flashTint, flash * 0.35);
      }
      if (pu.uFogColor) {
        (pu.uFogColor.value as THREE.Vector3).set(
          this.hazeTint.r,
          this.hazeTint.g,
          this.hazeTint.b,
        );
      }
      if (pu.uFogDensity) {
        pu.uFogDensity.value = 0.0008 + rain * 0.0028 + night * 0.0009;
      }
    }

    // 5. Sync lightweight shadow-caster proxies in E.shadowScene (env space).
    let trafficShadowInstances = 0;
    if (this.enableShadows && this.shadowScene) {
      if (this.playerShadowProxy) {
        if (activeVehicle) {
          const root = activeVehicle.model.root;
          this.playerShadowProxy.visible = true;
          this.playerShadowProxy.position.set(
            root.position.x + this.envOffsetX,
            root.position.y,
            root.position.z + this.envOffsetZ,
          );
          this.playerShadowProxy.quaternion.copy(root.quaternion);
          this.playerShadowProxy.scale.set(1, 1, 1);
          this.playerShadowProxy.updateMatrix();
          this.playerShadowProxy.matrixWorld.copy(this.playerShadowProxy.matrix);
        } else {
          this.playerShadowProxy.visible = false;
        }
      }

      if (this.parkedTaxis) {
        for (let i = 0; i < this.parkedShadowProxies.length; i += 1) {
          const entry = this.parkedTaxis.entries[i];
          const proxy = this.parkedShadowProxies[i]!;
          if (entry && entry.visible) {
            proxy.visible = true;
            proxy.position.set(
              entry.model.root.position.x + this.envOffsetX,
              entry.model.root.position.y,
              entry.model.root.position.z + this.envOffsetZ,
            );
            proxy.quaternion.copy(entry.model.root.quaternion);
            proxy.scale.set(1, 1, 1);
            proxy.updateMatrix();
            proxy.matrixWorld.copy(proxy.matrix);
          } else {
            proxy.visible = false;
          }
        }
      }

      if (this.trafficShadowProxy && trafficBatches) {
        const kinds = ['taxi', 'car', 'bus', 'scooter'] as const;
        for (let k = 0; k < kinds.length; k += 1) {
          const mesh = trafficBatches.vehicleMeshes[kinds[k]!];
          const scaleX = kinds[k] === 'bus' ? 1.36 : kinds[k] === 'scooter' ? 0.38 : 1.0;
          const scaleY = kinds[k] === 'bus' ? 2.1 : 1.0;
          const scaleZ = kinds[k] === 'bus' ? 2.28 : kinds[k] === 'scooter' ? 0.46 : 1.0;
          for (let i = 0; i < mesh.count && trafficShadowInstances < MAX_TRAFFIC_BUDGET; i += 1) {
            mesh.getMatrixAt(i, this.scratchMatrix);
            this.scratchMatrix.decompose(this.scratchLocalPos, this.scratchQuat, this.scratchScale);
            // Distance-cull far traffic proxies from shadow map to keep shadow cost low.
            const ex = this.scratchLocalPos.x + this.envOffsetX;
            const ez = this.scratchLocalPos.z + this.envOffsetZ;
            const dx = ex - cam.x;
            const dz = ez - cam.z;
            if (dx * dx + dz * dz > 180 * 180) continue;

            this.scratchLocalPos.x = ex;
            this.scratchLocalPos.z = ez;
            this.scratchScale.set(scaleX, scaleY, scaleZ);
            this.scratchMatrix.compose(this.scratchLocalPos, this.scratchQuat, this.scratchScale);
            this.trafficShadowProxy.setMatrixAt(trafficShadowInstances, this.scratchMatrix);
            trafficShadowInstances += 1;
          }
        }
        this.trafficShadowProxy.count = trafficShadowInstances;
        this.trafficShadowProxy.instanceMatrix.needsUpdate = true;
      }
    }

    // Update read-only diagnostics snapshot.
    this.state.night = night;
    this.state.wet = wet;
    this.state.rain = rain;
    this.state.flash = flash;
    this.state.localLightGain = localLightGain;
    this.state.blackBodyRoughness = blackRough;
    this.state.blackBodyMetalness = blackMetal;
    this.state.yellowRoofRoughness = yellowRough;
    this.state.taxiSignEmissive = signEmissive;
    this.state.trafficShadowInstances = trafficShadowInstances;
  }

  /** Read-only snapshot of latest synced uniform values and shadow proxy counts. */
  getState(): Readonly<EnvActorsBridgeState> {
    return this.state;
  }

  /** Remove all shadow proxies from `E.shadowScene`, restore materials, and dispose owned GPU resources. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.playerShadowProxy) {
      this.playerShadowProxy.removeFromParent();
    }
    for (let i = 0; i < this.parkedShadowProxies.length; i += 1) {
      this.parkedShadowProxies[i]!.removeFromParent();
    }
    this.parkedShadowProxies.length = 0;
    if (this.trafficShadowProxy) {
      this.trafficShadowProxy.removeFromParent();
      this.trafficShadowProxy.geometry.dispose();
    }
    this.taxiShadowGeom?.dispose();
    this.shadowProxyMat?.dispose();

    // Restore clean baseline taxi material defaults if shared resources are still live.
    const shared = this.parkedTaxis?.getSharedResources();
    if (shared) {
      shared.blackBodyMat.color.copy(this.baseBlackColor);
      shared.blackBodyMat.roughness = 0.24;
      shared.blackBodyMat.metalness = 0.38;
      shared.blackBodyMat.envMapIntensity = 1.0;
      shared.blackBodyMat.emissive.setHex(0x000000);
      shared.blackBodyMat.emissiveIntensity = 0;
      shared.yellowRoofMat.color.copy(this.baseYellowColor);
      shared.yellowRoofMat.roughness = 0.28;
      shared.yellowRoofMat.metalness = 0.12;
      shared.yellowRoofMat.envMapIntensity = 1.0;
      shared.yellowRoofMat.emissive.setHex(0x000000);
      shared.yellowRoofMat.emissiveIntensity = 0;
      shared.taxiSignMat.emissiveIntensity = 0.45;
    }

    const trafficBatches = this.traffic?.getRenderBatches?.() ?? null;
    if (trafficBatches) {
      trafficBatches.bodyMaterial.color.copy(this.baseTrafficColor);
      trafficBatches.bodyMaterial.roughness = 0.42;
      trafficBatches.bodyMaterial.metalness = 0.22;
      trafficBatches.bodyMaterial.emissive.setHex(0x000000);
      trafficBatches.bodyMaterial.emissiveIntensity = 0;
    }

    this.state.shadowProxyCount = 0;
    this.state.trafficShadowInstances = 0;
  }
}
