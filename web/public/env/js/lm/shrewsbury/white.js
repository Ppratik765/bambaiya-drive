// The buildings of 2003: white walls and pale green ribbed roofs. The field front is laid out from a photograph, column by column; the sides
// that no photograph shows repeat its three-metre bays.
import { T } from './skin.js';
import { WHITE, TRIM, along, mix, arc } from './mk.js';
const ROOF = 0xccd2ad,
  EDGE = 0xcdd1b6,
  GREEN = 0x63937f;
const G = 0.4, // height of the ground floor
  TOP = 12.2; // under the eaves
const roof = (m, ...P) =>
  m
    .ink(ROOF, T.roof)
    .panel(0.45, 0)
    .face(...P);
// gutter board round the eaves and the soffit behind it; P counter-clockwise, [u, v], y: height of the eave
function eaves(m, P, y, wall) {
  m.ink(EDGE, T.plain)
    .panel(0, 0)
    .walls(P, y - 0.28, y + 0.03);
  m.ink(WHITE, T.white).top(P, y - 0.27, wall ? [wall] : []);
}
const solar = (m, P, nx, ny) => {
  // P: four corners [u, v, z] on the slope, lower left first, counter-clockwise; lifted a hand's breadth
  const l = Math.hypot(...P[1].map((x, i) => x - P[0][i])),
    h = Math.hypot(...P[3].map((x, i) => x - P[0][i]));
  m.base(0.16)
    .ink(0xffffff, T.solar)
    .panel(l / nx, h / ny);
  m.poly(P.map(([u, v, z]) => [u, z, -v]), [[0, 0], [l, 0], [l, h], [0, h]]); // prettier-ignore
};
// three storeys in regular bays from p to q: windows between columns, every fourth bay a broad pier
function bays(m, p, q, { floors = 3, skip = [], lead = 1.2 } = {}) {
  const L = m.edge(p, q),
    n = Math.max(1, Math.round((L - 2 * lead) / 3)),
    b = (L - 2 * lead) / n;
  const ops = (lo, hi, inset) =>
    Array.from({ length: n }, (_, i) => [lead + i * b + inset, lead + (i + 1) * b - inset, lo, hi, 2]).filter(
      (_, i) => !skip.includes(i),
    );
  const S = [[0, 4.3, 1.5, 3.9], [4.3, 8.3, 5.4, 7.8], [8.3, TOP, 9.7, 11.6]]; // prettier-ignore
  for (let i = 0; i < floors; i++) {
    const [y0, y1, lo, hi] = S[i];
    m.row(0, L, y0, y1, ops(lo, hi, i === 2 ? 0.12 : 0.2), i === 2 ? 0.25 : 0.7);
  }
  return L;
}
export function field(m) {
  // ---- the long front on Canterbury Field ----
  const x0 = -109,
    X = (u) => u - x0,
    E = -13,
    V = 24.6,
    front = () => m.edge([x0, V], [E, V]);
  const pick = (list, lo, hi, kind) => list.map(([a, b, n]) => [X(a), X(b), lo, hi, n, kind]);
  const west = [[-98.6, -97.8, 1], [-97.1, -96.2, 1], [-95.6, -93, 2], [-92.6, -90, 2], [-89.6, -88.7, 1], [-87.9, -87, 1], [-86.7, -84, 2], [-83.6, -81, 2], [-80.6, -78, 2], [-77.7, -74.9, 2], [-74.5, -71.9, 2], [-71.6, -68.9, 2], [-68.6, -67.6, 1], [-66.9, -65.9, 1]]; // prettier-ignore
  const mid = [[-55.8, -53.9, 2], [-53.6, -51.1, 2], [-50.6, -49.8, 1], [-49.3, -46.6, 2]],
    low = [[-45.8, -42.7, 2], [-41.7, -38.6, 2], [-37.4, -36.3, 1], [-35.9, -32.9, 2], [-32.5, -29.5, 2], [-27.2, -26.4, 1], [-25.7, -22.7, 2], [-22.2, -19.1, 2], [-17.1, -16.1, 1]]; // prettier-ignore
  const upE = [[-46.1, -43.4, 2], [-43, -40.6, 2], [-39.8, -37.2, 2], [-36.8, -34.2, 2], [-33.4, -30.8, 2], [-30.4, -27.8, 2], [-27, -24.4, 2], [-24, -21.4, 2], [-20.6, -18, 2], [-17.6, -15, 2]]; // prettier-ignore
  const W1 = [...west, ...mid, ...low];
  front();
  const L = X(E),
    r = (y0, y1, ops, deep) => m.row(0, L, y0, y1, ops, deep);
  r(0, 1.75, pick([...west, ...mid, ...low.filter(([a, b]) => b - a > 2)], 1.3, 1.66), 0.7);
  r(1.75, 4.6, pick(W1, 1.86, 4.1), 0.7);
  r(4.6, 5.66, pick([...west, ...mid], 5.24, 5.58), 0.7);
  r(5.66, 8.3, pick([...west, ...mid, ...upE], 5.76, 7.75), 0.7);
  const third = [[-108.7, -106.4, 2], [-105.6, -104.9, 1], [-98.4, -97.3, 1], [-96.6, -88.4, 8], [-87.6, -76.5, 11], [-75.7, -67.7, 8], [-66.9, -65.9, 1], [-57.5, -50.1, 6], [-49.3, -41.5, 6], [-40.6, -31.4, 7], [-30.6, -21.4, 7], [-20.6, -14, 5]]; // prettier-ignore
  r(8.3, TOP + 0.4, pick(third, 9.8, 11.55), 0.28);
  // round columns stand before the top floor
  for (const u of [-106, -96.95, -88, -76.1, -67.3, -49.7, -41.05, -29.8, -23.2, -16.6])
    m.on([x0, V], [E, V]).ink(WHITE, T.plain).loft([[0.3, 8.9], [0.3, TOP + 0.4]], 10, X(u), 0, -0.05); // prettier-ignore
  // the shaft that breaks the eaves
  m.base().ink(WHITE, T.white).panel(0, 0).box(-58.5, 0, -24.2, 4, 17.2, 3.4).box(-58.5, 17.2, -24.2, 4.7, 0.4, 4.1); // prettier-ignore
  // the store in front of the solid bay, the raised beds
  m.box(-103.4, 0, -23.4, 6.4, 5, 2.8);
  m.ink(0x9a978f, T.plain).box(-100.18, 3.2, -23.2, 0.06, 0.8, 1.5).box(-100.18, 0.1, -22.9, 0.06, 2.1, 0.9);
  for (const u of [-77, -62.6]) {
    m.ink(TRIM, T.white).box(u, 0, -22.6, 4.6, 0.75, 1.8);
    m.ink(0x4f7a2c, T.hedge).box(u, 0.7, -22.6, 4, 0.55, 1.3, 0.9);
  }
  // ---- the other sides ----
  bays(m, [E, V], [E, 55.4]);
  bays(m, [E, 55.4], [-49, 55.4], { skip: [3, 7] });
  bays(m, [-72, 55.4], [-97.6, 55.4]);
  bays(m, [-97.6, 55.4], [-104.6, 38], { lead: 0.8 });
  bays(m, [-104.6, 38], [x0, V], { lead: 0.8 });
  // ---- roofs ----
  const z = 12.9,
    EV = [[-113, 23.5], [-12, 23.4], [-12, 56.2], [-99.8, 56.2]]; // prettier-ignore
  eaves(m, EV, z);
  roof(m, [-113, 23.5, z], [-61.5, 23.5, z], [-61.5, 40, 20], [-88.5, 40, 20]);
  roof(m, [-61.5, 56.2, z], [-99.8, 56.2, z], [-88.5, 40, 20], [-61.5, 40, 20]);
  roof(m, [-99.8, 56.2, z], [-113, 23.5, z], [-88.5, 40, 20]);
  // three skylights in the west hip, set askew
  const hip = (u, v) => {
      // height of that slope at u, v
      const [a, b, c] = [[-99.8, 56.2, z], [-113, 23.5, z], [-88.5, 40, 20]],
        [x, y] = [b[0] - a[0], b[1] - a[1]],
        w = [c[0] - a[0], c[1] - a[1]],
        t = (x * (v - a[1]) - y * (u - a[0])) / (x * w[1] - y * w[0]);
      return z + 7.1 * t + 0.09;
    },
    [ka, kb, kc, kd] = [[-101, 45.7], [-98.4, 44.1], [-102.1, 34.8], [-105, 35.4]]; // prettier-ignore
  for (const [a, b, c, d] of [
    [0, 0.29, 0, 0.21],
    [0.36, 0.65, 0.28, 0.59],
    [0.72, 1, 0.66, 1],
  ]) {
    // prettier-ignore
    const P = [mix(ka, kd, a), mix(ka, kd, b), mix(kb, kc, d), mix(kb, kc, c)].map((p) => [...p, hip(...p)]);
    m.ink(0x39424a, T.win).panel(1.2, 2.6).base().poly(P.map(([u, v, y]) => [u, y, -v]), [[0, 0], [3, 0], [3, 2.6], [0, 2.6]]); // prettier-ignore
  }
  // the east part: a gentler roof round a flat deck and an open well for the machines
  const p = 0.25,
    D = [[-37.5, 35], [-27.3, 35], [-27.3, 56.2], [-37.5, 56.2]],
    H = [[-27.3, 35], [-16.5, 35], [-16.5, 52], [-27.3, 52]]; // prettier-ignore
  roof(m, [-61.5, 23.5, z], [-12, 23.4, z], [-23.6, 35, z + 11.6 * p], [-61.5, 35, z + 11.6 * p]);
  roof(m, [-12, 23.4, z], [-12, 56.2, z], [-16.2, 52, z + 4.2 * p], [-16.5, 52, z + 4.5 * p], [-16.5, 35, z + 4.5 * p], [-23.6, 35, z + 11.6 * p]); // prettier-ignore
  roof(m, [-12, 56.2, z], [-27.3, 56.2, z], [-27.3, 52, z + 4.2 * p], [-16.2, 52, z + 4.2 * p]);
  m.ink(TRIM, T.white).panel(0, 0);
  m.on([-23.6, 35], [-41, 35]).quad(0, 17.4, 12.6, z + 11.6 * p, 0);
  m.on([-16.5, 35], [-23.6, 35]).poly([[0, 12, 0], [7.1, 12, 0], [7.1, z + 2.9, 0], [0, z + 1.12, 0]]); // prettier-ignore
  m.on([-16.5, 52], [-16.5, 35]).quad(0, 17, 12, z + 4.5 * p, 0);
  m.on([-27.3, 52], [-16.5, 52]).quad(0, 10.8, 12, z + 4.2 * p, 0);
  m.on([-27.3, 35], [-27.3, 52]).quad(0, 17, 12, 14.1, 0);
  m.on([-27.3, 52], [-27.3, 56.2]).quad(0, 4.2, 12.9, 14.1, 0);
  m.on([-27.3, 56.2], [-41, 56.2]).quad(0, 13.7, 12.6, 14.1, 0);
  m.ink(GREEN, T.deck).panel(0.6, 0).top(D, 13.8).top([[-41, 35], [-37.5, 35], [-37.5, 56.2], [-41, 56.2]], 13.8); // prettier-ignore
  m.ink(0x77746c, T.deck).panel(1, 0).top(H, 12.1);
  // hatches on the deck, chillers in the well
  m.base().ink(0x3c4a48, T.plain).panel(0, 0);
  for (let i = 0; i < 9; i++) m.box(-34.6 + (i % 3) * 2, 13.8, -(41.4 + ((i / 3) | 0) * 1.7), 1.25, 0.35, 0.95);
  for (let i = 0; i < 5; i++)
    for (const u of [-24.4, -20.2]) {
      const v = 37.4 + i * 3;
      m.ink(0xc9cbc7, T.plain).box(u, 12.1, -v, 3, 2, 2.2);
      m.ink(0x23272a, T.plain).loft([[0, 14.22], [0.72, 14.22]].reverse(), 12, u - 0.75, 0, -v).loft([[0, 14.22], [0.72, 14.22]].reverse(), 12, u + 0.75, 0, -v); // prettier-ignore
    }
  m.base().ink(0xe9e8e0, T.white).panel(0, 0).cowl(-19.2, 15.6, -47.5, 1.15, 1.7, 2.2).cowl(-23.6, 15.2, -44.5, 0.8, 1.2, 2.2);
  // ---- the raised middle, one floor higher, with its own pyramid ----
  const R = [[-70, 24.6], [-41, 24.6], [-41, 56], [-70, 56]],
    y4 = 12.4; // prettier-ignore
  m.edge(R[0], R[1]);
  m.row(0, 29, y4, 15.8, [[0.7, 1.5, 13.25, 15.1, 1], [12.5, 19.9, 13.25, 15.1, 6], [20.7, 28.5, 13.25, 15.1, 6]], 0.28); // prettier-ignore
  for (const u of [1.9, 20.3, 28.8])
    m.ink(WHITE, T.plain).loft(
      [
        [0.3, 12.9],
        [0.3, 15.8],
      ],
      10,
      u,
      0,
      -0.05,
    );
  m.on(R[1], R[2]).row(0, 31.4, y4, 15.8, [[1, 9, 13.3, 15.1, 6], [22, 30, 13.3, 15.1, 6]], 0.28); // prettier-ignore
  m.on(R[2], R[3]).row(0, 29, y4, 15.8, [[1.4, 9.4, 13.3, 15.1, 6], [10.2, 18.8, 13.3, 15.1, 7], [19.6, 27.6, 13.3, 15.1, 6]], 0.28); // prettier-ignore
  m.on(R[3], R[0]).row(0, 31.4, y4, 15.8, [], 0.28);
  const Q = [[-72, 22.6], [-39.4, 22.6], [-39.4, 57.4], [-72, 57.4]],
    top = [-54.6, 40, 24]; // prettier-ignore
  eaves(m, Q, 16);
  Q.forEach((q, i) => roof(m, [...q, 16], [...Q[(i + 1) % 4], 16], top));
  // ---- solar panels, as they lie in the photograph ----
  const s = (z0, v0, k) => (u, v) => [u, v, z0 + (v - v0) * k],
    a = s(z, 23.5, 7.1 / 16.5),
    b = s(16, 22.6, 8 / 17.4);
  for (const [u0, u1, v0, v1] of [
    [-106, -101.4, 24.7, 27.9],
    [-100.9, -96.3, 24.7, 31.5],
    [-95.7, -91.1, 24.7, 34.9],
    [-90.4, -85.8, 24.7, 39.2],
    [-85.2, -80.6, 24.7, 39.4],
    [-80, -75.8, 24.7, 39.4],
    [-74.8, -72.6, 24.7, 39.4],
  ])
    // prettier-ignore
    solar(m, [a(u0, v0), a(u1, v0), a(u1, v1), a(u0, v1)], Math.round((u1 - u0) / 1.13), Math.round((v1 - v0) / 1.85));
  for (const [u0, u1, v0, v1] of [
    [-65.3, -43.3, 25, 27.4],
    [-62.8, -44.6, 28, 29.8],
    [-60.6, -47.6, 30.9, 32.7],
    [-58.4, -50, 33.4, 34.4],
    [-56.4, -52.4, 35.2, 36.2],
  ])
    // prettier-ignore
    solar(m, [b(u0, v0), b(u1, v0), b(u1, v1), b(u0, v1)], Math.round((u1 - u0) / 1.13), Math.max(1, Math.round((v1 - v0) / 1.85)));
  // ---- the terrace of the south-east front, where the footbridge starts: it stands forward and is open below its east half ----
  const TE = [[-30.5, 17.5], [-14, 16.5], [-14, V], [-30.5, V]],
    y0 = 4.5,
    y1 = 10.7,
    deck = 9.95; // prettier-ignore
  m.ink(GREEN, T.deck).panel(1, 0).top(TE, deck);
  m.on(TE[0], TE[1]).row(0, 16.5, y0, y1, [[0.3, 1, 5, 5.45, 1], [7.7, 8.4, 5, 5.45, 1], [9.3, 9.9, 5, 5.45, 1], [12.5, 16, y0, 8.4, 1, T.dark, 0x6a665e]], 0.25); // prettier-ignore
  m.on(TE[1], TE[2]).row(0, 8.1, y0, y1, [[1, 3, 5.4, 7.8, 2]], 0.25); // prettier-ignore
  m.on(TE[3], TE[0]).row(0, 7.1, y0, y1); // prettier-ignore
  for (const [p, q] of [[TE[1], TE[0]], [TE[2], TE[1]], [TE[0], TE[3]]]) m.on(p, q).ink(WHITE, T.white).quad(0, Math.hypot(q[0] - p[0], q[1] - p[1]), deck, y1, 0.25); // prettier-ignore
  const TI = [[-30.25, 17.75], [-14.25, 16.75], [-14.25, V], [-30.25, V]]; // prettier-ignore
  for (const i of [0, 1, 3]) m.base().poly([TE[i], TE[(i + 1) % 4], TI[(i + 1) % 4], TI[i]].map(([u, v]) => [u, y1, -v]));
  m.ink(0xd8c8b0, T.white).top(
    [
      [-20.6, 16.9],
      [-14, 16.5],
      [-14, 21],
      [-20.6, 21],
    ],
    y0,
  );
  const lowW = [[1.4, 4.3, 0.8, 1.15, 2], [4.6, 7.6, 0.8, 1.15, 2]]; // prettier-ignore
  m.on(TE[0], [-20.6, 16.9]).row(0, 9.9, 0, 1.3, lowW, 0.3).row(0, 9.9, 1.3, y0, [[0.3, 1, 1.4, 3.7, 1], [1.4, 4.3, 1.4, 4.1, 2], [4.6, 7.6, 1.4, 4.1, 2], [8.9, 9.6, 1.4, 4.1, 1]], 0.3); // prettier-ignore
  m.on([-20.6, 16.9], [-20.6, 21]).row(0, 4.1, 0, y0);
  m.on([-20.6, 21], [-14, 21]).row(0, 6.6, 0, 2.6, [[3.9, 4.6, 1.7, 2.4, 1], [5, 5.7, 1.7, 2.4, 1]], 0.1).row(0, 6.6, 2.6, y0, [[3.7, 5.9, 2.8, 3.9, 2]], 0.1); // prettier-ignore
  m.on([-14, 21], [-14, V]).row(0, 3.6, 0, y0);
  m.on(TE[3], TE[0]).row(0, 7.1, 0, y0);
  // the lower green ledge west of it, the head of the stairs on its end, a green awning
  const LE = [[-45, 20.6], [-30.5, 20.6], [-30.5, V], [-45, V]]; // prettier-ignore
  m.ink(GREEN, T.deck).panel(1, 0).top(LE, 4.7);
  m.on(LE[0], LE[1]).row(0, 14.5, 0, 1.3, [[2.5, 5.4, 0.8, 1.15, 2], [8, 10.8, 0.8, 1.15, 2], [11.3, 14.1, 0.8, 1.15, 2]], 0.3).row(0, 14.5, 1.3, 5.2, [[2.5, 5.4, 1.4, 4.1, 2], [6.5, 7.5, 1.4, 4.3, 1], [8, 10.8, 1.4, 4.1, 2], [11.3, 14.1, 1.4, 4.1, 2]], 0.4); // prettier-ignore
  m.on(LE[3], LE[0]).row(0, 4, 0, 5.2);
  m.on(LE[1], LE[0]).ink(WHITE, T.white).quad(0, 14.5, 4.7, 5.2, 0.2);
  m.ink(WHITE, T.white).walls([[-32.9, 20], [-30.5, 20], [-30.5, 23.4], [-32.9, 23.4]], 0, 8.2).ink(0xb9b4a8, T.deck).panel(1, 0).top([[-32.9, 20], [-30.5, 20], [-30.5, 23.4], [-32.9, 23.4]], 8.2); // prettier-ignore
  m.ink(0x58c98f, T.roof).panel(0.3, 0).face([-35.3, 23.2, 6.2], [-35.3, 20.3, 6.2], [-32.9, 20.3, 6.9], [-32.9, 23.2, 6.9]); // prettier-ignore
  // ---- the low end towards the river: two floors under a green terrace, three saw-tooth balconies on its west side ----
  const RW = [[-117.2, 27.4], [-107.8, 27.4], [-104.2, 43.8], [-111.8, 43.9], [-117.1, 32.1]]; // prettier-ignore
  m.ink(0x3f8a6c, T.deck).panel(0.8, 0).top(RW, 8.6);
  m.on(RW[0], RW[1]).row(0, 9.4, 0, 4.9, [[0.8, 9.1, 0.4, 4.7, 5, T.shop]], 1.2).row(0, 9.4, 4.9, 9.5, [[0.5, 5.8, 5.3, 8, 4], [6.6, 9.1, 5.1, 8.1, 2, T.shop]], 0.9); // prettier-ignore
  m.ink(WHITE, T.white).panel(0, 0).box(2.2, 8.6, 0.1, 5.4, 0.9, 0.8);
  m.on(RW[2], RW[3]).row(0, 7.6, 0, 9.4, [[1, 6.6, 5, 7.8, 5]], 0.5);
  m.on(RW[3], RW[4]).row(0, 12.9, 0, 4.4, [[0.8, 4, 0.5, 3.8, 3, T.shop], [4.8, 8, 0.5, 3.8, 3, T.shop], [8.8, 12, 0.5, 3.8, 3, T.shop]], 0.9).row(0, 12.9, 4.4, 9.4, [[0.8, 4.2, 4.6, 7.8, 3, T.shop], [5, 8.4, 4.6, 7.8, 3, T.shop], [9.2, 12.4, 4.6, 7.8, 3, T.shop]], 0.9); // prettier-ignore
  m.on(RW[4], RW[0]).row(0, 4.7, 0, 4.4, [[0.6, 4, 0.5, 3.8, 3, T.shop]], 0.9).row(0, 4.7, 4.4, 9.4, [[0.6, 4, 4.6, 7.8, 3, T.shop]], 0.9); // prettier-ignore
  for (const [i, j] of [[3, 4], [4, 0], [0, 1]]) m.on(RW[j], RW[i]).ink(WHITE, T.white).quad(0, Math.hypot(RW[i][0] - RW[j][0], RW[i][1] - RW[j][1]), 8.6, 9.4, 0.3); // prettier-ignore
  for (const B of [
    [
      [-113.4, 42.9],
      [-115.7, 42.6],
      [-116.9, 39.6],
      [-115.4, 37.6],
    ],
    [
      [-115.4, 37.6],
      [-117.7, 37.2],
      [-119.2, 33.6],
      [-117.4, 31.2],
    ],
    [
      [-117.2, 31.5],
      [-119.9, 31.5],
      [-120.9, 28.8],
      [-118.4, 27.4],
    ],
  ]) {
    // prettier-ignore
    m.ink(WHITE, T.white).panel(0, 0).walls(B, 4.1, 5.5, true).walls([...B].reverse(), 4.5, 5.5, true);
    m.ink(0x8f8f92, T.deck).panel(0.4, 0).top(B, 4.5).top(B, 4.1);
    m.rails.push([B.slice(0), 5.5]);
  }
  m.rails.push([[[-117.2, 27.4], [-114.2, 27.4], [-110.8, 27.4], [-107.8, 27.4]], 5.5]); // prettier-ignore
  // the pavilion on the river: a pale roof on slim posts, glass below, a pointed glass canopy at the landing
  const roofP = 0xf0f3f0,
    PV = { tl: [-123.4, 59.8, 6.9], bl: [-127.8, 48.1, 5.9], bb: [-111, 45.7, 5.9], bt: [-105.2, 54.4, 7.3], fb: [-106.2, 46.3, 5.9], ft: [-102.3, 56.8, 5.9], rt: [-107, 57.4, 6.4] }; // prettier-ignore
  m.ink(roofP, T.roof).panel(0.5, 0).face(PV.bl, PV.bb, PV.bt, PV.tl).face(PV.fb, PV.ft, PV.bt, PV.bb).face(PV.ft, PV.rt, PV.tl, PV.bt); // prettier-ignore
  const ring = [PV.bl, PV.bb, PV.fb, PV.ft, PV.rt, PV.tl];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 6];
    m.base().ink(WHITE, T.plain).panel(0, 0).poly([[a[0], a[2] - 0.4, -a[1]], [b[0], b[2] - 0.4, -b[1]], [b[0], b[2], -b[1]], [a[0], a[2], -a[1]]]); // prettier-ignore
  });
  m.ink(0xe6e4de, T.white).slab([[-127, 48.8], [-106.5, 46.6], [-103, 56.4], [-122.8, 59.2]], 0, 0.7); // prettier-ignore
  const inn = [[-124.8, 50.2], [-107.4, 48.2], [-104.6, 55.4], [-121.8, 57.8]]; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const L = m.edge(inn[i], inn[(i + 1) % 4]);
    m.ink(0xffffff, T.shop).panel(L / Math.round(L / 2.2), 4.9).quad(0, L, 0.7, 5.6, 0, [[0, 0], [L, 0], [L, 4.9], [0, 4.9]]); // prettier-ignore
  }
  m.base().ink(WHITE, T.plain).panel(0, 0);
  for (const [u, v] of [[-126.6, 49.2], [-119.8, 48.3], [-113.4, 47.5], [-107, 47.1], [-103.4, 56], [-122.8, 58.8], [-113, 57.4]]) m.loft([[0.16, 0], [0.16, 5.7]], 8, u, 0, -v); // prettier-ignore
  m.ink(0xdfe8e6, T.plain).face([-130, 52, 5.4], [-127.4, 48.6, 5.6], [-125.4, 54.4, 6.1]);
}
// ---- the pavilion between the two wings, over the way to the forum ----
export function link(m) {
  const P = [[-70.6, 66.8], [-51.8, 65.2], [-50, 78.8], [-70.9, 79.8]],
    I = [[-69, 68.4], [-53.4, 67], [-51.8, 77.4], [-69.2, 78.2]]; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const L = m.edge(I[i], I[(i + 1) % 4]);
    // open below, where the path runs through
    const n = Math.round(L / 3.6),
      b = L / n,
      ops = (lo, hi, k) => Array.from({ length: n }, (_, j) => [j * b + k, (j + 1) * b - k, lo, hi, 2]);
    m.row(0, L, 0, 4.3, ops(0, 3.7, 0.4).map((o) => [...o.slice(0, 4), 1, T.dark, 0x5d564c]), 2.2); // prettier-ignore
    m.row(0, L, 4.3, 8.3, ops(5.4, 7.8, 0.3), 0.6);
    m.row(0, L, 8.3, 11.9, ops(9.5, 11.5, 0.2), 0.3);
  }
  eaves(m, P, 12);
  P.forEach((q, i) => roof(m, [...q, 12], [...P[(i + 1) % 4], 12], [-60.6, 72.8, 15.2]));
  // covered ways to both wings
  for (const [a, b] of [
    [
      [-63, 55],
      [-58, 67.6],
    ],
    [
      [-63, 77.6],
      [-58, 82],
    ],
  ]) {
    m.base().ink(ROOF, T.roof).panel(0.45, 0).box((a[0] + b[0]) / 2, 8.2, -(a[1] + b[1]) / 2, b[0] - a[0], 0.25, b[1] - a[1]); // prettier-ignore
    m.ink(WHITE, T.white).box((a[0] + b[0]) / 2, 4.1, -(a[1] + b[1]) / 2, b[0] - a[0], 1.3, b[1] - a[1]);
  }
}
export function north(m) {
  const P = [[-92.5, 79.5], [-22, 79.6], [-22, 110], [-79.7, 110], [-84.3, 102.6]],
    w = [[-90.6, 80.6], [-22.6, 80.6], [-22.6, 109.4], [-79.6, 109.4], [-83.4, 102.4]]; // prettier-ignore
  bays(m, w[0], w[1], { skip: [6, 7] });
  bays(m, w[2], w[3]);
  bays(m, w[3], w[4], { lead: 0.6 });
  bays(m, w[4], w[0], { lead: 0.6 });
  eaves(m, P, 11.9);
  // the skirt of roof below, to the west and south
  const S = [-75, 83.4],
    N = [-67, 109.4];
  roof(m, [-92.5, 79.5, 11.9], [-22, 79.6, 11.9], [-22, 83.4, 13.3], [...S, 13.3]);
  roof(m, [-79.7, 110, 11.9], [-84.3, 102.6, 11.9], [...N, 15]);
  roof(m, [-84.3, 102.6, 11.9], [-92.5, 79.5, 11.9], [...S, 13.3], [...S, 15], [...N, 15]);
  // the long lantern over it, with a band of small windows to the south
  m.on(S, [-22, 83.4]).row(0, 53, 13, 15, Array.from({ length: 21 }, (_, i) => [0.5 + i * 2.5, 2.5 + i * 2.5, 13.6, 14.6, 2]), 0.12); // prettier-ignore
  m.on(N, S).row(0, 27.2, 12.2, 15);
  m.on([-22.6, 109.4], N).row(0, 44.4, 11.8, 15);
  m.on([-22.6, 83.4], [-22.6, 109.4]).row(0, 26, 11.8, 15);
  const E = [[-76.7, 82], [-21.4, 82], [-21.4, 110.6], [-67.6, 110.6]]; // prettier-ignore
  eaves(m, E, 15);
  roof(m, [-76.7, 82, 15], [-21.4, 82, 15], [-26.5, 89, 17], [-73.4, 89, 17]);
  roof(m, [-73.4, 89, 17], [-26.5, 89, 17], [-35, 96, 18.2], [-69.5, 96, 18.2]);
  roof(m, [-21.4, 110.6, 15], [-67.6, 110.6, 15], [-69.5, 96, 18.2], [-35, 96, 18.2]);
  roof(m, [-67.6, 110.6, 15], [-76.7, 82, 15], [-73.4, 89, 17], [-69.5, 96, 18.2]);
  roof(m, [-21.4, 82, 15], [-21.4, 110.6, 15], [-35, 96, 18.2], [-26.5, 89, 17]);
  // ---- the drum of dark glass at its end ----
  const d = [[-22.6, 95], [-20.3, 87.5], [-19.6, 83], [-18, 81.8], [-15.6, 81], [-13.2, 80.8], [-10.9, 81.4], [-8.9, 82.7], [-7.4, 84.8], [-6.4, 88], [-6.2, 97.6], [-22.6, 97.6]]; // prettier-ignore
  d.forEach((p, i) => {
    if (i > 9) return;
    const L = m.edge(p, d[i + 1]);
    for (let k = 0; k < 4; k++) {
      m.ink(0x27443c, T.curtain).panel(L / Math.max(1, Math.round(L / 1.5)), 4);
      m.quad(0, L, k * 4, k * 4 + 4, 0, [[0, 0], [L, 0], [L, 4], [0, 4]]); // prettier-ignore
    }
    m.ink(WHITE, T.white).panel(0, 0).quad(0, L, 16, 17.1, 0.05);
  });
  m.walls([d[10], d[11]], 11, 17.1, true);
  m.walls([...d].reverse(), 16.6, 17.1);
  m.top(d, 17.1);
  m.ink(GREEN, T.deck).panel(0.7, 0).top([[-21.9, 95.4], [-19, 83.4], [-15.4, 81.6], [-13.2, 81.4], [-11.1, 82], [-9.4, 83.1], [-8, 85.1], [-6.9, 88.2], [-6.8, 97.1], [-21.9, 97.1]], 17.14); // prettier-ignore
  // ---- the auditorium behind: flat green roof, panels up to an arc ----
  const A = [[-22, 97.6], [8.9, 97.8], [8.8, 129.8], [-21.6, 129.8], [-32, 118.8], [-32, 110], [-22, 110]],
    zA = 12.7; // prettier-ignore
  m.ink(GREEN, T.deck).panel(0.7, 0).top(A, zA);
  for (const [i, j] of [
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
  ]) {
    const L = m.edge(A[i], A[j]);
    m.row(
      0,
      L,
      0,
      4.3,
      L > 12
        ? [
            [2, 5, 1.4, 3.8],
            [L - 5, L - 2, 1.4, 3.8],
          ]
        : [],
      0.4,
    ).row(0, L, 4.3, zA + 0.7);
    m.on(A[j], A[i])
      .ink(WHITE, T.white)
      .quad(0, L, zA, zA + 0.7, 0.25);
    m.on(A[i], A[j]).ink(TRIM, T.white).poly([[0, zA + 0.7, 0], [L, zA + 0.7, 0], [L, zA + 0.7, -0.25], [0, zA + 0.7, -0.25]]); // prettier-ignore
  }
  m.on(A[0], A[1]).row(0, 30.9, 0, zA);
  const cv = [[8, 121], [7.2, 115.6], [5.8, 110.6], [3.6, 105.8], [0.8, 101.6], [-1.6, 99]]; // prettier-ignore
  for (let i = 1; i < cv.length; i++) {
    m.ink(WHITE, T.white).panel(0, 0).walls([cv[i - 1], cv[i]], zA, zA + 0.75, true).walls([cv[i], cv[i - 1]], zA, zA + 0.75, true); // prettier-ignore
  }
  const bow = (v) => {
    for (let i = 1; i < cv.length; i++)
      if (v <= cv[i - 1][1] && v >= cv[i][1]) return mix(cv[i], cv[i - 1], (v - cv[i][1]) / (cv[i - 1][1] - cv[i][1]))[0];
    return v > 121 ? 8 : -3;
  };
  for (let v = 100; v < 128.5; v += 2.35) {
    const l = v < 111 ? -20.8 : v < 119 ? -30.6 : -30.8 + (v - 118) * 0.95,
      r = bow(v + 0.9) - 0.8 - (v > 121 ? 3.5 : 0),
      n = Math.floor((r - l) / 1.06);
    if (n < 2) continue;
    const k = r - n * 1.06;
    m.base().ink(0xffffff, T.solar).panel(1.06, 1.85);
    m.poly([[k, zA + 0.25, -v], [r, zA + 0.25, -v], [r, zA + 0.55, -v - 1.85], [k, zA + 0.55, -v - 1.85]], [[0, 0], [r - k, 0], [r - k, 1.85], [0, 1.85]]); // prettier-ignore
    m.ink(0x6c7074, T.plain).poly([[r, zA, -v - 1.84], [k, zA, -v - 1.84], [k, zA + 0.55, -v - 1.84], [r, zA + 0.55, -v - 1.84]]); // prettier-ignore
  }
}
// ---- the main entrance: a hipped block, open below, with curved balconies on both fronts ----
export const FORUM = [55.2, 74.4]; // from v to v: the recess and the way through
export function entrance(m) {
  const z = 11.7,
    [a, b] = FORUM,
    w = -7.1,
    e = 24.2,
    iw = -0.6,
    ie = 19.6;
  const side = (p, q, o) => bays(m, p, q, { lead: 1, ...o });
  // the south wing and the north wing, each a box
  side([w, 41.4], [e, 41.4]);
  side([e, 41.4], [e, a], { skip: [2, 3] });
  side([w, a], [w, 41.4]);
  side([e, b], [e, 92.4], { skip: [0, 1] });
  side([e, 92.4], [w, 92.4]);
  side([w, 92.4], [w, b]);
  for (const [p, q] of [[[e, a], [ie, a]], [[iw, a], [w, a]], [[ie, b], [e, b]], [[w, b], [iw, b]]]) m.on(p, q).row(0, Math.hypot(q[0] - p[0], q[1] - p[1]), 0, z); // prettier-ignore
  // inside the forum: floor to the ceiling at first-floor level, both side walls, columns
  m.on([ie, a], [iw, a]).row(
    0,
    ie - iw,
    0,
    4.2,
    [
      [1.5, 6, 0.2, 3, 4, T.shop],
      [14, 18.6, 0.2, 3, 4, T.shop],
    ],
    0.2,
  );
  m.on([iw, b], [ie, b]).row(
    0,
    ie - iw,
    0,
    4.2,
    [
      [1.5, 6, 0.2, 3, 4, T.shop],
      [14, 18.6, 0.2, 3, 4, T.shop],
    ],
    0.2,
  );
  m.ink(0xcfc6b6, T.dark).top(
    [
      [iw, a],
      [ie, a],
      [ie, b],
      [iw, b],
    ],
    4.2,
  );
  m.base().ink(WHITE, T.plain);
  for (const [u, v] of [[5, 60], [5, 69.6], [14, 60], [14, 69.6], [9.5, 57.6], [9.5, 72]]) m.loft([[0.38, 0], [0.38, 4.2]], 14, u, 0, -v); // prettier-ignore
  // each front: two floors of balconies on an arc between four tall piers
  for (const [u, s] of [
    [iw, -1],
    [ie, 1],
  ]) {
    const h = (b - a) / 2,
      sag = 4.4,
      R = (h * h + sag * sag) / (2 * sag),
      vm = (a + b) / 2,
      c = [u + s * (sag - R), vm],
      t = Math.asin(h / R),
      ang = (k) => (s > 0 ? -t + 2 * t * k : Math.PI - t + 2 * t * k), // from the right to the left as seen from outside
      ar = (r, k0 = 0, k1 = 1, n = 18) => arc(c, r, ang(k0), ang(k1), n),
      glass = ar(R - 2.6);
    for (const y of [4.2, 8.1]) {
      const y1 = y + 3.9 > 11.9 ? 12.1 : y + 3.9;
      for (let i = 1; i < glass.length; i++) {
        const L = m.edge(glass[i - 1], glass[i]);
        m.ink(0xffffff, T.shop).panel(L, y1 - y - 0.9);
        m.quad(0, L, y, y1 - 0.9, 0, [[0, 0], [L, 0], [L, y1 - y - 0.9], [0, y1 - y - 0.9]]); // prettier-ignore
        m.ink(WHITE, T.white)
          .panel(0, 0)
          .quad(0, L, y1 - 0.9, y1, 0);
      }
    }
    // floors with a deep curved edge, the lintel over the forum, the cornice
    const O = ar(R),
      back = [
        [u - s * 0.2, s > 0 ? b : a],
        [u - s * 0.2, s > 0 ? a : b],
      ];
    for (const [y0, y1, r] of [
      [3.7, 4.45, 0],
      [7.55, 8.35, 0],
      [11.45, 12.35, 0.25],
    ]) {
      const P = r ? ar(R + r) : O;
      m.ink(WHITE, T.white).panel(0, 0).walls(P, y0, y1, true);
      m.top([...P, ...back], y1).top([...P, ...back], y0); // prettier-ignore
    }
    m.ink(WHITE, T.white)
      .walls(ar(R - 1.4), 2.95, 3.7, true)
      .walls(ar(R - 1.4).reverse(), 2.95, 3.7, true);
    for (const k of [0.03, 0.335, 0.665, 0.97]) {
      const [x, y] = ar(R - 0.1, k, k, 1)[0];
      m.at(...m.world([x, y]), ang(k) - 0.3045)
        .ink(WHITE, T.white)
        .box(0, 0, 0, 1.05, 11.6, 0.8);
    }
    for (const y of [4.45, 8.35])
      for (const [k0, k1] of [[0.05, 0.31], [0.36, 0.64], [0.69, 0.95]]) m.rails.push([ar(R - 0.12, k0, k1, 7), y]); // prettier-ignore
  }
  // the roof: hipped, cut back over the balconies
  const W0 = -9.1,
    E0 = 24.4,
    r0 = [11, 60.5, 16.5],
    r1 = [11, 81.5, 16.5],
    k = (16.5 - z) / (11 - W0),
    zi = z + (0.3 - W0) * k;
  const rim = [[W0, 40.3], [E0, 40.8], [E0, 94.6], [W0, 93.6]]; // prettier-ignore
  eaves(m, rim, z, [[iw, a], [ie, a], [ie, b], [iw, b]]); // prettier-ignore
  roof(m, [W0, 40.3, z], [E0, 40.8, z], r0);
  roof(m, [E0, 94.6, z], [W0, 93.6, z], r1);
  roof(m, [E0, 40.8, z], [E0, 94.6, z], r1, r0);
  roof(m, [W0, 59, z], [W0, 40.3, z], r0, [0.3, 60.5, zi], [0.3, 59, zi]);
  roof(m, [W0, 93.6, z], [W0, 77.4, z], [0.3, 79, zi], [0.3, 81.5, zi], r1);
  roof(m, [0.3, 81.5, zi], [0.3, 59, zi], [0.3, 60.5, zi], r0, r1);
  m.ink(TRIM, T.white)
    .panel(0, 0)
    .walls(
      [
        [0.3, 79],
        [0.3, 59],
      ],
      z,
      zi,
      true,
    );
  m.on([W0, 59], [0.3, 59]).poly([[0, z, 0], [9.4, z, 0], [9.4, zi, 0]]); // prettier-ignore
  m.on([0.3, 79], [W0, 77.4]).poly([[0, z, 0], [9.5, z, 0], [0, zi, 0]]); // prettier-ignore
  // the white slanting canopy over the way to the pools, and the small bridge to the sports hall
  m.base().ink(0xf4f5f4, T.roof).panel(0.9, 0);
  m.face([5, 37.3, 3.9], [22, 37.3, 3.9], [22, 44, 5.4], [5, 44, 5.4]);
  m.ink(WHITE, T.plain).panel(0, 0);
  for (let u = 5.4; u < 22; u += 4.05) m.base().rod([u, 0, -37.8], [u, 4, -37.8], 0.07, 0.07, 6).rod([u, 3.9, -37.5], [u, 5.35, -41.5], 0.05, 0.05, 4); // prettier-ignore
  m.base().ink(0x45a87f, T.roof).panel(0.45, 0).box(27.8, 8.4, -43.4, 8.2, 0.22, 4);
  m.ink(WHITE, T.white).panel(0, 0).box(27.8, 4.4, -43.4, 8.2, 1.4, 3).box(27.8, 5.8, -43.4, 8.2, 0.1, 3);
  for (const v of [42, 44.8]) for (const u of [24.6, 27.8, 31]) m.box(u, 5.8, -v, 0.14, 2.6, 0.14);
}
// ---- the square block round a garden court ----
export function court(m) {
  const P = [[30, 82.9], [74.4, 83.4], [74, 123], [30, 122.8]],
    I = [[45, 99], [60, 99], [60, 108.5], [45, 108.5]],
    w = [[31.4, 84.3], [73, 84.8], [72.6, 121.6], [31.4, 121.4]]; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const L = m.edge(w[i], w[(i + 1) % 4]),
      n = Math.round(L / 3.4),
      b = L / n;
    m.row(
      0,
      L,
      0,
      4.2,
      Array.from({ length: n }, (_, j) => [j * b + 0.3, (j + 1) * b - 0.3, 0.9, 3.4, 2]),
      0.7,
    );
    m.row(
      0,
      L,
      4.2,
      8.4,
      Array.from({ length: n }, (_, j) => [j * b + 0.25, (j + 1) * b - 0.25, 5.4, 7.7, 2]),
      0.3,
    );
    m.on(I[(i + 1) % 4], I[i]).row(0, Math.hypot(I[i][0] - I[(i + 1) % 4][0], I[i][1] - I[(i + 1) % 4][1]), 0, 11.1, [[1, 8.4, 0.6, 3.4, 5], [1, 8.4, 0.6, 3.4, 5]].slice(0, 1), 0.5); // prettier-ignore
  }
  eaves(m, P, 8.6, I);
  // a ring of pale roof that rises to the court ...
  roof(m, [...P[0], 8.6], [...P[1], 8.6], [...I[1], 11.4], [...I[0], 11.4]);
  roof(m, [...P[1], 8.6], [...P[2], 8.6], [...I[2], 11.4], [...I[1], 11.4]);
  roof(m, [...P[2], 8.6], [50, 122.9, 8.6], [50, 108.5, 11.4], [...I[2], 11.4]);
  roof(m, [...P[3], 8.6], [...P[0], 8.6], [...I[0], 11.4], [...I[3], 11.4]);
  m.ink(0x5f665c, T.deck).panel(0.5, 0).top([[46.2, 108.5], [50, 108.5], [50, 122.8], [46.2, 122.8]], 8.7); // prettier-ignore
  // ... and across two of its corners a higher roof, hipped on two sides and cut off square on the others
  roof(m, [30, 122.8, 10.1], [30, 102, 10.1], [30.2, 102, 10.12], [46.2, 117, 13.05]);
  roof(m, [30.2, 102, 10.12], [45, 102, 10.12], [45, 108.4, 11.36], [46.2, 108.4, 11.36], [46.2, 117, 13.05]);
  roof(m, [46.2, 122.8, 10.1], [30, 122.8, 10.1], [46.2, 117, 13.05]);
  roof(m, [51, 98.9, 9.8], [51, 83.2, 9.8], [53.2, 83.2, 10.2], [68, 99.8, 12.97], [60, 99.8, 11.47], [60, 98.9, 11.47]);
  roof(m, [53.2, 83.2, 10.2], [74.4, 83.4, 10.2], [68, 99.8, 12.97]);
  roof(m, [74.4, 83.4, 10.2], [74.2, 99.8, 10.2], [68, 99.8, 12.97]);
  m.ink(WHITE, T.white).panel(0, 0);
  m.on([46.2, 108.4], [46.2, 122.8]).poly([[0, 8.5, 0], [14.4, 8.5, 0], [14.4, 10.1, 0], [8.6, 13.05, 0], [0, 11.36, 0]]); // prettier-ignore
  m.on([74.2, 99.8], [60, 99.8]).poly([[0, 8.5, 0], [14.2, 8.5, 0], [14.2, 11.47, 0], [6.2, 12.97, 0], [0, 10.2, 0]]); // prettier-ignore
  m.walls(
    [
      [30, 122.8],
      [30, 102],
      [39, 102],
    ],
    8.6,
    10.1,
    true,
  ).walls(
    [
      [46.2, 122.8],
      [30, 122.8],
    ],
    8.6,
    10.1,
    true,
  );
  m.walls([[51, 89.6], [51, 83.2], [74.4, 83.4], [74.2, 99.8]], 8.6, 9.8, true).walls([[53, 83.2], [74.4, 83.4], [74.2, 99.8]], 9.7, 10.2, true); // prettier-ignore
}
