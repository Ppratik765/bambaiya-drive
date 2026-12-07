# ADR-0002: Building Height Resolution Waterfall and Heuristic Formula

- **Status:** Accepted
- **Date:** 2026-12-08
- **Milestone:** M1

## Context

Overture Maps `buildings/building` and `buildings/building_part` footprints in South Mumbai (`2026-11-18.0`) provide rich footprints (merging OSM, Microsoft, and Google Open Buildings), while explicit `height` attributes are sparse (< 2% in the smoke slice) and `num_floors` (~15% in the smoke slice) covers only a subset of OSM-mapped buildings. We need a deterministic, strictly prioritized height resolution waterfall that records `height_source` for every building and falls back gracefully when optional external height sources are unavailable.

## Decisions

### 1. Height Priority Waterfall

For every record in `buildings.parquet` and `building_parts.parquet`, `height_m` and `height_source` are resolved in strict order:

1. **Landmark height override** (optional): if `is_landmark_id` matches an entry in `cities/<city>/landmarks.yaml` with non-null `height_override_m`, use `height_override_m` (preserving `"overture"` if Overture `height` was present, otherwise `"heuristic"`).
2. **Overture `height`** (`height_source = "overture"`): used when `height` is finite and `> 0`. Clamped to `max(height, min_height_m + 1.0, 1.5)`.
3. **OSM-derived levels** (`height_source = "osm"`): when `num_floors` is finite and `>= 1`, compute `levels = round(num_floors)` and `height_m = max(levels * 3.2, min_height_m + 1.0)`.
4. **Google Open Buildings 2.5D Temporal** (`height_source = "google25d"`): optional behind `--enable-google25d`. Attempts `ee.Initialize()`; if `earthengine-api` is not installed or Earth Engine credentials are unavailable, logs a warning and skips cleanly without failing.
5. **Deterministic Heuristic** (`height_source = "heuristic"`): used for all remaining buildings and parts.

### 2. Heuristic Formula

Let `A = max(footprint_area_m2, 3.0)` and `seed` be the deterministic `uint32` SHA-256 prefix of `id`:

1. **Footprint area baseline `B(A)`** (piecewise continuous in metres):
   - `A < 45 m^2`: `3.5 + 0.05 * A` (1-2 storey shacks/small kiosks, ~3.65-5.75 m)
   - `45 <= A < 150 m^2`: `6.4 + ((A - 45) / 105) * 6.4` (2-4 storeys, ~6.4-12.8 m)
   - `150 <= A < 600 m^2`: `12.8 + ((A - 150) / 450) * 9.6` (4-7 storeys, ~12.8-22.4 m)
   - `A >= 600 m^2`: `22.4 + min(30.0, 8.0 * log2(A / 600 + 1))`
2. **Neighbourhood prior `P(A)`** from `cities/<city>/areas.yaml` (`typical_height_m.{min, median, max}`):
   - Normalize `t = clamp((log10(max(A, 10)) - 1.5) / 2.0, 0, 1)`.
   - Piecewise linear interpolation: `P(A) = h_min + 2*t*(h_med - h_min)` for `t <= 0.5`, else `h_med + 2*(t - 0.5)*(h_max - h_med)`.
   - Blend: `H = 0.55 * B(A) + 0.45 * P(A)`, clamped to `[max(3.0, 0.75 * h_min), h_max]`. (If no area polygon contains the centroid, `H = B(A)`.)
3. **Class / subtype / place-category modifiers**:
   - Small outbuildings (`kiosk`, `shed`, `garage`, `hut`, `outbuilding`, `roof`): `clamp(0.55 * H, 2.8, 4.5)`.
   - Religious (`religious`, `temple`, `mosque`, `dargah`, `church`, `cathedral`, etc.): `max(H, 9.6) * 1.15`.
   - Industrial (`industrial`, `warehouse`, `factory`, `mill`, etc.): `clamp(0.85 * H, 5.5, 18.0)`.
   - Large hospitality / commercial towers (`hotel`, `office`, `commercial` with `A >= 500 m^2` in areas with `h_med >= 25 m`): `min(1.2 * H, h_max)`.
   - Residential / apartments (`A >= 60 m^2`): `max(H, 6.4)`.
4. **Deterministic variation**: multiply by `1.0 + (((seed % 1000) / 1000.0) - 0.5) * 0.14` (+/- 7%) and enforce `height_m >= max(min_height_m + 1.0, 2.8)`.

## Consequences

- Every building receives a strictly positive, reproducible `height_m` and an explicit `height_source` for reporting in `make data-verify`.
- `levels` preserves integer floor counts (`Int64` nullable in GeoParquet) when provided by Overture/OSM and remains `null` when heuristic.
