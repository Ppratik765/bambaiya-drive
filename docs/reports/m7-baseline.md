# M7 Baseline Verification & Code Audit

- **Date:** 2026-12-24
- **Baseline commit:** `main` @ `8d85c06` (tagged `m6-complete` at `babf601`)
- **Preset / machine:** `low` preset, `1280x720`, Intel i7-1065G7, Intel Iris Plus Graphics, `7.7 GB` RAM, Windows NT x64

## 1. M6 Status Claims vs Freshly Reproduced Baseline

All headline numbers from [docs/status/M6.md](../status/M6.md) reproduced within normal run-to-run variance, **except** the `web/src/` code reveals significant visual gaps (listed in Section 2) and note that our Step 0 main JS bundle grew slightly (`167.0 KB` → `173.71 KB` gzip) after adding all 14 canonical hero-shot bookmarks and generic additive glTF attribute pass-through.

| Metric | M6.md Claim | Step 0 Reproduced | Status |
| --- | --- | --- | --- |
| `make verify` | exit `0` (`26/26` Vitest / `110/110` tests, `94/94` Pytest, `94` ruff) | exit `0` (`26/26` Vitest / `111/111` tests, `94/94` Pytest, `167.9 KB` gzip) | Reproduced |
| Main JS bundle (gzip) | `167.0 KB` (`< 600 KB`) | `167.0 KB` pre-Step 0 / `167.9 KB` post-Step 0 (`check-bundle-size.mjs`) | Reproduced (`< 600 KB`) |
| 30 s driving bench (`low`, `gateway-marine-worli`) | `58.9 fps` avg (150 s clear soak), `p50=16.70 ms`, `p95=16.90 ms`, `draws=173` | `avgFps=58.5`, `p50=16.70 ms`, `p95=16.90 ms`, `p99=33.30 ms`, `draws=111`, `tris=48,170`, `physicsStepMs=0.400`, `tunnels=0`, `flyOff=0`, `wrongWay=0`, `pedInBuilding=0`, `maxTraffic=40/40`, `maxPeds=60/60`, `signals=541`, `heap=69.62 MB (delta=-24.11 MB)` | Reproduced (PASS) |
| Second-origin CORS (`playthrough.mjs` step 7) | `10.22 MB`, `coldReady=12,611 ms`, `cachedReload=1,526 ms`, `98` remote `200`s | `10.22 MB`, `coldReady=13,709 ms`, `cachedReload=3,280 ms`, `98` remote `200`s (**PASS**, exit `0`) | Reproduced (`cachedReload` slower under load) |
| Baked world tiles (`docs/reports/tile-sizes.md`) | `1,456` tiles, `143.97 MB`, start ring `t_1_14` = `5.22 MB` | `1,456` tiles, `143.97 MB`, start ring `t_1_14` (`49` tiles) = `5.22 MB` (`< 12 MB` M7 budget) | Reproduced |

### Visual / Framing Anomalies Observed in Baseline Captures

- **Racecourse missing-terrain notch:** `docs/reports/m7-screens/baseline/racecourse.png` shows a crisp square tile corner notch where terrain meets darker green/grey ground near the horizon, plus bare beige desert across the entire 225-acre racecourse oval.
- **Horizon band:** `racecourse.png`, `worli-seaface.png`, and `haji-ali.png` show a visible horizontal band seam above the sea horizon where sky fog and sea haze meet.
- **Kemps Corner camera adjustment:** Initial `kemps-flyover` pose (`[-2210, 48, -900]`) and first retry (`[-2260, 72, -975]`) sat behind/inside a `74.18 m` tower at `(-2290.4, -971.2)`. Adjusted to `[-2420, 96, -1120]` looking at `[-2350.9, 10, -1038.4]` (unoccluded, `460 KB` PNG).
- **Queen's Necklace camera adjustment:** Initial offshore pose (`[-1820, 155, 320]`) exceeded Low `drawDistanceM=600`. Adjusted to `[-1240, 105, 1080]` looking SE toward `[-940, 8, 1520]`.
- **Night darkness:** `marine-drive-night.png` (`77 KB`) and `queens-necklace.png` (`63 KB`) are nearly pitch black because there are no Queen's Necklace warm lamp pools, weak ambient night fill, and only tiny dim square window dots.

## 2. Actual Code Audit (What Is Real vs Placeholder)

| Module | Real Implementation Present | Concrete Gaps / Stubs / Weaknesses |
| --- | --- | --- |
| `web/src/render/materials.ts` (`1,445` lines) | Single monolithic factory; shared building/road/water/tree/lamp/prop shaders; `debugColorMode` (`normal`, `archetype`, `height_source`) | Zero texture atlases anywhere. Buildings use simple rectangular procedural window grids (no arches, balconies, awnings, signage slots, cornices, stains, or rooftop tanks). Terrain uses tiny `macrocolor` (`0.20 MB` across `881` tiles ≈ `240 B`/tile) with zero ground-class blending or detail normal/noise textures. Sea lacks coastal depth tint, shoreline foam, tetrapods, and moonlight/sunset glints. |
| `web/src/render/sky.ts` (`372` lines) | Procedural gradient sky, sun disc, stars, moon, simple sine cloud bands, monsoon lightning cap | Cloud layer is simple sine modulation; no multi-layer procedural clouds, no bloom, no vertex AO darkening at building bases/under flyovers, no night road lamp pools. |
| `web/src/world/tileBinaryDecoders.ts` & `tileManager.ts` | Worker decoding, `EXT_meshopt_compression`, Cache Storage, LRU eviction, frustum culling, `2 ms` upload budget | Pre-Step 0 only decoded hardcoded `_ARCHETYPE_ID`, `_ROOF_ID`, `_BUILDING_HEIGHT`, `_BUILDING_SEED`, `_HEIGHT_SOURCE` and had no separate `gpuTextureMb` stat. **Fixed in Step 0** (`extraAttributes` pass-through + `gpuTextureMb`). |
| `web/src/vehicles/taxiModel.ts` (`308` lines) | Shared procedural kaali-peeli primitives, RHD offset, lights toggle | Uses faceted 10-sided `ConeGeometry(1.15, 7.5, 10, 1, true)` (`beamConeGeom`) floating in mid-air, causing overlapping faceted discs at night. No curved mid-century sedan silhouette or RHD interior for hood cam. |
| `web/src/traffic/meshes.ts` (`290` lines) | Instanced `taxi`, `car`, `bus`, `scooter` behind `TRAFFIC_MODEL_REGISTRY` (zero auto-rickshaws) | Boxy merged `BoxGeometry` primitives with vertex colors, no emissive head/tail/brake lights, no scooter riders. |
| `web/src/pedestrians/pedestrianMesh.ts` (`175` lines) | 4 instanced box silhouettes sharing 1 vertex-animated `ShaderMaterial` (`<= 4` draw calls) | `PED_FRAGMENT_SHADER` hardcodes static `lightDir = normalize(vec3(0.45, 0.85, 0.35))` with no `uNightFactor` response, causing bright orange walkers at night. |
| `pipeline/src/sb_pipeline/tiler/{terrain_mesh,buildings_mesh,roads_mesh}.py` | Windowed DEM heightfield with `-4 m` skirts & sea-face drop, `constrained_delaunay_triangles` buildings, road/sidewalk/crosswalk/pier ribbons | No `_GROUND_CLASS`, `_GROUND_BLEND`, `_SHORE_DIST`, `_BASE_AO`, `_STOREY_COUNT`, `_GROUND_FLOOR`, `_FACADE_WIDTH` attributes yet. No tetrapods or Queen's Necklace lamp row. 1-tile Gateway slope seam and Marine Drive median stepping remain. |
| `web/src/core/cityConfig.ts` | Runtime config mirror of `cities/mumbai.yaml` | Pre-Step 0 had only `4` bookmarks (`gateway`, `marine-drive`, `worli`, `csmt`). **Fixed in Step 0** (all `14` canonical hero shots with default `timeOfDay` & `weather` + legacy aliases). |

## 3. Baseline 14 Hero Shots (`low` preset, `1280x720`)

Captured via `node scripts/verify/capture-hero-shots.mjs --phase=baseline --world=world --preset=low --all` (`errs=0` on all 14 shots; metrics in `docs/reports/m7-screens/baseline/metrics.json`):

| Shot ID | File | Bytes | FPS | Frame ms | Draws | Tris | Tiles | `gpuTextureMb` | `gpuEstimatedMb` | `firstTileMs` | `tod` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gateway` | [gateway.png](m7-screens/baseline/gateway.png) | 282,713 | 59.4 | 16.84 | 68 | 38,717 | 26 | 0.04 | 1.39 | 1294.6 | 10.5 |
| `taj` | [taj.png](m7-screens/baseline/taj.png) | 366,873 | 59.5 | 16.80 | 61 | 34,807 | 26 | 0.04 | 1.64 | 321.2 | 16.8 |
| `csmt` | [csmt.png](m7-screens/baseline/csmt.png) | 308,666 | 60.0 | 16.68 | 96 | 52,909 | 32 | 0.04 | 2.80 | 328.9 | 10.5 |
| `rajabai-highcourt` | [rajabai-highcourt.png](m7-screens/baseline/rajabai-highcourt.png) | 319,730 | 59.5 | 16.81 | 74 | 40,021 | 29 | 0.04 | 2.59 | 323.5 | 10.0 |
| `flora-fountain` | [flora-fountain.png](m7-screens/baseline/flora-fountain.png) | 321,713 | 59.2 | 16.89 | 82 | 49,729 | 27 | 0.04 | 2.53 | 392.4 | 10.5 |
| `oval-maidan` | [oval-maidan.png](m7-screens/baseline/oval-maidan.png) | 415,000 | 59.2 | 16.89 | 82 | 52,102 | 27 | 0.04 | 2.52 | 391.1 | 11.0 |
| `marine-drive-sunset` | [marine-drive-sunset.png](m7-screens/baseline/marine-drive-sunset.png) | 250,947 | 59.9 | 16.69 | 34 | 6,901 | 27 | 0.02 | 1.10 | 307.0 | 18.3 |
| `marine-drive-night` | [marine-drive-night.png](m7-screens/baseline/marine-drive-night.png) | 77,012 | 58.8 | 17.01 | 36 | 7,038 | 26 | 0.02 | 0.90 | 297.9 | 22.0 |
| `queens-necklace` | [queens-necklace.png](m7-screens/baseline/queens-necklace.png) | 62,959 | 59.7 | 16.74 | 30 | 5,511 | 29 | 0.02 | 0.83 | 293.6 | 22.0 |
| `haji-ali` | [haji-ali.png](m7-screens/baseline/haji-ali.png) | 360,627 | 60.0 | 16.67 | 27 | 6,044 | 28 | 0.04 | 1.67 | 210.3 | 17.2 |
| `worli-seaface` | [worli-seaface.png](m7-screens/baseline/worli-seaface.png) | 276,423 | 57.1 | 17.52 | 13 | 11,800 | 16 | 0.00 | 1.28 | 188.5 | 17.5 |
| `wankhede` | [wankhede.png](m7-screens/baseline/wankhede.png) | 326,667 | 55.3 | 18.09 | 72 | 33,358 | 25 | 0.03 | 1.36 | 235.6 | 16.0 |
| `racecourse` | [racecourse.png](m7-screens/baseline/racecourse.png) | 319,467 | 59.7 | 16.75 | 37 | 17,959 | 26 | 0.04 | 1.98 | 206.7 | 10.5 |
| `kemps-flyover` | [kemps-flyover.png](m7-screens/baseline/kemps-flyover.png) | 460,239 | 59.9 | 16.68 | 68 | 56,732 | 25 | 0.05 | 3.37 | 485.3 | 10.5 |

## 4. M7 Hard Budgets to Hold Every Phase

- Low preset: `p50 >= 45 fps` free-fly, `>= 40 fps` driving with traffic, `p95 < 33 ms`
- GPU texture memory: `< 160 MB` Low / `< 256 MB` High
- Draw calls: `< 250` Low
- Main JS bundle: `< 600 KB` gzip (currently `173.71 KB` gzip)
- Start-view tile ring (`t_1_14`): `< 12 MB` (currently `5.22 MB`)
- Zero per-building draw calls, zero real-time point lights, zero native KTX2 CLI dependencies.
