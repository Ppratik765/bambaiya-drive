#!/usr/bin/env node
/**
 * Cross-platform sync script that populates `web/public/env/` from the
 * vendored `third_party/flyaroundbkk/` engine and the installed `three` build.
 *
 * Usage:
 *   node scripts/env/sync-env.mjs [--city-js <path>] [--three-dir <path>]
 *
 * Copies:
 *   - third_party/flyaroundbkk/js/           -> web/public/env/js/
 *   - third_party/flyaroundbkk/lib/earcut.js -> web/public/env/lib/earcut.js
 *   - third_party/flyaroundbkk/lib/LICENSES.txt -> web/public/env/lib/LICENSES.txt
 *   - web/node_modules/three/build/{three.module.js,three.core.js} -> web/public/env/lib/
 *   - city.js (from --city-js or .work/mumbai/city.js if present)  -> web/public/env/js/city.js
 *
 * Intentionally does NOT copy the vendored r170 three.module.min.js (ADR-0011).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

function parseArgs(argv) {
  const opts = {
    cityJs: null,
    threeDir: null,
    outDir: path.join(REPO_ROOT, 'web', 'public', 'env'),
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--city-js' && argv[i + 1]) {
      opts.cityJs = path.resolve(argv[++i]);
    } else if (arg === '--three-dir' && argv[i + 1]) {
      opts.threeDir = path.resolve(argv[++i]);
    } else if (arg === '--out' && argv[i + 1]) {
      opts.outDir = path.resolve(argv[++i]);
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/env/sync-env.mjs [--city-js <path>] [--three-dir <path>] [--out <dir>]');
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const vendorRoot = path.join(REPO_ROOT, 'third_party', 'flyaroundbkk');
  const vendorJs = path.join(vendorRoot, 'js');
  const vendorLib = path.join(vendorRoot, 'lib');
  const outJs = path.join(opts.outDir, 'js');
  const outLib = path.join(opts.outDir, 'lib');

  if (!fs.existsSync(vendorJs)) {
    throw new Error(`Missing vendored engine directory: ${vendorJs}`);
  }

  // Preserve an existing committed city.js if no override source is present.
  const existingCityJsPath = path.join(outJs, 'city.js');
  const existingCityJs = fs.existsSync(existingCityJsPath) ? fs.readFileSync(existingCityJsPath) : null;

  // Replace js/ cleanly so removed upstream files don't linger.
  fs.rmSync(outJs, { recursive: true, force: true });
  copyDirRecursive(vendorJs, outJs);

  // Copy lib/ (earcut + licenses only; NEVER r170 three.module.min.js).
  fs.rmSync(outLib, { recursive: true, force: true });
  fs.mkdirSync(outLib, { recursive: true });
  for (const libFile of ['earcut.js', 'LICENSES.txt']) {
    const src = path.join(vendorLib, libFile);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing vendored lib file: ${src}`);
    }
    fs.copyFileSync(src, path.join(outLib, libFile));
  }

  // Copy single three@0.187.0 runtime files (three.module.js + three.core.js).
  const threeDir = opts.threeDir ?? path.join(REPO_ROOT, 'web', 'node_modules', 'three', 'build');
  for (const threeFile of ['three.module.js', 'three.core.js']) {
    const src = path.join(threeDir, threeFile);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing three.js build file: ${src} (run pnpm --dir web install or pass --three-dir)`);
    }
    fs.copyFileSync(src, path.join(outLib, threeFile));
  }

  // Copy Mumbai city.js if provided or built in .work/mumbai/city.js; fall back to tracked cities/mumbai/env-city.js.
  const defaultWorkCityJs = path.join(vendorRoot, '.work', 'mumbai', 'city.js');
  const trackedMumbaiCityJs = path.join(REPO_ROOT, 'cities', 'mumbai', 'env-city.js');
  const cityJsSrc =
    opts.cityJs ??
    (fs.existsSync(defaultWorkCityJs)
      ? defaultWorkCityJs
      : fs.existsSync(trackedMumbaiCityJs)
        ? trackedMumbaiCityJs
        : null);
  let cityJsSourceLabel = 'upstream-default';
  let cityJsText = null;
  if (cityJsSrc && fs.existsSync(cityJsSrc)) {
    cityJsText = fs.readFileSync(cityJsSrc, 'utf8');
    cityJsSourceLabel = path.relative(REPO_ROOT, cityJsSrc) || cityJsSrc;
  } else if (existingCityJs) {
    cityJsText = existingCityJs.toString('utf8');
    cityJsSourceLabel = 'preserved-existing';
  }
  if (cityJsText !== null) {
    // Always enforce extras: "mumbai" so Mumbai landmark plots & stand-in stripping are active.
    if (/["']?extras["']?\s*:/.test(cityJsText)) {
      cityJsText = cityJsText.replace(/["']?extras["']?\s*:\s*(?:null|["'][^"']*["'])/, '"extras": "mumbai"');
    } else {
      cityJsText = cityJsText.replace(/(\bexport\s+const\s+CITY\s*=\s*\{)/, '$1\n  "extras": "mumbai",');
    }
    fs.writeFileSync(existingCityJsPath, cityJsText, 'utf8');
  }

  const jsCount = countFiles(outJs);
  const libFiles = fs.readdirSync(outLib).sort();
  console.log(`[sync-env] synced ${jsCount} files -> ${path.relative(REPO_ROOT, outJs)}`);
  console.log(`[sync-env] lib files (${libFiles.length}): ${libFiles.join(', ')}`);
  console.log(`[sync-env] city.js source: ${cityJsSourceLabel}`);
}

function countFiles(dir) {
  let n = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) n += countFiles(p);
    else if (entry.isFile()) n++;
  }
  return n;
}

main();
