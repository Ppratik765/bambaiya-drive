// Parts shared by the big cable-stayed bridges and by the viaducts that lead to them: girders, kerbs that stop where roads join, piers that keep
// clear of the roads below, stays in two planes, pylons with legs, and crowned tops.
import { S, mix, smooth, clamp } from './mason.js';
import { lines, between, sweep, along, spot, slab, skin, pier, lamps, stations, carriageway } from './span.js';
export const shift = (M, u) => ({
  half: M.half,
  s: M.s,
  len: M.len,
  at: (s) => {
    const p = M.at(s),
      d = typeof u === 'function' ? u(s) : u;
    return { ...p, x: p.x + p.t[1] * d, y: p.y - p.t[0] * d };
  },
});
// the two roads that pass closest to a place, and the line between them
export function pair(L, x, y) {
  const [A, B] = L.map((l) => [l.near(x, y).d, l])
    .sort((a, b) => a[0] - b[0])
    .map((v) => v[1]);
  return Object.assign(between(A, B, 8), { A, B });
}
// stretches of [s0, s1] where test(s) holds, found in steps of d metres
export function stretches(s0, s1, d, test) {
  const out = [];
  let from = null;
  const n = Math.max(1, Math.ceil((s1 - s0) / d));
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n,
      on = test(s);
    if (on && from === null) from = s;
    if ((!on || i === n) && from !== null) {
      const to = on ? s : s - (s1 - s0) / n;
      if (to - from > d * 0.6) out.push([from, to]);
      from = null;
    }
  }
  return out;
}
// is (x, y) at height h inside the carriageway of one of the roads
export const onRoad = (roads, x, y, h, pad = 0, dh = 1.3) =>
  roads.some((r) => {
    const q = r.near(x, y);
    return q.d < r.w / 2 + pad && q.s > 0.01 && q.s < r.len - 0.01 && Math.abs(r.at(q.s).h - h) < dh;
  });
// box girder: top at the road surface, wings, sloping webs. wide(s) half its width, deep(s) its depth
export function girder(b, M, s0, s1, wide, deep, o = {}) {
  const { colour = 0xc6bfb0, web = 0.62, lip = 0.55, step = b.fine ? 12 : 0 } = o,
    W = typeof wide === 'function' ? wide : () => wide,
    D = typeof deep === 'function' ? deep : () => deep,
    O = o.at ? { at: o.at } : { step },
    y = o.sink ? (s) => o.sink + (M.step?.(s) || 0) : () => 0; // where two roads share one girder its top lies lower and each road has its own slab
  const e = (s) => lip + Math.max(0, y(s) - 0.35);
  if (!b.fine) {
    b.ink(colour, S.concrete).shade(0.85);
    return sweep(
      b,
      M,
      s0,
      s1,
      (s) => [
        [-W(s), -0.5 - y(s)],
        [W(s), -0.5 - y(s)],
        [W(s) * web * 0.9, -D(s)],
        [-W(s) * web * 0.9, -D(s)],
      ],
      { at: o.at, closed: true },
    );
  }
  b.ink(colour, S.concrete).shade(0.92);
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [-W(s), -0.04 - y(s)],
      [W(s), -0.04 - y(s)],
      [W(s) + 0.05, -e(s)],
      [W(s) * (web + 0.08), -e(s) - 0.35],
    ],
    O,
  );
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [-W(s) * (web + 0.08), -e(s) - 0.35],
      [-W(s) - 0.05, -e(s)],
      [-W(s), -0.04 - y(s)],
    ],
    O,
  );
  b.shade(0.62);
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [W(s) * (web + 0.08), -e(s) - 0.35],
      [W(s) * web * 0.86, -D(s)],
      [-W(s) * web * 0.86, -D(s)],
      [-W(s) * (web + 0.08), -e(s) - 0.35],
    ],
    O,
  );
  b.shade(1);
}
// slab under one road of a shared girder
export function bed(b, L, s0, s1, colour = 0xc6bfb0) {
  b.ink(colour, S.concrete).shade(0.95);
  const w = L.w / 2 + 0.55;
  sweep(
    b,
    L,
    s0,
    s1,
    b.fine
      ? [
          [-w, -0.55],
          [-w, -0.04],
          [w, -0.04],
          [w, -0.55],
        ]
      : [
          [-w, -0.04],
          [w, -0.04],
        ],
    { step: b.fine ? 14 : 0 },
  );
  b.shade(1);
}
// solid kerb with a rail on top along both edges of a road, open where another road runs alongside at the same height
export function kerbs(b, L, roads, s0, s1, o = {}) {
  if (!b.fine) return;
  const { colour = 0xcfc8b9, h = 0.95, d = 6, off = 0.24 } = o,
    others = roads.filter((r) => r !== L);
  for (const z of [-1, 1]) {
    const E = shift(L, z * (L.w / 2 + off)),
      free = (s) => {
        const p = E.at(s);
        return !onRoad(others, p.x, p.y, p.h, 0.15);
      };
    for (const [a, c] of stretches(s0, s1, d, free)) {
      b.ink(colour, S.concrete);
      sweep(
        b,
        E,
        a,
        c,
        [
          [-0.24, 0],
          [-0.13, 0.35],
          [-0.11, h],
          [0.13, h],
          [0.2, -0.05],
        ],
        { step: 12 },
      );
      if (o.bare) continue;
      b.ink(o.rail || 0xaeb4b4, S.steel);
      sweep(
        b,
        E,
        a,
        c,
        [
          [-0.06, h + 0.22],
          [-0.06, h + 0.32],
          [0.06, h + 0.32],
          [0.06, h + 0.22],
        ],
        { step: 12, closed: true },
      );
      b.small((t) => along(t, E, a, c, 4, () => t.box(0, h, 0, 0.08, 0.25, 0.08, 1, 'bt')));
    }
  }
}
// piers under a road between s0 and s1; they step aside for roads below
export function piers(b, M, roads, s0, s1, every, o = {}) {
  const { low = 5, foot = (p) => -p.h } = o,
    n = Math.max(1, Math.round((s1 - s0) / every)),
    clear = (s) => {
      const p = M.at(s);
      return !roads.some((r) => {
        const q = r.near(p.x, p.y);
        return q.d < r.w / 2 + 2 && r.at(q.s).h < p.h - 3;
      });
    };
  for (let i = 0; i < n; i++) {
    let s = s0 + ((i + 0.5) * (s1 - s0)) / n;
    for (const d of [0, 5, -5, 10, -10, 15, -15])
      if (clear(s + d) && s + d > s0 && s + d < s1) {
        s += d;
        break;
      }
    const p = M.at(s);
    if (p.h < low) continue;
    spot(b, M, s, () =>
      pier(b, {
        l: clamp(p.h * 0.07, 1.5, 3),
        w: o.w ?? clamp(3 + p.h * 0.05, 3, 5.4),
        head: o.head ?? 6.6,
        top: o.top ?? -2,
        foot: foot(p),
        flare: Math.min(p.h * 0.4, 3.6),
        r: 0.5,
      }),
    );
  }
}
// a road on its own girder and piers, wherever `free` says it is not carried by something else
export function viaduct(b, L, roads, free, o = {}) {
  for (const [a, c] of stretches(0.5, L.len - 0.5, 4, free)) {
    b.ink(o.colour || 0xbdb6a7, S.concrete);
    girder(b, L, a, c, L.w / 2 + 0.5, o.deep || 2, { colour: o.colour || 0xbdb6a7, step: b.fine ? 14 : 0 });
    kerbs(b, L, roads, a, c, o);
    piers(b, L, roads, a, c, o.every || 36, o);
  }
}
// lamps along a line: kind 'double' down the middle, 'single' at one edge looking inwards
export function lights(b, M, s0, s1, every, u, kind, colour, k = 1) {
  const post = lamps()[kind];
  along(
    b,
    M,
    s0,
    s1,
    every,
    (s) => {
      const z = typeof u === 'function' ? u(s) : u;
      b.small((t) => t.put(post, 0, 0.8, z, { c: colour, a: z > 0 && kind === 'single' ? Math.PI : 0, s: k }));
      if (kind === 'double') b.halo(0, 9.7 * k, z - 2, 0.8).halo(0, 9.7 * k, z + 2, 0.8);
      else b.halo(0, 9.7 * k, z - Math.sign(z) * 2, 0.8);
    },
    { inner: true },
  );
}
// outer edge of the roads that leave a deck, on side z of its middle line continued to q
function rim(roads, q, z) {
  let best = null;
  for (const r of roads) {
    const c = r.near(q.x, q.y);
    if (c.d > 45 || c.s < 0.01 || c.s > r.len - 0.01) continue;
    const p = r.at(c.s),
      u = (p.x - q.x) * q.t[1] - (p.y - q.y) * q.t[0],
      g = Math.sign(p.t[0] * q.t[0] + p.t[1] * q.t[1]) * z * (r.w / 2 + 0.75);
    if (Math.abs(p.h - q.h) < 8 && (!best || u * z > best.u))
      best = { u: u * z, a: [p.x + p.t[1] * g, p.h + 1, -(p.y - p.t[0] * g)] };
  }
  return best?.a;
}
// Stays of one pylon standing at s on path M. n per side and plane; main, side: distance to the farthest anchor ahead (dir) and behind;
// planes: how far left and right of the middle they meet the deck; y: [lowest, highest] on the pylon; zTop(y): where the anchors sit across
export function stays(b, M, s, dir, o) {
  const {
      n,
      main,
      side,
      first = 14,
      planes,
      y,
      zTop = () => 0,
      xTop = 1,
      colour,
      light,
      r = 0.1,
      edge = 0.8,
      sock = 0x8c7b54,
    } = o,
    p = M.at(s);
  for (const [reach, d] of [
    [main, dir],
    [side, -dir],
  ])
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        h = mix(y[0], y[1], Math.pow(t, 0.8)),
        e = s + d * mix(first, reach, t),
        q = M.at(e);
      for (const z of planes) {
        const k = o.roads && (e < 1 || e > M.len - 1) ? rim(o.roads, q, Math.sign(z)) : null, // where the deck has opened into ramps
          a = k || [q.x + q.t[1] * z, q.h + edge, -(q.y - q.t[0] * z)];
        b.push().at(p.x, p.y, p.ang, 0);
        const c = b.world(d * xTop, h, zTop(h) * Math.sign(z || 1) * (z ? 1 : 0));
        b.at(0, 0, 0).stay(a, c, r, colour, light, o.top ?? 0.45, 0.3);
        if (b.fine) {
          const v = c.map((k, j) => k - a[j]),
            l = Math.hypot(...v),
            g = (k) => a.map((e, j) => e + (v[j] / l) * k);
          b.ink(sock, S.steel).rod(g(-1.4), g(1.5), r * 2.1, r * 1.9, 7);
          b.small((T) => T.ink(0x24211d, S.steel).rod(g(1.5), g(1.9), r * 1.8, r * 1.3, 7));
        }
        b.pop();
      }
    }
}
// Pylon leg: a stack of outlines along a line in the cross plane. at(y) -> z of its middle, l(y), w(y) its size along and across the road
export function leg(b, ys, at, l, w, o = {}) {
  skin(
    b,
    ys.map((y) => ({ y, P: slab(l(y), w(y), Math.min(0.6, w(y) * 0.2), b.fine ? 3 : 1, o.x || 0, at(y)) })),
    { soft: 50, top: true },
  );
  if (!b.fine || o.plain) return;
  // joints between the pours, and a sunk line down both faces
  b.ink(o.line || 0xc0b9a9, S.concrete);
  for (let y = ys[0] + 6; y < ys[ys.length - 1] - 2; y += 6)
    skin(
      b,
      [y - 0.06, y + 0.06].map((q) => ({
        y: q,
        P: slab(l(q) + 0.05, w(q) + 0.05, Math.min(0.62, w(q) * 0.2), 3, o.x || 0, at(q)),
      })),
      { soft: 50 },
    );
}
export const ladder = (a, c, d) => {
  const n = Math.max(1, Math.round((c - a) / d));
  return Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n);
};
// gilded crown in the manner of a spire: square redented mouldings, a bell, rings, a needle. r half width at its foot, h height
export function crown(b, y, r, h, gold = 0xe0a93e) {
  const f = b.fine,
    k = 0.76,
    sq = f
      ? [
          [-1, -k],
          [-k, -k],
          [-k, -1],
          [k, -1],
          [k, -k],
          [1, -k],
          [1, k],
          [k, k],
          [k, 1],
          [-k, 1],
          [-k, k],
          [-1, k],
        ]
      : [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
    g = h / 10;
  b.ink(gold, S.gold);
  b.loft(
    [
      [r, y],
      [r * 1.22, y + g * 0.35],
      [r * 1.22, y + g * 0.7],
      [r * 0.95, y + g * 0.85],
      [r * 0.9, y + g * 1.5],
      [r * 1.05, y + g * 1.62],
      [r * 0.78, y + g * 1.85],
      [r * 0.74, y + g * 2.4],
      [r * 0.86, y + g * 2.5],
      [r * 0.6, y + g * 2.75],
      [r * 0.56, y + g * 3.2],
    ],
    sq,
    { soft: 5 },
  );
  b.ink(gold, f ? S.petal : S.gold).loft(
    [
      [r * 0.62, y + g * 3.2],
      [r * 0.6, y + g * 3.8],
      [r * 0.42, y + g * 4.6],
      [r * 0.32, y + g * 5],
    ],
    f ? 18 : 6,
  );
  b.ink(gold, S.gold);
  const R = [];
  for (let i = 0; i < (f ? 7 : 2); i++) {
    const t = i / (f ? 7 : 2),
      q = mix(r * 0.32, r * 0.1, t),
      e = y + g * mix(5, 7.6, t),
      m = (g * 2.6) / (f ? 7 : 2);
    R.push([q * 0.8, e], [q * 1.15, e + m * 0.45], [q * 0.8, e + m * 0.9]);
  }
  b.loft([...R, [r * 0.07, y + g * 8], [0, y + h]], f ? 14 : 5);
  b.ink(0xffffff, S.beacon).loft(
    [
      [0.16, y + h - 0.2],
      [0.2, y + h],
      [0, y + h + 0.35],
    ],
    5,
  );
}
export { S, mix, smooth, clamp, lines, sweep, along, spot, slab, skin, stations, carriageway };
