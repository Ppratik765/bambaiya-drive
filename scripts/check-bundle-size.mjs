import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const DIST_DIR = path.join(REPO_ROOT, 'web', 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
const BUDGET_GZIP_BYTES = 600 * 1024;

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error(`Missing build output: ${INDEX_HTML_PATH}. Run "make build" first.`);
  process.exit(1);
}

const html = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
const assetPaths = new Set();

for (const match of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
  if (match[1]) assetPaths.add(match[1]);
}
for (const match of html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)) {
  if (match[1]) assetPaths.add(match[1]);
}

if (assetPaths.size === 0) {
  console.error('No entry JavaScript assets found in web/dist/index.html');
  process.exit(1);
}

let totalRaw = 0;
let totalGzip = 0;

console.log('Main bundle size report (budget: 600.0 KB gzip):');
for (const rel of [...assetPaths].sort()) {
  const cleanRel = rel.replace(/^\//, '');
  const fullPath = path.join(DIST_DIR, cleanRel);
  if (!fs.existsSync(fullPath)) {
    console.error(`Referenced asset missing on disk: ${fullPath}`);
    process.exit(1);
  }
  const buf = fs.readFileSync(fullPath);
  const gzipBytes = zlib.gzipSync(buf, { level: 9 }).length;
  totalRaw += buf.length;
  totalGzip += gzipBytes;
  console.log(
    `  ${cleanRel}: ${(buf.length / 1024).toFixed(1)} KB raw | ${(gzipBytes / 1024).toFixed(1)} KB gzip`,
  );
}

console.log(
  `Total initial JS: ${(totalRaw / 1024).toFixed(1)} KB raw | ${(totalGzip / 1024).toFixed(1)} KB gzip (budget ${(BUDGET_GZIP_BYTES / 1024).toFixed(1)} KB)`,
);

if (totalGzip > BUDGET_GZIP_BYTES) {
  console.error(
    `FAIL: initial JS gzip size (${totalGzip} B) exceeds 600 KB budget (${BUDGET_GZIP_BYTES} B).`,
  );
  process.exit(1);
}

console.log('PASS: main JS bundle is within the 600 KB gzip budget.');
