# Antigravity prompts for Bambaiya Drive

How to use this file:

1. Create the repo (suggested name `bambaiya-drive`), copy in `AGENTS.md` (repo root) and `PLAN.md` (as `docs/PLAN.md`) and this file (as `docs/SWARM_PROMPTS.md`). Commit.
2. Open the repo in Antigravity. Update the app first. For swarm milestones check `/usage` (CLI) or your quota before starting.
3. Paste one prompt at a time. M0 and M1.5 are normal single-agent runs. M1 and the combined M2+M3 prompt start with `/swarm`; M4 is a single-agent run.
4. When a milestone ends, push to GitHub, and send me `owner/repo` plus `docs/status/Mx.md`. I review and write the next prompt from the real repo state.
5. Prompts for M5 onward are briefs on purpose. Exact prompts depend on the code layout that earlier milestones produce.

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

## M1.5: Landmark anchors and a realism audit (single agent, run BEFORE M2+M3)

Why: in M1, 13 of 14 landmarks resolved, but the non-building ones (Kemps Corner flyover, JJ flyover, Mahalaxmi Racecourse, Oval Maidan, Marine Drive, Sea Link south) were matched by name against Overture places, with a live Overpass call as fallback that timed out. Name matching is the wrong tool for roads and open spaces. This milestone replaces it with deterministic, offline, machine-verified anchors. Cheap: one normal agent, no swarm.

```
You are working on "Bambaiya Drive". Read AGENTS.md, docs/status/M1.md, docs/questions.md, docs/decisions/ADR-0002 and ADR-0003, contracts/landmarks.schema.json, cities/mumbai/landmarks.yaml, pipeline/src/sb_pipeline/buildings/places_landmarks.py and pipeline/src/sb_pipeline/buildings/pipeline.py first. This is milestone M1.5: make every landmark in the v1 slice resolve deterministically and offline, with machine-checked evidence, and give me a realism audit of the extracted data. Work on branch `m1-5-landmarks`. Contracts are FROZEN: do not edit contracts/ or the schema of cities/mumbai/landmarks.yaml. Do not use "GTA" anywhere.

OWNED PATHS: pipeline/src/sb_pipeline/landmarks/** (new), pipeline/tests/landmarks/**, cities/mumbai/landmark_anchors.yaml (new), docs/reports/landmarks.md, docs/reports/realism.md, docs/status/M1_5.md, docs/questions.md (edit your own items), pipeline/make/landmarks.mk (new). You may make MINIMAL edits to pipeline/src/sb_pipeline/buildings/places_landmarks.py (call the new resolver, delete the Overpass dependency from the default path) and to pipeline/src/sb_pipeline/validate/** (to check anchors). List every such edit in the status file.

PROBLEM
Roads and open spaces cannot be found by matching a name against Overture building places. A flyover in OSM is usually a bridge=yes way with a different or missing name; a maidan or racecourse is a land polygon. Five landmarks stayed unresolved or unlinked (oval-maidan-frontage, mahalaxmi-racecourse, worli-sea-face-sea-link-south, kemps-corner-flyover, jj-flyover) and marine-drive-promenade matched a feature 1014.8 m from the nearest building. Fix the method, not just the five entries.

TASKS
1. New sidecar `cities/mumbai/landmark_anchors.yaml` (cities/mumbai/landmarks.yaml stays as is). One entry per landmark id in landmarks.yaml (all 14), with: id, kind (building | open_space | road_structure | waterfront), seed_lat/seed_lon (WGS84, approximate, with seed_source = URL + note), snap rule (which processed layer to search: roads | land | places | buildings; match by name regex and/or tags such as bridge, layer, leisure, landuse; search radius in metres), expect (min/max area_m2 for polygons, min/max length_m for lines, bridge: true for flyovers, max_snap_distance_m), and geometry_out (point | line | polygon). Add a pydantic model and a JSON Schema for this file in pipeline/src/sb_pipeline/landmarks/ with tests.
   The seeds are approximate hints from public references; the snap rules and `expect` checks are what make a result correct. Starting points (verify against the data, do not trust blindly):
   - kemps-corner-flyover (road_structure, line): the Kemps Corner neighbourhood is at about 18.9629 N, 72.8054 E per Wikipedia, and a venue listed on the flyover is at about 18.9637 N, 72.8079 E. Snap to roads with bridge=true or layer>=1 within 400 m of these seeds; expect total length 80 to 600 m.
   - jj-flyover (road_structure, line): per Wikipedia it runs about 2.5 km from Crawford Market (south) to Byculla (north, about 18.98 N, 72.835 E) over Mohammed Ali Road, Null Bazaar and Nagpada; road data lists it as "J.J. Flyover" connected to Sir Jamshetji Jeejeebhoy Road. Collect the connected bridge/layer>=1 ways within 150 m of the corridor between those ends (find Crawford Market from places.parquet); expect total length 1500 to 3200 m. The result may be several ways: merge them into one ordered line.
   - mahalaxmi-racecourse (open_space, polygon): Wikipedia gives about 18.984 N, 72.820 E; another source gives 18.9840 N, 72.8178 E. Snap to land polygons (leisure=track/pitch/racetrack, landuse=recreation_ground/grass or similar) within 500 m; union adjacent polygons of the same cluster; expect area 150,000 to 1,000,000 m2 (the whole racecourse is quoted as roughly 225 acres, about 910,000 m2).
   - oval-maidan-frontage (open_space, polygon): about 22 acres (about 89,000 m2), just south of Churchgate and facing the Bombay High Court and Rajabai Clock Tower. No coordinate was available, so derive the seed from the already-resolved rajabai-clock-tower and mumbai-university-high-court positions, then snap to the nearest park/pitch/grass polygon; expect area 60,000 to 130,000 m2. Assert it is NOT Azad Maidan (about 18.9403 N, 72.8317 E) or Cross Maidan (about 18.9363 N, 72.8297 E): its centroid must be at least 300 m from both.
   - marine-drive-promenade (waterfront, line): official road name is Netaji Subhash Chandra Bose Road (Marine Drive). Match the road ways by regex on name ("Marine Drive|Netaji Subhash"), merge into an ordered line along the sea; expect length 2500 to 4500 m and that the line lies within 60 m of the sea polygon edge for most of its length. Also record the position of the promenade seawall.
   - worli-sea-face-sea-link-south (waterfront, point plus line): match roads named like "Sea Link" (bridge=true) inside the bbox; if the link leaves the bbox, anchor at the intersection with the bbox edge and record that. Also record a Worli Sea Face promenade line if one exists in roads/land data.
   - The 8 building landmarks keep their current linking; add them to the anchors file with kind building, snap layer buildings/places, and expect max_snap_distance_m 150. Haji Ali Dargah may match by an alias; keep that note.
2. New resolver in pipeline/src/sb_pipeline/landmarks/: reads the anchors file and ONLY local processed data (roads, land, places, buildings, water). No network access in the default path. An `--enable-overpass` flag may exist but is off and unused by `make`. Deterministic: same inputs give byte-identical output. Write the results into data/processed/landmarks.resolved.json keeping every key the file has today (so the current validator and any reader still work) and adding: kind, method, snap_distance_m, geometry_wgs84 and geometry_epsg32643_wkt (point/line/polygon), source_feature_ids (OSM/Overture ids), checks_passed (list) and checks_failed (list). If the existing validator rejects the added keys, extend the validator minimally and say so.
3. Verification wired into `make data-verify`: every anchor with importance >= 7 must resolve and pass all of its `expect` checks, otherwise the target fails with the anchor id, the failed check and the nearest candidates (id, name, distance). Lower-importance anchors only warn. Pytest on small committed fixtures (add a clipped fixture around Kemps Corner / Pedder Road, one around the Oval Maidan, and one around the racecourse if needed, total fixtures still <= 2 MB), all offline.
4. Report `docs/reports/landmarks.md` and `data/reports/landmarks/*.png`: per anchor, a matplotlib overlay 600 to 1000 m wide showing buildings, roads (bridges highlighted), land polygons, water, the seed point and the resolved geometry, plus a table (id, kind, method, snap distance, checks). I will review the PNGs, so make them legible (title, scale bar, north arrow).
5. Realism audit (read-only; do NOT change extraction logic in this milestone, only report): produce `docs/reports/realism.md` with, for 12 named spots (Gateway of India, Colaba Causeway, CSMT, Flora Fountain, Marine Drive curve near Chowpatty, Wankhede, Girgaon Chowpatty, Haji Ali, Mahalaxmi Racecourse, Worli Sea Face, Lower Parel mills, Kemps Corner), a 400 m radius table: building count, footprint coverage %, height percentiles, share of heuristic heights, archetype mix, lane-count mix, lamp count, tree count, and whether sidewalks exist along primary roads. Flag anomalies automatically: buildings above 120 m outside the Nariman Point, Worli and Lower Parel high-rise zones; 250 m tiles with zero buildings on land; primary roads with a single lane; road segments crossing water or building footprints; trees on roads; lamps inside buildings. List counts and the worst 20 offenders with coordinates. Produce overlay PNGs for the 12 spots (data/reports/realism/*.png).
6. Update docs/questions.md: close the landmark-kind question with the decision (sidecar anchors file, no contract change). Add questions for anything you could not resolve.

ACCEPTANCE (show command output)
- `make verify` exit 0; `make data-verify` exit 0 with all 14 anchors resolved or, for any importance < 7 anchor that cannot be resolved, a written reason in docs/reports/landmarks.md.
- Running `make data-buildings` twice produces identical landmarks.resolved.json (hash shown).
- No test or default make target performs a network call to Overpass.
- docs/reports/landmarks.md and docs/reports/realism.md exist with PNGs.

FINISH
Write docs/status/M1_5.md using the template in docs/SWARM_PROMPTS.md. Push the branch `m1-5-landmarks`; do not merge to main, I will review the PNGs first.
```

---

## M2 + M3 combined: the world, then driving (one swarm, two phases)

Run this only after M1.5 is reviewed and merged. Quota warning: M1 ended at about 14% remaining on `gemini-4-hydrogen-high`. Wait for the 5-hour refresh before launching, set workers to a cheaper model than the coordinator/verifier if the picker allows it, and let the coordinator stop at the phase boundary instead of burning through (the prompt tells it to).

```
/swarm
Milestones M2 + M3 in one run: Phase A = bake tiles, stream them, give the world its look. Phase B = drive a taxi through it.
Read AGENTS.md, docs/PLAN.md (sections 5.3 to 5.8, 6, 7, 8, 11), docs/status/M0.md, docs/status/M1.md, docs/questions.md, all ADRs in docs/decisions/, contracts/ (especially tile-conventions.md and tile-manifest.schema.json) and the list of layers in data/processed/ first. Contracts are FROZEN. If one blocks you, write to docs/questions.md and use the closest valid approach, recording any deviation in an ADR.

TEAM: 3 workers (`baker`, `streamer`, `look`) + 1 verifier (`verifier`) + coordinator + monitor. Separate git worktree and branch per agent (swarm/m2m3-<name>) as in M1. Stay inside your owned paths. Commit often. In Phase B the existing workers are re-briefed: `streamer` also takes the `physics` role and `look` also takes the `vehicle` role (they already hold the context), so no new agents are spawned.

ENVIRONMENT: Windows, 7.7 GB RAM, Intel Iris Plus iGPU (i7-1065G7). Prefer WASM/npm tools over native binaries (for example gltf-transform + meshoptimizer wasm instead of a gltfpack binary). For KTX2 use an npm/wasm encoder only if it works on Windows without native tools; otherwise emit WebP or PNG for macrocolor, list the actual file name in the manifest, make the loader accept both, and record an ADR. Use pathlib and cross-shell commands.

DECISIONS ALREADY MADE (from the M1 open questions; do not re-ask)
1. Terrain: clamp DEM values below 0 m to 0 m (sea level) when baking; keep Malabar Hill and other positive heights unchanged. The sea surface is a plane at y = 0 drawn over the clamped terrain.
2. Non-building landmarks (maidans, racecourse, sea-face, flyovers, Marine Drive) are resolved by M1.5 into data/processed/landmarks.resolved.json with kind and geometry (point/line/polygon). Use that geometry as anchors for props/meshes (for example flyover decks, racecourse oval, tetrapod seawall along the Marine Drive line) and camera bookmarks. Do not change the landmarks contract. Any anchor flagged unresolved is skipped with a warning in the bake report.
3. Heights: accept heuristic heights for now (96.5% heuristic). Add a debug view that colours buildings by height_source so we can judge it visually, and report obviously wrong areas by coordinates in the status file. No Earth Engine work now.
4. Vehicles for v1: kaali-peeli style taxi (player), plus scooter and bicycle later. Auto-rickshaws are not permitted in South Mumbai (Island City), so there is NO auto-rickshaw in v1; they return with the northern extension. BEST-style bus is added later (M6). Use clearly marked procedural placeholder vehicle meshes now, behind an interface that can load a GLB later.
5. Performance targets on THIS machine: the Low preset must hold p50 >= 45 fps and p95 frame time under 33 ms in the free-fly bench; Medium is "report the numbers". Use render_scale from the presets. Every number goes in the status file.

PHASE A: THE WORLD (M2)

PREREQUISITE (before baking, owned by `baker`): auto-generate redaction zones.
- cities/mumbai/redact.yaml is empty. Derive candidate zones from OSM inside the v1 bbox: landuse=military, military=*, and similar clearly defence-tagged areas. Do NOT auto-redact ordinary port/harbour areas; list those separately as "needs human review". Write the candidates into redact.yaml with notes "auto-generated, needs review" and action anonymous_block, and write a short review list to docs/reports/redaction-review.md (id, name, tags, area, approximate centre). Then re-run `make data-buildings` so matching buildings become anonymous blocks without names/signage. Do not invent polygons by hand.

WORKER `baker` (owns pipeline/src/sb_pipeline/tiler/**, pipeline/make/tiler.mk, pipeline/tests/tiler/**, cities/mumbai/redact.yaml, docs/reports/**)
1. Read data/processed/* (and the committed fixtures for CI) and write tiles to web/public/world/ (gitignored) plus web/public/world-fixture/ (committed, under 5 MB, built from pipeline/tests/fixtures), exactly as contracts/tile-conventions.md describes: 256 m tiles; per tile terrain mesh with skirts, merged building meshes grouped by material/archetype with the contract's vertex attributes, road meshes (ribbons, sidewalks, medians, crosswalks, bridge decks and piers, tunnel portals), water, instance buffers (trees.bin, lamps.bin, props.bin), collider GLB (collider_ground and collider_buildings nodes), roadgraph.json chunk, macrocolor, and manifest.json.
2. LODs l0/l1/l2 with thresholds in the manifest, as in the conventions.
3. Compress with meshopt (wasm via gltf-transform/meshoptimizer). Size report per layer and LOD in docs/reports/tile-sizes.md (totals, start-view ring, largest tiles).
4. Snap roads to terrain with ADR-0005's strategy (smooth profile; bridges keep deck height from layer hints; flatten terrain under roads). Report max residual error.
5. Instance data: trees from trees.parquet (species class mapped to model ids), lamps from lamps.parquet, props.bin may start empty.
6. Deterministic outputs (stable content hashes). `make bake-smoke` (smoke bbox) and `make bake` (full slice).
7. Tests: tile addressing, mesh validity (no NaN, indices in range), manifest vs files, collider presence, size budget (start-view ring <= 25 MB), left-hand traffic metadata preserved in roadgraph chunks.

WORKER `streamer` (owns web/src/world/**, web/src/core/** except geo.ts, web/tests/world/**; in Phase B also web/src/physics/**, web/tests/physics/**)
1. TileManager: manifest load, visible set from camera ring and direction, priority queue, concurrency limits, abortable fetches, decode off the main thread (prefer a minimal custom GLB/meshopt reader producing transferable typed arrays over full GLTFLoader scenes), per-frame main-thread GPU upload budget (about 2 ms), LOD hysteresis, tile-level frustum culling, LRU eviction under a GPU memory budget with strict disposal.
2. Cache Storage persistence keyed by manifest hash; offline reload works for seen tiles.
3. Floating origin support (unit-tested against core/geo.ts).
4. Debug overlay additions: tiles loaded/loading/evicted, queue length, decode ms, upload ms, triangles, draw calls, GPU MB, p50/p95/p99.
5. Tests: LRU, priority ordering, abort, leak test (200 load/evict cycles; renderer.info geometries/textures return to baseline), cache versioning.
6. Emit tile lifecycle events (tileLoaded(tx,tz,colliderData), tileEvicted(tx,tz)) that Phase B physics subscribes to.

WORKER `look` (owns web/src/render/**, web/src/weather/**, web/tests/render/**; in Phase B also web/src/vehicles/**, web/tests/vehicles/**)
1. Renderer pipeline on the existing WebGLRenderer: sRGB, tone mapping, shadows (cascaded or a cheaper approximation chosen by preset), presets Low/Medium/High/Ultra as pure config read from cities/mumbai.yaml quality_presets. Stay on WebGLRenderer + ShaderMaterial/onBeforeCompile; do not switch to WebGPU/TSL.
2. Procedural sky with one time-of-day uniform (sun, moon, stars, ambient, haze/fog). The west-facing Marine Drive sunset must look good.
3. Materials reading the contract's vertex attributes: buildings (archetype palette, procedural windows, emissive windows at night, roof variants tarp/corrugated/flat, wetness uniform), roads (asphalt/concrete, lane markings, wetness), terrain (macrocolor + detail noise), sea (animated normals or Gerstner, shoreline foam, depth tint), trees/lamps instancing with simple placeholder meshes (low-poly palm/broadleaf, lamp post).
4. Weather scaffolding: wetness, fog density, rain particle placeholder.
5. Debug UI: time-of-day scrubber, preset switch, camera bookmarks (?bm=gateway|marine-drive|worli|csmt), a "colour by height_source" and "colour by archetype" toggle.
6. Tests: preset validation, uniform wiring, shader compile test in headless Chromium (no WebGL errors).

VERIFIER `verifier` (owns web/tests/e2e/**, scripts/verify/**, docs/reports/m2-screens/**, docs/reports/m3-**; reviews diffs; writes no feature code)
1. Playwright (playwright-core + system Chrome as in M0) smoke test on the fixture world: waits for N tiles, no console errors except an allow-list, screenshot at each bookmark.
2. Diff review for per-frame allocations, missing dispose(), per-building draw calls, right-hand-traffic assumptions, missing SOURCES/ASSETS entries, contract violations.
3. Run leak test and `make bench`; post exact numbers; check bundle budget; check first controllable frame does not wait on the full manifest.

PHASE A ACCEPTANCE (coordinator verifies, with command output)
- `make verify` exit 0; `make bake` completes on the full slice; start-view ring <= 25 MB; first tile visible within 3 s on localhost.
- Free-fly Colaba to Worli: Low preset p50 >= 45 fps, p95 < 33 ms on the author's machine; no unbounded GPU memory growth over a 5-minute scripted flight; leak test passes.
- docs/reports/redaction-review.md exists; docs/reports/tile-sizes.md exists; screenshots exist for every bookmark.
- Write docs/status/M2.md using the template (include visual issues with coordinates, e.g. sea holes, floating roads, wrong heights, and the machine specs). Tag the commit `m2-complete`.

PHASE GATE (coordinator, mandatory): after tagging m2-complete, check remaining quota. If less than 30% remains, STOP, push, and print "PHASE A DONE, resume Phase B after quota refresh" as the final message. Do not start Phase B on low quota. If 30% or more remains, continue.

PHASE B: DRIVING (M3), re-briefed workers

`physics` (= `streamer`)
1. Rapier (already lazy-loaded) world with a fixed 60 Hz step (accumulator) and render interpolation. Subscribe to the tile lifecycle events: create/destroy static colliders from the tile collider data for tiles within a physics radius (default 2 tiles) of the player; ground via heightfield or trimesh, buildings via simplified trimesh/convex. Cap collider count and measure step time.
2. CCD or substepping so a car at 80 km/h cannot tunnel through building walls. Provide `physics.raycastGround(x,z)` for spawns.
3. Tests: ground contact on 20 random tiles; scripted impacts into building walls 200 times without tunnelling; collider create/destroy leak test.

`vehicle` (= `look`)
1. Raycast vehicle via Rapier's raycast vehicle controller with tuning profiles in a config file: `taxi` (4 wheels) first; `scooter`/`bicycle` as stubs only. Left-hand traffic: driver seat on the RIGHT side, hood-camera positioned accordingly. Placeholder procedural taxi mesh (black body, yellow roof) behind a `VehicleModel` interface that can load a GLB later; log in assets/ASSETS.md that these are procedural.
2. Controls: W/S or arrows throttle/brake-reverse, A/D steer, Space handbrake, E horn (synth placeholder is fine, real audio comes in M4), H headlights (night auto-on option), B flip a rolled vehicle upright, V cycles camera (chase, hood, bumper), hold C to look behind, F enter/exit.
3. On-foot mode: simple capsule character (placeholder mesh) with walk/run and mouse look, spawn near the Gateway of India next to a parked taxi; F near a vehicle enters it, F in a vehicle exits to its left/kerb side.
4. Parked and idle taxis at a few spawn points along roads (from the roadgraph), orientation along the left-hand lane.
5. Minimal HUD: speed. Respect the existing debug overlay.
6. Autodrive for tests: `?autodrive=<route>` follows a waypoint list (pure pursuit) so the verifier can drive without a human; route files under web/tests/fixtures/routes/ (Gateway of India to Marine Drive to Worli, built from the roadgraph).

`verifier` in Phase B: 10-minute autodrive soak test on the real baked world (no tunnelling, no flying off, no stuck over 30 s, tile streaming keeps up, memory stable), bench with a vehicle, screenshot gallery (chase/hood/bumper at Gateway and Marine Drive), review of Phase B diffs.

PHASE B ACCEPTANCE
- `make verify` exit 0; soak test passes; Low preset p50 >= 40 fps while driving (report Medium); vehicle feels controllable (handbrake slide, flip works, enter/exit works) confirmed by screenshots plus a written self-review in the status file.
- Write docs/status/M3.md (template). Tag `m3-complete`. Questions to docs/questions.md. Do not decide product or legal questions.
```

---

## M4 + M5 + M6-lite combined: fix pass, radio, map/HUD/weather, traffic and pedestrians, deploy kit = PLAYABLE ALPHA (one swarm, three phases)

Run only after M3 is reviewed (it is). Roadmap this prompt closes: after it, the game is a shareable, playable alpha. The remaining milestones (M7 art pass, M8 performance/delivery, M9 polish/content, M10 launch) turn it into the polished, realistic game.

Quota: each phase ends with a mandatory gate. Launch only after a 5-hour quota refresh, and resume the same prompt after each refresh (tell the coordinator which tag is already set).

```
/swarm
Milestones M4 + M5 + M6-lite in one run, three phases. Phase A = visual fix pass + radio and audio. Phase B = map, HUD, time of day, weather, settings, title/loading/pause flow. Phase C = traffic, pedestrians, deploy kit. Result: a playable alpha.
Read AGENTS.md, docs/PLAN.md (sections 3, 4.6, 8, 9, 10, 11), docs/status/M2.md, docs/status/M3.md, docs/status/M1_5.md, docs/questions.md, docs/reports/realism.md, docs/reports/m2-screens/ and docs/reports/m3-screens/ (LOOK at the PNGs), all ADRs, contracts/ (frozen), and the "M4: Radio and audio" block further down in docs/SWARM_PROMPTS.md (that is the radio worker's detailed spec) first. If a contract blocks you write to docs/questions.md and record the deviation in an ADR.

TEAM: 2 workers per phase + `verifier` + coordinator + monitor. Workers are re-briefed at each phase (they keep their context, no new agents): `fixer` -> `map` -> `traffic`; `radio` -> `ui` -> `peds-deploy`. Separate git worktree and branch per agent (swarm/m456-<name>), as before.
SHARED FILES: only the coordinator edits web/src/main.ts, web/package.json, pnpm-lock.yaml, Makefile, pipeline/pyproject.toml and uv.lock. Each worker exposes an `init(ctx)` entry point plus a short README of its public API in its own folder; the coordinator wires them into main.ts. Workers ask for dependencies on the board.
ENVIRONMENT: Windows, 7.7 GB RAM, Intel Iris Plus iGPU. cross-shell commands, pathlib, WASM/npm tools over native binaries. Low preset must hold p50 >= 45 fps (>= 40 while driving with traffic), p95 < 33 ms.
CONTENT RULES: no "GTA" anywhere. No violence: pedestrians and traffic never get run over, hurt or ragdolled; on contact they brake, sidestep or stop. No political or religious jokes; fictional brands only on hoardings. Neutral typographic radio discs (use_logos=false).

PHASE A: FIX PASS + RADIO (tag `m4-complete`, status docs/status/M4.md)

Worker `fixer` (owns pipeline/src/sb_pipeline/tiler/**, pipeline/src/sb_pipeline/cleanup/** (new), pipeline/tests/tiler/**, pipeline/tests/cleanup/**, pipeline/make/tiler.mk, web/src/render/**, web/tests/render/**, docs/reports/**)
The M2/M3 screenshots show the real problems. Fix them at BAKE time (do not re-run the M1 extractors, do not edit contracts):
1. Coastline z-fighting: terrain inside water.parquet sea polygons must be depressed below the y = 0 sea plane (ramp from 0 at the shoreline to about -1.5 m over 20 m, never above 0.0 on land). Hide or drop submerged terrain faces that are fully under water. Verify at Gateway (~18.922 N, 72.835 E) and Marine Drive (~18.944 N, 72.821 E).
2. Road ribbon / terrain wedges (visible as sand-coloured shards across the road in gateway-chase.png and marine-drive-chase.png): flatten the terrain under each road corridor (road width + about 1.5 m each side) to the road profile minus 0.10 m, blend into surrounding terrain over about 4 m, add a small constant offset (+0.04 m) and polygonOffset to road, marking and sidewalk materials, and make sure sidewalks sit above the carriageway by a consistent kerb height. Measure and report max residual between road surface and terrain under the corridor.
3. Data clean-up at bake time via a new `cleanup` package (deterministic, logged counts per rule in docs/reports/cleanup.md): drop buildings whose footprint overlaps a road carriageway polygon by more than 40% of footprint area (never drop landmark-linked buildings; clip instead), clip the rest at the kerb; drop trees inside road corridors (+1 m); drop lamps inside building footprints; cap building heights above 120 m outside the Nariman Point, Worli and Lower Parel high-rise zones to a zone-appropriate heuristic and cap everything at 320 m, logging every capped id with coordinates (the known 500 m outlier near 18.959176 N, 72.838271 E must go). Re-bake the fixture and the full world.
4. Taxi wheel/kerb clipping at the Gateway parked taxi: lower the spawn offset or move the spawn to the roadgraph lane centre, whichever the data supports.
5. Build a before/after screenshot set for the same 6 views as m2-screens and m3-screens (docs/reports/m4-screens/) and review them yourself against these criteria: no sand wedges across roads, no coast flicker, no floating or buried roads, buildings no longer inside carriageways.

Worker `radio` (owns web/src/radio/**, web/src/audio/**, web/src/ui/radio/**, web/tests/radio/**, web/tests/audio/**, scripts/stations/**, web/public/stations.json, docs/reports/stations.md, docs/decisions/ADR-0007-*.md, assets/ASSETS.md (append))
Implement every requirement in the "M4: Radio and audio" block of docs/SWARM_PROMPTS.md (wheel on hold Q, N next, TAB volume, stations.json with kill-switch and cors flags, stream manager with HLS/AAC/MP3 and reconnect, validator CLI, WebAudio engine, `?radio-demo`, tests). Work on your swarm branch, not a separate `m4-radio-audio` branch. Additionally:
- Integrate with driving through a tiny interface: add a minimal hook in web/src/vehicles/vehicleController.ts that calls audio.setEngine(rpm, load), audio.horn() (replacing the placeholder synth horn), audio.setInterior(true) when the camera is hood or chase-inside (hood), and tire-skid/handbrake noise. List the edit in the status file.
- Ambient bed: sea near the waterfront, distant traffic everywhere, with a mix function the weather system can drive (rain loop synthesized from filtered noise, thunder one-shot synthesized).
- If fewer than 6 Mumbai FM streams validate over HTTPS, add Creative-Commons/independent stations to reach at least 8 total playable stations, and say exactly which could not be validated.

Verifier: Phase A checks = `make verify`; e2e on fixture and full world; screenshot diff of the 6 views before/after (post the PNG paths); radio demo Playwright test; bundle budget (main JS gzip under 600 KB; hls.js and Rapier stay lazy); `node scripts/verify/soak-m3.mjs --mode=bench --world=world --preset=low --duration=30 --assert-perf`.

PHASE A ACCEPTANCE: all of the above with command output; docs/reports/cleanup.md with counts; stations report; docs/status/M4.md; tag `m4-complete`.
PHASE GATE A (coordinator, mandatory): if less than 30% quota remains, STOP after tagging, push, print "PHASE A DONE, resume Phase B after quota refresh".

PHASE B: MAP, HUD, TIME, WEATHER, SETTINGS, GAME FLOW (tag `m5-complete`, status docs/status/M5.md)

Worker `map` (= `fixer`) (owns pipeline/src/sb_pipeline/tiler/map_export.py, web/src/map/**, web/tests/map/**, web/public/map/**)
1. Bake-time export of a compact vector map from the existing layers: roads by class with names (name, name:hi, name:mr when present), water, parks/maidans, railways, building blocks simplified for the full map, place labels (areas.yaml neighbourhoods first, then Overture places ranked by importance, landmarks always), as tiles or one file under 3 MB gzip for the v1 slice.
2. Canvas 2D renderer: rotating minimap (heading up, fixed north marker, current road or neighbourhood name, player arrow, waypoint marker, route polyline, nearby traffic dots later), full-screen map (key M) with pan, zoom, landmarks, neighbourhood labels, a coordinate readout.
3. Waypoint and routing: click on the full map to set a waypoint (Del or right click clears); route on the left-hand roadgraph with turn restrictions (A* or Dijkstra over the existing roadgraph chunks, loaded lazily); route drawn on the minimap, a distance and ETA readout, a next-turn arrow in the HUD, automatic re-route when off route. "Travel" button teleports the player (vehicle included) to the waypoint if reachable, snapped to a left lane; also a "teleport to landmark" list. Reuse the AutodriveController code path where sensible (a "taxi, take me there" auto-drive toggle is welcome but optional).
4. Tests: routing correctness on the fixture (left-hand lanes, no illegal turns), snap-to-road, minimap projection maths, map file size budget.

Worker `ui` (= `radio`) (owns web/src/ui/** except web/src/ui/radio/**, web/src/settings/**, web/src/game/** (new), web/src/weather/**, web/tests/ui/**, web/tests/weather/**, web/tests/settings/**, web/tests/game/**)
1. Game flow in plain TypeScript + DOM/CSS: loading screen with real tile progress and a tip line; title screen (Play, Settings, Credits); pause menu (Esc: resume, settings, respawn, teleport, quit to title); first-run controls card; spawn flow: player starts in the taxi at the Gateway of India; R respawns on the nearest road; handle losing pointer lock gracefully.
2. HUD: speed, gear-less taxi, current street/neighbourhood, a world clock, waypoint distance/ETA, interaction prompts. Keep the existing debug overlay behind the backtick key; hidden by default in release builds (`?debug` shows it).
3. Time of day: the clock advances (default 1 real minute = 10 game minutes, configurable, pausable), controlled through the existing sky uniform; settings for start time. Headlights auto-on at night already exist; street lamps and emissive windows switch with the same uniform.
4. Weather: clear, overcast, drizzle, monsoon rain (heavy), mist, with lightning flashes (rate-capped, no strobing: at most 1 flash per 4 s, add a "reduce flashes" accessibility setting on by default). Rain particles (GPU points or instanced streaks, count scaled by preset), wetness uniform on roads and buildings, puddle sheen, reduced fog distance, wiper-free; drive the rain loop and thunder from the audio engine's ambient mix. A weather schedule option ("Mumbai monsoon mode": random transitions).
5. Settings with persistence (localStorage in try/catch): master/music/sfx/ambient volumes, quality preset with an "Auto" that benchmarks 3 s at load and picks Low/Medium, render scale, mouse sensitivity, invert, field of view, units km/h only for now, key remapping for all actions (conflict detection, reset to defaults), reduce flashes, reduce motion. A string table `web/src/game/strings.en.ts` for all UI text (Hindi/Marathi/Hinglish come in M9).
6. Credits and attribution page generated at build time from data/SOURCES.yaml plus a static OpenStreetMap, Overture, Copernicus, Sentinel-2, Meta/WRI attribution block (licences as recorded in SOURCES.yaml). Reachable from the title screen and pause menu. This is a legal requirement for public hosting.
7. Tests: settings persistence and migration, key remap conflicts, clock maths, weather state machine, flash rate cap, a Playwright playthrough up to the title screen and Play.

Verifier: Phase B checks = Playwright full flow (title -> Play -> drive 10 s -> open map -> set waypoint -> route visible -> pause -> change a setting -> reload -> setting persisted -> rain on -> thunder cap respected), plus the performance gates.
PHASE B ACCEPTANCE: docs/status/M5.md, `make verify` exit 0, Low preset p50 >= 45 fps free-fly and >= 40 driving in monsoon rain, screenshots of title, loading, map, minimap with route, rain at Marine Drive at sunset (docs/reports/m5-screens/). Tag `m5-complete`.
PHASE GATE B (mandatory): if less than 30% quota remains, STOP, push, print "PHASE B DONE, resume Phase C after quota refresh".

PHASE C: LIFE (traffic, pedestrians) + DEPLOY KIT (tag `m6-complete`, status docs/status/M6.md)

Worker `traffic` (= `map`, it already knows the roadgraph) (owns web/src/traffic/**, web/tests/traffic/**)
1. Ambient traffic on the left-hand lane roadgraph, spawned in a ring around the player (about 120 to 350 m, behind and ahead, outside the camera frustum when possible) and despawned beyond it. Car-following (IDM style), lane following with lookahead, speed per edge, stop at signals and stop lines, yield at junctions without signals by simple priority rules, lane changes optional. Budgets: Low 40 vehicles, Medium 80, High 140.
2. Vehicle types (procedural placeholder meshes behind the existing VehicleModel interface, instanced where possible): kaali-peeli taxis (majority), private cars (a few simple body variants with colour variation), BEST-style red buses (a few), scooters/motorbikes (a few). No auto-rickshaws in South Mumbai.
3. Physics interplay: only vehicles within the physics radius get kinematic Rapier bodies so the player can bump into them; beyond that they are pure kinematic along the lane. Contact makes AI vehicles brake and honk (audio horn, rate-limited). A player-vs-traffic bump must not launch either vehicle.
4. Signals: use the roadgraph signals (541 in M1); simple two- or three-phase cycles with visible signal heads (instanced), and make the AI respect them. The player is not forced to stop.
5. Tests: no vehicle ever drives on the wrong side (assert lane_index and direction), spacing never below a minimum gap in a 5-minute headless simulation, despawn/spawn leak test, budget test.

Worker `peds-deploy` (= `ui`) (owns web/src/pedestrians/**, web/tests/pedestrians/**, scripts/deploy/**, docs/DEPLOY.md, web/public/_headers, web/vite.config.ts only for the deploy-related bits)
1. Pedestrians: instanced low-poly figures (3 to 4 variations, colour variation, simple walk cycle via vertex animation or a two-pose swing) walking along sidewalks, density by neighbourhood (high around CSMT, Fort and Colaba Causeway, lower on Marine Drive evenings, a few on the promenade at sunset), crossing at marked crossings when the signal allows or the road is clear, stopping or sidestepping when a vehicle approaches (no collisions with injury; they never block the player permanently). Budgets: Low 60, Medium 120, High 200.
2. Sidewalk and crossing data: derive walkable polylines from the baked road data (sidewalk offset lines and crossing nodes); no new extractor if the roadgraph has crossings (175 in M1).
3. Deploy kit (do NOT deploy; produce everything and test it locally): world base URL via `?world=<url>` and `VITE_WORLD_BASE_URL`; content-hashed tile paths and immutable cache headers (web/public/_headers for the shell); script scripts/deploy/upload-world.mjs for an S3-compatible bucket (Cloudflare R2 documented) with dry-run, resume and checksum verification, plus the CORS rules JSON the bucket needs; docs/DEPLOY.md with exact step-by-step commands for the user (R2 bucket, custom domain, Pages/Vercel for the shell, environment variables, how to rollback, how to flip the radio kill-switch). Test the full flow locally by serving the baked world from a second origin with CORS (`scripts/deploy/serve-world-cors.mjs`) and loading the game from `vite preview` against it. Report first-visit download size for the start view and the cached-load time.
4. Add a "Share/Report an issue" footer link on the credits page (placeholder URL read from config).
5. Tests: pedestrians never inside buildings, density budgets, upload script dry-run, base URL switching.

Verifier: Phase C checks = a 5-minute headless playthrough on the full world with traffic and pedestrians in clear weather and in monsoon rain (no console errors, p50 >= 40 fps at Low, geometries/textures stable, no wrong-way traffic, no pedestrian inside a building, 0 tunnelling); a final end-to-end script `scripts/verify/playthrough.mjs` for the whole alpha flow; bundle budget; load-from-second-origin test; screenshot gallery (docs/reports/m6-screens/) including traffic at Marine Drive, pedestrians at Gateway, rain, night.
PHASE C ACCEPTANCE: `make verify` exit 0; `node scripts/verify/playthrough.mjs` exit 0; docs/status/M6.md with all numbers and a candid list of visual weaknesses for the M7 art pass; tag `m6-complete`; docs/ALPHA.md with a 10-line "how to run and what to expect" for testers.

All questions on product, legal or contract matters go to docs/questions.md; do not decide them.
```

---

## M4 reference spec: Radio and audio (used by the radio worker above; can also run alone as a single agent)

This touches only radio/audio files, so it can run in a second chat at the same time as the swarm without conflicts, or afterwards. As a standalone run it is a normal single-agent run (no `/swarm`), which costs far less quota. If you run it inside the combined swarm above, do not also run it standalone.

```
You are working on "Bambaiya Drive". Read AGENTS.md, docs/PLAN.md sections 3.2, 9 and 10, docs/status/M0.md and docs/questions.md first. This is milestone M4: radio wheel, stream manager, stations validator and audio engine. Work on your own branch `m4-radio-audio` and ONLY touch: web/src/radio/**, web/src/audio/**, web/src/ui/radio/**, web/tests/radio/**, web/tests/audio/**, scripts/stations/**, web/public/stations.json, docs/decisions/ADR-0006-*.md, docs/reports/stations.md, assets/ASSETS.md (append only). If you need a change elsewhere (main.ts wiring, package.json), keep it minimal and list it in the status file. The world/physics/render code is being changed by another agent on another branch: do not edit it.

REQUIREMENTS
1. Radio wheel UI (plain TypeScript + DOM/CSS, no UI framework): hold Q to show a radial wheel over a blurred backdrop with station discs around a circle, the selected station name, frequency and tagline in the centre, a "TAB VOLUME <LEVEL>" hint, and a power button; mouse angle selects, release Q confirms; N = next station; TAB cycles volume (Off, Low, Medium, High). Keyboard and pointer accessible. Original visual design; do not imitate the Lisbon game's look pixel for pixel.
2. Station discs: neutral typographic wordmark discs only (text on a flat colour), controlled by a config flag `use_logos` that defaults to false. Do not download or embed any station logos.
3. `web/public/stations.json` (schema: contracts/stations.schema.json, do not edit the contract): Mumbai FM stations from PLAN section 9 (Radio City 91.1, Radio Nasha 91.9, BIG FM 92.7, Red FM 93.5, Radio One 94.3, Radio Mirchi 98.3, AIR FM Gold 100.1, AIR Vividh Bharati 102.8, Fever 104) plus a few independent or Creative-Commons stations as a buffer. Find stream URLs from each network's own public listening pages or the community directory radio-browser.info; record the source of every URL. Fetched at runtime with a short cache and a kill-switch field per station.
4. Stream manager: plays HLS (hls.js, lazy-loaded) or direct AAC/MP3 via an <audio> element; autoplay-policy safe (starts only after the first user gesture); reconnect with exponential backoff; buffering state; auto-skip to the next station after repeated failure; remembers the last station and volume (localStorage in try/catch). If a stream has cors: true route it through the WebAudio graph (so an "interior" low-pass can apply); if cors is false use plain element volume only, never WebAudio (cross-origin media without CORS plays silence in WebAudio).
5. Validator CLI `scripts/stations/validate.mjs` (Node, no native deps): for each stream test HTTPS, redirects, Content-Type, CORS headers (send an Origin header like https://bambaiya-drive.example), ICY metadata presence, HLS manifest sanity, time-to-first-bytes. Output docs/reports/stations.md (pass/fail table) and update `cors`, `https`, `codec`, `validated_on` fields in stations.json. Drop plain-HTTP streams from the default list (an HTTPS page cannot play them) and say so in the report. The validator only tests from this machine's network, so note that geoblocking from other countries is untested.
6. Audio engine (`web/src/audio/`): WebAudio graph with master, music (radio), sfx and ambient buses and volume settings; procedural engine sound driven by RPM and load (oscillators plus filtered noise, no assets needed), a synthesized two-tone horn, a simple ambient bed (sea and distant traffic from filtered noise). Expose a small interface (`setEngine(rpm, load)`, `horn(type)`, `setInterior(bool)`, `setAmbientMix(...)`) that the vehicle code will call later. No audio asset files yet; if you add any, they must be CC0 and logged in assets/ASSETS.md.
7. A demo page `?radio-demo` that shows the wheel and plays a station without the 3D world, so it can be tested alone.
8. Tests: vitest for the wheel angle maths, volume cycling, reconnect/backoff, station list parsing and kill-switch; Playwright (playwright-core with system Chrome as in M0) test of hold Q / mouse / release / N on the demo page using a local fake stream served by the test.

ACCEPTANCE
- `make verify` exit 0 on your branch. docs/reports/stations.md shows at least 6 validated HTTPS streams; if fewer pass, explain exactly why for each failure and propose a fallback list.
- Write docs/status/M4.md using the template in docs/SWARM_PROMPTS.md, include the legal reminder from PLAN 4.6 and list anything you could not verify. Push the branch (do not merge to main; I will review first).
```

---

## M5 to M11: briefs (M5 and M6 are now covered by the combined M4+M5+M6-lite prompt above; rows kept for reference. Exact prompts for M7 onward come after the alpha)

I will write each prompt after seeing the repo and the latest status file.

| M | Brief | Likely swarm roles | Acceptance command / evidence |
|---|---|---|---|
| M5 Map/HUD/time/weather | Vector map from baked data, minimap (north marker, heading, place name), waypoint + route + travel, time-of-day UI, rain/monsoon/lightning (capped), settings with persistence and key remap | map; HUD+settings; weather | e2e: set waypoint, travel; settings persist after reload |
| M6 Life | Traffic AI on left lanes with signals, pedestrians, BEST buses; local train on rails as a ride-along | traffic AI; pedestrians; transit | left-lane test; density slider; no frame regression over budget |
| M7 Art pass | Landmark meshes, real taxi model, facades and signage from Overture Places (Latin + Devanagari SDF), trees/lamps/props, Marine Drive lighting, hoarding prop kit | landmarks; signage+facades; vegetation+props | hero-shot screenshots approved by you; draw-call budget held |
| M8 Performance/delivery | Compression pass, service worker, first-visit vs cached budgets, quality auto-detect, CDN upload scripts, size budgets in CI | compression+cache; deploy+CDN; perf | bench table before/after; first-visit and cached-load numbers |
| M9 Polish/content | Hinglish/Marathi/English strings and satire (reviewed), a11y options, photo mode, credits page from SOURCES.yaml, legal page, cultural review pass | content+i18n; a11y+photo; credits/legal | credits page lists every dataset; reviewer sign-off notes |
| M10 Launch | README with architecture diagram, demo video script/shots, posts, monitoring, kill-switch drill | you + me | launch checklist |
| M11 Stretch | Mobile-lite pack (touch controls, lower LOD, under about 60 MB), Sea Link + Bandra extension with auto-rickshaws, ferry | pipeline+lite pack; touch UI; extension | lite pack budget met on a mid-range phone |

---

## Quick checklist before pressing enter on any `/swarm`

- [ ] `git status` clean and pushed; last milestone's status file exists
- [ ] Quota checked (`/usage` in the CLI) and a smoke target exists
- [ ] The prompt names owned paths for every worker and a command that proves each task done
- [ ] Contracts are frozen and committed; fixtures exist for any worker that would otherwise wait
- [ ] You told the swarm to use separate working copies/branches
- [ ] You know how you will resume if a worker stalls on quota (handoff note in its branch)