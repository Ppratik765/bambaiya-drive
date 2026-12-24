import * as THREE from 'three';
import type { InstanceBufferData } from '../core/worldInterfaces.ts';

/**
 * Shared rooftop prop type IDs matching pipeline/src/sb_pipeline/tiler/facade_attrs.py.
 */
export const ROOF_PROP_TYPE_IDS = {
  water_tank_cyl: 0,
  water_tank_box: 1,
  ac_condenser: 2,
  tv_antenna: 3,
  telecom_mast: 4,
} as const;

export type RoofPropKind = keyof typeof ROOF_PROP_TYPE_IDS;

export type RoofPropInstanceData = InstanceBufferData;

export interface RoofPropUniforms {
  uTimeSec: { value: number };
  uNightFactor: { value: number };
  uWetness: { value: number };
}

function appendColoredGeometry(
  targetPos: number[],
  targetNorm: number[],
  targetCol: number[],
  targetEmit: number[],
  geom: THREE.BufferGeometry,
  colorHex: number,
  emissiveRed = 0,
): void {
  const nonIndexed = geom.index ? geom.toNonIndexed() : geom;
  const posAttr = nonIndexed.getAttribute('position');
  let normAttr = nonIndexed.getAttribute('normal');
  if (!normAttr) {
    nonIndexed.computeVertexNormals();
    normAttr = nonIndexed.getAttribute('normal');
  }
  const color = new THREE.Color(colorHex);
  for (let i = 0; i < posAttr.count; i += 1) {
    targetPos.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
    targetNorm.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
    targetCol.push(color.r, color.g, color.b);
    targetEmit.push(emissiveRed);
  }
  if (nonIndexed !== geom) {
    nonIndexed.dispose();
  }
  geom.dispose();
}

function finalizeMergedGeometry(
  pos: number[],
  norm: number[],
  col: number[],
  emit: number[],
): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geom.setAttribute('aRoofBeacon', new THREE.Float32BufferAttribute(emit, 1));
  geom.computeBoundingSphere();
  return geom;
}

/**
 * Create shared low-poly vertex-colored geometries for all 5 rooftop prop types.
 * Zero per-building draw calls when rendered via InstancedMesh.
 */
export function createRoofPropGeometries(): Map<number, THREE.BufferGeometry> {
  const map = new Map<number, THREE.BufferGeometry>();

  // 0: Generic Sintex-style ribbed cylindrical water tank on low plinth blocks
  {
    const pos: number[] = [];
    const norm: number[] = [];
    const col: number[] = [];
    const emit: number[] = [];

    const plinth = new THREE.BoxGeometry(1.15, 0.25, 1.15);
    plinth.translate(0, 0.125, 0);
    appendColoredGeometry(pos, norm, col, emit, plinth, 0x64686d);

    const body = new THREE.CylinderGeometry(0.58, 0.58, 1.25, 10);
    body.translate(0, 0.875, 0);
    appendColoredGeometry(pos, norm, col, emit, body, 0x1c2530); // dark generic tank

    const rib1 = new THREE.CylinderGeometry(0.615, 0.615, 0.10, 10);
    rib1.translate(0, 0.58, 0);
    appendColoredGeometry(pos, norm, col, emit, rib1, 0x263240);

    const rib2 = new THREE.CylinderGeometry(0.615, 0.615, 0.10, 10);
    rib2.translate(0, 1.16, 0);
    appendColoredGeometry(pos, norm, col, emit, rib2, 0x263240);

    const lid = new THREE.CylinderGeometry(0.28, 0.30, 0.12, 8);
    lid.translate(0, 1.54, 0);
    appendColoredGeometry(pos, norm, col, emit, lid, 0x2f3b49);

    map.set(ROOF_PROP_TYPE_IDS.water_tank_cyl, finalizeMergedGeometry(pos, norm, col, emit));
  }

  // 1: Molded rectangular rooftop water tank (generic dark blue-grey)
  {
    const pos: number[] = [];
    const norm: number[] = [];
    const col: number[] = [];
    const emit: number[] = [];

    const plinth = new THREE.BoxGeometry(1.55, 0.22, 1.12);
    plinth.translate(0, 0.11, 0);
    appendColoredGeometry(pos, norm, col, emit, plinth, 0x6d7075);

    const tank = new THREE.BoxGeometry(1.42, 1.12, 0.98);
    tank.translate(0, 0.78, 0);
    appendColoredGeometry(pos, norm, col, emit, tank, 0x24466b); // generic slate-blue

    const cap = new THREE.BoxGeometry(1.48, 0.10, 1.04);
    cap.translate(0, 1.38, 0);
    appendColoredGeometry(pos, norm, col, emit, cap, 0x2c527a);

    map.set(ROOF_PROP_TYPE_IDS.water_tank_box, finalizeMergedGeometry(pos, norm, col, emit));
  }

  // 2: AC condenser unit box on roof rails with dark fan recess
  {
    const pos: number[] = [];
    const norm: number[] = [];
    const col: number[] = [];
    const emit: number[] = [];

    const unit = new THREE.BoxGeometry(1.15, 0.78, 0.56);
    unit.translate(0, 0.45, 0);
    appendColoredGeometry(pos, norm, col, emit, unit, 0xc3c0b8);

    const fan = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 8);
    fan.rotateX(Math.PI / 2);
    fan.translate(-0.2, 0.45, 0.29);
    appendColoredGeometry(pos, norm, col, emit, fan, 0x25282c);

    const feet1 = new THREE.BoxGeometry(0.14, 0.10, 0.62);
    feet1.translate(-0.42, 0.05, 0);
    appendColoredGeometry(pos, norm, col, emit, feet1, 0x4b4d50);

    const feet2 = new THREE.BoxGeometry(0.14, 0.10, 0.62);
    feet2.translate(0.42, 0.05, 0);
    appendColoredGeometry(pos, norm, col, emit, feet2, 0x4b4d50);

    map.set(ROOF_PROP_TYPE_IDS.ac_condenser, finalizeMergedGeometry(pos, norm, col, emit));
  }

  // 3: Simple galvanized TV Yagi antenna mast
  {
    const pos: number[] = [];
    const norm: number[] = [];
    const col: number[] = [];
    const emit: number[] = [];

    const mast = new THREE.CylinderGeometry(0.035, 0.05, 3.2, 6);
    mast.translate(0, 1.6, 0);
    appendColoredGeometry(pos, norm, col, emit, mast, 0x7a8086);

    const boom = new THREE.BoxGeometry(1.3, 0.04, 0.04);
    boom.translate(0, 3.05, 0);
    appendColoredGeometry(pos, norm, col, emit, boom, 0x9aa0a6);

    const cross1 = new THREE.BoxGeometry(0.04, 0.04, 0.85);
    cross1.translate(-0.42, 3.05, 0);
    appendColoredGeometry(pos, norm, col, emit, cross1, 0x9aa0a6);

    const cross2 = new THREE.BoxGeometry(0.04, 0.04, 0.62);
    cross2.translate(0.28, 3.05, 0);
    appendColoredGeometry(pos, norm, col, emit, cross2, 0x9aa0a6);

    map.set(ROOF_PROP_TYPE_IDS.tv_antenna, finalizeMergedGeometry(pos, norm, col, emit));
  }

  // 4: Tall rooftop telecom mast with blinking red aviation warning tip
  {
    const pos: number[] = [];
    const norm: number[] = [];
    const col: number[] = [];
    const emit: number[] = [];

    const base = new THREE.BoxGeometry(0.95, 0.45, 0.95);
    base.translate(0, 0.225, 0);
    appendColoredGeometry(pos, norm, col, emit, base, 0x62666b);

    const pole = new THREE.CylinderGeometry(0.09, 0.22, 7.6, 8);
    pole.translate(0, 4.2, 0);
    appendColoredGeometry(pos, norm, col, emit, pole, 0x90959a);

    const stripe = new THREE.CylinderGeometry(0.115, 0.14, 1.1, 8);
    stripe.translate(0, 6.2, 0);
    appendColoredGeometry(pos, norm, col, emit, stripe, 0xb8463a);

    for (let i = 0; i < 3; i += 1) {
      const ang = (i * Math.PI * 2) / 3;
      const panel = new THREE.BoxGeometry(0.18, 1.25, 0.10);
      panel.rotateY(ang);
      panel.translate(Math.sin(ang) * 0.34, 7.35, Math.cos(ang) * 0.34);
      appendColoredGeometry(pos, norm, col, emit, panel, 0xd8dadb);
    }

    const beacon = new THREE.SphereGeometry(0.14, 8, 6);
    beacon.translate(0, 8.15, 0);
    appendColoredGeometry(pos, norm, col, emit, beacon, 0xff2820, 1.0);

    map.set(ROOF_PROP_TYPE_IDS.telecom_mast, finalizeMergedGeometry(pos, norm, col, emit));
  }

  return map;
}

const ROOF_PROP_VERTEX_PREAMBLE = /* glsl */ `
attribute float aRoofBeacon;
varying float vRoofBeacon;
varying float vRoofPropSeed;
`;

const ROOF_PROP_VERTEX_BODY = /* glsl */ `
vRoofBeacon = aRoofBeacon;
#ifdef USE_INSTANCING
  vRoofPropSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
#else
  vRoofPropSeed = 0.25;
#endif
`;

const ROOF_PROP_FRAGMENT_PREAMBLE = /* glsl */ `
uniform float uTimeSec;
uniform float uNightFactor;
uniform float uWetness;
varying float vRoofBeacon;
varying float vRoofPropSeed;
`;

const ROOF_PROP_FRAGMENT_COLOR = /* glsl */ `
diffuseColor.rgb *= mix(1.0, 0.72, uWetness);
`;

const ROOF_PROP_FRAGMENT_EMISSIVE = /* glsl */ `
if (vRoofBeacon > 0.5) {
  float pulse = 0.5 + 0.5 * sin(uTimeSec * 3.14159 + vRoofPropSeed * 6.28318);
  float blink = smoothstep(0.25, 0.85, pulse);
  float vis = mix(0.22, 1.0, uNightFactor);
  totalEmissiveRadiance += vec3(1.0, 0.14, 0.08) * (1.8 * blink * vis);
}
`;

/**
 * Create a single shared MeshStandardMaterial for all instanced rooftop props.
 */
export function createRoofPropMaterial(
  sharedUniforms?: Partial<RoofPropUniforms>,
): THREE.MeshStandardMaterial {
  const uTimeSec = sharedUniforms?.uTimeSec ?? { value: 0 };
  const uNightFactor = sharedUniforms?.uNightFactor ?? { value: 0 };
  const uWetness = sharedUniforms?.uWetness ?? { value: 0 };

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.18,
  });
  mat.customProgramCacheKey = () => 'bambaiya-roof-props';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTimeSec = uTimeSec;
    shader.uniforms.uNightFactor = uNightFactor;
    shader.uniforms.uWetness = uWetness;
    shader.vertexShader =
      ROOF_PROP_VERTEX_PREAMBLE +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${ROOF_PROP_VERTEX_BODY}`,
      );
    shader.fragmentShader =
      ROOF_PROP_FRAGMENT_PREAMBLE +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\n${ROOF_PROP_FRAGMENT_COLOR}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\n${ROOF_PROP_FRAGMENT_EMISSIVE}`,
        );
  };
  return mat;
}

const _scratchDummy = new THREE.Object3D();
const _scratchCounts = new Map<number, number>();
const _scratchWriteIdx = new Map<number, number>();

/**
 * Group rooftop prop instances by prop type ID into InstancedMesh batches
 * (at most 5 draw calls per tile, zero per-building draw calls).
 */
export function buildRoofPropInstances(
  data: RoofPropInstanceData,
  geometries: ReadonlyMap<number, THREE.BufferGeometry>,
  material: THREE.Material,
  namePrefix = 'roof_props',
): THREE.InstancedMesh[] {
  if (data.count <= 0) {
    return [];
  }

  _scratchCounts.clear();
  for (let i = 0; i < data.count; i += 1) {
    const rawType = data.types[i] ?? ROOF_PROP_TYPE_IDS.water_tank_cyl;
    const resolvedType = geometries.has(rawType) ? rawType : ROOF_PROP_TYPE_IDS.water_tank_cyl;
    _scratchCounts.set(resolvedType, (_scratchCounts.get(resolvedType) ?? 0) + 1);
  }

  const meshes = new Map<number, THREE.InstancedMesh>();
  _scratchWriteIdx.clear();
  for (const [typeId, count] of _scratchCounts) {
    const geom = geometries.get(typeId);
    if (!geom || count <= 0) {
      continue;
    }
    const mesh = new THREE.InstancedMesh(geom, material, count);
    mesh.name = `${namePrefix}_type_${typeId}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    meshes.set(typeId, mesh);
    _scratchWriteIdx.set(typeId, 0);
  }

  for (let i = 0; i < data.count; i += 1) {
    const rawType = data.types[i] ?? ROOF_PROP_TYPE_IDS.water_tank_cyl;
    const resolvedType = geometries.has(rawType) ? rawType : ROOF_PROP_TYPE_IDS.water_tank_cyl;
    const mesh = meshes.get(resolvedType);
    if (!mesh) {
      continue;
    }
    const writeIdx = _scratchWriteIdx.get(resolvedType) ?? 0;
    _scratchWriteIdx.set(resolvedType, writeIdx + 1);

    const x = data.positions[i * 3] ?? 0;
    const y = data.positions[i * 3 + 1] ?? 0;
    const z = data.positions[i * 3 + 2] ?? 0;
    const yaw = data.yaws[i] ?? 0;
    const scale = data.scales[i] ?? 1;

    _scratchDummy.position.set(x, y, z);
    _scratchDummy.rotation.set(0, yaw, 0);
    _scratchDummy.scale.setScalar(scale > 0 ? scale : 1);
    _scratchDummy.updateMatrix();
    mesh.setMatrixAt(writeIdx, _scratchDummy.matrix);
  }

  const out: THREE.InstancedMesh[] = [];
  for (const mesh of meshes.values()) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    out.push(mesh);
  }
  return out;
}

/**
 * Convenience owner for shared rooftop prop geometries, material, and uniforms.
 */
export class RoofPropManager {
  readonly geometries: Map<number, THREE.BufferGeometry>;
  readonly material: THREE.MeshStandardMaterial;
  readonly uniforms: RoofPropUniforms;
  private disposed = false;

  constructor(sharedUniforms?: Partial<RoofPropUniforms>) {
    this.uniforms = {
      uTimeSec: sharedUniforms?.uTimeSec ?? { value: 0 },
      uNightFactor: sharedUniforms?.uNightFactor ?? { value: 0 },
      uWetness: sharedUniforms?.uWetness ?? { value: 0 },
    };
    this.geometries = createRoofPropGeometries();
    this.material = createRoofPropMaterial(this.uniforms);
  }

  createInstances(data: RoofPropInstanceData, namePrefix = 'roof_props'): THREE.InstancedMesh[] {
    return buildRoofPropInstances(data, this.geometries, this.material, namePrefix);
  }

  update(timeSec: number, nightFactor: number, wetness: number): void {
    this.uniforms.uTimeSec.value = timeSec;
    this.uniforms.uNightFactor.value = nightFactor;
    this.uniforms.uWetness.value = wetness;
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.material.dispose();
    for (const geom of this.geometries.values()) {
      geom.dispose();
    }
    this.geometries.clear();
  }
}
