import * as THREE from 'three';
import type { WeatherKind } from '../../core/worldInterfaces.ts';

export type HdriSlot = 'clear' | 'hazy' | 'sunset' | 'monsoon' | 'night';

export const HDRI_SLOTS: readonly HdriSlot[] = ['clear', 'hazy', 'sunset', 'monsoon', 'night'];

export interface HdriManifestEntry {
  readonly slot: HdriSlot;
  readonly sourceId: string;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
}

export interface HdriManifest {
  readonly version: number;
  readonly hdris: readonly HdriManifestEntry[];
}

export interface ParsedHdrImage {
  readonly width: number;
  readonly height: number;
  /** Linear float32 RGBA pixel array (length = width * height * 4, bottom-to-top). */
  readonly data: Float32Array;
}

/**
 * Select the best Poly Haven CC0 HDRI environment slot for the current Mumbai time & weather.
 */
export function selectHdriSlot(timeOfDay: number, weatherKind: WeatherKind): HdriSlot {
  const tod = ((timeOfDay % 24) + 24) % 24;
  if (
    weatherKind === 'monsoon' ||
    weatherKind === 'rain' ||
    weatherKind === 'drizzle' ||
    weatherKind === 'overcast'
  ) {
    return 'monsoon';
  }
  if (tod < 5.6 || tod >= 19.6) {
    return 'night';
  }
  if ((tod >= 5.6 && tod < 7.3) || (tod >= 17.2 && tod < 19.6)) {
    return 'sunset';
  }
  if (weatherKind === 'haze' || weatherKind === 'mist') {
    return 'hazy';
  }
  return 'clear';
}

/**
 * Zero-dependency Radiance RGBE `.hdr` parser supporting both raw and new-style RLE scanlines.
 * Returns bottom-to-top linear float32 RGBA data ready for Three.js `DataTexture`.
 */
export function parseRgbeHdr(buffer: ArrayBuffer): ParsedHdrImage {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;
  let pos = 0;

  const readLine = (): string => {
    const start = pos;
    while (pos < len && bytes[pos] !== 0x0a) {
      pos += 1;
    }
    const end = pos > start && bytes[pos - 1] === 0x0d ? pos - 1 : pos;
    if (pos < len && bytes[pos] === 0x0a) {
      pos += 1;
    }
    let s = '';
    for (let i = start; i < end; i += 1) {
      s += String.fromCharCode(bytes[i] ?? 0);
    }
    return s;
  };

  let headerEnded = false;
  while (pos < len) {
    const line = readLine();
    if (line.length === 0) {
      headerEnded = true;
      break;
    }
  }
  if (!headerEnded) {
    throw new Error('Malformed Radiance HDR header: missing blank terminator line');
  }

  const resLine = readLine().trim();
  const match = /^([+-]Y)\s+(\d+)\s+([+-]X)\s+(\d+)$/.exec(resLine);
  if (!match) {
    throw new Error(`Malformed Radiance HDR resolution line: "${resLine}"`);
  }
  const height = Number.parseInt(match[2] ?? '0', 10);
  const width = Number.parseInt(match[4] ?? '0', 10);
  const flipY = match[1] === '-Y';
  if (width <= 0 || height <= 0) {
    throw new Error(`Invalid HDR dimensions: ${width}x${height}`);
  }

  const rgbeRow = new Uint8Array(width * 4);
  const rgba = new Float32Array(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const b0 = bytes[pos] ?? 0;
    const b1 = bytes[pos + 1] ?? 0;
    const b2 = bytes[pos + 2] ?? 0;
    const b3 = bytes[pos + 3] ?? 0;

    if (width < 8 || width > 0x7fff || b0 !== 2 || b1 !== 2 || (b2 & 0x80) !== 0) {
      // Uncompressed RGBE scanline
      const rowBytes = width * 4;
      if (pos + rowBytes > len) {
        throw new Error('Unexpected EOF reading uncompressed HDR scanline');
      }
      rgbeRow.set(bytes.subarray(pos, pos + rowBytes), 0);
      pos += rowBytes;
    } else {
      const scanW = (b2 << 8) | b3;
      if (scanW !== width) {
        throw new Error(`HDR scanline width mismatch: ${scanW} != ${width}`);
      }
      pos += 4;
      // 4 planar channels (R, G, B, E)
      for (let ch = 0; ch < 4; ch += 1) {
        let x = 0;
        while (x < width) {
          if (pos >= len) {
            throw new Error('Unexpected EOF reading RLE HDR scanline');
          }
          const count = bytes[pos] ?? 0;
          pos += 1;
          if (count > 128) {
            const run = count - 128;
            const val = bytes[pos] ?? 0;
            pos += 1;
            for (let k = 0; k < run && x + k < width; k += 1) {
              rgbeRow[(x + k) * 4 + ch] = val;
            }
            x += run;
          } else {
            for (let k = 0; k < count && x + k < width; k += 1) {
              rgbeRow[(x + k) * 4 + ch] = bytes[pos + k] ?? 0;
            }
            pos += count;
            x += count;
          }
        }
      }
    }

    const dstY = flipY ? height - 1 - y : y;
    const dstRowOff = dstY * width * 4;
    for (let x = 0; x < width; x += 1) {
      const si = x * 4;
      const e = rgbeRow[si + 3] ?? 0;
      const di = dstRowOff + si;
      if (e === 0) {
        rgba[di + 0] = 0;
        rgba[di + 1] = 0;
        rgba[di + 2] = 0;
        rgba[di + 3] = 1;
      } else {
        const f = Math.pow(2.0, e - 136);
        rgba[di + 0] = (rgbeRow[si + 0] ?? 0) * f;
        rgba[di + 1] = (rgbeRow[si + 1] ?? 0) * f;
        rgba[di + 2] = (rgbeRow[si + 2] ?? 0) * f;
        rgba[di + 3] = 1;
      }
    }
  }

  return { width, height, data: rgba };
}

/**
 * Convert a parsed HDR image to a Three.js equirectangular `DataTexture`.
 * Uses `HalfFloatType` by default (halving GPU VRAM vs `FloatType`), with safe clamping
 * to avoid FP16 Inf/NaN overflow on extreme solar discs.
 */
export function createHdrDataTexture(
  parsed: ParsedHdrImage,
  useHalfFloat = true,
): THREE.DataTexture {
  const { width, height, data } = parsed;
  let tex: THREE.DataTexture;

  if (useHalfFloat && typeof THREE.DataUtils?.toHalfFloat === 'function') {
    const half = new Uint16Array(data.length);
    for (let i = 0; i < data.length; i += 1) {
      const v = data[i] ?? 0;
      const clamped = Number.isFinite(v) ? Math.max(0, Math.min(65000, v)) : 0;
      half[i] = THREE.DataUtils.toHalfFloat(clamped);
    }
    tex = new THREE.DataTexture(half, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  } else {
    tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  }

  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Caching loader/owner for the 5 CC0 Poly Haven HDRI environment maps.
 * Safe offline (falls back cleanly to `null` so procedural sky probe stays active).
 */
export class HdriEnvironmentBank {
  private readonly baseUrl: string;
  private readonly useHalfFloat: boolean;
  private readonly textures = new Map<HdriSlot, THREE.DataTexture>();
  private readonly inflight = new Map<HdriSlot, Promise<THREE.DataTexture | null>>();
  private estimatedBytes = 0;
  private disposed = false;

  constructor(options?: { readonly baseUrl?: string; readonly useHalfFloat?: boolean }) {
    const raw = options?.baseUrl ?? '/hdri';
    this.baseUrl = raw.endsWith('/') ? raw.slice(0, -1) : raw;
    this.useHalfFloat = options?.useHalfFloat ?? true;
  }

  getTexture(slot: HdriSlot): THREE.DataTexture | null {
    return this.textures.get(slot) ?? null;
  }

  async loadSlot(slot: HdriSlot): Promise<THREE.DataTexture | null> {
    if (this.disposed) return null;
    const cached = this.textures.get(slot);
    if (cached) return cached;

    const existing = this.inflight.get(slot);
    if (existing) return existing;

    const promise = (async (): Promise<THREE.DataTexture | null> => {
      try {
        const resp = await fetch(`${this.baseUrl}/${slot}.hdr`);
        if (!resp.ok) return null;
        const buf = await resp.arrayBuffer();
        if (this.disposed) return null;
        const parsed = parseRgbeHdr(buf);
        const tex = createHdrDataTexture(parsed, this.useHalfFloat);
        tex.name = `m7r-hdri-${slot}`;
        this.textures.set(slot, tex);
        const bytesPerTexel = this.useHalfFloat ? 8 : 16;
        this.estimatedBytes += Math.ceil((parsed.width * parsed.height * bytesPerTexel * 4) / 3);
        return tex;
      } catch {
        return null;
      } finally {
        this.inflight.delete(slot);
      }
    })();

    this.inflight.set(slot, promise);
    return promise;
  }

  async preloadAll(): Promise<number> {
    const results = await Promise.all(HDRI_SLOTS.map((slot) => this.loadSlot(slot)));
    return results.filter((t) => t !== null).length;
  }

  getEstimatedTextureBytes(): number {
    return this.disposed ? 0 : this.estimatedBytes;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const tex of this.textures.values()) {
      tex.dispose();
    }
    this.textures.clear();
    this.inflight.clear();
    this.estimatedBytes = 0;
  }
}
