"""Roads, rail, navigation graph, and street-lamp extraction pipeline."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from sb_pipeline.roads.config import RoadsRunPaths, expand_bbox_deg, load_city_config
from sb_pipeline.roads.extract import build_rail_gdf, build_roads_gdf, extract_from_pbf
from sb_pipeline.roads.graph import build_road_graph, compute_connectivity_report
from sb_pipeline.roads.lamps import build_lamps_gdf
from sb_pipeline.roads.osm_fetch import obtain_osm_extract


@dataclass(frozen=True, slots=True)
class RoadsPipelineSummary:
    """Measured output counts and connectivity metrics from a pipeline run."""

    roads_count: int
    rail_count: int
    graph_nodes: int
    graph_edges: int
    signals: int
    crossings: int
    turn_restrictions: int
    lamps_count: int
    largest_component_share: float
    largest_scc_share: float
    total_drivable_length_m: float
    passes_connectivity: bool
    out_dir: Path


def run_roads_pipeline(
    city_path: str | Path,
    *,
    smoke: bool = False,
    out_dir: Path | None = None,
    pbf_path: Path | None = None,
    margin_m: float = 450.0,
) -> RoadsPipelineSummary:
    """Execute the full roads, rail, roadgraph, and street-lamps pipeline."""
    city, repo_root = load_city_config(city_path)
    paths = RoadsRunPaths.for_run(repo_root, smoke=smoke, out_dir=out_dir)
    paths.out_dir.mkdir(parents=True, exist_ok=True)

    target_bbox = city.smoke_bbox if smoke else city.bbox
    fetch_bbox = expand_bbox_deg(target_bbox, margin_m=margin_m)
    resolved_pbf = (
        pbf_path.resolve()
        if pbf_path is not None
        else obtain_osm_extract(paths.raw_osm_dir, fetch_bbox, tag="smoke" if smoke else "v1")
    )

    extracted = extract_from_pbf(
        resolved_pbf,
        target_bbox,
        crs=city.crs,
        margin_m=margin_m,
    )

    roads_gdf = build_roads_gdf(extracted, crs=city.crs)
    rail_gdf = build_rail_gdf(extracted, crs=city.crs)
    graph = build_road_graph(extracted, city)
    connectivity = compute_connectivity_report(graph, threshold=0.95)
    lamps_gdf = build_lamps_gdf(extracted, roads_gdf, city)

    roads_gdf.to_parquet(paths.roads_parquet, index=False)
    rail_gdf.to_parquet(paths.rail_parquet, index=False)
    lamps_gdf.to_parquet(paths.lamps_parquet, index=False)

    graph_payload: dict[str, Any] = graph.model_dump()
    paths.roadgraph_json.write_text(
        json.dumps(graph_payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    paths.connectivity_json.write_text(
        json.dumps(connectivity, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    return RoadsPipelineSummary(
        roads_count=len(roads_gdf),
        rail_count=len(rail_gdf),
        graph_nodes=len(graph.nodes),
        graph_edges=len(graph.edges),
        signals=len(graph.signals),
        crossings=len(graph.crossings),
        turn_restrictions=len(graph.turn_restrictions),
        lamps_count=len(lamps_gdf),
        largest_component_share=float(connectivity["largest_component_share"]),
        largest_scc_share=float(connectivity["largest_scc_share"]),
        total_drivable_length_m=float(connectivity["total_drivable_length_m"]),
        passes_connectivity=bool(connectivity["passes_threshold"]),
        out_dir=paths.out_dir,
    )


__all__ = ["RoadsPipelineSummary", "run_roads_pipeline"]
