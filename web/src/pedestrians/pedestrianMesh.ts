import * as THREE from 'three';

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

uniform float uTime;

varying vec3 vColor;
varying vec3 vNormal;

void main() {
  vColor = position.y > 0.72 && position.y < 1.38 ? aShirtColor : (position.y >= 1.38 ? vec3(0.45, 0.30, 0.21) : vec3(0.14, 0.16, 0.21));
  vNormal = normalize(mat3(instanceMatrix) * normal);

  vec3 pos = position;
  float stride = sin(uTime * (4.8 * max(0.35, aSpeed)) + aPhase) * step(0.05, aSpeed);

  // Subtle lower-body walk swing (split left/right legs by x sign)
  if (pos.y < 0.72) {
    float side = pos.x >= 0.0 ? 1.0 : -1.0;
    float swing = (0.72 - pos.y) * 0.36 * stride * side;
    pos.z += swing;
  } else {
    // Gentle vertical bob while walking
    pos.y += abs(stride) * 0.025;
  }

  vec4 worldPos = instanceMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const PED_FRAGMENT_SHADER = /* glsl */ `
varying vec3 vColor;
varying vec3 vNormal;

void main() {
  vec3 lightDir = normalize(vec3(0.45, 0.85, 0.35));
  float diff = max(0.28, dot(normalize(vNormal), lightDir));
  gl_FragColor = vec4(vColor * (0.45 + 0.65 * diff), 1.0);
}
`;

// 4 low-poly silhouettes merged per variant (legs + torso + head)
function buildVariantGeometry(variantIdx: number): THREE.BufferGeometry {
  const heightScale =
    variantIdx === 0 ? 1.0 : variantIdx === 1 ? 1.05 : variantIdx === 2 ? 0.94 : 0.98;
  const torsoWidth = variantIdx === 1 ? 0.34 : variantIdx === 2 ? 0.28 : 0.31;
  const tunicDrop = variantIdx === 3 ? -0.14 : 0;

  const boxes: { w: number; h: number; d: number; x: number; y: number; z: number }[] = [
    // Left & right legs
    { w: 0.12, h: 0.72 * heightScale, d: 0.13, x: -0.09, y: 0.36 * heightScale, z: 0 },
    { w: 0.12, h: 0.72 * heightScale, d: 0.13, x: 0.09, y: 0.36 * heightScale, z: 0 },
    // Torso (or longer kurta/tunic on variant 3)
    {
      w: torsoWidth,
      h: (0.64 - tunicDrop) * heightScale,
      d: 0.19,
      x: 0,
      y: (1.04 + tunicDrop * 0.5) * heightScale,
      z: 0,
    },
    // Head
    { w: 0.21, h: 0.23 * heightScale, d: 0.21, x: 0, y: 1.5 * heightScale, z: 0 },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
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
 * Create 4 instanced meshes (one per silhouette variant) sharing a single vertex-animated
 * ShaderMaterial — max 4 draw calls total for up to 240 pedestrians.
 */
export function createPedestrianInstancedMeshes(totalMaxCount = 240): PedestrianMeshBundle {
  const variantCount = 4;
  const maxPerVariant = Math.ceil(totalMaxCount / variantCount);
  const group = new THREE.Group();
  group.name = 'bambaiya-pedestrians';

  const material = new THREE.ShaderMaterial({
    vertexShader: PED_VERTEX_SHADER,
    fragmentShader: PED_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
    },
  });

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
    mesh.name = `bambaiya-ped-variant-${v}`;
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
