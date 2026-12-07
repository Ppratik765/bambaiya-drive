.PHONY: data-roads-smoke data-roads

data-roads-smoke:
	uv --directory pipeline run python -m sb_pipeline.roads --city cities/mumbai.yaml --smoke

data-roads:
	uv --directory pipeline run python -m sb_pipeline.roads --city cities/mumbai.yaml
