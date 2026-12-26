#!/usr/bin/env python3
"""Packs everything into the files the engine streams: t*_*.png, sky.png, major.png and index.json. The layout is described in FORMAT.md."""

import json
import re
import shutil

import numpy as np
import pyarrow.parquet as pq
import shapely

import roads
import satellite
from common import CELL, REPO, alone, dump, grown, say, table, u1, u2

LEAVES = "trees2.webp"  # the same for every city
LONGEST = 2200  # metres of road in one piece: it is drawn with the cell its middle lies in
MAIN = (0, 1, 2, 8, 9, 10)  # classes always on show: motorways to primary roads, rail


def rgb565(c):
    c = c.astype(int)
    return ((c[..., 0] >> 3) << 11 | (c[..., 1] >> 2) << 5 | c[..., 2] >> 3).astype("u2")


def zorder(x, y):
    """Neighbours in space become neighbours in the file, which packs better."""

    def spread(v):
        v = v.astype("u4")
        for shift, mask in ((8, 0xFF00FF), (4, 0xF0F0F0F), (2, 0x33333333), (1, 0x55555555)):
            v = (v | v << shift) & mask
        return v

    return spread(x >> 6) | spread(y >> 6) << 1


def by_cell(city, x, y):
    """Which of the points lie in each cell."""
    cx, cy = city.cell(x, y)
    ok = np.nonzero((cx >= 0) & (cy >= 0) & (cx < city.nx * 4) & (cy < city.ny * 4))[0]
    k = cx[ok] * 100000 + cy[ok]
    o = ok[np.argsort(k, kind="stable")]
    u, first = np.unique(np.sort(k), return_index=True)
    return {(int(v) // 100000, int(v) % 100000): part for v, part in zip(u, np.split(o, first[1:]))}


def cut(L):
    """Long roads in pieces."""
    for c, w, f, p, h in L:
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        n = max(1, int(np.ceil(s[-1] / LONGEST)))
        for k in range(n):
            a, b = s[-1] * k / n, s[-1] * (k + 1) / n
            u = np.concatenate([[a], s[(s > a) & (s < b)], [b]])
            q = np.column_stack([np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1])])
            yield c, w, f, q, None if h is None else np.interp(u, s, h)


class Tile:
    """The arrays of one 5 km file, filled cell by cell."""

    TYPES = dict(bx="u2", by="u2", bl="u2", bw="u2", ba="u2", bh="u2", bc="u2", bb="u1", bk="u1", th="u1", rh="u1", tx="u2", ty="u2", rx="i2", ry="i2")
    TYPES |= dict(px="i2", py="i2", pn="u2", pr="u1", pk="u1", rn="u2", rc="u1", rf="u1", rw="u1", ph="u2", pc="u2")

    def __init__(self):
        self.parts, self.counts = {k: [] for k in self.TYPES}, []

    def add(self, **arrays):
        for k, a in arrays.items():
            self.parts[k].append(np.atleast_1d(a))

    def boxes(self, b, x0, y0):
        x, y = u2((b["x"] - x0) / CELL, 65535), u2((b["y"] - y0) / CELL, 65535)
        size = b["l"] * b["w"]
        group = np.where((b["h"] > 15) | (size > 700), 0, np.where(size > 95, 1, 2))
        o = np.lexsort((zorder(x, y), group))
        b = {k: v[o] for k, v in b.items()}
        self.add(bx=x[o], by=y[o], bl=u2(b["l"], 50), bw=u2(b["w"], 50), ba=u2(b["a"] / np.pi, 65535), bh=u2(b["h"], 20))
        self.add(bb=u1(b["base"], 4), bk=b["kind"], bc=rgb565(b["rgb"]))
        return np.bincount(group, minlength=3).tolist()

    def outline(self, p, h, kind, rgb, mx, my):
        p = max(shapely.get_parts(shapely.simplify(p, 0.35)), key=shapely.area)
        if p.geom_type != "Polygon" or p.area < 40:
            return 0
        R = [shapely.get_coordinates(p.exterior)[:-1]]
        if not p.exterior.is_ccw:
            R[0] = R[0][::-1]
        R += [shapely.get_coordinates(r)[:-1] for r in p.interiors if shapely.Polygon(r).area > 20]
        # 16 bits hold 1.6 km to either side of the middle
        xy = np.clip(np.round((np.concatenate(R) - [mx, my]) * 20), -32767, 32767)
        self.add(pr=len(R), pn=[len(r) for r in R], px=xy[:, 0], py=xy[:, 1], ph=u2(h, 20), pk=kind, pc=rgb565(rgb))
        return len(xy)

    def road(self, c, w, f, p, h, mx, my):
        xy = np.clip(np.round((p - [mx, my]) * 10), -32767, 32767)
        self.add(rn=len(p), rc=c, rf=f | (0 if h is None else 4), rw=round(w * 10), rx=xy[:, 0], ry=xy[:, 1])
        if h is not None:
            self.add(rh=u1(h, 4))
        return len(p)

    def save(self, path):
        a = {k: np.concatenate(v).astype(self.TYPES[k]) if v else np.zeros(0, self.TYPES[k]) for k, v in self.parts.items()}
        return table(a, path, c=self.counts)


def tiles(city, B, geo, poly, L, T):
    box_at, poly_at = np.nonzero(~poly)[0], np.nonzero(poly)[0]
    boxes = by_cell(city, B["x"][box_at], B["y"][box_at])
    outlines = by_cell(city, B["x"][poly_at], B["y"][poly_at])
    trees = by_cell(city, T[:, 0], T[:, 1])
    pieces = list(cut(L))
    middle = np.array([p[3][len(p[3]) // 2] for p in pieces]).reshape(-1, 2)
    ways = by_cell(city, middle[:, 0], middle[:, 1])
    names, size, total = [], 0, np.zeros(8, int)
    for fx in range(city.nx):
        for fy in range(city.ny):
            t = Tile()
            for j in range(4):
                for i in range(4):
                    k = (fx * 4 + i, fy * 4 + j)
                    x0, y0 = city.gx + k[0] * CELL, city.gy + k[1] * CELL
                    mx, my, n = x0 + CELL / 2, y0 + CELL / 2, [0] * 8
                    if k in boxes:
                        n[:3] = t.boxes({q: v[box_at[boxes[k]]] for q, v in B.items()}, x0, y0)
                    for q in poly_at[outlines.get(k, [])]:
                        m = t.outline(geo[q], B["h"][q], B["kind"][q], B["rgb"][q], mx, my)
                        n[3] += m > 0
                        n[4] += m
                    # the widest first, rail among the streets of class 1
                    for r in sorted((pieces[q] for q in ways.get(k, [])), key=lambda r: r[0] if r[0] < 7 else 1):
                        n[5] += 1
                        n[6] += t.road(*r, mx, my)
                    if k in trees:
                        q = T[trees[k]]
                        t.add(tx=u2((q[:, 0] - x0) / CELL, 65535), ty=u2((q[:, 1] - y0) / CELL, 65535), th=u1(q[:, 2], 7))
                        n[7] = len(q)
                    t.counts.append([int(v) for v in n])
                    total += n
            if any(map(any, t.counts)):
                size += t.save(city.out / f"t{fx}_{fy}.png")
                names.append(f"{fx}_{fy}")
    say(f"tiles: {len(names)} files, {size / 1e6:.1f} MB; boxes {total[:3].sum():,}, outlines {total[3]:,}, roads {total[5]:,}, trees {total[7]:,}")
    return names


def skyline(city, B, poly):
    m = ~poly & (B["h"] > 34) & (B["l"] * B["w"] > 120)
    b = {k: v[m] for k, v in B.items()}
    a = dict(x=b["x"].astype("f4"), y=b["y"].astype("f4"), l=u2(b["l"], 50), w=u2(b["w"], 50), a=u2(b["a"] / np.pi, 65535), h=u2(b["h"], 20))
    table({**a, "b": u1(b["base"], 4), "k": u1(b["kind"]), "c": rgb565(b["rgb"])}, city.out / "sky.png")
    return int(m.sum())


def main_roads(city, L):
    # lines that leave the map end a little beyond it
    w, s, e, n = grown(city.box, 1000)
    L = [r for r in cut(r for r in L if r[0] in MAIN) if w < r[3][len(r[3]) // 2][0] < e and s < r[3][len(r[3]) // 2][1] < n]
    P = [
        shapely.get_coordinates(shapely.simplify(shapely.linestrings(np.column_stack([p, np.zeros(len(p)) if h is None else h])), 1.2), include_z=True)
        for _, _, _, p, h in L
    ]
    q = np.concatenate(P) if P else np.zeros((0, 3))
    a = dict(n=np.array([len(p) for p in P], "u2"), c=u1([r[0] for r in L]), f=u1([r[2] for r in L]), w=u1([r[1] for r in L], 10))
    table({**a, "x": q[:, 0].astype("f4"), "y": q[:, 1].astype("f4"), "h": u1(q[:, 2], 4)}, city.out / "major.png")
    return len(L)


def run(city):
    for f in city.out.glob("t*_*.png"):
        f.unlink()
    t = pq.read_table(city.work / "shapes.parquet")
    B = {k: t[k].to_numpy().astype("f8") for k in ("x", "y", "l", "w", "a", "h", "base", "kind")}
    B["kind"] = B["kind"].astype("u1")
    B["rgb"] = np.column_stack([t[k].to_numpy() for k in "rgb"])
    geo, poly = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), t["poly"].to_numpy(zero_copy_only=False)
    L, T = roads.load(city), np.load(city.work / "trees.npy")
    names = tiles(city, B, geo, poly, L, T)
    say(f"skyline: {skyline(city, B, poly):,} towers; main roads and rail: {main_roads(city, L):,} lines")
    photos = sorted(f.stem for f in city.out.glob("*.webp") if re.fullmatch(r"[po]\d+_\d+", f.stem))
    photo = [k for k in photos if k[0] == "o"] + [k[1:] for k in photos if k[0] == "p"]
    wet = json.loads((city.work / "wet.json").read_text())
    index = {"city": city.id, "files": names, "gx": city.gx, "gy": city.gy, "s": CELL, "photo": photo, "syn": [], "wet": wet["squares"]}
    if wet["points"]:
        x, y = np.array(wet["points"]).T
        index["water"] = np.median(satellite.sample(city, np.load(city.work / "satellite.npz")["rgb"], x, y), 0).astype(int).tolist()
    dump(index, city.out / "index.json")
    if not (city.out / LEAVES).exists() and (REPO / "data" / LEAVES).exists():
        shutil.copy(REPO / "data" / LEAVES, city.out / LEAVES)


if __name__ == "__main__":
    alone(run, __doc__)
