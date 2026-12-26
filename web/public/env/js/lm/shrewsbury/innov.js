// The Innovation Centre of 2021: a pinwheel of green glass between plain white walls. Four floors to a terrace at 18.9 m, a set-back glass
// storey to 25.9 m, a raised roof with a long skylight over the hall in its middle. The long white tail to the road hides the machines and their three big cowls.
import { T } from './skin.js';
import { WHITE, TRIM, along, mix } from './mk.js';
import { BODY, TOP, TAIL, MID, half } from './plan.js';
const G = 7,
  F = 3.967,
  DECK = 18.9,
  Z = 25.6, // the roof; its rim stands a hand higher
  NEAT = 0xf7f4ee,
  LEAN = 0xd6d6d2;
// a glass wall from p to q; storeys from the heights in Y; fine: with the fins of its frame
function glass(m, p, q, Y, fine) {
  const L = m.edge(p, q),
    n = Math.max(1, Math.round(L / 2.15)),
    b = L / n;
  for (let i = 1; i < Y.length; i++) {
    const h = Y[i] - Y[i - 1],
      u = h > 5 ? h : F;
    m.ink(0x5a8a7c, T.curtain).panel(b, u);
    m.quad(0, L, Y[i - 1], Y[i], 0, [[0, 0], [L, 0], [L, u], [0, u]]); // prettier-ignore
  }
  m.ink(0xc9d1cd, T.plain).panel(0, 0);
  for (const y of Y) m.box(L / 2, y - 0.07, 0.03, L, 0.14, 0.12);
  if (fine) for (let i = 0; i <= n; i++) m.box(i * b, Y[0], 0.05, 0.06, Y[Y.length - 1] - Y[0], 0.14);
}
const wall = (m, p, q, y0, y1, joint = true) => {
  const L = m.edge(p, q);
  m.ink(NEAT, T.white).panel(joint ? 6.4 : 0, joint ? 1.98 : 0);
  m.quad(0, L, y0, y1, 0, [[0, y0], [L, y0], [L, y1], [0, y1]]); // prettier-ignore
  return L;
};
// which sides of the body are glass, and how far down it goes: 0 to the ground, 1 over an open ground floor behind columns, 2 over a white foot
const SIDES = { 0: 2, 3: 1, 4: 1, 6: 1, 7: 1, 10: 2, 13: 0, 14: 0, 16: 1, 17: 1 }; // of a b L M N O f g h i j k l m n o p q r s
const Yf = [G, G + F, G + 2 * F, DECK];
// drawn in from the outline by d
function inset(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      c = P[(i + 1) % n],
      u = [p[0] - a[0], p[1] - a[1]],
      v = [c[0] - p[0], c[1] - p[1]],
      l = Math.hypot(...u) || 1,
      k = Math.hypot(...v) || 1,
      x = -u[1] / l - v[1] / k,
      y = u[0] / l + v[0] / k,
      t = d / Math.max(0.5, (x * x + y * y) / 2);
    return [p[0] + x * t, p[1] + y * t];
  });
}
export function innovation(m, fine) {
  const n = BODY.length;
  for (let i = 0; i < n; i++) {
    const p = BODY[i],
      q = BODY[(i + 1) % n],
      k = SIDES[i];
    if (k === undefined) {
      wall(m, p, q, 0, DECK);
      continue;
    }
    if (k === 2) {
      wall(m, p, q, 0, 3.1);
      const L = m.edge(p, q);
      m.ink(0x2c3231, T.win).panel(0.7, 1.4);
      for (const t of [0.22, 0.42, 0.62, 0.82]) m.quad(L * t, L * t + 0.7, 1, 2.4, 0.02, [[0, 0], [0.7, 0], [0.7, 1.4], [0, 1.4]]); // prettier-ignore
      glass(m, p, q, [3.1, ...Yf], fine);
    } else if (k === 0) {
      const L = m.edge(p, q);
      m.ink(0xffffff, T.shop).panel(L / Math.round(L / 1.93), 3.3);
      m.quad(0, L, 0.1, 3.4, 0, [[0, 0], [L, 0], [L, 3.3], [0, 3.3]]).quad(0, L, 3.4, G - 0.1, 0, [[0, 0], [L, 0], [L, 3.3], [0, 3.3]]); // prettier-ignore
      glass(m, p, q, Yf, fine);
    } else glass(m, p, q, Yf, fine);
  }
  // the open ground floors: the glass stands back behind round white columns
  for (const turn of [(p) => p, half]) {
    const [P, Q, R] = [BODY[16], BODY[17], BODY[18]].map(turn);
    const [p1, q1, r1] = [[-12.7, -32.5], [-20.5, -40.6], [-20.8, -54.9]].map(turn); // prettier-ignore
    for (const [a, b] of [
      [p1, q1],
      [q1, r1],
    ]) {
      // prettier-ignore
      const L = m.edge(a, b);
      m.ink(0xffffff, T.shop).panel(L / Math.round(L / 1.93), 3.3);
      m.quad(0, L, 0.1, 3.4, 0, [[0, 0], [L, 0], [L, 3.3], [0, 3.3]]).quad(0, L, 3.4, G - 0.1, 0, [[0, 0], [L, 0], [L, 3.3], [0, 3.3]]); // prettier-ignore
    }
    wall(m, P, p1, 0, G, false);
    wall(m, r1, R, 0, G, false);
    m.ink(TRIM, T.white)
      .panel(0, 0)
      .top([P, Q, R, r1, q1, p1], G - 0.12);
    m.ink(0x9fb0a8, T.plain).walls([P, Q, R], G - 0.45, G, true);
    m.base().ink(WHITE, T.plain);
    for (const c of [[-16.6, -33.4], [-20, -36.6], [-23, -39.9], [-23.2, -45.9], [-23.3, -53.6]].map(turn)) m.loft([[0.36, 0], [0.36, G - 0.4]], 16, c[0], 0, -c[1]); // prettier-ignore
  }
  // ---- terraces and the storey above them ----
  m.ink(0xcfcac2, T.deck).panel(0.3, 0).top(BODY, DECK);
  m.ink(WHITE, T.white)
    .panel(0, 0)
    .walls(inset(BODY, -0.12), DECK - 0.25, DECK + 0.12);
  if (fine) m.rail(inset(BODY, 0.35), DECK + 0.1, 1.05, true);
  const k = TOP.length,
    solid = new Set([2, 5, 8, 9, 12, 15, 18, 19]); // the plain white sides
  for (let i = 0; i < k; i++) {
    const p = TOP[i],
      q = TOP[(i + 1) % k];
    if (solid.has(i)) wall(m, p, q, DECK, Z + 0.3);
    else {
      glass(m, p, q, [DECK, Z + 0.05], fine);
      wall(m, p, q, Z, Z + 0.3, false);
    }
  }
  // ---- the roof ----
  const rim = inset(TOP, 0.25),
    GREEN = 0x4d8169;
  m.ink(WHITE, T.white)
    .panel(0, 0)
    .walls([...rim].reverse(), Z, Z + 0.3);
  for (let i = 0; i < k; i++)
    m.base().poly([TOP[i], TOP[(i + 1) % k], rim[(i + 1) % k], rim[i]].map(([u, v]) => [u, Z + 0.3, -v]));
  m.ink(GREEN, T.deck).panel(0.4, 0).top(TOP, Z);
  // the raised part over the hall
  const ZS = Z + 2.1,
    S = [[6.7, -25.9], [-5.9, -36.6], [-14, -44], [-14.3, -49.7], [-9, -54.4], [-4.6, -58.6], [3, -59], [15.6, -48.3], [23.7, -40.9], [24.2, -33.6], [22.3, -30.2], [17.5, -25.7]]; // prettier-ignore
  m.ink(WHITE, T.white)
    .panel(0, 0)
    .walls(S, Z, ZS + 0.25)
    .walls([...inset(S, 0.25)].reverse(), ZS, ZS + 0.25);
  const Si = inset(S, 0.25);
  S.forEach((p, i) =>
    m.base().poly([p, S[(i + 1) % S.length], Si[(i + 1) % S.length], Si[i]].map(([u, v]) => [u, ZS + 0.25, -v])),
  );
  m.ink(GREEN, T.deck).panel(0.4, 0).top(S, ZS);
  // the skylight: a low pitched roof of glass, end to end over the hall
  const d = [0.755, 0.656], // the way the rows of panels run
    e = [0.75, -0.661]; // and the skylight
  const at = (t, w) => [MID[0] + e[0] * t + d[0] * w, MID[1] + e[1] * t + d[1] * w];
  m.ink(NEAT, T.white)
    .panel(0, 0)
    .walls([at(-6.4, -2.2), at(6.4, -2.2), at(6.4, 2.2), at(-6.4, 2.2)], ZS, ZS + 0.6);
  for (const w of [-1, 1]) {
    const [a, b] = [at(-6.4 * w, 2.2 * -w), at(6.4 * w, 2.2 * -w)],
      [c, f] = [at(6.4 * w, 0), at(-6.4 * w, 0)];
    m.ink(0xe2ebe8, T.shop).panel(1.28, 2.4);
    m.base().poly([[...a, 0.6], [...b, 0.6], [...c, 1.2], [...f, 1.2]].map(([u, v, z]) => [u, ZS + z, -v]), [[0, 0], [12.8, 0], [12.8, 2.3], [0, 2.3]]); // prettier-ignore
    m.ink(0x8d9492, T.plain).panel(0, 0).poly([[...at(6.4 * w, -2.2 * w), 0.6], [...at(6.4 * w, 2.2 * w), 0.6], [...at(6.4 * w, 0), 1.2]].map(([u, v, z]) => [u, ZS + z, -v])); // prettier-ignore
  }
  // the head of the stairs with its pipes, two huts for machines
  const hut = (P, h) =>
    m
      .ink(NEAT, T.white)
      .panel(0, 0)
      .walls(P, Z, Z + h)
      .top(P, Z + h);
  hut([[-11.3, -36.4], [-6.3, -40.8], [-2, -36], [-7, -31.6]], 5.2); // prettier-ignore
  hut([[17.6, -24.3], [23.7, -29.7], [26.2, -27.5], [20.2, -22.1]], 2.7); // prettier-ignore
  hut([[-13.1, -56], [-15.7, -58.2], [-9.9, -63.2], [-7.3, -61]], 2.7); // prettier-ignore
  if (fine) {
    m.on([-7, -31.6], [-11.3, -36.4], Z).ink(0xd9d8d2, T.plain).panel(0, 0);
    for (const [a, b, y] of [[0.9, 3.6, 0.7], [1.2, 3.85, 0.95], [1.5, 4.1, 1.2]]) m.wire([[a, 4, 0.12], [a, y, 0.12], [b, y - 0.35, 0.12], [b, 4, 0.12]], 0.07, 6); // prettier-ignore
  }
  m.ink(0xd8d2c2, T.white).edge([-10.6, -57.4], [-13, -55.4]);
  m.box(1.6, Z, 1.2, 1.6, 1.7, 1.9);
  // solar panels in the rows of the aerial photograph; what it does not show is the same turned about the middle
  const row = (a, b, y) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(L / 1.05),
      x = [((b[0] - a[0]) / L) * 1.05, ((b[1] - a[1]) / L) * 1.05],
      w = [-x[1] * 0.786, x[0] * 0.786], // half of 1.65 m across
      P = (t, s) => [a[0] + x[0] * t + w[0] * s, y + 0.28 + 0.1 * s, -(a[1] + x[1] * t + w[1] * s)];
    m.base().ink(0xffffff, T.solar).panel(1.05, 1.65);
    m.poly([P(0, -1), P(n, -1), P(n, 1), P(0, 1)], [[0, 0], [n * 1.05, 0], [n * 1.05, 1.65], [0, 1.65]]); // prettier-ignore
    m.ink(0x6c7074, T.plain).panel(0, 0).poly([P(n, 1), P(0, 1), P(0, -1).map((c, i) => (i === 1 ? y : P(0, 1)[i])), P(n, 1).map((c, i) => (i === 1 ? y : c))]); // prettier-ignore
  };
  const low = [[11, -17.5, 21.2, -17.8], [11.1, -20.6, 19.2, -20.9], [11, -23.3, 16.4, -23.6], [-0.6, -23.6, 8.3, -23.7], [-2.7, -24.6, -9.5, -30.8], [-13, -39, -16.9, -42.3], [-17.2, -44.4, -17.6, -53.1], [24.4, -19.6, 28.2, -24.9]], // prettier-ignore
    over = [[7.9, -27.6, 2.3, -32.3], [11, -27.1, 3.9, -33.4], [14.3, -27.1, 5.4, -35.1], [16.2, -28.8, 7.1, -36.7], [17.9, -30.3, 8.6, -38.3], [19.4, -31.9, 10, -39.8], [1.2, -33.3, -4.2, -37.7], [2.9, -34.5, -1.9, -38.6], [-5.6, -39, -12.3, -44.8], [-3.7, -40.2, -12.7, -48.2], [-2, -41.8, -11.1, -49.8], [-0.5, -43.5, -9.6, -51.4], [1.2, -45.1, -7.9, -52.9]]; // prettier-ignore
  for (const r of [...low, ...low.filter((_, i) => i !== 7).map((r) => [...half(r.slice(0, 2)), ...half(r.slice(2))])])
    row(r.slice(0, 2), r.slice(2), Z);
  for (const r of [
    ...over,
    ...[0, 1, 2, 3, 6, 7, 8, 9, 10].map((i) => [...half(over[i].slice(0, 2)), ...half(over[i].slice(2))]),
  ])
    row(r.slice(0, 2), r.slice(2), ZS);
  tail(m, fine);
}
const ccw = (P) => {
  let a = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return a > 0 ? P : [...P].reverse();
};
// the windowless wing to the road; its wall climbs from 8.2 to 11.6 m towards the far, rounded end
function tail(m, fine) {
  const e = [44.3, -74.5],
    f = [23.8, -54.6],
    d = [38.9, -79.9],
    c = [12, -73.1],
    nose = [[42, -79.2], [43.7, -77.6], [44.5, -75.9]]; // prettier-ignore
  const top = (p) => 8.2 + 3.4 * Math.min(1, Math.max(0, ((p[0] - f[0]) * 0.72 - (p[1] - f[1]) * 0.7) / 28.4));
  const ring = [c, d, ...nose, e, f];
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1],
      b = ring[i],
      L = m.edge(a, b),
      ya = top(a),
      yb = top(b);
    m.ink(NEAT, T.white).panel(6.8, 2.6);
    m.poly([[0, 0, 0], [L, 0, 0], [L, yb, 0], [0, ya, 0]], [[0, 0], [L, 0], [L, yb], [0, ya]]); // prettier-ignore
    m.ink(NEAT, T.white).panel(0, 0).poly([[0, ya, 0], [L, yb, 0], [L, yb, -0.4], [0, ya, -0.4]]).poly([[L, 7, -0.4], [0, 7, -0.4], [0, ya, -0.4], [L, yb, -0.4]]); // prettier-ignore
  }
  m.ink(0xbfbdb6, T.deck).panel(0.4, 0).top(ccw(TAIL), 7.8);
  // three white elbows of ducting in a line behind the long wall, their mouths up and towards the canal, each with a ladder in a cage
  const way = [(e[0] - f[0]) / 28.6, (e[1] - f[1]) / 28.6];
  for (const [t, r] of [
    [0.2, 2.5],
    [0.47, 2.4],
    [0.72, 2.3],
  ]) {
    // prettier-ignore
    const [x, y] = mix(e, f, t),
      u = x - 4.2,
      v = y - 3.2;
    m.base().ink(0xecebe4, T.white).panel(0, 0).cowl(u, 7.8, -v, r, 4.5, 1.85);
    if (!fine || t > 0.6) continue;
    m.base().ink(0x5c6264, T.plain);
    const [lu, lv] = [x - 1.3 - way[0] * 0.6, y - 0.9 - way[1] * 0.6],
      zt = top([x, y]) + 1.5;
    for (let k = 0; k < 7; k++) m.rod([lu + 0.38 * Math.cos(k * 0.9), 8, -lv + 0.38 * Math.sin(k * 0.9)], [lu + 0.38 * Math.cos(k * 0.9), zt, -lv + 0.38 * Math.sin(k * 0.9)], 0.022, 0.022, 4); // prettier-ignore
    for (const z of [zt - 1.2, zt - 0.6, zt]) m.wire(Array.from({ length: 13 }, (_, k) => [lu + 0.38 * Math.cos(k * 0.5236), z, -lv + 0.38 * Math.sin(k * 0.5236)]), 0.022, 4); // prettier-ignore
  }
  if (fine) {
    m.base().ink(0x6d7375, T.plain);
    const R = [0.06, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78].map((t) => {
      const p = mix(e, f, t);
      return [p[0] - 0.9, top(p), -(p[1] - 0.8)];
    });
    for (const h of [0.45, 0.95])
      m.wire(
        R.map(([x, y, z]) => [x, y + h, z]),
        0.024,
        5,
      );
    for (const [x, y, z] of R) m.rod([x, y - 0.6, z], [x, y + 0.95, z], 0.026, 0.026, 5);
  }
}
