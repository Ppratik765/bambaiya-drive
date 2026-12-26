#!/usr/bin/env node
/**
 * Build Mumbai environment data for Bambaiya Drive using the vendored
 * `flyaroundbkk` pipeline (NO `--photos` / Maxar), then apply deterministic
 * redaction from `cities/mumbai/redact.yaml` into `web/public/env/data/`.
 *
 * Usage:
 *   node scripts/env/build-env-data.mjs [--lat 18.955] [--lon 72.83] [--size 12]
 *                                       [--python <python-exe>] [--skip-build]
 *                                       [--source-work <dir>] [--out <dir>]
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

function parseArgs(argv) {
  const opts = {
    lat: 18.955,
    lon: 72.83,
    size: 12,
    python: null,
    skipBuild: false,
    sourceWork: path.join(REPO_ROOT, 'third_party', 'flyaroundbkk', '.work', 'mumbai'),
    outDir: path.join(REPO_ROOT, 'web', 'public', 'env', 'data'),
    cityJsOut: path.join(REPO_ROOT, 'web', 'public', 'env', 'js', 'city.js'),
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--lat' && argv[i + 1]) opts.lat = Number(argv[++i]);
    else if (arg === '--lon' && argv[i + 1]) opts.lon = Number(argv[++i]);
    else if (arg === '--size' && argv[i + 1]) opts.size = Number(argv[++i]);
    else if (arg === '--python' && argv[i + 1]) opts.python = argv[++i];
    else if (arg === '--source-work' && argv[i + 1]) opts.sourceWork = path.resolve(argv[++i]);
    else if (arg === '--out' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (arg === '--city-js' && argv[i + 1]) opts.cityJsOut = path.resolve(argv[++i]);
    else if (arg === '--skip-build') opts.skipBuild = true;
    else if (arg === '--photos') {
      throw new Error('Refusing --photos: Bambaiya Drive forbids Maxar/imagery scraping (ADR-0011).');
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/env/build-env-data.mjs [--lat 18.955] [--lon 72.83] [--size 12] [--python <exe>] [--skip-build] [--source-work <dir>] [--out <dir>]',
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function findPython(explicit) {
  if (explicit) return explicit;
  const candidates = [
    path.join(REPO_ROOT, 'third_party', 'flyaroundbkk', '.work', 'venv', 'Scripts', 'python.exe'),
    path.join(REPO_ROOT, 'third_party', 'flyaroundbkk', '.work', 'venv', 'bin', 'python'),
    path.join(REPO_ROOT, 'pipeline', '.venv', 'Scripts', 'python.exe'),
    path.join(REPO_ROOT, 'pipeline', '.venv', 'bin', 'python'),
    'python',
  ];
  for (const c of candidates) {
    if (c === 'python' || fs.existsSync(c)) return c;
  }
  return 'python';
}

function runStep(cmd, args, cwd) {
  console.log(`[build-env-data] > ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`Command failed with exit code ${res.status}: ${cmd} ${args.join(' ')}`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const py = findPython(opts.python);
  const vendorRoot = path.join(REPO_ROOT, 'third_party', 'flyaroundbkk');

  if (!opts.skipBuild) {
    // Strictly NO --photos flag (no Maxar).
    runStep(
      py,
      [
        path.join('pipeline', 'init.py'),
        'Mumbai',
        '--lat',
        String(opts.lat),
        '--lon',
        String(opts.lon),
        '--size',
        String(opts.size),
        '--drive',
        'left',
        '--time-zone',
        'Asia/Kolkata',
        '--work',
        path.dirname(opts.sourceWork),
        '--js',
        path.join(opts.sourceWork, 'city.js'),
      ],
      vendorRoot,
    );
    runStep(py, [path.join('pipeline', 'build.py'), '--out', path.join(opts.sourceWork, 'data')], vendorRoot);
    const leavesOut = path.join(opts.sourceWork, 'data', 'trees2.webp');
    if (!fs.existsSync(leavesOut)) {
      runStep(py, [path.join('tools', 'leaves.py'), leavesOut], vendorRoot);
    }
  }

  // Run deterministic redaction into web/public/env/data/ + manifest.
  runStep(
    py,
    [
      path.join(REPO_ROOT, 'scripts', 'env', 'redact_env_data.py'),
      '--source',
      opts.sourceWork,
      '--redact',
      path.join(REPO_ROOT, 'cities', 'mumbai', 'redact.yaml'),
      '--out',
      opts.outDir,
    ],
    REPO_ROOT,
  );

  // Also ensure city.js is synced into web/public/env/js/city.js if present.
  const srcCityJs = path.join(opts.sourceWork, 'city.js');
  if (fs.existsSync(srcCityJs) && fs.existsSync(path.dirname(opts.cityJsOut))) {
    fs.copyFileSync(srcCityJs, opts.cityJsOut);
    console.log(`[build-env-data] synced city.js -> ${path.relative(REPO_ROOT, opts.cityJsOut)}`);
  }
}

main();
