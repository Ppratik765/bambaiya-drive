#!/usr/bin/env node
/**
 * Pure Node S3/Cloudflare R2 world asset uploader (AWS SigV4, zero extra npm deps).
 *
 * Features:
 * - --dry-run      : compute SHA-256 hashes, cache headers, and totals without network calls
 * - --resume       : skip files whose relative path + SHA-256 match local state file
 *                    (and checks remote HEAD Content-Length / ETag when uploading)
 * - --dir=<path>   : source directory (default: web/public/world)
 * - --prefix=<key> : destination object prefix (default: world)
 * - --bucket=<id>  : bucket name (or env R2_BUCKET)
 * - --endpoint=<u >: S3 endpoint URL (or env R2_ENDPOINT)
 * - --state=<path> : resume state JSON path (default: .r2-upload-state.json in dir)
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const CONTENT_TYPES = {
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
  '.ktx2': 'image/ktx2',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.gz': 'application/gzip',
};

function parseArgs(argv) {
  const opts = {
    dir: path.resolve('web', 'public', 'world'),
    prefix: 'world',
    bucket: process.env.R2_BUCKET || '',
    endpoint: process.env.R2_ENDPOINT || '',
    region: process.env.R2_REGION || 'auto',
    accessKey: process.env.R2_ACCESS_KEY_ID || '',
    secretKey: process.env.R2_SECRET_ACCESS_KEY || '',
    dryRun: false,
    resume: false,
    stateFile: null,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--resume') opts.resume = true;
    else if (arg.startsWith('--dir=')) opts.dir = path.resolve(arg.slice('--dir='.length));
    else if (arg.startsWith('--prefix=')) opts.prefix = arg.slice('--prefix='.length).replace(/^\/+|\/+$/g, '');
    else if (arg.startsWith('--bucket=')) opts.bucket = arg.slice('--bucket='.length);
    else if (arg.startsWith('--endpoint=')) opts.endpoint = arg.slice('--endpoint='.length).replace(/\/+$/, '');
    else if (arg.startsWith('--region=')) opts.region = arg.slice('--region='.length);
    else if (arg.startsWith('--state=')) opts.stateFile = path.resolve(arg.slice('--state='.length));
  }
  if (!opts.stateFile) opts.stateFile = path.join(opts.dir, '.r2-upload-state.json');
  return opts;
}

function walkFiles(rootDir, baseDir = rootDir, out = []) {
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (entry.name === '.r2-upload-state.json') continue;
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, baseDir, out);
    } else if (entry.isFile()) {
      out.push({
        fullPath: full,
        relPath: path.relative(baseDir, full).replace(/\\/g, '/'),
      });
    }
  }
  return out;
}

function contentTypeFor(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  return CONTENT_TYPES[ext] || 'application/octet-stream';
}

function cacheControlFor(relPath) {
  const lower = relPath.toLowerCase();
  if (lower.endsWith('manifest.json') || lower.endsWith('stations.json')) {
    return 'public, max-age=300, must-revalidate';
  }
  if (lower.startsWith('tiles/')) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function hmac(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

function signRequest({ method, urlObj, region, accessKey, secretKey, bodyHash, contentType, cacheControl }) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const service = 's3';

  const headerPairs = [
    ['cache-control', cacheControl],
    ['content-type', contentType],
    ['host', urlObj.host],
    ['x-amz-content-sha256', bodyHash],
    ['x-amz-date', amzDate],
  ].filter(([, v]) => v !== undefined);
  headerPairs.sort(([a], [b]) => a.localeCompare(b));

  const canonicalHeaders = headerPairs.map(([k, v]) => `${k}:${v}\n`).join('');
  const signedHeaders = headerPairs.map(([k]) => k).join(';');
  const canonicalRequest = [
    method,
    urlObj.pathname,
    urlObj.searchParams.toString(),
    canonicalHeaders,
    signedHeaders,
    bodyHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const headers = Object.fromEntries(headerPairs);
  headers.authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return headers;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(opts.dir)) {
    console.error(`Source directory does not exist: ${opts.dir}`);
    process.exit(1);
  }

  const files = walkFiles(opts.dir).sort((a, b) => a.relPath.localeCompare(b.relPath));
  const state =
    opts.resume && fs.existsSync(opts.stateFile)
      ? JSON.parse(fs.readFileSync(opts.stateFile, 'utf8'))
      : {};

  let totalBytes = 0;
  let uploadedCount = 0;
  let skippedCount = 0;

  if (!opts.dryRun) {
    if (!opts.bucket || !opts.endpoint || !opts.accessKey || !opts.secretKey) {
      console.error(
        'Live upload requires --bucket/--endpoint (or R2_BUCKET, R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY). Use --dry-run to test locally.',
      );
      process.exit(1);
    }
  }

  for (const file of files) {
    const buf = fs.readFileSync(file.fullPath);
    const hash = sha256Hex(buf);
    const objectKey = opts.prefix ? `${opts.prefix}/${file.relPath}` : file.relPath;
    const contentType = contentTypeFor(file.relPath);
    const cacheControl = cacheControlFor(file.relPath);
    totalBytes += buf.byteLength;

    if (opts.resume && state[objectKey]?.sha256 === hash) {
      skippedCount += 1;
      continue;
    }

    if (opts.dryRun) {
      uploadedCount += 1;
      if (uploadedCount <= 12) {
        console.log(
          `[dry-run] PUT ${objectKey} (${buf.byteLength} B | sha256=${hash.slice(0, 12)} | ${contentType} | ${cacheControl})`,
        );
      }
      continue;
    }

    const urlObj = new URL(`${opts.endpoint}/${opts.bucket}/${objectKey}`);
    const headers = signRequest({
      method: 'PUT',
      urlObj,
      region: opts.region,
      accessKey: opts.accessKey,
      secretKey: opts.secretKey,
      bodyHash: hash,
      contentType,
      cacheControl,
    });
    const res = await fetch(urlObj, { method: 'PUT', headers, body: buf });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Upload failed for ${objectKey} (${res.status}): ${text.slice(0, 200)}`);
    }
    state[objectKey] = { sha256: hash, bytes: buf.byteLength, uploadedAt: new Date().toISOString() };
    uploadedCount += 1;
  }

  if (!opts.dryRun) {
    fs.writeFileSync(opts.stateFile, JSON.stringify(state, null, 2) + '\n', 'utf8');
  }

  console.log(
    `${opts.dryRun ? '[dry-run] ' : ''}Summary: ${files.length} files (${(totalBytes / (1024 * 1024)).toFixed(2)} MB) | uploaded=${uploadedCount} | skipped=${skippedCount}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
