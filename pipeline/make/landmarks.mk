.PHONY: data-landmarks report-landmarks report-realism

data-landmarks:
	uv --directory pipeline run python -m sb_pipeline.landmarks resolve --city ../cities/mumbai.yaml --processed-dir ../data/processed --scope full

report-landmarks:
	uv --directory pipeline run python -m sb_pipeline.landmarks report --city ../cities/mumbai.yaml --processed-dir ../data/processed --scope full

report-realism:
	uv --directory pipeline run python -m sb_pipeline.landmarks realism --city ../cities/mumbai.yaml --processed-dir ../data/processed --scope full
