# Status: M7 Phase A — Ground, Sea, Sky, Lighting, Roads & Facades

2026-12-24 / `main` (tagged `m7a-complete`)

## Done

- **Step 0 baseline & shared infra (`17bfb61`):**
  - Re-verified M6 baseline ([docs/reports/m7-baseline.md](../reports/m7-baseline.md)): `make verify` exit `0`, `playthrough.mjs` exit `0` (`98` remote `200`s, `10.22 MB` start-view), `soak-m3.mjs --mode=bench` exit `0` (`avgFps=58.5`, `p50=16.70 ms`, `p95=16.90 ms`, `draws=111`).
  - Added generic `extraAttributes` glTF pass-through + zero-copy worker transfer (`tileBinaryDecoders.ts`, `tileManager.ts`), separate `gpuTextureMb` tracking (`worldInterfaces.ts`, `overlay.ts`), all 14 canonical hero-shot bookmarks (`cityConfig.ts`, `worldScene.ts`, `debugPanel.ts`, `main.ts`), [ADR-0008](../decisions/ADR-0008-m7-art-pass-attributes.md), [assets/models/overrides/README.md](../../assets/models/overrides/README.md), and `scripts/verify/capture-hero-shots.mjs`.
  - Captured all 14 baseline hero shots into `docs/reports/m7-screens/baseline/` (adjusted `kemps-flyover` to clear a `74.18 m` tower at `(-2290.4, -971.2)` and pulled `queens-necklace` inside Low `drawDistanceM=600`).
- **Ground, sea, sky, lighting, roads (`ground`, `swarm/m7-ground` @ `63b1e92` merged at `d7a2fe9`):**
  - Added `pipeline/src/sb_pipeline/ground/classifier.py` and `VEC4` export in `tiler/glb.py`; baked `_GROUND_CLASS`, `_GROUND_BLEND`, `_SHORE_DIST`, `_BASE_AO` onto `l0`/`l1` terrain and `_SHORE_DIST` onto `l0` water, with green-zone safeguards for Oval/Azad/Cross Maidan, Mahalaxmi Racecourse, Hanging Gardens & Kamala Nehru Park.
  - Root-caused and fixed the Racecourse square corner notch (`l0` beige `macrocolor.webp` vs `l1` dark grey fallback).
  - Added deterministic `scripts/assets/ground-atlas.mjs` -> `web/public/textures/ground-atlas.png` (`1024x512`, `727.0 KB`, 4x2 seamless `256x256` slots) and `web/src/render/groundMaterial.ts`.
  - Added `seaMaterial.ts` (6-octave domain-warped waves, murky coastal -> deep sapphire depth tint, lacy shoreline foam, sun/moon glitter, sky-matched horizon haze), `instances.py` tetrapods (`type_id=2`), promenade bollards (`type_id=6`), and `extract_marine_drive_lamps()` Queen's Necklace lamps with companion warm additive night glow pools/halos (`lighting.ts`, `materials.ts`).
  - Upgraded `sky.ts` (multi-layer drifting FBM clouds, richer sunset rose gradients, lifted night ambience), added `postfx.ts` (disabled with zero render-target allocation on `low`), and exported `createHeadlightPoolMesh()` (replaced faceted 10-sided `ConeGeometry` headlight cones in `web/src/vehicles/taxiModel.ts`).
  - Upgraded `roads_mesh.py` / `roadMaterial.ts` with full-profile mitered tangents before tile slicing (fixing Gateway bend slope seam and Marine Drive median stepping), vertical kerb riser bands, wear/tar patches, faded markings, manhole decals, and monsoon wetness.
- **Procedural Mumbai building facades & roof props (`facades`, `swarm/m7-facades` @ `ebdbcc4` merged at `84966ea`):**
  - Added deterministic `scripts/assets/facade-atlas.mjs` -> `facade-atlas-albedo.png` (`1024x1024`, `502.6 KB`) and `facade-atlas-mask.png` (`1024x1024`, `80.1 KB`), total `10.67 MB` GPU w/ mips (`0` external deps, `0` native KTX2 CLI).
  - Added `pipeline/src/sb_pipeline/tiler/facade_attrs.py` emitting `_STOREY_COUNT`, `_GROUND_FLOOR` (with `4.2 m` `l0` band split), `_FACADE_WIDTH`, `_BASE_AO`, plus deterministic rooftop water tanks / AC units / antennas / telecom masts (`type_id=10..14`, excluded from Victorian Gothic, heritage landmarks, and religious roofs).
  - Added `facadeAtlas.ts`, `buildingMaterial.ts`, `roofProps.ts`, and `web/src/render/shaders/buildingShaders.ts` (per-building `_BUILDING_SEED` variation, Art Deco pastels/eyebrow relief, Gothic sandstone arches, chawl washes/monsoon stains, mid-rise shopfronts w/ blank signboard slot ready for Phase B signage, glass sky reflections, blinking red beacons on towers `>60 m`, warm/cool night windows, `uDebugColorMode`, safe fallback when additive attrs absent).
- **Integration, combined full-world rebake & shader fixes (`9f6dd7d` + Phase A polish):**
  - Wired `facade_attrs.py` + roof props into `buildings_mesh.py`/`baker.py`, `createBuildingMaterialSet` + `RoofPropManager` + `getSharedTextureBytes()` into `materials.ts`/`tileManager.ts`, `createHeadlightPoolMesh()` into `taxiModel.ts`, and appended all 5 provenance rows to [assets/ASSETS.md](../../assets/ASSETS.md).
  - Fixed pandas `NaN` float `.strip()` in `ground/classifier.py`, served `/textures/*.png` in `presetsAndShaders.test.ts`, eliminated ANGLE/D3D11 `warning X4000: f_bldgArchetypeTint_int` via single-exit `res` assignments in `buildingShaders.ts`, and switched `sampleGroundSlot` in `groundMaterial.ts` to `textureGrad` with clamped derivatives.

## Verification & Metrics (All Commands Exit `0`)

- `make bake-fixture`: **exit `0`** — `36` tiles, `3.91 MB -> 0.86 MB (-78.0%)`, `max_snap_residual=0.0000 m`, `max_corridor_poke=0.0000 m`, `warnings=0`, `peak_ram=174.4 MB`.
- `make bake` (combined full-world): **exit `0`** — `1,456` tiles, `587.57 MB -> 201.32 MB (-65.7%)`, `max_snap_residual=1.6049 m`, `max_corridor_poke=1.3283 m`, `DEM=-1.50..72.75 m`, `warnings=0`, `peak_ram=685.1 MB`, `content_hash=203e23fc211a33c8`.
- Start-view ring `t_1_14` (`49` tiles): **`4.61 MB` l0 / `7.28 MB` all LODs** (`< 12 MB` budget).
- `make verify`: **exit `0`** — ESLint, Prettier, `tsc --noEmit`, **`28/28` Vitest** (incl. `tileManager` 200-cycle GPU leak test, `facadeMaterial`, `presetsAndShaders` headless WebGL2 compile), **`106/106` Pytest**, `vite build`, `check-bundle-size.mjs`: **`701.0 KB` raw / `184.7 KB` gzip** (`30.8%` of `600.0 KB` budget).
- `node scripts/verify/soak-m3.mjs --mode=bench --world=world --preset=low --duration=30 --assert-perf`: **exit `0`** (zero WebGL/console warnings!)
  - `frames=1753`, `avgFps=58.4`, **`p50=16.70 ms`**, **`p95=17.00 ms`**, `p99=33.30 ms`, **`draws=122`**, `tris=78,311`, `physicsStepMs=0.300`
  - `geom steady=91 t90=91 final=121 (lateDelta=30)`, `tex steady=10 final=11 (delta=1)`, `heap=76.08 MB (delta=2.35 MB)`
  - `dist=245.1 m`, `wp=16/761`, `tunnels=0`, `flyOff=0`, `maxStuck=0.0 s`, `wrongWay=0`, `pedInBuilding=0`, `maxTraffic=40/40`, `maxPeds=60/60`, `signals=541`, `maxKinBodies=5`.
- `node scripts/verify/capture-hero-shots.mjs --phase=phase-a --world=world --preset=low --shots=gateway,csmt,rajabai-highcourt,oval-maidan,marine-drive-sunset,marine-drive-night,worli-seaface,queens-necklace,racecourse`: **exit `0`** (`errs=0` on all 9 shots).
- `check-diffs.mjs` (run by `@verifier` on `17bfb61..9f6dd7d`): `136` files, `0` brand hits, `0` `contracts/*` edits, `0` `PointLight`/`SpotLight` matches; `materials.ts` owns and disposes `ground`/`road`/`sea` materials.

## Hard Budgets Table (Phase A, Low Preset)

| Budget | Target | Measured Phase A | Status |
| --- | --- | --- | --- |
| Free-fly FPS (`p50`) | `>= 45 fps` | `57.3–60.0 fps` across 9 hero shots | PASS |
| Driving + traffic FPS (`p50`) | `>= 40 fps` | `58.4 fps` avg / `p50 = 16.70 ms` (`59.9 fps`) | PASS |
| Frame time (`p95`) | `< 33 ms` | `17.00 ms` | PASS |
| Draw calls (Low) | `< 250` | `13–113` (hero shots), `122` (driving bench) | PASS |
| GPU texture memory (Low) | `< 160 MB` | `13.33–13.37 MB` (incl. shared ground + facade atlases) | PASS |
| Main JS bundle (gzip) | `< 600 KB` | `184.7 KB` gzip | PASS |
| Start-view tile ring (`t_1_14`) | `< 12 MB` | `4.61 MB` l0 / `7.28 MB` all LODs | PASS |
| Real-time point lights / per-bldg draws | `0` | `0` | PASS |

## Phase A Hero Shots & Honest Self-Critique

Metrics from `docs/reports/m7-screens/phase-a/metrics.json` (`1280x720`, Low preset, `errs=0` on all 9):

| Shot | Pair | FPS | Draws | Tris | `texMB` | Honest Self-Critique (What Still Looks Wrong) |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `gateway` | [pair](../reports/m7-screens/phase-a/pairs/gateway.png) | 58.7 | 80 | 60,341 | 13.36 | Shoreline foam, wet sand, and coastal water tint look dramatically better than baseline, and Taj behind shows sandstone arches. **Still wrong:** the Gateway itself is an extruded footprint with heavy dark arch blotches across narrow wall segments; Phase B replaces it with a bespoke Gateway GLB & Taj Palace GLB. |
| `csmt` | [pair](../reports/m7-screens/phase-a/pairs/csmt.png) | 60.0 | 113 | 80,439 | 13.36 | Sandstone Gothic arches, paved plaza, and worn asphalt road with manhole detail are a night-and-day leap over flat beige boxes. **Still wrong:** CSMT is still a rectangular block without its central ribbed dome/turrets/platform shed (Phase B), and nearby trees are still blocky geometric canopies. |
| `rajabai-highcourt` | [pair](../reports/m7-screens/phase-a/pairs/rajabai-highcourt.png) | 60.0 | 89 | 62,703 | 13.37 | Oval Maidan is cleanly green with crisp road edges and Gothic sandstone tones on the foreground University/High Court blocks. **Still wrong:** Rajabai Clock Tower and High Court turrets are not yet sculpted (Phase B), and trees remain low-poly spheres/polyhedra. |
| `oval-maidan` | [pair](../reports/m7-screens/phase-a/pairs/oval-maidan.png) | 58.1 | 97 | 74,296 | 13.36 | Huge improvement from desert sand to lush green turf, drifting sky clouds, glass towers with blinking aviation beacons, and terracotta heritage roofs. **Still wrong:** faint hairline vertical grid lines still appear at grazing angle across the grass slot boundary (tweak `localUv` inset / seamless edge margin in Phase B/C); no cricket nets or boundary fence yet (Phase B). |
| `marine-drive-sunset` | [pair](../reports/m7-screens/phase-a/pairs/marine-drive-sunset.png) | 60.0 | 36 | 8,147 | 13.35 | Rose-amber sunset clouds and multi-octave waves completely remove the baseline striped ocean banding. **Still wrong:** promenade silhouettes at this distance still lack closer tetrapod detail and palm rows (Phase B props). |
| `marine-drive-night` | [pair](../reports/m7-screens/phase-a/pairs/marine-drive-night.png) | 60.0 | 39 | 8,448 | 13.35 | Sky clouds, indigo sea, warm window dots, and the first row of warm amber Queen's Necklace lamps are now visible instead of pitch black. **Still wrong:** distant curve lamps disappear beyond `l0` / Low `drawDistanceM=600`, so the glowing arc is short rather than sweeping continuously to Nariman Point; add an `l1` emissive lamp-row ribbon in Phase B/C. |
| `worli-seaface` | [pair](../reports/m7-screens/phase-a/pairs/worli-seaface.png) | 57.3 | 13 | 11,800 | 13.33 | Multi-octave deep Arabian Sea waves and seamless horizon haze look far more natural than baseline's harsh horizon stripe. **Still wrong:** the two Sea Link deck ribbons still end abruptly mid-ocean with no pylon or cable-stay fan (Phase B landmark GLB). |
| `queens-necklace` | [pair](../reports/m7-screens/phase-a/pairs/queens-necklace.png) | 59.7 | 32 | 6,853 | 13.34 | Moonlit wave sparkle and night cloud layer transformed the empty black frame, and foreground Art Deco windows read clearly. **Still wrong:** only 1–2 warm lamp orbs show at the far-left edge because `lamps.bin` is `l0`-only and Low `drawDistanceM=600`; distant promenade needs a lightweight `l1`/global emissive Queen's Necklace curve. |
| `racecourse` | [pair](../reports/m7-screens/phase-a/pairs/racecourse.png) | 59.9 | 41 | 18,661 | 13.36 | Baseline square missing-terrain corner notch is **completely fixed** and the harsh horizon band is gone; racecourse turf reads clearly green. **Still wrong:** faint hairline diagonal/vertical tiling lines remain on the vast flat grass, and the oval track rail/grandstand aren't built yet (Phase B). |

## Decisions & Phase Gate A

- Kept `contracts/*` completely frozen; all M7 additions follow [ADR-0008](../decisions/ADR-0008-m7-art-pass-attributes.md).
- Deferred `landmarks`, `props`/signage/height overrides, and `vehicles-art`/`polish` to Phases B and C.
- **Mandatory Phase Gate A:** Remaining Gemini quota dropped to **`18%`–`24%`** (`< 30%`, resets `2026-12-24T16:36:04Z`). Per milestone rules, Phase A is tagged `m7a-complete`, pushed, and paused cleanly before Phase B.

## Machine used

- **CPU:** Intel(R) Core(TM) i7-1065G7 CPU @ 1.30GHz
- **GPU:** Intel(R) Iris(R) Plus Graphics
- **RAM:** 7.7 GB
- **OS:** Windows (NT x64)
- **Browser:** Google Chrome (headless via `playwright-core`, WebGL2)
