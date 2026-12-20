import type {
  RadioStation,
  RadioStream,
  StationsManifest,
  StreamCodec,
} from '../contracts/types.ts';

const ALLOWED_CODECS = new Set<StreamCodec>(['aac', 'mp3', 'hls', 'ogg', 'opus']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const ALLOWED_ROOT_KEYS = new Set([
  'version',
  'updated_at',
  'kill_switch',
  'attribution_notice',
  'stations',
]);
const ALLOWED_STATION_KEYS = new Set([
  'id',
  'name',
  'frequency_mhz',
  'tagline',
  'logo_url',
  'wordmark_color',
  'streams',
  'now_playing',
  'enabled',
  'region',
]);
const ALLOWED_STREAM_KEYS = new Set(['url', 'codec', 'bitrate_kbps', 'https', 'cors']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertOnlyKeys(obj: Record<string, unknown>, allowed: Set<string>, ctx: string): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(`Invalid stations manifest (${ctx}): unexpected property "${key}"`);
    }
  }
}

function parseStream(raw: unknown, ctx: string): RadioStream {
  if (!isRecord(raw)) {
    throw new Error(`Invalid stations manifest (${ctx}): stream must be an object`);
  }
  assertOnlyKeys(raw, ALLOWED_STREAM_KEYS, ctx);

  if (typeof raw.url !== 'string' || raw.url.length === 0) {
    throw new Error(`Invalid stations manifest (${ctx}): stream.url must be a non-empty string`);
  }
  try {
    new URL(raw.url);
  } catch {
    throw new Error(`Invalid stations manifest (${ctx}): stream.url is not a valid URI`);
  }

  if (typeof raw.codec !== 'string' || !ALLOWED_CODECS.has(raw.codec as StreamCodec)) {
    throw new Error(`Invalid stations manifest (${ctx}): invalid codec "${String(raw.codec)}"`);
  }
  if (
    raw.bitrate_kbps !== null &&
    (typeof raw.bitrate_kbps !== 'number' ||
      !Number.isInteger(raw.bitrate_kbps) ||
      raw.bitrate_kbps < 16)
  ) {
    throw new Error(`Invalid stations manifest (${ctx}): invalid bitrate_kbps`);
  }
  if (typeof raw.https !== 'boolean') {
    throw new Error(`Invalid stations manifest (${ctx}): stream.https must be boolean`);
  }
  if (typeof raw.cors !== 'boolean') {
    throw new Error(`Invalid stations manifest (${ctx}): stream.cors must be boolean`);
  }

  return {
    url: raw.url,
    codec: raw.codec as StreamCodec,
    bitrate_kbps: raw.bitrate_kbps,
    https: raw.https,
    cors: raw.cors,
  };
}

function parseStation(raw: unknown, idx: number): RadioStation {
  const ctx = `stations[${idx}]`;
  if (!isRecord(raw)) {
    throw new Error(`Invalid stations manifest (${ctx}): station must be an object`);
  }
  assertOnlyKeys(raw, ALLOWED_STATION_KEYS, ctx);

  if (typeof raw.id !== 'string' || raw.id.length === 0) {
    throw new Error(`Invalid stations manifest (${ctx}): id must be a non-empty string`);
  }
  if (typeof raw.name !== 'string' || raw.name.length === 0) {
    throw new Error(`Invalid stations manifest (${ctx}): name must be a non-empty string`);
  }
  if (
    typeof raw.frequency_mhz !== 'number' ||
    !Number.isFinite(raw.frequency_mhz) ||
    raw.frequency_mhz <= 0
  ) {
    throw new Error(`Invalid stations manifest (${ctx}): frequency_mhz must be > 0`);
  }
  if (typeof raw.tagline !== 'string') {
    throw new Error(`Invalid stations manifest (${ctx}): tagline must be a string`);
  }
  if (raw.logo_url !== null && typeof raw.logo_url !== 'string') {
    throw new Error(`Invalid stations manifest (${ctx}): logo_url must be string or null`);
  }
  if (typeof raw.wordmark_color !== 'string' || !HEX_COLOR_RE.test(raw.wordmark_color)) {
    throw new Error(`Invalid stations manifest (${ctx}): wordmark_color must be #RRGGBB`);
  }
  if (!Array.isArray(raw.streams) || raw.streams.length === 0) {
    throw new Error(`Invalid stations manifest (${ctx}): streams must be a non-empty array`);
  }
  if (typeof raw.now_playing !== 'boolean') {
    throw new Error(`Invalid stations manifest (${ctx}): now_playing must be boolean`);
  }
  if (typeof raw.enabled !== 'boolean') {
    throw new Error(`Invalid stations manifest (${ctx}): enabled must be boolean`);
  }
  if (typeof raw.region !== 'string' || raw.region.length === 0) {
    throw new Error(`Invalid stations manifest (${ctx}): region must be a non-empty string`);
  }

  return {
    id: raw.id,
    name: raw.name,
    frequency_mhz: raw.frequency_mhz,
    tagline: raw.tagline,
    logo_url: raw.logo_url,
    wordmark_color: raw.wordmark_color,
    streams: raw.streams.map((s, sIdx) => parseStream(s, `${ctx}.streams[${sIdx}]`)),
    now_playing: raw.now_playing,
    enabled: raw.enabled,
    region: raw.region,
  };
}

/**
 * Strictly parse and validate a stations manifest against frozen contracts/stations.schema.json.
 */
export function parseStationsManifest(raw: unknown): StationsManifest {
  if (!isRecord(raw)) {
    throw new Error('Invalid stations manifest: root must be an object');
  }
  assertOnlyKeys(raw, ALLOWED_ROOT_KEYS, 'root');

  if (typeof raw.version !== 'number' || !Number.isInteger(raw.version) || raw.version < 1) {
    throw new Error('Invalid stations manifest: version must be integer >= 1');
  }
  if (typeof raw.updated_at !== 'string' || Number.isNaN(Date.parse(raw.updated_at))) {
    throw new Error('Invalid stations manifest: updated_at must be an ISO date-time string');
  }
  if (typeof raw.kill_switch !== 'boolean') {
    throw new Error('Invalid stations manifest: kill_switch must be boolean');
  }
  if (typeof raw.attribution_notice !== 'string' || raw.attribution_notice.length === 0) {
    throw new Error('Invalid stations manifest: attribution_notice must be a non-empty string');
  }
  if (!Array.isArray(raw.stations)) {
    throw new Error('Invalid stations manifest: stations must be an array');
  }

  return {
    version: raw.version,
    updated_at: raw.updated_at,
    kill_switch: raw.kill_switch,
    attribution_notice: raw.attribution_notice,
    stations: raw.stations.map((st, idx) => parseStation(st, idx)),
  };
}

/**
 * Filter manifest down to playable stations, respecting global kill_switch,
 * per-station enabled flags, and HTTPS safety (allowing http only when explicitly permitted for local tests).
 */
export function getPlayableStations(
  manifest: StationsManifest,
  options: { readonly allowHttp?: boolean } = {},
): RadioStation[] {
  if (manifest.kill_switch) {
    return [];
  }
  const allowHttp = options.allowHttp ?? false;
  const result: RadioStation[] = [];
  for (const station of manifest.stations) {
    if (!station.enabled) continue;
    const usableStreams = station.streams.filter((stream) => {
      if (allowHttp) return true;
      return stream.https && stream.url.startsWith('https://');
    });
    if (usableStreams.length === 0) continue;
    result.push({
      ...station,
      streams: usableStreams,
    });
  }
  return result;
}

/**
 * Fetch and parse the runtime stations manifest with short cache semantics.
 */
export async function fetchStationsManifest(
  url = '/stations.json',
  options: { readonly fetchImpl?: typeof fetch } = {},
): Promise<StationsManifest> {
  const f = options.fetchImpl ?? fetch;
  const res = await f(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to fetch stations manifest (${res.status}): ${url}`);
  }
  const json: unknown = await res.json();
  return parseStationsManifest(json);
}
