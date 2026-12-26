// What stands along the paths, in many copies: lamps, benches, bins, signposts, the fence, lotus leaves.
import { Mason } from '../bridges/mason.js';
import { S, PI, cos, sin, hypot, min } from './make.js';
import { Copies } from './skin.js';
import { read, rows, lights, level, along, dice, inside, edge, shoreline } from './lay.js';
import { GATES } from './works.js';
import * as PLAN from './plan.js';
const rad = (a) => (a * PI) / 180;
const model = (f) => {
  const b = new Mason(1024);
  f(b);
  return b;
};
const GREEN = 0x24443a;
const lampPost = (b) => {
  b.ink(GREEN, S.steel).loft([[0.2, 0], [0.2, 0.16], [0.1, 0.3], [0.06, 1.0]], 6).rod([0, 1, 0], [0, 4.1, 0], 0.055, 0.04, 5); // prettier-ignore
  b.rod([-0.42, 4.0, 0], [0.42, 4.0, 0], 0.025, 0.025, 4);
  for (const s of [1, -1]) {
    b.ink(0xfff1d6, S.lamp).shine([4.2, 3.1, 1.8]).loft([[0.09, 4.08], [0.21, 4.25], [0.14, 4.5]], 8, { x: s * 0.42 }).shine(null); // prettier-ignore
    b.ink(GREEN, S.steel).loft(
      [
        [0.23, 4.48],
        [0.01, 4.72],
      ],
      8,
      { x: s * 0.42 },
    );
  }
  b.loft([[0.06, 4.1], [0.01, 4.42]], 5); // prettier-ignore
};
const bollard = (b) => {
  b.ink(GREEN, S.steel).loft([[0.11, 0], [0.09, 0.08], [0.07, 0.7]], 8); // prettier-ignore
  b.ink(0xfff1d6, S.lamp).shine([2.8, 2.1, 1.2]).loft([[0.08, 0.7], [0.08, 0.88]], 8).shine(null); // prettier-ignore
  b.ink(GREEN, S.steel).loft([[0.12, 0.88], [0.1, 0.95], [0.01, 0.98]], 8); // prettier-ignore
};
// faces +x, 1.7 m long
const bench = (b) => {
  b.ink(0xffffff, S.smooth);
  for (let i = 0; i < 4; i++) b.box(-0.14 + i * 0.12, 0.43, 0, 0.1, 0.04, 1.7, 1, '');
  for (let i = 0; i < 3; i++)
    b.beam([-0.23 - i * 0.035, 0.58 + i * 0.13, -0.85], [-0.23 - i * 0.035, 0.58 + i * 0.13, 0.85], 0.03, 0.09);
  b.ink(0x2b2f2d, S.steel);
  for (const s of [1, -1]) b.beam([0.2, 0, s * 0.7], [0.2, 0.43, s * 0.7], 0.05).beam([-0.2, 0, s * 0.7], [-0.32, 0.9, s * 0.7], 0.05).beam([-0.2, 0.41, s * 0.7], [0.24, 0.41, s * 0.7], 0.05); // prettier-ignore
};
const bin = (b) => {
  for (const [z, c] of [[-0.34, 0x2f7a4a], [0, 0x2f66a0], [0.34, 0xd9a52a]]) b.ink(c, S.smooth).box(0, 0.1, z, 0.34, 0.72, 0.31).box(0, 0.82, z, 0.36, 0.14, 0.33, 0.8); // prettier-ignore
  b.ink(0x3a3d3c, S.steel).box(0, 0, 0, 0.3, 0.1, 1);
};
const signpost = (b) => {
  b.ink(0x3f5147, S.steel).rod([0, 0, -0.55], [0, 2, -0.55], 0.04, 0.04, 6).rod([0, 0, 0.55], [0, 2, 0.55], 0.04, 0.04, 6);
  b.ink(0x2e6b4a, S.smooth).box(0, 0.95, 0, 0.05, 0.95, 1.06, 1, '');
  b.ink(0xe9e6d8, S.smooth);
  for (const s of [1, -1]) {
    b.box(s * 0.03, 1.66, 0, 0.012, 0.1, 0.7, 1, '');
    for (let i = 0; i < 4; i++) b.box(s * 0.03, 1.5 - i * 0.12, 0.08, 0.012, 0.035, 0.62 - (i % 2) * 0.16, 1, '');
  }
};
// four metres of fence: a low wall, iron bars, a pillar at its start
const PANEL = 4;
const fence = (b) => {
  b.ink(0xdcd4c2, S.smooth)
    .box(PANEL / 2, 0, 0, PANEL, 0.55, 0.24)
    .box(0, 0, 0, 0.42, 2.15, 0.42)
    .box(0, 2.15, 0, 0.54, 0.12, 0.54);
  b.ink(0x2f4a3a, S.rail).quad([0.2, 0.55, 0], [PANEL - 0.2, 0.55, 0], [PANEL - 0.2, 1.95, 0], [0.2, 1.95, 0]);
  b.ink(0x2f4a3a, S.steel)
    .box(PANEL / 2, 1.82, 0, PANEL - 0.4, 0.05, 0.05, 1, '')
    .box(PANEL / 2, 0.62, 0, PANEL - 0.4, 0.05, 0.05, 1, '');
};
const mat = (b) => {
  b.ink(0xffffff, S.smooth).box(0, 0.012, 0, 2.2, 0.012, 1.7);
  b.ink(0xb98d55, S.lattice).box(0.5, 0.02, 0.3, 0.36, 0.24, 0.26).ink(0xb98d55, S.smooth).box(0.5, 0.02, 0.3, 0.33, 0.2, 0.23);
  b.ink(0xe9ebe8, S.smooth).loft([[0.12, 0.03], [0.13, 0.04], [0, 0.04]], 8, { x: -0.2, z: 0.1 }).ink(0x2f7fae, S.smooth).loft([[0.035, 0.03], [0.035, 0.2], [0.015, 0.24], [0.015, 0.27], [0, 0.27]], 6, { x: 0.1, z: -0.35 }); // prettier-ignore
};
// lotus: leaves on and above the water, buds and open flowers
const lotus = (b) => {
  const r = dice(11);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      d = 0.25 + Math.sqrt(i) * 0.33,
      x = cos(a) * d,
      z = sin(a) * d,
      q = 0.24 + r() * 0.2,
      y = i % 3 ? 0.03 : 0.25 + r() * 0.25;
    b.ink([0x3f6b2c, 0x4d7a34, 0x365f2a][i % 3], S.hedge).loft([[q, y + 0.05], [0.005, y - 0.01]], 8, { x, z }); // prettier-ignore
    if (y > 0.1) b.rod([x, -0.2, z], [x, y, z], 0.012, 0.012, 3);
  }
  for (let i = 0; i < 3; i++) {
    const x = cos(i * 2.1 + 1) * 0.6,
      z = sin(i * 2.1 + 1) * 0.6,
      y = 0.45 + i * 0.12,
      o = i ? 0.13 : 0.05;
    b.ink(0x4d7a34, S.hedge).rod([x, -0.2, z], [x, y, z], 0.012, 0.012, 3);
    b.ink([0xe58fb4, 0xf2d6e2, 0xe58fb4][i], S.smooth);
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * 2 * PI,
        e = [cos(t), sin(t)];
      b.tri([x - e[1] * 0.045, y + 0.07, z + e[0] * 0.045], [x + e[1] * 0.045, y + 0.07, z - e[0] * 0.045], [x + e[0] * o, y + 0.19, z + e[1] * o]); // prettier-ignore
      b.tri([x, y, z], [x + e[1] * 0.05, y + 0.08, z - e[0] * 0.05], [x - e[1] * 0.05, y + 0.08, z + e[0] * 0.05]);
    }
  }
};
// the same from further off: a few leaves flat on the water and a spot of pink
const pads = (b) => {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      d = 0.2 + Math.sqrt(i) * 0.42,
      x = cos(a) * d,
      z = sin(a) * d,
      q = 0.34 + (i % 3) * 0.07;
    b.ink([0x4a7a34, 0x5a8a40, 0x3f6b2c][i % 3], S.hedge).tri(
      [x - q, 0.1, z + q * 0.6],
      [x + q, 0.1, z + q * 0.6],
      [x, 0.1, z - q],
    );
    if (i === 2) b.ink(0xe58fb4, S.smooth).tri([x - 0.16, 0.5, z], [x + 0.16, 0.5, z], [x, 0.66, z - 0.1]);
  }
};
// a clump of canna lilies on the bank; the flowers take the tint
const canna = (b) => {
  const r = dice(3);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      d = 0.1 + r() * 0.45,
      h = 0.5 + r() * 0.55,
      x = cos(a) * d,
      z = sin(a) * d,
      o = 0.22 + r() * 0.3,
      w = 0.075 + r() * 0.04,
      e = [cos(a), sin(a)],
      P = (t, s) => [x + e[0] * o * t * t - e[1] * s * w, h * (t < 1 ? t * 1.15 : 1), z + e[1] * o * t * t + e[0] * s * w];
    b.ink([0x4a7a30, 0x3a6626, 0x5c8a38][i % 3], S.hedge);
    b.quad(P(0, 0.2), P(0, -0.2), P(0.55, -1), P(0.55, 1)).tri(P(0.55, 1), P(0.55, -1), P(1, 0));
    if (i % 3) continue;
    b.ink(0x4a7a30, S.hedge)
      .rod([x, 0, z], [x, h + 0.3, z], 0.012, 0.01, 3)
      .ink(0xffffff, S.smooth);
    for (let k = 0; k < 4; k++) b.tri([x, h + 0.2 + k * 0.05, z], [x + cos(k * 1.7) * 0.11, h + 0.32 + k * 0.05, z + sin(k * 1.7) * 0.11], [x + cos(k * 1.7 + 0.9) * 0.09, h + 0.36 + k * 0.05, z + sin(k * 1.7 + 0.9) * 0.09]); // prettier-ignore
  }
};
let coarse;
const waters = () => (coarse ??= shoreline().map((R) => R.filter((_, i) => i % 3 === 0)));
export const wet = (x, y) => waters().reduce((c, R) => (inside(R, x, y) ? !c : c), false);
export const shore = (x, y) => waters().reduce((d, R) => min(d, edge(R, x, y)), 1e9);
const W = [1, 1, 1];
export function* furnish(small) {
  const lamps = lights(),
    seats = rows(PLAN.SEATS),
    r = dice(5),
    tall = [],
    low = [],
    bins = [],
    signs = [];
  for (const [x, y, k] of lamps) (k ? low : tall).push(x, y, level(x, y), r() * 6.28, 1, ...W);
  new Copies(model(lampPost), tall, { reach: 230, name: 'lamps' });
  new Copies(model(bollard), low, { reach: 120, name: 'path lights' });
  const S_ = [];
  seats.forEach(([x, y, a], i) => {
    S_.push(x, y, level(x, y), rad(a), 1, ...[[0.16, 0.085, 0.045], [0.10, 0.17, 0.10], [0.2, 0.12, 0.07]][i % 3]); // prettier-ignore
    if (i % 5 === 0) bins.push(x - sin(rad(a)) * 1.7, y + cos(rad(a)) * 1.7, level(x, y), rad(a), 1, ...W);
    if (i % 17 === 3) signs.push(x + sin(rad(a)) * 2.2, y - cos(rad(a)) * 2.2, level(x, y), rad(a), 1, ...W);
  });
  new Copies(model(bench), S_, { reach: 150, name: 'seats' });
  new Copies(model(bin), bins, { reach: 130, name: 'bins' });
  new Copies(model(signpost), signs, { reach: 140, name: 'signs' });
  yield;
  // the fence, open at the gates and where a road runs through
  const gaps = rows(PLAN.GAPS),
    F = [],
    P = read(PLAN.PARK[0]);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.max(1, Math.round(l / PANEL)),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let k = 0; k < n; k++) {
      const x = p[0] + ((q[0] - p[0]) * k) / n,
        y = p[1] + ((q[1] - p[1]) * k) / n,
        mx = x + cos(a) * 2,
        my = y + sin(a) * 2;
      if (
        l < 2 ||
        GATES.some(([u, v, , w]) => hypot(mx - u, my - v) < w / 2 + 6.5) ||
        gaps.some(([u, v]) => hypot(mx - u, my - v) < 1) ||
        wet(mx, my)
      )
        continue;
      F.push(x, y, 0, a, l / n / PANEL, ...W);
    }
  });
  new Copies(model(fence), F, { reach: 260, name: 'fence' });
  yield;
  // lotus pond, and lilies along the quiet canal
  const L = [];
  for (let i = 0; i < (small ? 120 : 300); i++) {
    const a = r() * 6.28,
      d = Math.sqrt(0.2 + 0.8 * r()) * 25,
      x = 1161.7 + cos(a) * d,
      y = -1608.4 + sin(a) * d;
    if (wet(x, y) && shore(x, y) > 2.9 && Math.sin(x * 0.31) + cos(y * 0.27) > -0.75)
      L.push(x, y, -1.62, r() * 6.28, 0.8 + r() * 0.7, ...W);
  }
  for (const R of waters().slice(1, 3))
    along([...R, R[0]], 9, (x, y, a, d) => {
      if (Math.sin(d * 0.013) < 0.72) return;
      const o = 3 + r() * 1.6,
        u = x - sin(a) * o,
        v = y + cos(a) * o;
      if (wet(u, v)) L.push(u, v, -1.62, r() * 6.28, 0.7 + r() * 0.6, ...W);
    });
  yield;
  const C = [];
  for (const R of shoreline())
    along([...R, R[0]], small ? 9 : 4.6, (x, y, a, d) => {
      // in drifts, more of them where the shore turns
      if (Math.sin(d * 0.045) + Math.sin(d * 0.017 + 2) < 0.35) return;
      const o = -0.5 + r() * 1.1,
        u = x - sin(a) * o,
        v = y + cos(a) * o,
        k = Math.floor(d / 60) % 4;
      if (level(u, v) > 0.05) return;
      C.push(u, v, o > 0 ? -0.62 * o : 0, r() * 6.28, 0.75 + r() * 0.6, ...[[0.62, 0.05, 0.02], [0.72, 0.42, 0.03], [0.68, 0.18, 0.02], [0.6, 0.16, 0.28]][k]); // prettier-ignore
    });
  yield;
  new Copies(model(canna), C, { reach: 130, name: 'cannas' });
  new Copies(model(lotus), L, { reach: 70, shade: false, name: 'lotus' });
  new Copies(model(pads), L, { reach: 560, from: 62, shade: false, name: 'lotus far' });
  return { seats };
}
export { model, mat };
