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

Patched in Milestone M7E Phase B for Mumbai localization, custom GLB landmark clearing, coastal flora weighting, and zero Thai script/fonts:

- **Added:**
  - `js/extras/mumbai/ground.js`: worker-safe `PLOTS` and `cleared(x, y)` covering the 8 building landmarks (`gateway-of-india`, `taj-mahal-palace`, `csmt`, `rajabai-clock-tower`, `mumbai-university-high-court`, `flora-fountain`, `wankhede-stadium`, `haji-ali-dargah`) plus the stray Worli ramp building `(-1628.1, +7114.9)`.
  - `js/extras/mumbai/page.js`: exports empty `mods` / `landmarks` and registers a `hooks.data` filter stripping any distant 5 km `sky.png` stand-in boxes overlapping `cleared()` plots.
- **Disabled Bangkok-only features (exports preserved):**
  - `js/temples.js`: guarded `temples()` with `if (!CITY.temples) return;`.
  - `js/mod/skywalk.js`: guarded `init()` with `if (!CITY.siam) return;`.
  - `js/city.js`: set `extras: 'mumbai'`, `siam: false`, `temples: false`, `local: 'मुंबई'`, `lang: 'en'`, replaced Bangkok `spots`/`tour`/`more`/`passing` with Mumbai locations (zero Thai script).
- **Mumbai flora weighting:**
  - `js/species.js`: for `CITY.id === 'mumbai'`, weighted `coconut` (13) and `royal` (14) palms higher along the western coastline (Marine Drive / Worli Sea Face / Haji Ali corridor) and slightly favoured `rain`, `rain2`, `fig`/banyan, and `flame`/gulmohar inland.
- **Mumbai signage & font replacement (ZERO Thai script `U+0E00..U+0E7F`, ZERO Thai/CJK Google Fonts requests):**
  - `js/words.js`: cleared Bangkok Thai lookup table while preserving `word()` export and regex fallback.
  - `js/mod/shopart.js`: replaced all 48 `WIDE` and 16 `TALL` sign entries + 2 inline canvas strings with fictional Mumbai English + Devanagari businesses; switched font stacks to `"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`; removed Google Fonts requests (`Kanit`, `Chonburi`, `Mitr`, `Sriracha`, `Noto Serif TC`); switched `Intl.Segmenter` locale from `'th'` to `'hi'`.
  - `js/mod/signsheet.js`: replaced all `GUIDE`, `NAMES`, `STALLS`, `BOARDS`, traffic plates, posters, and bus-stop labels with Mumbai English + Devanagari strings; switched font to `"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`.
  - `js/rail/line.js`: replaced Bangkok station display names with Mumbai stations (`Churchgate`, `Dadar`, `Marine Lines`, `Lower Parel`, `Worli`).
  - `js/rail/sheet.js`: replaced all Bangkok rail poster/shop/station/LED/line-map strings with Mumbai English + Devanagari labels; switched font to `"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`.
  - `js/traffic/ink.js`: replaced Thai plate characters, cab doors, destination boards, buses, lorries, and delivery labels with Mumbai `MH-01`/`MH-02`, English, and Devanagari fictional labels; switched font to `"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`.
  - `js/bird/skin.js`: replaced Bangkok registration/banner text with `MH 01 9999`, `मुंबई`, `बंबइया ड्राइव्ह`; switched font to `"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`.
  - Cleaned all Thai Unicode (`U+0E00..U+0E7F`), Thai Google Fonts URLs, and Thai font names across 48 Bangkok-only files under `js/hero/**` (including `js/hero/README.md`) and `js/lm/**` while keeping all exports and JS syntax intact (`node --check` passed on all modified files):
    - `js/hero/`: `auto.js`, `central/mall.js`, `chidlom/centre.js`, `chidlom/north.js`, `chidlom/ploenchit.js`, `erawan/amarin.js`, `gaysorn/bigc.js`, `gaysorn/foot.js`, `gaysorn/north.js`, `gaysorn/village.js`, `ground.js`, `mbk/arts.js`, `mbk/front.js`, `mbk/infill.js`, `mbk/lanes.js`, `mbk/north.js`, `mbk/stadium.js`, `paragon/front.js`, `paragon/posters.js`, `pathum/hospital.js`, `pathum/north.js`, `pathum/police.js`, `pathum/temple.js`, `README.md`, `sign.js`, `square/brands.js`, `square/marks.js`, `square/one.js`, `square/rows.js`
    - `js/lm/`: `aphiwat/mat.js`, `asok/cowboy.js`, `asok/station.js`, `asok/street.js`, `chatuchak/signs.js`, `elephant/foot.js`, `elephant/station.js`, `lumphini/names.js`, `pho/tatien.js`, `river/asiatique.js`, `river/churches.js`, `river/iconsiam.js`, `silom/baiyoke.js`, `stadium/blocks.js`, `stadium/field.js`, `yaowarat/glyphs.js`, `yaowarat/named.js`, `yaowarat/street.js`, `yaowarat/words.js`

Patched in Milestone M7E Phase C for hood-camera near plane override and accessibility reduced-lightning toggle:

- `js/engine.js`:
  - `frame()`: `camera.near = Math.max(camera.userData.minNear ?? 0.5, Math.min(30, Math.min(e.y, dist) * 0.06));` so hood camera can lower near clipping to `0.2` via `EnvRenderer.setMinNear()`.
- `js/mod/weather.js`:
  - Added `setReducedLightning(enabled)` export; when enabled, suppresses storm/rain bolt strikes and caps `G.uFlash.value` at `0.15` with `setGlow(0)`.
