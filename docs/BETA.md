# Bambaiya Drive — Beta Guide

Free-roam South Mumbai in the browser, built from open data with left-hand traffic, custom heritage landmarks, dynamic time-of-day and monsoon weather, procedural vehicle audio, and live web/FM radio.

> **Status:** M7E Phase C Beta Candidate. Cold/cached startup timing cells marked **`TBD — @verifier`** will be filled after final Phase C verification runs.

---

## 1. How to Run Locally

```bash
# Development server (hot reload)
make dev

# Production build + verification (lint, typecheck, unit tests, build, budgets)
make verify

# Build only
make build
```

You can also serve `web/dist/` from any static HTTPS (or `http://localhost`) web server after `make build`. Always verify that `stations.json`, `env/data/`, `models/landmarks/`, `map/`, and `world/` assets are served from the same origin with correct MIME types.

---

## 2. Controls

| Action | Default Key |
|---|---|
| Drive / Walk | `W` `A` `S` `D` or Arrow keys |
| Enter / Exit taxi | `F` |
| Handbrake slide | `Space` |
| Horn (twin-tone) | `E` |
| Toggle headlights | `H` |
| Flip vehicle upright | `B` |
| Cycle camera (chase / hood / bumper) | `V` |
| Look behind | `C` |
| Hold radio wheel | `Q` (mouse angle picks station, release confirms) |
| Next radio station | `N` |
| Cycle radio volume (`OFF` / `LOW` / `MEDIUM` / `HIGH`) | `Tab` |
| Toggle full-screen map | `M` (`+`/`-` zoom, click sets waypoint, right-click/`Del` clears) |
| Travel (teleport) to waypoint | `T` |
| Respawn on nearest road | `R` |
| Pause menu (Resume, Settings, Credits, Respawn, Landmarks, Quit) | `Esc` |

All bindings can be remapped inside **Settings → Key Bindings** with automatic conflict detection. Changes persist in `localStorage` (`bambaiya.settings`).

---

## 3. URL Flags

| Flag | Example | Description |
|---|---|---|
| `?env=off` | `/?env=off` | Use the fallback procedural world renderer instead of the vendored `flyaroundbkk` Mumbai environment |
| `?preset=` | `/?preset=low` | Override quality preset (`low`, `medium`, `high`, `ultra`) |
| `?bm=` | `/?bm=gateway` | Jump to a named camera bookmark (`gateway`, `taj`, `csmt`, `marine-drive-sunset`, `marine-drive-night`, `haji-ali`, `worli-seaface`, `wankhede`, `flora-fountain`, `oval-maidan`, `racecourse`, etc.) |
| `?tod=` | `/?tod=18.5` | Set initial time of day (24-hour decimal, e.g. `18.5` = 18:30) |
| `?weather=` | `/?weather=monsoon` | Set weather (`clear`, `haze`, `mist`, `overcast`, `drizzle`, `rain`, `monsoon`) |
| `?bypassTitle=1` | `/?bypassTitle=1` | Skip the pre-start loading/title gate and enter gameplay as soon as ready |
| `?autodrive=` | `/?autodrive=gateway-marine-worli` | Run a scripted autodrive route (automatically bypasses the title gate) |
| `?mode=fly` | `/?mode=fly&bm=csmt` | Free-fly camera mode for inspecting bookmarks |
| `?debug=1` | `/?debug=1` | Show the performance/streaming debug overlay |
| `?radio-demo` | `/?radio-demo` | Open the standalone radio player & stream tester |

---

## 4. System Requirements

- **Browser:** Modern desktop Chromium, Firefox, or Safari with **WebGL2** enabled.
- **Input:** Desktop keyboard & mouse recommended (pointer lock is used for camera look; clicking the canvas restores pointer lock cleanly if lost).
- **Hardware (baseline tested machine):** Intel Core i7-1065G7, Intel(R) Iris(R) Plus Graphics (`0x00008A52`), 8 GB RAM.
  - Final M7E-C measurements (`ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)` at `1280×720`): `low` free-fly **`42.1 fps` avg** (`p50 = 16.7 ms`), `low` driving dusk-rain w/ traffic + peds **`33.3 fps` avg** (`p50 = 33.3 ms`, up from `25.1 fps` clear / `21.8 fps` monsoon in Phase B); `medium` `16.1 fps` (`p50 = 50.0 ms`); `high` `14.8 fps` (`p50 = 50.4 ms`).
  - A discrete GPU or Apple Silicon is recommended for `high`/`ultra` presets.
  - On first launch with `Quality Preset: Auto`, a short 3-second benchmark picks `low` or `medium` based on your actual measured frame times (never estimated or hard-coded).
- **Audio:** Click anywhere or press a key to unlock WebAudio and live radio streaming (browser autoplay policy).

---

## 5. Measured Download Sizes

Measured from the repository at M7E Phase C (`web/public/` and M7E Phase B Vite build in `docs/status/M7E_B.md`):

| Asset Group | Path | Size |
|---|---|---:|
| Main JS bundle (`index`) | `web/dist/assets/index-*.js` | `425.7 KB` raw / **`121.3 KB` gzip** (budget `< 900.0 KB`) |
| Vendored Mumbai env data | `web/public/env/data/` | **`3.83 MiB`** (`4,011,534` bytes) |
| Landmark GLB models (13 files) | `web/public/models/landmarks/` | **`0.35 MiB`** (`371,608` bytes) |
| Vector map & nav graph | `web/public/map/` | **`1.07 MiB`** (`1,119,398` bytes) |
| Fixture world tiles | `web/public/world-fixture/` | **`0.92 MiB`** (`966,895` bytes) |
| PBR texture arrays (WebP) | `web/public/pbr/` | **`3.38 MiB`** (`3,539,832` bytes) |
| Sky HDRIs (1024×512 RGBE) | `web/public/hdri/` | **`5.82 MiB`** (`6,107,109` bytes) |
| Full `world` tile set *(if staged)* | `web/public/world/` | `TBD — @verifier` (not present in gitignored worktree) |

---

## 6. Startup Timings (Cold & Cached)

Measured on `Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11` (`1280×720`, `low` preset, `?env=on&world=world`):

| Scenario | Origin | Engine Ready (ms) | Full Warmup / Press-to-Start (ms) | Measured FPS | Notes |
|---|---|---:|---:|---:|---|
| Cold start (empty cache) | `http://127.0.0.1` | **`19,000`** | **`33,417`** | **`42.1` avg** (`p50 = 16.7 ms`) | Fresh browser context |
| Cached reload | `http://127.0.0.1` | **`10,562`** | **`19,695`** | **`42.1` avg** (`p50 = 16.7 ms`) | Warm HTTP cache (`max-age=86400`) |
| Cold / cached start | Second origin (HTTPS/CDN) | `TBD on deployed host` | `TBD on deployed host` | `TBD` | Measure after R2/Vercel deploy |

---

## 7. Radio Honesty & Known Limitations

- **Live Mumbai FM availability:** Only **AIR Vividh Bharati (102.8 FM)** and **AIR FM Rainbow (107.1 FM)** currently expose public, un-tokenized, CORS-enabled HTTPS streams. The other 8 terrestrial Mumbai FM stations (`AIR FM Gold`, `Radio Mirchi`, `Radio City 91.1`, `BIG FM`, `Red FM`, `Radio Nasha`, `Radio One`, `Fever 104`) either returned HTTP 404/403, timed out, required plain HTTP (blocked as mixed content), or offered only tokenized web players. See [docs/reports/stations.md](reports/stations.md) for every URL probed and exact HTTP/CORS results.
- **Web radio labeling:** `Radio City Chennai (relay)` is honestly labeled as a Chennai relay (not Mumbai 91.1 FM). All 8 web-only/relay stations display a **`WEB RADIO`** tag with no fabricated FM frequency.
- **Left-hand traffic:** Road routing, lane offsets, and traffic AI follow Mumbai's left-hand rule (`traffic_side: left`).
- **Credits & Attribution:** Full open-data and third-party software attributions (`flyaroundbkk`, `three.js`, `earcut`, Rapier, Poly Haven CC0, Overture Maps / OpenStreetMap, Google Open Buildings 2.5D Temporal, Copernicus DEM / Sentinel-2, Meta / WRI Canopy Height) are accessible in-game from both the **Title Screen → Credits** and **Pause Menu → Credits**.
- **Accessibility:** `Reduce Lightning Flashes` defaults to **ON**. `Cinematic Vignette` and `Reduce UI Motion` can be toggled in **Settings**.
