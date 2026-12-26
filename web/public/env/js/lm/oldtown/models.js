// Small models that are drawn many times. Parts inked white (0xffffff) take the tint of the copy. Each entry: [draw, { reach in metres, shadow }].
import { Mk, T } from './mk.js';
import { SHEET } from './art.js';
import { redent, square, chedi } from './halls.js';
const PI = Math.PI,
  W = 0xffffff,
  G = 0xfffffe; // plain gold that ignores the tint
// tube through points with its own radius at each, squeezed sideways by k
function tube(b, P, seg = 6, k = 1) {
  const n = P.length - 1;
  b.sheet(
    (s, t) => {
      const f = t * n,
        i = Math.min(n - 1, Math.floor(f)),
        u = f - i,
        [p0, p1, p2, p3] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n, i + 2)]],
        c = (j) =>
          0.5 *
          (2 * p1[j] +
            (p2[j] - p0[j]) * u +
            (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u +
            (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u * u * u),
        a = s * 2 * PI,
        r = p1[3] + (p2[3] - p1[3]) * u,
        dx = p2[0] - p1[0],
        dy = p2[1] - p1[1],
        l = Math.hypot(dx, dy) || 1;
      // the tube lies in the x-y plane; its cross-section is spanned by z and the normal of the path
      return [c(0) - (dy / l) * Math.cos(a) * r, c(1) + (dx / l) * Math.cos(a) * r, c(2) + Math.sin(a) * r * k];
    },
    seg,
    Math.ceil(n * 1.25),
    (s, t) => [s, t],
  );
  return b;
}
const hexagon = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI), -Math.sin((i / n) * 2 * PI)]);
const crown = (b, tiers) => {
  // pointed crown over a door or window, in units of the opening
  for (const [w, y0, y1, z] of tiers) b.poly([[-w, y0, z], [w, y0, z], [w * 0.72, (y0 + y1) / 2, z], [0, y1, z], [-w * 0.72, (y0 + y1) / 2, z]], [[0, 0], [1, 0], [0.88, 0.5], [0.5, 1], [0.12, 0.5]]); // prettier-ignore
};
const crags = (b, P, n, prof) => {
  b.ink(W, T.rock).flood(0.12, 0, 60);
  P.forEach(([x, z, r, h], i) => {
    const rnd = (k) => ((Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1) * 0.5 + 0.5,
      edge = hexagon(n).map(([p, q], k) => ((m) => [p * m, q * m * 0.86])(0.72 + rnd(k) * 0.36)),
      lean = [x * 0.16 + (rnd(20) - 0.5) * 0.2, z * 0.16 + (rnd(21) - 0.5) * 0.2];
    // every ring is shifted and turned a little, so that no edge runs straight from foot to tip
    const rings = prof.map(([w, y], j) =>
      edge.map(([p, q], k) => {
        const m = w * r * (1 + (rnd(k * 7 + j) - 0.5) * 0.34);
        return [x + lean[0] * y * h + p * m, (y + (y > 0 && y < 1 ? (rnd(k * 3 + j * 11) - 0.5) * 0.14 : 0)) * h, z + lean[1] * y * h + q * m]; // prettier-ignore
      }),
    );
    for (let j = 1; j < rings.length; j++)
      for (let k = 0; k < n; k++) {
        const [A, B, C, D] = [rings[j - 1][k], rings[j - 1][(k + 1) % n], rings[j][(k + 1) % n], rings[j][k]]; // prettier-ignore
        (k + j) % 2 ? b.poly([A, B, C]).poly([A, C, D]) : b.poly([A, B, D]).poly([B, C, D]);
      }
    b.poly(rings[rings.length - 1]);
  });
};
// clipped cushion of leaves of radius r, flat below, h times as high as a flat one; shoots stand out all round
function cushion(b, rnd, x, y, z, r, dark = 0x3a6d22, light = 0x4f862c, h = 1) {
  const edge = hexagon(9).map(([a, c]) => ((k) => [a * k, c * k])(0.84 + rnd() * 0.3));
  b.ink(dark, T.leaf).loft([[0.45, -0.2], [0.9, -0.16], [1, 0], [0.86, 0.26], [0.5, 0.44], [0.01, 0.5]].map(([q, k]) => [q * r, k * r * h]), edge, x, y, z); // prettier-ignore
  b.ink(light, T.leaf);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996,
      up = Math.pow(rnd(), 1.3) * 1.35 - 0.15,
      w = r * Math.cos(up) * 0.93,
      [c, s] = [Math.cos(a), Math.sin(a)],
      [px, py, pz] = [x + c * w, y + Math.sin(up) * r * 0.5 * h, z + s * w],
      l = r * (0.1 + rnd() * 0.12),
      t = r * 0.055;
    b.poly([[px - s * t, py, pz + c * t], [px + s * t, py, pz - c * t], [px + c * l * Math.cos(up), py + l * (0.35 + Math.sin(up)), pz + s * l * Math.cos(up)]]); // prettier-ignore
  }
}
export const MODELS = {
  // finials of the gables, facing +x, one metre high; tooth and hook lie in the y-z plane, z down the slope
  chofa: [
    (b) => {
      b.ink(G, T.gilt).flood(0.55, 0, 40);
      tube(b, [[-0.05, -0.1, 0, 0.13], [0.16, 0.16, 0, 0.12], [0.4, 0.34, 0, 0.1], [0.47, 0.52, 0, 0.085], [0.36, 0.72, 0, 0.07], [0.3, 0.98, 0, 0.05], [0.42, 1.26, 0, 0.028], [0.62, 1.5, 0, 0.004]], 5, 0.6); // prettier-ignore
      tube(
        b,
        [
          [0.44, 0.44, 0, 0.07],
          [0.58, 0.42, 0, 0.05],
          [0.7, 0.32, 0, 0.005],
        ],
        3,
        0.6,
      );
    },
    { reach: 460 },
  ],
  tooth: [
    (b) => {
      b.ink(G, T.gilt).flood(0.5, 0, 40);
      // a blade that swells, then bends back up the slope
      const P = [[0.32, 0], [0.36, 0.24], [0.27, 0.52], [0.04, 0.82], [-0.5, 1.18], [-0.27, 0.8], [-0.17, 0.5], [-0.26, 0.22], [-0.4, 0]]; // prettier-ignore
      b.push()
        .turn(-PI / 2)
        .cut(P, -0.09, 0.09)
        .pop();
    },
    { reach: 190 },
  ],
  hook: [
    (b) => {
      b.ink(G, T.gilt).flood(0.5, 0, 40).push().turn(-PI / 2); // prettier-ignore
      tube(b, [[-0.35, 0.02, 0, 0.15], [0, 0, 0, 0.16], [0.36, 0.12, 0, 0.14], [0.52, 0.42, 0, 0.11], [0.4, 0.74, 0, 0.08], [0.42, 1, 0, 0.045], [0.6, 1.24, 0, 0.004]], 4, 0.6); // prettier-ignore
      tube(
        b,
        [
          [0.38, 0.14, 0, 0.09],
          [0.66, 0.2, 0, 0.06],
          [0.84, 0.42, 0, 0.004],
        ],
        3,
        0.6,
      );
      b.pop();
    },
    { reach: 220 },
  ],
  // pillar parts, one metre wide
  capital: [
    (b) => {
      b.ink(G, T.carve, 0x5a1512).panel(SHEET.lotus, 0).flood(0.7, 0, 60);
      const ring = (r0, y0, r1, y1, n) =>
        square.forEach((a, i) => {
          const c = square[(i + 1) % 4];
          b.poly([[a[0] * r0, y0, a[1] * r0], [c[0] * r0, y0, c[1] * r0], [c[0] * r1, y1, c[1] * r1], [a[0] * r1, y1, a[1] * r1]], [[0, 0], [n, 0], [n, 1], [0, 1]]); // prettier-ignore
        });
      ring(0.52, 0, 0.66, 0.62, 0.5);
      b.ink(G, T.gilt)
        .panel(0, 0)
        .box(0, -0.12, 0, 1.12, 0.12, 1.12)
        .box(0, 0.62, 0, 1.36, 0.14, 1.36)
        .box(0, 0.76, 0, 1.2, 0.19, 1.2);
    },
    { reach: 220 },
  ],
  plinth: [
    (b) => {
      b.ink(W, T.plaster)
        .flood(0.7, 0, 60)
        .box(0, 0, 0, 1.36, 0.16, 1.36)
        .box(0, 0.16, 0, 1.24, 0.1, 1.24, 0.9)
        .box(0, 0.26, 0, 1.12, 0.07, 1.12);
    },
    { reach: 200 },
  ],
  post: [
    (b) => {
      b.ink(W, T.plaster).flood(0.4, 0, 40).box(0, 0, 0, 0.34, 0.95, 0.34).box(0, 0.95, 0, 0.44, 0.09, 0.44);
      b.loft([[0.13, 1.04], [0.19, 1.13], [0.17, 1.24], [0.06, 1.36], [0.002, 1.48]], square); // prettier-ignore
    },
    { reach: 190 },
  ],
  // frames, one metre wide and high; depth in the third size
  winframe: [
    (b) => {
      b.ink(G, T.gilt).flood(0.8, 0, 40);
      for (const s of [1, -1]) b.box(s * 0.56, -0.04, 0.05, 0.13, 1.04, 0.14).box(s * 0.68, -0.04, 0.03, 0.09, 0.98, 0.08);
      b.box(0, -0.14, 0.08, 1.56, 0.1, 0.22).box(0, -0.2, 0.06, 1.4, 0.06, 0.14).box(0, 1, 0.07, 1.42, 0.06, 0.18);
      b.ink(G, T.carve, 0x6a1713).panel(SHEET.gable, 0);
      crown(b, [[0.74, 1.05, 1.34, 0.08], [0.56, 1.14, 1.54, 0.11], [0.34, 1.3, 1.92, 0.14]]); // prettier-ignore
      b.ink(G, T.gilt).panel(0, 0).box(0, 1.62, 0.12, 0.05, 0.5, 0.05, 0.1);
      b.ink(0x3a0f0a, T.carve, 0).panel(SHEET.lacquer, 2);
      for (const s of [1, -1]) {
        const x = s * 0.49,
          q = s * 0.24,
          P = [[x, 0, 0.05], [q, 0, 0.3], [q, 1, 0.3], [x, 1, 0.05]]; // prettier-ignore
        b.poly(s < 0 ? P : P.reverse(), s < 0 ? [[0, 0], [0.5, 0], [0.5, 1.6], [0, 1.6]] : [[0, 1.6], [0.5, 1.6], [0.5, 0], [0, 0]]); // prettier-ignore
      }
    },
    { reach: 320 },
  ],
  doorframe: [
    (b) => {
      b.ink(G, T.gilt).flood(0.8, 0, 40);
      for (const s of [1, -1]) b.box(s * 0.56, 0, 0.06, 0.13, 1, 0.16).box(s * 0.7, 0, 0.04, 0.12, 0.96, 0.12).loft([[0.09, 0.96], [0.12, 1], [0.05, 1.05], [0.002, 1.2]], 6, s * 0.7, 0, 0.05); // prettier-ignore
      b.box(0, 1, 0.08, 1.5, 0.05, 0.22);
      b.ink(G, T.carve, 0x18385e).panel(SHEET.gable, 0);
      crown(b, [[0.78, 1.05, 1.28, 0.08], [0.6, 1.12, 1.44, 0.11], [0.4, 1.24, 1.66, 0.14], [0.2, 1.42, 1.94, 0.17]]); // prettier-ignore
      b.ink(G, T.gilt).panel(0, 0).box(0, 1.7, 0.12, 0.04, 0.5, 0.05, 0.1);
      b.ink(0x3a0f0a, T.carve, 0).panel(SHEET.lacquer, 2);
      for (const s of [1, -1]) {
        const x = s * 0.49,
          q = s * 0.42,
          P = [[x, 0, 0.04], [q, 0, 0.5], [q, 1, 0.5], [x, 1, 0.04]]; // prettier-ignore
        b.poly(s < 0 ? P : P.reverse(), s < 0 ? [[0, 0], [0.5, 0], [0.5, 2], [0, 2]] : [[0, 2], [0.5, 2], [0.5, 0], [0, 0]]); // prettier-ignore
      }
    },
    { reach: 320 },
  ],
  // moulding round a pointed opening, one metre wide and high
  arch: [
    (b) => {
      b.ink(W, T.plaster).flood(0.95, 0, 40);
      const P = [[0.5, 0], [0.5, 0.79], [0.32, 0.94], [0, 1.01]], // prettier-ignore
        O = [[0.66, 0], [0.66, 0.82], [0.42, 1.03], [0, 1.2]]; // prettier-ignore
      for (const s of [1, -1])
        for (let i = 0; i < 3; i++) {
          const q = (p, z) => [p[0] * s, p[1], z],
            f = [q(P[i], 0.16), q(O[i], 0.16), q(O[i + 1], 0.16), q(P[i + 1], 0.16)],
            g = [q(O[i], 0.16), q(O[i], 0), q(O[i + 1], 0), q(O[i + 1], 0.16)],
            k = [q(P[i], 0), q(P[i], 0.16), q(P[i + 1], 0.16), q(P[i + 1], 0)];
          for (const e of [f, g, k]) b.poly(s > 0 ? e : e.reverse());
        }
      for (const s of [1, -1]) b.box(s * 0.6, 0, 0.1, 0.24, 0.07, 0.26).box(s * 0.6, 0.76, 0.1, 0.24, 0.05, 0.26);
    },
    { reach: 340 },
  ],
  minichedi: [(b) => chedi(b, 1.0, 4.4, { c: W, base: W, mat: T.plaster, bmat: T.plaster, seg: 18, rings: 5, fine: false, rd: redent(1, 0.16), light: 0.9 }), { reach: 280, shade: true }], // prettier-ignore
  // little bells that ring in the wind on a rail
  bellpost: [
    (b) => {
      b.ink(G, T.gilt).flood(0.9, 0, 40).loft([[0.1, 0], [0.05, 0.12], [0.035, 1.9], [0.07, 1.96], [0.01, 2.2]], 6); // prettier-ignore
      b.rod([-0.34, 1.7, 0], [0.34, 1.7, 0], 0.02, 0.02, 4);
      for (const s of [1, -1]) b.ink(0xb98a3a, T.bronze).loft([[0.11, 1.38], [0.1, 1.42], [0.07, 1.56], [0.015, 1.62], [0.01, 1.7]], 8, s * 0.3); // prettier-ignore
    },
    { reach: 160 },
  ],
  // built rockery: a clump of leaning, broken crags
  rock: [
    (b) => crags(b, [[0, 0, 0.62, 1.3], [0.52, 0.2, 0.42, 0.82], [-0.46, 0.3, 0.46, 0.98], [0.2, -0.45, 0.44, 0.7], [-0.4, -0.36, 0.36, 0.56], [0.72, -0.22, 0.28, 0.42], [-0.1, 0.62, 0.34, 0.5]], 7, [[1.02, -0.35], [1, 0.3], [0.8, 0.62], [0.78, 0.7], [0.42, 0.92], [0.08, 1]]), // prettier-ignore
    { reach: 300 },
  ],
  // Loha Prasat: a white turret with arched niches and a gilded metal spire, 8.4 m, 2 m wide
  turret: [
    (b) => {
      const R = redent(1, 0.2);
      b.ink(0xefe9da, T.plaster).flood(1, 0, 30);
      b.loft([[1.14, 0], [1.14, 0.22], [1.02, 0.28], [1.02, 0.4], [0.9, 0.46], [0.9, 2.0], [1.0, 2.08], [1.0, 2.2], [1.12, 2.28], [1.12, 2.42], [0.86, 2.46]], R); // prettier-ignore
      for (let k = 0; k < 4; k++) {
        b.push().turn((k * PI) / 2);
        b.ink(0x5a4a36, T.opening, 0xffa040).panel(0.62, 1.25).poly([[-0.31, 0.5, 0.91], [0.31, 0.5, 0.91], [0.31, 1.3, 0.91], [0, 1.78, 0.91], [-0.31, 1.3, 0.91]], [[0, 0], [0.62, 0], [0.62, 0.8], [0.31, 1.25], [0, 0.8]]).panel(0, 0); // prettier-ignore
        b.ink(0xefe9da, T.plaster);
        for (const s of [1, -1]) b.box(s * 0.4, 0.46, 0.93, 0.13, 0.95, 0.1).poly(s > 0 ? [[0.31, 1.3, 0.95], [0.47, 1.36, 0.95], [0, 2.06, 0.95], [0, 1.78, 0.95]] : [[-0.31, 1.3, 0.95], [0, 1.78, 0.95], [0, 2.06, 0.95], [-0.47, 1.36, 0.95]]); // prettier-ignore
        b.pop();
      }
      b.ink(G, T.spire);
      spireOf(b, 2.42, 6, R);
    },
    { reach: 460, shade: true },
  ],
  // grey-green Chinese pagoda, 5 m
  pagoda: [
    (b) => {
      const H = hexagon(6),
        c = 0x7f8a7c;
      b.flood(0.35, 0, 30);
      b.ink(c, T.stone).loft([[0.8, 0], [0.8, 0.16], [0.7, 0.2]], H); // prettier-ignore
      b.ink(c, T.carve, c).panel(SHEET.chinese, 1).loft([[0.64, 0.2], [0.64, 0.66]], H); // prettier-ignore
      b.panel(0, 0).ink(c, T.stone).loft([[0.74, 0.66], [0.74, 0.76], [0.5, 0.8]], H); // prettier-ignore
      let y = 0.78;
      for (let i = 0; i < 7; i++) {
        const t = i / 7,
          r = 0.47 - 0.2 * t,
          h = 0.5 - 0.12 * t;
        b.loft([[r, y], [r, y + h * 0.62], [r * 1.12, y + h * 0.66], [r * 1.62, y + h * 0.7], [r * 1.5, y + h * 0.8], [r * 0.98, y + h]], H); // prettier-ignore
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * 2 * PI,
            q = [Math.cos(a), -Math.sin(a)];
          b.rod(
            [q[0] * r * 1.5, y + h * 0.75, q[1] * r * 1.5],
            [q[0] * r * 1.82, y + h * 0.95, q[1] * r * 1.82],
            r * 0.09,
            0.004,
            3,
          );
        }
        b.push().ink(0x14160f, T.opening);
        for (let k = 0; k < 6; k += 1) {
          const a = ((k + 0.5) / 6) * 2 * PI,
            ap = r * 0.868;
          b.push()
            .turn(a)
            .panel(r * 0.4, h * 0.42);
          b.poly([[ap, y + h * 0.1, r * 0.2], [ap, y + h * 0.1, -r * 0.2], [ap, y + h * 0.42, -r * 0.2], [ap, y + h * 0.56, 0], [ap, y + h * 0.42, r * 0.2]].map((p) => [p[0] + 0.012, p[1], p[2]]), [[0, 0], [r * 0.4, 0], [r * 0.4, h * 0.3], [r * 0.2, h * 0.42], [0, h * 0.3]]); // prettier-ignore
          b.pop();
        }
        b.pop();
        y += h;
      }
      b.loft([[0.2, y], [0.12, y + 0.08], [0.17, y + 0.2], [0.06, y + 0.3], [0.1, y + 0.4], [0.002, y + 0.66]], 8); // prettier-ignore
    },
    { reach: 420, shade: true },
  ],
  // seated figure with the right hand on the knee, 1.5 m high on its own cushion; facing +z
  buddha: [
    (b) => {
      b.flood(0.5, 0, 40).ink(G, T.gilt);
      b.push().size(1, 1, 0.72).loft([[0.6, 0], [0.66, 0.06], [0.5, 0.12], [0.62, 0.18]], 11).pop(); // prettier-ignore
      b.push().move(0, 0.28, 0.06).size(1, 0.34, 0.62).ball(0, 0, 0, 0.62, 9).pop();
      for (const s of [1, -1]) b.rod([s * 0.52, 0.3, 0.12], [s * -0.1, 0.33, 0.42], 0.13, 0.09, 6);
      b.push().size(1, 1, 0.66);
      b.loft([[0.26, 0.3], [0.22, 0.5], [0.27, 0.72], [0.34, 0.9], [0.3, 1.0], [0.12, 1.05], [0.085, 1.08], [0.085, 1.14]], 9); // prettier-ignore
      b.pop();
      b.rod([-0.33, 0.93, 0], [-0.42, 0.62, 0.06], 0.085, 0.07, 6).rod([-0.42, 0.62, 0.06], [-0.4, 0.34, 0.36], 0.07, 0.045, 6);
      b.rod([0.33, 0.93, 0], [0.42, 0.62, 0.04], 0.085, 0.07, 6).rod([0.42, 0.62, 0.04], [0.02, 0.42, 0.3], 0.07, 0.05, 6);
      b.ball(0, 1.25, 0.01, 0.135, 8, 1.2);
      b.loft([[0.11, 1.35], [0.07, 1.42], [0.05, 1.47], [0.03, 1.56], [0.002, 1.68]], 6); // prettier-ignore
      b.ink(0xb06018, T.plaster).poly([[0.1, 1.02, 0.17], [0.26, 0.98, 0.14], [0.12, 0.5, 0.2], [0.02, 0.5, 0.2]]); // prettier-ignore
    },
    { reach: 170 },
  ],
  // boundary stone in its small spired house
  sema: [
    (b) => {
      b.ink(0xeeeae0, T.stone).flood(0.8, 0, 40).loft([[0.95, 0], [0.95, 0.3], [0.8, 0.36], [0.8, 0.62], [0.9, 0.68], [0.9, 0.8]], redent(2, 0.14)); // prettier-ignore
      for (const [x, z] of square) b.box(x * 0.62, 0.8, z * 0.62, 0.2, 1.3, 0.2);
      b.poly([[-0.3, 0.8, 0], [0.3, 0.8, 0], [0.36, 1.5, 0], [0, 1.95, 0], [-0.36, 1.5, 0]]); // prettier-ignore
      b.loft([[0.95, 2.1], [0.95, 2.22], [0.7, 2.4], [0.74, 2.5], [0.5, 2.72], [0.54, 2.8], [0.3, 3.05], [0.32, 3.12], [0.12, 3.4], [0.15, 3.5], [0.04, 3.9], [0.002, 4.5]], redent(2, 0.14)); // prettier-ignore
    },
    { reach: 340, shade: true },
  ],
  // clipped tree in a glazed pot
  topiary: [
    (b) => {
      b.ink(W, T.china).loft([[0.24, 0], [0.4, 0.2], [0.42, 0.45], [0.34, 0.6], [0.4, 0.66], [0.32, 0.66]], 12); // prettier-ignore
      b.ink(0x5a4632, T.soil).flat(
        hexagon(8).map(([x, z]) => [x * 0.33, z * 0.33]),
        0.6,
      );
      b.ink(0x4a3424, T.wood)
        .rod([0, 0.6, 0], [0.07, 0.95, 0.03], 0.055, 0.045, 5)
        .rod([0.07, 0.95, 0.03], [-0.02, 1.5, 0], 0.045, 0.03, 5);
      // cushions of leaves at different heights on a bent trunk, flat below; shoots stand out all round
      let n = 3;
      const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
      const pad = (...q) => cushion(b, rnd, ...q);
      pad(-0.02, 1.56, 0, 0.34);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.3,
          y = 0.98 + ((i * 2) % 5) * 0.09,
          d = 0.56 - ((i * 2) % 5) * 0.03;
        pad(Math.cos(a) * d, y, Math.sin(a) * d, 0.27 - (i % 2) * 0.03);
      }
      b.ink(0x4a3424, T.wood);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.3,
          y = 0.96 + ((i * 2) % 5) * 0.09;
        b.rod([0.05, 0.85 + i * 0.05, 0.02], [Math.cos(a) * 0.5, y, Math.sin(a) * 0.5], 0.028, 0.018, 4);
      }
    },
    { reach: 170, shade: true },
  ],
  // round clipped bush, one metre across
  bush: [
    (b) => {
      let n = 11;
      cushion(b, () => (n = (n * 16807) % 2147483647) / 2147483647, 0, 0.2, 0, 0.5, W, W, 1.5);
    },
    { reach: 220, shade: true },
  ],
  // bronze bell in a red frame
  bell: [
    (b) => {
      b.ink(RED_, T.lacquer);
      for (const s of [1, -1]) b.box(s * 0.62, 0, 0, 0.11, 1.75, 0.11).box(s * 0.62, 0, 0, 0.2, 0.14, 0.4);
      b.box(0, 1.75, 0, 1.6, 0.14, 0.16).poly([[-0.9, 1.89, 0.22], [0.9, 1.89, 0.22], [0.8, 2.15, 0], [-0.8, 2.15, 0]]).poly([[0.9, 1.89, -0.22], [-0.9, 1.89, -0.22], [-0.8, 2.15, 0], [0.8, 2.15, 0]]); // prettier-ignore
      b.ink(0x9a7434, T.bronze).loft([[0.36, 0.72], [0.35, 0.78], [0.29, 0.92], [0.27, 1.25], [0.2, 1.45], [0.06, 1.52], [0.05, 1.72]], 14); // prettier-ignore
      b.rod([0, 1.4, 0], [0.02, 0.62, 0.02], 0.02, 0.05, 5);
    },
    { reach: 170 },
  ],
  // cannon set upright in the ground
  cannon: [
    (b) => b.ink(0x2f3a33, T.bronze).loft([[0.24, 0], [0.24, 0.1], [0.19, 0.12], [0.17, 0.5], [0.2, 0.52], [0.2, 0.58], [0.16, 0.6], [0.145, 1.0], [0.19, 1.04], [0.19, 1.14], [0.09, 1.14], [0.09, 1.0]], 12), // prettier-ignore
    { reach: 190 },
  ],
  // garden lamp: five globes
  lamp: [
    (b) => {
      b.ink(0x2c3a30, T.bronze).loft([[0.24, 0], [0.24, 0.2], [0.12, 0.34], [0.08, 0.5], [0.06, 3.1], [0.1, 3.2]], 8); // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2;
        b.rod([0, 2.8, 0], [Math.cos(a) * 0.42, 2.86, Math.sin(a) * 0.42], 0.025, 0.025, 4);
      }
      b.ink(0xffe2b0, T.lamp).ball(0, 3.42, 0, 0.2, 12);
      for (let i = 0; i < 4; i++) b.ball(Math.cos((i * PI) / 2) * 0.42, 3.04, Math.sin((i * PI) / 2) * 0.42, 0.15, 10);
    },
    { reach: 260 },
  ],
  // floodlight on the ground, looking to +z
  spot: [
    (b) => {
      b.ink(0x24282a, T.bronze).box(0, 0, 0, 0.34, 0.08, 0.24).box(0, 0.08, 0, 0.42, 0.3, 0.2);
      b.ink(0xffd9a0, T.lamp).poly([[-0.17, 0.14, 0.11], [0.17, 0.14, 0.11], [0.17, 0.34, 0.11], [-0.17, 0.34, 0.11]]); // prettier-ignore
    },
    { reach: 130 },
  ],
  // stone guardian in Chinese dress, 2.6 m with its block
  guard: [
    (b) => {
      const c = 0x8b8f82;
      b.ink(c, T.stone).box(0, 0, 0, 0.8, 0.5, 0.8);
      b.loft([[0.34, 0.5], [0.3, 0.9], [0.24, 1.35], [0.32, 1.7], [0.3, 1.9], [0.12, 2.0]], 8); // prettier-ignore
      for (const s of [1, -1])
        b.rod([s * 0.3, 1.85, 0], [s * 0.38, 1.5, 0.1], 0.1, 0.09, 5).rod(
          [s * 0.38, 1.5, 0.1],
          [s * 0.08, 1.45, 0.32],
          0.09,
          0.07,
          5,
        );
      b.ball(0, 2.14, 0.02, 0.16, 8, 1.15).loft([[0.19, 2.2], [0.2, 2.28], [0.1, 2.42], [0.01, 2.56]], 6); // prettier-ignore
      b.rod([0.06, 1.0, 0.36], [0.06, 2.5, 0.36], 0.03, 0.03, 4);
    },
    { reach: 260, shade: true },
  ],
  // leaf-shaped battlement of the city wall, one metre wide
  merlon: [
    (b) => {
      const P = [[-0.42, 0], [0.42, 0], [0.48, 0.35], [0.38, 0.8], [0, 1.25], [-0.38, 0.8], [-0.48, 0.35]]; // prettier-ignore
      b.ink(0xe6e1d3, T.plaster).flood(0.7, 0, 30).plate(P, -0.22, 0.22);
    },
    { reach: 700 },
  ],
  // window of a plain house: opening 0.9 x 1.3 m, leaves folded back
  shutter: [
    (b) => {
      b.ink(0x6a5c48, T.opening, 0xb87838).panel(0.9, 1.3).poly([[-0.45, 0, 0.03], [0.45, 0, 0.03], [0.45, 1.3, 0.03], [-0.45, 1.3, 0.03]], [[0, 0], [0.9, 0], [0.9, 1.3], [0, 1.3]]).panel(0, 0); // prettier-ignore
      b.ink(W, T.wood);
      for (const s of [1, -1])
        b.poly([
          [s * 0.68 - 0.23, 0, 0.09],
          [s * 0.68 + 0.23, 0, 0.09],
          [s * 0.68 + 0.23, 1.3, 0.09],
          [s * 0.68 - 0.23, 1.3, 0.09],
        ]);
      b.ink(0xd8d0bf, T.plaster)
        .poly([
          [-0.6, 0, 0.16],
          [0.6, 0, 0.16],
          [0.6, 0, 0],
          [-0.6, 0, 0],
        ])
        .poly([
          [-0.6, -0.12, 0.16],
          [0.6, -0.12, 0.16],
          [0.6, 0, 0.16],
          [-0.6, 0, 0.16],
        ]);
    },
    { reach: 260 },
  ],
  // upright leaf on a cornice, one metre high
  leaf: [
    (b) => {
      const P = [[-0.42, 0], [0.42, 0], [0.4, 0.42], [0, 1.02], [-0.4, 0.42]]; // prettier-ignore
      b.ink(W, T.plaster).flood(0.9, 0, 40).plate(P, -0.12, 0.12);
    },
    { reach: 240 },
  ],
  // old gun on its wooden carriage, pointing along +x
  fieldgun: [
    (b) => {
      b.ink(0x23292a, T.bronze)
        .rod([-1.1, 0.95, 0], [1.7, 1.15, 0], 0.24, 0.16, 10)
        .rod([1.6, 1.143, 0], [1.75, 1.153, 0], 0.21, 0.21, 10)
        .ball(-1.2, 0.94, 0, 0.13, 8);
      b.ink(0x5a2016, T.wood);
      for (const s of [1, -1]) {
        b.push().move(0, 0, s * 0.34).plate([[-1.4, 0.15], [0.7, 0.35], [0.8, 0.95], [-0.2, 0.9], [-1.4, 0.5]], -0.07, 0.07).pop(); // prettier-ignore
        for (const [x, r] of [[0.4, 0.42], [-1.0, 0.32]]) b.push().move(x, r, s * 0.48).tilt(PI / 2).loft([[r, -0.06], [r, 0.06], [0.01, 0.06]], 12).loft([[0.01, -0.06], [r, -0.06]], 12).pop(); // prettier-ignore
      }
    },
    { reach: 220 },
  ],
  person: [
    (b) => {
      const oval = hexagon(7).map(([x, z]) => [x, z * 0.62]);
      // one foot ahead of the other
      for (const s of [1, -1])
        b.ink(0x2a2c34, T.plaster)
          .rod([s * 0.085, 0.86, 0], [s * 0.1, 0.06, s * 0.13], 0.085, 0.052, 5)
          .ink(0x1a1614, T.plaster)
          .box(s * 0.105, 0, s * 0.13 + 0.05, 0.09, 0.07, 0.25);
      b.ink(W, T.plaster).loft(
        [
          [0.165, 0.78],
          [0.155, 1.0],
          [0.205, 1.32],
          [0.19, 1.41],
          [0.07, 1.47],
        ],
        oval,
      );
      for (const s of [1, -1]) {
        const e = [s * 0.27, 1.12, s * -0.05];
        b.ink(W, T.plaster).rod([s * 0.19, 1.38, 0], e, 0.058, 0.05, 5);
        b.ink(0xb98a66, T.plaster).rod(e, [s * 0.25, 0.86, 0.1 - s * 0.06], 0.036, 0.03, 4);
      }
      b.ink(0xb98a66, T.plaster)
        .loft(
          [
            [0.05, 1.44],
            [0.05, 1.52],
          ],
          5,
        )
        .ball(0, 1.6, 0.012, 0.098, 7, 1.25);
      b.ink(0x16120f, T.plaster).ball(0, 1.645, -0.018, 0.108, 7, 1.05);
    },
    { reach: 220 },
  ],
};
const RED_ = 0x7d1f14;
// the metal part of a Loha Prasat spire: folded tiers that shrink into a ringed needle
export function spireOf(b, y, h, R) {
  const n = 6,
    P = [[0.98, y]]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const t = i / n,
      r = 0.84 * Math.pow(1 - t, 0.95) + 0.17,
      a = y + h * 0.6 * t,
      s = (h * 0.6) / n,
      up = r * 0.84;
    // a frieze of petals, a lip, a short sloping roof up to the next tier
    P.push([r, a + s * 0.36], [r * 1.13, a + s * 0.42], [r * 1.13, a + s * 0.54], [up, a + s * 0.94]);
    b.push().ink(0xfffffe, T.carve, 0x7a4a10).panel(SHEET.lotus, 0).collar(R, r * 1.012, a + 0.02, r * 1.05, a + s * 0.4, 8).pop(); // prettier-ignore
    for (let k = 0; k < 4 && i < 5; k++) {
      // small gables in the middle of each side
      const g = r * (0.42 - i * 0.02),
        f = 1.14;
      b.push().turn((k * PI) / 2);
      b.poly([[-g, a + s * 0.5, r * f], [g, a + s * 0.5, r * f], [0, a + s * 0.5 + g * 1.9, r * f * 0.88]]).poly([[g, a + s * 0.5, r * f], [g * 0.7, a + s * 0.5, r * 0.8], [0, a + s * 0.5 + g * 1.9, r * f * 0.88]]).poly([[-g * 0.7, a + s * 0.5, r * 0.8], [-g, a + s * 0.5, r * f], [0, a + s * 0.5 + g * 1.9, r * f * 0.88]]); // prettier-ignore
      b.pop();
    }
  }
  b.loft(P, R);
  const q = y + h * 0.6;
  const C = [[0.2, q], [0.24, q + 0.06], [0.24, q + 0.14], [0.15, q + 0.2]]; // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const w = 0.17 - i * 0.02,
      a = q + 0.22 + i * h * 0.026;
    C.push([w * 0.66, a], [w, a + h * 0.014]);
  }
  C.push([0.035, q + h * 0.21], [0.08, q + h * 0.235], [0.03, q + h * 0.275], [0.055, q + h * 0.3], [0.003, y + h]);
  b.loft(C, 7);
  return b;
}
// copies whose far version is merged into the stand-in mesh of the site
export const farTurret = (b) => {
  b.ink(0xefe9da, T.plaster).loft([[0.98, 0], [0.98, 2.42]], square); // prettier-ignore
  b.ink(G, T.spire);
  spireOfFar(b, 2.42, 6);
};
function spireOfFar(b, y, h) {
  b.loft([[1.06, y], [0.6, y + 2.1], [0.2, y + 3.8], [0.004, y + h]], square); // prettier-ignore
}
// ---- plainer twins, seen beyond `near` metres ----
const paper = (b, P) => b.cut(P, 0, 0, { back: false, rim: false }); // a flat cut-out, seen from both sides
const LOW = {
  chofa: [150, (b) => paper(b.ink(G, T.gilt).flood(0.55, 0, 40), [[-0.18, -0.1], [0.2, 0.02], [0.44, 0.24], [0.7, 0.3], [0.56, 0.5], [0.44, 0.74], [0.37, 0.98], [0.62, 1.5], [0.22, 1.0], [0.28, 0.7], [0.36, 0.5], [0.22, 0.32]])], // prettier-ignore
  tooth: [28, (b) => paper(b.ink(G, T.gilt).flood(0.5, 0, 40).push().turn(-PI / 2), [[0.36, 0], [0.24, 0.55], [-0.5, 1.18], [-0.17, 0.5], [-0.4, 0]]).pop()], // prettier-ignore
  hook: [36, (b) => paper(b.ink(G, T.gilt).flood(0.5, 0, 40).push().turn(-PI / 2), [[-0.35, -0.14], [0.2, -0.12], [0.62, 0.1], [0.84, 0.42], [0.6, 0.3], [0.5, 0.74], [0.6, 1.24], [0.33, 0.76], [0.36, 0.36], [0.1, 0.16], [-0.35, 0.16]]).pop()], // prettier-ignore
  turret: [
    130,
    (b) => {
      b.ink(0xefe9da, T.plaster).flood(1, 0, 30).loft([[1.14, 0], [1.02, 0.4], [0.9, 0.46], [0.9, 2.0], [1.12, 2.3], [1.12, 2.44]], square); // prettier-ignore
      for (let k = 0; k < 4; k++) {
        b.push().turn((k * PI) / 2);
        b.ink(0x5a4a36, T.opening, 0xffa040).panel(0.62, 1.25).poly([[-0.31, 0.5, 0.92], [0.31, 0.5, 0.92], [0.31, 1.3, 0.92], [0, 1.78, 0.92], [-0.31, 1.3, 0.92]], [[0, 0], [0.62, 0], [0.62, 0.8], [0.31, 1.25], [0, 0.8]]).panel(0, 0).pop(); // prettier-ignore
      }
      b.ink(G, T.spire);
      const P = [[0.98, 2.42]]; // prettier-ignore
      for (let i = 0; i < 6; i++) {
        const w = 0.84 * Math.pow(1 - i / 6, 0.95) + 0.17,
          a = 2.42 + 0.6 * i;
        P.push([w * 1.13, a + 0.3], [w * 0.84, a + 0.56]);
      }
      b.loft([...P, [0.12, 6.4], [0.004, 8.42]], square);
    },
  ],
  pagoda: [
    60,
    (b) => {
      const H = hexagon(6),
        P = [[0.8, 0], [0.64, 0.2], [0.72, 0.76]]; // prettier-ignore
      let y = 0.78;
      for (let i = 0; i < 7; i++) {
        const q = 0.47 - (0.2 * i) / 7,
          h = 0.5 - (0.12 * i) / 7;
        P.push([q, y], [q, y + h * 0.62], [q * 1.62, y + h * 0.72]);
        y += h;
      }
      b.ink(0x7f8a7c, T.stone).flood(0.35, 0, 30).loft([...P, [0.12, y], [0.004, y + 0.66]], H); // prettier-ignore
    },
  ],
  minichedi: [45, (b) => b.ink(W, T.plaster).flood(0.9, 0, 40).loft([[1.12, 0], [1.02, 0.6], [0.84, 0.66], [0.66, 1.2], [0.52, 2.0], [0.27, 2.42], [0.27, 2.8], [0.16, 2.9], [0.03, 3.9], [0.004, 4.4]], 8)], // prettier-ignore
  buddha: [
    32,
    (b) => {
      b.ink(G, T.gilt).flood(0.5, 0, 40).push().size(1, 1, 0.68);
      b.loft([[0.62, 0], [0.55, 0.18], [0.68, 0.24], [0.6, 0.4], [0.28, 0.46], [0.36, 0.9], [0.1, 1.06], [0.13, 1.2], [0.12, 1.34], [0.004, 1.68]], 8).pop(); // prettier-ignore
      b.ink(0xb06018, T.plaster).poly([
        [0.1, 1.02, 0.17],
        [0.26, 0.98, 0.16],
        [0.12, 0.5, 0.24],
        [0.02, 0.5, 0.24],
      ]);
    },
  ],
  rock: [45, (b) => crags(b, [[0, 0, 0.62, 1.3], [0.52, 0.1, 0.46, 0.8], [-0.42, 0.1, 0.52, 0.95]], 5, [[1, -0.35], [0.95, 0.35], [0.4, 0.9]])], // prettier-ignore
  person: [
    45,
    (b) => {
      b.ink(0x2a2c34, T.plaster).loft([[0.1, 0], [0.15, 0.85]], 4).ink(W, T.plaster).loft([[0.17, 0.82], [0.2, 1.32], [0.07, 1.47]], 5); // prettier-ignore
      b.ink(0x6a4c38, T.plaster).ball(0, 1.62, 0, 0.115, 4, 1.2);
    },
  ],
  bush: [
    40,
    (b) =>
      b.ink(W, T.leaf).loft(
        [
          [0.3, 0],
          [0.5, 0.2],
          [0.36, 0.48],
          [0.01, 0.58],
        ],
        6,
      ),
  ],
  topiary: [
    60,
    (b) => {
      b.ink(W, T.china).loft([[0.24, 0], [0.42, 0.3], [0.34, 0.6], [0.36, 0.66]], 6).ink(0x3a6d22, T.leaf); // prettier-ignore
      const pad = (x, y, z, q) => b.loft([[0.7, -0.22], [1, 0], [0.62, 0.44], [0.01, 0.56]].map(([w, h]) => [w * q, h * q]), 6, x, y, z); // prettier-ignore
      pad(-0.02, 1.56, 0, 0.34);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.3,
          y = 0.98 + ((i * 2) % 5) * 0.09,
          d = 0.56 - ((i * 2) % 5) * 0.03;
        pad(Math.cos(a) * d, y, Math.sin(a) * d, 0.27 - (i % 2) * 0.03);
      }
    },
  ],
  bell: [
    50,
    (b) => {
      b.ink(RED_, T.lacquer).box(0.62, 0, 0, 0.12, 1.75, 0.12, 1, { lid: false }).box(-0.62, 0, 0, 0.12, 1.75, 0.12, 1, { lid: false }); // prettier-ignore
      b.poly([[-0.9, 1.8, 0.22], [0.9, 1.8, 0.22], [0.8, 2.15, 0], [-0.8, 2.15, 0]]).poly([[0.9, 1.8, -0.22], [-0.9, 1.8, -0.22], [-0.8, 2.15, 0], [0.8, 2.15, 0]]); // prettier-ignore
      b.ink(0x9a7434, T.bronze).loft([[0.36, 0.72], [0.28, 1.0], [0.24, 1.4], [0.05, 1.7]], 6); // prettier-ignore
    },
  ],
  post: [60, (b) => b.ink(W, T.plaster).flood(0.4, 0, 40).box(0, 0, 0, 0.36, 1.02, 0.36, 1, { lid: false }).loft([[0.2, 1.02], [0.18, 1.24], [0.002, 1.48]], square)], // prettier-ignore
  lamp: [
    80,
    (b) => {
      b.ink(0x2c3a30, T.bronze).loft([[0.24, 0], [0.08, 0.5], [0.06, 3.2]], 4).box(0, 2.82, 0, 0.84, 0.05, 0.05).box(0, 2.82, 0, 0.05, 0.05, 0.84); // prettier-ignore
      b.ink(0xffe2b0, T.lamp).ball(0, 3.42, 0, 0.2, 4);
      for (let i = 0; i < 4; i++) b.ball(Math.cos((i * PI) / 2) * 0.42, 3.04, Math.sin((i * PI) / 2) * 0.42, 0.16, 4);
    },
  ],
  cannon: [55, (b) => b.ink(0x2f3a33, T.bronze).loft([[0.24, 0], [0.18, 0.12], [0.18, 0.55], [0.15, 1.0], [0.19, 1.14], [0.05, 1.14]], 6)], // prettier-ignore
};
for (const k in LOW) Object.assign(MODELS[k][1], { near: LOW[k][0], low: LOW[k][1] });
export const make = (draw) => {
  const b = new Mk();
  draw(b);
  return b.geo();
};
