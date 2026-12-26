// The old house of the Nai Lert family: two dark-tiled volumes with white ridges, joined by a low link, galleries on wooden posts towards the
// garden and round bays with pointed hats. The course of every ridge is drawn in white mortar and can be read off the photo.
import { frame } from './plan.js';
const { cos, sin, PI, hypot, max } = Math;
const TILE = 0x3f3632,
  RIDGE = 0xaaa394,
  TEAK = 0x5a4130;
// roof over the rectangle [u0, v0, u1, v1] with one ridge from a to b; a ridge that reaches the edge ends in a gable. `out` is the overhang
export function ridged(k, at, [u0, v0, u1, v1], h, rise, a, b, { out = 1.3, tile = TILE, ridge = RIDGE } = {}) {
  const { H } = k,
    [U0, V0, U1, V1] = [u0 - out, v0 - out, u1 + out, v1 + out],
    y0 = h - 0.45,
    along = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
  k.solid((q) => {
    q.at(0, 0, 0, 0);
    const P = ([u, v], z) => {
        const [x, y] = at(u, v);
        return q.P(x, z, -y);
      },
      C = [P([U0, V0], y0), P([U1, V0], y0), P([U1, V1], y0), P([U0, V1], y0)],
      [A, B] = [P(a, h + rise), P(b, h + rise)];
    q.ink(tile, H.tile);
    // two long slopes and two ends
    if (along) (q.quad(C[1], C[2], B, A), q.quad(C[3], C[0], A, B), q.tri(C[0], C[1], A), q.tri(C[2], C[3], B));
    else (q.quad(C[0], C[1], B, A), q.quad(C[2], C[3], A, B), q.tri(C[1], C[2], B), q.tri(C[3], C[0], A));
    q.ink(0xcbbfa8, H.plain).quad(C[3], C[2], C[1], C[0]);
    q.ink(ridge, H.white);
    const rod = (p, s, r) => q.rod(p.toArray(), s.toArray(), r, r, 5);
    rod(A, B, 0.13);
    const [p, s] = along ? [C[0], C[1]] : [C[3], C[0]],
      [t, w] = along ? [C[2], C[3]] : [C[1], C[2]];
    for (const c of [p, s]) rod(c, A, 0.1);
    for (const c of [t, w]) rod(c, B, 0.1);
    // gutter boards
    q.ink(0x3a2a1f, H.plain);
    for (let i = 0; i < 4; i++) rod(C[i], C[(i + 1) % 4], 0.13);
  });
}
// round bay with a pointed hat and a ball on top
function bay(k, x, y, r, h, open) {
  const { H } = k,
    n = 10;
  if (!open) k.tower(k.U.circle(x, y, r, n), 0, h, 'th-teak', { roof: false });
  k.solid((q) => {
    q.at(x, y, 0.2, h - 0.2).ink(TILE, H.tile).loft([[r + 0.8, 0], [(r + 0.8) * 0.55, 1.1], [0.12, 2.7]], n); // prettier-ignore
    q.ink(RIDGE, H.white).loft([[0.1, 2.6], [0.24, 2.85], [0.05, 3.3]], 7); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [c, s] = [cos((i / n) * 2 * PI), sin((i / n) * 2 * PI)];
      q.rod([c * (r + 0.8), 0, s * (r + 0.8)], [c * 0.12, 2.7, s * 0.12], 0.07, 0.05, 4);
      if (open && i % 2 === 0)
        q.ink(0xe2d8c2, H.white)
          .rod([c * r, 0.2 - h, s * r], [c * r, 0, s * r], 0.14, 0.12, 8)
          .ink(RIDGE, H.white);
    }
    if (open) q.ink(0xb9ab92, H.stone).loft([[r + 0.5, 0.2 - h], [r + 0.5, 0.65 - h], [0.01, 0.66 - h]], 20); // prettier-ignore
  });
}
// gallery of two storeys along the wall p → q, outside on the right
function gallery(k, p, q, deep, h, floor) {
  const { H } = k,
    l = hypot(q[0] - p[0], q[1] - p[1]),
    a = Math.atan2(q[1] - p[1], q[0] - p[0]),
    n = max(2, Math.round(l / 2.7));
  k.solid((b) => {
    b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0);
    const X = (i) => (i / n - 0.5) * (l - 0.4);
    b.ink(0xa08f78, H.stone).box(0, 0.1, deep / 2, l, 0.5, deep);
    b.ink(TEAK, H.plain)
      .box(0, floor - 0.18, deep / 2, l, 0.18, deep)
      .box(0, h - 0.5, deep - 0.12, l, 0.22, 0.16);
    b.ink(TILE, H.tile).quad(b.P(-l / 2 - 0.5, h - 0.35, deep + 0.7), b.P(l / 2 + 0.5, h - 0.35, deep + 0.7), b.P(l / 2 + 0.5, h + 0.75, 0), b.P(-l / 2 - 0.5, h + 0.75, 0)); // prettier-ignore
    for (let i = 0; i <= n; i++) {
      b.ink(TEAK, H.plain).box(X(i), 0.6, deep - 0.12, 0.17, h - 1, 0.17);
      if (i === n) continue;
      const m = (X(i) + X(i + 1)) / 2,
        w = l / n - 0.3;
      // carved brackets, rails with slender balusters
      for (const z of [floor, 0.6]) {
        if (z < 1 && i === n >> 1) continue; // way in
        b.ink(0xe2d8c2, H.white)
          .box(m, z + 0.86, deep - 0.12, w, 0.07, 0.09)
          .box(m, z + 0.1, deep - 0.12, w, 0.05, 0.06);
        for (let j = 0; j < 9; j++) b.box(m + ((j + 0.5) / 9 - 0.5) * w, z + 0.12, deep - 0.12, 0.035, 0.76, 0.035);
      }
      b.ink(0xe2d8c2, H.white);
      // fretwork in the corners: an arc, held by two spindles
      for (const z of [floor - 0.2, h - 0.5])
        for (const s of [-1, 1]) {
          const c = (d, e) => [m + s * (w / 2 - d), z - e, deep - 0.12];
          b.rod(c(0, 0.85), c(0.14, 0.42), 0.035, 0.035, 4)
            .rod(c(0.14, 0.42), c(0.42, 0.14), 0.035, 0.035, 4)
            .rod(c(0.42, 0.14), c(0.85, 0), 0.035, 0.035, 4);
          b.rod(c(0, 0.42), c(0.14, 0.42), 0.022, 0.022, 4)
            .rod(c(0.42, 0), c(0.42, 0.14), 0.022, 0.022, 4)
            .rod(c(0.02, 0.02), c(0.27, 0.27), 0.028, 0.028, 4);
        }
    }
    b.ink(0xb9ab92, H.stone);
    const s = X((n >> 1) + 0.5);
    for (let i = 0; i < 3; i++) b.box(s, 0.1, deep + 0.75 - i * 0.3, 2.3, 0.16 * (i + 1), 0.34);
  });
  const [c, d] = [Math.sin(a), -Math.cos(a)];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      x = p[0] + (q[0] - p[0]) * t + c * deep * 0.55,
      y = p[1] + (q[1] - p[1]) * t + d * deep * 0.55;
    k.lamp(x, y, floor - 0.45, { color: 0xffbe74, size: 0.13, power: 1.6 }).lamp(x, y, h - 0.75, {
      color: 0xffbe74,
      size: 0.12,
      power: 1.3,
    });
    if (i % 2 === 0) k.glow(x + c * 1.6, y + d * 1.6, 4.5, 0xffb768, 1.6);
  }
}
export function villa(k) {
  const a = -0.166,
    W = frame(1750.3, 185.9, a), // western house: u 0..19.3, v 0..34.6
    E = frame(1774.2, 186.9, a), // eastern house: u 0..18.9, v 0..19.2
    box = (at, u0, v0, u1, v1) => at.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); // prettier-ignore
  k.style({ name: 'th-teak', from: 'house-wood', wall: 0x5c4636, trim: 0xe0d6c0, bay: 2.3, floor: 3.5, side: 0.42, sill: 0.7, head: 0.5, panes: [2, 3], street: 'none', lit: 0.95, warm: 1, curtain: 0.2, dirt: 0.25, relief: { ac: 0, cage: 0, awning: 0, laundry: 0, dish: 0, drain: 0, hood: 0, shade: 0, plants: 0, lamps: 0.4 } }); // prettier-ignore
  k.style({ name: 'th-plaster', from: 'house', wall: 0xe9e2d2, trim: 0xf4eee0, bay: 2.8, floor: 3.6, street: 'none', lit: 0.8, warm: 1, relief: { ac: 0, cage: 0, awning: 0, laundry: 0, dish: 0, drain: 0.3, hood: 0, shade: 0, plants: 0.2 } }); // prettier-ignore
  // west: a long ridge that ends in a gable over the garden and forks into two hips at the back, a lower wing behind
  k.tower(box(W, 0, 2.4, 19.3, 21.6), 0, 7.2, 'th-teak', { roof: false, seed: 0.2 });
  ridged(k, W, [0, 2.4, 19.3, 21.6], 7.2, 5.6, [9.6, 1.6], [9.6, 16.4]);
  k.tower(box(W, 3, 21.6, 18.7, 33.6), 0, 6.4, 'th-teak', { roof: false, seed: 0.4 });
  ridged(k, W, [3, 21, 18.7, 33.6], 6.4, 3.4, [10.8, 21], [10.8, 29.4], { out: 1 });
  k.tower(box(W, -2.6, 9, 0.2, 21), 0, 4.2, 'th-plaster', {
    roof: { program: 'none', parapet: 0.3, surface: 'roof-dark', beacons: false },
  });
  gallery(k, W(0.4, 2.4), W(18.9, 2.4), 2.5, 6.6, 3.7);
  // east: a square house under a hipped roof with a short ridge
  k.tower(box(E, 0, 0, 18.9, 19.2), 0, 7.4, 'th-teak', { roof: false, seed: 0.7 });
  ridged(k, E, [0, 0, 18.9, 19.2], 7.4, 5.8, [6.8, 9.6], [12.4, 9.6], { out: 1.5 });
  gallery(k, E(0.3, 0), E(18.6, 0), 2.4, 6.8, 3.7);
  k.tower(box(E, 18.9, -0.4, 24.6, 14), 0, 4.4, 'th-plaster', { roof: { program: 'none', parapet: 0.4, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  // the link with its lantern, round bays, the porch on the lawn
  k.tower(box(W, 19.2, 9.6, 25, 18), 0, 4, 'th-plaster', {
    roof: { program: 'none', parapet: 0.4, surface: 'roof-white', beacons: false },
  });
  bay(k, ...W(22, 14), 1.7, 5.4);
  bay(k, ...E(8.4, 20.4), 2.4, 6.6);
  bay(k, ...E(21, 15.4), 2.1, 5.8);
  bay(k, ...E(9.6, -5.6), 3, 4.2, true);
  k.solid((q) =>
    q
      .at(...E(9.6, -3.2), a, 3.9)
      .ink(TILE, k.H.tile)
      .box(0, 0, 0, 3, 0.16, 3.4),
  );
  // office wing and kitchen court behind, plain and flat
  k.tower(box(E, 24.6, 8, 34, 24), 0, 5.6, 'th-plaster', { seed: 0.3, roof: { program: 'plain', parapet: 0.6, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.tower(box(E, 14.4, 23, 24.6, 33), 0, 4.8, 'th-plaster', { seed: 0.6, roof: { program: 'plain', parapet: 0.6, surface: 'roof-white', beacons: false } }); // prettier-ignore
}
