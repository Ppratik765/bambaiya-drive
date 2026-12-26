# M7E Phase A — Building Footprint & Collider Alignment Audit

Date: 2026-12-26
Inputs (read-only):
- `flyaroundbkk` rendered shapes: `third_party/flyaroundbkk/.work/mumbai/shapes.parquet` (`51,204` shapes: `47,491` boxes + `3,713` polygons; Overture `2026-12-16.0`, `CITY.origin = [271500, 2096000]`)
- `flyaroundbkk` raw buildings: `third_party/flyaroundbkk/.work/mumbai/building.parquet` (`54,632` rows)
- Bambaiya Drive colliders source: `data/processed/buildings.parquet` (`54,780` rows, `is_part = False` for all, EPSG:32643 UTM)
- Drivable road network: `data/processed/roads.parquet` (`11,616` rows, surface non-bridge non-tunnel motor roads)

Coordinate transform verified in `ADR-0011`:
`bkk_x = utm_e - 271500.0`, `bkk_y_north = utm_n - 2096000.0` (`bkk_z = -bkk_y_north`).

## 1. Five-Area Footprint Agreement Matrix

Each area was evaluated over an `800 m × 800 m` box (`1,000 m × 1,000 m` for Worli Sea Face) matching `shapes.parquet` against `buildings.parquet` with an IoU threshold of `>= 0.10`.

| Area | `bkk` shapes | `proc` buildings | Matched | IoU p50 / mean | Centroid Δ p50 / p95 (m) | Height Δ p50 (m) | Missing collider | Phantom collider | Phantom on drivable road | Centerline overlap (`bkk` / `proc`) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Colaba / Gateway** | 259 | 248 | 257 | `1.000` / `0.970` | `0.00` / `0.00` | `2.50` | `2` (`0.77%`) | `1` (`0.40%`) | `0` (`0.00%`) | `2` (`0.77%`) / `2` (`0.81%`) |
| **Fort / CSMT** | 644 | 639 | 640 | `1.000` / `0.985` | `0.00` / `0.00` | `4.37` | `4` (`0.62%`) | `12` (`1.88%`) | `0` (`0.00%`) | `3` (`0.47%`) / `2` (`0.31%`) |
| **Marine Drive** | 98 | 84 | 98 | `1.000` / `0.935` | `0.00` / `4.53` | `7.71` | `0` (`0.00%`) | `1` (`1.19%`) | `1` (`1.19%`) | `0` (`0.00%`) / `3` (`3.57%`) |
| **Kemps Corner** | 534 | 531 | 534 | `1.000` / `0.990` | `0.00` / `0.00` | `4.94` | `0` (`0.00%`) | `8` (`1.51%`) | `1` (`0.19%`) | `1` (`0.19%`) / `2` (`0.38%`) |
| **Worli Sea Face** | 474 | 476 | 474 | `1.000` / `0.995` | `0.00` / `0.00` | `1.95` | `0` (`0.00%`) | `5` (`1.05%`) | `1` (`0.21%`) | `1` (`0.21%`) / `2` (`0.42%`) |

### Verdict vs 5% Threshold

- **Missing colliders:** `0.00%–0.77%` across all 5 areas (**PASS**, well below `5%`).
- **Phantom colliders:** `0.40%–1.88%` across all 5 areas (**PASS**, well below `5%`).
- **Phantom colliders overlapping drivable roads:** `0.00%–1.19%` (**3** individual buildings total across all 5 areas: `0` in Colaba, `0` in Fort, `1` in Marine Drive, `1` in Kemps Corner `941de6e6-9a5b-41ac-80f1-de51a9386486`, `1` in Worli `ac42f9a4-a50c-4b83-a216-9c3ff118155d`).
- **Horizontal registration:** median IoU **`1.000`** and median centroid delta **`0.00 m`** in all 5 areas because both datasets share the same Overture footprints in EPSG:32643.
- **No blind collider filter added:** because missing/phantom rates on drivable roads are well under `5%` (`<= 1.19%`), deleting colliders without matching `flyaroundbkk` visual suppression would cause cars to pass through visible buildings.

### Notable Secondary Observation: Height Delta

Median height differences range from `1.95 m` (Worli Sea Face) to `7.71 m` (Marine Drive). This reflects differing height estimation sources (`flyaroundbkk` uses Google Open Buildings 2.5D for `76.21%` of buildings; `data/processed/buildings.parquet` uses its own heuristic priors when OSM heights are absent). Horizontal collision silhouettes are unaffected.

## 2. Worli Coastal Road Ramp Edge Stray Building Inspection

From `docs/reports/m7e-screens/standalone/worli-seaface-day.png`, the camera at `bkk = (-1520, -7020)` spotted a stray building right next to the Coastal Road circular interchange ramp edge.

Spatial intersection against the 8 elevated Coastal Road ramp/deck lines (`bkk_x ∈ [-2300, -1200]`, `y_north ∈ [5600, 7500]`, `h > 0.5 m`) identified:

- **Primary visible building spotted in screenshot:** **`bkk_shape#13776`** / Overture ID **`e91febcf-10ae-441c-842a-18dfd110a0df`**
  - Position: `bkk = (-1628.1, +7114.9)` (`z = -7114.9`)
  - Footprint area: **`240.8 m²`**
  - Height: **`24.0 m`** in `flyaroundbkk` (`19.66 m` heuristic in `buildings.parquet`, `height=None`, `names=None`)
  - Distance to ramp centerline: **`3.20 m`** from `road#2364` (`width = 7.2 m`, `h_max = 7.6 m`)
  - Actual deck footprint overlap: **`2.5 m²`**
- **All 9 Overture shapes overlapping elevated Coastal Road ramp decks in Worli (`inter > 1.0 m²`):**

| `bkk` shape | Ramp road line | Deck width / `h_max` | Building `h` (m) | Area (`m²`) | Overlap (`m²`) | `bkk (x, y_north)` |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `#13772` | `road#2364` | `7.2 m` / `7.6 m` | `6.9` | `81` | `11.1` | `(-1613.5, 7029.0)` |
| `#13783` | `road#2397` | `7.2 m` / `7.6 m` | `8.9` | `26` | `11.1` | `(-1642.5, 7153.6)` |
| `#13771` | `road#2364` | `7.2 m` / `7.6 m` | `8.1` | `89` | `10.7` | `(-1611.2, 7038.4)` |
| `#13793` | `road#2871` | `7.2 m` / `7.6 m` | `8.5` | `39` | `9.4` | `(-1690.6, 7209.3)` |
| `#11214` | `road#2374` | `7.2 m` / `14.0 m` | `4.2` | `17` | `8.4` | `(-1543.0, 7350.6)` |
| `#13813` | `road#2364` | `7.2 m` / `7.6 m` | `4.4` | `13` | `4.9` | `(-1705.1, 7135.7)` |
| `#13775` | `road#2364` | `7.2 m` / `7.6 m` | `6.5` | `31` | `4.7` | `(-1616.0, 7021.0)` |
| `#13790` | `road#2397` | `7.2 m` / `7.6 m` | `12.5` | `16` | `3.7` | `(-1664.4, 7162.6)` |
| **`#13776`** | `road#2364` | `7.2 m` / `7.6 m` | **`24.0`** | **`241`** | **`2.5`** | **`(-1628.1, 7114.9)`** |

*Root cause:* these are **not** a coordinate mismatch between `flyaroundbkk` and Bambaiya Drive — both datasets carry the exact same pre-reclamation Overture building footprints (identical IDs and `0.00 m` delta) overlapping newly constructed elevated Coastal Road ramps (`Mumbai Coastal Road - Phase I`).

*Recommended follow-up (Phase B/C):* suppress these 9 Overture IDs jointly in **both** `flyaroundbkk` (`hooks.data` in `web/src/env/`) **and** our collider export filter so visible geometry and Rapier colliders stay 100% consistent when driving the Worli Coastal Road interchange.
