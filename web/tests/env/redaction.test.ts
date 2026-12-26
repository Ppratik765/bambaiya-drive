import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const REDACT_PATH = path.join(REPO_ROOT, 'cities', 'mumbai', 'redact.yaml');
const PLACES_PATH = path.join(REPO_ROOT, 'web', 'public', 'env', 'data', 'places.json');
const MANIFEST_PATH = path.join(REPO_ROOT, 'web', 'public', 'env', 'data', 'env-manifest.json');

interface RedactZone {
  id: string;
  polygon_wgs84: Array<[number, number]>;
}

interface RedactYaml {
  zones: RedactZone[];
}

interface EnvManifest {
  city_origin: [number, number];
  redact_zones: number;
  redacted_places_removed: number;
  redacted_buildings_anonymized: number;
}

/**
 * Forward WGS84 -> UTM Zone 43N (EPSG:32643) transverse Mercator projection,
 * matching `third_party/flyaroundbkk/js/place.js`.
 */
function wgs84ToUtm43N(lon: number, lat: number): [number, number] {
  const R = Math.PI / 180;
  const A = 6378137;
  const F = 1 / 298.257223563;
  const E2 = F * (2 - F);
  const K = 0.9996;
  const midLon = 43 * 6 - 183; // 75 E
  const p = lat * R;
  const l = (lon - midLon) * R;
  const ep = E2 / (1 - E2);
  const N = A / Math.sqrt(1 - E2 * Math.sin(p) ** 2);
  const t = Math.tan(p) ** 2;
  const c = ep * Math.cos(p) ** 2;
  const a = l * Math.cos(p);
  const M =
    A *
    ((1 - E2 / 4 - (3 * E2 * E2) / 64 - (5 * E2 ** 3) / 256) * p -
      ((3 * E2) / 8 + (3 * E2 * E2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * p) +
      ((15 * E2 * E2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * p) -
      ((35 * E2 ** 3) / 3072) * Math.sin(6 * p));
  const east =
    K *
      N *
      (a + ((1 - t + c) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * c - 58 * ep) * a ** 5) / 120) +
    500000;
  const north =
    K *
    (M +
      N *
        Math.tan(p) *
        ((a * a) / 2 +
          ((5 - t + 9 * c + 4 * c * c) * a ** 4) / 24 +
          ((61 - 58 * t + t * t + 600 * c - 330 * ep) * a ** 6) / 720));
  return [east, north];
}

function pointInRing(
  px: number,
  py: number,
  ring: ReadonlyArray<readonly [number, number]>,
): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const pi = ring[i];
    const pj = ring[j];
    if (!pi || !pj) continue;
    const xi = pi[0];
    const yi = pi[1];
    const xj = pj[0];
    const yj = pj[1];
    const intersects = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

describe('env redaction', () => {
  it('detects inline fixture points inside a polygon and excludes outside points', () => {
    const square: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ];
    expect(pointInRing(5, 5, square)).toBe(true);
    expect(pointInRing(15, 5, square)).toBe(false);
  });

  it('loads all 26 redact.yaml zones and ensures 0 place names fall inside any zone', () => {
    const doc = yaml.load(fs.readFileSync(REDACT_PATH, 'utf-8')) as RedactYaml;
    expect(doc.zones.length).toBe(26);

    const utmRings = doc.zones.map((z) => ({
      id: z.id,
      ring: z.polygon_wgs84.map(([lon, lat]) => wgs84ToUtm43N(lon, lat)),
    }));

    if (!fs.existsSync(PLACES_PATH) || !fs.existsSync(MANIFEST_PATH)) {
      return;
    }

    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8')) as EnvManifest;
    const [ox, oy] = manifest.city_origin;
    const places = JSON.parse(fs.readFileSync(PLACES_PATH, 'utf-8')) as Array<
      [string, string, number, number, number, string]
    >;

    const violations: string[] = [];
    for (const entry of places) {
      const ux = ox + entry[2];
      const uy = oy + entry[3];
      for (const z of utmRings) {
        if (pointInRing(ux, uy, z.ring)) {
          violations.push(`${entry[0]} inside ${z.id}`);
        }
      }
    }
    expect(violations).toEqual([]);
    expect(manifest.redact_zones).toBe(26);
    expect(manifest.redacted_buildings_anonymized).toBeGreaterThan(0);
  });
});
