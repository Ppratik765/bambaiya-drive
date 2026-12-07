# Antigravity prompts for Bambaiya Drive

How to use this file:

1. Create the repo (suggested name `bambaiya-drive`), copy in `AGENTS.md` (repo root) and `PLAN.md` (as `docs/PLAN.md`) and this file (as `docs/SWARM_PROMPTS.md`). Commit.
2. Open the repo in Antigravity. Update the app first. For swarm milestones check `/usage` (CLI) or your quota before starting.
3. Paste one prompt at a time. M0 is a normal single-agent run. M1 and M2 start with `/swarm`.
4. When a milestone ends, push to GitHub, and send me `owner/repo` plus `docs/status/Mx.md`. I review and write the next prompt from the real repo state.
5. Prompts for M3 onward are briefs on purpose. Exact prompts depend on the code layout that M0 to M2 produce.

Status file template (every milestone ends with this at `docs/status/Mx.md`):

```
# Status: Mx <name>
Date / commit hash / branch
## Done (bullets with evidence: command + exit code)
## Metrics (numbers only: counts, sizes, fps/frame-time percentiles, GPU MB, quota used)
## Decisions made (link ADRs)
## Deviations from PLAN.md and why
## Known issues / tech debt
## Open questions (also in docs/questions.md)
## Machine used (CPU/GPU/RAM/OS/browser) for any measurements
## Next milestone readiness checklist
```

---

## M0: Foundations and contracts (single agent, NOT a swarm)

Paste into a normal Antigravity agent chat (Planning mode on):

```
You are building "Bambaiya Drive", a drivable Mumbai in the browser, generated from open data (OSM, Overture Maps, Copernicus DEM, Sentinel-2).
Read AGENTS.md and docs/PLAN.md fully before writing code. This is milestone M0: foundations and contracts. Do NOT build the data pipeline or the game yet. Do not use "GTA" anywhere in code, names or text.

GOAL
A clean monorepo where `make verify` passes, CI is green, the shared data contracts are frozen, and a placeholder 3D scene runs in the browser with a free-fly camera, an FPS/draw-call/GPU-memory debug overlay, and a coordinate-system test suite.

TASKS
1. Repo scaffold per PLAN section 5.2: cities/, contracts/, pipeline/, web/, assets/, data/ (with .gitignore for raw/ and processed/), docs/{status,decisions}/, .github/workflows/ci.yml, Makefile with every target named in AGENTS.md (targets that are not implemented yet must exist and exit 0 with a clear "not implemented in M0" message, except `verify`, `dev`, `build`, `bench` which must be real).
2. Tooling: pnpm + Vite + TypeScript strict + ESLint + Prettier + vitest for web/. uv + Python 3.11+ + ruff + pytest for pipeline/. Pin exact versions of three.js and @dimforge/rapier3d-compat (install Rapier but only prove it loads: a unit test that creates a world and steps once). If pnpm or uv are unavailable, install them, or fall back and record an ADR in docs/decisions/.
3. cities/mumbai.yaml per PLAN section 2: id, name, bbox (lat 18.89..19.02, lon 72.80..72.86 as a starting value), crs EPSG:32643, origin (bbox centre), traffic_side: left, tile_size_m: 256, quality presets, v1_slice name. Also create cities/mumbai/landmarks.yaml (the list in PLAN 7.2 with name, osm_name_query, approximate lat/lon left null for the pipeline to resolve, importance, model: null), cities/mumbai/redact.yaml (empty list with a documented schema), cities/mumbai/areas.yaml (neighbourhood placeholders with archetype priors: Colaba, Fort, Churchgate, Marine Drive, Nariman Point, Malabar Hill, Girgaon, Haji Ali, Mahalaxmi, Lower Parel, Worli; polygons can be rough boxes now, marked TODO-refine).
4. contracts/: write JSON Schemas and examples for every contract listed in PLAN 5.4 (city, buildings, roads, rail, water, land, roadgraph, trees, lamps, places, tile-manifest, stations, landmarks) plus contracts/tile-conventions.md describing glTF node naming, extras, material slots, instance .bin layout (x, z, yaw, scale, type as Float32 or Uint16 as you decide and document), LOD naming, and file naming of tiles. Mirror them as TypeScript types (web/src/contracts/) and pydantic models (pipeline/src/sb_pipeline/contracts/). Add tests that validate every example against its schema in both languages and fail if the TS types or pydantic models drift from the schemas (generate them with a script, or add a drift test).
5. web/: a minimal app. Renderer init (WebGL2, sRGB, ACES or similar tone mapping), a flat placeholder ground with a grid, a few coloured boxes, procedural sky colour, fly camera (WASD + mouse look, Shift fast), debug overlay (fps, ms, draw calls, triangles, renderer.info memory, JS heap if available), `?bench` mode that flies a scripted loop for 20 s and prints p50/p95/p99 frame times to console and to the overlay. Directory structure from PLAN 5.2 with empty module stubs and README stubs where useful.
6. Geo utilities with unit tests: lat/lon <-> EPSG:32643 <-> local frame (x east, y up, z south; north is -z), tile addressing (tx, tz) <-> world position, tile bounds, round-trip tests at the four bbox corners and at the Gateway of India (approx 18.9220 N, 72.8347 E; tolerance 1 m on round trips; do not assert its absolute position beyond "inside bbox"). Implement the same maths in TypeScript and Python and test they agree on a shared table of sample points (store the table in contracts/examples/).
7. CI: GitHub Actions workflow running `make verify` on push and PR. Add bundle-size budget check (main JS under 600 KB gzip) as a script invoked by `make verify`.
8. docs: docs/decisions/ADR-0001-stack.md (stack and why, from PLAN 5.1), docs/questions.md (empty list), data/SOURCES.yaml (empty list with the field schema: id, name, version, url, licence, attribution, retrieved_on, notes), assets/ASSETS.md (table header), README.md (what this is, how to run, the PLAN link, a short "inspired by gtalisbon.vercel.app" note, and no GTA branding).

CONSTRAINTS
- Do not edit docs/PLAN.md. If you disagree with something, write it in docs/questions.md.
- No placeholder "TODO later" logic hidden in passing tests: tests must assert real behaviour.
- Keep dependencies lean. Justify any new runtime dependency in the ADR.

ACCEPTANCE (all must be shown with command output)
- `make verify` exits 0 locally; the CI workflow file is valid.
- `make dev` serves the placeholder scene; screenshot or description of what you see in the status file.
- `make bench` prints percentile frame times.
- Contracts validate in both languages; the drift test exists and passes.
- Geo round-trip tests pass in both languages and agree with each other.

FINISH
Write docs/status/M0.md using the template in docs/SWARM_PROMPTS.md. Commit everything on branch `main` (or open a PR if the repo has protections). List any assumption you made about product or legal questions in docs/questions.md instead of deciding it yourself.
```

---

## M1: Data extraction for the v1 slice (swarm)

Before the full run: make sure `make data-smoke` exists from M0, check quota, and consider asking the coordinator to run the smoke bbox first (the prompt below already instructs it to).

```
/swarm
Milestone M1: data extraction for the Mumbai v1 slice.
Read AGENTS.md, docs/PLAN.md (sections 5.3, 5.4, 6, 7.1, 11), cities/mumbai.yaml and every file in contracts/ first. Contracts are FROZEN: do not modify contracts/. If a contract looks wrong, write it to docs/questions.md and produce the closest valid output.

TEAM: 3 workers + 1 verifier + the coordinator. Use a separate git working copy and branch per agent (swarm/m1-<name>). Do not edit files outside your owned paths. Commit often; the coordinator integrates into `main` at the end.

STEP 0 (coordinator, BEFORE spawning any worker; commit to `main` and have workers branch from it)
- pipeline/pyproject.toml currently has no geospatial dependencies, and it is a shared file. Add all of these yourself now, run `uv --directory pipeline sync`, make sure `make verify` still passes, and commit: duckdb, geopandas, shapely, pyarrow, rasterio, numpy, pandas, requests, pystac-client, planetary-computer (optional), matplotlib, pyosmium (or osmium), tqdm. Prefer pure wheels; do not require a system GDAL.
- Workers must NOT edit pyproject.toml/uv.lock. If a worker needs another dependency it posts on the board and the coordinator adds it.
- Fill in the `data-smoke`, `data` and `data-verify` placeholder targets in the Makefile so they call `data-buildings`, `data-roads`, `data-env` (and the *-smoke variants) and `data-verify`; the workers only add their own sub-targets in separate included files (pipeline/make/<worker>.mk) to avoid Makefile conflicts.

ENVIRONMENT (from the M0 status)
- The author's machine is Windows, 7.7 GB RAM, Intel Iris Plus iGPU. Keep pipeline memory under about 4 GB: stream/chunk Parquet and rasters (windowed rasterio reads, DuckDB with a memory_limit setting, process by 256 m tile or km-sized chunks), never load the whole India extract.
- The osmium command-line tool is awkward on Windows. Use pyosmium, or chunked Overpass queries, and document the choice. Use pathlib everywhere and no shell-only tricks; commands must work in both PowerShell and bash.
- Python is 3.13 via uv: if a wheel is missing for a dependency, say so on the board rather than compiling from source.

SHARED RULES
- All vector outputs are GeoParquet in EPSG:32643 and must validate against contracts/*.schema.json. Rasters are GeoTIFF in EPSG:32643.
- Outputs go to data/processed/ (gitignored). Raw downloads go to data/raw/ (gitignored). Commit only code, tests, small fixtures (<= 2 MB total under pipeline/tests/fixtures/), and docs.
- Pin every dataset version in data/SOURCES.yaml (Overture release id, OSM extract date, DEM product, Sentinel scene ids). Append only your own entries to that file.
- Idempotent, cached, deterministic. Respect rate limits (Overpass at most 1 request per 2 s, descriptive user agent).
- First run everything on the smoke bbox (`make data-smoke`, about 1 km2 around the Gateway of India / Colaba Causeway), then the full bbox (`make data`). Each worker adds its own make targets: `data-buildings`, `data-roads`, `data-env` (and *-smoke variants). The coordinator wires them into `make data` / `make data-smoke` in Step 0, so each worker's targets simply start working when they land.

WORKER `buildings` (owns pipeline/src/sb_pipeline/buildings/**, pipeline/tests/buildings/**)
1. Fetch Overture buildings, building_part and places for the bbox with DuckDB against the pinned public release (use the newest release you can reach and record its id).
2. Reproject, fix invalid geometry, drop slivers under 3 m2, dedupe overlaps, keep building_part separate.
3. Heights, in priority order: Overture height -> OSM-derived levels x 3.2 m -> Google Open Buildings 2.5D Temporal height (optional behind a flag, skip gracefully if Earth Engine auth is not available) -> heuristic from footprint area, neighbourhood prior in cities/mumbai/areas.yaml and place class. Record height_source for every building. Document the heuristic formula in docs/decisions/ADR-0002-heights.md.
4. Archetype classifier (rules-based, deterministic) producing the archetype and roof enums from the contract; document in docs/decisions/ADR-0003-archetypes.md.
5. Landmark linking: resolve cities/mumbai/landmarks.yaml entries by OSM name search or lat/lon and set is_landmark_id on the matching buildings; write resolved coordinates to data/processed/landmarks.resolved.json (not into the yaml).
6. Apply cities/mumbai/redact.yaml: matched buildings become archetype=generic, name=null, no place linkage.
7. Outputs: buildings.parquet, building_parts.parquet, places.parquet.
8. Make targets: data-buildings, data-buildings-smoke. Tests on the committed fixture.

WORKER `roads` (owns pipeline/src/sb_pipeline/roads/**, pipeline/tests/roads/**)
1. Obtain OSM for the bbox: prefer a Geofabrik India sub-region extract (western zone) clipped with osmium; if that is impractical use chunked Overpass queries. Document the choice. This worker owns the raw OSM download; other workers must not depend on it.
2. Produce roads.parquet and rail.parquet to the contracts: highway classes, lanes (with defaults per class when missing), oneway, maxspeed, surface, lit, bridge, tunnel, layer, width_m (documented default table in docs/decisions/ADR-0004-road-widths.md), sidewalk, junction, ref, names including name:hi and name:mr when present.
3. Build the road graph (roadgraph.json plus a compact binary sibling if you define one in the contract): lane-level directed edges that respect traffic_side=left from cities/mumbai.yaml, signals, crossings, turn restrictions, speed per edge. Connectivity report: the largest connected component must cover at least 95% of drivable length; list islands.
4. Lamps: write lamps.parquet from OSM highway=street_lamp plus procedural placement along lit=yes primary/secondary/tertiary roads using spacing parameters in cities/mumbai.yaml (add the parameters to the yaml only under a clearly new key; if the contract does not allow it, write to docs/questions.md and read parameters from a pipeline default file instead).
5. Bridges and flyovers must carry a correct layer and an elevation profile hint (start/end layer transition lengths).
6. Make targets: data-roads, data-roads-smoke. Tests on the fixture.

WORKER `terrain-env` (owns pipeline/src/sb_pipeline/terrain/**, pipeline/src/sb_pipeline/environment/**, and their tests)
1. DEM: Copernicus GLO-30 from the AWS open-data bucket, mosaic and clip to bbox plus 500 m margin, resample to 10 m, write terrain.tif. Document how roads will later be snapped (do not do the snapping here).
2. Water and land: sea/harbour/lake polygons from Overture base theme and/or OSM coastline-derived data; ensure the sea polygon is closed and covers the sea side of the bbox. Land use from OSM (parks, gardens, maidans, beaches, cemeteries, industrial, port, residential/commercial). Outputs water.parquet, land.parquet.
3. Ground colour: Sentinel-2 L2A, cloud-free dry-season (January to March) median composite at 10 m via a public STAC catalogue, output macrocolor.tif (RGB8). Record scene ids in SOURCES.yaml.
4. Vegetation: fetch the Meta/WRI high-resolution canopy-height raster for the bbox, write canopy.tif; produce trees.parquet by sampling canopy above 3 m outside building footprints (read building footprints from Overture directly, not from the buildings worker's output) merged with OSM natural=tree. Assign a species class using area priors (palms on the Marine Drive waterfront, rain tree/gulmohar/banyan inland), deterministic with seeds. Verify and record the canopy-height dataset licence in SOURCES.yaml.
5. Make targets: data-env, data-env-smoke. Tests on fixtures.

VERIFIER `data-verifier` (owns pipeline/src/sb_pipeline/validate/**, pipeline/tests/validate/**; reviews every worker's diff; does NOT write production extraction code)
1. Implement `make data-verify`: validate every output against its contract (schema, CRS, geometry validity, null rates, enum values), check outputs stay within bbox + margin, check determinism (run a layer twice on the smoke bbox, hash outputs, compare).
2. Alignment tests: landmark features (Gateway of India, CSMT, Wankhede Stadium, Haji Ali Dargah) are found by name inside bbox and within 150 m of their linked buildings; warn rather than fail when OSM names vary, but list the warnings.
3. Sanity checks: DEM min/max plausible for the Island City (roughly 0 to 60 m); sea polygon area share plausible; connectivity at least 95%; lamp spacing stats; tree density per km2 plausible and not inside buildings; building count and height_source distribution; archetype distribution by neighbourhood.
4. Produce data/reports/m1.html with tables and overlay PNGs (matplotlib) of every layer for the whole bbox and zoomed views of Colaba/Fort, Marine Drive to Nariman Point, and Worli/Lower Parel.
5. Send concrete failing output (command, stderr tail, offending ids) back to the responsible worker on the board. Do not approve a worker's work without running its make targets.

COORDINATOR
- Run the smoke bbox first for all three workers and confirm outputs exist before launching full runs. Check quota before the full runs.
- Integrate branches into `main` in this order: roads, terrain-env, buildings, verifier. Resolve Makefile/SOURCES.yaml conflicts. Wire make targets into `make data-smoke`, `make data`, `make data-verify`.
- Acceptance: `make verify` exit 0; `make data-smoke` exit 0; `make data` completes for the full v1 bbox; `make data-verify` exit 0 and data/reports/m1.html exists.
- Write docs/status/M1.md using the template in docs/SWARM_PROMPTS.md, including counts (buildings, roads km, trees, lamps), height_source percentages, connectivity %, DEM min/max, runtimes, and the list of warnings from the verifier.
- Any product, legal or contract question goes to docs/questions.md; do not decide it.
```

---

## M2: Tiler, streamer and look (swarm)

Run this only after M1's status is reviewed.

```
/swarm
Milestone M2: bake tiles, stream them in the browser, and give the world its look.
Read AGENTS.md, docs/PLAN.md (sections 5.3 to 5.8, 6, 7, 11), docs/status/M1.md and contracts/ first. Contracts are FROZEN. If a contract blocks you, write to docs/questions.md and use the closest valid approach.

TEAM: 3 workers + 1 verifier + coordinator. Separate git working copy and branch per agent (swarm/m2-<name>). Stay inside your owned paths.

KEY IDEA TO AVOID BLOCKING: the `baker` publishes a small fixture world (committed, under 5 MB) in the first hours, built from pipeline/tests/fixtures. `streamer` and `look` develop against that fixture world immediately and switch to the real baked world at integration. If the fixture is not ready yet, build your own temporary stub tiles by hand from contracts/tile-conventions.md and keep them under web/tests/fixtures/.

WORKER `baker` (owns pipeline/src/sb_pipeline/tiler/**, pipeline/tests/tiler/**)
1. Read data/processed/* (and the committed fixtures for CI) and write tiles to web/public/world/ (gitignored) plus web/public/world-fixture/ (committed, small), following contracts/tile-conventions.md exactly: 256 m tiles; per tile terrain mesh with skirts, merged building meshes grouped by material/archetype with the vertex attributes defined in the contract, road meshes (ribbons, sidewalks, medians, crosswalks at junctions, bridge decks and piers, tunnels as cut-and-cover portals), water, instance buffers for trees/lamps/props, simplified collider data, roadgraph chunks, and manifest.json.
2. LODs: L0 full, L1 merged/simplified, L2 silhouette blocks. Provide screen-space error or distance thresholds in the manifest.
3. Compress geometry with meshopt (gltfpack or gltf-transform) and textures with KTX2 where textures exist. Produce a size report per layer and per LOD (docs/reports/tile-sizes.md): total bytes, bytes for the start-view ring, biggest tiles.
4. Snap roads to terrain (smooth profile, bridges keep deck height from layer hints) and carve/flatten terrain under roads as needed; report maximum residual error.
5. Deterministic outputs (stable hashes) and a `make bake` / `make bake-smoke` pair.
6. Tests: tile addressing, mesh validity (no NaN, indices in range), manifest correctness, size budgets (fail if the start-view ring exceeds the budget in docs/PLAN.md section 5.8 allowing for M2 being the first pass: 25 MB).

WORKER `streamer` (owns web/src/world/**, web/src/core/**, web/tests/world/**)
1. TileManager: load manifest, compute visible set from camera ring radius and direction, priority queue, concurrency limits, abortable fetches, decode in a Web Worker (glTF + meshopt + KTX2), main-thread GPU upload budget per frame, LOD selection with hysteresis, frustum culling at tile level, LRU eviction under a GPU memory budget with strict disposal of geometries/materials/textures.
2. Persistent cache of tile responses in Cache Storage with a versioned key from the manifest hash; offline reload works for tiles already seen.
3. Floating-origin support (shift world when far from origin) even if v1 does not trigger it; unit-test the transform maths against the geo utilities.
4. Debug overlay extensions: tiles loaded/loading/evicted, queue length, decode ms, upload ms, triangles, draw calls, GPU MB (from renderer.info + your own accounting), p50/p95/p99 frame times.
5. Tests: LRU/eviction logic, priority ordering, abort behaviour, disposal leak test (scripted churn across 200 tile loads/evictions; renderer.info.memory geometries/textures must return to baseline +/- a small constant), cache versioning.
6. Free-fly through the fixture world must be smooth; with the real world at integration the target is the budgets in PLAN section 5.8.

WORKER `look` (owns web/src/render/**, web/src/weather/**, web/tests/render/**)
1. Renderer pipeline: sRGB, tone mapping, cascaded shadow maps with configurable distance, quality presets (Low/Medium/High/Ultra) as pure config objects. Keep WebGLRenderer + ShaderMaterial/onBeforeCompile (as in M0) unless docs/decisions contains an accepted ADR that switches to WebGPURenderer + TSL; do not switch on your own.
2. Procedural sky with a single time-of-day uniform driving sun, moon, stars, ambient light and coastal haze/fog; sunset over the sea should look good because Marine Drive faces west.
3. Materials as ShaderMaterial or onBeforeCompile extensions that read the vertex attributes defined in the contract: building material with archetype palette and procedural windows (day: subtle reflection; night: emissive lit windows by seed), roof variants (flat, tarp, corrugated), wetness uniform for later rain; road material (asphalt and concrete variants, lane markings from UVs, wetness); terrain material (macrocolor + detail noise); sea material (animated normals/Gerstner, foam at shore, depth tint, sky reflection).
4. Weather scaffolding: wetness uniform, fog density control, rain particle placeholder (GPU points). Real weather content comes in M5.
5. Debug UI to scrub time of day, toggle presets, and bookmark cameras (`?bm=gateway|marine-drive|worli`).
6. Tests: preset config validation, uniform wiring, shader compile test in headless Chromium via Playwright (no WebGL errors in console).

VERIFIER `m2-verifier` (owns web/tests/e2e/**, scripts/verify-m2/**; reviews diffs; does NOT write feature code)
1. Playwright smoke test: loads the fixture world, waits for N tiles, no console errors/warnings except an allow-list, screenshot at each bookmark saved to docs/reports/m2-screens/.
2. Review diffs for: per-frame allocations, missing dispose(), per-building draw calls, hard-coded right-hand assumptions, missing SOURCES/ASSETS entries, contract violations.
3. Run the leak test and bench; compare against budgets; post exact numbers on the board.
4. Check that bundle size budget still passes and that the first controllable frame does not wait on the full manifest or non-core assets.

COORDINATOR
- Integration order: baker -> streamer -> look. Then run `make data` (if not already), `make bake`, and `make dev` against the real world; fix integration bugs in small commits (you may assign a worker; the coordinator itself does no feature work beyond glue).
- Acceptance: `make verify` exit 0; `make bake` completes on the full slice; free-fly from Colaba to Worli at or above 60 fps on the author's machine at Medium (record machine specs) with `make bench` percentiles reported; no unbounded GPU memory growth over a 5-minute scripted flight; leak test passes; start-view tile payload no more than 25 MB; first tile visible within 3 s on localhost.
- Write docs/status/M2.md using the template, with the size report, bench numbers, screenshots list, and any visual issues (e.g. holes in the sea polygon, roads floating, wrong building heights) listed with coordinates.
- Questions to docs/questions.md. Do not decide product or legal questions.
```

---

## M3 to M11: briefs (exact prompts come after M2)

I will write each prompt after seeing the repo and `docs/status/M2.md`.

| M | Brief | Likely swarm roles | Acceptance command / evidence |
|---|---|---|---|
| M3 Driving | Rapier colliders streamed per tile, raycast vehicles (taxi, auto), chase/hood/bumper cameras, look-back, handbrake, headlights, horn, flip (B), enter/exit (F), left-hand drive feel, gamepad optional | physics+colliders; vehicle+camera; input+state machine | scripted Playwright drive test; bench with vehicle; no tunnelling through buildings in a 10-minute random drive test |
| M4 Radio + audio | Q wheel UI, stream manager (HLS/AAC/MP3, reconnect), stations validator CLI and `stations.json`, TAB volume, engine/horn/ambient WebAudio graph, car-interior filter when CORS allows | radio UI+manager; validator+stations; audio engine | validator report with pass/fail per stream; at least 6 stations validated; reconnect test |
| M5 Map/HUD/time/weather | Vector map from baked data, minimap (north marker, heading, place name), waypoint + route + travel, time-of-day UI, rain/monsoon/lightning (capped), settings with persistence and key remap | map; HUD+settings; weather | e2e: set waypoint, travel; settings persist after reload |
| M6 Life | Traffic AI on left lanes with signals, pedestrians, buses; local train on rails as a ride-along | traffic AI; pedestrians; transit | left-lane test; density slider; no frame regression over budget |
| M7 Art pass | Landmark meshes, facades and signage from Overture Places (Latin + Devanagari SDF), trees/lamps/props, Marine Drive lighting, hoarding prop kit | landmarks; signage+facades; vegetation+props | hero-shot screenshots approved by you; draw-call budget held |
| M8 Performance/delivery | Compression pass, service worker, first-visit vs cached budgets, quality auto-detect, CDN upload scripts, size budgets in CI | compression+cache; deploy+CDN; perf | bench table before/after; first-visit and cached-load numbers |
| M9 Polish/content | Hinglish/Marathi/English strings and satire (reviewed), a11y options, photo mode, credits page from SOURCES.yaml, legal page, cultural review pass | content+i18n; a11y+photo; credits/legal | credits page lists every dataset; reviewer sign-off notes |
| M10 Launch | README with architecture diagram, demo video script/shots, posts, monitoring, kill-switch drill | you + me | launch checklist |
| M11 Stretch | Mobile-lite pack (touch controls, lower LOD, under about 60 MB), Sea Link + Bandra extension, ferry | pipeline+lite pack; touch UI; extension | lite pack budget met on a mid-range phone |

---

## Quick checklist before pressing enter on any `/swarm`

- [ ] `git status` clean and pushed; last milestone's status file exists
- [ ] Quota checked (`/usage` in the CLI) and a smoke target exists
- [ ] The prompt names owned paths for every worker and a command that proves each task done
- [ ] Contracts are frozen and committed; fixtures exist for any worker that would otherwise wait
- [ ] You told the swarm to use separate working copies/branches
- [ ] You know how you will resume if a worker stalls on quota (handoff note in its branch)