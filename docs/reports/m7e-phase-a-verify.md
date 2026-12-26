# M7E Phase A Verification Report (`5502d25`)

- **Verifier branch:** `swarm/m7e-verifier` (branched from `main` @ `5502d25`)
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
- **CRITICAL DRIVE BUG — Vehicle falls below `y = 0` (`0.0 km/h`):**
  - Default autostart (`KeyW` 5 s): `movedM = 0.0 m`, `maxSpeedKph = 0.0 kph`, **`y = -14.17 m`** (taxi fell through ground before collider/flat-ground plane caught it).
  - **Kemps Corner Flyover** (`drive-kemps-flyover.png`): `pos = (-2349.9, -1.44, -1038.5)`, `speed = 0.0 kph`, **`y = -1.44 m`** — visually underneath the flyover slab.
  - **JJ Flyover** (`drive-jj-flyover.png`): `pos = (346.7, -1.44, 126.2)`, `speed = 0.0 kph`, **`y = -1.44 m`** — visually underneath the flyover slab.
  - Per `ADR-0012`, `water_collider_mesh.py` omits bridge deck colliders AND `PhysicsWorld.setEnvFlatMode(true)` lacks a continuous `y = 0` ground collider fallback when tile colliders haven't attached or have coastal/gap voids.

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
