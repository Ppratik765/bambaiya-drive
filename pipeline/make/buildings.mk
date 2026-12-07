.PHONY: data-buildings-smoke data-buildings

data-buildings-smoke:
	uv --directory pipeline run python -m sb_pipeline.buildings --city ../cities/mumbai.yaml --scope smoke --out-dir ../data/processed/smoke --raw-dir ../data/raw/overture

data-buildings:
	uv --directory pipeline run python -m sb_pipeline.buildings --city ../cities/mumbai.yaml --scope full --out-dir ../data/processed --raw-dir ../data/raw/overture
