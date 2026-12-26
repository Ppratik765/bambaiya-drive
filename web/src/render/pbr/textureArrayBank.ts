import * as THREE from 'three';
import {
  FACADE_LAYER_NAMES,
  SURFACE_LAYER_NAMES,
  type PbrLayerMaps,
  type PbrTextureManifest,
  type TextureArrayBank,
} from './pbrTypes.ts';

export interface CreateTextureArrayBankOptions {
  /** Logical identifier for debugging/logging. */
  readonly id?: string;
  /** Per-layer square texture resolution (default 256; supports 128..1024). */
  readonly size?: number;
  /** Clamped anisotropic filtering [1, 4] (default 4). */
  readonly maxAnisotropy?: number;
  /** Override layer names (defaults to SURFACE_LAYER_NAMES). */
  readonly layerNames?: readonly string[];
  /** Allocate optional packed facade mask array (R=win, G=room, B=rough, A=relief). */
  readonly includeMaskArray?: boolean;
  /** Custom deterministic layer synthesizer override. */
  readonly synthesizeLayer?: (name: string, index: number, size: number) => PbrLayerMaps;
}

/**
 * Estimate RGBA8 GPU texture bytes for a 2D texture array including mip chain (4/3 factor).
 */
export function estimateArrayTextureGpuBytes(
  width: number,
  height: number,
  depth: number,
  withMipmaps = true,
): number {
  const base = Math.max(0, width) * Math.max(0, height) * Math.max(0, depth) * 4;
  return withMipmaps ? Math.ceil((base * 4) / 3) : base;
}

/** Fast deterministic integer hash returning [0, 1). */
function hash2i(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  h = h ^ (h >> 16);
  return (h >>> 0) / 4294967296;
}

/** Seamless tileable value noise over period `period`. */
function tileableNoise(u: number, v: number, period: number, seed: number): number {
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const wx0 = ((x0 % period) + period) % period;
  const wy0 = ((y0 % period) + period) % period;
  const wx1 = (wx0 + 1) % period;
  const wy1 = (wy0 + 1) % period;

  const n00 = hash2i(wx0, wy0, seed);
  const n10 = hash2i(wx1, wy0, seed);
  const n01 = hash2i(wx0, wy1, seed);
  const n11 = hash2i(wx1, wy1, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** Tileable multi-octave fBm returning [0, 1]. */
function tileableFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i += 1) {
    sum += tileableNoise(u, v, p, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return norm > 0 ? sum / norm : 0.5;
}

function clampByte(x: number): number {
  if (x <= 0) return 0;
  if (x >= 255) return 255;
  return x | 0;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Derive a tileable tangent-space normal map from a heightfield using a 3x3 Sobel kernel.
 */
function buildSobelNormalsFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  out: Uint8Array,
): void {
  const mask = size - 1;
  const isPow2 = (size & mask) === 0;
  const wrap = isPow2
    ? (c: number): number => c & mask
    : (c: number): number => ((c % size) + size) % size;

  for (let y = 0; y < size; y += 1) {
    const ym = wrap(y - 1) * size;
    const y0 = y * size;
    const yp = wrap(y + 1) * size;
    for (let x = 0; x < size; x += 1) {
      const xm = wrap(x - 1);
      const xp = wrap(x + 1);
      const tl = height[ym + xm] ?? 0.5;
      const t = height[ym + x] ?? 0.5;
      const tr = height[ym + xp] ?? 0.5;
      const l = height[y0 + xm] ?? 0.5;
      const r = height[y0 + xp] ?? 0.5;
      const bl = height[yp + xm] ?? 0.5;
      const b = height[yp + x] ?? 0.5;
      const br = height[yp + xp] ?? 0.5;

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y0 + x) * 4;
      out[idx + 0] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
}

/**
 * Deterministic procedural PBR surface layer synthesizer (ground, roads, kerbs, ballast).
 * Zero network calls, crisp Sobel normals, micro-roughness, and realistic Mumbai hues.
 */
export function synthesizeSurfaceLayer(name: string, index: number, size: number): PbrLayerMaps {
  const count = size * size;
  const albedo = new Uint8Array(count * 4);
  const ormh = new Uint8Array(count * 4);
  const normal = new Uint8Array(count * 4);
  const height = new Float32Array(count);
  const invSize = 1 / size;
  const seed = 101 + index * 97;

  let normalStrength = 2.4;

  for (let y = 0; y < size; y += 1) {
    const v = y * invSize;
    const rowOff = y * size;
    for (let x = 0; x < size; x += 1) {
      const u = x * invSize;
      const p = rowOff + x;
      const idx = p * 4;

      const nCoarse = tileableFbm(u, v, 4, 3, seed);
      const nMed = tileableFbm(u, v, 8, 3, seed + 17);
      const nFine = hash2i(x, y, seed + 53);

      let r: number;
      let g: number;
      let b: number;
      let ao = 0.9;
      let rough = 0.88;
      const metal = 0.02;
      let h: number;

      switch (name) {
        case 'built_up': {
          // Weathered urban concrete / courtyard slabs with subtle grit & expansion seams
          const seamX = Math.min(Math.abs((u * 4) % 1), 1 - Math.abs((u * 4) % 1));
          const seamY = Math.min(Math.abs((v * 4) % 1), 1 - Math.abs((v * 4) % 1));
          const seam = seamX < 0.022 || seamY < 0.022 ? 1 : 0;
          const stain = nCoarse * 0.65 + nMed * 0.35;
          r = lerp(92, 132, stain) + (nFine - 0.5) * 14 - seam * 26;
          g = lerp(89, 126, stain) + (nFine - 0.5) * 13 - seam * 25;
          b = lerp(84, 118, stain) + (nFine - 0.5) * 12 - seam * 22;
          ao = seam ? 0.58 : lerp(0.76, 0.98, stain);
          rough = lerp(0.84, 0.96, 1 - nMed) + seam * 0.04;
          h = stain * 0.55 + nFine * 0.15 - seam * 0.35;
          normalStrength = 2.6;
          break;
        }
        case 'park_grass':
        case 'maidan_turf': {
          // Lush grass blades with warm sun-baked patches (wider mowing variation for maidan)
          const isMaidan = name === 'maidan_turf';
          const mowStripe = isMaidan ? 0.5 + 0.5 * Math.sin(u * Math.PI * 8) : 0.5;
          const blade = tileableNoise(u, v, 32, seed + 7);
          const patch = nCoarse * 0.6 + nMed * 0.4;
          const dry = patch > 0.72 ? (patch - 0.72) * 2.2 : 0;
          r = lerp(isMaidan ? 54 : 42, isMaidan ? 98 : 82, patch) + mowStripe * 10 + dry * 28;
          g =
            lerp(isMaidan ? 98 : 84, isMaidan ? 152 : 138, patch) +
            mowStripe * 16 +
            (blade - 0.5) * 18;
          b = lerp(isMaidan ? 36 : 32, isMaidan ? 56 : 50, patch) + (nFine - 0.5) * 10;
          ao = lerp(0.62, 0.98, blade * 0.6 + nMed * 0.4);
          rough = lerp(0.82, 0.95, 1 - blade * 0.35);
          h = blade * 0.5 + nFine * 0.35 + nCoarse * 0.15;
          normalStrength = 3.2;
          break;
        }
        case 'beach_sand': {
          // Warm coastal sand with wind-blown ripples
          const ripple = 0.5 + 0.5 * Math.sin((u * 10 + v * 2 + nCoarse * 0.9) * Math.PI * 2);
          const grain = nFine * 0.55 + nMed * 0.45;
          r = lerp(156, 198, ripple * 0.55 + grain * 0.45);
          g = lerp(132, 170, ripple * 0.55 + grain * 0.45);
          b = lerp(92, 124, ripple * 0.55 + grain * 0.45);
          ao = lerp(0.78, 1.0, ripple);
          rough = lerp(0.86, 0.97, nFine);
          h = ripple * 0.65 + grain * 0.35;
          normalStrength = 2.8;
          break;
        }
        case 'wet_sand': {
          // Dark damp tidal sand with glossy micro-film
          const ripple = 0.5 + 0.5 * Math.sin((u * 8 - v * 1.5 + nCoarse * 0.6) * Math.PI * 2);
          r = lerp(56, 84, ripple * 0.5 + nMed * 0.5);
          g = lerp(46, 68, ripple * 0.5 + nMed * 0.5);
          b = lerp(34, 52, ripple * 0.5 + nMed * 0.5);
          ao = lerp(0.72, 0.96, ripple);
          rough = lerp(0.16, 0.38, ripple * 0.6 + nFine * 0.4);
          h = ripple * 0.5 + nMed * 0.25 + nFine * 0.25;
          normalStrength = 1.6;
          break;
        }
        case 'plaza_paved':
        case 'sidewalk_paver': {
          // Interlocking stone/concrete pavers with crisp recessed mortar joints
          const cellsX = name === 'plaza_paved' ? 6 : 8;
          const cellsY = name === 'plaza_paved' ? 6 : 12;
          const rowIdx = Math.floor(v * cellsY);
          const stagger = (rowIdx & 1) * 0.5;
          const fx = (u * cellsX + stagger) % 1;
          const fy = (v * cellsY) % 1;
          const edge = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy));
          const mortar = edge < 0.065 ? 1 - edge / 0.065 : 0;
          const tileHash = hash2i(Math.floor(u * cellsX + stagger) % cellsX, rowIdx, seed + 13);
          const tone = 0.82 + tileHash * 0.28 + (nMed - 0.5) * 0.14;
          const baseR = name === 'plaza_paved' ? 142 : 138;
          const baseG = name === 'plaza_paved' ? 131 : 133;
          const baseB = name === 'plaza_paved' ? 114 : 124;
          r = lerp(baseR * tone, 64, mortar) + (nFine - 0.5) * 10;
          g = lerp(baseG * tone, 62, mortar) + (nFine - 0.5) * 10;
          b = lerp(baseB * tone, 58, mortar) + (nFine - 0.5) * 9;
          ao = lerp(lerp(0.84, 0.99, tileHash), 0.42, mortar);
          rough = lerp(0.76, 0.9, 1 - tileHash * 0.4) + mortar * 0.08;
          h = (1 - mortar) * (0.72 + tileHash * 0.16 + nFine * 0.12);
          normalStrength = 4.0;
          break;
        }
        case 'rail_ballast': {
          // Crushed grey-brown granite ballast stones
          const stone = tileableNoise(u, v, 24, seed + 3);
          const stone2 = tileableNoise(u, v, 40, seed + 19);
          const sharp = Math.max(stone, stone2 * 0.9);
          r = lerp(48, 108, sharp) + (nFine - 0.5) * 18;
          g = lerp(44, 98, sharp) + (nFine - 0.5) * 16;
          b = lerp(42, 92, sharp) + (nFine - 0.5) * 15;
          ao = lerp(0.45, 0.96, sharp);
          rough = lerp(0.88, 0.98, 1 - stone2 * 0.3);
          h = sharp * 0.8 + nFine * 0.2;
          normalStrength = 4.8;
          break;
        }
        case 'industrial_dirt': {
          // Mumbai packed laterite ochre-brown dirt with pebbles
          const pebble = nFine > 0.86 ? 0.25 : 0;
          const mixT = nCoarse * 0.55 + nMed * 0.45;
          r = lerp(88, 134, mixT) + pebble * 26;
          g = lerp(60, 92, mixT) + pebble * 20;
          b = lerp(42, 66, mixT) + pebble * 14;
          ao = lerp(0.65, 0.96, mixT);
          rough = lerp(0.88, 0.98, 1 - nMed * 0.3);
          h = mixT * 0.65 + nFine * 0.15 + pebble;
          normalStrength = 3.2;
          break;
        }
        case 'asphalt': {
          // Crisp dark asphalt aggregate with mineral speckles
          const speck = hash2i(x, y, seed + 91);
          const quartz = speck > 0.91 ? 38 : speck > 0.78 ? 14 : 0;
          const base = lerp(38, 62, nCoarse * 0.5 + nMed * 0.5) + quartz;
          r = base;
          g = base + 2;
          b = base + 6;
          ao = lerp(0.72, 0.98, nMed * 0.6 + speck * 0.4);
          rough = lerp(0.68, 0.88, 1 - (quartz > 0 ? 0.4 : nMed * 0.25));
          h = nMed * 0.4 + speck * 0.45 + (quartz > 0 ? 0.15 : 0);
          normalStrength = 3.6;
          break;
        }
        case 'concrete_road': {
          // Expansion-jointed brushed concrete road panels
          const jX = Math.min(u, 1 - u);
          const jY = Math.min((v * 2) % 1, 1 - ((v * 2) % 1));
          const joint = jX < 0.014 || jY < 0.014 ? 1 : 0;
          const brush = tileableNoise(u, v, 32, seed + 29) * 0.2;
          const tone = lerp(104, 136, nCoarse * 0.6 + nMed * 0.4 + brush * 0.5) - joint * 42;
          r = tone + (nFine - 0.5) * 10;
          g = tone + 2 + (nFine - 0.5) * 10;
          b = tone + 5 + (nFine - 0.5) * 9;
          ao = joint ? 0.45 : lerp(0.8, 0.98, nMed);
          rough = lerp(0.78, 0.92, 1 - nMed * 0.3);
          h = (1 - joint) * (0.65 + nMed * 0.2 + brush + nFine * 0.1);
          normalStrength = 2.8;
          break;
        }
        case 'kerb_stone': {
          // Dressed concrete kerb blocks with chipped top edge
          const blk = Math.min((u * 4) % 1, 1 - ((u * 4) % 1));
          const seam = blk < 0.03 ? 1 : 0;
          const tone = lerp(128, 166, nCoarse * 0.5 + nMed * 0.5) - seam * 48;
          r = tone;
          g = tone - 2;
          b = tone - 6;
          ao = seam ? 0.44 : lerp(0.78, 0.98, nMed);
          rough = lerp(0.8, 0.94, 1 - nMed * 0.3);
          h = (1 - seam) * (0.7 + nFine * 0.2 + nMed * 0.1);
          normalStrength = 3.4;
          break;
        }
        default: {
          const val = lerp(110, 145, nCoarse);
          r = val;
          g = val;
          b = val;
          h = nCoarse;
          break;
        }
      }

      albedo[idx + 0] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      ormh[idx + 0] = clampByte(ao * 255);
      ormh[idx + 1] = clampByte(Math.max(0.04, Math.min(1, rough)) * 255);
      ormh[idx + 2] = clampByte(Math.max(0, Math.min(1, metal)) * 255);
      ormh[idx + 3] = clampByte(Math.max(0, Math.min(1, h)) * 255);
    }
  }

  buildSobelNormalsFromHeight(height, size, normalStrength, normal);
  return { albedo, normal, ormh, width: size, height: size };
}

/**
 * Deterministic procedural PBR building facade/shopfront/roof layer synthesizer.
 * Neutral light walls allow per-building seeded tinting in `pbrBuildingMaterial.ts`.
 * `mask`: R = window/glass mask, G = room bay ID, B = roughness hint, A = relief height.
 */
export function synthesizeFacadeLayer(name: string, index: number, size: number): PbrLayerMaps {
  const count = size * size;
  const albedo = new Uint8Array(count * 4);
  const ormh = new Uint8Array(count * 4);
  const normal = new Uint8Array(count * 4);
  const mask = new Uint8Array(count * 4);
  const height = new Float32Array(count);
  const invSize = 1 / size;
  const seed = 503 + index * 131;

  const isGlass = name === 'highrise_glass';
  const isBrick = name === 'chawl' || name === 'informal';
  const isStone =
    name === 'victorian_gothic' || name === 'heritage_landmark' || name === 'religious';
  const isShop = name === 'shopfront_std' || name === 'shopfront_deco';
  const isFlatRoof = name === 'flat_roof';
  const isTileRoof = name === 'mangalore_tile';
  const isCorrRoof = name === 'corrugated_roof';
  const isParapet = name === 'deco_parapet';

  const normalStrength = isTileRoof || isCorrRoof ? 4.4 : 3.2;

  for (let y = 0; y < size; y += 1) {
    const v = y * invSize; // 0 = bottom of floor, 1 = top of floor
    const rowOff = y * size;
    for (let x = 0; x < size; x += 1) {
      const u = x * invSize;
      const p = rowOff + x;
      const idx = p * 4;

      const nCoarse = tileableFbm(u, v, 4, 3, seed);
      const nFine = hash2i(x, y, seed + 37);

      let r: number;
      let g: number;
      let b: number;
      let ao = 0.92;
      let rough = 0.84;
      let metal = 0.04;
      let h: number;
      let winMask = 0;
      let roomId = 0;

      if (isFlatRoof) {
        const stain = nCoarse * 0.7 + nFine * 0.3;
        const seam = (u * 4) % 1 < 0.025 || (v * 4) % 1 < 0.025 ? 1 : 0;
        r = lerp(120, 162, stain) - seam * 24;
        g = lerp(118, 158, stain) - seam * 22;
        b = lerp(114, 152, stain) - seam * 20;
        ao = seam ? 0.55 : lerp(0.74, 0.98, stain);
        rough = lerp(0.84, 0.96, 1 - nCoarse);
        h = stain * 0.6 - seam * 0.25;
      } else if (isTileRoof) {
        const courseY = (v * 10) % 1;
        const colX = (u * 12) % 1;
        const wave = 0.5 + 0.5 * Math.sin(colX * Math.PI * 2);
        const lip = courseY < 0.14 ? 1 : 0;
        const tileSeed = hash2i(Math.floor(u * 12), Math.floor(v * 10), seed + 9);
        r = lerp(148, 198, wave * 0.6 + tileSeed * 0.4) - lip * 38;
        g = lerp(70, 102, wave * 0.5 + tileSeed * 0.5) - lip * 22;
        b = lerp(46, 68, wave * 0.5 + tileSeed * 0.5) - lip * 16;
        ao = lip ? 0.48 : lerp(0.72, 1.0, wave);
        rough = lerp(0.76, 0.9, 1 - wave * 0.3);
        h = wave * 0.55 + courseY * 0.45 - lip * 0.3;
      } else if (isCorrRoof) {
        const rib = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 18);
        const rust = nCoarse > 0.62 ? (nCoarse - 0.62) * 2.1 : 0;
        r = lerp(lerp(116, 158, rib), 132, rust);
        g = lerp(lerp(122, 166, rib), 78, rust);
        b = lerp(lerp(128, 172, rib), 54, rust);
        ao = lerp(0.68, 1.0, rib);
        rough = lerp(0.38, 0.82, rust * 0.85 + 0.15);
        metal = lerp(0.68, 0.18, rust);
        h = rib * 0.85 + nFine * 0.1;
      } else if (isParapet) {
        // Art Deco stepped horizontal speed-lines & cream cornice band
        const band = (v > 0.72 && v < 0.82) || (v > 0.44 && v < 0.5) || v < 0.1;
        const base = lerp(206, 232, nCoarse * 0.5 + nFine * 0.25) + (band ? 18 : 0);
        r = base;
        g = base - 4;
        b = base - 12;
        ao = v > 0.68 && v < 0.72 ? 0.62 : 0.92;
        rough = 0.82;
        h = band ? 0.92 : 0.58 + nCoarse * 0.12;
      } else if (isShop) {
        // Ground-floor shutters + transom + subtle fascia band (zero logos/text)
        const bayCount = 2;
        const bayU = (u * bayCount) % 1;
        const bayIdx = Math.floor(u * bayCount);
        const inShutter = bayU > 0.08 && bayU < 0.92 && v < 0.58;
        const inAwning = v >= 0.6 && v <= 0.74 && bayU > 0.04 && bayU < 0.96;
        const inHeader = v > 0.76 && v < 0.92;
        if (inShutter) {
          const slat = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 26);
          const openShop = name === 'shopfront_deco' && bayIdx === 1;
          if (openShop) {
            r = 42;
            g = 52;
            b = 64;
            winMask = 1;
            roomId = (bayIdx + 1) * 110;
            rough = 0.12;
            metal = 0.25;
            h = 0.18;
            ao = 0.62;
          } else {
            r = lerp(82, 128, slat) + (nFine - 0.5) * 10;
            g = lerp(90, 134, slat) + (nFine - 0.5) * 10;
            b = lerp(96, 140, slat) + (nFine - 0.5) * 10;
            rough = 0.52;
            metal = 0.58;
            h = 0.34 + slat * 0.18;
            ao = lerp(0.68, 0.92, slat);
          }
        } else if (inAwning) {
          const stripe = (bayU * 10) % 1 < 0.5 ? 1 : 0.78;
          r = 218 * stripe;
          g = 214 * stripe;
          b = 208 * stripe;
          rough = 0.88;
          h = 0.88 - (v - 0.6) * 0.5;
          ao = 0.86;
        } else if (inHeader) {
          r = lerp(196, 224, nCoarse);
          g = lerp(190, 218, nCoarse);
          b = lerp(180, 206, nCoarse);
          rough = 0.82;
          h = 0.78;
        } else {
          const wall = lerp(176, 212, nCoarse * 0.6 + nFine * 0.2);
          r = wall;
          g = wall - 4;
          b = wall - 10;
          rough = 0.88;
          h = 0.72;
        }
      } else if (isGlass) {
        // High-rise curtain wall: 4 panes wide with crisp dark aluminum mullions & spandrel
        const paneU = (u * 4) % 1;
        const paneIdx = Math.floor(u * 4);
        const mullionX = paneU < 0.06 || paneU > 0.94;
        const spandrelY = v < 0.18 || v > 0.92;
        if (mullionX || spandrelY) {
          r = mullionX ? 62 : 76;
          g = mullionX ? 68 : 84;
          b = mullionX ? 74 : 96;
          rough = spandrelY ? 0.36 : 0.42;
          metal = 0.72;
          h = mullionX ? 0.84 : 0.74;
          ao = 0.86;
        } else {
          const tint = hash2i(paneIdx, 0, seed + 19);
          r = lerp(108, 148, tint);
          g = lerp(138, 178, tint);
          b = lerp(156, 198, tint);
          rough = 0.08;
          metal = 0.38;
          winMask = 1;
          roomId = 40 + paneIdx * 55;
          h = 0.32;
          ao = 0.96;
        }
      } else {
        // Standard architectural walls (2 window bays per tile)
        const bayU = (u * 2) % 1;
        const bayIdx = Math.floor(u * 2);
        const winLeft = name === 'industrial' ? 0.16 : 0.24;
        const winRight = 1 - winLeft;
        const winBot = name === 'art_deco' ? 0.22 : 0.26;
        const winTop = name === 'victorian_gothic' || name === 'heritage_landmark' ? 0.8 : 0.74;
        const inWin = bayU > winLeft && bayU < winRight && v > winBot && v < winTop;
        const inFrame =
          !inWin &&
          bayU > winLeft - 0.045 &&
          bayU < winRight + 0.045 &&
          v > winBot - 0.045 &&
          v < winTop + 0.045;
        const isLedge = v < 0.08 || (name === 'art_deco' && v > 0.78 && v < 0.86);

        // Base material pattern (brick courses, ashlar stone blocks, or Art Deco plaster)
        let wallTone = lerp(198, 228, nCoarse * 0.65 + nFine * 0.25);
        if (isBrick) {
          const rowI = Math.floor(v * 18);
          const stagger = (rowI & 1) * 0.5;
          const bx = (u * 10 + stagger) % 1;
          const by = (v * 18) % 1;
          const mortar = bx < 0.06 || by < 0.1 ? 1 : 0;
          const bNoise = hash2i(Math.floor(u * 10 + stagger), rowI, seed + 23);
          wallTone = mortar ? 142 : lerp(172, 224, bNoise * 0.7 + nCoarse * 0.3);
          h = mortar ? 0.5 : 0.68 + bNoise * 0.06;
          ao = mortar ? 0.66 : 0.92;
        } else if (isStone) {
          const rowI = Math.floor(v * 8);
          const stagger = (rowI & 1) * 0.5;
          const sx = (u * 6 + stagger) % 1;
          const sy = (v * 8) % 1;
          const mortar = sx < 0.035 || sy < 0.05 ? 1 : 0;
          const sNoise = hash2i(Math.floor(u * 6 + stagger), rowI, seed + 41);
          wallTone = mortar ? 140 : lerp(188, 226, sNoise * 0.6 + nCoarse * 0.4);
          h = mortar ? 0.52 : 0.72 + sNoise * 0.08;
          ao = mortar ? 0.68 : 0.95;
        } else {
          h = 0.66 + nCoarse * 0.08 + nFine * 0.04;
          ao = lerp(0.84, 0.98, nCoarse);
        }

        if (isLedge) {
          r = wallTone * 1.04;
          g = wallTone * 1.02;
          b = wallTone * 0.98;
          h = 0.92;
          ao = 0.96;
        } else if (inWin) {
          const mullionV = Math.abs(bayU - 0.5) < 0.025;
          const mullionH = Math.abs(v - (winBot + winTop) * 0.5) < 0.025;
          if (mullionV || mullionH) {
            r = 76;
            g = 68;
            b = 62;
            rough = 0.62;
            h = 0.46;
            ao = 0.78;
          } else {
            r = 38;
            g = 52;
            b = 68;
            rough = 0.1;
            metal = 0.28;
            winMask = 1;
            roomId = 60 + bayIdx * 130;
            h = 0.2;
            ao = 0.62;
          }
        } else if (inFrame) {
          r = wallTone * 0.86;
          g = wallTone * 0.84;
          b = wallTone * 0.8;
          rough = 0.86;
          h = 0.84;
          ao = 0.8;
        } else {
          r = wallTone;
          g = wallTone - (isBrick ? 12 : 4);
          b = wallTone - (isBrick ? 22 : 10);
          rough = isStone ? 0.86 : isBrick ? 0.92 : 0.82;
        }
      }

      albedo[idx + 0] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      ormh[idx + 0] = clampByte(ao * 255);
      ormh[idx + 1] = clampByte(Math.max(0.04, Math.min(1, rough)) * 255);
      ormh[idx + 2] = clampByte(Math.max(0, Math.min(1, metal)) * 255);
      ormh[idx + 3] = clampByte(Math.max(0, Math.min(1, h)) * 255);

      mask[idx + 0] = winMask > 0.5 ? 255 : 0;
      mask[idx + 1] = clampByte(roomId);
      mask[idx + 2] = clampByte(Math.max(0.04, Math.min(1, rough)) * 255);
      mask[idx + 3] = clampByte(Math.max(0, Math.min(1, h)) * 255);
    }
  }

  buildSobelNormalsFromHeight(height, size, normalStrength, normal);
  return { albedo, normal, ormh, mask, width: size, height: size };
}

function configureArrayTexture(
  tex: THREE.DataArrayTexture,
  isSrgb: boolean,
  maxAnisotropy: number,
): THREE.DataArrayTexture {
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.max(1, Math.min(4, Math.floor(maxAnisotropy)));
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Create a WebGL2 `DataArrayTexture` bank populated with crisp deterministic starter PBR layers.
 * Supports zero-shader-change layer replacement for Phase B CC0 photographic textures.
 */
export function createTextureArrayBank(
  options: CreateTextureArrayBankOptions = {},
): TextureArrayBank {
  const id = options.id ?? 'surface';
  const layerNames = options.layerNames ?? SURFACE_LAYER_NAMES;
  const layerCount = layerNames.length;
  const size = Math.max(16, Math.min(2048, Math.floor(options.size ?? 256)));
  const maxAniso = Math.max(1, Math.min(4, Math.floor(options.maxAnisotropy ?? 4)));
  const includeMask = options.includeMaskArray === true;
  const synth = options.synthesizeLayer ?? synthesizeSurfaceLayer;

  const sliceBytes = size * size * 4;
  const albedoData = new Uint8Array(sliceBytes * layerCount);
  const normalData = new Uint8Array(sliceBytes * layerCount);
  const ormhData = new Uint8Array(sliceBytes * layerCount);
  const maskData = includeMask ? new Uint8Array(sliceBytes * layerCount) : null;

  const layerIndexMap = new Map<string, number>();

  for (let i = 0; i < layerCount; i += 1) {
    const name = layerNames[i] ?? `layer_${i}`;
    layerIndexMap.set(name, i);
    const maps = synth(name, i, size);
    const dstOff = i * sliceBytes;
    albedoData.set(maps.albedo.subarray(0, sliceBytes), dstOff);
    normalData.set(maps.normal.subarray(0, sliceBytes), dstOff);
    ormhData.set(maps.ormh.subarray(0, sliceBytes), dstOff);
    if (maskData && maps.mask) {
      maskData.set(maps.mask.subarray(0, sliceBytes), dstOff);
    }
  }

  const albedoArray = configureArrayTexture(
    new THREE.DataArrayTexture(albedoData, size, size, layerCount),
    true,
    maxAniso,
  );
  const normalArray = configureArrayTexture(
    new THREE.DataArrayTexture(normalData, size, size, layerCount),
    false,
    maxAniso,
  );
  const ormhArray = configureArrayTexture(
    new THREE.DataArrayTexture(ormhData, size, size, layerCount),
    false,
    maxAniso,
  );
  const maskArray = maskData
    ? configureArrayTexture(
        new THREE.DataArrayTexture(maskData, size, size, layerCount),
        false,
        maxAniso,
      )
    : null;

  const numArrays = maskArray ? 4 : 3;
  const estimatedBytes = estimateArrayTextureGpuBytes(size, size, layerCount, true) * numArrays;
  let disposed = false;

  const bank: TextureArrayBank = {
    id,
    size,
    layerCount,
    layerNames,
    albedoArray,
    normalArray,
    ormhArray,
    maskArray,
    getLayerIndex(name: string): number {
      return layerIndexMap.get(name) ?? 0;
    },
    getEstimatedTextureBytes(): number {
      return disposed ? 0 : estimatedBytes;
    },
    getEstimatedTextureMb(): number {
      return disposed ? 0 : estimatedBytes / (1024 * 1024);
    },
    replaceLayer(layerIdx: number, maps: PbrLayerMaps): void {
      if (disposed) return;
      replaceLayerFromImageData(bank, layerIdx, maps);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      albedoArray.dispose();
      normalArray.dispose();
      ormhArray.dispose();
      maskArray?.dispose();
    },
  };

  return bank;
}

/**
 * Convenience constructor for the 16-layer building facade/shopfront/roof `TextureArrayBank`.
 */
export function createFacadeTextureArrayBank(
  options: Omit<
    CreateTextureArrayBankOptions,
    'layerNames' | 'includeMaskArray' | 'synthesizeLayer'
  > = {},
): TextureArrayBank {
  return createTextureArrayBank({
    ...options,
    id: options.id ?? 'facade',
    layerNames: FACADE_LAYER_NAMES,
    includeMaskArray: true,
    synthesizeLayer: synthesizeFacadeLayer,
  });
}

function resampleNearestRgba(
  src: Uint8Array | Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Uint8Array {
  if (srcW === dstW && srcH === dstH) {
    return src instanceof Uint8Array
      ? src
      : new Uint8Array(src.buffer, src.byteOffset, src.byteLength);
  }
  const out = new Uint8Array(dstW * dstH * 4);
  for (let y = 0; y < dstH; y += 1) {
    const sy = Math.min(srcH - 1, Math.floor((y / dstH) * srcH));
    for (let x = 0; x < dstW; x += 1) {
      const sx = Math.min(srcW - 1, Math.floor((x / dstW) * srcW));
      const si = (sy * srcW + sx) * 4;
      const di = (y * dstW + x) * 4;
      out[di + 0] = src[si + 0] ?? 0;
      out[di + 1] = src[si + 1] ?? 0;
      out[di + 2] = src[si + 2] ?? 0;
      out[di + 3] = src[si + 3] ?? 255;
    }
  }
  return out;
}

/**
 * Replace a single layer inside a `TextureArrayBank` in place so Phase B CC0 WebP/JPEG
 * photographic textures can swap into active shaders with zero shader recompilation.
 */
export function replaceLayerFromImageData(
  bank: TextureArrayBank,
  layerIdx: number,
  maps: PbrLayerMaps,
): void {
  if (layerIdx < 0 || layerIdx >= bank.layerCount) {
    throw new RangeError(`Layer index ${layerIdx} out of bounds [0, ${bank.layerCount - 1}]`);
  }
  const size = bank.size;
  const sliceBytes = size * size * 4;
  const dstOff = layerIdx * sliceBytes;

  const writeSlice = (tex: THREE.DataArrayTexture, src: Uint8Array | Uint8ClampedArray): void => {
    const buf = tex.image.data as Uint8Array | null;
    if (!buf || buf.length < dstOff + sliceBytes) return;
    const fitted = resampleNearestRgba(src, maps.width, maps.height, size, size);
    buf.set(fitted.subarray(0, sliceBytes), dstOff);
    tex.addLayerUpdate(layerIdx);
    tex.needsUpdate = true;
  };

  writeSlice(bank.albedoArray, maps.albedo);
  writeSlice(bank.normalArray, maps.normal);
  writeSlice(bank.ormhArray, maps.ormh);
  if (bank.maskArray && maps.mask) {
    writeSlice(bank.maskArray, maps.mask);
  }
}

async function fetchImageToRgba(
  url: string,
  size: number,
  flipY = false,
): Promise<Uint8ClampedArray> {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to fetch PBR map ${url}: HTTP ${resp.status}`);
  }
  const blob = await resp.blob();
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('2D canvas context unavailable for PBR manifest decode');
  }
  if (flipY) {
    ctx.translate(0, size);
    ctx.scale(1, -1);
  }
  ctx.drawImage(bitmap, 0, 0, size, size);
  bitmap.close();
  return ctx.getImageData(0, 0, size, size).data;
}

function buildFlatNormalRgba(size: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const idx = i * 4;
    out[idx + 0] = 128;
    out[idx + 1] = 128;
    out[idx + 2] = 255;
    out[idx + 3] = 255;
  }
  return out;
}

function buildConstantOrmhRgba(size: number, rough: number, metal: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const rByte = clampByte(rough * 255);
  const mByte = clampByte(metal * 255);
  for (let i = 0; i < size * size; i += 1) {
    const idx = i * 4;
    out[idx + 0] = 255;
    out[idx + 1] = rByte;
    out[idx + 2] = mByte;
    out[idx + 3] = 128;
  }
  return out;
}

/**
 * Load a Phase B CC0 PBR texture manifest JSON and replace matching layers in `bank`
 * with bounded parallel concurrency. Zero external requests occur in Phase A unless
 * a caller explicitly invokes this API.
 */
export async function loadFromManifest(
  url: string,
  bank: TextureArrayBank,
  concurrency = 4,
): Promise<{ readonly loadedLayers: number; readonly manifest: PbrTextureManifest }> {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to fetch PBR manifest ${url}: HTTP ${resp.status}`);
  }
  const manifest = (await resp.json()) as PbrTextureManifest;
  const baseUrl = url.slice(0, url.lastIndexOf('/') + 1);
  const resolveUrl = (entryUrl: string): string =>
    entryUrl.startsWith('http://') || entryUrl.startsWith('https://') || entryUrl.startsWith('/')
      ? entryUrl
      : `${baseUrl}${entryUrl}`;

  let loadedLayers = 0;
  let nextIdx = 0;
  const workerCount = Math.max(1, Math.min(concurrency, manifest.layers.length));

  const runWorker = async (): Promise<void> => {
    while (nextIdx < manifest.layers.length) {
      const i = nextIdx;
      nextIdx += 1;
      const entry = manifest.layers[i];
      if (!entry) continue;
      const idx = entry.index ?? bank.getLayerIndex(entry.name);
      if (idx < 0 || idx >= bank.layerCount) continue;

      // Facade WebPs are stored right-side up on disk; flip rows vertically so v=0 is floor base
      // and v=1 is ceiling inside WebGL2 DataArrayTexture (flipY=false).
      const flipRows = bank.maskArray !== null;
      const [albedo, normal, ormh, mask] = await Promise.all([
        fetchImageToRgba(resolveUrl(entry.albedo), bank.size, flipRows),
        entry.normal
          ? fetchImageToRgba(resolveUrl(entry.normal), bank.size, flipRows)
          : Promise.resolve(buildFlatNormalRgba(bank.size)),
        entry.ormh
          ? fetchImageToRgba(resolveUrl(entry.ormh), bank.size, flipRows)
          : Promise.resolve(
              buildConstantOrmhRgba(
                bank.size,
                entry.defaultRoughness ?? 0.82,
                entry.defaultMetalness ?? 0.02,
              ),
            ),
        entry.mask && bank.maskArray
          ? fetchImageToRgba(resolveUrl(entry.mask), bank.size, flipRows)
          : Promise.resolve(undefined),
      ]);

      replaceLayerFromImageData(bank, idx, {
        albedo,
        normal,
        ormh,
        mask,
        width: bank.size,
        height: bank.size,
      });
      loadedLayers += 1;
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return { loadedLayers, manifest };
}
