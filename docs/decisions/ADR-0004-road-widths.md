# ADR-0004: OSM Extraction Strategy, Road Widths, Lanes, Speeds, and Elevation Hints

- **Status:** Accepted
- **Date:** 2026-12-08
- **Milestone:** M1

## Context

Milestone M1 extracts Mumbai's road, rail, navigation graph, and street-lamp datasets from OpenStreetMap (OSM) into `EPSG:32643` GeoParquet (`roads.parquet`, `rail.parquet`, `lamps.parquet`) and local-frame JSON (`roadgraph.json`).

Two constraints shape our design:
1. **Windows / low-RAM environment (7.7 GB total RAM, target < 4 GB):** We cannot load a full-India extract into memory, and the `osmium` C++ CLI binary is not installed natively on Windows.
2. **Sparse OSM lane/width/speed tags:** Many Mumbai streets lack explicit `width`, `lanes`, `maxspeed`, or `lit` tags, while `roads.parquet` and `roadgraph.json` require non-null positive `lanes`, `width_m`, and `maxspeed_kph`.

## Decisions

### 1. OSM Acquisition: Pinned Geofabrik Western-Zone PBF + `pyosmium` Streaming Clip
- We download the Geofabrik India **western-zone** extract (`western-zone-261206.osm.pbf`, ~223 MB) once into `data/raw/osm/` (cached, idempotent, descriptive `User-Agent`).
- Using `pyosmium` (`osmium.FileProcessor` + `osmium.IdTracker` + `osmium.SimpleWriter`) in a streaming two-pass filter, we clip ways, referenced nodes, standalone signal/crossing/lamp nodes, and turn-restriction relations strictly intersecting the target bbox (+500 m margin) into compact local `.osm.pbf` files (`mumbai-smoke.osm.pbf` and `mumbai-v1.osm.pbf`).
- **Why over chunked Overpass:** A pinned `.osm.pbf` snapshot is deterministic, immune to Overpass rate-limit/504 timeouts, preserves complete turn-restriction relations across tile borders, and streams in < 300 MB RAM.

### 2. Default Lanes (`lanes`) by Highway Class
When OSM `lanes` is missing or unparseable, defaults depend on `highway` and `oneway`:

| `highway` | Two-way (`oneway=false`) | One-way (`oneway=true`) |
|---|---|---|
| `motorway` | 6 | 3 |
| `trunk` | 4 | 2 |
| `primary` | 4 | 2 |
| `secondary` | 2 | 2 |
| `tertiary` | 2 | 1 |
| `unclassified`, `residential` | 2 | 1 |
| `motorway_link` | 2 | 2 |
| `trunk_link`, `primary_link`, `secondary_link`, `tertiary_link` | 1 | 1 |
| `living_street`, `service`, `track`, `pedestrian`, `footway`, `cycleway` | 1 | 1 |

### 3. Road Width (`width_m`) Formula & Defaults
1. If OSM `width` or `est_width` parses to a valid positive number in metres (handling `m` and `ft` suffixes; clamped to `[1.0, 60.0]` m), use it directly.
2. Otherwise compute `width_m = lanes * lane_width_m + edge_margin_m`:

| `highway` | `lane_width_m` | `edge_margin_m` | Typical two-way `width_m` |
|---|---|---|---|
| `motorway`, `trunk` | 3.50 | 2.00 | 23.0 / 16.0 |
| `primary` | 3.50 | 2.00 | 16.0 |
| `motorway_link`, `trunk_link`, `primary_link` | 3.50 | 0.50 | 7.5 / 4.0 |
| `secondary` | 3.25 | 0.50 | 7.0 |
| `secondary_link` | 3.25 | 0.25 | 3.5 |
| `tertiary` | 3.00 | 0.50 | 6.5 |
| `tertiary_link` | 3.00 | 0.25 | 3.25 |
| `unclassified`, `residential` | 2.75 | 0.50 | 6.0 |
| `living_street` | 3.00 | 0.50 | 3.5 |
| `service`, `track` | 3.00 | 0.00 | 3.0 |
| `pedestrian` | 4.00 | 0.00 | 4.0 |
| `footway`, `cycleway` | 2.00 | 0.00 | 2.0 |

### 4. Default Max Speed (`maxspeed_kph`)
When OSM `maxspeed` is missing or non-numeric (converted from `mph` if needed, `IN:urban` -> 50, clamped to `[5, 140]`):
- `motorway`: 80, `motorway_link`: 50
- `trunk`: 65, `trunk_link`: 45
- `primary`: 50, `primary_link`: 40
- `secondary`: 40, `secondary_link`: 35
- `tertiary`: 35, `tertiary_link`: 30
- `unclassified`: 30, `residential`: 25, `service`: 20, `living_street`: 15, `track`: 15
- `pedestrian`, `footway`, `cycleway`: 10

### 5. Bridge / Flyover Elevation Transition Hints
For ways with `bridge=true` or `layer > 0`:
- Each endpoint checks whether any connected road way at that OSM node is at ground level (`not bridge` and `layer <= 0`).
- If connected to ground level, `elevation_transition_{start|end}_m = min(50.0, max(12.0, 0.25 * length_m))`, capped at `0.45 * length_m` so start and end ramps never overlap.
- If connected solely to another elevated span (multi-span viaduct) or clipped at a bbox edge, the transition hint at that end is `0.0`.
- Non-elevated ways (`bridge=false` and `layer <= 0`) store `null` for both transition hints.

## Consequences

- `roads.parquet` and `roadgraph.json` have consistent, realistic Indian urban road widths and speeds across both tagged arterials (Marine Drive, JJ Flyover) and untagged residential lanes.
- M2 tile baking (`baker`) can build bridge decks and smooth approach ramps directly from `layer` and `elevation_transition_{start|end}_m`.
- Re-running against a newer Geofabrik extract only requires updating the pinned filename/URL in `osm_fetch.py` and `data/SOURCES.yaml`.
