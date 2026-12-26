# M7R Phase A Status — Custom WebGL2 Deferred Pipeline & PBR Texture Arrays

- **Tag:** `m7r-a-complete`
- **Integration commit:** `46006c3` (merged from `swarm/m7r-engine` @ `a09fb62`, `swarm/m7r-materials` @ `40520ee`, verifier `swarm/m7r-verifier` @ `0b2ed5f`)
- **Base tag kept intact:** `m7a-complete` (`aa36ef5`)
- **Architecture ADR:** [ADR-0009](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0009-m7r-deferred-webgl2-and-tiers.md)
- **Machine:** Intel Core i7-1065G7, Intel Iris Plus Graphics (iGPU), 7.7 GB RAM, Windows NT x64

> **Honest Headline:** The custom WebGL2 deferred MRT rendering foundation (`gbuffer`, `csm`, `probe`, `skyvis`, `gtao`, `volumetrics`, `lightingPass`, `postStack` with TAA, log-luma auto-exposure, 4-mip Kawase bloom, AgX/ACES, CAS) and dual-mode `THREE.DataArrayTexture` PBR material bank (`33.33 MB` starter arrays) are live, verified with **zero WebGL/GLSL/HLSL warnings across all 14 `high` deferred hero shots and both benches**, and **`low` forward PBR easily clears all iGPU budgets**. Visually, Phase A is still **pre-content** (256px procedural starter textures, no HDRIs, no real 3D landmark/vehicle models yet), and **overcast/washed-out AgX tone mapping + excessive Rayleigh haze + sea-wave striping + unloaded-tile/low-DEM sea bleed** need fixing in Phases B and C.

---

## 1. Root Causes Fixed During Phase A Verification

Before sign-off, verifier (`#124`) caught 3 critical deferred bugs that caused invisible world geometry, WebGL MRT errors, and overexposed night/sunset shots. All 4 root causes were isolated via live GL2 probes and fixed cleanly in `a09fb62`, `40520ee`, and `46006c3`:

1. **Invisible terrain/buildings/roads on `high` deferred:** `SkyController.attachToScene` sets `scene.background = this.fog.color`. Three.js `WebGLBackground.render` treats any `THREE.Color` background as `forceClear = true`, ignoring `renderer.autoClear = false` and wiping `gpu.lighting.hdrTarget` color + blitted G-buffer depth before Pass 8 (`forward`), plus corrupting Pass 2 (`gbuffer`). **Fix:** save and null `scene.background` inside `DeferredPipeline.render()` `try`/`finally`, and set `renderer.autoClear = false` before Pass 2 draw.
2. **`GL_INVALID_OPERATION: Active draw buffers with missing fragment shader outputs` (up to 259/shot):** `pbrSeaMaterial.ts` uses `glslVersion: THREE.GLSL3` (single output) with `userData.m7rPass = 'forward-transparent'`, but `gbuffer.ts`, `worldScene.ts`, and `tileManager.ts` classified any `GLSL3` shader as `'gbuffer'`. **Fix:** explicit `userData.m7rGbuffer = true/false` on all PBR materials and unified `isDeferredGbufferMaterial()` excluding `m7rPass === 'forward-transparent'` and `m7rGbuffer === false`.
3. **HLSL `warning X3595` (gradient instruction in varying loop):** Replaced `texture()` inside loops/branches with `textureLod(..., 0.0)` / hoisted `textureGrad` across `gtao.ts`, `volumetrics.ts`, `csm.ts`, `lightingPass.ts`, `postStack.ts`, `pbrCommon.glsl.ts`, `pbrGroundMaterial.ts`, `pbrBuildingMaterial.ts`, and `pbrSeaMaterial.ts`.
4. **Double-gamma AgX & runaway auto-exposure:** `toneMapAgx` returned sRGB-curved values into `FINAL_COMPOSITE_FRAG_GLSL3`, which then applied `linearToSrgb` a second time; `LUMA_ADAPT_FRAG_GLSL3` boosted dim night/sunset scenes by `2.8 * 1.25 = 3.5x`. **Fix:** linearized `toneMapAgx` output before the single `linearToSrgb`, and added calibrated `uMinExposure`/`uMaxExposure`/`uKeyValue` curves keyed by `sunsetFactor` and `nightFactor`.

---

## 2. Verification & Command Evidence

### `make verify` (on `46006c3`) — **Exit 0**
- `eslint .`: PASS
- `prettier --check .`: PASS
- `tsc --noEmit`: PASS
- `vitest run --maxWorkers=3`: **30/30 test files passed, 134/134 tests passed** (`30.35s`)
  - `tests/render/deferredPipeline.test.ts`: **7/7 passed** (includes `scene.background` regression test asserting red G-buffer box renders red and occludes blue forward box; zero `X3595`/`X4000`/`Program Info Log`/`GL_`/`FRAMEBUFFER` warnings; `texDelta = 0` across tier cycles)
  - `tests/render/pbrMaterials.test.ts`: **4/4 passed** (explicit `m7rGbuffer` tagging, 4-MRT + forward GLSL3 compile, zero warnings)
  - `tests/world/tileManager.test.ts`: **6/6 passed**
- `pytest`: **106 passed** (`41.89s`, 17 upstream Shapely deprecation warnings)
- `vite build` + `node scripts/check-bundle-size.mjs`:
  - `assets/index-ZpEVrnQT.js`: **`846.3 KB` raw | `221.8 KB` gzip** (budget: **`900.0 KB` gzip** — **PASS**)

### Static / Diff Checks (`verifier`, `#129`)
- `tileManager.test.ts` + `pbrMaterials.test.ts` + `deferredPipeline.test.ts`: **17/17 passed** (`22.98s`)
- `check-diffs.mjs` (`b290146..46006c3`): `0` forbidden brand hits, `0` `contracts/*` edits, `0` `PointLight`/`SpotLight` spam, valid `assets/ASSETS.md` rows (`m7r-pbr-surface-array`, `m7r-pbr-facade-array`). Note: per-material disposal lives in `pbrFactory.ts:236-267`.

### Benches & M7R Tier Budgets (`ADR-0009`)

| Tier | Mode | Target (ADR-0009) | Measured (Iris Plus iGPU) | Tex MB / Budget | Draw Calls | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `low` | `forward` PBR fallback | `p50 >= 45 fps`, `p95 < 33 ms`, `< 160 MB` tex | **PASS** — `avgFps=56.1`, `p50=17.70 ms`, `p95=18.30 ms`, `p99=18.82 ms` | `33.37 MB` / `160 MB` | `122` (`78,323` tris) | 30s driving bench `--assert-perf`: `physicsStepMs=0.200`, `dist=245.1m`, `tunnels=0`, `flyOff=0`, `wrongWay=0`, `pedInBuilding=0`, `traffic=40/40`, `peds=60/60`, `signals=541`, `tex=14 (delta=1)`, `heap=100.72 MB` |
| `high` | `deferred` (3 CSM, GTAO, Vol, TAA, Bloom, AgX, CAS) | discrete GPU `1080p p50 >= 60 fps`, `< 512 MB` tex | `avgFps=37.3`, `p50=18.60 ms`, `p95=36.60 ms`, `p99=53.76 ms` (iGPU report-only) | `33.38 MB` / `512 MB` | post quad (`1/2`) | 20s driving bench, **0 GL/shader errors**: `physicsStepMs=1.100`, `dist=185.7m`, `traffic=140/140`, `peds=200/200`, `signals=541`, `tunnels=0`, `flyOff=0`, `wrongWay=0`, `pedInBuilding=0`, `tex=47 (delta=1)`, `heap=95.22 MB` |

- `low` hero shots (`docs/reports/m7r-screens/phase-a/low/`): `gateway` (`54.8 fps, 80 draws, 60,341 tris, errs=0`), `csmt` (`54.9 fps, 113 draws, errs=0`), `oval-maidan` (`54.3 fps, 97 draws, errs=0`), `marine-drive-sunset` (`56.0 fps, 36 draws, errs=0`).

---

## 3. All 14 `high` Deferred Hero Shots (`docs/reports/m7r-screens/phase-a/high/`)

Every shot passed with **`errs=0`** (zero `GL_INVALID_OPERATION`, zero `X3595`, zero `X4000`, zero `FRAMEBUFFER`):

| Shot | FPS | Tiles | Tex MB | PNG KB | Errors | Honest Self-Critique (vs `m7a` & Real Mumbai) |
| --- | --- | --- | --- | --- | --- | --- |
| `gateway` | 40.7 | 63 | 33.37 | 501 | 0 | **Improved:** Taj Palace's heavy black blotches from M7A are gone; red tower beacons read cleanly. **Still fake:** Heavy pale grey haze washes out contrast; starter building walls look like flat blocks; sea lost M7A's deep teal/white foam contrast; Gateway arch & Taj domes await Phase B 3D models. |
| `taj` | 34.1 | 128 | 33.37 | 642 | 0 | **Improved:** Clean curved coastal road, rooftop AC units, palm silhouette, and water depth gradient. **Still fake:** Entire palette looks flat/overcast grey; Taj Heritage wing is a plain box with a smooth pale dome (needs Phase B red-brown domes + arched facade model). |
| `csmt` | 27.1 | 70 | 33.37 | 780 | 0 | **Improved:** Ground-floor shopfront band and crisp road markings render cleanly. **Still fake:** Heritage bays look noticeably **flatter** than M7A's Gothic sandstone arches; chalky grey lighting removes sunlit warmth; needs Phase B CC0 sandstone/basalt textures + CSMT model. |
| `rajabai-highcourt` | 33.0 | 128 | 33.37 | 537 | 0 | **Improved:** Good tree canopy density and seamless foreground grass with visible rooftop water tanks. **Still fake:** Overcast grey fog flattens distant skyline; low-poly trees look faceted; Rajabai Clock Tower & High Court lack Phase B Gothic silhouettes. |
| `flora-fountain` | 37.3 | 128 | 33.37 | 588 | 0 | **Defect:** Foreground road clips abruptly into sea water — likely unloaded tile / low-DEM sea-bleed inside the camera frustum. Must be resolved by the Phase D near-ring pre-load gate and terrain/water check. Fountain monument itself awaits Phase B model. |
| `oval-maidan` | 26.1 | 128 | 33.37 | 653 | 0 | **Improved:** Hard grass tile seams from M7A are gone; clean road corridor and towers on both flanks. **Still fake:** Subtle vertical striping in the 256px starter grass array; washed-out overcast sky kills sunny Mumbai warmth; needs Phase B CC0 grass PBR + cricket nets/fencing. |
| `marine-drive-sunset` | 51.7 | 72 | 33.35 | 402 | 0 | **Regressed vs M7A color:** Dusty muted peach sky over pale blue sea instead of M7A's rich fiery orange/amber sunset and deep sapphire reflection. Sea waves show parallel stripe bands. Needs Phase C sunset HDRI + AgX saturation/contrast tuning + non-repeating sea normals. |
| `marine-drive-night` | 54.6 | 128 | 33.35 | 409 | 0 | **Improved:** Glowing Queen's Necklace row, lit building windows, red aviation beacons, stars, and drifting night clouds all render cleanly. **Still fake:** Sky and sea read like bright twilight slate-blue instead of dark Arabian Sea night; wave reflections band horizontally. |
| `queens-necklace` | 57.6 | 128 | 33.35 | 548 | 0 | **Improved:** Lit coastal buildings and dark horizon silhouette read better than before. **Still fake:** Bright twilight blue-grey sky instead of deep night; only ~2 bright lamp orbs visible on the far left instead of a continuous sweeping necklace of warm amber lamps. |
| `haji-ali` | 42.6 | 74 | 33.37 | 463 | 0 | **Still fake:** Placeholder tall flat box sitting at the end of a bare strip over striped bright blue water. Requires Phase B respectful Dargah & minarets + stone causeway model. |
| `worli-seaface` | 55.7 | 91 | 33.33 | 380 | 0 | **Still fake:** Twin bridge deck ribbons terminate abruptly mid-ocean without the iconic cable-stayed pylon and fan (Phase B `models`). Sky/sea look flat overcast grey. |
| `wankhede` | 40.5 | 128 | 33.36 | 663 | 0 | **Defect:** Sea water visibly pokes inside the stadium outfield bowl (DEM clamped to `0 m` below sea level / tile cutout). Overcast haze washes out surrounding roofs. Phase B stadium model + seabed fix needed. |
| `racecourse` | 23.6 | 113 | 33.37 | 505 | 0 | **Improved:** Turf tile seams removed. **Still fake:** Very heavy white fog obscures the Worli/Lower Parel skyline; subtle vertical grass striping persists from starter 256px array. |
| `kemps-flyover` | 28.3 | 108 | 33.38 | 972 | 0 | **Improved:** Good urban density, crisp rooftop tanks/ACs/cell masts with red beacons, clean zebra/lane stripes. **Still fake:** Uniform chalky overcast grey lighting; boxy glass curtains lack sky reflection punch until Phase B HDRIs + Phase C lighting tuning. |

Pairs saved in `docs/reports/m7r-screens/phase-a/pairs/` (`baseline` vs `m7r-a/high` for all 14 shots, plus `m7a-vs-m7r-*.png` for `gateway`, `csmt`, `oval-maidan`, `marine-drive-sunset`, `racecourse`, `queens-necklace`).

---

## 4. Known Phase B / C / D Follow-Ups (Explicitly Not Hidden)
1. **AgX contrast/saturation & Rayleigh haze calibration (Phase C `atmosphere`):** `toneMapAgx` + high `uFogDensity` currently produces chalky overcast grey daytime renders and dusty sunsets/twilight nights. Pair with real Poly Haven HDRIs (Phase B `textures`) and dial back haze + darken night exposure floor.
2. **Real CC0 1K/2K PBR textures & HDRIs (Phase B `textures`):** Replaces the `33.33 MB` 256px starter arrays (removes grass vertical striping, flat heritage bays, and boxy roofs).
3. **Real 3D landmark, vehicle, prop & tree models (Phase B `models`):** Replaces Gateway/Taj/CSMT/Rajabai/High Court/Flora Fountain/Wankhede/Haji Ali/Sea Link placeholders, faceted low-poly trees, and bare promenade.
4. **Sea wave banding & sparse Queen's Necklace lamps (Phase C `atmosphere`):** Break up parallel wave-slope harmonics and ensure continuous warm lamp glow along Marine Drive curve.
5. **Sea bleed in `flora-fountain` and `wankhede` outfield:** Investigate whether caused by `0 m` clamped terrain vs `-0.05 m` sea plane or unloaded tile edges before Phase D's pre-start near-ring load gate.
6. **Taj Palace facade corner normal/shading artifacts:** Check winding/narrow-face triangulation when replacing with Phase B model.

---

## 5. Open Questions / Assets
- Zero new external assets downloaded in Phase A (starter procedural arrays logged in `assets/ASSETS.md`).
- Zero changes to frozen `contracts/*` or `cities/mumbai.yaml`.
