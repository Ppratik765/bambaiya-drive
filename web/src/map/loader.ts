import type { MapOrigin, NavGraphData, VectorMapData } from './types.ts';

const METERS_PER_DEG_LAT = 110574.0;

/**
 * Convert local world `(x east, z south)` metres to approximate WGS84 `(lat, lon)`
 * around the baked city origin (accurate to < 1 m across the South Mumbai v1 slice).
 */
export function localToWgs84(
  x: number,
  z: number,
  origin: MapOrigin,
): { readonly lat: number; readonly lon: number } {
  const lat = origin.lat - z / METERS_PER_DEG_LAT;
  const metersPerDegLon = 111320.0 * Math.cos((origin.lat * Math.PI) / 180);
  const lon = origin.lon + x / metersPerDegLon;
  return { lat, lon };
}

/**
 * Fetch a JSON payload, preferring `.json.gz` decoded via `DecompressionStream`
 * and falling back gracefully to plain `.json` or pre-decompressed HTTP responses.
 */
async function fetchJsonMaybeGzip<T>(urlBase: string, preferGz: boolean): Promise<T> {
  if (preferGz && typeof DecompressionStream !== 'undefined') {
    try {
      const gzUrl = `${urlBase}.gz`;
      const resp = await fetch(gzUrl);
      if (resp.ok) {
        const contentEncoding = resp.headers.get('content-encoding') ?? '';
        const buf = await resp.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const isGzipMagic = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
        if (!isGzipMagic || contentEncoding.includes('gzip')) {
          return JSON.parse(new TextDecoder().decode(bytes)) as T;
        }
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        const text = await new Response(stream).text();
        return JSON.parse(text) as T;
      }
    } catch {
      // Fall through to plain JSON fetch
    }
  }

  const plainResp = await fetch(urlBase);
  if (!plainResp.ok) {
    throw new Error(`Failed to fetch map asset ${urlBase}: HTTP ${plainResp.status}`);
  }
  return (await plainResp.json()) as T;
}

/**
 * Lazily load vector map and left-hand navigation graph assets.
 * For `prefix === 'world'`, fetches compact `.json.gz` directly (~1.06 MB combined).
 */
export async function loadMapAssets(
  baseUrl: string,
  prefix: 'world' | 'fixture',
): Promise<{ readonly mapData: VectorMapData; readonly navData: NavGraphData }> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const preferGz = prefix === 'world';
  const [mapData, navData] = await Promise.all([
    fetchJsonMaybeGzip<VectorMapData>(`${cleanBase}/${prefix}-map.json`, preferGz),
    fetchJsonMaybeGzip<NavGraphData>(`${cleanBase}/${prefix}-nav.json`, preferGz),
  ]);
  return { mapData, navData };
}
