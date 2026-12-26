// Rama IX Bridge and its younger twin side by side: the old one hangs from single yellow stays in the middle of the road, the new one from two
// planes and four tall columns with gilded tips. And the Kanchanaphisek Bridge far down river, on two great arrowheads.
import {
  S,
  mix,
  clamp,
  lines,
  spot,
  slab,
  skin,
  along,
  carriageway,
  pair,
  girder,
  bed,
  kerbs,
  lights,
  stays,
  leg,
  ladder,
  crown,
  shift,
  viaduct,
} from './stayed.js';
import { footing, railing } from './span.js';
const YELLOW = 0xe3a817,
  WHITE = 0xddd8cc,
  GOLDLIT = [2.1, 1.45, 0.4],
  WARM = [1, 0.74, 0.4];
// a deck with two roads on one girder, its kerbs, railings and lamps
function deck(b, M, roads, s0, s1, W, o) {
  const f = b.fine;
  girder(b, M, s0, s1, W, o.deep, {
    colour: o.colour,
    web: o.web ?? 0.78,
    sink: 0.35,
    at: f ? undefined : [s0, ...o.ps, s1],
    step: 14,
  });
  if (f && o.beams) {
    b.ink(0x9d978a, S.concrete).shade(0.55);
    along(b, M, s0 + 4, s1 - 4, o.beams, (s) =>
      b.beam([0, -o.deep - 0.1, -W(s) * 0.62], [0, -o.deep - 0.1, W(s) * 0.62], 0.45, 0.45),
    );
    b.shade(1);
  }
  for (const l of [M.A, M.B]) {
    const a = l.near(M.at(s0).x, M.at(s0).y).s,
      c = l.near(M.at(s1).x, M.at(s1).y).s;
    bed(b, l, Math.min(a, c), Math.max(a, c), o.colour);
    kerbs(b, l, roads, Math.min(a, c), Math.max(a, c), { rail: o.rail });
  }
  if (f)
    for (const z of [-1, 1])
      railing(
        b,
        shift(M, (s) => z * (W(s) - 0.3)),
        s0,
        s1,
        0,
        0,
        1.2,
        o.rail,
        { step: 14 },
      );
}
export function* rama9(b) {
  const L = lines('rama9');
  for (const l of L) carriageway(b, l);
  // the roads from left to right, looking north-east: two for the old bridge, two for its twin
  const mid = [-1373, -6901],
    dir = [0.6022, 0.7983],
    u = (l) => {
      const q = l.at(l.near(...mid).s);
      return (q.x - mid[0]) * dir[1] - (q.y - mid[1]) * dir[0];
    };
  const all = L.map((l) => [u(l), l]).sort((p, q) => p[0] - q[0]);
  // roads that end in mid-river are halves of one carriageway: join them
  const groups = [];
  for (const [x, l] of all) {
    const g = groups.find((k) => Math.abs(k.x - x) < 5);
    g ? g.l.push(l) : groups.push({ x, l: [l] });
  }
  const whole = groups.map(({ l }) => (l.length === 1 ? l[0] : join(l)));
  yield* oldOne(b, make(whole.slice(0, 2)), whole);
  yield;
  yield* twin(b, make(whole.slice(2, 4)), whole);
}
const make = ([A, B]) => pair([A, B], -1373, -6901);
function join(l) {
  const [a, c] = l,
    e = (p, i) => p.P[i < 0 ? p.P.length - 1 : 0],
    d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let P = [...a.P],
    R = [...c.P];
  if (d(e(a, 0), e(c, 0)) < 3 || d(e(a, 0), e(c, -1)) < 3) P.reverse();
  if (d(P[P.length - 1], R[R.length - 1]) < 3) R.reverse();
  return Object.assign(new a.constructor([...P, ...R.slice(1)]), { w: a.w, c: a.c, f: a.f });
}
const N = 17;
function* oldOne(b, M, roads) {
  const f = b.fine,
    m = M.near(-1385, -6893).s,
    ps = [m - 225, m + 225],
    W = (s) => Math.max(M.half(s) + 7.2, 15),
    s0 = Math.max(0.5, ps[0] - 166),
    s1 = Math.min(M.len - 0.5, ps[1] + 166);
  for (const s of ps) {
    const p = M.at(s);
    b.at(p.x, p.y, p.ang, p.h);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        b.flood(x * 13, 1.5, z * 3, 2.1, 34, [1, 0.74, 0.3]).flood(x * 9, 70, z * 3, 1.5, 22, [1, 0.74, 0.3]);
    b.at(p.x, p.y, p.ang, 0).flood(16, 1, 0, 1, 26, WARM).flood(-16, 1, 0, 1, 26, WARM);
  }
  deck(b, M, roads, s0, s1, W, { deep: 3.9, colour: 0xcfc7b0, rail: 0xd2a53a, ps, beams: 9, web: 0.6 });
  yield;
  for (const [i, s] of ps.entries()) {
    spot(b, M, s, (p) => {
      // one slim steel mast between the roads, 87 m above them, on a wide wall pier
      const l = (y) => mix(5.4, 3, Math.pow(y / 87, 0.9)),
        w = (y) => mix(Math.min(3.4, 2 * (M.half(s) - 5.9)), 2.3, y / 87);
      b.ink(0xe9dfc2, S.steel);
      leg(
        b,
        f ? ladder(-4, 87, 4.6) : [-4, 87],
        () => 0,
        (y) => l(Math.max(y, 0)),
        (y) => w(Math.max(y, 0)),
        { line: 0xd8caa2 },
      );
      b.ink(YELLOW, S.steel);
      skin(
        b,
        [
          [86.6, 0.9],
          [87.2, 1.12],
          [88.4, 1.12],
          [89, 0.8],
        ].map(([y, k]) => ({ y, P: slab(3.2 * k, 2.5 * k, 0.3, f ? 3 : 1) })),
        { top: true, soft: 40 },
      );
      b.ink(0xffffff, S.beacon).loft(
        [
          [0.3, 89],
          [0.35, 89.4],
          [0, 89.9],
        ],
        6,
      );
      if (f) {
        // ladder of anchor boxes up both faces
        b.ink(0xd8c078, S.steel);
        for (let k = 0; k < N; k++)
          for (const x of [-1, 1]) b.box(x * (l(38 + k * 2.8) / 2 + 0.1), 37.6 + k * 2.8, 0, 0.5, 1.1, 1.5, 1, '');
      }
      b.ink(0xc4bdac, S.concrete);
      skin(
        b,
        [
          [-p.h, 7, 22],
          [-p.h + 6, 6, 20],
          [-10, 5, 20],
          [-5, 5.2, 23],
          [-3.8, 5.4, 24],
        ].map(([y, c, e]) => ({ y, P: slab(c, e, 1.2, f ? 4 : 1) })),
        { soft: 50, top: true },
      );
      b.push().move(0, -p.h, 0);
      footing(b, 14, 32, -3.5, 2, { round: 0.4 });
      b.pop();
    });
    stays(b, M, s, i ? -1 : 1, {
      n: N,
      main: 217,
      side: 160,
      first: 24,
      planes: [-0.35, 0.35],
      y: [38, 84.5].map((y) => y + M.at(s).h),
      xTop: 1.6,
      colour: YELLOW,
      light: GOLDLIT,
      r: 0.12,
      edge: 0.9,
      top: 0.6,
    });
    yield;
  }
  ends(b, M, [s0 + 1, s1 - 1], W);
  lights(b, M, s0 + 6, ps[0] - 12, 34, (s) => W(s) - 0.9, 'single', 0xb9b096);
  lights(b, M, ps[0] + 12, ps[1] - 12, 34, (s) => W(s) - 0.9, 'single', 0xb9b096);
}
function* twin(b, M, roads) {
  const f = b.fine,
    m = M.near(-1345, -6925).s,
    ps = [m - 225, m + 225],
    W = (s) => Math.max(M.half(s) + 8.6, 17),
    s0 = Math.max(0.5, ps[0] - 160),
    s1 = Math.min(M.len - 0.5, ps[1] + 160);
  for (const s of ps) {
    const p = M.at(s),
      w = W(s) + 2;
    b.at(p.x, p.y, p.ang, p.h);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        b.flood(x * 11, 1.5, z * (w - 4), 1.8, 26, WARM)
          .flood(x * 9, 60, z * (w + 7), 1.3, 24, WARM)
          .flood(x * 6, 84, z * (w + 5), 1.6, 10, WARM);
    b.at(p.x, p.y, p.ang, 0).flood(18, 1, w, 1.1, 24, WARM).flood(-18, 1, -w, 1.1, 24, WARM);
  }
  deck(b, M, roads, s0, s1, W, { deep: 3, colour: 0xd8d4c8, rail: 0xc7cbca, ps, beams: 7 });
  yield;
  for (const [i, s] of ps.entries()) {
    const w = W(s) + 2.1;
    spot(b, M, s, (p) => {
      b.ink(0xc4bfb2, S.concrete).push().move(0, -p.h, 0);
      footing(b, 17, w * 2 + 15, -3.5, 2.4, { round: 0.3 });
      b.pop();
      for (const z of [-1, 1]) {
        b.ink(WHITE, S.concrete);
        leg(
          b,
          f ? ladder(-p.h + 2, 82, 6) : [-p.h + 2, -3, 82],
          () => z * w,
          (y) => mix(6.4, 4.4, clamp((y + p.h) / (82 + p.h), 0, 1)),
          (y) => mix(4.4, 3, clamp((y + p.h) / (82 + p.h), 0, 1)),
        );
        b.push().move(0, 0, z * w);
        crown(b, 82, 2.5, 13);
        b.pop();
      }
      b.ink(WHITE, S.concrete);
      b.box(0, -8, 0, 4.6, 4.4, w * 2 - 3, 1, '');
      // low crossbeam over the road with a pointed soffit
      const n = f ? 14 : 2,
        A = Array.from({ length: n + 1 }, (_, k) => [
          mix(w - 1.6, -w + 1.6, k / n),
          27 + 6 * Math.pow(Math.sin((k / n) * Math.PI), 0.6),
        ]);
      b.push()
        .turn(Math.PI / 2)
        .plate(
          [[-w + 1.6, 36.4], [-w + 1.6, 27], ...[...A].reverse().slice(1, -1), [w - 1.6, 27], [w - 1.6, 36.4]].reverse(),
          [],
          1.7,
          -1.7,
          { rim: true, back: true },
        )
        .pop();
    });
    stays(b, M, s, i ? -1 : 1, {
      n: N,
      main: 217,
      side: 154,
      first: 22,
      planes: [-W(s) + 0.8, W(s) - 0.8],
      y: [34, 79].map((y) => y + M.at(s).h),
      zTop: () => W(s) + 1.6,
      xTop: 1.7,
      colour: 0xe9e2cf,
      light: [1.5, 1.25, 0.8],
      r: 0.1,
    });
    yield;
  }
  ends(b, M, [s0 + 1, s1 - 1], W);
  lights(b, M, s0 + 6, s1 - 6, 34, 0, 'double', 0xb9bdbb, 1.1);
}
function ends(b, M, S_, W) {
  for (const s of S_)
    spot(b, M, s, (p) => {
      b.ink(0xc4bdac, S.concrete);
      for (const z of [-1, 1]) {
        const P = (y, k) => ({ y, P: slab(2.8, mix(3.2, 6, k), 0.6, b.fine ? 3 : 1, 0, z * W(s) * 0.45) });
        skin(b, [P(-p.h, 0), P(-7, 0), P(-5.4, 0.35), P(-3.6, 1)], { soft: 50 });
      }
    });
}
// ---- Kanchanaphisek: a span of five hundred metres, pylons of 187 m ----
export function* kanchana(b) {
  const L = lines('kanchana'),
    f = b.fine;
  for (const l of L) carriageway(b, l);
  const M = pair(L, 921, -12290),
    m = M.near(921, -12290).s,
    ps = [m - 250, m + 250],
    W = (s) => M.half(s) + 9.2,
    s0 = Math.max(0.5, ps[0] - 190),
    s1 = Math.min(M.len - 0.5, ps[1] + 190),
    H = 187;
  for (const s of ps) {
    const p = M.at(s);
    b.at(p.x, p.y, p.ang, 0);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        b.flood(x * 15, 1, z * 34, 1.5, 28, [0.86, 0.92, 1])
          .flood(x * 12, 60, z * 20, 1.1, 34, [1, 0.85, 0.62])
          .flood(x * 10, 118, z * 9, 1.3, 26, [1, 0.8, 0.5])
          .flood(x * 7, 166, z * 7, 2, 13, [1, 0.74, 0.36]);
  }
  deck(b, M, L, s0, s1, W, { deep: 3.1, colour: 0xd3d0c6, rail: 0xc7cbca, ps, beams: 9 });
  yield;
  for (const [i, s] of ps.entries()) {
    spot(b, M, s, (p) => {
      b.push().move(0, -p.h, 0);
      const ym = 122,
        w = W(s),
        z = (y) => mix(w + 7.5, 2.4, Math.pow(clamp(y / ym, 0, 1), 0.98)),
        l = (y) => mix(8, 5, clamp(y / ym, 0, 1)),
        wd = (y) => mix(5.2, 3.5, clamp(y / ym, 0, 1));
      b.ink(0xb9b5aa, S.concrete);
      for (const k of [-1, 1]) {
        b.push().move(0, 0, k * z(0));
        footing(b, 19, 19, -3.5, 2.6, { round: 0.3 });
        b.pop().ink(WHITE, S.concrete);
        leg(b, f ? ladder(2, ym, 7) : [2, ym], (y) => k * z(y), l, wd);
      }
      b.ink(WHITE, S.concrete);
      b.box(0, p.h - 8.6, 0, 6, 4.6, z(p.h) * 2 - 3, 1, '').box(0, 104, 0, 4.6, 4, z(104) * 2, 1, '');
      skin(
        b,
        [
          [ym - 7, 4.8, 6.6],
          [ym, 5.2, 8.6],
          [148, 5, 8],
          [172, 4.7, 7],
        ].map(([y, a, c]) => ({ y, P: slab(a, c, 0.7, f ? 3 : 1) })),
        { soft: 50, top: true },
      );
      if (f) {
        b.ink(0xe0a93e, S.gold);
        for (const [y, a, c, h] of [
          [ym - 0.5, 5.4, 8.8, 0.8],
          [147.6, 5.2, 8.2, 0.6],
          [170.6, 5, 7.3, 0.8],
        ])
          skin(
            b,
            [y, y + h].map((q) => ({ y: q, P: slab(a, c, 0.7, 3) })),
            { soft: 50, top: true, bottom: true },
          );
        b.ink(0x8d8371, S.concrete).shade(0.55);
        for (const x of [-1, 1])
          for (const c of [-1, 1])
            skin(
              b,
              [ym + 4, 169].map((y) => ({ y, P: slab(0.2, 1, 0.05, 1, x * 2.5, c * 2) })),
              { top: true, bottom: true },
            );
        b.shade(1);
      }
      b.push().size(0.9, 1, 1.15);
      crown(b, 172, 3, H - 172);
      b.pop().pop();
    });
    stays(b, M, s, i ? -1 : 1, {
      n: 19,
      main: 242,
      side: 184,
      first: 18,
      planes: [-W(s) + 0.9, W(s) - 0.9],
      y: [128, 168],
      zTop: () => 2,
      xTop: 1.8,
      colour: 0xe6dfcd,
      light: [1.35, 1.2, 0.9],
      r: 0.11,
    });
    yield;
  }
  ends(b, M, [s0 + 1, s1 - 1], W);
  lights(b, M, s0 + 6, s1 - 6, 36, 0, 'double', 0xb9bdbb, 1.1);
  // approaches beyond the stays
  for (const l of L)
    viaduct(
      b,
      l,
      L,
      (s) => {
        const p = l.at(s),
          q = M.near(p.x, p.y);
        return !(q.s > s0 && q.s < s1 && q.d < 14);
      },
      { deep: 2.3, every: 38 },
    );
}
