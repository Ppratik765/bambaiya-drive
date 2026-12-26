# M7E Phase 0 — Environment Audit (`flyaroundbkk`)

Date: 2026-12-26
Upstream repository: `https://github.com/pk-code-pk/flyaroundbkk` (MIT licence)
Pinned commit: `d8bcd562d879fd5d26343ec099de0c035b338ce8`
Vendored path: [third_party/flyaroundbkk/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/third_party/flyaroundbkk/) (`~8.2 MB`, unmodified upstream copy; see [UPSTREAM.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/third_party/flyaroundbkk/UPSTREAM.md))
Excluded from vendor: `.git/`, `data/` (`251 MB` Bangkok assets), `.claude/`, `load.jpg`, `load.mp4`. Ignored build cache: `third_party/flyaroundbkk/.work/` (in `.gitignore`).

## 1. Architecture & Embeddability Findings

- **`js/engine.js` is DOM-free and embeddable:** zero `document.getElementById` or `document.querySelector` calls. Takes an external canvas via `init(canvas, small)`.
- **Key exports of `js/engine.js`:** `S=1250`, `G` (shared uniform bag: `uNight`, `uWet`, `uRain`, `uFlash`, `uTime`, `uSun`, `uCam`, `uStrike`), `renderer`, `scene`, `shadowScene`, `camera`, `Q`, `moving`, `stages`, `prepare`, `skyDirty`, `hour`, `setHour`, `frugal`, `thin`, `cells`, `stats`, `stat`, `stream`, `idle`, `farAdd`, `loadPhoto`, `rebind`, `WL=-1.6`, `setRiver`, `dbg`, `init(canvas, small)`, `landmark`, `LHAZE`, `lamps`, `farSky`, `farRoads`, `reground`, `ground`, `water`, `resize`, `moved`, `camlens`, `frame`.
- **Hooks (`js/hooks.js`):** exposes arrays `data` (box data before upload, rewritable for landmark footprint suppression), `cell`, `drop`, `hour`, `resize`, `pass.lit` / `pass.fogged` / `pass.resolved`, plus `sheets`, `jobs`, `waiting`, `queue`, `guard`.
- **Extras / `surveyed` contract (`js/extras/ground.js`):** dynamically imports `./${CITY.extras || 'none'}/ground.js`. Both main thread and workers call `cleared`, `precinct`, `inHero`, `paved`, `replaced`, `outside`, `pieces`, `arch`, `decked`, `inStation`, `clearStations`. Workers must stay numbers-only (no DOM, no `three`).
- **Workers (3 total, NONE import `'three'`):**
  1. `js/engine.js` spawns `new Worker(new URL('js/worker.js', document.baseURI), { type: 'module' })` (`imports_three = false`).
  2. `js/main.js` spawns `new Worker(new URL('js/static.js', document.baseURI), { type: 'module', name: 'static' })` (`imports_three = false`).
  3. `js/trees.js` spawns `new Worker(new URL('js/grow.js', document.baseURI), { type: 'module', name: 'grow' })` (only imports `SPECIES` from `./species.js`, no `three`).
  - **Integration patch needed in Phase A:** replace `new URL('js/<w>.js', document.baseURI)` with `new URL('./<w>.js', import.meta.url)` so workers resolve cleanly when hosted under `web/public/env/js/`.
- **Windows shader handling:** `js/shade/common.js` detects Windows/D3D11 (`WIN` flag) and enables slim `#ifdef WIN` shader paths using `textureLod` to avoid multi-minute Direct3D compile stalls.
- **`tools/windows-shaders/run.sh`:** Linux/Wine-only (requires `wine64`, `x86_64-w64-mingw32-gcc`, `PyQt5-Qt5==5.15.2`). Cannot execute natively on Windows; native headless Chrome with `--use-gl=angle --use-angle=d3d11` exercises real Windows `d3dcompiler_47.dll` directly.
- **No `data/trees2.webp` fallback:** because Bangkok's `data/` is excluded, `tools/serve.mjs`'s fallback to `data/trees2.webp` does not exist. Generated directly from MIT-licensed [tools/leaves.py](file:///c:/Users/ppmak/Downloads/bambaiya-drive/third_party/flyaroundbkk/tools/leaves.py) (`42 s`, `807,890` bytes).
- **Road elevation support (`pipeline/FORMAT.md`):** roads support `rf` flags (`1` link, `2` one-way, **`4` has heights**) and `rh` (`1/4 m` units) — flyover/viaduct decks are natively represented (highest built Mumbai deck: `27 m`).
- **Coastal water (`river.json` vs `wet`):** coastal cities without a river produce `river.json = []`; sea/harbour water is carried by `water.png`, `watercut.png`, `index.json`'s `wet` set (`1,227` 600 m squares), and `water` RGB tint (`[76, 85, 89]`).
- **Tree species (`js/species.js`):** already matches tropical Mumbai flora (`rain`, `rain2`, `fig`/banyan, `tamarind`, `mango`, `flame`/gulmohar, `frangipani`, `coconut`, `royal`, `banana`).
- **Thai-script audit (`U+0E00..U+0E7F`):**
  - `third_party/flyaroundbkk/js/`: **`53` files, `10,716` characters** (mostly Bangkok-only `js/hero/` and `js/lm/` modules).
  - Core/shared files containing Thai text: `js/words.js` (`2,480`), `js/mod/shopart.js` (`1,562`), `js/mod/signsheet.js` (`660`), `js/rail/sheet.js` (`741`), `js/city.js` (`389`), `js/traffic/ink.js` (`324`), `js/rail/line.js` (`40`), `js/bird/skin.js` (`31`).
  - Built Mumbai `places.json`: **`0` Thai characters**.
- **`three.js` version & import count:**
  - Vendored `lib/three.module.min.js`: `REVISION = "170"` (single minified file).
  - `web/node_modules/three`: `0.187.0` (`build/three.module.js` + `build/three.core.js`; no `three.module.min.js`).
  - `110` files under `third_party/flyaroundbkk/js/` import `'three'`.
  - `pnpm --dir web ls three --depth=1`: single package `three@0.187.0`.

## 2. Standalone Mumbai Data Build (Zero `--photos` / Maxar)

Commands run in `third_party/flyaroundbkk/` using throwaway Python `3.13.11` venv `.work/venv`:

```text
python pipeline/init.py "Mumbai" --lat 18.945 --lon 72.83 --size 12 --drive left --time-zone Asia/Kolkata --js .work/mumbai/city.js
python pipeline/build.py --out .work/mumbai/data
python tools/leaves.py .work/mumbai/data/trees2.webp
```

| Metric | Value |
| --- | --- |
| Build wall time | `1,318 s` (`22.0 min` incl. venv install; pipeline `1,306 s`) |
| `leaves.py` wall time | `42 s` |
| Overture release | `2026-12-16.0` |
| Maxar / `--photos` | **OFF** (`photoCount = 0`) |
| `CITY.utm` / `CITY.south` / `CITY.drive` | `43` / `false` / `"left"` |
| `CITY.origin` | `[271500, 2096000]` (EPSG:32643) |
| `CITY.grid` | `{ x: -7500, y: -7500, nx: 3, ny: 3 }` (**15 × 15 km**, `FILE=5000` rounds `--size 12` up) |
| UTF-8 `©` in `city.js` | Valid (`0xC2 0xA9`; PowerShell CP1252 displayed `Â©`) |
| Buildings | **`50,774`** (boxes `47,491`, outlines `3,713`, podium towers `430`, tallest `320 m`, `>100 m`: `152`) |
| Height sources | map `69` (`0.14%`), floors `1,890` (`3.72%`), **Open Buildings 2.5D `38,697` (`76.21%`)**, estimated `10,118` (`19.93%`) |
| Roads & rail | `16,703` lines, `1,377 km` (motorway `60 km`, rail `209 km`, highest deck `27 m`) |
| Water | `243` shapes, `174.0 km²`, `river.json = []`, `wetCount = 1,227`, `water = [76, 85, 89]` |
| Sentinel-2 scenes | `S2A_43QBA_20230221_0_L2A` (`57.3%`), `S2A_43QBB_20240317_0_L2A` (`36.2%`), `S2A_43QBB_20231009_0_L2A` (`6.5%`), mean `[74, 78, 81]` |
| Trees | `258,738` (median height `9.5 m`) |
| Places | `2,266` (includes unredacted `Mumbai Refinery`, `Mumbai Port Trust`, `Sewri Dockyard`) |
| Total data size | **`20` files, `4,018,160` bytes (`3.83 MB`)** (including `807,890` byte `trees2.webp`) |

Data file breakdown: `g0.webp` (`652 KB`), `g0s.webp` (`47 KB`), `g1.webp` (`191 KB`), `g1s.webp` (`39 KB`), `index.json` (`10 KB`), `major.png` (`46 KB`), `places.json` (`102 KB`), `river.json` (`2 B`), `sky.png` (`21 KB`), `t0_0..t2_2.png` (`8` tiles, `1.95 MB`; `t2_0.png` omitted as open water), `trees2.webp` (`808 KB`), `water.png` (`127 KB`), `watercut.png` (`27 KB`).

## 3. Coordinate Frame Alignment Proof

Both frames are EPSG:32643 (UTM 43N) with `+x east, +y up, -z north`:
- `cities/mumbai.yaml` origin: `[271503.015, 2097254.310]`
- `flyaroundbkk` `CITY.origin`: `[271500, 2096000]`
- Offset: **`bkk_x = mumbai_local_x + 3.015`**, **`bkk_z = mumbai_local_z - 1254.310`**

| Landmark | Our `landmarks.resolved.json` -> `bkk (x, z)` | `places.json` `(x, -y)` | Delta |
| --- | --- | --- | --- |
| Gateway of India | `(438.6, 2409.1)` | `(438, 2409)` | `< 0.7 m` |
| Taj Mahal Palace | `(288.2, 2416.6)` | `(288, 2416)` | `< 0.7 m` |
| Haji Ali Dargah | `(-2181.6, -4354.2)` | `(-2181, -4354)` | `< 0.7 m` |
| Oval Maidan | `(-139.9, 1569.4)` | `(-139, 1569)` | `< 1.0 m` |
| Mahalaxmi Racecourse | `(-1053.8, -4547.0)` | `(-1053, -4546)` | `< 1.3 m` |

**Grid coverage gap:** `worli-sea-face-sea-link-south` is at `bkk = (-1711.8, -8489.8)` (`19.02015° N`), **`~990 m` north** of the 15 × 15 km grid edge (`z = -7500`). For Phase 0 capture, `worli-seaface` camera was placed inside the grid at `(-1520, -7020)`. **Fix recommended for Phase A (`ADR-0011`):** shift `init.py` to `--lat 18.955` (same 3 × 3 grid size).

## 4. Standalone Performance Measurements (Rules A & B)

- **GL Renderer (`WEBGL_debug_renderer_info`):** `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` (hardware iGPU, **not** SwiftShader).
- **Measurement method (Rule A):** `E.renderer.info.autoReset = false`, calling `E.renderer.info.reset()` once per frame over 12 frames in `?still=1` mode, reporting sum across all passes.
- **Caveat:** `?still=1` calls `window.tickStill(0.016)` synchronously — `p50Ms`/`p95Ms` measure **CPU submit time**, not full GPU-paced `requestAnimationFrame` FPS. Real RAF FPS will be measured in Phases A & C.
- **Console errors (`unique404: []`, `totalPageErrors: 0`):** `18` messages on first shot only (`0` on shots 2–12): `1` `/favicon.ico` 404 (excluded from `unique404`), `15` D3D11 HLSL `warning X3595` (gradient in varying loop), `2` `warning X4000` (`f_sun`, `f_past`). **Zero JS errors, zero WebGL compile failures.**

| Shot (`1280×720`) | Load (s) | Calls | Tris | Geom | Tex | p50 (ms) | p95 (ms) | Errs (c/p) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gateway-dusk-rain` | 33.9 | 170 | 491,684 | 773 | 70 | 2.8 | 5.0 | 18/0 |
| `gateway-day` | 13.4 | 144 | 443,434 | 765 | 55 | 7.9 | 9.7 | 0/0 |
| `marine-drive-dusk-rain` | 15.7 | 213 | 643,933 | 775 | 70 | 12.2 | 14.9 | 0/0 |
| `marine-drive-day` | 15.2 | 188 | 638,381 | 768 | 55 | 9.5 | 18.4 | 0/0 |
| `csmt-dusk-rain` | 14.4 | 248 | 1,041,269 | 775 | 70 | 15.2 | 31.0 | 0/0 |
| `csmt-day` | 15.0 | 221 | 984,695 | 766 | 55 | 27.0 | 127.4 | 0/0 |
| `oval-maidan-dusk-rain` | 17.0 | 197 | 739,586 | 763 | 70 | 13.5 | 21.2 | 0/0 |
| `oval-maidan-day` | 13.9 | 171 | 729,670 | 755 | 55 | 11.3 | 14.9 | 0/0 |
| `worli-seaface-dusk-rain` | 13.0 | 269 | 902,910 | 750 | 70 | 9.3 | 12.3 | 0/0 |
| `worli-seaface-day` | 11.6 | 243 | 896,828 | 742 | 55 | 10.1 | 19.0 | 0/0 |
| `kemps-corner-dusk-rain` | 12.3 | 184 | 802,498 | 770 | 70 | 9.3 | 11.3 | 0/0 |
| `kemps-corner-day` | 12.2 | 158 | 790,106 | 762 | 55 | 8.9 | 10.6 | 0/0 |

## 5. Visual Audit & Bangkok Comparison (Rule C — HARD GATE)

All 12 standalone PNGs in [docs/reports/m7e-screens/standalone/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-screens/standalone/) and all 4 upstream reference shots in [third_party/flyaroundbkk/docs/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/third_party/flyaroundbkk/docs/) (`bangkok.jpg`, `miami.jpg`, `miami-day.jpg`, `rotterdam.jpg`) were opened and inspected at full resolution.

- **Gateway (`gateway-dusk-rain.png`, `gateway-day.png`):** Realistic sea ripples, rain streaks, lush palms & broadleaf canopy, crisp ground shadows, wet specular road sheen, warm/cool lit apartment windows. *Missing/fake:* Gateway arch absent (plain grey plaza), Taj Mahal Palace is a flat beige U-shaped office box (Phase B GLBs replace both), lone 6-story box on the adjacent pier tip, small dark disk/island offshore.
- **Marine Drive (`marine-drive-dusk-rain.png`, `marine-drive-day.png`):** Iconic Queen's Necklace curve glows warm amber/orange into misty dusk rain haze toward Nariman Point; daylight shows convincing sky/cloud reflections on the Arabian Sea and clean traffic flow. *Missing/fake:* Flat sandy/brownish reclamation strip on bottom-left reflects like a muddy puddle during rain; no tetrapods yet (Phase C).
- **CSMT (`csmt-dusk-rain.png`, `csmt-day.png`):** Real train sheds on the left, sweeping junctions, shimmering rain puddles mirroring street lamps, flowering gulmohar/pink trumpet trees, port piers into the harbour. *Missing/fake:* CSMT heritage building renders as flat white courtyard boxes (Phase B GLB replaces); flat brown port apron; `csmt-day` hit `p95=127.4 ms` CPU spike on `984k` tris.
- **Oval Maidan (`oval-maidan-dusk-rain.png`, `oval-maidan-day.png`):** Wankhede Stadium oval footprint clearly recognizable upper-right, Nariman Point skyline left, Arabian Sea behind. *Missing/fake:* Oval Maidan appears as bare reddish-brown dry soil (`g0`/`g1` dry-season Sentinel-2) and turns into a mirror lake in rain; Rajabai & High Court are plain boxes; one central dark tower shows blocky horizontal lit bands.
- **Worli Sea Face (`worli-seaface-dusk-rain.png`, `worli-seaface-day.png`):** Mumbai Coastal Road circular interchange arches cleanly over the Arabian Sea with elevated decks, moving vehicles, dusk reflections, and South Mumbai skyline to the horizon. *Missing/fake:* Bare pink-beige reclamation earth overly reflective in rain; one building overlaps near the ramp edge (check in Phase A `ground-align`); Sea Link pylon outside north grid edge (`--lat 18.955` fixes).
- **Kemps Corner (`kemps-corner-dusk-rain.png`, `kemps-corner-day.png`):** Dense high-rise skyline, warm/cool night windows, red aviation beacons on rooftops, glistening wet arterial road, Coastal Road loop visible upper-left. *Missing/fake:* Completely flat ground (Malabar Hill / Cumballa Hill / Kemps Corner slope missing — known upstream limit); flyover not prominent on flat plane.

**Side-by-side vs upstream `docs/`:**
- **vs `miami-day.jpg` & `rotterdam.jpg`:** Equivalent engine quality — identical volumetric cloud reflections, sea shading, crisp shadows, tropical foliage, and highway geometry. Without custom landmarks yet, Mumbai already matches `miami-day.jpg` visually, especially at Marine Drive and the Coastal Road interchange.
- **vs `bangkok.jpg` & `miami.jpg`:** Identical dusk-rain lighting, wet-street light streaks, rain streaks, warm/cool window grids, and aerial fog. Gap vs `bangkok.jpg` is strictly the expected absence of hand-modelled hero landmarks and neon/signage boards (Phase B/C work).

**HARD GATE VERDICT: PASS.** Proceed to Three.js compatibility decision and Phase A.

## 6. Three.js `0.187.0` Compatibility Test (Rule E)

Tested by swapping the standalone `index.html` import map from `./lib/three.module.min.js` (`REVISION="170"`) to `web/node_modules/three/build/three.module.js` (`REVISION="187"`, accompanied by `three.core.js`):

- GL Renderer: `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)`
- `gateway-dusk-rain` (`h=19.0`, `weather='rain'`, `lite=1`): `title: "ready"`, `threeRevision: "187"`, `calls: 123`, `tris: 391,767`, `0` page errors, `18` console messages (`1` `/favicon.ico` 404 + `17` D3D11 HLSL `X3595`/`X4000` warnings — identical to `r170`).
- `marine-drive-day` (`h=10.5`, `weather='clear'`, `lite=1`): `title: "ready"`, `threeRevision: "187"`, `calls: 118`, `tris: 349,988`, `0` console messages, `0` page errors, `404: []`.
- Visual inspection of `_test_three187_gateway-dusk-rain.png` and `_test_three187_marine-drive-day.png` confirmed full parity with `r170`.
- `pnpm --dir web ls three --depth=1`: single dependency `three@0.187.0`.

**Decision (recorded in [ADR-0011](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0011-env-integration.md)):** **KEEP `three@0.187.0`**. Serve `three.module.js` + `three.core.js` under `/env/lib/` with a single shared import map across both our Vite app and `/env/js/` (`Object.is(THREE, envThree)` asserted at runtime in Phase A).
