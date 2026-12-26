# ADR-0011: `flyaroundbkk` Environment Integration Architecture

Status: Accepted (M7E Phase 0)
Date: 2026-12-26

## Context

Milestone M7E replaces Bambaiya Drive's environment renderer and Mumbai city-data builder with the MIT-licensed `pk-code-pk/flyaroundbkk` engine (vendored at `third_party/flyaroundbkk/`, commit `d8bcd562d879fd5d26343ec099de0c035b338ce8`), while preserving Bambaiya Drive's own driving simulation (Rapier physics, kaali-peeli taxi, roadgraph traffic AI, pedestrians, map/minimap, radio, HUD, settings, and loading flow).

Three architectural decisions were evaluated in Phase 0:
1. Module hosting and single `three.js` instance (Rule E).
2. `three.js` version (`0.187.0` in `web/` vs `r170` vendored in `flyaroundbkk/lib/`).
3. Coordinate frame alignment and grid coverage for Mumbai.

## Decisions

### (a) Integration Style & Single `three.js` Instance (Rule E)

- **Canvas & loop ownership:** Bambaiya Drive owns `<canvas>`, the `requestAnimationFrame` loop, camera control, input, Rapier physics, traffic/pedestrian AI, UI, and loading gate. The vendored `Controls`, `page.js`, `ui.js`, `spots.js`, `traffic.js`, and flying tuk-tuk are **not** started.
- **Adapter:** `web/src/env/envRenderer.ts` calls `E.init(canvas)` and exposes `setCamera`, `setTimeOfDay`, `setWeather`, `setQuality`, `update`, `dispose`.
- **Module hosting:** the vendored engine (`js/`, `lib/`, and Mumbai `data/`) is copied into `web/public/env/` as unbundled static ES modules and dynamically imported from TypeScript via `@vite-ignore` so its 110+ relative ES module imports remain untouched.
- **Worker URL patch (recorded in `UPSTREAM.md`):** the 3 worker spawn sites (`js/engine.js`, `js/main.js`, `js/trees.js`) use `new URL('js/<worker>.js', document.baseURI)`. Patch them to `new URL('./<worker>.js', import.meta.url)` so they resolve under `/env/js/`. None of the 3 workers import `'three'`.
- **Single `three.js` copy guarantee (Rule E):**
  - Host `web/node_modules/three/build/three.module.js` and `three.core.js` under `/env/lib/` (replacing r170 `three.module.min.js`).
  - Declare a single `<script type="importmap">{"imports":{"three":"/env/lib/three.module.js"}}</script>` in `web/index.html` shared by `/env/js/*` and the Vite app bundle.
  - Mark `three` as external in `web/vite.config.ts` (`build.rollupOptions.external: ['three']` with matching dev alias/import map handling) and assert `Object.is(THREE, envThree)` at runtime inside `envRenderer.ts` plus a CI/verify bundle check confirming zero second copies of `three`.
- **Fallback switch (Rule D):** keep `?env=off` (old world renderer) and `?renderer=classic` (frozen M7R-A deferred renderer) working until M7E is accepted.

### (b) `three.js` Version: KEEP `three@0.187.0`

Phase 0 swapped the standalone `flyaroundbkk` import map from vendored `r170` to `web/node_modules/three/build/three.module.js` (`0.187.0`) and tested on hardware `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)`:

- `gateway-dusk-rain` (`h=19.0`, `weather='rain'`, `lite=1`): `title: "ready"`, `threeRevision: "187"`, `calls: 123`, `tris: 391,767`, `0` JS/page errors, `0` WebGL compile errors, `18` console messages (`1` `/favicon.ico` 404 + `17` identical D3D11 HLSL `X3595`/`X4000` warnings).
- `marine-drive-day` (`h=10.5`, `weather='clear'`, `lite=1`): `title: "ready"`, `threeRevision: "187"`, `calls: 118`, `tris: 349,988`, `0` console messages, `0` page errors, `404: []`.
- Visual inspection of `_test_three187_gateway-dusk-rain.png` and `_test_three187_marine-drive-day.png` confirmed full rendering parity with `r170`.
- `pnpm --dir web ls three --depth=1` reports a single dependency `three@0.187.0`.

**Decision:** keep `three@0.187.0` across the entire repo; do **not** downgrade to `0.170.0`. Both `three.module.js` and `three.core.js` must be served together because `0.187.0`'s module entrypoint imports `./three.core.js`.

### (c) Coordinate Frame Offset

Both coordinate systems are EPSG:32643 (UTM zone 43N) with `+x east, +y up, -z north`:
- Bambaiya Drive origin (`cities/mumbai.yaml`): `[271503.015, 2097254.310]`
- `flyaroundbkk` `CITY.origin`: `[271500, 2096000]`

Exact conversion (no rotation or scale factor):
```text
bkk_x = mumbai_local_x + 3.015        // utm_e - 271500
bkk_z = mumbai_local_z - 1254.310     // -(utm_n - 2096000)
```
Verified against `places.json`: Gateway of India delta `< 0.7 m`, Taj Mahal Palace `< 0.7 m`, Haji Ali `< 0.7 m`, Oval Maidan `< 1.0 m`, Mahalaxmi Racecourse `< 1.3 m`.

### (d) Grid Coverage Recommendation for Phase A

`pipeline/init.py "Mumbai" --lat 18.945 --lon 72.83 --size 12` snaps `FILE=5000` to a `15 × 15 km` grid (`y ∈ [-7500, +7500]`, `z ∈ [-7500, +7500]`). `worli-sea-face-sea-link-south` (`19.02015° N`, `bkk_z = -8489.8`) lies `~990 m` north of that edge.

**Recommendation:** in Phase A `make env-data`, pass `--lat 18.955 --lon 72.83 --size 12` (shifting the same `3 × 3` `15 × 15 km` grid ~`1.1 km` north) so both Colaba/Gateway and the Bandra–Worli Sea Link southern approach fit inside one `~4 MB` build. *(Re-verify `CITY.origin` offset after shifting `--lat` and update the constant in `envRenderer.ts`.)*

## Consequences

- Zero TypeScript downgrade churn across `web/src/`; one shared `three@0.187.0` runtime instance across app and vendored environment.
- Mumbai terrain in env mode is flat (`y = 0`) — vertical alignment with Rapier colliders and flyover decks (`rf & 4`, `rh`) will be decided in `ADR-0012` during Phase A.
- `3.83 MB` total env payload fits comfortably under all download and memory budgets, leaving headroom for our 13 custom landmark GLBs in Phase B.
