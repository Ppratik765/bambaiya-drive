# M7E Phase B Verification Report (`e56826d`)

- **Verifier branch:** `swarm/m7e-verifier` (branched from `main` @ `e56826d`)
- **Dist served:** `C:\Users\ppmak\Downloads\bambaiya-drive\web\dist` (in-process HTTP server, `Cache-Control: no-store`)
- **Browser / GPU (Rule B):** System Chrome (`playwright-core`, `--use-gl=angle --use-angle=d3d11 --ignore-gpu-blocklist`)
- **`UNMASKED_RENDERER_WEBGL`:** `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` (hardware D3D11 iGPU, NOT SwiftShader)

## 1. Static & Policy Checks

| Check | Command | Exit | Result |
| --- | --- | ---: | --- |
| Zero Thai script (`U+0E00..U+0E7F`) | Python regex scan | `0` | `third_party/flyaroundbkk/js` (`492` files): `0` hits; `web/public/env/js` (`492` files): `0` hits; `web/public/env/data` (`4` files): `0` hits |
| Single `three` package | `pnpm --dir web ls three --depth=1` | `0` | Single dependency `three@0.187.0`; runtime `singleThreeInstance === true` on all 14 shots + both soaks |
| Targeted Vitest (`redaction`, `landmarkLoader`, `actorsEnv`) | `pnpm --dir web run test -- ...` | `0` | `3` files, `12/12` passed (`4.88 s`), zero redaction violations across 26 `redact.yaml` zones |
| Diff & provenance audit (`4fe8ced..e56826d`) | `node scripts/verify/check-diffs.mjs --base=4fe8ced --branch=e56826d` | `1` | `147` files, `0` warnings, `0` brand hits; **1 issue:** `web/src/vehicles/taxiModel.ts added/modified without updating assets/ASSETS.md`. (`UPSTREAM.md` 18 matches, `ASSETS.md` 59, `creditsData.generated.ts` 98) |

## 2. 14 Hero Shots & Taxi Close-Ups (`docs/reports/m7e-screens/phase-b/`)

All **14** canonical views (`hero-14-sheet.png`) + **3** dusk-rain Gateway taxi close-ups (`taxi-chase.png`, `taxi-hood.png`, `taxi-bumper.png`) captured with **`0` fatal JS/WebGL errors** (`12` vendored `flyaroundbkk` HLSL `X3595`/`X4000` warnings and `6` external CloudFront `.m3u8` radio CORS `net::ERR_FAILED` isolated separately):

| Shot ID | Bytes | Rule A Calls | Triangles | Geom | Tex | Errors | Visual Observation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `gateway` | `673,845` | `97` | `100,976` | `551` | `53` | `0` | Gateway arch + Taj red domes both visible above ground; arch material reads dark brown in shade. |
| `taj` | `762,871` | `117` | `169,169` | `568` | `58` | `0` | Taj Palace red central dome + turrets crisp on plaza; blank grey extruded box sits immediately adjacent. |
| `csmt` | `947,583` | `134` | `342,241` | `617` | `58` | `0` | CSMT hero GLB framed cleanly above plaza & trees (Phase A wall-clip fixed); dark brown facade tone. |
| `rajabai-highcourt` | `907,865` | `181` | `527,311` | `631` | `58` | `0` | Both Rajabai Clock Tower and High Court GLBs cleanly seated amidst trees. |
| `flora-fountain` | `985,275` | `128` | `482,857` | `610` | `56` | `0` | Tiered circular fountain visible in plaza amidst trees and wet/clear streets. |
| `oval-maidan` | `959,140` | `194` | `623,540` | `645` | `58` | `0` | Open field with Rajabai & lit glass skyline; turf reads sandy-brown + 1 small dark stray box mid-field. |
| `marine-drive-sunset` | `623,523` | `110` | `303,067` | `588` | `53` | `0` | Warm dusk skyline, reflective ripples, amber promenade lamps. |
| `marine-drive-night` | `614,569` | `113` | `319,215` | `598` | `55` | `0` | Moonlight glitter + glowing curved promenade lamps. |
| `queens-necklace` | `627,238` | `130` | `183,540` | `608` | `56` | `0` | Full glowing amber Queen's Necklace bay curve + starry clouds + rippled water. |
| `haji-ali` | `728,725` | `89` | `134,691` | `605` | `56` | `0` | White marble Dargah visible on causeway (grey cube fixed!); duplicate parallel dark causeway deck on right. |
| `worli-seaface` | `829,235` | `64` | `54,494` | `582` | `55` | `0` | Worli Sea Link pylon + stay cables render cleanly in bay; south deck ends slightly short of red land edge. |
| `wankhede` | `986,394` | `148` | `411,853` | `657` | `58` | `0` | Elliptical stadium bowl, pitch strip, 4 floodlights, surrounding high-rises. |
| `racecourse` | `780,692` | `107` | `237,830` | `614` | `56` | `0` | Oval track rail + dark rectangular grandstand GLB; track infield reads sandy dirt rather than green turf. |
| `kemps-flyover` | `1,226,442` | `133` | `367,191` | `695` | `57` | `0` | Clean elevated curved viaduct between detailed buildings, trees, and rooftop tanks (no Z-fighting). |

### Taxi Close-Ups (`?env=on&bypassTitle=1&autostart=1&world=world&tod=19.0&weather=drizzle`)
- `taxi-chase.png` (`649.4 KB`, `y = 0.70 m`, `lights = true`, `traffic = 40`, `peds = 32`): kaali-peeli taxi with glowing `TAXI` roof topper, crisp taillights/headlights, and wet road reflection.
- `taxi-hood.png` (`591.5 KB`, `y = 0.70 m`, `lights = true`, `traffic = 40`, `peds = 43`): camera inside cabin behind dash/wheel with no dashboard Z-clipping, **but cabin interior is nearly black/unlit under the roof at `tod=19.0`**, and the right-side Taj Mahal Palace wall **glows bright white-yellow (`setNightFactor` over-bloom!)**.
- `taxi-bumper.png` (`654.2 KB`, `y = 0.70 m`, `lights = true`, `traffic = 40`, `peds = 51`): crisp bumper view of wet road reflection & rain; confirms same Taj Palace night over-bloom on the right.

## 3. 300 s Clear & 300 s Monsoon Autodrive Soaks (`gateway-marine-worli`, Low preset, `?env=on`)

Both 300 s soaks drove `> 3.0 km` across Mumbai with **0 fatal JS/WebGL errors**, **0 tunnels**, **0 fly-offs**, **0 stuck/repositions**, **0 wrong-way traffic**, **0 pedestrians inside buildings**, and **zero GPU texture leaks** (`tex delta = 0`). Both exceeded the legacy `?env=off` `p50 <= 25.0 ms` (`>= 40 fps`) gate on Iris Plus iGPU due to `flyaroundbkk`'s 350–371 multi-pass draws and ~650k triangles:

| Metric | Clear (`300 s`) | Monsoon (`300 s`) |
| --- | ---: | ---: |
| Distance / Waypoints | `3025.7 m` (`wp 176/761`) | `3012.4 m` (`wp 175/761`) |
| Avg FPS / Frames | `25.1 fps` (`7,535`) | `21.8 fps` (`6,528`) |
| `p50` / `p95` / `p99` ms | `33.50` / `50.30` / `66.70` | `49.90` / `66.70` / `67.20` |
| Rule A Draws / Tris | `350` / `666,400` | `371` / `644,743` |
| GPU Geom (`steady -> t90 -> final`) | `719 -> 736 -> 753` (`+34`, late `+17`) | `722 -> 740 -> 757` (`+35`, late `+17`) |
| GPU Tex (`steady -> final`) | `63 -> 63` (`delta = 0`) | `78 -> 78` (`delta = 0`) |
| JS Heap (`final / delta`) | `162.51 MB` (`+31.07`) | `130.11 MB` (`-9.79`) |
| Physics (`tunnels` / `flyOff` / `maxStuck` / `recov`) | `0` / `0` / `0.0s` / `0` | `0` / `0` / `0.0s` / `0` |
| Traffic / Peds / Signals / `wrongWay` / `pedInBuilding` | `40/40` / `60/60` / `541` / `0` / `0` | `40/40` / `60/60` / `541` / `0` / `0` |

## 4. Concrete Follow-Ups / Bugs Found
1. **Low iGPU frame rate in `?env=on` (`21.8–25.1 fps`, `p50 = 33.50–49.90 ms`):** `flyaroundbkk` renders `350–371` Rule A draws & `644k–666k` triangles even on `low` preset (`soak-m3` 25 ms gate failed).
2. **`taj-mahal-palace` / landmark `setNightFactor` over-bloom (`taxi-chase.png`, `taxi-hood.png`, `taxi-bumper.png`):** Taj Palace facade glows blinding white-yellow at `tod=19.0`; also `taxi-hood.png` cabin interior is unlit black at dusk.
3. **Missing `assets/ASSETS.md` update for `taxiModel.ts` (`check-diffs.mjs`):** `web/src/vehicles/taxiModel.ts` was modified in Phase B without updating `assets/ASSETS.md`.
4. **Minor scene/alignment polish:** `haji-ali.png` shows a duplicate dark causeway deck beside the Dargah GLB; `taj.png` has a grey extruded tower beside the Heritage wing; `worli-seaface.png` south Sea Link deck ends slightly short of the coastline; `oval-maidan` & `racecourse` turf read sandy brown + 1 stray dark box mid-Oval Maidan; `gateway`/`csmt` GLBs read dark brown in shade.
