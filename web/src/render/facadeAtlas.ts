import * as THREE from 'three';

/**
 * Shared layout constants matching scripts/assets/facade-atlas.mjs.
 * 4 x 4 grid of 256x256 px cells in a 1024x1024 atlas (row 0 = top of PNG).
 */
export const FACADE_ATLAS_SIZE = 1024;
export const FACADE_ATLAS_GRID = 4;
export const FACADE_ATLAS_CELL_PX = 256;

export interface AtlasCellUv {
  readonly col: number;
  readonly row: number;
  /** Left U coordinate in [0, 1]. */
  readonly u0: number;
  /** Bottom V coordinate in [0, 1] (Three.js flipY=true convention). */
  readonly v0: number;
  /** Right U coordinate in [0, 1]. */
  readonly u1: number;
  /** Top V coordinate in [0, 1] (Three.js flipY=true convention). */
  readonly v1: number;
}

function cellUv(col: number, row: number): AtlasCellUv {
  const step = 1 / FACADE_ATLAS_GRID;
  // Row 0 is top of PNG -> V in [0.75, 1.0] when Texture.flipY = true
  const vTop = 1 - row * step;
  const vBot = vTop - step;
  return {
    col,
    row,
    u0: col * step,
    v0: vBot,
    u1: (col + 1) * step,
    v1: vTop,
  };
}

export const FACADE_ATLAS_CELLS = {
  art_deco: cellUv(0, 0),
  victorian_gothic: cellUv(1, 0),
  heritage_landmark: cellUv(2, 0),
  highrise_glass: cellUv(3, 0),
  chawl: cellUv(0, 1),
  midrise_concrete: cellUv(1, 1),
  informal: cellUv(2, 1),
  industrial: cellUv(3, 1),
  religious: cellUv(0, 2),
  generic: cellUv(1, 2),
  shopfront_std: cellUv(2, 2),
  shopfront_deco: cellUv(3, 2),
  deco_parapet: cellUv(0, 3),
  flat_roof: cellUv(1, 3),
  pitched_corrug: cellUv(2, 3),
  clutter_stains: cellUv(3, 3),
} as const;

export type FacadeAtlasCellName = keyof typeof FACADE_ATLAS_CELLS;

export interface FacadeAtlasUrls {
  readonly albedo: string;
  readonly mask: string;
}

export function getDefaultFacadeAtlasUrls(baseUrl?: string): FacadeAtlasUrls {
  const metaEnv = (import.meta as { readonly env?: { readonly BASE_URL?: string } }).env;
  const rawBase = baseUrl ?? metaEnv?.BASE_URL ?? '/';
  const norm = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return {
    albedo: `${norm}textures/facade-atlas-albedo.png`,
    mask: `${norm}textures/facade-atlas-mask.png`,
  };
}

/**
 * Estimate RGBA8 GPU texture bytes including mip chain (4/3 overhead factor).
 */
export function estimateTextureGpuBytes(
  width: number,
  height: number,
  withMipmaps = true,
): number {
  const base = Math.max(0, width) * Math.max(0, height) * 4;
  return withMipmaps ? Math.ceil((base * 4) / 3) : base;
}

function buildFallbackAlbedoTexture(): THREE.DataTexture {
  const size = 16;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const inWinX = x % 8 >= 2 && x % 8 <= 5;
      const inWinY = y >= 4 && y <= 11;
      if (inWinX && inWinY) {
        data[idx + 0] = 34;
        data[idx + 1] = 46;
        data[idx + 2] = 60;
      } else {
        const band = y < 2 || y > 13 ? 236 : 214;
        data[idx + 0] = band;
        data[idx + 1] = band - 4;
        data[idx + 2] = band - 10;
      }
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function buildFallbackMaskTexture(): THREE.DataTexture {
  const size = 16;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const inWinX = x % 8 >= 2 && x % 8 <= 5;
      const inWinY = y >= 4 && y <= 11;
      data[idx + 0] = inWinX && inWinY ? 255 : 0; // window mask
      data[idx + 1] = inWinX && inWinY ? (x < 8 ? 90 : 200) : 0; // lit ID
      data[idx + 2] = inWinX && inWinY ? 32 : 205; // roughness
      data[idx + 3] = inWinX && inWinY ? 24 : y < 2 || y > 13 ? 225 : 132; // relief
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export interface FacadeAtlasSet {
  readonly albedo: THREE.Texture;
  readonly mask: THREE.Texture;
  readonly isFallback: boolean;
  readonly isLoaded: boolean;
  getEstimatedTextureBytes(): number;
  getEstimatedTextureMb(): number;
  whenReady(): Promise<FacadeAtlasSet>;
  dispose(): void;
}

export interface LoadFacadeAtlasOptions {
  readonly urls?: FacadeAtlasUrls;
  readonly maxAnisotropy?: number;
  /** Skip DOM Image loading and immediately return procedural DataTexture fallback. */
  readonly forceFallback?: boolean;
  readonly onLoaded?: (set: FacadeAtlasSet) => void;
}

function configureTexture(
  tex: THREE.Texture,
  isColor: boolean,
  maxAnisotropy: number,
): THREE.Texture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.max(1, Math.min(4, Math.floor(maxAnisotropy)));
  tex.flipY = true;
  return tex;
}

function canUseDomImageLoader(): boolean {
  return typeof Image !== 'undefined' && typeof document !== 'undefined';
}

/**
 * Load the two mip-mapped procedural facade atlases (albedo + packed mask).
 *
 * Always returns synchronous valid `THREE.Texture` handles (procedural 16x16
 * fallback initially) so materials compile and render immediately without
 * blocking startup, then upgrades textures in place when browser PNG loads finish.
 * In Node/Vitest where `Image` is absent, stays safely on the fallback textures.
 */
export function loadFacadeAtlasSet(options: LoadFacadeAtlasOptions = {}): FacadeAtlasSet {
  const maxAniso = options.maxAnisotropy ?? 4;
  let albedo: THREE.Texture = buildFallbackAlbedoTexture();
  let mask: THREE.Texture = buildFallbackMaskTexture();
  configureTexture(albedo, true, maxAniso);
  configureTexture(mask, false, maxAniso);

  let disposed = false;
  let loaded = false;
  let usingFallback = true;
  let estimatedBytes =
    estimateTextureGpuBytes(16, 16, true) + estimateTextureGpuBytes(16, 16, true);

  let resolveReady!: (value: FacadeAtlasSet) => void;
  const readyPromise = new Promise<FacadeAtlasSet>((resolve) => {
    resolveReady = resolve;
  });

  const set: FacadeAtlasSet = {
    get albedo() {
      return albedo;
    },
    get mask() {
      return mask;
    },
    get isFallback() {
      return usingFallback;
    },
    get isLoaded() {
      return loaded;
    },
    getEstimatedTextureBytes() {
      return disposed ? 0 : estimatedBytes;
    },
    getEstimatedTextureMb() {
      return disposed ? 0 : estimatedBytes / (1024 * 1024);
    },
    whenReady() {
      return readyPromise;
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      estimatedBytes = 0;
      albedo.dispose();
      mask.dispose();
    },
  };

  if (options.forceFallback || !canUseDomImageLoader()) {
    loaded = true;
    resolveReady(set);
    return set;
  }

  const urls = options.urls ?? getDefaultFacadeAtlasUrls();
  const loader = new THREE.TextureLoader();

  const loadOne = (url: string): Promise<THREE.Texture | null> =>
    new Promise((resolve) => {
      loader.load(
        url,
        (tex) => resolve(tex),
        undefined,
        () => resolve(null),
      );
    });

  void Promise.all([loadOne(urls.albedo), loadOne(urls.mask)]).then(([albLoaded, mskLoaded]) => {
    if (disposed) {
      albLoaded?.dispose();
      mskLoaded?.dispose();
      resolveReady(set);
      return;
    }

    if (albLoaded && mskLoaded) {
      const albImg = albLoaded.image as { width?: number; height?: number } | null;
      const mskImg = mskLoaded.image as { width?: number; height?: number } | null;
      const albW = albImg?.width ?? FACADE_ATLAS_SIZE;
      const albH = albImg?.height ?? FACADE_ATLAS_SIZE;
      const mskW = mskImg?.width ?? FACADE_ATLAS_SIZE;
      const mskH = mskImg?.height ?? FACADE_ATLAS_SIZE;

      configureTexture(albLoaded, true, maxAniso);
      albLoaded.needsUpdate = true;
      configureTexture(mskLoaded, false, maxAniso);
      mskLoaded.needsUpdate = true;

      // Replace DataTexture fallback with real HTMLImageElement-backed THREE.Texture
      // (mutating .image on a DataTexture breaks WebGL texImage2D upload!).
      const prevAlbedo = albedo;
      const prevMask = mask;
      albedo = albLoaded;
      mask = mskLoaded;
      prevAlbedo.dispose();
      prevMask.dispose();

      usingFallback = false;
      estimatedBytes =
        estimateTextureGpuBytes(albW, albH, true) + estimateTextureGpuBytes(mskW, mskH, true);
    } else {
      albLoaded?.dispose();
      mskLoaded?.dispose();
    }

    loaded = true;
    options.onLoaded?.(set);
    resolveReady(set);
  });

  return set;
}
