# Bambaiya Drive: a drivable Mumbai in the browser

Plan v0.3, 2026-12-08. Put this file at `docs/PLAN.md` in the repo. Every agent reads it first.

**Name:** "Bambaiya Drive". *Bambaiya* is Mumbai slang for a Mumbaikar, so the title says "drive like a local" and carries city pride. Short, easy to type, works as a hashtag. Before launch: check .com/.in domains, GitHub and social handles, and IP India / web trademark searches. The name must NOT contain "GTA" (see section 4).

**Brand voice:** affectionate satire in Hinglish. Tagline candidates: "Drive Mumbai like you were born here." / "Meter kharab hai. Chalo." Loading-screen tips should be Mumbai in-jokes about traffic, monsoon, taxis and local trains, never about politics, religion, caste or communities. Original logo and HUD; no Rockstar-style lettering.

---

## 0. TL;DR

- **Feasible: yes.** The reference game (gtalisbon / "Sete Colinas") is NOT built on Google 3D Tiles. Its footer credits OpenStreetMap, Overture Maps (buildings and places), municipal open data (terrain, trees, street lamps), a national orthophoto and CC0 sounds. It is a procedural city generated from open data. That recipe works in India, with weaker data in some layers (section 6).
- **City: Mumbai**, starting with a ~14 km x 6 km slice of the Island City (Colaba to Worli). Delhi and Kolkata are the runners-up (section 2). The pipeline is config-driven (`cities/<city>.yaml`), so another city is a config change plus new landmark work, not a rewrite.
- **Stack:** Vite + TypeScript + three.js (WebGL2), Rapier (WASM) for physics, a Python data pipeline (DuckDB, GeoPandas, rasterio, shapely, osmium) that bakes tiles offline, static hosting on a zero-egress CDN.
- **Method:** contracts first (one agent), then `/swarm` per milestone with strict file ownership and machine-checkable acceptance commands.
- **Biggest risks:** data quality in informal areas, performance, swarm quota, radio-stream legality/CORS, IP (name, logos, State Emblem), bandwidth cost if it goes viral.

---

## 1. What the reference actually is (evidence, retrieved 2026-12-07)

From the live page of gtalisbon.vercel.app and the creator's post:

| Observed | Detail |
|---|---|
| Platform | Desktop only, keyboard + mouse. Warns on touch devices. |
| First load | About 300 MB on first visit, then served from browser cache. |
| Radio | Hold **Q** = radial station wheel; **N** = next station. Stations are real live Portuguese stations. Wheel shows logo, name, frequency, slogan, and **TAB** cycles volume (screenshot: "TAB VOLUME MEDIUM"). |
| Vehicles | **F** enters/exits a car, tram or bicycle. **Space** handbrake. **B** flips a rolled car. **H** headlights, **E** horn. |
| Navigation | **M** opens map; click sets waypoint; **T** travels there. Minimap (bottom-left) with north marker and current place name. |
| Camera | **V** changes view; hold **C** to look behind. **Alt+Enter** full screen. |
| Time/weather | The page text says T also changes time of day and weather (ambiguous vs. travel). Treat as two features; give them separate keys. |
| Tone | Satirical on-page text (Lisbon, taxis, banks, trains). |
| Data credits | OSM (map), Overture + Microsoft (buildings, ODbL), Overture (places), Lisbon municipality (terrain, tree inventory, street lamps; trees and lamps CC0), national orthophoto (CC BY 4.0), freesound CC0 + ElevenLabs (sounds). |
| Engine | Not stated on the page. Assume three.js-class WebGL; we choose our own. |

**Implications for India**

1. No municipal terrain / tree / lamp datasets or open orthophoto exist for Mumbai in comparable form. Substitutes: Copernicus DEM (30 m), Meta/WRI canopy-height raster, Sentinel-2 macro colour, procedural lamps/trees. Result: less exact, but fine for a game.
2. Building footprints are good in Overture (it merges OSM, Esri Community Maps, Microsoft and Google Open Buildings) but **heights are sparse**, so we need a height strategy (section 6).
3. OSM in Mumbai misses many informal-settlement buildings; Overture fills most of it. Dense slum areas will be approximate. We design for that (an "informal" archetype that looks dense and corrugated, not an empty hole).
4. Left-hand traffic (Lisbon is right-hand). It touches road lanes, traffic AI, junction rules, camera, minimap arrows.
5. India is mobile-first. A desktop-only game will under-reach the home audience. We plan a "lite" pack later (M11).

We reproduce the **behaviour and feature set** only. We do not copy its code, assets, text, or station logos. See section 4.

---

## 2. City decision

| Criterion | Mumbai | Delhi (Lutyens + Old Delhi) | Kolkata | Bengaluru | Hyderabad |
|---|---|---|---|---|---|
| Instant recognition | Very high | Very high | High | Medium | Medium |
| Hero landmarks within ~15 km | Gateway, CSMT, Marine Drive, Taj, Haji Ali, Wankhede, Sea Link | India Gate, Kartavya Path, Red Fort, Connaught Place | Howrah Bridge, Victoria Memorial | Weak (Vidhana Soudha, Cubbon Park) | Charminar, Hussain Sagar |
| "Lisbon tram" equivalent (enterable iconic vehicle) | Kaali-peeli taxi, BEST double-decker, local train | Auto, DTC bus, metro | Tram (unique), yellow taxi | Auto, BMTC | Auto, MMTS |
| Scenic driving road | Marine Drive, Sea Link, coastal | Kartavya Path avenues | Hooghly riverside | Few | Necklace Road |
| Open-data quality | Medium (gaps in informal areas) | Medium | Medium | Medium-good | Medium |
| Terrain interest | Low (flat), but sea on three sides | Flat | Flat | Rolling | Rocky |
| Radio ecosystem | All major private + AIR stations | Same | Same | Same | Same |
| Restricted-zone burden | Naval areas in Colaba, port | Heavy: government precinct | Moderate | Low | Low |
| Viral potential | Highest | Highest | Medium | Medium | Medium |

**Pick: Mumbai.** Reasons: sea-edge driving at night is the hero shot (Marine Drive's lit curve), Bollywood/Hindi radio fits the radio-wheel feature perfectly, the vehicle set is iconic and cheap to model, and the city's identity is compact in the south. Delhi is the strongest alternate but carries a heavier restricted-zone and security-sensitivity burden around central government areas. Kolkata is the best "Lisbon-like" gameplay match (trams) but a smaller audience.

### v1 slice (configurable in `cities/mumbai.yaml`)

- Working bbox (refine in M1): lat 18.89 to 19.02, lon 72.80 to 72.86 (about 14 km x 6 km including sea, roughly 30-35 km2 of land).
- Covers: Colaba, Fort/CSMT, Churchgate/Marine Drive, Nariman Point, Malabar Hill, Girgaon, Haji Ali, Mahalaxmi, Lower Parel, Worli (south end of the Sea Link).
- Phase 2 (M11): extend north to Bandra via the Sea Link, add ferry/boat to Elephanta, then the rest of the Island City.
- Projection: UTM zone 43N (EPSG:32643), local origin at the bbox centre, metres.

---

## 3. Product definition

### 3.1 Principles

1. Playable in under 60 seconds on a mid laptop (progressive streaming; do not block on the full world).
2. Smoothness over fidelity: stable frame time, no hitches from tile streaming or GC.
3. Real geography, honestly approximate, visibly Mumbai (signage, vehicles, haze, monsoon).
4. Original IP only. Inspired by, not a copy of, the Lisbon game.

### 3.2 Feature parity matrix

| Feature (Lisbon) | Mumbai version | Milestone |
|---|---|---|
| Live radio wheel (Q), next (N), volume (TAB) | Mumbai FM stations (Mirchi, Radio City, Red FM, BIG FM, Fever, Radio One, AIR Vividh Bharati, AIR FM Gold, etc.) | M4 |
| Enter/exit vehicles (F) | Kaali-peeli taxi, scooter, bicycle, BEST double-decker, later local train (no auto-rickshaws in the Island City; they return with the northern extension) | M3, M6 |
| Handbrake, flip, headlights, horn | Same; horn culture is a feature (several horn tones, bus air horn) | M3 |
| Map (M), waypoint click, travel (T) | Same; route line on the full map | M5 |
| Minimap with north + place name | Same, left-hand arrow semantics | M5 |
| Camera (V), look back (C), fullscreen | Same | M3 |
| Time of day + weather | Day/dusk/night; **monsoon rain** as a hero feature (wet roads, puddles, lightning) | M5 |
| Satirical text | Hinglish/Marathi/English one-liners (traffic, monsoon, taxis refusing fares, "meter kharab hai") | M9 |
| Real tree/lamp inventories | Canopy-derived trees; procedural lamps; iconic Marine Drive lights | M7 |
| Real place labels | Overture Places on shopfront signs (Latin + Devanagari) | M7 |
| Cached after first load | Service worker + Cache Storage with versioned tile cache | M8 |
| Data attribution footer | Auto-generated credits page from `data/SOURCES.yaml` | M9 |

### 3.3 Non-goals for v1

Multiplayer, missions/story, combat or crime gameplay, building interiors, mobile, full-city coverage, real traffic data, user accounts. Keep it a free-roam driving toy with great atmosphere.

---

## 4. Legal, licensing and ethics checklist (not legal advice)

1. **Name and branding.** Do not use "GTA" or Rockstar-like logos, fonts, HUD styling or assets. A viral Taipei game with "GTA" in its name drew press attention precisely for that risk. Use an original name and an original HUD look.
2. **Reference game.** Study behaviour; do not copy code, models, textures, text or logos. Credit it as inspiration. Consider messaging its creator (Goncalo Canhoto) before launch.
3. **Data licences.**
   - OSM: ODbL. Attribution on the page. Share-alike applies to derived *databases*; keep the processed vector layers reproducible from the pipeline, and consider publishing them.
   - Overture buildings: ODbL (includes OSM-derived data). Overture places: CDLA-Permissive-2.0. Overture integrates Google Open Buildings and Microsoft footprints; keep their attributions.
   - Copernicus DEM (free, attribution), Sentinel-2 (free, attribution), Meta/WRI canopy height (verify licence, believed CC BY 4.0), Google Open Buildings 2.5D Temporal heights (verify licence).
   - Record every dataset, version, licence and attribution string in `data/SOURCES.yaml`. The credits page is generated from it.
4. **India geospatial rules.** DST guidelines (Feb 2021) liberalised mapping for Indian entities; export/hosting of data coarser than the thresholds (1 m horizontal, 3 m vertical) is unrestricted, and our data is far coarser. Attributes on the "negative list" (sensitive defence installations etc.) must not be shown. Precaution: keep `cities/mumbai/redact.yaml` polygons for naval/defence/port-restricted sites; render them as anonymous generic blocks with no labels. No international or disputed borders anywhere in v1 UI.
5. **State Emblem and flag.** Do not use the State Emblem of India on any prop (police cars, courts, government buildings have it on façades; omit). Treat the national flag respectfully or omit it.
6. **Radio streams.** Third-party broadcasts. Use stations' own public stream URLs, never record or re-broadcast, provide a remote kill-switch (`stations.json` fetched at runtime), show "stations belong to their owners", and ask each network for permission to show logos. Fallback: neutral wordmarks and independent/CC stations. Some streams may geoblock outside India. See section 9.
7. **Satire and culture.** No politics, religion, caste or community jokes. Religious sites (Haji Ali, Siddhivinayak, etc.) are modelled respectfully, non-comedic. No real people. Fictional brands on hoardings. Get two Mumbaikar reviewers before launch (M9).
8. **AI-generated assets and audio.** Check each generator's terms; log provenance in `assets/ASSETS.md` (source, licence, date, prompt). ElevenLabs free-tier terms in particular need checking for attribution/commercial use.
9. **Privacy.** No accounts, no cookies, minimal anonymous telemetry (off by default or aggregate only).

---

## 5. Architecture

### 5.1 Stack

| Layer | Choice | Why |
|---|---|---|
| Runtime | Vite + TypeScript (strict) + three.js (pin an exact version) | Familiar, fast iteration |
| Physics | Rapier (`@dimforge/rapier3d-compat`), raycast vehicle controller | Deterministic, WASM-fast |
| Rendering | WebGL2 baseline; WebGPU as opt-in later | Broad support |
| Data pipeline | Python 3.11+ with uv: DuckDB, GeoPandas, shapely, pyproj, rasterio, osmium, trimesh/numpy, pytest, ruff | Offline baking |
| Geometry packing | glTF + meshopt (gltfpack or gltf-transform) + KTX2 textures | Small, loadable by three |
| Hosting | App shell on Vercel or Cloudflare Pages; **tiles/audio on Cloudflare R2 or equivalent zero-egress storage** | First visit is about 100-150 MB; bandwidth would kill a free tier if it goes viral |
| CI | GitHub Actions: lint, typecheck, unit tests, pipeline tests, build, bundle-size budget | Swarm verifiers can run the same commands |

### 5.2 Repo layout

```
bambaiya-drive/
  AGENTS.md                  agent rules (read first)
  README.md
  Makefile                   verify, dev, build, data-smoke, data, data-verify
  cities/
    mumbai.yaml              bbox, CRS, origin, traffic_side: left, tile params
    mumbai/landmarks.yaml    id, name, lat/lon or OSM query, model path, importance
    mumbai/redact.yaml       polygons rendered as anonymous blocks
    mumbai/areas.yaml        neighbourhood polygons -> archetype priors
  contracts/                 JSON Schemas + examples (the shared truth)
  pipeline/                  Python (src/sb_pipeline/..., tests/, fixtures)
  web/                       Vite app (src/core, world, render, vehicles, physics, audio, radio, ui, traffic, weather, debug)
  assets/                    source models/textures/audio + ASSETS.md provenance
  data/                      raw/ processed/ (gitignored) + SOURCES.yaml (tracked) + reports/
  docs/                      PLAN.md, status/Mx.md, decisions/ADR-xxxx.md, questions.md, CREDITS.md
  .github/workflows/ci.yml
```

### 5.3 Coordinate system and conventions

- Pipeline works in EPSG:32643 metres. Runtime uses a local Cartesian frame: origin at the city origin, **x = east, y = up, z = south** (so north is -z).
- Tiles: 256 m x 256 m, addressed `(tx, tz)` from origin. Manifest lists bounds, files, LODs, byte sizes, hashes.
- Floating-origin shift every ~2 km of travel to avoid precision issues (or keep world within +/-10 km; the v1 slice is small enough, but write the code to allow shifting).
- Left-hand traffic: `traffic_side: left` is a first-class config value read by roadgraph, AI, spawn, minimap and tests.

### 5.4 Contracts (frozen in M0, changed only via ADR)

`contracts/*.schema.json` plus examples, with generated or mirrored TypeScript types and pydantic models, validated in tests:

- `city.schema.json` (cities/*.yaml)
- `buildings.schema.json` (GeoParquet columns): `id, height_m, height_source{overture|osm|google25d|heuristic}, levels, min_height_m, class, subtype, archetype{art_deco, victorian_gothic, chawl, midrise_concrete, highrise_glass, informal, industrial, heritage_landmark, religious, generic}, roof{flat, gabled, hipped, tarp, corrugated, dome}, is_landmark_id, name, footprint_area_m2, seed (uint32 from id hash)`
- `roads.schema.json`: `osm_id, highway, name, name_hi, name_mr, lanes, oneway, maxspeed_kph, surface, lit, bridge, tunnel, layer, width_m, sidewalk, junction, ref`
- `rail.schema.json`, `water.schema.json`, `land.schema.json`
- `roadgraph.schema.json`: nodes, directed lane-level edges (geometry, lanes, speed, side), signals, crossings, turn restrictions
- `trees.schema.json`, `lamps.schema.json`, `places.schema.json`
- `tile-manifest.schema.json` and `tile-conventions.md` (glTF node names, extras, material slots, instance `.bin` layout)
- `stations.schema.json` (radio)
- `landmarks.schema.json`

### 5.5 Streaming

- Visible set = ring around the camera (radius by quality preset). Priority queue by distance and view direction. Decode in Web Workers. Main-thread GPU-upload budget per frame (about 2 ms).
- LOD0 under ~400 m, LOD1 (merged, simplified) to ~1.2 km, LOD2 (block silhouettes) beyond; haze fog hides the rest.
- LRU eviction under a GPU memory budget; strict `dispose()` of geometries, materials, textures.
- Cache tile responses in Cache Storage with a versioned key; the service worker serves them offline.

### 5.6 Rendering

- Buildings: one merged mesh per tile per material group, attributes carry archetype id, height, seed; **procedural windows in the fragment shader** (no per-building textures); emissive windows at night; archetype palette; wetness uniform.
- Roads: ribbon meshes with lane-marking UVs, sidewalks, medians, crosswalks at junctions, bridge decks and piers. Concrete (common in Mumbai) and asphalt variants.
- Terrain: heightfield per tile with skirts, macro colour texture + detail noise.
- Sea: animated normal maps/Gerstner, foam at shoreline, depth tint, sky reflection via environment map.
- Sky: procedural sky with time of day, sun, moon, stars, clouds; coastal haze.
- Instancing for trees, lamps, props (BatchedMesh or custom instanced meshes). No per-building draw calls.
- Quality presets: Low / Medium / High / Ultra (render scale, shadow distance/cascades, draw distance, traffic density, reflections).

### 5.7 Physics

- Rapier world with streamed static colliders per tile (simplified footprints extruded; road surface as heightfield or trimesh), only for tiles near the player. Raycast vehicle per vehicle class (taxi, bus, scooter/bicycle). Fixed timestep with render interpolation. Rollover + `B` recovery.

### 5.8 Performance budgets (targets; measure from M2 onward)

| Metric | Target |
|---|---|
| Frame rate | 60 fps at 1080p on Medium on an integrated GPU class (Iris Xe / Apple M-series base) |
| Draw calls in view | under 1,500 |
| Triangles in view | under 3 M |
| GPU memory | under 1 GB |
| Time to first controllable frame | under 10 s on a typical broadband connection (core tiles + 1 vehicle) |
| First-visit total download | aim 100-150 MB, fully streamed (reference: about 300 MB) |
| Stream hitches | no frame over 33 ms attributable to tile loading |
| Main JS bundle | under 600 KB gzip before lazy chunks |

### 5.9 Hosting and cost

If a free-roam city game goes viral, the load is bandwidth, not compute. Taipei's browser GTA clone reportedly overloaded servers within days. Put tiles on zero-egress object storage + CDN, hash-version everything, immutable cache headers, fetch `stations.json` and `config.json` as tiny uncached/short-TTL files. No server-side game state in v1.

---

## 6. Data pipeline layer by layer

| Layer | Source | Method | Fallback / known issue |
|---|---|---|---|
| Buildings | Overture `buildings/building` + `building_part` (ODbL), via DuckDB on the public release | Clip to bbox, reproject, fix geometry, drop slivers (<3 m2), dedupe | Informal areas are approximate; Google/Microsoft ML footprints vary in quality |
| Building heights | Priority: Overture `height` -> OSM levels x 3.2 m -> Google Open Buildings 2.5D Temporal (optional, Earth Engine) -> heuristic (footprint area, neighbourhood prior from `areas.yaml`, Overture place class) | Record `height_source`; report % per source | Heuristic quality is the main visual risk; landmarks get hand-set heights |
| Archetypes | Rules from height, area, density, place class, area priors, landmark list | Documented in ADR-0002 | Tune visually in M7 |
| Places | Overture Places (CDLA-Permissive-2.0) | Match to building polygons for signage | Names in several scripts; use Noto Sans Devanagari (OFL) |
| Roads/rail | OSM (Geofabrik India "western zone" extract clipped with osmium, or chunked Overpass) | Width from lanes/highway defaults; bridges/tunnels/layers; one-way; signals; turn restrictions | Marine Drive's OSM name may be Netaji Subhash Chandra Bose Road; tests must not depend on the colloquial name |
| Road graph | Derived from OSM roads | Lane-level directed edges, left-hand side, connectivity report (largest component >= 95% of drivable length) | Orphan roads and inconsistent tags |
| Terrain | Copernicus GLO-30 DEM (AWS open data bucket), resampled to 10 m | Mosaic, clip; snap/smooth under roads | 30 m is coarse; Island City is mostly flat so acceptable |
| Water/land | Overture base theme and/or OSM coastline-derived polygons | Ensure the sea polygon is closed and covers the sea side of the bbox | Coastline polygons are easy to get wrong; verifier plots it |
| Land use | OSM (parks, maidans, beaches, cemeteries, industrial) | Rasterised for ground material | Maidans (large open grounds) are Mumbai-specific; tag them |
| Ground colour | Sentinel-2 10 m, cloud-free dry-season (Jan-Mar) median composite via STAC | Macro colour only | Monsoon cloud; no open sub-metre orthophoto |
| Trees | Meta/WRI canopy-height raster + OSM `natural=tree` | Sample canopy > 3 m outside building footprints; species class by area (palms on Marine Drive, rain trees, gulmohar, banyan) | Not a municipal inventory; approximate |
| Street lamps | OSM `highway=street_lamp` + procedural along `lit=yes` main roads | Spacing params in city yaml; hand-authored Marine Drive set | Procedural elsewhere |
| Landmarks | `landmarks.yaml` (OSM name query or lat/lon) | Link to building ids; hand-modelled meshes | About 12-15 landmarks in v1 |

Reproducibility: pin dataset versions in `data/SOURCES.yaml` (Overture release id, OSM extract date, DEM version, Sentinel scene ids). Same inputs must give byte-identical outputs (seeded randomness only). Raw and processed data are gitignored; tiny fixtures (<= 2 MB) are committed for CI.

---

## 7. World content details

### 7.1 Buildings and archetypes (visual language)

- **Art Deco pastel** (Marine Drive, Churchgate): cream/pastel, rounded corners, balconies.
- **Victorian Gothic / Indo-Saracenic** (Fort, CSMT, university, high court): stone, arches, towers (mostly landmark meshes).
- **Chawl / old mid-rise** (Girgaon, Dadar-style): verandahs, monsoon-stained walls, AC units, water tanks.
- **Mid-rise concrete 80s-2000s**: stained, laundry, AC boxes.
- **High-rise glass/concrete** (Nariman Point, Worli, Lower Parel): tall; lit at night.
- **Informal**: low, dense, blue tarp and corrugated roofs; alleys.
- **Industrial/mill** (Lower Parel old mills): sawtooth roofs, chimneys.
- **Religious/heritage**: respectful generic domes/spires unless landmark mesh exists.

### 7.2 Landmarks (v1 target list)

Gateway of India, Taj Mahal Palace, CSMT, Rajabai Clock Tower, Mumbai University/High Court (no emblem), Flora Fountain, Oval Maidan frontage, Wankhede Stadium, Marine Drive promenade with tetrapods, Haji Ali Dargah and causeway, Mahalaxmi racecourse area, Worli sea-face / Sea Link south pylon, flyovers (Kemps Corner, JJ). Each has: id, importance, mesh path, collision proxy, and a "do not make jokes here" flag where relevant.

### 7.3 Atmosphere

Mumbai specifics that sell the place: coastal haze, golden sunsets over the Arabian Sea, monsoon (rain particles, wet-road shader, puddle normals, waterlogging at known flood-prone dips as a gag), crows, tetrapods, chai stalls, parked scooters, hoardings (fictional brands), Hinglish signage, BEST bus stops, signal countdown timers.

### 7.4 Time and weather system

Single time-of-day uniform drives sun, sky, fog, lamp/window emissive, headlights auto-on, ambient audio mix. Weather states: clear, haze, overcast, rain, heavy monsoon with thunder. Photosensitivity: lightning flash intensity capped and optional.

---

## 8. Vehicles, traffic, pedestrians

- **Player vehicles:** kaali-peeli taxi (generic vintage black-and-yellow), BEST-style red double-decker (no real logos), scooter, bicycle. Auto-rickshaws are not permitted in South Mumbai (Island City) as far as I know (verify with a Mumbaikar), so they only appear in the Phase 2 northern extension. Later: local train on rail lines (rideable, announcements), ferry.
- **Drive feel:** arcade-leaning, forgiving; handbrake slides; horn; headlights; rollover/flip with `B`.
- **Traffic AI (v1):** lane following on the **left**, junction priority + signals, speed by road class, density by area/time, mixed-in two-wheelers that filter, honk reactions. Keep the simulation cheap: kinematic AI cars with simple collision proxies; promote to physics only near the player.
- **Pedestrians:** sidewalk walkers, crosswalk crossing, occasional jaywalkers. Instanced, animated by vertex shader.
- **Test for left-hand traffic:** automated test that spawned AI cars occupy the left lane of two-way roads and that one-way lanes are respected.

---

## 9. Radio system

- UI: hold Q for the radial wheel (blurred backdrop, logo discs, centre shows name, frequency, slogan, volume hint). Mouse angle picks a station; release to confirm; N = next; TAB cycles volume; power button toggles off.
- Stations (Mumbai FM, from the public frequency list): Radio City 91.1, Radio Nasha 91.9, BIG FM 92.7, Red FM 93.5, Radio One 94.3, Radio Mirchi 98.3, AIR FM Gold 100.1, AIR Vividh Bharati 102.8, Fever 104. Add AIR regional and independent/CC stations as buffer.
- `stations.json` (remote, versioned, kill-switch): id, name, frequency, tagline, logo (or wordmark fallback), stream URLs (HLS/AAC/MP3 in priority order), codec, `cors: true|false`, `https: true`, `now_playing` capability.
- **Validator script (M4):** for each candidate stream test HTTPS, CORS, codec, latency, geoblocking from a few regions where possible, and produce a pass/fail report. Mixed-content rule: an HTTPS page cannot play plain HTTP streams; drop them or proxy (proxy only if legal and bandwidth-cheap).
- **WebAudio gotcha:** routing a cross-origin stream without CORS headers into a WebAudio graph yields silence. Streams without CORS use plain `<audio>` volume only (no in-car muffling filter). Streams with CORS can get filters (tunnel/low-pass interior effect).
- Resilience: reconnect with backoff, buffering indicator, auto-skip to next on failure, offline message, autoplay-policy-safe (start only after the "click to start" screen).
- Licensing: see section 4.6.

---

## 10. UI/UX

- Click-to-start loading screen with progress, rotating satirical tips, quality auto-detect and a manual quality picker.
- HUD: minimap (north marker, heading arrow, place name), speed (optional), radio toast, controls overlay (F1 or hold), photo mode (P), screenshot save.
- Full map (M): vector map from baked data, waypoint click, route line, travel (T).
- Settings: quality presets, key remap, volume sliders (master/music/sfx/ambient), language (English / Hinglish / Hindi / Marathi strings), reduce motion and reduced lightning, subtitles for voice lines.
- Desktop gate for touch devices in v1 with a friendly "mobile lite is coming" message.

---

## 11. Quality, testing and verification

- **Pipeline:** pytest unit tests on a committed fixture; schema validation of every output; alignment test (landmark features found by name within tolerance, log warning rather than fail for names that vary); connectivity report; DEM sanity (Island City elevations about 0-60 m); coverage HTML report with overlay PNGs (`data/reports/`).
- **Runtime:** vitest unit tests (tile manager, LRU, coordinate transforms, left-hand lane logic); Playwright smoke test (loads fixture world, no console errors, expected tile counts, screenshot at fixed bookmarks like `?bm=gateway`); `renderer.info` memory returns to baseline after a scripted tile churn (leak test).
- **Perf:** a `?bench` mode flies a scripted path and prints percentile frame times, draw calls, triangles, GPU MB. Record in each status file.
- **CI gates:** lint, typecheck, tests, build, bundle-size budget, asset-size budget.
- **Human QA:** your own machine for fps, plus two other laptops (one low-end) before launch.

---

## 12. Roadmap

Rough effort in "working evenings" is a guess for part-time work with agents; the real constraint is swarm quota.

| M | Name | Mode | Parallel split | Exit criteria |
|---|---|---|---|---|
| M0 | Foundations and contracts | Single agent | none | `make verify` green; contracts frozen; CI; fly-cam placeholder scene |
| M1 | Data extraction (v1 slice) | `/swarm` 3 workers + verifier | buildings, roads/graph/lamps, terrain/env | `make data-verify` green; report HTML; fixtures committed |
| M2 | Tiler + streamer + look | `/swarm` 3 workers + verifier | baker (py), streamer (ts), look (shaders/sky/sea) | Free-fly the whole slice at target fps; leak test passes |
| M3 | Driving (combined with M2 in one swarm, two phases) | `/swarm` | physics colliders, vehicle controller + camera, input/enter-exit | Drive the taxi across the slice, stable at 60 fps |
| M4 | Radio + audio engine | single agent (independent files, can run in parallel) | radio UI + manager + validator, audio engine (engine/horn/ambience), stations pipeline | Q wheel works; at least 6 validated live stations; reconnect works |
| M5 | Map, minimap, HUD, time, weather | `/swarm` | map renderer, HUD/settings, weather/time | M/T works; monsoon rain looks good; settings persist |
| M6 | Life | `/swarm` | traffic AI + signals, pedestrians, buses/trains | Left-lane traffic test passes; density configurable |
| M7 | Art pass | `/swarm` (+ you on assets) | landmarks, facades/signage, trees/lamps/props | Hero shots: Marine Drive at night, Gateway, CSMT |
| M8 | Performance and delivery | `/swarm` small | compression/caching, quality presets, CDN deploy | First-visit and cached-load budgets met |
| M9 | Polish and content | `/swarm` small | i18n/text, a11y/photo mode, credits/legal pages | Cultural review done; credits generated |
| M10 | Launch | You + me | README + architecture diagram, demo video, posts | Public release |
| M11 | Stretch | `/swarm` | mobile-lite pack, Sea Link + Bandra extension, ferry | Phase 2 |

Gate rule: do not start the next milestone until the previous one's `docs/status/Mx.md` is reviewed (by you and me).

---

## 13. Working with Antigravity `/swarm`

Facts from public documentation and reports (preview feature, so verify in your app):

- `/swarm` needs a Google AI Pro or Ultra plan (you have Pro). It works in the app and the `agy` CLI. Update Antigravity first.
- A coordinator splits the job, spawns named workers and verifiers (about one verifier per 2-4 workers), and everyone posts to an append-only shared board. The coordinator does no technical work.
- Swarms burn quota much faster than a single chat. Pro quotas refresh every 5 hours up to a weekly cap. A worker that runs out of quota pauses and does **not** resume by itself, so an unattended swarm can stall. In the CLI, `/usage` shows what is left.
- Sources disagree on whether workers get isolated git worktrees by default. **Ask for separate working copies/branches explicitly in the prompt.** Deleting a worker loses its unintegrated changes, so commit first.
- A verifier is only as good as the command you give it.

Operating rules (also in AGENTS.md):

1. **Contracts first.** Only M0 touches `contracts/`. Workers consume them; they never edit them. If a contract is wrong, write it to `docs/questions.md` and continue.
2. **One owner per path.** Every worker prompt lists owned directories. No worker edits another worker's paths.
3. **Machine-checkable done.** Every task ends in a command (`make data-verify`, `make verify`, a pytest or Playwright target).
4. **No dependent pieces.** If worker B needs A's output, give B a committed fixture built from the contract so it can start immediately. Integration is a separate final step by the coordinator.
5. **Small trial first.** For each milestone, run the smoke target (small bbox/fixture) before the full run, and check `/usage`.
6. **Keep swarms small.** 3 workers + 1 verifier. Use a normal single agent for small or sequential tasks; it costs far less quota.
7. **Per-role models.** Use the model picker: a stronger model for coordinator and verifier, cheaper for mechanical workers, if quota is tight.
8. **Status ritual.** At the end the coordinator writes `docs/status/Mx.md` using the template in `SWARM_PROMPTS.md`. Push, then send me the repo.

How I track it: push the repo to GitHub and tell me `owner/repo`. I can attach it to this session and read the code, status files and CI results. I cannot watch continuously; I review at each milestone when you ping me, then write the next prompt from the real repo state. That is why only M0 to M2 are written in full now: prompts for later milestones need the actual code layout to avoid collisions.

---

## 14. Risk register

| Risk | Impact | Mitigation |
|---|---|---|
| Informal-area data holes | Visible gaps/ugly blocks | Overture merge; informal archetype; dense low roofs; accept "dirty on purpose" |
| Performance regressions | Unplayable | Budgets and bench from M2; LOD/instancing rules in AGENTS.md; leak test in CI |
| Swarm quota exhaustion mid-milestone | Half-done work | Small swarms; smoke runs; commit often; check `/usage` |
| Merge conflicts between workers | Lost time | Contracts, ownership, separate branches |
| Radio streams fail, are geoblocked, lack CORS or are HTTP-only | Radio feels dead | Validator, remote `stations.json`, fallbacks, independent stations |
| IP/legal (name, logos, emblem, reference game) | Takedown | Section 4; original name/HUD; outreach to reference creator |
| Cultural backlash | Reputation | Review panel; no politics/religion; respectful landmarks |
| Bandwidth bill | Site dies when viral | R2/CDN, immutable hashes, size budgets |
| Left-hand traffic bugs | Wrong-way AI | First-class config; automated lane test |
| Geo-alignment/CRS bugs | Everything shifted | Fixed CRS, landmark alignment tests, overlay report |
| AI-generated assets look inconsistent | Visual mush | Art-direction sheet; provenance log; hand cleanup |
| Scope creep | Never ships | v1 slice; non-goals list; milestone gates |

---

## 15. Open decisions for you

1. Confirm **Mumbai** (the plan assumes it).
2. Name is decided (Bambaiya Drive); still to do: domain, handles, trademark check.
3. v1 **bbox** (the working box above is fine to start).
4. Repo **licence**: MIT for code; data-derived outputs carry ODbL attributions.
5. **Asset sourcing** for vehicles/landmarks: CC0/CC-BY libraries, generative 3D plus Blender cleanup, or commissioning. Pick before M7 (earlier for vehicles at M3).
6. **Radio logos**: ask networks for permission, or ship neutral wordmarks.
7. Hosting: Vercel for the shell and Cloudflare R2 for tiles (recommended), or all on one platform.
8. Whether to message the Lisbon creator before launch (recommended).

---

## 16. Sources consulted

- gtalisbon.vercel.app (feature list, controls, attributions), creator's post (X, 2 Dec)
- Overture Maps: buildings guide and Google Open Buildings integration posts
- Google Research: Open Buildings 2.5D Temporal dataset (building heights)
- ISPRS Annals 2025 paper on building-footprint quality for Indian heritage sites
- India DST Geospatial Data Guidelines, 15 Feb 2021 (and law-firm summaries)
- OSM wiki: India pages; blog post on missing Mumbai building footprints
- Wikipedia: List of radio stations in Mumbai; FM broadcasting in India
- Antigravity `/swarm`: release coverage (FourWeekMBA, TestingCatalog, AlphaSignal), practical guide (pasqualepillitteri.it)
- Tom's Hardware and PC Games Hardware coverage of the Taipei browser game