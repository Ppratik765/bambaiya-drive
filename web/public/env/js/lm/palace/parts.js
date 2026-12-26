// Smaller pieces that several buildings share: pillars, brackets, crowned windows, steps, balustrades, statues, pavilions.
import { P, CUT, redent, square, ring } from './make.js';
import { thai, pitch, horn } from './roof.js';
import { prasat, needle } from './spire.js';
const W = 0xffffff;
export const WHITE = 0xf1ecdf,
  MARBLE = 0xd9d6cd;
// folded square pillar with a lotus capital. r half width, from y0 to y1; c, mat: its shaft
export function pillar(m, x, z, y0, y1, r, c = WHITE, mat = P.plaster, pal = 0, cap = P.gilt) {
  const h = y1 - y0;
  if (!m.fine) {
    if (r > 0.31)
      m.ink(c, mat, pal).box(x, y0, z, r * 1.9, h, r * 1.9, { open: true, sides: Math.abs(x) > Math.abs(z) * 2 ? 'ews' : 'sne' });
    return;
  }
  const S = r > 0.3 ? redent(1, 0.2) : square;
  m.ink(cap === P.plaster ? WHITE : W, cap).loft([[r * 1.35, 0], [r * 1.05, h * 0.05]], S, { x, y: y0, z }); // prettier-ignore
  m.ink(c, mat, pal).loft([[r * 1.02, h * 0.05], [r * 0.92, h * 0.88]], S, { x, y: y0, z }); // prettier-ignore
  m.ink(cap === P.plaster ? WHITE : W, cap).loft([[r * 0.96, h * 0.88], [r * 1.3, h * 0.965], [r * 1.05, h]], S, { x, y: y0, z }); // prettier-ignore
}
// gilded bracket from a pillar out to the eave: (x, z) foot, dir [dx, dz] outwards, reach and rise
export function bracket(m, x, y, z, dx, dz, reach, rise, c = W, mat = P.gilt) {
  if (!m.fine) return;
  m.push().move(x, y, z).turn(Math.atan2(-dz, dx)).ink(c, mat);
  m.card([
    [0, 0],
    [0.1 * reach, 0.3 * rise],
    [0.45 * reach, 0.62 * rise],
    [reach, rise],
    [0.86 * reach, rise],
    [0.3 * reach, 0.78 * rise],
    [0, 0.45 * rise],
  ]);
  m.pop();
}
// row of things along a rectangle: f(x, z, dx, dz, k) with the outward direction
export function around(a, b, nx, nz, f) {
  let k = 0;
  for (let i = 0; i < nx; i++) f(-a + (2 * a * i) / (nx - 1), b, 0, 1, k++);
  for (let i = 1; i < nz; i++) f(a, b - (2 * b * i) / (nz - 1), 1, 0, k++);
  for (let i = 1; i < nx; i++) f(a - (2 * a * i) / (nx - 1), -b, 0, -1, k++);
  for (let i = 1; i < nz - 1; i++) f(-a, -b + (2 * b * i) / (nz - 1), -1, 0, k++);
}
// Doorway or window with a crowned frame on a wall facing local +z at depth z. w, h of the leaf; crown: height of the pediment
export function opening(m, x, y, z, w, h, { crown = 1.1, frame = W, mat = P.gilt, leaf = 0x1b1410, spire = 0 } = {}) {
  const f = w * 0.22,
    H = h + crown * w * 0.9;
  m.push().move(x, y, z);
  m.ink(leaf, P.door).quad([-w / 2, 0, 0.05], [w / 2, 0, 0.05], [w / 2, h, 0.05], [-w / 2, h, 0.05]);
  m.ink(frame, mat);
  if (!m.fine) {
    m.face([-w * 0.95, h * 0.7, 0.03], [w * 0.95, h * 0.7, 0.03], [0, H + f * 2, 0.03]);
    m.pop();
    return;
  }
  for (const s of [1, -1]) {
    m.box(s * (w / 2 + f / 2), 0, 0.12, f, h, 0.24, { sides: 'sew', open: true });
    m.box(s * (w / 2 + f * 0.8), -0.12, 0.14, f * 1.9, 0.24, 0.34, { sides: 'sew' });
    m.box(s * (w / 2 + f * 0.8), h * 0.94, 0.14, f * 1.7, h * 0.06, 0.32, { sides: 'sew' });
  }
  m.box(0, h, 0.13, w + 3.4 * f, f * 0.8, 0.34, { sides: 'sew', under: true });
  const n = 3,
    y0 = h + f * 0.8,
    T = H - h;
  for (let i = 0; i < n; i++) {
    const a = (w * 0.72 + f) * (1 - i * 0.27),
      b = y0 + (T * i) / (n + 0.6);
    m.ink(0x6a1712, P.carve).face([-a, b, 0.1 - i * 0.01], [a, b, 0.1 - i * 0.01], [0, b + T * 0.52, 0.1 - i * 0.01], [[0, 0], [2 * a, 0], [a, T * 0.52]], 2 * a, T * 0.52, a / (T * 0.52)); // prettier-ignore
    m.ink(frame, mat);
    for (const s of [1, -1]) m.rod([s * a * 1.08, b - 0.03, 0.14], [0, b + T * 0.56, 0.14], 0.08 * w, 0.065 * w, 3);
  }
  m.rod([0, y0 + T * 0.95, 0.1], [0, y0 + T * (1.35 + spire), 0.08], 0.07 * w, 0.005, 3);
  m.pop();
}
// flight of steps down towards local +z: top edge at (x, y, z), width w, with sloping cheeks
export function steps(m, x, y, z, w, { c = MARBLE, run = 0.32, rise = 0.17, cheek = 0.35, to = 0, rail = 0 } = {}) {
  const n = Math.max(1, Math.round((y - to) / rise)),
    r = (y - to) / n;
  m.ink(c, P.stone);
  if (!m.fine) {
    m.quad([x - w / 2, to, z + n * run], [x + w / 2, to, z + n * run], [x + w / 2, y, z], [x - w / 2, y, z]);
  } else
    for (let i = 0; i < n; i++) {
      const Y = y - i * r,
        Z = z + i * run;
      m.quad([x - w / 2, Y, Z + run], [x + w / 2, Y, Z + run], [x + w / 2, Y, Z], [x - w / 2, Y, Z]);
      m.quad([x - w / 2, Y - r, Z + run], [x + w / 2, Y - r, Z + run], [x + w / 2, Y, Z + run], [x - w / 2, Y, Z + run]);
    }
  if (cheek)
    for (const s of [1, -1]) {
      m.ink(WHITE, P.plaster);
      const X = x + s * (w / 2 + cheek / 2),
        l = n * run,
        a = cheek / 2,
        q = 0.45;
      const A = [X - a, to, z + l + 0.2],
        B = [X + a, to, z + l + 0.2],
        C = [X + a, to + q, z + l + 0.2],
        D = [X - a, to + q, z + l + 0.2],
        E = [X + a, y + q, z],
        F = [X - a, y + q, z];
      m.quad(A, B, C, D).quad(D, C, E, F);
      m.quad(B, [X + a, to, z], E, C).quad([X - a, to, z], A, D, F);
      if (!rail || !m.fine) continue;
      // sloping balustrade between stout end posts
      const e = z + l + 0.2,
        up = (Z) => y + q + ((to - y) * (Z - z)) / (l + 0.2);
      m.ink(WHITE, P.fringe, CUT.rail).strip([[X, up(z), z], [X, up(e), e]], rail); // prettier-ignore
      m.ink(WHITE, P.plaster);
      const [y1, y2] = [up(z) + rail, up(e) + rail];
      m.quad([X - 0.15, y2 - 0.12, e], [X + 0.15, y2 - 0.12, e], [X + 0.15, y1 - 0.12, z], [X - 0.15, y1 - 0.12, z]);
      for (const g of [1, -1]) {
        const v = [[X + g * 0.15, y2 - 0.26, e], [X + g * 0.15, y1 - 0.26, z], [X + g * 0.15, y1 - 0.12, z], [X + g * 0.15, y2 - 0.12, e]]; // prettier-ignore
        g > 0 ? m.quad(...v) : m.quad(v[1], v[0], v[3], v[2]);
      }
      for (const Z of [e, (z + e) / 2]) {
        m.box(X, up(Z) - 0.5, Z, 0.44, rail + 0.72, 0.44, { open: true }).box(X, up(Z) + rail + 0.22, Z, 0.56, 0.12, 0.56, { under: true }); // prettier-ignore
        m.loft([[0.2, 0], [0.1, 0.1], [0.24, 0.3], [0.2, 0.44], [0.01, 0.62]], 7, { x: X, y: up(Z) + rail + 0.34, z: Z }); // prettier-ignore
      }
    }
}
// balustrade along points [x, z] at height y; walls on the right of the way
export function balustrade(m, Q, y, h = 0.95, { closed = false, c = WHITE, posts = 3.2 } = {}) {
  const R = closed ? [...Q, Q[0]] : Q;
  m.ink(c, P.fringe, CUT.rail).strip(R.map(([x, z]) => [x, y, z]), h); // prettier-ignore
  if (!m.fine) return;
  m.ink(c, P.plaster);
  for (let i = 1; i < R.length; i++) {
    const a = R[i - 1],
      b = R[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / posts));
    m.push()
      .move((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)
      .turn(Math.atan2(a[1] - b[1], b[0] - a[0]));
    m.box(0, y + h - 0.12, 0, l, 0.14, 0.26, { under: true });
    m.box(0, y, 0, l, 0.12, 0.24);
    for (let k = 0; k < n; k++) {
      m.box(-l / 2 + (k * l) / n, y, 0, 0.3, h + 0.16, 0.3, { open: true, sides: 'sn' });
      m.loft([[0.17, 0], [0.09, 0.12], [0.14, 0.24], [0.01, 0.46]], 4, { x: -l / 2 + (k * l) / n, y: y + h + 0.16 }); // prettier-ignore
    }
    m.pop();
  }
}
// Gate giant, about 5.8 m high on his plinth, both hands on a club. Looks along local +z.
// c: coat of mosaic, face: skin, cloth: trousers
export function giant(m, c, face, cloth, h = 5.3) {
  const k = h / 5.3;
  m.push().ink(MARBLE, P.stone);
  if (m.fine) m.box(0, 0, 0, 3, 0.4, 2.3).box(0, 0.4, 0, 2.6, 0.22, 1.9);
  m.move(0, 0.62, 0).size(k);
  if (!m.fine) {
    m.ink(c, P.china, 1).loft([[0.7, 0], [1.0, 3.1], [0.4, 4]], 4); // prettier-ignore
    m.ink(W, P.gilt).loft([[0.45, 4], [0.03, 5.7]], 4); // prettier-ignore
    m.pop();
    return;
  }
  const china = (q = c) => m.ink(q, P.china, 1),
    gold = () => m.ink(W, P.gilt),
    skin = (q = face) => m.ink(q, P.plaster, 3);
  for (const s of [1, -1]) {
    // shoe with a curled toe, greave, trouser leg that swells over the knee
    gold().tube([[s * 0.5, 0.1, -0.26, 0.15], [s * 0.54, 0.13, 0.2, 0.2], [s * 0.6, 0.12, 0.56, 0.12], [s * 0.63, 0.34, 0.72, 0.02]], 6); // prettier-ignore
    gold().loft([[0.23, 0], [0.27, 0.1], [0.22, 0.2], [0.25, 0.62], [0.31, 0.74], [0.26, 0.82]], 8, { x: s * 0.5, y: 0.2, z: -0.02 }); // prettier-ignore
    china(cloth).loft([[0.25, 0.98], [0.34, 1.12], [0.37, 1.34], [0.4, 1.7], [0.47, 2.1]], 9, { x: s * 0.44, z: -0.02, smooth: true }); // prettier-ignore
    gold().loft([[0.02, 0], [0.15, 0.1], [0.02, 0.3]], 5, { x: s * 0.52, y: 1.02, z: 0.28 }); // prettier-ignore
    // skirts that flare from the hip, one over the other
    for (const [a, b] of [
      [1, 0],
      [0.78, 0.12],
    ]) {
      m.push().move(s * 0.55, 2.2 - b, 0.1 - b).turn(s > 0 ? 0 : Math.PI); // prettier-ignore
      (b ? china(cloth) : gold()).plate([[-0.1, 0], [0.12, 0.05], [0.4 * a, -0.3 * a], [0.6 * a, -0.95 * a], [0.34 * a, -0.8 * a], [0.12, -1.0 * a], [-0.06, -0.6]], 0.05); // prettier-ignore
      m.pop();
    }
    // arm: shoulder, elbow out, forearm in to the hilt; bangles and an upswept shoulder piece
    china().tube([[s * 0.72, 3.18, -0.04, 0.25], [s * 1.0, 2.72, 0.02, 0.235], [s * 1.08, 2.45, 0.12, 0.2], [s * 0.72, 2.32, 0.5, 0.17], [s * 0.3, 2.36, 0.8, 0.145]], 8); // prettier-ignore
    gold().rod([s * 0.42, 2.35, 0.71], [s * 0.3, 2.36, 0.81], 0.19, 0.19, 8);
    gold().rod([s * 0.95, 2.86, 0.0], [s * 1.0, 2.72, 0.03], 0.27, 0.27, 8);
    skin().tube([[s * 0.3, 2.36, 0.8, 0.13], [s * 0.14, 2.4, 0.9, 0.17], [s * 0.02, 2.34, 0.94, 0.12]], 6); // prettier-ignore
    gold().tube([[s * 0.42, 3.42, 0, 0.22], [s * 0.86, 3.44, 0, 0.17], [s * 1.12, 3.64, -0.02, 0.08], [s * 1.18, 3.95, -0.02, 0.01]], 6); // prettier-ignore
  }
  // sash, front cloth in three steps, belt with a boss
  gold().loft([[0.62, 1.86], [0.7, 1.95], [0.78, 2.12], [0.7, 2.24], [0.63, 2.3]], 12, { sz: 0.72 }); // prettier-ignore
  for (const [w, y0, y1, z, q] of [
    [0.27, 0.72, 2.2, 0.5, 0],
    [0.19, 0.95, 2.22, 0.56, 1],
    [0.11, 1.2, 2.24, 0.62, 0],
  ])
    (q ? china(cloth) : gold()).plate([[-w * 0.72, y1], [-w, y0 + 0.24], [0, y0], [w, y0 + 0.24], [w * 0.72, y1]].map(([a, b]) => [a, b]), z); // prettier-ignore
  gold().loft([[0.02, 0], [0.2, 0.12], [0.2, 0.2], [0.02, 0.32]], 8, { y: 2.06, z: 0.54, sz: 0.6 }); // prettier-ignore
  // coat: waist, broad chest, sloping shoulders
  china().loft([[0.56, 2.26], [0.55, 2.4], [0.68, 2.72], [0.84, 3.04], [0.82, 3.26], [0.56, 3.46]], 12, { sz: 0.64, smooth: true }); // prettier-ignore
  for (const s of [1, -1]) gold().tube([[s * 0.62, 3.3, 0.36, 0.05], [s * 0.2, 2.86, 0.55, 0.05], [-s * 0.36, 2.44, 0.44, 0.05]], 4); // prettier-ignore
  gold().loft([[0.02, 0], [0.15, 0.13], [0.02, 0.28]], 7, { y: 2.72, z: 0.56, sz: 0.5 }); // prettier-ignore
  // wide collar and pendants
  gold().loft([[0.88, 3.12], [0.87, 3.22], [0.62, 3.46], [0.34, 3.58], [0.28, 3.64]], 12, { sz: 0.68 }); // prettier-ignore
  gold().loft([[0.01, 0], [0.09, 0.16], [0.03, 0.3]], 5, { y: 2.98, z: 0.55 }); // prettier-ignore
  // head: heavy jaw, cheeks, brow
  skin().loft([[0.24, 3.56], [0.37, 3.64], [0.43, 3.8], [0.42, 3.98], [0.37, 4.14], [0.32, 4.24]], 12, { smooth: true, sz: 0.96 }); // prettier-ignore
  m.tube([[0, 3.72, 0.38, 0.16], [0, 3.8, 0.42, 0.13]], 6); // prettier-ignore
  m.tube([[0, 4.06, 0.36, 0.05], [0, 3.93, 0.46, 0.09], [0, 3.88, 0.44, 0.11]], 6); // prettier-ignore
  for (const s of [1, -1]) {
    skin().tube(
      [
        [s * 0.07, 3.88, 0.43, 0.06],
        [s * 0.15, 3.87, 0.38, 0.05],
      ],
      4,
    ); // nostrils
    // eye: white ball, dark ring, brow that sweeps up, flaming ear piece
    m.ink(0xf2ede0, P.plaster, 3).loft([[0.01, 0], [0.085, 0.05], [0.09, 0.09], [0.01, 0.16]], 7, { x: s * 0.17, y: 3.96, z: 0.335 }); // prettier-ignore
    m.ink(0x120c08, P.plaster, 3).loft([[0.005, 0], [0.042, 0.03], [0.005, 0.07]], 6, { x: s * 0.165, y: 4.0, z: 0.395 }); // prettier-ignore
    m.ink(0x1a120c, P.plaster, 3).tube([[s * 0.05, 4.09, 0.41, 0.03], [s * 0.18, 4.16, 0.37, 0.04], [s * 0.34, 4.18, 0.22, 0.01]], 4); // prettier-ignore
    // tusk and moustache
    m.ink(0xf6f1e2, P.plaster, 3).rod([s * 0.15, 3.7, 0.46], [s * 0.2, 3.9, 0.5], 0.035, 0.004, 5);
    m.ink(0x1a120c, P.plaster, 3).tube([[s * 0.03, 3.83, 0.52, 0.02], [s * 0.2, 3.83, 0.46, 0.03], [s * 0.36, 3.95, 0.3, 0.005]], 4); // prettier-ignore
    gold().plate([[s * 0.38, 3.64], [s * 0.52, 3.8], [s * 0.5, 3.98], [s * 0.66, 4.2], [s * 0.46, 4.42], [s * 0.4, 4.16]], 0.05); // prettier-ignore
  }
  m.ink(0x8a1c12, P.plaster, 3).tube([[-0.19, 3.72, 0.43, 0.025], [-0.08, 3.69, 0.53, 0.045], [0.08, 3.69, 0.53, 0.045], [0.19, 3.72, 0.43, 0.025]], 5); // prettier-ignore
  m.ink(0xf6f1e2, P.plaster, 3).box(0, 3.71, 0.52, 0.2, 0.045, 0.06, { under: true });
  // crown: jewelled band with upright leaves, narrowing rings, bud and a tip that leans back
  gold().loft([[0.42, 4.14], [0.47, 4.18], [0.47, 4.3], [0.4, 4.34], [0.42, 4.42], [0.33, 4.47], [0.35, 4.56], [0.26, 4.61], [0.28, 4.69], [0.19, 4.74], [0.2, 4.82], [0.15, 4.9], [0.13, 5.05], [0.06, 5.28]], 12); // prettier-ignore
  gold().tube([[0, 5.26, 0, 0.06], [0, 5.5, -0.03, 0.04], [0, 5.78, -0.12, 0.004]], 5); // prettier-ignore
  m.ink(W, P.fringe, CUT.leaf).strip(ring(12).map(([x, z]) => [x * 0.485, 4.24, z * 0.485]), 0.3, { closed: true }); // prettier-ignore
  // club: baluster shaft, ribbed head under the hands
  gold().loft([[0.13, 0], [0.2, 0.06], [0.19, 0.16], [0.11, 0.24], [0.13, 0.9], [0.1, 1.7], [0.15, 1.8], [0.09, 1.9], [0.09, 2.2], [0.17, 2.34], [0.2, 2.5], [0.13, 2.62], [0.03, 2.8]], 8, { z: 0.96 }); // prettier-ignore
  m.pop();
}
// kneeling bearer that holds up a plinth
export function bearer(m, h, c = W, mat = P.gilt) {
  m.ink(c, mat, 1);
  if (!m.fine) return;
  const k = h;
  // half man, half bird: feathered thighs, waist, chest, crown; wings and arms raised to the plinth
  m.loft([[0.3 * k, 0], [0.16 * k, 0.42 * k], [0.24 * k, 0.66 * k], [0.09 * k, 0.72 * k], [0.12 * k, 0.8 * k], [0.01, 1.06 * k]], 5, { sz: 0.7 }); // prettier-ignore
  for (const s of [1, -1]) {
    m.card([[s * 0.16 * k, 0.4 * k], [s * 0.44 * k, 0.62 * k], [s * 0.36 * k, 1.0 * k], [s * 0.2 * k, 0.7 * k]], 0.02 * k); // prettier-ignore
    m.face([s * 0.1 * k, 0.4 * k, 0.12 * k], [s * 0.4 * k, 0.16 * k, 0.12 * k], [s * 0.2 * k, 0.08 * k, 0.16 * k]);
  }
}
// demon in mosaic armour who carries a plinth: knees bent wide, hands under the ledge. c: coat, face: skin
export function porter(m, h, c, face) {
  if (!m.fine) return;
  m.push().size(h);
  const gold = () => m.ink(W, P.gilt),
    coat = () => m.ink(c, P.china, 1);
  for (const s of [1, -1]) {
    coat().tube([[s * 0.09, 0.4, 0, 0.1], [s * 0.3, 0.32, 0.1, 0.095], [s * 0.26, 0.05, 0.02, 0.06]], 5); // prettier-ignore
    gold().rod([s * 0.26, 0, -0.03], [s * 0.3, 0.03, 0.17], 0.055, 0.04, 4);
    coat().tube([[s * 0.17, 0.72, 0, 0.075], [s * 0.36, 0.7, 0.04, 0.065], [s * 0.34, 0.95, 0.05, 0.045]], 5); // prettier-ignore
    m.ink(face, P.plaster, 3).box(s * 0.34, 0.94, 0.05, 0.11, 0.05, 0.13);
    gold().card([[s * 0.12, 0.76], [s * 0.28, 0.78], [s * 0.36, 0.9], [s * 0.2, 0.84]], -0.04); // prettier-ignore
  }
  coat().loft([[0.17, 0.36], [0.13, 0.48], [0.19, 0.66], [0.16, 0.75], [0.06, 0.78]], 7, { sz: 0.75 }); // prettier-ignore
  gold().loft([[0.18, 0.34], [0.2, 0.4], [0.15, 0.45]], 7, { sz: 0.8 }); // prettier-ignore
  m.card([[-0.07, 0.42], [-0.09, 0.16], [0, 0.06], [0.09, 0.16], [0.07, 0.42]], 0.16); // prettier-ignore
  m.loft(
    [
      [0.17, 0.7],
      [0.1, 0.78],
    ],
    7,
    { sz: 0.8 },
  );
  m.ink(face, P.plaster, 3).loft([[0.06, 0.76], [0.1, 0.8], [0.1, 0.89], [0.07, 0.93]], 7, { z: 0.02, smooth: true }); // prettier-ignore
  gold().loft([[0.11, 0.89], [0.11, 0.93], [0.07, 0.95], [0.03, 1.04], [0.005, 1.1]], 7, { z: 0.02 }); // prettier-ignore
  m.pop();
}
// seated lion of bronze or stone, looks along +z
export function lion(m, h, c = 0x9a8456, mat = P.bronze) {
  if (!m.fine) return;
  m.push().size(h);
  m.ink(MARBLE, P.stone).box(0, 0, 0, 0.86, 0.3, 1.06);
  m.move(0, 0.3, 0).ink(c, mat);
  m.tube([[0, 0.2, -0.3, 0.2], [0, 0.34, -0.1, 0.23], [0, 0.6, 0.12, 0.2], [0, 0.78, 0.17, 0.15]], 6); // prettier-ignore
  for (const s of [1, -1]) {
    m.loft([[0.1, 0], [0.17, 0.12], [0.15, 0.3], [0.03, 0.42]], 7, { x: s * 0.17, z: -0.2, sz: 1.4 }); // prettier-ignore
    m.box(s * 0.23, 0, 0.06, 0.13, 0.09, 0.32);
    m.tube([[s * 0.13, 0.58, 0.18, 0.09], [s * 0.15, 0.3, 0.27, 0.07], [s * 0.15, 0.04, 0.29, 0.07]], 6); // prettier-ignore
    m.box(s * 0.15, 0, 0.35, 0.14, 0.08, 0.18);
    m.rod([s * 0.13, 0.98, 0.17], [s * 0.2, 1.12, 0.13], 0.05, 0.005, 4);
  }
  // mane, head, muzzle, crest, tail
  m.loft([[0.2, 0.66], [0.27, 0.72], [0.2, 0.8], [0.24, 0.84], [0.2, 0.96], [0.1, 1.04], [0.01, 1.07]], 9, { z: 0.17 }); // prettier-ignore
  m.box(0, 0.87, 0.4, 0.19, 0.08, 0.18, { under: true }).box(0, 0.78, 0.37, 0.16, 0.05, 0.16, { under: true });
  m.rod([0, 1, 0.14], [0, 1.2, 0.04], 0.07, 0.005, 5);
  m.tube([[0, 0.12, -0.44, 0.05], [0, 0.5, -0.54, 0.075], [0, 0.72, -0.42, 0.05], [0, 0.95, -0.5, 0.004]], 5); // prettier-ignore
  m.pop();
}
// open pavilion (sala) L by W to the eaves, ridge along x
export function sala(
  m,
  L,
  W_,
  { pal = 0, base = 0.5, h = 3, rise = 2.9, posts = 3, glass = 0x1d3f7a, c = WHITE, mat = P.plaster, n = 2 } = {},
) {
  const a = L / 2,
    b = W_ / 2,
    f = m.fine;
  m.ink(MARBLE, P.stone).box(0, 0, 0, L * 0.94, base, W_ * 0.94);
  if (f) m.box(0, 0, 0, L * 1.04, base * 0.45, W_ * 1.12);
  for (let i = 0; i < posts; i++)
    for (const s of [1, -1]) {
      const x = -a * 0.8 + (1.6 * a * i) / (posts - 1);
      if (f) {
        m.ink(c, mat).box(x, base, s * b * 0.72, 0.3, h - base, 0.3, { open: true });
        m.box(x, base, s * b * 0.72, 0.44, 0.18, 0.44);
        m.ink(W, P.gilt).loft([[0.23, h - 0.62], [0.2, h - 0.5], [0.24, h - 0.3], [0.33, h - 0.08]], square, { x, z: s * b * 0.72 }); // prettier-ignore
      }
      bracket(m, x, h - 0.9, s * b * 0.76, 0, s, b * 0.3, 0.75);
    }
  if (f) m.ink(0x7a1a12, P.soffit).box(0, h - 0.12, 0, L * 0.86, 0.14, W_ * 0.78, { under: true });
  else m.ink(0x2a2420, P.plaster).box(0, base, 0, L * 0.7, h - base, W_ * 0.6, { open: true, sides: 'se' });
  thai(m, {
    secs: f ? [a * 0.72, a] : [a],
    tiers: pitch(b * 1.08, h - 0.15, h + rise, f ? n : 1),
    drop: 0.32,
    pal,
    glass,
    board: 0.2,
    inset: 0.35,
    lite: true,
  });
}
// urn or bonsai pot with a clipped little tree
export function pot(m, h = 1.6, c = 0x9fb0bc) {
  if (!m.fine) return;
  m.ink(MARBLE, P.stone).box(0, 0, 0, 0.7, 0.35, 0.7);
  m.ink(c, P.china).loft(
    [
      [0.2, 0.35],
      [0.32, 0.55],
      [0.36, 0.8],
      [0.3, 0.86],
    ],
    8,
  );
  m.ink(0x3d5a26, P.leaf);
  for (const [x, y, z, r] of [
    [0, 1.5, 0, 0.42],
    [0.35, 1.15, 0.1, 0.26],
    [-0.3, 1.25, -0.12, 0.28],
  ])
    // prettier-ignore
    m.loft([[r * 0.5, y - r * 0.8], [r, y - r * 0.2], [r * 0.85, y + r * 0.4], [0.02, y + r * 0.8]], 7, { x, z, smooth: true });
}
export { ring, square, redent, horn, prasat, needle, CUT };
