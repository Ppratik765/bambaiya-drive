#!/usr/bin/env node
/**
 * Deterministic procedural facade & architectural mask atlas generator.
 *
 * Outputs two 1024x1024 mip-map-friendly PNG atlases under web/public/textures/:
 *   1. facade-atlas-albedo.png (sRGB RGBA)  - neutral-light architectural albedo bays
 *      (tinted per building seed in web/src/render/shaders/buildingShaders.ts)
 *   2. facade-atlas-mask.png   (Linear RGBA) - packed architectural data:
 *        R = window glass mask (0 wall .. 1 glass)
 *        G = room/pane lit ID & blind variation (distinct per window pane)
 *        B = roughness hint (0.08 glass/metal .. 0.95 brick/concrete)
 *        A = height / micro-AO / relief (0 deep recess .. 0.5 wall .. 1.0 cornice/eyebrow)
 *
 * Pure Node.js (zero native KTX2 CLI, zero external downloads, zero npm deps).
 * Byte-for-byte deterministic via Mulberry32 PRNG + zlib level 9 fixed headers.
 *
 * Cell Grid (4 x 4 of 256x256 px cells, row 0 = top of PNG):
 *   Row 0: (0,0) art_deco        (1,0) victorian_gothic  (2,0) heritage_landmark (3,0) highrise_glass
 *   Row 1: (0,1) chawl           (1,1) midrise_concrete  (2,1) informal          (3,1) industrial
 *   Row 2: (0,2) religious       (1,2) generic           (2,2) shopfront_std     (3,2) shopfront_deco
 *   Row 3: (0,3) deco_parapet    (1,3) flat_roof         (2,3) pitched_corrug    (3,3) clutter_stains
 *
 * Usage:
 *   node scripts/assets/facade-atlas.mjs
 *   node scripts/assets/facade-atlas.mjs --check   # exits non-zero if hashes differ
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');
const OUT_DIR = path.join(REPO_ROOT, 'web', 'public', 'textures');

const ATLAS_SIZE = 1024;
const GRID = 4;
const CELL = ATLAS_SIZE / GRID; // 256

const ALBEDO_PATH = path.join(OUT_DIR, 'facade-atlas-albedo.png');
const MASK_PATH = path.join(OUT_DIR, 'facade-atlas-mask.png');

// ---------------------------------------------------------------------------
// Deterministic PRNG & math helpers
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2i(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoiseTileable(u, v, freqX, freqY, seed) {
  const x = u * freqX;
  const y = v * freqY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % freqX) + freqX) % freqX;
  const iy0 = ((y0 % freqY) + freqY) % freqY;
  const ix1 = (ix0 + 1) % freqX;
  const iy1 = (iy0 + 1) % freqY;
  const n00 = hash2i(ix0, iy0, seed);
  const n10 = hash2i(ix1, iy0, seed);
  const n01 = hash2i(ix0, iy1, seed);
  const n11 = hash2i(ix1, iy1, seed);
  return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sy);
}

function fbmTileable(u, v, baseFreqX, baseFreqY, seed, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    const f = 1 << i;
    sum += amp * valueNoiseTileable(u, v, baseFreqX * f, baseFreqY * f, seed + i * 97);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

function toByte(v) {
  return Math.max(0, Math.min(255, Math.round(v * 255)));
}

// ---------------------------------------------------------------------------
// Minimal deterministic PNG encoder (RGBA8)
// ---------------------------------------------------------------------------

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression deflate
  ihdr[11] = 0; // filter adaptive
  ihdr[12] = 0; // non-interlaced

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type None (deterministic + fast)
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Pixel writing helpers for a 256x256 cell
// ---------------------------------------------------------------------------

function makeAtlasBuffers() {
  return {
    albedo: new Uint8Array(ATLAS_SIZE * ATLAS_SIZE * 4),
    mask: new Uint8Array(ATLAS_SIZE * ATLAS_SIZE * 4),
  };
}

function setCellPixel(bufs, col, row, x, y, r, g, b, winMask, litId, rough, relief) {
  const px = col * CELL + x;
  const py = row * CELL + y;
  const idx = (py * ATLAS_SIZE + px) * 4;
  bufs.albedo[idx + 0] = toByte(r);
  bufs.albedo[idx + 1] = toByte(g);
  bufs.albedo[idx + 2] = toByte(b);
  bufs.albedo[idx + 3] = 255;

  bufs.mask[idx + 0] = toByte(winMask);
  bufs.mask[idx + 1] = toByte(litId);
  bufs.mask[idx + 2] = toByte(rough);
  bufs.mask[idx + 3] = toByte(relief);
}

function drawCell(bufs, col, row, fn) {
  for (let y = 0; y < CELL; y += 1) {
    const v = (y + 0.5) / CELL; // 0 = top, 1 = bottom within cell
    for (let x = 0; x < CELL; x += 1) {
      const u = (x + 0.5) / CELL; // 0 = left, 1 = right within cell
      const p = fn(u, v, x, y);
      setCellPixel(bufs, col, row, x, y, p[0], p[1], p[2], p[3], p[4], p[5], p[6]);
    }
  }
}

// Subtle monsoon vertical stain streak helper (tileable horizontally)
function monsoonStreak(u, v, seed, strength = 1) {
  const s1 = valueNoiseTileable(u, 0.1, 20, 1, seed);
  const s2 = valueNoiseTileable(u, 0.25, 44, 1, seed + 17);
  const streakWidth = smoothstep(0.56, 0.90, s1 * 0.65 + s2 * 0.35);
  const dripLen = lerp(0.18, 0.72, s1);
  const vert = (1 - smoothstep(0.0, dripLen, v)) * 0.85 + smoothstep(0.75, 1.0, v) * 0.35;
  return clamp(streakWidth * vert * strength, 0, 1);
}

// Interior curtain / blind subtle pattern inside a window pane
function windowInteriorShade(bu, bv, roomSeed) {
  const blindPos = lerp(0.0, 0.58, hash2i(Math.floor(roomSeed * 100), 3, 91));
  const hasBlind = bv < blindPos ? 0.68 : 1.0;
  const sideCurtain =
    hash2i(Math.floor(roomSeed * 100), 7, 13) > 0.55
      ? (bu < 0.16 || bu > 0.84 ? 0.72 : 1.0)
      : 1.0;
  const grad = lerp(1.08, 0.74, bv);
  return clamp(hasBlind * sideCurtain * grad, 0.35, 1.15);
}

// ---------------------------------------------------------------------------
// Archetype cell generators (2 bays wide x 1 storey tall per cell unless noted)
// NOTE: Albedo stays neutral-bright for plaster/wash cells so shader multiplies
//       per-building _BUILDING_SEED pastel/stone/colour-wash tints cleanly!
// ---------------------------------------------------------------------------

// (0,0) Art Deco: horizontal banding, streamlined curved eyebrows, vertical fin, crisp panes
function drawArtDeco(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const plaster = fbmTileable(u, v, 8, 8, 101, 3);
    const fineGrain = valueNoiseTileable(u, v, 48, 48, 107);
    let r = 0.90 + (plaster - 0.5) * 0.08 + (fineGrain - 0.5) * 0.03;
    let g = 0.88 + (plaster - 0.5) * 0.08 + (fineGrain - 0.5) * 0.03;
    let b = 0.84 + (plaster - 0.5) * 0.07 + (fineGrain - 0.5) * 0.03;
    let winMask = 0;
    let litId = 0;
    let rough = 0.78;
    let relief = 0.52;

    // Monsoon light drip under ledges
    const stain = monsoonStreak(u, v, 113, 0.22);
    r *= 1 - stain * 0.32;
    g *= 1 - stain * 0.30;
    b *= 1 - stain * 0.28;

    // Streamlined triple horizontal speed-lines / floor spandrel bands (top & bottom)
    if (v < 0.09 || v > 0.91) {
      r *= 1.04; g *= 1.02; b *= 0.98;
      relief = 0.84;
      rough = 0.68;
      if (v > 0.07 && v < 0.095) {
        r *= 0.78; g *= 0.77; b *= 0.75; relief = 0.32;
      }
    }
    // Triple thin accent grooves on spandrel
    const grooveBand =
      (v > 0.025 && v < 0.037) || (v > 0.05 && v < 0.062) || (v > 0.938 && v < 0.95);
    if (grooveBand) {
      r *= 0.80; g *= 0.79; b *= 0.77;
      relief = 0.28;
    }

    // Center streamlined vertical pilaster with 3 flutes + tiny nautical porthole accent
    const centerDist = Math.abs(u - 0.5);
    if (centerDist < 0.065) {
      const flute = Math.cos(((u - 0.5) / 0.065) * Math.PI * 3.0) * 0.5 + 0.5;
      r = lerp(0.84, 0.96, flute);
      g = lerp(0.83, 0.94, flute);
      b = lerp(0.80, 0.90, flute);
      relief = lerp(0.58, 0.92, flute);
      rough = 0.66;
    }

    // 2 wide Art Deco horizontal ribbon windows with rounded outer corners
    const bayIdx = u < 0.5 ? 0 : 1;
    const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const bx = bu - 0.5;
    const by = v - 0.49;

    // Rounded-rect signed distance for streamlined window opening
    const hw = 0.31;
    const hh = 0.22;
    const cr = 0.055;
    const qx = Math.abs(bx) - (hw - cr);
    const qy = Math.abs(by) - (hh - cr);
    const dist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - cr;

    // Curved overhanging Art Deco eyebrow chhajja ledge above window
    const eyebrowY = v - 0.21;
    if (Math.abs(bx) < 0.38 && eyebrowY >= -0.045 && eyebrowY <= 0.04) {
      const arch = smoothstep(0.38, 0.28, Math.abs(bx));
      const bandY = eyebrowY + (1 - arch) * 0.015;
      if (bandY >= -0.032 && bandY <= 0.018) {
        r = 0.97; g = 0.95; b = 0.91;
        relief = 0.99;
        rough = 0.62;
      } else if (bandY > 0.018 && bandY <= 0.055) {
        // Dark crisp drop shadow beneath eyebrow
        r *= 0.62; g *= 0.62; b *= 0.64;
        relief = 0.22;
      }
    }

    // Sill ledge below window
    if (Math.abs(bx) < 0.35 && v > 0.72 && v < 0.77) {
      r = 0.95; g = 0.93; b = 0.89;
      relief = 0.92;
      rough = 0.66;
    }

    if (dist < 0.028) {
      // Recessed painted frame
      r = 0.66; g = 0.64; b = 0.60;
      relief = 0.34;
      rough = 0.56;
    }
    if (dist < 0.0) {
      // Multi-pane steel casement window (3 panes across x 2 rows)
      const wu = (bu - (0.5 - hw)) / (2 * hw);
      const wv = (v - (0.49 - hh)) / (2 * hh);
      const mullV = Math.abs((wu * 3) % 1 - 0.5) > 0.44;
      const mullH = Math.abs((wv * 2) % 1 - 0.5) > 0.45;
      if (mullV || mullH) {
        r = 0.34; g = 0.36; b = 0.38;
        relief = 0.60;
        rough = 0.42;
      } else {
        const roomSeed = 0.19 + bayIdx * 0.43;
        const interior = windowInteriorShade(wu, wv, roomSeed);
        r = 0.11 * interior; g = 0.18 * interior; b = 0.24 * interior;
        winMask = 1.0;
        litId = bayIdx === 0 ? 0.35 : 0.78;
        rough = 0.12;
        relief = 0.08;
      }
    }

    // Low parapet lip relief along bottom balcony apron
    if (v > 0.79 && v < 0.88 && Math.abs(bx) < 0.36) {
      const rib = Math.abs(Math.sin(bx * 45)) > 0.82 ? 0.92 : 1.0;
      r *= rib; g *= rib; b *= rib;
      relief = 0.64;
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (1,0) Victorian Gothic: basalt & buff sandstone ashlar courses, pointed lancet arch windows
function drawVictorianGothic(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const stoneNoise = fbmTileable(u, v, 10, 12, 211, 3);
    const grain = valueNoiseTileable(u, v, 64, 64, 223);

    // Ashlar stone courses (12 rows, staggered half-block)
    const courseIdx = Math.floor(v * 12);
    const cy = (v * 12) % 1;
    const brickU = (u * 4 + (courseIdx % 2) * 0.5) % 1;
    const blockHash = hash2i(Math.floor(u * 4 + (courseIdx % 2) * 0.5) % 4, courseIdx, 229);

    // Alternating basalt grey & buff sandstone courses (typical CSMT / Fort)
    const isBandCourse = courseIdx === 0 || courseIdx === 1 || courseIdx === 10 || courseIdx === 11;
    const isRedAccent = courseIdx === 2 && blockHash > 0.35;
    let r = isBandCourse ? 0.84 : lerp(0.54, 0.78, blockHash);
    let g = isBandCourse ? 0.76 : lerp(0.50, 0.70, blockHash);
    let b = isBandCourse ? 0.62 : lerp(0.45, 0.58, blockHash);
    if (isRedAccent) {
      r = lerp(0.66, 0.76, blockHash);
      g = lerp(0.38, 0.44, blockHash);
      b = lerp(0.29, 0.34, blockHash);
    }
    r *= 0.86 + stoneNoise * 0.22 + (grain - 0.5) * 0.06;
    g *= 0.86 + stoneNoise * 0.22 + (grain - 0.5) * 0.06;
    b *= 0.86 + stoneNoise * 0.20 + (grain - 0.5) * 0.06;

    let winMask = 0;
    let litId = 0;
    let rough = 0.88;
    let relief = 0.50 + (blockHash - 0.5) * 0.08;

    // Mortar lines
    if (cy < 0.09 || brickU < 0.03) {
      r *= 0.68; g *= 0.66; b *= 0.64;
      relief = 0.26;
      rough = 0.94;
    }

    // Monsoon darkening along lower stone & crevices
    const stain = monsoonStreak(u, v, 233, 0.42);
    r *= 1 - stain * 0.40;
    g *= 1 - stain * 0.38;
    b *= 1 - stain * 0.35;

    // Dentil cornice moulding at top of storey
    if (v < 0.075) {
      const dentil = Math.sin(u * Math.PI * 32) > 0 ? 1.0 : 0.72;
      r = lerp(0.64, 0.92, dentil);
      g = lerp(0.58, 0.85, dentil);
      b = lerp(0.49, 0.72, dentil);
      relief = lerp(0.40, 0.96, dentil);
    } else if (v < 0.11) {
      r *= 0.62; g *= 0.60; b *= 0.58;
      relief = 0.22;
    }

    // String course molding at bottom
    if (v > 0.89 && v < 0.94) {
      r = 0.88; g = 0.80; b = 0.66;
      relief = 0.92;
    }

    // Pointed Gothic lancet arched windows (2 bays per cell)
    const bayIdx = u < 0.5 ? 0 : 1;
    const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const bx = Math.abs(bu - 0.5);
    const winW = 0.26;
    const archSpringY = 0.42;
    const archTopY = 0.18;
    const sillY = 0.82;

    let insideArch = false;
    let inVoussoir = false;
    if (v >= archSpringY && v <= sillY) {
      insideArch = bx < winW;
      inVoussoir = bx >= winW && bx < winW + 0.068;
    } else if (v >= archTopY && v < archSpringY) {
      const t = (archSpringY - v) / (archSpringY - archTopY); // 0 spring -> 1 apex
      const halfSpan = winW * Math.pow(Math.max(0, 1 - t * t), 0.75);
      insideArch = bx < halfSpan;
      inVoussoir = bx >= halfSpan && bx < halfSpan + 0.072;
    }

    if (inVoussoir) {
      const radAngle = Math.atan2(archSpringY - Math.min(v, archSpringY), bx + 0.001);
      const stoneKey = Math.floor(radAngle * 7.0) % 2;
      r = stoneKey === 0 ? 0.86 : 0.70;
      g = stoneKey === 0 ? 0.78 : 0.62;
      b = stoneKey === 0 ? 0.65 : 0.52;
      relief = 0.86;
      rough = 0.82;
    }

    if (insideArch) {
      const inGlass = bx < winW * 0.88 && v < sillY - 0.025;
      const traceryV = bx < 0.02;
      const traceryH = Math.abs(v - 0.46) < 0.018 || Math.abs(v - 0.64) < 0.016;
      // Decorative circular rose oculus hint near apex
      const oculusDist = Math.hypot(bu - 0.5, v - 0.34);
      const traceryOculus = oculusDist > 0.045 && oculusDist < 0.068;
      if (!inGlass || traceryV || traceryH || traceryOculus) {
        r = 0.42; g = 0.38; b = 0.33;
        relief = 0.60;
        rough = 0.76;
      } else {
        const roomSeed = 0.14 + bayIdx * 0.51;
        const interior = windowInteriorShade(bu, v, roomSeed);
        r = 0.10 * interior; g = 0.13 * interior; b = 0.17 * interior;
        winMask = 1.0;
        litId = bayIdx === 0 ? 0.28 : 0.72;
        rough = 0.14;
        relief = 0.06;
      }
    }

    // Small engaged stone colonnette between bays
    if (Math.abs(u - 0.5) < 0.032 && v > 0.11 && v < 0.89) {
      const cyl = Math.cos(((u - 0.5) / 0.032) * Math.PI * 0.5);
      r = lerp(0.58, 0.88, cyl);
      g = lerp(0.53, 0.80, cyl);
      b = lerp(0.47, 0.68, cyl);
      relief = lerp(0.55, 0.94, cyl);
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (2,0) Heritage Landmark: refined Porbandar sandstone ashlar, tall semicircular gallery arches
function drawHeritageLandmark(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const stone = fbmTileable(u, v, 8, 8, 307, 3);
    const grain = valueNoiseTileable(u, v, 48, 48, 311);
    const rowIdx = Math.floor(v * 10);
    const ry = (v * 10) % 1;
    const buBlock = (u * 4 + (rowIdx % 2) * 0.5) % 1;
    const blk = hash2i(Math.floor(u * 4 + (rowIdx % 2) * 0.5) % 4, rowIdx, 317);

    let r = lerp(0.82, 0.93, blk) * (0.90 + stone * 0.16 + (grain - 0.5) * 0.04);
    let g = lerp(0.76, 0.87, blk) * (0.90 + stone * 0.16 + (grain - 0.5) * 0.04);
    let b = lerp(0.64, 0.74, blk) * (0.90 + stone * 0.15 + (grain - 0.5) * 0.04);
    let winMask = 0;
    let litId = 0;
    let rough = 0.80;
    let relief = 0.54;

    if (ry < 0.07 || buBlock < 0.025) {
      r *= 0.78; g *= 0.76; b *= 0.73;
      relief = 0.34;
    }

    const stain = monsoonStreak(u, v, 331, 0.25);
    r *= 1 - stain * 0.28;
    g *= 1 - stain * 0.26;
    b *= 1 - stain * 0.24;

    // Carved cornice & balustrade band
    if (v < 0.10) {
      r = 0.95; g = 0.90; b = 0.79;
      relief = 0.95;
      if (v > 0.075) {
        r *= 0.68; g *= 0.66; b *= 0.64; relief = 0.26;
      }
    }
    if (v > 0.84) {
      const baluster = Math.sin(u * Math.PI * 24) > -0.2 ? 1.0 : 0.42;
      r *= lerp(0.55, 1.0, baluster);
      g *= lerp(0.54, 1.0, baluster);
      b *= lerp(0.52, 1.0, baluster);
      relief = lerp(0.24, 0.86, baluster);
    }

    // Tall semicircular colonnade arches
    const bayIdx = u < 0.5 ? 0 : 1;
    const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const dx = bu - 0.5;
    const springY = 0.40;
    const archR = 0.29;
    const inRect = Math.abs(dx) < archR && v >= springY && v <= 0.83;
    const inSemi = v < springY && Math.hypot(dx, (v - springY) * 1.15) < archR;
    const inRing =
      (Math.abs(dx) >= archR && Math.abs(dx) < archR + 0.055 && v >= springY && v <= 0.83) ||
      (v < springY &&
        Math.hypot(dx, (v - springY) * 1.15) >= archR &&
        Math.hypot(dx, (v - springY) * 1.15) < archR + 0.06);

    if (inRing) {
      r = 0.96; g = 0.91; b = 0.80;
      relief = 0.88;
      // Keystone at crown
      if (v < 0.19 && Math.abs(dx) < 0.045) {
        r = 0.98; g = 0.94; b = 0.83;
        relief = 0.99;
      }
    }

    if (inRect || inSemi) {
      // Deep gallery recess + warm wooden arched shutter mullions
      const mull = Math.abs(dx) < 0.018 || Math.abs(v - 0.48) < 0.015 || Math.abs(v - 0.66) < 0.014;
      if (mull) {
        r = 0.48; g = 0.36; b = 0.24;
        relief = 0.60;
        rough = 0.72;
      } else {
        const interior = windowInteriorShade(bu, v, 0.33 + bayIdx * 0.39);
        r = 0.16 * interior; g = 0.15 * interior; b = 0.14 * interior;
        winMask = 1.0;
        litId = bayIdx === 0 ? 0.38 : 0.80;
        rough = 0.16;
        relief = 0.08;
      }
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (3,0) High-rise Glass Curtain Wall: crisp aluminum mullions, spandrel bands, varied tinted panes
function drawHighriseGlass(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    // 4 glass panes wide x 1 storey tall with dark spandrel floor slab band
    const colIdx = Math.floor(u * 4);
    const pu = (u * 4) % 1;
    const isSpandrel = v < 0.18 || v > 0.88;
    const isMullionV = pu < 0.055 || pu > 0.945;
    const isMullionH = Math.abs(v - 0.18) < 0.025 || Math.abs(v - 0.88) < 0.025 || Math.abs(v - 0.54) < 0.014;

    if (isMullionV || isMullionH) {
      // Anodized silver-grey aluminum frame
      return [0.46, 0.50, 0.54, 0.0, 0.0, 0.28, 0.78];
    }

    if (isSpandrel) {
      // Darker opaque spandrel glass hiding floor slab edge
      const subtle = 0.92 + 0.12 * valueNoiseTileable(u, v, 16, 4, 409);
      return [0.16 * subtle, 0.24 * subtle, 0.31 * subtle, 0.0, 0.0, 0.16, 0.56];
    }

    // Reflective glass pane with per-pane slight tint & blind/desk silhouette
    const pHash = hash2i(colIdx, 0, 419);
    const blind = valueNoiseTileable(u * 2, v, 8, 2, 421) > 0.58 && v < 0.44 ? 0.82 : 1.0;
    const skyRefl = lerp(1.18, 0.74, (v - 0.18) / 0.70);
    const tint = lerp(0.84, 1.14, pHash);
    const r = clamp(0.24 * tint * skyRefl * blind);
    const g = clamp(0.46 * tint * skyRefl * blind);
    const b = clamp(0.58 * tint * skyRefl * blind);
    const litId = (colIdx + 0.5) / 4; // 0.125, 0.375, 0.625, 0.875 — independent room toggles!
    return [r, g, b, 1.0, litId, 0.08, 0.20];
  });
}

// (0,1) Chawl: neutral-light colour-wash plaster (tinted per seed), open veranda balcony w/ railing, shutters
function drawChawl(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const plaster = fbmTileable(u, v, 10, 10, 503, 3);
    const damp = monsoonStreak(u, v, 509, 0.65);

    // Light warm-neutral base plaster (shader multiplies ochre/turquoise/faded-green/pink seed tint!)
    let r = 0.90 + (plaster - 0.5) * 0.12;
    let g = 0.88 + (plaster - 0.5) * 0.12;
    let b = 0.84 + (plaster - 0.5) * 0.10;
    let winMask = 0;
    let litId = 0;
    let rough = 0.88;
    let relief = 0.52;

    // Monsoon algae/black stain streaks & bottom damp
    r *= 1 - damp * 0.44;
    g *= 1 - damp * 0.40;
    b *= 1 - damp * 0.42;

    // Exposed concrete slab edge (top and bottom)
    if (v < 0.09) {
      r = 0.62 * (1 - damp * 0.35);
      g = 0.61 * (1 - damp * 0.35);
      b = 0.58 * (1 - damp * 0.35);
      relief = 0.94;
      rough = 0.92;
    }

    // Recessed dark veranda shadow corridor (upper two thirds)
    const bayIdx = u < 0.5 ? 0 : 1;
    const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const inCorridor = v >= 0.09 && v <= 0.62;
    if (inCorridor) {
      // Dark interior corridor shade with columns separating bays
      if (bu < 0.09 || bu > 0.91) {
        // Painted masonry pillar
        relief = 0.84;
      } else {
        r *= 0.48; g *= 0.46; b *= 0.44;
        relief = 0.24;
        // Doorway / shuttered window inside veranda
        const doorX = Math.abs(bu - 0.5);
        if (doorX < 0.22 && v > 0.19) {
          // Wooden shutter frame + inner pane
          if (doorX > 0.17 || v < 0.23) {
            r = 0.46; g = 0.34; b = 0.24;
            relief = 0.46;
            rough = 0.78;
          } else {
            const inner = windowInteriorShade(bu, v, 0.21 + bayIdx * 0.52);
            r = 0.12 * inner; g = 0.11 * inner; b = 0.10 * inner;
            winMask = 1.0;
            litId = bayIdx === 0 ? 0.30 : 0.74;
            rough = 0.20;
            relief = 0.08;
          }
        }
        // Subtle clothes-line across veranda on left bay
        if (bayIdx === 0 && Math.abs(v - (0.31 + Math.sin(bu * Math.PI) * 0.04)) < 0.009) {
          r = 0.82; g = 0.82; b = 0.82;
        }
        if (bayIdx === 0 && bu > 0.22 && bu < 0.36 && v > 0.33 && v < 0.50) {
          // Dried pale towel/garment silhouette
          r = 0.88; g = 0.76; b = 0.62;
          relief = 0.62;
        }
      }
    }

    // Continuous narrow balcony parapet + vertical iron railings along lower third
    if (v > 0.60 && v <= 0.64) {
      // Top handrail
      r = 0.30; g = 0.33; b = 0.32;
      relief = 0.90;
      rough = 0.52;
    } else if (v > 0.64 && v <= 0.78) {
      const bar = Math.abs((u * 28) % 1 - 0.5) > 0.36;
      if (bar) {
        r = 0.28; g = 0.30; b = 0.30;
        relief = 0.82;
        rough = 0.50;
      } else {
        r *= 0.58; g *= 0.57; b *= 0.56;
      }
    } else if (v > 0.78) {
      // Balcony slab apron with vertical rainwater streaks
      r = lerp(0.84, 0.42, damp * 0.8);
      g = lerp(0.82, 0.41, damp * 0.8);
      b = lerp(0.77, 0.38, damp * 0.8);
      relief = 0.88;
      if (v > 0.93) {
        r *= 0.68; g *= 0.66; b *= 0.64;
        relief = 0.44;
      }
    }

    // Exterior vertical cast-iron drainpipe along seam u=0.02
    if (u < 0.032 || u > 0.988) {
      r = 0.32; g = 0.34; b = 0.33;
      relief = 0.88;
      rough = 0.54;
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (1,1) Mid-rise Concrete: window grilles, AC condenser boxes, balcony recess, monsoon drip streaks
function drawMidriseConcrete(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const plaster = fbmTileable(u, v, 8, 8, 607, 3);
    const stain = monsoonStreak(u, v, 613, 0.55);

    let r = 0.86 + (plaster - 0.5) * 0.11;
    let g = 0.85 + (plaster - 0.5) * 0.11;
    let b = 0.82 + (plaster - 0.5) * 0.10;
    let winMask = 0;
    let litId = 0;
    let rough = 0.85;
    let relief = 0.52;

    r *= 1 - stain * 0.38;
    g *= 1 - stain * 0.36;
    b *= 1 - stain * 0.35;

    // Horizontal slab band
    if (v < 0.085 || v > 0.925) {
      r *= 0.94; g *= 0.93; b *= 0.91;
      relief = 0.80;
    }
    if (v > 0.085 && v < 0.115) {
      r *= 0.72; g *= 0.72; b *= 0.73;
      relief = 0.30;
    }

    // Left bay: sliding window with concrete chhajja + iron security grille + AC box underneath
    if (u < 0.5) {
      const bu = u * 2;
      // Chhajja weather shade above window
      if (bu > 0.14 && bu < 0.86 && v > 0.19 && v < 0.25) {
        r = 0.90; g = 0.89; b = 0.86; relief = 0.96;
      } else if (bu > 0.14 && bu < 0.86 && v >= 0.25 && v < 0.29) {
        r *= 0.62; g *= 0.62; b *= 0.64; relief = 0.22;
      }
      // Window opening
      if (bu > 0.19 && bu < 0.81 && v > 0.27 && v < 0.65) {
        const wu = (bu - 0.19) / 0.62;
        const wv = (v - 0.27) / 0.38;
        const frame = wu < 0.06 || wu > 0.94 || wv < 0.07 || wv > 0.93 || Math.abs(wu - 0.5) < 0.035;
        // Mumbai diamond/grid iron safety grille
        const grille = Math.abs((wu * 5) % 1 - 0.5) > 0.44 || Math.abs((wv * 3) % 1 - 0.5) > 0.44;
        if (frame) {
          r = 0.52; g = 0.53; b = 0.54;
          relief = 0.60; rough = 0.48;
        } else if (grille) {
          r = 0.28; g = 0.30; b = 0.32;
          relief = 0.64; rough = 0.42;
        } else {
          const inner = windowInteriorShade(wu, wv, 0.41);
          r = 0.11 * inner; g = 0.15 * inner; b = 0.20 * inner;
          winMask = 1.0;
          litId = 0.32;
          rough = 0.14;
          relief = 0.08;
        }
      }
      // Split-AC condenser box below right half of window (crisp casing, shadow & brackets)
      if (bu > 0.50 && bu < 0.87 && v > 0.86 && v < 0.90) {
        // Wall drop shadow underneath AC unit
        r *= 0.62; g *= 0.62; b *= 0.64;
        relief = 0.24;
      }
      if (bu > 0.51 && bu < 0.85 && v > 0.68 && v < 0.86) {
        const fu = (bu - 0.51) / 0.34;
        const fv = (v - 0.68) / 0.18;
        const isEdge = fu < 0.05 || fu > 0.95 || fv < 0.08 || fv > 0.92;
        if (isEdge) {
          r = 0.52; g = 0.53; b = 0.54;
          relief = 0.78; rough = 0.56;
        } else {
          r = 0.74; g = 0.73; b = 0.70;
          relief = 0.96; rough = 0.58;
        }
        const fanDist = Math.hypot((fu - 0.34) * 1.15, fv - 0.5);
        if (fanDist < 0.35 && fanDist >= 0.29) {
          r = 0.38; g = 0.39; b = 0.40;
          relief = 0.72;
        } else if (fanDist < 0.29) {
          r = 0.16; g = 0.17; b = 0.19;
          relief = 0.38;
        }
        // Horizontal vent louvers on right side
        if (fu > 0.66 && fu < 0.92 && fv > 0.14 && fv < 0.86 && Math.sin(fv * Math.PI * 10) > 0.1) {
          r = 0.46; g = 0.47; b = 0.47;
        }
      }
    } else {
      // Right bay: recessed balcony with glass door behind waist-high parapet
      const bu = (u - 0.5) * 2;
      if (bu > 0.12 && bu < 0.88 && v > 0.14 && v < 0.58) {
        r *= 0.58; g *= 0.58; b *= 0.60;
        relief = 0.26;
        if (bu > 0.24 && bu < 0.76 && v > 0.22 && v < 0.57) {
          const wu = (bu - 0.24) / 0.52;
          const mull = Math.abs(wu - 0.5) < 0.04;
          if (mull) {
            r = 0.42; g = 0.43; b = 0.44;
          } else {
            const inner = windowInteriorShade(wu, (v - 0.22) / 0.35, 0.77);
            r = 0.11 * inner; g = 0.16 * inner; b = 0.21 * inner;
            winMask = 1.0;
            litId = 0.79;
            rough = 0.14;
            relief = 0.08;
          }
        }
      }
      // Balcony parapet wall
      if (bu > 0.10 && bu < 0.90 && v >= 0.58 && v < 0.88) {
        const panel = Math.abs(bu - 0.5) < 0.32 && v > 0.64 && v < 0.82;
        r = panel ? 0.78 : 0.88;
        g = panel ? 0.77 : 0.87;
        b = panel ? 0.75 : 0.84;
        r *= 1 - stain * 0.34;
        g *= 1 - stain * 0.32;
        b *= 1 - stain * 0.30;
        relief = 0.90;
      }
      // Top metal railing bar on balcony
      if (bu > 0.10 && bu < 0.90 && v > 0.54 && v < 0.58) {
        r = 0.30; g = 0.32; b = 0.33;
        relief = 0.92; rough = 0.45;
      }
    }

    // Rainwater drainpipe on right edge
    if (u > 0.962) {
      r = 0.42; g = 0.43; b = 0.44;
      relief = 0.86; rough = 0.55;
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (2,1) Informal / Low-rise: weathered brick/limewash, irregular shuttered windows, corrugated overhang
function drawInformal(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const plaster = fbmTileable(u, v, 10, 10, 701, 3);
    const brickPatch = smoothstep(0.56, 0.72, fbmTileable(u, v, 6, 6, 709, 2));
    const stain = monsoonStreak(u, v, 719, 0.75);

    // Base limewash plaster (tinted per seed in shader!)
    let r = 0.82 + (plaster - 0.5) * 0.18;
    let g = 0.79 + (plaster - 0.5) * 0.16;
    let b = 0.73 + (plaster - 0.5) * 0.15;

    // Exposed weathered brick patches
    if (brickPatch > 0.1) {
      const bRow = Math.floor(v * 20);
      const bCol = (u * 10 + (bRow % 2) * 0.5) % 1;
      const bY = (v * 20) % 1;
      const mortar = bY < 0.14 || bCol < 0.08;
      const br = mortar ? 0.58 : 0.68;
      const bg = mortar ? 0.54 : 0.42;
      const bb = mortar ? 0.49 : 0.34;
      r = lerp(r, br, brickPatch * 0.78);
      g = lerp(g, bg, brickPatch * 0.78);
      b = lerp(b, bb, brickPatch * 0.78);
    }

    r *= 1 - stain * 0.45;
    g *= 1 - stain * 0.42;
    b *= 1 - stain * 0.40;

    let winMask = 0;
    let litId = 0;
    let rough = 0.92;
    let relief = 0.50;

    // Corrugated tin chhajja strip over windows
    if (v > 0.15 && v < 0.24 && (u < 0.46 || (u > 0.56 && u < 0.92))) {
      const rib = Math.sin(u * Math.PI * 36) * 0.5 + 0.5;
      r = lerp(0.36, 0.60, rib);
      g = lerp(0.39, 0.62, rib);
      b = lerp(0.41, 0.63, rib);
      relief = lerp(0.76, 0.96, rib);
      rough = 0.64;
    }

    // Two slightly mismatched shuttered windows
    const wins = [
      { cx: 0.25, cy: 0.48, hw: 0.12, hh: 0.17, lit: 0.34 },
      { cx: 0.74, cy: 0.51, hw: 0.10, hh: 0.15, lit: 0.76 },
    ];
    for (const w of wins) {
      if (Math.abs(u - w.cx) < w.hw && Math.abs(v - w.cy) < w.hh) {
        const wu = (u - (w.cx - w.hw)) / (2 * w.hw);
        const wv = (v - (w.cy - w.hh)) / (2 * w.hh);
        if (wu < 0.12 || wu > 0.88 || wv < 0.10 || wv > 0.90) {
          r = 0.38; g = 0.32; b = 0.26;
          relief = 0.62;
        } else {
          r = 0.12; g = 0.11; b = 0.10;
          winMask = 1.0;
          litId = w.lit;
          rough = 0.22;
          relief = 0.10;
        }
      }
    }

    // Bottom damp moss gradient
    const bot = smoothstep(0.72, 1.0, v);
    r *= 1 - bot * 0.28;
    g *= 1 - bot * 0.22;
    b *= 1 - bot * 0.28;

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (3,1) Industrial / Mill: concrete/brick piers, tall steel multi-pane factory windows, rust streaks
function drawIndustrial(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const concrete = fbmTileable(u, v, 8, 8, 809, 3);
    const stain = monsoonStreak(u, v, 821, 0.58);

    let r = 0.64 + (concrete - 0.5) * 0.14;
    let g = 0.63 + (concrete - 0.5) * 0.13;
    let b = 0.62 + (concrete - 0.5) * 0.12;
    let winMask = 0;
    let litId = 0;
    let rough = 0.90;
    let relief = 0.52;

    r *= 1 - stain * 0.36;
    g *= 1 - stain * 0.35;
    b *= 1 - stain * 0.36;

    // Lower ribbed metal dado panel
    if (v > 0.72) {
      const rib = Math.sin(u * Math.PI * 30) * 0.5 + 0.5;
      r = lerp(0.42, 0.56, rib) * (1 - stain * 0.2);
      g = lerp(0.44, 0.58, rib) * (1 - stain * 0.2);
      b = lerp(0.46, 0.60, rib) * (1 - stain * 0.2);
      rough = 0.58;
      relief = lerp(0.46, 0.72, rib);
    }

    // Steel structural piers at edges & center
    if (u < 0.08 || u > 0.92 || Math.abs(u - 0.5) < 0.05) {
      r = 0.54; g = 0.53; b = 0.52;
      relief = 0.88;
      rough = 0.84;
    } else if (v > 0.16 && v < 0.64) {
      // Wide multi-pane industrial clerestory window
      const gu = (u * 8) % 1;
      const gv = ((v - 0.16) / 0.48 * 3) % 1;
      if (gu < 0.07 || gu > 0.93 || gv < 0.09 || gv > 0.91) {
        r = 0.30; g = 0.31; b = 0.32;
        relief = 0.58; rough = 0.52;
      } else {
        r = 0.14; g = 0.18; b = 0.21;
        winMask = 1.0;
        litId = u < 0.5 ? 0.36 : 0.76;
        rough = 0.24;
        relief = 0.10;
      }
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (0,2) Religious: respectful, clean marble/sandstone arches with simple geometric lattice (jali)
function drawReligious(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const stone = fbmTileable(u, v, 8, 8, 907, 3);
    let r = 0.93 + (stone - 0.5) * 0.06;
    let g = 0.91 + (stone - 0.5) * 0.06;
    let b = 0.86 + (stone - 0.5) * 0.06;
    let winMask = 0;
    let litId = 0;
    let rough = 0.74;
    let relief = 0.54;

    // Clean horizontal cornice & plinth mouldings
    if (v < 0.10 || v > 0.88) {
      r *= 0.96; g *= 0.94; b *= 0.90;
      relief = 0.88;
      if (Math.abs(v - 0.10) < 0.02 || Math.abs(v - 0.88) < 0.02) {
        r *= 0.78; g *= 0.76; b *= 0.72;
        relief = 0.36;
      }
    }

    // Two respectful symmetric arched niches with simple diamond jali screen
    const bayIdx = u < 0.5 ? 0 : 1;
    const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    const bx = Math.abs(bu - 0.5);
    const springY = 0.42;
    const hw = 0.26;
    const inRect = bx < hw && v >= springY && v <= 0.79;
    const inArch = v < springY && v >= 0.20 && bx < hw * Math.pow(Math.max(0, 1 - Math.pow((springY - v) / 0.22, 2)), 0.7);
    const inTrim =
      (bx >= hw && bx < hw + 0.04 && v >= springY && v <= 0.79) ||
      (v < springY && v >= 0.17 && bx >= hw * Math.pow(Math.max(0, 1 - Math.pow((springY - v) / 0.22, 2)), 0.7) &&
        bx < hw * Math.pow(Math.max(0, 1 - Math.pow((springY - v) / 0.22, 2)), 0.7) + 0.04);

    if (inTrim) {
      r = 0.85; g = 0.80; b = 0.72;
      relief = 0.84;
    }

    if (inRect || inArch) {
      // Geometric diamond lattice jali screen
      const jali = Math.abs(((bu * 10 + v * 10) % 1) - 0.5) < 0.16 ||
                   Math.abs(((bu * 10 - v * 10 + 10) % 1) - 0.5) < 0.16;
      if (jali) {
        r = 0.82; g = 0.78; b = 0.70;
        relief = 0.62;
      } else {
        r = 0.24; g = 0.22; b = 0.20;
        winMask = 0.72;
        litId = bayIdx === 0 ? 0.35 : 0.72;
        rough = 0.48;
        relief = 0.18;
      }
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (1,2) Generic: clean plastered bay with sliding windows & horizontal slab bands
function drawGeneric(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const plaster = fbmTileable(u, v, 8, 8, 1009, 3);
    const stain = monsoonStreak(u, v, 1013, 0.30);
    let r = 0.86 + (plaster - 0.5) * 0.09;
    let g = 0.86 + (plaster - 0.5) * 0.09;
    let b = 0.84 + (plaster - 0.5) * 0.09;
    let winMask = 0;
    let litId = 0;
    let rough = 0.84;
    let relief = 0.52;

    r *= 1 - stain * 0.28;
    g *= 1 - stain * 0.26;
    b *= 1 - stain * 0.25;

    if (v < 0.08 || v > 0.92) {
      r *= 0.93; g *= 0.92; b *= 0.90;
      relief = 0.76;
    }

    const bayIdx = u < 0.5 ? 0 : 1;
    const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
    if (bu > 0.22 && bu < 0.78 && v > 0.25 && v < 0.72) {
      const wu = (bu - 0.22) / 0.56;
      const wv = (v - 0.25) / 0.47;
      if (wu < 0.07 || wu > 0.93 || wv < 0.08 || wv > 0.92 || Math.abs(wu - 0.5) < 0.035) {
        r = 0.54; g = 0.55; b = 0.56;
        relief = 0.58; rough = 0.48;
      } else {
        const inner = windowInteriorShade(wu, wv, 0.29 + bayIdx * 0.47);
        r = 0.12 * inner; g = 0.16 * inner; b = 0.21 * inner;
        winMask = 1.0;
        litId = bayIdx === 0 ? 0.30 : 0.75;
        rough = 0.14;
        relief = 0.08;
      }
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (2,2) Ground-floor Shopfront Standard: blank signboard fascia slot, striped awning (neutral for tinting), shutters
function drawShopfrontStandard(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const grain = valueNoiseTileable(u, v, 32, 32, 1103);
    let r = 0.76 + (grain - 0.5) * 0.06;
    let g = 0.75 + (grain - 0.5) * 0.06;
    let b = 0.72 + (grain - 0.5) * 0.06;
    let winMask = 0;
    let litId = 0;
    let rough = 0.86;
    let relief = 0.50;

    // Top lintel / slab overhang
    if (v < 0.08) {
      r = 0.58; g = 0.58; b = 0.57;
      relief = 0.86;
    } else if (v >= 0.08 && v < 0.27) {
      // CLEAN BLANK SIGNBOARD FASCIA SLOT (reserved for Phase B Overture signage!)
      const bayBorder = Math.abs(u - 0.5) < 0.02 || u < 0.025 || u > 0.975 || v < 0.105 || v > 0.245;
      if (bayBorder) {
        r = 0.38; g = 0.40; b = 0.42;
        relief = 0.72;
      } else {
        // Subtle clean matte panel ready for dynamic tint/sign text
        r = 0.92; g = 0.91; b = 0.88;
        relief = 0.78;
        rough = 0.58;
      }
    } else if (v >= 0.27 && v < 0.40) {
      // Scalloped canvas awning strip (high-contrast stripes so shader tinting pops crisply!)
      const stripe = Math.floor(u * 14) % 2 === 0;
      const slopeShade = lerp(1.04, 0.72, (v - 0.27) / 0.13);
      r = (stripe ? 0.98 : 0.48) * slopeShade;
      g = (stripe ? 0.98 : 0.48) * slopeShade;
      b = (stripe ? 0.98 : 0.48) * slopeShade;
      relief = 0.98;
      rough = 0.74;
      // Scallop bottom edge shadow
      const scallop = Math.abs(Math.sin(u * Math.PI * 14)) * 0.025;
      if (v > 0.375 + scallop) {
        r *= 0.42; g *= 0.42; b *= 0.42;
        relief = 0.22;
      }
    } else if (v >= 0.40 && v < 0.92) {
      // Two shop bays: left = rolling corrugated shutter (half-down), right = warm open lit shop window
      const bayIdx = u < 0.5 ? 0 : 1;
      const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
      if (bu < 0.06 || bu > 0.94) {
        // Painted masonry pier
        r = 0.72; g = 0.70; b = 0.66;
        relief = 0.84;
      } else if (bayIdx === 0) {
        // Corrugated steel shutter with horizontal slats & central lock handle
        const slat = Math.sin((v - 0.40) * Math.PI * 42) * 0.5 + 0.5;
        r = lerp(0.36, 0.54, slat);
        g = lerp(0.41, 0.59, slat);
        b = lerp(0.44, 0.62, slat);
        rough = 0.46;
        relief = lerp(0.40, 0.66, slat);
        // Slightly raised shutter bottom showing tiny dark interior gap
        if (v > 0.84) {
          r = 0.14; g = 0.14; b = 0.14;
          relief = 0.12;
        }
      } else {
        // Open glazed shopfront window (glows warmly at night!)
        const frame = bu < 0.10 || bu > 0.90 || v < 0.44;
        if (frame) {
          r = 0.30; g = 0.24; b = 0.20;
          relief = 0.62;
        } else {
          r = 0.24; g = 0.20; b = 0.16;
          winMask = 1.0;
          litId = 0.92; // shops usually lit in evening!
          rough = 0.14;
          relief = 0.10;
        }
      }
    } else {
      // Dark stone kerb/plinth splash zone
      r = 0.38; g = 0.38; b = 0.37;
      relief = 0.70;
      rough = 0.94;
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (3,2) Ground-floor Shopfront Art Deco / Heritage Arcade
function drawShopfrontDeco(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const grain = valueNoiseTileable(u, v, 32, 32, 1201);
    let r = 0.84 + (grain - 0.5) * 0.05;
    let g = 0.80 + (grain - 0.5) * 0.05;
    let b = 0.73 + (grain - 0.5) * 0.05;
    let winMask = 0;
    let litId = 0;
    let rough = 0.78;
    let relief = 0.56;

    if (v < 0.10) {
      r = 0.94; g = 0.91; b = 0.85;
      relief = 0.92;
    } else if (v >= 0.10 && v < 0.26) {
      // Clean Deco fascia signboard panel
      const trim = v < 0.125 || v > 0.235 || u < 0.025 || u > 0.975 || Math.abs(u - 0.5) < 0.02;
      r = trim ? 0.54 : 0.94;
      g = trim ? 0.50 : 0.92;
      b = trim ? 0.44 : 0.86;
      relief = trim ? 0.76 : 0.84;
    } else if (v >= 0.26 && v < 0.34) {
      // Streamlined cantilevered concrete awning canopy
      r = 0.90; g = 0.88; b = 0.83;
      relief = 0.99;
      if (v > 0.31) {
        r *= 0.55; g *= 0.55; b *= 0.57;
        relief = 0.22;
      }
    } else if (v >= 0.34 && v < 0.90) {
      const bayIdx = u < 0.5 ? 0 : 1;
      const bu = u < 0.5 ? u * 2 : (u - 0.5) * 2;
      const dx = Math.abs(bu - 0.5);
      const inArcade = dx < 0.36 && (v > 0.52 || Math.hypot(dx, (v - 0.52) * 1.6) < 0.36);
      if (inArcade) {
        const mull = dx < 0.02 || Math.abs(v - 0.54) < 0.015;
        if (mull) {
          r = 0.34; g = 0.26; b = 0.19;
          relief = 0.62;
        } else {
          r = 0.20; g = 0.18; b = 0.15;
          winMask = 1.0;
          litId = bayIdx === 0 ? 0.88 : 0.94;
          rough = 0.14;
          relief = 0.10;
        }
      } else {
        // Granite/basalt pier with fluted ribs
        const rib = Math.sin(u * Math.PI * 24) * 0.05;
        r = 0.66 + rib; g = 0.63 + rib; b = 0.58 + rib;
        relief = 0.86;
      }
    } else {
      // Polished dark granite plinth
      r = 0.28; g = 0.29; b = 0.30;
      rough = 0.42;
      relief = 0.78;
    }

    return [r, g, b, winMask, litId, rough, relief];
  });
}

// (0,3) Art Deco Parapet & Streamlined Fin Strip
function drawDecoParapet(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const plaster = fbmTileable(u, v, 8, 8, 1301, 2);
    let r = 0.92 + (plaster - 0.5) * 0.06;
    let g = 0.90 + (plaster - 0.5) * 0.06;
    let b = 0.85 + (plaster - 0.5) * 0.06;
    let relief = 0.62;

    // Stepped speed-line crown ribs
    const band = Math.floor(v * 8);
    if (band === 0 || band === 2 || band === 6) {
      r *= 1.04; g *= 1.02; b *= 0.98;
      relief = 0.92;
    } else if (band === 1 || band === 3) {
      r *= 0.78; g *= 0.76; b *= 0.74;
      relief = 0.30;
    }
    // Nautical porthole motif centered in cell
    const pd = Math.hypot((u - 0.5) * 2.0, (v - 0.58) * 2.0);
    if (pd < 0.36 && pd > 0.26) {
      r = 0.96; g = 0.94; b = 0.90;
      relief = 0.96;
    } else if (pd <= 0.26) {
      return [0.12, 0.19, 0.24, 1.0, 0.55, 0.12, 0.08];
    }
    return [r, g, b, 0.0, 0.0, 0.72, relief];
  });
}

// (1,3) Flat Terrace Concrete Roof Texture (slabs, waterproofing tar, monsoon ponding)
function drawFlatRoof(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const coarse = fbmTileable(u, v, 6, 6, 1409, 3);
    const fine = valueNoiseTileable(u, v, 40, 40, 1423);
    const joint = ((u * 4) % 1) < 0.03 || ((v * 4) % 1) < 0.03;
    const patch = smoothstep(0.58, 0.74, fbmTileable(u, v, 4, 4, 1433, 2));
    const moss = smoothstep(0.64, 0.85, fbmTileable(u, v, 5, 5, 1447, 2));

    let r = lerp(0.52, 0.64, coarse) + (fine - 0.5) * 0.07;
    let g = lerp(0.51, 0.63, coarse) + (fine - 0.5) * 0.07;
    let b = lerp(0.50, 0.62, coarse) + (fine - 0.5) * 0.06;
    let rough = 0.90;
    let relief = 0.50;

    // Tar waterproofing patch
    r = lerp(r, 0.26, patch * 0.55);
    g = lerp(g, 0.26, patch * 0.55);
    b = lerp(b, 0.27, patch * 0.55);
    rough = lerp(rough, 0.62, patch * 0.55);

    // Subtle monsoon algae/moss dark green-grey tint
    r = lerp(r, 0.34, moss * 0.35);
    g = lerp(g, 0.38, moss * 0.35);
    b = lerp(b, 0.31, moss * 0.35);

    if (joint) {
      r *= 0.72; g *= 0.72; b *= 0.72;
      relief = 0.26;
    }
    return [r, g, b, 0.0, 0.0, rough, relief];
  });
}

// (2,3) Pitched / Corrugated Roof Strip (top half: Mangalore clay tiles, bottom half: corrugated sheet)
function drawPitchedCorrug(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const noise = fbmTileable(u, v, 10, 10, 1511, 2);
    if (v < 0.5) {
      // Terracotta Mangalore curved clay tiles
      const tileU = (u * 12) % 1;
      const tileV = (v * 14) % 1;
      const wave = Math.sin(tileU * Math.PI);
      const overlap = tileV < 0.16 ? 0.68 : 1.0;
      const r = clamp((0.62 + wave * 0.18 + (noise - 0.5) * 0.12) * overlap);
      const g = clamp((0.28 + wave * 0.09 + (noise - 0.5) * 0.07) * overlap);
      const b = clamp((0.18 + wave * 0.05 + (noise - 0.5) * 0.05) * overlap);
      return [r, g, b, 0.0, 0.0, 0.86, lerp(0.32, 0.85, wave)];
    }
    // Galvanized corrugated sheet metal with subtle rust streaks
    const rib = Math.sin(u * Math.PI * 28) * 0.5 + 0.5;
    const rust = smoothstep(0.56, 0.82, fbmTileable(u, v, 6, 6, 1523, 3));
    const seam = Math.abs(v - 0.75) < 0.018 ? 0.68 : 1.0;
    const r = clamp(lerp(lerp(0.42, 0.66, rib), 0.52, rust * 0.65) * seam);
    const g = clamp(lerp(lerp(0.45, 0.69, rib), 0.30, rust * 0.65) * seam);
    const b = clamp(lerp(lerp(0.49, 0.73, rib), 0.21, rust * 0.65) * seam);
    return [r, g, b, 0.0, 0.0, lerp(0.48, 0.86, rust), lerp(0.35, 0.82, rib)];
  });
}

// (3,3) Monsoon Clutter & Weathering Strip (vertical drip streaks, grime gradient, rust & algae)
function drawClutterStains(bufs, col, row) {
  drawCell(bufs, col, row, (u, v) => {
    const s = monsoonStreak(u, v, 1601, 1.0);
    const fine = fbmTileable(u, v, 16, 8, 1607, 3);
    const intensity = clamp(s * 0.78 + fine * 0.22 * (1 - v * 0.5), 0, 1);
    const r = lerp(1.0, 0.24, intensity);
    const g = lerp(1.0, 0.27, intensity);
    const b = lerp(1.0, 0.22, intensity);
    return [r, g, b, 0.0, 0.0, lerp(0.75, 0.96, intensity), lerp(0.50, 0.38, intensity)];
  });
}

// ---------------------------------------------------------------------------
// Build & write deterministic PNGs
// ---------------------------------------------------------------------------

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function generate() {
  const bufs = makeAtlasBuffers();

  // Row 0 (top of PNG): Hero / Historic
  drawArtDeco(bufs, 0, 0);
  drawVictorianGothic(bufs, 1, 0);
  drawHeritageLandmark(bufs, 2, 0);
  drawHighriseGlass(bufs, 3, 0);

  // Row 1: Residential / Urban
  drawChawl(bufs, 0, 1);
  drawMidriseConcrete(bufs, 1, 1);
  drawInformal(bufs, 2, 1);
  drawIndustrial(bufs, 3, 1);

  // Row 2: Religious, Generic & Shopfronts
  drawReligious(bufs, 0, 2);
  drawGeneric(bufs, 1, 2);
  drawShopfrontStandard(bufs, 2, 2);
  drawShopfrontDeco(bufs, 3, 2);

  // Row 3: Parapet, Roofs & Clutter/Weathering
  drawDecoParapet(bufs, 0, 3);
  drawFlatRoof(bufs, 1, 3);
  drawPitchedCorrug(bufs, 2, 3);
  drawClutterStains(bufs, 3, 3);

  // Quick sanity PRNG check unused? Keep deterministic seed signature recorded in stdout.
  const rngCheck = Math.floor(mulberry32(0xba3ba17a)() * 1e6);

  const albedoPng = encodePngRgba(ATLAS_SIZE, ATLAS_SIZE, bufs.albedo);
  const maskPng = encodePngRgba(ATLAS_SIZE, ATLAS_SIZE, bufs.mask);

  return {
    albedoPng,
    maskPng,
    albedoHash: sha256(albedoPng),
    maskHash: sha256(maskPng),
    rngCheck,
  };
}

const checkOnly = process.argv.includes('--check');
const res = generate();

if (checkOnly) {
  const existingAlbedo = fs.existsSync(ALBEDO_PATH) ? sha256(fs.readFileSync(ALBEDO_PATH)) : null;
  const existingMask = fs.existsSync(MASK_PATH) ? sha256(fs.readFileSync(MASK_PATH)) : null;
  if (existingAlbedo !== res.albedoHash || existingMask !== res.maskHash) {
    console.error('Facade atlas hash mismatch!');
    console.error(`  albedo: disk=${existingAlbedo} gen=${res.albedoHash}`);
    console.error(`  mask:   disk=${existingMask} gen=${res.maskHash}`);
    process.exit(1);
  }
  console.log(`Facade atlases match (--check OK): albedo=${res.albedoHash.slice(0, 12)} mask=${res.maskHash.slice(0, 12)}`);
} else {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(ALBEDO_PATH, res.albedoPng);
  fs.writeFileSync(MASK_PATH, res.maskPng);
  console.log(
    `Generated facade atlases (${ATLAS_SIZE}x${ATLAS_SIZE}, seed=${res.rngCheck}):\n` +
      `  ${path.relative(REPO_ROOT, ALBEDO_PATH)} (${res.albedoPng.length} bytes, sha256=${res.albedoHash})\n` +
      `  ${path.relative(REPO_ROOT, MASK_PATH)} (${res.maskPng.length} bytes, sha256=${res.maskHash})`,
  );
}
