// Tools for Siam Square: a local grid for each building, sloping walls and roofs, signs, cubes of light.
import { BRANDS, ART } from './brands.js';
import { board, upright } from './marks.js';
import { rnd, box, clamp, mix } from '../util.js';
import { H } from '../solid.js';
const { cos, sin, atan2, hypot, abs, max, min, round, PI } = Math;
export { rnd, box, clamp, mix, H };
// a grid laid along a building: g(u, v) -> plan metres
export function grid(x, y, a) {
  const c = cos(a),
    s = sin(a),
    g = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  g.a = a;
  g.poly = (P) => P.map(([u, v]) => g(u, v));
  g.rect = (u0, v0, u1, v1) => g.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); // prettier-ignore
  g.at = (u, v, h) => {
    const p = g(u, v);
    return [p[0], p[1], h];
  };
  return g;
}
export const dirOf = (p, q) => atan2(q[1] - p[1], q[0] - p[0]);
export const between = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
// a point off a wall: t along it, d metres in front (its outside is on the right of p -> q)
export const off = (p, q, t, d) => {
  const a = dirOf(p, q),
    m = between(p, q, t);
  return [m[0] + sin(a) * d, m[1] - cos(a) * d];
};
// ---- geometry ----
// wall whose top slopes from h0 at p to h1 at q; floors stay level
export function slopeWall(k, p, q, y0, h0, h1, style, o = {}) {
  const top = max(h0, h1);
  k.surface((t, r) => [mix(p[0], q[0], t), mix(p[1], q[1], t), y0 + (mix(h0, h1, t) - y0) * r], 1, 1, style, {
    L: hypot(q[0] - p[0], q[1] - p[1]),
    y0,
    H: top - y0,
    up: y0 > 2.5,
    ...o,
  });
}
// walls of a well or a courtyard, seen from inside; P counter-clockwise
export function court(k, P, y0, y1, style, o = {}) {
  P.forEach((p, i) =>
    k.wall([P[(i + 1) % P.length], p], y0, y1, style, { up: true, relief: false, ...o, seed: ((o.seed ?? 0.3) + i * 0.13) % 1 }),
  );
}
// solid polygon from [east, north, height] corners, convex; pattern in metres
export function face3(b, P) {
  b.at(0, 0, 0, 0); // corners are given in plan metres whatever was drawn before
  const V = P.map((p) => b.P(p[0], p[2], -p[1])),
    [o, e] = P,
    l = hypot(e[0] - o[0], e[1] - o[1], e[2] - o[2]) || 1,
    U = P.map((p) => {
      const u = ((p[0] - o[0]) * (e[0] - o[0]) + (p[1] - o[1]) * (e[1] - o[1]) + (p[2] - o[2]) * (e[2] - o[2])) / l;
      return [u, Math.sqrt(max(0, hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) ** 2 - u * u))];
    });
  for (let i = 1; i + 1 < P.length; i++) b.tri(V[0], V[i], V[i + 1], null, [U[0], U[i], U[i + 1]]);
}
// thick plate: top face, soffit and rim
export function plate(b, P, t, under) {
  face3(b, P);
  const Q = P.map((p) => [p[0], p[1], p[2] - t]);
  P.forEach((p, i) => {
    const j = (i + 1) % P.length;
    face3(b, [Q[i], Q[j], P[j], p]);
  });
  if (under) b.ink(...under);
  face3(b, Q);
}
// square bar between two points in space
export function bar(b, p, q, w, h = w) {
  const L = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
    f = hypot(q[0] - p[0], q[1] - p[1]);
  b.at(p[0], p[1], f > 1e-3 ? atan2(q[1] - p[1], q[0] - p[0]) : 0, p[2]);
  b.tilt(0, atan2(q[2] - p[2], f)).box(L / 2, -h / 2, 0, L, h, w);
}
// ---- signs ----
const SHAPE = { wide: 4, long: 7, square: 1.35 };
// a brand's board on a wall. shape: wide, long, square or blade (standing out, upright)
const glare = (c) => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
export function brand(k, key, shape, o) {
  const [en, th, bg, color, face] = BRANDS[key];
  // white boxes are run at half strength, or the lettering drowns in the glare
  o = { bright: glare(bg) > 0.72 ? 0.55 : 1, ...o };
  if (shape === 'blade') {
    const high = o.high ?? 5,
      text = en.split(' ')[0].replace(/[^A-Z0-9]/g, '');
    return k.sign({ text: 'blade ' + key, draw: (c, x, y, w, h) => upright(c, x, y, w, h, key, text), side: true, bg, color, style: 'lightbox', seed: 1, px: 210 / high, ...o, high, w: high * 0.26 }); // prettier-ignore
  }
  if (shape === 'neon' || shape === 'letters') {
    const text = o.th ? th : en,
      r = max(2, text.length * 0.62),
      high = min(o.high ?? 1, (o.max ?? 99) / r);
    return k.sign({ text, color: lively(color, bg), style: shape, face, px: 34 / high, ...o, th: '', high, w: high * r });
  }
  const r = SHAPE[shape],
    w = min(o.w, o.high ? o.high * r : 99);
  return k.sign({ text: 'board ' + key, draw: (c, x, y, a, h) => board(c, x, y, a, h, key), bg, color, style: 'lightbox', seed: 1, px: { wide: 256, long: 300, square: 144 }[shape] / w, ...o, w, high: w / r }); // prettier-ignore
}
// tubes and loose letters want a bright colour of the two
const lively = (a, b) => {
  const s = (c) =>
    max(c >> 16, (c >> 8) & 255, c & 255) + 0.4 * (max(c >> 16, (c >> 8) & 255, c & 255) - min(c >> 16, (c >> 8) & 255, c & 255));
  return s(a) > s(b) ? a : b;
};
// a hand-drawn poster, 2.1 : 1
export function poster(k, name, o) {
  const { face, at, ...q } = { w: 9, ...o },
    w = q.w;
  // the kit reads `face` as a typeface too, so a compass direction becomes a piece of wall
  if (at) {
    const a = k.facing(face),
      d = [(cos(a) * w) / 2, (sin(a) * w) / 2];
    Object.assign(q, { wall: [[at[0] - d[0], at[1] - d[1]], [at[0] + d[0], at[1] + d[1]]], h: at[2] }); // prettier-ignore
  }
  return k.sign({
    text: 'poster ' + name,
    seed: 1,
    draw: ART[name],
    style: 'painted',
    depth: 0.25,
    px: 350 / w,
    ...q,
    high: w / 2.1,
  });
}
// board on a steel stand on a roof, facing where (compass degrees); art: a poster, else a printed board out of the shader
export function rooftop(
  k,
  x,
  y,
  h,
  face,
  { w = 10, high = w / 2.1, art = null, lift = 1.6, seed, screen = false, power = 1 } = {},
) {
  const a = k.facing(face),
    c = cos(a),
    s = sin(a);
  // printed boards show the same picture on both sides of the stand
  const back = [x - s * 0.9, y + c * 0.9, h + lift];
  if (screen)
    k.screen({ at: [x, y, h + lift], face, w, high, seed, power }).board({
      at: back,
      face: face + 180,
      w,
      high,
      seed: (seed * 7.3) % 1,
    });
  else if (art)
    (poster(k, art, { at: [x, y, h + lift], face, w, bright: 1.25 }),
      poster(k, art, { at: back, face: face + 180, w, bright: 1.1 }));
  else k.board({ at: [x, y, h + lift], face, w, high, seed }).board({ at: back, face: face + 180, w, high, seed });
  const n = max(2, round(w / 3));
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) / n - 0.5) * w;
    k.part('frame', x + c * d - s * 0.42, y + s * d + c * 0.42, h, {
      a,
      size: [w / n, lift + high * 0.92, 2.2],
      color: 0x50555a,
    });
  }
  if (!screen) k.glow(x + s * 3, y - c * 3, w * 0.6, 0xfff0d8, 0.8, h + 0.1);
  return k;
}
// light that shops and signs throw on a lane from p to q: pools of warm light, now and then one in the colour of a neon tube
export function wash(k, p, q, r, { every = 9, radius = 8, power = 1.5, hot = 0.3 } = {}) {
  const L = hypot(q[0] - p[0], q[1] - p[1]),
    n = max(1, round(L / every));
  for (let i = 0; i < n; i++) {
    const [x, y] = off(p, q, (i + 0.5) / n, r.in(-2.5, 2.5)),
      neon = r.is(hot);
    k.glow(
      x,
      y,
      radius * r.in(0.8, 1.3),
      neon ? r.pick([0xff3d7f, 0x35d8ff, 0xffb43a, 0x9dff5a, 0xff5533, 0xc58bff]) : r.pick([0xffd9a0, 0xffe8c8, 0xeaf0ff]),
      power * r.in(0.6, 1.2) * (neon ? 0.3 : 1),
    );
  }
}
// cube of screens on a post
export function cube(k, x, y, s, h, { a = 0, seed = 0.3, power = 1.1, post = true } = {}) {
  const g = grid(x, y, a),
    P = g.rect(-s / 2, -s / 2, s / 2, s / 2);
  k.screen({ path: [...P, P[0]], h, high: s * 0.94, seed, power, frame: false });
  k.solid((b) => {
    b.at(x, y, a, h)
      .ink(0x15171a, H.steel)
      .box(0, -0.35, 0, s + 0.1, 0.34, s + 0.1)
      .box(0, s * 0.94, 0, s + 0.1, 0.25, s + 0.1);
    if (post)
      b.at(x, y, a, 0).ink(0x2a2d31, H.steel).box(0, 0, 0, 0.7, h, 0.7).ink(0x8a8d90, H.stone).box(0, 0, 0, 2.6, 0.5, 2.6);
  });
}
