.PHONY: verify dev build data-smoke data data-verify data-verify-smoke bench data-buildings-smoke data-buildings data-roads-smoke data-roads data-env-smoke data-env bake bake-smoke bake-fixture verify-e2e

-include pipeline/make/buildings.mk
-include pipeline/make/roads.mk
-include pipeline/make/terrain-env.mk
-include pipeline/make/validate.mk
-include pipeline/make/landmarks.mk
-include pipeline/make/tiler.mk

verify:
	pnpm --dir web run lint
	pnpm --dir web run format:check
	pnpm --dir web run typecheck
	pnpm --dir web run test
	uv --directory pipeline run ruff check .
	uv --directory pipeline run ruff format --check .
	uv --directory pipeline run pytest
	pnpm --dir web run build
	node scripts/check-bundle-size.mjs

dev:
	pnpm --dir web run dev

build:
	pnpm --dir web run build

bench: build
	node scripts/bench.mjs

data-smoke: data-buildings-smoke data-roads-smoke data-env-smoke

data: data-buildings data-roads data-env
