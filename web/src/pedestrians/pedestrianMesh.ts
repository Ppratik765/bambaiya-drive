import * as THREE from 'three';

/**
 * 4 consolidated South Mumbai pedestrian silhouette archetypes (<= 4 instanced draw calls).
 */
export const PEDESTRIAN_VARIANT_NAMES: readonly string[] = [
  'kurta-pyjama',
  'saree',
  'commuter',
  'vendor-school',
];

export interface PedestrianMeshBundle {
  readonly group: THREE.Group;
  readonly meshes: readonly THREE.InstancedMesh[];
  readonly material: THREE.ShaderMaterial;
  readonly maxPerVariant: number;
  readonly instancedDrawCallCount: number;
  dispose(): void;
}

const PED_VERTEX_SHADER = /* glsl */ `
attribute float aPhase;
attribute float aSpeed;
attribute vec3 aShirtColor;
attribute float aPartKind; // 0 = leg, 1 = torso, 2 = arm, 3 = head, 4 = prop/accessory

uniform float uTime;

varying vec3 vColor;
varying vec3 vNormal;
varying float vCamDist;

void main() {
  vec3 skin = vec3(0.45, 0.30, 0.21);
  vec3 trouser = vec3(0.14, 0.16, 0.21);
  vec3 propCol = vec3(0.66, 0.50, 0.28);

  if (aPartKind < 0.5) {
    vColor = trouser;
  } else if (aPartKind < 1.5) {
    vColor = aShirtColor;
  } else if (aPartKind < 2.5) {
    vColor = mix(aShirtColor, skin, 0.35);
  } else if (aPartKind < 3.5) {
    vColor = skin;
  } else {
    vColor = propCol;
  }

  vNormal = normalize(mat3(instanceMatrix) * normal);

  vec3 pos = position;
  float moving = step(0.05, aSpeed);
  float stride = sin(uTime * (4.8 * max(0.35, aSpeed)) + aPhase) * moving;
  float side = pos.x >= 0.0 ? 1.0 : -1.0;

  if (aPartKind < 0.5) {
    // Leg walk swing
    float swing = max(0.0, 0.72 - pos.y) * 0.42 * stride * side;
    pos.z += swing;
  } else if (aPartKind > 1.5 && aPartKind < 2.5) {
    // Opposite-phase arm swing relative to legs
    float armSwing = max(0.0, 1.24 - pos.y) * 0.38 * (-stride) * side;
    pos.z += armSwing;
  } else {
    // Gentle vertical bob while walking
    pos.y += abs(stride) * 0.025;
  }

  vec4 worldPos = instanceMatrix * vec4(pos, 1.0);
  vec4 mvPos = viewMatrix * worldPos;
  vCamDist = -mvPos.z;
  gl_Position = projectionMatrix * mvPos;
}
`;

const PED_FRAGMENT_SHADER = /* glsl */ `
uniform float uFadeStartM;
uniform float uFadeEndM;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uGndCol;
uniform float uNight;
uniform float uWet;
uniform float uFlash;
uniform vec3 uFogColor;
uniform float uFogDensity;

varying vec3 vColor;
varying vec3 vNormal;
varying float vCamDist;

void main() {
  float alpha = 1.0 - smoothstep(uFadeStartM, uFadeEndM, vCamDist);
  if (alpha < 0.04) {
    discard;
  }
  vec3 N = normalize(vNormal);
  float nl = max(dot(N, normalize(uSunDir)), 0.0);
  vec3 amb = mix(uGndCol, uSkyCol, N.y * 0.5 + 0.5);
  vec3 litCol = vColor * (amb * 0.92 + uSunCol * nl * 0.72);
  // Warm street-lamp fill after dark so figures read cleanly without crushing to black
  litCol += vColor * vec3(1.0, 0.72, 0.42) * (0.28 * uNight);
  // Subtle damp cloth darkening + cool-blue sheen under monsoon rain/flash
  litCol *= (1.0 - 0.14 * uWet);
  litCol += vec3(0.66, 0.76, 1.0) * uFlash * (0.24 + 0.18 * max(N.y, 0.0));
  // Distance aerial haze fog tint
  float fogAmt = 1.0 - exp(-vCamDist * uFogDensity);
  litCol = mix(litCol, uFogColor, clamp(fogAmt, 0.0, 0.72));
  gl_FragColor = vec4(litCol, alpha);
}
`;

interface PedPartBox {
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly partKind: number; // 0=leg, 1=torso, 2=arm, 3=head, 4=prop/accessory
}

function buildVariantGeometry(variantIdx: number): THREE.BufferGeometry {
  const heightScale = variantIdx === 1 ? 0.96 : variantIdx === 3 ? 0.95 : 1.0;

  const isKurta = variantIdx === 0;
  const isSaree = variantIdx === 1;
  const isVendorOrSchool = variantIdx === 3;

  const torsoW = variantIdx === 2 ? 0.33 : isSaree ? 0.32 : 0.3;
  const torsoH = (isKurta ? 0.78 : isSaree ? 0.66 : 0.62) * heightScale;
  const torsoY = (isKurta ? 0.96 : 1.04) * heightScale;

  const boxes: PedPartBox[] = [
    isSaree
      ? { w: 0.3, h: 0.7 * heightScale, d: 0.22, x: 0, y: 0.35 * heightScale, z: 0, partKind: 1 }
      : {
          w: 0.12,
          h: 0.72 * heightScale,
          d: 0.13,
          x: -0.09,
          y: 0.36 * heightScale,
          z: 0,
          partKind: 0,
        },
    ...(isSaree
      ? []
      : [
          {
            w: 0.12,
            h: 0.72 * heightScale,
            d: 0.13,
            x: 0.09,
            y: 0.36 * heightScale,
            z: 0,
            partKind: 0,
          },
        ]),
    { w: torsoW, h: torsoH, d: 0.19, x: 0, y: torsoY, z: 0, partKind: 1 },
    {
      w: 0.09,
      h: 0.52 * heightScale,
      d: 0.1,
      x: -(torsoW * 0.5 + 0.055),
      y: 1.04 * heightScale,
      z: 0,
      partKind: 2,
    },
    {
      w: 0.09,
      h: 0.52 * heightScale,
      d: 0.1,
      x: torsoW * 0.5 + 0.055,
      y: 1.04 * heightScale,
      z: 0,
      partKind: 2,
    },
    { w: 0.21, h: 0.23 * heightScale, d: 0.21, x: 0, y: 1.5 * heightScale, z: 0, partKind: 3 },
  ];

  if (variantIdx === 2) {
    // Office satchel / commuter bag
    boxes.push({
      w: 0.22,
      h: 0.28 * heightScale,
      d: 0.11,
      x: 0,
      y: 1.08 * heightScale,
      z: -0.14,
      partKind: 4,
    });
  }

  if (isVendorOrSchool) {
    // Woven vendor basket balanced cleanly on head
    boxes.push({
      w: 0.42,
      h: 0.16,
      d: 0.42,
      x: 0,
      y: 1.69 * heightScale,
      z: 0,
      partKind: 4,
    });
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const partKinds: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  for (const b of boxes) {
    const g = new THREE.BoxGeometry(b.w, b.h, b.d);
    g.translate(b.x, b.y, b.z);
    const posAttr = g.getAttribute('position');
    const normAttr = g.getAttribute('normal');
    const idxAttr = g.getIndex();
    for (let i = 0; i < posAttr.count; i += 1) {
      positions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      normals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
      partKinds.push(b.partKind);
    }
    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i += 1) {
        indices.push(idxAttr.getX(i) + vertexOffset);
      }
    }
    vertexOffset += posAttr.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('aPartKind', new THREE.Float32BufferAttribute(partKinds, 1));
  merged.setIndex(indices);
  return merged;
}

export const MUMBAI_ATTIRE_PALETTE: readonly number[] = [
  0xcbd5e1, // crisp cotton white/grey
  0x2563eb, // royal blue shirt
  0xd97706, // saffron-amber kurta
  0x0f766e, // coastal teal
  0xbe123c, // muted crimson
  0x4f46e5, // indigo
  0xca8a04, // mustard
  0x475569, // slate office wear
];

/**
 * Create 4 instanced Mumbai pedestrian silhouette meshes sharing 1 vertex-animated
 * ShaderMaterial (opposite-phase arm/leg walk swing + engine-synced lighting + distance haze).
 * Strictly <= 4 instanced draw calls across all presets.
 */
export function createPedestrianInstancedMeshes(totalMaxCount = 240): PedestrianMeshBundle {
  const variantCount = PEDESTRIAN_VARIANT_NAMES.length; // 4
  const maxPerVariant = Math.ceil(totalMaxCount / variantCount);
  const group = new THREE.Group();
  group.name = 'bambaiya-pedestrians';

  const material = new THREE.ShaderMaterial({
    vertexShader: PED_VERTEX_SHADER,
    fragmentShader: PED_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uFadeStartM: { value: 160 },
      uFadeEndM: { value: 230 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.85, 0.35).normalize() },
      uSunCol: { value: new THREE.Vector3(0.85, 0.82, 0.78) },
      uSkyCol: { value: new THREE.Vector3(0.55, 0.62, 0.72) },
      uGndCol: { value: new THREE.Vector3(0.32, 0.3, 0.28) },
      uNight: { value: 0 },
      uWet: { value: 0 },
      uFlash: { value: 0 },
      uFogColor: { value: new THREE.Vector3(0.58, 0.64, 0.72) },
      uFogDensity: { value: 0.0012 },
    },
  });
  material.userData.m7rPass = 'forward-transparent';
  material.userData.m7rGbuffer = false;

  const meshes: THREE.InstancedMesh[] = [];
  for (let v = 0; v < variantCount; v += 1) {
    const geom = buildVariantGeometry(v);
    geom.setAttribute(
      'aPhase',
      new THREE.InstancedBufferAttribute(new Float32Array(maxPerVariant), 1),
    );
    geom.setAttribute(
      'aSpeed',
      new THREE.InstancedBufferAttribute(new Float32Array(maxPerVariant), 1),
    );
    geom.setAttribute(
      'aShirtColor',
      new THREE.InstancedBufferAttribute(new Float32Array(maxPerVariant * 3), 3),
    );
    const mesh = new THREE.InstancedMesh(geom, material, maxPerVariant);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.name = `bambaiya-ped-variant-${v}-${PEDESTRIAN_VARIANT_NAMES[v]}`;
    mesh.userData.m7rPass = 'forward-transparent';
    mesh.userData.m7rGbuffer = false;
    group.add(mesh);
    meshes.push(mesh);
  }

  return {
    group,
    meshes,
    material,
    maxPerVariant,
    instancedDrawCallCount: variantCount,
    dispose: () => {
      for (const m of meshes) {
        m.geometry.dispose();
        m.removeFromParent();
      }
      material.dispose();
      group.removeFromParent();
    },
  };
}
