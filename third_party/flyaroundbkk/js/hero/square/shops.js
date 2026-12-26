// Shop rows: a new front on every unit, no two alike, their signs, and the flat roofs behind.
import { KEYS, FOOD, SCHOOL, STYLE, ARTS } from './brands.js';
import { grid, off, between, brand, poster, rnd, box, clamp, H } from './lib.js';
import { feature, stack, FEATURES, HOT } from './features.js';
import { giant } from './giants.js';
import { furnish } from './roofs.js';
const { cos, sin, hypot, abs, max, min, round, PI, atan2 } = Math;
// ---- shop fronts ----
// mostly quiet: the signs carry the colour
export const PAINTS = [
  0xf2efe6, 0xe4dcc6, 0xd6d2c6, 0xc3cbc4, 0xb9b2a4, 0x2a2d33, 0x3c4a5c, 0x50585a, 0x2f5f55, 0xe9c7cc, 0x9fc4c0, 0xe8c45a,
  0xb23a35, 0xc96f4e, 0x86a8c4,
];
// front styles with how often each is used and which colours suit it (null: as it is)
const FRONT = [
  ['sq-white', 5, null], ['sq-black', 4, null], ['sq-glass', 5, null], ['sq-egg', 4, [0xcfc7b6, 0xe2ddd0, 0xb9c4bc, 0xd8c3a8]],
  ['sq-timber', 2, null], ['sq-mesh', 3, null], ['sq-tile', 4, PAINTS], ['sq-brick', 2, null], ['sq-conc', 3, null],
  ['sq-paint', 5, PAINTS], ['sq-round', 2, PAINTS], ['sq-blank', 6, [0xf0efe9, 0x1f2126, ...PAINTS]], ['sq-ribbon', 3, [0xd8d3c6, 0xeceae2, 0xaeb6b4]],
]; // prettier-ignore
export function styles(k) {
  const S = (name, from, o) => k.style({ name, from, street: 'shop', night: 'shop', room: 'shop', corner: 0.15, ...o });
  S('sq-white', 'sh-clad', { wall: 0xe6e4dd, trim: 0x2e3134, bay: 2.7, floor: 3.7, side: 0.35, sill: 0.7, head: 0.55, recess: 0.22, panes: [2, 1], spandrel: 'wall', joint: [1.35, 1.2], ground: 4.5, streetBay: 4.6, crown: 1.3, dirt: 0.32, warm: 0.55 }); // prettier-ignore
  S('sq-black', 'sq-white', { wall: 0x202226, trim: 0x505458, joint: [0.9, 2.4], bay: 2.3, side: 0.2, glass: 0x26333a, warm: 0.8, lit: 1.15, rough: 0.4 }); // prettier-ignore
  S('sq-led', 'sq-black', { relief: { ac: 0, awning: 0, plants: 0 } }); // the wall behind a screen: nothing may stick out
  S('sq-glass', 'mall-glass', { bay: 1.5, floor: 3.7, side: 0.03, sill: 0.08, head: 0.12, recess: 0.05, fins: [0, 0, 0], slab: [0.28, 0.08], trim: 0xb9bcba, glass: 0x33474e, shine: 0.16, ground: 4.5, streetBay: 4.5, crown: 1.1, roomBays: 3, depth: 7, lit: 1.25, warm: 0.6 }); // prettier-ignore
  S('sq-egg', 'sh-crate', { bay: 1.45, floor: 3.4, slab: [0.13, 0.75], fins: [1, 0.11, 0.75], ground: 4.2, night: 'office', room: 'office', lit: 0.8, warm: 0.45, dirt: 0.8 }); // prettier-ignore
  S('sq-timber', 'sh-clad', { wall: 0x3a3029, trim: 0x9a6f43, bay: 0.42, side: 0.06, sill: 0.15, head: 0.15, panes: [1, 1], mullion: 0, fins: [1, 0.08, 0.32], ground: 4.4, roomBays: 9, crown: 1, warm: 0.9 }); // prettier-ignore
  S('sq-mesh', 'sh-clad', { wall: 0x9ba2a4, trim: 0xb9bfc0, bay: 3.2, side: 0.05, sill: 0.1, head: 0.1, spandrel: 'louvre', louvres: [13, 0.06, 0.16], ground: 4.4, lit: 0.8, warm: 0.5, crown: 1.2 }); // prettier-ignore
  S('sq-tile', 'sh-paint', { mat: 'tile', wall: 0xc8c8c4, trim: 0xe8e6e0, joint: [0.3, 0.3], gap: 0.012, bay: 2.9, floor: 3.6, side: 0.5, sill: 0.7, head: 0.6, recess: 0.3, panes: [2, 1], ground: 4.4, dirt: 0.35, warm: 0.7, relief: { awning: 0.3, shade: 0 } }); // prettier-ignore
  S('sq-brick', 'sh-brick', { ground: 4.4, bay: 2.4, warm: 0.92, lit: 1.1, panes: [2, 3], relief: { plants: 0.7, lamps: 0.8 } });
  S('sq-conc', 'sh-paint', { mat: 'concrete', wall: 0xa9a69e, trim: 0x24272a, joint: [2.4, 1.2], bay: 3.9, side: 0.7, sill: 0.35, head: 0.5, recess: 0.45, panes: [1, 1], ground: 4.6, warm: 0.75, relief: { awning: 0.1, shade: 0 } }); // prettier-ignore
  S('sq-paint', 'sh-paint', {
    wall: 0xc8c8c4,
    trim: 0x3a3c3e,
    bay: 2.1,
    floor: 3.4,
    ground: 4.3,
    relief: { awning: 0.5, ac: 0.2 },
  });
  S('sq-round', 'sh-paint', { wall: 0xc8c8c4, trim: 0xf4f0e4, bay: 2.6, floor: 3.6, side: 0.55, sill: 0.6, head: 0.6, round: 0.75, recess: 0.34, panes: [1, 1], ground: 4.4, warm: 0.85, relief: { shade: 0 } }); // prettier-ignore
  S('sq-blank', 'mall-panels', { wall: 0xc8c8c4, bay: 4.4, floor: 3.7, ground: 4.5, streetBay: 4.4, p: 1, pattern: 'random', joint: [2.2, 1.85], crown: 0.8, dirt: 0.3 }); // prettier-ignore
  S('sq-ribbon', 'block-ribbon', {
    night: 'office',
    room: 'office',
    ground: 4.2,
    floor: 3.4,
    crown: 1,
    dirt: 0.55,
    lit: 1.1,
    warm: 0.4,
  });
}
const base = 0xc8c8c4;
const tintOf = (want, r, from = base) =>
  [16, 8, 0].map((s) => clamp((((want >> s) & 255) / ((from >> s) & 255)) ** 2.2 * r.in(0.94, 1.05), 0.03, 1.95));
const pickFront = (r, last) => {
  for (;;) {
    let n = r() * FRONT.reduce((a, f) => a + f[1], 0);
    const f = FRONT.find((q) => (n -= q[1]) < 0) || FRONT[0];
    if (f[0] !== last) return f;
  }
};
// One shop front, a slab standing `out` in front of the building line from p to q (outside on the right).
// roofH: height of the house behind; the front may rise over it. o: { style, paint, h, out, signs: false, only: [kinds], r }
export function front(k, p, q, roofH, o = {}) {
  const r = o.r,
    L = hypot(q[0] - p[0], q[1] - p[1]),
    show = o.feature || (L > 4.4 && !o.style && !o.giant && r.is(o.show ?? 0.1) && nextFeature());
  if (show) o = { style: 'sq-blank', paint: DARK[show] ? 0x1c1f24 : 0xe9e6de, out: 0.3, h: roofH + r.in(1.4, 3.8), ...o, feature: show }; // prettier-ignore
  if (o.giant) o = { style: 'sq-blank', paint: r.pick([0x1c1f24, 0xf0ede4, 0x2f3a46]), out: 0.3, h: roofH + 1.6, ...o };
  const [name, , paints] = o.style ? FRONT.find((f) => f[0] === o.style) || [o.style, 1, null] : pickFront(r, o.last),
    st = k.style(name),
    out = o.out ?? r.pick([0, 0, 0.25, 0.4, 0.6]),
    top = o.h ?? roofH + r.pick([0, 0.3, 0.8, 1.4, 1.4, 2.2, 3]),
    P = off(p, q, 0, out),
    Q = off(p, q, 1, out),
    paint = o.paint ?? (paints && r.pick(paints)),
    tint = paint !== null && paint !== undefined ? tintOf(paint, r, st.wall ?? base) : [1, 1, 1].map(() => r.in(0.9, 1.08));
  k.wall([P, Q], 0, top, name, { tint, seed: r() });
  const back = (a, b, y0) =>
    k.wall([a, b], y0, top, 'blank-metal', { up: true, blank: true, relief: false, tint: [0.8, 0.8, 0.8] });
  const d = 0.35;
  if (out > 0) (back(off(p, q, 0, 0), P, 0), back(Q, off(p, q, 1, 0), 0));
  if (top > roofH + 0.05) {
    const A = off(p, q, 0, -d),
      B = off(p, q, 1, -d);
    back(B, A, roofH - 0.7);
    if (top > roofH + 0.5) (back(A, P, roofH - 0.7), back(Q, B, roofH - 0.7));
    k.flat([P, Q, B, A], top, 'coping', { tint });
  } else if (out > 0) k.flat([P, Q, off(p, q, 1, -0.05), off(p, q, 0, -0.05)], top, 'coping', { tint });
  if (o.signs === false || L < 2.4) return name;
  const a = atan2(Q[1] - P[1], Q[0] - P[0]),
    g = (st.ground || 4.2) + 0.25;
  if (r.is(o.edge ?? 0.14)) outline(k, P, a, L, g, top, r.pick(HOT));
  if (top - g > 5 && r.is(o.stack ?? 0.1)) {
    const any = [...FOOD, ...SCHOOL, ...STYLE];
    stack(k, [P, Q], 0.5 / L, g + r.in(0, 0.6), top + r.in(-1, 2.6), Array.from({ length: 6 }, () => fresh(r, any)), { w: r.in(1.5, 2.1), side: r.pick([-1, 1]) }); // prettier-ignore
    o = { ...o, blade: false };
  }
  if (show || o.giant) {
    const key = fresh(r, o.brands || (r.is(0.5) ? FOOD : STYLE));
    if (show) feature(show, { k, P, Q, L, a, g: g + 0.1, top: top - 0.25, r, key, o });
    else {
      const wall = ON_WALL[o.giant],
        s = o.size ?? (wall ? min(1, (L - 0.6) / wall[0]) : 1);
      giant(k, o.giant, ...off(P, Q, 0.5, wall ? 0.3 : o.giant === 'cat' ? 0.1 : -0.7), wall ? (g + top) / 2 - wall[1] * s : top + 0.05, (atan2(sin(a), -cos(a)) * 180) / PI, s, wall ? 0 : 2.4); // prettier-ignore
      if (!wall) brand(k, key, L > 5.6 ? 'wide' : 'square', { wall: [P, Q], h: g + (top - g) * 0.3, w: L * 0.84, high: (top - g) * 0.62, out: 0.12 }); // prettier-ignore
    }
    if (show !== 'media') band(k, P, Q, L, st, key, 0.14);
    return name;
  }
  dress(k, P, Q, L, st, top, name, r, o);
  return name;
}
// features that want a dark wall behind them
const DARK = { ring: 1, tubes: 1, blades: 1, media: 1, lanterns: 1, scales: 1 };
// sculptures that hang on the wall: [width, height of the middle]; the others stand on the parapet
const ON_WALL = { glasses: [6.9, 0], record: [6.6, 3], invader: [5.8, 2], moon: [6.6, 2.6] };
// a brand that has not just been used, so that no lane shows the same shop twice in one look
const recent = [];
const fresh = (r, list) => {
  let key = r.pick(list);
  for (let i = 0; i < 9 && recent.includes(key); i++) key = r.pick(list);
  recent.push(key);
  if (recent.length > 14) recent.shift();
  return key;
};
let turn = 0;
const nextFeature = () => FEATURES[(turn += 5) % FEATURES.length];
// the board every shop has over its door
const band = (k, P, Q, L, st, key, out, bright = 1) => {
  const w = min(L * 0.95, 8.6),
    long = w > 4.8;
  brand(k, key, long ? 'long' : 'wide', { wall: [P, Q], h: (st.ground || 4.2) - (long ? w / 7 : w / 4) + 0.12, w, out, bright });
};
// one line of neon round the front
const outline = (k, P, a, L, g, top, c) =>
  k.solid((b) => {
    b.at(P[0], P[1], a, 0).ink(c, H.neon);
    b.box(L / 2, top - 0.05, 0.16, L - 0.1, 0.09, 0.09);
    for (const x of [0.06, L - 0.06]) b.box(x, g, 0.16, 0.09, top - g, 0.09);
  });
// what hangs on a front: one big thing, sometimes a second, and a blade at its edge
function dress(k, P, Q, L, st, top, name, r, o) {
  const g = (st.ground || 4.2) + 0.25,
    room = top - g,
    hot = o.busy ?? 1,
    gap = max(st.slab[1], st.fins[2], st.louvres[2]) + 0.12,
    W = [P, Q],
    list = o.brands || (r.is(0.36) ? FOOD : r.is(0.4) ? SCHOOL : r.is(0.7) ? STYLE : KEYS),
    key = fresh(r, list),
    b = r.in(0.75, 1.15);
  let big = null;
  const kind = o.kind || (name === 'sq-blank' ? r.pick(['poster', 'board', 'board', 'square', 'screen', 'letters']) : r.is(0.86 * hot) ? r.pick(['wide', 'wide', 'crown', 'crown', 'letters', 'neon', 'square', 'square', 'board', 'long']) : 'none'); // prettier-ignore
  if (kind === 'poster' && room > 3) {
    const w = min(L - 0.7, (room - 0.8) * 2.1);
    poster(k, o.art || r.pick(ARTS), { wall: W, h: g + (room - w / 2.1) * 0.45, w, out: gap, bright: 1 });
    big = 1;
  } else if (kind === 'board' && room > 3) {
    const high = min(room - 0.9, 8);
    k.board({ wall: W, h: g + 0.35, w: min(L - 0.7, high * 2.6), high, out: gap + 0.3, seed: r() });
    big = 1;
  } else if (kind === 'screen' && room > 3) {
    const w = min(L - 0.8, (room - 0.8) * 1.9);
    k.screen({ wall: W, h: g + 0.4, w, high: min(room - 0.9, w / 1.35), out: gap + 0.4, power: 0.9 });
    big = 1;
  } else if (kind === 'square' && room > 3)
    brand(k, key, 'square', { wall: W, t: r.in(0.4, 0.6), h: g + 0.5, w: min(L * 0.7, (room - 1) * 1.35, 5.5), out: gap, bright: b });
  else if (kind === 'wide') brand(k, key, 'wide', { wall: W, h: g + 0.05, w: min(L * 0.88, 8), high: 1.7, out: gap, bright: b });
  else if (kind === 'long') brand(k, key, 'long', { wall: W, h: g + 0.05, w: min(L * 0.94, 9), out: gap, bright: b });
  else if (kind === 'crown') {
    const w = min(L * 0.86, 7.5);
    brand(k, key, 'wide', { wall: W, h: top - w / 4 - 0.2, w, out: gap, bright: b });
  } else if (kind === 'letters' && room > 2.4)
    brand(k, key, 'letters', { wall: W, h: g + room * r.in(0.3, 0.6), high: 1.1, max: L * 0.86, out: gap, th: r.is(0.4) });
  else if (kind === 'neon' && room > 2.4)
    brand(k, key, 'neon', { wall: W, h: g + room * r.in(0.1, 0.4), high: 0.95, max: L * 0.8, out: gap, color: r.pick(HOT), depth: 0.08, th: r.is(0.5) }); // prettier-ignore
  if (kind !== 'wide' && kind !== 'long' && r.is(0.85)) band(k, P, Q, L, st, key, gap + 0.05, b);
  // an upright board at the party wall, sometimes two
  if (o.blade !== false && r.is(0.5 * hot) && room > 3.6)
    brand(k, r.is(0.6) ? key : fresh(r, list), 'blade', { wall: W, t: 0.45 / L, h: g + 0.3, high: r.pick([3.6, 4.8, min(6.4, room - 0.8)]), out: 0.1, bright: b, flicker: r.is(0.04) ? 0.7 : 0 }); // prettier-ignore
  if (r.is(0.3 * hot))
    brand(k, fresh(r, list), 'square', { side: true, wall: W, t: 1 - 0.4 / L, h: g + r.in(0, 0.5), w: 1.5, out: 0.1, bright: b });
  // little square ones under the canopies
  if (r.is(0.35 * hot))
    brand(k, fresh(r, list), 'square', { side: true, wall: W, t: r.in(0.3, 0.7), h: 2.75, w: 1.05, out: 0.1, bright: b });
  return big;
}
// ---- rows ----
const DECK = {
  w: ['roof-white', [1, 1, 1]], g: ['roof-membrane', [1, 1, 1]], l: ['roof-membrane', [1.25, 1.24, 1.2]], m: ['roof-screed', [0.8, 0.78, 0.76]],
  d: ['roof-dark', [0.62, 0.6, 0.6]], b: ['roof-screed', [0.62, 0.52, 0.47]], r: ['roof-screed', [1.25, 0.78, 0.64]], t: ['roof-screed', [1.2, 1.06, 0.9]],
  s: ['roof-sheet', [0.75, 0.75, 0.76]], S: ['roof-sheet', [1.15, 1.13, 1.1]], n: ['roof-deck', [1, 1, 1]], v: ['roof-green', [1, 1, 1]],
}; // prettier-ignore
// A row of shops. foot: outline (about a rectangle); from: which end the units are counted from ('N', 'S', 'E', 'W');
// units: [length, deck letter, height, what stands on it]; o: { h, sides: { E: front options, ... , or false for a plain back }, busy, seed }
export function row(k, foot, from, units, o = {}) {
  const f = box(foot),
    r = rnd((o.seed ?? 1) * 17.3 + foot[0][0]),
    ns = from === 'N' || from === 'S';
  // axis along the row, starting at the wanted end
  let a = f.a;
  const want = { N: -PI / 2, S: PI / 2, W: 0, E: PI }[from];
  if (cos(a - want) < 0) a += PI;
  const g = grid(f.x - (cos(a) * f.L) / 2, f.y - (sin(a) * f.L) / 2, a),
    W = f.W / 2,
    sum = units.reduce((s, u) => s + u[0], 0),
    U = [];
  let at = 0;
  for (const [l, deck, h = o.h ?? 13, top = ''] of units) {
    const len = (l / sum) * f.L;
    U.push({ a: at, b: at + len, deck, h, top });
    at += len;
  }
  // compass side of the wall on the right (v < 0) and on the left of the axis
  const right = { N: 'W', S: 'E', W: 'S', E: 'N' }[from],
    left = { N: 'E', S: 'W', W: 'N', E: 'S' }[from],
    end = { N: 'S', S: 'N', W: 'E', E: 'W' }[from];
  const cover = (x0, x1) => max(...U.filter((u) => u.a < x1 - 0.2 && u.b > x0 + 0.2).map((u) => u.h));
  U.forEach((u, i) => {
    const P = g.rect(u.a, -W, u.b, W),
      [style, tint] = DECK[u.deck] || DECK.g,
      j = r.in(0.92, 1.07);
    k.roof(P, u.h, {
      parapet: 0.7,
      thick: 0.16,
      program: u.top === '' ? 'small' : 'none',
      surface: style,
      tint: tint.map((t) => min(1.95, t * j)),
      beacons: false,
      seed: r(),
      edgeTint: tint.map((t) => min(1.9, 0.4 + t * 0.7)),
    });
    const n = U[i + 1];
    if (n && abs(n.h - u.h) > 0.05) {
      const [lo, hi, s] = n.h < u.h ? [n.h, u.h, 1] : [u.h, n.h, -1],
        p = g(u.b, -W),
        q = g(u.b, W);
      k.wall(s > 0 ? [p, q] : [q, p], lo - 0.72, hi, 'blank-plaster', { up: true, relief: false, seed: r() });
    }
    furnish(k, g, u, W, r, o.huts ?? 0.3);
  });
  // fronts: shops of 4 to 9 m, not always in step with the roofs behind
  const side = (name, p, q, L, hAt) => {
    const s = { ...(o.sides?.[name] ?? {}) };
    if (o.sides?.[name] === false) {
      for (const u of hAt.list || [{ a: 0, b: L, h: hAt(0, L) }])
        k.wall([between(p, q, u.a / L), between(p, q, u.b / L)], 0, u.h, 'sh-back', { seed: r(), tint: [r.in(0.8, 1.05), r.in(0.8, 1), r.in(0.76, 0.98)] }); // prettier-ignore
      return;
    }
    let x = 0,
      before = null,
      n = 0;
    while (x < L - 0.5) {
      // `at` fixes units counted from the start of the side, `last` the one at its end
      const tail = s.last && L - x < s.last.w + 0.2,
        fix = (tail ? s.last : s.at?.[n]) || {},
        rest = L - x - (tail ? 0 : (s.last?.w ?? 0));
      let w = tail ? L - x : (fix.w ?? r.pick(s.wide ? [6, 8, 10, 12] : [4.2, 4.2, 4.6, 5.4, 6.4, 8.4]));
      if (rest - w < 3.6) w = rest;
      before = front(k, between(p, q, x / L), between(p, q, (x + w) / L), hAt(x, x + w), {
        r,
        show: o.show,
        busy: o.busy,
        ...s,
        at: undefined,
        last: before,
        ...fix,
      });
      x += w;
      n++;
    }
  };
  const flip = (fn) => (x0, x1) => fn(f.L - x1, f.L - x0);
  const cr = (x0, x1) => cover(x0, x1),
    cl = flip(cover);
  cr.list = U;
  cl.list = U.map((u) => ({ a: f.L - u.b, b: f.L - u.a, h: u.h })).reverse();
  side(right, g(0, -W), g(f.L, -W), f.L, cr);
  side(left, g(f.L, W), g(0, W), f.L, cl);
  side(from, g(0, W), g(0, -W), f.W, () => U[0].h);
  side(end, g(f.L, -W), g(f.L, W), f.W, () => U[U.length - 1].h);
  return { g, W, L: f.L, U, at: (x, v, h) => g.at(x, v * W, h), r };
}
