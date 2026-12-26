// The sheds: roofs with their raised vents, the coloured caps over the crossing alleys, canopies along the lane, canvas in the gaps.
// far(m) is what is always there; near(m, block) adds what stands below the roofs.
import { BLOCKS, W, C, B, PITCH, sheds, caps } from './plan.js';
import { COLOURS } from './colours.js';
import { S } from './skin.js';
export const dice =
  (s = 1) =>
  () =>
    (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const pow = (c) => Math.min(255, Math.round(Math.sqrt(Math.pow(c / 255, 2.2)) * 255));
// a photographed colour as a paint: k lightens it, w pulls it towards grey
export const shot = (s, i = 0, k = 1, w = 0) => {
  const c = [0, 2, 4].map((j) => parseInt(s.slice(i + j, i + j + 2), 16)),
    m = (c[0] + c[1] + c[2]) / 3;
  return c.map((x) => pow(Math.min(255, (x + (m - x) * w) * k)));
};
// shoulder: top of the stalls along an alley; lip: where the slopes end, on both sides of the slot under the vent
const H = { gutter: 3.35, shoulder: 4.3, lip: 4.5, vent: 4.74, ridge: 5.14, cap: 4.85, top: 6.2 };
export { H };
const HALF = PITCH / 2,
  IN = 1.15, // half the width of an alley
  SLOT = 0.62, // half of the slot along the ridge, and of the little roof above it: across a shed the photograph shows a pale line 1.7 m wide
  VENT = 0.9;
// every piece of roof with its colours and its own small inaccuracies
export const PIECES = BLOCKS.map((b, i) => {
  const r = dice(i * 977 + 5),
    [cs, cc] = [COLOURS[i].sheds.split(' '), COLOURS[i].caps.split(' ')];
  return {
    b,
    sheds: sheds(b).map((p, k) => ({ ...p, c: cs[k], y: r() * 0.22 - 0.1, seed: r(), k: k + i * 100 })),
    caps: caps(b).map((p, k) => ({ ...p, c: cc[k], y: r() * 0.24 - 0.12, seed: r() })),
  };
});
export const at = (m, b, u, v, a = 0, y = 0) => m.at(...b.f(u, v), b.f.a + a, y);
const TEAL = [0x3a7d80, 0x5f9aa2];
function shed(m, p) {
  const l = (p.u1 - p.u0) / 2 + 0.12,
    old = p.b.name === 'park side' || p.b.name === 'top';
  at(m, p.b, (p.u0 + p.u1) / 2, p.v, 0, p.y);
  const slope = Math.hypot(HALF - SLOT, H.lip - H.gutter);
  m.ink(p.teal ? TEAL[0] : shot(p.c, 6, old ? 1 : 0.88, 0.1), p.teal ? S.sheet : S.cement, 0x7c8a8c).panel(slope, p.seed);
  m.poly([[-l, H.gutter, HALF], [l, H.gutter, HALF], [l, H.lip, SLOT], [-l, H.lip, SLOT]]); // prettier-ignore
  m.poly([[l, H.gutter, -HALF], [-l, H.gutter, -HALF], [-l, H.lip, -SLOT], [l, H.lip, -SLOT]]); // prettier-ignore
  // the little roof of the vent
  m.ink(p.teal ? TEAL[1] : shot(p.c, 0, 1.08, 0.3), S.sheet, 0x8b5a44).panel(0.98, (p.seed * 7.3) % 1);
  m.poly([
    [-l, H.vent, VENT],
    [l, H.vent, VENT],
    [l, H.ridge, 0],
    [-l, H.ridge, 0],
  ]);
  m.poly([
    [l, H.vent, -VENT],
    [-l, H.vent, -VENT],
    [-l, H.ridge, 0],
    [l, H.ridge, 0],
  ]);
}
// its open sides, and the gables
function ends(m, p) {
  const l = (p.u1 - p.u0) / 2 + 0.12;
  at(m, p.b, (p.u0 + p.u1) / 2, p.v, 0, p.y);
  m.ink(0x211d1a, S.slot).panel(1, 0);
  m.poly([[-l, H.lip, SLOT], [l, H.lip, SLOT], [l, H.vent + 0.1, SLOT], [-l, H.vent + 0.1, SLOT]]); // prettier-ignore
  m.poly([[l, H.lip, -SLOT], [-l, H.lip, -SLOT], [-l, H.vent + 0.1, -SLOT], [l, H.vent + 0.1, -SLOT]]); // prettier-ignore
  // gables of boards, tin or plaster, no two neighbours alike
  const g = Math.floor(p.seed * 7);
  m.ink([0x9c958a, 0x7d8a84, 0xa08c70, 0x6d7478, 0xb0a48e, 0x86705c, 0x8f979a][g], g % 3 ? S.sheet : S.paint, 0x8a7a66).panel(
    g % 3 ? 1.4 : 0,
    p.seed,
  );
  for (const s of [1, -1]) {
    const x = s * (l - 0.14),
      P = [[HALF, H.gutter - 0.5], [HALF, H.gutter], [SLOT, H.lip], [SLOT, H.vent + 0.05], [0, H.ridge - 0.05], [-SLOT, H.vent + 0.05], [-SLOT, H.lip], [-HALF, H.gutter], [-HALF, H.gutter - 0.5]].map(([z, y]) => [x, y, z]); // prettier-ignore
    m.poly(s > 0 ? P : P.reverse());
  }
}
function cap(m, p) {
  at(m, p.b, p.u, p.v, 0, p.y);
  const a = p.w / 2 + 0.05,
    h = PITCH / 2 + 0.04,
    c = shot(p.c, 0, 0.93, 0.06).map((x, i) => x * [1, 0.985, 0.92][i]); // rust, not rose
  m.ink(c, S.sheet, c.map((x) => x * 0.72)).panel(3.75, p.seed); // prettier-ignore
  m.poly([
    [-a, H.cap, h],
    [a, H.cap, h],
    [a, H.top, 0],
    [-a, H.top, 0],
  ]);
  m.poly([
    [a, H.cap, -h],
    [-a, H.cap, -h],
    [-a, H.top, 0],
    [a, H.top, 0],
  ]);
  m.ink(c.map((x) => x * 0.8), S.sheet).panel(1.4, p.seed); // prettier-ignore
  for (const s of [1, -1]) {
    const x = s * (a - 0.1),
      P = [[x, H.cap - 0.75, h], [x, H.cap, h], [x, H.top - 0.04, 0], [x, H.cap, -h], [x, H.cap - 0.75, -h]]; // prettier-ignore
    m.poly(s > 0 ? P : P.reverse());
  }
}
// ---- the canopies over both sides of the lane ----
// paths in plan metres; the lane bends once, and stops short of the clock tower
const meet = (f, v, g, w) => {
  // where the line v of frame f crosses the line w of frame g
  const [x0, y0] = f(0, v),
    [x1, y1] = g(0, w),
    d = [Math.cos(f.a), Math.sin(f.a)],
    e = [Math.cos(g.a), Math.sin(g.a)],
    k = d[0] * e[1] - d[1] * e[0],
    t = ((x1 - x0) * e[1] - (y1 - y0) * e[0]) / k;
  return [x0 + d[0] * t, y0 + d[1] * t];
};
export const TOWER = [2139.2, 6140.9];
export const LANE = {
  inner: [C(-15, 9), meet(C, 9, W, -20), W(43.5, -20)], // north and west side
  outer: [C(-15, -4), meet(C, -4, W, -34.3), W(43.5, -34.3)],
  inner2: [W(61.5, -20), W(150.4, -20)],
  outer2: [W(61.5, -34.3), W(149.4, -34.3)],
  mid: [C(-14, 2.5), meet(C, 2.5, W, -27.2), W(150, -27.2)],
};
const ARCH = [[-3.15, 4.3], [-2.5, 4.85], [-1.4, 5.32], [0, 5.5], [1.4, 5.32], [2.5, 4.85], [3.15, 4.3]]; // prettier-ignore
// points along a path with the direction at right angles to it, mitred at the bends
export function rail(P) {
  let s = 0;
  return P.map((p, i) => {
    const a = P[i - 1] || p,
      b = P[i + 1] || p,
      u = (q, r) => ((l) => [(r[0] - q[0]) / l, (r[1] - q[1]) / l])(Math.hypot(r[0] - q[0], r[1] - q[1]) || 1),
      d = i ? u(a, p) : u(p, b),
      e = i < P.length - 1 ? u(p, b) : d,
      n = [-(d[1] + e[1]), d[0] + e[0]],
      l = Math.hypot(...n),
      k = 2 / (l * l);
    if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    return { p, n: [n[0] * k, n[1] * k], s };
  });
}
function vault(m, P, seed) {
  const R = rail(P);
  m.at(0, 0);
  m.ink(0x4c8f97, S.sheet, 0x2f6a6a);
  for (let i = 1; i < R.length; i++) {
    let up = 0;
    for (let j = 1; j < ARCH.length; j++) {
      const [o0, h0] = ARCH[j - 1],
        [o1, h1] = ARCH[j],
        w = Math.hypot(o1 - o0, h1 - h0),
        [q, r] = [R[i - 1], R[i]],
        V = (k, o, h) => [k.p[0] + k.n[0] * o, h, -(k.p[1] + k.n[1] * o)];
      m.panel(7.4, seed);
      m.poly([V(q, o0, h0), V(r, o0, h0), V(r, o1, h1), V(q, o1, h1)], [[q.s, up], [r.s, up], [r.s, up + w], [q.s, up + w]]); // prettier-ignore
      up += w;
    }
  }
}
// ---- strips and patches of canvas ----
const WHITE = [0xe6e2d8, 0xd8d4ca, 0xf0ede4, 0xc9c6bd, 0xe2dccb];
function strip(m, r, P, w, y, o = {}) {
  // a chain of sheets along a line, no two alike
  const R = rail(P);
  for (let i = 1; i < R.length; i++) {
    const [p, q] = [R[i - 1].p, R[i].p],
      L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let s = 0; s < L;) {
      const l = Math.min(L - s, (o.l ?? 3.4) * (0.7 + r() * 0.9)),
        e = w * (0.75 + r() * 0.5),
        h = y + r() * 0.5,
        k = s + l / 2;
      if (r() > (o.gap ?? 0.06)) {
        m.at(p[0] + ((q[0] - p[0]) * k) / L, p[1] + ((q[1] - p[1]) * k) / L, a + (r() - 0.5) * 0.16);
        const hue = r();
        const plain = hue < 0.72;
        m.ink(hue < 0.05 ? 0x2d6fa0 : hue < 0.12 ? 0x9a9488 : WHITE[Math.floor(r() * 5)], S.canvas, [0xb8432f, 0x2f6fa0, 0x3f7f58, 0xd0a040][Math.floor(r() * 4)]).panel(plain ? 0 : 0.5, 0); // prettier-ignore
        const [y0, y1] = [h - 0.5 * (o.tilt ?? 1), h + 0.4 * (o.tilt ?? 1)];
        m.poly([[-l / 2, y0, e / 2], [l / 2, y0 + r() * 0.25, e / 2], [l / 2, y1 - r() * 0.2, -e / 2], [-l / 2, y1, -e / 2]]); // prettier-ignore
      }
      s += l + r() * 0.25;
    }
  }
}
function canvas(m) {
  const r = dice(4711);
  // where blocks of different directions meet
  strip(m, r, [W(-48.5, 35), W(-55, 24), W(-62, 11), W(-68, 0), W(-73, -7)], 4.2, 4.5);
  strip(m, r, [W(-78, -12), W(-76, -16)], 6, 4.4, { l: 5 });
  strip(m, r, [C(65, -7), C(70, -16), C(80, -32), C(90, -47), C(98, -58)], 3.8, 4.4);
  strip(m, r, [W(265, 30), W(255, 23), W(246, 16), W(236.5, 9), W(226.5, 2), W(217, -5), W(205, -12), W(196, -19), W(187, -26), W(177, -33), W(166, -40)], 3.6, 4.5); // prettier-ignore
  strip(m, r, [W(152, -17), W(152, -44)], 2.6, 4.7);
  strip(m, r, [W(156, -42), W(157, -56), W(158, -70), W(160, -84)], 3.8, 4.5);
  strip(m, r, [B(70, 24), B(82, 15), B(88, 2), B(92, -8)], 5.4, 4.3, { l: 5 });
  // small awnings between the canopies and the stalls
  strip(m, r, [C(-17, 13.4), C(44, 13.4)], 2, 4.1, { gap: 0.12, l: 3.4 });
  strip(m, r, [W(-72, -16.4), W(43, -16.4)], 1.9, 4.1, { gap: 0.1, l: 3.4 });
  strip(m, r, [W(62, -16.4), W(149, -16.4)], 1.9, 4.1, { gap: 0.14, l: 3.4 });
  strip(m, r, [W(-84, -38.6), W(43, -38.6)], 2, 4.1, { gap: 0.2, l: 3.4 });
  strip(m, r, [W(63, -38.6), W(152, -38.6)], 2, 4.1, { gap: 0.2, l: 3.4 });
  // along the outside, over the pavement
  strip(m, r, [W(-46, 36.8), W(262, 36.8)], 2.3, 3.5, { l: 3.2, gap: 0.12 });
  strip(m, r, [W(-112, -94.8), W(148, -94.8)], 2.3, 3.4, { l: 3.2, gap: 0.12 });
  strip(m, r, [C(-60, -62.6), C(94, -62.6)], 2.2, 3.4, { l: 3.2, gap: 0.12 });
  strip(m, r, [C(-70.4, 62), C(-70.4, -44)], 1.8, 3.2, { l: 3.2, gap: 0.1 });
  strip(m, r, [C(-70, -46), C(-66, -56)], 5, 3.6, { l: 6, gap: 0 });
  strip(m, r, [B(-86, -10.2), B(84, -10.2)], 2.2, 3.4, { l: 3.2, gap: 0.14 });
  // the narrow open gaps
  for (const b of BLOCKS)
    for (const [u, rows, w = 2.2] of b.lanes)
      for (const i of rows) strip(m, r, [b.f(u, b.rows[i][0] - 3.5), b.f(u, b.rows[i][0] + 3.5)], w * 0.95, 4.4, { tilt: 0.3, gap: 0.02 }); // prettier-ignore
}
function leans(m) {
  for (const b of BLOCKS)
    for (const o of b.lean) {
      const c = o.tone;
      if (o.end)
        b.rows.forEach(([v, u0], i) => {
          at(m, b, u0, v);
          m.ink(c, S.cement, 0x8a8f8c).panel(o.w, (i * 0.37) % 1);
          const y = (i % 3) * 0.12;
          m.poly([[-o.w, 2.9 + y, -3.5], [-o.w, 2.9 + y, 3.5], [0.2, 3.7 + y, 3.5], [0.2, 3.7 + y, -3.5]]); // prettier-ignore
        });
      else {
        const e = o.side > 0 ? b.rows[0][0] + 3.5 : b.rows[b.rows.length - 1][0] - 3.5,
          [p, q] = o.u;
        for (let u = p, i = 0; u < q; i++) {
          const n = Math.min(q, u + 9 + ((i * 5.3) % 7));
          at(m, b, (u + n) / 2, e);
          m.ink(i % 4 === 2 ? 0x7d7a74 : c, S.sheet, 0x9a9f9c).panel(o.w, (i * 0.61) % 1);
          const l = (n - u) / 2 - 0.05,
            z = -o.side * o.w,
            [y0, y1] = [2.75 + (i % 3) * 0.1, 3.5];
          m.poly(o.side > 0 ? [[l, y0, z], [-l, y0, z], [-l, y1, 0], [l, y1, 0]] : [[-l, y0, z], [l, y0, z], [l, y1, 0], [-l, y1, 0]]); // prettier-ignore
          u = n;
        }
      }
    }
}
// ---- fronts of the stalls ----
export function front(m, l, h, seed, lane = 0, frame = 0x8a867c) {
  // stands on y = 0 from -l/2 to l/2, looking to +z
  const n = Math.max(1, Math.round(l / 2.5)),
    w = l / n,
    x = Math.floor(seed * 900) * w;
  m.ink(frame, S.stall, lane ? 0xffffff : 0).panel(w, h);
  m.poly([[-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [-l / 2, h, 0]], [[x, 0], [x + l, 0], [x + l, h], [x, h]]); // prettier-ignore
}
// stretches of the long sides that no neighbour covers: [shed, side, from, to]
export function open(b) {
  const out = [];
  b.rows.forEach(([v, u0, u1], i) => {
    for (const s of [1, -1]) {
      let L = [[u0, u1]];
      for (const [w, a, e] of b.rows)
        if (Math.abs(w - (v + s * PITCH)) < 1.5)
          L = L.flatMap(([p, q]) => [
            [p, Math.min(q, a)],
            [Math.max(p, e), q],
          ]).filter(([p, q]) => q - p > 1.5);
      for (const [p, q] of L) out.push([i, s, p, q]);
    }
  });
  return out;
}
const laneSide = (b, i, s) => (b.name === 'west' && s < 0) || (b.name === 'east' && s > 0) || (b.name === 'south' && ((i === 6 && s < 0) || (i === 10 && s > 0))); // prettier-ignore
function sides(m) {
  let k = 0;
  for (const b of BLOCKS) {
    for (const [i, s, p, q] of open(b)) {
      const lean = b.lean.find((o) => o.side === s && i === (s > 0 ? 0 : b.rows.length - 1));
      at(m, b, (p + q) / 2, b.rows[i][0] + s * (HALF + (lean ? lean.w - 1.4 : -0.25)), s > 0 ? Math.PI : 0, 0.1);
      front(m, q - p, 2.85, (++k * 0.618) % 1, laneSide(b, i, s));
    }
    for (const [v, u0, u1] of b.rows)
      for (const [u, s] of [
        [u0, -1],
        [u1, 1],
      ])
        for (const z of [2.3, -2.3]) {
          at(m, b, u - s * 0.3, v - z, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.1);
          front(m, 2.4, 2.75, (++k * 0.618) % 1);
        }
  }
}
// always drawn
export function* far(m) {
  for (const { sheds, caps } of PIECES) {
    for (const p of sheds) shed(m, p);
    for (const p of caps) cap(m, p);
    yield;
  }
  vault(m, LANE.inner, 0.31);
  vault(m, LANE.outer, 0.57);
  vault(m, LANE.inner2, 0.12);
  vault(m, LANE.outer2, 0.83);
}
// drawn up to a kilometre or so
export function* fine(m) {
  for (const { sheds } of PIECES) {
    for (const p of sheds) ends(m, p);
    yield;
  }
  canvas(m);
  leans(m);
  yield;
  sides(m);
}
