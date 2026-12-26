// The two sports halls, the pools with their awnings, and the covered footbridge.
import { T } from './skin.js';
import { WHITE, TRIM, along, mix } from './mk.js';
import { POOLS } from './plan.js';
const STEEL = 0x5c5f60;
// dark band of steel lattice below a roof, from p to q
function truss(m, p, q, y0, y1, back = 1.1) {
  const L = m.edge(p, q),
    n = Math.round(L / 1.9);
  m.ink(0x2b2f31, T.dark).panel(0, 0).quad(0, L, y0, y1, -back);
  m.ink(STEEL, T.plain);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * L,
      b = ((i + 0.5) / n) * L,
      c = ((i + 1) / n) * L;
    m.rod([a, y1, -0.35], [b, y0, -0.35], 0.09, 0.09, 4).rod([b, y0, -0.35], [c, y1, -0.35], 0.09, 0.09, 4);
  }
  m.box(L / 2, y0 - 0.1, -0.4, L, 0.16, 0.2);
}
// ribbed white cladding that swells out below the lattice; out: how far
function swell(m, p, q, y0, y1, out = 1.1) {
  const L = m.edge(p, q),
    P = [];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    P.push([-1 + (out + 1) * Math.sqrt(1 - t ** 3.2), y0 + (y1 - y0) * t]);
  }
  P.unshift([0, y0 - 0.05]);
  for (let i = 1; i < P.length; i++) {
    const [z0, a] = P[i - 1],
      [z1, b] = P[i];
    m.ink(0xf1f1ee, T.roof).panel(0.35, 0).poly([[0, a, z0], [L, a, z0], [L, b, z1], [0, b, z1]], [[0, a], [L, a], [L, b], [0, b]]); // prettier-ignore
  }
  for (const [x, f] of [
    [0, 1],
    [L, 0],
  ]) {
    const Q = [[x, y0, 0], ...P.slice(1).map(([z, y]) => [x, y, z]), [x, y1, -1.2], [x, y0, -1.2]];
    m.ink(WHITE, T.white)
      .panel(0, 0)
      .poly(f ? Q.reverse() : Q);
  }
}
const fence = (m, P, y, h) => {
  for (let i = 1; i < P.length; i++) {
    const L = m.edge(P[i - 1], P[i]);
    m.ink(0xdfe3e2, T.mesh).panel(0.3, 0);
    m.quad(0, L, y, y + h, 0, [[0, 0], [L, 0], [L, h], [0, h]]); // prettier-ignore
    m.ink(0xeceeed, T.plain).panel(0, 0);
    for (let k = 0, n = Math.round(L / 3); k <= n; k++) m.rod([(k / n) * L, y, 0], [(k / n) * L, y + h, 0], 0.045, 0.045, 4);
    for (const z of [y + h, y + h / 2]) m.rod([0, z, 0], [L, z, 0], 0.035, 0.035, 4);
  }
};
export function sports(m, fine) {
  // ---- hall one: three tennis courts on its roof ----
  const w = 32.4,
    e = 82.2,
    s = 13.4,
    n = 48.4,
    D = [[30.6, 11.8], [83.7, 11.8], [83.7, 48.4], [30.6, 48.4]], // the deck, which juts out
    z = 16.2; // prettier-ignore
  m.ink(0x5f7f78, T.court).panel(0, 0);
  {
    const c = [57.15, 30.1],
      U = (p) => [p[0] - c[0], p[1] - c[1]];
    m.base().poly(D.map(([u, v]) => [u, z, -v]), D.map(U)); // prettier-ignore
  }
  m.ink(WHITE, T.white)
    .panel(0, 0)
    .walls(D, 14.5, 17.1)
    .walls([...D].reverse(), 14.5, 17.1);
  for (let i = 0; i < 4; i++) m.on(D[i], D[(i + 1) % 4]).box(Math.hypot(D[(i + 1) % 4][0] - D[i][0], D[(i + 1) % 4][1] - D[i][1]) / 2, 17.1, -0.06, i % 2 ? 36.7 : 53.2, 0.08, 0.22); // prettier-ignore
  m.top(D, 14.5);
  if (fine) fence(m, [...D, D[0]], 17.1, 3.4);
  m.base().ink(0xe9ebea, T.plain);
  for (const x of [-16.6, 0, 16.6]) {
    const u = 57.15 + x;
    // the nets hang between posts across each court
    m.rod([u - 6.4, z, -30.1], [u - 6.4, z + 1.1, -30.1], 0.05, 0.05, 5).rod(
      [u + 6.4, z, -30.1],
      [u + 6.4, z + 1.1, -30.1],
      0.05,
      0.05,
      5,
    );
    if (fine) m.ink(0x23282b, T.mesh).panel(0.12, 0).poly([[u - 6.4, z + 0.06, -30.1], [u + 6.4, z + 0.06, -30.1], [u + 6.4, z + 1, -30.1], [u - 6.4, z + 1, -30.1]], [[0, 0], [12.8, 0], [12.8, 1], [0, 1]]).ink(0xf0f0ec, T.plain).panel(0, 0).box(u, z + 0.95, -30.1, 12.8, 0.07, 0.04); // prettier-ignore
  }
  // the front on the pools
  const p = [w, n],
    q = [w, s];
  truss(m, p, q, 13.3, 14.5);
  swell(m, p, q, 9.9, 13.2, 0.9);
  const L = m.edge(p, q),
    x = (v) => n - v,
    win = [[41.6, 37.1], [36.7, 32.2], [31.8, 27.2], [26.8, 22.2]]; // prettier-ignore
  m.row(0, L, 4.3, 9.9, win.map(([a, b]) => [x(a), x(b), 5.3, 9.3, Math.round((a - b) / 0.42), T.grid, 0xeeece6])); // prettier-ignore
  // the lattice is square: set its rows by hand
  for (const [a, b] of win) m.ink(0xeeece6, T.grid).panel((a - b) / 10, 4 / 9).quad(x(a), x(b), 5.3, 9.3, -0.12, [[0, 0], [a - b, 0], [a - b, 4], [0, 4]]); // prettier-ignore
  m.ink(TRIM, T.white)
    .panel(0, 0)
    .box(L / 2, 4.3, 0.12, L, 0.35, 0.5);
  // ground floor, set back behind round columns
  m.push().move(0, 0, -1.4);
  m.row(0, L, 0, 4.3, [[x(41.8), x(37.4), 3.3, 4.05, 4], [x(36.5), x(32.4), 3.3, 4.05, 4], [x(31.6), x(27.4), 3.3, 4.05, 4], [x(26.6), x(22.4), 3.3, 4.05, 4], [x(20.4), x(19.2), 0.05, 2.5, 1, T.dark, 0x8d938f]], 0.15); // prettier-ignore
  m.pop();
  for (const v of [46.6, 42, 36.9, 32, 27, 22, 17.2]) m.on(p, q).ink(WHITE, T.plain).loft([[0.32, 0], [0.32, 4.3]], 12, x(v), 0, -0.3); // prettier-ignore
  // the south front: tall fins, between them stairs and galleries behind solid parapets
  const S0 = [w, s],
    S1 = [e, s],
    M = e - w;
  truss(m, S0, S1, 13.3, 14.5);
  m.edge(S0, S1);
  m.ink(WHITE, T.white).panel(0, 0).quad(0, M, 0, 13.3, -2.6);
  const F = [0, 7.2, 14.6, 17.2, 24.6, 32, 34.6, 42, M];
  for (const f of F) m.box(Math.min(Math.max(f, 0.3), M - 0.3), 0, -1.1, 0.55, 13.2, 3);
  for (let i = 1; i < F.length; i++) {
    const a = F[i - 1] + 0.27,
      b = F[i] - 0.27,
      c = (a + b) / 2;
    m.ink(WHITE, T.white)
      .box(c, 4, -1.1, b - a, 0.25, 2.9)
      .box(c, 8.6, -1.1, b - a, 0.25, 2.9);
    m.box(c, 4.2, 0.2, b - a, 3.4, 0.22).box(c, 8.8, 0.2, b - a, 2.4, 0.22);
    m.ink(0x4a4c4a, T.dark).quad(a, b, 7.7, 8.6, -2.55).quad(a, b, 11.3, 13.2, -2.55).quad(a, b, 0.1, 3.9, -2.55);
  }
  // east and north, plainer
  truss(m, [e, s], [e, n], 13.3, 14.5);
  swell(m, [e, s], [e, n], 9.9, 13.2, 0.9);
  m.on([e, s], [e, n]).row(0, 35, 4.3, 9.9, [[3, 8, 5.3, 9.3, 12, T.grid, 0xeeece6], [9, 14, 5.3, 9.3, 12, T.grid, 0xeeece6], [21, 26, 5.3, 9.3, 12, T.grid, 0xeeece6], [27, 32, 5.3, 9.3, 12, T.grid, 0xeeece6]]).row(0, 35, 0, 4.3, [[3, 8, 1, 3.6, 4], [27, 32, 1, 3.6, 4]]); // prettier-ignore
  truss(m, [e, n], [w, n], 13.6, 14.5);
  m.on([e, n], [w, n]).row(0, 49.8, 0, 13.6);
  // the lower wing to the north, under a pale green sheet
  const N = [[30.2, 48.4], [80.8, 48.4], [80.8, 55.6], [30.2, 55.6]],
    zn = 12.7; // prettier-ignore
  m.ink(0x9fcdbb, T.roof)
    .panel(0.6, 0)
    .face([80.8, 56.2, zn], [29.6, 56.2, zn], [29.6, 48.4, zn + 0.9], [80.8, 48.4, zn + 0.9]);
  m.on(N[1], N[2]).row(0, 7.2, 0, zn + 0.2, [[1.4, 5.8, 5.2, 7.6, 4]]);
  m.on(N[2], N[3]).row(0, 50.6, 0, 4.3, Array.from({ length: 10 }, (_, i) => [1 + i * 5, 5 + i * 5, 1, 3.6, 4])).row(0, 50.6, 4.3, zn, Array.from({ length: 10 }, (_, i) => [1 + i * 5, 5 + i * 5, 5.6, 7.8, 4])); // prettier-ignore
  m.on(N[3], N[0])
    .row(0, 7.2, 0, 4.3, [[1, 6.4, 1, 3.4, 5]])
    .row(0, 7.2, 4.3, zn + 0.2);
  // ---- hall two: the sports performance complex ----
  const hw = 41.6,
    he = 80,
    hs = -28.4,
    hn = 1.8,
    R = [[hw - 1, hs - 0.6], [he + 0.8, hs - 0.6], [he + 0.8, hn + 0.4], [hw - 1, hn + 0.4]],
    zr = 16.5; // prettier-ignore
  m.ink(0xc9cfca, T.deck).panel(0.4, 0).top(R, zr);
  m.ink(WHITE, T.white)
    .panel(0, 0)
    .walls(R, 15.6, 16.8)
    .walls([...R].reverse(), 16.4, 16.8)
    .top(R, 15.6);
  if (fine) m.rail([...R, R[0]], 16.8, 0.9);
  for (const [a, b] of [
    [
      [hw, hn],
      [hw, hs],
    ],
    [
      [hw, hs],
      [he, hs],
    ],
    [
      [he, hs],
      [he, hn],
    ],
  ]) {
    // prettier-ignore
    truss(m, a, b, 13.7, 15.6);
    swell(m, a, b, 9.9, 13.6, 0.9);
    const l = m.edge(a, b),
      o = [];
    for (let k = 0; k < 4; k++) {
      const c = l - 3.2 - k * 5.3;
      o.unshift([c - 4.6, c]);
    }
    m.row(0, l, 4.6, 9.9, o.map(([c, d]) => [c, d, 5, 8.9, 10, T.grid, 0xd9dad6])); // prettier-ignore
    for (const [c, d] of o) m.ink(0xd9dad6, T.grid).panel(0.46, 3.9 / 7).quad(c, d, 5, 8.9, -0.12, [[0, 0], [d - c, 0], [d - c, 3.9], [0, 3.9]]); // prettier-ignore
    m.ink(TRIM, T.white)
      .panel(0, 0)
      .box(l / 2, 4.4, 0.05, l, 0.25, 0.4);
    m.row(0, l, 0, 4.4, o.map(([c, d]) => [c, d, 2.9, 4.1, 4]), 0.15); // prettier-ignore
  }
  m.on([he, hn], [hw, hn]).row(0, he - hw, 0, 15.6);
  // its stair tower at the corner by the pools, and the lower block behind that
  m.ink(WHITE, T.white).slab([[41, 1.2], [46.6, 1.2], [46.6, 4.8], [41, 4.8]], 0, 14.3); // prettier-ignore
  m.slab([[46.6, 1.2], [79, 1.2], [79, 4.4], [46.6, 4.4]], 0, 11.6); // prettier-ignore
  // rows of solar panels on it
  for (let v = hs + 2; v < hn - 2.4; v += 2.5)
    for (const [a, b] of [[43, 59.8], [61.6, 78.4]]) // prettier-ignore
      m.base().ink(0xffffff, T.solar).panel(1.05, 1.9).poly([[a, zr + 0.25, -v], [b, zr + 0.25, -v], [b, zr + 0.5, -v - 1.9], [a, zr + 0.5, -v - 1.9]], [[0, 0], [16.8, 0], [16.8, 1.9], [0, 1.9]]); // prettier-ignore
}
const AWN = 0x18a5ad;
export function pools(m, fine) {
  // starting blocks, lifeguard's chair and folded parasols
  m.base().ink(0xe8e8e4, T.plain).panel(0, 0);
  const [, B, C] = POOLS.south;
  for (let i = 0; i < 6; i++) {
    const [u, v] = mix(C, B, (i + 0.5) / 6);
    m.box(u + 0.55, 0.05, -v, 0.6, 0.55, 0.55);
  }
  for (const [u, v] of [[22.2, 37.6], [25.8, 35.4], [27.7, 29.7], [23.7, 18.3], [14, 18.2]]) // prettier-ignore
    m.ink(0x4a4a48, T.plain).loft([[0.4, 0.05], [0.4, 0.13], [0, 0.14]], 10, u, 0, -v).ink(0xeeebe2, T.cloth).loft([[0.03, 0.1], [0.03, 1.1], [0.17, 1.2], [0.05, 2.7], [0, 2.75]], 7, u, 0, -v); // prettier-ignore
  // the turquoise awning along two sides of the big pool, hung from white arms
  const out = [[29.6, 15.7], [29.4, 2.4], [28.8, -1.2], [27, -4.4], [24, -6.6], [0, -5.9]],
    inn = [[25.7, 15.7], [25.4, 2.4], [25.2, -0.4], [24.2, -1.8], [22.6, -2.4], [-0.6, -1.7]]; // prettier-ignore
  const seg = (a, b, c, d, n) => {
    for (let i = 0; i < n; i++) {
      const p = mix(a, b, i / n),
        q = mix(a, b, (i + 1) / n),
        r = mix(d, c, i / n),
        t = mix(d, c, (i + 1) / n);
      m.base().ink(AWN, T.cloth).poly([[p[0], 3.9, -p[1]], [r[0], 4.7, -r[1]], [t[0], 4.7, -t[1]], [q[0], 3.9, -q[1]]]); // prettier-ignore
    }
  };
  for (let i = 1; i < out.length; i++) seg(inn[i - 1], inn[i], out[i], out[i - 1], i === 1 || i === 5 ? 4 : 1);
  m.base().ink(0xf4f4f2, T.plain).panel(0, 0);
  const bar = (p, q) => {
    m.rod([q[0], 0, -q[1]], [q[0], 5.7, -q[1]], 0.08, 0.08, 6).rod([q[0], 5.7, -q[1]], [p[0], 3.95, -p[1]], 0.05, 0.05, 5).rod([q[0], 4.75, -q[1]], [p[0], 3.92, -p[1]], 0.05, 0.05, 5); // prettier-ignore
  };
  for (let i = 0; i <= 4; i++) {
    bar(mix(inn[0], inn[1], i / 4), mix(out[0], out[1], i / 4));
    bar(mix(inn[4], inn[5], i / 4), mix(out[4], out[5], i / 4));
  }
  bar(inn[2], out[2]);
  bar(inn[3], out[3]);
  for (const P of [inn, out]) m.wire(P.map(([u, v]) => [u, P === inn ? 3.92 : 4.72, -v]), 0.045, 4); // prettier-ignore
  // the hut under it by the sports hall, the wall round the pool deck
  m.ink(WHITE, T.white).slab([[29.6, 1.6], [31.6, 1.6], [31.6, 13.4], [29.6, 13.4]], 0, 3.4); // prettier-ignore
  m.on([29.55, 9], [29.55, 4]).ink(0x24282a, T.dark).quad(0, 5, 1.1, 2.7, 0);
  const wall = [[29.7, 2.2], [29.1, -1.4], [27.2, -4.7], [24.1, -7], [-1.6, -6.3], [-12.6, -5.8], [-12.9, 15.6]]; // prettier-ignore
  for (let i = 1; i < wall.length; i++) m.ink(0xefe9e0, T.white).panel(0, 0).walls([wall[i - 1], wall[i]], 0, 2.1, true).walls([wall[i], wall[i - 1]], 0, 2.1, true); // prettier-ignore
}
// ---- the covered footbridge from the terrace to the Innovation Centre ----
export function bridge(m, fine) {
  const L = [[-17.4, 17], [-17.7, 9.6], [-18.3, -1.8], [-18.3, -13.9], [-13.6, -22.7]], // the side on the field
    R = [[-13.6, 17], [-13.8, 9.6], [-14.2, -1.8], [-14.2, -12.6], [-10.6, -19.6]], // the side on the pools
    y0 = 4.2,
    dy = 0.75,
    yt = 8.4; // prettier-ignore
  const P = [...L, ...[...R].reverse()];
  m.ink(WHITE, T.white)
    .panel(0, 0)
    .slab(ccw(P), y0, y0 + dy);
  for (const S of [L, R]) {
    const pts = [];
    for (let i = 1; i < S.length; i++) pts.push(...along(S[i - 1], S[i], 3).slice(i > 1 ? 1 : 0));
    pts.forEach((p, i) => {
      m.base()
        .ink(WHITE, T.white)
        .box(p[0], y0 + dy, -p[1], 0.26, yt - y0 - dy, 0.26);
      if (!i) return;
      const a = pts[i - 1];
      m.walls([a, p], y0 + dy, y0 + dy + 0.72, true).walls([p, a], y0 + dy, y0 + dy + 0.72, true);
      if (fine) for (const y of [0.92, 1.12]) m.base().rod([a[0], y0 + dy + y, -a[1]], [p[0], y0 + dy + y, -p[1]], 0.03, 0.03, 4); // prettier-ignore
    });
  }
  // the roof: a shallow ridge, broad eaves with a gutter
  const wide = (S, T_) => S.map((p, i) => mix(T_[i], p, 1.5)),
    A = wide(L, R),
    B = wide(R, L),
    mid = L.map((p, i) => mix(p, R[i], 0.5));
  // the end at the glass is cut square
  for (let i = 1; i < A.length; i++) {
    m.ink(0xe7ebee, T.roof).panel(0.5, 0);
    m.face([...A[i - 1], yt + 0.3], [...A[i], yt + 0.3], [...mid[i], yt + 1.1], [...mid[i - 1], yt + 1.1]); // prettier-ignore
    m.face([...B[i], yt + 0.3], [...B[i - 1], yt + 0.3], [...mid[i - 1], yt + 1.1], [...mid[i], yt + 1.1]);
    m.ink(0xc9cfcd, T.plain)
      .panel(0, 0)
      .walls([A[i - 1], A[i]], yt, yt + 0.32, true)
      .walls([B[i], B[i - 1]], yt, yt + 0.32, true);
    m.ink(0x8e8c86, T.dark).top([A[i - 1], A[i], B[i], B[i - 1]], yt);
  }
  // piers
  m.base().ink(WHITE, T.plain);
  for (const [u, v] of [
    [-16.2, 3.3],
    [-16.6, -8.4],
    [-15.5, -15.9],
    [-16, 13],
  ]) {
    // prettier-ignore
    m.loft([[0.42, 0], [0.42, y0]], 14, u, 0, -v);
    m.box(u, y0 - 0.45, -v, 3.8, 0.45, 0.5);
  }
}
const ccw = (P) => {
  let a = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return a > 0 ? P : [...P].reverse();
};
