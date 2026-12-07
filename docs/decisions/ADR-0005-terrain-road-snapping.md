# ADR-0005: Terrain–Road Snapping & Coastal Smoothing Strategy (M2+)

- **Status:** Accepted
- **Date:** 2026-12-08
- **Milestone:** M1 (specification); implementation deferred to M2 tile baker

## Context

In Milestone M1, terrain elevation is extracted from Copernicus GLO-30 DEM (~30 m native resolution, EGM2008 vertical datum), clipped with a 500 m margin around the city bounding box, reprojected to `EPSG:32643`, and resampled (bilinear) to a 10 m grid (`terrain.tif`).

Raw 30 m satellite DEMs exhibit two known artefacts in dense urban coastal cities like South Mumbai:

1. **Urban surface bias and micro-undulation:** GLO-30 is a Digital Surface Model (DSM) derived from TanDEM-X radar; dense high-rise clusters (Nariman Point, Lower Parel, Fort) and tree canopies introduce 2–8 m high-frequency bumps on flat streets.
2. **Lateral road tilt & Z-fighting:** Resampling 30 m cells to 10 m creates cross-slopes across road corridors, causing flat road ribbons (`width_m` 6–25 m) to sink on one edge and float on the other if draped naively.
3. **Flyovers and seawalls:** Elevated viaducts (JJ Flyover, Kemps Corner Flyover) and coastal promenades (Marine Drive, Haji Ali causeway) require clean vertical separation from the underlying terrain/sea rather than pulling ground triangles upward.

Modifying `terrain.tif` directly during M1 extraction would couple the `terrain-env` and `roads` extraction workers, breaking independent smoke testing and obscuring raw DEM sanity checks in `make data-verify`.

## Decision

1. **No road snapping in M1:**
   - `terrain-env` outputs `terrain.tif` strictly from Copernicus GLO-30 (no road flattening, no building subtraction).
   - `roads` outputs `roads.parquet` with `bridge`, `tunnel`, `layer`, `width_m`, `elevation_transition_start_m`, and `elevation_transition_end_m`.
2. **M2 Tile-Baker Terrain–Road Snapping Algorithm:**
   - **Ground roads (`not bridge and not tunnel and layer == 0`):**
     - Sample `terrain.tif` bilinearly along road centrelines at 5 m stations.
     - Apply a longitudinal smoothing pass (rolling median + Gaussian / Savitzky–Golay with ~40–60 m window, clamping local grade change) to remove DSM building-clutter spikes while preserving real hill profiles (Malabar Hill, Cumballa Hill, Worli Hill).
     - Anchor junction nodes to a shared weighted-average elevation across incident ground roads so intersections are coplanar.
     - Carve/flatten the terrain heightfield across each road's half-width (`width_m / 2 + 1.0 m` shoulder) to the smoothed centreline elevation minus a small `0.02 m` Z-bias (or render road ribbons at `+0.03 m` above flattened terrain), blending smoothly into the uncarved DEM over an `8–12 m` lateral cosine skirt.
   - **Bridges and flyovers (`bridge or layer > 0`):**
     - Exclude from terrain carving so ground underneath remains at DEM/ground-street elevation.
     - Compute bridge deck profile using `elevation_transition_start_m` and `elevation_transition_end_m` ramp lengths with target deck clearance `max(5.5 * layer, dem_underneath + 5.5)`.
   - **Tunnels (`tunnel or layer < 0`):**
     - Exclude from terrain carving; route tunnel floor beneath the surface DEM.
   - **Sea & shoreline clamping:**
     - Pixels strictly inside `water.parquet` sea/harbour polygons (excluding narrow creeks/inland ponds) are clamped to `0.0 m` MSL; coastal embankments (e.g. Marine Drive seawall) preserve a minimum `>= 1.5 m` deck step where roads border `sea`.

## Consequences

- M1 workers (`terrain-env` and `roads`) remain completely decoupled and independently deterministic.
- `make data-verify` validates true Copernicus GLO-30 elevation statistics (expected ~0–60 m for South Mumbai) without synthetic road-carving distortion.
- M2 tile baker (`256 m x 256 m` terrain heightfields + road ribbons + Rapier colliders) must implement the deterministic corridor carving and junction pinning using the frozen M1 outputs (`terrain.tif`, `roads.parquet`, `water.parquet`).
