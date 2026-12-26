import * as THREE from 'three';

export const PEDESTRIAN_VARIANT_NAMES: readonly string[] = [
  'kurta-pyjama',
  'saree',
  'shirt-trousers',
  'jeans-tshirt',
  'school-uniform',
  'office-wear',
  'vendor-basket',
  'cap-dupatta',
];

export interface PedestrianMeshBundle {
  readonly group: THREE.Group;
  readonly meshes: readonly THREE.InstancedMesh[];
  readonly material: THREE.ShaderMaterial;
  readonly maxPerVariant: number;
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

varying vec3 vColor;
varying vec3 vNormal;
varying float vCamDist;

void main() {
  float alpha = 1.0 - smoothstep(uFadeStartM, uFadeEndM, vCamDist);
  if (alpha < 0.04) {
    discard;
  }
  vec3 lightDir = normalize(vec3(0.45, 0.85, 0.35));
  float diff = max(0.32, dot(normalize(vNormal), lightDir));
  gl_FragColor = vec4(vColor * (0.48 + 0.62 * diff), alpha);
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
  const heightScale =
    variantIdx === 4
      ? 0.82 // school uniform (younger/smaller)
      : variantIdx === 1
        ? 0.96
        : variantIdx === 5
          ? 1.03
          : variantIdx === 6
            ? 0.97
            : 1.0;

  const isSaree = variantIdx === 1;
  const isKurta = variantIdx === 0;
  const isVendor = variantIdx === 6;
  const hasCapDupatta = variantIdx === 7;
  const hasBag = variantIdx === 4 || variantIdx === 5;

  const torsoW = variantIdx === 5 ? 0.34 : isSaree ? 0.32 : 0.3;
  const torsoH = (isKurta ? 0.78 : isSaree ? 0.66 : 0.62) * heightScale;
  const torsoY = (isKurta ? 0.96 : 1.04) * heightScale;

  const boxes: PedPartBox[] = [
    // Legs (or draped lower saree skirt silhouette)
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
    // Torso
    { w: torsoW, h: torsoH, d: 0.19, x: 0, y: torsoY, z: 0, partKind: 1 },
    // Articulated left & right arms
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
    // Head
    { w: 0.21, h: 0.23 * heightScale, d: 0.21, x: 0, y: 1.5 * heightScale, z: 0, partKind: 3 },
  ];

  // Variant-specific Mumbai silhouette accessories
  if (isVendor) {
    // Woven basket balanced neatly on head
    boxes.push({
      w: 0.44,
      h: 0.18,
      d: 0.44,
      x: 0,
      y: 1.7 * heightScale,
      z: 0,
      partKind: 4,
    });
  }
  if (hasBag) {
    // Backpack / office satchel
    boxes.push({
      w: 0.24,
      h: 0.32 * heightScale,
      d: 0.12,
      x: 0,
      y: 1.08 * heightScale,
      z: -0.15,
      partKind: 4,
    });
  }
  if (hasCapDupatta) {
    // Cap / draped scarf silhouette
    boxes.push({
      w: 0.25,
      h: 0.08,
      d: 0.27,
      x: 0,
      y: 1.63 * heightScale,
      z: 0.02,
      partKind: 4,
    });
    boxes.push({
      w: 0.34,
      h: 0.08,
      d: 0.22,
      x: 0,
      y: 1.33 * heightScale,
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
 * Create 8 instanced Mumbai pedestrian silhouette meshes sharing 1 vertex-animated
 * ShaderMaterial (opposite-phase arm/leg walk swing + distance fade). Max 8 draw calls.
 */
export function createPedestrianInstancedMeshes(totalMaxCount = 240): PedestrianMeshBundle {
  const variantCount = PEDESTRIAN_VARIANT_NAMES.length; // 8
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
