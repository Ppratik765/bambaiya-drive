import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { VehicleModel, VehicleProfile } from '../core/worldInterfaces.ts';
import { createHeadlightPoolMesh } from '../render/lighting.ts';
import { VEHICLE_PROFILES } from './vehicleProfiles.ts';

export interface TaxiSharedResources {
  readonly lowerBodyGeom: THREE.BoxGeometry;
  readonly hoodGeom: THREE.BoxGeometry;
  readonly trunkGeom: THREE.BoxGeometry;
  readonly cabinGeom: THREE.BoxGeometry;
  readonly roofGeom: THREE.BoxGeometry;
  readonly trimStripeGeom: THREE.BoxGeometry;
  readonly bumperGeom: THREE.BoxGeometry;
  readonly grilleGeom: THREE.BoxGeometry;
  readonly grilleSlatGeom: THREE.BoxGeometry;
  readonly wheelArchGeom: THREE.BoxGeometry;
  readonly windshieldGeom: THREE.BoxGeometry;
  readonly sideWindowGeom: THREE.BoxGeometry;
  readonly taxiSignGeom: THREE.BoxGeometry;
  readonly headlightLensGeom: THREE.CylinderGeometry;
  readonly tailLensGeom: THREE.BoxGeometry;
  readonly dashGeom: THREE.BoxGeometry;
  readonly gaugePodGeom: THREE.BoxGeometry;
  readonly steeringWheelGeom: THREE.TorusGeometry;
  readonly steeringColumnGeom: THREE.CylinderGeometry;
  readonly seatCushionGeom: THREE.BoxGeometry;
  readonly seatBackGeom: THREE.BoxGeometry;
  readonly tireGeom: THREE.CylinderGeometry;
  readonly hubcapGeom: THREE.CylinderGeometry;

  readonly blackBodyMat: THREE.MeshStandardMaterial;
  readonly yellowRoofMat: THREE.MeshStandardMaterial;
  readonly chromeMat: THREE.MeshStandardMaterial;
  readonly tintedGlassMat: THREE.MeshStandardMaterial;
  readonly tireMat: THREE.MeshStandardMaterial;
  readonly interiorMat: THREE.MeshStandardMaterial;
  readonly taxiSignMat: THREE.MeshStandardMaterial;

  dispose(): void;
}

/**
 * Shared geometries and static materials reused across player and parked kaali-peeli
 * Premier Padmini taxis (rounded boxy profile + RHD interior).
 */
export function createTaxiSharedResources(
  profile: VehicleProfile = VEHICLE_PROFILES.taxi,
): TaxiSharedResources {
  const halfW = profile.chassisHalfExtents[0];
  const halfL = profile.chassisHalfExtents[2];
  const r = profile.wheelRadiusM;

  // Classic boxy Padmini proportions: long flat bonnet, upright greenhouse, tidy boot
  const lowerBodyGeom = new THREE.BoxGeometry(halfW * 1.9, 0.48, halfL * 1.94);
  const hoodGeom = new THREE.BoxGeometry(halfW * 1.76, 0.14, halfL * 0.62);
  const trunkGeom = new THREE.BoxGeometry(halfW * 1.72, 0.12, halfL * 0.44);
  const cabinGeom = new THREE.BoxGeometry(halfW * 1.66, 0.44, halfL * 0.98);
  const roofGeom = new THREE.BoxGeometry(halfW * 1.56, 0.1, halfL * 0.92);
  const trimStripeGeom = new THREE.BoxGeometry(halfW * 1.94, 0.1, halfL * 1.88);
  const bumperGeom = new THREE.BoxGeometry(halfW * 1.94, 0.13, 0.15);
  const grilleGeom = new THREE.BoxGeometry(halfW * 0.96, 0.24, 0.06);
  const grilleSlatGeom = new THREE.BoxGeometry(halfW * 0.9, 0.025, 0.075);
  const wheelArchGeom = new THREE.BoxGeometry(0.12, 0.14, r * 2.28);
  const windshieldGeom = new THREE.BoxGeometry(halfW * 1.52, 0.36, 0.05);
  const sideWindowGeom = new THREE.BoxGeometry(0.05, 0.32, halfL * 0.84);
  const taxiSignGeom = new THREE.BoxGeometry(0.48, 0.15, 0.2);

  // Round Premier Padmini headlamps
  const headlightLensGeom = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12);
  headlightLensGeom.rotateX(Math.PI / 2);

  const tailLensGeom = new THREE.BoxGeometry(0.18, 0.22, 0.06);

  // RHD interior parts (visible through glass and from hood camera)
  const dashGeom = new THREE.BoxGeometry(halfW * 1.56, 0.22, 0.34);
  const gaugePodGeom = new THREE.BoxGeometry(0.36, 0.12, 0.14);
  const steeringWheelGeom = new THREE.TorusGeometry(0.16, 0.022, 6, 16);
  const steeringColumnGeom = new THREE.CylinderGeometry(0.025, 0.032, 0.32, 6);
  steeringColumnGeom.rotateX(Math.PI / 2 - 0.35);
  const seatCushionGeom = new THREE.BoxGeometry(halfW * 0.66, 0.12, 0.48);
  const seatBackGeom = new THREE.BoxGeometry(halfW * 0.64, 0.44, 0.12);

  const tireGeom = new THREE.CylinderGeometry(r, r, 0.22, 16);
  tireGeom.rotateZ(Math.PI / 2);
  const hubcapGeom = new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.24, 12);
  hubcapGeom.rotateZ(Math.PI / 2);

  const blackBodyMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.3,
    metalness: 0.32,
  });
  const yellowRoofMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.34,
    metalness: 0.14,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.2,
    metalness: 0.85,
  });
  const tintedGlassMat = new THREE.MeshStandardMaterial({
    color: 0x16222c,
    roughness: 0.12,
    metalness: 0.42,
    transparent: true,
    opacity: 0.68,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.88,
    metalness: 0.04,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x2c221c,
    roughness: 0.82,
    metalness: 0.05,
  });
  const taxiSignMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });

  return {
    lowerBodyGeom,
    hoodGeom,
    trunkGeom,
    cabinGeom,
    roofGeom,
    trimStripeGeom,
    bumperGeom,
    grilleGeom,
    grilleSlatGeom,
    wheelArchGeom,
    windshieldGeom,
    sideWindowGeom,
    taxiSignGeom,
    headlightLensGeom,
    tailLensGeom,
    dashGeom,
    gaugePodGeom,
    steeringWheelGeom,
    steeringColumnGeom,
    seatCushionGeom,
    seatBackGeom,
    tireGeom,
    hubcapGeom,
    blackBodyMat,
    yellowRoofMat,
    chromeMat,
    tintedGlassMat,
    tireMat,
    interiorMat,
    taxiSignMat,
    dispose: () => {
      lowerBodyGeom.dispose();
      hoodGeom.dispose();
      trunkGeom.dispose();
      cabinGeom.dispose();
      roofGeom.dispose();
      trimStripeGeom.dispose();
      bumperGeom.dispose();
      grilleGeom.dispose();
      grilleSlatGeom.dispose();
      wheelArchGeom.dispose();
      windshieldGeom.dispose();
      sideWindowGeom.dispose();
      taxiSignGeom.dispose();
      headlightLensGeom.dispose();
      tailLensGeom.dispose();
      dashGeom.dispose();
      gaugePodGeom.dispose();
      steeringWheelGeom.dispose();
      steeringColumnGeom.dispose();
      seatCushionGeom.dispose();
      seatBackGeom.dispose();
      tireGeom.dispose();
      hubcapGeom.dispose();
      blackBodyMat.dispose();
      yellowRoofMat.dispose();
      chromeMat.dispose();
      tintedGlassMat.dispose();
      tireMat.dispose();
      interiorMat.dispose();
      taxiSignMat.dispose();
    },
  };
}

/**
 * Optional hook to load a custom GLB override for the player kaali-peeli taxi.
 * Falls back cleanly to `null` if no override exists.
 */
export async function loadTaxiGlbOverride(
  url = '/models/vehicles/taxi.glb',
): Promise<THREE.Group | null> {
  try {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.userData.m7rPass = 'forward-transparent';
        mesh.userData.m7rGbuffer = false;
      }
    });
    return gltf.scene;
  } catch {
    return null;
  }
}

/**
 * Create a procedural Mumbai kaali-peeli Premier Padmini taxi oriented with +z forward and +y up.
 * Includes RHD interior (steering wheel on RIGHT = -x matching `driverSeatOffset`),
 * slatted chrome grille, round headlamps, wheel arches, and yellow bonnet/roof accents.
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

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'taxi_body';
  root.add(bodyGroup);

  // Lower black chassis body (kaali)
  const lowerBody = new THREE.Mesh(res.lowerBodyGeom, res.blackBodyMat);
  lowerBody.position.set(0, 0.06, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  bodyGroup.add(lowerBody);

  // Classic yellow belt stripe + bonnet accent + trunk deck (peeli)
  const yellowStripe = new THREE.Mesh(res.trimStripeGeom, res.yellowRoofMat);
  yellowStripe.position.set(0, 0.31, 0);
  bodyGroup.add(yellowStripe);

  const yellowHood = new THREE.Mesh(res.hoodGeom, res.yellowRoofMat);
  yellowHood.position.set(0, 0.36, halfL * 0.62);
  yellowHood.castShadow = true;
  bodyGroup.add(yellowHood);

  const yellowTrunk = new THREE.Mesh(res.trunkGeom, res.yellowRoofMat);
  yellowTrunk.position.set(0, 0.34, -halfL * 0.72);
  bodyGroup.add(yellowTrunk);

  // Upper cabin & rounded yellow roof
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
  taxiSign.name = 'taxi_lightbox';
  taxiSign.position.set(0, 0.92, 0.12);
  bodyGroup.add(taxiSign);

  // Wheel arches (flared fenders matching Padmini silhouette)
  const archOffsets: readonly [number, number][] = [
    [halfW * 0.94, profile.wheelBaseM * 0.5],
    [-halfW * 0.94, profile.wheelBaseM * 0.5],
    [halfW * 0.94, -profile.wheelBaseM * 0.5],
    [-halfW * 0.94, -profile.wheelBaseM * 0.5],
  ];
  for (const [ax, az] of archOffsets) {
    const arch = new THREE.Mesh(res.wheelArchGeom, res.blackBodyMat);
    arch.position.set(ax, -0.02, az);
    bodyGroup.add(arch);
  }

  // RHD Interior (driver sits on RIGHT side = -x when facing +z)
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'rhd_interior';
  bodyGroup.add(interiorGroup);

  const dash = new THREE.Mesh(res.dashGeom, res.interiorMat);
  dash.position.set(0, 0.38, 0.58);
  interiorGroup.add(dash);

  const gaugePod = new THREE.Mesh(res.gaugePodGeom, res.blackBodyMat);
  gaugePod.name = 'rhd_gauge_pod';
  gaugePod.position.set(profile.driverSeatOffset[0], 0.48, 0.5);
  interiorGroup.add(gaugePod);

  const steeringWheel = new THREE.Mesh(res.steeringWheelGeom, res.blackBodyMat);
  steeringWheel.name = 'rhd_steering_wheel';
  steeringWheel.position.set(profile.driverSeatOffset[0], 0.48, 0.32);
  steeringWheel.rotation.x = -0.35;
  interiorGroup.add(steeringWheel);

  const steeringColumn = new THREE.Mesh(res.steeringColumnGeom, res.chromeMat);
  steeringColumn.position.set(profile.driverSeatOffset[0], 0.42, 0.44);
  interiorGroup.add(steeringColumn);

  // Front seats + rear bench (visible through glazing & hood cam)
  const driverSeat = new THREE.Mesh(res.seatCushionGeom, res.interiorMat);
  driverSeat.position.set(profile.driverSeatOffset[0], 0.16, -0.05);
  const driverBack = new THREE.Mesh(res.seatBackGeom, res.interiorMat);
  driverBack.position.set(profile.driverSeatOffset[0], 0.38, -0.26);
  const passSeat = new THREE.Mesh(res.seatCushionGeom, res.interiorMat);
  passSeat.position.set(-profile.driverSeatOffset[0], 0.16, -0.05);
  const passBack = new THREE.Mesh(res.seatBackGeom, res.interiorMat);
  passBack.position.set(-profile.driverSeatOffset[0], 0.38, -0.26);
  const rearSeat = new THREE.Mesh(res.seatCushionGeom, res.interiorMat);
  rearSeat.scale.x = 2.05;
  rearSeat.position.set(0, 0.18, -0.78);
  interiorGroup.add(driverSeat, driverBack, passSeat, passBack, rearSeat);

  // Windshields & side glazing
  const frontGlass = new THREE.Mesh(res.windshieldGeom, res.tintedGlassMat);
  frontGlass.position.set(0, 0.58, halfL * 0.49 - 0.14);
  frontGlass.rotation.x = -0.24;
  bodyGroup.add(frontGlass);

  const rearGlass = new THREE.Mesh(res.windshieldGeom, res.tintedGlassMat);
  rearGlass.position.set(0, 0.58, -halfL * 0.49 - 0.14);
  rearGlass.rotation.x = 0.24;
  bodyGroup.add(rearGlass);

  const leftGlass = new THREE.Mesh(res.sideWindowGeom, res.tintedGlassMat);
  leftGlass.position.set(halfW * 0.83, 0.58, -0.14);
  const rightGlass = new THREE.Mesh(res.sideWindowGeom, res.tintedGlassMat);
  rightGlass.position.set(-halfW * 0.83, 0.58, -0.14);
  bodyGroup.add(leftGlass, rightGlass);

  // Chrome bumpers + horizontal slatted Premier Padmini grille
  const frontBumper = new THREE.Mesh(res.bumperGeom, res.chromeMat);
  frontBumper.position.set(0, -0.12, halfL * 1.0);
  const rearBumper = new THREE.Mesh(res.bumperGeom, res.chromeMat);
  rearBumper.position.set(0, -0.12, -halfL * 1.0);
  const grille = new THREE.Mesh(res.grilleGeom, res.blackBodyMat);
  grille.position.set(0, 0.12, halfL * 0.96);
  bodyGroup.add(frontBumper, rearBumper, grille);

  for (let s = -1; s <= 1; s += 1) {
    const slat = new THREE.Mesh(res.grilleSlatGeom, res.chromeMat);
    slat.position.set(0, 0.12 + s * 0.065, halfL * 0.975);
    bodyGroup.add(slat);
  }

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
  headL.position.set(headX, 0.14, headZ);
  const headR = new THREE.Mesh(res.headlightLensGeom, headlightMat);
  headR.position.set(-headX, 0.14, headZ);
  bodyGroup.add(headL, headR);

  const headlightPool = createHeadlightPoolMesh({ startOffsetZ: headZ });
  headlightPool.visible = false;
  bodyGroup.add(headlightPool);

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
    headlightPool.visible = enabled;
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
    headlightPool.geometry.dispose();
    if (Array.isArray(headlightPool.material)) {
      for (const m of headlightPool.material) m.dispose();
    } else {
      headlightPool.material.dispose();
    }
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
