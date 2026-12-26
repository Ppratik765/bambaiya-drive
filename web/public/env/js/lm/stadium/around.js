// The neighbours in the sports complex: the round Indoor Stadium Huamark of 1966, the open cycling track, the swimming training centre
// under its shallow vault and the canopy over the skate park. Always drawn; plain blocks stand in for the rest until the hero kit builds them (blocks.js).
import { T } from './skin.js';
import { inset } from '../oldtown/mk.js';
import { FEET } from './feet.js';
const TAU = Math.PI * 2,
  WHITE = 0xd6d2c7,
  CONC = 0xa8a196;
export const DOME = [10031, 1507, 55];
const P3 = (p, y) => [p[0], y, -p[1]];
const wall = (m, a, b, y0, y1, u = 0) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  m.poly([P3(a, y0), P3(b, y0), P3(b, y1), P3(a, y1)], [[u, 0], [u + l, 0], [u + l, y1 - y0], [u, y1 - y0]]); // prettier-ignore
  return u + l;
};
const round = (m, P, y0, y1) => {
  let u = 0;
  P.forEach((p, i) => (u = wall(m, p, P[(i + 1) % P.length], y0, y1, u)));
};
export function indoor(m) {
  const [x, y, R] = DOME,
    N = 32,
    at = (a, r, h) => [x + Math.cos(a) * r, h, -(y + Math.sin(a) * r)];
  m.at(0, 0, 0);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      b = ((i + 1) / N) * TAU,
      L = (TAU / N) * R;
    // ground floor in the shade, a band of windows, a deep concrete ring beam
    m.ink(CONC, T.under).panel(L, 0);
    m.poly([at(a, R - 4, 0), at(b, R - 4, 0), at(b, R - 4, 5), at(a, R - 4, 5)], [[i * L, 0], [i * L + L, 0], [i * L + L, 5], [i * L, 5]]); // prettier-ignore
    m.ink(WHITE, T.concrete).panel(0, 0).flood(0.3, 2, 14);
    m.poly([at(a, R - 1, 4.6), at(b, R - 1, 4.6), at(b, R - 1, 6.4), at(a, R - 1, 6.4)]);
    m.flood(0);
    m.poly([at(a, R - 4.2, 6.4), at(b, R - 4.2, 6.4), at(b, R - 1, 6.4), at(a, R - 1, 6.4)]);
    m.ink(0x86837a, T.glass).panel(L / 3, 4.4);
    m.poly([at(a, R - 4, 6.4), at(b, R - 4, 6.4), at(b, R - 2.6, 10.8), at(a, R - 2.6, 10.8)], [[i * L, 0], [i * L + L, 0], [i * L + L, 4.4], [i * L, 4.4]]); // prettier-ignore
    m.ink(WHITE, T.concrete).panel(0, 0);
    m.poly([at(a, R + 0.4, 10.6), at(b, R + 0.4, 10.6), at(b, R + 0.9, 13), at(a, R + 0.9, 13)]);
    m.poly([at(a, R - 3, 10.6), at(b, R - 3, 10.6), at(b, R + 0.4, 10.6), at(a, R + 0.4, 10.6)]);
    m.poly([at(a, R + 0.9, 13), at(b, R + 0.9, 13), at(b, R - 0.6, 13), at(a, R - 0.6, 13)]);
    m.poly([at(a, R - 0.6, 12.2), at(b, R - 0.6, 12.2), at(b, R - 0.6, 13), at(a, R - 0.6, 13)]);
    // the roof: a shallow dish turned over, in radial sheets
    const D = [[R - 0.6, 12.3], [42, 15.8], [27, 19], [9, 21.2]]; // prettier-ignore
    for (let k = 1; k < D.length; k++) {
      const [r0, h0] = D[k - 1],
        [r1, h1] = D[k];
      m.ink(0xa9beb2, T.sheet).panel(L / 5, 0);
      m.poly([at(a, r0, h0), at(b, r0, h0), at(b, r1, h1), at(a, r1, h1)], [[i * L, r0], [i * L + L, r0], [i * L + L, r1], [i * L, r1]]); // prettier-ignore
    }
    m.ink(0x8a8f8c, T.louvre).panel(0.4, 0);
    m.poly(
      [at(a, 9, 21.2), at(b, 9, 21.2), at(b, 9, 23), at(a, 9, 23)],
      [
        [0, 0],
        [1, 0],
        [1, 1.8],
        [0, 1.8],
      ],
    );
    m.ink(0xb9c8bf, T.sheet).panel(1, 0);
    m.poly(
      [at(a, 9.8, 23), at(b, 9.8, 23), at(b, 0.01, 25), at(a, 0.01, 25)],
      [
        [i, 0],
        [i + 1, 0],
        [i + 1, 9],
        [i, 9],
      ],
    );
    // a raking rib at every bay, thick at the foot
    m.ink(WHITE, T.concrete).panel(0, 0).flood(0.5, 0, 9);
    const e = 0.34 / R;
    for (const s of [-1, 1]) m.poly([at(a + s * e, R - 3.4, 0), at(a + s * e, R + 2.6, 0), at(a + s * e, R + 1.1, 12.8), at(a + s * e, R - 0.4, 12.8)]); // prettier-ignore
    m.poly([at(a - e, R + 2.6, 0), at(a + e, R + 2.6, 0), at(a + e, R + 1.1, 12.8), at(a - e, R + 1.1, 12.8)]);
    m.flood(0);
  }
  // the wings: a fan in the north, one in the south-west, the round lobby in the south, the stepped front in the east
  const wing = (P, h, glass = 0x8d897f) => {
    m.at(0, 0, 0);
    m.ink(glass, T.glass).panel(3.4, 3.5);
    round(m, P, 0, h);
    m.ink(WHITE, T.concrete).panel(0, 0);
    const Q = inset(P, -0.5),
      I = inset(P, -0.1),
      c = [0, 1].map((i) => P.reduce((s, p) => s + p[i], 0) / P.length);
    round(m, Q, h, h + 1);
    round(m, I, h + 0.45, h + 1);
    m.flat(Q, h + 1, [I]).flat(Q, h);
    m.ink(0x9b978c, T.concrete).flat(I, h + 0.45);
    for (let i = 0; i < 4; i++) m.at(c[0] + ((i * 7) % 5) * 2 - 4, c[1] + ((i * 3) % 4) * 2 - 3, i, h + 0.45).ink(0xb4b6b3, i % 2 ? T.louvre : T.plain).panel(0.2, 0).box(0, 0, 0, 2.4, 1.3, 1.5); // prettier-ignore
    m.at(0, 0, 0);
  };
  wing([[10003,1555],[10041,1561],[10044,1582],[10030,1584],[10015,1583],[10002,1580],[9991,1575]], 8.4); // prettier-ignore
  wing([[9982,1486],[9957,1480],[9961,1471],[9970,1458],[9979,1450],[9996,1439],[10006,1457]], 8.4); // prettier-ignore
  wing(Array.from({ length: 22 }, (_, i) => [10037.5 + Math.cos((i / 22) * TAU) * 16.5, 1439 + Math.sin((i / 22) * TAU) * 16.5]), 9.2); // prettier-ignore
  wing([[10068,1467],[10086,1465],[10088,1470],[10092,1474],[10093,1478],[10096,1482],[10098,1488],[10100,1493],[10099,1495],[10084,1499]], 5.6); // prettier-ignore
}
// The front of the lobby, seen from close by: fins between its windows, a sunshade half way up, doors under a thin canopy, steps and lamps
export function porch(m) {
  const [x, y] = [10037.5, 1439],
    R = 16.5,
    N = 22,
    DOOR = [15, 16, 17]; // these sides of the drum look south
  for (let i = 0; i < N; i++) {
    const p = (k) => [x + Math.cos((k / N) * TAU) * R, y + Math.sin((k / N) * TAU) * R],
      [a, b] = [p(i), p(i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      door = DOOR.includes(i);
    m.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])); // +z looks out
    m.ink(WHITE, T.concrete).panel(0, 0).flood(0.5, 0, 9);
    for (let k = 0; k < 3; k++) m.box(-l / 2 + (k * l) / 3, door ? 4.3 : 0, 0.24, 0.13, door ? 4.9 : 9.2, 0.5, 1, { lid: false });
    m.box(0, 4.2, 0.5, l + 0.3, 0.16, 1.05, 1, { bottom: true });
    if (!door) m.ink(0x8a8378, T.concrete).box(0, 0, 0.12, l, 0.75, 0.3);
    else {
      // two pairs of doors: a lit hall behind the glass, steel frames, bars to push
      m.flood(0).ink(0x6d6a62, T.glass).panel(l / 2, 3.4).poly([[-l / 2, 0.3, 0.1], [l / 2, 0.3, 0.1], [l / 2, 3.4, 0.1], [-l / 2, 3.4, 0.1]], [[0, 0], [l, 0], [l, 3.1], [0, 3.1]]); // prettier-ignore
      m.ink(0x9aa0a2, T.plain).panel(0, 0);
      for (let k = 0; k <= 4; k++) m.box(-l / 2 + (k * l) / 4, 0.3, 0.14, 0.07, 3.1, 0.08, 1, { lid: false });
      for (const h of [2.55, 3.36]) m.box(0, h, 0.14, l, 0.07, 0.08);
      for (let k = 0; k < 4; k++) m.box(-l / 2 + ((k + 0.5) * l) / 4 + (k % 2 ? -0.42 : 0.42), 0.95, 0.22, 0.04, 0.7, 0.04);
    }
  }
  // canopy on six posts, light in its underside; three broad steps, two ramps of planting
  m.at(x + 0.1, y - R - 2.3, 0).flood(0.6, 0, 6);
  m.ink(WHITE, T.concrete).panel(0, 0);
  m.box(0, 3.62, 0, 17, 0.28, 6.2, 1, { bottom: true });
  for (const u of [-7.8, -4.7, -1.6, 1.6, 4.7, 7.8]) m.rod([u, 0.2, 2.6], [u, 3.62, 2.6], 0.13, 0.13, 8);
  m.flood(0).ink(0xffe2b4, T.lamp, [40, 255, 0]);
  for (let u = -7; u < 7.5; u += 2.8) for (const z of [-1.4, 1.2]) m.poly([[u - 0.16, 3.61, z - 0.16], [u + 0.16, 3.61, z - 0.16], [u + 0.16, 3.61, z + 0.16], [u - 0.16, 3.61, z + 0.16]]); // prettier-ignore
  m.ink(0xb5ada0, T.concrete);
  for (let i = 0; i < 3; i++) m.box(0, 0.05, 0.6, 16.4 - i * 0.7, 0.1 * (i + 1), 7.6 - i * 0.7);
  for (const s of [-1, 1]) {
    m.ink(0xa39b8d, T.concrete).box(s * 10.4, 0.05, 1.4, 3.4, 0.6, 2.2);
    for (let i = 0; i < 16; i++)
      m.ink(i % 3 ? 0x2c4a1f : 0x3a5c28, T.plain).ball(
        s * 10.4 - 1.5 + ((i * 7) % 16) * 0.2,
        0.72 + (i % 3) * 0.1,
        0.55 + ((i * 5) % 7) * 0.27,
        0.3 + (i % 4) * 0.04,
        8,
        0.85,
      );
  }
  m.at(0, 0, 0);
}
// ---- the cycling track: 333 metres, 8 wide ----
export const VELO = { at: [10274.6, 1541.2], turn: 0.115, half: 25, r: 37.1, w: 8 };
const oval = (r, u) => {
  // u in 0 .. 1 round an oval of radius r; local x across, y along
  const L = VELO.half * 2,
    B = Math.PI * r,
    T0 = 2 * L + 2 * B;
  let s = u * T0;
  if (s < L) return [r, -VELO.half + s, 0];
  s -= L;
  if (s < B) return [Math.cos(s / r) * r, VELO.half + Math.sin(s / r) * r, Math.sin(s / r)];
  s -= B;
  if (s < L) return [-r, VELO.half - s, 0];
  s -= L;
  return [-Math.cos(s / r) * r, -VELO.half - Math.sin(s / r) * r, Math.sin(s / r)];
};
export function velodrome(m) {
  const { at, turn, r, w } = VELO,
    N = 72,
    S = 333.3;
  m.at(at[0], at[1], turn);
  // the same share of the inner line for every radius, so that the sections stay square to it
  const sec = (u) => {
    const [x, y, b] = oval(r, u),
      k = Math.max(-VELO.half, Math.min(VELO.half, y)),
      l = Math.hypot(x, y - k),
      n = [x / l, (y - k) / l],
      bank = 0.16 + 0.47 * Math.pow(b, 0.8);
    return { p: (d, h) => [x + n[0] * d, h, -(y + n[1] * d)], bank };
  };
  for (let i = 0; i < N; i++) {
    const a = sec(i / N),
      b = sec((i + 1) / N),
      ua = (i / N) * S,
      ub = ((i + 1) / N) * S,
      ha = Math.sin(a.bank) * w,
      hb = Math.sin(b.bank) * w,
      wa = Math.cos(a.bank) * w,
      wb = Math.cos(b.bank) * w;
    m.ink(0xb0a99c, T.bank).panel(0, 0);
    m.poly(
      [a.p(0, 0.08), b.p(0, 0.08), b.p(wb, hb + 0.08), a.p(wa, ha + 0.08)],
      [
        [ua, 0],
        [ub, 0],
        [ub, w],
        [ua, w],
      ],
    );
    m.ink(CONC, T.concrete).panel(0, 0);
    m.poly([a.p(wa, ha + 0.08), b.p(wb, hb + 0.08), b.p(wb + 2.4, hb + 0.08), a.p(wa + 2.4, ha + 0.08)]);
    m.poly([a.p(wa + 2.4, ha + 0.08), b.p(wb + 2.4, hb + 0.08), b.p(wb + 2.7, 0), a.p(wa + 2.7, 0)]);
    m.ink(0xd8dadb, T.net).panel(0.5, 0.12);
    const l = S / N;
    m.poly([a.p(wa + 0.1, ha), b.p(wb + 0.1, hb), b.p(wb + 0.1, hb + 1.1), a.p(wa + 0.1, ha + 1.1)], [[0, 0], [l, 0], [l, 1.1], [0, 1.1]]); // prettier-ignore
  }
  // the little grandstand on the west straight
  m.push()
    .move(-(r + w + 6.6), 0, 0)
    .turn(Math.PI / 2); // x along the straight, z away from the track
  for (let i = 0; i < 7; i++) {
    m.ink(CONC, T.concrete).panel(0, 0).box(0, 0, 2.6 - i * 0.8, 44, 2 + i * 0.42, 0.8); // prettier-ignore
    m.ink([0x2f5b9e, 0xb23a33][(i / 4) | 0], T.plain).box(0, 2 + i * 0.42 + 0.3, 2.45 - i * 0.8, 43, 0.12, 0.34);
  }
  for (let i = 0; i <= 6; i++) m.ink(0xb9bdbf, T.plain).box(-21 + i * 7, 0, -3.4, 0.3, 9.2, 0.4).rod([-21 + i * 7, 8.8, -3.4], [-21 + i * 7, 10, 3.6], 0.14, 0.1, 5); // prettier-ignore
  m.ink(0x7fa3b8, T.sheet).panel(0.9, 0);
  m.poly(
    [
      [-23, 9, -4.6],
      [23, 9, -4.6],
      [23, 10.4, 4.4],
      [-23, 10.4, 4.4],
    ],
    [
      [0, 0],
      [46, 0],
      [46, 9],
      [0, 9],
    ],
  );
  m.pop().at(0, 0, 0);
}
// ---- the swimming training centre: glass below, one shallow vault above, both ends bowed ----
export function pool(m) {
  const SW = [10078.8, 1223.4],
    SE = [10139.3, 1231.1],
    NW = [10067.2, 1306.6],
    NE = [10128.2, 1313.9],
    mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // s across, -1 .. 1; t from south to north, 0 .. 1; o: overhang
  const at = (s, t, o = 0) => {
    const k = (s * (1 + o / 31) + 1) / 2,
      a = mix(SW, SE, k),
      b = mix(NW, NE, k),
      d = [(b[0] - a[0]) / 83, (b[1] - a[1]) / 83],
      f = 10.5 * (1 - s * s) + o;
    return mix([a[0] - d[0] * f, a[1] - d[1] * f], [b[0] + d[0] * f, b[1] + d[1] * f], t);
  };
  const top = (s) => 8.6 + 5.9 * (1 - s * s) ** 0.9,
    A = 12,
    B = 6;
  m.at(0, 0, 0);
  for (let i = 0; i < A; i++) {
    const s = -1 + (2 * i) / A,
      e = s + 2 / A,
      u = s * 31,
      v = e * 31;
    for (let j = 0; j < B; j++) {
      const t = j / B,
        w = (j + 1) / B;
      m.ink(0xc4d2d6, T.sheet).panel(1.03, 0);
      m.poly([P3(at(s, t, 1.6), top(s)), P3(at(e, t, 1.6), top(e)), P3(at(e, w, 1.6), top(e)), P3(at(s, w, 1.6), top(s))], [[u, t * 100], [v, t * 100], [v, w * 100], [u, w * 100]]); // prettier-ignore
    }
    for (const t of [0, 1]) {
      const a = at(s, t),
        b = at(e, t),
        c = at(s, t, 1.6),
        d = at(e, t, 1.6);
      m.ink(0x9aa7a8, T.glass).panel(2.6, 3.6);
      m.poly(
        [P3(a, 0), P3(b, 0), P3(b, top(e) - 0.3), P3(a, top(s) - 0.3)],
        [
          [u, 0],
          [v, 0],
          [v, top(e)],
          [u, top(s)],
        ],
      );
      m.ink(WHITE, T.plain).poly([P3(c, top(s) - 0.7), P3(d, top(e) - 0.7), P3(d, top(e) + 0.1), P3(c, top(s) + 0.1)]);
    }
  }
  for (const s of [-1, 1]) {
    const a = at(s, 0),
      b = at(s, 1),
      n = 12;
    m.ink(0x9aa7a8, T.glass).panel(3.45, 4.1);
    wall(m, a, b, 0, 8.2);
    for (let i = 0; i <= n; i++) {
      const q = mix(a, b, i / n);
      m.at(q[0], q[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      m.ink(WHITE, T.concrete).box(0, 0, -s * 0.9, 0.5, 8.4, 1.6, 0.8);
    }
    m.at(0, 0, 0).ink(WHITE, T.plain);
    wall(m, at(s, 0, 1.6), at(s, 1, 1.6), 7.9, 8.7);
  }
}
// ---- the canopy of the skate park: one tilted roof on eight masts, ramps below ----
export function skate(m) {
  const a = 1.12;
  m.at(9722.5, 1360.5, a); // x along the longer side
  const w = 17,
    l = 27;
  m.ink(0xc9d3d2, T.sheet).panel(1.1, 0);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x0 = -l + (i * l) / 3,
        x1 = x0 + l / 3,
        h = (z) => 14 - 3.4 * (z / w) ** 2;
      for (let k = 0; k < 3; k++) {
        const z0 = (s * w * k) / 3,
          z1 = (s * w * (k + 1)) / 3;
        m.poly([[x0, h(z0), z0], [x1, h(z0), z0], [x1, h(z1), z1], [x0, h(z1), z1]], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); // prettier-ignore
      }
    }
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const x = -l + 3 + (i * (l * 2 - 6)) / 3;
      m.ink(0xd8573a, T.plain).rod([x, 0, s * 13], [x, 12, s * 13], 0.24, 0.18, 8);
      m.rod([x, 8.6, s * 13], [x, 13.6, s * 4], 0.11, 0.09, 5);
    }
  // quarter pipes at both ends, a box and a rail between them
  m.ink(0x9c978c, T.concrete).panel(1.2, 1.2);
  for (const s of [-1, 1])
    for (let k = 0; k < 6; k++) {
      const f = (q) => [s * (15 + q * 4), 2.6 * (1 - Math.sqrt(Math.max(0, 1 - q * q)))],
        [x0, y0] = f(k / 6),
        [x1, y1] = f((k + 1) / 6);
      m.poly([
        [x0, y0 + 0.05, 9],
        [x1, y1 + 0.05, 9],
        [x1, y1 + 0.05, -9],
        [x0, y0 + 0.05, -9],
      ]);
    }
  for (const s of [-1, 1]) m.box(s * 20.4, 0, 0, 2.8, 2.6, 18);
  m.box(0, 0, 3.5, 9, 0.9, 4, 0.7).box(-2, 0, -5.5, 7, 0.5, 1.6);
  m.at(0, 0, 0);
}
// plain blocks for the rest, seen until the kit has built them
export function blocks(m) {
  m.at(0, 0, 0);
  for (const id in FEET) {
    if (id === '4' || id === '18') continue;
    const { h, P } = FEET[id];
    m.ink(0xb9b4a8, T.glass).panel(3.6, 3.5);
    round(m, P, 0, h);
    m.ink(0xb4b1a8, T.concrete).panel(0, 0).flat(P, h);
  }
}
