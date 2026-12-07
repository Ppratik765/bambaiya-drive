.PHONY: verify dev build data-smoke data data-verify bench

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

data-smoke:
	@echo data-smoke: not implemented in M0 - scheduled for M1

data:
	@echo data: not implemented in M0 - scheduled for M1

data-verify:
	@echo data-verify: not implemented in M0 - scheduled for M1
