// The Dragon Lotus temple north of Charoen Krung, the gate in the Odeon circle and the white and gold hall of Wat Traimit beyond it.
// tier 0: as it is drawn from afar; tier 1: near by, with ribs, dragons, brackets, doors and lanterns.
import { Vector3 } from 'three';
import { M } from '../../build.js';
import { H } from '../../hero/solid.js';
import { glow, share } from './street.js';
import { row, sign } from './signs.js';
import * as people from '../../mod/people.js';
import { service } from '../../mod/cables.js';

const PI = Math.PI,
  V = (x, y, z) => new Vector3(x, y, z);
const TILE = 0xb9552e,
  GLAZE = 0x2f7a4a,
  POST = 0xb01c10,
  WALL = 0xe6d8b8;
// Roof of the southern Chinese kind: slopes that hollow towards the eaves, a ridge that sweeps up into swallow tails.
// L along the ridge, W across, y at the eaves, r how high it rises.
const ROWS = [0, 0.2, 0.42, 0.66, 0.92, 1];
function sino(b, L, W, y, r, { fine = true, c = TILE, tail = 0.09, dragons = false } = {}) {
  const nx = fine ? 10 : 4,
    nz = fine ? ROWS.length - 1 : 2;
  const P = (i, j, s) => {
    const u = (i / nx) * 2 - 1,
      t = fine ? ROWS[j] : j / nz,
      lift = Math.abs(u) ** 3.2 * L * tail * (0.45 + 0.55 * (1 - t));
    return V((u * L) / 2, y + r * (1 - t) ** 1.45 + lift, s * t * (W / 2));
  };
  b.ink(c, H.tile);
  const len = Math.hypot(W / 2, r),
    down = (j) => (1 - (fine ? ROWS[j] : j / nz)) * len;
  for (const s of [1, -1])
    for (let j = 0; j < nz; j++) {
      if (fine && j === nz - 1) b.ink(GLAZE, H.tile); // the lowest courses are glazed green
      for (let i = 0; i < nx; i++) {
        const q = [P(i, j + 1, s), P(i + 1, j + 1, s), P(i + 1, j, s), P(i, j, s)],
          x = q.map((p) => p.x),
          U = [[x[0], down(j + 1)], [x[1], down(j + 1)], [x[2], down(j)], [x[3], down(j)]]; // prettier-ignore
        s > 0 ? b.quad(...q, null, U) : b.quad(q[1], q[0], q[3], q[2], null, [U[1], U[0], U[3], U[2]]);
      }
      b.ink(c, H.tile);
    }
  // gable walls with their fire-wall coping
  for (const e of [0, nx]) {
    b.ink(WALL, H.white);
    for (let j = 0; j < nz; j++) {
      const a = P(e, j, 1),
        d = P(e, j + 1, 1),
        f = P(e, j + 1, -1),
        g = P(e, j, -1);
      e ? b.quad(d, f, g, a) : b.quad(f, d, a, g);
      if (fine) for (const [p, q] of [[a, d], [g, f]]) b.ink(0x3a5a8a, H.clean).rod([p.x, p.y + 0.12, p.z], [q.x, q.y + 0.12, q.z], 0.2, 0.2, 4).ink(WALL, H.white); // prettier-ignore
    }
  }
  // relief on the gables: a round flower between painted scrolls
  if (fine)
    for (const e of [-1, 1]) {
      const x = (e * L) / 2,
        h = y + r * 0.34 + L * tail * 0.6,
        q = Math.min(r * 0.2, 0.9);
      b.push().move(x, h, 0).tilt(0, (-e * PI) / 2); // prettier-ignore
      b.ink(0x2f5f9a, H.clean).loft([[q * 1.25, 0], [q * 1.2, 0.08], [0, 0.08]], 12).ink(0xd8a030, H.gilt).loft([[q, 0.08], [q * 0.8, 0.16], [0, 0.16]], 8).ink(0xc03020, H.clean).loft([[q * 0.45, 0.16], [0, 0.3]], 6); // prettier-ignore
      b.pop();
      for (const z of [-1, 1]) for (const [k, w, t] of [[1.9, 0.7, 0.5], [2.7, 0.55, 0.36], [3.4, 0.4, 0.24]]) b.ink([0x2f7a4a, 0xc05a2a, 0x2f5f9a][Math.round(k) % 3], H.clean).box(x, h - q * (k - 1.4), z * q * k, 0.14, q * t * 2, q * w); // prettier-ignore
    }
  // ridge
  for (let i = 0; i < nx; i++) {
    const p = P(i, 0, 1),
      q = P(i + 1, 0, 1);
    b.ink(fine ? 0xe8dcc0 : c, H.clean).rod([p.x, p.y + 0.25, 0], [q.x, q.y + 0.25, 0], 0.34, 0.34, 4);
    if (fine)
      for (const [t, c] of [
        [0.27, [0x2f6a4a, 0x2f5590][i % 2]],
        [0.73, [0xa8402a, 0xb88a3a][i % 2]],
      ]) {
        // painted panels let into its sides, a gilt boss on each
        const X = p.x + (q.x - p.x) * t,
          Y = p.y + (q.y - p.y) * t;
        b.ink(c, H.clean)
          .box(X, Y + 0.1, 0, (q.x - p.x) * 0.38, 0.3, 0.58)
          .ink(0xd8a030, H.gilt)
          .box(X, Y + 0.18, 0, 0.16, 0.14, 0.66);
      }
  }
  for (const e of [-1, 1]) {
    const p = P(e > 0 ? nx : 0, 0, 1);
    b.ink(0x3a8a5a, H.clean).rod([p.x, p.y + 0.3, 0], [p.x + e * L * 0.045, p.y + L * 0.06, 0], 0.26, 0.04, 4);
  }
  if (!fine || !dragons) return;
  // two dragons and the pearl between them
  const top = y + r + 0.8;
  b.ink([1, 0.35, 0.08], H.neon).loft([[0, 0.5], [0.3, 0.75], [0.38, 1], [0.3, 1.25], [0, 1.5]], 10, 0, top - 0.4); // prettier-ignore
  for (const e of [-1, 1]) {
    let a = null;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        x = e * (1.3 + t * L * 0.3),
        h = top + 0.45 + Math.sin(t * 11) * 0.42 * (1 - t * 0.4) + (t < 0.12 ? 0.35 : 0),
        q = [x, h, Math.sin(t * 7) * 0.18],
        w = 0.24 * (1 - t * 0.75) + 0.03;
      if (a) {
        b.ink(i % 2 ? 0x2f8a5a : 0xd8a030, H.gilt).rod(a, q, w * 1.05, w, 6);
        if (i % 2) b.ink(0xd8402a, H.clean).box(q[0], q[1] + w * 0.8, q[2], 0.14, 0.3, 0.05, 0.2);
      }
      a = q;
    }
    b.ink(0xd8a030, H.gilt).box(e * 1.12, top + 0.62, 0, 0.62, 0.36, 0.34, 0.8).rod([e * 1.3, top + 1, 0.1], [e * 1.75, top + 1.5, 0.25], 0.05, 0.02, 4).rod([e * 1.3, top + 1, -0.1], [e * 1.75, top + 1.5, -0.25], 0.05, 0.02, 4); // prettier-ignore
  }
}
// a hall: ridge along local x, its doors to +z
function hall(b, u, v, F, turn, L, W, h, r, o = {}) {
  const [x, y] = F(u, v),
    fine = o.fine !== false;
  b.at(x, y, turn, 0);
  b.ink(0xa8a298, H.stone).box(0, 0, 0, L + 1.6, 0.5, W + 1.6);
  b.ink(o.wall || WALL, H.white).box(0, 0.5, -W * 0.08, L * 0.94, h - 0.5, W * 0.72);
  if (fine) {
    // red plinth, and round lattice windows in the side walls
    b.ink(0x8a1a10, H.clean).box(0, 0.5, -W * 0.08, L * 0.945, 1, W * 0.725);
    for (const e of [-1, 1])
      for (const z of [-0.27, 0.11]) {
        b.push().move((e * L * 0.94) / 2, h * 0.58, W * z).tilt(0, (-e * PI) / 2); // prettier-ignore
        const q = Math.min(1.1, W * 0.09);
        b.ink(0xb8b0a0, H.stone).loft([[q * 1.2, 0], [q * 1.15, 0.1], [0, 0.1]], 14).ink([0.9, 0.42, 0.14], H.lamp).loft([[q * 0.95, 0.1], [0, 0.12]], 14).ink(0x2f7a4a, H.clean); // prettier-ignore
        for (const t of [-0.5, 0, 0.5]) b.box(t * q, 0.1, 0, 0.1, 0.08, q * 1.7).box(0, 0.1, t * q, q * 1.7, 0.08, 0.1);
        b.pop();
      }
    const n = Math.max(3, Math.round(L / 3.6));
    for (let i = 0; i <= n; i++) {
      const X = -L * 0.46 + (i / n) * L * 0.92;
      b.ink(POST, H.clean).loft([[0.24, 0.5], [0.22, h]], 8, X, 0, W * 0.42).ink(0x9a9488, H.stone).loft([[0.38, 0.5], [0.3, 0.85]], 8, X, 0, W * 0.42); // prettier-ignore
      if (i === n) break;
      const c = X + (L * 0.46) / n;
      // doors with gilt studs, carved lintel, blue and green beams above
      b.ink(i % 2 ? 0x7a140c : 0x8a1a10, H.clean).box(c, 0.5, W * 0.285, (L * 0.66) / n, h * 0.56, 0.12);
      b.ink([1, 0.5, 0.16], H.lamp).box(c, 0.6, W * 0.29, (L * 0.24) / n, h * 0.5, 0.14);
      b.ink(0xd8a030, H.gilt).box(c, h * 0.64, W * 0.3, (L * 0.8) / n, 0.5, 0.14);
      b.ink([0x2a5a9a, 0x2f7a4a][i % 2], H.clean)
        .box(c, h - 0.75, W * 0.42, (L * 0.92) / n, 0.42, 0.26)
        .ink(0xd8a030, H.gilt)
        .box(c, h - 0.32, W * 0.42, (L * 0.92) / n, 0.14, 0.3);
      for (const e of [-0.22, 0.22]) b.ink(0xc83a2a, H.clean).box(c + (e * L) / n, h - 0.18, W * 0.46, 0.4, 0.24, 0.6, 0.6);
    }
  }
  sino(b, L, W * 1.12, h, r, { fine, ...o });
}
// ---- the temple ----
export const AXIS = 0.912,
  O = [-2290, -128];
export const inTemple = (u, v) => [
  O[0] + Math.cos(AXIS) * u - Math.sin(AXIS) * v,
  O[1] + Math.sin(AXIS) * u + Math.cos(AXIS) * v,
];
// u, v, turn against the axis, length, breadth, height of the walls, rise of the roof
const FACE = AXIS - PI / 2, // doors look back down the lane
  HALLS = [[5, 14, 0, 16, 10, 5, 3], [5, -19, 0, 16, 10, 5, 3], [4, -2.5, 0, 15, 11, 6.6, 3.8, 1], [22, 21, 1, 26, 8, 4.6, 2.4], [22, -25, 3, 26, 8, 4.6, 2.4], [27, -2.5, 0, 25, 17, 8.2, 5.4, 1], [50, -2.5, 0, 20, 12, 7, 4, 1], [50, 19, 0, 15, 11, 6, 3.4], [50, -24, 0, 15, 11, 6, 3.4], [-15, 17, 1, 24, 18, 7.5, 5], [-7, -34, 0, 20, 14, 6, 4]]; // prettier-ignore
const ground = [[-17, -42], [60, -34], [60, 28], [0, 30], [-28, 28], [-28, 6.5], [-78, 6.5], [-78, -6.5], [-17, -6.5]]; // prettier-ignore
export function farTemple(b) {
  for (const [u, v, q, L, W, h, r] of HALLS) hall(b, u, v, inTemple, FACE + (q * PI) / 2, L, W, h, r, { fine: false });
  gate(b, false);
  mondop(b, false);
}
export function nearTemple(k, put) {
  k.flat(ground.map((p) => inTemple(...p)).reverse(), 0.05, 'paving', { tint: [0.72, 0.6, 0.52], a: AXIS });
  for (const [u, v, q, L, W, h, r, d] of HALLS)
    k.solid((b) => hall(b, u, v, inTemple, FACE + (q * PI) / 2, L, W, h, r, { dragons: !!d }));
  k.solid((b) => {
    // gate on the road: three bays, the middle one raised
    const [x, y] = inTemple(-75, 0);
    b.at(x, y, FACE);
    for (const X of [-5.4, -2.4, 2.4, 5.4])
      b.ink(POST, H.clean)
        .box(X, 0, 0, 0.6, Math.abs(X) < 3 ? 6.4 : 5, 0.6)
        .ink(0x9a9488, H.stone)
        .box(X, 0, 0, 0.95, 0.8, 0.95);
    b.ink(0x2a5a9a, H.clean)
      .box(0, 5, 0, 5.4, 1.1, 0.4)
      .ink(0xd8a030, H.gilt)
      .box(0, 4.86, 0, 5.4, 0.14, 0.5)
      .box(0, 6.1, 0, 5.4, 0.14, 0.5);
    for (const s of [-1, 1]) b.ink(0x2f7a4a, H.clean).box(s * 3.9, 4, 0, 3, 0.8, 0.36);
    sino(b, 7, 3, 6.4, 1.3, { dragons: true });
    for (const s of [-1, 1]) {
      const [X, Y] = inTemple(-75, s * 4.1);
      b.at(X, Y, FACE);
      sino(b, 3.8, 2.4, 5, 0.9);
    }
    gate(b, true);
    mondop(b, true);
  });
  // urns before the doors, lanterns in the courts, people with incense
  for (const [u, v] of [
    [-9, 0],
    [-8, -1.8],
    [14.5, -2.5],
    [15.5, 4],
    [15.5, -9],
    [39.5, -2.5],
  ]) {
    const [x, y] = inTemple(u, v);
    put('urn', x, y, 0.06, { s: u > 0 ? 1.1 : 1.5 });
    share('steam', x, y, 0, u, 0xffffff, 0.3 + v * 0.01, 1.5);
    people.crowd('18_23_yw', x, y, 0.06, 4, 2.6, undefined);
  }
  for (const [u, n, h] of [[-1.8, 9, 5.9], [15, 7, 6.6], [17.5, 7, 6.9], [42.5, 6, 6]]) for (let i = 0; i < n; i++) put('lantern', ...inTemple(u, -2.5 + (i - (n - 1) / 2) * 1.8), h - 0.4, { color: 0xff3a18, s: 1.2 }); // prettier-ignore
  for (let u = -70; u < -20; u += 5) for (const v of [-2.6, 0, 2.6]) put('lantern', ...inTemple(u, v), 5.2, { s: 1.05 });
  // the cords they hang on, from the gate to the eaves of the first hall
  for (const v of [-2.6, 0, 2.6]) for (let u = -75; u < 0; u += 25) service('18_23_yt', [...inTemple(u, v), 5.45], [...inTemple(u + 25, v), 5.45]); // prettier-ignore
  // sellers of incense, flowers and fruit along the way in, trees in pots in the courts
  for (let u = -70, i = 0; u < -14; u += 4.6, i++)
    for (const v of [-4.9, 4.9]) {
      const [x, y] = inTemple(u, v),
        a = AXIS + (v > 0 ? 0 : PI);
      put(i % 3 ? 'heap' : 'cart', x, y, 0.06, { a, color: i % 2 ? 0xd8a020 : 0xc8201a });
      put(i % 2 ? 'parasol' : 'tent', x, y, 0.06, {
        a,
        color: [0xc8201a, 0xd8a020, 0xe8e4d8, 0x2a7a4a][(i + (v > 0 ? 2 : 0)) % 4],
        s: 0.95,
      });
    }
  for (const [u, v] of [[-3.5, 5.5], [-3.5, -11], [13, 8], [13, -13], [38.5, 8], [38.5, -13], [42, 14], [42, -19]]) share(u < 0 ? 'planter' : 'shrub', ...inTemple(u, v), 0.06, u, 0xffffff, 0.5); // prettier-ignore
  people.walkway('18_23_yw', [[...inTemple(-78, 0), 0.05], [...inTemple(-8, 0), 0.05]], { width: 7, perMetre: 0.35 }); // prettier-ignore
}
export function templeLights() {
  for (let u = -72; u < 0; u += 8) glow(...inTemple(u, 0), 4.4, [1, 0.42, 0.14], 6);
  for (const [u, v, q] of [[-4, 12, 5], [-4, -16, 5], [-4, -2, 9], [14, -2, 9], [14, 12, 6], [14, -17, 6], [40, -2, 7], [40, 16, 4], [40, -20, 4], [-10, -26, 4], [28, 12, 5], [28, -16, 5]]) glow(...inTemple(u, v), 4, [1, 0.55, 0.2], q); // prettier-ignore
  const [x, y] = inTemple(-76.2, 0);
  sign({
    x,
    y,
    h: 5.1,
    a: FACE,
    w: 4.2,
    H: 0.92,
    d: 0.08,
    style: 'gilt',
    shape: 'notch',
    look: [0x14306a, 0xffc040],
    seed: 0.2,
    art: (F, w, h) => row(F, '龍蓮寺', 'song', 0, 0, w * 0.8, h * 0.74),
  });
  for (const [x, y] of [[9, 0], [-9, 0], [6, 7], [-6, 7], [6, -7], [-6, -7]]) glow(GATE[0] + x, GATE[1] + y, 7, [1, 0.62, 0.3], 14); // prettier-ignore
  glow(...HALL, 14, [1, 0.8, 0.5], 22);
}
// ---- gate in the Odeon circle: two storeys of green and gold eaves on red columns, looking east and west ----
export const GATE = [-1908, -827];
function gate(b, fine) {
  b.at(...GATE, PI / 2);
  b.ink(0xb8b2a4, H.stone).box(0, 0, 0, 17, 0.5, 7).box(0, 0.5, 0, 16, 0.4, 6);
  for (const x of [-6.6, -3.1, 3.1, 6.6]) {
    const t = Math.abs(x) < 4 ? 9.4 : 7;
    b.ink(POST, fine ? H.limelit : M.plain).box(x, 0.9, 0, 0.95, t, 0.95);
    b.ink(0xd8d0bc, H.stone).box(x, 0.9, 0, 1.6, 1.3, 1.6);
    if (fine)
      b.ink(0xd8a030, H.gilt)
        .box(x, 2.2, 0, 1.1, 0.16, 1.1)
        .box(x, t - 0.4, 0, 1.1, 0.3, 1.1);
  }
  b.ink(0x1f4a8a, H.clean)
    .box(0, 7.6, 0, 6.4, 1.9, 0.6)
    .ink(0x1f6a4a, H.clean)
    .box(-4.85, 5.9, 0, 3.6, 1.3, 0.5)
    .box(4.85, 5.9, 0, 3.6, 1.3, 0.5);
  if (fine) for (const [x, y, w] of [[0, 7.5, 6.6], [0, 9.5, 6.6], [-4.85, 5.8, 3.7], [4.85, 5.8, 3.7], [-4.85, 7.2, 3.7], [4.85, 7.2, 3.7]]) b.ink(0xd8a030, H.gilt).box(x, y, 0, w, 0.16, 0.72); // prettier-ignore
  const o = { fine, c: 0xc88a1e };
  sino(b, 8.4, 4, 10.1, 1.8, { ...o, dragons: fine });
  sino(b, 5.6, 2.6, 12.3, 1.4, o);
  b.ink(POST, H.clean).box(0, 11, 0, 4.6, 1.4, 0.5);
  for (const s of [-1, 1]) {
    b.at(GATE[0], GATE[1] + s * 5.2, PI / 2);
    sino(b, 4.6, 3.2, 7.7, 1.2, o);
  }
}
// ---- the great hall of Wat Traimit: three terraces of white marble, a square shrine with four porches, a gilded spire ----
export const HALL = [-1848.5, -767];
function mondop(b, fine) {
  const w = fine ? H.limelit : M.white,
    g = fine ? H.gilt : M.gold,
    a = 0.14;
  b.at(...HALL, a).ink(0xf2eee4, w);
  b.box(0, 0, 0, 52, 5.2, 32).box(0, 5.2, 0, 40, 5, 27).box(0, 10.2, 0, 27, 5.6, 23).box(0, 15.8, 0, 14.5, 9.5, 14.5);
  b.box(0, 5.2, 0, 53, 0.4, 33, 0.985).box(0, 10.2, 0, 41, 0.4, 28, 0.985).box(0, 15.8, 0, 28, 0.4, 24, 0.985);
  if (fine) {
    for (const [L, W, y, h, n, m] of [
      [52, 32, 0, 5.2, 13, 8],
      [40, 27, 5.2, 5, 10, 7],
      [27, 23, 10.2, 5.6, 7, 6],
    ]) {
      for (let i = 0; i <= n; i++)
        for (const s of [-1, 1]) b.ink(0xf6f2ea, w).box(-L / 2 + (i / n) * L, y, s * (W / 2 + 0.2), 0.6, h, 0.6);
      for (let i = 1; i < m; i++)
        for (const s of [-1, 1]) b.ink(0xf6f2ea, w).box(s * (L / 2 + 0.2), y, -W / 2 + (i / m) * W, 0.6, h, 0.6);
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1])
          b.ink([1, 0.72, 0.36], H.lamp)
            .box(-L / 2 + ((i + 0.5) / n) * L, y + 0.9, s * (W / 2 + 0.02), (L / n) * 0.42, h * 0.55, 0.08)
            .ink(0xd8a030, g)
            .box(-L / 2 + ((i + 0.5) / n) * L, y + 0.9 + h * 0.55, s * (W / 2 + 0.06), (L / n) * 0.56, 0.7, 0.12, 0.3);
      // rail round the terrace
      for (const s of [-1, 1])
        b.ink(0xf6f2ea, w)
          .box(0, y + h, s * (W / 2 + 0.1), L, 0.9, 0.2)
          .box(s * (L / 2 + 0.1), y + h, 0, 0.2, 0.9, W);
    }
    // stairs up the front
    for (let i = 0; i < 16; i++) b.ink(0xe8e2d6, H.stone).box(0, 0, 16 + (16 - i) * 0.34, 9, 0.33 * (i + 1), 0.36);
  }
  // porches: gilt gables under two overlapping roofs
  for (let i = 0; i < 4; i++) {
    b.at(...HALL, a + (i * PI) / 2, 15.8);
    for (const x of [-2.6, 2.6]) b.ink(0xf6f2ea, w).box(x, 0, 9.6, 0.8, 6, 0.8);
    for (const [y, l, q] of [
      [6, 4.4, 3.8],
      [7.6, 2.6, 3],
    ]) {
      const G = (x, h, z) => V(x, y + h, 7 + z);
      b.ink(0xb8481c, fine ? H.tile : M.tile);
      const U = [[0, 0], [l, 0], [l, 5], [0, 5]]; // prettier-ignore
      b.quad(G(q, -0.4, l), G(q, -0.4, -2), G(0, q * 1.15, -2), G(0, q * 1.15, l), null, U);
      b.quad(G(-q, -0.4, -2), G(-q, -0.4, l), G(0, q * 1.15, l), G(0, q * 1.15, -2), null, U);
      b.ink(0xe0a838, g).tri(G(-q * 0.9, -0.3, l - 0.2), G(q * 0.9, -0.3, l - 0.2), G(0, q * 1.05, l - 0.2));
      if (fine) for (const s of [-1, 1]) b.rod([s * q, y - 0.4, 7 + l], [0, y + q * 1.15, 7 + l], 0.16, 0.16, 4);
      b.rod([0, y + q * 1.15, 7 + l], [0, y + q * 1.15 + 1.5, 7 + l + 0.5], 0.13, 0.02, 4);
    }
  }
  // stepped roof and spire
  b.at(...HALL, a, 0);
  let y = 25.3,
    r = 8.4;
  for (let i = 0; i < 6; i++) {
    b.ink(i % 2 ? 0xb8481c : 0xe0a838, i % 2 ? (fine ? H.tile : M.tile) : g).box(0, y, 0, r * 2, 1.7 - i * 0.12, r * 2, 0.8);
    if (fine) for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.ink(0xe0a838, g).rod([s * r, y, t * r], [s * (r + 0.35), y + 1.4, t * (r + 0.35)], 0.13, 0.02, 4); // prettier-ignore
    y += 1.7 - i * 0.12;
    r *= 0.79;
  }
  const n = fine ? 16 : 8;
  b.ink(0xe8b040, g).loft([[r * 1.05, y], [r * 1.25, y + 0.6], [r * 0.9, y + 2.2], [r * 0.62, y + 3.6], [r * 0.66, y + 4]], n); // prettier-ignore
  y += 4;
  const rings = fine ? 11 : 1;
  for (let i = 0; i < rings; i++) {
    const t = i / rings,
      q = r * 0.6 * (1 - t) ** 1.1 + 0.12,
      h = 9 / rings;
    b.loft([[q, y + i * h], [q * (fine ? 0.98 : 0.4), y + i * h + h * 0.6], [q * (fine ? 0.76 : 0.2), y + i * h + h]], n); // prettier-ignore
  }
  b.loft([[0.16, y + 9], [0.2, y + 10], [0.03, y + 14]], 6); // prettier-ignore
}
