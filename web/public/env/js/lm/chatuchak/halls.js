// Round the sheds: the plaza with its four halls and the round tent, the fish market, No. 11, Or Tor Kor and the malls.
// Every builder takes two meshes: F is always drawn, N holds what is only worth seeing from close by.
import { frame, W } from './plan.js';
import { S } from './skin.js';
import { PLACE, wide } from './signs.js';
const P = frame(1968, 6224, 3), // plaza
  A = frame(2085, 6385, 60), // fish market
  E11 = frame(1950, 6465, -1),
  O = frame(1787, 5829, 3),
  J = frame(1952, 6364, 1),
  X = frame(2122, 6312, 60.5),
  L = frame(1817, 6226, 1.5),
  M = frame(1990, 6115, 3);
const PLASTER = 0xcfc7b6;
// a board with a line of the sign sheet, h metres high, bottom at y, centred, looking to +z
export function sign(m, i, h, x, y, z, lit = 1, w = h * wide(i)) {
  m.ink(0xffffff, S.sign).panel(i, lit);
  return m.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [[0, 0], [1, 0], [1, 1], [0, 1]]); // prettier-ignore
}
// stands on the wall from p to q (plan points, the outside to the right): x runs along it from its middle, +z points out; gives its length
const wall = (m, p, q) => {
  m.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
  return Math.hypot(q[0] - p[0], q[1] - p[1]);
};
// A shed with n gables side by side, ridges along u (or along v when turned). hip: how far the ends slope in. vents: [from, to, half width, along ridge no.]
function hall(F, N, o) {
  const { f, u0, u1, v0, v1, n = 1, turned, eave = 6, rise = 2, roof, wall = PLASTER, hip = 0, vents = [], surf = S.sheet, bay = 5, over = 0.7, a = 0, second = 0x8a8f90 } = o; // prettier-ignore
  const w = (turned ? v1 - v0 : u1 - u0) / 2,
    d = (turned ? u1 - u0 : v1 - v0) / 2,
    put = (m) => m.at(...f((u0 + u1) / 2, (v0 + v1) / 2), f.a + (turned ? Math.PI / 2 : 0) + a);
  put(F);
  if (wall !== null) {
    F.ink(wall, S.hall).panel(bay, eave);
    F.poly(
      [
        [-w, 0, d],
        [w, 0, d],
        [w, eave, d],
        [-w, eave, d],
      ],
      [
        [0, 0],
        [2 * w, 0],
        [2 * w, eave],
        [0, eave],
      ],
    );
    F.poly(
      [
        [w, 0, -d],
        [-w, 0, -d],
        [-w, eave, -d],
        [w, eave, -d],
      ],
      [
        [0, 0],
        [2 * w, 0],
        [2 * w, eave],
        [0, eave],
      ],
    );
    F.poly(
      [
        [w, 0, d],
        [w, 0, -d],
        [w, eave, -d],
        [w, eave, d],
      ],
      [
        [0, 0],
        [2 * d, 0],
        [2 * d, eave],
        [0, eave],
      ],
    );
    F.poly(
      [
        [-w, 0, -d],
        [-w, 0, d],
        [-w, eave, d],
        [-w, eave, -d],
      ],
      [
        [0, 0],
        [2 * d, 0],
        [2 * d, eave],
        [0, eave],
      ],
    );
  }
  const p = d / n,
    l = w + over,
    sl = Math.hypot(p, rise),
    tone = (i) => (Array.isArray(roof) ? roof[i % roof.length] : roof);
  for (let i = 0; i < n; i++) {
    const z = d - p * (2 * i + 1),
      y = eave - 0.05,
      zf = z + p + (i ? 0 : over),
      zb = z - p - (i === n - 1 ? over : 0),
      yf = y - (i ? 0 : (over * rise) / p),
      yb = y - (i === n - 1 ? (over * rise) / p : 0);
    F.ink(tone(i), surf, second).panel(sl, (i * 0.37 + u0 * 0.013 + 7) % 1);
    F.poly([[-l, yf, zf], [l, yf, zf], [l - hip, y + rise, z], [-l + hip, y + rise, z]], [[-l, 0], [l, 0], [l - hip, sl], [hip - l, sl]]); // prettier-ignore
    F.poly([[l, yb, zb], [-l, yb, zb], [-l + hip, y + rise, z], [l - hip, y + rise, z]], [[-l, 0], [l, 0], [l - hip, sl], [hip - l, sl]]); // prettier-ignore
    if (hip) {
      F.poly([[l, yf, zf], [l, yb, zb], [l - hip, y + rise, z]]).poly([[-l, yb, zb], [-l, yf, zf], [-l + hip, y + rise, z]]); // prettier-ignore
    } else {
      F.ink(wall ?? PLASTER, S.paint).panel(0.1, 0);
      F.poly([[w, y, z + p], [w, y, z - p], [w, y + rise - 0.05, z]]).poly([[-w, y, z - p], [-w, y, z + p], [-w, y + rise - 0.05, z]]); // prettier-ignore
    }
    for (const [x0, x1, b = 1.4, only] of vents) {
      if (only !== undefined && only !== i) continue;
      const t = y + rise + 0.55,
        s = y + rise - (b * rise) / p;
      F.ink(0x2a2522, S.paint).panel(0.5, 0).poly([[x0, s, z + b], [x1, s, z + b], [x1, t, z + b], [x0, t, z + b]]); // prettier-ignore
      F.poly([
        [x1, s, z - b],
        [x0, s, z - b],
        [x0, t, z - b],
        [x1, t, z - b],
      ]);
      F.ink(tone(i), surf, second).panel(b * 1.1, 0.3);
      F.poly([[x0, t, z + b + 0.4], [x1, t, z + b + 0.4], [x1, t + 0.5, z], [x0, t + 0.5, z]]).poly([[x1, t, z - b - 0.4], [x0, t, z - b - 0.4], [x0, t + 0.5, z], [x1, t + 0.5, z]]); // prettier-ignore
    }
  }
  // gutters, and shutters along the walls
  put(N);
  if (wall === null) return;
  N.ink(0x8f8a80, S.steel).panel(0, 0);
  for (const s of [1, -1]) N.box(0, eave - 0.35, s * (d + over + 0.08), 2 * l, 0.16, 0.18);
  if (o.shops === false) return;
  for (const s of [1, -1]) {
    N.push().turn(s > 0 ? 0 : Math.PI);
    N.ink(0x8a867c, S.stall).panel(4, Math.min(3, eave * 0.5));
    const h = Math.min(3, eave * 0.5);
    N.poly([[-w, 0.1, d + 0.06], [w, 0.1, d + 0.06], [w, h, d + 0.06], [-w, h, d + 0.06]], [[0, 0], [2 * w, 0], [2 * w, h], [0, h]]); // prettier-ignore
    N.ink(0xb5b0a4, S.sheet, 0x9a5a40).panel(2, 0.4).poly([[-w, h - 0.1, d + 2], [w, h - 0.1, d + 2], [w, h + 0.5, d], [-w, h + 0.5, d]]); // prettier-ignore
    N.pop();
  }
}
function plaza(F, N) {
  const DARK = [0x4b443e, 0x403e3c, 0x524942, 0x413d38, 0x4d443d, 0x44403e],
    EVEN = [0x494536, 0x3f3f41, 0x4e4a3c, 0x443d3f, 0x4a4537];
  const q = { f: P, turned: true, eave: 6.4, rise: 1.5, wall: 0xb9b0a0, bay: 6.7, vents: [[-20, 20, 1.1]] };
  hall(F, N, { ...q, u0: -61, u1: 13.4, v0: 17, v1: 73, n: 11, roof: DARK });
  hall(F, N, { ...q, u0: 22, u1: 84, v0: 17, v1: 73, n: 9, roof: EVEN });
  hall(F, N, { ...q, u0: -61, u1: 13.4, v0: -50, v1: 7, n: 11, roof: DARK });
  hall(F, N, { ...q, u0: 21, u1: 52, v0: -52, v1: 7, n: 5, roof: EVEN });
  const walk = (o) => hall(F, N, { f: P, eave: 7.6, rise: 1.3, wall: null, ...o });
  walk({ u0: -63, u1: 9, v0: 8.4, v1: 15.4, roof: 0xd8c9b4 });
  walk({ u0: 34, u1: 81, v0: 8.4, v1: 14.6, roof: 0xd8c9b4 });
  walk({ u0: 14, u1: 22, v0: 25, v1: 73, roof: 0x9c9290, turned: true });
  walk({ u0: 13.6, u1: 21, v0: -53, v1: -2, roof: 0x9c9290, turned: true });
  // the front on the road: a long green roof with a gate in the middle
  hall(F, N, { f: P, u0: -77.5, u1: -67, v0: 11, v1: 73, turned: true, eave: 6.6, rise: 2.6, surf: S.clean, roof: [0x7d9c78], wall: 0xe4dcc6, second: 0x9ab08e }); // prettier-ignore
  hall(F, N, { f: P, u0: -77.5, u1: -67, v0: -41, v1: 9, turned: true, eave: 6.6, rise: 2.6, surf: S.clean, roof: [0x7d9c78], wall: 0xe4dcc6, second: 0x9ab08e }); // prettier-ignore
  hall(F, N, { f: P, u0: -77.8, u1: -61, v0: -49.5, v1: -42, eave: 7, rise: 1.6, roof: [0xe0d4bc], wall: 0xe4dcc6 });
  walk({ u0: -66.5, u1: -61, v0: -42, v1: 73, roof: 0xe0d2bc, turned: true, eave: 7, rise: 0.6 });
  hall(F, N, { f: P, u0: -80, u1: -66, v0: 6.5, v1: 13.5, eave: 9.4, rise: 2.4, surf: S.clean, roof: [0x93ad86], wall: 0xece4cf, shops: false }); // prettier-ignore
  for (const [k, i, h, y] of [
    [0, PLACE.plaza, 1.1, 7.4],
    [1, PLACE.plaza, 0.9, 5.2],
  ]) {
    const v = k ? -30 : 10;
    N.at(...P(-80.15, v), P.a - Math.PI / 2);
    sign(N, i, h, 0, y, 0.12, 1, k ? undefined : 6.6);
  }
  // the round tent where the walks cross: a pleated cone of dark cloth with pale ribs, open at the top
  const C = [21.5, 11.5],
    n = 32;
  F.at(...P(...C), P.a);
  for (let i = 0; i < n; i++) {
    const rib = i % 2,
      t = (k) => ((k - (k % 2 ? 0.6 : -0.6) * 0.5) / n) * 6.2832 * 1,
      a0 = t(i),
      a1 = t(i + 1),
      V = (a, r, y) => [Math.cos(a) * r, y, -Math.sin(a) * r];
    F.ink(rib ? 0xcdc9d0 : 0x5c5566, S.canvas).panel(0, 0);
    F.poly([V(a0, 13.2, 8.3), V(a1, 13.2, 8.3), V(a1, 6.6, 10.4), V(a0, 6.6, 10.4)]).poly([V(a0, 6.6, 10.4), V(a1, 6.6, 10.4), V(a1, 2.6, 13.4), V(a0, 2.6, 13.4)]); // prettier-ignore
  }
  F.ink(0x231f26, S.canvas).panel(0, 0).loft([[2.7, 13.3], [2.2, 14.1], [0.1, 15.4]], 12); // prettier-ignore
  N.at(...P(...C), P.a).ink(0xd8d4cc, S.steel);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.2832;
    N.rod([Math.cos(a) * 12.6, 0, Math.sin(a) * 12.6], [Math.cos(a) * 12.6, 8.4, Math.sin(a) * 12.6], 0.11, 0.09, 6);
  }
  N.rod([0, 0, 0], [0, 13.4, 0], 0.3, 0.2, 10);
  // blue awning in eleven bays along the southern road, with clear strips
  for (let i = 0; i < 14; i++) {
    const u0 = -81 + i * 11.1,
      u1 = u0 + 10.9,
      drop = 3.6 * ((u0 + 81) / 137),
      end = i === 0 || i > 11;
    F.at(...P((u0 + u1) / 2, -57.5 - Math.min(drop, 3.6)), P.a - 0.026);
    for (let k = 0; k < (end ? 1 : 5); k++) {
      const z = (t) => 6.6 - t * 13.2,
        [t0, t1] = end ? [0, 1] : [k / 5 + (k % 2 ? 0.05 : 0), (k + 1) / 5 - (k % 2 ? 0.05 : 0)],
        y = (t) => 5.2 + 1.9 * Math.abs(Math.sin(Math.PI * t)) ** 0.8;
      F.ink(k % 2 ? 0xc4c4ce : end ? 0x5a6c98 : 0x4b4f74, S.canvas).panel(0, 0);
      if (end)
        for (const [a, b] of [[0, 0.5], [0.5, 1]]) F.poly([[-5.45, y(a), z(a)], [5.45, y(a), z(a)], [5.45, y(b), z(b)], [-5.45, y(b), z(b)]]); // prettier-ignore
      else
        F.poly([
          [-5.45, y(t0), z(t0)],
          [5.45, y(t0), z(t0)],
          [5.45, y(t1), z(t1)],
          [-5.45, y(t1), z(t1)],
        ]);
    }
    N.at(...P((u0 + u1) / 2, -57.5 - Math.min(drop, 3.6)), P.a - 0.026).ink(0x6e6c78, S.steel);
    for (const z of [6.4, -6.4]) N.rod([-5.4, 0, z], [-5.4, 5.3, z], 0.07, 0.07, 6);
    N.wire(
      [
        [-5.4, 5.2, 6.5],
        [-5.4, 7, 2],
        [-5.4, 7, -2],
        [-5.4, 5.2, -6.5],
      ],
      0.06,
      4,
    );
  }
}
function lowHouses(F, N) {
  const R = [0x5a504a, 0x514a48, 0x635850];
  hall(F, N, { f: M, u0: -99, u1: -32, v0: 24.5, v1: 41, n: 3, eave: 4.6, rise: 1.5, roof: R, vents: [[-30, 30, 0.9]] });
  hall(F, N, { f: M, u0: -20, u1: 54, v0: 21.5, v1: 38, n: 3, eave: 4.6, rise: 1.5, roof: R, vents: [[-34, 34, 0.9]] });
  hall(F, N, { f: M, u0: -31.5, u1: -20.5, v0: 24, v1: 34, eave: 6, rise: 0.4, roof: [0xe9e2d2], wall: 0xe6dfcf });
  // greenhouse-grey roof, the red one, and the cream blocks by the road
  hall(F, N, { f: M, u0: -49, u1: 18, v0: 8.5, v1: 20.5, eave: 6.6, rise: 2.2, hip: 5, roof: [0xaaa497], wall: 0xc9c2b2 });
  hall(F, N, {
    f: M,
    u0: -49.5,
    u1: 28,
    v0: -21,
    v1: -8,
    eave: 5.2,
    rise: 2,
    roof: [0xc06a66],
    second: 0xa84440,
    wall: 0xd9cdb8,
  });
  hall(F, N, { f: M, u0: -99, u1: -52, v0: 16.5, v1: 25.5, eave: 5.4, rise: 1.2, roof: [0xe6ddca] });
  hall(F, N, { f: M, u0: -79.5, u1: -61, v0: -9, v1: 8, eave: 7.2, rise: 0.5, roof: [0xeee6d6] });
  hall(F, N, { f: M, u0: -74, u1: -59.5, v0: -21, v1: -12.5, eave: 5, rise: 0.6, roof: [0xefeadc] });
  hall(F, N, { f: M, u0: 54, u1: 64, v0: 27.5, v1: 37, eave: 5, rise: 0.5, roof: [0xd9d0bf] });
  hall(F, N, { f: M, u0: 40, u1: 49, v0: 3, v1: 13, eave: 4.6, rise: 1.4, hip: 4, roof: [0xd8cdb8], a: -0.5 });
  // the southern end of Kamphaeng Phet 2 Road
  const K = frame(1914, 5982, 2);
  hall(F, N, { f: K, u0: -16, u1: 17, v0: -13.5, v1: 15.5, n: 2, eave: 7.4, rise: 1.6, roof: [0xb0a08a, 0x9d9488] });
  hall(F, N, { f: K, u0: -16.5, u1: 16, v0: -38, v1: -17, n: 2, eave: 8.6, rise: 1.6, roof: [0xd8ccb8, 0xe2d8c6] });
}
function fish(F, N) {
  const D = 0x5c524c;
  hall(F, N, { f: A, u0: 1, u1: 40, v0: -26.5, v1: -1, eave: 7, rise: 3.2, hip: 11, roof: [0x7c6a5e], second: 0x8d5a48, vents: [[-9, 9, 2.8]] }); // prettier-ignore
  hall(F, N, { f: A, u0: -48, u1: -5, v0: -23.5, v1: 1, eave: 8, rise: 0.6, roof: [0xb8aa9c] });
  hall(F, N, { f: A, u0: -91, u1: -53, v0: -27, v1: -1, eave: 7, rise: 3.2, hip: 11, roof: [0x685850], second: 0x8d5a48, vents: [[-9, 9, 2.8]] }); // prettier-ignore
  hall(F, N, { f: A, u0: -79, u1: -54, v0: 3, v1: 27, n: 2, eave: 6.4, rise: 1.8, roof: [D, 0x544c48], vents: [[-8, 8, 2]] });
  hall(F, N, { f: A, u0: -40, u1: 0, v0: 16, v1: 45, n: 2, eave: 7, rise: 2, a: 0.46, roof: [D, 0x675a52], vents: [[-15, 15, 2.2]] }); // prettier-ignore
  hall(F, N, { f: A, u0: -9, u1: 3, v0: 9, v1: 25, eave: 5, rise: 0.8, a: 0.46, roof: [0xc79a72] });
  hall(F, N, { f: A, u0: -8, u1: 38, v0: 20, v1: 49, n: 2, eave: 7, rise: 2, a: -1.05, roof: [0x5f5650, 0x57504e], vents: [[-15, 15, 2.2]] }); // prettier-ignore
  // the pale saw-tooth hall in the corner by the park
  const H = frame(2229, 6431, 84);
  hall(F, N, { f: H, u0: -31, u1: 31, v0: -26, v1: 29, n: 4, turned: true, eave: 8, rise: 1.8, roof: [0xcfc5b4, 0xc4baaa, 0xd8cebd, 0xcac0b0], vents: [[-16, 16, 1.3]] }); // prettier-ignore
  N.at(...A(20, -27.4), A.a);
  sign(N, PLACE.fish, 1.1, 0, 4.6, 0.3);
}
function eleven(F, N) {
  const c = [0xe0d3bd, 0xd4c6ae, 0xe6d9c4, 0xdccdb6];
  hall(F, N, { f: E11, surf: S.clean, u0: -54, u1: 14, v0: -21, v1: 22, n: 5, eave: 8.4, rise: 1.7, roof: c, vents: [] });
  hall(F, N, { f: E11, surf: S.clean, u0: 14.4, u1: 49, v0: -25, v1: 17, n: 5, eave: 8.7, rise: 1.7, roof: c });
  hall(F, N, {
    f: E11,
    surf: S.clean,
    u0: 50,
    u1: 59,
    v0: -26,
    v1: 14,
    turned: true,
    eave: 8,
    rise: 0.8,
    roof: [0x5b5552],
    a: -0.05,
  });
  hall(F, N, {
    f: E11,
    surf: S.clean,
    u0: -71.5,
    u1: -55,
    v0: 4,
    v1: 27,
    eave: 9.5,
    rise: 0.4,
    roof: [0xf4f1ea],
    wall: 0xe9e4d8,
  });
  hall(F, N, { f: E11, surf: S.clean, u0: -71, u1: -55, v0: -19, v1: 1, eave: 6, rise: 1.8, roof: [0x7d5c52] });
}
function orTorKor(F, N) {
  // a low flat roof all round, painted green, and the vaulted hall standing out of it
  F.at(...O(0, 0), O.a);
  const slab = (m, u0, u1, v0, v1, y0, y1, c, s = S.paint) => m.ink(c, s, 0x5f9a8c).panel(6, y1 - y0).box((u0 + u1) / 2, y0, -(v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0); // prettier-ignore
  slab(F, -56, 42, -23, 26, 0, 6.6, 0xe6e2d4, S.hall);
  F.ink(0x5f9a8e, S.paint)
    .panel(0.2, 0)
    .poly([
      [-56, 6.7, 23],
      [42, 6.7, 23],
      [42, 6.7, -26],
      [-56, 6.7, -26],
    ]);
  const arc = (v0, v1, y0, h, k) =>
    Array.from({ length: k + 1 }, (_, i) => [v0 + ((v1 - v0) * i) / k, y0 + h * Math.abs(Math.sin((i / k) * Math.PI)) ** 0.75]);
  const vault = (v0, v1, y0, h, u0, u1, k) => {
    const Q = arc(v0, v1, y0, h, k);
    let up = 0;
    F.ink(0xcbbfb2, S.clean, 0xc4b6a8);
    for (let i = 1; i <= k; i++) {
      const [a, b] = [Q[i - 1], Q[i]],
        w = Math.hypot(b[0] - a[0], b[1] - a[1]);
      F.panel(Math.abs(v1 - v0), 0.4).poly([[u0, a[1], -a[0]], [u1, a[1], -a[0]], [u1, b[1], -b[0]], [u0, b[1], -b[0]]], [[u0, up], [u1, up], [u1, up + w], [u0, up + w]]); // prettier-ignore
      up += w;
    }
    F.ink(0x8fb0a6, S.glass).panel(1, 1);
    F.poly([[u1, y0, -v0], ...Q.slice(1, -1).map(([v, y]) => [u1, y, -v]), [u1, y0, -v1]]);
    F.poly([[u0, y0, -v1], ...Q.slice(1, -1).reverse().map(([v, y]) => [u0, y, -v]), [u0, y0, -v0]]); // prettier-ignore
  };
  F.ink(0xdcd6c8, S.hall).panel(4, 3).box(-7, 6.7, -1.5, 86, 2.6, 30, 1, { lid: false });
  vault(-14.6, 17, 9.2, 5.4, -50.6, 37, 8);
  vault(-14, 6.5, 10.6, 4.6, -42, 30, 6);
  slab(F, 43, 62, -20, 25, 0, 8.6, 0xe2dccd, S.hall);
  slab(F, -56, 48, -28, -23, 4.2, 4.9, 0xe9e2d4);
  slab(F, -58, 62, 26, 28, 4.4, 4.9, 0xe9e2d4);
  N.at(...O(0, 0), O.a);
  N.ink(0xe9e6da, S.paint).panel(0.7, 0);
  for (let u = -54; u < 48; u += 6) for (const v of [-27.4, 27.4]) N.box(u, 0, -v, 0.4, 4.4, 0.4);
  sign(N, PLACE.otk, 1.5, 0, 5, 28.1);
  N.push().turn(Math.PI);
  sign(N, PLACE.otk, 1.5, 0, 5, 28.1);
  N.pop();
}
// long mall: podium of concrete, a storey-high name, glazed corners
function mallJJ(F, N) {
  const foot = [
    [1881.9, 6415.6],
    [1888.1, 6309],
    [2017.9, 6312.5],
    [2012.6, 6418],
  ];
  F.at(0, 0).ink(0xd2c8b8, S.hall).panel(8, 15).prism(foot, 0, 15.4, { lid: false });
  F.ink(0x8d8072, S.paint).panel(0, 0).flat(foot, 14.8);
  F.ink(0xefe7d6, S.paint).panel(0.6, 0);
  // the raised hall with its field of solar panels
  F.at(...J(3, 1), J.a);
  F.ink(0xe6dcc8, S.paint).panel(0.4, 0).box(0, 14.8, 0, 123, 3.4, 33, 1, { lid: false });
  F.ink(0x24262a, S.solar).panel(0, 0);
  F.poly([
    [-61.5, 18.2, 16.5],
    [61.5, 18.2, 16.5],
    [61.5, 19.6, 0],
    [-61.5, 19.6, 0],
  ]);
  F.poly([
    [61.5, 18.2, -16.5],
    [-61.5, 18.2, -16.5],
    [-61.5, 19.6, 0],
    [61.5, 19.6, 0],
  ]);
  N.at(...J(3, 1), J.a)
    .ink(0xe9e4d8, S.paint)
    .panel(0.7, 0);
  for (let i = 0; i <= 6; i++) {
    const z = 16.2 - i * 5.4,
      y = 18.3 + 1.4 * (1 - Math.abs(z) / 16.5);
    N.box(0, y, z, 123, 0.12, 0.45);
  }
  // round stair halls at both long sides
  for (const [u, v, r, s] of [
    [7, 42, 14, 1],
    [9, -40, 13, -1],
  ]) {
    F.at(...J(u, v), J.a);
    F.ink(0x9fb4b2, S.glass)
      .panel(1, 1)
      .loft(
        [
          [r, 0],
          [r, 19.4],
        ],
        20,
      );
    F.ink(0xe8dcca, S.paint).panel(0.6, 0).loft([[r + 0.5, 19.4], [r + 0.5, 20.4], [r - 4, 20.4], [r - 4, 19.5], [0.01, 19.5]], 20); // prettier-ignore
    N.at(...J(u, v), J.a)
      .ink(0xefe7d8, S.paint)
      .panel(0.7, 0);
    for (const y of [4.6, 9.4, 14.2])
      N.loft(
        [
          [r + 0.05, y],
          [r + 0.35, y],
          [r + 0.35, y + 0.9],
          [r + 0.05, y + 0.9],
        ],
        28,
      );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832;
      N.box(Math.cos(a) * (r + 0.15), 0, Math.sin(a) * (r + 0.15), 0.5, 19.4, 0.5);
    }
    N.turn(s > 0 ? Math.PI : 0);
    sign(N, PLACE.mall, 2, 0, 15.8, r + 0.7);
  }
  // plain walls with fins, a strip of shop windows under a canopy, the name on the three sides with streets
  for (let i = 0; i < 4; i++) {
    const L = wall(N, foot[i], foot[(i + 1) % 4]),
      n = Math.round(L / 8);
    N.ink(0xe3d8c4, S.paint).panel(0.7, 0);
    for (let k = 0; k <= n; k++) N.box(-L / 2 + (k * L) / n, 0, 0.25, 0.6, 15.8, 0.7);
    N.box(0, 4.7, 1.2, L - 4, 0.4, 2.8)
      .box(0, 11.4, 0.25, L, 0.4, 0.7)
      .box(0, 15.2, 0.2, L, 0.6, 0.8);
    N.ink(0x9ab0b0, S.glass).panel(1, 1).poly([[2 - L / 2, 0.2, 0.12], [L / 2 - 2, 0.2, 0.12], [L / 2 - 2, 4.5, 0.12], [2 - L / 2, 4.5, 0.12]], [[0, 0], [L, 0], [L, 4.3], [0, 4.3]]); // prettier-ignore
    if (i < 2) sign(N, PLACE.mall, 2.6, i ? 30 : 0, 7.6, 0.7);
  }
}
function mallMixt(F, N) {
  const foot = [[2079.3, 6269.7], [2028.7, 6179.7], [2041.1, 6172.2], [2054.5, 6173.1], [2060.5, 6173.1], [2158.1, 6348.4], [2213.9, 6448.5], [2209.9, 6454.2], [2197.3, 6455.9], [2178.9, 6454.8], [2074.1, 6272.8]]; // prettier-ignore
  // sand-coloured walls between brick piers, tall arches below, three floors of windows above
  F.at(0, 0).ink(0xb9aa98, S.hall).panel(9.2, 24).prism(foot, 0, 23.2, { lid: false });
  F.ink(0xa5998a, S.paint).panel(0, 0).flat(foot, 22.6);
  F.at(...X(0, 0), X.a)
    .ink(0xaa9d8c, S.paint)
    .panel(0.1, 0);
  F.box(22, 22.6, -7.5, 120, 2.6, 17).box(-118, 22.6, -5, 34, 3, 12);
  F.ink(0x34487c, S.canvas).panel(0, 0);
  for (const [u, v, w, d] of [[-124, 16, 14, 5], [-142, 6, 12, 9], [-129, -6, 11, 8], [101, 19, 8, 8], [131, 17, 16, 10], [97, -3, 9, 14]]) F.box(u, 22.6, -v, w, 1.6, d, 0.96); // prettier-ignore
  const BRICK = 0x8c6656;
  for (const [i, name] of [[0], [1], [2], [4, 0.2], [5, -0.3], [9, 0.1]]) {
    // prettier-ignore
    const L = wall(N, foot[i], foot[i + 1]),
      n = Math.max(1, Math.round(L / 9.2)),
      w = L / n;
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + (k + 0.5) * w,
        r = w / 2 - 1.1,
        Q = Array.from({ length: 9 }, (_, i) => [
          x + Math.cos((i / 8) * Math.PI) * r,
          5.6 + Math.sin((i / 8) * Math.PI) * r,
          0.1,
        ]);
      N.ink(BRICK, S.paint)
        .panel(0.2, 0)
        .box(x - w / 2, 0, 0.3, 1.2, 23.4, 0.8);
      N.ink(0x8ea3a6, S.glass)
        .panel(1, 1)
        .poly([[x - r, 0.3, 0.1], [x + r, 0.3, 0.1], ...Q]);
      N.ink(0x2f2c2a, S.steel)
        .box(x, 0.3, 0.16, 0.14, 5.4, 0.12)
        .box(x, 3.3, 0.16, 2 * r, 0.16, 0.12);
      for (const y of [11, 15.1, 19.2]) {
        N.ink(0x7d9296, S.glass)
          .panel(1, 1)
          .poly([
            [x - r, y, 0.1],
            [x + r, y, 0.1],
            [x + r, y + 2.6, 0.1],
            [x - r, y + 2.6, 0.1],
          ]);
        N.ink(0xd8ccba, S.paint)
          .panel(0.6, 0)
          .box(x, y - 0.35, 0.35, w - 1.2, 0.3, 0.7);
      }
    }
    N.ink(BRICK, S.paint).panel(0.3, 0).box(0, 23, 0.4, L, 1, 1).box(0, 9.7, 0.4, L, 0.5, 0.8);
    if (name !== undefined) sign(N, PLACE.mixt, 2, L * name, 20.6, 0.9);
  }
}
function outlet(F, N) {
  F.at(...L(-0.5, -0.5), L.a);
  F.ink(0xd8cfbd, S.hall).panel(8, 14).box(0, 0, 0, 48, 15.6, 176, 1, { lid: false });
  F.ink(0xc6bbab, S.clean, 0xb9ae9f).panel(24, 0.2);
  F.poly([[-24.4, 15.5, 88.4], [-24.4, 15.5, -88.4], [-9.6, 18, -88.4], [-9.6, 18, 88.4]].reverse(), [[0, 14], [176, 14], [176, 0], [0, 0]]); // prettier-ignore
  F.poly(
    [
      [24.4, 15.5, 88.4],
      [24.4, 15.5, -88.4],
      [-9.6, 18.3, -88.4],
      [-9.6, 18.3, 88.4],
    ],
    [
      [0, 0],
      [176, 0],
      [176, 34],
      [0, 34],
    ],
  );
  F.ink(0xd8cfbd, S.paint).panel(0.4, 0);
  for (const s of [1, -1]) {
    const Q = [
      [-24, 15.5, s * 88],
      [24, 15.5, s * 88],
      [-9.6, 18.2, s * 88],
    ];
    F.poly(s > 0 ? Q : Q.reverse());
  }
  N.at(...L(23.6, 0), L.a + Math.PI / 2);
  N.ink(0xe9e1d0, S.paint).panel(0.6, 0);
  for (let i = -11; i <= 11; i++) N.box(i * 8, 0, 0.3, 0.6, 15.4, 0.6);
  N.box(0, 4.8, 1.6, 176, 0.4, 3.2);
  N.ink(0x9ab0b0, S.glass).panel(1, 1).poly([[-86, 0.2, 0.12], [86, 0.2, 0.12], [86, 4.7, 0.12], [-86, 4.7, 0.12]], [[0, 0], [172, 0], [172, 4.5], [0, 4.5]]); // prettier-ignore
  sign(N, PLACE.outlet, 2.6, 0, 9.4, 0.7);
}
// a station entrance: stair under a curved roof of glass and steel
function mrt(F, N, x, y, a) {
  F.at(x, y, a).ink(0xd9d8d2, S.paint).panel(0.8, 0);
  F.box(0, 0, 0, 12.5, 1.1, 5).box(-5.6, 1.1, 0, 1.3, 3.6, 5);
  F.ink(0x7f9aa4, S.glass).panel(1, 1);
  const Q = Array.from({ length: 7 }, (_, i) => [3 - i, 3.7 + 1.3 * Math.sin((i / 6) * 3.1416)]);
  for (let i = 1; i < 7; i++) F.poly([[-6.4, Q[i - 1][1], Q[i - 1][0]], [8, Q[i - 1][1], Q[i - 1][0]], [8, Q[i][1], Q[i][0]], [-6.4, Q[i][1], Q[i][0]]]); // prettier-ignore
  N.at(x, y, a).ink(0xc9ccd0, S.steel);
  for (const u of [-6, -1.5, 3, 7.6]) {
    for (const z of [2.7, -2.7]) N.rod([u, 1, z], [u, 3.8, z], 0.07, 0.07, 6);
    N.wire(Q.map(([z, h]) => [u, h - 0.05, z]), 0.06, 4); // prettier-ignore
  }
  N.ink(0x15171a, S.paint).poly([
    [5.8, 0.02, 2.2],
    [5.8, 0.02, -2.2],
    [6.26, 0.9, -2.2],
    [6.26, 0.9, 2.2],
  ]);
  N.ink(0x6b7075, S.steel).rod([9.4, 0, 2], [9.4, 4.6, 2], 0.07, 0.07, 6);
  N.at(x, y, a).move(9.4, 3.3, 2).turn(Math.PI / 2); // prettier-ignore
  sign(N, PLACE.mrt, 0.5, 0, 0, 0.02).turn(Math.PI);
  sign(N, PLACE.mrt, 0.5, 0, 0, 0.02);
}
// gates over the ways in: two latticed posts and a board with the name
function gate(N, x, y, a, w = 11) {
  N.at(x, y, a).ink(0xd8d5cc, S.steel).panel(0, 0);
  for (const s of [-1, 1]) {
    const u = (s * w) / 2;
    N.box(u, 0, 0, 0.9, 0.5, 0.9);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) N.rod([u + i * 0.28, 0.4, j * 0.28], [u + i * 0.28, 6.9, j * 0.28], 0.05, 0.05, 5); // prettier-ignore
    for (let k = 0; k < 9; k++)
      for (const j of [-0.28, 0.28]) N.rod([u - 0.28, 0.5 + k * 0.7, j], [u + 0.28, 1.2 + k * 0.7, j], 0.03, 0.03, 3);
  }
  for (const h of [5.2, 6.7]) for (const z of [-0.28, 0.28]) N.rod([-w / 2, h, z], [w / 2, h, z], 0.05, 0.05, 5);
  sign(N, PLACE.market, 1.12, 0, 5.4, 0.36);
  N.push().turn(Math.PI);
  sign(N, PLACE.market, 1.12, 0, 5.4, 0.36);
  N.pop();
  // a second, lower line for the visitors on foot
  N.ink(0xf2ead6, S.lamp).panel(0, 0);
  for (let i = -4; i <= 4; i++) N.ball((i * w) / 9, 5.02, 0.3, 0.07, 6);
}
export function* halls(F, N) {
  plaza(F, N);
  yield;
  lowHouses(F, N);
  fish(F, N);
  yield;
  eleven(F, N);
  orTorKor(F, N);
  yield;
  mallJJ(F, N);
  mallMixt(F, N);
  yield;
  outlet(F, N);
  mrt(F, N, 1921.5, 5924.6, 0.03);
  mrt(F, N, 1843.8, 5922, 3.2);
  mrt(F, N, 1768.6, 5915.8, 1.6);
  gate(N, 1938, 5936, 0.35);
  gate(N, 1937.5, 6078, -Math.PI / 2, 9);
  gate(N, ...W(-52, 43), W.a + Math.PI / 2, 10.4);
  gate(N, 2262, 6204, -1.05);
  gate(N, 2140, 5957, 0.6);
}
