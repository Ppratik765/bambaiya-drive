.PHONY: data-verify data-verify-smoke

data-verify-smoke:
	uv --directory pipeline run python -m sb_pipeline.validate --mode smoke

data-verify:
	uv --directory pipeline run python -m sb_pipeline.validate --mode full
