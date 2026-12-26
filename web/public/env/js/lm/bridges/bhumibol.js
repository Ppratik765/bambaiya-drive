// Bhumibol Bridges: two cable-stayed crossings of one river bend, each on two diamond pylons with gilded spires, and between them the
// interchange whose ramps climb to fifty metres.
import {
  S,
  mix,
  clamp,
  lines,
  along,
  spot,
  slab,
  skin,
  carriageway,
  pair,
  girder,
  bed,
  kerbs,
  viaduct,
  lights,
  stays,
  leg,
  ladder,
  crown,
  shift,
} from './stayed.js';
import { footing, railing } from './span.js';
const PALE = 0xd9d3c4,
  CABLE = 0xdba528,
  LIT = [1.9, 1.35, 0.5];
const BRIDGES = [
  { mid: [890, -8343], span: 326, side: 128, H: 164, n: 15 },
  { mid: [998, -9283], span: 398, side: 152, H: 173, n: 17 },
];
const wide = (M) => (s) => M.half(s) + 8.2; // to the outer edge of the deck, where the stays hold it
export function* bhumibol(b) {
  const L = lines('bhumibol');
  for (const l of L) carriageway(b, l);
  const deck = [];
  for (const B of BRIDGES) {
    const M = pair(L, ...B.mid),
      m = M.near(...B.mid).s,
      ps = [m - B.span / 2, m + B.span / 2],
      s0 = Math.max(0.5, ps[0] - B.side - 6),
      s1 = Math.min(M.len - 0.5, ps[1] + B.side + 6);
    deck.push({ ...B, M, ps, s0, s1 });
  }
  const carried = (x, y) =>
    deck.some(({ M, s0, s1 }) => {
      const q = M.near(x, y);
      return q.s > s0 && q.s < s1 && q.d < 11;
    });
  for (const D of deck) {
    yield* crossing(b, D, L);
    yield;
  }
  // everything that is not on the two big decks: approaches and ramps
  let i = 0;
  for (const l of L) {
    viaduct(
      b,
      l,
      L,
      (s) => {
        const p = l.at(s);
        return !carried(p.x, p.y);
      },
      { deep: 2.1, every: 38, head: l.w * 0.62 },
    );
    if (l.w > 6)
      for (const z of [i % 2 ? 1 : -1]) lights(b, shift(l, 0), 20, l.len - 20, 42, z * (l.w / 2 + 0.25), 'single', 0x9aa1a0);
    i++;
    yield;
  }
}
function* crossing(b, { M, ps, s0, s1, H, n, span, side }, roads) {
  const W = wide(M),
    f = b.fine;
  // ---- light: warm on the legs from the deck and the banks, brighter under the crowns ----
  for (const s of ps) {
    const p = M.at(s);
    b.at(p.x, p.y, p.ang, 0);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        b.flood(x * 14, 1, z * 16, 1.5, 24, [1, 0.72, 0.38]);
        b.flood(x * 12, p.h + 2, z * 14, 1.7, 30, [1, 0.72, 0.38]);
        b.flood(x * 10, H * 0.62, z * 8, 1.3, 30, [1, 0.7, 0.34]);
        b.flood(x * 7, H - 15, z * 7, 2.0, 13, [1, 0.72, 0.34]);
      }
  }
  // ---- deck ----
  girder(b, M, s0, s1, W, 2.9, {
    colour: 0xcfc9ba,
    web: 0.8,
    sink: 0.35,
    step: f ? 14 : 0,
    at: f ? undefined : [s0, ps[0], (ps[0] + ps[1]) / 2, ps[1], s1],
  });
  if (f) {
    b.ink(0xa39c8c, S.concrete).shade(0.55);
    along(b, M, s0 + 4, s1 - 4, 8, (s) => b.beam([0, -3.05, -W(s) + 3.2], [0, -3.05, W(s) - 3.2], 0.5, 0.5));
    b.shade(1);
  }
  const A = M.A,
    B = M.B;
  for (const l of [A, B]) {
    const a = l.near(M.at(s0).x, M.at(s0).y).s,
      c = l.near(M.at(s1).x, M.at(s1).y).s;
    bed(b, l, Math.min(a, c), Math.max(a, c), 0xcfc9ba);
    kerbs(b, l, roads, Math.min(a, c), Math.max(a, c), { rail: 0xb9a15a });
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
        0xc9a13c,
        { step: 14 },
      );
  lights(b, M, s0 + 6, s1 - 6, 34, 0, 'double', 0xc9b06a, 1.1);
  yield;
  // ---- pylons ----
  for (const [i, s] of ps.entries()) {
    spot(b, M, s, (p) => {
      b.push().move(0, -p.h, 0);
      pylon(b, H, p.h, W(s));
      b.pop();
    });
    const y = [H * 0.66, H * 0.905];
    stays(b, M, s, i ? -1 : 1, {
      n,
      main: span / 2 - 5,
      side: side - 3,
      first: 15,
      planes: [-W(s) + 0.9, W(s) - 0.9],
      roads,
      y,
      zTop: () => 1.7,
      xTop: 1.6,
      colour: CABLE,
      light: LIT,
      r: 0.1,
    });
    yield;
  }
  // end piers of the side spans
  for (const s of [s0 + 1, s1 - 1])
    spot(b, M, s, (p) => {
      b.ink(PALE, S.concrete);
      for (const z of [-7.5, 7.5]) {
        const P = (y, k) => ({ y, P: slab(2.6, mix(3, 5.6, k), 0.6, f ? 3 : 1, 0, z) });
        skin(b, [P(-p.h, 0), P(-6, 0), P(-4.4, 0.35), P(-2.9, 1)], { soft: 50 });
      }
    });
}
// diamond: from one block on the bank the legs spread to pass outside the deck, close above it and run on together to the crown
function pylon(b, H, hd, w) {
  const f = b.fine,
    out = w + 2.2, // centre of a leg where it passes the deck
    yk = hd - 3,
    ym = H * 0.63,
    top = H * 0.93,
    z = (y) => (y < yk ? mix(6.2, out, y / yk) : y < ym ? mix(out, 2.05, Math.pow((y - yk) / (ym - yk), 0.94)) : 2.05),
    l = (y) => (y < yk ? mix(8, 6.6, y / yk) : mix(6.6, 4.6, clamp((y - yk) / (ym - yk), 0, 1))),
    wd = (y) => (y < yk ? mix(5, 4.1, y / yk) : mix(4.1, 3.2, clamp((y - yk) / (ym - yk), 0, 1)));
  b.ink(0xb7b0a0, S.concrete);
  footing(b, 20, 34, -3.5, 2.6, { round: 0.25 });
  footing(b, 14, 27, 2.6, 4.4, { round: 0.25 });
  b.ink(PALE, S.concrete);
  const ys = f ? [...ladder(3, yk, 5), ...ladder(yk, ym, 6).slice(1)] : [3, yk, mix(yk, ym, 0.5), ym];
  for (const k of [-1, 1]) {
    b.ink(PALE, S.concrete);
    leg(b, ys, (y) => k * z(y), l, wd);
  }
  // crossbeam under the deck
  b.ink(PALE, S.concrete);
  b.box(0, hd - 9, 0, 5.4, 4.6, out * 2 - 3, 1, '');
  // the shaft that carries the stays, with sunk panels on its faces
  skin(
    b,
    [
      [ym - 9, 4.4, 5.6],
      [ym, 4.8, 7.4],
      [mix(ym, top, 0.5), 4.6, 6.9],
      [top, 4.4, 6.4],
    ].map(([y, a, c]) => ({ y, P: slab(a, c, 0.6, f ? 3 : 1) })),
    { soft: 50, top: true },
  );
  if (f) {
    b.ink(0x8d8371, S.concrete).shade(0.55);
    for (const x of [-1, 1])
      for (const c of [-1, 1])
        skin(
          b,
          [ym + 3, top - 3].map((y) => ({ y, P: slab(0.2, 0.9, 0.05, 1, x * 2.36, c * 1.7) })),
          { top: true, bottom: true },
        );
    b.shade(1).ink(0xe0a93e, S.gold);
    // gilded lines round the shaft and at the joint of the legs
    for (const [y, a, c, h] of [
      [ym - 0.6, 5, 7.6, 0.9],
      [mix(ym, top, 0.5), 4.75, 7.1, 0.5],
      [top - 1.4, 4.7, 6.7, 0.7],
    ])
      skin(
        b,
        [y, y + h].map((q) => ({ y: q, P: slab(a, c, 0.6, 3) })),
        { soft: 50, top: true, bottom: true },
      );
    // pointed shields between the legs, below the joint
    for (const x of [-1, 1])
      b.push()
        .frame([x * 2.45, 0, 0], [0, 0, -x], [0, 1, 0], [x, 0, 0])
        .plate(
          [
            [-1.9, ym - 1],
            [0, ym - 8.6],
            [1.9, ym - 1],
          ],
          [],
          0.12,
          0,
          { rim: true },
        )
        .pop();
  }
  b.push().size(0.86, 1, 1.12);
  crown(b, top, 2.7, H - top);
  b.pop();
}
