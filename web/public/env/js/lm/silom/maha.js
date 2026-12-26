// MahaNakhon. The tower is a grid of 22 by 22 cells on every storey; a ribbon of cells is left out that winds up round it. The bitmap of
// every storey is in plan.js. Walls, terraces and soffits are found by comparing cells with their neighbours at the side, below and above.
import { MAHA, TALL } from './plan.js';
import { dec, frame, grow } from './both.js';
import { along, plate } from './masonry.js';
import { bench, bollard, crowd, GREENS } from './life.js';
import { rnd, inset, insideP, edgeDist, box } from '../../hero/util.js';
const { x, y, a, cell: C, n: N } = MAHA,
  HALF = (N * C) / 2,
  F = frame(x, y, a),
  // grid line numbers to plan points
  G = (i, j) => F(i * C - HALF, j * C - HALF);
// storeys as sets of cells, lowest first: { y0, y1, has(i, j) }
const storeys = MAHA.storeys
  .map(([y0, y1, s]) => {
    const rows = Array.from({ length: N }, (_, j) => parseInt(s.slice(j * 6, j * 6 + 6), 16));
    return { y0: y0 / 10, y1: y1 / 10, rows, has: (i, j) => i >= 0 && j >= 0 && i < N && j < N && !!((rows[j] >> i) & 1) };
  })
  .sort((p, q) => p.y0 - q.y0);
// the four sides: walls run along them with the outside on the right. at(plane, t) -> grid point, cell(plane, t) -> the cell behind the wall
const SIDES = [
  { d: [0, -1], at: (p, t) => [t, p], cell: (p, t) => [t, p] }, // south
  { d: [1, 0], at: (p, t) => [p, t], cell: (p, t) => [p - 1, t] }, // east
  { d: [0, 1], at: (p, t) => [N - t, p], cell: (p, t) => [N - 1 - t, p - 1] }, // north
  { d: [-1, 0], at: (p, t) => [p, N - t], cell: (p, t) => [p, N - 1 - t] }, // west
];
// wall rectangles of all storeys, equal runs on neighbouring storeys joined: { side, p, t0, t1, y0, y1, n }
function faces(list) {
  const open = new Map(),
    out = [];
  for (const s of list) {
    const now = new Map();
    SIDES.forEach((S, side) => {
      for (let p = 0; p <= N; p++)
        for (let t = 0; t < N; t++) {
          const wall = (q) => {
            if (q >= N) return false;
            const [i, j] = S.cell(p, q);
            return s.has(i, j) && !s.has(i + S.d[0], j + S.d[1]);
          };
          if (!wall(t)) continue;
          let e = t + 1;
          while (wall(e)) e++;
          now.set([side, p, t, e, (s.y1 - s.y0).toFixed(1)].join(), { side, p, t0: t, t1: e, y0: s.y0, y1: s.y1, n: 1 });
          t = e;
        }
    });
    for (const [key, f] of now) {
      const o = open.get(key);
      if (o && Math.abs(o.y1 - f.y0) < 0.01) ((o.y1 = f.y1), o.n++, now.set(key, o));
      else out.push(f);
    }
    open.clear();
    for (const [key, f] of now) open.set(key, f);
  }
  return out;
}
// cells of a set as few rectangles: [i0, j0, i1, j1]
function rects(has) {
  const used = new Set(),
    out = [],
    free = (i, j) => i < N && j < N && has(i, j) && !used.has(i + j * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      if (!free(i, j)) continue;
      let i1 = i,
        j1 = j + 1;
      while (free(i1, j)) i1++;
      const row = (r) => {
        for (let q = i; q < i1; q++) if (!free(q, r)) return false;
        return true;
      };
      while (row(j1)) j1++;
      for (let q = i; q < i1; q++) for (let r = j; r < j1; r++) used.add(q + r * N);
      out.push([i, j, i1, j1]);
    }
  return out;
}
const quad = ([i0, j0, i1, j1]) => [G(i0, j0), G(i1, j0), G(i1, j1), G(i0, j1)];
const none = { has: () => false };
const outer = (f) => (f.side === 1 || f.side === 2 ? f.p === N : f.p === 0);
const WARM = 0xffcf96;

// the last entry of the survey, 305 to 314 m, is the head, made by hand below
const tower = storeys.filter((s) => s.y0 < 305);

// ---- from afar ----
export function far(t) {
  for (const f of faces(tower)) {
    const S = SIDES[f.side],
      p = G(...S.at(f.p, f.t0)),
      q = G(...S.at(f.p, f.t1)),
      l = (f.t1 - f.t0) * C;
    t.look(outer(f) ? 'mn-skin' : 'mn-pixel');
    t.quad([...p, f.y0], [...q, f.y0], [...q, f.y1], [...p, f.y1], [[0, 0], [l, 0], [l, f.y1 - f.y0], [0, f.y1 - f.y0]]); // prettier-ignore
  }
  tower.forEach((s, n) => {
    const up = tower[n + 1] || none;
    for (const r of rects((i, j) => s.has(i, j) && !up.has(i, j))) t.flat(quad(r), s.y1);
  });
  head(t);
  foot(t);
}
// ---- close by ----
export function* near(t) {
  const k = t.k,
    r = rnd(3.7);
  for (const f of faces(tower)) {
    const S = SIDES[f.side],
      out = outer(f),
      tall = f.y1 - f.y0 > f.n * 4.2;
    k.wall([G(...S.at(f.p, f.t0)), G(...S.at(f.p, f.t1))], f.y0, f.y1, tall ? (out ? 'mn-skin-hi' : 'mn-pixel-hi') : out ? 'mn-skin' : 'mn-pixel', { up: true, relief: false, seed: (f.side * 0.231 + f.p * 0.0417 + f.t0 * 0.013) % 1 }); // prettier-ignore
  }
  yield;
  const upper = { has: (i) => i < 10 };
  for (let n = 0; n <= tower.length; n++) {
    const s = tower[n] || upper,
      low = tower[n - 1] || none,
      h = tower[n]?.y0 ?? TOP;
    if (n) terrace(k, low, s, h, r);
    if (n) soffit(k, low, s, h);
    if (n % 6 === 5) yield;
  }
  head(t);
  roofTop(k, r);
  yield;
  foot(t);
}
// open cells that have a floor: decks with a glass balustrade, planters, chairs
function terrace(k, low, s, h, r) {
  const open = (i, j) => low.has(i, j) && !s.has(i, j);
  for (const q of rects(open)) k.flat(quad(q), h + 0.04, 'si-deck', { a });
  // the balustrade follows the edge of the floor below
  for (const S of SIDES)
    for (let p = 0; p <= N; p++)
      for (let t = 0; t < N; t++) {
        const edge = (q) => {
          if (q >= N) return false;
          const [i, j] = S.cell(p, q);
          return open(i, j) && !low.has(i + S.d[0], j + S.d[1]) && !s.has(i + S.d[0], j + S.d[1]);
        };
        if (!edge(t)) continue;
        let e = t + 1;
        while (edge(e)) e++;
        const g = (q, d) => {
          const [i, j] = S.at(p, q);
          return G(i - S.d[0] * d, j - S.d[1] * d);
        };
        k.fence([g(t, 0.05), g(e, 0.05)], h + 0.06, { glass: true });
        // planting box behind the glass, on some cells
        for (let q = t; q < e; q++) {
          if (!r.is(0.5)) continue;
          const [x, y] = g(q + 0.5, 0.3);
          k.part('planter', x, y, h + 0.05, { a: Math.atan2(S.d[0], -S.d[1]) + a, size: [C * 0.96, 1.5, 1.5], color: 0xdedcd4 });
          if (r.is(0.45)) k.shrub(x, y, h + 0.4, r.in(0.7, 1.3), r.pick([0x4e7a34, 0x3f6b2a, 0x5f8a3c]));
        }
        t = e;
      }
  for (const [i0, j0, i1, j1] of rects(open)) {
    if ((i1 - i0) * (j1 - j0) < 4) continue;
    const m = G((i0 + i1) / 2, (j0 + j1) / 2);
    if (r.is(0.5)) k.tree(m[0], m[1], h + 0.05, r.in(2.4, 3.3));
    else k.part('lounger', m[0], m[1], h + 0.05, { a: a + r.int(0, 3) * 1.571, color: 0xf2efe6 });
  }
}
// cells that hang over nothing: smooth white undersides with small lamps
function soffit(k, low, s, h) {
  const R = rects((i, j) => s.has(i, j) && !low.has(i, j));
  if (!R.length) return;
  k.solid((b) => {
    b.ink(0xe9e8e2, k.H.clean);
    for (const q of R) plate(b, quad(q), h - 0.02, true);
    b.ink(0xffd9a0, k.H.lamp);
    for (const [i0, j0, i1, j1] of R)
      for (let i = i0; i < i1; i++)
        for (let j = j0; j < j1; j++) {
          if ((i + j) % 2) continue;
          const [e, n] = G(i + 0.5, j + 0.5);
          plate(b, [[e - 0.11, n - 0.11], [e + 0.11, n - 0.11], [e + 0.11, n + 0.11], [e - 0.11, n + 0.11]], h - 0.04, true); // prettier-ignore
        }
  });
  for (const [i0, j0, i1, j1] of R) k.lamp(...G((i0 + i1) / 2, (j0 + j1) / 2), h - 0.25, { color: WARM, size: 0.2, power: 1.3 });
}
// ---- the head: only the western ten cells go on above 305 m. A deck with the round bar at 310 m, the glass tray over its south edge,
// steps with seats up to the peak at 314 m ----
const TOP = tower[tower.length - 1].y1,
  DECK = 310,
  PEAK = 314.2,
  EAST = -HALF + 10 * C,
  RISE = 5; // north of this line lies the peak
function head(t) {
  const plain = { program: 'none', parapet: 0, beacons: false, surface: 'si-deck' };
  t.mass(F.rect(-HALF, -HALF, EAST, HALF), TOP, DECK, 'mn-top', { up: true, relief: false, roof: plain });
  t.mass(F.rect(-HALF, RISE, EAST, HALF), DECK, PEAK, 'mn-skin', { up: true, relief: false, roof: plain });
}
function roofTop(k, r) {
  const H = k.H,
    e = HALF,
    cx = (-e + EAST) / 2,
    rail = (h, ...P) => k.fence(P.map(([u, v]) => F(u, v)), h, { glass: true }), // prettier-ignore
    // white steel round the open edges, so that the decks are read from far off as well
    rim = (b, u0, v0, u1, v1, h) =>
      b.box((u0 + u1) / 2, h, -(v0 + v1) / 2, Math.abs(u1 - u0) + 0.16, 0.16, Math.abs(v1 - v0) + 0.16);
  rail(DECK, [-e + 0.1, RISE], [-e + 0.1, -e + 0.1], [EAST - 0.1, -e + 0.1], [EAST - 0.1, RISE]);
  rail(PEAK, [EAST - 0.1, RISE], [EAST - 0.1, e - 0.1], [-e + 0.1, e - 0.1], [-e + 0.1, RISE]);
  k.solid((b) => {
    b.at(x, y, a, 0).ink(0xeef0ee, H.washed);
    for (const [u0, v0, u1, v1, h] of [[-e, -e, EAST, -e, DECK - 0.1], [-e, -e, -e, RISE, DECK - 0.1], [EAST, -e, EAST, RISE, DECK - 0.1], [-e, e, EAST, e, PEAK - 0.1], [-e, RISE, -e, e, PEAK - 0.1], [EAST, RISE, EAST, e, PEAK - 0.1]]) rim(b, u0, v0, u1, v1, h); // prettier-ignore
    // glass tray on white beams, 4 m out over the edge
    const L = 16.5,
      D = 4.4;
    b.at(...F(cx, -e - D / 2 + 0.2), a, DECK)
      .ink(0xb8d8e0, H.pane)
      .box(0, -0.06, 0, L, 0.06, D);
    b.ink(0xeef0ee, H.clean);
    for (let i = 0; i <= 6; i++) b.box((i / 6 - 0.5) * L, -0.5, 0, 0.12, 0.42, D);
    b.box(0, -0.5, D / 2, L + 0.2, 0.55, 0.14)
      .box(-L / 2, -0.5, 0, 0.14, 0.55, D)
      .box(L / 2, -0.5, 0, 0.14, 0.55, D);
    b.ink(0xc8dde2, H.pane)
      .box(0, 0, D / 2, L, 1.35, 0.03)
      .box(-L / 2, 0, 0, 0.03, 1.35, D)
      .box(L / 2, 0, 0, 0.03, 1.35, D);
    b.ink(0xffe2b4, H.lamp).box(0, -0.52, D / 2, L, 0.03, 0.05);
    // steps with seats, wooden and white in turn
    const n = 10,
      w = EAST + e - 1.6;
    for (let i = 0; i < n; i++) {
      const v = RISE - (n - i - 0.5) * 0.85;
      b.at(...F(cx, v), a, DECK).ink(i % 2 ? 0xa87f52 : 0xdcd6c8, i % 2 ? H.deck : H.clean).box(0, 0, 0, w, (i + 1) * 0.42, 0.87); // prettier-ignore
      b.ink(0xffd090, H.lamp).box(0, (i + 1) * 0.42 - 0.08, 0.44, w - 0.4, 0.035, 0.03);
    }
    // the round bar under a white sunshade
    b.at(...F(cx, -11.5), a, DECK).ink(0x3a2c22, H.clean).loft([[2.6, 0], [2.6, 1.05]], 28); // prettier-ignore
    b.ink(0xffc67a, H.lamp).loft([[2.63, 0.35], [2.63, 0.42]], 28); // prettier-ignore
    b.ink(0xe9e4da, H.stone).loft([[2.9, 1.05], [2.9, 1.13], [0.05, 1.13]], 28); // prettier-ignore
    b.ink(0x6b4a30, H.clean).loft([[1, 0], [1, 2.7]], 16).ink(0xf1ede4, H.cloth).loft([[4, 2.7], [4, 2.85], [0.05, 3.4]], 28); // prettier-ignore
    b.ink(0xffdca8, H.lamp).loft([[3.9, 2.68], [3.6, 2.68]], 28); // prettier-ignore
  });
  k.glow(...F(cx, -11.5), 10, WARM, 2.4, DECK + 0.05);
  k.glow(...F(cx, 12), 10, 0xffe0b8, 1.1, PEAK + 0.05);
  for (const [u, v] of [[-17, -17], [-5, -17], [-17, -7], [-5, -7]]) k.part('parasol', ...F(u, v), DECK, { color: 0xf4f0e8 }); // prettier-ignore
  for (let i = 0; i < 8; i++) k.part('lounger', ...F(r.in(-18, -4), r.in(8, 18)), PEAK, { a: a + r() * 6, color: 0xe8e2d4 });
  for (let i = 0; i < 9; i++) k.shrub(...F(-e + 0.8, -e + 2 + i * 2), DECK + 0.1, r.in(0.8, 1.3), 0x4a7432);
  for (const [u, v] of [[-e, -e], [EAST, -e], [EAST, e], [-e, e]]) k.beacon(...F(u * 0.98, v * 0.98), v < 0 ? DECK + 1 : PEAK + 1, { period: 1.9, size: 0.9 }); // prettier-ignore
}

// ---- the stepped retail blocks at its foot, the Cube and the plaza ----
function foot(t) {
  const P = MAHA.low.map(([id, y0, y1, p]) => {
    const Q = [];
    for (let i = 0; i < p.length; i += 2) Q.push(F(p[i] / 10, p[i + 1] / 10));
    return { id, y0: y0 / 10, y1: y1 / 10, Q };
  });
  for (const { y0, y1, Q } of P)
    t.mass(Q, y0, y1, 'mn-lobby', { up: y0 > 1, relief: false, roof: { program: 'none', parapet: y1 > 28 ? 0.6 : 0.25, surface: 'si-deck', beacons: false } }); // prettier-ignore
  // the Cube, a smaller stack of glass boxes across the plaza
  const Q = dec(TALL[376]);
  t.mass(Q, 0, 14.4, 'mn-lobby', { roof: false });
  t.mass(grow(Q, 0.93), 14.4, 24, 'mn-pixel', { roof: false });
  t.mass(Q, 24, 33.6, 'mn-lobby', { roof: { program: 'garden', surface: 'si-deck', beacons: false } });
  // white undersides where a box hangs over the plaza
  t.solid((b) => {
    b.ink(0xecebe6, 33);
    for (const { y0, Q } of P) if (y0 > 1) plate(b, Q, y0 - 0.03, true);
    plate(b, Q, 23.97, true);
  });
  t.fine((k) => {
    const r = rnd(9.1);
    for (const { y0, Q } of P)
      if (y0 > 1)
        along(Q, 4.5, (x, y, a) => k.lamp(x - Math.sin(a) * 1.6, y + Math.cos(a) * 1.6, y0 - 0.12, { size: 0.2, color: WARM, power: 1.6 }), true); // prettier-ignore
    // green steps: planting wherever a block stands in front of the next one up
    P.forEach(({ y1, Q }) => {
      for (const [d, gap] of [
        [0.7, 1.5],
        [2.3, 2.6],
      ])
        // prettier-ignore
        along(
          inset(Q, d),
          gap,
          (x, y) => {
            if (P.some((o) => o.y0 <= y1 && o.y1 > y1 + 0.5 && insideP(o.Q, x, y)) || !insideP(Q, x, y)) return;
            r.is(d > 1 ? 0.4 : 0.12) ? k.tree(x, y, y1 - 0.3, r.in(2.6, 4.6)) : k.shrub(x, y, y1 - 0.2, r.in(0.8, 1.7), r.pick([0x4e7a34, 0x3f6b2a, 0x6a9142, 0x57803a])); // prettier-ignore
          },
          true,
        );
      // tables under parasols on the larger terraces
      const c = box(Q),
        f = frame(c.x, c.y, c.a);
      for (let i = 0; i < 7; i++) {
        const [x, y] = f(r.in(-0.36, 0.36) * c.L, r.in(-0.32, 0.32) * c.W);
        if (insideP(Q, x, y) && !P.some((o) => o.y0 <= y1 && o.y1 > y1 + 0.5 && insideP(grow(o.Q, 1.1), x, y))) k.part('parasol', x, y, y1 - 0.25, { a: r() * 3, color: r.pick([0xf4f0e8, 0xe9d7b8]) }); // prettier-ignore
      }
    });
    plaza(k, P, r);
    k.sign({ text: 'MAHANAKHON', at: [...F(0, -HALF - 6), 5.2], a, w: 11, high: 0.95, style: 'letters', color: 0xfff2dc });
  });
}
// paving, rows of trees in square planters that take up the grid of the tower, a sheet of water, a stack of lit cubes
function plaza(k, P, r) {
  const L = dec(MAHA.plaza),
    cube = dec(TALL[376]),
    free = (x, y, m) => insideP(L, x, y) && edgeDist(L, x, y) > m && ![...P.map((q) => q.Q), cube].some((Q) => insideP(Q, x, y) || edgeDist(Q, x, y) < m); // prettier-ignore
  k.flat(L, 0.07, 'si-stone', { a });
  // squares of the tower's grid: planters with a tree, low beds, lawns to sit on, dark paving
  const S = 4 * C,
    sit = bench(k),
    post = bollard(k);
  for (let i = -14; i < 14; i++)
    for (let j = -10; j < 22; j++) {
      const [x, y] = F(i * S, j * S);
      if (!free(x, y, 2.2)) continue;
      const pick = r();
      if (pick < 0.16) k.flat(frame(x, y, a).rect(-C, -C, C, C), 0.09, 'si-dark', { a });
      else if (pick < 0.56) {
        k.solid((b) => b.at(x, y, a, 0).ink(0xe4e2dc, k.H.clean).box(0, 0, 0, C, 0.55, C).ink(0xffd9a0, k.H.lamp).box(0, 0.1, 0, C + 0.04, 0.05, C + 0.04)); // prettier-ignore
        k.tree(x, y, 0.5, r.in(5, 9.5));
      } else if (pick < 0.8 && free(x, y, 3.4)) {
        const W = C * 1.5,
          lawn = r.is(0.4);
        k.solid((b) => b.at(x, y, a, 0).ink(0xdad7cf, k.H.clean).box(0, 0, 0, W * 2, 0.42, W * 2)); // prettier-ignore
        k.flat(frame(x, y, a).rect(-W + 0.25, -W + 0.25, W - 0.25, W - 0.25), 0.46, 'si-lawn', { a });
        for (let q = 0; q < (lawn ? 4 : 15); q++) {
          const [u, v] = [r.in(-0.8, 0.8) * W, r.in(-0.8, 0.8) * W],
            e = frame(x, y, a)(u, v);
          k.shrub(...e, 0.42, r.in(0.6, 1.4), r.pick(GREENS));
        }
        if (r.is(0.7)) k.tree(x, y, 0.4, r.in(5, 8.5));
      } else if (pick < 0.92) sit(x, y, 0.08, { a: a + (r.is(0.5) ? Math.PI / 2 : 0) });
      else post(x, y, 0.08);
    }
  const [x0, y0] = [(Math.min(...L.map((p) => p[0])) + Math.max(...L.map((p) => p[0]))) / 2, (Math.min(...L.map((p) => p[1])) + Math.max(...L.map((p) => p[1]))) / 2]; // prettier-ignore
  crowd(k, 46, 0.09, () => {
    const p = [x0 + r.in(-60, 60), y0 + r.in(-75, 75)];
    return free(...p, 1.5) && p;
  }, r); // prettier-ignore
  along(inset(L, 1.6), 9, (x, y) => free(x, y, 1) && post(x, y, 0.08), true);
  const m = F(8, 48);
  k.solid((b) => {
    // cubes shifted against each other, like a piece fallen out of the tower
    for (let i = 0; i < 6; i++) {
      b.at(m[0] + r.in(-0.5, 0.5), m[1] + r.in(-0.5, 0.5), a, i * 1.25)
        .ink(0xf2f2ee, k.H.washed)
        .box(0, 0, 0, 1.25, 1.2, 1.25);
      b.ink(0xffc987, k.H.neon).box(0, 0.4, 0, 1.28, 0.3, 1.28);
    }
  });
  k.glow(m[0], m[1], 9, WARM, 1.6);
}
