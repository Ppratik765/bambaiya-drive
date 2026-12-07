.PHONY: data-env-smoke data-env

data-env-smoke:
	uv --directory pipeline run python -m sb_pipeline.environment.cli --smoke

data-env:
	uv --directory pipeline run python -m sb_pipeline.environment.cli
