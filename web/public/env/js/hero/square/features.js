// Fronts that are a design of their own, laid over the plain wall of a shop: glowing cubes, a wave of fins, metal scales, stairs, lanterns.
// A frame f = { k, P, Q, L, a, g, top, r, key, o } describes the front: from P to Q, L metres long, its show part from height g to top.
import { brand, off, rnd, H } from './lib.js';
const { cos, sin, PI, max, min, round, floor, abs } = Math;
export const HOT = [0xff3d7f, 0x35d8ff, 0xffb43a, 0x9dff5a, 0xff5533, 0xc58bff];
const dim = (c, k) => [16, 8, 0].reduce((o, s) => o | (min(255, round(((c >> s) & 255) * k)) << s), 0);
// draws in the plane of the front: x along it, y up, z out of it
const draw = (f, fn) => f.k.solid((b) => fn(b.at(f.P[0], f.P[1], f.a, 0)));
// a point of the front in plan metres
const spot = (f, x, z) => [f.P[0] + cos(f.a) * x + sin(f.a) * z, f.P[1] + sin(f.a) * x - cos(f.a) * z];
const pane = (b, x0, y0, x1, y1, z) => b.quad(b.P(x0, y0, z), b.P(x1, y0, z), b.P(x1, y1, z), b.P(x0, y1, z));
const wall = (f) => ({ wall: [f.P, f.Q] });
const FEATURE = {
  // boxes pushed out by different amounts, some of them lamps
  cubes(f) {
    const { L, g, top, r } = f,
      n = max(3, round(L / 1.35)),
      m = max(3, round((top - g) / 1.35)),
      w = L / n,
      h = (top - g) / m,
      c = f.o.paint ?? r.pick([0xf2f1ec, 0xf2f1ec, 0x1c1e22, 0xf3c9d2, 0xffd24a]),
      hue = r.pick([0xffdca8, 0xffffff, 0xff9ac4, 0x8fe6ff]);
    draw(f, (b) => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const d = 0.12 + r() ** 2 * 1.15,
            lit = r.is(0.34);
          b.ink(c, H.white).box((i + 0.5) * w, g + j * h + 0.05, d / 2, w - 0.1, h - 0.1, d);
          if (lit)
            (b.ink(hue, H.lamp), pane(b, i * w + 0.17, g + j * h + 0.17, (i + 1) * w - 0.17, g + (j + 1) * h - 0.17, d + 0.02));
        }
    });
    brand(f.k, f.key, 'letters', { ...wall(f), h: top + 0.25, high: 1.2, max: L * 0.8, out: 0.5 });
  },
  // upright fins whose edges make one wave, lit from behind
  wave(f) {
    const { L, g, top, r } = f,
      n = round(L / 0.5),
      m = 6,
      hue = f.o.hue ?? r.pick(HOT),
      c = f.o.paint ?? r.pick([0xf4f2ec, 0xf4f2ec, 0xc9a25a, 0xd9dee0]),
      p = r() * 6,
      z = (x, t) => 0.35 + 0.55 * (1 + sin(x * 0.9 + t * 3.1 + p)) * sin(t * PI * 0.94 + 0.1);
    draw(f, (b) => {
      b.ink(dim(hue, 0.42), H.lamp);
      pane(b, 0.1, g, L - 0.1, top - 0.1, 0.09);
      b.ink(hue, H.neon)
        .box(L / 2, g - 0.02, 0.2, L - 0.2, 0.1, 0.12)
        .box(L / 2, top - 0.12, 0.2, L - 0.2, 0.1, 0.12);
      b.ink(c, H.steel);
      for (let i = 0; i <= n; i++) {
        const x = 0.05 + (i / n) * (L - 0.1);
        for (let j = 0; j < m; j++) {
          const t0 = j / m,
            t1 = (j + 1) / m,
            y0 = g + (top - g) * t0,
            y1 = g + (top - g) * t1,
            [z0, z1] = [z(x, t0), z(x, t1)];
          b.quad(b.P(x, y0, z0), b.P(x, y0, 0), b.P(x, y1, 0), b.P(x, y1, z1));
          b.quad(b.P(x - 0.05, y0, z0), b.P(x + 0.05, y0, z0), b.P(x + 0.05, y1, z1), b.P(x - 0.05, y1, z1));
        }
      }
    });
    brand(f.k, f.key, 'square', { ...wall(f), t: r.pick([0.28, 0.72]), h: g + 0.6, w: min(3.4, L * 0.4), out: 1.5 });
  },
  // two rings of tube round the name
  ring(f) {
    const { L, g, top, r } = f,
      R = min(L * 0.44, (top - g) * 0.46),
      x = L / 2,
      y = g + (top - g) * 0.5,
      A = r.pick(HOT),
      B = r.pick(HOT);
    draw(f, (b) => {
      const arcs = (q, w, z, c, m) => {
        b.ink(c, m);
        for (let i = 0; i < 30; i++) {
          const [s, t] = [(i / 30) * 2 * PI, ((i + 1) / 30) * 2 * PI],
            p = (t, q) => b.P(x + cos(t) * q, y + sin(t) * q, z);
          b.quad(p(s, q), p(s, q + w), p(t, q + w), p(t, q));
        }
      };
      arcs(R - 0.55, 0.62, 0.34, 0x17191c, H.steel);
      arcs(R - 0.2, 0.17, 0.4, A, H.neon);
      arcs(R - 0.52, 0.09, 0.4, B, H.neon);
      b.ink(dim(A, 0.2), H.lamp);
      for (let i = 0; i < 24; i++) b.tri(b.P(x, y, 0.2), b.P(x + cos(i * 0.2618) * (R - 0.5), y + sin(i * 0.2618) * (R - 0.5), 0.2), b.P(x + cos((i + 1) * 0.2618) * (R - 0.5), y + sin((i + 1) * 0.2618) * (R - 0.5), 0.2)); // prettier-ignore
    });
    brand(f.k, f.key, 'square', { ...wall(f), h: y - R * 0.42, w: R * 1.15, out: 0.34 });
    if (r.is(0.6)) brand(f.k, f.key, 'letters', { ...wall(f), h: g + 0.15, high: 0.8, max: L * 0.8, out: 0.3 });
  },
  // storeys shifted out of line, each a glass box with a lit soffit
  shifted(f) {
    const { k, L, g, top, r } = f,
      n = max(2, round((top - g) / 3.8)),
      h = (top - g) / n,
      skin = r.pick(['sq-glass', 'sq-glass', 'sq-black', 'sq-timber', 'sq-mesh']);
    for (let i = 0; i < n; i++) {
      const w = L * r.in(0.66, 0.96),
        x0 = i % 2 ? L - w : 0,
        x1 = x0 + w,
        d = r.in(0.5, 1.7),
        y0 = g + i * h + 0.12,
        y1 = g + (i + 1) * h - 0.12,
        o = { up: true, relief: false, seed: r() };
      k.wall([spot(f, x0, 0), spot(f, x0, d), spot(f, x1, d), spot(f, x1, 0)], y0, y1, skin, o);
      draw(f, (b) => {
        b.ink(0xe9e7e0, H.white)
          .box((x0 + x1) / 2, y1 - 0.02, d / 2 + 0.06, w + 0.24, 0.2, d + 0.12)
          .box((x0 + x1) / 2, y0 - 0.18, d / 2 + 0.06, w + 0.24, 0.2, d + 0.12);
        b.ink(0xffe2b4, H.lamp).box((x0 + x1) / 2, y0 - 0.24, d / 2, w - 0.5, 0.06, d - 0.3);
      });
      if (i === n - 1)
        brand(k, f.key, 'wide', { wall: [spot(f, x0, d), spot(f, x1, d)], h: y1 - 1.5, w: min(w * 0.7, 5.4), out: 0.2 });
    }
  },
  // tilted shingles of metal that glitter
  scales(f) {
    const { L, g, top, r } = f,
      C = r.pick([[0xd9a441, 0xb87a2c, 0xf0cf84], [0x2f9d95, 0x1c6f78, 0x8fd8c4], [0xc7ccd0, 0x9aa2a8, 0xeef1f2], [0xd06a4a, 0xa8452e, 0xeea06e], [0x7a5cc0, 0x4a8ad0, 0xd06ab8]]), // prettier-ignore
      s = 0.74,
      n = floor(L / s),
      m = floor((top - g) / (s * 0.72)),
      u = L / n,
      v = (top - g) / (m + 0.4);
    draw(f, (b) => {
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n + (j % 2); i++) {
          const x = (i + (j % 2 ? 0 : 0.5)) * u,
            y = g + (j + 1.4) * v,
            [a, c] = [max(0, x - u / 2), min(L, x + u / 2)];
          b.ink(r.pick(C), H.metal).quad(b.P(x, y - v * 1.75, 0.26), b.P(c, y - v * 0.7, 0.14), b.P(x, y, 0.05), b.P(a, y - v * 0.7, 0.14)); // prettier-ignore
        }
      b.ink(0xffd9a0, H.neon).box(L / 2, g - 0.06, 0.28, L - 0.2, 0.1, 0.08);
    });
    brand(f.k, f.key, r.is(0.5) ? 'neon' : 'letters', { ...wall(f), h: g + (top - g) * r.in(0.3, 0.6), high: 1.2, max: L * 0.86, out: 0.4 }); // prettier-ignore
  },
  // tubes that climb the wall and turn off, from one colour to the next
  tubes(f) {
    const { L, g, top, r } = f,
      n = round(L / 0.42),
      [A, B] = r.pick([[0xff2f7a, 0x3a6bff], [0x35d8ff, 0xb23aff], [0xff9a2e, 0xff2f5a], [0x5dff9a, 0x22a0ff]]), // prettier-ignore
      mixc = (t) => [16, 8, 0].reduce((o, s) => o | (round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t) << s), 0);
    draw(f, (b) => {
      for (let i = 0; i < n; i++) {
        const x = 0.25 + (i / (n - 1)) * (L - 0.5),
          t = i / (n - 1),
          y = g + (top - g) * (0.42 + 0.5 * abs(sin(i * 0.55 + r() * 0.35))),
          e = min(0.9, L - 0.2 - x) * (i % 2 ? 1 : 0);
        b.ink(mixc(t), H.neon);
        pane(b, x - 0.05, g + 0.1, x + 0.05, y, 0.16);
        if (e > 0.2) b.quad(b.P(x - 0.05, y, 0.16), b.P(x + 0.05, y - 0.02, 0.16), b.P(x + e, y + e, 0.16), b.P(x + e - 0.08, y + e + 0.06, 0.16)); // prettier-ignore
        b.box(x + e, y + e, 0.12, 0.22, 0.22, 0.14);
      }
    });
    brand(f.k, f.key, 'wide', { ...wall(f), h: g + 0.5, w: min(L * 0.7, 6), out: 0.5 });
  },
  // balconies full of plants
  green(f) {
    const { k, L, g, top, r } = f,
      n = max(2, round((top - g) / 3.3)),
      h = (top - g) / n;
    draw(f, (b) => {
      for (let i = 0; i <= n; i++) {
        const y = g + i * h - (i === n ? 0.7 : 0);
        b.ink(0x55514a, H.steel).box(L / 2, y, 0.55, L - 0.1, 0.5, 1.1);
        b.ink(0xffdca4, H.lamp).box(L / 2, y - 0.05, 0.9, L - 0.6, 0.06, 0.1);
      }
      b.ink(0x6a6458, H.steel);
      for (const x of [0.1, L - 0.1]) b.box(x, g, 1.02, 0.1, top - g, 0.1);
    });
    for (let i = 0; i <= n; i++) {
      const y = g + i * h - (i === n ? 0.7 : 0);
      for (let x = 0.4; x < L - 0.2; x += 0.62) k.shrub(...spot(f, x, r.in(0.65, 0.98)), y + r.in(-0.1, 0.35), r.in(0.75, 1.5));
    }
    brand(k, f.key, 'square', { ...wall(f), h: g + h * 0.5 + 0.4, w: min(3.2, L * 0.5), out: 1.2 });
  },
  // stairs in the open, zigzag, a line of light under each flight
  stair(f) {
    const { L, g, top, r } = f,
      n = max(2, round((top - g) / 3.7)),
      h = (top - g) / n,
      x0 = 0.9,
      x1 = min(L - 0.9, 7.4),
      c = f.o.paint ?? r.pick([0xf4c21c, 0xe8432e, 0xf2f0ea, 0x1fb6a8]),
      l = x1 - x0,
      t = Math.atan2(h, l);
    draw(f, (b) => {
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? -1 : 1,
          xa = s > 0 ? x0 : x1;
        b.push()
          .move(xa, g + i * h, 0.85)
          .turn(s > 0 ? 0 : PI)
          .tilt(0, t);
        const q = Math.hypot(h, l);
        b.ink(c, H.steel).box(q / 2, -0.34, 0, q, 0.3, 1.25);
        b.ink(0xfff0d0, H.neon).box(q / 2, -0.4, 0, q - 0.4, 0.07, 0.12);
        b.ink(c, H.steel).box(q / 2, 0.86, s * 0.6, q, 0.08, 0.08);
        b.ink(0xb6cccc, H.pane).box(q / 2, 0, s * 0.6, q, 0.86, 0.03);
        b.pop();
        b.ink(c, H.steel).box(s > 0 ? x1 + 0.3 : x0 - 0.3, g + (i + 1) * h - 0.28, 0.85, 1.2, 0.28, 1.3);
      }
      b.ink(c, H.steel);
      for (const x of [x0 - 0.75, x1 + 0.75]) b.box(x, g - 0.3, 1.4, 0.14, top - g + 1.1, 0.14);
    });
    brand(f.k, f.key, 'blade', { ...wall(f), t: 1 - 0.35 / L, h: g + 0.4, high: min(6, top - g - 0.6), out: 0.1 });
  },
  // rows of paper lanterns under little tiled eaves
  lanterns(f) {
    const { k, L, g, top, r } = f,
      n = max(2, round((top - g) / 2.5)),
      h = (top - g) / n,
      hue = r.pick([0xff4a2a, 0xffe2b0, 0xff4a2a]),
      lamp = lantern(k);
    draw(f, (b) => {
      for (let i = 0; i < n; i++) {
        const y = g + (i + 1) * h - 0.1;
        b.ink(0x3a3f45, H.tile).quad(b.P(-0.05, y - 0.55, 1.25), b.P(L + 0.05, y - 0.55, 1.25), b.P(L + 0.05, y, 0.05), b.P(-0.05, y, 0.05), null, [[0, 0], [L, 0], [L, 1.3], [0, 1.3]]); // prettier-ignore
        b.ink(0x4a2a18, H.plain).box(L / 2, y - 0.68, 1.18, L + 0.1, 0.14, 0.14);
      }
    });
    const m = round(L / 0.82);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) lamp(...spot(f, (j + 0.5) * (L / m), 1.1), g + (i + 1) * h - 1.75, { color: hue, s: 1.05 }); // prettier-ignore
    brand(k, f.key, 'wide', { ...wall(f), h: g + 0.15, w: min(L * 0.72, 5.2), out: 0.25 });
  },
  // the same upright board again and again
  blades(f) {
    const { k, L, g, top, r } = f,
      n = max(3, round(L / 1.7)),
      high = min(top - g - 0.6, 7.5);
    for (let i = 0; i < n; i++) brand(k, f.key, 'blade', { ...wall(f), t: (i + 0.5) / n, h: g + 0.4 + (i % 2) * 0.35, high, out: 0.1 + 0.1 * (i % 2) }); // prettier-ignore
    if (r.is(0.7)) brand(k, f.key, 'letters', { ...wall(f), h: top + 0.2, high: 1.3, max: L * 0.85, out: 0.1 });
  },
  // the whole front one screen
  media(f) {
    const { k, L, g, top } = f;
    k.screen({ ...wall(f), h: g + 0.3, w: L - 0.5, high: top - g - 0.5, out: 0.45, power: 1.15, seed: f.o.seed });
    brand(k, f.key, 'letters', { ...wall(f), h: top + 0.3, high: 1.1, max: L * 0.8, out: 0.3 });
  },
};
export const FEATURES = Object.keys(FEATURE);
export function feature(name, f) {
  FEATURE[name]({ ...f, r: f.r ?? rnd(f.L) });
}
// paper lantern on a cord, colour of the copy
export const lantern = (k) =>
  k.prop(
    'sq-lantern',
    (b) => {
      b.ink(0xffffff, H.lamp).loft([[0.12, 0.04], [0.31, 0.24], [0.31, 0.6], [0.12, 0.82]], 8); // prettier-ignore
      b.ink(0x1c1512, H.plain).box(0, 0.8, 0, 0.2, 0.07, 0.2).box(0, 0, 0, 0.2, 0.05, 0.2);
      b.quad(b.P(-0.015, 0.86, 0), b.P(0.015, 0.86, 0), b.P(0.015, 1.4, 0), b.P(-0.015, 1.4, 0));
    },
    { range: 260, max: 3000 },
  );
// lanterns on a cord between two points
export function cord(k, p, q, n, colors, r) {
  const lamp = lantern(k);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      s = 4 * t * (1 - t);
    lamp(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - 0.9 * s - 0.9, { color: colors[i % colors.length], s: r.in(0.62, 0.95) }); // prettier-ignore
  }
  k.solid((b) => {
    b.ink(0x1c1e20, H.plain).at(0, 0, 0, 0);
    const P = (t) => [p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t - 3.6 * t * (1 - t) + 0.35, -(p[1] + (q[1] - p[1]) * t)];
    for (let i = 0; i < 6; i++) b.rod(P(i / 6), P((i + 1) / 6), 0.02, 0.02, 3);
  });
}
// a mast of boards standing out from a wall at t along it: tenants one above the other, a cap of light
export function stack(k, wall, t, h, top, keys, { w = 1.7, side = 1 } = {}) {
  const [p, q] = wall,
    a = Math.atan2(q[1] - p[1], q[0] - p[0]),
    L = Math.hypot(q[0] - p[0], q[1] - p[1]),
    [x, y] = off(p, q, t, 0),
    sq = w / 1.35,
    lo = w / 7;
  let z = h;
  const all = [...keys];
  for (let i = 0; z < top - lo; i++) {
    const key = all[i % all.length],
      flat = i % 3 === 2 || z + sq > top;
    brand(k, key, flat ? 'long' : 'square', { side: true, wall, t, h: z, w, out: 0.2, bright: 0.95 });
    z += (flat ? lo : sq) + 0.09;
  }
  k.solid((b) => {
    b.at(x, y, a, 0).ink(0x2b2e32, H.steel);
    for (const d of [0.14, w + 0.44]) b.box(0, h - 0.3, d, 0.14, z - h + 0.6, 0.12);
    for (const v of [h - 0.3, z + 0.18]) b.box(0, v, w / 2 + 0.3, 0.22, 0.14, w + 0.5);
    b.ink(side > 0 ? 0xffc05a : 0x49d0ff, H.neon);
    for (const s of [-1, 1]) b.box(s * 0.13, h - 0.2, w + 0.52, 0.05, z - h + 0.4, 0.05);
  });
  return L;
}
