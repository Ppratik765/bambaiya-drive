#!/usr/bin/env python3
"""Roads and rail as centre lines with width, class and, on bridges and viaducts, heights (work folder: roads.parquet).

The map says which stretches are bridges and on what level they lie, not how high. A height is worked out on the network of all raised
pieces: each level has a usual height, and ramps climb to it from where the line touches the ground, no steeper than 5.5 % (rail 3 %)."""

import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq
import shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

from common import alone, say

WIDTH = dict(motorway=11.6, trunk=10.6, primary=10.2, secondary=9.2, tertiary=7.6, residential=5.4, unclassified=5.6, service=4.2, living_street=5, unknown=4.4)
CLASS = dict(motorway=0, trunk=1, primary=2, secondary=3, tertiary=4, residential=5, unclassified=5, living_street=5, service=6, unknown=6)
CLASS |= dict(standard_gauge=8, subway=9, light_rail=9, monorail=10)
LEVEL = [0, 7.6, 14, 20.5, 27, 33]  # metres of the deck on each level
OUT = {"is_under_construction", "is_abandoned", "is_disused", "is_indoor"}


def spans(rules):
    return [tuple(r.get("between") or (0, 1)) for r in rules]


def lines(city):
    """Every usable piece: [class, width, flags, points, level at each point or None, tunnel at each point or None]."""
    t = pq.read_table(city.work / "segment.parquet")
    get = lambda k: t[k].to_pylist() if k in t.column_names else [None] * t.num_rows
    sub, cls, levels, road, rail, access = map(get, ("subtype", "class", "level_rules", "road_flags", "rail_flags", "access_restrictions"))
    c, i = shapely.get_coordinates(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), return_index=True)
    P, start = city.xy(c), np.searchsorted(i, np.arange(t.num_rows + 1))
    for k in range(t.num_rows):
        if sub[k] not in ("road", "rail") or cls[k] not in CLASS or (sub[k] == "rail" and cls[k] == "unknown"):
            continue
        p = P[start[k] : start[k + 1]]
        d = np.hypot(*np.diff(p, axis=0).T)
        length = d.sum()
        flags = (road if sub[k] == "road" else rail)[k] or []
        every = {v for r in flags for v in r["values"]}
        if length < 0.5 or every & OUT:
            continue
        bridge = spans(r for r in flags if "is_bridge" in r["values"])
        tunnel = spans(r for r in flags if "is_tunnel" in r["values"])
        raised = [(r["value"], *(r.get("between") or (0, 1))) for r in (levels[k] or []) if (r.get("value") or 0) > 0]
        if cls[k] == "monorail" and not bridge and not tunnel:
            bridge = [(0, 1)]
        if cls[k] in ("subway", "light_rail") and not bridge:
            continue  # below ground, or in the street
        link = "is_link" in every
        one_way = any((r.get("when") or {}).get("heading") == "backward" for r in access[k] or [] if r.get("access_type") == "denied")
        head = [CLASS[cls[k]], WIDTH.get(cls[k], 4.6) * (0.62 if link else 1), int(link) | int(one_way) << 1]
        if not bridge and not tunnel:
            yield [*head, p, None, None]
            continue
        u = np.concatenate([[0], np.cumsum(d)]) / length
        marks = [v for s in bridge + tunnel for v in s] + [v for r in raised for v in r[1:]]
        u, old = np.unique(np.concatenate([u, np.linspace(0, 1, max(2, int(length / 18) + 1)), marks])), u
        q = np.column_stack([np.interp(u, old, p[:, 0]), np.interp(u, old, p[:, 1])])
        on, below, level = np.zeros(len(u), bool), np.zeros(len(u), bool), np.zeros(len(u))
        for a, b in bridge:
            on |= (u >= a - 1e-9) & (u <= b + 1e-9)
        for a, b in tunnel:
            below |= (u > a + 1e-9) & (u < b - 1e-9)
        for v, a, b in raised:
            m = (u >= a - 1e-9) & (u <= b + 1e-9)
            level[m] = np.maximum(level[m], v)
        yield [*head, q, np.where(on, np.maximum(level, 1), 0), below]


def climb(L):
    """Replaces the levels by heights in metres."""
    up = [r for r in L if r[4] is not None]
    if not up:
        return
    V, level = np.concatenate([r[3] for r in up]), np.concatenate([r[4] for r in up])
    is_rail = np.concatenate([np.full(len(r[3]), r[0] >= 8) for r in up])
    nodes, at = np.unique(np.round(V * 2).astype(np.int64), axis=0, return_inverse=True)  # points half a metre apart are one
    at, n = at.ravel(), len(nodes)
    cut = np.cumsum([0] + [len(r[3]) for r in up])
    a = np.concatenate([np.arange(s, e - 1) for s, e in zip(cut[:-1], cut[1:])])
    A, B, far = at[a], at[a + 1], np.hypot(*(V[a] - V[a + 1]).T) + 0.01
    high, low, rail = np.zeros(n), np.full(n, 9.0), np.zeros(n, bool)
    np.maximum.at(high, at, level)
    np.minimum.at(low, at, level)
    rail[at[is_rail]] = True
    ends = [np.round(r[3][[0, -1]] * 2).astype(np.int64) for r in L if r[4] is None]
    street = set(map(tuple, np.concatenate(ends).tolist())) if ends else set()
    ground = (low <= 0) | np.array([tuple(k) in street for k in nodes.tolist()])
    want = np.interp(high, range(len(LEVEL)), LEVEL)
    want = np.where(rail & (high > 0), np.maximum(want, 11) - 1.5, want)
    # how far it is along the line to the nearest place on the ground: node n stands for the ground
    g = np.nonzero(ground)[0]
    graph = coo_matrix(
        (np.concatenate([far, far, np.full(len(g), 1e-3)]), (np.concatenate([A, B, np.full(len(g), n)]), np.concatenate([B, A, g]))), (n + 1, n + 1)
    ).tocsr()
    way = dijkstra(graph, indices=n, directed=True)[:n]
    H = np.minimum(want, np.where(np.isfinite(way), way, 1e5) * np.where(rail, 0.03, 0.055))
    # round off the kinks
    side = coo_matrix((np.concatenate([1 / far, 1 / far]), (np.concatenate([A, B]), np.concatenate([B, A]))), (n, n)).tocsr()
    total = np.maximum(np.asarray(side.sum(1)).ravel(), 1e-9)
    for _ in range(60):
        H = np.where(ground, 0, 0.5 * H + 0.5 * np.minimum(side @ H / total, H + 4))
    for r, s, e in zip(up, cut[:-1], cut[1:]):
        r[4] = H[at[s:e]]


def above_ground(L):
    """Takes the tunnels out."""
    for c, w, f, p, h, below in L:
        if below is None or not below.any():
            yield c, w, f, p, h
            continue
        edge = np.nonzero(np.diff(np.concatenate([[0], (~below).astype(int), [0]])))[0].reshape(-1, 2)
        for a, b in edge:
            if b - a > 1:
                yield c, w, f, p[a:b], h[a:b]


def run(city):
    L = list(lines(city))
    climb(L)
    L = list(above_ground(L))
    n = np.array([len(r[3]) for r in L], "i4")
    xy = np.concatenate([r[3] for r in L]) if L else np.zeros((0, 2))
    h = np.concatenate([np.zeros(len(r[3])) if r[4] is None else r[4] for r in L]) if L else np.zeros(0)
    at = pa.array(np.concatenate([[0], np.cumsum(n)]).astype("i4"))
    listed = lambda v: pa.ListArray.from_arrays(at, pa.array(v.astype("f4")))
    head = {k: pa.array([r[i] for r in L], t) for i, (k, t) in enumerate((("class", pa.int8()), ("width", pa.float32()), ("flags", pa.int8())))}
    raised = pa.array([r[4] is not None for r in L], pa.bool_())
    pq.write_table(pa.table({**head, "raised": raised, "x": listed(xy[:, 0]), "y": listed(xy[:, 1]), "h": listed(h)}), city.work / "roads.parquet")
    km, (w, s, e, n_) = {k: 0.0 for k in range(11)}, city.box
    for r in L:
        m, d = (r[3][1:] + r[3][:-1]) / 2, np.hypot(*np.diff(r[3], axis=0).T)
        km[r[0]] += d[(m[:, 0] > w) & (m[:, 0] < e) & (m[:, 1] > s) & (m[:, 1] < n_)].sum() / 1000
    say(f"roads and rail: {len(L):,} lines, {sum(km.values()):,.0f} km within the map, of it motorway {km[0]:.0f}, rail {km[8] + km[9] + km[10]:.0f}; highest deck {h.max(initial=0):.0f} m")


def load(city):
    """[(class, width, flags, points, heights or None), ...]"""
    t = pq.read_table(city.work / "roads.parquet")
    at = t["x"].combine_chunks().offsets.to_numpy()
    x, y, h = (t[k].combine_chunks().values.to_numpy() for k in "xyh")
    P = np.column_stack([x, y]).astype("f8")
    c, w, f, up = (t[k].to_pylist() for k in ("class", "width", "flags", "raised"))
    return [(c[i], w[i], f[i], P[at[i] : at[i + 1]], h[at[i] : at[i + 1]].astype("f8") if up[i] else None) for i in range(t.num_rows)]


if __name__ == "__main__":
    alone(run, __doc__)
