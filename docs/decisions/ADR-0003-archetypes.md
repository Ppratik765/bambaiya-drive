# ADR-0003: Deterministic Building Archetype and Roof Classifier

- **Status:** Accepted
- **Date:** 2026-12-08
- **Milestone:** M1

## Context

The 3D runtime (`web/`) merges building geometry per tile per material group and renders procedural facades and roofs keyed by `archetype` and `roof` (`contracts/buildings.schema.json`). We need a deterministic rules-based classifier that produces valid enum values across Mumbai's distinct neighbourhoods (Art Deco Marine Drive, Victorian Gothic Fort, Chawls in Girgaon, High-rises in Nariman Point/Lower Parel/Worli, Industrial mills, Informal settlements, Heritage landmarks, and Religious sites) without non-deterministic randomness.

## Decisions

### 1. Archetype Priority Rules

Classification evaluates each building in deterministic priority order:

1. **Redaction override (`redact.yaml`)**: applied post-classification; any building intersecting an `anonymous_block` zone is forced to `archetype = "generic"`, `name = null`, `is_landmark_id = null`, with place linkages cleared.
2. **Linked landmarks (`is_landmark_id`)**: `"religious"` if landmark id/tokens indicate a religious site (e.g. `haji-ali-dargah`), otherwise `"heritage_landmark"`.
3. **Explicit semantic tokens** (across `class`, `subtype`, `name`, and linked Overture place `category`):
   - Religious tokens (`religious`, `temple`, `mandir`, `mosque`, `masjid`, `dargah`, `church`, `cathedral`, `chapel`, `synagogue`, `gurudwara`, `agairy`, `shrine`) -> `"religious"`.
   - Industrial tokens (`industrial`, `warehouse`, `factory`, `mill`, `manufacturing`, `workshop`, `depot`, `power_plant`, `substation`) -> `"industrial"`.
4. **Morphology & scale rules**:
   - Small outbuildings (`kiosk`, `shed`, `garage`, `hut`, `outbuilding`, `roof`) or tiny low structures (`footprint_area_m2 < 30` and `height_m <= 6.5`), or dense low footprints (`footprint_area_m2 < 45` and `height_m <= 7.5`) in areas with `informal` prior or outside any area -> `"informal"`.
   - Towers (`height_m >= 32.0`, or `height_m >= 24.0` in areas where `highrise_glass` prior >= 0.40) -> `"highrise_glass"`.
   - Explicit `"chawl"` name token -> `"chawl"`.
5. **Neighbourhood prior sampling (`areas.yaml`)**:
   - Filter `archetype_priors` in the containing `areas.yaml` polygon by physical plausibility (`highrise_glass` requires `height_m >= 18`; `informal` requires `height_m <= 12` and `area <= 120`; `industrial` and `chawl` require `height_m <= 22`; `art_deco` and `victorian_gothic` require `6 <= height_m <= 45`; `heritage_landmark` requires `area >= 120` and `height_m >= 8`; `religious` is only assigned via explicit semantic tokens).
   - Select deterministically using `(seed % 10000) / 10000.0` against the sorted cumulative normalized weights.
6. **Fallback**: `height_m >= 28` -> `"highrise_glass"`, `height_m >= 10` -> `"midrise_concrete"`, else `"generic"`.
7. **Building parts (`building_parts.parquet`)**: inherit their parent `building_id`'s `archetype` when linked so multi-part landmarks and towers stay visually unified.

### 2. Roof Classifier

1. Use Overture's explicit `roof_material` (`tarpaulin` -> `"tarp"`, `corrugated`/`metal` -> `"corrugated"`) and `roof_shape` (`flat`/`skillion` -> `"flat"`, `gabled`/`saltbox`/`sawtooth` -> `"gabled"`, `hipped`/`half-hipped`/`pyramidal`/`mansard` -> `"hipped"`, `dome`/`onion` -> `"dome"`, `round`/`gambrel` -> `"corrugated"`) when present.
2. Otherwise assign deterministic archetype defaults:
   - `religious`: `"gabled"` for Christian churches/chapels, `"dome"` otherwise.
   - `heritage_landmark`: `"dome"` for palaces/termini, `"hipped"` otherwise.
   - `victorian_gothic`: `"gabled"` or `"hipped"` by `seed % 2`.
   - `chawl`: `"corrugated"`, `"hipped"`, or `"flat"` by `seed % 3`.
   - `informal`: `"tarp"` (1/3) or `"corrugated"` (2/3) by `seed % 3`.
   - `industrial`: `"gabled"` if `area >= 600 m^2`, else `"corrugated"`.
   - `art_deco`, `midrise_concrete`, `highrise_glass`, `generic`: `"flat"`.

## Consequences

- All 10 `archetype` and 6 `roof` enum values in `contracts/buildings.schema.json` are generated deterministically from stable IDs and explicit rules.
- Neighbourhood character (e.g. Art Deco along Marine Drive, Victorian Gothic in Fort, High-rise glass in Nariman Point/Lower Parel, Chawls in Girgaon) matches `cities/mumbai/areas.yaml`.
