# Status: M7E Phase B — Actors in Scene, Mumbai Landmarks & Zero Thai Script

Date: 2026-12-26 / commit: *(this commit, tagged `m7e-b-complete`)* / branch: `main`

## Done (with evidence)

- **`actors` (`6ff1856`, merged `0cc3b14`):**
  - Added `web/src/env/actorsBridge.ts` (`EnvActorsBridge`): syncs player taxi, parked taxis, ambient traffic, and pedestrians to `E.G` (`uSun`, `uSunCol`, `uSkyCol`, `uGndCol`, `uNight`, `uWet`, `uRain`, `uFlash`, `uCam`, `tLoc`, `uLocA`, `uLocB`) plus lightweight depth-only shadow-caster proxies in `E.shadowScene`. Leaves `flyaroundbkk` `js/traffic.js` and `js/mod/people.js` unused; `?env=off` unchanged.
  - Upgraded `web/src/vehicles/taxiModel.ts` (Premier Padmini-style kaali-peeli: glossy black lower, warm yellow upper/roof, backlit `TAXI` roof topper, chrome bumpers/bezels/mirrors, round headlights, red brake/tail lamps, amber indicators, RHD dashboard/gauge pod/steering wheel, soft ground headlight/taillight pools + wet-street reflection streaks). Logged update in [ASSETS.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/assets/ASSETS.md).
  - Added `getRecommendedNearPlane()` (`0.2` hood, `0.5` chase/bumper/on-foot) on `PlayerSessionController`.
  - Consolidated draw calls: traffic `<= 6` instanced draw calls (zero auto-rickshaws), pedestrians `<= 4` instanced draw calls.
- **`landmarks-env` (`dd3ee13`, merged `b04fa40`):**
  - Added `third_party/flyaroundbkk/js/extras/mumbai/{ground,page}.js` (worker-safe `cleared(x, y)` covering all 8 building landmark plots + Worli stray building `(-1628.1, +7114.9)` + `hooks.data` stripping overlapping 5 km `sky.png` stand-ins).
  - Updated `web/src/world/landmarkLoader.ts`: `scene` accepts `THREE.Object3D`; `envMode: true` skips `jj-flyover` and `kemps-corner-flyover` (avoids viaduct Z-fighting) and mounts the other 11 GLBs at `y = 0` with `setNightFactor()`.
  - Added `cities/mumbai/env-city.js` (`"extras": "mumbai"`) and enforced `"extras": "mumbai"` in `scripts/env/sync-env.mjs`.
  - Disabled Bangkok-only temples/skywalks (`temples.js`, `mod/skywalk.js`) and stripped ALL Thai script (`U+0E00..U+0E7F`) and Thai/CJK Google Fonts across all `492` files in `third_party/flyaroundbkk/js/`, `492` files in `web/public/env/js/`, and `4` data files (`0` hits!). Replaced core strings with Mumbai English + Devanagari fictional brands/streets.
  - Tuned `js/species.js` flora weights for Mumbai (`coconut`/`royal` palms on western seafront, `rain`/`fig`/gulmohar inland).
- **Coordinator integration (`e56826d`):**
  - Wired `EnvActorsBridge`, `LandmarkManager` (`envMode: true`), `extras/mumbai/page.js`, and fixed `csmt` bookmark camera in `web/src/core/cityConfig.ts`.
  - `make verify` -> exit `0` (`eslint`, `prettier`, `tsc`, Vitest incl. zero-Thai-script guard, `ruff`, Pytest `106/106`, `sync-env` `493` files, Vite build, bundle **`120.6 KB` gzip** / `900.0 KB` budget).
- **`verifier` (`1b3867f`, merged `0d5f9cc`):**
  - Full report: [m7e-phase-b-verify.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-phase-b-verify.md), `14` hero shots + `hero-14-sheet.png` + `3` taxi close-ups in [docs/reports/m7e-screens/phase-b/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-screens/phase-b/).
  - 300 s clear & monsoon autodrive soaks passed with `0` wrong-way, `0` ped-in-building, `0` tunnels, `0` flyOff, `0` fatal JS/WebGL errors.

## Metrics (numbers only)

- **GL Renderer (`WEBGL_debug_renderer_info`, Rule B):** `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` (hardware iGPU)
- **Measurement method (Rule A):** `E.renderer.info.autoReset = false`; totals summed across all passes after `E.frame()`.
- **Single `three.js` (Rule E):** `singleThreeInstance = true`, `three@0.187.0`.
- **Zero Thai script:** `third_party/flyaroundbkk/js` (`492` files) = `0`; `web/public/env/js` (`492` files) = `0`; `web/public/env/data` (`4` files) = `0`.
- **14 hero shots (`1280×720`):** `errs = 0` across all 14; `calls = 64–194`, `tris = 54.5k–623.5k` (e.g., `worli-seaface`: `59.5 fps`, `64` calls, `54,494` tris; `haji-ali`: `47.0 fps`, `89` calls, `134,691` tris).
- **300 s Clear soak (`?env=on&autodrive=gateway-marine-worli&world=world`):** `dist = 3,025.7 m`, `wp = 176/761`, `avgFps = 25.1`, `p50 = 33.50 ms`, `p95 = 50.30 ms`, `p99 = 66.70 ms`, `draws = 350`, `tris = 666,400`, `geom steady=719 final=753`, `tex = 63->63`, `wrongWay = 0`, `pedInBuilding = 0`, `tunnels = 0`, `flyOff = 0`, `fatalErrors = 0`.
- **300 s Monsoon soak:** `dist = 3,012.4 m`, `wp = 175/761`, `avgFps = 21.8`, `p50 = 49.90 ms`, `p95 = 66.70 ms`, `p99 = 67.20 ms`, `draws = 371`, `tris = 644,743`, `geom steady=722 final=757`, `tex = 78->78`, `wrongWay = 0`, `pedInBuilding = 0`, `tunnels = 0`, `flyOff = 0`, `fatalErrors = 0`.
- **Main JS bundle:** `423.1 KB` raw / **`120.6 KB` gzip** (`< 900.0 KB`).
- **Quota at phase gate:** **`27%` Gemini remaining** (`< 30%` gate — pausing before Phase C; Claude `100%`).

## Visual Critique (Rule C — opened `hero-14-sheet.png`, `gateway.png`, `taj.png`, `csmt.png`, `haji-ali.png`, `marine-drive-night.png`, `worli-seaface.png`, `taxi-chase.png`, `taxi-hood.png`)

- **Strong:**
  - `haji-ali.png`: crisp respectful white marble Dargah + dome + minarets reflecting into golden sunset clouds over the Arabian Sea (`47.0 fps`).
  - `worli-seaface.png`: dramatic Bandra–Worli Sea Link twin pylon + stay cables (`59.5 fps`, `64` calls).
  - `csmt.png`: bookmark camera fixed — full Victorian Gothic facade, central dome, turrets, and flanking real train sheds visible.
  - `gateway.png`: clean arch silhouette on its cleared plaza (`cleared()` worked!).
  - `marine-drive-night.png`: shimmering moonlight reflection and Queen's Necklace amber glow.
  - `taxi-chase.png`: backlit `TAXI` topper, red tail lights, wet amber road reflections, moody purple rain clouds.
- **Harsh defects queued for Phase C (`look` + `flow`):**
  1. **BLINDING `taj-mahal-palace` night emissive washout** in `taxi-chase.png` and `taxi-hood.png`: `setNightFactor(1)` turns the Taj heritage wing into a blown-out white-yellow glowing cube! Cap emissive boost (`<= 0.04` or selective window emissive only).
  2. **`taxi-hood.png` cabin too dark & soft:** interior is near-black and `flyaroundbkk`'s film lens DOF blurs foreground objects near the camera; wire `getRecommendedNearPlane()` + adjust lens focus / interior fill light.
  3. **`taj.png` tower wing:** plain grey extruded slab next to the red-domed heritage wing.
  4. **`gateway.png` & `csmt.png` shaded faces:** too dark brown in shadow (raise ambient/sun bounce or base stone albedo).
  5. **`haji-ali.png`:** duplicate parallel dark causeway deck beside the white GLB causeway.
  6. **`worli-seaface.png`:** south Sea Link deck stops slightly short of the shoreline edge.
  7. **`oval-maidan.png` / `racecourse.png`:** dry-season brown Sentinel-2 soil + stray dark box in Oval Maidan.
  8. **Low iGPU soak perf:** `25.1 fps` clear / `21.8 fps` monsoon vs `40/45 fps` target on Intel Iris Plus (`350–371` multi-pass draws) — optimize in Phase C `flow` + `look`.

## Decisions made

- No new ADR needed; `ASSETS.md` updated for M7E-B `taxiModel.ts`.

## Known issues / tech debt

- All 8 visual/perf items listed above queued for M7E Phase C (`look` + `flow`).
- Curved elevated flyover deck colliders (`ADR-0012`) remain a follow-up.

## Open questions

Tracked in [questions.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/questions.md).

## Machine used

- Intel Core i7-1065G7, Intel(R) Iris(R) Plus Graphics (`0x00008A52`), `7.7 GB` RAM, Windows NT x64, Chrome Headless D3D11 ANGLE.

## Next milestone readiness checklist (M7E Phase C: `look` + `flow` — PAUSED at 27% Gemini quota gate)

- [x] `actors` & `landmarks-env` merged and verified.
- [x] Zero Thai script (`U+0E00..U+0E7F`) proven across vendored & synced files.
- [x] All 14 hero shots + taxi close-ups captured.
- [x] 300 s clear & monsoon soaks passed (`0` violations, `0` fatal errors).
- [x] `ASSETS.md` updated for `taxiModel.ts`.
- [ ] Phase C (`look` + `flow`): **WAIT FOR QUOTA REFRESH (`27%` < `30%` gate).**
