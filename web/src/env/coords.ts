/**
 * Coordinate-frame conversions between Bambaiya Drive local coordinates and
 * `flyaroundbkk` world coordinates (both EPSG:32643, +x east, +y up, -z north).
 *
 * See docs/decisions/ADR-0011-env-integration.md section (c).
 */

/** EPSG:32643 [easting, northing] for `cities/mumbai.yaml` origin (18.955 N, 72.83 E). */
export const MUMBAI_ORIGIN_UTM: readonly [number, number] = [271503.015, 2097254.31];

/** Default `flyaroundbkk` `CITY.origin` when Mumbai is initialized at 18.945 N, 72.83 E. */
export const DEFAULT_ENV_CITY_ORIGIN: readonly [number, number] = [271500, 2096000];

/** Mutable 3D vector interface compatible with `THREE.Vector3` and plain objects. */
export interface MutableVec3 {
  x: number;
  y: number;
  z: number;
}

/** Readonly 3D vector interface compatible with `THREE.Vector3` and plain objects. */
export interface Vec3Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Compute `[offsetX, offsetZ]` to translate a point from Bambaiya Drive local
 * coordinates into `flyaroundbkk` coordinates for a given `CITY.origin`.
 *
 * @param cityOrigin - `CITY.origin` `[easting, northing]` in EPSG:32643.
 * @returns Tuple `[offsetX, offsetZ]` such that `envX = localX + offsetX`, `envZ = localZ + offsetZ`.
 */
export function getEnvOffset(
  cityOrigin: readonly [number, number] = DEFAULT_ENV_CITY_ORIGIN,
): [number, number] {
  return [MUMBAI_ORIGIN_UTM[0] - cityOrigin[0], -(MUMBAI_ORIGIN_UTM[1] - cityOrigin[1])];
}

/**
 * Convert a Bambaiya Drive local position `(x, y, z)` to `flyaroundbkk` world
 * coordinates. Writes into `out` when supplied to avoid per-frame allocations.
 *
 * @param x - Bambaiya local easting offset (m).
 * @param y - Elevation (m, +up).
 * @param z - Bambaiya local southing offset (m, -north).
 * @param cityOrigin - `CITY.origin` `[easting, northing]` in EPSG:32643.
 * @param out - Optional target vector mutated in place.
 */
export function localToEnv(
  x: number,
  y: number,
  z: number,
  cityOrigin: readonly [number, number] = DEFAULT_ENV_CITY_ORIGIN,
  out?: MutableVec3,
): MutableVec3 {
  const ex = x + (MUMBAI_ORIGIN_UTM[0] - cityOrigin[0]);
  const ez = z - (MUMBAI_ORIGIN_UTM[1] - cityOrigin[1]);
  if (out) {
    out.x = ex;
    out.y = y;
    out.z = ez;
    return out;
  }
  return { x: ex, y, z: ez };
}

/**
 * Convert a `flyaroundbkk` world position `(x, y, z)` back to Bambaiya Drive
 * local coordinates. Writes into `out` when supplied to avoid per-frame allocations.
 *
 * @param x - Env easting offset (m).
 * @param y - Elevation (m, +up).
 * @param z - Env southing offset (m, -north).
 * @param cityOrigin - `CITY.origin` `[easting, northing]` in EPSG:32643.
 * @param out - Optional target vector mutated in place.
 */
export function envToLocal(
  x: number,
  y: number,
  z: number,
  cityOrigin: readonly [number, number] = DEFAULT_ENV_CITY_ORIGIN,
  out?: MutableVec3,
): MutableVec3 {
  const lx = x - (MUMBAI_ORIGIN_UTM[0] - cityOrigin[0]);
  const lz = z + (MUMBAI_ORIGIN_UTM[1] - cityOrigin[1]);
  if (out) {
    out.x = lx;
    out.y = y;
    out.z = lz;
    return out;
  }
  return { x: lx, y, z: lz };
}
