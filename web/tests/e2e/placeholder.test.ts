import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import type { TileManifest } from '../../src/contracts/types.ts';
import { CAMERA_BOOKMARKS, MUMBAI_CONFIG } from '../../src/core/cityConfig.ts';
import { tileToWorldCenter } from '../../src/core/geo.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../../..');
const SCHEMA_PATH = path.join(REPO_ROOT, 'contracts', 'tile-manifest.schema.json');
const EXAMPLE_PATH = path.join(REPO_ROOT, 'contracts', 'examples', 'tile-manifest.example.json');
const FIXTURE_DIR = path.join(REPO_ROOT, 'web', 'public', 'world-fixture');
const FIXTURE_MANIFEST_PATH = path.join(FIXTURE_DIR, 'manifest.json');

const MAX_FIXTURE_TOTAL_BYTES = 5 * 1024 * 1024;
const MAX_START_RING_BYTES = 25 * 1024 * 1024;

function walkDirectoryBytes(dirPath: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += walkDirectoryBytes(full);
    } else if (entry.isFile()) {
      total += fs.statSync(full).size;
    }
  }
  return total;
}

function sha256File(filePath: string): string {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

describe('M2 e2e / fixture smoke invariants', () => {
  it('validates tile-manifest example and Mumbai config invariants', () => {
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    addFormats(ajv);
    const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf-8')) as Record<string, unknown>;
    const example = JSON.parse(fs.readFileSync(EXAMPLE_PATH, 'utf-8')) as TileManifest;

    const validate = ajv.compile(schema);
    expect(validate(example), ajv.errorsText(validate.errors)).toBe(true);
    expect(example.traffic_side).toBe('left');
    expect(example.tile_size_m).toBe(256);

    expect(MUMBAI_CONFIG.trafficSide).toBe('left');
    expect(MUMBAI_CONFIG.tileSizeM).toBe(256);
    expect(MUMBAI_CONFIG.qualityPresets.low.renderScale).toBe(0.75);
    expect(Object.keys(CAMERA_BOOKMARKS).sort()).toEqual([
      'csmt',
      'flora-fountain',
      'gateway',
      'haji-ali',
      'kemps-flyover',
      'marine-drive-night',
      'marine-drive-sunset',
      'oval-maidan',
      'queens-necklace',
      'racecourse',
      'rajabai-highcourt',
      'taj',
      'wankhede',
      'worli-seaface',
    ]);
  });

  it('validates baked world-fixture manifest, sizes, hashes, and BDIN headers when present', () => {
    if (!fs.existsSync(FIXTURE_MANIFEST_PATH)) {
      return;
    }

    const totalFixtureBytes = walkDirectoryBytes(FIXTURE_DIR);
    expect(totalFixtureBytes).toBeGreaterThan(0);
    expect(totalFixtureBytes).toBeLessThanOrEqual(MAX_FIXTURE_TOTAL_BYTES);

    const ajv = new Ajv2020({ allErrors: true, strict: true });
    addFormats(ajv);
    const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf-8')) as Record<string, unknown>;
    const manifest = JSON.parse(fs.readFileSync(FIXTURE_MANIFEST_PATH, 'utf-8')) as TileManifest;

    const validate = ajv.compile(schema);
    expect(validate(manifest), ajv.errorsText(validate.errors)).toBe(true);
    expect(manifest.traffic_side).toBe('left');
    expect(manifest.tiles.length).toBeGreaterThan(0);

    const [gwX, , gwZ] = CAMERA_BOOKMARKS.gateway.position;
    let startRingBytes = 0;

    for (const tile of manifest.tiles) {
      const center = tileToWorldCenter(tile.tx, tile.tz, manifest.tile_size_m);
      const distToGateway = Math.hypot(center.x - gwX, center.z - gwZ);
      const inStartRing = distToGateway <= MUMBAI_CONFIG.qualityPresets.low.drawDistanceM;

      for (const lodKey of ['l0', 'l1', 'l2'] as const) {
        const lodPayload = tile.lods[lodKey];
        if (!lodPayload) continue;
        if (inStartRing && lodKey === 'l0') {
          startRingBytes += lodPayload.total_bytes;
        }
        for (const fileEntry of lodPayload.files) {
          const fullPath = path.join(FIXTURE_DIR, fileEntry.path);
          expect(fs.existsSync(fullPath), `Missing ${fileEntry.path}`).toBe(true);
          const stat = fs.statSync(fullPath);
          expect(stat.size, `Byte mismatch for ${fileEntry.path}`).toBe(fileEntry.bytes);
          expect(sha256File(fullPath), `SHA256 mismatch for ${fileEntry.path}`).toBe(
            fileEntry.sha256,
          );

          if (
            fileEntry.kind === 'trees_bin' ||
            fileEntry.kind === 'lamps_bin' ||
            fileEntry.kind === 'props_bin'
          ) {
            const buf = fs.readFileSync(fullPath);
            expect(buf.byteLength).toBeGreaterThanOrEqual(16);
            expect(buf.subarray(0, 4).toString('ascii')).toBe('BDIN');
            expect(buf.readUInt16LE(4)).toBe(1);
            expect(buf.readUInt16LE(6)).toBe(24);
            const count = buf.readUInt32LE(8);
            expect(buf.byteLength).toBe(16 + count * 24);
          }
        }
      }
    }

    expect(startRingBytes).toBeLessThanOrEqual(MAX_START_RING_BYTES);
  }, 15_000);
});
