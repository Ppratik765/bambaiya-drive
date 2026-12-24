import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';
import {
  BDIN_HEADER_BYTES,
  BDIN_STRIDE,
  parseBdinBuffer,
  parseGlbBuffer,
} from '../../src/world/tileBinaryDecoders.ts';

function buildBdinBuffer(
  records: ReadonlyArray<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    scale: number;
    type: number;
    seed16: number;
  }>,
  flags = 0,
): ArrayBuffer {
  const buf = new ArrayBuffer(BDIN_HEADER_BYTES + records.length * BDIN_STRIDE);
  const bytes = new Uint8Array(buf);
  bytes[0] = 'B'.charCodeAt(0);
  bytes[1] = 'D'.charCodeAt(0);
  bytes[2] = 'I'.charCodeAt(0);
  bytes[3] = 'N'.charCodeAt(0);
  const dv = new DataView(buf);
  dv.setUint16(4, 1, true);
  dv.setUint16(6, BDIN_STRIDE, true);
  dv.setUint32(8, records.length, true);
  dv.setUint32(12, flags, true);

  records.forEach((rec, i) => {
    const off = BDIN_HEADER_BYTES + i * BDIN_STRIDE;
    dv.setFloat32(off, rec.x, true);
    dv.setFloat32(off + 4, rec.y, true);
    dv.setFloat32(off + 8, rec.z, true);
    dv.setFloat32(off + 12, rec.yaw, true);
    dv.setFloat32(off + 16, rec.scale, true);
    dv.setUint16(off + 20, rec.type, true);
    dv.setUint16(off + 22, rec.seed16, true);
  });

  return buf;
}

function buildMinimalGlb(gltfJson: unknown, binData: Uint8Array): ArrayBuffer {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(gltfJson));
  const jsonPad = (4 - (jsonBytes.byteLength % 4)) % 4;
  const jsonChunkLen = jsonBytes.byteLength + jsonPad;

  const binPad = (4 - (binData.byteLength % 4)) % 4;
  const binChunkLen = binData.byteLength + binPad;

  const totalLen = 12 + 8 + jsonChunkLen + (binData.byteLength > 0 ? 8 + binChunkLen : 0);
  const buf = new ArrayBuffer(totalLen);
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);

  dv.setUint32(0, 0x46546c67, true); // glTF
  dv.setUint32(4, 2, true);
  dv.setUint32(8, totalLen, true);

  let off = 12;
  dv.setUint32(off, jsonChunkLen, true);
  dv.setUint32(off + 4, 0x4e4f534a, true); // JSON
  off += 8;
  u8.set(jsonBytes, off);
  for (let i = 0; i < jsonPad; i += 1) {
    u8[off + jsonBytes.byteLength + i] = 0x20;
  }
  off += jsonChunkLen;

  if (binData.byteLength > 0) {
    dv.setUint32(off, binChunkLen, true);
    dv.setUint32(off + 4, 0x004e4942, true); // BIN\0
    off += 8;
    u8.set(binData, off);
  }

  return buf;
}

describe('parseBdinBuffer', () => {
  it('parses valid BDIN headers and 24-byte LE records', () => {
    const buf = buildBdinBuffer(
      [
        { x: -12.5, y: 3.25, z: 44.0, yaw: 1.5, scale: 1.2, type: 2, seed16: 0xbeef },
        { x: 100.0, y: 0.0, z: -80.5, yaw: 3.14, scale: 0.9, type: 5, seed16: 42 },
      ],
      1,
    );

    const parsed = parseBdinBuffer(buf);
    expect(parsed.count).toBe(2);
    expect(parsed.flags).toBe(1);
    expect(Array.from(parsed.positions)).toEqual([-12.5, 3.25, 44.0, 100.0, 0.0, -80.5]);
    expect(parsed.yaws[0]).toBeCloseTo(1.5, 5);
    expect(parsed.yaws[1]).toBeCloseTo(3.14, 5);
    expect(parsed.scales[0]).toBeCloseTo(1.2, 5);
    expect(parsed.scales[1]).toBeCloseTo(0.9, 5);
    expect(Array.from(parsed.types)).toEqual([2, 5]);
    expect(Array.from(parsed.seeds)).toEqual([0xbeef, 42]);
  });

  it('parses an empty zero-count BDIN buffer', () => {
    const buf = buildBdinBuffer([]);
    const parsed = parseBdinBuffer(buf);
    expect(parsed.count).toBe(0);
    expect(parsed.positions.length).toBe(0);
  });

  it('rejects malformed BDIN buffers', () => {
    expect(() => parseBdinBuffer(new ArrayBuffer(8))).toThrow(/at least 16 bytes/);

    const badMagic = buildBdinBuffer([]);
    new Uint8Array(badMagic)[0] = 0x58; // 'X'
    expect(() => parseBdinBuffer(badMagic)).toThrow(/magic/);

    const badVer = buildBdinBuffer([]);
    new DataView(badVer).setUint16(4, 2, true);
    expect(() => parseBdinBuffer(badVer)).toThrow(/version/);

    const badStride = buildBdinBuffer([]);
    new DataView(badStride).setUint16(6, 32, true);
    expect(() => parseBdinBuffer(badStride)).toThrow(/stride/);

    const badLen = buildBdinBuffer([
      { x: 0, y: 0, z: 0, yaw: 0, scale: 1, type: 0, seed16: 1 },
    ]).slice(0, 30);
    expect(() => parseBdinBuffer(badLen)).toThrow(/length/);
  });
});

describe('parseGlbBuffer', () => {
  it('parses uncompressed GLB 2.0 with building custom attributes and colliders', async () => {
    // 3 vertices: positions (36B) + normals (36B) + uvs (24B) + 5 scalar attrs (5*12B=60B) + indices (6B)
    const positions = new Float32Array([0, 0, 0, 10, 0, 0, 0, 20, 0]);
    const normals = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]);
    const uvs = new Float32Array([0, 0, 1, 0, 0, 1]);
    const archetype = new Float32Array([2, 2, 2]);
    const roof = new Float32Array([1, 1, 1]);
    const height = new Float32Array([20, 20, 20]);
    const seed = new Float32Array([0.5, 0.5, 0.5]);
    const heightSource = new Float32Array([3, 3, 3]);
    const indices = new Uint16Array([0, 1, 2]);

    const chunks = [
      new Uint8Array(positions.buffer),
      new Uint8Array(normals.buffer),
      new Uint8Array(uvs.buffer),
      new Uint8Array(archetype.buffer),
      new Uint8Array(roof.buffer),
      new Uint8Array(height.buffer),
      new Uint8Array(seed.buffer),
      new Uint8Array(heightSource.buffer),
      new Uint8Array(indices.buffer),
    ];
    const totalBinBytes = chunks.reduce((s, c) => s + c.byteLength, 0);
    const bin = new Uint8Array(totalBinBytes);
    const offsets: number[] = [];
    let cursor = 0;
    for (const c of chunks) {
      offsets.push(cursor);
      bin.set(c, cursor);
      cursor += c.byteLength;
    }

    const gltf = {
      asset: { version: '2.0' },
      scene: 0,
      scenes: [{ nodes: [0, 1] }],
      nodes: [
        {
          name: 'buildings_facade_t_1_-2',
          mesh: 0,
          extras: { tx: 1, tz: -2, lod: 'l0', layer: 'buildings', content_hash: 'abc12345' },
        },
        {
          name: 'collider_buildings_t_1_-2',
          mesh: 1,
          extras: { tx: 1, tz: -2 },
        },
      ],
      materials: [{ name: 'mat_building_facade' }],
      meshes: [
        {
          primitives: [
            {
              attributes: {
                POSITION: 0,
                NORMAL: 1,
                TEXCOORD_0: 2,
                _ARCHETYPE_ID: 3,
                _ROOF_ID: 4,
                _BUILDING_HEIGHT: 5,
                _BUILDING_SEED: 6,
                _HEIGHT_SOURCE: 7,
              },
              indices: 8,
              material: 0,
            },
          ],
        },
        {
          primitives: [{ attributes: { POSITION: 0 }, indices: 8 }],
        },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
        { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' },
        { bufferView: 2, componentType: 5126, count: 3, type: 'VEC2' },
        { bufferView: 3, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 4, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 5, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 6, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 7, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 8, componentType: 5123, count: 3, type: 'SCALAR' },
      ],
      bufferViews: chunks.map((c, idx) => ({
        buffer: 0,
        byteOffset: offsets[idx],
        byteLength: c.byteLength,
      })),
    };

    const glb = buildMinimalGlb(gltf, bin);
    const decoded = await parseGlbBuffer(glb);

    expect(decoded.primitives).toHaveLength(2);
    const bldg = decoded.primitives[0]!;
    expect(bldg.nodeName).toBe('buildings_facade_t_1_-2');
    expect(bldg.materialName).toBe('mat_building_facade');
    expect(bldg.extras).toMatchObject({ tx: 1, tz: -2, layer: 'buildings' });
    expect(Array.from(bldg.positions)).toEqual([0, 0, 0, 10, 0, 0, 0, 20, 0]);
    expect(Array.from(bldg.archetypeId!)).toEqual([2, 2, 2]);
    expect(Array.from(bldg.roofId!)).toEqual([1, 1, 1]);
    expect(Array.from(bldg.buildingHeight!)).toEqual([20, 20, 20]);
    expect(Array.from(bldg.buildingSeed!)).toEqual([0.5, 0.5, 0.5]);
    expect(Array.from(bldg.heightSource!)).toEqual([3, 3, 3]);
    expect(Array.from(bldg.indices!)).toEqual([0, 1, 2]);

    expect(decoded.colliderData).not.toBeNull();
    expect(decoded.colliderData!.tx).toBe(1);
    expect(decoded.colliderData!.tz).toBe(-2);
    expect(decoded.colliderData!.centerX).toBe(384);
    expect(decoded.colliderData!.centerZ).toBe(-384);
    expect(Array.from(decoded.colliderData!.buildingPositions)).toEqual([
      0, 0, 0, 10, 0, 0, 0, 20, 0,
    ]);
    expect(Array.from(decoded.colliderData!.buildingIndices)).toEqual([0, 1, 2]);
  });

  it('decodes quantized + EXT_meshopt_compression GLB via MeshoptDecoder', async () => {
    await MeshoptEncoder.ready;
    await MeshoptDecoder.ready;

    const doc = new Document();
    const buf = doc.createBuffer();
    const posAcc = doc
      .createAccessor()
      .setType('VEC3')
      .setArray(new Float32Array([-50, 0, -50, 50, 0, -50, 0, 32, 50]))
      .setBuffer(buf);
    const normAcc = doc
      .createAccessor()
      .setType('VEC3')
      .setArray(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]))
      .setBuffer(buf);
    const archAcc = doc
      .createAccessor()
      .setType('SCALAR')
      .setArray(new Float32Array([4, 4, 4]))
      .setBuffer(buf);
    const idxAcc = doc
      .createAccessor()
      .setType('SCALAR')
      .setArray(new Uint16Array([0, 1, 2]))
      .setBuffer(buf);

    const mat = doc.createMaterial('mat_building_facade');
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', posAcc)
      .setAttribute('NORMAL', normAcc)
      .setAttribute('_ARCHETYPE_ID', archAcc)
      .setIndices(idxAcc)
      .setMaterial(mat);
    const mesh = doc.createMesh('buildings_facade_t_0_0').addPrimitive(prim);
    const node = doc
      .createNode('buildings_facade_t_0_0')
      .setMesh(mesh)
      .setExtras({ tx: 0, tz: 0, lod: 'l0', layer: 'buildings' });
    doc.createScene().addChild(node);

    await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8 }));
    doc
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

    const io = new NodeIO()
      .registerExtensions([EXTMeshoptCompression])
      .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
    const glbBytes = await io.writeBinary(doc);
    const glbBuffer = glbBytes.buffer.slice(
      glbBytes.byteOffset,
      glbBytes.byteOffset + glbBytes.byteLength,
    );

    const decoded = await parseGlbBuffer(glbBuffer, MeshoptDecoder);
    expect(decoded.primitives).toHaveLength(1);
    const decodedPrim = decoded.primitives[0]!;
    expect(decodedPrim.nodeName).toBe('buildings_facade_t_0_0');
    expect(decodedPrim.materialName).toBe('mat_building_facade');
    expect(decodedPrim.positions[0]).toBeCloseTo(-50, 1);
    expect(decodedPrim.positions[3]).toBeCloseTo(50, 1);
    expect(decodedPrim.positions[7]).toBeCloseTo(32, 1);
    expect(decodedPrim.normals![1]).toBeCloseTo(1, 2);
    expect(Array.from(decodedPrim.archetypeId!)).toEqual([4, 4, 4]);
    expect(Array.from(decodedPrim.indices!)).toEqual([0, 1, 2]);
  });

  it('passes through additive custom float attributes (_GROUND_CLASS, _GROUND_BLEND)', async () => {
    const positions = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const groundClass = new Float32Array([2, 2, 3]);
    const groundBlend = new Float32Array([
      0.8, 0.2, 0.0, 0.0, 0.7, 0.3, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0,
    ]);
    const shoreDist = new Float32Array([12.5, 8.0, 0.0]);
    const indices = new Uint16Array([0, 1, 2]);

    const chunks = [
      new Uint8Array(positions.buffer),
      new Uint8Array(groundClass.buffer),
      new Uint8Array(groundBlend.buffer),
      new Uint8Array(shoreDist.buffer),
      new Uint8Array(indices.buffer),
    ];
    const totalBinBytes = chunks.reduce((s, c) => s + c.byteLength, 0);
    const bin = new Uint8Array(totalBinBytes);
    const offsets: number[] = [];
    let cursor = 0;
    for (const c of chunks) {
      offsets.push(cursor);
      bin.set(c, cursor);
      cursor += c.byteLength;
    }

    const gltf = {
      asset: { version: '2.0' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: 'terrain_t_0_0', mesh: 0 }],
      meshes: [
        {
          primitives: [
            {
              attributes: {
                POSITION: 0,
                _GROUND_CLASS: 1,
                _GROUND_BLEND: 2,
                _SHORE_DIST: 3,
              },
              indices: 4,
            },
          ],
        },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
        { bufferView: 1, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 2, componentType: 5126, count: 3, type: 'VEC4' },
        { bufferView: 3, componentType: 5126, count: 3, type: 'SCALAR' },
        { bufferView: 4, componentType: 5123, count: 3, type: 'SCALAR' },
      ],
      bufferViews: chunks.map((c, idx) => ({
        buffer: 0,
        byteOffset: offsets[idx],
        byteLength: c.byteLength,
      })),
    };

    const glb = buildMinimalGlb(gltf, bin);
    const decoded = await parseGlbBuffer(glb);
    expect(decoded.primitives).toHaveLength(1);
    const prim = decoded.primitives[0]!;
    expect(prim.extraAttributes._GROUND_CLASS?.itemSize).toBe(1);
    expect(Array.from(prim.extraAttributes._GROUND_CLASS!.data)).toEqual([2, 2, 3]);
    expect(prim.extraAttributes._GROUND_BLEND?.itemSize).toBe(4);
    expect(prim.extraAttributes._GROUND_BLEND!.data.length).toBe(12);
    expect(prim.extraAttributes._GROUND_BLEND!.data[0]).toBeCloseTo(0.8, 5);
    expect(prim.extraAttributes._SHORE_DIST?.itemSize).toBe(1);
    expect(Array.from(prim.extraAttributes._SHORE_DIST!.data)).toEqual([12.5, 8.0, 0.0]);
  });

  it('rejects malformed GLB buffers', async () => {
    await expect(parseGlbBuffer(new ArrayBuffer(4))).rejects.toThrow(/at least 12 bytes/);

    const badMagic = buildMinimalGlb({ asset: { version: '2.0' } }, new Uint8Array(0));
    new DataView(badMagic).setUint32(0, 0x12345678, true);
    await expect(parseGlbBuffer(badMagic)).rejects.toThrow(/magic/);

    const badVer = buildMinimalGlb({ asset: { version: '2.0' } }, new Uint8Array(0));
    new DataView(badVer).setUint32(4, 1, true);
    await expect(parseGlbBuffer(badVer)).rejects.toThrow(/version/);

    const truncated = buildMinimalGlb({ asset: { version: '2.0' } }, new Uint8Array(0)).slice(
      0,
      16,
    );
    await expect(parseGlbBuffer(truncated)).rejects.toThrow(/Invalid GLB length/);
  });
});
