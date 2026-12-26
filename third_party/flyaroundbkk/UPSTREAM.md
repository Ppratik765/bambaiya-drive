# Upstream Vendor Info — `flyaroundbkk`

- **Repository URL:** https://github.com/pk-code-pk/flyaroundbkk
- **Author:** pk-code-pk
- **Upstream Commit Hash:** `d8bcd562d879fd5d26343ec099de0c035b338ce8`
- **Vendored On:** `2026-12-26`
- **Licence:** MIT (preserved verbatim in [LICENSE](LICENSE))

## Copied Files & Directories

Copied from commit `d8bcd562d879fd5d26343ec099de0c035b338ce8`:
- `js/`
- `lib/`
- `pipeline/`
- `tools/`
- `docs/` (kept for upstream Bangkok visual reference comparisons)
- `LICENSE`, `DATA.md`, `README.md`, `index.html`, `package.json`, `style.css`

Explicitly **excluded** (never vendored into this repo):
- `.git/`
- `data/` (251 MB Bangkok city extract)
- `.claude/`
- `load.jpg`, `load.mp4`

Runtime staging data builds into `third_party/flyaroundbkk/.work/` (gitignored).

## Modified Files

Patched in Milestone M7E Phase A so vendored modules resolve workers and `data/` assets relative to `import.meta.url` when hosted under `web/public/env/js/`:

- `js/engine.js`:
  - `stream()`: `new URL('data/t' + k + '.png', document.baseURI).href` -> `new URL('../data/t' + k + '.png', import.meta.url).href`
  - `plans()`: `new URL('data/t' + k + '.png', document.baseURI).href` -> `new URL('../data/t' + k + '.png', import.meta.url).href`
  - `hand()`: `new Worker(new URL('js/worker.js', document.baseURI), { type: 'module' })` -> `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`
  - `loadPhoto()`: resolve relative `data/...` URLs via `new URL('../' + u, import.meta.url).href` (and other relative URLs via `import.meta.url`)
  - `loadTex()`: resolve relative `data/...` URLs via `new URL('../' + u, import.meta.url).href` before `fetch()`
  - `init()`: `fetch('data/index.json')` -> `fetch(new URL('../data/index.json', import.meta.url).href)`
- `js/trees.js`:
  - `initTrees()`: `new Worker(new URL('js/grow.js', document.baseURI), { type: 'module', name: 'grow' })` -> `new Worker(new URL('./grow.js', import.meta.url), { type: 'module', name: 'grow' })`
  - `initTrees()`: `E.loadTex('data/trees2.webp')` -> `E.loadTex(new URL('../data/trees2.webp', import.meta.url).href)`
