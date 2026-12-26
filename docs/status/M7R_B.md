# M7R Phase B Status — CC0 Poly Haven PBR Textures, HDRIs & Mumbai Models

- **Tag:** `m7r-b-complete`
- **Integration commit:** `9d313a5` (merged from `swarm/m7r-materials` @ `237e9e8`, `swarm/m7r-engine` @ `e194e6d`, verifier `swarm/m7r-verifier` @ `8afcdbd`)
- **Prior tags kept intact:** `m7a-complete` (`aa36ef5`), `m7r-a-complete` (`49ddc48`)
- **VRAM / Asset ADR:** [ADR-0010](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0010-pbr-texture-packs-and-vram.md)
- **Machine:** Intel Core i7-1065G7, Intel Iris Plus Graphics (iGPU), 7.7 GB RAM, Windows NT x64

> **Honest Headline:** Real CC0-1.0 Poly Haven photographic PBR textures (`3.37 MB` WebP packs), 5 CC0 Poly Haven pure-sky HDRIs (`5.82 MB`), and 13 deterministic meshopt Mumbai landmark GLBs (`356.7 KB`) are live and verified with **`errs=0` across all 14 `high` deferred hero shots, 4 `low` shots, and both benches**. `csmt.png` sandstone Gothic arches, `taxi-chase.png` hexagonal pavers + yellow/black kerbs + worn asphalt, and `wankhede.png` elliptical stadium bowl + floodlights (sea-bleed FIXED!) are huge leaps forward. Three concrete visual defects were caught during inspection and queued as **Phase C top priorities** (unsuppressed `building_parts` engulfing `haji-ali`/`gateway`/`taj`/`rajabai`, `worli-sea-face-sea-link-south.glb` pylon offset from the twin road decks, and chalky overcast AgX haze / dull olive turf / striped sea waves).

---

## 1. Committed Phase B Asset & VRAM Summary

| Asset Pack | Path | Count | Committed Size | Budget | Provenance |
| --- | --- | --- | --- | --- | --- |
| CC0 Surface PBR WebP | `web/public/pbr/surface/` | `12` layers × 3 maps (`512x512`) | `1.97 MB` | `<= 14 MB` total PBR | Poly Haven `CC0-1.0` (`assets/ASSETS.md`, `data/SOURCES.yaml`) |
| CC0 Facade/Roof PBR WebP | `web/public/pbr/facade/` | `16` layers × 4 maps (`512x512`) | `1.40 MB` | `<= 14 MB` total PBR | Poly Haven `CC0-1.0` + architectural overlays |
| CC0 Pure-Sky HDRIs | `web/public/hdri/` | `5` `.hdr` (`1024x512` RGBE) | `5.82 MB` | `<= 8 MB` | Poly Haven `CC0-1.0`: `clear`, `hazy`, `sunset`, `monsoon`, `night` |
| Mumbai Landmarks (Meshopt GLB) | `web/public/models/landmarks/` | `13` GLBs (`<= 2` mats each) | `356.7 KB` | `<= 12 MB` | `scripts/assets/build-models.mjs` (`needs-review`), override slot `assets/models/overrides/<id>.glb` |
| Upgraded Vehicles / Peds / Props | `web/src/{vehicles,traffic,pedestrians,render}/` | RHD Padmini taxi, 4 traffic kinds, 8 ped variants, 6 trees, 8 props | code | — | Original procedural Three.js; zero auto-rickshaws, zero real logos, zero State Emblem |

### Per-Tier Runtime Texture Memory (`ADR-0010`)
- `low` (`256` surface / `512` facade): measured **`97.35–97.37 MB`** `< 160 MB` budget.
- `high` (`512` surface / `512` facade): measured **`133.33–133.37 MB`** `< 512 MB` budget.
- `ultra`: `1024/1024` arrays (`559.2 MB` `< 768 MB` budget, discrete GPU only).

---

## 2. Verification & Command Evidence (`9d313a5`)

### `make verify` — **Exit 0**
- `eslint .`: PASS (`0` errors, `0` warnings)
- `prettier --check .`: PASS
- `tsc --noEmit`: PASS
- `vitest run --maxWorkers=3`: **32/32 test files, 145/145 tests PASSED**
  - `tests/render/deferredPipeline.test.ts`: **7/7 passed** (`31.1s`, zero warnings)
  - `tests/render/pbrMaterials.test.ts`: **4/4 passed** (`26.9s`, zero warnings)
  - `tests/render/pbrTextures.test.ts`: **7/7 passed** (`9.7s`, uploads all `28` real WebP layers + `clear.hdr` in headless WebGL2!)
  - `tests/render/presetsAndShaders.test.ts`: **3/3 passed** (`38.9s`, zero warnings)
  - `tests/world/landmarkLoader.test.ts`: **4/4 passed**
  - `tests/world/tileManager.test.ts`: **6/6 passed**
- `pytest`: **106 passed** (`82.1s`, 17 upstream Shapely deprecation warnings)
- `vite build` + `node scripts/check-bundle-size.mjs`: **`979.4 KB` raw | `258.2 KB` gzip** (budget: **`900.0 KB` gzip** — **PASS**)

### `make bake` — **Exit 0**
- `Baked 1456 tiles -> web/public/world (587.16 MB uncompressed, max_snap_residual=1.6049 m, max_corridor_poke=1.3283 m, DEM=-1.50..72.75 m, warnings=0, peak_ram=616.8 MB)`
- `Compressed 7466 GLBs: 587.16 MB -> 201.16 MB (-65.7%), content_hash=1a2297da6bb538ec`
- *(8 matching `is_landmark_id` rows suppressed in `buildings_mesh.py`; see Defect #1 below for overlapping `building_parts` / adjacent footprints missed by ID-only suppression.)*

### Driving Benches (`verifier`, `#138`)

| Tier | Mode | Measured (Iris Plus iGPU) | Tex MB / Budget | Draw Calls | Errors | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `low` | `forward` PBR + Landmarks | **PASS (`--assert-perf`)**: `avgFps=46.4`, `p50=16.70 ms`, `p95=33.40 ms`*, `p99=33.60 ms` | `97.37 MB` / `160 MB` | `145` / `250` (`143,108` tris) | **0** | 30s bench: `dist=238.1m`, `tunnels=0`, `flyOff=0`, `wrongWay=0`, `pedInBuilding=0`, `traffic=40/40`, `peds=60/60`, `signals=541`, `tex=15`, `heap=248.53 MB`. *(`p95=33.40 ms` is `0.40 ms` over `33.0 ms` target — profile in Phase C/D.)* |
| `high` | `deferred` + PBR + HDRI + Landmarks | `avgFps=19.9`, `p50=50.00 ms`, `p95=66.80 ms`, `p99=83.10 ms` (iGPU report-only) | `133.37 MB` / `512 MB` | post quad | **0** | 20s bench: `dist=184.2m`, `tunnels=0`, `flyOff=0`, `wrongWay=0`, `pedInBuilding=0`, `traffic=140/140`, `peds=199/200`, `signals=541`, `tex=48`, `heap=195.33 MB` |

### Provenance & Safety Checks (`verifier`, `#138`)
- `assets/ASSETS.md`: +45 rows (`31` Poly Haven refs + `14` model/vehicle/ped/prop rows).
- `data/SOURCES.yaml`: `40` entries total (+31 Poly Haven `CC0-1.0`).
- `web/src/game/creditsData.generated.ts`: regenerated (`39` sources).
- `check-diffs.mjs` (`49ddc48..9d313a5`): `0` `contracts/*` edits, `0` State Emblem, `0` auto-rickshaws, `0` real brand logos in production code (`1` test assertion `not.toContain(...)` in `landmarkLoader.test.ts`).
- `taxi-chase.png` & `taxi-hood-rhd.png`: `0` WebGL/local errors (clicking `Play` logged 3 external CloudFront `.m3u8` radio CORS `net::ERR_FAILED` — addressed in Phase D radio honesty fixes).

---

## 3. All 14 `high` Hero Shots + Vehicles (`docs/reports/m7r-screens/phase-b/`)

Every shot passed with **`errs=0`** (`texMB=133.33–133.37`, zero `404` / GL / HLSL warnings):

| Shot | FPS | Tiles | PNG KB | Honest Self-Critique (vs Phase A & Real Mumbai) |
| --- | --- | --- | --- | --- |
| `gateway` | 25.7 | 70 | 533 | **Defect #1:** An overlapping unsuppressed extruded Gothic building box intersects and swallows most of `gateway-of-india.glb`! Must be cleared via spatial footprint exclusion in Phase C re-bake. |
| `taj` | 20.1 | 29 | 819 | **Improved:** Red onion dome & corner chhatris on Taj Heritage wing read clearly, arched stone facade & curved road look good. **Defect #1:** An unsuppressed grey extruded cube sticks up right behind the red domes. |
| `csmt` | 12.6 | 8 | 933 | **Big win:** Real Poly Haven sandstone ashlar Gothic arches and ground-floor shopfronts look dramatically richer than Phase A! Still hazy/chalky overcast light (Phase C HDRI sky/lighting). |
| `rajabai-highcourt` | 18.7 | 49 | 689 | Clock tower spire & High Court turrets are visible from Oval Maidan; needs spatial suppression around tower base + lush grass tint. |
| `flora-fountain` | 15.1 | 80 | 871 | Needs visual follow-up on distant tile sea-bleed once near-ring pre-load gate lands in Phase D. |
| `oval-maidan` | 19.2 | 30 | 702 | **Improved:** Rajabai spire & High Court turrets now punctuate the skyline, smooth zero-seam turf. **Still fake:** `maidan_turf` reads dull grey-olive instead of lush Mumbai green; heavy pale fog washes towers. |
| `marine-drive-sunset` | 22.0 | 18 | 470 | Dusty peach sky over bright striped blue waves instead of golden-orange Arabian Sea sunset (Phase C `atmosphere`). |
| `marine-drive-night` | 15.4 | 12 | 500 | Lit windows, beacons, and clouds render cleanly; sky still reads too bright twilight blue-grey (Phase C `atmosphere`). |
| `queens-necklace` | 22.5 | 19 | 645 | Needs deeper night sky contrast and a continuous curved amber lamp necklace along Marine Drive. |
| `haji-ali` | 30.8 | 23 | 514 | **Defect #1 (Critical):** Giant blank grey extruded box (`building_part` / overlapping polygon) **completely engulfs** `haji-ali-dargah.glb`! Causeway pier stops at the box wall. |
| `worli-seaface` | 34.8 | 40 | 559 | **Defect #2 (Critical):** Iconic A-frame Sea Link pylon & stay-cable fan render cleanly, **but** float ~15–20 m above and laterally offset from the twin `roads.parquet` `Rajiv Gandhi Sea Link` decks (`p0=(-1575.1,-7685.5)`..`(-1835.2,-6774.5)`). |
| `wankhede` | 19.1 | 47 | 752 | **Big win:** Elliptical stadium bowl, roofed grandstands, 4 floodlights, curved coconut palms, and weathered concrete roofs look genuinely grounded; **sea-bleed inside the bowl is GONE!** Outfield turf just needs warmer green tint. |
| `racecourse` | 18.9 | 13 | 448 | Zero grass tile seams; dull olive-grey turf and heavy overcast haze (Phase C). |
| `kemps-flyover` | 20.4 | 34 | 1,137 | Dense urban grid, rooftop tanks/ACs/beacons, real weathered asphalt & facades; hazy overcast lighting flattens contrast. |
| `taxi-chase.png` | — | — | 892 | **Big win:** Hexagonal concrete pavers, yellow/black Mumbai kerbs, worn tarmac with dashes, and arched Gothic stone windows look awesome! **Still fake:** taxi rear is blocky black/yellow; coconut palm fronds look like thin dark straight sticks. |
| `taxi-hood-rhd.png` | — | — | 716 | `hood` camera sits on the front bonnet ahead of the windshield, so the new RHD steering wheel/gauge pod aren't visible yet. |

`low` shots (`docs/reports/m7r-screens/phase-b/low/`, all `errs=0`, `texMB=97.35–97.37`): `gateway` (`59.7 fps, 92 draws`), `csmt` (`59.9 fps, 118 draws`), `oval-maidan` (`59.5 fps, 109 draws`), `marine-drive-sunset` (`59.9 fps, 36 draws`).

---

## 4. Phase C Priority Handoff (for `atmosphere` + `ground-truth`)
1. **Spatial hero-landmark box suppression (`ground-truth` full re-bake):** Suppress ALL `buildings.parquet` AND `building_parts.parquet` polygons intersecting tight horizontal exclusion footprints/bounds around the 8 hero GLB landmarks (`gateway-of-india`, `taj-mahal-palace`, `csmt`, `rajabai-clock-tower`, `mumbai-university-high-court`, `flora-fountain`, `wankhede-stadium`, `haji-ali-dargah`), eliminating the 90 m Haji Ali engulfing box, Gateway intersecting box, Taj rear cube, and Rajabai base cube.
2. **Snap `worli-sea-face-sea-link-south.glb` onto actual road geometry:** Align pylon & cable-stayed deck exactly onto `roads.parquet` `Rajiv Gandhi Sea Link` `layer=1` twin decks (`(-1575.1,-7685.5)` to `(-1835.2,-6774.5)`).
3. **Atmosphere & material realism (`atmosphere`):** Replace chalky overcast AgX haze with real Poly Haven HDRI sky rendering, punchy golden sunset, deep dark starry night with full curved Queen's Necklace amber glow, warmer lush green tint on `maidan_turf` / Wankhede outfield, non-repeating sea wave normals, and fuller tapered coconut palm fronds.
4. **Camera & perf polish (Phase C/D):** Pull `hood` cam slightly back into cabin so the RHD steering wheel/gauge pod show; trim `0.40 ms` from Low `p95` (`33.40 -> <= 33.0 ms`); investigate `flora-fountain` tile bleed.
5. **`ground-truth` scope:** `height_overrides.yaml` (~60 sourced notable buildings), licensable orthophoto/imagery research, OSM/Overture street furniture placement, and `docs/reports/3d-tiles-feasibility.md` (feasibility note ONLY — do not integrate Google Photorealistic 3D Tiles).
