import * as THREE from 'three';
import type { VehicleModel, VehicleProfile } from '../core/worldInterfaces.ts';
import { VEHICLE_PROFILES } from './vehicleProfiles.ts';

export interface TaxiSharedResources {
  readonly lowerBodyGeom: THREE.BoxGeometry;
  readonly cabinGeom: THREE.BoxGeometry;
  readonly roofGeom: THREE.BoxGeometry;
  readonly trimStripeGeom: THREE.BoxGeometry;
  readonly bumperGeom: THREE.BoxGeometry;
  readonly windshieldGeom: THREE.BoxGeometry;
  readonly sideWindowGeom: THREE.BoxGeometry;
  readonly taxiSignGeom: THREE.BoxGeometry;
  readonly headlightLensGeom: THREE.BoxGeometry;
  readonly beamConeGeom: THREE.ConeGeometry;
  readonly tailLensGeom: THREE.BoxGeometry;
  readonly tireGeom: THREE.CylinderGeometry;
  readonly hubcapGeom: THREE.CylinderGeometry;

  readonly blackBodyMat: THREE.MeshStandardMaterial;
  readonly yellowRoofMat: THREE.MeshStandardMaterial;
  readonly chromeMat: THREE.MeshStandardMaterial;
  readonly tintedGlassMat: THREE.MeshStandardMaterial;
  readonly tireMat: THREE.MeshStandardMaterial;
  readonly taxiSignMat: THREE.MeshStandardMaterial;
  readonly beamMat: THREE.MeshBasicMaterial;

  dispose(): void;
}

/**
 * Shared geometries and static materials reused across player and parked kaali-peeli taxis.
 */
export function createTaxiSharedResources(
  profile: VehicleProfile = VEHICLE_PROFILES.taxi,
): TaxiSharedResources {
  const halfW = profile.chassisHalfExtents[0];
  const halfL = profile.chassisHalfExtents[2];
  const r = profile.wheelRadiusM;

  const lowerBodyGeom = new THREE.BoxGeometry(halfW * 1.94, 0.56, halfL * 1.96);
  const cabinGeom = new THREE.BoxGeometry(halfW * 1.72, 0.46, halfL * 1.06);
  const roofGeom = new THREE.BoxGeometry(halfW * 1.66, 0.08, halfL * 0.98);
  const trimStripeGeom = new THREE.BoxGeometry(halfW * 1.98, 0.08, halfL * 1.88);
  const bumperGeom = new THREE.BoxGeometry(halfW * 1.92, 0.14, 0.14);
  const windshieldGeom = new THREE.BoxGeometry(halfW * 1.56, 0.36, 0.06);
  const sideWindowGeom = new THREE.BoxGeometry(0.05, 0.34, halfL * 0.92);
  const taxiSignGeom = new THREE.BoxGeometry(0.46, 0.14, 0.18);
  const headlightLensGeom = new THREE.BoxGeometry(0.24, 0.16, 0.06);
  const beamConeGeom = new THREE.ConeGeometry(1.15, 7.5, 10, 1, true);
  beamConeGeom.translate(0, -3.75, 0);
  beamConeGeom.rotateX(-Math.PI / 2);

  const tailLensGeom = new THREE.BoxGeometry(0.22, 0.14, 0.06);
  const tireGeom = new THREE.CylinderGeometry(r, r, 0.22, 14);
  tireGeom.rotateZ(Math.PI / 2);
  const hubcapGeom = new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.24, 10);
  hubcapGeom.rotateZ(Math.PI / 2);

  const blackBodyMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.32,
    metalness: 0.28,
  });
  const yellowRoofMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.36,
    metalness: 0.14,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.8,
  });
  const tintedGlassMat = new THREE.MeshStandardMaterial({
    color: 0x16222c,
    roughness: 0.14,
    metalness: 0.4,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.88,
    metalness: 0.04,
  });
  const taxiSignMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  return {
    lowerBodyGeom,
    cabinGeom,
    roofGeom,
    trimStripeGeom,
    bumperGeom,
    windshieldGeom,
    sideWindowGeom,
    taxiSignGeom,
    headlightLensGeom,
    beamConeGeom,
    tailLensGeom,
    tireGeom,
    hubcapGeom,
    blackBodyMat,
    yellowRoofMat,
    chromeMat,
    tintedGlassMat,
    tireMat,
    taxiSignMat,
    beamMat,
    dispose: () => {
      lowerBodyGeom.dispose();
      cabinGeom.dispose();
      roofGeom.dispose();
      trimStripeGeom.dispose();
      bumperGeom.dispose();
      windshieldGeom.dispose();
      sideWindowGeom.dispose();
      taxiSignGeom.dispose();
      headlightLensGeom.dispose();
      beamConeGeom.dispose();
      tailLensGeom.dispose();
      tireGeom.dispose();
      hubcapGeom.dispose();
      blackBodyMat.dispose();
      yellowRoofMat.dispose();
      chromeMat.dispose();
      tintedGlassMat.dispose();
      tireMat.dispose();
      taxiSignMat.dispose();
      beamMat.dispose();
    },
  };
}

/**
 * Create a procedural Mumbai kaali-peeli taxi mesh oriented with +z forward and +y up.
 */
export function createTaxiModel(
  sharedResources?: TaxiSharedResources,
  profile: VehicleProfile = VEHICLE_PROFILES.taxi,
): VehicleModel {
  const ownsShared = !sharedResources;
  const res = sharedResources ?? createTaxiSharedResources(profile);

  const root = new THREE.Group();
  root.name = 'kaali-peeli-taxi';

  const halfW = profile.chassisHalfExtents[0];
  const halfL = profile.chassisHalfExtents[2];

  // Visual body group (shifted relative to chassis rigid-body center)
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const lowerBody = new THREE.Mesh(res.lowerBodyGeom, res.blackBodyMat);
  lowerBody.position.set(0, 0.08, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  bodyGroup.add(lowerBody);

  const yellowStripe = new THREE.Mesh(res.trimStripeGeom, res.yellowRoofMat);
  yellowStripe.position.set(0, 0.34, 0);
  bodyGroup.add(yellowStripe);

  const cabin = new THREE.Mesh(res.cabinGeom, res.blackBodyMat);
  cabin.position.set(0, 0.56, -0.14);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  bodyGroup.add(cabin);

  const roof = new THREE.Mesh(res.roofGeom, res.yellowRoofMat);
  roof.position.set(0, 0.81, -0.14);
  roof.castShadow = true;
  bodyGroup.add(roof);

  const taxiSign = new THREE.Mesh(res.taxiSignGeom, res.taxiSignMat);
  taxiSign.position.set(0, 0.91, 0.12);
  bodyGroup.add(taxiSign);

  // Windshields & side glazing
  const frontGlass = new THREE.Mesh(res.windshieldGeom, res.tintedGlassMat);
  frontGlass.position.set(0, 0.57, halfL * 0.53 - 0.14);
  frontGlass.rotation.x = -0.22;
  bodyGroup.add(frontGlass);

  const rearGlass = new THREE.Mesh(res.windshieldGeom, res.tintedGlassMat);
  rearGlass.position.set(0, 0.57, -halfL * 0.53 - 0.14);
  rearGlass.rotation.x = 0.22;
  bodyGroup.add(rearGlass);

  const leftGlass = new THREE.Mesh(res.sideWindowGeom, res.tintedGlassMat);
  leftGlass.position.set(halfW * 0.85, 0.57, -0.14);
  const rightGlass = new THREE.Mesh(res.sideWindowGeom, res.tintedGlassMat);
  rightGlass.position.set(-halfW * 0.85, 0.57, -0.14);
  bodyGroup.add(leftGlass, rightGlass);

  // Chrome bumpers
  const frontBumper = new THREE.Mesh(res.bumperGeom, res.chromeMat);
  frontBumper.position.set(0, -0.12, halfL * 0.99);
  const rearBumper = new THREE.Mesh(res.bumperGeom, res.chromeMat);
  rearBumper.position.set(0, -0.12, -halfL * 0.99);
  bodyGroup.add(frontBumper, rearBumper);

  // Per-instance emissive headlight & brake light materials
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfff3c4,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.08,
    roughness: 0.25,
  });

  const headX = halfW * 0.68;
  const headZ = halfL * 0.98;
  const headL = new THREE.Mesh(res.headlightLensGeom, headlightMat);
  headL.position.set(headX, 0.12, headZ);
  const headR = new THREE.Mesh(res.headlightLensGeom, headlightMat);
  headR.position.set(-headX, 0.12, headZ);
  bodyGroup.add(headL, headR);

  const beamL = new THREE.Mesh(res.beamConeGeom, res.beamMat);
  beamL.position.set(headX, 0.1, headZ);
  beamL.visible = false;
  const beamR = new THREE.Mesh(res.beamConeGeom, res.beamMat);
  beamR.position.set(-headX, 0.1, headZ);
  beamR.visible = false;
  bodyGroup.add(beamL, beamR);

  const tailL = new THREE.Mesh(res.tailLensGeom, brakeMat);
  tailL.position.set(headX, 0.14, -headZ);
  const tailR = new THREE.Mesh(res.tailLensGeom, brakeMat);
  tailR.position.set(-headX, 0.14, -headZ);
  bodyGroup.add(tailL, tailR);

  // 4 Wheels in [FL, FR, RL, RR] order matching VehicleController
  const halfTrack = profile.trackWidthM * 0.5;
  const halfBase = profile.wheelBaseM * 0.5;
  const wheelOffsets: readonly [number, number, number][] = [
    [halfTrack, -0.34, halfBase],
    [-halfTrack, -0.34, halfBase],
    [halfTrack, -0.34, -halfBase],
    [-halfTrack, -0.34, -halfBase],
  ];

  const wheelMeshes: THREE.Object3D[] = [];
  for (let i = 0; i < wheelOffsets.length; i += 1) {
    const [wx, wy, wz] = wheelOffsets[i]!;
    const wheelGroup = new THREE.Group();
    wheelGroup.name = `wheel_${i}`;
    wheelGroup.rotation.order = 'YXZ';
    wheelGroup.position.set(wx, wy, wz);

    const tire = new THREE.Mesh(res.tireGeom, res.tireMat);
    tire.castShadow = true;
    const hub = new THREE.Mesh(res.hubcapGeom, res.chromeMat);
    wheelGroup.add(tire, hub);
    root.add(wheelGroup);
    wheelMeshes.push(wheelGroup);
  }

  let lightsOn = false;

  const setHeadlights = (enabled: boolean): void => {
    lightsOn = enabled;
    headlightMat.emissiveIntensity = enabled ? 2.4 : 0.25;
    beamL.visible = enabled;
    beamR.visible = enabled;
    if (brakeMat.emissiveIntensity < 1.0) {
      brakeMat.emissiveIntensity = enabled ? 0.35 : 0.08;
    }
  };

  const setBrakeLights = (braking: boolean): void => {
    brakeMat.emissiveIntensity = braking ? 2.6 : lightsOn ? 0.35 : 0.08;
  };

  const dispose = (): void => {
    headlightMat.dispose();
    brakeMat.dispose();
    if (ownsShared) {
      res.dispose();
    }
  };

  return {
    root,
    wheelMeshes,
    setHeadlights,
    setBrakeLights,
    dispose,
  };
}
