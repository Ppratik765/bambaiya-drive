// The Golden Mount and Wat Saket at its foot. The hill is one mesh wound around the axis: at every bearing the slope is cut by the ledges of a path
// that climbs in a spiral, first round the wooded foot, then round the rocks up to the walled top.
import {
  T,
  SHEET,
  LIME,
  GOLD,
  TERRA,
  DKGREEN,
  NIGHT,
  R2,
  R3,
  hall,
  gableRoof,
  terrace,
  stairs,
  chedi,
  pillars,
  around,
} from './halls.js';
import { square, redent } from './halls.js';
export const C = [-2602.6, 1013.3],
  TURN = 0.1165;
const PI = Math.PI,
  TAU = PI * 2,
  { cos, sin, pow, abs, min, max, floor, ceil, hypot, atan2 } = Math,
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => max(a, min(b, x));
// rounded squares [half width east-west, half north-south, squareness, height] from the ground up
const DECK = 13.4, // height of the broad deck half way up
  TOP = 28, // and of the ledge the building stands on
  RIM = { foot: [54.5, 47, 2.5, 0], deck: [27, 23.8, 3.2, DECK], wall: [20.6, 21.4, 3.4, DECK], loop: [16.6, 17.4, 3.6, TOP] };
// stepped terraces against the white wall on the west and south sides: middle, size, height above the deck
const STEPS = [
  [-21, -1.5, 4.6, 23, 2.1],
  [-19.6, -1.5, 3, 19, 4.6],
  [2, 21.4, 25, 3.6, 1.9],
  [2, 20.4, 21, 2.8, 4.4],
];
const rad = ([a, b, n], t) => pow(pow(abs(cos(t) / a), n) + pow(abs(sin(t) / b), n), -1 / n);
const rough = (t, k) => sin(t * 5 + k) * 0.5 + sin(t * 11 + k * 2.3) * 0.3 + sin(t * 23 + k * 4.1) * 0.2;
// the two slopes: outlines below and above, where the path starts, its turns (clockwise from above), its width, how the slope bends, how rough it is
const SLOPES = [
  { lo: RIM.foot, hi: RIM.deck, t0: -1.4, turns: 1.35, w: 2.7, bend: 0.92, bumps: 1.3, cols: 60 },
  { lo: RIM.wall, hi: RIM.loop, t0: 2.2, turns: 1.25, w: 2.1, bend: 0.95, bumps: 0.25, cols: 48, smooth: true },
];
const raw = (S, t, s) => {
  // point of the slope before the path is cut: radius and height
  const r = mix(rad(S.lo, t), rad(S.hi, t), s),
    e = s * (1 - s) * 4;
  return [r + e * S.bumps * rough(t, s * 6), S.lo[3] + (S.hi[3] - S.lo[3]) * pow(s, S.bend)];
};
// which way the slope looks at a bearing, seen from above: [x, z]
const facing = ([a, b, n], t) => {
  const x = (Math.sign(cos(t)) * pow(abs(cos(t) / a), n - 1)) / a,
    y = (Math.sign(sin(t)) * pow(abs(sin(t) / b), n - 1)) / b,
    l = hypot(x, y);
  return [x / l, -y / l];
};
const wide = (S, t) => S.w / abs(rad(S.lo, t) - rad(S.hi, t)); // the path's width as a share of the slope
const ledges = (S, t) => {
  // where the path crosses the slope at this bearing: [outer edge, inner edge]
  const q = (((S.t0 - t) % TAU) + TAU) % TAU,
    w = wide(S, t),
    L = [];
  for (let k = 0; k < ceil(S.turns) + 1; k++) {
    const s = (q / TAU + k) / S.turns;
    L.push([clamp(s - w / 2), clamp(s + w / 2), s]);
  }
  return L;
};
// height of the hill at a place in its own frame, and how far the path is (in shares of the slope)
export function hill(x, z) {
  const t = atan2(-z, x),
    r = hypot(x, z);
  if (r > rad(RIM.foot, t)) return [0, 9];
  if (r > rad(RIM.deck, t) || (r < rad(RIM.wall, t) && r > rad(RIM.loop, t))) {
    const S = r > rad(RIM.deck, t) ? SLOPES[0] : SLOPES[1],
      a = rad(S.lo, t),
      s = clamp((a - r) / (a - rad(S.hi, t)));
    let d = 9;
    for (const [p, q, m] of ledges(S, t)) if (q > p) d = min(d, abs(s - m) / wide(S, t));
    return [raw(S, t, s)[1], d];
  }
  return [r > rad(RIM.wall, t) ? DECK : TOP, 0];
}
// what a plant stands on: the hill, or a terrace built on it
export function footing(x, z) {
  let y = hill(x, z)[0];
  for (const [p, q, l, w, h] of STEPS) if (abs(x - p) < l / 2 && abs(z - q) < w / 2) y = max(y, DECK + h);
  return y;
}
function slope(S, spec, b, ink) {
  const n = spec.cols;
  let prev;
  for (let i = 0; i <= n; i++) {
    const t = spec.t0 - (i / n) * TAU,
      P = [],
      add = (s, h, m) => {
        const [r, y] = raw(spec, t, s);
        P.push([cos(t) * r, h ?? y, -sin(t) * r, m, s]);
      };
    // the seam: the last column belongs to the end of the turn, not to its beginning
    const w = wide(spec, t),
      L = [];
    for (let k = 0; k < ceil(spec.turns) + 1; k++) {
      const s = (i / n + k) / spec.turns;
      L.push([clamp(s - w / 2), clamp(s + w / 2), clamp(s)]);
    }
    add(0, undefined, 0);
    let last = 0;
    for (const [p, q, m] of [...L, [1, 1, 1]]) {
      for (const f of [0.33, 0.67]) add(mix(last, p, f), undefined, 0);
      add(p, undefined, 0);
      if (q > p || m < 1) {
        const y = raw(spec, t, m)[1];
        P.push([P.at(-1)[0], y, P.at(-1)[2], 1, p]);
        add(q, y, 2);
        add(q, undefined, 3);
      }
      last = q;
    }
    if (prev)
      for (let j = 1; j < min(P.length, prev.length); j++) {
        const [a, c, d, e] = [prev[j - 1], P[j - 1], P[j], prev[j]], // prettier-ignore
          kind = d[3];
        if (hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) + hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) < 0.05) continue;
        ink(b, kind, (c[1] + d[1]) / 2, abs(d[1] - c[1]) / (hypot(c[0] - d[0], c[2] - d[2]) + 0.01));
        const u = (i / n) * TAU * 40,
          v = (i / n) * TAU * 20,
          V = (TAU * 20) / n;
        if (spec.smooth && kind !== 2) {
          // the white wall is one curve, not a ring of boards
          const [f, g] = [facing(spec.lo, t + TAU / n), facing(spec.lo, t)],
            up = kind ? 0.05 : 0.27,
            q = [[c, g, v + V], [a, f, v], [e, f, v], [d, g, v + V]].map(([p, m, w]) => b.v(p[0], p[1], p[2], m[0], up, m[1], w, p[1])); // prettier-ignore
          b.t3(q[0], q[1], q[2]).t3(q[0], q[2], q[3]);
        } else b.poly([c, a, e, d], kind === 2 ? [[u + 1.9, 0], [u, 0], [u, spec.w], [u + 1.9, spec.w]] : [[v + V, c[1]], [v, a[1]], [v, e[1]], [v + V, d[1]]]); // prettier-ignore
      }
    prev = P;
  }
}
const ring = (R, n, k = 0) =>
  Array.from({ length: n }, (_, i) => ((r) => [cos((i / n) * TAU) * r, -sin((i / n) * TAU) * r])(rad(R, (i / n) * TAU) + k));
// wall with a top along points [x, y, z] (y its foot); out: side of its thickness
function parapet(b, P, h, w, { close = false, cap = 0.14, sink = 0.6, fine = true } = {}) {
  const n = P.length,
    N = P.map((p, i) => {
      const a = P[close ? (i + n - 1) % n : max(0, i - 1)],
        c = P[close ? (i + 1) % n : min(n - 1, i + 1)],
        l = hypot(c[0] - a[0], c[2] - a[2]) || 1;
      return [(c[2] - a[2]) / l, -(c[0] - a[0]) / l];
    });
  let u = 0;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const j = (i + 1) % n,
      A = P[i],
      B = P[j],
      q = (p, m, k, y) => [p[0] - m[0] * k * w, p[1] + y, p[2] - m[1] * k * w],
      l = hypot(B[0] - A[0], B[2] - A[2]),
      f = (k, y0, y1, fl) => {
        const F = [q(A, N[i], k, y0), q(B, N[j], k, y0), q(B, N[j], k, y1), q(A, N[i], k, y1)],
          U = [[u, y0], [u + l, y0], [u + l, y1], [u, y1]]; // prettier-ignore
        // rounded along its length
        const s = fl ? -1 : 1,
          o = F.map((p, m) =>
            ((g) => b.v(p[0], p[1], p[2], g[0] * s, 0, g[1] * s, U[m][0], U[m][1]))(N[m === 0 || m === 3 ? i : j]),
          );
        fl ? b.t3(o[2], o[1], o[0]).t3(o[3], o[2], o[0]) : b.t3(o[0], o[1], o[2]).t3(o[0], o[2], o[3]);
      };
    f(-0.5, -sink, h, false);
    u += l;
    if (!fine) continue;
    u -= l;
    f(0.5, 0, h, true);
    b.poly([q(A, N[i], -0.5 - cap, h), q(B, N[j], -0.5 - cap, h), q(B, N[j], 0.5 + cap, h), q(A, N[i], 0.5 + cap, h)]); // prettier-ignore
    if (cap) {
      b.poly([q(A, N[i], -0.5 - cap, h - 0.12), q(B, N[j], -0.5 - cap, h - 0.12), q(B, N[j], -0.5 - cap, h), q(A, N[i], -0.5 - cap, h)]); // prettier-ignore
    }
    u += l;
  }
}
// the line of the path from its top to its foot, k: 0 outer edge .. 1 inner edge
function spiral(spec, k, step = 1.2, s0 = 0, s1 = 1) {
  const P = [],
    n = Math.round((spec.turns * TAU * (rad(spec.lo, 0) + rad(spec.hi, 0))) / 2 / step);
  for (let i = 0; i <= n; i++) {
    const s = i / n,
      t = spec.t0 - s * spec.turns * TAU,
      w = wide(spec, t);
    if (s < s0 || s > s1) continue;
    const [r] = raw(spec, t, clamp(s + (k - 0.5) * w)),
      y = raw(spec, t, s)[1];
    P.push([cos(t) * r, y, -sin(t) * r, t]);
  }
  return P.reverse();
}
export function* mount(S, trees) {
  const b = S.far,
    WHITE = 0xece8dd;
  S.at(...C, TURN);
  // ---- the hill ----
  slope(S, SLOPES[0], b, (q, kind, y, steep) => {
    if (kind === 2) q.ink(0xa9917c, T.paving).panel(0.95, 1.35);
    else if (kind === 1 || kind === 3 || steep > 1.4) q.ink(0x8d8172, T.rock).panel(0, 0);
    else q.ink(0x6c5a40, T.soil).panel(0, 0);
    q.flood(kind === 3 ? 0.16 : 0);
  });
  yield;
  slope(S, SLOPES[1], b, (q, kind, y) => {
    if (kind === 2) q.ink(0xb09c88, T.paving).panel(0.6, 0.95);
    else q.ink(0xd6cfbf, T.plaster).panel(0, 0);
    q.flood(kind === 2 ? 0.15 : 0.8, DECK, 18);
  });
  b.flood(0).ink(0xc9bcab, T.paving).panel(0.8, 0.8);
  // decks between the slopes
  const band = (A, B, y, n = 48) => {
    const p = ring(A, n),
      q = ring(B, n, -0.4);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.poly([[p[i][0], y, p[i][1]], [p[j][0], y, p[j][1]], [q[j][0], y, q[j][1]], [q[i][0], y, q[i][1]]], [p[i], p[j], q[j], q[i]]); // prettier-ignore
    }
  };
  band(RIM.deck, RIM.wall, DECK);
  band(RIM.loop, [9, 9, 5], TOP + 0.02);
  b.panel(0, 0);
  const at = (R, y, n, k) => ring(R, n, k).map(([x, z]) => [x, y, z]);
  S.both((q, fine) => {
    const k = fine ? 1 : 0.6;
    q.ink(WHITE, T.plaster).flood(0.45, 12, 5);
    parapet(q, at(RIM.deck, DECK, 56 * k, -0.1), 1.05, 0.34, { close: true, sink: 1.6, fine });
    q.flood(0.7, TOP - 1, 5);
    parapet(q, at(RIM.loop, TOP, 48 * k, -0.1), 1.05, 0.3, { close: true, sink: 2.2, fine });
    // the path's white parapet; it stops where the path meets the decks
    q.flood(0.3, 0, 30);
    parapet(q, spiral(SLOPES[0], 0.03, 3.2 / k, 0.015, 0.97), 0.95, 0.28, { sink: 1.3, fine });
    parapet(q, spiral(SLOPES[1], 0.04, 2.6 / k, 0.04, 0.96), 0.95, 0.26, { sink: 1.2, fine });
    q.flood(0).ink(0xcfc8b8, T.plaster);
    parapet(q, at([55.5, 48, 2.5], 0, 64 * k, 0), 1.5, 0.35, { close: true, sink: 0, fine });
    q.flood(0);
  });
  // hooded windows in the white wall, between one turn of the path and the next; a moulding below the parapet
  const W = SLOPES[1];
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * TAU + 0.1,
      cut = [0, ...ledges(W, t).flatMap(([p, q]) => [p, q]), 1];
    for (let j = 0; j < cut.length; j += 2) {
      const h = (cut[j + 1] - cut[j]) * (TOP - DECK),
        s = j ? cut[j] + 0.03 : cut[1] / 2 - 0.08;
      if (h < 3.4) continue;
      // the stepped terraces stand before the lowest ones on two sides
      const [ex, ez] = [cos(t) * 20, -sin(t) * 20];
      if (!j && ((ex < -15 && abs(ez + 1.5) < 13) || (ez > 15 && abs(ex - 2) < 14))) continue;
      const y = raw(W, t, s)[1],
        [p, q] = [-0.03, 0.03].map((d) => ((r) => [cos(t + d) * r, -sin(t + d) * r])(raw(W, t + d, s)[0]));
      S.push()
        .move((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2)
        .turn(atan2(p[1] - q[1], q[0] - p[0]));
      b.ink(0xe6e0d2, T.plaster)
        .flood(0.55, DECK, 16)
        .box(0, -0.5, -0.65, 1.75, 2.95, 1.7)
        .box(0, 2.45, -0.6, 2.1, 0.2, 2)
        .box(0, 2.65, -0.7, 1.5, 0.35, 1.7, 0.5)
        .box(0, -0.62, -0.5, 2.1, 0.2, 1.7);
      b.ink(0x8a7a62, T.opening, 0xffa040).panel(0.95, 2);
      b.poly([[-0.48, 0, 0.215], [0.48, 0, 0.215], [0.48, 1.45, 0.215], [0, 2, 0.215], [-0.48, 1.45, 0.215]], [[0, 0], [0.95, 0], [0.95, 1.45], [0.475, 2], [0, 1.45]]).panel(0, 0); // prettier-ignore
      S.put('arch', 0, 0, 0.2, 0, [0.95, 2, 0.8], { tint: 0xf2eee2, light: 0.6 });
      S.pop();
    }
  }
  S.near.ink(0xe9e4d8, T.plaster).flood(0.55, DECK, 16);
  parapet(S.near, spiral(W, 0, 2.6, 0.04, 0.96).map(([x, y, z, t]) => [x, y - 1.55, z, t]), 0.3, 0.5, { sink: 0 }); // prettier-ignore
  b.ink(0xe2dccd, T.plaster).flood(0.5, 12, 7);
  for (const [x, z, l, w, h] of STEPS) {
    // prettier-ignore
    b.box(x, DECK - 0.1, z, l, h, w, 1, { lid: false });
    b.ink(0xb39f8c, T.paving).panel(0.8, 0.8).poly([[x - l / 2, DECK + h, z + w / 2], [x + l / 2, DECK + h, z + w / 2], [x + l / 2, DECK + h, z - w / 2], [x - l / 2, DECK + h, z - w / 2]]).panel(0, 0).ink(0xe2dccd, T.plaster); // prettier-ignore
    const long = l > w,
      n = 9;
    for (let i = 0; i <= n; i++) {
      const q = (i / n - 0.5) * (long ? l - 0.4 : w - 0.4);
      S.put('post', long ? x + q : x - l / 2 + 0.25, DECK + h, long ? z + w / 2 - 0.25 : z + q, 0, [0.9, 0.75, 0.9], {
        tint: 0xe9e4d6,
        light: 0.6,
      });
    }
    // arched niches in the face of the upper step
    if (h > 4)
      for (let i = 0; i < 5; i++) {
        const q = ((i - 2) / 5) * (long ? l : w);
        S.push().move(long ? x + q : x - l / 2, DECK + 2.15, long ? z + w / 2 : z + q);
        S.turn(long ? 0 : -PI / 2);
        b.ink(0x8a7a62, T.opening, 0xffa040).panel(0.95, 1.8);
        b.poly([[-0.48, 0, 0.03], [0.48, 0, 0.03], [0.48, 1.25, 0.03], [0, 1.8, 0.03], [-0.48, 1.25, 0.03]], [[0, 0], [0.95, 0], [0.95, 1.25], [0.475, 1.8], [0, 1.25]]).panel(0, 0); // prettier-ignore
        S.put('arch', 0, 0, 0.02, 0, [0.95, 1.8, 0.6], { tint: 0xf2eee2, light: 0.6 });
        S.pop();
        b.ink(0xe2dccd, T.plaster);
      }
    S.near.ink(0xe9e4d6, T.plaster).flood(0.5, 12, 7);
    long
      ? S.near.box(x, DECK + 0.45 + h, z + w / 2 - 0.25, l, 0.13, 0.18)
      : S.near.box(x - l / 2 + 0.25, DECK + 0.45 + h, z, 0.18, 0.13, w);
  }
  // a small white hall leaning against the south side
  b.box(3.4, DECK - 5, 25.6, 8, 4.2, 4)
    .ink(0xcfc6b6, T.paving)
    .box(3.4, DECK - 0.8, 25.6, 8.5, 0.25, 4.5);
  b.flood(0);
  S.near.flood(0);
  yield;
  // ---- the walled top ----
  const SQ = redent(2, 0.1),
    F = 35.8; // floor of the terrace round the chedi
  S.push().move(-1.1, 0, -2.45); // not quite in the middle of the hill
  b.ink(WHITE, T.plaster).flood(1, TOP - 1, 12);
  b.loft([[12.3, TOP], [12.3, TOP + 0.6], [11.6, TOP + 0.7], [11.25, TOP + 0.9], [11.25, F - 1.7], [11.9, F - 0.7], [11.9, F - 0.3], [11.6, F - 0.25], [11.6, F + 1.2], [11.3, F + 1.2], [11.3, F]], SQ); // prettier-ignore
  S.near.ink(WHITE, T.plaster).flood(1, TOP - 1, 12).loft([[11.3, F - 1.7], [11.55, F - 1.6], [11.55, F - 1.1], [11.8, F - 0.85], [11.98, F - 0.65], [11.98, F - 0.3], [11.6, F - 0.2], [11.6, F + 0.9], [11.78, F + 0.96], [11.78, F + 1.24], [11.28, F + 1.24]], SQ).flood(0); // prettier-ignore
  b.ink(0x9a8878, T.paving).panel(0.42, 0.42).flood(0.5, F, 4);
  // the floor follows the steps of the corners
  for (const [x, z0, z1] of [[11.4, -9.1, 9.1], [10.25, 9.1, 10.25], [9.1, 10.25, 11.4], [10.25, -10.25, -9.1], [9.1, -11.4, -10.25]])
    b.poly([[-x, F, z1], [x, F, z1], [x, F, z0], [-x, F, z0]]); // prettier-ignore
  b.panel(0, 0);
  b.flood(0);
  for (let k = 0; k < 4; k++) {
    S.push().turn((k * PI) / 2);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 3.55,
        w = 1.75,
        h = 4.1,
        y = TOP + 1.5;
      b.ink(0x9c8a70, T.opening, 0xffb060).panel(w, h);
      b.poly([[x - w / 2, y, 11.27], [x + w / 2, y, 11.27], [x + w / 2, y + 3.2, 11.27], [x + w * 0.32, y + 3.85, 11.27], [x, y + h, 11.27], [x - w * 0.32, y + 3.85, 11.27], [x - w / 2, y + 3.2, 11.27]], [[0, 0], [w, 0], [w, 3.2], [w * 0.82, 3.85], [w / 2, h], [w * 0.18, 3.85], [0, 3.2]]); // prettier-ignore
      b.panel(0, 0).ink(0x5a2b18, T.wood).flood(0.8, TOP, 9);
      for (const s of [1, -1]) b.box(x + s * (w / 2 + 0.42), y + 0.05, 11.3, 0.84, 3.1, 0.09);
      S.near.ink(WHITE, T.plaster).flood(1, TOP - 1, 12);
      S.near.box(x, y - 0.3, 11.35, w + 0.5, 0.28, 0.5).box(x, y - 0.55, 11.3, w + 0.2, 0.25, 0.3);
      S.put('arch', x, y, 11.22, 0, [w, h, 1.4], { tint: WHITE });
      // pilasters
      if (i < 4)
        b.ink(WHITE, T.plaster)
          .flood(1, TOP - 1, 12)
          .box(x + 1.775, TOP + 0.8, 11.3, 0.5, F - TOP - 2.3, 0.3, 1, { lid: false });
      S.near.box(x + (i < 4 ? 1.775 : 0), F - 2.3, 11.36, i < 4 ? 0.72 : 0.01, 0.4, 0.36);
    }
    // corner chedis on the terrace, lamps, flags
    S.push().move(9.15, F, 9.15); // (inside the stepped corner of the parapet)
    S.lod.push(), S.lod.ink(0xf2efe6, T.plaster).flood(1.2, F, 8).loft([[1.1, 0], [1.1, 0.9], [0.8, 1], [0.62, 2.2], [0.25, 2.5], [0.16, 3.4], [0.004, 4.4]], square).flood(0), S.lod.pop(); // prettier-ignore
    S.put('minichedi', 0, 0, 0, 0, 0.95, { tint: 0xf4f1e8, light: 1.2 });
    S.pop();
    for (const x of [-5.2, 5.2]) S.put('spot', x, F + 0.02, 7.2, PI, 1.4);
    for (const x of [-7.4, -3.7, 3.7, 7.4]) S.put('bellpost', x, F, 9.6, 0, 1);
    S.pop();
  }
  S.folk(0, F, 8.7, 14, 2, 9).folk(0, F, -8.7, 14, 2, 6).folk(8.7, F, 0, 2, 14, 7).folk(-8.7, F, 0, 2, 14, 6);
  // the golden chedi
  S.push().move(0, F, 0);
  b.ink(0xe8e2d2, T.stone).flood(1, 0, 60).loft([[7.4, 0], [7.4, 0.5], [6.9, 0.5]], redent(3, 0.09)); // prettier-ignore
  S.both((q, fine) => {
    q.push().move(0, 0.5, 0);
    chedi(q, 6.3, 19.8, {
      seg: fine ? 40 : 14,
      rings: fine ? 18 : 4,
      light: 1.9,
      y0: 35,
      foot: 0.17,
      fine,
      rd: redent(fine ? 3 : 1, fine ? 0.09 : 0.18),
    });
    q.pop();
  });
  for (let k = 0; k < 4; k++) {
    // niches with an image on the four sides
    S.push().turn((k * PI) / 2);
    b.ink(GOLD, T.mosaic).flood(1.7, 36, 12).box(0, 0.5, 5.8, 2.3, 2.7, 1.9).ink(0x2a1a0a, T.opening, 0xffb050).panel(1.1, 1.9).poly([[-0.55, 1.0, 6.77], [0.55, 1.0, 6.77], [0.55, 2.3, 6.77], [0, 3, 6.77], [-0.55, 2.3, 6.77]], [[0, 0], [1.1, 0], [1.1, 1.3], [0.55, 1.9], [0, 1.3]]).panel(0, 0); // prettier-ignore
    b.ink(GOLD, T.gilt).poly([[-1.35, 3.1, 6.65], [1.35, 3.1, 6.65], [0, 5.1, 6.1]]).poly([[1.35, 3.1, 6.65], [1.35, 3.1, 5.1], [0, 5.1, 5.1], [0, 5.1, 6.1]]).poly([[-1.35, 3.1, 5.1], [-1.35, 3.1, 6.65], [0, 5.1, 6.1], [0, 5.1, 5.1]]); // prettier-ignore
    b.flood(0);
    S.put('chofa', 0, 4.9, 6.1, -PI / 2, 0.8);
    S.pop();
  }
  S.pop();
  S.pop();
  yield;
  // ---- bells along the path, lamps, rocks, the small chedis of the graveyard ----
  const path = spiral(SLOPES[0], 0.93, 1);
  for (let i = 6; i < path.length - 6; i++) {
    const [x, y, z, t] = path[i],
      out = -PI / 2 + t; // from the hill towards the path
    if (i % 24 < 7 && i < path.length - 40) S.put('bell', x, y, z, out + PI, 0.95);
    else if (i % 24 === 14) S.put('lamp', x, y, z, out, 0.8);
    else if (i % 3 === 0)
      S.put('rock', x * 0.982, y, z * 0.982, i * 2.4, [1 + (i % 4) * 0.12, 0.9 + ((i * 7) % 10) / 8, 0.8], {
        tint: [0x9a8f80, 0x857c70, 0xa79a86][i % 3],
      });
  }
  const up = spiral(SLOPES[1], 0.9, 1);
  up.forEach(([x, y, z, t], i) => i % 7 === 3 && S.put(i % 2 ? 'bell' : 'lamp', x, y, z, PI / 2 + t, 0.8));
  let seed = 7;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const taken = [];
  for (let i = 0; i < 150; i++) {
    const t = -0.35 - rnd() * 1.5,
      s = 0.08 + rnd() * 0.8,
      [r] = raw(SLOPES[0], t, s),
      x = cos(t) * r,
      z = -sin(t) * r,
      [y, d] = hill(x, z);
    if (d < 1.2 || taken.some(([p, q]) => hypot(p - x, q - z) < 2.5)) continue;
    taken.push([x, z]);
    if (i % 3)
      S.put('minichedi', x, y - 0.2, z, rnd() * 6, 0.75 + rnd() * 0.6, {
        tint: [0xe9e4d6, 0xdcd3bf, 0xefe9da, 0xcbb98f][i % 4],
        light: 0.5,
      });
    else
      S.put('rock', x, y - 0.3, z, rnd() * 6, [1.5 + rnd() * 1.4, 1.5 + rnd() * 2.2, 1.5 + rnd() * 1.4], {
        tint: [0x8f8474, 0x7d766a, 0x9c907c][(i % 9) / 3],
      });
  }
  // ---- trees: broad crowns low down, slender ones and shrubs towards the rocks ----
  const m = b.m,
    kinds = ['rain2', 'fig', 'mango', 'tamarind', 'fig', 'rain', 'frangipani', 'flame', 'bamboo', 'mango', 'coconut'],
    H = [11, 11, 8.5, 9, 9, 12, 5, 8, 8, 7, 11],
    placed = [];
  for (let i = 0; i < 2600 && placed.length < 330; i++) {
    const t = rnd() * TAU,
      s = pow(rnd(), 0.85) * 1.02 - 0.02,
      S0 = SLOPES[0],
      r = mix(rad(S0.lo, t), rad(S0.hi, t), s),
      x = cos(t) * r,
      z = -sin(t) * r,
      [y, d] = hill(x, z),
      south = t > TAU - 1.9 && t < TAU - 0.35,
      k = floor(rnd() * kinds.length),
      h = H[k] * (0.72 + rnd() * 0.5) * mix(1, 0.62, s) * (south ? 0.7 : 1);
    if (d < 0.75 || (south && rnd() < 0.55)) continue;
    if (placed.some((p) => hypot(p[0] - x, p[1] - z) < 1.9 + (h + p[2]) * 0.085)) continue;
    placed.push([x, z, h]);
    trees.push([m[0] * x + m[2] * z + m[3], m[8] * x + m[10] * z + m[11], h, kinds[k]]);
  }
  for (let i = 0; i < 150; i++) {
    // shrubs and creepers on the rocks and in beds along the deck
    const t = rnd() * TAU,
      s = 0.05 + rnd() * 0.9,
      r = mix(rad(SLOPES[1].lo, t), rad(SLOPES[1].hi, t), s) + (i % 3 ? 0 : 3),
      x = cos(t) * r,
      z = -sin(t) * r;
    if (hill(x, z)[1] < 0.8 && i % 3) continue;
    trees.push([m[0] * x + m[2] * z + m[3], m[8] * x + m[10] * z + m[11], 1.6 + rnd() * 2.6, i % 5 ? 'shrub' : 'frangipani']);
  }
  yield* saket(S);
}
// Wat Saket: the vihara east of the hill, the ordination hall in its cloister beyond, long halls to the west
function* saket(S) {
  const roof = (o) => ({ field: ORANGE_, rim: DKGREEN, layers: R3, ...o });
  S.at(-2486.5, 1008.3, TURN + PI / 2);
  hall(S, { L: 28, W: 17, y: 1.6, h: 8.4, cella: [20, 11], bays: [7, 4], win: 5, roof: roof({ hr: 11.5, segs: [[9.5, 0], [12.6, 1.1], [15, 2.1]], over: 2 }) }); // prettier-ignore
  yield;
  S.at(-2422.8, 1018, 0.145);
  hall(S, { L: 34, W: 16, y: 1.8, h: 7.6, cella: [26, 10.5], bays: [10, 4], win: 7, base: [[42, 25, 0.9], [37, 19, 1.8]], roof: roof({ field: 0x8c4a34, hr: 10.5, segs: [[12, 0], [15.6, 1.1], [18.4, 2.1]], over: 1.5 }) }); // prettier-ignore
  cloister(S, 81, 57.5, 6.4, { field: 0x4a4540, rim: 0xb9a690 });
  yield;
  S.at(-2528.6, 1021.5, TURN + PI / 2);
  hall(S, { L: 38, W: 20, y: 1.2, h: 6.5, cella: [32, 15], bays: [9, 5], win: 8, wall: 0xe6cfc0, roof: { field: 0xb98a80, rim: 0x9a5a50, layers: R2, hr: 6.5, segs: [[15, 0], [20.5, 0.8]] } }); // prettier-ignore
  S.at(-2678, 1004, TURN + PI / 2);
  hall(S, { L: 30, W: 11, y: 0.9, h: 5.2, cella: [25, 7.5], bays: [8, 3], win: 6, roof: roof({ hr: 5.6, segs: [[11, 0], [16, 0.7]], over: 1.2 }) }); // prettier-ignore
  S.at(-2617.5, 1066.8, TURN);
  hall(S, { L: 26, W: 10, y: 0.9, h: 4.8, cella: [21, 7], bays: [7, 3], win: 6, roof: roof({ hr: 5.2, segs: [[10, 0], [14, 0.7]], over: 1.1 }) }); // prettier-ignore
  yield;
}
const ORANGE_ = TERRA;
// covered walk round a court, l x w over the outer walls, d deep, open to the inside; gates in the middle of the sides
export function cloister(
  S,
  l,
  w,
  d,
  {
    field = TERRA,
    rim = DKGREEN,
    h = 4.2,
    hr = 3.6,
    layers = R2,
    gates = true,
    y = 0.7,
    wall = LIME,
    gable = 1.5,
    light = 0.5,
    buddhas = 0,
    corners = false,
  } = {},
) {
  if (corners)
    for (const x of [1, -1])
      for (const z of [1, -1]) {
        // crossed gables over the corners
        S.push().move(x * (l / 2 - d / 2), 0, z * (w / 2 - d / 2));
        for (const a of [0, PI / 2]) {
          S.push().turn(a);
          gableRoof(S, { W: d * 1.05, y: y + h + 1, hr: hr * 1.15, segs: [[d / 2 + 0.7, 0], [d / 2 + 2.2, 0.7]], layers, field, rim, light }); // prettier-ignore
          S.pop();
        }
        S.pop();
      }
  for (const [len, off, a] of [
    [l, w / 2, 0],
    [l, w / 2, PI],
    [w, l / 2, PI / 2],
    [w, l / 2, -PI / 2],
  ]) {
    // prettier-ignore
    S.push().turn(a).move(0, 0, off - d / 2);
    const b = S.far;
    b.ink(wall, T.plaster).flood(light, 0, 6).box(0, 0, 0, len, y, d, 1, { lid: false });
    b.box(0, y, d / 2 - 0.25, len, h, 0.5, 1, { lid: false });
    b.ink(0x8c7866, T.paving).panel(0.6, 0.6).flood(0).poly([[-len / 2, y, d / 2], [len / 2, y, d / 2], [len / 2, y, -d / 2], [-len / 2, y, -d / 2]]).panel(0, 0); // prettier-ignore
    const n = Math.round(len / 4.2),
      P = [];
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + 0.6 + (i / n) * (len - 1.2);
      if (abs(x) < len / 2 - d + 1) P.push([x, -d / 2 + 0.5]);
    }
    pillars(S, P, y, h, 0.5, { c: wall, light, afar: false });
    if (buddhas) {
      const m = Math.round((len - 2 * d) / buddhas);
      for (let i = 0; i < m; i++) S.put('buddha', ((i + 0.5) / m - 0.5) * (len - 2 * d + 1), y + 0.75, d / 2 - 1.25, PI, 1.12);
      S.near.ink(0xb9a48c, T.carve, 0).panel(SHEET.lotus, 1).flood(0.4, 0, 6).poly([[len / 2 - d, y, d / 2 - 2.05], [-len / 2 + d, y, d / 2 - 2.05], [-len / 2 + d, y + 0.75, d / 2 - 2.05], [len / 2 - d, y + 0.75, d / 2 - 2.05]], [[0, 0], [(len - 2 * d) / 1.4, 0], [(len - 2 * d) / 1.4, 1], [0, 1]]).panel(0, 0); // prettier-ignore
      S.near.ink(wall, T.plaster).poly([[len / 2 - d, y + 0.75, d / 2 - 2.05], [-len / 2 + d, y + 0.75, d / 2 - 2.05], [-len / 2 + d, y + 0.75, d / 2], [len / 2 - d, y + 0.75, d / 2]]).flood(0); // prettier-ignore
    }
    gableRoof(S, { W: d + 1.8, y: y + h + 0.1, hr, segs: [[len / 2 - 2.2, 0], [len / 2 + 0.9, 0.7]], layers, field, rim, teeth: false, light: light * 0.7 }); // prettier-ignore
    if (gates) {
      S.push().turn(PI / 2);
      b.ink(wall, T.plaster).flood(light * 1.3, 0, 7);
      for (const s of [1, -1]) b.box(0, 0, s * (d * 0.45), d + 1.6, y + h + 1, 0.8, 1, { lid: false });
      gableRoof(S, { W: d * 1.05, y: y + h + 1, hr: hr * 1.25, segs: [[d / 2 + 0.6, 0], [d / 2 + 2.4, gable * 0.6]], layers, field, rim, light }); // prettier-ignore
      S.pop();
      b.ink(0x4a1510, T.carve, 0).panel(SHEET.lacquer, 2).flood(light, 0, 7);
      b.poly([[-1.5, y, d / 2 + 0.72], [1.5, y, d / 2 + 0.72], [1.5, y + 3.6, d / 2 + 0.72], [-1.5, y + 3.6, d / 2 + 0.72]], [[0, 0], [1, 0], [1, 1.3], [0, 1.3]]).panel(0, 0); // prettier-ignore
      S.put('doorframe', 0, y, d / 2 + 0.72, 0, [2.6, 3.4, 1.4], { light });
      stairs(S, 0, d / 2 + 0.7 + y * 2, PI / 2, 0, y, 3, y * 2 - 0.2, { c: wall, cheek: 0.3 });
      b.flood(0);
    }
    S.pop();
  }
}
