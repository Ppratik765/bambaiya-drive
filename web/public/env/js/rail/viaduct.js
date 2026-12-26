// The viaduct: box girders cast in segments and set on piers, single where the tracks part, twin where they run side by side,
// on two levels along Rama I road.
import { Shape, frame, show } from './shape.js';
import { K } from './shade.js';
import { tracks, STATIONS, PIERS } from './line.js';
import { UV } from './sheet.js';

export const CONCRETE = 0xa5a39c,
  PALE = 0xb3b1a9,
  BED = 0x8d8a82,
  STEEL = 0x8f9391;
// measures of a girder, from the top of the rail
export const HALF = 2.13, // middle of the track to the outer face
  LIP = 0.75, // top of the parapet
  DEEP = 2.15, // underside of the box
  BED_H = -0.4;
const TWIN = 5.35; // tracks closer than this share one box

// ---- pieces of the city, each its own mesh so that what lies behind the camera costs nothing ----
const CHUNK = 260,
  chunks = new Map();
export function chunk(x, y) {
  const k = Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK);
  chunks.has(k) ||
    chunks.set(k, {
      big: new Shape(),
      fine: new Shape(),
      x: (Math.floor(x / CHUNK) + 0.5) * CHUNK,
      y: (Math.floor(y / CHUNK) + 0.5) * CHUNK,
    });
  return chunks.get(k);
}
const T = tracks();

// ---- stations: a straight frame through the middle, u along the first track of the pair ----
export const stops = STATIONS.map((S) => {
  const [p, q] = S.pair.map((k) => {
    const t = T[k],
      n = t.near(...S.at),
      a = t.at(n.s - S.half),
      b = t.at(n.s + S.half);
    return { k, a, b, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  });
  const ang = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]),
    x = (p.m[0] + q.m[0]) / 2,
    y = (p.m[1] + q.m[1]) / 2;
  return { ...S, x, y, ang, F: frame(x, y, 0, ang), gauge: Math.hypot(p.m[0] - q.m[0], p.m[1] - q.m[1]) / 2, rail: p.a[2] };
});
// where the girders rest inside a station
export const footings = (S) => (S.two ? [-96, -72, -48, -24, 0, 24, 48, 72, 96] : [-75, -50, -25, 0, 25, 50, 75]);

// ---- where a line across meets the tracks ----
function crossing(t, x, y, nx, ny, reach) {
  let best = null;
  for (let i = 0; i + 1 < t.n; i++) {
    const a = (t.x[i] - x) * ny - (t.y[i] - y) * nx,
      b = (t.x[i + 1] - x) * ny - (t.y[i + 1] - y) * nx;
    if (a * b > 0 || Math.abs(t.x[i] - x) + Math.abs(t.y[i] - y) > 60) continue;
    const f = a / (a - b || 1),
      s = t.s[i] + f * (t.s[i + 1] - t.s[i]),
      p = t.at(s),
      v = (p[0] - x) * nx + (p[1] - y) * ny;
    if (Math.abs(v) < reach && (!best || Math.abs(v) < Math.abs(best.v))) best = { v, s, h: p[2] };
  }
  return best;
}
const rests = { A: [], B: [], C: [], D: [] };
const bents = PIERS.map(([x, y, deg, cols], no) => {
  const a = (deg * Math.PI) / 180,
    decks = [];
  for (const k in T) {
    const c = crossing(T[k], x, y, Math.cos(a), Math.sin(a), cols ? 19 : 11);
    if (!c) continue;
    decks.push({ k, ...c });
    rests[k].push(c.s);
  }
  return { x, y, F: frame(x, y, 0, a - Math.PI / 2), cols: cols || [0], frame: !!cols, decks, no: no + 1 };
});
for (const S of stops)
  for (const k in T)
    for (const u of footings(S)) {
      const p = S.F(u, 0, 0),
        n = T[k].near(p[0], p[1]);
      if (n.d < 11) rests[k].push(n.s);
    }

// noise barriers: track, side (1 = left of the way the points run), from and to as places
const BARRIERS = [
  ['A', 1, [575, 86], [905, 30]],
  ['B', 1, [1880, -132], [1600, -85]],
  ['D', -1, [1004, -210], [968, -440]],
].map(([k, side, a, b]) => {
  const s = [T[k].near(...a).s, T[k].near(...b).s].sort((p, q) => p - q);
  return { k, side, s0: s[0], s1: s[1] };
});

// the neighbour that shares the box with track k at s: half the distance to it, signed to the left
const mates = { A: ['D', 'B'], B: ['C', 'A'], C: ['B', 'D'], D: ['A', 'C'] };
function mate(k, s) {
  const p = T[k].at(s);
  for (const m of mates[k]) {
    const n = T[m].near(p[0], p[1]);
    if (n.d > TWIN + 1 || n.i < 1 || n.i > T[m].n - 2) continue;
    const q = T[m].at(n.s),
      v = -(q[0] - p[0]) * p[4] + (q[1] - p[1]) * p[3];
    if (Math.abs(v) < TWIN && Math.abs(v) > 3.5 && Math.abs(q[2] - p[2]) < 0.3) return v / 2;
  }
  return 0;
}
// half section, from the edge of the bed outwards and round to the underside; w = where it meets its twin, wide = the far side is joined
const half = (w, wide) =>
  w
    ? [...Array(6).fill([w, BED_H]), [w, -DEEP]]
    : [
        [HALF - 0.2, BED_H],
        [HALF - 0.2, LIP],
        [HALF, LIP],
        [HALF, LIP - 1.62],
        [HALF - 0.16, LIP - 1.7],
        [wide ? 0.95 : 1.4, -1.12],
        [wide ? -0.2 : 1.0, -DEEP],
      ];
function span(k, s0, s1, seed) {
  const t = T[k],
    at = (s) => t.at(s),
    turn = Math.abs(((Math.atan2(at(s1)[4], at(s1)[3]) - Math.atan2(at(s0)[4], at(s0)[3]) + 9.4248) % 6.2832) - 3.1416),
    n = Math.max(2, Math.ceil((s1 - s0) / 11), Math.ceil(turn / 0.035)),
    path = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n,
      p = at(s);
    path.push({ s: s - s0, at: s, p, m: mate(k, s), F: frame(p[0], p[1], p[2], Math.atan2(p[4], p[3])) });
  }
  const mid = path[path.length >> 1],
    C = chunk(mid.p[0], mid.p[1]);
  for (let i = 0; i < n;) {
    let j = i + 1;
    const side = Math.sign(path[i].m && path[i + 1].m);
    while (j < n && Math.sign(path[j].m && path[j + 1].m) === side) j++;
    run(C, k, path.slice(i, j + 1), side, seed);
    i = j;
  }
  // lamps, where the surface shader puts their glow
  const side = Math.sign(mid.m);
  if (side <= 0)
    for (let s = 7; s < s1 - s0 - 3; s += 14) {
      const p = at(s0 + s),
        F = frame(p[0], p[1], p[2], Math.atan2(p[4], p[3])),
        v = side ? mid.m : 0;
      C.fine.ink(K.lamp, 0xffc98a, 0.55).box(F, -0.35, 0.35, v - 0.1, v + 0.1, -DEEP - 0.09, -DEEP + 0.02);
    }
}
// does a platform lie over the edge of the deck here, on side o of the track? Then the edge carries no handrail
const boarded = (q, o) =>
  stops.some((S) => {
    const dx = q.p[0] - S.x,
      dy = q.p[1] - S.y,
      c = Math.cos(S.ang),
      s = Math.sin(S.ang),
      v = dy * c - dx * s,
      same = q.p[3] * c + q.p[4] * s > 0 ? 1 : -1; // the way the track is counted against the station's own
    if (Math.abs(dx * c + dy * s) > (S.two ? 77 : S.half + 1) || Math.abs(v) > 12) return false;
    return Math.sign(v) * o * same === (S.two ? -1 : 1);
  });
function run(C, k, path, side, seed) {
  const L = side > 0,
    R = side < 0,
    sec = (p) => {
      const r = half(R ? -p.m : 0, L),
        l = half(L ? p.m : 0, R).map(([v, h]) => [-v, h]);
      return [...r, ...l];
    };
  // v is counted to the left; the list below runs right side first with v mirrored, so flip it back
  const section = (p) => sec(p).map(([v, h]) => [-v, h]),
    w = Math.abs(path[path.length >> 1].m),
    E = [[7, 0, K.bed, BED, 0, L ? w : HALF - 0.2, seed, R ? -w : 0.2 - HALF]];
  for (const [o, free] of [
    [0, !R],
    [7, !L],
  ]) {
    const twin = side !== 0;
    if (free)
      E.push(
        [o, o + 1, K.girder, PALE, 0, 1.15, seed, 0],
        [o + 1, o + 2, K.girder, PALE, 0, 0.03, seed, 0.2],
        [o + 2, o + 3, K.girder, PALE, 0, 0, seed, 1.62],
        [o + 3, o + 4, K.girder, CONCRETE, 0, 1.64, seed, 1.8],
        [o + 4, o + 5, K.girder, CONCRETE, 0, 1.8, seed, 2.4],
        [o + 5, o + 6, K.girder, CONCRETE, 0, 2.4, seed, twin ? 3.9 : 3.5],
      );
  }
  E.push([6, 13, K.soffit, CONCRETE, 0, R ? 0 : L ? -(w + 0.2) : -1, seed, L ? 0 : R ? w + 0.2 : 1]);
  C.big.sweep(path, section, E);
  // open ends, seen where the box changes shape
  for (const p of [path[0], path.at(-1)]) {
    const S = section(p);
    C.big.ink(K.girder, CONCRETE, 0, seed);
    C.big.quad(p.F(0, ...S[13]), p.F(0, ...S[6]), p.F(0, ...S[5]), p.F(0, ...S[12]), [
      [1, 3],
      [2, 3],
      [2, 2],
      [1, 2],
    ]);
  }
  // rails on their plinths, the live rail under its cover, the cable trough
  const fine = C.fine;
  for (const g of [-0.7175, 0.7175]) {
    fine.sweep(
      path,
      () => [
        [g + 0.3, BED_H],
        [g + 0.3, -0.19],
        [g - 0.3, -0.19],
        [g - 0.3, BED_H],
      ],
      [
        [0, 1, K.bed, PALE, 0, g + 0.3, seed, g + 0.3],
        [1, 2, K.bed, PALE, 0, g + 0.3, seed, g - 0.3],
        [2, 3, K.bed, PALE, 0, g - 0.3, seed, g - 0.3],
      ],
    );
    fine.sweep(
      path,
      () => [
        [g + 0.036, -0.19],
        [g + 0.036, 0],
        [g - 0.036, 0],
        [g - 0.036, -0.19],
      ],
      [
        [0, 1, K.rail, 0xffffff],
        [1, 2, K.rail, 0xffffff],
        [2, 3, K.rail, 0xffffff],
      ],
    );
  }
  const strip = (v0, v1, h0, h1, kind, color) =>
    fine.sweep(
      path,
      () => [
        [v0, h0],
        [v0, h1],
        [v1, h1],
        [v1, h0],
      ],
      [
        [0, 1, kind, color, 0, 0.5, seed],
        [1, 2, kind, color, 0, 0.5, seed],
        [2, 3, kind, color, 0, 0.5, seed],
      ],
    );
  const out = L ? -1 : 1; // the free side
  strip(out * 1.52, out * 1.34, 0.02, 0.2, K.steel, 0xbdb48f);
  strip(out * (HALF - 0.21), out * 1.62, BED_H, -0.08, K.pier, PALE);
  for (const o of [!L && 1, !R && -1])
    if (o) {
      strip(o * 1.84, o * 1.74, -1.13, -1.03, K.steel, STEEL);
      const B = BARRIERS.find((b) => b.k === k && b.side === o && path[0].at < b.s1 && path.at(-1).at > b.s0),
        rail = [
          [o * (HALF - 0.09), LIP],
          [o * (HALF - 0.09), LIP + (B ? 1.9 : 0.5)],
        ];
      const open = path.filter((q) => !boarded(q, o));
      if (open.length > 1)
        (B ? C.big : fine).sweep(open, () => rail, [B ? [0, 1, K.barrier, 0x6d7d78] : [0, 1, K.bars, 0xa9aca8, 0, 0, 1]]);
    }
}

// ---- piers ----
const D = 1.75; // depth of a crosshead at the column
function head(S, F, v0, v1, top, c0, c1, th = 1.05, d = D, tip = 0.95) {
  const lo = Math.min(v0, c0 - 0.9),
    hi = Math.max(v1, c1 + 0.9),
    P = [
      [lo, top],
      [hi, top],
    ];
  if (hi > c1 + 1.7) P.push([hi, top - tip], [c1 + 1.3, top - d]);
  else P.push([hi, top - d]);
  if (lo < c0 - 1.7) P.push([c0 - 1.3, top - d], [lo, top - tip]);
  else P.push([lo, top - d]);
  S.prism(F, P, -th, th);
}
export const shaft = (S, F, c, h0, h1, a = 0.85, b = 1, flare = 0.75) =>
  S.column(
    F,
    [
      [h0, a, b, c],
      [Math.max(h1 - 2.4, h0 + 0.1), a, b, c],
      [Math.max(h1 - 1.2, h0 + 0.2), a + flare * 0.04, b + flare * 0.22, c],
      [Math.max(h1 - 0.45, h0 + 0.3), a + flare * 0.1, b + flare * 0.62, c],
      [h1 + 0.05, a + flare * 0.16, b + flare, c],
    ],
    0.42,
  );
const bearing = (S, F, v, h, top) => {
  S.ink(K.pier, PALE, 0.05);
  for (const o of [-0.62, 0.62]) S.box(F, -0.4, 0.4, v + o - 0.36, v + o + 0.36, top - 0.02, h - DEEP - 0.09, 'h');
  S.ink(K.rubber, 0x202020);
  for (const o of [-0.62, 0.62]) S.box(F, -0.28, 0.28, v + o - 0.26, v + o + 0.26, h - DEEP - 0.1, h - DEEP + 0.01, 'hH');
};
function pier(B, walkway) {
  const { F, decks, cols } = B;
  if (!decks.length) return;
  const { big, fine } = chunk(B.x, B.y),
    lowest = Math.min(...decks.map((d) => d.h)),
    low = decks.filter((d) => d.h < lowest + 1.3),
    high = decks.filter((d) => d.h >= lowest + 1.3),
    top = lowest - DEEP - 0.34,
    c0 = cols[0],
    c1 = cols.at(-1),
    seed = B.no * 37;
  big.ink(K.pier, CONCRETE, 0.1, seed);
  const v = low.map((d) => d.v),
    // an upper deck beside the lower ones stands on a post of its own; one above them needs a frame around the trains
    stacked = high.some((d) => low.some((l) => Math.abs(l.v - d.v) < HALF + 0.75)),
    legs = [];
  if (stacked) {
    const a = Math.min(...v, ...high.map((d) => d.v)) - HALF - 0.62,
      b = Math.max(...v, ...high.map((d) => d.v)) + HALF + 0.62;
    if (B.frame) {
      legs.push(...cols);
      if (a < c0 - 5) legs.unshift(a);
      if (b > c1 + 5) legs.push(b);
    } else legs.push(a, b);
  }
  const posts = stacked ? [] : high.map((d) => d.v),
    v0 = Math.min(...v.map((q) => q - 1.45), ...legs.map((q) => q - 0.62), ...posts.map((q) => q - 0.85)),
    v1 = Math.max(...v.map((q) => q + 1.45), ...legs.map((q) => q + 0.62), ...posts.map((q) => q + 0.85));
  head(big, F, v0, v1, top, c0, c1);
  for (const c of cols) shaft(big, F, c, -0.3, top - D, 0.85, B.frame ? 0.85 : 1, B.frame ? 0.25 : 0.75);
  for (const d of low) bearing(d.h > lowest + 0.3 ? big : fine, F, d.v, d.h, top);
  big.ink(K.pier, CONCRETE, 0.06, seed + 9);
  if (stacked) {
    const hi = Math.min(...high.map((d) => d.h));
    for (const l of legs) shaft(big, F, l, top - 0.4, hi + 0.35, 0.62, 0.5, 0);
    // the beam lies in the depth of the girders: there is no room for more above the lower trains
    big.box(F, -1.05, 1.05, legs[0] - 0.45, legs.at(-1) + 0.45, hi - DEEP - 0.2, hi - 0.47);
  } else
    for (const d of high) {
      const t = d.h - DEEP - 0.34;
      shaft(big, F, d.v, top - 0.4, t - 1.05, 0.68, 0.72, 0.5);
      head(big, F, d.v - 1.5, d.v + 1.5, t, d.v, d.v, 0.85, 1.05, 0.7);
      bearing(fine, F, d.v, d.h, t);
    }
  // foot, drain pipe, number, and lamps on the crosshead that light the road either side
  for (const c of cols) {
    big.ink(K.pier, PALE, 0.1, seed + 3).box(F, -1.25, 1.25, c - 1.35, c + 1.35, -0.2, 0.42, 'h');
    fine.ink(K.steel, STEEL).tube(F, [0.9, c + 0.45, 0.4], [0.9, c + 0.45, top - D - 1.1], 0.075);
    for (const h of [2.6, 5.4, 8]) if (h < top - D - 1.5) fine.box(F, 0.8, 1, c + 0.34, c + 0.56, h, h + 0.08);
    for (const q of [-1, 1])
      fine.picture(F, [q * 0.865, c - q * 0.42, 2.45], [0, q * 0.84, 0], [0, 0, 0.42], UV.number(B.no), 0.16);
  }
  if (walkway && B.x > 575 && B.x < 1262 && B.y < 95) {
    big.ink(K.pier, CONCRETE, 0.25, seed + 5);
    big.prism(
      F,
      [
        [-2.9, 5.92],
        [2.9, 5.92],
        [2.9, 5.55],
        [1.1, 5.1],
        [-1.1, 5.1],
        [-2.9, 5.55],
      ],
      -0.5,
      0.5,
    );
  }
}
export function build({ walkway }) {
  const jobs = [];
  for (const k in T) {
    const S = [0, ...rests[k].sort((a, b) => a - b), T[k].len].filter((s, i, a) => !i || s - a[i - 1] > 4);
    S[S.length - 1] = T[k].len;
    for (let i = 0; i + 1 < S.length; i += 8)
      jobs.push(() => {
        for (let j = i; j < Math.min(i + 8, S.length - 1); j++) span(k, S[j], S[j + 1], (j * 29 + k.charCodeAt(0) * 7) & 255);
      });
  }
  for (let i = 0; i < bents.length; i += 20) jobs.push(() => bents.slice(i, i + 20).forEach((b) => pier(b, walkway)));
  // signals before and behind every station
  jobs.push(() => {
    for (const S of stops)
      for (const k in T) {
        const n = T[k].near(S.x, S.y);
        if (n.d > 12) continue;
        const go = k === 'B' || k === 'C' ? 1 : -1; // the way the trains run
        for (const [d, green] of [
          [S.half + 9, 0],
          [-S.half - 24, 1],
        ]) {
          const s = n.s + d * go;
          if (s < 5 || s > T[k].len - 5) continue;
          const p = T[k].at(s),
            F = frame(p[0], p[1], p[2], Math.atan2(p[4], p[3]) + (go > 0 ? 0 : Math.PI)),
            B = chunk(p[0], p[1]).fine;
          B.ink(K.steel, 0x6a7072).tube(F, [0, 1.98, 0.7], [0, 1.98, 2.1], 0.05, 6);
          B.ink(K.steel, 0x15181a).box(F, -0.1, 0.12, 1.8, 2.16, 2.1, 2.95);
          B.ink(K.lamp, 0xff2a18, green ? 0.02 : 0.9).box(F, -0.13, -0.1, 1.88, 2.08, 2.2, 2.4);
          B.ink(K.lamp, 0x2dff7a, green ? 0.9 : 0.02).box(F, -0.13, -0.1, 1.88, 2.08, 2.62, 2.82);
        }
      }
  });
  // the tail beyond National Stadium ends in buffer stops and a wall
  jobs.push(() => {
    for (const k of ['C', 'D']) {
      const p = T[k].at(0.6),
        F = frame(p[0], p[1], p[2], Math.atan2(p[4], p[3])),
        { big, fine } = chunk(p[0], p[1]);
      big.ink(K.girder, PALE, 0, 5).box(F, -0.6, -0.35, -2.5, 2.5, BED_H, 1.5);
      fine.ink(K.steel, 0xb5352a).box(F, 3, 3.3, -1.1, 1.1, 0.75, 1.15);
      for (const v of [-0.72, 0.72])
        fine.ink(K.steel, 0x3c4245).tube(F, [3.1, v, 1], [1.2, v, -0.1], 0.09, 6).tube(F, [3.1, v, 1.1], [3.1, v, -0.1], 0.09, 6);
      fine.ink(K.lamp, 0xff2a18, 0.8).box(F, 3.3, 3.34, -0.12, 0.12, 1.2, 1.4);
    }
  });
  return jobs;
}
// lamps under the deck, for whoever lights the street: [x, y, radius, colour]
export function glow() {
  const L = [];
  for (const k of ['B', 'C', 'A', 'D'])
    for (let s = 7; s < T[k].len; s += 28) {
      const p = T[k].at(s);
      if (!L.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 15)) L.push([p[0], p[1], 10, [1.5, 1.08, 0.66]]);
    }
  return L;
}
const shown = [];
export const finish = () =>
  [...chunks.values()].map((C) => () => {
    const big = show(C.big),
      fine = show(C.fine, { shadow: false });
    if (fine) shown.push({ part: fine, c: fine.mesh.geometry.boundingSphere });
    C.big = C.fine = null;
    tris.big += big?.tris || 0;
    tris.fine += fine?.tris || 0;
  });
export const tris = { big: 0, fine: 0 };
export function update(eye, range) {
  for (const s of shown)
    s.part.visible = Math.hypot(s.c.center.x - eye.x, s.c.center.y - eye.y, s.c.center.z - eye.z) < s.c.radius + range;
}
