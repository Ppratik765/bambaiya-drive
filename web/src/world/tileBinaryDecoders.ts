import type { InstanceBufferData, TileColliderData } from '../core/worldInterfaces.ts';

export const BDIN_MAGIC = 'BDIN';
export const BDIN_VERSION = 1;
export const BDIN_STRIDE = 24;
export const BDIN_HEADER_BYTES = 16;

const GLB_MAGIC = 0x46546c67; // "glTF" LE
const GLB_VERSION = 2;
const GLB_HEADER_BYTES = 12;
const GLB_CHUNK_JSON = 0x4e4f534a; // "JSON" LE
const GLB_CHUNK_BIN = 0x004e4942; // "BIN\0" LE

const COMPONENT_INT8 = 5120;
const COMPONENT_UINT8 = 5121;
const COMPONENT_INT16 = 5122;
const COMPONENT_UINT16 = 5123;
const COMPONENT_UINT32 = 5125;
const COMPONENT_FLOAT = 5126;

const TYPE_COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
};

const COMPONENT_BYTES: Record<number, number> = {
  [COMPONENT_INT8]: 1,
  [COMPONENT_UINT8]: 1,
  [COMPONENT_INT16]: 2,
  [COMPONENT_UINT16]: 2,
  [COMPONENT_UINT32]: 4,
  [COMPONENT_FLOAT]: 4,
};

export interface MeshoptDecodeAdapter {
  ready: Promise<void>;
  decodeGltfBuffer: (
    target: Uint8Array,
    count: number,
    size: number,
    source: Uint8Array,
    mode: string,
    filter?: string,
  ) => void;
}

export interface ExtraVertexAttribute {
  readonly itemSize: number;
  readonly data: Float32Array;
}

export interface DecodedPrimitive {
  readonly nodeName: string;
  readonly materialName: string | null;
  readonly extras: Record<string, unknown> | null;
  readonly mode: number;
  readonly positions: Float32Array;
  readonly normals: Float32Array | null;
  readonly uvs: Float32Array | null;
  readonly archetypeId: Float32Array | null;
  readonly roofId: Float32Array | null;
  readonly buildingHeight: Float32Array | null;
  readonly buildingSeed: Float32Array | null;
  readonly heightSource: Float32Array | null;
  readonly extraAttributes: Readonly<Record<string, ExtraVertexAttribute>>;
  readonly indices: Uint16Array | Uint32Array | null;
}

const KNOWN_BUILDING_ATTRIBUTES = new Set([
  'POSITION',
  'NORMAL',
  'TEXCOORD_0',
  '_ARCHETYPE_ID',
  '_ROOF_ID',
  '_BUILDING_HEIGHT',
  '_BUILDING_SEED',
  '_HEIGHT_SOURCE',
]);

export interface DecodedGlbResult {
  readonly primitives: DecodedPrimitive[];
  readonly colliderData: TileColliderData | null;
}

interface GltfMeshoptExtension {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride: number;
  mode: 'ATTRIBUTES' | 'TRIANGLES' | 'INDICES';
  count: number;
  filter?: 'NONE' | 'OCTAHEDRAL' | 'QUATERNION' | 'EXPONENTIAL';
  fallback?: boolean;
}

interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  extensions?: {
    EXT_meshopt_compression?: GltfMeshoptExtension;
  };
}

interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  normalized?: boolean;
  count: number;
  type: string;
}

interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
}

interface GltfMesh {
  name?: string;
  extras?: Record<string, unknown>;
  primitives: GltfPrimitive[];
}

interface GltfNode {
  name?: string;
  children?: number[];
  mesh?: number;
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
  extras?: Record<string, unknown>;
}

interface GltfScene {
  nodes?: number[];
}

interface GltfMaterial {
  name?: string;
}

interface GltfJson {
  asset?: { version?: string };
  scene?: number;
  scenes?: GltfScene[];
  nodes?: GltfNode[];
  meshes?: GltfMesh[];
  materials?: GltfMaterial[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
}

interface DecodedBufferView {
  readonly bytes: Uint8Array;
  readonly byteStride: number;
}

/**
 * Parse a `"BDIN"` 24-byte little-endian instance buffer (`trees.bin`, `lamps.bin`, `props.bin`).
 */
export function parseBdinBuffer(buffer: ArrayBuffer): InstanceBufferData {
  if (buffer.byteLength < BDIN_HEADER_BYTES) {
    throw new Error(
      `Invalid BDIN buffer: expected at least ${BDIN_HEADER_BYTES} bytes, got ${buffer.byteLength}`,
    );
  }

  const bytes = new Uint8Array(buffer);
  const magic = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  if (magic !== BDIN_MAGIC) {
    throw new Error(`Invalid BDIN magic: expected "${BDIN_MAGIC}", got "${magic}"`);
  }

  const view = new DataView(buffer);
  const version = view.getUint16(4, true);
  if (version !== BDIN_VERSION) {
    throw new Error(`Unsupported BDIN version: expected ${BDIN_VERSION}, got ${version}`);
  }

  const stride = view.getUint16(6, true);
  if (stride !== BDIN_STRIDE) {
    throw new Error(`Invalid BDIN stride: expected ${BDIN_STRIDE}, got ${stride}`);
  }

  const count = view.getUint32(8, true);
  const flags = view.getUint32(12, true);
  const expectedBytes = BDIN_HEADER_BYTES + count * BDIN_STRIDE;
  if (buffer.byteLength !== expectedBytes) {
    throw new Error(
      `Invalid BDIN length for count=${count}: expected ${expectedBytes} bytes, got ${buffer.byteLength}`,
    );
  }

  const positions = new Float32Array(count * 3);
  const yaws = new Float32Array(count);
  const scales = new Float32Array(count);
  const types = new Uint16Array(count);
  const seeds = new Uint16Array(count);

  for (let i = 0; i < count; i += 1) {
    const off = BDIN_HEADER_BYTES + i * BDIN_STRIDE;
    const p = i * 3;
    positions[p] = view.getFloat32(off, true);
    positions[p + 1] = view.getFloat32(off + 4, true);
    positions[p + 2] = view.getFloat32(off + 8, true);
    yaws[i] = view.getFloat32(off + 12, true);
    scales[i] = view.getFloat32(off + 16, true);
    types[i] = view.getUint16(off + 20, true);
    seeds[i] = view.getUint16(off + 22, true);
  }

  return { count, flags, positions, yaws, scales, types, seeds };
}

function makeIdentityMatrix(): Float64Array {
  const m = new Float64Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function isIdentityMatrix(m: Float64Array): boolean {
  return (
    Math.abs(m[0]! - 1) < 1e-6 &&
    Math.abs(m[1]!) < 1e-6 &&
    Math.abs(m[2]!) < 1e-6 &&
    Math.abs(m[3]!) < 1e-6 &&
    Math.abs(m[4]!) < 1e-6 &&
    Math.abs(m[5]! - 1) < 1e-6 &&
    Math.abs(m[6]!) < 1e-6 &&
    Math.abs(m[7]!) < 1e-6 &&
    Math.abs(m[8]!) < 1e-6 &&
    Math.abs(m[9]!) < 1e-6 &&
    Math.abs(m[10]! - 1) < 1e-6 &&
    Math.abs(m[11]!) < 1e-6 &&
    Math.abs(m[12]!) < 1e-6 &&
    Math.abs(m[13]!) < 1e-6 &&
    Math.abs(m[14]!) < 1e-6 &&
    Math.abs(m[15]! - 1) < 1e-6
  );
}

function multiplyMatrices(a: Float64Array, b: Float64Array): Float64Array {
  const out = new Float64Array(16);
  for (let col = 0; col < 4; col += 1) {
    const b0 = b[col * 4]!;
    const b1 = b[col * 4 + 1]!;
    const b2 = b[col * 4 + 2]!;
    const b3 = b[col * 4 + 3]!;
    out[col * 4] = a[0]! * b0 + a[4]! * b1 + a[8]! * b2 + a[12]! * b3;
    out[col * 4 + 1] = a[1]! * b0 + a[5]! * b1 + a[9]! * b2 + a[13]! * b3;
    out[col * 4 + 2] = a[2]! * b0 + a[6]! * b1 + a[10]! * b2 + a[14]! * b3;
    out[col * 4 + 3] = a[3]! * b0 + a[7]! * b1 + a[11]! * b2 + a[15]! * b3;
  }
  return out;
}

function nodeLocalMatrix(node: GltfNode): Float64Array {
  if (node.matrix && node.matrix.length === 16) {
    return Float64Array.from(node.matrix);
  }
  const m = makeIdentityMatrix();
  const qx = node.rotation?.[0] ?? 0;
  const qy = node.rotation?.[1] ?? 0;
  const qz = node.rotation?.[2] ?? 0;
  const qw = node.rotation?.[3] ?? 1;

  const sx = node.scale?.[0] ?? 1;
  const sy = node.scale?.[1] ?? 1;
  const sz = node.scale?.[2] ?? 1;

  const x2 = qx + qx;
  const y2 = qy + qy;
  const z2 = qz + qz;
  const xx = qx * x2;
  const xy = qx * y2;
  const xz = qx * z2;
  const yy = qy * y2;
  const yz = qy * z2;
  const zz = qz * z2;
  const wx = qw * x2;
  const wy = qw * y2;
  const wz = qw * z2;

  m[0] = (1 - (yy + zz)) * sx;
  m[1] = (xy + wz) * sx;
  m[2] = (xz - wy) * sx;
  m[3] = 0;

  m[4] = (xy - wz) * sy;
  m[5] = (1 - (xx + zz)) * sy;
  m[6] = (yz + wx) * sy;
  m[7] = 0;

  m[8] = (xz + wy) * sz;
  m[9] = (yz - wx) * sz;
  m[10] = (1 - (xx + yy)) * sz;
  m[11] = 0;

  m[12] = node.translation?.[0] ?? 0;
  m[13] = node.translation?.[1] ?? 0;
  m[14] = node.translation?.[2] ?? 0;
  m[15] = 1;
  return m;
}

function transformPositions(positions: Float32Array, m: Float64Array): void {
  const m0 = m[0]!;
  const m1 = m[1]!;
  const m2 = m[2]!;
  const m4 = m[4]!;
  const m5 = m[5]!;
  const m6 = m[6]!;
  const m8 = m[8]!;
  const m9 = m[9]!;
  const m10 = m[10]!;
  const m12 = m[12]!;
  const m13 = m[13]!;
  const m14 = m[14]!;

  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]!;
    const y = positions[i + 1]!;
    const z = positions[i + 2]!;
    positions[i] = m0 * x + m4 * y + m8 * z + m12;
    positions[i + 1] = m1 * x + m5 * y + m9 * z + m13;
    positions[i + 2] = m2 * x + m6 * y + m10 * z + m14;
  }
}

function transformNormals(normals: Float32Array, m: Float64Array): void {
  // Inverse transpose of upper-left 3x3
  const a00 = m[0]!;
  const a01 = m[4]!;
  const a02 = m[8]!;
  const a10 = m[1]!;
  const a11 = m[5]!;
  const a12 = m[9]!;
  const a20 = m[2]!;
  const a21 = m[6]!;
  const a22 = m[10]!;

  const c00 = a11 * a22 - a12 * a21;
  const c01 = -(a10 * a22 - a12 * a20);
  const c02 = a10 * a21 - a11 * a20;
  const c10 = -(a01 * a22 - a02 * a21);
  const c11 = a00 * a22 - a02 * a20;
  const c12 = -(a00 * a21 - a01 * a20);
  const c20 = a01 * a12 - a02 * a11;
  const c21 = -(a00 * a12 - a02 * a10);
  const c22 = a00 * a11 - a01 * a10;

  const det = a00 * c00 + a01 * c01 + a02 * c02;
  if (Math.abs(det) < 1e-12) {
    return;
  }
  const invDet = 1 / det;

  // Cofactor matrix IS transpose(adjugate), so multiplying by cofactor * invDet applies invTranspose
  const n00 = c00 * invDet;
  const n01 = c01 * invDet;
  const n02 = c02 * invDet;
  const n10 = c10 * invDet;
  const n11 = c11 * invDet;
  const n12 = c12 * invDet;
  const n20 = c20 * invDet;
  const n21 = c21 * invDet;
  const n22 = c22 * invDet;

  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i]!;
    const y = normals[i + 1]!;
    const z = normals[i + 2]!;
    const nx = n00 * x + n01 * y + n02 * z;
    const ny = n10 * x + n11 * y + n12 * z;
    const nz = n20 * x + n21 * y + n22 * z;
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-8) {
      normals[i] = nx / len;
      normals[i + 1] = ny / len;
      normals[i + 2] = nz / len;
    }
  }
}

function readScalarComponent(
  view: DataView,
  byteOffset: number,
  componentType: number,
  normalized: boolean,
): number {
  switch (componentType) {
    case COMPONENT_FLOAT:
      return view.getFloat32(byteOffset, true);
    case COMPONENT_INT8: {
      const v = view.getInt8(byteOffset);
      return normalized ? Math.max(v / 127, -1) : v;
    }
    case COMPONENT_UINT8: {
      const v = view.getUint8(byteOffset);
      return normalized ? v / 255 : v;
    }
    case COMPONENT_INT16: {
      const v = view.getInt16(byteOffset, true);
      return normalized ? Math.max(v / 32767, -1) : v;
    }
    case COMPONENT_UINT16: {
      const v = view.getUint16(byteOffset, true);
      return normalized ? v / 65535 : v;
    }
    case COMPONENT_UINT32:
      return view.getUint32(byteOffset, true);
    default:
      throw new Error(`Unsupported glTF accessor componentType ${componentType}`);
  }
}

async function resolveBufferView(
  index: number,
  bufferViews: GltfBufferView[],
  binChunk: Uint8Array | null,
  cache: Map<number, DecodedBufferView>,
  meshopt?: MeshoptDecodeAdapter,
): Promise<DecodedBufferView> {
  const existing = cache.get(index);
  if (existing) {
    return existing;
  }

  const bv = bufferViews[index];
  if (!bv) {
    throw new Error(`Missing glTF bufferView index ${index}`);
  }

  const ext = bv.extensions?.EXT_meshopt_compression;
  if (ext) {
    if (ext.buffer !== 0) {
      throw new Error(`Unsupported external buffer ${ext.buffer} in EXT_meshopt_compression`);
    }
    if (!binChunk) {
      throw new Error('GLB BIN chunk missing for EXT_meshopt_compression');
    }
    const extOffset = ext.byteOffset ?? 0;
    if (extOffset < 0 || extOffset + ext.byteLength > binChunk.byteLength) {
      throw new Error(`EXT_meshopt_compression range out of BIN bounds in bufferView ${index}`);
    }

    if (meshopt) {
      await meshopt.ready;
      const target = new Uint8Array(ext.count * ext.byteStride);
      const source = binChunk.subarray(extOffset, extOffset + ext.byteLength);
      meshopt.decodeGltfBuffer(
        target,
        ext.count,
        ext.byteStride,
        source,
        ext.mode,
        ext.filter ?? 'NONE',
      );
      const resolved: DecodedBufferView = {
        bytes: target,
        byteStride: bv.byteStride ?? ext.byteStride,
      };
      cache.set(index, resolved);
      return resolved;
    }

    if (ext.fallback) {
      const fbOffset = bv.byteOffset ?? 0;
      if (fbOffset + bv.byteLength <= binChunk.byteLength) {
        const resolved: DecodedBufferView = {
          bytes: binChunk.subarray(fbOffset, fbOffset + bv.byteLength),
          byteStride: bv.byteStride ?? 0,
        };
        cache.set(index, resolved);
        return resolved;
      }
    }

    throw new Error(
      `MeshoptDecoder required to decode EXT_meshopt_compression bufferView ${index}`,
    );
  }

  if (bv.buffer !== 0) {
    throw new Error(`Unsupported external glTF buffer ${bv.buffer}`);
  }
  if (!binChunk) {
    throw new Error(`GLB BIN chunk missing for bufferView ${index}`);
  }
  const bvOffset = bv.byteOffset ?? 0;
  if (bvOffset < 0 || bvOffset + bv.byteLength > binChunk.byteLength) {
    throw new Error(`glTF bufferView ${index} exceeds BIN chunk bounds`);
  }
  const resolved: DecodedBufferView = {
    bytes: binChunk.subarray(bvOffset, bvOffset + bv.byteLength),
    byteStride: bv.byteStride ?? 0,
  };
  cache.set(index, resolved);
  return resolved;
}

async function readFloatAccessor(
  accessorIndex: number,
  expectedComponents: number | null,
  accessors: GltfAccessor[],
  bufferViews: GltfBufferView[],
  binChunk: Uint8Array | null,
  bvCache: Map<number, DecodedBufferView>,
  meshopt?: MeshoptDecodeAdapter,
): Promise<Float32Array> {
  const accessor = accessors[accessorIndex];
  if (!accessor) {
    throw new Error(`Missing glTF accessor ${accessorIndex}`);
  }
  const numComp = TYPE_COMPONENTS[accessor.type];
  if (!numComp) {
    throw new Error(`Unsupported glTF accessor type "${accessor.type}"`);
  }
  if (expectedComponents !== null && numComp !== expectedComponents) {
    throw new Error(
      `Unexpected glTF accessor ${accessorIndex} type "${accessor.type}": expected ${expectedComponents} components`,
    );
  }
  const compBytes = COMPONENT_BYTES[accessor.componentType];
  if (!compBytes) {
    throw new Error(`Unsupported glTF accessor componentType ${accessor.componentType}`);
  }

  const out = new Float32Array(accessor.count * numComp);
  if (accessor.bufferView === undefined) {
    return out;
  }

  const bv = await resolveBufferView(accessor.bufferView, bufferViews, binChunk, bvCache, meshopt);
  const accOffset = accessor.byteOffset ?? 0;
  const elemSize = numComp * compBytes;
  const stride = bv.byteStride > 0 ? bv.byteStride : elemSize;
  const requiredEnd =
    accOffset + (accessor.count > 0 ? (accessor.count - 1) * stride + elemSize : 0);
  if (requiredEnd > bv.bytes.byteLength) {
    throw new Error(
      `glTF accessor ${accessorIndex} exceeds bufferView ${accessor.bufferView} length`,
    );
  }

  const normalized = Boolean(accessor.normalized);
  if (
    accessor.componentType === COMPONENT_FLOAT &&
    stride === elemSize &&
    (bv.bytes.byteOffset + accOffset) % 4 === 0
  ) {
    out.set(
      new Float32Array(bv.bytes.buffer, bv.bytes.byteOffset + accOffset, accessor.count * numComp),
    );
    return out;
  }

  const dv = new DataView(bv.bytes.buffer, bv.bytes.byteOffset, bv.bytes.byteLength);
  for (let i = 0; i < accessor.count; i += 1) {
    const base = accOffset + i * stride;
    const outBase = i * numComp;
    for (let c = 0; c < numComp; c += 1) {
      out[outBase + c] = readScalarComponent(
        dv,
        base + c * compBytes,
        accessor.componentType,
        normalized,
      );
    }
  }
  return out;
}

async function readIndicesAccessor(
  accessorIndex: number,
  accessors: GltfAccessor[],
  bufferViews: GltfBufferView[],
  binChunk: Uint8Array | null,
  bvCache: Map<number, DecodedBufferView>,
  meshopt?: MeshoptDecodeAdapter,
): Promise<Uint16Array | Uint32Array> {
  const accessor = accessors[accessorIndex];
  if (!accessor) {
    throw new Error(`Missing glTF index accessor ${accessorIndex}`);
  }
  if (accessor.type !== 'SCALAR') {
    throw new Error(`Index accessor ${accessorIndex} must be SCALAR, got "${accessor.type}"`);
  }
  if (accessor.bufferView === undefined) {
    return new Uint16Array(accessor.count);
  }
  const bv = await resolveBufferView(accessor.bufferView, bufferViews, binChunk, bvCache, meshopt);
  const accOffset = accessor.byteOffset ?? 0;
  const compBytes = COMPONENT_BYTES[accessor.componentType];
  if (!compBytes) {
    throw new Error(`Unsupported index componentType ${accessor.componentType}`);
  }
  const stride = bv.byteStride > 0 ? bv.byteStride : compBytes;
  const requiredEnd =
    accOffset + (accessor.count > 0 ? (accessor.count - 1) * stride + compBytes : 0);
  if (requiredEnd > bv.bytes.byteLength) {
    throw new Error(`Index accessor ${accessorIndex} exceeds bufferView bounds`);
  }

  const dv = new DataView(bv.bytes.buffer, bv.bytes.byteOffset, bv.bytes.byteLength);
  if (accessor.componentType === COMPONENT_UINT32) {
    const out = new Uint32Array(accessor.count);
    for (let i = 0; i < accessor.count; i += 1) {
      out[i] = dv.getUint32(accOffset + i * stride, true);
    }
    return out;
  }

  const out = new Uint16Array(accessor.count);
  if (accessor.componentType === COMPONENT_UINT16) {
    for (let i = 0; i < accessor.count; i += 1) {
      out[i] = dv.getUint16(accOffset + i * stride, true);
    }
    return out;
  }
  if (accessor.componentType === COMPONENT_UINT8) {
    for (let i = 0; i < accessor.count; i += 1) {
      out[i] = dv.getUint8(accOffset + i * stride);
    }
    return out;
  }
  throw new Error(`Unsupported index componentType ${accessor.componentType}`);
}

function appendColliderGeometry(
  targetPositions: number[],
  targetIndices: number[],
  positions: Float32Array,
  indices: Uint16Array | Uint32Array | null,
): void {
  const vertexOffset = targetPositions.length / 3;
  for (let i = 0; i < positions.length; i += 1) {
    targetPositions.push(positions[i]!);
  }
  if (indices) {
    for (let i = 0; i < indices.length; i += 1) {
      targetIndices.push(vertexOffset + indices[i]!);
    }
  } else {
    const vertCount = positions.length / 3;
    for (let i = 0; i < vertCount; i += 1) {
      targetIndices.push(vertexOffset + i);
    }
  }
}

/**
 * Parse a GLB 2.0 binary tile asset (decoding `EXT_meshopt_compression` when present).
 */
export async function parseGlbBuffer(
  buffer: ArrayBuffer,
  meshopt?: MeshoptDecodeAdapter,
  defaultTx = 0,
  defaultTz = 0,
  tileSizeM = 256,
): Promise<DecodedGlbResult> {
  if (buffer.byteLength < GLB_HEADER_BYTES) {
    throw new Error(
      `Invalid GLB buffer: expected at least ${GLB_HEADER_BYTES} bytes, got ${buffer.byteLength}`,
    );
  }

  const dv = new DataView(buffer);
  const magic = dv.getUint32(0, true);
  if (magic !== GLB_MAGIC) {
    throw new Error(`Invalid GLB magic: 0x${magic.toString(16)}`);
  }

  const version = dv.getUint32(4, true);
  if (version !== GLB_VERSION) {
    throw new Error(`Unsupported GLB version: ${version}`);
  }

  const totalLength = dv.getUint32(8, true);
  if (totalLength < GLB_HEADER_BYTES || totalLength > buffer.byteLength) {
    throw new Error(`Invalid GLB length ${totalLength} for buffer of ${buffer.byteLength} bytes`);
  }

  let offset = GLB_HEADER_BYTES;
  let jsonChunk: Uint8Array | null = null;
  let binChunk: Uint8Array | null = null;

  while (offset < totalLength) {
    if (offset + 8 > totalLength) {
      throw new Error(`Truncated GLB chunk header at byte ${offset}`);
    }
    const chunkLength = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkLength > totalLength) {
      throw new Error(
        `Truncated GLB chunk payload at byte ${offset}: length=${chunkLength}, total=${totalLength}`,
      );
    }
    if (chunkType === GLB_CHUNK_JSON && jsonChunk === null) {
      jsonChunk = new Uint8Array(buffer, offset, chunkLength);
    } else if (chunkType === GLB_CHUNK_BIN && binChunk === null) {
      binChunk = new Uint8Array(buffer, offset, chunkLength);
    }
    offset += chunkLength;
  }

  if (!jsonChunk) {
    throw new Error('GLB missing JSON chunk');
  }

  const gltfText = new TextDecoder('utf-8').decode(jsonChunk);
  const gltf = JSON.parse(gltfText) as GltfJson;
  const nodes = gltf.nodes ?? [];
  const meshes = gltf.meshes ?? [];
  const materials = gltf.materials ?? [];
  const accessors = gltf.accessors ?? [];
  const bufferViews = gltf.bufferViews ?? [];

  const bvCache = new Map<number, DecodedBufferView>();
  const primitives: DecodedPrimitive[] = [];

  const groundPosAcc: number[] = [];
  const groundIdxAcc: number[] = [];
  const buildingPosAcc: number[] = [];
  const buildingIdxAcc: number[] = [];
  let hasCollider = false;
  let resolvedTx = defaultTx;
  let resolvedTz = defaultTz;

  const visitedNodes = new Set<number>();

  async function visitNode(
    nodeIndex: number,
    parentMatrix: Float64Array,
    inheritedName: string,
    inheritedExtras: Record<string, unknown> | null,
  ): Promise<void> {
    if (visitedNodes.has(nodeIndex)) {
      return;
    }
    visitedNodes.add(nodeIndex);

    const node = nodes[nodeIndex];
    if (!node) {
      return;
    }

    const worldMatrix = multiplyMatrices(parentMatrix, nodeLocalMatrix(node));
    const nodeName = node.name ?? inheritedName;
    const nodeExtras = node.extras ?? inheritedExtras;

    if (node.mesh !== undefined) {
      const mesh = meshes[node.mesh];
      if (!mesh) {
        throw new Error(`Missing glTF mesh index ${node.mesh}`);
      }
      const effectiveExtras = nodeExtras ?? mesh.extras ?? null;
      const effectiveName = nodeName || mesh.name || '';
      const applyTransform = !isIdentityMatrix(worldMatrix);

      if (effectiveExtras) {
        if (typeof effectiveExtras.tx === 'number') {
          resolvedTx = effectiveExtras.tx;
        }
        if (typeof effectiveExtras.tz === 'number') {
          resolvedTz = effectiveExtras.tz;
        }
      }

      for (const prim of mesh.primitives) {
        const posAccIndex = prim.attributes.POSITION;
        if (posAccIndex === undefined) {
          throw new Error(`Mesh primitive on node "${effectiveName}" missing POSITION attribute`);
        }

        const positions = await readFloatAccessor(
          posAccIndex,
          3,
          accessors,
          bufferViews,
          binChunk,
          bvCache,
          meshopt,
        );
        if (applyTransform) {
          transformPositions(positions, worldMatrix);
        }

        const normals =
          prim.attributes.NORMAL !== undefined
            ? await readFloatAccessor(
                prim.attributes.NORMAL,
                3,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;
        if (normals && applyTransform) {
          transformNormals(normals, worldMatrix);
        }

        const uvs =
          prim.attributes.TEXCOORD_0 !== undefined
            ? await readFloatAccessor(
                prim.attributes.TEXCOORD_0,
                2,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const archetypeId =
          prim.attributes._ARCHETYPE_ID !== undefined
            ? await readFloatAccessor(
                prim.attributes._ARCHETYPE_ID,
                1,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const roofId =
          prim.attributes._ROOF_ID !== undefined
            ? await readFloatAccessor(
                prim.attributes._ROOF_ID,
                1,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const buildingHeight =
          prim.attributes._BUILDING_HEIGHT !== undefined
            ? await readFloatAccessor(
                prim.attributes._BUILDING_HEIGHT,
                1,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const buildingSeed =
          prim.attributes._BUILDING_SEED !== undefined
            ? await readFloatAccessor(
                prim.attributes._BUILDING_SEED,
                1,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const heightSource =
          prim.attributes._HEIGHT_SOURCE !== undefined
            ? await readFloatAccessor(
                prim.attributes._HEIGHT_SOURCE,
                1,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const extraAttributes: Record<string, ExtraVertexAttribute> = {};
        for (const [attrName, accIdx] of Object.entries(prim.attributes)) {
          if (KNOWN_BUILDING_ATTRIBUTES.has(attrName)) {
            continue;
          }
          if (!attrName.startsWith('_') && attrName !== 'COLOR_0') {
            continue;
          }
          const acc = accessors[accIdx];
          if (!acc) {
            continue;
          }
          const itemSize = TYPE_COMPONENTS[acc.type];
          if (!itemSize || itemSize > 4) {
            continue;
          }
          const data = await readFloatAccessor(
            accIdx,
            itemSize,
            accessors,
            bufferViews,
            binChunk,
            bvCache,
            meshopt,
          );
          extraAttributes[attrName] = { itemSize, data };
        }

        const indices =
          prim.indices !== undefined
            ? await readIndicesAccessor(
                prim.indices,
                accessors,
                bufferViews,
                binChunk,
                bvCache,
                meshopt,
              )
            : null;

        const materialName =
          prim.material !== undefined ? (materials[prim.material]?.name ?? null) : null;

        if (effectiveName.startsWith('collider_ground_')) {
          hasCollider = true;
          appendColliderGeometry(groundPosAcc, groundIdxAcc, positions, indices);
        } else if (effectiveName.startsWith('collider_buildings_')) {
          hasCollider = true;
          appendColliderGeometry(buildingPosAcc, buildingIdxAcc, positions, indices);
        }

        primitives.push({
          nodeName: effectiveName,
          materialName,
          extras: effectiveExtras,
          mode: prim.mode ?? 4,
          positions,
          normals,
          uvs,
          archetypeId,
          roofId,
          buildingHeight,
          buildingSeed,
          heightSource,
          extraAttributes,
          indices,
        });
      }
    }

    if (node.children) {
      for (const childIdx of node.children) {
        await visitNode(childIdx, worldMatrix, nodeName, nodeExtras);
      }
    }
  }

  const rootMatrix = makeIdentityMatrix();
  const activeScene = gltf.scenes?.[gltf.scene ?? 0];
  if (activeScene?.nodes && activeScene.nodes.length > 0) {
    for (const rootIdx of activeScene.nodes) {
      await visitNode(rootIdx, rootMatrix, '', null);
    }
  } else {
    const childSet = new Set<number>();
    for (const node of nodes) {
      if (node.children) {
        for (const c of node.children) {
          childSet.add(c);
        }
      }
    }
    for (let i = 0; i < nodes.length; i += 1) {
      if (!childSet.has(i)) {
        await visitNode(i, rootMatrix, '', null);
      }
    }
  }

  const colliderData: TileColliderData | null = hasCollider
    ? {
        tx: resolvedTx,
        tz: resolvedTz,
        centerX: (resolvedTx + 0.5) * tileSizeM,
        centerZ: (resolvedTz + 0.5) * tileSizeM,
        groundPositions: new Float32Array(groundPosAcc),
        groundIndices: new Uint32Array(groundIdxAcc),
        buildingPositions: new Float32Array(buildingPosAcc),
        buildingIndices: new Uint32Array(buildingIdxAcc),
      }
    : null;

  return { primitives, colliderData };
}

function addTransferableBuffer(set: Set<ArrayBuffer>, view: ArrayBufferView | null): void {
  if (view && view.buffer instanceof ArrayBuffer) {
    set.add(view.buffer);
  }
}

/**
 * Collect unique `ArrayBuffer` instances backing a `DecodedGlbResult` for zero-copy worker transfer.
 */
export function collectGlbTransferables(result: DecodedGlbResult): ArrayBuffer[] {
  const buffers = new Set<ArrayBuffer>();
  for (const prim of result.primitives) {
    addTransferableBuffer(buffers, prim.positions);
    addTransferableBuffer(buffers, prim.normals);
    addTransferableBuffer(buffers, prim.uvs);
    addTransferableBuffer(buffers, prim.archetypeId);
    addTransferableBuffer(buffers, prim.roofId);
    addTransferableBuffer(buffers, prim.buildingHeight);
    addTransferableBuffer(buffers, prim.buildingSeed);
    addTransferableBuffer(buffers, prim.heightSource);
    for (const extra of Object.values(prim.extraAttributes)) {
      addTransferableBuffer(buffers, extra.data);
    }
    addTransferableBuffer(buffers, prim.indices);
  }
  if (result.colliderData) {
    addTransferableBuffer(buffers, result.colliderData.groundPositions);
    addTransferableBuffer(buffers, result.colliderData.groundIndices);
    addTransferableBuffer(buffers, result.colliderData.buildingPositions);
    addTransferableBuffer(buffers, result.colliderData.buildingIndices);
  }
  return Array.from(buffers);
}

/**
 * Collect unique `ArrayBuffer` instances backing an `InstanceBufferData` for zero-copy worker transfer.
 */
export function collectInstanceTransferables(data: InstanceBufferData): ArrayBuffer[] {
  const buffers = new Set<ArrayBuffer>();
  addTransferableBuffer(buffers, data.positions);
  addTransferableBuffer(buffers, data.yaws);
  addTransferableBuffer(buffers, data.scales);
  addTransferableBuffer(buffers, data.types);
  addTransferableBuffer(buffers, data.seeds);
  return Array.from(buffers);
}
