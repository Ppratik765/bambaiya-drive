/**
 * Deterministic procedural ground detail atlas generator (zero native deps).
 * Output: web/public/textures/ground-atlas.png (1024x1024 RGBA, 4x2 grid of 256x256 tileable patches).
 *
 * Atlas slots (col, row from top-left):
 *   (0, 0) built_up        - muted Mumbai concrete/tarmac/earth
 *   (1, 0) park_grass      - lush tropical park / Hanging Gardens grass
 *   (2, 0) maidan_turf     - vibrant Oval/Azad/Cross Maidan & Racecourse turf
 *   (3, 0) beach_sand      - dry golden-tan Arabian Sea beach sand
 *   (0, 1) wet_sand        - dark damp intertidal sand with tide ripples
 *   (1, 1) plaza_paved     - heritage sandstone/basalt flagstone pavers
 *   (2, 1) rail_ballast    - crushed dark granite railway ballast
 *   (3, 1) industrial_dirt - packed laterite/ochre industrial earth
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const COLS = 4;
const ROWS = 2;
const OUT_WIDTH = 1024;
const OUT_HEIGHT = 512;
const TILE_W = OUT_WIDTH / COLS; // 256
const TILE_H = OUT_HEIGHT / ROWS; // 256

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');
const OUT_PATH = path.join(REPO_ROOT, 'web', 'public', 'textures', 'ground-atlas.png');

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function clampByte(x) {
  const v = Math.round(x);
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

// Deterministic integer hash mapped to [0, 1)
function tileHash(ix, iy, period, seed) {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let h = (wx * 374761393 + wy * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

// Seamless periodic value noise over [0, 1) x [0, 1)
function periodicNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);

  const n00 = tileHash(ix, iy, period, seed);
  const n10 = tileHash(ix + 1, iy, period, seed);
  const n01 = tileHash(ix, iy + 1, period, seed);
  const n11 = tileHash(ix + 1, iy + 1, period, seed);

  return lerp(lerp(n00, n10, fx), lerp(n01, n11, fx), fy);
}

function periodicFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * periodicNoise(u, v, p, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function sampleBuiltUp(u, v) {
  const macro = periodicFbm(u, v, 4, 4, 11);
  const micro = periodicFbm(u, v, 16, 3, 29);
  const grit = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 71);
  // Very subtle concrete variation (avoid visible grid tiling from aerial views)
  const shade = 0.84 + 0.22 * macro + 0.14 * (micro - 0.5) + 0.06 * (grit - 0.5);
  return [
    clampByte(144 * shade),
    clampByte(139 * shade),
    clampByte(128 * shade),
    255,
  ];
}

function sampleParkGrass(u, v) {
  const macro = periodicFbm(u, v, 4, 4, 103);
  const mid = periodicFbm(u, v, 12, 3, 137);
  const blades = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 179);
  const shade = 0.72 + 0.42 * macro + 0.18 * (mid - 0.5) + 0.12 * (blades - 0.5);
  const lush = clamp01(0.45 + 0.55 * macro);
  const r = lerp(74, 44, lush) * shade;
  const g = lerp(128, 122, lush) * shade + 10 * mid;
  const b = lerp(52, 42, lush) * shade;
  return [clampByte(r), clampByte(g), clampByte(b), 255];
}

function sampleMaidanTurf(u, v) {
  const macro = periodicFbm(u, v, 4, 4, 211);
  const fine = periodicFbm(u, v, 16, 3, 251);
  const stripe = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 6);
  const blades = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 281);
  // Subtle dry worn patches typical of Mumbai Oval/Azad Maidan
  const dryPatch = Math.max(0, macro - 0.62) * 1.4;
  const baseR = lerp(62, 118, dryPatch) * (0.86 + 0.22 * fine + 0.08 * (blades - 0.5));
  const baseG = lerp(136, 132, dryPatch) * (0.86 + 0.18 * fine + 0.05 * stripe + 0.08 * (blades - 0.5));
  const baseB = lerp(54, 62, dryPatch) * (0.84 + 0.20 * fine + 0.06 * (blades - 0.5));
  return [clampByte(baseR), clampByte(baseG), clampByte(baseB), 255];
}

function sampleBeachSand(u, v) {
  const macro = periodicFbm(u, v, 4, 3, 313);
  const ripple = Math.sin((u * 8 + v * 2 + macro * 0.8) * Math.PI * 2) * 0.5 + 0.5;
  const grain = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 353);
  const speck = grain > 0.96 ? 18 : grain < 0.04 ? -22 : (grain - 0.5) * 18;
  const shade = 0.88 + 0.16 * macro + 0.06 * ripple;
  return [
    clampByte(196 * shade + speck),
    clampByte(172 * shade + speck * 0.9),
    clampByte(132 * shade + speck * 0.8),
    255,
  ];
}

function sampleWetSand(u, v) {
  const macro = periodicFbm(u, v, 4, 4, 409);
  const ripple = Math.sin((v * 10 + u * 2 + macro * 0.9) * Math.PI * 2) * 0.5 + 0.5;
  const grain = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 443);
  const shade = 0.72 + 0.28 * macro + 0.12 * ripple + 0.06 * (grain - 0.5);
  return [
    clampByte(104 * shade),
    clampByte(88 * shade),
    clampByte(68 * shade),
    255,
  ];
}

function samplePlazaPaved(u, v) {
  const cellsX = 8;
  const cellsY = 8;
  const fx = u * cellsX;
  const fy = v * cellsY;
  const row = Math.floor(fy);
  const stagger = (row % 2) * 0.5;
  const sx = fx + stagger;
  const col = Math.floor(sx);
  const px = sx - col;
  const py = fy - row;
  const joint = px < 0.045 || px > 0.955 || py < 0.05 || py > 0.95 ? 1 : 0;
  const blockVar = tileHash(col, row, cellsX, 509);
  const grain = periodicFbm(u, v, 16, 3, 541);
  if (joint) {
    const jShade = 0.84 + 0.18 * grain;
    return [clampByte(112 * jShade), clampByte(107 * jShade), clampByte(99 * jShade), 255];
  }
  const warmth = (blockVar - 0.5) * 18;
  const shade = 0.85 + 0.18 * blockVar + 0.12 * (grain - 0.5);
  return [
    clampByte(162 * shade + warmth),
    clampByte(152 * shade + warmth * 0.6),
    clampByte(136 * shade),
    255,
  ];
}

function sampleRailBallast(u, v) {
  const macro = periodicFbm(u, v, 6, 3, 613);
  const gravel = periodicFbm(u, v, 32, 2, 647);
  const stone = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 683);
  const chip = stone > 0.75 ? 1.18 : stone < 0.2 ? 0.74 : 0.95;
  const rust = Math.max(0, macro - 0.55) * 0.55;
  const r = lerp(88, 118, rust) * (0.78 + 0.34 * gravel) * chip;
  const g = lerp(84, 86, rust) * (0.78 + 0.34 * gravel) * chip;
  const b = lerp(82, 72, rust) * (0.78 + 0.34 * gravel) * chip;
  return [clampByte(r), clampByte(g), clampByte(b), 255];
}

function sampleIndustrialDirt(u, v) {
  const macro = periodicFbm(u, v, 4, 4, 727);
  const fine = periodicFbm(u, v, 16, 3, 761);
  const grit = tileHash(Math.floor(u * 256), Math.floor(v * 256), 256, 797);
  const laterite = clamp01(macro * 1.1);
  const r = lerp(128, 148, laterite) * (0.80 + 0.28 * fine + 0.10 * (grit - 0.5));
  const g = lerp(104, 98, laterite) * (0.80 + 0.26 * fine + 0.10 * (grit - 0.5));
  const b = lerp(82, 74, laterite) * (0.80 + 0.22 * fine + 0.08 * (grit - 0.5));
  return [clampByte(r), clampByte(g), clampByte(b), 255];
}

const SAMPLERS = [
  sampleBuiltUp,
  sampleParkGrass,
  sampleMaidanTurf,
  sampleBeachSand,
  sampleWetSand,
  samplePlazaPaved,
  sampleRailBallast,
  sampleIndustrialDirt,
];

// Minimal CRC32 + PNG writer (zero dependencies)
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = data.length;
  const out = Buffer.alloc(12 + len);
  out.writeUInt32BE(len, 0);
  out.write(type, 4, 4, 'ascii');
  data.copy(out, 8);
  const crc = crc32(out.subarray(4, 8 + len));
  out.writeUInt32BE(crc, 8 + len);
  return out;
}

function encodePngRgba(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter: None
    const srcStart = y * width * 4;
    Buffer.from(rgba.buffer, rgba.byteOffset + srcStart, width * 4).copy(raw, rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function main() {
  const rgba = new Uint8Array(OUT_WIDTH * OUT_HEIGHT * 4);
  const cellW = TILE_W; // 256
  const cellH = TILE_H; // 256

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const slotIdx = row * COLS + col;
      const sampler = SAMPLERS[slotIdx];
      const ox = col * cellW;
      const oy = row * cellH;
      for (let py = 0; py < cellH; py += 1) {
        const v = py / cellH;
        for (let px = 0; px < cellW; px += 1) {
          const u = px / cellW;
          const [r, g, b, a] = sampler(u, v);
          const off = ((oy + py) * OUT_WIDTH + (ox + px)) * 4;
          rgba[off] = r;
          rgba[off + 1] = g;
          rgba[off + 2] = b;
          rgba[off + 3] = a;
        }
      }
    }
  }

  const pngBytes = encodePngRgba(OUT_WIDTH, OUT_HEIGHT, rgba);
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, pngBytes);
  console.log(
    `Generated ${path.relative(REPO_ROOT, OUT_PATH)} (${OUT_WIDTH}x${OUT_HEIGHT}, ${(pngBytes.length / 1024).toFixed(1)} KB, 8 seamless 256x256 slots)`,
  );
}

main();
