import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { VehicleModel, VehicleProfile } from '../core/worldInterfaces.ts';
import { VEHICLE_PROFILES } from './vehicleProfiles.ts';

/**
 * Extended taxi model handle exposing optional environment modulation
 * for `EnvActorsBridge` while remaining 100% compatible with `VehicleModel`.
 */
export interface TaxiVehicleModel extends VehicleModel {
  readonly lightPoolMeshes: readonly THREE.Mesh[];
  setEnvironmentState(night: number, wet: number, rain?: number, flash?: number): void;
  setIndicators(left: boolean, right: boolean): void;
}

export interface TaxiSharedResources {
  readonly lowerBodyGeom: THREE.BoxGeometry;
  readonly hoodGeom: THREE.BoxGeometry;
  readonly trunkGeom: THREE.BoxGeometry;
  readonly cabinGeom: THREE.BoxGeometry;
  readonly roofGeom: THREE.BoxGeometry;
  readonly trimStripeGeom: THREE.BoxGeometry;
  readonly bumperGeom: THREE.BoxGeometry;
  readonly bumperGuardGeom: THREE.BoxGeometry;
  readonly plateGeom: THREE.BoxGeometry;
  readonly grilleGeom: THREE.BoxGeometry;
  readonly grilleSlatGeom: THREE.BoxGeometry;
  readonly wheelArchGeom: THREE.BoxGeometry;
  readonly windshieldGeom: THREE.BoxGeometry;
  readonly sideWindowGeom: THREE.BoxGeometry;
  readonly pillarGeom: THREE.BoxGeometry;
  readonly mirrorGeom: THREE.BoxGeometry;
  readonly wiperGeom: THREE.BoxGeometry;
  readonly taxiSignGeom: THREE.BoxGeometry;
  readonly headlightLensGeom: THREE.CylinderGeometry;
  readonly headlightBezelGeom: THREE.TorusGeometry;
  readonly indicatorGeom: THREE.BoxGeometry;
  readonly tailLensGeom: THREE.BoxGeometry;
  readonly dashGeom: THREE.BoxGeometry;
  readonly gaugePodGeom: THREE.BoxGeometry;
  readonly meterBoxGeom: THREE.BoxGeometry;
  readonly steeringWheelGeom: THREE.TorusGeometry;
  readonly steeringSpokeGeom: THREE.BoxGeometry;
  readonly steeringColumnGeom: THREE.CylinderGeometry;
  readonly seatCushionGeom: THREE.BoxGeometry;
  readonly seatBackGeom: THREE.BoxGeometry;
  readonly tireGeom: THREE.CylinderGeometry;
  readonly hubcapGeom: THREE.CylinderGeometry;
  readonly headlightPoolGeom: THREE.PlaneGeometry;
  readonly taillightPoolGeom: THREE.PlaneGeometry;
  readonly wetStreakGeom: THREE.PlaneGeometry;

  readonly blackBodyMat: THREE.MeshStandardMaterial;
  readonly yellowRoofMat: THREE.MeshStandardMaterial;
  readonly chromeMat: THREE.MeshStandardMaterial;
  readonly tintedGlassMat: THREE.MeshStandardMaterial;
  readonly tireMat: THREE.MeshStandardMaterial;
  readonly interiorMat: THREE.MeshStandardMaterial;
  readonly taxiSignMat: THREE.MeshStandardMaterial;
  readonly plateMat: THREE.MeshStandardMaterial;
  readonly headlightPoolTex: THREE.Texture | null;
  readonly taillightPoolTex: THREE.Texture | null;
  readonly wetStreakTex: THREE.Texture | null;
  readonly taxiSignTex: THREE.Texture | null;

  dispose(): void;
}

/**
 * Create a smooth canvas texture for the glowing `TAXI` roof light box.
 * Returns `null` in headless environments without a DOM canvas.
 */
function createTaxiSignTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Warm ivory backlit acrylic box
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.5, '#fde047');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle dark bezel border
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    // Crisp bold TAXI lettering
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAXI', canvas.width * 0.5, canvas.height * 0.53);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Create a smooth dual-beam ground-projected headlight pool canvas texture.
 * Oriented so `uv.y = 0` is near the bumper and `uv.y = 1` is far downrange.
 */
function createHeadlightPoolTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }
  try {
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, w, h);

    // Paint two overlapping soft radial beams (no hard edges or faceted cones)
    const paintBeam = (cxRatio: number): void => {
      const steps = 20;
      for (let i = 0; i < steps; i += 1) {
        const t = i / (steps - 1); // 0 = near bumper, 1 = far downrange
        const y = h * (0.94 - t * 0.86);
        const spread = 0.08 + t * 0.24;
        const rx = w * spread;
        const ry = h * (0.06 + t * 0.14);
        const cx = w * (0.5 + (cxRatio - 0.5) * (0.72 + t * 0.42));
        const alpha = (1 - t) * (1 - t) * 0.115 * (0.35 + 0.65 * Math.min(1, t * 5));

        ctx.save();
        ctx.translate(cx, y);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, `rgba(255, 244, 214, ${alpha.toFixed(4)})`);
        g.addColorStop(0.55, `rgba(255, 232, 180, ${(alpha * 0.45).toFixed(4)})`);
        g.addColorStop(1, 'rgba(255, 224, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    paintBeam(0.32);
    paintBeam(0.68);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Create a smooth ground-projected red taillight/brake pool canvas texture.
 */
function createTaillightPoolTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }
  try {
    const w = 128;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, w, h);
    for (const cxRatio of [0.28, 0.72]) {
      const cx = w * cxRatio;
      const g = ctx.createRadialGradient(cx, h * 0.25, 2, cx, h * 0.42, w * 0.34);
      g.addColorStop(0, 'rgba(255, 58, 36, 0.72)');
      g.addColorStop(0.45, 'rgba(235, 34, 22, 0.28)');
      g.addColorStop(1, 'rgba(180, 16, 12, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Create elongated wet-asphalt reflection streaks visible beneath headlamps/taillamps in rain.
 */
function createWetStreakTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }
  try {
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, w, h);
    const drawStreak = (cxRatio: number): void => {
      const cx = w * cxRatio;
      const g = ctx.createLinearGradient(cx, h * 0.05, cx, h * 0.95);
      g.addColorStop(0, 'rgba(255, 255, 255, 0)');
      g.addColorStop(0.2, 'rgba(255, 255, 255, 0.55)');
      g.addColorStop(0.55, 'rgba(255, 255, 255, 0.32)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');

      const radGrad = ctx.createRadialGradient(cx, h * 0.48, 2, cx, h * 0.48, w * 0.14);
      radGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      radGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(cx - w * 0.09, 0, w * 0.18, h);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    };

    drawStreak(0.26);
    drawStreak(0.74);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Shared geometries and static materials reused across player and parked kaali-peeli
 * Premier Padmini taxis (rounded boxy profile + RHD interior + soft canvas light pools).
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
  const bumperGeom = new THREE.BoxGeometry(halfW * 1.96, 0.12, 0.15);
  const bumperGuardGeom = new THREE.BoxGeometry(0.08, 0.22, 0.11);
  const plateGeom = new THREE.BoxGeometry(0.42, 0.12, 0.02);
  const grilleGeom = new THREE.BoxGeometry(halfW * 0.96, 0.24, 0.06);
  const grilleSlatGeom = new THREE.BoxGeometry(halfW * 0.9, 0.026, 0.075);
  const wheelArchGeom = new THREE.BoxGeometry(0.12, 0.14, r * 2.28);
  const windshieldGeom = new THREE.BoxGeometry(halfW * 1.52, 0.36, 0.04);
  const sideWindowGeom = new THREE.BoxGeometry(0.04, 0.32, halfL * 0.84);
  const pillarGeom = new THREE.BoxGeometry(0.055, 0.42, 0.055);
  const mirrorGeom = new THREE.BoxGeometry(0.14, 0.08, 0.06);
  const wiperGeom = new THREE.BoxGeometry(0.36, 0.018, 0.018);
  const taxiSignGeom = new THREE.BoxGeometry(0.5, 0.16, 0.22);

  // Round Premier Padmini headlamps + chrome bezels + amber indicators
  const headlightLensGeom = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16);
  headlightLensGeom.rotateX(Math.PI / 2);
  const headlightBezelGeom = new THREE.TorusGeometry(0.115, 0.018, 8, 16);
  const indicatorGeom = new THREE.BoxGeometry(0.12, 0.075, 0.055);

  const tailLensGeom = new THREE.BoxGeometry(0.16, 0.22, 0.06);

  // RHD interior parts (visible through glass and from hood/cockpit camera)
  const dashGeom = new THREE.BoxGeometry(halfW * 1.56, 0.22, 0.34);
  const gaugePodGeom = new THREE.BoxGeometry(0.36, 0.12, 0.14);
  const meterBoxGeom = new THREE.BoxGeometry(0.12, 0.11, 0.1);
  const steeringWheelGeom = new THREE.TorusGeometry(0.16, 0.022, 8, 20);
  const steeringSpokeGeom = new THREE.BoxGeometry(0.3, 0.02, 0.02);
  const steeringColumnGeom = new THREE.CylinderGeometry(0.025, 0.032, 0.32, 8);
  steeringColumnGeom.rotateX(Math.PI / 2 - 0.35);
  const seatCushionGeom = new THREE.BoxGeometry(halfW * 0.66, 0.12, 0.48);
  const seatBackGeom = new THREE.BoxGeometry(halfW * 0.64, 0.44, 0.12);

  const tireGeom = new THREE.CylinderGeometry(r, r, 0.22, 18);
  tireGeom.rotateZ(Math.PI / 2);
  const hubcapGeom = new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.24, 14);
  hubcapGeom.rotateZ(Math.PI / 2);

  // Ground-projected light pool planes (placed at y = 0.04 above asphalt -> local y = -0.68)
  const headlightPoolGeom = new THREE.PlaneGeometry(5.6, 12.0, 1, 1);
  headlightPoolGeom.rotateX(-Math.PI / 2);
  headlightPoolGeom.translate(0, -0.68, halfL * 0.98 + 6.0);

  const taillightPoolGeom = new THREE.PlaneGeometry(3.2, 4.2, 1, 1);
  taillightPoolGeom.rotateX(-Math.PI / 2);
  taillightPoolGeom.translate(0, -0.68, -halfL * 0.98 - 2.1);

  const wetStreakGeom = new THREE.PlaneGeometry(2.6, 6.2, 1, 1);
  wetStreakGeom.rotateX(-Math.PI / 2);
  wetStreakGeom.translate(0, -0.67, 0);

  const taxiSignTex = createTaxiSignTexture();
  const headlightPoolTex = createHeadlightPoolTexture();
  const taillightPoolTex = createTaillightPoolTexture();
  const wetStreakTex = createWetStreakTexture();

  const blackBodyMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.24,
    metalness: 0.38,
  });
  const yellowRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf5c418,
    roughness: 0.28,
    metalness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.9,
  });
  const tintedGlassMat = new THREE.MeshStandardMaterial({
    color: 0x16222c,
    roughness: 0.1,
    metalness: 0.45,
    transparent: true,
    opacity: 0.62,
    side: THREE.FrontSide,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1d1f24,
    roughness: 0.88,
    metalness: 0.04,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x4b3e34,
    emissive: 0x402a16,
    emissiveIntensity: 0.0,
    roughness: 0.86,
    metalness: 0.04,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.42,
    metalness: 0.15,
  });
  const taxiSignMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.05,
    ...(taxiSignTex ? { map: taxiSignTex, emissiveMap: taxiSignTex } : {}),
  });

  return {
    lowerBodyGeom,
    hoodGeom,
    trunkGeom,
    cabinGeom,
    roofGeom,
    trimStripeGeom,
    bumperGeom,
    bumperGuardGeom,
    plateGeom,
    grilleGeom,
    grilleSlatGeom,
    wheelArchGeom,
    windshieldGeom,
    sideWindowGeom,
    pillarGeom,
    mirrorGeom,
    wiperGeom,
    taxiSignGeom,
    headlightLensGeom,
    headlightBezelGeom,
    indicatorGeom,
    tailLensGeom,
    dashGeom,
    gaugePodGeom,
    meterBoxGeom,
    steeringWheelGeom,
    steeringSpokeGeom,
    steeringColumnGeom,
    seatCushionGeom,
    seatBackGeom,
    tireGeom,
    hubcapGeom,
    headlightPoolGeom,
    taillightPoolGeom,
    wetStreakGeom,
    blackBodyMat,
    yellowRoofMat,
    chromeMat,
    tintedGlassMat,
    tireMat,
    interiorMat,
    taxiSignMat,
    plateMat,
    headlightPoolTex,
    taillightPoolTex,
    wetStreakTex,
    taxiSignTex,
    dispose: () => {
      lowerBodyGeom.dispose();
      hoodGeom.dispose();
      trunkGeom.dispose();
      cabinGeom.dispose();
      roofGeom.dispose();
      trimStripeGeom.dispose();
      bumperGeom.dispose();
      bumperGuardGeom.dispose();
      plateGeom.dispose();
      grilleGeom.dispose();
      grilleSlatGeom.dispose();
      wheelArchGeom.dispose();
      windshieldGeom.dispose();
      sideWindowGeom.dispose();
      pillarGeom.dispose();
      mirrorGeom.dispose();
      wiperGeom.dispose();
      taxiSignGeom.dispose();
      headlightLensGeom.dispose();
      headlightBezelGeom.dispose();
      indicatorGeom.dispose();
      tailLensGeom.dispose();
      dashGeom.dispose();
      gaugePodGeom.dispose();
      meterBoxGeom.dispose();
      steeringWheelGeom.dispose();
      steeringSpokeGeom.dispose();
      steeringColumnGeom.dispose();
      seatCushionGeom.dispose();
      seatBackGeom.dispose();
      tireGeom.dispose();
      hubcapGeom.dispose();
      headlightPoolGeom.dispose();
      taillightPoolGeom.dispose();
      wetStreakGeom.dispose();
      blackBodyMat.dispose();
      yellowRoofMat.dispose();
      chromeMat.dispose();
      tintedGlassMat.dispose();
      tireMat.dispose();
      interiorMat.dispose();
      taxiSignMat.dispose();
      plateMat.dispose();
      headlightPoolTex?.dispose();
      taillightPoolTex?.dispose();
      wetStreakTex?.dispose();
      taxiSignTex?.dispose();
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
 * Includes glossy black lower body, warm yellow upper body/roof, backlit `TAXI` roof light box,
 * chrome bumper accents & overriders, round headlights with chrome bezels, red brake/tail lamps,
 * amber indicators, RHD interior (steering wheel on RIGHT = -x matching `driverSeatOffset`),
 * spinning/steering wheels, and smooth ground-projected light pools + wet-street reflection streaks.
 */
export function createTaxiModel(
  sharedResources?: TaxiSharedResources,
  profile: VehicleProfile = VEHICLE_PROFILES.taxi,
): TaxiVehicleModel {
  const ownsShared = !sharedResources;
  const res = sharedResources ?? createTaxiSharedResources(profile);

  const root = new THREE.Group();
  root.name = 'kaali-peeli-taxi';

  const halfW = profile.chassisHalfExtents[0];
  const halfL = profile.chassisHalfExtents[2];

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'taxi_body';
  root.add(bodyGroup);

  // Lower glossy black chassis body (kaali)
  const lowerBody = new THREE.Mesh(res.lowerBodyGeom, res.blackBodyMat);
  lowerBody.position.set(0, 0.06, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  bodyGroup.add(lowerBody);

  // Classic yellow belt stripe + bonnet + trunk deck (peeli)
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
  taxiSign.position.set(0, 0.93, 0.12);
  bodyGroup.add(taxiSign);

  // Flared wheel arches (Padmini silhouette)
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

  // Side mirrors + windscreen A-pillars + wipers
  const mirrorL = new THREE.Mesh(res.mirrorGeom, res.chromeMat);
  mirrorL.position.set(halfW * 0.95, 0.48, 0.65);
  const mirrorR = new THREE.Mesh(res.mirrorGeom, res.chromeMat);
  mirrorR.position.set(-halfW * 0.95, 0.48, 0.65);
  bodyGroup.add(mirrorL, mirrorR);

  const pillarFL = new THREE.Mesh(res.pillarGeom, res.yellowRoofMat);
  pillarFL.position.set(halfW * 0.78, 0.58, halfL * 0.46 - 0.14);
  pillarFL.rotation.x = -0.24;
  const pillarFR = new THREE.Mesh(res.pillarGeom, res.yellowRoofMat);
  pillarFR.position.set(-halfW * 0.78, 0.58, halfL * 0.46 - 0.14);
  pillarFR.rotation.x = -0.24;
  bodyGroup.add(pillarFL, pillarFR);

  const wiperL = new THREE.Mesh(res.wiperGeom, res.blackBodyMat);
  wiperL.position.set(0.28, 0.45, halfL * 0.51 - 0.14);
  wiperL.rotation.z = -0.14;
  const wiperR = new THREE.Mesh(res.wiperGeom, res.blackBodyMat);
  wiperR.position.set(-0.28, 0.45, halfL * 0.51 - 0.14);
  wiperR.rotation.z = -0.14;
  bodyGroup.add(wiperL, wiperR);

  // RHD Interior (driver sits on RIGHT side = -x when facing +z)
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'rhd_interior';
  bodyGroup.add(interiorGroup);

  const dash = new THREE.Mesh(res.dashGeom, res.interiorMat);
  dash.position.set(0, 0.38, 0.58);
  interiorGroup.add(dash);

  const gaugePodMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    emissive: 0x3b2a18,
    emissiveIntensity: 0.0,
    roughness: 0.65,
    metalness: 0.12,
  });
  const dialAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.08,
    roughness: 0.25,
    metalness: 0.0,
  });
  const meterDisplayMat = new THREE.MeshStandardMaterial({
    color: 0x14261c,
    emissive: 0x4ade80,
    emissiveIntensity: 0.08,
    roughness: 0.3,
    metalness: 0.05,
  });

  const gaugePod = new THREE.Mesh(res.gaugePodGeom, gaugePodMat);
  gaugePod.name = 'rhd_gauge_pod';
  gaugePod.position.set(profile.driverSeatOffset[0], 0.48, 0.5);
  const dialLeft = new THREE.Mesh(res.plateGeom, dialAccentMat);
  dialLeft.scale.set(0.24, 0.48, 0.6);
  dialLeft.position.set(-0.085, 0.005, -0.072);
  const dialRight = new THREE.Mesh(res.plateGeom, dialAccentMat);
  dialRight.scale.set(0.24, 0.48, 0.6);
  dialRight.position.set(0.085, 0.005, -0.072);
  gaugePod.add(dialLeft, dialRight);
  interiorGroup.add(gaugePod);

  const meterBox = new THREE.Mesh(res.meterBoxGeom, res.yellowRoofMat);
  meterBox.name = 'rhd_taxi_meter';
  meterBox.position.set(0.06, 0.49, 0.52);
  const meterStrip = new THREE.Mesh(res.plateGeom, meterDisplayMat);
  meterStrip.scale.set(0.21, 0.36, 0.6);
  meterStrip.position.set(0, 0.01, -0.052);
  meterBox.add(meterStrip);
  interiorGroup.add(meterBox);

  const steeringWheel = new THREE.Mesh(res.steeringWheelGeom, gaugePodMat);
  steeringWheel.name = 'rhd_steering_wheel';
  steeringWheel.position.set(profile.driverSeatOffset[0], 0.48, 0.32);
  steeringWheel.rotation.x = -0.35;
  const spoke = new THREE.Mesh(res.steeringSpokeGeom, res.chromeMat);
  steeringWheel.add(spoke);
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

  // Windshields & side glazing (FrontSide allows crystal-clear hood/cockpit forward view)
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

  // Chrome bumpers + vertical bumper overriders + generic commercial plates
  const frontBumper = new THREE.Mesh(res.bumperGeom, res.chromeMat);
  frontBumper.position.set(0, -0.12, halfL * 1.0);
  const rearBumper = new THREE.Mesh(res.bumperGeom, res.chromeMat);
  rearBumper.position.set(0, -0.12, -halfL * 1.0);
  const grille = new THREE.Mesh(res.grilleGeom, res.blackBodyMat);
  grille.position.set(0, 0.12, halfL * 0.96);
  bodyGroup.add(frontBumper, rearBumper, grille);

  for (const sx of [-0.46, 0.46]) {
    const fGuard = new THREE.Mesh(res.bumperGuardGeom, res.chromeMat);
    fGuard.position.set(sx, -0.09, halfL * 1.03);
    const rGuard = new THREE.Mesh(res.bumperGuardGeom, res.chromeMat);
    rGuard.position.set(sx, -0.09, -halfL * 1.03);
    bodyGroup.add(fGuard, rGuard);
  }

  const frontPlate = new THREE.Mesh(res.plateGeom, res.plateMat);
  frontPlate.position.set(0, -0.12, halfL * 1.08);
  const rearPlate = new THREE.Mesh(res.plateGeom, res.plateMat);
  rearPlate.position.set(0, 0.04, -halfL * 1.0);
  bodyGroup.add(frontPlate, rearPlate);

  for (let s = -1; s <= 1; s += 1) {
    const slat = new THREE.Mesh(res.grilleSlatGeom, res.chromeMat);
    slat.position.set(0, 0.12 + s * 0.065, halfL * 0.975);
    bodyGroup.add(slat);
  }

  // Per-instance emissive headlight, brake/tail, and amber indicator materials
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfff3c4,
    emissiveIntensity: 0.25,
    roughness: 0.16,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.08,
    roughness: 0.22,
  });
  const indicatorLMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.08,
    roughness: 0.28,
  });
  const indicatorRMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.08,
    roughness: 0.28,
  });

  const headX = halfW * 0.68;
  const headZ = halfL * 0.98;
  const headL = new THREE.Mesh(res.headlightLensGeom, headlightMat);
  headL.position.set(headX, 0.14, headZ);
  const headR = new THREE.Mesh(res.headlightLensGeom, headlightMat);
  headR.position.set(-headX, 0.14, headZ);
  const bezelL = new THREE.Mesh(res.headlightBezelGeom, res.chromeMat);
  bezelL.position.set(headX, 0.14, headZ + 0.025);
  const bezelR = new THREE.Mesh(res.headlightBezelGeom, res.chromeMat);
  bezelR.position.set(-headX, 0.14, headZ + 0.025);
  bodyGroup.add(headL, headR, bezelL, bezelR);

  // Amber front & rear indicators
  const indFL = new THREE.Mesh(res.indicatorGeom, indicatorLMat);
  indFL.position.set(halfW * 0.84, 0.02, headZ);
  const indFR = new THREE.Mesh(res.indicatorGeom, indicatorRMat);
  indFR.position.set(-halfW * 0.84, 0.02, headZ);
  const indRL = new THREE.Mesh(res.indicatorGeom, indicatorLMat);
  indRL.position.set(halfW * 0.82, 0.02, -headZ);
  const indRR = new THREE.Mesh(res.indicatorGeom, indicatorRMat);
  indRR.position.set(-halfW * 0.82, 0.02, -headZ);
  bodyGroup.add(indFL, indFR, indRL, indRR);

  const tailL = new THREE.Mesh(res.tailLensGeom, brakeMat);
  tailL.position.set(headX, 0.14, -headZ);
  const tailR = new THREE.Mesh(res.tailLensGeom, brakeMat);
  tailR.position.set(-headX, 0.14, -headZ);
  bodyGroup.add(tailL, tailR);

  // Smooth ground-projected headlight pool, taillight pool & wet-street reflection streaks (y = 0.04 above road)
  const headPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -6,
    ...(res.headlightPoolTex ? { map: res.headlightPoolTex } : {}),
  });
  const headlightPool = new THREE.Mesh(res.headlightPoolGeom, headPoolMat);
  headlightPool.name = 'taxi_headlight_pool';
  headlightPool.renderOrder = 3;
  headlightPool.visible = false;
  bodyGroup.add(headlightPool);

  const tailPoolMat = new THREE.MeshBasicMaterial({
    color: 0xff2f1f,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -6,
    ...(res.taillightPoolTex ? { map: res.taillightPoolTex } : {}),
  });
  const taillightPool = new THREE.Mesh(res.taillightPoolGeom, tailPoolMat);
  taillightPool.name = 'taxi_taillight_pool';
  taillightPool.renderOrder = 3;
  taillightPool.visible = false;
  bodyGroup.add(taillightPool);

  const wetFrontStreakMat = new THREE.MeshBasicMaterial({
    color: 0xffe9b8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -8,
    ...(res.wetStreakTex ? { map: res.wetStreakTex } : {}),
  });
  const wetFrontStreak = new THREE.Mesh(res.wetStreakGeom, wetFrontStreakMat);
  wetFrontStreak.name = 'taxi_wet_streak_front';
  wetFrontStreak.position.set(0, 0, halfL * 0.98 + 3.0);
  wetFrontStreak.renderOrder = 4;
  wetFrontStreak.visible = false;
  bodyGroup.add(wetFrontStreak);

  const wetRearStreakMat = new THREE.MeshBasicMaterial({
    color: 0xff3b28,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -8,
    ...(res.wetStreakTex ? { map: res.wetStreakTex } : {}),
  });
  const wetRearStreak = new THREE.Mesh(res.wetStreakGeom, wetRearStreakMat);
  wetRearStreak.name = 'taxi_wet_streak_rear';
  wetRearStreak.scale.set(0.85, 1, 0.58);
  wetRearStreak.position.set(0, 0, -halfL * 0.98 - 1.7);
  wetRearStreak.renderOrder = 4;
  wetRearStreak.visible = false;
  bodyGroup.add(wetRearStreak);

  const lightPoolMeshes: readonly THREE.Mesh[] = [
    headlightPool,
    taillightPool,
    wetFrontStreak,
    wetRearStreak,
  ];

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
  let brakingOn = false;
  let envNight = 0;
  let envWet = 0;

  const syncPools = (): void => {
    const nightBoost = 0.28 + envNight * 0.72;
    const wetBoost = 1.0 + envWet * 0.35;

    const headOpacity = lightsOn ? Math.min(0.92, 0.54 * nightBoost * wetBoost) : 0;
    headPoolMat.opacity = headOpacity;
    headlightPool.visible = headOpacity > 0.01;

    const tailBase = brakingOn ? 0.62 : lightsOn ? 0.28 : 0;
    const tailOpacity = Math.min(0.9, tailBase * (0.45 + envNight * 0.55) * wetBoost);
    tailPoolMat.opacity = tailOpacity;
    taillightPool.visible = tailOpacity > 0.01;

    const frontStreakOp = lightsOn ? Math.min(0.75, envWet * (0.25 + envNight * 0.5)) : 0;
    wetFrontStreakMat.opacity = frontStreakOp;
    wetFrontStreak.visible = frontStreakOp > 0.01;

    const rearStreakOp =
      lightsOn || brakingOn
        ? Math.min(0.7, envWet * (brakingOn ? 0.55 : 0.28) * (0.35 + envNight * 0.65))
        : 0;
    wetRearStreakMat.opacity = rearStreakOp;
    wetRearStreak.visible = rearStreakOp > 0.01;

    // Subtle warm RHD cabin/instrument fill so dashboard & wheel stay legible at night (no bloom blowout).
    const cabinFill = (lightsOn ? 1.0 : 0.35) * envNight;
    res.interiorMat.emissiveIntensity = Math.min(0.22, 0.16 * cabinFill);
    gaugePodMat.emissiveIntensity = Math.min(0.26, 0.2 * cabinFill);
    dialAccentMat.emissiveIntensity = lightsOn ? 0.14 + envNight * 0.46 : 0.05;
    meterDisplayMat.emissiveIntensity = lightsOn ? 0.12 + envNight * 0.42 : 0.04;
  };

  const setHeadlights = (enabled: boolean): void => {
    lightsOn = enabled;
    headlightMat.emissiveIntensity = enabled ? 2.6 : 0.25;
    if (!brakingOn) {
      brakeMat.emissiveIntensity = enabled ? 0.42 : 0.08;
    }
    indicatorLMat.emissiveIntensity = Math.max(
      indicatorLMat.emissiveIntensity,
      enabled ? 0.24 : 0.08,
    );
    indicatorRMat.emissiveIntensity = Math.max(
      indicatorRMat.emissiveIntensity,
      enabled ? 0.24 : 0.08,
    );
    syncPools();
  };

  const setBrakeLights = (braking: boolean): void => {
    brakingOn = braking;
    brakeMat.emissiveIntensity = braking ? 2.8 : lightsOn ? 0.42 : 0.08;
    syncPools();
  };

  const setIndicators = (left: boolean, right: boolean): void => {
    indicatorLMat.emissiveIntensity = left ? 2.2 : lightsOn ? 0.24 : 0.08;
    indicatorRMat.emissiveIntensity = right ? 2.2 : lightsOn ? 0.24 : 0.08;
  };

  const setEnvironmentState = (night: number, wet: number, _rain = 0, _flash = 0): void => {
    envNight = Math.max(0, Math.min(1, night));
    envWet = Math.max(0, Math.min(1, wet));
    syncPools();
  };

  const dispose = (): void => {
    headlightMat.dispose();
    brakeMat.dispose();
    indicatorLMat.dispose();
    indicatorRMat.dispose();
    gaugePodMat.dispose();
    dialAccentMat.dispose();
    meterDisplayMat.dispose();
    headPoolMat.dispose();
    tailPoolMat.dispose();
    wetFrontStreakMat.dispose();
    wetRearStreakMat.dispose();
    if (ownsShared) {
      res.dispose();
    }
  };

  return {
    root,
    wheelMeshes,
    lightPoolMeshes,
    setHeadlights,
    setBrakeLights,
    setIndicators,
    setEnvironmentState,
    dispose,
  };
}
