import * as THREE from 'three';
import type { TrafficVehicleKind } from './types.ts';

export interface TrafficModelSpec {
  readonly kind: TrafficVehicleKind;
  readonly lengthM: number;
  readonly widthM: number;
  readonly heightM: number;
  readonly halfExtents: readonly [number, number, number];
  readonly hornType: 'taxi' | 'bus' | 'scooter';
  readonly buildGeometry: () => THREE.BufferGeometry;
}

export const PRIVATE_CAR_COLORS: readonly number[] = [
  0xe2e8f0, // white
  0x94a3b8, // silver
  0x2563eb, // slate blue
  0x475569, // charcoal
  0xb45309, // bronze
];

interface ColoredBox {
  readonly w: number;
  readonly h: number;
  readonly l: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly colorHex: number;
}

function mergeColoredBoxes(
  parts: readonly ColoredBox[],
  tintableBody = false,
): THREE.BufferGeometry {
  const geoms = parts.map((p) => {
    const b = new THREE.BoxGeometry(p.w, p.h, p.l).toNonIndexed();
    b.translate(p.x, p.y, p.z);
    return { g: b, colorHex: p.colorHex };
  });

  let totalVerts = 0;
  for (const item of geoms) {
    totalVerts += item.g.getAttribute('position').count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const col = new Float32Array(totalVerts * 3);
  const tmpColor = new THREE.Color();
  let off = 0;

  for (const item of geoms) {
    const pAttr = item.g.getAttribute('position');
    const nAttr = item.g.getAttribute('normal');
    // For tintable private cars, white body verts multiply cleanly by instanceColor
    tmpColor.setHex(tintableBody && item.colorHex === 0xffffff ? 0xffffff : item.colorHex);
    for (let i = 0; i < pAttr.count; i += 1) {
      const idx = (off + i) * 3;
      pos[idx] = pAttr.getX(i);
      pos[idx + 1] = pAttr.getY(i);
      pos[idx + 2] = pAttr.getZ(i);
      norm[idx] = nAttr.getX(i);
      norm[idx + 1] = nAttr.getY(i);
      norm[idx + 2] = nAttr.getZ(i);
      col[idx] = tmpColor.r;
      col[idx + 1] = tmpColor.g;
      col[idx + 2] = tmpColor.b;
    }
    off += pAttr.count;
    item.g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Registry of procedural South Mumbai ambient vehicle models.
 * Behind a replaceable interface so GLB models can swap in later without touching AI.
 */
export const TRAFFIC_MODEL_REGISTRY: Readonly<Record<TrafficVehicleKind, TrafficModelSpec>> = {
  taxi: {
    kind: 'taxi',
    lengthM: 3.9,
    widthM: 1.72,
    heightM: 1.48,
    halfExtents: [0.86, 0.74, 1.95],
    hornType: 'taxi',
    buildGeometry: () =>
      mergeColoredBoxes([
        // Wheels
        { w: 0.22, h: 0.54, l: 0.54, x: 0.74, y: 0.27, z: 1.2, colorHex: 0x1e2024 },
        { w: 0.22, h: 0.54, l: 0.54, x: -0.74, y: 0.27, z: 1.2, colorHex: 0x1e2024 },
        { w: 0.22, h: 0.54, l: 0.54, x: 0.74, y: 0.27, z: -1.2, colorHex: 0x1e2024 },
        { w: 0.22, h: 0.54, l: 0.54, x: -0.74, y: 0.27, z: -1.2, colorHex: 0x1e2024 },
        // Black lower body (kaali)
        { w: 1.7, h: 0.58, l: 3.85, x: 0, y: 0.58, z: 0, colorHex: 0x181a1f },
        // Yellow upper belt + cabin + roof (peeli)
        { w: 1.72, h: 0.1, l: 3.7, x: 0, y: 0.89, z: 0, colorHex: 0xfacc15 },
        { w: 1.48, h: 0.48, l: 2.05, x: 0, y: 1.15, z: -0.1, colorHex: 0x1e293b },
        { w: 1.44, h: 0.1, l: 1.95, x: 0, y: 1.42, z: -0.1, colorHex: 0xfacc15 },
        { w: 0.42, h: 0.12, l: 0.18, x: 0, y: 1.52, z: 0.12, colorHex: 0xfde047 },
      ]),
  },
  car: {
    kind: 'car',
    lengthM: 4.1,
    widthM: 1.76,
    heightM: 1.44,
    halfExtents: [0.88, 0.72, 2.05],
    hornType: 'taxi',
    buildGeometry: () =>
      mergeColoredBoxes(
        [
          { w: 0.22, h: 0.56, l: 0.56, x: 0.78, y: 0.28, z: 1.25, colorHex: 0x1e2024 },
          { w: 0.22, h: 0.56, l: 0.56, x: -0.78, y: 0.28, z: 1.25, colorHex: 0x1e2024 },
          { w: 0.22, h: 0.56, l: 0.56, x: 0.78, y: 0.28, z: -1.25, colorHex: 0x1e2024 },
          { w: 0.22, h: 0.56, l: 0.56, x: -0.78, y: 0.28, z: -1.25, colorHex: 0x1e2024 },
          // Neutral white lower body tinted per instance via InstancedMesh.setColorAt
          { w: 1.74, h: 0.58, l: 4.05, x: 0, y: 0.58, z: 0, colorHex: 0xffffff },
          { w: 1.48, h: 0.46, l: 2.15, x: 0, y: 1.1, z: -0.1, colorHex: 0x334155 },
          { w: 1.42, h: 0.08, l: 2.0, x: 0, y: 1.37, z: -0.1, colorHex: 0xffffff },
        ],
        true,
      ),
  },
  bus: {
    kind: 'bus',
    lengthM: 9.2,
    widthM: 2.45,
    heightM: 3.05,
    halfExtents: [1.22, 1.52, 4.6],
    hornType: 'bus',
    // Generic BEST-inspired red city bus — zero real brand logos or emblems
    buildGeometry: () =>
      mergeColoredBoxes([
        { w: 0.3, h: 0.9, l: 0.9, x: 1.12, y: 0.45, z: 2.9, colorHex: 0x1e2024 },
        { w: 0.3, h: 0.9, l: 0.9, x: -1.12, y: 0.45, z: 2.9, colorHex: 0x1e2024 },
        { w: 0.3, h: 0.9, l: 0.9, x: 1.12, y: 0.45, z: -2.9, colorHex: 0x1e2024 },
        { w: 0.3, h: 0.9, l: 0.9, x: -1.12, y: 0.45, z: -2.9, colorHex: 0x1e2024 },
        { w: 2.42, h: 1.4, l: 9.1, x: 0, y: 1.1, z: 0, colorHex: 0xc81e1e },
        { w: 2.44, h: 0.14, l: 9.12, x: 0, y: 1.25, z: 0, colorHex: 0xfef08a },
        { w: 2.38, h: 0.85, l: 8.9, x: 0, y: 2.2, z: 0, colorHex: 0x1e293b },
        { w: 2.4, h: 0.42, l: 9.0, x: 0, y: 2.84, z: 0, colorHex: 0xdc2626 },
      ]),
  },
  scooter: {
    kind: 'scooter',
    lengthM: 1.85,
    widthM: 0.68,
    heightM: 1.55,
    halfExtents: [0.34, 0.78, 0.92],
    hornType: 'scooter',
    buildGeometry: () =>
      mergeColoredBoxes([
        { w: 0.14, h: 0.44, l: 0.44, x: 0, y: 0.22, z: 0.62, colorHex: 0x1e2024 },
        { w: 0.14, h: 0.44, l: 0.44, x: 0, y: 0.22, z: -0.62, colorHex: 0x1e2024 },
        { w: 0.48, h: 0.56, l: 1.55, x: 0, y: 0.55, z: 0, colorHex: 0x475569 },
        { w: 0.66, h: 0.08, l: 0.12, x: 0, y: 1.0, z: 0.48, colorHex: 0x94a3b8 },
        // Rider torso + helmet silhouette
        { w: 0.38, h: 0.52, l: 0.28, x: 0, y: 1.08, z: -0.1, colorHex: 0x334155 },
        { w: 0.26, h: 0.26, l: 0.26, x: 0, y: 1.48, z: -0.06, colorHex: 0xf1f5f9 },
      ]),
  },
};

export interface TrafficRenderBatches {
  readonly root: THREE.Group;
  readonly vehicleMeshes: Readonly<Record<TrafficVehicleKind, THREE.InstancedMesh>>;
  readonly signalPoles: THREE.InstancedMesh;
  readonly signalHousings: THREE.InstancedMesh;
  readonly signalRed: THREE.InstancedMesh;
  readonly signalAmber: THREE.InstancedMesh;
  readonly signalGreen: THREE.InstancedMesh;
  dispose(): void;
}

export function createTrafficRenderBatches(
  maxVehiclesPerKind: number,
  maxSignals: number,
): TrafficRenderBatches {
  const root = new THREE.Group();
  root.name = 'bambaiya-traffic-root';

  const bodyMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.52,
    metalness: 0.16,
  });

  const makeVehicleMesh = (kind: TrafficVehicleKind): THREE.InstancedMesh => {
    const geom = TRAFFIC_MODEL_REGISTRY[kind].buildGeometry();
    const mesh = new THREE.InstancedMesh(geom, bodyMat, maxVehiclesPerKind);
    mesh.name = `traffic_${kind}`;
    mesh.count = 0;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };

  const vehicleMeshes: Record<TrafficVehicleKind, THREE.InstancedMesh> = {
    taxi: makeVehicleMesh('taxi'),
    car: makeVehicleMesh('car'),
    bus: makeVehicleMesh('bus'),
    scooter: makeVehicleMesh('scooter'),
  };

  // Pre-seed car instance color buffer so Three.js allocates it once
  const tmpColor = new THREE.Color(0xffffff);
  for (let i = 0; i < maxVehiclesPerKind; i += 1) {
    vehicleMeshes.car.setColorAt(i, tmpColor);
  }
  if (vehicleMeshes.car.instanceColor) {
    vehicleMeshes.car.instanceColor.needsUpdate = true;
  }

  // Signal poles + housings + emissive R/A/G lenses
  const poleGeom = new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6);
  poleGeom.translate(0, 2.6, 0);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.6,
    metalness: 0.4,
  });
  const signalPoles = new THREE.InstancedMesh(poleGeom, poleMat, maxSignals);
  signalPoles.count = 0;
  signalPoles.frustumCulled = false;

  const housingGeom = new THREE.BoxGeometry(0.42, 1.15, 0.34);
  housingGeom.translate(0, 5.15, 0);
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.2,
  });
  const signalHousings = new THREE.InstancedMesh(housingGeom, housingMat, maxSignals);
  signalHousings.count = 0;
  signalHousings.frustumCulled = false;

  const lensGeom = new THREE.SphereGeometry(0.13, 8, 6);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  const signalRed = new THREE.InstancedMesh(lensGeom, redMat, maxSignals);
  signalRed.count = 0;
  signalRed.frustumCulled = false;
  const signalAmber = new THREE.InstancedMesh(lensGeom, amberMat, maxSignals);
  signalAmber.count = 0;
  signalAmber.frustumCulled = false;
  const signalGreen = new THREE.InstancedMesh(lensGeom, greenMat, maxSignals);
  signalGreen.count = 0;
  signalGreen.frustumCulled = false;

  root.add(signalPoles, signalHousings, signalRed, signalAmber, signalGreen);

  const dispose = (): void => {
    for (const kind of ['taxi', 'car', 'bus', 'scooter'] as const) {
      vehicleMeshes[kind].geometry.dispose();
    }
    bodyMat.dispose();
    poleGeom.dispose();
    poleMat.dispose();
    housingGeom.dispose();
    housingMat.dispose();
    lensGeom.dispose();
    redMat.dispose();
    amberMat.dispose();
    greenMat.dispose();
    root.removeFromParent();
  };

  return {
    root,
    vehicleMeshes,
    signalPoles,
    signalHousings,
    signalRed,
    signalAmber,
    signalGreen,
    dispose,
  };
}
