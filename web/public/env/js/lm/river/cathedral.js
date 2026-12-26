// Assumption Cathedral (1919), a street back from the Oriental: red brick with bands of white stone, two square towers in front, round arches,
// a rose window under the gable.
import { M, PI, cos, sin, local, spots, stained } from './lib.js';
import { floodlit, BRICK } from './floodlit.js';
const O = [-1666, -2382.6, PI + 0.27], // b's x runs towards the front, z to the right of it
  FRONT = 28.4,
  HALF = 9.4, // half the width of the nave
  TOWER = 7.8; // the towers stand this far off the axis, 6.6 m square
export function cathedralFar(b) {
  b.at(...O).ink(0xa86a50, M.stone);
  b.box(-1, 0, 0, 56, 14.5, 2 * HALF - 1).box(-20, 0, 0, 7.4, 13.6, 25);
  for (const s of [-1, 1]) b.box(FRONT - 3.3, 0, s * TOWER, 6, 32, 6);
  b.ink(0xcbb898, M.leaf);
  for (const s of [-1, 1])
    b.quad(b.P(-28 * s, 14, HALF * s), b.P(26 * s, 14, HALF * s), b.P(26 * s, 20.6, 0), b.P(-28 * s, 20.6, 0));
}
export function cathedral(k) {
  const H = k.H,
    brick = 0x9c5a3c,
    stone = 0xefe6d2,
    warm = { color: 0xffdcb0, power: 0.66, wide: 0.8, near: 8 };
  k.flat([[29, -11], [29, 11], [40, 11], [40, -11]].map(([x, z]) => local(O, x, z).slice(0, 2)), 0.16, 'rv-paving'); // prettier-ignore
  const lamps = [
    ...spots(
      O,
      [-22, -11, 0, 11, 22].flatMap((x) => [-1, 1].map((s) => [x, s * 14, 0.4, x, s * 9, 8])),
      warm,
    ),
    ...spots(O, [[-41, 7, 0.4, -34, 3, 6], [-41, -7, 0.4, -34, -3, 6], [-37, 9, 0.4, -29, 7, 11], [-37, -9, 0.4, -29, -7, 11]], warm), // prettier-ignore
    ...spots(O, [-1, 1].flatMap((s) => [[38, s * 9.5, 0.4, 28, s * TOWER, 12], [39, s * 4, 0.4, 28, 0, 13]]), { ...warm, power: 0.77, near: 13, wide: 0.6 }), // prettier-ignore
    ...spots(O, [-1, 1].flatMap((s) => [[41, s * 9, 0.4, 28, s * TOWER, 27], [19.5, s * 13, 14.6, 24, s * TOWER, 27]]), { ...warm, color: 0xffdcae, power: 0.99, near: 19, wide: 0.42 }), // prettier-ignore
  ];
  floodlit(k, lamps, (b) => {
    b.at(...O);
    const B = () => b.ink(brick, BRICK),
      W = () => b.ink(stone, H.clean),
      win = (x, y, z, w, h, side) =>
        stained(b, H, side ? (s, t, o) => b.P(x + s * side, y + t, z + o * side) : (s, t, o) => b.P(x + o, y + t, z - s), w, h, { round: true, frame: stone, thick: 0.17, seed: y + w }), // prettier-ignore
      band = (x, y, z, l, h, w) => W().box(x, y, z, l, h, w);
    // nave under a pale gabled roof, wings and a round apse at the east end
    B()
      .box(-1, 0, 0, 56, 14.6, 2 * HALF)
      .box(-20, 0, 0, 7.4, 13.8, 26);
    // the apse has seven flat sides, a tall window in each, stone-banded buttresses on the corners
    for (let i = 0; i < 7; i++) {
      const c = PI / 2 + ((i + 0.5) * PI) / 7,
        [nx, nz] = [cos(c), sin(c)],
        R = 5.9 * cos(PI / 14),
        w = 5.9 * sin(PI / 14),
        at = (t, y, o) => b.P(-28.8 + nx * (R + o) + nz * t, y, nz * (R + o) - nx * t),
        edge = (d, y, o = 0) => at((d * w * (R + o)) / R, y, o), // the corner, also of a course that stands out
        face = (y0, y1, o = 0) => b.quad(edge(-1, y0, o), edge(1, y0, o), edge(1, y1, o), edge(-1, y1, o));
      (B(), face(0, 10.4), W(), face(0, 1, 0.14), face(9.9, 10.9, 0.3), face(2.3, 2.6, 0.1));
      b.quad(edge(-1, 10.9, 0.3), edge(1, 10.9, 0.3), edge(1, 10.9, -0.4), edge(-1, 10.9, -0.4));
      b.ink(0xb7a486, H.tile).tri(edge(-1, 10.8, 0.5), edge(1, 10.8, 0.5), b.P(-28.8, 14, 0), null, [[0, 0], [2.6, 0], [1.3, 6.5]]); // prettier-ignore
      stained(b, H, (t, y, o) => at(t, 3 + y, o), 1.35, 5.9, { round: true, frame: stone, thick: 0.15, seed: i % 2 });
      if (i === 6) continue;
      const d = PI / 2 + ((i + 1) * PI) / 7;
      b.push().move(-28.8 + 6 * cos(d), 0, 6 * sin(d)).turn(-d); // prettier-ignore
      (B().box(0, 0, 0, 0.8, 9.9, 0.62), W());
      for (const y of [0, 2.3, 4.6, 6.9, 9.2]) b.box(0, y, 0, 0.88, y ? 0.3 : 1, 0.7);
      b.pop();
    }
    // the east gable behind it: corner piers, a window either side, a round one above, stone coping
    for (const s of [-1, 1]) {
      B().box(-29.1, 0, s * (HALF - 0.5), 0.8, 14.4, 1.3);
      for (const y of [0, 3.4, 7.2, 10.4, 13.9]) band(-29.1, y, s * (HALF - 0.5), 0.9, y ? 0.35 : 1.1, 1.4);
      for (const y of [7.2, 13.9]) band(-29, y, s * 7.4, 0.36, 0.4, 3.4);
      stained(b, H, (t, y, o) => b.P(-29.03 - o, 8.6 + y, s * 7.3 + t), 1.3, 4, {
        round: true,
        frame: stone,
        thick: 0.15,
        seed: 3,
      });
      W().rod([-29, 14.7, s * (HALF + 0.5)], [-29, 21.1, 0], 0.32, 0.32, 4);
    }
    band(-29, 13.9, 0, 0.36, 0.4, 14);
    for (let i = 0; i < 16; i++) {
      const [t, u] = [(i / 16) * 2 * PI, ((i + 1) / 16) * 2 * PI],
        eye = (r, q, o) => b.P(-29 - o, 16.7 + r * sin(q), r * cos(q)),
        [p, q] = [eye(1.35, t, 0.12), eye(1.35, u, 0.12)];
      b.ink(i % 4 < 2 ? 0x58431e : 0x18263b, H.neon).quad(
        eye(0.12, t, 0.05),
        eye(0.12, u, 0.05),
        eye(1.3, u, 0.05),
        eye(1.3, t, 0.05),
      );
      W().rod([p.x, p.y, p.z], [q.x, q.y, q.z], 0.2, 0.2, 5);
      if (i % 2) { const n = eye(0.1, t, 0.1), m = eye(1.3, t, 0.1); b.rod([n.x, n.y, n.z], [m.x, m.y, m.z], 0.05, 0.05, 4); } // prettier-ignore
    }
    W().box(-29, 21, 0, 0.7, 0.8, 0.7).box(-29, 21.8, 0, 0.2, 2, 0.2).box(-29, 22.9, 0, 0.2, 0.2, 1.1);
    b.ink(0xd9c8a8, H.tile);
    for (const s of [-1, 1]) b.quad(b.P(-1.6 - 27.8 * s, 14.4, (HALF + 0.6) * s), b.P(-1.6 + 27.8 * s, 14.4, (HALF + 0.6) * s), b.P(-1.6 + 27.8 * s, 21, 0), b.P(-1.6 - 27.8 * s, 21, 0), null, [[0, 0], [56, 0], [56, 12], [0, 12]]); // prettier-ignore
    B().tri(b.P(-29, 14.6, -HALF), b.P(-29, 14.6, HALF), b.P(-29, 20.8, 0));
    for (const s of [-1, 1]) {
      b.ink(0xd9c8a8, H.tile).quad(b.P(-20 - 4.2 * s, 13.7, -13.4 * s), b.P(-20 - 4.2 * s, 13.7, 13.4 * s), b.P(-20, 16.2, 13.4 * s), b.P(-20, 16.2, -13.4 * s), null, [[0, 0], [26, 0], [26, 5], [0, 5]]); // prettier-ignore
      B().tri(b.P(-20 - 3.7 * s, 13.7, 13 * s), b.P(-20 + 3.7 * s, 13.7, 13 * s), b.P(-20, 16, 13 * s));
      for (const y of [0, 7.2, 13.9])
        (band(-1, y, s * HALF, 56.4, y ? 0.4 : 1.1, 0.5), band(-20, Math.min(y, 13.2), s * 13, 7.8, y ? 0.4 : 1.1, 0.4));
      win(-20, 2.4, s * 13.03, 2.2, 8.6, s);
      for (let i = 0; i < 9; i++) {
        const x = -13.4 + i * 4.5;
        B().box(x, 0, s * (HALF + 0.35), 1, 13.8, 0.9);
        for (const y of [3.4, 5.6, 9.4, 11.6]) band(x, y, s * (HALF + 0.35), 1.06, 0.3, 0.98);
        if (i < 8) (win(x + 2.25, 1.9, s * (HALF + 0.03), 1.5, 4.4, s), win(x + 2.25, 8.3, s * (HALF + 0.03), 1.9, 4.6, s));
      }
    }
    // front between the towers: three doors, an arcade, the rose, a gable
    B().box(FRONT - 1.6, 0, 0, 3.2, 21, 9.4);
    B().tri(b.P(FRONT, 21, 4.7), b.P(FRONT, 21, -4.7), b.P(FRONT, 25.4, 0));
    b.tri(b.P(FRONT - 3.2, 21, -4.7), b.P(FRONT - 3.2, 21, 4.7), b.P(FRONT - 3.2, 25.4, 0)); // prettier-ignore
    for (const s of [-1, 1]) {
      B().quad(b.P(FRONT - 1.6 - 1.6 * s, 21, 4.7 * s), b.P(FRONT - 1.6 + 1.6 * s, 21, 4.7 * s), b.P(FRONT - 1.6 + 1.6 * s, 25.4, 0), b.P(FRONT - 1.6 - 1.6 * s, 25.4, 0)); // prettier-ignore
      W().rod([FRONT - 0.1, 21, 4.8 * s], [FRONT - 0.1, 25.6, 0], 0.3, 0.3, 4);
    }
    W()
      .box(FRONT - 0.6, 25.4, 0, 0.8, 1.2, 0.8)
      .box(FRONT - 0.6, 26.6, 0, 0.24, 2.6, 0.24)
      .box(FRONT - 0.6, 28.1, 0, 0.24, 0.24, 1.5);
    for (const y of [7.6, 11.6, 20.6]) band(FRONT + 0.05, y, 0, 0.5, 0.45, 9.4);
    // the porch: a round arch on short columns, steps
    W()
      .box(FRONT + 1, 0, 0, 3.2, 0.3, 9)
      .box(FRONT + 0.8, 0.3, 0, 2.4, 0.3, 8.4);
    win(FRONT + 0.05, 0.6, 0, 2.8, 6.2, 0);
    for (const s of [-1, 1]) {
      win(FRONT + 0.05, 0.6, s * 3.3, 1.5, 4.6, 0);
      for (const z of [1.85, 2.35, 4.3]) W().loft([[0.3, 0.6], [0.2, 0.9], [0.18, 4], [0.32, 4.4]], 8, FRONT + 0.4, 0, s * z); // prettier-ignore
    }
    for (let i = -2; i <= 2; i++) win(FRONT + 0.05, 8.4, i * 1.7, 1, 2.9, 0);
    // the rose: twelve petals round an eye
    const rose = (r, t, o) => b.P(FRONT + o, 16.1 + r * sin(t), -r * cos(t)),
      glass = [0x58431e, 0x18263b, 0x3e1613, 0x624d28];
    for (let i = 0; i < 24; i++) {
      const [t, u] = [(i / 24) * 2 * PI, ((i + 1) / 24) * 2 * PI];
      for (const [r0, r1, c] of [[0.1, 0.8, i % 4], [0.95, 1.9, (i >> 1) % 4], [2.02, 2.9, (i + 1) % 4]]) // prettier-ignore
        b.ink(glass[c], H.neon).quad(rose(r0, t + 0.02, 0.06), rose(r0, u - 0.02, 0.06), rose(r1, u - 0.02, 0.06), rose(r1, t + 0.02, 0.06)); // prettier-ignore
      b.ink(0x1c1814, H.clean).quad(rose(0, t, 0.03), rose(0, u, 0.03), rose(3, u, 0.03), rose(3, t, 0.03));
      const [p, q] = [rose(3.05, t, 0.15), rose(3.05, u, 0.15)];
      W().rod([p.x, p.y, p.z], [q.x, q.y, q.z], 0.26, 0.26, 5);
      if (i % 2 === 0) { const [m, n] = [rose(0.85, t, 0.1), rose(2.95, t, 0.1)]; b.rod([m.x, m.y, m.z], [n.x, n.y, n.z], 0.07, 0.07, 4); } // prettier-ignore
    }
    // towers: brick with white corners, an open belfry, a flat top behind a balustrade with four pinnacles
    const X = FRONT - 3.3;
    for (const s of [-1, 1]) {
      const z = s * TOWER;
      B().box(X, 0, z, 6.6, 23.6, 6.6);
      for (const [dx, dz] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]) {
        // prettier-ignore
        B().box(X + dx * 2.6, 0, z + dz * 2.6, 1.7, 31, 1.7);
        for (let i = 0; i < 24; i++)
          W().box(
            X + dx * (i % 2 ? 2.95 : 3.12),
            1.3 + i * 1.24,
            z + dz * (i % 2 ? 3.12 : 2.95),
            i % 2 ? 1.1 : 0.75,
            0.62,
            i % 2 ? 0.75 : 1.1,
          );
        W().loft([[0.62, 31.2], [0.62, 33.4], [0.86, 33.6], [0.6, 34], [0.06, 36.4]], 4, X + dx * 2.7, 0, z + dz * 2.7); // prettier-ignore
      }
      for (const y of [0, 7.6, 14.6, 22.8, 30.6]) band(X, y, z, 7.2, y ? 0.5 : 1.2, 7.2);
      // bell stage: dark within, arches on four sides
      b.ink(0x2a1c14, H.clean).box(X, 23.6, z, 4.2, 7, 4.2);
      for (const [nx, nz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        const at = (t, y, o = 3.35) => b.P(X + nx * o - nz * t, y, z + nz * o + nx * t);
        // a plate with two round openings, cut as a strip along their edge
        for (const c of [-0.95, 0.95])
          for (let i = 0; i < 8; i++) {
            const [t, u] = [c - 0.95 + (i / 8) * 1.9, c - 0.95 + ((i + 1) / 8) * 1.9],
              e = (q) => 28 + Math.sqrt(Math.max(0, 0.72 ** 2 - (q - c) ** 2));
            B().quad(
              at(t, Math.abs(t - c) > 0.73 ? 24 : e(t)),
              at(u, Math.abs(u - c) > 0.73 ? 24 : e(u)),
              at(u, 30.6),
              at(t, 30.6),
            );
          }
        for (const t of [-1.8, 0, 1.8]) W().loft([[0.26, 24], [0.17, 24.3], [0.17, 27.6], [0.3, 28]], 7, X + nx * 3.3 - nz * t, 0, z + nz * 3.3 + nx * t); // prettier-ignore
        W();
        for (let i = -4; i <= 4; i++) b.loft([[0.12, 31.1], [0.16, 31.5], [0.09, 32.1]], 5, X + nx * 3 - nz * i * 0.5, 0, z + nz * 3 + nx * i * 0.5); // prettier-ignore
        b.box(X + nx * 3, 32.1, z + nz * 3, nx ? 0.4 : 5, 0.3, nx ? 5 : 0.4);
      }
      b.ink(0xffb768, H.neon).box(X, 24.2, z, 1.4, 0.3, 1.4);
      // windows of the lower stages
      if (s)
        for (const side of [0, s]) {
          const w = (y, w0, h0) => (side ? win(X, y, z + s * 3.33, w0, h0, s) : win(X + 3.33, y, z, w0, h0, 0)); // prettier-ignore
          (w(1.9, 1.7, 4.8), w(9, 1.6, 4.2), w(16.2, 1.9, 5.2));
        }
    }
  });
  for (const s of [-1, 1]) for (const x of [-20, -4, 12]) k.glow(...local(O, x, s * 13).slice(0, 2), 6, 0xffcf90, 1.2);
  k.glow(...local(O, 35, 0).slice(0, 2), 9, 0xffd29a, 1.8);
}
