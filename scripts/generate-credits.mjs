#!/usr/bin/env node
/**
 * Generate web/src/game/creditsData.generated.ts from data/SOURCES.yaml.
 * Usage:
 *   node scripts/generate-credits.mjs
 *   node scripts/generate-credits.mjs --sources=<path> --out=<path>
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const DEFAULT_SOURCES = path.join(REPO_ROOT, 'data', 'SOURCES.yaml');
const DEFAULT_OUT = path.join(REPO_ROOT, 'web', 'src', 'game', 'creditsData.generated.ts');

const requireFromWeb = createRequire(path.join(REPO_ROOT, 'web', 'package.json'));
const yaml = requireFromWeb('js-yaml');

function parseArgs(argv) {
  const opts = { sources: DEFAULT_SOURCES, out: DEFAULT_OUT };
  for (const arg of argv) {
    if (arg.startsWith('--sources=')) opts.sources = path.resolve(arg.slice('--sources='.length));
    if (arg.startsWith('--out=')) opts.out = path.resolve(arg.slice('--out='.length));
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(opts.sources)) {
    console.error(`Missing SOURCES.yaml: ${opts.sources}`);
    process.exit(1);
  }
  const rawText = fs.readFileSync(opts.sources, 'utf8');
  const parsed = yaml.load(rawText);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sources)) {
    console.error('Invalid SOURCES.yaml: expected top-level "sources" array.');
    process.exit(1);
  }

  const sources = parsed.sources.map((entry) => ({
    id: String(entry.id ?? ''),
    name: String(entry.name ?? ''),
    version: String(entry.version ?? ''),
    url: String(entry.url ?? ''),
    licence: String(entry.licence ?? ''),
    attribution: String(entry.attribution ?? ''),
    retrievedOn: String(entry.retrieved_on ?? ''),
    notes: String(entry.notes ?? ''),
  }));

  const staticAttribution = [
    'OpenStreetMap contributors (ODbL-1.0) — roads, rail, signals, crossings, lamps, land use, and water.',
    'Overture Maps Foundation / OpenStreetMap contributors (ODbL-1.0 / CDLA-Permissive-2.0) — building footprints, places, and base layers.',
    'Google Open Buildings 2.5D Temporal (CC BY 4.0) — building height priors and temporal urban density (via Overture / open extract).',
    'Copernicus DEM GLO-30 (DLR / Airbus / EU / ESA) — terrain elevation.',
    'Copernicus Sentinel-2 L2A (modified Copernicus Sentinel data, ESA / Microsoft Planetary Computer, CC BY 4.0) — dry-season ground colour.',
    'Meta / World Resources Institute (WRI) High Resolution 1m Global Canopy Height Maps (CC BY 4.0) — tree canopy sampling.',
  ];

  const softwareCredits = [
    {
      id: 'flyaroundbkk',
      name: 'flyaroundbkk',
      author: 'pk-code-pk',
      licence: 'MIT',
      version: 'commit d8bcd562d879fd5d26343ec099de0c035b338ce8',
      url: 'https://github.com/pk-code-pk/flyaroundbkk',
      attribution: 'Copyright (c) pk-code-pk (MIT License). Vendored engine/shaders adapted for South Mumbai.',
      notes:
        'See third_party/flyaroundbkk/UPSTREAM.md for the full list of copied, excluded, added, and modified files (engine.js, trees.js, temples.js, mod/skywalk.js, city.js, species.js, words.js, mod/shopart.js, mod/signsheet.js, rail/line.js, rail/sheet.js, traffic/ink.js, bird/skin.js, plus js/extras/mumbai/{ground,page}.js and Thai-script cleanup across 48 js/hero and js/lm files; Bangkok data/ excluded).',
    },
    {
      id: 'threejs',
      name: 'three.js',
      author: 'three.js authors',
      licence: 'MIT',
      version: '0.187.0',
      url: 'https://threejs.org',
      attribution: 'Copyright (c) 2010-2026 three.js authors (MIT License).',
      notes: 'Primary WebGL2 3D renderer (single shared instance across app and vendored environment).',
    },
    {
      id: 'earcut',
      name: 'earcut',
      author: 'Mapbox',
      licence: 'ISC',
      version: 'vendored (lib/earcut.js)',
      url: 'https://github.com/mapbox/earcut',
      attribution: 'Copyright (c) 2024 Mapbox (ISC License).',
      notes: 'Fast polygon triangulation library vendored under third_party/flyaroundbkk/lib/earcut.js.',
    },
    {
      id: 'rapier3d',
      name: 'Rapier (@dimforge/rapier3d-compat)',
      author: 'Dimforge',
      licence: 'Apache-2.0',
      version: '0.21.0',
      url: 'https://rapier.rs',
      attribution: 'Copyright (c) Dimforge (Apache License 2.0).',
      notes: 'Client-side WASM rigid-body physics and raycast vehicle suspension.',
    },
    {
      id: 'poly-haven-cc0',
      name: 'Poly Haven PBR Textures & Sky HDRIs',
      author: 'Poly Haven contributors',
      licence: 'CC0-1.0',
      version: '1k sets (downscaled)',
      url: 'https://polyhaven.com',
      attribution: 'Poly Haven assets released under CC0 1.0 Universal (public domain dedication).',
      notes: 'Individual texture and HDRI author credits are listed in the Open Data Sources section below.',
    },
    {
      id: 'hls-js',
      name: 'hls.js',
      author: 'video-dev contributors',
      licence: 'Apache-2.0',
      version: '^1.7.5',
      url: 'https://github.com/video-dev/hls.js',
      attribution: 'Copyright (c) video-dev contributors (Apache License 2.0).',
      notes: 'Lazy-loaded only when playing HLS (.m3u8) live radio streams.',
    },
    {
      id: 'meshoptimizer',
      name: 'meshoptimizer',
      author: 'Arseny Kapoulkine',
      licence: 'MIT',
      version: '^0.22.0',
      url: 'https://github.com/zeux/meshoptimizer',
      attribution: 'Copyright (c) Arseny Kapoulkine (MIT License).',
      notes: 'Mesh decoding and optimization for glTF world and landmark assets.',
    },
  ];

  const radioLegalBlock = [
    'Live radio broadcasts belong to their respective broadcasters and rights holders.',
    'Bambaiya Drive connects directly to public HTTPS streams and never records, caches, or re-broadcasts audio.',
    'Neutral typographic station wordmarks are used by default (no downloaded broadcaster logos).',
    'Web-only stations are tagged "WEB RADIO" and do not display fabricated terrestrial FM frequencies.',
    'A remote kill-switch (stations.json) allows instant disabling of any or all streams.',
  ];

  const ts = `// AUTO-GENERATED by scripts/generate-credits.mjs from data/SOURCES.yaml.
// Do not edit manually; run \`node scripts/generate-credits.mjs\` to regenerate.

export interface CreditSourceEntry {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly url: string;
  readonly licence: string;
  readonly attribution: string;
  readonly retrievedOn: string;
  readonly notes: string;
}

export interface CreditSoftwareEntry {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly licence: string;
  readonly version: string;
  readonly url: string;
  readonly attribution: string;
  readonly notes: string;
}

export const GENERATED_CREDIT_SOURCES: readonly CreditSourceEntry[] = ${JSON.stringify(sources, null, 2)};

export const SOFTWARE_AND_MODEL_CREDITS: readonly CreditSoftwareEntry[] = ${JSON.stringify(softwareCredits, null, 2)};

export const STATIC_ATTRIBUTION_BLOCK: readonly string[] = ${JSON.stringify(staticAttribution, null, 2)};

export const RADIO_LEGAL_NOTICE: readonly string[] = ${JSON.stringify(radioLegalBlock, null, 2)};
`;

  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  fs.writeFileSync(opts.out, ts, 'utf8');
  console.log(`Generated ${opts.out} (${sources.length} sources).`);
}

main();
