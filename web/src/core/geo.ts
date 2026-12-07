/**
 * WGS84 <-> UTM (EPSG:326xx, default Zone 43N / EPSG:32643) <-> local frame transforms
 * and 256 m tile addressing. Matches pipeline/src/sb_pipeline/geo.py.
 */

export const DEFAULT_CRS = 'EPSG:32643';
export const DEFAULT_TILE_SIZE_M = 256;

const WGS84_A = 6378137.0;
const WGS84_F = 1 / 298.257223563;
const UTM_K0 = 0.9996;
const UTM_FALSE_EASTING = 500000.0;

const N = WGS84_F / (2 - WGS84_F);
const N2 = N * N;
const N3 = N2 * N;
const N4 = N3 * N;

const A_RECT = (WGS84_A / (1 + N)) * (1 + N2 / 4 + N4 / 64);

const ALPHA1 = 0.5 * N - (2 / 3) * N2 + (5 / 16) * N3 + (41 / 180) * N4;
const ALPHA2 = (13 / 48) * N2 - (3 / 5) * N3 + (557 / 1440) * N4;
const ALPHA3 = (61 / 240) * N3 - (103 / 140) * N4;
const ALPHA4 = (49561 / 161280) * N4;

const BETA1 = 0.5 * N - (2 / 3) * N2 + (37 / 96) * N3 - (1 / 360) * N4;
const BETA2 = (1 / 48) * N2 + (1 / 15) * N3 - (437 / 1440) * N4;
const BETA3 = (17 / 480) * N3 - (37 / 840) * N4;
const BETA4 = (4397 / 161280) * N4;

const DELTA1 = 2 * N - (2 / 3) * N2 - 2 * N3 + (116 / 45) * N4;
const DELTA2 = (7 / 3) * N2 - (8 / 5) * N3 - (227 / 45) * N4;
const DELTA3 = (56 / 15) * N3 - (136 / 35) * N4;
const DELTA4 = (4279 / 630) * N4;

const ECC_SQ = WGS84_F * (2 - WGS84_F);
const ECC_SQ_2 = ECC_SQ * ECC_SQ;
const ECC_SQ_3 = ECC_SQ_2 * ECC_SQ;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export interface LatLon {
  lat: number;
  lon: number;
}

export interface UtmPoint {
  easting: number;
  northing: number;
}

export interface LocalPoint {
  x: number;
  y: number;
  z: number;
}

export interface TileIndex {
  tx: number;
  tz: number;
}

export interface TileBounds {
  tx: number;
  tz: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function parseUtmNorthernZone(crs: string): number {
  const match = /^EPSG:326(\d{2})$/.exec(crs);
  if (!match) {
    throw new Error(`Unsupported CRS "${crs}"; expected northern UTM EPSG:326xx`);
  }
  const zone = Number(match[1]);
  if (zone < 1 || zone > 60) {
    throw new Error(`Invalid UTM zone ${zone} in CRS "${crs}"`);
  }
  return zone;
}

function centralMeridianRad(zone: number): number {
  return ((zone - 1) * 6 - 180 + 3) * DEG_TO_RAD;
}

function normalizeZero(v: number): number {
  return v === 0 ? 0 : v;
}

/**
 * Convert WGS84 latitude/longitude (degrees) to projected UTM (easting, northing) in metres.
 */
export function latLonToUtm(lat: number, lon: number, crs: string = DEFAULT_CRS): UtmPoint {
  const zone = parseUtmNorthernZone(crs);
  const phi = lat * DEG_TO_RAD;
  const lam = lon * DEG_TO_RAD;
  const lam0 = centralMeridianRad(zone);
  const dLam = lam - lam0;

  const sinPhi = Math.sin(phi);
  const eSinPhi = Math.sqrt(ECC_SQ) * sinPhi;
  const t = Math.tan(phi);
  const sigma = Math.sinh(Math.sqrt(ECC_SQ) * Math.atanh(Math.sqrt(ECC_SQ) * sinPhi));
  const tPrime = t * Math.sqrt(1 + sigma * sigma) - sigma * Math.sqrt(1 + t * t);

  const xiPrime = Math.atan2(tPrime, Math.cos(dLam));
  const etaPrime = Math.asinh(Math.sin(dLam) / Math.hypot(tPrime, Math.cos(dLam)));

  const xi =
    xiPrime +
    ALPHA1 * Math.sin(2 * xiPrime) * Math.cosh(2 * etaPrime) +
    ALPHA2 * Math.sin(4 * xiPrime) * Math.cosh(4 * etaPrime) +
    ALPHA3 * Math.sin(6 * xiPrime) * Math.cosh(6 * etaPrime) +
    ALPHA4 * Math.sin(8 * xiPrime) * Math.cosh(8 * etaPrime);

  const eta =
    etaPrime +
    ALPHA1 * Math.cos(2 * xiPrime) * Math.sinh(2 * etaPrime) +
    ALPHA2 * Math.cos(4 * xiPrime) * Math.sinh(4 * etaPrime) +
    ALPHA3 * Math.cos(6 * xiPrime) * Math.sinh(6 * etaPrime) +
    ALPHA4 * Math.cos(8 * xiPrime) * Math.sinh(8 * etaPrime);

  void eSinPhi;

  return {
    easting: UTM_FALSE_EASTING + UTM_K0 * A_RECT * eta,
    northing: UTM_K0 * A_RECT * xi,
  };
}

/**
 * Convert projected northern-hemisphere UTM (easting, northing) in metres back to WGS84 degrees.
 */
export function utmToLatLon(easting: number, northing: number, crs: string = DEFAULT_CRS): LatLon {
  const zone = parseUtmNorthernZone(crs);
  const lam0 = centralMeridianRad(zone);

  const xi = northing / (UTM_K0 * A_RECT);
  const eta = (easting - UTM_FALSE_EASTING) / (UTM_K0 * A_RECT);

  const xiPrime =
    xi -
    (BETA1 * Math.sin(2 * xi) * Math.cosh(2 * eta) +
      BETA2 * Math.sin(4 * xi) * Math.cosh(4 * eta) +
      BETA3 * Math.sin(6 * xi) * Math.cosh(6 * eta) +
      BETA4 * Math.sin(8 * xi) * Math.cosh(8 * eta));

  const etaPrime =
    eta -
    (BETA1 * Math.cos(2 * xi) * Math.sinh(2 * eta) +
      BETA2 * Math.cos(4 * xi) * Math.sinh(4 * eta) +
      BETA3 * Math.cos(6 * xi) * Math.sinh(6 * eta) +
      BETA4 * Math.cos(8 * xi) * Math.sinh(8 * eta));

  const chi = Math.asin(Math.sin(xiPrime) / Math.cosh(etaPrime));
  const phi =
    chi +
    DELTA1 * Math.sin(2 * chi) +
    DELTA2 * Math.sin(4 * chi) +
    DELTA3 * Math.sin(6 * chi) +
    DELTA4 * Math.sin(8 * chi);

  const dLam = Math.atan2(Math.sinh(etaPrime), Math.cos(xiPrime));

  void ECC_SQ_3;

  return {
    lat: phi * RAD_TO_DEG,
    lon: (lam0 + dLam) * RAD_TO_DEG,
  };
}

/**
 * Convert UTM metres to runtime local Cartesian frame (x east, y up, z south).
 */
export function utmToLocal(
  easting: number,
  northing: number,
  originEasting: number,
  originNorthing: number,
  elevationM: number = 0,
): LocalPoint {
  return {
    x: normalizeZero(easting - originEasting),
    y: normalizeZero(elevationM),
    z: normalizeZero(-(northing - originNorthing)),
  };
}

/**
 * Convert runtime local (x, z) metres back to projected UTM (easting, northing).
 */
export function localToUtm(
  x: number,
  z: number,
  originEasting: number,
  originNorthing: number,
): UtmPoint {
  return {
    easting: originEasting + x,
    northing: originNorthing - z,
  };
}

/**
 * Convert WGS84 (lat, lon) to runtime local (x, y, z) metres relative to origin.
 */
export function latLonToLocal(
  lat: number,
  lon: number,
  originLat: number,
  originLon: number,
  elevationM: number = 0,
  crs: string = DEFAULT_CRS,
): LocalPoint {
  const originUtm = latLonToUtm(originLat, originLon, crs);
  const ptUtm = latLonToUtm(lat, lon, crs);
  return utmToLocal(
    ptUtm.easting,
    ptUtm.northing,
    originUtm.easting,
    originUtm.northing,
    elevationM,
  );
}

/**
 * Convert runtime local (x, z) metres back to WGS84 (lat, lon) degrees.
 */
export function localToLatLon(
  x: number,
  z: number,
  originLat: number,
  originLon: number,
  crs: string = DEFAULT_CRS,
): LatLon {
  const originUtm = latLonToUtm(originLat, originLon, crs);
  const ptUtm = localToUtm(x, z, originUtm.easting, originUtm.northing);
  return utmToLatLon(ptUtm.easting, ptUtm.northing, crs);
}

/**
 * Map local world (x, z) metres to integer tile coordinates (tx, tz).
 */
export function worldToTile(
  x: number,
  z: number,
  tileSizeM: number = DEFAULT_TILE_SIZE_M,
): TileIndex {
  if (tileSizeM <= 0) {
    throw new Error('tileSizeM must be positive');
  }
  return {
    tx: normalizeZero(Math.floor(x / tileSizeM)),
    tz: normalizeZero(Math.floor(z / tileSizeM)),
  };
}

/**
 * Return local world bounds in metres for tile (tx, tz).
 */
export function tileToBounds(
  tx: number,
  tz: number,
  tileSizeM: number = DEFAULT_TILE_SIZE_M,
): TileBounds {
  if (tileSizeM <= 0) {
    throw new Error('tileSizeM must be positive');
  }
  const minX = normalizeZero(tx * tileSizeM);
  const minZ = normalizeZero(tz * tileSizeM);
  return {
    tx,
    tz,
    minX,
    maxX: normalizeZero(minX + tileSizeM),
    minZ,
    maxZ: normalizeZero(minZ + tileSizeM),
  };
}

/**
 * Return the local world (x, z) centre of tile (tx, tz) in metres.
 */
export function tileToWorldCenter(
  tx: number,
  tz: number,
  tileSizeM: number = DEFAULT_TILE_SIZE_M,
): { x: number; z: number } {
  const bounds = tileToBounds(tx, tz, tileSizeM);
  return {
    x: normalizeZero((bounds.minX + bounds.maxX) * 0.5),
    z: normalizeZero((bounds.minZ + bounds.maxZ) * 0.5),
  };
}
