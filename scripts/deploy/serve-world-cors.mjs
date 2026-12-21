#!/usr/bin/env node
/**
 * Local second-origin CORS asset server for testing `?world=http://127.0.0.1:<port>/world`.
 *
 * Serves:
 * - /world/* -> <worldDir>/*
 * - /map/*   -> <mapDir>/*
 *
 * Usage:
 *   node scripts/deploy/serve-world-cors.mjs --port=4180 --world-dir=web/public/world --map-dir=web/public/map
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..');

const MIME_TYPES = {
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
    port: 4180,
    host: '127.0.0.1',
    worldDir: path.join(REPO_ROOT, 'web', 'public', 'world'),
    mapDir: path.join(REPO_ROOT, 'web', 'public', 'map'),
  };
  for (const arg of argv) {
    if (arg.startsWith('--port=')) opts.port = Number(arg.slice('--port='.length));
    else if (arg.startsWith('--host=')) opts.host = arg.slice('--host='.length);
    else if (arg.startsWith('--world-dir=')) opts.worldDir = path.resolve(arg.slice('--world-dir='.length));
    else if (arg.startsWith('--map-dir=')) opts.mapDir = path.resolve(arg.slice('--map-dir='.length));
  }
  return opts;
}

function safeResolve(baseDir, relPath) {
  const decoded = decodeURIComponent(relPath);
  const full = path.resolve(baseDir, decoded.replace(/^\/+/, ''));
  if (!full.startsWith(path.resolve(baseDir))) return null;
  return full;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range, If-None-Match, Content-Type');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Length, ETag, Content-Range, Cache-Control');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    let fullPath = null;
    if (reqUrl.pathname.startsWith('/world/')) {
      fullPath = safeResolve(opts.worldDir, reqUrl.pathname.slice('/world/'.length));
    } else if (reqUrl.pathname.startsWith('/map/')) {
      fullPath = safeResolve(opts.mapDir, reqUrl.pathname.slice('/map/'.length));
    }

    if (!fullPath || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const stat = fs.statSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const isImmutable = reqUrl.pathname.startsWith('/world/tiles/');
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Content-Length': String(stat.size),
      ETag: `"${stat.size}-${Math.floor(stat.mtimeMs)}"`,
      'Cache-Control': isImmutable
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=300, must-revalidate',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(fullPath).pipe(res);
  });

  server.listen(opts.port, opts.host, () => {
    console.log(
      `CORS world server listening at http://${opts.host}:${opts.port}/world (map at /map)`,
    );
  });
}

main();
