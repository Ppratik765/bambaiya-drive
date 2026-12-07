# ADR-0001: Runtime & Pipeline Stack, Pinned Dependencies, and Schema Drift Checks

- **Status:** Accepted
- **Date:** 2026-12-08
- **Milestone:** M0

## Context

Milestone M0 establishes the monorepo, frozen data contracts (`contracts/`), Python offline pipeline package (`pipeline/`), and browser runtime (`web/`) for Bambaiya Drive. We need fast iteration, strict cross-language schema agreement, sub-600 KB gzipped main JS bundle size, and deterministic headless verification (`make verify` and `make bench`).

## Decisions

1. **Web Runtime (`web/`):**
   - **Bundler & language:** Vite 8 + TypeScript 5 (`strict: true`, `noUncheckedIndexedAccess: true`) managed with `pnpm` (`12.26.0`).
   - **3D Engine:** `three` pinned to exact version `0.187.0` with WebGL2 baseline, `SRGBColorSpace`, and `ACESFilmicToneMapping`.
   - **Physics:** `@dimforge/rapier3d-compat` pinned to exact version `0.21.0`, loaded lazily via dynamic `import()` in `web/src/physics/index.ts` (`initPhysics()`). Deferring WASM initialization keeps the M0 initial JS bundle well under the 600 KB gzip budget while allowing unit tests and M3 vehicle physics to use deterministic Rapier worlds.
   - **Quality & tests:** ESLint 10 (`typescript-eslint` `recommendedTypeChecked` + `eslint-config-prettier`), Prettier, and Vitest 5.

2. **Zero-Dependency Runtime Geo Projection (`web/src/core/geo.ts`):**
   - Rather than adding a runtime `proj4` dependency to `web/`, `web/src/core/geo.ts` implements the 4th-order Kruger/Karney WGS84 <-> UTM Zone 43N (`EPSG:32643`) forward and inverse projection in ~170 lines of pure TypeScript.
   - Accuracy is verified in `web/tests/geo.test.ts` against `pyproj` reference values in `contracts/examples/geo-sample-points.json` (agreement `< 0.01 m`, round-trip error `< 1 m`).

3. **Python Offline Pipeline (`pipeline/`):**
   - Managed with `uv` (`0.13.13`) targeting Python `>=3.11` (CPython `3.13.11` locally and in CI).
   - M0 dependencies are kept minimal: `pydantic>=2.10,<3`, `pyproj>=3.7,<4`, `pyyaml>=6.0,<7`, `jsonschema>=4.23,<5`, plus dev tools `pytest` and `ruff`. Heavy geospatial libraries (`duckdb`, `geopandas`, `rasterio`, `osmium`) are deferred until M1.

4. **Contract Drift Enforcement:**
   - `contracts/*.schema.json` (Draft 2020-12) is the single source of truth.
   - `pipeline/tests/test_contracts.py` verifies `Model.model_json_schema(by_alias=True)` recursively against every JSON Schema.
   - `web/tests/contracts.test.ts` uses the TypeScript Compiler API (`typescript`) to inspect exported AST types in `web/src/contracts/types.ts` and fail if any property name, optionality, nullability, or enum value drifts from `contracts/*.schema.json`.

5. **Windows Tooling & Headless Bench Notes:**
   - Local Windows environment installed `pnpm` (`npm install -g pnpm`), `uv` (`py -3.13 -m pip install --user uv`), and GNU Make (`winget install ezwinports.make`, GNU Make 4.4.1).
   - `scripts/bench.mjs` uses `playwright-core` driving system Chrome/Edge (or Chromium in Linux CI) with ANGLE/SwiftShader WebGL flags so headless WebGL2 benchmarking works without downloading redundant 400 MB browser binaries.

## Consequences

- `contracts/` is frozen after M0; any future schema change requires an ADR and synchronized updates to `pipeline/` Pydantic models and `web/` TypeScript interfaces (enforced automatically by `make verify`).
- `web/package.json` keeps runtime dependencies strictly to `three@0.187.0` and `@dimforge/rapier3d-compat@0.21.0`.
