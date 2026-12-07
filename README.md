# Bambaiya Drive

A drivable Mumbai in the browser, generated from open geospatial data (OpenStreetMap, Overture Maps, Copernicus DEM, and Sentinel-2).

Inspired by [gtalisbon.vercel.app](https://gtalisbon.vercel.app) — built from scratch with original code, assets, and city identity.

See [docs/PLAN.md](docs/PLAN.md) for the full architecture and milestone roadmap, and [AGENTS.md](AGENTS.md) for repository rules.

## Prerequisites

- **Node.js** 22+ and **pnpm** 12+ (`web/`)
- **Python** 3.11+ and **uv** (`pipeline/`)
- **GNU Make** (`Makefile`)
- **Chrome / Chromium / Edge** (for headless `make bench`)

## Quickstart

```sh
# Install dependencies
pnpm --dir web install
uv --directory pipeline sync

# Run full lint, format, typecheck, unit tests, production build, and bundle-size budget check
make verify

# Launch the local M0 placeholder 3D scene (WASD + mouse look, Shift for speed, Q/E vertical)
make dev

# Run the scripted 20-second ?bench fly-through and print frame-time percentiles
make bench
```

## Makefile Targets

| Target | Purpose | Status in M0 |
|---|---|---|
| `make verify` | Lint, format check, typecheck, web & pipeline tests, build, 600 KB gzip budget check | Implemented |
| `make dev` | Start Vite dev server for `web/` | Implemented |
| `make build` | Production Vite build | Implemented |
| `make bench` | Build and run 20 s headless `?bench` fly-through (`p50`/`p95`/`p99` ms) | Implemented |
| `make data-smoke` | Run pipeline on ~1 km2 smoke bbox | Stub (`M1`) |
| `make data` | Run pipeline on full v1 Mumbai slice | Stub (`M1`) |
| `make data-verify` | Validate processed datasets and generate QA report | Stub (`M1`) |

## Repository Structure

```text
cities/      Mumbai configuration, landmarks, areas, and redaction zones
contracts/   Frozen JSON Schemas, examples, and tile/binary conventions
pipeline/    Python offline data pipeline & contract/geo validation
web/         Vite + TypeScript + Three.js + Rapier browser runtime
scripts/     Bundle-size gate and headless ?bench runner
assets/      Source models/textures/audio and ASSETS.md provenance log
data/        Gitignored raw/processed data + tracked SOURCES.yaml log
docs/        PLAN.md, SWARM_PROMPTS.md, ADRs, milestone status, open questions
```
