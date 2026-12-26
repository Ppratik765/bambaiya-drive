# M7E Phase A Verification Report (`79345ab`)

- **Verifier branch:** `swarm/m7e-verifier` (rebased/cherry-picked onto `main` @ `79345ab`, initial run on `5502d25`)
- **Dist served:** `C:\Users\ppmak\Downloads\bambaiya-drive\web\dist` (in-process HTTP server, proper MIME types, `Cache-Control: no-store`)
- **Browser / GPU (Rule B):** System Chrome (`playwright-core`, `--use-gl=angle --use-angle=d3d11 --ignore-gpu-blocklist`)
- **`UNMASKED_RENDERER_WEBGL`:** `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` (hardware D3D11 iGPU, NOT SwiftShader)

## 1. CLI & Dependency Checks

| Check | Command | Exit | Output Summary |
| --- | --- | ---: | --- |
| Single `three` check | `pnpm --dir web ls three --depth=1` | `0` | Single dependency `three@0.187.0` |
| Alignment (system `python`) | `python scripts/env/check_alignment.py` | `1` | `ModuleNotFoundError: No module named 'pyarrow'` |
| Alignment (`uv` Python 3.13) | `uv --directory pipeline run python ../scripts/env/check_alignment.py --roadgraph ... --landmarks ... --env-work ... --places ... --out docs/reports/m7e-screens/alignment` | `0` | Gateway delta `0.659 m` (`< 5.0 m`); 5 routes median `0.747–1.500 m` (`< 3.0 m`) |
| Upstream check tool | `npm --prefix third_party/flyaroundbkk run check` | `1` | `ERR_MODULE_NOT_FOUND: Cannot find package 'playwright'` |

## 2. Integrated Runtime, Drive Mode & Flyovers (`?env=on&bypassTitle=1&autostart=1&world=world`)

- **Env state invariants:** `enabled: true`, `ready: true`, **`singleThreeInstance: true` (Rule E)**, `visualsEnabled: false`, `envFlatMode: true`.
- **Driving & Flyover Re-Verify on `79345ab` (FIXED — `0` fatal console/JS/WebGL errors):**
  - *Before (`5502d25`):* taxi dropped to `y = -14.17 m` at Gateway (`0.0 kph`) and `y = -1.44 m` (`0.0 kph`) on Kemps Corner / JJ teleports.
  - *After (`79345ab`, continuous static `y = 0` floor slab + per-frame `physics.setFocusPosition`):**
    - Gateway manual `W` (8 s): `startY = 0.70 m`, `endY = 0.69 m`, `movedM = 11.9 m`, `maxSpeedKph = 36.0 kph` (`drive-gateway.png`).
    - `autodrive=gateway-marine-worli` (6 s): `distanceTraveledM = 33.7 m`, `speedKph = 29.5 kph`, `y = 0.69 m`, `tunnels = 0`, `flyOff = 0`.
    - **Kemps Corner Flyover** (`drive-kemps-flyover.png`): `pos = (-2350.1, 0.70, -1039.3)`, `speed = 7.6 kph`, **`y = 0.70 m`** (wheels planted cleanly on `y = 0` at-grade roadway beneath elevated flyover deck).
    - **JJ Flyover** (`drive-jj-flyover.png`): `pos = (347.3, 0.69, 126.9)`, `speed = 8.8 kph`, **`y = 0.69 m`** (wheels planted cleanly on `y = 0` ground beneath elevated flyover deck).
    - **`ADR-0012` note:** Continuous flat `y = 0` driving works cleanly now with `0` drops; curved elevated flyover deck colliders remain a pipeline follow-up (`water_collider_mesh.py` emits terrain+building colliders only).

## 3. Real `requestAnimationFrame` Performance (Rule A/B) & Memory (Rule F)

Measured at `gateway` dusk-rain (`?env=on&mode=fly&bm=gateway&tod=19.0&weather=drizzle`) over `5.0 s` live `requestAnimationFrame` frames (multi-pass `renderer.info.render` captured after `E.frame()` in `window.__BAMBAIYA_ENV_STATE__`):

| Preset | Frames | Avg FPS | `p50` ms | `p95` ms | Rule A Calls | Triangles | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `low` | `176` | `35.2` | `33.10` | `50.00` | `166` | `466,851` | `634` | `68` |
| `medium` | `100` | `19.9` | `49.95` | `66.71` | `198` | `573,810` | `695` | `68` |

- **Rule F 10-teleport memory check:**
  - Teleport #1 (`Chhatrapati Shivaji Maharaj Terminus`): `geometries = 771`, `textures = 73`, `calls = 222`, `triangles = 251,544`
  - Teleport #10 (`Mumbai University and Bombay High Court`): `geometries = 729`, `textures = 73`, `calls = 227`, `triangles = 153,567`
  - Texture count held identically at `73` (`delta = 0`), geometry count dropped `771 -> 729` (bounded, zero unbounded leak).

## 4. Console / WebGL Errors & Shader Warnings

- **`?env=on` (all 12 dusk + day hero shots):** **`0` fatal console/JS/WebGL errors (`errs=0` on 12/12 shots)**.
- **Vendored HLSL warnings (`13` unique):** `warning X4000: use of potentially uninitialized variable (f_sun)` and `(f_past)`, plus `warning X3595: gradient instruction used in a loop with varying iteration` (`11` line variants in vendored `flyaroundbkk` shaders).
- **`?env=off` (`env-off-dusk-csmt.png`):** `4` console errors (`WebGL: INVALID_OPERATION: drawElementsInstanced: no buffer is bound to enabled attribute`, plus `1` transient `net::ERR_NETWORK_CHANGED`).
- External live radio `.m3u8` CloudFront CORS errors during drive mode were filtered separately (`cloudfront.net`).

## 5. Comparison Shots (`docs/reports/m7e-screens/phase-a/`)

All 18 shots (`6` views × `env-on-dusk`, `env-on-day`, `env-off-dusk`), flyover drive shots, and `pairs.png` saved under `docs/reports/m7e-screens/phase-a/`:

| View | Bookmark | `env-on-dusk` | `env-on-day` | `env-off-dusk` | Visual Notes |
| --- | --- | --- | --- | --- | --- |
| `gateway` | `gateway` | `647.3 KB` (`0` err) | `657.5 KB` (`0` err) | `394.5 KB` (`0` err) | Wet plaza, dusk clouds, lit skyline; no legacy Gateway Arch/Taj hero GLBs in `env=on`. |
| `marine-drive` | `marine-drive-night` | `675.9 KB` (`0` err) | `674.2 KB` (`0` err) | `388.8 KB` (`0` err) | Strong Queen's Necklace warm lamp arc, wet road, dark rippled sea. |
| `csmt` | `csmt` | `611.1 KB` (`0` err) | `632.2 KB` (`0` err) | `366.9 KB` (`4` err) | `CAMERA_BOOKMARKS.csmt` camera is flush against a building wall in `env=on`; needs camera tweak or hero CSMT override. |
| `oval-maidan` | `oval-maidan` | `807.1 KB` (`0` err) | `932.0 KB` (`0` err) | `305.0 KB` (`0` err) | Huge upgrade over `?env=off`: wet perimeter roads, green trees, warm lit glass facade band. |
| `worli-seaface` | `worli-seaface` | `613.1 KB` (`0` err) | `630.3 KB` (`0` err) | `395.7 KB` (`0` err) | `?env=on` shows nice clouds/water reflections, but Bandra-Worli Sea Link pylon/deck is absent (`?env=off` renders Sea Link). |
| `kemps-corner` | `kemps-flyover` | `996.3 KB` (`0` err) | `1127.1 KB` (`0` err) | `528.1 KB` (`0` err) | Dramatic dusk junction lighting, wet sheen, rooftop water tanks, lit windows. |
