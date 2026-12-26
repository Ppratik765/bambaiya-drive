// Between the halls: outer wall, the court of the great chedis, paving with the light that falls on it at night, rock gardens, and the lists of
// everything that is repeated (index.js draws those as copies).
import { Q } from './mesh.js';
import { rnd, insideP, cut, edgeDist } from '../../hero/util.js';
import { gallery, sala, UBOSOT } from './halls.js';
import { cross, TILE, EDGE } from './roof.js';
import * as P from './plan.js';
const WHITE = 0xf3eee3;
export const inCourt = (p) => P.local(P.COURT.c, P.COURT.a, p);
export const inTemple = (p) => P.local([UBOSOT.x, UBOSOT.y], UBOSOT.a, p);
// white wall between two points: plinth, piers and a coping in two steps
export function wall(g, a, b, h, w, fine, glow = 0.55, piers = 5) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy);
  if (l < 0.3) return;
  g.push().at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dy, dx));
  const o = { E: false };
  g.ink(WHITE, Q.white, glow).box(0, 0, 0, l, h, w, 1, o);
  if (fine) {
    g.box(0, 0, 0, l, h * 0.13, w + 0.22, 1, o);
    g.ink(WHITE, Q.clean, glow)
      .box(0, h * 0.86, 0, l, h * 0.05, w + 0.16, 1, o)
      .box(0, h, 0, l, 0.16, w + 0.34, 1, o);
    g.box(0, h + 0.16, 0, l, 0.3, w + 0.1, 0.55, o);
    const n = Math.max(1, Math.round(l / piers));
    for (let i = 0; i <= n; i++) g.ink(WHITE, Q.white, glow).box(-l / 2 + (l * i) / n, 0, 0, 0.62, h + 0.1, w + 0.3, 1, o);
  } else g.box(0, h, 0, l, 0.4, w + 0.2, 0.6, o);
  g.pop();
}
// a wall along marked points (plan.js) with room left for its gates; the gates themselves are copies, see lists()
function round(g, W, closed, size, h, w, fine, glow) {
  for (let i = 0; i < W.length - (closed ? 0 : 1); i++) {
    const a = W[i],
      b = W[(i + 1) % W.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      s = a[2] ? 2.8 * size : -0.3,
      e = b[2] ? 2.8 * size : -0.3;
    wall(g, [a[0] + d[0] * s, a[1] + d[1] * s], [b[0] - d[0] * e, b[1] - d[1] * e], h, w, fine, glow);
  }
}
const BIG = 0.92,
  LESS = 0.66;
export function walls(g, fine) {
  round(g, P.WALLS, true, BIG, 3.9, 0.8, fine);
  round(g, P.SOUTH, false, LESS, 3.1, 0.6, fine, 0.4);
}
// where the gates stand, with the bearing of the wall
const gates = (W) =>
  W.flatMap(([x, y, on], i) => {
    if (!on) return [];
    const a = W[(i + W.length - 1) % W.length],
      b = W[(i + 1) % W.length];
    return [[x, y, Math.atan2(b[1] - a[1], b[0] - a[0])]];
  });
const RUN = { W: 2.9, eave: 3.9, tiers: [[0, 7.4, 1.6, 5.6], [1.4, 5.35, 2.95, 4.0]], field: TILE.orange, edge: EDGE.green, bw: 0.26, w: 0.46, bay: 3, glow: 0.6 }; // prettier-ignore
// gallery, walls and porches round the four great chedis
export function chediCourt(g, fine, seats) {
  const run = (a, b, before = 0, after = 0, open) => {
    // before, after: turn to the left at either end, in eighths of a circle
    const m = [before, after].map((q) => Math.tan((q * Math.PI) / 8));
    const p = inCourt(a),
      q = inCourt(b),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    g.push().at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
    gallery(g, -l / 2, l / 2, { ...RUN, lap: before || after ? 0 : 0.4, mitre: [-m[0], m[1]], open }, fine, seats);
    g.pop();
  };
  run([-35, 15], [-35, 7.5]);
  run([-35, -9.5], [-35, -15]);
  run([-18.5, 18.1], [-32, 18.1]);
  run([9.9, 36.2], [-7.5, 36.2], 0, 1, [1]);
  run([-7.5, 36.2], [-15.4, 28.3], 1, 1);
  run([-15.4, 28.3], [-15.4, 21], 1, 0);
  run([-32, -17.9], [-17, -17.9]);
  run([-14, -21], [-14, -26.2], 0, 1);
  run([-14, -26.2], [-6.2, -34], 1, 1);
  run([-6.2, -34], [9.9, -34], 1, 0, [-1]);
  // corners and the tall hall in the middle of the west side
  for (const [x, n] of [[-35, 18.1], [-15.4, 18.1], [-35, -17.9], [-14, -17.9]]) {
    const [a, b] = inCourt([x, n]);
    g.push().at(a, b, P.COURT.a);
    g.ink(0xd2cbbc, Q.stone, 0.4).box(0, 0, 0, 7.2, 0.62, 7.2).ink(WHITE, Q.white, 0.6).box(0, 0.6, 0, 5, 4.4, 5);
    cross(g, 3.9, 3.9, [[0, 9.1, 1.8, 6.6], [1.6, 6.3, 3.2, 4.7]], { field: TILE.orange, edge: EDGE.green, bw: 0.26, ground: 0x1c3468, board: 0.27, horn: 1.5, fine });
    g.pop();
  } // prettier-ignore
  const [hx, hy] = inCourt([-34, -1]);
  sala(g, [hx, hy, 16.4, 9.4, P.COURT.a + Math.PI / 2], { h: 5.2, ground: 0x1c3468 }, fine);
  // east side: white wall with three crowned doors, running on to the outer wall and to the corner hall
  const line = [[80, 38], [36, 22.7], [20.3, 1.3], [-1.3, -19.3], [-21.7, -34], [-36, -62]]; // prettier-ignore
  for (const [a, b] of line) wall(g, inCourt([9.7, a]), inCourt([9.7, b]), 3.4, 0.6, fine, 0.75, 4);
}
export const courtGates = () => [21.5, 0, -20.5].map((n) => [...inCourt([9.7, n]), P.COURT.a + Math.PI / 2]);
// ---- ground ----
export const LAMPS = [];
// how much lamplight falls on a point of the paving
function light(x, y) {
  let s = 0.05;
  for (const [a, b] of LAMPS) s += 0.62 * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 34);
  for (const [a, b] of P.GREAT) s += 0.55 * Math.exp(-Math.max(0, Math.hypot(x - a, y - b) - 8) / 7);
  const dx = x - UBOSOT.x,
    dy = y - UBOSOT.y,
    u = Math.abs(dx * Math.cos(UBOSOT.a) + dy * Math.sin(UBOSOT.a)) - 24,
    w = Math.abs(dy * Math.cos(UBOSOT.a) - dx * Math.sin(UBOSOT.a)) - 13;
  s += 0.5 * Math.exp(-Math.hypot(Math.max(0, u), Math.max(0, w)) / 6);
  return Math.min(1, s);
}
// worn granite outside, paler marble in the courts of the chedis and of the ordination hall
export const groundTint = (x, y) => {
  const [u, v] = [x - P.COURT.c[0], y - P.COURT.c[1]],
    a = u * Math.cos(P.COURT.a) + v * Math.sin(P.COURT.a),
    b = v * Math.cos(P.COURT.a) - u * Math.sin(P.COURT.a);
  if (a > -33 && a < 9 && Math.abs(b) < 34) return 0xbfb6a5;
  return Math.hypot((x - UBOSOT.x) / 1.35, y - UBOSOT.y) < 33 ? 0xbdb5a6 : 0x9f9686;
};
// paving of a whole precinct in squares of the given size, cut along the wall
export function paving(g, poly, size, y, tint) {
  const a = P.COURT.a,
    C = Math.cos(a),
    S = Math.sin(a),
    o = poly[0],
    R = poly.map(([x, q]) => [(x - o[0]) * C + (q - o[1]) * S, (q - o[1]) * C - (x - o[0]) * S]),
    lo = [Math.min(...R.map((p) => p[0])), Math.min(...R.map((p) => p[1]))],
    hi = [Math.max(...R.map((p) => p[0])), Math.max(...R.map((p) => p[1]))];
  g.push().at(o[0], o[1], a);
  for (let u = Math.floor(lo[0] / size); u * size < hi[0]; u++)
    for (let v = Math.floor(lo[1] / size); v * size < hi[1]; v++) {
      const x = u * size,
        n = v * size;
      const mid = [x + size / 2, n + size / 2],
        d = edgeDist(R, ...mid);
      let q = [[x, n], [x + size, n], [x + size, n + size], [x, n + size]]; // prettier-ignore
      if (d < size * 0.8) {
        q = clip(R, x, n, size);
        if (q.length < 3) continue;
      } else if (!insideP(R, ...mid)) continue;
      const W = q.map(([a1, b1]) => [o[0] + a1 * C - b1 * S, o[1] + a1 * S + b1 * C]);
      g.ink(tint(...W[0]), Q.paving);
      const k = q.map((p, i) => g.v([p[0], y, -p[1]], [0, 1, 0], p[0], p[1], undefined, light(...W[i])));
      for (let i = 1; i + 1 < k.length; i++) g.face(k[0], k[i], k[i + 1]);
    }
  g.pop();
}
// outline cut down to one square
function clip(R, x, n, s) {
  let q = R;
  for (const [i, lim, sg] of [[0, x, 1], [0, x + s, -1], [1, n, 1], [1, n + s, -1]]) {
    const o = [];
    for (let k = 0; k < q.length; k++) {
      const a = q[k],
        b = q[(k + 1) % q.length],
        da = (a[i] - lim) * sg,
        db = (b[i] - lim) * sg;
      if (da >= 0) o.push(a);
      if (da > 0 !== db > 0 && da !== db) {
        const t = da / (da - db);
        o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    q = o;
    if (q.length < 3) return [];
  } // prettier-ignore
  return q;
}
// heap of weathered stone
export function rock(g, x, y, r, h, seed, base = 0) {
  const R = rnd(seed),
    n = 9,
    m = 6,
    V = [];
  for (let j = 0; j <= m; j++) {
    const t = j / m,
      row = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI + R() * 0.25,
        q = r * (Math.pow(1 - t, 0.55) * (0.72 + R() * 0.5)) + 0.06;
      row.push([Math.cos(a) * q, h * t * (0.82 + R() * 0.36), Math.sin(a) * q]);
    }
    V.push(row);
  }
  g.push().move(x, base, -y).ink(0xa49d8e, Q.rock, 0.35);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) g.quad(V[j][(i + 1) % n], V[j][i], V[j + 1][i], V[j + 1][(i + 1) % n], { E: false });
  g.floor(V[m].map((p) => [p[0], p[2]]).reverse(), h, {});
  g.pop();
}
// rock gardens: centre, radius, height. Set where the photographs show greenery and open ground
export const MOUNDS = [
  [-4240.3, 205, 2.6, 3.4], [-4191.9, 216.4, 2.4, 3.1], [-4239.5, 147.7, 2.8, 3.6], [-4216, 124, 2.3, 2.9], [-4152, 121, 2.4, 3.2], [-4181.5, 114.6, 2.2, 2.8],
  [-4138.5, 95.6, 2, 2.4], [-4105, 139, 2.6, 3.3], [-4116.7, 239.4, 2.1, 2.8], [-4063, 119, 2.2, 2.7], [-4014, 134, 2, 2.4], [-3976.7, 227, 2.6, 3.5],
  [-3968.3, 191, 2, 2.6], [-3986.3, 251, 2.1, 2.7], [-4040, 266, 2, 2.4], [-4261.1, 186.5, 2.2, 2.8],
]; // prettier-ignore
export function gardens(g, fine) {
  MOUNDS.forEach(([x, y, r, h], i) => {
    if (!fine) return i % 2 || rock(g, x, y, r, h, 40 + i);
    g.push().at(x, y, 0.35);
    g.ink(0xddd6c6, Q.stone, 0.3).loft([[r * 1.5, 0], [r * 1.5, 0.45], [r * 1.36, 0.45], [r * 1.36, 0.3], [0, 0.3]], 12); // prettier-ignore
    g.pop();
    rock(g, x, y, r, h, 40 + i, 0.25);
    rock(g, x + r * 0.7, y - r * 0.5, r * 0.55, h * 0.55, 80 + i, 0.25);
  });
  // stone kerbs round the trees that stand in the paving
  if (fine)
    P.TREES.slice(0, 21).forEach(([x, y, h], i) => {
      if (i === 1) return;
      const r = 0.75 + h * 0.055;
      g.push().at(x, y, 0.35 + i);
      g.ink(0xd8d0bf, Q.stone, 0.3, 1).loft([[r, 0.1], [r, 0.42], [r * 1.05, 0.44], [r * 1.05, 0.56], [r * 0.84, 0.56], [r * 0.84, 0.4]], 8); // prettier-ignore
      g.ink(0x5b5a34, Q.lawn, 0.2).loft([[r * 0.85, 0.42], [0, 0.5]], 8).pop(); // prettier-ignore
    });
  // walled garden with its pond under the great bodhi tree
  const G = P.GARDEN,
    n = G.length,
    mid = (t, u) => {
      const a = [G[0][0] + (G[1][0] - G[0][0]) * t, G[0][1] + (G[1][1] - G[0][1]) * t],
        b = [G[3][0] + (G[2][0] - G[3][0]) * t, G[3][1] + (G[2][1] - G[3][1]) * t];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    };
  for (let i = 0; i < n; i++) wall(g, G[i], G[(i + 1) % n], 1.25, 0.4, fine, 0.4, 3);
  const pool = (P4, y, c, m) => {
    g.push().at(0, 0, 0);
    g.ink(c, m, 0.3).floor(
      P4.map(([x, q]) => [x, -q]),
      y,
    );
    g.pop();
  };
  pool([mid(0.03, 0.06), mid(0.97, 0.06), mid(0.97, 0.94), mid(0.03, 0.94)], 0.3, 0x5d7a35, Q.lawn);
  pool([mid(0.08, 0.16), mid(0.5, 0.16), mid(0.5, 0.84), mid(0.08, 0.84)], 0.36, 0x24382c, Q.pond);
  const [rx, ry] = mid(0.56, 0.5);
  rock(g, rx, ry, 2.6, 3.2, 7, 0.3);
  if (fine) for (const [t, u, r] of [[0.52, 0.2, 1.1], [0.5, 0.8, 1.3], [0.28, 0.14, 0.8], [0.12, 0.84, 0.9], [0.3, 0.5, 0.9]]) rock(g, ...mid(t, u), r, r * 1.1, 11 + t * 90, 0.2); // prettier-ignore
}
// Pond of the stone crocodile beside the library. x runs along its northern bank, z towards the south; the sixth of the MOUNDS is its island.
export function pond(g, fine) {
  const [l, w, x0, z0] = [25.5, 8.6, 14.25, 4.7],
    o = { E: false };
  g.push().at(-4199, 111.95, 0.4035);
  g.ink(0x24382c, Q.pond, 0.3).floor([[1.5, 0.4], [27, 0.4], [27, 9], [1.5, 9]], 0.3); // prettier-ignore
  g.ink(0xddd6c6, Q.stone, 0.3);
  for (const s of [1, -1]) {
    g.box(x0, 0, z0 + (s * w) / 2, l + 0.5, 0.55, 0.5, 1, o).box(x0 + (s * l) / 2, 0, z0, 0.5, 0.55, w - 0.5, 1, o);
    if (!fine) continue;
    for (const q of [1, -1, 0.34, -0.34]) g.loft([[0.3, 0.5], [0.3, 0.85], [0.12, 0.95], [0.24, 1.15], [0.1, 1.42], [0, 1.55]], 6, x0 + (q * l) / 2, 0, z0 + (s * w) / 2); // prettier-ignore
  }
  if (fine) {
    // boulders on the northern bank and in the corners
    for (const [x, z, r, h] of [[4.2, 1.7, 1.2, 1.7], [6.6, 1.2, 0.8, 1], [10.4, 1.5, 1.1, 1.4], [22.6, 1.6, 1.3, 1.9], [25.4, 2.2, 0.9, 1.1], [25.6, 7.7, 0.8, 0.9], [8.9, 5.7, 1.5, 0.75]]) rock(g, x, -z, r, h, 60 + x * 3, 0.1); // prettier-ignore
    // lily pads
    g.ink(0x5c8a3c, Q.lawn, 0.2);
    for (const [x, z, r] of [[4.4, 6.6, 0.4], [5.3, 7.2, 0.3], [5.1, 6.1, 0.26], [12.2, 7.6, 0.36], [13, 7.1, 0.28], [21.5, 6.9, 0.42], [22.5, 7.4, 0.3], [22.2, 6.2, 0.26], [3.6, 7.6, 0.28]]) // prettier-ignore
      g.floor(Array.from({ length: 6 }, (_, i) => [x + r * Math.cos(i), z + r * Math.sin(i)]), 0.33); // prettier-ignore
    // the crocodile, sunning itself on the flat boulder
    g.ink(0x5d6a4e, Q.stone, 0.4).push().move(8.9, 0.86, 5.6).turn(0.5).size(1, 0.62, 1); // prettier-ignore
    g.tube([[-2.1, 0.1, 0.75, 0], [-1.5, 0.12, 0.4, 0.1], [-0.8, 0.2, 0.08, 0.2], [0, 0.26, 0, 0.3], [0.7, 0.24, 0.02, 0.27], [1, 0.26, 0.05, 0.19], [1.3, 0.28, 0.08, 0.2], [1.6, 0.2, 0.1, 0.11], [2.1, 0.17, 0.12, 0.08], [2.15, 0.17, 0.12, 0]], 7); // prettier-ignore
    for (let i = 0; i < 9; i++) for (const s of [0.09, -0.09]) g.loft([[0.07, 0], [0, 0.16]], 4, -1.5 + i * 0.27, [0.18, 0.25, 0.32, 0.38, 0.44, 0.49, 0.51, 0.49, 0.46][i], s + 0.4 * Math.max(0, 1 - i / 2.6) ** 1.5); // prettier-ignore
    for (const s of [0.1, -0.1]) g.loft([[0.07, 0], [0.05, 0.08], [0, 0.1]], 5, 1.28, 0.44, 0.08 + s); // prettier-ignore
    for (const [x, s] of [[-0.55, 1], [-0.55, -1], [0.62, 1], [0.62, -1]]) g.tube([[x, 0.25, s * 0.18, 0.09], [x + 0.12, 0.2, s * 0.46, 0.07], [x + 0.3, 0, s * 0.52, 0.05]], 4); // prettier-ignore
    g.pop();
  }
  g.pop();
}
// ---- everything that is repeated: rows of [x, y, height of the foot, turn, size, colour] ----
export function lists(five) {
  const R = rnd(7),
    L = { small: [], gate: [], guard: [], sage: [], pagoda: [], topiary: [], pot: [], lamp: [] },
    PALE = [0xf0ebde, 0xdde3d2, 0xe9dcb8, 0xe6e9e4, 0xd6dfe0, 0xefe6d4, 0xe2d3b4],
    STONE = [0x8d9088, 0x9a978c, 0x848b86, 0xa39c8e];
  P.SMALL.forEach((q, i) => L.small.push([...inTemple(q), 0, UBOSOT.a, 0.98 + 0.05 * R(), PALE[(i * 5) % 7]]));
  for (const [x, y, h, , s, c] of five) L.small.push([x, y, h, UBOSOT.a, s, c]);
  const pair = (x, y, a, off, side, k, s = 1) => {
    // two figures either side of a door, looking out of it
    for (const q of [1, -1]) {
      const [u, v] = P.local([x, y], a, [q * off, side]);
      L[k].push([u, v, 0, a + (side > 0 ? Math.PI : 0), s, STONE[Math.floor(R() * 4)]]);
    }
  };
  gates(P.SOUTH).forEach(([x, y, a]) => L.gate.push([x, y, 0, a, LESS, 0xffffff]));
  gates(P.WALLS).forEach(([x, y, a], i) => {
    L.gate.push([x, y, 0, a, BIG, 0xffffff]);
    pair(x, y, a, 3.7, -2.6, i % 2 ? 'guard' : 'sage'); // the wall is walked clockwise: the temple lies on the right
  });
  courtGates().forEach(([x, y, a], i) => {
    L.gate.push([x, y, 0, a, 0.72, 0xffffff]);
    pair(x, y, a, 3.0, -2.0, i === 1 ? 'guard' : 'sage', 0.85);
  });
  // before the doors of the four halls, east and west, and round the ordination hall
  for (const x of [1, -1]) {
    for (const n of [5, -5]) L.guard.push([...inTemple([x * 75.5, n]), 0, UBOSOT.a + (x * Math.PI) / 2, 0.95, STONE[1]]);
    for (const n of [9.5, -9.5]) L.pagoda.push([...inTemple([x * 76, n]), 0, R() * 3, 1.1, STONE[0]]);
    for (const n of [24.5, -24.5]) for (const q of [8, 17, 26, 34]) L.pagoda.push([...inTemple([x * q, n]), 0, R() * 3, 0.95 + 0.2 * R(), STONE[Math.floor(R() * 4)]]); // prettier-ignore
    for (const n of [23, -23]) for (const q of [12.5, 21.5]) L.topiary.push([...inTemple([x * q, n + Math.sign(n) * 2]), 0, R() * 6, 0.9 + 0.3 * R(), 0]); // prettier-ignore
    for (const n of [-14, 14]) L.topiary.push([...inTemple([x * 33.5, n]), 0, R() * 6, 1.1, 0]);
    for (const n of [-26.5, 26.5]) for (const q of [4, 13, 22, 31, 37]) L.pot.push([...inTemple([x * q, n]), 0, 0, 0.9 + 0.4 * R(), R() < 0.5 ? 0x2f5f7a : 0x7a4a2a]); // prettier-ignore
    // yards between the two cloisters
    for (const s of [1, -1]) for (const [p, n] of [[12, 45], [24, 45], [30, 46], [56.5, 12], [56.5, 20]]) L[p > 50 || p === 24 ? 'topiary' : 'pot'].push([...inTemple([x * p, s * n]), 0, R() * 6, 1, 0x36607a]); // prettier-ignore
  }
  for (const [x, y, r, h] of MOUNDS) {
    L.pagoda.push([x + r * 0.2, y + r * 0.1, h * 0.93, 0, 0.42, STONE[1]]);
    L.topiary.push([x - r * 1.05, y + r * 0.45, 0.35, R() * 6, 0.75, 0]);
    L.topiary.push([x + r * 0.15, y - r * 1.1, 0.35, R() * 6, 0.6, 0]);
  }
  // court of the great chedis
  for (const [x, n] of [[-9, 9.5], [-9, -9.5], [6.2, 9.8], [6.2, -9.8], [-28, 11], [-28, -11], [-6, 29], [-4, -27]]) L.topiary.push([...inCourt([x, n]), 0, R() * 6, 1.15, 0]); // prettier-ignore
  for (const [x, n] of [[-30.5, 5], [-30.5, -7], [-24, 13.5], [-19, 13.5], [-24, -13.5], [-19, -13.5], [7.8, 14], [7.8, 28], [7.8, -13], [7.8, -28], [-11, 22]]) L.pot.push([...inCourt([x, n]), 0, 0, 1.1, 0x2f5f7a]); // prettier-ignore
  for (const [x, n] of [
    [16, 5],
    [16, -5],
    [16, 12],
    [16, -12],
  ])
    L.pagoda.push([...inCourt([x, n]), 0, 0, 1.25, STONE[0]]);
  // before the hall of the Reclining Buddha and the library
  for (const [x, y, k, s] of [
    [-4181.5, 201, 'guard', 1.05], [-4186, 212, 'guard', 1.05], [-4176, 192, 'pagoda', 1.2], [-4196, 216, 'pagoda', 1.1], [-4203, 178.5, 'pagoda', 1.1],
    [-4232, 169, 'pagoda', 1.1], [-4252, 182, 'topiary', 1.2], [-4256, 178, 'pot', 1], [-4240, 172, 'topiary', 1], [-4179, 133, 'pagoda', 1.1],
    [-4173, 140, 'topiary', 1.1], [-4178, 153, 'topiary', 1], [-4202, 148, 'topiary', 1], [-4199, 126, 'pagoda', 1], [-4140, 84, 'pot', 1],
    [-4139.5, 101, 'topiary', 1], [-4143, 111, 'pagoda', 1.2], [-4186, 98, 'topiary', 1], [-4192, 92, 'pagoda', 1.1],
  ]) L[k].push([x, y, 0, k === 'guard' ? P.COURT.a + Math.PI / 2 : R() * 6, s, k === 'topiary' ? 0 : k === 'pot' ? 0x2f5f7a : STONE[1]]); // prettier-ignore
  LAMPS.length = 0;
  for (const p of [[27, 23], [-27, 23], [27, -23], [-27, -23], [35, 9], [35, -9], [-35, 9], [-35, -9], [9, 23.5], [-9, 23.5], [9, -23.5], [-9, -23.5], [77, 14], [77, -14], [72, 38], [72, -38],
    [-76, 12], [-76, -12], [48, 62], [25, 63], [-25, 63], [4, 66], [-48, 62], [30, -66], [4, -69], [-25, -66], [50, -64], [-50, -62]]) LAMPS.push(inTemple(p)); // prettier-ignore
  for (const p of [[-27, 7], [-27, -6], [-9, 13], [-7, -11], [5, 30], [6, -28], [16, 30], [16, 12], [16, -12], [16, -30], [16, 48]]) LAMPS.push(inCourt(p)); // prettier-ignore
  for (const p of [[-4180, 205], [-4190, 212], [-4212, 217], [-4236, 206], [-4262, 197], [-4254, 176], [-4236, 170], [-4228, 150], [-4238, 140], [-4222, 121], [-4209, 112],
    [-4196, 84], [-4176, 72], [-4146, 84], [-4132, 96], [-4150, 113], [-4173.4, 111.6], [-4172, 134], [-4206, 146], [-4176, 160], [-4170, 176], [-4170, 196]]) LAMPS.push(p); // prettier-ignore
  for (const [x, y] of LAMPS) L.lamp.push([x, y, 0, 0, 1, 0xffffff]);
  // step aside for walls, stairs and columns
  for (const k in L)
    for (const o of L[k]) {
      const m = P.ASIDE.find(([x, y]) => Math.abs(x - o[0]) + Math.abs(y - o[1]) < 0.15);
      if (m) [o[0], o[1]] = [m[2], m[3]];
    }
  LAMPS.forEach((p, i) => (LAMPS[i] = L.lamp[i].slice(0, 2)));
  return L;
}
// white canopies over the open courts: x, y, length, width, bearing
export function tents(g, fine) {
  for (const [x, y, L, W, a] of [[-4185.5, 175.5, 15, 10.6, 1.979], [-4162.7, 119.2, 13.6, 9.4, 1.961], [-4214, 158, 9.5, 8, 0.39]]) {
    g.push().at(x, y, a);
    const o = { E: false },
      n = Math.round(L / 4.6);
    for (let i = 0; i < n; i++) {
      const c = -L / 2 + (L * (i + 0.5)) / n;
      g.ink(0xf2f0ea, Q.cloth, 0.45).loft([[1, 3.1], [0.62, 3.9], [0.12, 5.0], [0, 5.1]], [[L / n / 2, W / 2], [-L / n / 2, W / 2], [-L / n / 2, -W / 2], [L / n / 2, -W / 2]], c, 0, 0); // prettier-ignore
    }
    if (fine) for (let i = 0; i <= n; i++) for (const s of [1, -1]) g.ink(0xb9bcbc, Q.wood, 0.3).box(-L / 2 + (L * i) / n, 0, (s * W) / 2, 0.09, 3.1, 0.09, 1, o);
    g.pop();
  } // prettier-ignore
}
// where visitors walk and where they gather: points, width, people per metre; then middle, how many, radius
export const PATHS = [
  [[[-33, 22.4], [33, 22.4], [33, -22.4], [-33, -22.4], [-33, 22.4]].map(inTemple), 2.4, 0.22],
  [[[79, 44], [79, -44]].map(inTemple), 3, 0.2],
  [[[-79, 40], [-79, -44]].map(inTemple), 3, 0.25],
  [[[-50, 67], [58, 67]].map(inTemple), 3, 0.1],
  [[[-44, -69.5], [58, -69.5]].map(inTemple), 3, 0.14],
  [[[-27, 12], [-27, -12]].map(inCourt), 3, 0.4],
  [[[-26, 12.4], [-10, 11.5], [-9, -11], [-26, -13]].map(inCourt), 2, 0.25],
  [[[14.5, 52], [14.5, -52]].map(inCourt), 2.6, 0.24],
  [[[-4250, 168], [-4190, 192], [-4180, 206], [-4192, 218], [-4246, 199]], 3, 0.24],
  [[[-4176, 107.2], [-4146, 121], [-4124, 118]], 3, 0.16],
  [[[-4226, 148], [-4212, 118], [-4190, 80]], 2.4, 0.12],
]; // prettier-ignore
export const CROWDS = [
  [[-4185, 203], 16, 5], [inCourt([-27, 0]), 9, 3], [inCourt([5.6, 11]), 6, 2], [inTemple([31.5, 0]), 10, 3], [inTemple([79, 0]), 12, 4], [inCourt([14, 0]), 8, 3],
  [[-4243, 105], 10, 3], [[-4181, 106.6], 6, 2], [[-4176, 142], 6, 3],
]; // prettier-ignore
