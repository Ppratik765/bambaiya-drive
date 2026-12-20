"""Deterministic left-hand AutodriveRoute exporter from baked roadgraphs."""

from __future__ import annotations

import argparse
import heapq
import json
import math
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import shapely
from shapely.geometry import Point

_HIGHWAY_COST_MULT: dict[str, float] = {
    "motorway": 0.9,
    "trunk": 0.95,
    "primary": 1.0,
    "primary_link": 1.05,
    "secondary": 1.08,
    "secondary_link": 1.12,
    "tertiary": 1.25,
    "tertiary_link": 1.3,
    "unclassified": 1.5,
    "residential": 1.8,
    "living_street": 2.2,
    "service": 3.5,
    "track": 5.0,
}


@dataclass(frozen=True, slots=True)
class _GraphEdge:
    id: str
    from_node: str
    to_node: str
    pts_xz: tuple[tuple[float, float], ...]
    length_m: float
    speed_kph: float
    highway: str
    lane_index: int
    bridge: bool
    tunnel: bool
    width_m: float


def _load_roadgraph(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def _merge_fixture_roadgraphs(
    fixture_dir: Path,
    min_x: float = -256.0,
    max_x: float = 512.0,
    min_z: float = 3328.0,
    max_z: float = 4096.0,
) -> dict[str, Any]:
    """Merge per-tile roadgraph.json chunks inside ``fixture_dir`` within local bounds."""
    nodes_by_id: dict[str, dict[str, Any]] = {}
    edges_by_id: dict[str, dict[str, Any]] = {}
    restrictions_by_id: dict[str, dict[str, Any]] = {}
    traffic_side = "left"

    for rg_path in sorted((fixture_dir / "tiles").glob("*/roadgraph.json")):
        rg = _load_roadgraph(rg_path)
        traffic_side = str(rg.get("traffic_side", "left"))
        for n in rg.get("nodes", []):
            nodes_by_id[str(n["id"])] = n
        for e in rg.get("edges", []):
            geom = e.get("geometry") or []
            if len(geom) < 2:
                continue
            in_bounds = all(
                min_x <= float(pt[0]) <= max_x and min_z <= float(pt[-1]) <= max_z for pt in geom
            )
            if in_bounds:
                edges_by_id[str(e["id"])] = e
        for tr in rg.get("turn_restrictions", []):
            restrictions_by_id[str(tr["id"])] = tr

    return {
        "traffic_side": traffic_side,
        "nodes": list(nodes_by_id.values()),
        "edges": list(edges_by_id.values()),
        "turn_restrictions": list(restrictions_by_id.values()),
    }


def _unit_dir(p0: tuple[float, float], p1: tuple[float, float]) -> tuple[float, float]:
    dx = p1[0] - p0[0]
    dz = p1[1] - p0[1]
    length = math.hypot(dx, dz)
    if length < 1e-6:
        return (0.0, 1.0)
    return (dx / length, dz / length)


def _heading_rad(dx: float, dz: float) -> float:
    """Compute yaw around +Y for Three.js +Z forward: (sin(yaw), 0, cos(yaw))."""
    return round(math.atan2(dx, dz), 5)


def _build_turn_ban_sets(
    roadgraph: dict[str, Any],
) -> tuple[set[tuple[str, str, str]], dict[tuple[str, str], set[str]]]:
    forbid: set[tuple[str, str, str]] = set()
    only_allowed: dict[tuple[str, str], set[str]] = defaultdict(set)
    for tr in roadgraph.get("turn_restrictions", []):
        kind = str(tr.get("restriction", ""))
        key = (str(tr["from_edge"]), str(tr["via_node"]))
        to_e = str(tr["to_edge"])
        if kind.startswith("no_"):
            forbid.add((key[0], key[1], to_e))
        elif kind.startswith("only_"):
            only_allowed[key].add(to_e)
    return forbid, only_allowed


def _largest_scc_nodes(
    outgoing: dict[str, list[_GraphEdge]],
    incoming: dict[str, list[_GraphEdge]],
) -> set[str]:
    """Find the largest strongly connected component via iterative Kosaraju."""
    all_nodes = sorted(set(outgoing.keys()) | set(incoming.keys()))
    visited: set[str] = set()
    order: list[str] = []

    for start in all_nodes:
        if start in visited:
            continue
        stack: list[tuple[str, int]] = [(start, 0)]
        visited.add(start)
        while stack:
            u, idx = stack[-1]
            outs = outgoing.get(u, ())
            if idx < len(outs):
                stack[-1] = (u, idx + 1)
                v = outs[idx].to_node
                if v not in visited:
                    visited.add(v)
                    stack.append((v, 0))
            else:
                stack.pop()
                order.append(u)

    visited.clear()
    best_comp: list[str] = []
    for start in reversed(order):
        if start in visited:
            continue
        comp: list[str] = []
        q = [start]
        visited.add(start)
        while q:
            u = q.pop()
            comp.append(u)
            for e in incoming.get(u, ()):
                v = e.from_node
                if v not in visited:
                    visited.add(v)
                    q.append(v)
        if len(comp) > len(best_comp):
            best_comp = comp
    return set(best_comp)


def _nearest_node(
    nodes_xz: dict[str, tuple[float, float]],
    outgoing: dict[str, list[_GraphEdge]],
    incoming: dict[str, list[_GraphEdge]],
    target_x: float,
    target_z: float,
    *,
    require_out: bool = True,
    require_in: bool = True,
    allowed_nodes: set[str] | None = None,
    max_z: float | None = None,
    min_z: float | None = None,
) -> str:
    best_id: str | None = None
    best_d2 = float("inf")
    for nid, (nx, nz) in nodes_xz.items():
        if allowed_nodes is not None and nid not in allowed_nodes:
            continue
        if max_z is not None and nz > max_z:
            continue
        if min_z is not None and nz < min_z:
            continue
        outs = outgoing.get(nid, ())
        ins = incoming.get(nid, ())
        if require_out and not outs:
            continue
        if require_in and not ins:
            continue
        # Prefer non-service/non-track nodes slightly
        has_good = any(e.highway not in ("service", "track") for e in list(outs) + list(ins))
        d2 = (nx - target_x) ** 2 + (nz - target_z) ** 2 + (0.0 if has_good else 2500.0)
        if d2 < best_d2:
            best_d2 = d2
            best_id = nid
    if best_id is None:
        raise RuntimeError(f"No drivable node near ({target_x}, {target_z})")
    return best_id


def _shortest_path_edges(
    roadgraph: dict[str, Any],
    start_node: str,
    goal_node: str,
) -> list[_GraphEdge]:
    """Edge-aware Dijkstra respecting left-hand direction, lane_index, and turn restrictions."""
    outgoing: dict[str, list[_GraphEdge]] = defaultdict(list)
    for raw in roadgraph.get("edges", []):
        if bool(raw.get("tunnel", False)):
            continue
        geom = raw.get("geometry") or []
        if len(geom) < 2:
            continue
        pts = tuple((float(p[0]), float(p[-1])) for p in geom)
        edge = _GraphEdge(
            id=str(raw["id"]),
            from_node=str(raw["from_node"]),
            to_node=str(raw["to_node"]),
            pts_xz=pts,
            length_m=max(float(raw.get("length_m", 1.0)), 0.5),
            speed_kph=max(float(raw.get("speed_kph", 30.0)), 10.0),
            highway=str(raw.get("highway", "residential")),
            lane_index=int(raw.get("lane_index", 0)),
            bridge=bool(raw.get("bridge", False)),
            tunnel=False,
            width_m=float(raw.get("width_m", 3.5)),
        )
        outgoing[edge.from_node].append(edge)

    forbid, only_allowed = _build_turn_ban_sets(roadgraph)

    # State: (node_id, prev_edge_id | None)
    pq: list[tuple[float, str, str | None]] = [(0.0, start_node, None)]
    dist: dict[tuple[str, str | None], float] = {(start_node, None): 0.0}
    parent: dict[tuple[str, str | None], tuple[tuple[str, str | None], _GraphEdge]] = {}
    edge_lookup: dict[str, _GraphEdge] = {e.id: e for elist in outgoing.values() for e in elist}

    goal_state: tuple[str, str | None] | None = None
    while pq:
        cost, u, prev_eid = heapq.heappop(pq)
        state = (u, prev_eid)
        if cost > dist.get(state, float("inf")) + 1e-9:
            continue
        if u == goal_node and prev_eid is not None:
            goal_state = state
            break

        prev_dir: tuple[float, float] | None = None
        if prev_eid is not None:
            pe = edge_lookup[prev_eid]
            prev_dir = _unit_dir(pe.pts_xz[-2], pe.pts_xz[-1])

        allowed_next = only_allowed.get((prev_eid, u)) if prev_eid is not None else None
        for edge in outgoing.get(u, ()):
            if prev_eid is not None:
                if (prev_eid, u, edge.id) in forbid:
                    continue
                if allowed_next is not None and edge.id not in allowed_next:
                    continue
                if edge.id == prev_eid:
                    continue

            cur_dir = _unit_dir(edge.pts_xz[0], edge.pts_xz[1])
            turn_pen = 0.0
            if prev_dir is not None:
                dot = prev_dir[0] * cur_dir[0] + prev_dir[1] * cur_dir[1]
                # Discourage immediate 180-deg U-turns unless strictly unavoidable
                if dot < -0.82:
                    turn_pen = 200.0
                elif dot < 0.2:
                    turn_pen = 3.0

            hw_mult = _HIGHWAY_COST_MULT.get(edge.highway, 1.5)
            # Prefer leftmost lane (lane_index == 0) in left-hand traffic
            lane_pen = 1.0 + 0.08 * edge.lane_index
            speed_mps = edge.speed_kph / 3.6
            step_cost = (edge.length_m / speed_mps) * hw_mult * lane_pen + turn_pen
            nxt_state = (edge.to_node, edge.id)
            nxt_cost = cost + step_cost
            if nxt_cost < dist.get(nxt_state, float("inf")):
                dist[nxt_state] = nxt_cost
                parent[nxt_state] = (state, edge)
                heapq.heappush(pq, (nxt_cost, edge.to_node, edge.id))

    if goal_state is None:
        raise RuntimeError(f"No directed path from {start_node} to {goal_node}")

    path_edges: list[_GraphEdge] = []
    cur = goal_state
    while cur in parent:
        prev_st, edge = parent[cur]
        path_edges.append(edge)
        cur = prev_st
    path_edges.reverse()
    return path_edges


def _resample_and_smooth_path(
    edges: list[_GraphEdge],
    spacing_m: float = 18.0,
) -> list[dict[str, float]]:
    """Build resampled waypoints with gentle corner bevels and turn-aware speedKph."""
    raw_pts: list[tuple[float, float, float]] = []
    for edge in edges:
        target_spd = max(30.0, min(55.0, edge.speed_kph * 0.88))
        for pt in edge.pts_xz:
            if not raw_pts:
                raw_pts.append((pt[0], pt[1], target_spd))
            else:
                d = math.hypot(pt[0] - raw_pts[-1][0], pt[1] - raw_pts[-1][1])
                if d >= 0.75:
                    raw_pts.append((pt[0], pt[1], target_spd))

    if len(raw_pts) < 2:
        raise RuntimeError("Path has fewer than 2 points")

    # Mild 3.5 m corner bevel on sharp bends (> 30 deg) while staying inside roadway
    beveled: list[tuple[float, float, float]] = [raw_pts[0]]
    for i in range(1, len(raw_pts) - 1):
        p_prev = raw_pts[i - 1]
        p_cur = raw_pts[i]
        p_next = raw_pts[i + 1]
        d_in = math.hypot(p_cur[0] - p_prev[0], p_cur[1] - p_prev[1])
        d_out = math.hypot(p_next[0] - p_cur[0], p_next[1] - p_cur[1])
        u_in = _unit_dir((p_prev[0], p_prev[1]), (p_cur[0], p_cur[1]))
        u_out = _unit_dir((p_cur[0], p_cur[1]), (p_next[0], p_next[1]))
        dot = max(-1.0, min(1.0, u_in[0] * u_out[0] + u_in[1] * u_out[1]))
        if dot < 0.86 and d_in > 4.0 and d_out > 4.0:
            cut = min(3.5, d_in * 0.3, d_out * 0.3)
            q0 = (p_cur[0] - u_in[0] * cut, p_cur[1] - u_in[1] * cut, min(p_cur[2], 32.0))
            q1 = (p_cur[0] + u_out[0] * cut, p_cur[1] + u_out[1] * cut, min(p_cur[2], 32.0))
            beveled.append(q0)
            beveled.append(q1)
        else:
            beveled.append(p_cur)
    beveled.append(raw_pts[-1])

    # Uniformly resample at ~spacing_m along polyline
    cum_s: list[float] = [0.0]
    for i in range(1, len(beveled)):
        d = math.hypot(beveled[i][0] - beveled[i - 1][0], beveled[i][1] - beveled[i - 1][1])
        cum_s.append(cum_s[-1] + d)
    total_len = cum_s[-1]
    n_steps = max(2, int(round(total_len / spacing_m)))

    out_pts: list[tuple[float, float, float]] = []
    seg_i = 0
    for k in range(n_steps + 1):
        s = min(total_len, (k / n_steps) * total_len)
        while seg_i + 1 < len(cum_s) - 1 and cum_s[seg_i + 1] < s:
            seg_i += 1
        s0, s1 = cum_s[seg_i], cum_s[seg_i + 1]
        t = (s - s0) / max(s1 - s0, 1e-6)
        x = beveled[seg_i][0] + t * (beveled[seg_i + 1][0] - beveled[seg_i][0])
        z = beveled[seg_i][1] + t * (beveled[seg_i + 1][1] - beveled[seg_i][1])
        spd = beveled[seg_i][2] + t * (beveled[seg_i + 1][2] - beveled[seg_i][2])
        out_pts.append((x, z, spd))

    # Slow down cleanly through turns
    waypoints: list[dict[str, float]] = []
    for i, (x, z, spd) in enumerate(out_pts):
        eff_spd = spd
        if 0 < i < len(out_pts) - 1:
            u0 = _unit_dir((out_pts[i - 1][0], out_pts[i - 1][1]), (x, z))
            u1 = _unit_dir((x, z), (out_pts[i + 1][0], out_pts[i + 1][1]))
            dot = max(-1.0, min(1.0, u0[0] * u1[0] + u0[1] * u1[1]))
            if dot < 0.7:
                eff_spd = min(eff_spd, 30.0)
            elif dot < 0.92:
                eff_spd = min(eff_spd, 36.0)
        waypoints.append(
            {
                "x": round(x, 3),
                "z": round(z, 3),
                "speedKph": round(max(30.0, min(55.0, eff_spd)), 1),
            }
        )
    return waypoints


def _make_parked_taxi_near(
    roadgraph: dict[str, Any],
    pose_id: str,
    label: str,
    target_x: float,
    target_z: float,
    *,
    kerb_offset_m: float = 0.0,
    avoid_polygons: list[Any] | None = None,
) -> dict[str, Any]:
    """Place a parked taxi cleanly inside a left-hand lane near ``(target_x, target_z)``."""
    best_edge: dict[str, Any] | None = None
    best_pt: tuple[float, float] = (target_x, target_z)
    best_dir: tuple[float, float] = (0.0, 1.0)
    best_dist = float("inf")

    for e in roadgraph.get("edges", []):
        if bool(e.get("tunnel", False)) or bool(e.get("bridge", False)):
            continue
        if int(e.get("lane_index", 0)) != 0:
            continue
        if str(e.get("highway", "")) in ("service", "track"):
            continue
        geom = e.get("geometry") or []
        if len(geom) < 2:
            continue
        lane_w = float(e.get("width_m", 3.25) or 3.25)
        # Keep taxi half-width (0.88 m) + kerb margin (~0.17 m) cleanly on carriageway
        max_shift = max(0.0, lane_w * 0.5 - 1.05)
        eff_offset = max(-max_shift, min(max_shift, kerb_offset_m))
        for i in range(len(geom) - 1):
            x0, z0 = float(geom[i][0]), float(geom[i][-1])
            x1, z1 = float(geom[i + 1][0]), float(geom[i + 1][-1])
            dx, dz = x1 - x0, z1 - z0
            l2 = dx * dx + dz * dz
            if l2 < 4.0:
                continue
            t = max(0.2, min(0.8, ((target_x - x0) * dx + (target_z - z0) * dz) / l2))
            px, pz = x0 + t * dx, z0 + t * dz
            d = math.hypot(px - target_x, pz - target_z)
            if d < best_dist:
                ux, uz = _unit_dir((x0, z0), (x1, z1))
                # Left kerb offset in (x east, z south): (+uz, -ux)
                kx = px + uz * eff_offset
                kz = pz - ux * eff_offset
                if avoid_polygons:
                    pt_sh = Point(kx, kz)
                    if any(p.contains(pt_sh) for p in avoid_polygons):
                        continue
                best_dist = d
                best_edge = e
                best_pt = (kx, kz)
                best_dir = (ux, uz)

    if best_edge is None:
        raise RuntimeError(f"Could not find left-hand edge for parked taxi {pose_id}")

    return {
        "id": pose_id,
        "x": round(best_pt[0], 3),
        "z": round(best_pt[1], 3),
        "headingRad": _heading_rad(best_dir[0], best_dir[1]),
        "label": label,
    }


def export_routes(
    *,
    full_roadgraph_path: Path,
    landmarks_path: Path,
    fixture_world_dir: Path,
    out_dir: Path,
) -> tuple[Path, Path]:
    """Generate ``gateway-marine-worli.json`` and ``gateway-smoke.json``."""
    full_rg = _load_roadgraph(full_roadgraph_path)
    lm_raw = json.loads(landmarks_path.read_text(encoding="utf-8"))
    lm_map = {str(x["id"]): x for x in lm_raw.get("landmarks", [])}

    nodes_xz = {str(n["id"]): (float(n["x"]), float(n["z"])) for n in full_rg.get("nodes", [])}
    outgoing: dict[str, list[_GraphEdge]] = defaultdict(list)
    incoming: dict[str, list[_GraphEdge]] = defaultdict(list)
    for raw in full_rg.get("edges", []):
        if bool(raw.get("tunnel", False)):
            continue
        geom = raw.get("geometry") or []
        if len(geom) < 2:
            continue
        ge = _GraphEdge(
            id=str(raw["id"]),
            from_node=str(raw["from_node"]),
            to_node=str(raw["to_node"]),
            pts_xz=tuple((float(p[0]), float(p[-1])) for p in geom),
            length_m=float(raw.get("length_m", 1.0)),
            speed_kph=float(raw.get("speed_kph", 30.0)),
            highway=str(raw.get("highway", "residential")),
            lane_index=int(raw.get("lane_index", 0)),
            bridge=bool(raw.get("bridge", False)),
            tunnel=False,
            width_m=float(raw.get("width_m", 3.5)),
        )
        outgoing[ge.from_node].append(ge)
        incoming[ge.to_node].append(ge)

    gw = lm_map.get("gateway-of-india", {"local_x": 435.629, "local_z": 3663.449})
    md = lm_map.get("marine-drive-promenade", {"local_x": -985.91, "local_z": 1247.873})
    ws = lm_map.get("worli-sea-face-sea-link-south", {"local_x": -1714.803, "local_z": -6800.0})
    csmt = lm_map.get("csmt", {"local_x": 667.673, "local_z": 1673.934})
    flora = lm_map.get("flora-fountain", {"local_x": 133.388, "local_z": 2515.838})
    haji = lm_map.get("haji-ali-dargah", {"local_x": -2184.574, "local_z": -3099.921})
    taj = lm_map.get("taj-mahal-palace", {"local_x": 285.206, "local_z": 3670.918})

    scc_nodes = _largest_scc_nodes(outgoing, incoming)
    n_gw = _nearest_node(
        nodes_xz,
        outgoing,
        incoming,
        float(gw["local_x"]),
        float(gw["local_z"]),
        allowed_nodes=scc_nodes,
    )
    n_md = _nearest_node(
        nodes_xz,
        outgoing,
        incoming,
        float(md["local_x"]),
        float(md["local_z"]),
        allowed_nodes=scc_nodes,
    )
    # Keep Worli destination comfortably inside baked tile bounds (tz >= -27 -> z >= -6912)
    n_ws = _nearest_node(
        nodes_xz,
        outgoing,
        incoming,
        float(ws["local_x"]),
        max(float(ws["local_z"]), -6850.0),
        allowed_nodes=scc_nodes,
        min_z=-6900.0,
    )

    edges_1 = _shortest_path_edges(full_rg, n_gw, n_md)
    edges_2 = _shortest_path_edges(full_rg, n_md, n_ws)
    full_waypoints = _resample_and_smooth_path(edges_1 + edges_2, spacing_m=18.0)

    start_h = _heading_rad(
        full_waypoints[1]["x"] - full_waypoints[0]["x"],
        full_waypoints[1]["z"] - full_waypoints[0]["z"],
    )

    parked_full = [
        _make_parked_taxi_near(
            full_rg,
            "taxi-gateway",
            "Gateway of India Stand",
            float(gw["local_x"]),
            float(gw["local_z"]),
        ),
        _make_parked_taxi_near(
            full_rg,
            "taxi-taj",
            "Apollo Bunder / Taj Stand",
            float(taj["local_x"]),
            float(taj["local_z"]),
        ),
        _make_parked_taxi_near(
            full_rg,
            "taxi-flora",
            "Hutatma Chowk / Flora Fountain",
            float(flora["local_x"]),
            float(flora["local_z"]),
        ),
        _make_parked_taxi_near(
            full_rg, "taxi-csmt", "CSMT Junction", float(csmt["local_x"]), float(csmt["local_z"])
        ),
        _make_parked_taxi_near(
            full_rg,
            "taxi-marine-drive",
            "Marine Drive Promenade",
            float(md["local_x"]),
            float(md["local_z"]),
        ),
        _make_parked_taxi_near(
            full_rg,
            "taxi-haji-ali",
            "Haji Ali Corner",
            float(haji["local_x"]),
            float(haji["local_z"]),
        ),
        _make_parked_taxi_near(
            full_rg,
            "taxi-worli",
            "Worli Sea Face",
            float(ws["local_x"]),
            max(float(ws["local_z"]), -6850.0),
        ),
    ]

    full_route = {
        "name": "gateway-marine-worli",
        "traffic_side": str(full_rg.get("traffic_side", "left")),
        "startHeadingRad": start_h,
        "waypoints": full_waypoints,
        "parkedTaxis": parked_full,
    }

    # --- Smoke route strictly inside web/public/world-fixture bounds (tx=-1..1, tz=13..15) ---
    smoke_rg = _merge_fixture_roadgraphs(fixture_world_dir)
    s_nodes = {str(n["id"]): (float(n["x"]), float(n["z"])) for n in smoke_rg["nodes"]}
    s_out: dict[str, list[_GraphEdge]] = defaultdict(list)
    s_in: dict[str, list[_GraphEdge]] = defaultdict(list)
    for raw in smoke_rg["edges"]:
        ge = _GraphEdge(
            id=str(raw["id"]),
            from_node=str(raw["from_node"]),
            to_node=str(raw["to_node"]),
            pts_xz=tuple((float(p[0]), float(p[-1])) for p in raw["geometry"]),
            length_m=float(raw["length_m"]),
            speed_kph=float(raw["speed_kph"]),
            highway=str(raw["highway"]),
            lane_index=int(raw["lane_index"]),
            bridge=bool(raw["bridge"]),
            tunnel=bool(raw["tunnel"]),
            width_m=float(raw["width_m"]),
        )
        s_out[ge.from_node].append(ge)
        s_in[ge.to_node].append(ge)

    # Use longest valid directed path inside fixture bounds: n-s -> n-c -> n-e
    s_start = _nearest_node(s_nodes, s_out, s_in, 171.131, 3907.31, require_in=False)
    s_goal = _nearest_node(s_nodes, s_out, s_in, 421.131, 3657.31, require_out=False)
    smoke_edges = _shortest_path_edges(smoke_rg, s_start, s_goal)
    smoke_waypoints = _resample_and_smooth_path(smoke_edges, spacing_m=18.0)
    smoke_start_h = _heading_rad(
        smoke_waypoints[1]["x"] - smoke_waypoints[0]["x"],
        smoke_waypoints[1]["z"] - smoke_waypoints[0]["z"],
    )

    # Avoid fixture building polygons near Gateway if present
    avoid_polys = [
        shapely.box(430.0, 3660.0, 455.0, 3685.0),  # Gateway monument pad
    ]
    parked_smoke = [
        _make_parked_taxi_near(
            smoke_rg,
            "taxi-gateway-smoke",
            "Gateway Fixture Stand",
            405.0,
            3657.31,
            kerb_offset_m=0.0,
            avoid_polygons=avoid_polys,
        ),
        _make_parked_taxi_near(
            smoke_rg,
            "taxi-south-smoke",
            "Colaba Fixture Start",
            171.131,
            3860.0,
            kerb_offset_m=0.0,
            avoid_polygons=avoid_polys,
        ),
    ]

    smoke_route = {
        "name": "gateway-smoke",
        "traffic_side": str(smoke_rg.get("traffic_side", "left")),
        "startHeadingRad": smoke_start_h,
        "waypoints": smoke_waypoints,
        "parkedTaxis": parked_smoke,
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    full_out = out_dir / "gateway-marine-worli.json"
    smoke_out = out_dir / "gateway-smoke.json"
    full_out.write_text(json.dumps(full_route, indent=2) + "\n", encoding="utf-8")
    smoke_out.write_text(json.dumps(smoke_route, indent=2) + "\n", encoding="utf-8")
    return full_out, smoke_out


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for exporting left-hand autodrive routes."""
    repo_root = Path(__file__).resolve().parents[4]
    parser = argparse.ArgumentParser(description="Export AutodriveRoute JSON fixtures.")
    parser.add_argument(
        "--full-roadgraph",
        type=Path,
        default=repo_root / "data" / "processed" / "roadgraph.json",
    )
    parser.add_argument(
        "--landmarks",
        type=Path,
        default=repo_root / "data" / "processed" / "landmarks.resolved.json",
    )
    parser.add_argument(
        "--fixture-world",
        type=Path,
        default=repo_root / "web" / "public" / "world-fixture",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=repo_root / "web" / "tests" / "fixtures" / "routes",
    )
    args = parser.parse_args(argv)
    full_out, smoke_out = export_routes(
        full_roadgraph_path=args.full_roadgraph,
        landmarks_path=args.landmarks,
        fixture_world_dir=args.fixture_world,
        out_dir=args.out_dir,
    )
    print(f"Exported routes: {full_out}, {smoke_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
