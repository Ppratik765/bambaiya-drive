import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { describe, expect, it } from 'vitest';
import type { CityConfig } from '../src/contracts/index.ts';
import {
  latLonToLocal,
  latLonToUtm,
  localToLatLon,
  tileToBounds,
  tileToWorldCenter,
  worldToTile,
} from '../src/core/geo.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../..');
const MUMBAI_YAML_PATH = path.join(REPO_ROOT, 'cities', 'mumbai.yaml');
const SAMPLE_POINTS_PATH = path.join(REPO_ROOT, 'contracts', 'examples', 'geo-sample-points.json');

const GATEWAY_LAT = 18.922;
const GATEWAY_LON = 72.8347;

interface GeoSamplePoint {
  id: string;
  lat: number;
  lon: number;
  easting_m: number;
  northing_m: number;
  local_x: number;
  local_z: number;
  tx: number;
  tz: number;
}

interface GeoSampleTable {
  crs: string;
  tile_size_m: number;
  origin: {
    lat: number;
    lon: number;
    utm_easting: number;
    utm_northing: number;
  };
  points: GeoSamplePoint[];
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 6_371_000;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

describe('geo transforms and tile addressing', () => {
  const city = yaml.load(fs.readFileSync(MUMBAI_YAML_PATH, 'utf-8')) as CityConfig;

  it('round-trips bbox corners and Gateway of India within 1 m', () => {
    const { bbox, origin, crs } = city;

    expect(GATEWAY_LAT).toBeGreaterThan(bbox.south);
    expect(GATEWAY_LAT).toBeLessThan(bbox.north);
    expect(GATEWAY_LON).toBeGreaterThan(bbox.west);
    expect(GATEWAY_LON).toBeLessThan(bbox.east);

    const points: Array<[string, number, number]> = [
      ['sw', bbox.south, bbox.west],
      ['se', bbox.south, bbox.east],
      ['nw', bbox.north, bbox.west],
      ['ne', bbox.north, bbox.east],
      ['gateway', GATEWAY_LAT, GATEWAY_LON],
    ];

    for (const [label, lat, lon] of points) {
      const local = latLonToLocal(lat, lon, origin.lat, origin.lon, 12.5, crs);
      expect(local.y).toBe(12.5);
      const roundTrip = localToLatLon(local.x, local.z, origin.lat, origin.lon, crs);
      const errM = haversineMeters(lat, lon, roundTrip.lat, roundTrip.lon);
      expect(errM, `${label} round-trip error`).toBeLessThan(1.0);
    }
  });

  it('uses x=east, y=up, z=south and floors tile coordinates accurately', () => {
    const { origin, crs } = city;
    const north = latLonToLocal(origin.lat + 0.01, origin.lon, origin.lat, origin.lon, 0, crs);
    const east = latLonToLocal(origin.lat, origin.lon + 0.01, origin.lat, origin.lon, 0, crs);

    expect(north.z).toBeLessThan(-500);
    expect(Math.abs(north.x)).toBeLessThan(50);
    expect(east.x).toBeGreaterThan(500);
    expect(Math.abs(east.z)).toBeLessThan(50);

    expect(worldToTile(0, 0, 256)).toEqual({ tx: 0, tz: 0 });
    expect(worldToTile(255.99, 255.99, 256)).toEqual({ tx: 0, tz: 0 });
    expect(worldToTile(256, -0.01, 256)).toEqual({ tx: 1, tz: -1 });

    expect(tileToBounds(-2, 3, 256)).toEqual({
      tx: -2,
      tz: 3,
      minX: -512,
      maxX: -256,
      minZ: 768,
      maxZ: 1024,
    });
    expect(tileToWorldCenter(-2, 3, 256)).toEqual({ x: -384, z: 896 });
  });

  it('agrees with Python pyproj reference sample points within 0.01 m', () => {
    const table = JSON.parse(fs.readFileSync(SAMPLE_POINTS_PATH, 'utf-8')) as GeoSampleTable;

    for (const pt of table.points) {
      const utm = latLonToUtm(pt.lat, pt.lon, table.crs);
      const local = latLonToLocal(pt.lat, pt.lon, table.origin.lat, table.origin.lon, 0, table.crs);
      const tile = worldToTile(local.x, local.z, table.tile_size_m);

      expect(Math.abs(utm.easting - pt.easting_m)).toBeLessThan(0.01);
      expect(Math.abs(utm.northing - pt.northing_m)).toBeLessThan(0.01);
      expect(Math.abs(local.x - pt.local_x)).toBeLessThan(0.01);
      expect(Math.abs(local.z - pt.local_z)).toBeLessThan(0.01);
      expect(tile).toEqual({ tx: pt.tx, tz: pt.tz });
    }
  });
});
