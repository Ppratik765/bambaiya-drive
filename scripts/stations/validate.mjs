#!/usr/bin/env node
/**
 * Pure Node radio stream validator CLI (zero external/native dependencies).
 *
 * Tests each candidate stream in scripts/stations/candidates.json for:
 * - HTTPS (drops plain HTTP from active default manifest due to mixed-content)
 * - Redirect chain (up to 5 hops; catches HTTPS -> HTTP downgrades)
 * - Content-Type and normalized codec
 * - CORS headers (Origin: https://bambaiya-drive.example)
 * - ICY metadata headers (Icy-MetaData: 1)
 * - HLS manifest sanity (#EXTM3U + variant/segment probe)
 * - Time-to-first-bytes (TTFB)
 *
 * Writes:
 * - web/public/stations.json (strictly matching frozen contracts/stations.schema.json)
 * - docs/reports/stations.md (full pass/fail table, metadata, geoblocking disclaimer)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..');

const DEFAULT_CANDIDATES_PATH = path.join(SCRIPT_DIR, 'candidates.json');
const DEFAULT_OUT_MANIFEST = path.join(REPO_ROOT, 'web', 'public', 'stations.json');
const DEFAULT_OUT_REPORT = path.join(REPO_ROOT, 'docs', 'reports', 'stations.md');

const USER_AGENT = 'BambaiyaDriveStationValidator/0.1 (+https://bambaiya-drive.example)';
const DEFAULT_ORIGIN = 'https://bambaiya-drive.example';
const MAX_REDIRECTS = 5;
const REQUEST_TIMEOUT_MS = 10000;
const ALLOWED_CODECS = new Set(['aac', 'mp3', 'hls', 'ogg', 'opus']);

function parseArgs(argv) {
  const opts = {
    candidates: DEFAULT_CANDIDATES_PATH,
    outManifest: DEFAULT_OUT_MANIFEST,
    outReport: DEFAULT_OUT_REPORT,
    dryRun: false,
    timeoutMs: REQUEST_TIMEOUT_MS,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg.startsWith('--candidates=')) {
      opts.candidates = path.resolve(arg.slice('--candidates='.length));
    } else if (arg.startsWith('--out=')) {
      opts.outManifest = path.resolve(arg.slice('--out='.length));
    } else if (arg.startsWith('--report=')) {
      opts.outReport = path.resolve(arg.slice('--report='.length));
    } else if (arg.startsWith('--timeout-ms=')) {
      const parsed = Number(arg.slice('--timeout-ms='.length));
      if (Number.isFinite(parsed) && parsed > 0) opts.timeoutMs = parsed;
    }
  }
  return opts;
}

function isCorsAllowed(acaoHeader, origin) {
  if (!acaoHeader) return false;
  const trimmed = acaoHeader.trim();
  if (trimmed === '*') return true;
  return trimmed.split(',').some((v) => v.trim().toLowerCase() === origin.toLowerCase());
}

function detectCodec(urlStr, contentType, hintCodec) {
  const ct = (contentType || '').toLowerCase();
  const u = (urlStr || '').toLowerCase();
  if (ct.includes('mpegurl') || ct.includes('x-mpegurl') || u.includes('.m3u8')) return 'hls';
  if (ct.includes('audio/aac') || ct.includes('audio/aacp') || ct.includes('mp4a')) return 'aac';
  if (ct.includes('audio/mpeg') || ct.includes('audio/mp3')) return 'mp3';
  if (ct.includes('audio/opus')) return 'opus';
  if (ct.includes('audio/ogg') || ct.includes('application/ogg')) return 'ogg';
  if (hintCodec && ALLOWED_CODECS.has(hintCodec)) return hintCodec;
  return 'mp3';
}

function isPlausibleStreamContentType(contentType, urlStr) {
  const ct = (contentType || '').toLowerCase();
  const u = (urlStr || '').toLowerCase();
  if (
    ct.includes('audio/') ||
    ct.includes('mpegurl') ||
    ct.includes('x-mpegurl') ||
    ct.includes('application/ogg') ||
    ct.includes('application/octet-stream')
  ) {
    return true;
  }
  if (u.includes('.m3u8') || u.includes('.mp3') || u.includes('.aac') || u.includes('.ogg')) {
    return ct === '' || !ct.includes('text/html');
  }
  return false;
}

async function fetchFollowingRedirects(initialUrl, origin, timeoutMs) {
  const redirects = [];
  let currentUrl = initialUrl;
  const startMs = performance.now();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);
    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': USER_AGENT,
          Origin: origin,
          'Icy-MetaData': '1',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        await response.body?.cancel().catch(() => {});
        clearTimeout(timer);
        if (!location) {
          return {
            ok: false,
            error: `HTTP ${response.status} without Location header`,
            finalUrl: currentUrl,
            redirects,
            ttfbMs: Math.round(performance.now() - startMs),
          };
        }
        const nextUrl = new URL(location, currentUrl).toString();
        redirects.push(nextUrl);
        currentUrl = nextUrl;
        continue;
      }

      return {
        ok: response.ok,
        status: response.status,
        response,
        controller,
        timer,
        finalUrl: currentUrl,
        redirects,
        startMs,
      };
    } catch (err) {
      clearTimeout(timer);
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        finalUrl: currentUrl,
        redirects,
        ttfbMs: Math.round(performance.now() - startMs),
      };
    }
  }

  return {
    ok: false,
    error: `Too many redirects (>${MAX_REDIRECTS})`,
    finalUrl: currentUrl,
    redirects,
    ttfbMs: Math.round(performance.now() - startMs),
  };
}

async function readFirstChunk(response, maxBytes = 1024) {
  const reader = response.body?.getReader();
  if (!reader) return { bytes: 0, text: '' };
  let total = 0;
  const chunks = [];
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      total += value.byteLength;
      chunks.push(value);
      if (maxBytes <= 1024) break;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return { bytes: total, text: merged.toString('utf8') };
}

async function readFullTextCapped(response, maxBytes = 65536) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  let total = 0;
  const chunks = [];
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      total += value.byteLength;
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

function firstNonCommentLine(m3uText) {
  for (const raw of m3uText.split(/\r?\n/)) {
    const line = raw.trim();
    if (line && !line.startsWith('#')) return line;
  }
  return null;
}

async function validateHlsManifest(initialManifestUrl, manifestText, origin, timeoutMs) {
  if (!manifestText.trimStart().startsWith('#EXTM3U')) {
    return { ok: false, reason: 'Missing #EXTM3U header' };
  }

  let targetUrl = firstNonCommentLine(manifestText);
  if (!targetUrl) {
    return { ok: false, reason: 'HLS playlist has no variant/segment entries' };
  }
  const resolved = new URL(targetUrl, initialManifestUrl).toString();
  if (!resolved.startsWith('https://')) {
    return { ok: false, reason: `HLS references non-HTTPS child: ${resolved}` };
  }

  const childRes = await fetchFollowingRedirects(resolved, origin, timeoutMs);
  if (!childRes.ok || !childRes.response) {
    return {
      ok: false,
      reason: `HLS child failed (${childRes.status ?? childRes.error ?? 'unknown'})`,
      childCors: false,
    };
  }

  const childCors = isCorsAllowed(
    childRes.response.headers.get('access-control-allow-origin'),
    origin,
  );
  const childCt = childRes.response.headers.get('content-type') || '';

  try {
    if (childCt.toLowerCase().includes('mpegurl') || resolved.includes('.m3u8')) {
      const childText = await readFullTextCapped(childRes.response, 32768);
      if (!childText.trimStart().startsWith('#EXTM3U')) {
        return { ok: false, reason: 'HLS variant playlist missing #EXTM3U', childCors };
      }
      const segLine = firstNonCommentLine(childText);
      if (!segLine) {
        return { ok: false, reason: 'HLS variant playlist has no media segments', childCors };
      }
      const segUrl = new URL(segLine, childRes.finalUrl).toString();
      if (!segUrl.startsWith('https://')) {
        return { ok: false, reason: `HLS segment is non-HTTPS: ${segUrl}`, childCors };
      }
      const segRes = await fetchFollowingRedirects(segUrl, origin, timeoutMs);
      if (!segRes.ok || !segRes.response) {
        return {
          ok: false,
          reason: `HLS segment probe failed (${segRes.status ?? segRes.error ?? 'unknown'})`,
          childCors: false,
        };
      }
      try {
        const segCors = isCorsAllowed(
          segRes.response.headers.get('access-control-allow-origin'),
          origin,
        );
        const segChunk = await readFirstChunk(segRes.response, 512);
        if (segChunk.bytes === 0) {
          return { ok: false, reason: 'HLS segment returned 0 bytes', childCors: false };
        }
        return {
          ok: true,
          reason: 'master->variant->segment OK',
          childCors: childCors && segCors,
        };
      } finally {
        clearTimeout(segRes.timer);
      }
    }

    const chunk = await readFirstChunk(childRes.response, 512);
    if (chunk.bytes === 0) {
      return { ok: false, reason: 'HLS first segment returned 0 bytes', childCors: false };
    }
    return { ok: true, reason: 'media playlist->segment OK', childCors };
  } finally {
    clearTimeout(childRes.timer);
  }
}

async function validateStream(stream, origin, timeoutMs) {
  const isHttpsInitial = stream.url.startsWith('https://');
  const result = {
    url: stream.url,
    finalUrl: stream.url,
    redirects: 0,
    https: isHttpsInitial,
    status: null,
    contentType: null,
    codec: stream.codec,
    bitrate_kbps: stream.bitrate_kbps ?? null,
    cors: false,
    corsHeader: null,
    icy: false,
    icyName: null,
    hlsStatus: null,
    ttfbMs: null,
    passed: false,
    reason: '',
  };

  if (!isHttpsInitial) {
    result.reason = 'Dropped: plain HTTP stream (mixed-content blocked on HTTPS page)';
    return result;
  }

  const fetched = await fetchFollowingRedirects(stream.url, origin, timeoutMs);
  result.finalUrl = fetched.finalUrl;
  result.redirects = fetched.redirects.length;
  result.https = fetched.finalUrl.startsWith('https://');
  result.status = fetched.status ?? null;

  if (!fetched.ok || !fetched.response) {
    result.ttfbMs = fetched.ttfbMs ?? null;
    result.reason = fetched.status ? `HTTP ${fetched.status}` : `Fetch error: ${fetched.error}`;
    return result;
  }

  try {
    if (!result.https) {
      await fetched.response.body?.cancel().catch(() => {});
      result.reason = 'Dropped: redirected from HTTPS to plain HTTP';
      return result;
    }

    const headers = fetched.response.headers;
    result.contentType = headers.get('content-type');
    result.corsHeader = headers.get('access-control-allow-origin');
    const rootCors = isCorsAllowed(result.corsHeader, origin);
    result.icyName = headers.get('icy-name');
    result.icy = Boolean(
      headers.get('icy-metaint') || headers.get('icy-name') || headers.get('icy-br'),
    );
    const icyBr = Number(headers.get('icy-br'));
    if (Number.isFinite(icyBr) && icyBr >= 16) {
      result.bitrate_kbps = Math.round(icyBr);
    }

    result.codec = detectCodec(result.finalUrl, result.contentType, stream.codec);
    if (!ALLOWED_CODECS.has(result.codec)) {
      result.codec = 'mp3';
    }

    if (!isPlausibleStreamContentType(result.contentType, result.finalUrl)) {
      await fetched.response.body?.cancel().catch(() => {});
      result.reason = `Unexpected Content-Type: ${result.contentType || '(none)'}`;
      return result;
    }

    if (result.codec === 'hls') {
      const manifestText = await readFullTextCapped(fetched.response, 65536);
      result.ttfbMs = Math.round(performance.now() - fetched.startMs);
      const hlsCheck = await validateHlsManifest(
        result.finalUrl,
        manifestText,
        origin,
        timeoutMs,
      );
      result.hlsStatus = hlsCheck.reason;
      result.cors = rootCors && (hlsCheck.childCors ?? rootCors);
      result.passed = hlsCheck.ok;
      result.reason = hlsCheck.ok ? 'OK (HLS)' : `HLS invalid: ${hlsCheck.reason}`;
      return result;
    }

    const chunk = await readFirstChunk(fetched.response, 1024);
    result.ttfbMs = Math.round(performance.now() - fetched.startMs);
    if (chunk.bytes === 0) {
      result.reason = 'Stream returned 0 bytes';
      return result;
    }
    result.cors = rootCors;
    result.passed = true;
    result.reason = 'OK';
    return result;
  } finally {
    clearTimeout(fetched.timer);
  }
}

function assertValidManifestShape(manifest) {
  const allowedRoot = new Set([
    'version',
    'updated_at',
    'kill_switch',
    'attribution_notice',
    'stations',
  ]);
  for (const key of Object.keys(manifest)) {
    if (!allowedRoot.has(key)) throw new Error(`Unexpected root key in stations.json: ${key}`);
  }
  const allowedStation = new Set([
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
  const allowedStream = new Set(['url', 'codec', 'bitrate_kbps', 'https', 'cors']);
  for (const st of manifest.stations) {
    for (const key of Object.keys(st)) {
      if (!allowedStation.has(key)) throw new Error(`Unexpected station key: ${key}`);
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(st.wordmark_color)) {
      throw new Error(`Invalid wordmark_color for ${st.id}: ${st.wordmark_color}`);
    }
    if (!Array.isArray(st.streams) || st.streams.length < 1) {
      throw new Error(`Station ${st.id} must have at least 1 stream`);
    }
    for (const sr of st.streams) {
      for (const key of Object.keys(sr)) {
        if (!allowedStream.has(key)) throw new Error(`Unexpected stream key: ${key}`);
      }
      if (!ALLOWED_CODECS.has(sr.codec)) {
        throw new Error(`Invalid codec for ${st.id}: ${sr.codec}`);
      }
      if (sr.bitrate_kbps !== null && (!Number.isInteger(sr.bitrate_kbps) || sr.bitrate_kbps < 16)) {
        throw new Error(`Invalid bitrate_kbps for ${st.id}: ${sr.bitrate_kbps}`);
      }
    }
  }
}

function escapeMd(value) {
  return String(value ?? '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function buildReportMarkdown({
  validatedAt,
  origin,
  stationReports,
  activeStations,
  mumbaiFmPassCount,
  indiePassCount,
}) {
  const lines = [];
  lines.push('# Radio Stations Validation Report');
  lines.push('');
  lines.push(`- **Validated on:** \`${validatedAt}\``);
  lines.push(`- **Test Origin header:** \`${origin}\``);
  lines.push(`- **Active HTTPS stations in \`web/public/stations.json\`:** **${activeStations.length}** (${mumbaiFmPassCount} Mumbai FM, ${indiePassCount} independent/CC)`);
  lines.push('- **Plain-HTTP policy:** Dropped from the active default manifest (mixed-content blocked on HTTPS pages).');
  lines.push('- **Geoblocking disclaimer:** Validation ran from this machine\'s network only. Geoblocking from other countries/regions is **untested**.');
  lines.push('- **Schema note:** `contracts/stations.schema.json` sets `additionalProperties: false` and is frozen, so `validated_on`, TTFB, and source URLs are recorded in this report rather than inside `stations.json` (see `docs/decisions/ADR-0007-radio-audio.md`).');
  lines.push('');
  lines.push('## Summary Table');
  lines.push('');
  lines.push('| Station | Freq (MHz) | Category | Result | Codec | HTTPS | CORS | ICY | TTFB (ms) | Reason / Notes |');
  lines.push('|---|---:|---|---|---|---|---|---|---:|---|');

  for (const sr of stationReports) {
    const pass = sr.bestStream;
    const statusLabel = pass ? 'PASS' : 'FAIL';
    const codec = pass ? pass.codec : '-';
    const https = pass ? (pass.https ? 'yes' : 'no') : sr.streamResults.some((r) => r.https) ? 'yes' : 'no';
    const cors = pass ? (pass.cors ? 'yes' : 'no') : '-';
    const icy = pass ? (pass.icy ? 'yes' : 'no') : '-';
    const ttfb = pass && pass.ttfbMs !== null ? pass.ttfbMs : '-';
    const reason = pass
      ? pass.hlsStatus
        ? `OK (${pass.hlsStatus})`
        : 'OK'
      : sr.streamResults.length === 0
        ? sr.candidate.notes
        : sr.streamResults.map((r) => r.reason).join('; ');
    lines.push(
      `| ${escapeMd(sr.candidate.name)} | ${sr.candidate.frequency_mhz.toFixed(1)} | ${sr.candidate.category} | **${statusLabel}** | ${codec} | ${https} | ${cors} | ${icy} | ${ttfb} | ${escapeMd(reason)} |`,
    );
  }

  lines.push('');
  lines.push('## Failed / Unavailable Mumbai FM Stations');
  lines.push('');
  const failedMumbai = stationReports.filter(
    (s) => s.candidate.category === 'mumbai_fm' && !s.bestStream,
  );
  if (failedMumbai.length === 0) {
    lines.push('All candidate Mumbai FM stations passed HTTPS validation.');
  } else {
    for (const s of failedMumbai) {
      const reasons =
        s.streamResults.length > 0
          ? s.streamResults.map((r) => `\`${r.url}\` -> ${r.reason}`).join('; ')
          : 'No un-tokenized public HTTPS stream endpoint located.';
      lines.push(`- **${s.candidate.name} (${s.candidate.frequency_mhz.toFixed(1)} FM):** ${s.candidate.notes} (${reasons})`);
    }
  }

  lines.push('');
  lines.push('## Per-Stream Probe Details & Source Provenance');
  lines.push('');
  lines.push('| Station | Stream URL | Status | Content-Type | CORS Header | Redirects | TTFB (ms) | Result | Source URL |');
  lines.push('|---|---|---|---|---|---:|---:|---|---|');
  for (const sr of stationReports) {
    if (sr.streamResults.length === 0) {
      lines.push(
        `| ${escapeMd(sr.candidate.name)} | _(none)_ | - | - | - | 0 | - | NO_URL | ${escapeMd(sr.candidate.source_url)} |`,
      );
      continue;
    }
    for (const r of sr.streamResults) {
      lines.push(
        `| ${escapeMd(sr.candidate.name)} | \`${escapeMd(r.url)}\` | ${r.status ?? '-'} | ${escapeMd(r.contentType ?? '-')} | ${escapeMd(r.corsHeader ?? '(none)')} | ${r.redirects} | ${r.ttfbMs ?? '-'} | ${r.passed ? 'PASS' : `FAIL: ${escapeMd(r.reason)}`} | ${escapeMd(sr.candidate.source_url)} |`,
      );
    }
  }

  lines.push('');
  lines.push('## Legal Reminder (`docs/PLAN.md` §4.6)');
  lines.push('');
  lines.push('- Third-party live broadcasts belong to their respective broadcasters and rights holders.');
  lines.push('- Bambaiya Drive streams directly from broadcasters\' public endpoints and never records or re-broadcasts audio.');
  lines.push('- Neutral typographic wordmark discs are rendered by default (`use_logos = false`); no station logos are bundled.');
  lines.push('- Global `kill_switch` and per-station `enabled` flags in `web/public/stations.json` allow instant disabling without redeploying the app.');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const raw = JSON.parse(fs.readFileSync(opts.candidates, 'utf8'));
  const origin = raw.origin || DEFAULT_ORIGIN;
  const validatedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  console.log(`Validating ${raw.candidates.length} candidate stations (origin: ${origin})...`);

  const stationReports = [];
  const activeStations = [];
  let mumbaiFmPassCount = 0;
  let indiePassCount = 0;

  for (const candidate of raw.candidates) {
    const streamResults = [];
    const passedStreams = [];

    for (const stream of candidate.streams || []) {
      process.stdout.write(`  Probing ${candidate.name} -> ${stream.url} ... `);
      const res = await validateStream(stream, origin, opts.timeoutMs);
      streamResults.push(res);
      if (res.passed) {
        passedStreams.push({
          url: res.finalUrl,
          codec: res.codec,
          bitrate_kbps: res.bitrate_kbps,
          https: res.https,
          cors: res.cors,
        });
        console.log(`PASS (${res.codec}, cors=${res.cors}, ${res.ttfbMs}ms)`);
      } else {
        console.log(`FAIL (${res.reason})`);
      }
    }

    const bestStream = streamResults.find((r) => r.passed) || null;
    stationReports.push({ candidate, streamResults, bestStream });

    if (passedStreams.length > 0) {
      if (candidate.category === 'mumbai_fm') mumbaiFmPassCount += 1;
      else indiePassCount += 1;

      activeStations.push({
        id: candidate.id,
        name: candidate.name,
        frequency_mhz: candidate.frequency_mhz,
        tagline: candidate.tagline,
        logo_url: null,
        wordmark_color: candidate.wordmark_color,
        streams: passedStreams,
        now_playing: Boolean(candidate.now_playing),
        enabled: true,
        region: candidate.region,
      });
    }
  }

  const manifest = {
    version: raw.version || 1,
    updated_at: validatedAt,
    kill_switch: false,
    attribution_notice:
      raw.attribution_notice ||
      'Audio streams belong to their respective broadcasters and rights holders.',
    stations: activeStations,
  };

  assertValidManifestShape(manifest);

  const reportMd = buildReportMarkdown({
    validatedAt,
    origin,
    stationReports,
    activeStations,
    mumbaiFmPassCount,
    indiePassCount,
  });

  if (!opts.dryRun) {
    fs.mkdirSync(path.dirname(opts.outManifest), { recursive: true });
    fs.writeFileSync(opts.outManifest, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    fs.mkdirSync(path.dirname(opts.outReport), { recursive: true });
    fs.writeFileSync(opts.outReport, reportMd, 'utf8');
  }

  console.log('');
  console.log(
    `Done: ${activeStations.length} active HTTPS stations (${mumbaiFmPassCount} Mumbai FM, ${indiePassCount} independent/CC).`,
  );
  if (!opts.dryRun) {
    console.log(`  Manifest: ${opts.outManifest}`);
    console.log(`  Report:   ${opts.outReport}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
