/**
 * Vertical alignment helpers for running Rapier physics alongside the flat-ground
 * `flyaroundbkk` environment renderer (see `docs/decisions/ADR-0012-env-vertical-alignment.md`).
 *
 * Coordinate convention:
 *   Bambaiya local (EPSG:32643, origin [271503.015, 2097254.310], +x east, +y up, -z north)
 *   bkk_x = mumbai_local_x + 3.015
 *   bkk_z = mumbai_local_z - 1254.310
 */

export interface BridgeDeckOverride {
  readonly id: string;
  /** Bambaiya local world-space X/Z bounds (metres). */
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Target visible deck elevation in metres (matches `flyaroundbkk` `rh / 4`). */
  readonly targetY: number;
  /** Minimum source vertex Y (m) treated as elevated deck rather than under-bridge ground. */
  readonly minSourceY?: number;
  /**
   * Optional nominal source deck height (m). When set and a vertex lies in
   * `[minSourceY, sourceHeightM)`, its elevation is scaled linearly toward `targetY`
   * so bridge ramps meet flat ground cleanly.
   */
  readonly sourceHeightM?: number;
  /**
   * Optional solid horizontal deck slab half-height (m) spawned by `PhysicsWorld`
   * when the source tile collider lacks bridge deck geometry (`collider_ground_t_*`
   * only holds terrain heightfields). Set `false` to skip spawning an explicit slab.
   */
  readonly spawnDeckSlab?: boolean;
}

/**
 * Quantize a continuous elevation (m) to `flyaroundbkk`'s `rh` 1/4 m integer table units
 * (exact inverse of `T.rh[rh++] / 4` in `third_party/flyaroundbkk/js/worker.js`).
 */
export function quantizeDeckHeightRh(heightM: number): number {
  return Math.round(heightM * 4) / 4;
}

/**
 * Exact Mumbai elevated flyover / bridge deck overrides derived from
 * `third_party/flyaroundbkk/.work/mumbai/roads.parquet` (`rf & 4`, `rh` in 1/4 m units).
 * Bounds are in Bambaiya Drive local coordinates (`bam_x = bkk_x - 3.015`, `bam_z = bkk_z + 1254.310`).
 */
export const MUMBAI_ENV_DECK_OVERRIDES: readonly BridgeDeckOverride[] = [
  {
    // BKK line#1226 (northbound): h_max=2.65 m, rh_max=2.75 m
    id: 'kemps-corner-flyover-nb',
    minX: -2370,
    maxX: -2325,
    minZ: -1175,
    maxZ: -945,
    targetY: 2.75,
    minSourceY: 1.0,
    spawnDeckSlab: false,
  },
  {
    // BKK line#1270 (southbound): h_max=2.09 m, rh_max=2.00 m
    id: 'kemps-corner-flyover-sb',
    minX: -2360,
    maxX: -2255,
    minZ: -1115,
    maxZ: -775,
    targetY: 2.0,
    minSourceY: 1.0,
    spawnDeckSlab: false,
  },
  {
    // BKK line#11005 / #11027 (J.J. Flyover): h_max=7.60 m, rh_max=7.50 m
    id: 'jj-flyover',
    minX: 250,
    maxX: 460,
    minZ: -1050,
    maxZ: 1200,
    targetY: 7.5,
    minSourceY: 1.5,
    spawnDeckSlab: false,
  },
  {
    // BKK line#2165 / #2364 / #2397 / #2871 (Worli Coastal Road level-1 ramps): h_max=7.60 m, rh_max=7.50 m
    id: 'coastal-road-worli-l1',
    minX: -1950,
    maxX: -1580,
    minZ: -6100,
    maxZ: -5650,
    targetY: 7.5,
    minSourceY: 1.5,
    spawnDeckSlab: false,
  },
  {
    // BKK line#2374 (Worli Coastal Road level-2 ramp): h_max=14.00 m, rh_max=14.00 m
    id: 'coastal-road-worli-l2',
    minX: -1860,
    maxX: -1720,
    minZ: -6350,
    maxZ: -6100,
    targetY: 14.0,
    minSourceY: 1.5,
    spawnDeckSlab: false,
  },
  {
    // BKK line#2410 (Coastal Road Haji Ali level-4 interchange): h_max=27.00 m, rh_max=27.00 m
    id: 'coastal-road-haji-ali-l4',
    minX: -1900,
    maxX: -1700,
    minZ: -3200,
    maxZ: -2950,
    targetY: 27.0,
    minSourceY: 1.5,
    spawnDeckSlab: false,
  },
  {
    // Rajiv Gandhi Sea Link southern approach: h_max=14.00 m, med=11.93 m
    id: 'sea-link-south-approach',
    minX: -1850,
    maxX: -1650,
    minZ: -7400,
    maxZ: -6900,
    targetY: 12.0,
    minSourceY: 1.5,
    spawnDeckSlab: false,
  },
];

/**
 * Find the highest matching `BridgeDeckOverride` for a world `(x, z)` and source height `sourceY`.
 */
export function matchBridgeDeckOverride(
  worldX: number,
  worldZ: number,
  sourceY: number,
  overrides: readonly BridgeDeckOverride[],
): BridgeDeckOverride | null {
  let best: BridgeDeckOverride | null = null;
  for (let i = 0; i < overrides.length; i += 1) {
    const ov = overrides[i]!;
    if (worldX < ov.minX || worldX > ov.maxX || worldZ < ov.minZ || worldZ > ov.maxZ) {
      continue;
    }
    const minSrc = ov.minSourceY ?? 1.5;
    if (sourceY < minSrc) {
      continue;
    }
    if (!best || ov.targetY > best.targetY) {
      best = ov;
    }
  }
  return best;
}

/**
 * Return a copy of tile-local `groundPositions` flattened to `y = 0` for `flyaroundbkk`
 * env mode while preserving/aligning elevated bridge deck vertices that fall inside
 * `deckOverrides` (never mutates the input buffer).
 */
export function flattenGroundPositionsForEnv(
  positions: Float32Array,
  centerX: number,
  centerZ: number,
  deckOverrides: readonly BridgeDeckOverride[] = [],
): Float32Array {
  const out = new Float32Array(positions);
  const hasOverrides = deckOverrides.length > 0;

  for (let i = 0; i < out.length; i += 3) {
    const lx = out[i]!;
    const ly = out[i + 1]!;
    const lz = out[i + 2]!;
    if (!Number.isFinite(ly)) {
      continue;
    }

    if (hasOverrides) {
      const ov = matchBridgeDeckOverride(centerX + lx, centerZ + lz, ly, deckOverrides);
      if (ov) {
        const minSrc = ov.minSourceY ?? 1.5;
        if (ov.sourceHeightM !== undefined && ov.sourceHeightM > minSrc && ly < ov.sourceHeightM) {
          const t = (ly - minSrc) / (ov.sourceHeightM - minSrc);
          out[i + 1] = ov.targetY * Math.max(0, Math.min(1, t));
        } else {
          out[i + 1] = ov.targetY;
        }
        continue;
      }
    }

    out[i + 1] = 0;
  }

  return out;
}

/**
 * Estimate tile-local terrain height at `(x, z)` from a `groundPositions` array using
 * inverse-distance-weighted nearest vertices (fast fallback that works on arbitrary meshes
 * as well as the pipeline's 16x16 ground grid).
 */
function sampleLocalGroundY(groundPositions: Float32Array, x: number, z: number): number {
  if (groundPositions.length < 3) {
    return 0;
  }
  let bestDistSq = Infinity;
  let bestY = 0;
  for (let i = 0; i < groundPositions.length; i += 3) {
    const gx = groundPositions[i]!;
    const gy = groundPositions[i + 1]!;
    const gz = groundPositions[i + 2]!;
    if (!Number.isFinite(gx) || !Number.isFinite(gy) || !Number.isFinite(gz)) {
      continue;
    }
    const dx = gx - x;
    const dz = gz - z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestY = gy;
    }
  }
  return bestY;
}

/**
 * Shift tile-local building collider vertices down by the underlying terrain elevation so
 * buildings on hills (e.g. Malabar Hill, Cumballa Hill) remain seated cleanly on `y = 0`
 * when env flat mode flattens ground colliders (never mutates the input buffer).
 */
export function groundBuildingPositionsForEnv(
  buildingPositions: Float32Array,
  groundPositions: Float32Array,
): Float32Array {
  const out = new Float32Array(buildingPositions);
  if (groundPositions.length < 9 || out.length < 3) {
    return out;
  }

  // Skip work when ground is already flat near y = 0
  let maxAbsGroundY = 0;
  for (let i = 1; i < groundPositions.length; i += 3) {
    const ay = Math.abs(groundPositions[i]!);
    if (ay > maxAbsGroundY) {
      maxAbsGroundY = ay;
    }
  }
  if (maxAbsGroundY < 0.25) {
    return out;
  }

  for (let i = 0; i < out.length; i += 3) {
    const lx = out[i]!;
    const ly = out[i + 1]!;
    const lz = out[i + 2]!;
    if (!Number.isFinite(lx) || !Number.isFinite(ly) || !Number.isFinite(lz)) {
      continue;
    }
    const groundY = sampleLocalGroundY(groundPositions, lx, lz);
    out[i + 1] = ly - groundY;
  }

  return out;
}
