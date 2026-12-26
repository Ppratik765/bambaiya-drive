# ADR-0012: Vertical Alignment Between `flyaroundbkk` and Rapier Physics

Status: Accepted (M7E Phase A)
Date: 2026-12-26

## Context

In M7E env mode, `flyaroundbkk` renders Mumbai on a **flat ground plane (`y = 0`)**, while Bambaiya Drive's processed terrain (`data/processed/terrain.tif`, `1548 × 751` px) spans **`-15.67 m` to `+72.75 m`** (`p50 = 0.0 m`, `p95 = 19.04 m`), driven by Malabar Hill, Cumballa Hill, and Kemps Corner slopes. Without vertical alignment, cars on hills would float or sink up to `~20–73 m` relative to the rendered road plane, and building colliders (`base_y = cent_y + min_height_m - 0.5` in `water_collider_mesh.py`) would hover above `y = 0`.

Simultaneously, `flyaroundbkk` **does** elevate bridges, flyovers, and railway viaducts natively via road elevation tables (`rf & 4`, `rh` in `1/4 m` units). We inspected `third_party/flyaroundbkk/pipeline/roads.py`, `third_party/flyaroundbkk/js/worker.js`, `third_party/flyaroundbkk/.work/mumbai/roads.parquet`, and `data/processed/roads.parquet` to align physics decks within `0.5 m` of the visible decks.

## Road & Bridge Elevation Logic in `flyaroundbkk`

From `pipeline/roads.py`:
- Target deck heights per OSM `level_rules` value: `LEVEL = [0, 7.6, 14, 20.5, 27, 33]` m.
- `climb(L)` merges nodes rounded to `0.5 m`, marks street-touching ends (`low <= 0`) as ground, runs Dijkstra along raised segments to compute distance to ground, caps height by ramp slope **`5.5%`** (roads) / **`3.0%`** (rail), then runs **60 Laplacian smoothing iterations** (`0.5 * H + 0.5 * min(side @ H / total, H + 4)`).
- Rail decks (`class >= 8`) enforce `max(want, 11) - 1.5`.
- Tunnels (`is_tunnel`) are stripped before export.

From `js/worker.js` and `pipeline/FORMAT.md`:
- When `rf & 4` is set, road vertices include `rh` stored as integer **`1/4 m`** units (`h[j] = T.rh[rh++] / 4`).
- Measured quantization error (`|h - round(h * 4) / 4|`) across all `159` raised Mumbai lines (`h > 0.3 m`, out of `378` lines with `rf & 4`): **`max = 0.1249 m`**, **`p95 = 0.1000 m`**.
- Road surface transitions: flat strip rendered for `y <= 0.9 m` (`Math.max(0, y)`); elevated deck box-girder ribbon rendered for `y > 0.3 m` with deck thickness `1.5 m` (roads) / `1.7 m` (rail) and parapet `0.95 m` (roads) / `1.1 m` (rail).

### Measured Elevations: Key Mumbai Flyovers & Approaches

| Structure | BKK `roads.parquet` lines | `h_max` (m) | `rh_max` (`1/4 m`) | `\|rh - h\|` (m) | Processed `roads.parquet` |
| --- | --- | ---: | ---: | ---: | --- |
| **Kemps Corner Flyover NB** | `line#1226` (`cls=2`, `len=226 m`) | `2.65` | `2.75` | `0.10` | `Kemps Corner Flyover` (`layer=1`, `len=166.5 m`) |
| **Kemps Corner Flyover SB** | `line#1270` (`cls=2`, `len=347 m`) | `2.09` | `2.00` | `0.09` | `Kemps Corner Flyover` (`layer=1`, `len=156.0 m`) |
| **J.J. Flyover** | `line#11005`, `#11027` (`len=2,437 / 2,130 m`) | `7.60` | `7.50` | `0.10` | `J. J. Flyover` / `J.J. Flyover` (`layer=1`) |
| **Worli Coastal Road L1 Ramps** | `line#2165`, `#2364`, `#2397`, `#2871` | `7.60` | `7.50` | `0.10` | `Mumbai Coastal Road - Phase I` (`layer=1`) |
| **Worli Coastal Road L2 Ramp** | `line#2374` (`len=813 m`) | `14.00` | `14.00` | `0.00` | `Mumbai Coastal Road - Phase I` (`layer=2`) |
| **Haji Ali Coastal Road L4** | `line#2410` (`len=625 m`) | `27.00` | `27.00` | `0.00` | `motorway_link` (`layer=4`) |
| **Rajiv Gandhi Sea Link South** | `class=0` (`4` lines, `med=11.93 m`) | `14.00` | `12.00` (med) | `0.07` | `Rajiv Gandhi Sea Link` (`layer=1`, `len=2,544 m`) |

*Why Kemps Corner is only `2.09–2.65 m` high:* its OSM bridge spans are short (`~156–166 m`), so Dijkstra ground distance at midspan is `~80 m`, capped by `5.5%` ramp slope (`~4.4 m`) and smoothed down by 60 iterations to `2.09–2.65 m` above the flat `y = 0` plane.

*Pipeline collider note:* `pipeline/src/sb_pipeline/tiler/water_collider_mesh.py` currently emits only the `16 × 16` terrain grid (`collider_ground_t_*`) and buildings (`collider_buildings_t_*`); elevated road deck geometry is currently only in `roads_glb`, not in `collider_glb`.

## Decision

1. **Accept flat ground (`y = 0`) in env mode** (including Malabar Hill, Cumballa Hill, and Kemps Corner base terrain). In `?env=off` fallback mode, `setEnvFlatMode(false)` preserves the real DEM heights unchanged.
2. **Add `setEnvFlatMode(enabled, deckOverrides?)` / `isEnvFlatMode()` on `PhysicsWorld`** (`web/src/physics/physicsWorld.ts` + `web/src/physics/envGroundAlign.ts`):
   - Non-bridge ground collider vertices flatten cleanly to `y = 0` without mutating source `TileColliderData` buffers.
   - Building collider vertices shift vertically by `-groundY(lx, lz)` sampled from the original tile terrain mesh so buildings on hills remain seated on `y = 0` instead of floating.
   - Elevated bridge/flyover decks matching `MUMBAI_ENV_DECK_OVERRIDES` keep or map deck elevation to `quantizeDeckHeightRh(h)` (`targetY`), keeping alignment within **`<= 0.125 m`** (strictly inside the **`0.5 m`** budget) of `flyaroundbkk`'s visible `rh` decks.
   - Ground directly underneath a bridge (`sourceY < minSourceY`) remains at `y = 0` so vehicles can pass beneath flyovers.
   - `BridgeDeckOverride.spawnDeckSlab` optionally spawns static Rapier deck slabs in `groundColliderHandles` for testing/overrides when `collider_glb` lacks bridge deck trimeshes.
3. **Vehicle & on-foot spawn alignment (`web/src/vehicles/`):**
   - Standardize static wheel-contact clearance at `VEHICLE_GROUND_CLEARANCE_M = 0.72` (matches chassis wheel connection `connY = -0.1`, `restLength = 0.34`, `wheelRadius = 0.32`, minus `~0.04 m` static spring sag).
   - When `isEnvFlatMode()` is active, `ParkedTaxiManager.snapToGround` and `PlayerSessionController.enterTaxiEntry` raycast from `Math.max(y + 3.5, 4.0)` instead of `120 m`/`80 m`, preventing under-bridge parked taxis from snapping onto overhead decks.
   - `teleportTo` falls back to `y = 0.72` (driving) / `y = 0` (on-foot) when tiles are not yet streamed.

## Consequences

- Zero terrain float/sink in env mode across all tiles, including Malabar Hill and Kemps Corner.
- Vehicles rest cleanly at `y = 0` (or exact `rh` deck height on flyovers) with no drop bounce.
- `?env=off` remains 100% unchanged; toggling `setEnvFlatMode` rebuilds active Rapier colliders cleanly without mutating decoded tile buffers.
- Full drivable multi-level flyover decks (curved ramps for Coastal Road interchange and Kemps Corner) will require exporting `roads_bridge_deck_*` into `collider_glb` in a later pipeline pass (tracked as follow-up; `MUMBAI_ENV_DECK_OVERRIDES` currently sets `spawnDeckSlab: false` on coarse AABBs to avoid blocking ground streets under curved ramps).
