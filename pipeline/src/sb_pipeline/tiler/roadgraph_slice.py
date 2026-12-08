"""Per-tile roadgraph.json slicer preserving traffic_side and contract validity."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from sb_pipeline.contracts import RoadGraph
from sb_pipeline.geo import world_to_tile


def slice_roadgraph_by_tile(
    roadgraph_data: dict[str, Any],
    tile_size_m: float = 256.0,
) -> dict[tuple[int, int], dict[str, Any]]:
    """Partition ``roadgraph.json`` edges and referenced nodes/signals/crossings per tile."""
    edges = roadgraph_data.get("edges", [])
    nodes_by_id = {str(n["id"]): n for n in roadgraph_data.get("nodes", [])}
    signals_by_node: dict[str, list[dict[str, Any]]] = {}
    for sig in roadgraph_data.get("signals", []):
        signals_by_node.setdefault(str(sig["node_id"]), []).append(sig)
    crossings_by_edge: dict[str, list[dict[str, Any]]] = {}
    for cx in roadgraph_data.get("crossings", []):
        crossings_by_edge.setdefault(str(cx["edge_id"]), []).append(cx)
    restrictions = roadgraph_data.get("turn_restrictions", [])

    tile_edges: dict[tuple[int, int], list[dict[str, Any]]] = {}
    for edge in edges:
        geom = edge.get("geometry") or []
        if len(geom) < 2:
            continue
        xs = [float(pt[0]) for pt in geom]
        zs = [float(pt[-1]) for pt in geom]
        tx_min, tz_min = world_to_tile(min(xs), min(zs), tile_size_m=tile_size_m)
        tx_max, tz_max = world_to_tile(max(xs), max(zs), tile_size_m=tile_size_m)
        for tx in range(tx_min, tx_max + 1):
            for tz in range(tz_min, tz_max + 1):
                tile_min_x = tx * tile_size_m
                tile_max_x = (tx + 1) * tile_size_m
                tile_min_z = tz * tile_size_m
                tile_max_z = (tz + 1) * tile_size_m
                # Check segment bbox overlap with tile
                touches = False
                for i in range(len(geom) - 1):
                    x0, z0 = float(geom[i][0]), float(geom[i][-1])
                    x1, z1 = float(geom[i + 1][0]), float(geom[i + 1][-1])
                    if (
                        max(x0, x1) >= tile_min_x
                        and min(x0, x1) <= tile_max_x
                        and max(z0, z1) >= tile_min_z
                        and min(z0, z1) <= tile_max_z
                    ):
                        touches = True
                        break
                if touches:
                    tile_edges.setdefault((tx, tz), []).append(edge)

    base_meta = {
        "version": int(roadgraph_data.get("version", 1)),
        "city_id": str(roadgraph_data.get("city_id", "mumbai")),
        "crs": str(roadgraph_data.get("crs", "EPSG:32643")),
        "traffic_side": str(roadgraph_data.get("traffic_side", "left")),
    }

    chunks: dict[tuple[int, int], dict[str, Any]] = {}
    for tile_key, t_edges in tile_edges.items():
        edge_ids = {str(e["id"]) for e in t_edges}
        node_ids: set[str] = set()
        for e in t_edges:
            node_ids.add(str(e["from_node"]))
            node_ids.add(str(e["to_node"]))

        t_nodes = [nodes_by_id[nid] for nid in sorted(node_ids) if nid in nodes_by_id]
        t_signals: list[dict[str, Any]] = []
        for nid in sorted(node_ids):
            t_signals.extend(signals_by_node.get(nid, ()))
        t_crossings: list[dict[str, Any]] = []
        for eid in sorted(edge_ids):
            t_crossings.extend(crossings_by_edge.get(eid, ()))
        t_restrictions = [
            tr
            for tr in restrictions
            if str(tr["from_edge"]) in edge_ids
            and str(tr["to_edge"]) in edge_ids
            and str(tr["via_node"]) in node_ids
        ]

        chunk = {
            **base_meta,
            "nodes": t_nodes,
            "edges": sorted(t_edges, key=lambda e: str(e["id"])),
            "signals": sorted(t_signals, key=lambda s: str(s["id"])),
            "crossings": sorted(t_crossings, key=lambda c: str(c["id"])),
            "turn_restrictions": sorted(t_restrictions, key=lambda r: str(r["id"])),
        }
        chunks[tile_key] = chunk
    return chunks


def write_roadgraph_chunk(path: Path, chunk: dict[str, Any], *, validate: bool = False) -> int:
    """Write a tile ``roadgraph.json`` file deterministically and return byte count."""
    if validate:
        RoadGraph.model_validate(chunk)
    text = json.dumps(chunk, separators=(",", ":"), ensure_ascii=False)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".json.part")
    try:
        tmp_path.write_text(text, encoding="utf-8")
        tmp_path.replace(path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
    return path.stat().st_size
