"""Lane-level directed road graph builder with left/right traffic awareness."""

from __future__ import annotations

import math
from collections import defaultdict
from dataclasses import dataclass
from typing import Any

from sb_pipeline.contracts import (
    CityConfig,
    Crossing,
    RoadEdge,
    RoadGraph,
    RoadNode,
    TrafficSide,
    TrafficSignal,
    TurnRestriction,
)
from sb_pipeline.geo import latlon_to_utm, utm_to_local
from sb_pipeline.roads.defaults import stable_seed_u32
from sb_pipeline.roads.extract import OsmExtractedData, RawRoadWay

NodeKey = tuple[str, int | str]


@dataclass(frozen=True, slots=True)
class _WaySegment:
    osm_id: int
    from_key: NodeKey
    to_key: NodeKey
    pts_local_xz: tuple[tuple[float, float], ...]
    road: RawRoadWay


def _clip_segment_to_box(
    p0: tuple[float, float],
    p1: tuple[float, float],
    bounds: tuple[float, float, float, float],
) -> tuple[tuple[float, float], tuple[float, float], bool, bool] | None:
    """Liang-Barsky clip of segment ``p0 -> p1`` against ``(minx, miny, maxx, maxy)``."""
    minx, miny, maxx, maxy = bounds
    x0, y0 = p0
    x1, y1 = p1
    dx = x1 - x0
    dy = y1 - y0
    t0, t1 = 0.0, 1.0

    for p, q in (
        (-dx, x0 - minx),
        (dx, maxx - x0),
        (-dy, y0 - miny),
        (dy, maxy - y0),
    ):
        if p == 0.0:
            if q < 0.0:
                return None
        else:
            r = q / p
            if p < 0.0:
                if r > t1:
                    return None
                if r > t0:
                    t0 = r
            else:
                if r < t0:
                    return None
                if r < t1:
                    t1 = r

    c0 = (x0 + t0 * dx, y0 + t0 * dy)
    c1 = (x0 + t1 * dx, y0 + t1 * dy)
    return c0, c1, t0 > 0.0, t1 < 1.0


def _clip_road_to_utm_box(
    road: RawRoadWay,
    bounds: tuple[float, float, float, float],
) -> list[tuple[tuple[NodeKey, ...], tuple[tuple[float, float], ...]]]:
    """Split a road way into contiguous runs lying inside ``bounds``."""
    runs: list[tuple[list[NodeKey], list[tuple[float, float]]]] = []
    cur_keys: list[NodeKey] = []
    cur_pts: list[tuple[float, float]] = []

    for idx in range(len(road.coords_utm) - 1):
        p0 = road.coords_utm[idx]
        p1 = road.coords_utm[idx + 1]
        k0: NodeKey = ("osm", road.node_ids[idx])
        k1: NodeKey = ("osm", road.node_ids[idx + 1])

        clipped = _clip_segment_to_box(p0, p1, bounds)
        if clipped is None:
            if len(cur_keys) >= 2:
                runs.append((cur_keys, cur_pts))
            cur_keys = []
            cur_pts = []
            continue

        c0, c1, trimmed_start, trimmed_end = clipped
        start_key: NodeKey = ("bnd", f"{road.osm_id}-{idx}-s") if trimmed_start else k0
        end_key: NodeKey = ("bnd", f"{road.osm_id}-{idx}-e") if trimmed_end else k1

        if not cur_keys:
            cur_keys = [start_key, end_key]
            cur_pts = [c0, c1]
        else:
            if trimmed_start or cur_keys[-1] != start_key:
                if len(cur_keys) >= 2:
                    runs.append((cur_keys, cur_pts))
                cur_keys = [start_key, end_key]
                cur_pts = [c0, c1]
            else:
                cur_keys.append(end_key)
                cur_pts.append(c1)

        if trimmed_end:
            if len(cur_keys) >= 2:
                runs.append((cur_keys, cur_pts))
            cur_keys = []
            cur_pts = []

    if len(cur_keys) >= 2:
        runs.append((cur_keys, cur_pts))

    return [(tuple(ks), tuple(ps)) for ks, ps in runs]


def _polyline_length_2d(pts: list[tuple[float, float]] | tuple[tuple[float, float], ...]) -> float:
    total = 0.0
    for i in range(len(pts) - 1):
        dx = pts[i + 1][0] - pts[i][0]
        dz = pts[i + 1][1] - pts[i][1]
        total += math.hypot(dx, dz)
    return total


def _offset_polyline_xz(
    pts_xz: tuple[tuple[float, float], ...],
    offset_m: float,
    traffic_side: TrafficSide,
) -> list[tuple[float, float]]:
    """Offset a polyline in ``(x east, z south)`` laterally toward ``traffic_side``."""
    if abs(offset_m) < 1e-6:
        return list(pts_xz)

    # In (x east, z south): left normal of tangent (tx, tz) is (tz, -tx); right is (-tz, tx).
    side_sign = 1.0 if traffic_side == "left" else -1.0
    n = len(pts_xz)
    out: list[tuple[float, float]] = []

    for i in range(n):
        t_in = None
        t_out = None
        if i > 0:
            dx = pts_xz[i][0] - pts_xz[i - 1][0]
            dz = pts_xz[i][1] - pts_xz[i - 1][1]
            L = math.hypot(dx, dz)
            if L > 1e-6:
                t_in = (dx / L, dz / L)
        if i < n - 1:
            dx = pts_xz[i + 1][0] - pts_xz[i][0]
            dz = pts_xz[i + 1][1] - pts_xz[i][1]
            L = math.hypot(dx, dz)
            if L > 1e-6:
                t_out = (dx / L, dz / L)

        if t_in is not None and t_out is not None:
            tx = t_in[0] + t_out[0]
            tz = t_in[1] + t_out[1]
            L = math.hypot(tx, tz)
            if L > 1e-6:
                tx, tz = tx / L, tz / L
            else:
                tx, tz = t_out
        elif t_out is not None:
            tx, tz = t_out
        elif t_in is not None:
            tx, tz = t_in
        else:
            tx, tz = 1.0, 0.0

        nx = side_sign * tz
        nz = -side_sign * tx
        out.append((round(pts_xz[i][0] + nx * offset_m, 3), round(pts_xz[i][1] + nz * offset_m, 3)))

    return out


def _node_id_from_key(key: NodeKey) -> str:
    kind, ident = key
    if kind == "osm":
        return f"n-{ident}"
    return f"n-bnd-{ident}"


def build_road_graph(data: OsmExtractedData, city: CityConfig) -> RoadGraph:
    """Build a lane-level directed ``RoadGraph`` in local coordinates."""
    origin_e, origin_n = latlon_to_utm(city.origin.lat, city.origin.lon, crs=city.crs)
    bounds = data.clip_box_utm.bounds
    drivable_roads = [r for r in data.roads if r.is_drivable]

    # Step 1: clip drivable ways to clip_box_utm and convert vertices to local (x, z).
    clipped_ways: list[tuple[RawRoadWay, tuple[NodeKey, ...], tuple[tuple[float, float], ...]]] = []
    node_use_count: dict[NodeKey, int] = defaultdict(int)
    node_pos_xz: dict[NodeKey, tuple[float, float]] = {}

    for road in drivable_roads:
        for keys, pts_utm in _clip_road_to_utm_box(road, bounds):
            pts_local = tuple(
                (
                    round(utm_to_local(e, n, origin_e, origin_n)[0], 3),
                    round(utm_to_local(e, n, origin_e, origin_n)[2], 3),
                )
                for e, n in pts_utm
            )
            clipped_ways.append((road, keys, pts_local))
            for k, pt in zip(keys, pts_local, strict=True):
                node_use_count[k] += 1
                node_pos_xz[k] = pt

    # Step 2: identify structural split nodes.
    via_osm_nodes = {r.via_node_id for r in data.restrictions}
    split_keys: set[NodeKey] = set()
    for k, count in node_use_count.items():
        if count >= 2:
            split_keys.add(k)
        elif k[0] == "osm":
            osm_nid = int(k[1])
            if osm_nid in data.signals or osm_nid in data.crossings or osm_nid in via_osm_nodes:
                split_keys.add(k)
    for _, keys, _ in clipped_ways:
        split_keys.add(keys[0])
        split_keys.add(keys[-1])

    # Step 3: split ways into topological segments.
    segments: list[_WaySegment] = []
    node_layers: dict[NodeKey, list[int]] = defaultdict(list)

    for road, keys, pts_local in clipped_ways:
        start_idx = 0
        for i in range(1, len(keys)):
            if keys[i] in split_keys or i == len(keys) - 1:
                seg_pts = pts_local[start_idx : i + 1]
                from_k = keys[start_idx]
                to_k = keys[i]
                if from_k != to_k and _polyline_length_2d(seg_pts) >= 0.25:
                    segments.append(
                        _WaySegment(
                            osm_id=road.osm_id,
                            from_key=from_k,
                            to_key=to_k,
                            pts_local_xz=seg_pts,
                            road=road,
                        )
                    )
                    node_layers[from_k].append(road.layer)
                    node_layers[to_k].append(road.layer)
                start_idx = i

    # Step 4: compute node elevations and build RoadNode + TrafficSignal records.
    node_y_map: dict[NodeKey, float] = {}
    for k, layers in node_layers.items():
        if all(ly > 0 for ly in layers):
            node_y_map[k] = round(max(layers) * 4.5, 2)
        elif all(ly < 0 for ly in layers):
            node_y_map[k] = round(min(layers) * 4.5, 2)
        else:
            node_y_map[k] = 0.0

    nodes_dict: dict[str, RoadNode] = {}
    signals: list[TrafficSignal] = []
    node_incident_edge: dict[str, str] = {}

    for k in sorted(node_layers.keys(), key=lambda x: (x[0], str(x[1]))):
        nid = _node_id_from_key(k)
        x, z = node_pos_xz[k]
        y = node_y_map[k]
        osm_nid = int(k[1]) if k[0] == "osm" else None
        is_sig = osm_nid is not None and osm_nid in data.signals
        sig_id = f"sig-{osm_nid}" if is_sig else None
        is_junc = node_use_count[k] >= 2 or is_sig

        nodes_dict[nid] = RoadNode(
            id=nid,
            x=x,
            y=y,
            z=z,
            is_junction=is_junc,
            signal_id=sig_id,
        )
        if is_sig and sig_id is not None:
            phase = float((stable_seed_u32(nid) % 2) * 45)
            signals.append(
                TrafficSignal(
                    id=sig_id,
                    node_id=nid,
                    x=x,
                    z=z,
                    cycle_s=90.0,
                    green_s=40.0,
                    amber_s=4.0,
                    phase_offset_s=phase,
                )
            )

    # Step 5: expand each segment into directed lane-level RoadEdge records.
    edges: list[RoadEdge] = []
    edge_counter: dict[tuple[str, str, int], int] = defaultdict(int)
    incoming_by_via_and_way: dict[tuple[str, int], list[str]] = defaultdict(list)
    outgoing_by_via_and_way: dict[tuple[str, int], list[str]] = defaultdict(list)

    for seg in segments:
        road = seg.road
        from_id = _node_id_from_key(seg.from_key)
        to_id = _node_id_from_key(seg.to_key)
        y_from = node_y_map[seg.from_key]
        y_to = node_y_map[seg.to_key]

        if road.oneway:
            dir_specs = [(from_id, to_id, seg.pts_local_xz, y_from, y_to, road.lanes, True)]
        else:
            if road.lanes == 1:
                fwd_lanes, rev_lanes = 1, 1
            else:
                fwd_lanes = math.ceil(road.lanes / 2)
                rev_lanes = road.lanes - fwd_lanes
            dir_specs = [
                (from_id, to_id, seg.pts_local_xz, y_from, y_to, fwd_lanes, False),
                (
                    to_id,
                    from_id,
                    tuple(reversed(seg.pts_local_xz)),
                    y_to,
                    y_from,
                    rev_lanes,
                    False,
                ),
            ]

        for u_id, v_id, pts_xz, yu, yv, dir_lanes, is_oneway in dir_specs:
            if is_oneway:
                lane_w = round(max(1.5, road.width_m / dir_lanes), 2)
            elif road.lanes == 1:
                lane_w = round(max(1.5, road.width_m * 0.5), 2)
            else:
                lane_w = round(min(4.5, max(2.2, road.width_m / road.lanes)), 2)

            pair_seq = edge_counter[(u_id, v_id, road.osm_id)]
            edge_counter[(u_id, v_id, road.osm_id)] += 1
            suffix = f"-s{pair_seq}" if pair_seq > 0 else ""

            for lane_idx in range(dir_lanes):
                if is_oneway:
                    offset_m = ((dir_lanes - 1) * 0.5 - lane_idx) * lane_w
                elif road.lanes == 1:
                    offset_m = 0.25 * road.width_m
                else:
                    offset_m = (lane_idx + 0.5) * lane_w

                offset_xz = _offset_polyline_xz(pts_xz, offset_m, city.traffic_side)
                len_m = _polyline_length_2d(offset_xz)
                if len_m < 0.1:
                    offset_xz = list(pts_xz)
                    len_m = max(0.25, _polyline_length_2d(offset_xz))

                n_pts = len(offset_xz)
                geom_3d = [
                    [
                        pt[0],
                        round(yu + (yv - yu) * (idx / max(1, n_pts - 1)), 2),
                        pt[1],
                    ]
                    for idx, pt in enumerate(offset_xz)
                ]

                edge_id = f"e-{road.osm_id}-{u_id}-{v_id}{suffix}-L{lane_idx}"
                edges.append(
                    RoadEdge(
                        id=edge_id,
                        osm_id=road.osm_id,
                        from_node=u_id,
                        to_node=v_id,
                        geometry=geom_3d,
                        length_m=round(len_m, 3),
                        lanes=dir_lanes,
                        lane_index=lane_idx,
                        speed_kph=float(road.maxspeed_kph),
                        side=city.traffic_side,
                        highway=road.highway,
                        oneway=road.oneway,
                        layer=road.layer,
                        bridge=road.bridge,
                        tunnel=road.tunnel,
                        width_m=lane_w,
                    )
                )
                node_incident_edge.setdefault(u_id, edge_id)
                node_incident_edge.setdefault(v_id, edge_id)
                incoming_by_via_and_way[(v_id, road.osm_id)].append(edge_id)
                outgoing_by_via_and_way[(u_id, road.osm_id)].append(edge_id)

    # Step 6: build Crossings.
    crossings: list[Crossing] = []
    for osm_nid, raw_cx in sorted(data.crossings.items()):
        nid = f"n-{osm_nid}"
        node = nodes_dict.get(nid)
        inc_edge = node_incident_edge.get(nid)
        if node is None or inc_edge is None:
            continue
        crossings.append(
            Crossing(
                id=f"cx-{osm_nid}",
                node_id=nid,
                edge_id=inc_edge,
                x=node.x,
                z=node.z,
                controlled=raw_cx.controlled or (node.signal_id is not None),
                width_m=4.0,
            )
        )

    # Step 7: build TurnRestrictions.
    turn_restrictions: list[TurnRestriction] = []
    for rel in sorted(data.restrictions, key=lambda r: r.osm_id):
        via_id = f"n-{rel.via_node_id}"
        if via_id not in nodes_dict:
            continue
        from_edges = incoming_by_via_and_way.get((via_id, rel.from_way_id), [])
        to_edges = outgoing_by_via_and_way.get((via_id, rel.to_way_id), [])
        idx = 0
        for fe in from_edges:
            for te in to_edges:
                turn_restrictions.append(
                    TurnRestriction(
                        id=f"tr-{rel.osm_id}-{idx}",
                        from_edge=fe,
                        via_node=via_id,
                        to_edge=te,
                        restriction=rel.restriction,
                    )
                )
                idx += 1

    return RoadGraph(
        version=1,
        city_id=city.id,
        crs=city.crs,
        traffic_side=city.traffic_side,
        nodes=list(nodes_dict.values()),
        edges=edges,
        signals=signals,
        crossings=crossings,
        turn_restrictions=turn_restrictions,
    )


def compute_connectivity_report(graph: RoadGraph, *, threshold: float = 0.95) -> dict[str, Any]:
    """Compute weakly & strongly connected component coverage and list disconnected islands."""
    node_map = {n.id: n for n in graph.nodes}
    undirected_adj: dict[str, list[str]] = defaultdict(list)
    directed_adj: dict[str, list[str]] = defaultdict(list)
    edge_lengths_by_node: dict[str, list[tuple[str, float, int]]] = defaultdict(list)

    total_length_m = 0.0
    for edge in graph.edges:
        total_length_m += edge.length_m
        undirected_adj[edge.from_node].append(edge.to_node)
        undirected_adj[edge.to_node].append(edge.from_node)
        directed_adj[edge.from_node].append(edge.to_node)
        edge_lengths_by_node[edge.from_node].append((edge.id, edge.length_m, edge.osm_id))

    # Iterative BFS for Weakly Connected Components (WCC)
    visited: set[str] = set()
    wcc_components: list[dict[str, Any]] = []

    for nid in node_map:
        if nid in visited:
            continue
        stack = [nid]
        visited.add(nid)
        comp_nodes: list[str] = []
        while stack:
            cur = stack.pop()
            comp_nodes.append(cur)
            for nxt in undirected_adj.get(cur, ()):
                if nxt not in visited:
                    visited.add(nxt)
                    stack.append(nxt)

        comp_len = 0.0
        comp_edge_count = 0
        sample_osm_ids: set[int] = set()
        xs: list[float] = []
        zs: list[float] = []
        for cn in comp_nodes:
            nd = node_map[cn]
            xs.append(nd.x)
            zs.append(nd.z)
            for _, elen, eosm in edge_lengths_by_node.get(cn, ()):
                comp_len += elen
                comp_edge_count += 1
                if len(sample_osm_ids) < 10:
                    sample_osm_ids.add(eosm)

        wcc_components.append(
            {
                "node_count": len(comp_nodes),
                "edge_count": comp_edge_count,
                "length_m": round(comp_len, 2),
                "sample_osm_ids": sorted(sample_osm_ids),
                "centroid_local_xz": [
                    round(sum(xs) / len(xs), 2),
                    round(sum(zs) / len(zs), 2),
                ],
            }
        )

    wcc_components.sort(key=lambda c: c["length_m"], reverse=True)
    largest_wcc_len = wcc_components[0]["length_m"] if wcc_components else 0.0
    largest_wcc_share = (largest_wcc_len / total_length_m) if total_length_m > 0 else 0.0

    # Iterative Tarjan's algorithm for Strongly Connected Components (SCC)
    index_counter = 0
    indices: dict[str, int] = {}
    lowlink: dict[str, int] = {}
    on_stack: set[str] = set()
    scc_stack: list[str] = []
    scc_node_sets: list[set[str]] = []

    for start_node in node_map:
        if start_node in indices:
            continue
        call_stack: list[tuple[str, int]] = [(start_node, 0)]
        indices[start_node] = index_counter
        lowlink[start_node] = index_counter
        index_counter += 1
        scc_stack.append(start_node)
        on_stack.add(start_node)

        while call_stack:
            v, nbr_idx = call_stack[-1]
            nbrs = directed_adj.get(v, [])
            if nbr_idx < len(nbrs):
                call_stack[-1] = (v, nbr_idx + 1)
                w = nbrs[nbr_idx]
                if w not in indices:
                    indices[w] = index_counter
                    lowlink[w] = index_counter
                    index_counter += 1
                    scc_stack.append(w)
                    on_stack.add(w)
                    call_stack.append((w, 0))
                elif w in on_stack:
                    lowlink[v] = min(lowlink[v], indices[w])
            else:
                call_stack.pop()
                if call_stack:
                    parent = call_stack[-1][0]
                    lowlink[parent] = min(lowlink[parent], lowlink[v])
                if lowlink[v] == indices[v]:
                    comp_set: set[str] = set()
                    while True:
                        w = scc_stack.pop()
                        on_stack.remove(w)
                        comp_set.add(w)
                        if w == v:
                            break
                    scc_node_sets.append(comp_set)

    largest_scc_len = 0.0
    for cset in scc_node_sets:
        clen = sum(
            edge.length_m for edge in graph.edges if edge.from_node in cset and edge.to_node in cset
        )
        if clen > largest_scc_len:
            largest_scc_len = clen
    largest_scc_share = (largest_scc_len / total_length_m) if total_length_m > 0 else 0.0

    islands = [
        {"component_id": idx, **comp} for idx, comp in enumerate(wcc_components[1:], start=1)
    ]

    return {
        "city_id": graph.city_id,
        "traffic_side": graph.traffic_side,
        "node_count": len(graph.nodes),
        "edge_count": len(graph.edges),
        "total_drivable_length_m": round(total_length_m, 2),
        "component_count": len(wcc_components),
        "largest_component_length_m": round(largest_wcc_len, 2),
        "largest_component_share": round(largest_wcc_share, 6),
        "largest_scc_length_m": round(largest_scc_len, 2),
        "largest_scc_share": round(largest_scc_share, 6),
        "threshold": threshold,
        "passes_threshold": largest_wcc_share >= threshold,
        "islands": islands,
    }
