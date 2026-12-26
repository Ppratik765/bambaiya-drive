#!/usr/bin/env node
/**
 * Deterministic Meshopt GLB builder for all 13 Mumbai Phase B landmarks.
 *
 * Usage:
 *   node scripts/assets/build-models.mjs
 *
 * Override slot:
 *   If `assets/models/overrides/<id>.glb` exists, it is copied & validated into
 *   `web/public/models/landmarks/<id>.glb` instead of generating parametrically.
 *
 * Reads resolved local coordinates from:
 *   `data/processed/landmarks.resolved.json` (or `c:\Users\ppmak\Downloads\bambaiya-drive\data\processed\landmarks.resolved.json`).
 * Zero State Emblem of India anywhere; respectful treatment of religious sites.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'web');
const OUT_DIR = path.join(WEB_DIR, 'public/models/landmarks');
const OVERRIDES_DIR = path.join(REPO_ROOT, 'assets/models/overrides');

const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { Document, NodeIO } = requireFromWeb('@gltf-transform/core');
const { EXTMeshoptCompression, KHRMeshQuantization } = requireFromWeb('@gltf-transform/extensions');
const { meshopt } = requireFromWeb('@gltf-transform/functions');
const { MeshoptEncoder } = requireFromWeb('meshoptimizer');

// EPSG:32643 origin matching web/src/core/cityConfig.ts (derived from landmarks.resolved.json)
const UTM_ORIGIN_X = 271503.015;
const UTM_ORIGIN_Y = 2097254.31;

function resolveLandmarksJsonPath() {
  const candidates = [
    path.join(REPO_ROOT, 'data/processed/landmarks.resolved.json'),
    'c:\\Users\\ppmak\\Downloads\\bambaiya-drive\\data\\processed\\landmarks.resolved.json',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Could not find data/processed/landmarks.resolved.json');
}

function srgbToLinear(hex) {
  const c = (hex >>> 0) & 0xffffff;
  const r = ((c >> 16) & 255) / 255;
  const g = ((c >> 8) & 255) / 255;
  const b = (c & 255) / 255;
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return [lin(r), lin(g), lin(b)];
}

/**
 * Minimal deterministic triangle mesh builder supporting up to 2 PBR materials
 * (slot 0: matte stone/concrete/foliage/plaster, slot 1: glossy metal/glass/water/glow).
 */
class MeshBuilder {
  constructor() {
    this.slots = [
      { pos: [], norm: [], uv: [], col: [], idx: [] },
      { pos: [], norm: [], uv: [], col: [], idx: [] },
    ];
    this.minX = Infinity;
    this.minY = Infinity;
    this.minZ = Infinity;
    this.maxX = -Infinity;
    this.maxY = -Infinity;
    this.maxZ = -Infinity;
  }

  _pushVert(slot, x, y, z, nx, ny, nz, u, v, rgb) {
    const s = this.slots[slot];
    const i = s.pos.length / 3;
    s.pos.push(x, y, z);
    s.norm.push(nx, ny, nz);
    s.uv.push(u, v);
    s.col.push(rgb[0], rgb[1], rgb[2]);
    if (x < this.minX) this.minX = x;
    if (y < this.minY) this.minY = y;
    if (z < this.minZ) this.minZ = z;
    if (x > this.maxX) this.maxX = x;
    if (y > this.maxY) this.maxY = y;
    if (z > this.maxZ) this.maxZ = z;
    return i;
  }

  _tri(slot, a, b, c) {
    this.slots[slot].idx.push(a, b, c);
  }

  /**
   * Axis-aligned (optionally Y-rotated) box centered at (cx, cy, cz).
   */
  box(cx, cy, cz, w, h, d, hex, slot = 0, yaw = 0) {
    const rgb = srgbToLinear(hex);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const hd = d * 0.5;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const xf = (x, y, z) => [cx + x * cyaw + z * syaw, cy + y, cz - x * syaw + z * cyaw];
    const xfn = (x, y, z) => [x * cyaw + z * syaw, y, -x * syaw + z * cyaw];

    const faces = [
      // +Z
      { n: [0, 0, 1], p: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], uv: [w, h] },
      // -Z
      { n: [0, 0, -1], p: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], uv: [w, h] },
      // +X
      { n: [1, 0, 0], p: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], uv: [d, h] },
      // -X
      { n: [-1, 0, 0], p: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], uv: [d, h] },
      // +Y
      { n: [0, 1, 0], p: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], uv: [w, d] },
      // -Y
      { n: [0, -1, 0], p: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], uv: [w, d] },
    ];

    for (const f of faces) {
      const [nx, ny, nz] = xfn(f.n[0], f.n[1], f.n[2]);
      const uS = f.uv[0] * 0.25;
      const vS = f.uv[1] * 0.25;
      const i0 = this._pushVert(slot, ...xf(...f.p[0]), nx, ny, nz, 0, 0, rgb);
      const i1 = this._pushVert(slot, ...xf(...f.p[1]), nx, ny, nz, uS, 0, rgb);
      const i2 = this._pushVert(slot, ...xf(...f.p[2]), nx, ny, nz, uS, vS, rgb);
      const i3 = this._pushVert(slot, ...xf(...f.p[3]), nx, ny, nz, 0, vS, rgb);
      this._tri(slot, i0, i1, i2);
      this._tri(slot, i0, i2, i3);
    }
  }

  /**
   * Vertical prism/frustum/cylinder with base at y0, top at y1.
   */
  cylinder(cx, y0, cz, rBottom, rTop, y1, segments, hex, slot = 0, caps = true) {
    const rgb = srgbToLinear(hex);
    const h = y1 - y0;
    const slope = (rBottom - rTop) / Math.max(Math.abs(h), 1e-4);
    const nLen = Math.hypot(1, slope);
    const nY = slope / nLen;
    const nR = 1 / nLen;

    for (let i = 0; i < segments; i += 1) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);

      const u0 = i / segments;
      const u1 = (i + 1) / segments;
      const v0 = this._pushVert(slot, cx + c0 * rBottom, y0, cz + s0 * rBottom, c0 * nR, nY, s0 * nR, u0, 0, rgb);
      const v1 = this._pushVert(slot, cx + c1 * rBottom, y0, cz + s1 * rBottom, c1 * nR, nY, s1 * nR, u1, 0, rgb);
      const v2 = this._pushVert(slot, cx + c1 * rTop, y1, cz + s1 * rTop, c1 * nR, nY, s1 * nR, u1, 1, rgb);
      const v3 = this._pushVert(slot, cx + c0 * rTop, y1, cz + s0 * rTop, c0 * nR, nY, s0 * nR, u0, 1, rgb);
      // Outward CCW winding
      this._tri(slot, v0, v2, v1);
      this._tri(slot, v0, v3, v2);

      if (caps && rTop > 1e-4) {
        const tc = this._pushVert(slot, cx, y1, cz, 0, 1, 0, 0.5, 0.5, rgb);
        const ta = this._pushVert(slot, cx + c0 * rTop, y1, cz + s0 * rTop, 0, 1, 0, 0.5 + c0 * 0.5, 0.5 + s0 * 0.5, rgb);
        const tb = this._pushVert(slot, cx + c1 * rTop, y1, cz + s1 * rTop, 0, 1, 0, 0.5 + c1 * 0.5, 0.5 + s1 * 0.5, rgb);
        this._tri(slot, tc, tb, ta);
      }
      if (caps && rBottom > 1e-4) {
        const bc = this._pushVert(slot, cx, y0, cz, 0, -1, 0, 0.5, 0.5, rgb);
        const ba = this._pushVert(slot, cx + c0 * rBottom, y0, cz + s0 * rBottom, 0, -1, 0, 0.5 + c0 * 0.5, 0.5 + s0 * 0.5, rgb);
        const bb = this._pushVert(slot, cx + c1 * rBottom, y0, cz + s1 * rBottom, 0, -1, 0, 0.5 + c1 * 0.5, 0.5 + s1 * 0.5, rgb);
        this._tri(slot, bc, ba, bb);
      }
    }
  }

  /**
   * Ribbed / onion / hemispherical dome sitting at yBase.
   */
  dome(cx, yBase, cz, radius, height, segs, rings, hex, slot = 0, onionFactor = 0.0) {
    const rgb = srgbToLinear(hex);
    const grid = [];
    for (let r = 0; r <= rings; r += 1) {
      const t = r / rings;
      const phi = t * Math.PI * 0.5;
      const ringR =
        Math.max(0.02, Math.cos(phi) * radius) *
        (1 + onionFactor * Math.sin(t * Math.PI) * (1 - t));
      const y = yBase + Math.sin(phi) * height;
      const row = [];
      for (let s = 0; s <= segs; s += 1) {
        const theta = (s / segs) * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        // Slight ribbing relief on Gothic/Indo-Saracenic domes
        const rib = 1 + (onionFactor > 0.05 ? 0.015 * Math.cos(theta * segs * 0.5) : 0);
        const px = cx + ct * ringR * rib;
        const pz = cz + st * ringR * rib;
        const nx = ct * Math.cos(phi);
        const ny = Math.max(0.05, Math.sin(phi));
        const nz = st * Math.cos(phi);
        const nl = Math.hypot(nx, ny, nz);
        row.push(this._pushVert(slot, px, y, pz, nx / nl, ny / nl, nz / nl, s / segs, t, rgb));
      }
      grid.push(row);
    }
    for (let r = 0; r < rings; r += 1) {
      for (let s = 0; s < segs; s += 1) {
        const a = grid[r][s];
        const b = grid[r][s + 1];
        const c = grid[r + 1][s + 1];
        const d = grid[r + 1][s];
        this._tri(slot, a, c, b);
        this._tri(slot, a, d, c);
      }
    }
  }

  /**
   * Strut/cable/beam connecting two 3D points with rectangular cross-section.
   */
  beam(x0, y0, z0, x1, y1, z1, thickness, hex, slot = 1) {
    const rgb = srgbToLinear(hex);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const tx = dx / len;
    const ty = dy / len;
    const tz = dz / len;
    const upX = Math.abs(ty) > 0.9 ? 1 : 0;
    const upY = Math.abs(ty) > 0.9 ? 0 : 1;
    const upZ = 0;
    let rx = upY * tz - upZ * ty;
    let ry = upZ * tx - upX * tz;
    let rz = upX * ty - upY * tx;
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl;
    ry /= rl;
    rz /= rl;
    const ux = ty * rz - tz * ry;
    const uy = tz * rx - tx * rz;
    const uz = tx * ry - ty * rx;
    const h = thickness * 0.5;
    const dirs = [
      [rx * h, ry * h, rz * h],
      [ux * h, uy * h, uz * h],
      [-rx * h, -ry * h, -rz * h],
      [-ux * h, -uy * h, -uz * h],
    ];
    for (let i = 0; i < 4; i += 1) {
      const a = dirs[i];
      const b = dirs[(i + 1) % 4];
      const nx = (a[0] + b[0]) * 0.5;
      const ny = (a[1] + b[1]) * 0.5;
      const nz = (a[2] + b[2]) * 0.5;
      const nl = Math.hypot(nx, ny, nz) || 1;
      const i0 = this._pushVert(slot, x0 + a[0], y0 + a[1], z0 + a[2], nx / nl, ny / nl, nz / nl, 0, 0, rgb);
      const i1 = this._pushVert(slot, x0 + b[0], y0 + b[1], z0 + b[2], nx / nl, ny / nl, nz / nl, 1, 0, rgb);
      const i2 = this._pushVert(slot, x1 + b[0], y1 + b[1], z1 + b[2], nx / nl, ny / nl, nz / nl, 1, 1, rgb);
      const i3 = this._pushVert(slot, x1 + a[0], y1 + a[1], z1 + a[2], nx / nl, ny / nl, nz / nl, 0, 1, rgb);
      this._tri(slot, i0, i1, i2);
      this._tri(slot, i0, i2, i3);
    }
  }

  /**
   * Elliptical flat horizontal ring or disc (e.g. Wankhede outfield / tiered bowl).
   */
  ellipseRing(cx, y0, y1, cz, rxIn, rzIn, rxOut, rzOut, segs, hex, slot = 0) {
    const rgb = srgbToLinear(hex);
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      const u0 = i / segs;
      const u1 = (i + 1) / segs;

      // Top face
      const t0 = this._pushVert(slot, cx + c0 * rxIn, y1, cz + s0 * rzIn, 0, 1, 0, u0, 0, rgb);
      const t1 = this._pushVert(slot, cx + c1 * rxIn, y1, cz + s1 * rzIn, 0, 1, 0, u1, 0, rgb);
      const t2 = this._pushVert(slot, cx + c1 * rxOut, y1, cz + s1 * rzOut, 0, 1, 0, u1, 1, rgb);
      const t3 = this._pushVert(slot, cx + c0 * rxOut, y1, cz + s0 * rzOut, 0, 1, 0, u0, 1, rgb);
      this._tri(slot, t0, t2, t1);
      this._tri(slot, t0, t3, t2);

      // Outer vertical wall
      const o0 = this._pushVert(slot, cx + c0 * rxOut, y0, cz + s0 * rzOut, c0, 0, s0, u0, 0, rgb);
      const o1 = this._pushVert(slot, cx + c1 * rxOut, y0, cz + s1 * rzOut, c1, 0, s1, u1, 0, rgb);
      const o2 = this._pushVert(slot, cx + c1 * rxOut, y1, cz + s1 * rzOut, c1, 0, s1, u1, 1, rgb);
      const o3 = this._pushVert(slot, cx + c0 * rxOut, y1, cz + s0 * rzOut, c0, 0, s0, u0, 1, rgb);
      this._tri(slot, o0, o2, o1);
      this._tri(slot, o0, o3, o2);

      // Inner vertical wall
      if (rxIn > 0.1 && rzIn > 0.1) {
        const n0 = this._pushVert(slot, cx + c0 * rxIn, y0, cz + s0 * rzIn, -c0, 0, -s0, u0, 0, rgb);
        const n1 = this._pushVert(slot, cx + c1 * rxIn, y0, cz + s1 * rzIn, -c1, 0, -s1, u1, 0, rgb);
        const n2 = this._pushVert(slot, cx + c1 * rxIn, y1, cz + s1 * rzIn, -c1, 0, -s1, u1, 1, rgb);
        const n3 = this._pushVert(slot, cx + c0 * rxIn, y1, cz + s0 * rzIn, -c0, 0, -s0, u0, 1, rgb);
        this._tri(slot, n0, n1, n2);
        this._tri(slot, n0, n2, n3);
      }
    }
  }

  /**
   * Segmented arch opening block (two flanking piers + stepped keystone voussoirs above).
   */
  archWall(cx, yBase, cz, width, height, depth, archRadius, archSpringY, hex, trimHex, slot = 0, yaw = 0) {
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const put = (lx, ly, lz, lw, lh, ld, colHex) => {
      this.box(
        cx + lx * cyaw + lz * syaw,
        yBase + ly,
        cz - lx * syaw + lz * cyaw,
        lw,
        lh,
        ld,
        colHex,
        slot,
        yaw,
      );
    };
    const pierW = Math.max(0.6, width * 0.5 - archRadius);
    put(-(archRadius + pierW * 0.5), height * 0.5, 0, pierW, height, depth, hex);
    put(archRadius + pierW * 0.5, height * 0.5, 0, pierW, height, depth, hex);
    const topH = Math.max(0.8, height - (archSpringY + archRadius));
    put(0, height - topH * 0.5, 0, width, topH, depth, hex);

    const archSegs = 8;
    for (let i = 0; i < archSegs; i += 1) {
      const t0 = (i / archSegs) * Math.PI;
      const t1 = ((i + 1) / archSegs) * Math.PI;
      const tm = (t0 + t1) * 0.5;
      const vx = Math.cos(tm) * (archRadius + 0.45);
      const vy = archSpringY + Math.sin(tm) * (archRadius + 0.45);
      const segW = (Math.PI * archRadius) / archSegs + 0.55;
      put(vx, vy, 0, segW, 0.9, depth * 1.03, trimHex);
    }
  }

  getTriangleCount() {
    return (this.slots[0].idx.length + this.slots[1].idx.length) / 3;
  }

  getMaterialCount() {
    return (this.slots[0].idx.length > 0 ? 1 : 0) + (this.slots[1].idx.length > 0 ? 1 : 0);
  }

  getBounds() {
    return {
      min: [round2(this.minX), round2(this.minY), round2(this.minZ)],
      max: [round2(this.maxX), round2(this.maxY), round2(this.maxZ)],
    };
  }
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function parseWktLineStrings(wkt) {
  if (!wkt) return [];
  const results = [];
  const regex = /\(([^()]+)\)/g;
  let m;
  while ((m = regex.exec(wkt)) !== null) {
    const pts = m[1]
      .split(',')
      .map((pair) => pair.trim().split(/\s+/).map(Number))
      .filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map(([x, y]) => [x - UTM_ORIGIN_X, UTM_ORIGIN_Y - y]);
    if (pts.length >= 2) results.push(pts);
  }
  return results;
}

// ---------------------------------------------------------------------------
// 13 Parametric Mumbai Landmarks
// ---------------------------------------------------------------------------

function buildGatewayOfIndia() {
  const b = new MeshBuilder();
  const basalt = 0xa8926d; // warm yellow-honey Kharodi basalt
  const trim = 0x867252;
  const darkRecess = 0x4b3f2f;
  const plaza = 0x9c9588;

  // Waterfront stepped plinth & jetty steps
  b.box(0, 0.4, 0, 38, 0.8, 22, plaza, 0);
  b.box(0, 0.95, 0, 32, 0.3, 17, trim, 0);
  b.box(0, 0.25, 13.5, 18, 0.5, 6, plaza, 0);
  b.box(0, -0.1, 16.5, 14, 0.4, 3, trim, 0);

  // Main central Indo-Saracenic arch (26 m total height)
  b.archWall(0, 1.1, 0, 18, 20.5, 9.5, 4.9, 9.8, basalt, trim, 0);
  // Twin flanking side wings with smaller pointed arches
  b.archWall(-12.5, 1.1, 0, 7.2, 14.5, 7.6, 2.0, 6.2, basalt, trim, 0);
  b.archWall(12.5, 1.1, 0, 7.2, 14.5, 7.6, 2.0, 6.2, basalt, trim, 0);

  // Corbel cornice & decorative frieze bands
  b.box(0, 16.2, 0, 19.6, 0.7, 10.6, trim, 0);
  b.box(0, 21.8, 0, 19.8, 0.9, 10.8, trim, 0);
  b.box(0, 23.0, 0, 16.4, 1.6, 8.6, basalt, 0);
  b.box(-12.5, 15.6, 0, 8.0, 0.65, 8.4, trim, 0);
  b.box(12.5, 15.6, 0, 8.0, 0.65, 8.4, trim, 0);

  // Central flat dome atop arch
  b.dome(0, 23.8, 0, 4.4, 2.8, 12, 5, basalt, 0, 0.15);
  b.cylinder(0, 26.4, 0, 0.18, 0.04, 28.4, 6, 0xd4af37, 1);

  // 4 iconic corner octagonal turrets with finials
  const turrets = [
    [-9.2, 4.6],
    [9.2, 4.6],
    [-9.2, -4.6],
    [9.2, -4.6],
  ];
  for (const [tx, tz] of turrets) {
    b.cylinder(tx, 1.1, tz, 1.85, 1.72, 22.8, 8, basalt, 0);
    b.cylinder(tx, 22.8, tz, 2.05, 2.05, 23.5, 8, trim, 0);
    b.dome(tx, 23.5, tz, 1.65, 2.4, 8, 4, trim, 0, 0.25);
    b.cylinder(tx, 25.8, tz, 0.14, 0.03, 27.6, 6, 0xd4af37, 1);
  }

  // Carved blind niches / upper gallery windows
  for (const sx of [-1, 1]) {
    b.box(sx * 7.0, 13.8, 4.82, 1.8, 3.0, 0.25, darkRecess, 0);
    b.box(sx * 7.0, 13.8, -4.82, 1.8, 3.0, 0.25, darkRecess, 0);
    b.box(sx * 12.5, 12.6, 3.88, 1.5, 2.4, 0.25, darkRecess, 0);
    b.box(sx * 12.5, 12.6, -3.88, 1.5, 2.4, 0.25, darkRecess, 0);
  }

  return b;
}

function buildTajMahalPalace() {
  const b = new MeshBuilder();
  const sandstone = 0xc9b498;
  const terracotta = 0x8f3426;
  const creamTrim = 0xe5dac7;
  const glass = 0x263f54;
  const towerStone = 0xd6cfc2;

  // Plinth & main heritage wing (approx 68 x 24 m)
  b.box(0, 0.5, 0, 72, 1.0, 28, sandstone, 0);
  b.box(0, 12.5, 0, 68, 23, 24, sandstone, 0);

  // Horizontal cornices & colonnade balconies
  for (const y of [5.5, 10.5, 15.5, 20.5, 24.0]) {
    b.box(0, y, 0, 69.6, 0.55, 25.4, creamTrim, 0);
  }

  // Recessed arched window bays along front & rear facades
  for (let i = -5; i <= 5; i += 1) {
    const wx = i * 5.6;
    for (const fy of [8, 13, 18]) {
      b.box(wx, fy, 12.1, 2.6, 3.4, 0.28, glass, 1);
      b.box(wx, fy, -12.1, 2.6, 3.4, 0.28, glass, 1);
    }
  }

  // Red-tiled mansard roof + central onion dome drum & ribbed dome
  b.box(0, 25.6, 0, 66, 2.6, 22, terracotta, 0);
  b.cylinder(0, 26.8, 0, 9.6, 8.8, 32.5, 16, creamTrim, 0);
  b.dome(0, 32.5, 0, 8.9, 13.5, 16, 7, terracotta, 0, 0.35);
  b.cylinder(0, 45.8, 0, 0.35, 0.08, 49.5, 8, 0xe0b84b, 1);

  // 4 corner octagonal chhatri domes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * 30.5;
      const cz = sz * 9.5;
      b.cylinder(cx, 24.0, cz, 3.2, 3.0, 28.5, 8, creamTrim, 0);
      b.dome(cx, 28.5, cz, 3.4, 5.2, 8, 5, terracotta, 0, 0.25);
      b.cylinder(cx, 33.6, cz, 0.16, 0.04, 35.6, 6, 0xe0b84b, 1);
    }
  }

  // Modern Taj Tower wing behind & slightly offset
  b.box(-14, 24.5, -28, 36, 49, 16, towerStone, 0);
  for (let i = -3; i <= 3; i += 1) {
    b.box(-14 + i * 4.8, 25, -19.8, 0.85, 46, 0.7, creamTrim, 0);
    b.box(-14 + i * 4.8, 25, -36.2, 0.85, 46, 0.7, creamTrim, 0);
  }
  b.box(-14, 49.8, -28, 38.5, 1.8, 18.2, towerStone, 0);
  b.box(-14, 24, -19.95, 32, 42, 0.2, glass, 1);

  return b;
}

function buildCsmt() {
  const b = new MeshBuilder();
  const stone = 0xb99a74;
  const trim = 0x8d7252;
  const roof = 0x765a44;
  const glass = 0x203549;

  // Main Victorian Gothic base plinth
  b.box(0, 0.5, 0, 108, 1.0, 34, trim, 0);
  // Central block + symmetrical flanking wings
  b.box(0, 11.5, 0, 42, 21, 24, stone, 0);
  b.box(-34, 9.5, 6, 30, 17, 18, stone, 0);
  b.box(34, 9.5, 6, 30, 17, 18, stone, 0);

  // Horizontal cornices & string courses
  for (const y of [6, 12, 18, 22]) {
    b.box(0, y, 0, 44, 0.6, 25.6, trim, 0);
  }
  for (const sx of [-34, 34]) {
    b.box(sx, 6, 6, 31.4, 0.55, 19.2, trim, 0);
    b.box(sx, 12, 6, 31.4, 0.55, 19.2, trim, 0);
    b.box(sx, 18.2, 6, 31.6, 0.7, 19.5, trim, 0);
  }

  // Pointed Gothic gable & recessed arch window bays
  for (let i = -3; i <= 3; i += 1) {
    b.box(i * 5.2, 9.5, 12.15, 2.8, 5.2, 0.3, glass, 1);
    b.box(i * 5.2, 16.0, 12.15, 2.6, 3.8, 0.3, glass, 1);
  }
  for (const wx of [-34, 34]) {
    for (let i = -2; i <= 2; i += 1) {
      b.box(wx + i * 5.1, 8.8, 15.15, 2.4, 4.4, 0.25, glass, 1);
      b.box(wx + i * 5.1, 14.5, 15.15, 2.2, 3.2, 0.25, glass, 1);
    }
  }

  // Central octagonal ribbed dome (signature CSMT skyline element)
  b.cylinder(0, 22.0, 0, 10.6, 9.8, 30.0, 8, stone, 0);
  b.cylinder(0, 30.0, 0, 10.2, 10.2, 31.2, 8, trim, 0);
  b.dome(0, 31.2, 0, 9.2, 14.2, 16, 7, stone, 0, 0.28);
  b.cylinder(0, 45.2, 0, 1.8, 1.5, 48.0, 8, trim, 0);
  b.cylinder(0, 48.0, 0, 0.32, 0.06, 53.5, 8, 0xd4b25f, 1);

  // Corner turrets & spires
  const spires = [
    [-21, 12, 34],
    [21, 12, 34],
    [-49, 15, 31],
    [49, 15, 31],
    [-49, -3, 27],
    [49, -3, 27],
  ];
  for (const [tx, tz, topH] of spires) {
    b.cylinder(tx, 1.0, tz, 2.2, 1.95, topH - 7, 8, stone, 0);
    b.cylinder(tx, topH - 7, tz, 2.2, 0.08, topH, 8, roof, 0);
  }

  // Rear vaulted platform train shed
  for (const sx of [-22, 0, 22]) {
    b.box(sx, 7.5, -28, 18, 13, 36, roof, 0);
    b.dome(sx, 14.0, -28, 8.8, 5.5, 10, 4, 0x5c6670, 1, 0.0);
  }

  return b;
}

function buildRajabaiClockTower() {
  const b = new MeshBuilder();
  const stone = 0xc3aa86;
  const trim = 0x8e795c;
  const darkRoof = 0x5c4637;
  const clockFace = 0xf1ece0;

  // Adjoining University Library hall
  b.box(-22, 9.0, 0, 32, 18, 18, stone, 0);
  b.box(-22, 18.6, 0, 34, 1.2, 20, trim, 0);
  b.box(-22, 21.5, 0, 31, 4.8, 14, darkRoof, 0);

  // 85 m sandstone Gothic clock tower
  b.box(0, 0.6, 0, 14.5, 1.2, 14.5, trim, 0);
  b.box(0, 22, 0, 11.2, 42, 11.2, stone, 0);
  b.box(0, 43.5, 0, 13.0, 1.8, 13.0, trim, 0); // tiered viewing gallery
  b.box(0, 50.5, 0, 9.2, 13, 9.2, stone, 0);
  b.box(0, 57.5, 0, 10.6, 1.4, 10.6, trim, 0); // upper clock gallery

  // 4 luminous clock faces
  for (let i = 0; i < 4; i += 1) {
    const yaw = (i * Math.PI) / 2;
    const fx = Math.sin(yaw) * 4.7;
    const fz = Math.cos(yaw) * 4.7;
    b.box(fx, 51.0, fz, 4.2, 4.2, 0.35, clockFace, 1, yaw);
    b.box(fx + Math.sin(yaw) * 0.2, 51.2, fz + Math.cos(yaw) * 0.2, 0.28, 1.4, 0.12, 0x1e293b, 0, yaw);
  }

  // Octagonal lantern + soaring spire to 85 m
  b.cylinder(0, 58.2, 0, 4.6, 4.1, 66.0, 8, stone, 0);
  b.cylinder(0, 66.0, 0, 4.3, 0.1, 84.5, 8, darkRoof, 0);
  b.cylinder(0, 84.0, 0, 0.18, 0.04, 86.0, 6, 0xd4af37, 1);

  return b;
}

function buildHighCourt() {
  // Strictly NO State Emblem of India anywhere
  const b = new MeshBuilder();
  const basalt = 0x8f8273;
  const sandstone = 0xc2ab8a;
  const roof = 0x624334;
  const glass = 0x223344;

  b.box(0, 0.5, 0, 96, 1.0, 24, basalt, 0);
  b.box(0, 11.5, 0, 92, 21, 18, basalt, 0);
  b.box(0, 22.8, 0, 94, 1.4, 20, sandstone, 0);
  b.box(0, 25.4, 0, 90, 4.0, 14, roof, 0);

  // Central tower
  b.box(0, 22.0, 0, 18, 42, 20, basalt, 0);
  b.box(0, 43.4, 0, 20, 1.6, 22, sandstone, 0);
  b.cylinder(0, 44.2, 0, 6.2, 0.15, 58.5, 8, roof, 0);

  // Octagonal corner turrets
  for (const sx of [-46, -10, 10, 46]) {
    const h = Math.abs(sx) < 20 ? 52 : 34;
    b.cylinder(sx, 1.0, 9.2, 2.5, 2.2, h - 7, 8, sandstone, 0);
    b.cylinder(sx, h - 7, 9.2, 2.5, 0.08, h, 8, roof, 0);
  }

  // Arcaded verandah openings
  for (let i = -9; i <= 9; i += 1) {
    if (Math.abs(i) <= 1) continue;
    b.box(i * 4.5, 7.2, 9.15, 2.4, 4.6, 0.3, glass, 1);
    b.box(i * 4.5, 15.2, 9.15, 2.4, 4.4, 0.3, glass, 1);
  }

  return b;
}

function buildFloraFountain() {
  const b = new MeshBuilder();
  const stone = 0xd6cab3;
  const darkStone = 0x9b907d;
  const water = 0x2c7da0;

  // Circular stepped paved plaza + outer basin
  b.cylinder(0, 0, 0, 16, 15.8, 0.35, 24, darkStone, 0);
  b.cylinder(0, 0.35, 0, 11.2, 11.0, 1.25, 24, stone, 0);
  b.cylinder(0, 1.0, 0, 10.2, 10.2, 1.18, 24, water, 1);

  // Ornate multi-tier fountain bowls & central pedestal finial
  b.cylinder(0, 1.1, 0, 3.8, 2.6, 3.8, 12, stone, 0);
  b.cylinder(0, 3.8, 0, 5.4, 5.0, 4.5, 16, stone, 0);
  b.cylinder(0, 4.5, 0, 2.1, 1.5, 7.6, 12, stone, 0);
  b.cylinder(0, 7.6, 0, 3.2, 2.8, 8.2, 12, stone, 0);
  b.cylinder(0, 8.2, 0, 1.1, 0.5, 11.2, 10, stone, 0);
  b.dome(0, 11.2, 0, 0.9, 1.8, 10, 4, stone, 0, 0.1);

  return b;
}

function buildWankhedeStadium() {
  const b = new MeshBuilder();
  const outfield = 0x3f8f3f;
  const pitch = 0xcbb07f;
  const concrete = 0xc7c3ba;
  const seats = 0x1d4e89;
  const roof = 0xeff2f6;
  const mast = 0x9aa4b2;

  // Lifted outfield deck (y = +0.4 m to prevent sea-bleed) + central pitch strip
  b.cylinder(0, 0, 0, 78, 78, 0.4, 28, concrete, 0);
  b.ellipseRing(0, 0.4, 0.48, 0, 0.0, 0.0, 74, 62, 28, outfield, 0);
  b.box(0, 0.52, 0, 3.4, 0.08, 20.5, pitch, 0);

  // Tiered seating bowl + cantilevered white roofs
  b.ellipseRing(0, 0.4, 9.0, 0, 70, 58, 84, 72, 28, concrete, 0);
  b.ellipseRing(0, 9.0, 17.5, 0, 76, 64, 94, 82, 28, seats, 0);
  b.ellipseRing(0, 17.5, 25.5, 0, 82, 70, 102, 90, 28, concrete, 0);
  b.ellipseRing(0, 25.5, 27.2, 0, 68, 56, 105, 93, 28, roof, 1);

  // 4 tall angled floodlight towers with bright LED head arrays
  const towers = [
    [-76, -64],
    [76, -64],
    [-76, 64],
    [76, 64],
  ];
  for (const [tx, tz] of towers) {
    b.beam(tx, 0.4, tz, tx * 0.9, 54, tz * 0.9, 1.9, mast, 1);
    const yaw = Math.atan2(-tx, -tz);
    b.box(tx * 0.9, 56, tz * 0.9, 11.5, 5.2, 1.4, 0xf8fafc, 1, yaw);
  }

  return b;
}

function buildHajiAliDargah() {
  // Respectful white marble Dargah + stone causeway connecting to shore (respectful_no_jokes: true)
  const b = new MeshBuilder();
  const marble = 0xeee9df;
  const trim = 0xd6cfc2;
  const causeway = 0x9b9284;

  // Raised stone plinth on islet
  b.cylinder(0, 0, 0, 32, 30, 2.2, 16, causeway, 0);
  // Courtyard enclosure wall
  b.box(0, 4.4, 0, 38, 4.4, 34, marble, 0);
  // Main sanctuary chamber
  b.box(0, 9.2, 0, 22, 8.8, 20, marble, 0);
  b.box(0, 13.8, 0, 23.4, 0.9, 21.4, trim, 0);

  // Central ribbed marble dome + finial
  b.cylinder(0, 14.2, 0, 6.8, 6.2, 17.5, 16, marble, 0);
  b.dome(0, 17.5, 0, 6.6, 8.4, 16, 6, marble, 0, 0.25);
  b.cylinder(0, 25.8, 0, 0.2, 0.04, 28.5, 6, 0xd4af37, 1);

  // 4 graceful corner minarets
  for (const sx of [-18, 18]) {
    for (const sz of [-16, 16]) {
      b.cylinder(sx, 2.2, sz, 1.65, 1.25, 22.0, 10, marble, 0);
      b.cylinder(sx, 22.0, sz, 1.75, 1.75, 22.6, 10, trim, 0);
      b.dome(sx, 22.6, sz, 1.25, 2.4, 10, 4, marble, 0, 0.2);
    }
  }

  // Long stone causeway extending east toward shore
  b.box(68, 0.9, 0, 108, 1.8, 9.5, causeway, 0);
  b.box(68, 2.2, 4.4, 108, 1.0, 0.65, marble, 0);
  b.box(68, 2.2, -4.4, 108, 1.0, 0.65, marble, 0);

  return b;
}

function buildWorliSeaLinkSouth() {
  const b = new MeshBuilder();
  const concrete = 0xd9d6cf;
  const deckCol = 0x525860;
  const cable = 0xc9d1d9;

  // Dual carriageway deck spanning +/- 120 m along Z
  b.box(0, 14.0, 0, 24, 2.6, 240, deckCol, 0);
  b.box(-11.6, 16.0, 0, 0.8, 1.4, 240, concrete, 0);
  b.box(11.6, 16.0, 0, 0.8, 1.4, 240, concrete, 0);

  // Twin angled concrete A-frame pylons (iconic Bandra-Worli Sea Link silhouette)
  b.beam(-14, 0, 0, -4.2, 122, 0, 4.4, concrete, 0);
  b.beam(14, 0, 0, 4.2, 122, 0, 4.4, concrete, 0);
  b.box(0, 38, 0, 22, 3.2, 4.2, concrete, 0);
  b.box(0, 78, 0, 16, 3.0, 3.8, concrete, 0);
  b.box(0, 120, 0, 10.5, 4.0, 4.0, concrete, 0);

  // Fanning steel stay cables on both sides
  const anchorsZ = [22, 36, 50, 64, 78, 92, 106, 118];
  for (let i = 0; i < anchorsZ.length; i += 1) {
    const az = anchorsZ[i];
    const py = 86 + (i / (anchorsZ.length - 1)) * 34;
    for (const sx of [-1, 1]) {
      b.beam(sx * 4.5, py, 0, sx * 10.5, 15.2, az, 0.36, cable, 1);
      b.beam(sx * 4.5, py, 0, sx * 10.5, 15.2, -az, 0.36, cable, 1);
    }
  }

  return b;
}

function buildMahalaxmiRacecourse() {
  const b = new MeshBuilder();
  const railWhite = 0xf1f5f9;
  const stand = 0xdfd8cb;
  const roof = 0x8b4534;

  // Oval perimeter white track rail (~220 x 140 m centered in local landmark space)
  const segs = 40;
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    b.beam(
      Math.cos(a0) * 140,
      1.1,
      Math.sin(a0) * 95,
      Math.cos(a1) * 140,
      1.1,
      Math.sin(a1) * 95,
      0.35,
      railWhite,
      0,
    );
  }

  // Colonial stepped grandstand overlooking track
  b.box(-162, 6.0, 0, 22, 12, 92, stand, 0);
  b.box(-165, 14.0, 0, 24, 5, 94, stand, 0);
  b.box(-160, 17.5, 0, 28, 1.4, 96, roof, 0);
  for (let i = -3; i <= 3; i += 1) {
    b.cylinder(-149, 0, i * 13, 0.45, 0.45, 17.2, 6, railWhite, 0);
  }

  return b;
}

function buildOvalMaidanFrontage() {
  const b = new MeshBuilder();
  const stone = 0xa89f91;
  const iron = 0x2f3b3a;
  const netCol = 0x4f7553;

  // Low heritage perimeter railing segments
  for (let i = -6; i <= 6; i += 1) {
    const z = i * 16;
    b.box(0, 0.55, z, 0.7, 1.1, 15.6, stone, 0);
    b.box(0, 1.45, z, 0.14, 0.9, 15.4, iron, 1);
    b.box(0, 0.95, z + 7.8, 0.95, 1.9, 0.95, stone, 0);
  }

  // Cricket practice nets
  for (let i = 0; i < 3; i += 1) {
    const z = -12 + i * 12;
    b.box(-14, 1.8, z, 18, 3.6, 0.25, netCol, 0);
    b.beam(-23, 0, z, -23, 3.7, z, 0.18, iron, 1);
    b.beam(-5, 0, z, -5, 3.7, z, 0.18, iron, 1);
  }

  return b;
}

function buildFlyoverFromWkt(record) {
  const b = new MeshBuilder();
  const deckCol = 0x6b7280;
  const parapet = 0xbec5cc;
  const pierCol = 0x9ca3af;
  const lines = parseWktLineStrings(record.geometry_epsg32643_wkt);
  const cx = record.local_x;
  const cz = record.local_z;
  const deckY = 7.8;

  if (lines.length === 0) {
    b.box(0, deckY, 0, 10, 1.6, 120, deckCol, 0);
    b.cylinder(0, 0, -40, 1.2, 1.1, deckY, 8, pierCol, 0);
    b.cylinder(0, 0, 0, 1.2, 1.1, deckY, 8, pierCol, 0);
    b.cylinder(0, 0, 40, 1.2, 1.1, deckY, 8, pierCol, 0);
    return b;
  }

  // Subsample long flyovers to stay well inside <= 4k tris budget
  const line = lines[0];
  let pierAccum = 0;
  const maxStep = Math.max(1, Math.floor(line.length / 24));
  for (let i = 0; i < line.length - 1; i += maxStep) {
    const p0 = line[i];
    const p1 = line[Math.min(i + maxStep, line.length - 1)];
    const x0 = p0[0] - cx;
    const z0 = p0[1] - cz;
    const x1 = p1[0] - cx;
    const z1 = p1[1] - cz;
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    if (segLen < 1.0) continue;
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    b.box(mx, deckY, mz, 10.5, 1.4, segLen + 0.8, deckCol, 0, yaw);
    b.box(mx - Math.cos(yaw) * 5.0, deckY + 1.1, mz + Math.sin(yaw) * 5.0, 0.55, 0.9, segLen + 0.6, parapet, 0, yaw);
    b.box(mx + Math.cos(yaw) * 5.0, deckY + 1.1, mz - Math.sin(yaw) * 5.0, 0.55, 0.9, segLen + 0.6, parapet, 0, yaw);
    pierAccum += segLen;
    if (pierAccum >= 32) {
      pierAccum = 0;
      b.cylinder(mx, 0, mz, 1.15, 1.0, deckY - 0.7, 8, pierCol, 0);
    }
  }
  return b;
}

const BUILDERS = {
  'gateway-of-india': () => buildGatewayOfIndia(),
  'taj-mahal-palace': () => buildTajMahalPalace(),
  csmt: () => buildCsmt(),
  'rajabai-clock-tower': () => buildRajabaiClockTower(),
  'mumbai-university-high-court': () => buildHighCourt(),
  'flora-fountain': () => buildFloraFountain(),
  'wankhede-stadium': () => buildWankhedeStadium(),
  'haji-ali-dargah': () => buildHajiAliDargah(),
  'worli-sea-face-sea-link-south': () => buildWorliSeaLinkSouth(),
  'mahalaxmi-racecourse': () => buildMahalaxmiRacecourse(),
  'oval-maidan-frontage': () => buildOvalMaidanFrontage(),
  'kemps-corner-flyover': (rec) => buildFlyoverFromWkt(rec),
  'jj-flyover': (rec) => buildFlyoverFromWkt(rec),
};

async function exportBuilderToGlb(id, builder, io) {
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene(id);
  const rootNode = doc.createNode(id);
  scene.addChild(rootNode);

  const mesh = doc.createMesh(id);
  rootNode.setMesh(mesh);

  const matDefs = [
    { name: `${id}_matte`, roughness: 0.82, metallic: 0.04 },
    { name: `${id}_gloss`, roughness: 0.24, metallic: 0.58 },
  ];

  for (let slot = 0; slot < 2; slot += 1) {
    const s = builder.slots[slot];
    if (s.idx.length === 0) continue;

    const mat = doc
      .createMaterial(matDefs[slot].name)
      .setBaseColorFactor([1, 1, 1, 1])
      .setRoughnessFactor(matDefs[slot].roughness)
      .setMetallicFactor(matDefs[slot].metallic);

    const posAcc = doc.createAccessor(`${id}_pos_${slot}`).setType('VEC3').setArray(new Float32Array(s.pos)).setBuffer(buf);
    const normAcc = doc.createAccessor(`${id}_norm_${slot}`).setType('VEC3').setArray(new Float32Array(s.norm)).setBuffer(buf);
    const uvAcc = doc.createAccessor(`${id}_uv_${slot}`).setType('VEC2').setArray(new Float32Array(s.uv)).setBuffer(buf);
    const colAcc = doc.createAccessor(`${id}_col_${slot}`).setType('VEC3').setArray(new Float32Array(s.col)).setBuffer(buf);
    const idxArr =
      s.pos.length / 3 > 65535 ? new Uint32Array(s.idx) : new Uint16Array(s.idx);
    const idxAcc = doc.createAccessor(`${id}_idx_${slot}`).setType('SCALAR').setArray(idxArr).setBuffer(buf);

    const prim = doc
      .createPrimitive()
      .setMaterial(mat)
      .setAttribute('POSITION', posAcc)
      .setAttribute('NORMAL', normAcc)
      .setAttribute('TEXCOORD_0', uvAcc)
      .setAttribute('COLOR_0', colAcc)
      .setIndices(idxAcc);
    mesh.addPrimitive(prim);
  }

  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  return await io.writeBinary(doc);
}

async function main() {
  await MeshoptEncoder.ready;
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const resolvedPath = resolveLandmarksJsonPath();
  const resolved = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
  const byId = new Map(resolved.landmarks.map((l) => [l.id, l]));

  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

  const manifestEntries = [];
  let totalBytes = 0;

  for (const [id, buildFn] of Object.entries(BUILDERS)) {
    const rec = byId.get(id);
    if (!rec) {
      throw new Error(`Missing landmark "${id}" in ${resolvedPath}`);
    }

    const outPath = path.join(OUT_DIR, `${id}.glb`);
    const overridePath = path.join(OVERRIDES_DIR, `${id}.glb`);

    let bytes;
    let triangles;
    let materials;
    let bounds;
    let source;

    if (fs.existsSync(overridePath)) {
      const overrideBytes = fs.readFileSync(overridePath);
      fs.writeFileSync(outPath, overrideBytes);
      bytes = overrideBytes.byteLength;
      triangles = 0;
      materials = 0;
      bounds = { min: [-10, 0, -10], max: [10, 20, 10] };
      source = 'override';
    } else {
      const builder = buildFn(rec);
      const glb = await exportBuilderToGlb(id, builder, io);
      fs.writeFileSync(outPath, glb);
      bytes = glb.byteLength;
      triangles = builder.getTriangleCount();
      materials = builder.getMaterialCount();
      bounds = builder.getBounds();
      source = 'procedural-parametric';
    }

    totalBytes += bytes;
    manifestEntries.push({
      id,
      name: rec.name,
      url: `/models/landmarks/${id}.glb`,
      position: [round2(rec.local_x), 0, round2(rec.local_z)],
      yawRad: 0,
      kind: rec.kind,
      respectful_no_jokes: Boolean(rec.respectful_no_jokes),
      triangles,
      materials,
      bytes,
      source,
      bounds,
    });
    console.log(
      `  built ${id.padEnd(32)} tris=${String(triangles).padStart(5)}  mats=${materials}  bytes=${String(bytes).padStart(7)}  (${source})`,
    );
  }

  const manifest = {
    version: 1,
    city_id: resolved.city_id ?? 'mumbai',
    totalBytes,
    landmarks: manifestEntries,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `Done: ${manifestEntries.length} landmarks, ${(totalBytes / 1024).toFixed(1)} KB total (budget <= 12 MB).`,
  );
  if (totalBytes > 12 * 1024 * 1024) {
    throw new Error(`web/public/models exceeds 12 MB budget: ${totalBytes} bytes`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
