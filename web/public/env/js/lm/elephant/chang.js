// The Elephant Building, 1997. Three towers of 32 storeys stand in a row on a car park with shops, and carry one long body across their tops:
// two legs and the head. The head looks west over Phahonyothin Road: round windows three storeys high for eyes, a yellow trunk down its front,
// white glazed tusks under the cheeks, and terraces that swing out of the wall behind the eyes for ears. A yellow tail hangs at the far end.
// Everything is measured in a frame of its own: u eastwards from the head along the south wall, v north across the building.
import { Vector3 } from 'three';
import { frame, prism } from './both.js';
import { circle, inset } from '../../hero/util.js';
import { PALE, YELLOW, EAR } from './styles.js';
export const F = frame(3934.7, 8952.8, 0.03814);
export const FOOT = 30, // top of the car park
  BELLY = 80, // underside of the body
  TOP = 100,
  STEP = 3.125; // storey
const WHITE = 0xefece2,
  STONE = 0xdcd6c8,
  IRON = 0x3a3634;
// the north wall is not straight: the plot narrows towards the road
const EDGE = [[0, 23.8], [11.35, 24.69], [18.2, 25.13], [36.1, 26.37], [67.05, 28.46], [175.6, 28.46]]; // prettier-ignore
export const north = (u) => {
  let i = 1;
  while (i < EDGE.length - 1 && EDGE[i][0] < u) i++;
  const [a, b] = [EDGE[i - 1], EDGE[i]];
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
};
export const LEGS = [[0, 36.1], [67.05, 102.87], [134.4, 170.3]]; // prettier-ignore
const CUTS = [0, 36.1, 67.05, 102.87, 134.4, 170.3],
  BROW = [11.35, 24.69]; // the body is cut back here, so that the face stands square to the road
export const BODY = [[0, 0], [170.3, 0], [170.3, 28.46], [67.05, 28.46], [36.1, 26.37], [18.2, 25.13], BROW]; // prettier-ignore
// shafts through the body: daylight falls down them on the gardens between the legs
const arc = (u, v, r, a0, a1, n) =>
  Array.from({ length: n + 1 }, (_, i) => [
    u + Math.cos(a0 + ((a1 - a0) * i) / n) * r,
    v + Math.sin(a0 + ((a1 - a0) * i) / n) * r,
  ]);
export const SHAFTS = [
  [[59, 9], [59, 17.4], ...arc(46.2, 13.2, 4.2, Math.PI / 2, Math.PI * 1.5, 10)], // round at the head end, as on the photographs
  [[105, 9], [127, 9], [127, 17.4], [105, 17.4]],
]; // prettier-ignore
export const COURT = [[71, 9.4], [84, 9.4], [84, 15.4], [71, 15.4]]; // prettier-ignore
const COURT_Y = TOP - 1.25 - 2 * STEP;

const side = (t, P, y0, y1, style, o) => t.wall(F.all(P), y0, y1, style, o);
export default function chang(t) {
  podium(t);
  for (const [i, [a, b]] of LEGS.entries()) {
    const s = i === 2 ? 'el-home' : 'el-leg',
      n = [...EDGE.filter(([u]) => u > a && u < b), [b, north(b)]].reverse();
    side(t, [[a, 0], [b, 0]], FOOT, BELLY, s, { seed: 0.2 + i * 0.3 }); // prettier-ignore
    side(t, [...n, [a, north(a)]], FOOT, BELLY, s, { seed: 0.27 + i * 0.3 });
    side(t, [[b, 0], [b, north(b)]], FOOT, BELLY, 'el-gap', { seed: 0.23 + i * 0.3 }); // prettier-ignore
    side(t, [[a, north(a)], [a, 0]], FOOT, BELLY, i ? 'el-gap' : 'el-front', { seed: 0.29 + i * 0.3 }); // prettier-ignore
  }
  body(t);
  for (const s of [-1, 1]) {
    eye(t, s);
    ear(t, s);
    tusk(t, s);
  }
  trunk(t);
  tail(t);
}
function body(t) {
  for (let i = 1; i < CUTS.length; i++) {
    const [a, b] = [CUTS[i - 1], CUTS[i]],
      o = { seed: 0.4 + i * 0.11 };
    side(t, [[a, 0], [b, 0]], BELLY, TOP, 'el-back', o); // prettier-ignore
    const n = [[b, north(b)], ...(i === 1 ? [[18.2, north(18.2)], BROW] : [[a, north(a)]])]; // prettier-ignore
    side(t, n, BELLY, TOP, 'el-back', { seed: 0.43 + i * 0.11 });
  }
  side(t, [[170.3, 0], [170.3, 28.46]], BELLY, TOP, 'el-back'); // prettier-ignore
  side(t, [BROW, [0, 0]], BELLY, TOP, 'el-front', { seed: 0.6 });
  for (const P of [...SHAFTS.map((s) => [s, BELLY]), [COURT, COURT_Y]]) {
    const [Q, y] = P,
      n = Q.length;
    // straight sides one by one, the round end in one piece; seen from inside, so clockwise
    if (n > 4) side(t, Q.slice(2).reverse(), y, TOP, 'el-well');
    for (let i = 0; i < (n > 4 ? 2 : 4); i++) side(t, [Q[(i + 1) % n], Q[i]], y, TOP, 'el-well');
    if (n > 4) side(t, [Q[0], Q[n - 1]], y, TOP, 'el-well');
  }
  t.flat(F.all(COURT), COURT_Y, 'roof-deck');
  const holes = [...SHAFTS, COURT].map(F.all);
  t.far((b) => prism(b.ink(0xa49d90, 0), F.all(BODY), TOP - 1.3, TOP - 1.2, { holes, foot: false }));
  t.far((b) => prism(b.ink(PALE, 3), F.all(BODY), TOP - 0.6, TOP, { holes: [F.all(BODY.map(([u, v]) => [u + (u < 60 ? 0.6 : -0.6), v + (v < 9 ? 0.6 : -0.6)]))], foot: false })); // prettier-ignore
  t.solid((b) => {
    // the belly between the legs
    SHAFTS.forEach((s, i) => {
      const [a, c] = [CUTS[1 + i * 2], CUTS[2 + i * 2]],
        P = [[a, 0], [c, 0], [c, north(c)], [a, north(a)]]; // prettier-ignore
      b.ink(0xb9b2a4, t.near ? 19 : 0);
      prism(b, F.all(P), BELLY - 0.5, BELLY, { holes: [F.all(s)], top: false });
      if (!t.near) return;
      b.at(F.x, F.y, F.a, 0);
      // cross beams, cut by the shaft, and one along either edge
      const n = 5;
      for (let k = 0; k <= n; k++) {
        const u = a + 0.5 + ((c - a - 1) * k) / n,
          open = u > Math.min(...s.map((p) => p[0])) - 0.3 && u < Math.max(...s.map((p) => p[0])) + 0.3;
        for (const [v0, v1] of open ? [[0, 8.6], [17.8, north(u)]] : [[0, north(u)]]) b.box(u, BELLY - 1.35, -(v0 + v1) / 2, 0.7, 0.9, v1 - v0); // prettier-ignore
      }
    });
    // a pale course where the legs meet the body, another under the parapet
    b.at(F.x, F.y, F.a, 0).ink(STONE, 33);
    for (const [y, h, d] of [
      [BELLY - 0.55, 0.9, 0.34],
      [TOP - 1.35, 0.4, 0.3],
      [TOP - 0.16, 0.2, 0.22],
    ]) {
      // prettier-ignore
      b.box(85.15, y, d / 2, 170.3 + d * 2, h, d);
      b.box(118.7, y, -28.46 - d / 2, 103.6 + d, h, d);
      b.box(170.3 + d / 2, y, -14.23, d, h, 28.46 + d);
      run(b, [67.05, 28.46], [36.1, 26.37], y, h, d);
      run(b, [36.1, 26.37], [18.2, 25.13], y, h, d);
      run(b, [18.2, 25.13], BROW, y, h, d);
      if (y > BELLY) run(b, BROW, [0, 0], y, h, d);
    }
  });
  // the wedge of roof in front of the face
  const wedge = F.all([[0, 0], BROW, [0, 23.8]]); // prettier-ignore
  t.flat(wedge, BELLY + 0.1, 'roof-screed');
}
// a moulding d deep along the wall from p to q, the outside on the right
export function run(b, p, q, y, h, d) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
    a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  b.push()
    .move((p[0] + q[0]) / 2, y, -(p[1] + q[1]) / 2)
    .turn(a)
    .box(0, 0, d / 2, l + d, h, d)
    .pop();
}

// ---- the head ----
const EYES = { '-1': [15, 0, 0], 1: [21.6, north(21.6), 0.069] };
export const EYE_Y = BELLY + 3 * STEP;
function eye(t, s) {
  const [u, v, turn] = EYES[s],
    n = t.near ? 48 : 20;
  t.solid((b) => {
    b.at(F.x, F.y, F.a, 0)
      .push()
      .move(u, EYE_Y, -v)
      .turn(turn)
      .tilt((-s * Math.PI) / 2);
    // dark socket, white of the eye, glass
    b.ink(IRON, 33).loft([[5.7, -0.1], [5.7, 0.5], [4.9, 0.62], [4.9, 0.4]], n); // prettier-ignore
    b.ink(WHITE, 33).loft([[5.05, 0.3], [5.05, 1.15], [4.75, 1.3], [3.7, 1.05], [3.55, 0.6]], n); // prettier-ignore
    b.ink(0x0f161a, t.near ? 20 : 2).loft([[3.6, 0.55], [3.3, 0.95], [2.4, 1.3], [1.2, 1.5], [0.02, 1.56]], n); // prettier-ignore
    if (t.near) {
      b.ink(0xffd9a0, 28).loft([[3.78, 1.1], [3.46, 0.92]], n); // prettier-ignore
      b.ink(0xffe2b0, 28).loft([[1.25, 1.5], [1.0, 1.56]], n); // prettier-ignore
      // bars across the glass
      b.ink(0x596064, 33);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        for (const q of [-1, 1]) b.rod([Math.cos(a) * 3.6 * q, 0.62, Math.sin(a) * 3.6 * q], [Math.cos(a) * 1.2 * q, 1.52, Math.sin(a) * 1.2 * q], 0.07, 0.06, 5); // prettier-ignore
      }
    }
    b.pop();
  });
}
// The ears: eleven terraces that leave the wall behind the eye, swing out and close in a round end. They are widest at the height of the eye
// and draw in towards the cheek, over the front leg. Each: storey above the belly, end along the wall, depth.
/* prettier-ignore */
export const LOBE = [[-4, 28.6, 2.2], [-3, 31.4, 3.3], [-2, 34, 4.4], [-1, 36.1, 5.4], [0, 41.5, 6.2], [1, 45, 6.8], [2, 47.6, 7.1], [3, 48.8, 7.1], [4, 48.2, 6.6], [5, 46, 5.7], [6, 42, 4.5]];
const ROOT = { '-1': 22.6, 1: 29 }; // behind the southern and the northern eye
const flap = (s, [k, end, deep], n, out = 0) => {
  const u0 = ROOT[s],
    u1 = s < 0 ? end : k < 0 ? 31.6 + (end - 28.6) * 0.6 : end + 5,
    P = Array.from({ length: n + 1 }, (_, i) => {
      const q = i / n,
        f = q < 0.7 ? Math.pow(Math.sin((q / 0.7) * 1.5708), 0.85) : Math.sqrt(Math.max(0, 1 - ((q - 0.7) / 0.3) ** 2)),
        u = u0 + (u1 - u0) * q + (q > 0.9 ? out : 0),
        d = deep * f + out;
      return s < 0 ? [u, -d] : [u, north(u) + d];
    });
  return s < 0 ? P : P.reverse();
};
export const earDeck = (s, k, n = 18) => ({ y: BELLY + STEP * LOBE[k][0], P: flap(s, LOBE[k], n, -0.25), deep: LOBE[k][2] });
function ear(t, s) {
  const n = t.near ? 26 : 8,
    V = ([x, y], h) => new Vector3(x, h, -y);
  // glass doors on to the terraces, in a dark wall
  for (const [k, end] of LOBE) {
    if (k === 6) continue;
    const y = BELLY + STEP * k,
      a = ROOT[s] + 0.9,
      b = s < 0 ? end - 1 : k < 0 ? 31.6 + (end - 28.6) * 0.6 - 0.6 : end + 4,
      w = [a, ...(a < 36.1 && b > 36.1 ? [36.1] : []), b].map((u) => [u, s < 0 ? -0.14 : north(u) + 0.14]);
    t.wall(F.all(s < 0 ? w : w.reverse()), y, y + STEP - (k === 5 ? 1.2 : 0), 'el-ear', { up: true, relief: false, seed: 0.35 + k * 0.03 }); // prettier-ignore
  }
  t.solid((b) => {
    LOBE.forEach((L, j) => {
      const y = BELLY + STEP * L[0],
        O = F.all(flap(s, L, n, 0.12)),
        up = L[0] === 6 ? 0.9 : 1.15;
      // soffit and floor
      prism(b.ink(0xcbc4b6, 33), F.all(flap(s, L, n)), y - 0.42, y - 0.02);
      b.at(0, 0);
      const band = (Q, y0, y1, c, m) => {
        b.ink(c, m);
        for (let i = 1; i < Q.length; i++) {
          const [p, q] = [Q[i - 1], Q[i]],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          b.quad(V(p, y0), V(q, y0), V(q, y1), V(p, y1), null, [[0, 0], [l, 0], [l, y1 - y0], [0, y1 - y0]]); // prettier-ignore
        }
      };
      if (!t.near) return band(O, y - 0.62, y + up, EAR, 33);
      // a dark skirt over the edge of the floor, upright bronze blades above it, a pale rail along the top
      const I = F.all(flap(s, L, n, -0.06)),
        W = F.all(flap(s, L, n, 0.2));
      band(O, y - 0.62, y + 0.24, 0x4c3a30, 33);
      band(I, y + 0.1, y + up, 0x5b4639, 33);
      band([...I].reverse(), y, y + up, 0xa79f92, 33);
      for (let i = 1; i < O.length; i++) {
        const [p, q, w, x] = [O[i - 1], O[i], W[i - 1], W[i]],
          m = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.42)),
          c = [0x7d5d4a, 0x846450, 0x755646, 0x8b6a54][(i * 7 + j * 3) % 4];
        for (let g = 0; g < m; g++) {
          const e = (g + 0.5) / m,
            [e0, e1] = [e - 0.17 / m, e + 0.17 / m],
            at = (A, B, r) => [A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r],
            [a0, a1, b0, b1] = [at(p, q, e0), at(p, q, e1), at(w, x, e0), at(w, x, e1)];
          b.ink(c, 33);
          b.quad(V(b0, y - 0.5), V(b1, y - 0.5), V(b1, y + up), V(b0, y + up));
          b.quad(V(a0, y - 0.5), V(b0, y - 0.5), V(b0, y + up), V(a0, y + up));
          b.quad(V(b1, y - 0.5), V(a1, y - 0.5), V(a1, y + up), V(b1, y + up));
        }
        b.ink(0xd8d0c0, 33).quad(V(w, y + up), V(x, y + up), V(I[i], y + up), V(I[i - 1], y + up));
        b.quad(V(w, y + up - 0.12), V(x, y + up - 0.12), V(x, y + up), V(w, y + up));
        // a warm line under the edge draws the ear after dark
        b.ink(0xffa850, 28).quad(V(w, y - 0.7), V(x, y - 0.7), V(x, y - 0.53), V(w, y - 0.53));
      }
      // slim posts from floor to floor
      if (j < LOBE.length - 1) {
        const [Q, R] = [F.all(flap(s, L, 8, -0.5)), F.all(flap(s, LOBE[j + 1], 8, -0.5))];
        b.ink(0xcfc7b8, 33);
        for (const i of [3, 5, 6]) b.rod([Q[i][0], y, -Q[i][1]], [R[i][0], y + STEP - 0.4, -R[i][1]], 0.11, 0.11, 6);
      }
    });
  });
}
// The tusks: three glazed floors under either cheek that reach out past the face, each further than the one below it, and narrow to a round
// tip. Each: tip, root, underside, top, depth.
const TUSKS = [[-3.4, 12.5, 70.9, 73.9, 2.7], [-8.4, 15.4, 73.9, 76.9, 3.2], [-13.4, 18.4, 76.9, BELLY + 0.1, 3.6]]; // prettier-ignore
function tusk(t, s) {
  for (const [i, [u0, u1, y0, y1, d]] of TUSKS.entries()) {
    const v = (u) => (s < 0 ? 0 : north(Math.max(0, u))),
      out = [[u1, 0.05], [u1 - 0.7, d * 0.55], [u1 - 2.4, d * 0.9], [u1 - 5, d], [0, d], [u0 * 0.5, d * 0.92], [u0 * 0.8, d * 0.68], [u0 * 0.95, d * 0.42], [u0, d * 0.16]].map(([u, w]) => [u, v(u) + s * w]), // prettier-ignore
      inn = [[u0 * 0.97, -0.3], [u0 * 0.8, -0.95], [u0 * 0.5, -1.7], [0, -2.1], [0, 0], ...(u1 > 11.35 ? [[11.35, 0]] : [])].map(([u, w]) => [u, v(u) + s * w]), // prettier-ignore
      R = [...out, ...inn],
      Q = F.all(s < 0 ? [...R].reverse() : R),
      n = Q.length,
      // no glass where the wall of the building is
      hidden = Array.from({ length: n }, (_, e) => e).filter((e) => {
        const [p, q] = [Q[e], Q[(e + 1) % n]].map((c) => F.back(c[0], c[1]));
        return (
          [p, q].every(([u, w]) => u > -0.01 && Math.abs(w - v(u)) < 0.12) || (Math.abs(p[0]) < 0.01 && Math.abs(q[0]) < 0.01)
        );
      });
    t.mass(Q, y0, y1, 'el-tusk', { roof: false, seed: 0.3 + i * 0.1, skip: hidden, smooth: 60 });
    t.solid((b) => {
      const L = inset(Q, -0.28);
      prism(b.ink(WHITE, t.near ? 34 : 33), L, y0 - 0.4, y0 + 0.22);
      if (i === 2) prism(b.ink(WHITE, 33), L, y1 - 0.2, y1 + 0.85);
      if (!t.near) return;
      // light in the joint under every floor
      prism(b.ink(0xc09a66, 28), inset(Q, -0.02), y0 - 0.5, y0 - 0.4);
    });
  }
}
const TRUNK = { v: 12.1, half: 4.7, out: -3.1, r: 1.5 };
export const trunkAt = (y) => [TRUNK.out, TRUNK.v, y];
// a quarter of a circle in place of a corner of the trunk; d: the side it lies on
const corner = (d, g, n) => {
  const { v, half, out, r } = TRUNK,
    [u, w, R] = [out - g, v - d * (half + g), r + g];
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((d < 0 ? i : n - i) / n) * 1.5708;
    return [u + R - Math.sin(a) * R, w + d * (R - Math.cos(a) * R)];
  });
};
function trunk(t) {
  const PAINT = t.near ? 19 : 33; // thirty years of rain have run down it
  const { v, half, out, r } = TRUNK,
    y0 = 14.2,
    y1 = TOP + 1.6,
    n = t.near ? 7 : 2,
    skin = (g) => F.all([[9, v + half + g], ...corner(-1, g, n), ...corner(1, g, n), [9, v - half - g]]), // prettier-ignore
    front = F.all([[out, v + half - r], [out, v - half + r]]), // prettier-ignore
    plain = { up: true, relief: false };
  // windows down the front, the rest plain
  t.wall(front, y0, y1 - 1.8, 'el-trunk', { up: true, seed: 0.5 });
  t.wall(front, y1 - 1.8, y1, 'el-yellow', plain);
  t.wall(F.all([[9, v + half], ...corner(-1, 0, n)]), y0, y1, 'el-yellow', plain); // prettier-ignore
  t.wall(F.all([...corner(1, 0, n), [9, v - half]]), y0, y1, 'el-yellow', plain); // prettier-ignore
  t.solid((b) => {
    if (t.near) {
      const floor = F.all([[8.5, v + half - 0.45], ...corner(-1, -0.45, n), ...corner(1, -0.45, n), [8.5, v - half + 0.45]]); // prettier-ignore
      // a kerb round the flat top, and on it the cooling plant, a hatch and the rail of the window cleaners
      prism(b.ink(YELLOW, PAINT), skin(0), y1 - 0.3, y1 + 0.95, { foot: false, holes: [floor] });
      prism(b.ink(0xb9b3a6, 19), floor, y1 - 0.2, y1 + 0.05, { foot: false });
      const box = (u, w, a, c, h, color, m) => prism(b.ink(color, m), F.rect(u - a / 2, w - c / 2, u + a / 2, w + c / 2), y1, y1 + h); // prettier-ignore
      for (const w of [-2.2, 0.4]) (box(2.6, v + w, 4.6, 2, 2.1, 0xc9ccca, 12), box(2.6, v + w, 4.8, 2.2, 0.35, 0x8c9090, 11));
      box(6.8, v + 2.6, 1.6, 1.6, 0.9, 0xded9cc, 33);
      for (const w of [-half + 0.9, half - 0.9]) box(3.2, v + w, 11, 0.12, 0.3, 0x777b7d, 11);
      box(-1.7, v, 0.12, 2 * half - 1.8, 0.3, 0x777b7d, 11);
    } else prism(b.ink(YELLOW, PAINT), skin(0), y1 - 0.3, y1 + 0.02, { foot: false });
    // folds of the trunk, a ring at every storey
    for (let y = y0 + STEP, i = 0; y < y1 - 1; y += STEP, i++) {
      if (!t.near && i % 2) continue;
      prism(b.ink(0xe6b04a, PAINT), skin(0.34), y - 0.36, y + 0.26);
    }
    // at the foot it sweeps forward over the hall to the gate in the street
    const m = t.near ? 9 : 4,
      at = (i, side) => {
        const q = i / m,
          [gu, gv] = portal(side * 5.6, -0.9),
          e = q * q * (3 - 2 * q),
          [x, y] = F(out + 0.4 + (gu - out - 0.4) * q, v + side * half + (gv - v - side * half) * e),
          h = 17.2 + 13 * Math.pow(1 - q, 2.4);
        return (lift) => new Vector3(x, lift < 0 ? HALL_Y - 0.1 : h + lift, -y);
      };
    for (let i = 0; i < m; i++) {
      const [a, c, d, e] = [at(i, 1), at(i, -1), at(i + 1, -1), at(i + 1, 1)];
      b.at(0, 0).ink(YELLOW, PAINT);
      b.quad(a(0), e(0), d(0), c(0));
      b.quad(a(-1), e(-1), e(0), a(0));
      b.quad(d(-1), c(-1), c(0), d(0));
      if (!t.near || !i) continue;
      b.ink(0xe6b04a, PAINT);
      b.rod(a(0.05).toArray(), c(0.05).toArray(), 0.3, 0.3, 6).rod(a(-1).toArray(), a(0.05).toArray(), 0.26, 0.26, 6).rod(c(-1).toArray(), c(0.05).toArray(), 0.26, 0.26, 6); // prettier-ignore
      // a thread of light along every fold after dark
      b.ink(0xffb850, 28).rod(a(0.4).toArray(), c(0.4).toArray(), 0.09, 0.09, 4);
    }
  });
}
// the tail: twenty storeys of small rooms behind smoked glass in a yellow frame, narrower towards the tip
const TAIL = [[37.5, 40.625, 1.5], [40.625, 46.875, 2.5], [46.875, TOP, 3.6]]; // prettier-ignore
function tail(t) {
  const m = 14.2,
    P = (w, g = 0) => F.all([[170, m - w - g], [173.1 + g, m - w - g], [173.1 + g, m + w + g], [170, m + w + g]]); // prettier-ignore
  for (const [y0, y1, w] of TAIL) {
    t.mass(P(w), y0, y1, 'el-smoke', { up: true, seed: 0.4, roof: false, skip: [3] });
    t.solid((b) => {
      const ink = () => b.ink(YELLOW, t.near ? 19 : 33);
      for (const v of [m - w, m + w]) prism(ink(), F.rect(172.6, v - 0.42, 173.6, v + 0.42), y0 - 0.2, y1);
      prism(ink(), P(w, 0.45), y0 - 0.55, y0);
      if (y1 === TOP) prism(ink(), P(w, 0.45), y1 - 0.3, y1 + 1.6);
      if (t.near) for (let y = y0 + STEP; y < y1 - 1; y += STEP) prism(b.ink(0xdca443, 19), P(w, 0.26), y - 0.3, y + 0.16);
    });
  }
}

// ---- the base: shops, eight decks of cars, a hall towards the road ----
export const HALL = [[-22, 0], [0, 0], [0, 23.8], [-3.5, 23.65], [-11.43, 23.05]]; // prettier-ignore
export const HALL_Y = 14.5;
const REAR = [[67.05, -4], [175.6, -4], [175.6, 32.45], [67.05, 32.45]]; // prettier-ignore
export const PORTAL = { at: [-16.6, 11.8], d: [0.4168, 0.909], n: [-0.909, 0.4168] };
export const portal = (along, out) => [
  PORTAL.at[0] + PORTAL.d[0] * along + PORTAL.n[0] * out,
  PORTAL.at[1] + PORTAL.d[1] * along + PORTAL.n[1] * out,
];
function podium(t) {
  const none = { program: 'none', parapet: 1.1, beacons: false },
    G = 5.2;
  t.mass(F.all(HALL), 0, HALL_Y, 'el-hall', { skip: [1], roof: { ...none, surface: 'el-stone' } });
  const walls = [
    [[[0, 0], [67.05, 0]], 0],
    [[[67.05, -4], [175.6, -4]], 0],
    [[[175.6, -4], [175.6, 32.45]], 0],
    [[[175.6, 32.45], [67.05, 32.45]], 0],
    [[[67.05, 32.45], [67.05, 28.46]], 0],
    [[[67.05, 28.46], [36.1, 26.37]], 0],
    [[[36.1, 26.37], [18.2, 25.13], [0, 23.8]], 0],
    [[[0, 23.8], [0, 0]], HALL_Y],
    [[[67.05, 0], [67.05, -4]], 0],
  ]; // prettier-ignore
  walls.forEach(([P, y], i) => {
    if (!y) side(t, P, 0, G, 'el-shops', { seed: i * 0.13, street: true });
    side(t, P, Math.max(y, G), FOOT, y ? 'el-front' : 'el-park', { seed: i * 0.17, up: true });
  });
  // one deck over all of it; the legs grow out of it
  const deck = [[0, 0], [67.05, 0], [67.05, -4], [175.6, -4], [175.6, 32.45], [67.05, 32.45], [67.05, 28.46], [36.1, 26.37], [18.2, 25.13], [0, 23.8]]; // prettier-ignore
  t.fine((k) => k.roof(F.all(deck), FOOT + 1.1, { program: 'none', parapet: 1.1, surface: 'el-slab', beacons: false }));
  t.far((b) => prism(b.ink(0x9c968a, 0), F.all(deck), FOOT, FOOT + 0.6));
  // the yellow gate: the trunk comes down to the street here
  t.solid((b) => {
    const plate = (a0, a1, o0, o1, y0, y1, c, m) => prism(b.ink(c, m), F.all([portal(a0, o0), portal(a1, o0), portal(a1, o1), portal(a0, o1)]), y0, y1); // prettier-ignore
    plate(-5.6, 5.6, -1, 3, 6.4, 17.2, YELLOW, t.near ? 19 : 33);
    for (const s of [-1, 1]) plate(s * 5 - 0.6, s * 5 + 0.6, -0.5, 3, 0, 6.4, YELLOW, t.near ? 19 : 33);
    if (!t.near) return;
    for (let y = 9.2; y < 17; y += STEP) plate(-5.9, 5.9, -1, 3.3, y - 0.3, y + 0.25, 0xe6b04a, 19);
    // canopy over the drive
    plate(-8.5, 8.5, 0.2, 8.4, 5.5, 5.9, WHITE, 33);
    for (const s of [-1, 1]) for (const o of [4.6, 7.8]) b.ink(0xcfcabd, 33).loft([[0.26, 0], [0.22, 5.5]], 14, ...at(portal(s * 7.6, o))); // prettier-ignore
  });
}
const at = ([u, v]) => {
  const [x, y] = F(u, v);
  return [x, 0, -y];
};
export const ringOf = (u, v, r, n) => circle(...F(u, v), r, n);
