# ADR-0008: M7 Art Pass Additive Vertex Attributes, Procedural Atlases, and Model Overrides

- **Status:** Accepted
- **Date:** 2026-12-24
- **Milestone:** M7 (Art Pass)

## Context

`contracts/tile-conventions.md`, `contracts/tile-manifest.schema.json`, and all other JSON Schemas in `contracts/` were frozen at M0. Milestone M7 upgrades visual realism across ground, sea, facades, landmarks, props, signage, vehicles, and pedestrians while keeping draw calls low (`< 250` at Low), textures compact (`< 160 MB` Low / `< 256 MB` High), zero native KTX2 toolchains on Windows, and the main JS bundle `< 600 KB` gzip.

Following the additive precedent established by `_HEIGHT_SOURCE` in [ADR-0006](ADR-0006-tile-compression-and-macrocolor.md), M7 extends glTF tile meshes strictly through **additive custom vertex attributes** and **procedural WebP/PNG atlases** without altering any frozen contract schema.

## Decisions

1. **Generic Additive glTF Attribute Pass-Through (`web/src/world/`):**
   - `tileBinaryDecoders.ts` decodes any additional `_*` or `COLOR_0` float accessor (`SCALAR`, `VEC2`, `VEC3`, `VEC4`) into `extraAttributes` on `DecodedPrimitive`, transfers backing buffers zero-copy through `tileDecodeWorker.ts`, and attaches them onto `THREE.BufferGeometry` in `tileManager.ts`.
   - This decouples future pipeline layers from hard-coded decoder edits and preserves full compatibility with older tiles missing these attributes (shaders fall back safely to sensible defaults when an attribute is absent or zero).

2. **Additive Vertex Attributes (M7):**
   - **Terrain (`l0_terrain.glb`, `l1_terrain.glb`):**
     - `_GROUND_CLASS` (`FLOAT` scalar, `0..7`): `0=built_up`, `1=park_grass`, `2=maidan_turf`, `3=beach_sand`, `4=wet_sand`, `5=plaza_paved`, `6=rail_ballast`, `7=industrial_dirt`.
     - `_GROUND_BLEND` (`FLOAT` `VEC4`): soft blend weights `(grass, sand, paved, industrial_dirt)` interpolated smoothly across tile boundaries.
     - `_SHORE_DIST` (`FLOAT` scalar, metres): signed/clamped distance to the nearest `water.parquet` shoreline (`0` at tide line, positive inland/offshore) used for wet-sand darkening.
     - `_BASE_AO` (`FLOAT` scalar, `0..1`): fake ambient occlusion factor (`1.0` open sky, darkened near building footprints and under bridge/flyover decks).
   - **Sea / Water (`l0_water.glb`):**
     - `_SHORE_DIST` (`FLOAT` scalar, metres): distance to nearest land/coastline polygon for murky coastal tint, depth gradient, and animated shoreline foam.
   - **Buildings (`l0_buildings.glb`, `l1_buildings.glb`):**
     - `_STOREY_COUNT` (`FLOAT` scalar): estimated storey count (`max(1, round(height_m / floor_h))`) used by facade shaders.
     - `_GROUND_FLOOR` (`FLOAT` scalar, `0.0 | 1.0`): flags lower ground-floor wall band (`y - min_height <= 4.2 m`) for shopfront shutters, awnings, and Phase B signage slots.
     - `_FACADE_WIDTH` (`FLOAT` scalar, metres): horizontal run length of the wall segment for crisp non-stretched window bay repeats and Art Deco corner rounding.
     - `_BASE_AO` (`FLOAT` scalar, `0..1`): vertical base-darkening gradient for grounded contact shadowing without real-time point lights.

3. **Procedural Mip-Mapped WebP/PNG Atlases:**
   - All M7 atlases are generated deterministically by Node scripts under `scripts/assets/` and committed under `web/public/textures/`:
     - Ground detail atlas (`<= 1024x1024`, mip-mapped PNG/WebP)
     - Facade & detail atlases (at most 2 atlases, `<= 2048x2048` each, mip-mapped PNG/WebP) covering Art Deco, Victorian Gothic, Chawl/informal, Mid-rise concrete, High-rise glass, plus emissive night window mask.
   - All loaded textures are included in `TileStreamStats.gpuTextureMb` accounting.

4. **Model Override Slot (`assets/models/overrides/`):**
   - Every code-generated landmark, prop, vehicle, or character GLB checks for an optional override at `assets/models/overrides/<name>.glb` (documented in [assets/models/overrides/README.md](../../assets/models/overrides/README.md)). If present, the loader prefers the override; otherwise it loads the deterministic procedural GLB.

## Consequences

- Zero changes to frozen `contracts/*.schema.json` or `contracts/tile-conventions.md`.
- Zero native C++/KTX2 CLI requirements on Windows or CI.
- Existing tiles remain loadable via safe attribute defaults during incremental baking.
