# AGENTS.md: rules for every agent working on this repo

Project: "Bambaiya Drive", a drivable Mumbai in the browser, built from open data. Read `docs/PLAN.md` before doing anything. If this file and the plan disagree, this file wins for day-to-day rules and the plan wins for product scope. Anything unclear goes into `docs/questions.md` (do not guess on product or legal questions).

## 1. Commands (the only definition of "done")

```
make verify        # lint + typecheck + unit tests (web + pipeline) + build + size budgets
make dev           # run the web app locally
make build         # production build
make data-smoke    # run the pipeline on a ~1 km2 test bbox (fast)
make data          # full v1 slice (slow, needs network)
make data-verify   # validate processed data + write data/reports/*.html
make bench         # scripted fly-through, prints frame-time percentiles and GPU memory
```

If a tool is missing (pnpm, uv, osmium, gltfpack), install it or fall back to a documented alternative and record the choice in `docs/decisions/`. Never mark work complete unless the relevant command above exits 0 and you have pasted its tail into the status file.

## 2. Repo map and ownership

- `contracts/` shared schemas. **Frozen after M0.** Do not edit. If one is wrong, write the problem to `docs/questions.md` and continue with the closest valid output.
- `pipeline/` Python data pipeline. `web/` Vite + TypeScript + three.js app. `cities/` city configs. `assets/` source assets. `data/` gitignored raw/processed data plus tracked `SOURCES.yaml`.
- In a swarm, each worker owns only the paths listed in its brief. Never edit another worker's paths. Shared files (`Makefile`, `package.json`, `pyproject.toml`) are append-only edits by the coordinator at integration time; workers propose changes in their status notes.

## 3. Hard rules

1. **No "GTA", no Rockstar assets, fonts, logos or HUD imitation.** Original name and look only.
2. **Do not copy the Lisbon reference game** (code, models, textures, text, logos). Behaviour only.
3. **Every dataset** used must be listed in `data/SOURCES.yaml` with version, URL, licence and attribution string. No dataset, no commit.
4. **Every asset** (model, texture, audio, font) must be logged in `assets/ASSETS.md` with source, licence, date, and (if generated) tool and prompt. No unknown-licence assets.
5. **No secrets in the repo.** API keys go in `.env` (gitignored) with `.env.example` documenting names only.
6. **Sensitive content:** no State Emblem of India anywhere; no real people; no political, religious, caste or community jokes; no real brand logos on hoardings (fictional brands); defence/restricted sites follow `cities/mumbai/redact.yaml`; no international or disputed borders in any UI.
7. **Left-hand traffic.** `traffic_side: left` is read from the city config. Never hard-code right-hand assumptions.
8. **Determinism.** Pipeline outputs are reproducible from pinned inputs. Randomness is seeded from stable ids.
9. **Network politeness.** Identify with a user agent, respect rate limits (Overpass: at most 1 request per 2 s), cache everything in `data/raw`, make fetch steps idempotent.

## 4. Performance rules (web)

- No per-building or per-prop draw calls. Merge per tile per material group or instance.
- No allocations in per-frame code paths (reuse vectors/matrices/arrays).
- All GPU resources have an owner and are disposed on tile eviction. Add or keep a leak test.
- Decode and parse in workers; main-thread upload budget about 2 ms per frame.
- Textures: KTX2 for anything non-trivial. Geometry: glTF + meshopt. Keep the budgets in PLAN section 5.8 visible in the debug overlay.
- Never block startup on the full world; the first controllable frame needs only core tiles and one vehicle.

## 5. Code standards

- TypeScript strict, ESLint, Prettier, vitest. Python 3.11+, ruff, pytest, type hints on public functions.
- Small modules, clear names, no giant files. Public functions have docstrings or JSDoc.
- Tests for logic that can silently be wrong: coordinate transforms, tile addressing, lane/side logic, LRU eviction, height fallbacks, schema validation.
- Commit messages: `type(scope): summary` (feat, fix, perf, data, docs, test, chore). Small commits.

## 6. Swarm etiquette

- Work on your own branch/working copy: `swarm/<milestone>-<worker>`. Commit before you finish; unintegrated work is lost if a worker is killed.
- Post on the board when you finish a task, hit a blocker, or need a contract question answered. Keep messages short and factual.
- Verifiers: run the real command, read the real diff, and report concrete failing output. Do not approve on vibes.
- The coordinator integrates, resolves conflicts, runs the full verify, and writes `docs/status/<milestone>.md` (template in `docs/SWARM_PROMPTS.md`).
- If you are about to run out of quota, commit and write a handoff note in your branch (`docs/handoff-<worker>.md`) listing what is done and what is next.

## 7. Definition of done for any task

1. Code merged on the integration branch with the relevant `make` command green.
2. Tests added or updated.
3. `SOURCES.yaml` / `ASSETS.md` updated if data or assets changed.
4. Notes recorded in the status file, including measured numbers (sizes, counts, frame times), not adjectives.
5. Open questions written to `docs/questions.md`.
