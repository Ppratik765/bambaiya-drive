# Status: M7E — `flyaroundbkk` Environment + Bambaiya Drive (Complete)

Date: 2026-12-27 / commit: *(this commit, tagged `m7e-complete`)* / branch: `main`

## Milestone Summary

Replaced Bambaiya Drive's environment renderer and Mumbai city-data builder with MIT-licensed `pk-code-pk/flyaroundbkk` (`d8bcd562d879fd5d26343ec099de0c035b338ce8`), keeping 100% of Bambaiya Drive's own driving game (Rapier physics, kaali-peeli taxi, roadgraph traffic AI, pedestrians, map/minimap, radio, HUD, settings, title/pause/loading flow).

- **Phase 0 (`m7e-0-complete`, `5c31b87`):** [M7E_0.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/status/M7E_0.md), [env-audit.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/env-audit.md), [ADR-0011](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0011-env-integration.md). Vendored engine cleanly (no `.git/`, no Bangkok `data/`, no Maxar/`--photos`), built standalone Mumbai (`20` files, `3.83 MB`, `50,774` buildings, `76.21%` Google Open Buildings 2.5D), verified 12 standalone PNGs vs `third_party/flyaroundbkk/docs/`, kept `three@0.187.0`.
- **Phase A (`m7e-a-complete`, `4fe8ced`):** [M7E_A.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/status/M7E_A.md), [ADR-0012](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0012-env-vertical-alignment.md), [m7e-phase-a-verify.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-phase-a-verify.md). Integrated default `?env=on` (`?env=off` preserved), single shared `three@0.187.0` import map (`singleThreeInstance=true`, `120.5 KB` gzip), redacted `104/2,266` places & `1,186/51,204` buildings (`0` violations), verified road alignment (`0.659 m` Gateway, `0.747–1.500 m` medians) & footprint IoU `1.000`, fixed `y < 0` drop bug with continuous `y = 0` safety floor slab + per-frame `setFocusPosition`.
- **Phase B (`m7e-b-complete`, `152009b`):** [M7E_B.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/status/M7E_B.md), [m7e-phase-b-verify.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-phase-b-verify.md). Built `EnvActorsBridge` + upgraded Premier Padmini-style kaali-peeli taxi (`TAXI` topper, chrome accents, RHD dash, ground light pools), Mumbai extras (`extras/mumbai/{ground,page}.js`), mounted `11` custom landmark GLBs, stripped **all Thai script (`0` matches across `988` JS/data files)**, tuned Mumbai flora, and passed **300 s clear & monsoon soaks** (`3,025.7 m` / `3,012.4 m`, `0` wrong-way, `0` ped-in-building, `0` tunnels, `0` flyOff, `0` fatal errors).
- **Phase C (`m7e-complete`, this commit):** Integrated `flow` (`ba11be6`) and `look-c` (`cbbc216`), wired in `2258883` (`make verify` exit `0`, bundle **`121.3 KB` gzip**):
  - Fixed Taj night over-bloom (`0.045 * factor`), removed Haji Ali duplicate parallel causeway (`trimHajiAliStubCauseway()`), extended Worli Sea Link south approach deck, added matte green turf for Oval Maidan & Mahalaxmi Racecourse, added instanced tetrapods & amber Queen's Necklace globes along Marine Drive (`2` draw calls).
  - Zeroed DOF across tiers, tuned `low` tier (`scale: 0.66, taa: false, shadow: 512`), exposed `setMinNear()`, `setVignette()`, `setReducedLightning()`, and `stepWarmup()`.
  - Built real pre-start loading gate (`setDetailedLoadingProgress`, stage pills, 12 neutral Hinglish/English tips, gated `Press to Start`), `vignette` toggle + truthful auto-benchmark FPS readout, Credits modal from both title & pause (`39` sources), radio honesty (`"Radio City Chennai (relay)"`, `"WEB RADIO"` tag, 8 Mumbai FM re-probes in [stations.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/stations.md)), 2D AABB map label collision culling, and [BETA.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/BETA.md).

## Final Verification & Metrics (Rules A–F)

- **GL Renderer (`WEBGL_debug_renderer_info`, Rule B):** `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` (hardware iGPU)
- **Measurement method (Rule A):** `E.renderer.info.autoReset = false`; totals summed across all passes after `E.frame()`.
- **Single `three.js` (Rule E):** `pnpm --dir web ls three --depth=1` = single `three@0.187.0`; `0` embedded copies in `web/dist/assets/*.js`; runtime `singleThreeInstance = true`.
- **Main JS bundle:** `425.7 KB` raw / **`121.3 KB` gzip** (`< 900.0 KB` budget).
- **`make verify` on `2258883`:** exit `0` (`eslint`, `prettier`, `tsc`, Vitest incl. zero-Thai guard, `ruff`, Pytest `106/106`, `sync-env` `493` files, Vite build, bundle check).
- **Zero Thai script (`U+0E00..U+0E7F`):** `0` hits across `third_party/flyaroundbkk/js/`, `web/public/env/js/`, `web/public/env/data/`.
- **14 final hero shots (`1280×720`, `low`, [docs/reports/m7e-screens/final/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-screens/final/)):** `fatalErrors = 0`, `radioCorsIgnored = 0`, `shaderWarnings = 10`, `calls = 54–157`, `tris = 54.6k–542.7k`, `tex = 43–46`.
- **Per-tier live `requestAnimationFrame` bench (`5 s`, `gateway` dusk-rain):**
  - `low`: **`avgFps = 42.1`**, **`p50 = 16.7 ms`**, `p95 = 50.0 ms`, `calls = 169`, `tris = 448,496`, `tex = 57`
  - `medium`: `avgFps = 16.1`, `p50 = 50.0 ms`, `p95 = 83.2 ms`, `calls = 205`, `tris = 581,556`, `tex = 65`
  - `high`: `avgFps = 14.8`, `p50 = 50.4 ms`, `p95 = 149.9 ms`, `calls = 267`, `tris = 625,082`, `tex = 66`
- **60 s post-start autodrive hitch test (`low`, dusk-rain w/ traffic + peds):** **`avgFps = 33.3`** (up `+33%` from Phase B `21.8–25.1 fps`!), `p50 = 33.3 ms`, `p95 = 50.0 ms`, `max = 100.7 ms`, `hitchesOver50Ms = 72`, `calls = 379`, `tris = 590,000`, `dist = 543.1 m`, `wrongWay = 0`, `pedInBuilding = 0`, `tunnels = 0`, `flyOff = 0`, `errors = 0`.
- **Localhost load times (`low`):**
  - Cold: `ready = 19.0 s`, `warmup = 33.4 s`
  - Cached: `ready = 10.6 s`, `warmup = 19.7 s`
- **Rule F memory check (10 landmark teleports):** `#1 gateway geom=557, tex=43` -> `#10 kemps-flyover geom=690, tex=46` (no unbounded texture leak).
- **Credits & radio honesty:** `titleCreditsShowsFlyaroundbkk = true`, `hasChennaiRelayLabel = true`, `noMumbaiRadioCity911 = true`, `webRadioCount = 8`.

## Final Visual Critique (Rule C — opened `gateway`, `taj`, `csmt`, `haji-ali`, `oval-maidan`, `marine-drive-sunset`, `marine-drive-night`, `worli-seaface`, `racecourse`, `wankhede`, `taxi-chase`, `taxi-hood`)

- **Highlights:**
  - `marine-drive-sunset.png`: soft pink/periwinkle clouds over rippling Arabian Sea, starry dusk sky, glowing Queen's Necklace curve to Nariman Point.
  - `taxi-chase.png`: Taj over-bloom completely eliminated; razor-sharp rain streaks, backlit `TAXI` topper, red taillights, wet amber reflections, crisp HUD/minimap.
  - `haji-ali.png` (`60.0 fps`, `56` draws): duplicate parallel causeway completely gone; respectful white marble Dargah reflecting into golden sunset clouds.
  - `marine-drive-night.png`: sharp moonlight ripples, aviation beacons, glowing curve (zero DOF blur).
  - `worli-seaface.png` (`59.8 fps`, `54` draws): twin-pylon Bandra–Worli Sea Link + south approach deck reaching shore.
  - `oval-maidan.png`: green turf + cricket practice nets + Rajabai Tower.
- **Honest remaining gaps (compare [m7e-look-compare.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-look-compare.md) vs `third_party/flyaroundbkk/docs/`):**
  - `taj.png` Tower wing is still a plain grey extruded slab beside the domed Heritage wing.
  - `taxi-hood.png` steering wheel & amber backlit gauge pod dials are sharp, but the upper roof visor clips low into the windshield sightline.
  - `oval-maidan.png` & `racecourse.png` turf overlays read dark olive rather than bright sunlit grass; a couple of small sheds sit inside the Racecourse oval.
  - `wankhede.png` outfield is dark grey-green and stand walls are thin single-sided arcs.
  - Malabar Hill / Cumballa Hill / Kemps Corner terrain remains flat (`flyaroundbkk` engine limit); curved elevated flyover deck colliders (`ADR-0012`) remain a future pipeline enhancement.
  - `tools/windows-shaders/run.sh` is Linux/Wine-only (native Windows uses Chrome D3D11 ANGLE directly).
  - Second-origin CDN timing & live 3-minute post-start soak remain optional release-gate checks on deployed R2/Vercel hosting.

## Machine used

- Intel Core i7-1065G7, Intel(R) Iris(R) Plus Graphics (`0x00008A52`), `7.7 GB` RAM, Windows NT x64, Chrome Headless D3D11 ANGLE.
