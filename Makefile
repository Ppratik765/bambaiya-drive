.PHONY: verify dev build data-smoke data data-verify data-verify-smoke bench data-buildings-smoke data-buildings data-roads-smoke data-roads data-env-smoke data-env bake bake-smoke bake-fixture verify-e2e env-sync env-data

-include pipeline/make/buildings.mk
-include pipeline/make/roads.mk
-include pipeline/make/terrain-env.mk
-include pipeline/make/validate.mk
-include pipeline/make/landmarks.mk
-include pipeline/make/tiler.mk

env-sync:
	node scripts/env/sync-env.mjs

env-data:
	node scripts/env/build-env-data.mjs --lat 18.955 --lon 72.83 --size 12

verify:
	pnpm --dir web run lint
	pnpm --dir web run format:check
	pnpm --dir web run typecheck
	pnpm --dir web run test
	uv --directory pipeline run ruff check .
	uv --directory pipeline run ruff format --check .
	uv --directory pipeline run pytest
	node scripts/env/sync-env.mjs
	pnpm --dir web run build
	node scripts/check-bundle-size.mjs

dev: env-sync
	pnpm --dir web run dev

build: env-sync
	pnpm --dir web run build

bench: build
	node scripts/bench.mjs

data-smoke: data-buildings-smoke data-roads-smoke data-env-smoke

data: data-buildings data-roads data-env
