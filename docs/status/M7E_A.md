# Status: M7E Phase A — Core Integration (`env-core`, `ground-align`, `verifier`)

Date: 2026-12-26 / commit: *(this commit, tagged `m7e-a-complete`)* / branch: `main`

## Done (with evidence)

- **`env-core` (`07e6d81`, merged `57b00f1`):**
  - Patched `third_party/flyaroundbkk/js/engine.js` and `js/trees.js` so all worker and data URLs resolve relative to `import.meta.url` (logged in [UPSTREAM.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/third_party/flyaroundbkk/UPSTREAM.md)).
  - Added cross-platform `scripts/env/sync-env.mjs` syncing `491` JS files, `4` lib files (`LICENSES.txt`, `earcut.js`, `three.core.js`, `three.module.js`), and Mumbai `city.js` into `web/public/env/`.
  - Added `scripts/env/redact_env_data.py` & `scripts/env/build-env-data.mjs` (explicitly refuses `--photos`/Maxar). Applied all `26` `cities/mumbai/redact.yaml` polygons: removed **`104 / 2,266`** places (`INS Shikra`, `INS Trata`, `Navy Nagar`: `0` remaining) and anonymized **`1,186 / 51,204`** buildings (`kind = 2.0`, RGB `128,128,128`). Exported `20` files (`3.82 MiB`) + deterministic `env-manifest.json`.
  - Implemented `web/src/env/{coords,envRenderer,index}.ts`: dynamic `@vite-ignore` imports (never starts `controls.js`, `page.js`, `ui.js`, `spots.js`, `traffic.js`, `mod/bird.js`, `mod/people.js`, or `mod/sound.js`), `localToEnv`/`envToLocal` zero-alloc conversion, `actorsRoot` mounted at `[+3.015, 0, -1254.310]`, `Object.is(THREE, envThree)` runtime assertion, weather & quality tier mapping (`low` = `?lite`).
  - Alignment proof (`uv --directory pipeline run python scripts/env/check_alignment.py` -> exit `0`): Gateway `0.659 m` (`< 5.0 m`), all 5 route overlays in [docs/reports/m7e-screens/alignment/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-screens/alignment/) median `0.747–1.500 m` (`< 3.0 m`).
- **`ground-align` (`332e235`, merged `61dc1f0`):**
  - Added `TileManager.setVisualsEnabled(false)` colliders-only mode (hides old meshes, skips visual GPU uploads, keeps `collider.glb` lifecycle events firing).
  - Documented `ADR-0012` ([ADR-0012-env-vertical-alignment.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0012-env-vertical-alignment.md)) and added `EnvAwarePhysicsWorldHandle.setEnvFlatMode` (`rh` `1/4 m` deck quantization error `<= 0.125 m`).
  - Audited footprint agreement ([m7e-footprint-alignment.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-footprint-alignment.md)): median IoU **`1.000`**, centroid p50 **`0.00 m`** across all 5 areas; missing `<= 0.77%`, phantom `<= 1.88%`. Pinpointed Worli stray building `e91febcf-10ae-441c-842a-18dfd110a0df` (`bkk=(-1628.1, -7114.9)`).
- **Coordinator integration (`5502d25`) & driving fix (`79345ab`):**
  - Added `env-sync` and `env-data` targets to `Makefile`, ignored `public/env/**` in ESLint/Prettier.
  - Wired single shared `<script type="importmap">{"imports":{"three":"/env/lib/three.module.js"}}</script>` in `web/index.html` + `three` externalization in `web/vite.config.ts` (Rule E).
  - Integrated `bootstrapEnvMode` in `web/src/main.ts` (`?env=on` default at dusk `19.0` + `'drizzle'`; `?env=off` and `?renderer=classic` preserved per Rule D).
  - Fixed critical driving bug caught by `@verifier` (`y = -14.17 m` / `-1.44 m` fall-through): added continuous static `y = 0` safety floor slab in `PhysicsWorld.rebuildEnvDeckColliders()` and per-frame `physics.setFocusPosition(bodyPos.x, bodyPos.z)` in `bootstrapEnvMode`.
- **`verifier` (`672835b`, merged `5425b8f`):**
  - Full report: [m7e-phase-a-verify.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-phase-a-verify.md), `20` PNGs + `pairs.png` in [docs/reports/m7e-screens/phase-a/](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/reports/m7e-screens/phase-a/).
  - Re-verified fixed driving on `79345ab` -> PASS (`0` fatal console/JS/WebGL errors).
- `make verify` -> exit `0` (`eslint`, `prettier`, `tsc`, Vitest `35/35` / `155/155`, `ruff`, Pytest `106/106`, `sync-env`, Vite build, bundle `120.5 KB` gzip / `900.0 KB` budget).

## Metrics (numbers only)

- **GL Renderer (`WEBGL_debug_renderer_info`, Rule B):** `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` (hardware iGPU)
- **Measurement method (Rule A):** `E.renderer.info.autoReset = false`; totals summed across all passes after `E.frame()` and exposed in `window.__BAMBAIYA_ENV_STATE__`.
- **Live `requestAnimationFrame` perf (`5.0 s`, `gateway` dusk-rain, `1280×720`):**
  - `low`: `avgFps=35.2`, `p50=33.10 ms`, `p95=50.00 ms`, `calls=166`, `tris=466,851`, `geom=634`, `tex=68` *(below `45 fps` target — optimize in Phase C)*
  - `medium`: `avgFps=19.9`, `p50=49.95 ms`, `p95=66.71 ms`, `calls=198`, `tris=573,810`, `geom=695`, `tex=68`
- **Memory stability (Rule F, 10 teleports):** `#1 geom=771, tex=73` -> `#10 geom=729, tex=73` (no leak).
- **Single `three.js` (Rule E):** `pnpm --dir web ls three --depth=1` = single `three@0.187.0`; `0` embedded copies in `web/dist/assets/*.js`; runtime `singleThreeInstance = true`.
- **Main JS bundle:** `422.2 KB` raw / **`120.5 KB` gzip** (budget `900.0 KB` gzip; down from `258.2 KB` gzip in M7E-0).
- **Redaction:** `104 / 2,266` places removed (`2,162` kept); `1,186 / 51,204` buildings anonymized; `0` violations inside `26` `redact.yaml` polygons.
- **Road alignment (`check_alignment.py`):** Gateway `0.659 m`; `gateway-colaba` `0.749 m`, `marine-drive` `0.747 m`, `csmt-flora-fountain` `0.750 m`, `kemps-corner-pedder-rd` `1.114 m`, `worli-sea-face` `1.500 m`.
- **Footprint alignment (`shapes.parquet` vs `buildings.parquet`):** median IoU `1.000`, centroid p50 `0.00 m` (5/5 areas); missing `0.00%–0.77%`, phantom `0.40%–1.88%`.
- **Driving re-verify (`79345ab`):**
  - Gateway manual `W` (`8 s`): before `y=-14.17 m, 0.0 kph` -> after `y=0.70->0.69 m, movedM=11.9 m, maxSpeedKph=36.0 kph`.
  - Autodrive `gateway-marine-worli` (`6 s`): `distanceTraveledM=33.7 m, speedKph=29.5 kph, y=0.69 m, tunnels=0, flyOff=0`.
  - Kemps Corner Flyover: before `y=-1.44 m` -> after `y=0.70 m, 7.6 kph`.
  - JJ Flyover: before `y=-1.44 m` -> after `y=0.69 m, 8.8 kph`.
- **Console errors:** `?env=on` `0` fatal JS/WebGL errors across all 12 comparison shots + driving runs (`13` vendored D3D11 HLSL `X3595`/`X4000` warnings). `?env=off` `csmt` logged `4` WebGL `INVALID_OPERATION` errors.

## Visual Notes (Rule C — opened `pairs.png`, `env-on-dusk-marine-drive.png`, `env-on-dusk-kemps-corner.png`, `drive-gateway.png`, `drive-jj-flyover.png`, `drive-kemps-flyover.png`, and alignment overlays)

- **Huge win vs `?env=off`:** `marine-drive` dusk Queen's Necklace glows warmly across wet rain-streaked water; `oval-maidan` and `kemps-corner` show rich dusk lighting, wet street reflections, rooftop water tanks, and lush canopy; `drive-jj-flyover.png` shows the taxi rolling smoothly at `y = 0.69 m` under concrete piers with red-and-white kerb markings and a glowing `TEA` shop sign; `drive-gateway.png` hits `36 km/h` on wet amber-lit Prem J. Ramchandani Road with crisp minimap and speedometer HUD.
- **Concrete gaps to fix in Phases B/C:**
  1. Placeholder box taxi & pedestrians lack engine lighting/wetness shading (`Phase B actors`).
  2. Gateway Arch, Taj Mahal Palace, CSMT, Rajabai, High Court, Haji Ali, Sea Link pylon are absent/plain boxes in `env=on` (`Phase B landmarks-env`, plus shift `env-data` to `--lat 18.955` so Sea Link sits inside grid).
  3. `flyaroundbkk`'s film lens DOF slightly blurs foreground streets/taxi right at the chase camera (`drive-gateway.png`, `drive-jj-flyover.png`, `env-on-dusk-marine-drive.png`) — tune focus/DOF & `low` perf in `Phase C`.
  4. `csmt` bookmark camera sits flush against a building wall in `env=on`; in `drive-kemps-flyover.png` the chase camera clips the elevated flyover slab directly above the at-grade taxi.
  5. `Mumbai Refinery`, `Mumbai Port Trust`, `Sewri Dockyard` remain outside the 26 `redact.yaml` polygons (human review item in `docs/questions.md`).

## Decisions made

- [ADR-0011-env-integration.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0011-env-integration.md) (shared `three@0.187.0` import map, `import.meta.url` worker/data patching).
- [ADR-0012-env-vertical-alignment.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/decisions/ADR-0012-env-vertical-alignment.md) (flat `y = 0` ground mode + continuous safety floor slab; curved elevated flyover deck colliders noted as follow-up).

## Known issues / tech debt

- `low` preset averaged `35.2 fps` (`p50=33.10 ms`) on Iris Plus D3D11 — needs optimization in Phase C (`scale`, `taa`, `shadow`, DOF/lens cost).
- `npm --prefix third_party/flyaroundbkk run check` fails (`playwright` not installed inside vendored folder).
- `python scripts/env/check_alignment.py` requires `uv --directory pipeline run python` (system Python lacks `pyarrow`).
- Stray building `e91febcf-10ae-441c-842a-18dfd110a0df` overlaps Worli Coastal Road ramp `road#2364` by `2.5 m²`.
- `csmt` bookmark camera clips a building wall in `env=on`.

## Open questions

Tracked in [questions.md](file:///c:/Users/ppmak/Downloads/bambaiya-drive/docs/questions.md) (port/refinery redaction polygons, `--lat 18.955` rebuild for Sea Link, dry-season soil wetness sheen).

## Machine used

- Intel Core i7-1065G7, Intel(R) Iris(R) Plus Graphics (`0x00008A52`), `7.7 GB` RAM, Windows NT x64, Chrome Headless D3D11 ANGLE.

## Next milestone readiness checklist (M7E Phase B: `actors` + `landmarks-env`)

- [x] `?env=on` default works end-to-end with `?env=off` preserved.
- [x] Single `three@0.187.0` verified at build and runtime (`singleThreeInstance=true`, `120.5 KB` gzip).
- [x] Redaction, road alignment (`< 1.5 m`), and building footprint alignment (`IoU 1.000`) proven.
- [x] Taxi spawns cleanly at `y = 0.70 m` and drives (`36 km/h` manual, `29.5 kph` autodrive, `0` errors).
- [x] Rule F 10-teleport memory check steady (`tex 73 -> 73`).
- [ ] Phase B workers briefed (`actors`, `landmarks-env`).
