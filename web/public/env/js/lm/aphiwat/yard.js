// The old Bang Sue depot beside the station: ground tracks, the long shed, open platforms, a water tower, huts and the wagons that stand about.
import { M } from './mat.js';
import { local, MASTS, SLABS } from './plan.js';
import { floor, wall, block } from './shape.js';
import { TRACKS, CONSISTS } from './tracks.js';
import { STOCK } from './trains.js';
export const decode = (str, k = 2) => {
  const v = str.split(',').map(Number),
    P = [];
  let p = [10000, 60000, 0];
  for (let i = 0; i < v.length; i += k) P.push((p = [p[0] + v[i], p[1] + v[i + 1], p[2] + (k > 2 ? v[i + 2] : 0)]));
  return P.map((q) => q.map((c) => c / 10));
};
export const dice = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const lines = () => TRACKS.map((l) => decode(l)),
  WIDE = 4.7; // half the width of a bed, shoulders and all
// the ground tracks as ribbons of ballast (sleepers and rails are drawn on them), and beside them the rails themselves for the eye close by
export function* tracks(bed, steel) {
  let n = 0;
  for (const P of lines()) {
    let run = 0;
    const N = P.map((_, i) => {
      const a = P[Math.max(0, i - 1)],
        c = P[Math.min(P.length - 1, i + 1)],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    });
    const at = (i, d, y) => [P[i][0] + N[i][0] * d, y, -(P[i][1] + N[i][1] * d)];
    // The bed is a low ridge: on its own middle every track wins over the shoulders of its neighbours, and where tracks lie side by side the
    // shoulders meet and the whole yard is ballast. Crossing beds lie a hair above each other, so that they do not flicker.
    const y = 0.082 + (n++ % 7) * 0.004;
    for (let i = 0; i + 1 < P.length; i++) {
      const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
      bed.ink(0x5f564d, M.track).panel(1, 0);
      for (const [d, h, e, k] of [[-WIDE, 0.02, 0, y], [0, y, WIDE, 0.02]]) bed.poly([at(i, d, h), at(i + 1, d, h), at(i + 1, e, k), at(i, e, k)], [[d, run], [d, run + l], [e, run + l], [e, run]]); // prettier-ignore
      steel.ink(0x6d665f, M.rail).panel(0, 0);
      for (const r of [-0.525, 0.525]) {
        const q = [r - 0.036, r + 0.036];
        steel.poly([at(i, q[0], 0.2), at(i + 1, q[0], 0.2), at(i + 1, q[1], 0.2), at(i, q[1], 0.2)]);
        steel.poly([at(i, q[0] - 0.02, 0.05), at(i + 1, q[0] - 0.02, 0.05), at(i + 1, q[0], 0.2), at(i, q[0], 0.2)]);
        steel.poly([at(i, q[1], 0.2), at(i + 1, q[1], 0.2), at(i + 1, q[1] + 0.02, 0.05), at(i, q[1] + 0.02, 0.05)]);
      }
      run += l;
    }
    if (n % 30 === 0) yield;
  }
}
// the white slabs beside the pond, grass in their joints
export function pavement(b) {
  const [L, R] = SLABS;
  b.ink(0xe2dccf, M.grid).panel(4.6, 4.6);
  for (let i = 1; i < L.length; i++) {
    const P = [L[i - 1], R[i - 1], R[i], L[i]];
    b.poly(P.map(([x, y]) => [x, 0.05, -y]), P.map(([x, y]) => local(x, y))); // prettier-ignore
  }
}
// rows of wagons as plain bars for the view from far off; the surface paints one wagon after the other on them
export function rakes(b) {
  CONSISTS.forEach(([word, line], j) => {
    const P = decode(line),
      long = /^[wcy]/.test(word) ? 21.6 : 14.2,
      w = 1.35;
    b.ink(0xffffff, M.rake, [(j * 97) % 256, (j * 57) % 256, word[0] === 't' ? 255 : 0]).panel(long, 0);
    let run = 0;
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w],
        at = (c, d, h) => [c[0] + n[0] * d, h, -(c[1] + n[1] * d)],
        U = [[run, 0], [run + l, 0], [run + l, 1], [run, 1]]; // prettier-ignore
      b.poly([at(p, -1, 0.4), at(q, -1, 0.4), at(q, -1, 3.7), at(p, -1, 3.7)], U);
      b.poly([at(q, 1, 0.4), at(p, 1, 0.4), at(p, 1, 3.7), at(q, 1, 3.7)], [U[1], U[0], U[3], U[2]]);
      b.poly([at(p, -1, 3.7), at(q, -1, 3.7), at(q, 1, 3.7), at(p, 1, 3.7)], U);
      if (i === 1) b.poly([at(p, 1, 0.4), at(p, -1, 0.4), at(p, -1, 3.7), at(p, 1, 3.7)], [U[0], U[0], U[3], U[3]]);
      if (i === P.length - 1) b.poly([at(q, -1, 0.4), at(q, 1, 0.4), at(q, 1, 3.7), at(q, -1, 3.7)], [U[0], U[0], U[3], U[3]]);
      run += l;
    }
  });
}
const hex = (h) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2);
export const row = (x, y, z, yaw, kind, colour, seed, size = [1, 1, 1]) => [x, y, z, yaw, ...size, kind, ...(typeof colour === 'number' ? hex(colour) : colour), seed]; // prettier-ignore
const RUST = [0x5c3021, 0x6b3a28, 0x4d2b20, 0x704434, 0x5a3a2c],
  BLACK = [0x26262a, 0x2c2b2b, 0x202226, 0x33302e],
  GREY = [0x8a8780, 0x9a958a, 0x77746e, 0xa5a095],
  BOX = [0x2f5d8a, 0x9c3a2c, 0x3c7a5a, 0xc8c4bb, 0xb06a2a, 0x34424f, 0xd2d0c8],
  CARS = [0x7a3f8a, 0x2f5f9a, 0x9a3030, 0x8a6a3a, 0x3f7a6a];
const CLASS = { t: 'tank', b: 'van', g: 'goods', h: 'flat', w: 'coach', c: 'coach', y: 'coach' };
// adds the wagons of the photograph to `stock` = { kind: rows }
export function wagons(stock) {
  const r = dice(4711),
    pick = (a) => a[Math.floor(r() * a.length)];
  for (const [word, line] of CONSISTS) {
    const P = decode(line),
      len = [0];
    for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const all = len.at(-1),
      at = (s) => {
        let i = 1;
        while (i < P.length - 1 && len[i] < s) i++;
        const f = (s - len[i - 1]) / (len[i] - len[i - 1]);
        return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f];
      };
    const livery = pick(CARS);
    // letters of one class in a row share their length evenly among vehicles of the real size
    for (let i = 0; i < word.length;) {
      let j = i;
      while (j < word.length && CLASS[word[j]] === CLASS[word[i]]) j++;
      const a = (all * i) / word.length,
        b = (all * j) / word.length,
        c = CLASS[word[i]],
        L = c === 'coach' ? 21.6 : 14.2,
        n = Math.max(1, Math.round((b - a) / L));
      for (let k = 0; k < n; k++) {
        const s = a + ((b - a) * (k + 0.5)) / n,
          p = at(s - L * 0.3),
          q = at(s + L * 0.3),
          yaw = Math.atan2(q[1] - p[1], q[0] - p[0]) + (r() < 0.5 ? Math.PI : 0),
          kind = c === 'goods' ? (r() < 0.45 ? 'flat' : 'van') : c,
          put = (k2, colour, code = 0) => (stock[k2] ??= []).push(...row((p[0] + q[0]) / 2, 0.2, -(p[1] + q[1]) / 2, yaw, code, colour, r())); // prettier-ignore
        if (kind === 'tank') put('tank', pick(BLACK));
        else if (kind === 'van') put('van', pick(c === 'goods' ? GREY : RUST));
        else if (kind === 'flat') put('flat', pick(word[i] === 'h' ? [0xcfd2d2, 0xdedcd4, 0x5f8fb0] : BOX));
        else put('coach', word[i] === 'w' ? 0x9aa0a4 : word[i] === 'y' ? 0xb98a1e : livery, 2);
      }
      i = j;
    }
  }
}
// ---- buildings, in the measure of the station ----
const SHED = [-363, 144, 314, 355],
  BAY = 12.07;
export const PLATS = [
  [-342, 4, 375.5, 379.5],
  [-342, 4, 388, 392.5],
  [-342, 4, 400.5, 404.5],
];
export function far(b) {
  const [s0, s1, t0, t1] = SHED,
    n = Math.round((s1 - s0) / BAY),
    w = (s1 - s0) / n,
    y0 = 14.2;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w,
      m = a + w / 2,
      e = i < 6 ? t1 + 7 : t1; // the southern bays are wider
    b.ink(0xe6d9c4, M.sheet, 0xa98468).panel(6, 0);
    b.poly([[a, y0, e], [m, y0 + 1.25, e], [m, y0 + 1.25, t0], [a, y0, t0]], [[e, 0], [e, 6], [t0, 6], [t0, 0]]); // prettier-ignore
    b.ink(0xd8c8b0, M.sheet, 0x9a7258).panel(6, 0);
    b.poly([[m, y0 + 1.25, e], [a + w, y0, e], [a + w, y0, t0], [m, y0 + 1.25, t0]], [[e, 6], [e, 0], [t0, 0], [t0, 6]]); // prettier-ignore
    b.ink(0xc9bda8, M.sheet, 0x8a5c40);
    b.poly([
      [a, y0, e],
      [a + w, y0, e],
      [m, y0 + 1.25, e],
    ]).poly([
      [a + w, y0, t0],
      [a, y0, t0],
      [m, y0 + 1.25, t0],
    ]);
  }
  b.ink(0xb9ae9a, M.sheet, 0x7a4a30).panel(6, 0);
  const m = s0 + 6 * w,
    P = [[s0, t0], [s0, t1 + 7], [m, t1 + 7], [m, t1], [s1, t1], [s1, t0]]; // prettier-ignore
  P.forEach((p, i) => wall(b, p, P[(i + 1) % P.length], 6.4, y0));
  b.ink(0x5d564c, M.room, 0xffe6bc);
  P.forEach(
    (p, i) => (b.panel(Math.abs(p[0] - P[(i + 1) % 6][0]) < 1 ? 4.9 : 6.03, 6.4), wall(b, p, P[(i + 1) % P.length], 0, 6.4)),
  );
  // open platforms with light roofs over their middle parts
  for (const [a, c, u, v] of PLATS) {
    b.ink(0xa89f91, M.concrete).panel(6, 0);
    block(b, a, c, u, v, 0, 0.95);
    for (const [p, q] of [
      [a + 24, a + 86],
      [a + 150, a + 215],
    ]) {
      // prettier-ignore
      b.ink(0xb79a86, M.sheet, 0x7a4632).panel(6, 0);
      const k = (u + v) / 2;
      b.poly([[p, 4.3, u - 1], [p, 5, k], [q, 5, k], [q, 4.3, u - 1]], [[p, 0], [p, 3], [q, 3], [q, 0]]); // prettier-ignore
      b.poly([[p, 5, k], [p, 4.3, v + 1], [q, 4.3, v + 1], [q, 5, k]], [[p, 3], [p, 0], [q, 0], [q, 3]]); // prettier-ignore
    }
  }
  tower(b);
}
function tower(b) {
  b.push().move(-228, 0, 367);
  b.ink(0x8d8f8c, M.sheet, 0x7a3c22).panel(1.6, 0);
  b.loft([[0.02, 11.2], [2.7, 12.4], [2.7, 16.6], [2.85, 16.65], [0.02, 17.9]], 14); // prettier-ignore
  b.ink(0x6c5a4c, M.paint).panel(0, 0);
  for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) b.rod([x * 2.6, 0, z * 2.6], [x * 1.8, 12.4, z * 1.8], 0.13, 0.13, 4); // prettier-ignore
  for (const y of [0, 4.1, 8.2])
    for (let i = 0; i < 4; i++) {
      const c = (i * Math.PI) / 2 + 0.785,
        k = (h) => (2.6 - 0.065 * h) * 1.414,
        p = [Math.cos(c) * k(y), y, Math.sin(c) * k(y)],
        q = [Math.cos(c + 1.5708) * k(y + 4.1), y + 4.1, Math.sin(c + 1.5708) * k(y + 4.1)];
      b.rod(p, q, 0.05, 0.05, 3).rod([p[0] * (k(y + 4.1) / k(y)), y + 4.1, p[2] * (k(y + 4.1) / k(y))], q, 0.06, 0.06, 3);
    }
  b.pop();
}
// what stands along the shed: posts of the platform roofs, huts, stacks of sleepers, flood-light masts
const HUTS = [[-322, 366, 14, 0xe8e6de], [-304, 367, 11, 0xc87a5a], [-286, 366, 8, 0xe2ded2], [-262, 367, 16, 0xd39a7c], [-243, 366, 9, 0xe9e7e0], [-208, 366, 7, 0x4a8a8e], [-196, 364, 12, 0xf0efe8], [-186, 369, 8, 0xe6e4da], [62, 362, 15, 0xf2f1ec], [76, 364, 7, 0xe8dcc0], [112, 364, 8, 0xefe9dc], [124, 365, 9, 0xb9a48c], [-392, 193, 8, 0xe6d06a], [-404, 193, 13, 0xe9e9e4]]; // prettier-ignore
export function near(b) {
  for (const [s, t, l, c] of HUTS) {
    b.ink(c, M.sheet, 0x8a5a40).panel(0, 0).box(s, 0, t, l, 2.7, 3.4, 1, { lid: false });
    b.ink(0xdcd8cc, M.sheet, 0x9a5a3a);
    b.poly([[s - l / 2 - 0.4, 2.7, t + 2.2], [s + l / 2 + 0.4, 2.7, t + 2.2], [s + l / 2 + 0.4, 3.3, t], [s - l / 2 - 0.4, 3.3, t]]); // prettier-ignore
    b.poly([[s + l / 2 + 0.4, 2.7, t - 2.2], [s - l / 2 - 0.4, 2.7, t - 2.2], [s - l / 2 - 0.4, 3.3, t], [s + l / 2 + 0.4, 3.3, t]]); // prettier-ignore
    b.ink(0x4a5a60, M.glass, 0xffe0a8).panel(1.2, 2.4);
    for (const d of [-1, 1]) b.box(s + d * l * 0.25, 1, t, 1.3, 1, 3.44, 1, { lid: false });
    b.ink(0x5b4a3c, M.paint).box(s, 0, t, 0.95, 2.1, 3.46, 1, { lid: false });
  }
  for (const [a, c, u, v] of PLATS) {
    b.ink(0x6d6f6c, M.paint).panel(0, 0);
    const k = (u + v) / 2;
    for (const [p, q] of [
      [a + 24, a + 86],
      [a + 150, a + 215],
    ])
      // prettier-ignore
      for (let s = p + 1; s < q; s += 6) {
        b.box(s, 0.95, k, 0.2, 4, 0.2, 1, { lid: false }).rod([s, 3.4, k], [s, 4.35, u - 0.6], 0.06, 0.06, 4).rod([s, 3.4, k], [s, 4.35, v + 0.6], 0.06, 0.06, 4); // prettier-ignore
      }
    void c;
  }
  for (const [s, t] of MASTS) {
    b.ink(0x9a9d9c, M.paint).rod([s, 0, t], [s, 21, t], 0.28, 0.14, 7).box(s, 20.4, t, 3.2, 0.16, 0.5);
    b.ink(0xfff0d2, M.lamp).panel(0.1, 7);
    for (const d of [-1.3, -0.45, 0.45, 1.3]) b.box(s + d, 20.6, t, 0.55, 0.5, 0.35);
  }
  // sleepers stacked for repairs
  const r = dice(99);
  for (let i = 0; i < 26; i++) {
    const s = -330 + r() * 420,
      t = r() < 0.5 ? 358 + r() * 3 : 307 + r() * 2;
    b.push()
      .move(s, 0, t)
      .turn((r() - 0.5) * 0.2);
    b.ink(r() < 0.5 ? 0x8d877c : 0x4c3a2e, M.concrete).panel(0.26, 0);
    b.box(0, 0, 0, 2 + r() * 1.4, 0.5 + r() * 0.9, 1.9).pop();
  }
}
// ends of tracks where nothing goes on: [x, y, direction in which the train would run off]
export function stops() {
  const L = lines(),
    E = [];
  for (const P of L)
    for (const [p, q] of [[P[0], P[1]], [P.at(-1), P.at(-2)]]) E.push([p[0], p[1], Math.atan2(p[1] - q[1], p[0] - q[0]), P]); // prettier-ignore
  return E.filter(([x, y, , own]) => {
    const [s, t] = local(x, y);
    if (s < -640 || s > 760 || t > 640) return false;
    return !L.some((P) => {
      if (P === own) return false;
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(a[0] + dx * f - x, a[1] + dy * f - y) < 1.6) return true;
      }
      return false;
    });
  });
}
export const stop = (b) => {
  b.ink(0x5a4a3e, M.paint).panel(0, 0);
  for (const z of [-0.53, 0.53])
    b.rod([-1.3, 0.1, z], [0, 1.15, z], 0.07, 0.07, 4).rod([0.5, 0.1, z], [0, 1.15, z], 0.07, 0.07, 4);
  b.ink(0xa8281e, M.paint).box(-0.1, 0.85, 0, 0.22, 0.42, 2.2).ink(0xe8e6e0, M.paint).box(-0.22, 0.95, 0, 0.03, 0.2, 0.7);
};
export { floor, STOCK };
