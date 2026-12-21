.PHONY: bake-fixture bake-smoke bake map-fixture map

bake-fixture:
	uv --directory pipeline run python -m sb_pipeline.tiler --city ../cities/mumbai.yaml --data-dir tests/fixtures/validate --out-dir ../web/public/world-fixture
	node scripts/compress-tiles.mjs web/public/world-fixture

bake-smoke:
	uv --directory pipeline run python -m sb_pipeline.tiler --city ../cities/mumbai.yaml --data-dir ../data/processed/smoke --out-dir ../web/public/world --scope smoke
	node scripts/compress-tiles.mjs web/public/world

bake:
	uv --directory pipeline run python -m sb_pipeline.tiler --city ../cities/mumbai.yaml --data-dir ../data/processed --out-dir ../web/public/world --scope full
	node scripts/compress-tiles.mjs web/public/world

map-fixture:
	uv --directory pipeline run python -m sb_pipeline.tiler.map_export --city ../cities/mumbai.yaml --data-dir tests/fixtures/validate --out-dir ../web/public/map --prefix fixture

map:
	uv --directory pipeline run python -m sb_pipeline.tiler.map_export --city ../cities/mumbai.yaml --data-dir ../data/processed --out-dir ../web/public/map --prefix world --gz-only
