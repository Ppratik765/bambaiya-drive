// Built things that are not houses: bridges, gates, the raised ramp of the Green Mile, the boat landing, playgrounds and the open-air gym.
import { S, PI, cos, sin, abs, max, min, hypot, sqrt, CREAM, WHITE, STONE, WOOD, STEEL, WARM } from './make.js';
import { posts, box2, house, tent, ringOf } from './make.js';
import { BRIDGES, CIRCLE, PITS, deck, panels, read } from './lay.js';
import { HEDGES } from './plan.js';
const rad = (a) => (a * PI) / 180;
const BED = -2.1; // the bottom of the lakes
// ---- bridges ----
// x runs along the bridge. The deck's surface itself is part of the ground (ground.js), except on the plank bridge
export function bridge(b, B) {
  const f = b.fine,
    n = f ? 16 : 6,
    w = B.w / 2,
    l = B.l,
    Y = (u) => deck(B, u);
  b.push().at(B.x, B.y, rad(B.a));
  const U = Array.from({ length: n + 1 }, (_, i) => -l + (i / n) * 2 * l);
  if (B.kind === 'road' || B.kind === 'hump') {
    const hump = B.kind === 'hump',
      colour = hump ? 0xf2efe8 : 0xd9d3c5,
      half = hump ? 7.6 : min(5.2, l * 0.5),
      crown = hump ? 0.32 : 0.55,
      under = (u) => (abs(u) >= half ? BED : BED + (Y(0) - crown - BED) * sqrt(max(0, 1 - (u / half) ** 2)) ** 0.8);
    // vault over the water
    const m = f ? 16 : 5,
      V = Array.from({ length: m + 1 }, (_, i) => half * -cos((i / m) * PI));
    for (const s of [1, -1]) {
      b.ink(colour, hump ? S.smooth : S.granite);
      const all = [...new Set([...U.filter((u) => abs(u) > half), ...V])].sort((a, c) => a - c);
      for (let i = 0; i + 1 < all.length; i++) {
        const [p, q] = [all[i], all[i + 1]];
        if (abs(p + q) / 2 > half && min(Y(p), Y(q)) < 0.05) continue;
        const a = [p * s, 0, w * s],
          c = [q * s, 0, w * s];
        const [A, C] = s > 0 ? [a, c] : [c, a],
          [ua, uc] = s > 0 ? [p, q] : [q, p];
        const lo = (u, o) => (abs(p + q) / 2 > half ? BED : under(o ? (u > 0 ? min(u, half) : max(u, -half)) : u));
        b.quad([ua, lo(ua, 1), A[2]], [uc, lo(uc, 1), C[2]], [uc, Y(uc) + 0.02, C[2]], [ua, Y(ua) + 0.02, A[2]]);
      }
      if (f) {
        // ring of the arch
        b.ink(hump ? 0xffffff : 0xc6bfae, S.smooth);
        for (let i = 0; i < m; i++)
          b.beam([V[i], under(V[i] * 0.999) + 0.1, w * s], [V[i + 1], under(V[i + 1] * 0.999) + 0.1, w * s], 0.12, 0.28);
      }
    }
    b.shade(0.45).ink(colour, S.concrete);
    for (let i = 0; i < m; i++) b.quad([V[i], under(V[i]), -w], [V[i + 1], under(V[i + 1]), -w], [V[i + 1], under(V[i + 1]), w], [V[i], under(V[i]), w]); // prettier-ignore
    b.shade(1);
    // parapets: posts, turned balusters or rails, a coping
    const step = 2.1,
      k = max(2, Math.round((2 * l - 1) / step));
    for (const s of [1, -1]) {
      const z = s * (w - 0.18);
      for (let i = 0; i <= k; i++) {
        const u = -l + 0.5 + (i / k) * (2 * l - 1),
          y = Y(u),
          v = -l + 0.5 + ((i + 1) / k) * (2 * l - 1),
          y2 = Y(v),
          end = i === 0 || i === k;
        b.ink(colour, S.smooth);
        if (f || end) b.box(u, y - 0.1, z, end ? 0.55 : 0.26, end ? 1.45 : 1.1, end ? 0.55 : 0.3);
        if (end && f) b.box(u, y + 1.35, z, 0.7, 0.12, 0.7).loft([[0.1, 0], [0.24, 0.16], [0.24, 0.3], [0, 0.46]], 8, { x: u, y: y + 1.47, z }); // prettier-ignore
        if (i === k) break;
        if (!f) {
          // the plain model has one coping from end to end over the crown
          if (i === 0) for (const e of [1, -1]) b.beam([e * (l - 0.5), Y(l) + 0.6, z], [0, Y(0) + 0.6, z], 0.3, 0.8);
          continue;
        }
        if (hump) b.ink(0xf4f2ec, S.rail).quad([u, y + 0.12, z], [v, y2 + 0.12, z], [v, y2 + 0.92, z], [u, y + 0.92, z]);
        else b.ink(colour, S.baluster).quad([u, y + 0.1, z], [v, y2 + 0.1, z], [v, y2 + 0.86, z], [u, y + 0.86, z], [[0, 0], [step, 0], [step, 1], [0, 1]]); // prettier-ignore
        b.ink(colour, S.smooth).beam([u, y + 0.92, z], [v, y2 + 0.92, z], hump ? 0.12 : 0.3, 0.13);
        if (f && !hump) b.beam([u, y + 0.05, z], [v, y2 + 0.05, z], 0.34, 0.12);
      }
    }
  } else if (B.kind === 'beam') {
    b.ink(0xd8d2c4, S.concrete);
    for (const s of [1, -1])
      for (let i = 0; i < n; i++) {
        const [p, q] = s > 0 ? [U[i], U[i + 1]] : [U[i + 1], U[i]];
        b.quad([p, Y(p) - 0.42, w * s], [q, Y(q) - 0.42, w * s], [q, Y(q), w * s], [p, Y(p), w * s]);
      }
    b.shade(0.45);
    for (let i = 0; i < n; i++) b.quad([U[i], Y(U[i]) - 0.42, -w], [U[i + 1], Y(U[i + 1]) - 0.42, -w], [U[i + 1], Y(U[i + 1]) - 0.42, w], [U[i], Y(U[i]) - 0.42, w]); // prettier-ignore
    b.shade(1);
    for (let u = -5; u <= 13; u += 4.5) {
      b.ink(0xc4bdae, S.concrete);
      for (const s of [1, -1]) b.rod([u, BED, s * 1.2], [u, Y(u) - 0.4, s * 1.2], 0.17, 0.17, f ? 9 : 4);
      b.box(u, Y(u) - 0.72, 0, 0.45, 0.35, 3.3);
    }
    for (const s of [1, -1]) {
      const z = s * (w - 0.1);
      for (let i = 0; i < n; i++) {
        if (!f) break;
        const [p, q] = [U[i], U[i + 1]];
        b.ink(0xeceae2, S.rail).quad([p, Y(p) + 0.1, z], [q, Y(q) + 0.1, z], [q, Y(q) + 0.95, z], [p, Y(p) + 0.95, z]);
        b.ink(0xeceae2, S.steel).beam([p, Y(p) + 1.0, z], [q, Y(q) + 1.0, z], 0.09);
        if (f) b.box(p, Y(p), z, 0.09, 1.0, 0.09);
      }
    }
  } else {
    // planks on driven poles
    const m = f ? Math.round((2 * l) / 0.24) : 8;
    for (let i = 0; i < m; i++) {
      const u = -l + ((i + 0.5) / m) * 2 * l,
        y = Y(u);
      b.ink([0x7a5a3e, 0x6b4d34, 0x86664a][(i * 7) % 3], S.smooth).box(
        u,
        y - 0.07,
        0,
        (2 * l) / m - (f ? 0.02 : 0),
        0.07,
        B.w,
        1,
        f ? '' : 'b',
      );
    }
    for (const s of [1, -1])
      for (let i = 0; f && i <= 9; i++) {
        const u = -l + (i / 9) * 2 * l,
          v = -l + ((i + 1) / 9) * 2 * l,
          z = s * (w - 0.08);
        b.ink(0x5c412b, S.smooth).box(u, max(BED, Y(u) - 3), z, 0.15, min(3, Y(u) - BED) + 1.05, 0.15);
        if (i < 9)
          b.beam([u, Y(u) + 1.0, z], [v, Y(v) + 1.0, z], 0.1, 0.09).beam([u, Y(u) + 0.55, z], [v, Y(v) + 0.55, z], 0.07, 0.07);
      }
  }
  b.pop();
}
export const bridges = (b) => BRIDGES.forEach((B) => bridge(b, B));
// ---- the gates ----
// place, direction of the road through the gate in degrees, width of the opening, a name over it
export const GATES = [
  [1604.5, -1311.5, -8, 15, 1],
  [1489.5, -1952, 68, 9, 0],
  [1077.6, -1806.4, 66.5, 7, 0],
  [817.5, -1583.5, 25, 17, 1],
  [843.9, -1249.5, 155, 8, 0],
  [1070.8, -1142, 90, 8, 0],
  [1133.7, -1144, 90, 10, 0],
];
export function gates(b) {
  const f = b.fine;
  for (const [x, y, a, w, big] of GATES) {
    b.push().at(x, y, rad(a + 90));
    // x now runs along the fence
    const h = big ? 3.6 : 2.9;
    for (const s of [1, -1]) {
      const p = s * (w / 2 + 0.7);
      b.ink(0xe9e1cd, S.smooth).box(p, 0, 0, 1.3, h, 1.3).box(p, h, 0, 1.7, 0.22, 1.7);
      b.ink(STONE, S.granite).box(p, 0, 0, 1.5, 0.6, 1.5);
      if (f) {
        b.ink(0xe9e1cd, S.smooth).box(p, h - 0.55, 0, 1.45, 0.12, 1.45);
        b.ink(0xfff2d6, S.lamp).shine([3, 2.3, 1.4]).loft([[0.14, 0], [0.3, 0.12], [0.3, 0.5], [0.1, 0.62]], 10, { x: p, y: h + 0.22 }).shine(null); // prettier-ignore
        b.ink(0x3b4a40, S.steel).loft([[0.36, 0.62], [0.02, 0.92]], 10, { x: p, y: h + 0.22 }); // prettier-ignore
        // open leaves of iron, swung in
        b.push().move(s * (w / 2), 0, 0).turn(s * 1.9 - (s < 0 ? PI : 0)).ink(0x2f4a3a, S.rail); // prettier-ignore
        const q = min(w / 2, 4);
        b.quad([0, 0.15, 0], [q, 0.15, 0], [q, 1.9, 0], [0, 1.9, 0]).ink(0x2f4a3a, S.steel).box(q / 2, 0.12, 0, q, 0.09, 0.07).box(q / 2, 1.9, 0, q, 0.07, 0.07).box(q, 0.1, 0, 0.09, 1.9, 0.09); // prettier-ignore
        b.pop();
        // wing wall
        b.ink(0xe9e1cd, S.smooth)
          .box(p + s * 3.1, 0, 0, 5, 1.7, 0.4)
          .box(p + s * 3.1, 1.7, 0, 5.2, 0.14, 0.6);
      }
    }
    if (f) {
      // barrier posts across the opening, so that only walkers and bicycles pass
      b.ink(0xd8d5cc, S.steel);
      for (let i = 1; i < w / 1.6; i++) b.rod([-w / 2 + i * 1.6, 0, 0], [-w / 2 + i * 1.6, 0.85, 0], 0.07, 0.07, 6);
      b.push().move(-w / 2 - 4.6, 0, -3.4);
      house(b, 2.6, 2.2, 2.6, {
        colour: 0xefe7d4,
        win: [1.3, 1, 1],
        every: 1.7,
        rise: 0.8,
        roof: { colour: 0x9c4a33, over: 0.5 },
        glow: 1.4,
      });
      b.pop();
    }
    b.pop();
  }
}
// ---- the Green Mile: a ramp that winds up through the trees of the north-east corner and crosses Wireless Road towards Benjakitti Park ----
// prettier-ignore
const RAMP = [[1520.7, -1253.2], [1524.4, -1251.5], [1534.4, -1242.1], [1534.2, -1238.3], [1524.6, -1226.6], [1526.6, -1223.9], [1537.1, -1226.2], [1539.7, -1223.6], [1532.5, -1210.8], [1535.2, -1207.7], [1552.2, -1212.4], [1557.3, -1214.6], [1560, -1210.9], [1552.8, -1196.3], [1556, -1190.9], [1561.5, -1191.6], [1575.2, -1213.4], [1578.8, -1216], [1579.6, -1212.4], [1572.2, -1194], [1574.6, -1192.2], [1585.9, -1199.2], [1589, -1197.2], [1613.8, -1161], [1618.8, -1159.6], [1626.1, -1158], [1629, -1147.2], [1640, -1144.6], [1662.5, -1144.4], [1700, -1145], [1861, -1148.2], [1875.1, -1152.9], [2007, -1157.7], [2018.3, -1154.7]];
// the same line rounded, every three metres or so: [x, y, height]
export function ramp() {
  const Q = [];
  for (let i = 0; i + 1 < RAMP.length; i++) {
    const g = (j) => RAMP[max(0, min(RAMP.length - 1, j))],
      [a, p, q, c] = [g(i - 1), g(i), g(i + 1), g(i + 2)],
      L = hypot(q[0] - p[0], q[1] - p[1]),
      n = max(1, Math.round(L / (L > 30 ? 9 : 2.4)));
    // tangents no longer than the piece itself, so tight bends stay tight
    const T = (u, v) => {
      const d = hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [((v[0] - u[0]) / d) * L, ((v[1] - u[1]) / d) * L];
    };
    const [m0, m1] = [T(a, q), T(p, c)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      Q.push(
        [0, 1].map(
          (z) => (2 * t3 - 3 * t2 + 1) * p[z] + (t3 - 2 * t2 + t) * m0[z] + (3 * t2 - 2 * t3) * q[z] + (t3 - t2) * m1[z],
        ),
      );
    }
  }
  Q.push(RAMP[RAMP.length - 1]);
  let d = 0;
  return Q.map((p, i) => {
    if (i) d += hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1]);
    return [...p, 0.05 + 6.35 * min(1, d / 272), d];
  });
}
export function mile(b, part = 0) {
  const f = b.fine,
    all = ramp(),
    Q = all.filter((p, i) => (part ? p[0] > 1626 : p[0] <= 1631 || !i) && (f || i % 3 === 0 || i === all.length - 1)),
    W = 1.75,
    side = Q.map((p, i) => {
      const a = Q[max(0, i - 1)],
        c = Q[min(Q.length - 1, i + 1)],
        l = hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    }),
    P = (i, o, y) => [Q[i][0] + side[i][0] * o, Q[i][2] + y, -(Q[i][1] + side[i][1] * o)];
  b.push().at(0, 0, 0);
  let next = 14;
  for (let i = 0; i + 1 < Q.length; i++) {
    const j = i + 1,
      u = Q[i][3],
      v = Q[j][3],
      band = (o0, o1, colour, y = 0) => b.ink(colour, S.concrete).quad(P(i, o1, y), P(i, o0, y), P(j, o0, y), P(j, o1, y), [[u, o1], [u, o0], [v, o0], [v, o1]]); // prettier-ignore
    // a green cycle lane, a pale line, a grey footway
    if (f) {
      band(-W, 0.35, 0x2f7a55);
      band(0.35, 0.47, 0xe9e7dc);
      band(0.47, W, 0x8c8c86);
    } else band(-W, W, 0x4f7f66);
    b.ink(0xe6e6e0, S.steel);
    for (const s of [1, -1]) {
      const o = s * W;
      s > 0
        ? b.quad(P(j, o, -0.5), P(i, o, -0.5), P(i, o, 0.12), P(j, o, 0.12))
        : b.quad(P(i, o, -0.5), P(j, o, -0.5), P(j, o, 0.12), P(i, o, 0.12));
    }
    b.shade(0.5)
      .quad(P(i, -W, -0.5), P(i, W, -0.5), P(j, W, -0.5), P(j, -W, -0.5))
      .shade(1);
    for (const s of [1, -1]) {
      const o = s * (W - 0.06);
      b.ink(0x5f8f78, S.rail).quad(P(i, o, 0.12), P(j, o, 0.12), P(j, o, 1.15), P(i, o, 1.15), [[u, 0], [v, 0], [v, 1], [u, 1]]); // prettier-ignore
      if (f) {
        b.ink(0xeceae2, S.steel).beam(P(i, o, 1.18), P(j, o, 1.18), 0.09);
        // a line of light under the hand rail
        b.ink(0xfff0d0, S.led)
          .shine([1.5, 1.15, 0.7])
          .beam(P(i, o * 0.985, 1.1), P(j, o * 0.985, 1.1), 0.03)
          .shine(null);
      }
    }
    // columns
    if (v > next && Q[i][2] > 1.3) {
      next = v + (Q[i][0] > 1640 ? 24 : 13);
      const [x, y, h] = Q[i],
        road = x > 1632 && x < 1662;
      if (!road) {
        b.ink(0xd9d7cf, S.smooth).rod([x, BED, -y], [x, h - 0.9, -y], 0.3, 0.3, f ? 12 : 5);
        b.push()
          .move(x, h - 1, -y)
          .turn(Math.atan2(side[i][1], side[i][0]));
        b.box(0, 0, 0, 1.2, 0.5, 0.6).box(0, 0.25, 0, 3.2, 0.26, 0.5);
        b.pop();
      }
    }
  }
  if (!part) {
    // stairs down to the corner of Sarasin and Wireless Road
    b.push().at(1624.2, -1166, rad(262), 0);
    const n = f ? 34 : 6;
    b.ink(0xc9c6bc, S.concrete);
    for (let i = 0; i < n; i++)
      b.box(((i + 0.5) / n) * 19, 6.2 * (1 - (i + 1) / n) - 0.2, 0, 19 / n + 0.02, 0.2 + 6.2 / n, 2.2, 1, '');
    for (const s of [1, -1]) {
      b.ink(0x5f8f78, S.rail).quad([0, 6.2, s * 1.1], [19, 0.1, s * 1.1], [19, 1.1, s * 1.1], [0, 7.2, s * 1.1]);
      b.ink(0xeceae2, S.steel)
        .beam([0, 7.25, s * 1.1], [19, 1.12, s * 1.1], 0.09)
        .beam([0, 5.9, s * 1.1], [19, -0.1, s * 1.1], 0.12, 0.4);
    }
    b.pop();
  }
  b.pop();
}
// ---- the boat landing: pontoons with fingers, a ticket hut, a gangway from the shore ----
export const LANDING = { x: 1081.5, y: -1455.4, a: 35.5 };
export function landing(b) {
  const f = b.fine;
  b.push().at(LANDING.x, LANDING.y, rad(LANDING.a));
  // -z looks out over the lake
  const Y = -1.2,
    slab = (x, z, l, w) => {
      b.ink(0x9c7e5c, S.smooth).box(x, Y - 0.12, z, l, 0.12, w);
      b.ink(0x2f6f9a, S.smooth).box(x, Y - 0.62, z, l - 0.1, 0.5, w - 0.1, 1, 'b');
      if (f) {
        b.ink(0x7d6246, S.smooth);
        for (let i = 1; i < l / 1.2; i++) b.box(x - l / 2 + i * 1.2, Y, z, 0.05, 0.006, w - 0.05);
      }
    };
  slab(0, 0, 34, 3);
  for (let i = 0; i < 6; i++) slab(-15 + i * 6, -4.4, 1.3, 5.8);
  b.ink(0xe8e4d8, S.smooth);
  if (f)
    for (let i = 0; i < 6; i++) for (const z of [-7, -3]) b.rod([-15 + i * 6 + 0.75, BED, z], [-15 + i * 6 + 0.75, -0.2, z], 0.09, 0.09, 7); // prettier-ignore
  // gangway
  b.ink(0x9c7e5c, S.smooth).quad([-1, Y + 0.02, 1.4], [1, Y + 0.02, 1.4], [1, 0.06, 8.6], [-1, 0.06, 8.6]);
  for (const s of [1, -1]) b.ink(0xeceae2, S.steel).beam([s, Y + 1, 1.4], [s, 1.05, 8.6], 0.06).beam([s, Y + 0.5, 1.4], [s, 0.55, 8.6], 0.04).beam([s, Y, 1.4], [s, 0, 8.6], 0.08, 0.2); // prettier-ignore
  // awning over the queue
  b.push().move(-9, Y, 0);
  posts(b, [[-3.4, -1.2], [3.4, -1.2], [3.4, 1.2], [-3.4, 1.2]], 2.5, 0.1, { colour: 0xe8e6e0 }); // prettier-ignore
  tent(b, 4, 4.9, 2.5, 1.3, { colour: 0xe8e2d0, mat: S.smooth, turn: PI / 4, sag: 0.1, rib: false });
  b.pop();
  if (f) {
    b.ink(0xe0522c, S.smooth);
    for (let i = 0; i < 5; i++) b.loft([[0.24, 0], [0.36, 0.06], [0.24, 0.12]], 10, { x: 5 + i * 0.9, y: Y, z: 1.15 }); // prettier-ignore
  }
  b.pop();
  b.push().at(1093.6, -1470, rad(LANDING.a));
  house(b, 6.5, 3.4, 3, { colour: 0xefe7d4, every: 2, win: [1.2, 1, 1.1], glow: 1.4, roof: { colour: 0xb4563a, over: 1 } });
  b.pop();
}
// ---- playgrounds ----
const PLAY = [0xd8432e, 0x2f78b8, 0xf0b62a, 0x3f9a52, 0x8a4fa0];
function tower(b, x, z, a, h) {
  const f = b.fine;
  b.push().move(x, 0, z).turn(a);
  posts(b, [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]], h + 2, 0.12, { round: true, colour: PLAY[1] }); // prettier-ignore
  b.ink(PLAY[2], S.smooth).box(0, h - 0.08, 0, 1.9, 0.1, 1.9, 1, '');
  tent(b, 4, 1.6, h + 1.9, 1.1, { colour: PLAY[0], mat: S.smooth, turn: PI / 4, rib: false });
  if (f) {
    // slide
    const P = (t, w) => [0.95 + t * h * 1.45, h * (1 - t) ** 1.25 + 0.18, w];
    for (let i = 0; i < 7; i++) {
      const [s, t] = [i / 7, (i + 1) / 7];
      b.ink(PLAY[0], S.smooth).quad(P(s, 0.32), P(t, 0.32), P(t, -0.32), P(s, -0.32));
      for (const e of [1, -1]) b.beam(P(s, e * 0.34), P(t, e * 0.34), 0.06, 0.34);
    }
    // ladder and panels
    b.ink(PLAY[3], S.steel);
    for (const e of [1, -1]) b.rod([-1.5, 0, e * 0.35], [-0.95, h + 0.7, e * 0.35], 0.03, 0.03, 5);
    for (let i = 1; i < h * 3; i++) b.rod([-1.5 + (i / (h * 3)) * 0.5, i / 3, -0.35], [-1.5 + (i / (h * 3)) * 0.5, i / 3, 0.35], 0.022, 0.022, 4); // prettier-ignore
    for (const e of [1, -1]) b.ink(PLAY[4], S.lattice).quad([-0.9, h, e * 0.92], [0.9, h, e * 0.92], [0.9, h + 0.8, e * 0.92], [-0.9, h + 0.8, e * 0.92]); // prettier-ignore
  }
  b.pop();
}
export function playground(b, x, y, a, big) {
  const f = b.fine;
  b.push().at(x, y, rad(a));
  tower(b, -4, 0, 0.3, 2);
  tower(b, -7.2, 1, 3.6, 1.5);
  b.ink(PLAY[2], S.steel).beam([-4.9, 2, 0.2], [-6.3, 1.5, 0.9], 0.9, 0.06);
  if (f) {
    // swings
    b.push().move(4, 0, -3.5);
    b.ink(PLAY[1], S.steel).rod([-3.2, 2.5, 0], [3.2, 2.5, 0], 0.055, 0.055, 7);
    for (const s of [1, -1]) for (const q of [1, -1]) b.rod([s * 3.5, 0, q], [s * 3.2, 2.5, 0], 0.05, 0.05, 6);
    for (let i = 0; i < 4; i++) {
      const X = -2.4 + i * 1.6,
        g = [0.05, 0.5, -0.2, 0.0][i];
      b.ink(0x8a8f90, S.steel);
      for (const s of [1, -1]) b.rod([X + s * 0.22, 2.5, 0], [X + s * 0.22, 0.5 + abs(g) * 0.3, g], 0.012, 0.012, 3);
      b.ink(PLAY[i], S.smooth).box(X, 0.47 + abs(g) * 0.3, g, 0.5, 0.04, 0.22, 1, '');
    }
    b.pop();
    // seesaw and spring riders
    b.push().move(3, 0, 3.5).turn(0.7);
    b.ink(PLAY[3], S.smooth).box(0, 0, 0, 0.3, 0.55, 0.3).beam([-1.8, 0.25, 0], [1.8, 0.95, 0], 0.24, 0.07);
    b.pop();
    for (let i = 0; i < 3; i++) b.push().move(-1 + i * 1.7, 0, 5.8).turn(i).ink(0x3c4042, S.steel).rod([0, 0, 0], [0, 0.35, 0], 0.09, 0.09, 6).ink(PLAY[i + 1], S.smooth).box(0, 0.35, 0, 0.8, 0.35, 0.22, 0.8).box(0.32, 0.65, 0, 0.2, 0.35, 0.18, 0.7).pop(); // prettier-ignore
  }
  if (big) {
    // climbing dome
    b.push().move(10, 0, 2);
    b.ink(PLAY[0], S.steel);
    const R = 2.5,
      q = (i, j) => [cos((i / 10) * 2 * PI + j * 0.314) * R * cos((j / 4) * 1.45), R * sin((j / 4) * 1.45), sin((i / 10) * 2 * PI + j * 0.314) * R * cos((j / 4) * 1.45)]; // prettier-ignore
    if (f) for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) b.ink(PLAY[j % 4], S.steel).rod(q(i, j), q(i, j + 1), 0.028, 0.028, 4).rod(q(i + 1, j), q(i, j + 1), 0.028, 0.028, 4).rod(q(i, j + 1), q(i + 1, j + 1), 0.028, 0.028, 4); // prettier-ignore
    b.pop();
    tower(b, 6, -9, 1.9, 2.4);
  }
  // rubber floor
  b.ink(0x3f7f86, S.smooth).floor(box2(7, 3.4, 4, -3.5), 0.03);
  b.ink(0xb8573a, S.smooth).floor(ringOf(f ? 22 : 8, 3.2).map(([p, q]) => [p + 1, q + 4.8]), 0.025); // prettier-ignore
  b.pop();
}
// ---- clipped hedges and round bushes down the middle of the avenue ----
const BALL = [-1, -0.7, -0.2, 0.3, 0.7, 0.93, 1].map((t) => [0.7 * Math.sqrt(1 - t * t) + 0.004, 1.12 + 0.62 * t]); // a clipped ball on the hedge
const NINE = Array.from({ length: 9 }, (_, i) => [cos((i * 2 * PI) / 9), sin((i * 2 * PI) / 9)]); // flat sides: leaves show on them
export function hedges(b) {
  b.push().at(0, 0, 0);
  for (const L of HEDGES.map(read))
    for (let i = 1; i < L.length; i++) {
      const [a, c] = [L[i - 1], L[i]],
        l = hypot(c[0] - a[0], c[1] - a[1]);
      b.push().at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(c[1] - a[1], c[0] - a[0]));
      b.ink(0x4a6e2a, S.hedge).box(0, 0, 0, l, 0.75, 1.1, b.fine ? 0.96 : 1);
      b.ink(STONE, S.granite).box(0, 0, 0, l + 0.5, 0.16, 1.7);
      if (b.fine) for (let u = -l / 2 + 2; u < l / 2; u += 5) b.ink(0x4f7430, S.hedge).loft(BALL, NINE, { x: u, soft: 0 }); // prettier-ignore
      b.pop();
    }
  b.pop();
}
// kerb round the planted circle of the forecourt
export function circle(b) {
  b.push().at(CIRCLE[0], CIRCLE[1], 0);
  const r = CIRCLE[2],
    n = b.fine ? 48 : 14;
  b.ink(0xcfc6b2, S.granite).loft([[r + 0.5, 0], [r + 0.5, 0.42], [r, 0.45], [r, 0]], n); // prettier-ignore
  if (b.fine) b.ink(0x4a6e2a, S.hedge).loft([[8.9, 0], [8.9, 0.6], [8.3, 0.62], [8.3, 0]], n); // prettier-ignore
  // the two lawns lie behind kerbs one can sit on, with a clipped hedge and a line of ixora along them
  const here = (P) => P.map(([x, y]) => [x - CIRCLE[0], CIRCLE[1] - y]),
    ring = (i, c, m, w, h) => panels(i).forEach((P) => b.ink(c, m).mould(here(P), [[w, 0], [w, h], [-w, h], [-w, 0]], { closed: true })); // prettier-ignore
  ring(0, 0xcfc6b2, S.granite, 0.22, 0.37);
  if (b.fine) {
    ring(0.75, 0x4a6e2a, S.hedge, 0.3, 0.5);
    ring(1.35, 0xa8402c, S.hedge, 0.22, 0.32);
    for (const [x, z] of here(PITS)) b.ink(0x9a9184, S.granite).loft([[1.25, 0], [1.25, 0.07], [1.05, 0.07], [1.05, 0]], 16, { x, z }); // prettier-ignore
  }
  b.pop();
}
// ---- the open-air gym: benches with bars and stacks of weights, pull-up frames, all under one long shelter ----
export const GYM = { x: 1419, y: -1883, a: 20 };
export function gym(b) {
  const f = b.fine;
  b.push().at(GYM.x, GYM.y, rad(GYM.a));
  b.ink(0x4a5a5e, S.smooth).mould(box2(17, 11), [[0, 0], [0, 0.1]], { closed: true }).floor(box2(17, 11), 0.1); // prettier-ignore
  b.push().move(-3.2, 0, 0);
  posts(b, [[-4.4, -4.2], [0, -4.2], [4.4, -4.2], [4.4, 4.2], [0, 4.2], [-4.4, 4.2]], 3.3, 0.16, { colour: 0x3b6f9a, base: 0.1 }); // prettier-ignore
  b.ink(0xc9cfcf, S.lead);
  for (const s of [1, -1]) b.quad([-5.2 * s, 3.2, 5 * s], [5.2 * s, 3.2, 5 * s], [5.2 * s, 4.1, 0], [-5.2 * s, 4.1, 0]);
  b.pop();
  if (f) {
    for (let i = 0; i < 6; i++) {
      const X = -6.6 + (i % 3) * 3,
        Z = i < 3 ? -2 : 2;
      b.push()
        .move(X, 0.1, Z)
        .turn(i < 3 ? 0 : PI);
      b.ink(0x1f2224, S.smooth).box(0, 0.42, 0.2, 0.34, 0.09, 1.3);
      b.ink(0x3b6f9a, S.steel).box(0, 0, 0.7, 0.4, 0.42, 0.08).box(0, 0, -0.35, 0.08, 0.42, 0.08);
      for (const s of [1, -1]) b.box(s * 0.55, 0, -0.55, 0.08, 1.2, 0.08);
      b.ink(0xb9bdbf, S.steel).rod([-1.05, 1.1, -0.5], [1.05, 1.1, -0.5], 0.022, 0.022, 5);
      b.ink(0x26282a, S.smooth);
      for (const s of [1, -1])
        for (const q of [0.78, 0.86]) b.rod([s * q, 1.1, -0.5], [s * (q + 0.05), 1.1, -0.5], 0.21, 0.21, 12);
      b.pop();
    }
    // bars for pull-ups and dips in the open
    b.ink(0xe0a52a, S.steel);
    for (let i = 0; i < 4; i++) b.rod([3.6 + i * 1.4, 0.1, -3], [3.6 + i * 1.4, 2.2 + (i % 2) * 0.3, -3], 0.045, 0.045, 7);
    for (let i = 0; i < 3; i++) b.rod([3.6 + i * 1.4, 2.15, -3], [5 + i * 1.4, 2.15, -3], 0.022, 0.022, 6);
    for (const s of [0, 0.6]) b.rod([4, 1.25, 1 + s], [6, 1.25, 1 + s], 0.03, 0.03, 6).rod([4.2, 0.1, 1 + s], [4.2, 1.25, 1 + s], 0.035, 0.035, 6).rod([5.8, 0.1, 1 + s], [5.8, 1.25, 1 + s], 0.035, 0.035, 6); // prettier-ignore
    b.ink(0x3b6f9a, S.smooth)
      .beam([3.6, 0.4, 3.6], [5.4, 0.85, 3.6], 0.34, 0.07)
      .beam([6.4, 0.4, 3.6], [8, 0.8, 3.6], 0.34, 0.07);
  }
  b.pop();
}
// the footbridge over Rama IV Road from the south edge of the park
export function crossing(b) {
  const f = b.fine,
    A = [1156, -1846],
    B = [1141.6, -1882],
    l = hypot(A[0] - B[0], A[1] - B[1]);
  b.push().at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(A[1] - B[1], A[0] - B[0]), 0);
  b.ink(0xd2cec4, S.concrete).box(0, 5.4, 0, l + 5, 0.55, 2.8, 1, '');
  for (const s of [1, -1]) {
    b.ink(0x4f7f66, S.rail).quad([-l / 2 - 2.5, 5.95, s * 1.35], [l / 2 + 2.5, 5.95, s * 1.35], [l / 2 + 2.5, 7.05, s * 1.35], [-l / 2 - 2.5, 7.05, s * 1.35]); // prettier-ignore
    b.ink(0xdedad0, S.steel).box(0, 7.05, s * 1.35, l + 5, 0.08, 0.1);
    b.ink(0xc9c5ba, S.concrete).box((s * l) / 2, 0, 0, 0.8, 5.4, 1.2);
    // stairs run along the pavement
    b.push()
      .move(s * (l / 2 + 1.2), 0, 1.4)
      .turn(-PI / 2);
    const n = f ? 30 : 5;
    b.ink(0xd2cec4, S.concrete);
    for (let i = 0; i < n; i++)
      b.box(((i + 0.5) / n) * 12, 5.9 * (1 - (i + 1) / n) - 0.15, 0, 12 / n + 0.02, 0.2 + 5.9 / n, 1.9, 1, '');
    for (const q of [1, -1]) b.ink(0x4f7f66, S.rail).quad([0, 5.9, q * 0.95], [12, 0, q * 0.95], [12, 1, q * 0.95], [0, 6.95, q * 0.95]).ink(0xdedad0, S.steel).beam([0, 6.95, q * 0.95], [12, 1, q * 0.95], 0.08); // prettier-ignore
    b.pop();
  }
  b.pop();
}
export { CREAM, WHITE, WOOD, STEEL, WARM };
