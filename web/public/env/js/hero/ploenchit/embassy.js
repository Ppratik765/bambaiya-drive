// Central Embassy and the hotel tower above it: one ribbon of folded aluminium shingles that runs round the shopping podium, climbs into the
// tower, loops round its top and comes down again to pass under itself. Plan (u, v): u along the north side from its west corner, v to the north.
// The course of the ribbon was read off the slanted photo with the height of every point solved from two edges.
import { frame, spline, evenly } from './plan.js';
import { trough } from './threshold.js';
const { cos, sin, PI, min, max, hypot } = Math;
export const at = frame(1636.9, -6.1, -0.1796);
// centre u, v, half width, height of the top, depth of the skirt on the right and on the left, how much the right edge hangs lower
const PATH = [
  [46, -5.6, 2.3, 40, 31, 1.6, 0], // north side of the podium, going west
  [26, -10.2, 3.7, 40, 31, 1.6, 0],
  [10.6, -17.4, 6.4, 40, 31, 1.6, 0], // round the western nose, which is nearly straight on its long side
  [16.6, -30.4, 7.6, 40, 31, 1.6, 0],
  [28.4, -43.2, 8.8, 40, 31, 1.6, 0],
  [48, -46.6, 9.8, 40, 31, 1.6, 0], // along Ploenchit Road
  [72, -45.2, 9.8, 40, 31, 1.7, 0],
  [89, -39.5, 9.3, 44, 29, 3, 0.8],
  [102.5, -31.6, 9, 55, 15, 9, 1.6], // the climb
  [113.5, -24.6, 8.2, 79, 12, 12, 1.6],
  [124.5, -17.2, 7.8, 100, 12, 12.5, 1],
  [139, -12.3, 7.6, 119, 11, 14, 0.4],
  [154, -11.2, 8.7, 150, 10.5, 15, 0], // heights from here to the eastern end are cut off by the crest line, see height()
  [170, -11.6, 8.6, 176, 10, 15.5, 0], // top of the tower, going east
  [186, -10.6, 9.4, 157, 9, 17, 0], // the pointed corner over Wireless Road
  [184.6, -21, 6, 129, 8, 19, 0], // round the eastern end and down
  [177.6, -30.4, 4.5, 111, 8, 32, 0],
  [165, -35, 3.7, 95, 8, 36, 0], // the southern arm, going west
  [150, -36.3, 3.7, 84.5, 8, 33, 0],
  [141.5, -36, 4, 70, 9, 23, 0],
  [134, -33.6, 5, 52.5, 6, 10, 0],
  [124.5, -27, 4, 41.4, 2.2, 2.4, 0], // under the climb it dives into the roof of the podium
  [110, -19, 3, 33, 1.6, 1.6, 0], // from here to the start it is out of sight
  [84, -11, 2.4, 32, 1.6, 1.6, 0],
  [56, -6, 2.3, 34, 1.6, 1.6, 0],
];
const N = PATH.length,
  key = (i) => i / N;
// The climb ends in a sharp fold; from there the top is a straight incline to the eastern tip, where the sheet folds again and falls.
const fold = (a, b, k = 1.1) => min(a, b) - k * Math.log(1 + Math.exp(-Math.abs(a - b) / k)),
  crest = (u) => 122.5 + 0.449 * (u - 140.6),
  height = (i, u, z) => (i < 1 ? min(z, 40) : i > 9 && i <= 12 ? fold(z, crest(u)) : i > 12 && i < 13.2 ? crest(u) : i >= 13.2 && i < 15.6 ? fold(z, crest(u)) : z),
  // the hem lifts like a curtain at the north-western corner, where the footbridge comes in
  bump = (a, m, b, x) => (x <= a || x >= b ? 0 : 0.5 - 0.5 * cos((PI * (x < m ? x - a : b - x)) / (x < m ? m - a : b - m))),
  lift = (i) => 17.5 * bump(0.55, 1.6, 2.7, i); // prettier-ignore
export function* embassy(k) {
  k.take(11);
  const f = spline(PATH, true);
  // half width, height and frame of the ribbon at t
  const rib = (t) => {
    const p = f(t),
      a = f(t - 0.0015),
      b = f(t + 0.0015),
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const i = (((t % 1) + 1) % 1) * N;
    return { u: p[0], v: p[1], w: p[2], z: height(i, p[0], p[3]), R: max(p[4], 1.5) - lift(i), L: max(p[5], 1.5), bank: p[6], r: [d[1], -d[0]] }; // prettier-ignore
  };
  // ---- styles ----
  k.style({ name: 'ce-skin', mat: 'shingle', wall: 0xd3d5d4, joint: [1.15, 0.52], vary: 0.6, dirt: 0.12, night: 'dark', room: 'none', street: 'none', crown: 0, glow: [0xffe6c8, 0.4] }); // prettier-ignore
  k.style({ name: 'ce-skin-low', from: 'ce-skin', glow: [0xffdfb8, 0.46] });
  k.style({
    name: 'ce-hotel',
    from: 'hotel-glass',
    bay: 2.15,
    floor: 3.62,
    corner: 0,
    crown: 0,
    side: 0.04,
    sill: 0.55,
    head: 0.16,
    recess: 0.12,
    panes: [1, 1],
    mat: 'metal',
    wall: 0x8d9192,
    trim: 0xc3c6c5,
    spandrel: 'glass',
    glass: 0x1a262c,
    shine: 0.32,
    slab: [0.34, 0.42],
    fins: [2, 0.07, 0.22],
    roomBays: 2,
    lit: 1.1,
    warm: 0.95,
    curtain: 0.3,
    street: 'none',
    dirt: 0.08,
  });
  k.style({
    name: 'ce-well',
    from: 'ce-hotel',
    glass: 0x10171b,
    wall: 0x4d565a,
    trim: 0x5f6a6e,
    slab: [0.2, 0.14],
    fins: [1, 0.06, 0.14],
    lit: 0.85,
    shine: 0.36,
  });
  k.style({
    name: 'ce-front',
    from: 'mall-glass',
    bay: 3.1,
    floor: 4.2,
    corner: 0,
    crown: 0,
    ground: 5.3,
    street: 'lobby',
    streetBay: 6.2,
    fins: [1, 0.1, 0.35],
    glass: 0x27343a,
    trim: 0xd8d5cc,
    lit: 1.15,
    warm: 0.8,
    relief: { canopy: 0 },
  });
  k.style({
    name: 'ce-atrium',
    from: 'mall-glass',
    bay: 2.6,
    floor: 5.2,
    corner: 0,
    crown: 0,
    side: 0.04,
    sill: 0.12,
    head: 0.06,
    glass: 0x202c32,
    wall: 0x2a363b,
    trim: 0x6f7b80,
    fins: [1, 0.08, 0.2],
    slab: [0.22, 0.2],
    shine: 0.3,
    street: 'none',
    lit: 0.95,
    warm: 0.72,
  });
  // ---- the ribbon ----
  // its section, from under the right edge over the top to under the left edge: [across, down]
  const section = (q) => {
    const c = q.R > 20 ? 4.2 : 2.6,
      e = min(c, q.w * 0.6),
      R = [],
      Lf = [],
      g = min(e, q.R * 0.9),
      h = min(e, q.L * 0.9);
    for (let i = 0; i <= 5; i++) {
      const a = (i / 5) * PI * 0.5;
      R.push([q.w - e + e * cos(a), -g + g * sin(a)]);
      Lf.push([-(q.w - e) - e * sin(a), -h + h * cos(a)]);
    }
    const in_ = min(2.4, q.w * 0.5);
    return [[q.w - in_, -q.R], [q.w - 0.25, -q.R], [q.w, -q.R + 0.3], [q.w, (-q.R - g) / 2], ...R, [0, 0], ...Lf, [-q.w, (-q.L - h) / 2], [-q.w, -q.L + 0.3], [-q.w + 0.25, -q.L], [-q.w + in_, -q.L]]; // prettier-ignore
  };
  const M = section(rib(0)).length - 1,
    place = (q, x, y) => [...at(q.u + q.r[0] * x, q.v + q.r[1] * x), q.z + y - (q.bank * x) / q.w],
    ribbon = (t, r) => {
      const q = rib(t),
        S = section(q),
        j = min(M - 1, Math.floor(r * M)),
        s = r * M - j;
      return place(q, S[j][0] + (S[j + 1][0] - S[j][0]) * s, S[j][1] + (S[j + 1][1] - S[j][1]) * s);
    };
  // lengths along the path and across the sheet, so that every shingle keeps its size
  const nu = 240,
    cum = [0];
  let last = rib(0);
  for (let i = 1; i <= nu; i++) {
    const q = rib(i / nu);
    cum.push(cum[i - 1] + hypot(q.u - last.u, q.v - last.v, q.z - last.z));
    last = q;
  }
  const across = (t, r) => {
    const q = rib(t),
      S = section(q),
      m = Math.round(r * M),
      mid = M / 2;
    let s = 0;
    const [a, b, e] = m < mid ? [m, mid, -1] : [mid, m, 1];
    for (let j = a; j < b; j++) s += hypot(S[j + 1][0] - S[j][0], S[j + 1][1] - S[j][1]);
    return 60 + s * e;
  };
  {
    const base = k.walls.n;
    k.skin(ribbon, nu, M, 'ce-skin', across, { L: 1, seed: 0.37 });
    for (let j = 0; j <= M; j++) for (let i = 0; i <= nu; i++) k.walls.u[(base + j * (nu + 1) + i) * 3] = cum[i];
  }
  yield;
  // an edge of the ribbon as plan points with the height of its lower rim. side 1: right, -1: left
  const rim = (i0, i1, side, inset, step = 3) =>
    evenly(
      (t) => {
        const q = rib(t),
          x = side * (q.w - inset),
          p = place(q, x, 0);
        return [p[0], p[1], p[2] - (side > 0 ? q.R : q.L)];
      },
      key(i0),
      key(i1),
      step,
    );
  const body = (i0, i1, side, y0, style, o = {}) => {
    let P = rim(i0, i1, side, o.inset ?? 1.7);
    if (side < 0) P.reverse();
    // the tip of the loop reaches out over the corner of the podium: there the glass leans out with it
    const base = (p) => {
      const [x, y] = [p[0] - 1636.9, p[1] + 6.1],
        [c, d] = [cos(at.a), sin(at.a)];
      let [u, v] = [x * c + y * d, y * c - x * d];
      if (u > 177.4 && v > -13.6) {
        const l = max(1, hypot(u - 177.4, v + 13.6) / 10.2);
        [u, v] = [177.4 + (u - 177.4) / l, -13.6 + (v + 13.6) / l];
      }
      return at(min(u, 186), v);
    };
    k.wallTo(
      P.map(base),
      y0,
      P.map((p) => max(p[2] + 0.4, y0 + 0.1)),
      style,
      { H: 108.6, seed: 0.61, up: true, over: P.map((p) => [p[0], p[1]]), ...o },
    );
  };
  const roof = 39.6; // podium roof
  body(7.4, 19.6, 1, roof, 'ce-well');
  body(7.8, 15.2, -1, roof, 'ce-hotel');
  body(15.2, 20.2, -1, roof, 'ce-hotel', { inset: 1.4 });
  yield;
  // deck and long pool between the two arms of the tower, nine floors up
  const well = at.poly([[131, -21], [178, -21.4], [178.4, -26], [172, -32.2], [150, -32.8], [140, -31.6]]); // prettier-ignore
  k.flat(well, 58, 'pl-deck', { a: at.a });
  const pool = at.poly([
    [139, -27.8],
    [170, -28.6],
    [169.8, -31.2],
    [142, -30.6],
  ]);
  k.flat(pool, 58.12, 'pool', { a: at.a });
  k.glow(...at(156, -29), 15, 0x49c8d8, 2.2, 58.3);
  for (let u = 140; u < 172; u += 2.4) {
    const [x, y] = at(u, -25);
    k.part('lounger', x, y, 58, { a: at.a + PI, seed: (u * 0.37) % 1 });
    if (Math.round(u) % 3 === 0) k.part('parasol', ...at(u + 1.1, -24), 58, { color: 0xe9e2d2, s: 0.9 });
  }
  for (const u of [135, 137, 173, 176]) k.palm(...at(u, -26), 58, 5.5);
  // sunk into the top near its eastern end: louvred plant well with a white kerb; further west the slit for the cleaning cradle
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const patch = (i0, i1, x0, x1, y, n) => {
      for (let i = 0; i < n; i++) {
        const q = rib(key(i0 + ((i1 - i0) * i) / n)),
          s = rib(key(i0 + ((i1 - i0) * (i + 1)) / n)),
          P = (g, x) => {
            const p = place(g, x * g.w, y);
            return b.P(p[0], p[2], -p[1]);
          },
          l = (hypot(q.u - s.u, q.v - s.v) * i) / 1,
          m = l + hypot(q.u - s.u, q.v - s.v);
        b.quad(P(q, x0), P(q, x1), P(s, x1), P(s, x0), null, [[l, 0], [l, 6], [m, 6], [m, 0]]); // prettier-ignore
      }
    };
    b.ink(0xe9eae6, k.H.white);
    patch(14.02, 14.62, -0.4, 0.62, 0.14, 8);
    patch(14.72, 15.56, -0.72, 0.62, 0.14, 8);
    b.ink(0x22282b, k.H.grille);
    patch(14.08, 14.56, -0.3, 0.52, 0.2, 6);
    b.ink(0x15181a, k.H.plain);
    patch(11.02, 11.1, -0.9, 0.9, 0.12, 1);
    b.ink(0x2d3336, k.H.grille);
    patch(14.78, 15.5, -0.62, -0.04, 0.2, 6);
    patch(14.82, 15.46, 0.08, 0.54, 0.2, 6);
  });
  const onTop = (i, x) => place(rib(key(i)), x, 0.1);
  k.mast(...onTop(13.6, -0.6), 7);
  k.beacon(...onTop(14.35, -5), { size: 0.9, period: 1.9 }).beacon(...onTop(11, -7), { size: 0.7, period: 1.9 });
  k.beacon(...onTop(17, -3), { size: 0.7, period: 1.9, phase: 0.5 });
  yield;
  podium(k, rib, roof);
  yield;
  // a fine line of light along both edges of the ribbon after dark
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xffd7a2, k.H.neon);
    const n = 260;
    for (const side of [1, -1])
      for (let i = 0; i < n; i++) {
        const q = rib(i / n),
          s = rib((i + 1) / n);
        if ((side < 0 && (q.L < 3 || s.L < 3)) || min(q.z, s.z) < 39) continue;
        const A = (g, dy) => {
            const p = place(g, side * (g.w + 0.05), -(side > 0 ? g.R : g.L) + dy);
            return b.P(p[0], p[2], -p[1]);
          },
          P = [A(q, 0.02), A(s, 0.02), A(s, 0.5), A(q, 0.5)];
        side > 0 ? b.quad(...P) : b.quad(P[1], P[0], P[3], P[2]);
      }
  });
}
// ---- what the ribbon wraps: seven shopping floors, roof garden, the folded glass entrance on Ploenchit Road ----
function podium(k, rib, roof) {
  const H = k.H;
  // street front under the skirt, set back
  const edge = (i0, i1, inset) =>
    evenly(
      (t) => {
        const q = rib(t);
        return at(q.u + q.r[0] * (q.w - inset), q.v + q.r[1] * (q.w - inset));
      },
      key(i0),
      key(i1),
      4,
    );
  // one tall storey of boutiques, each with a front of its own under a common band of glass
  const front = edge(2.6, 7, 2.6),
    BAND = 5.3;
  k.wall(front, BAND, 9.6, 'ce-front', { seed: 0.44, up: true });
  boutiques(k, front, BAND);
  // canopy round the foot
  const lip = evenly((t) => {
    const q = rib(t);
    return [...at(q.u + q.r[0] * (q.w - 1), q.v + q.r[1] * (q.w - 1)), ...at(q.u + q.r[0] * (q.w + 2.6), q.v + q.r[1] * (q.w + 2.6))];
  }, key(2.75), key(7), 3); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    for (let i = 1; i < lip.length; i++) {
      const p = lip[i - 1],
        q = lip[i],
        v = (x, y, h) => b.P(x, h, -y);
      b.ink(0xe6e6e2, H.white).quad(v(p[2], p[3], 8.2), v(q[2], q[3], 8.2), v(q[0], q[1], 8.6), v(p[0], p[1], 8.6));
      b.quad(v(p[0], p[1], 8), v(q[0], q[1], 8), v(q[2], q[3], 7.9), v(p[2], p[3], 7.9));
      b.ink(0xffe0b0, H.neon).quad(v(p[2], p[3], 7.92), v(q[2], q[3], 7.92), v(q[2], q[3], 8.2), v(p[2], p[3], 8.2));
    }
  });
  corner(k, rib);
  eye(k, rib);
  northEast(k, roof);
  // the southern slope: shingles that peel away from the ribbon as it starts to climb and run down to the street
  const foot = spline([
      [72, -55, 9],
      [88, -58, 9],
      [106, -58.9, 9],
      [121, -59, 9],
    ]),
    head = spline([
      [72, -54.6, 34],
      [89, -47.6, 37],
      [103, -40.4, 43],
      [112.6, -36, 47],
    ]),
    mixp = (t, r) => {
      const a = foot(t),
        b = head(t),
        s = r + 0.8 * sin(PI * r) * t * (1 - t),
        z = a[2] + (b[2] - a[2]) * r;
      return [...at(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s), z];
    };
  k.skin(mixp, 14, 8, 'ce-skin-low', (t, r) => r * 34, { L: 47, seed: 0.37 });
  // the same row of shops goes on under the wedge
  const west = [[74, -55.6], [82, -55.9], [90, -56.2], [98, -56.5], [106, -56.8], [113, -56.9], [120, -57], [128, -57.1], [135, -57.2], [139.4, -49]].map((p) => at(...p)); // prettier-ignore
  k.wall(west, BAND, 9.4, 'ce-front', { seed: 0.48, up: true });
  boutiques(k, west, BAND, 5);
  k.flat(
    at.poly([
      [74, -55.6],
      [90, -58.2],
      [135, -59],
      [142, -48.8],
      [139, -47],
      [120, -50],
      [74, -50],
    ]),
    9.4,
    'roof-white',
  );
  // pale granite along the whole front, clipped hedges in long troughs with gaps for the doors
  const near = edge(3.05, 6.95, 2.4),
    far = edge(3.05, 6.95, -6.4);
  k.flat([...near, ...far.reverse()], 0.2, 'paving', { a: at.a, tint: [1.22, 1.2, 1.15] });
  k.flat(at.poly([[71, -55], [106, -57], [136, -57.4], [142, -48.6], [166, -48.2], [178, -51.6], [178.6, -58.6], [144, -60], [139, -66.4], [106, -66], [72, -61.6]]), 0.22, 'paving', { a: at.a, tint: [1.22, 1.2, 1.15] }); // prettier-ignore
  const line = evenly(
    spline([
      [34, -57.4],
      [50, -61.2],
      [72, -61.6],
      [106, -65.2],
      [136, -65.2],
    ]),
    0,
    1,
    7.4,
  );
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]],
      m = (t) => at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
    trough(k, m(0.12), m(0.78), { w: 0.75, h: 0.5, tall: 0.62, tint: 0xd8d5cc });
    k.lamp(...m(0.95), 0.75, { color: 0xffe2b8, size: 0.12, power: 1.5 });
  }
  // two leaning sheets of glass with the notch of the entrance between them
  const top = [[112.8, -36.2], [119.8, -37], [123.6, -36.8]]; // prettier-ignore
  k.wallTo(at.poly([[121, -58.8], [135.6, -58.8]]), 9.4, [46, 44], 'ce-atrium', { over: at.poly(top.slice(0, 2)), H: 37, seed: 0.3 }); // prettier-ignore
  k.wallTo(at.poly([[135.6, -58.8], [141.8, -48.9]]), 9.4, [44, 40.6], 'ce-atrium', { over: at.poly(top.slice(1)), H: 37, seed: 0.41 }); // prettier-ignore
  k.wallTo(at.poly([[141.8, -48.9], [153, -48.7], [165.6, -48.5], [177.8, -52]]), 0, [40.6, 40.6, 40.6, 40.6], 'ce-atrium', { over: at.poly([[123.6, -36.8], [140, -41], [158, -46.1], [177.8, -52]]), H: 41, seed: 0.52 }); // prettier-ignore
  k.solid((b) => {
    // pale frames along the folds, and the white shaft that lies on the slope
    const v = (u, w, z) => {
      const [x, y] = at(u, w);
      return [x, z, -y];
    };
    b.at(0, 0, 0, 0).ink(0xe9eae6, H.white);
    for (const [p, q] of [
      [[141.8, -48.9, 0], [123.6, -36.8, 40.8]],
      [[177.8, -52, 0], [177.8, -52, 41]],
      [[123.6, -36.8, 40.8], [177.8, -52, 41]],
      [[135.6, -58.8, 9.4], [119.4, -36.4, 44.4]],
      [[121, -58.8, 9.4], [112.8, -36.2, 46.6]],
    ]) b.rod(v(...p), v(...q), 0.42, 0.42, 6); // prettier-ignore
  });
  // the white tongue: a broad slab with a folded edge that lies on the slope, light along both sides
  k.style({ name: 'ce-tongue', from: 'blank-metal', wall: 0xf1f2ef, joint: [1.9, 3.1], dirt: 0.1 });
  const T = [[104.6, -57.8, 11], [111.8, -58.6, 11], [118, -41.4, 42], [111.4, -39.8, 42.6]], // prettier-ignore
    bi = (t, r, d) => {
      const m = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x),
        p = m(m(T[0], T[1], t), m(T[3], T[2], t), r);
      return [...at(p[0], p[1] - d * 0.5), p[2] + d * 0.87];
    };
  k.surface((t, r) => bi(t, r, 3), 2, 12, 'ce-tongue', { L: 7.2, y0: 11, H: 34, seed: 0.3 });
  k.surface((t, r) => bi(1, r, 3 - 5 * t), 1, 12, 'ce-tongue', { L: 5, y0: 11, H: 34, seed: 0.3 });
  k.surface((t, r) => bi(0, r, 5 * t - 2), 1, 12, 'ce-tongue', { L: 5, y0: 11, H: 34, seed: 0.3 });
  k.surface((t, r) => bi(t, 0, 5 * r - 2), 2, 1, 'ce-tongue', { L: 7.2, y0: 11, H: 5, seed: 0.3 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xffdcae, H.neon);
    for (const t of [0, 1])
      for (let i = 0; i < 10; i++) {
        const v = (r) => {
          const p = bi(t, r, 3.05);
          return [p[0], p[2], -p[1]];
        };
        b.rod(v(i / 10), v((i + 1) / 10), 0.09, 0.09, 4);
      }
  });
  // ---- podium roof ----
  // the white plateau is one sheet with the ribbon round it
  const plateau = [[11, -10.4], [20, -7], [48.4, -4.8], [46.2, -20], [47, -31.4], [42.6, -34.2], [31.2, -40.2], [32.6, -46.8], [27.4, -45.6], [19.4, -39], [13.4, -28]]; // prettier-ignore
  k.flat(at.poly(plateau), roof + 0.52, 'roof-white', { a: at.a, tint: [1.22, 1.23, 1.24] }); // prettier-ignore
  k.wall(k.U.ccw(at.poly(plateau)), roof - 0.75, roof + 0.52, 'coping', { closed: true, blank: true, up: true, relief: false, tint: [1.3, 1.3, 1.3] }); // prettier-ignore
  k.flat(at.poly([[45, -5], [62, -6], [112, -4], [176, -4], [183, -7], [186.4, -13], [185.4, -27], [177, -50], [122.4, -35.4], [104, -37], [88, -40], [70, -46], [49, -46], [47, -38]]), roof - 0.7, 'roof-screed', { a: at.a }); // prettier-ignore
  // the edge of the eastern block: dark band with two long slots
  k.flat(
    at.poly([
      [124.5, -36.4],
      [177.6, -51.8],
      [179, -45],
      [128, -31],
    ]),
    roof + 0.2,
    'roof-dark',
    { a: at.a },
  );
  k.solid((b) => {
    b.at(...at(150, -41.8), at.a - 0.283, roof + 0.2)
      .ink(0x111416, H.plain)
      .box(-9, 0, -0.6, 17, 0.12, 1.3)
      .box(11, 0, 0.8, 19, 0.12, 1.3);
    b.ink(0xc9cbc8, H.white).box(0, 0, -2.9, 52, 0.5, 0.35);
  });
  // lens-shaped skylight, a dark vault between fine ribs
  const upper = spline([[48.4, -25.4], [53.4, -20.2], [70, -23.8], [87, -28.8]]),
    lower = spline([[48.4, -25.4], [51.4, -30], [60, -33.6], [70, -35.4], [80, -33.4], [87, -28.8]]); // prettier-ignore
  k.solid((b) => {
    const P = ([x, y], h) => b.P(x, h, -y),
      n = 26,
      m = 6,
      G = (i, j) => {
        const s = i / n,
          f = j / m,
          a = upper(s),
          c = lower(s);
        return P(at(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f), roof - 0.1 + 2.4 * sin(PI * f) * sin(PI * s) ** 0.6);
      };
    b.at(0, 0, 0, 0).ink(0x20292e, H.mirror);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.quad(G(i, j), G(i, j + 1), G(i + 1, j + 1), G(i + 1, j));
    b.ink(0xa9b0b0, H.steel);
    for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) b.rod(G(i, j).toArray(), G(i, j + 1).toArray(), 0.09, 0.09, 4);
    b.ink(0xe6e7e2, H.white);
    for (let i = 0; i < n; i++) for (const j of [0, m]) b.rod(G(i, j).toArray(), G(i + 1, j).toArray(), 0.32, 0.32, 6);
    // a second, narrow cut in the roof runs beside it
    b.ink(0xe6e7e2, H.white)
      .at(...at(71.6, -22.1), at.a - 0.317, roof - 0.7)
      .box(0, 0, 0, 40.4, 0.9, 2.2);
    b.ink(0x14181a, H.grille).box(0, 0.9, 0, 39.6, 0.02, 1.5).at(0, 0, 0, 0);
    // tray for the plant, let into the southern arm where the ribbon folds up out of the podium: white kerb, grey floor
    const tray = [[31.5, -40.6], [42.5, -34.6], [51.4, -36.6], [72.2, -38], [75, -52.8], [51.5, -52.6], [42, -50.4], [34, -46.6]]; // prettier-ignore
    b.ink(0x8f9496, H.concrete);
    for (let i = 1; i < tray.length - 1; i++) b.tri(P(at(...tray[0]), roof + 0.75), P(at(...tray[i]), roof + 0.75), P(at(...tray[i + 1]), roof + 0.75)); // prettier-ignore
    b.ink(0xeceded, H.white);
    tray.forEach((p, i) => {
      const q = tray[(i + 1) % tray.length],
        [x, y] = at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      b.at(x, y, at.a + Math.atan2(q[1] - p[1], q[0] - p[0]), roof).box(
        0,
        0,
        0,
        hypot(q[0] - p[0], q[1] - p[1]) + 0.5,
        1.15,
        0.5,
      );
    });
    b.at(0, 0, 0, 0).ink(0x33393c, H.grille);
    const field = [
      [33.6, -43.8],
      [43.4, -48.6],
      [50.4, -44],
      [39.6, -38.4],
    ].map(([u, w]) => P(at(u, w), roof + 0.86));
    b.quad(...field, null, [
      [0, 0],
      [14, 0],
      [14, 8],
      [0, 8],
    ]);
    for (const [u0, v0, u1, v1, w] of [
      [24, -44.4, 37, -53, 0.5],
      [54, -41.6, 65, -42.4, 0.35],
    ]) {
      const l = hypot(u1 - u0, v1 - v0), n = [-(v1 - v0) / l * w, (u1 - u0) / l * w]; // prettier-ignore
      b.ink(0x1a1d1f, H.plain).quad(P(at(u0 - n[0], v0 - n[1]), roof + 0.86), P(at(u1 - n[0], v1 - n[1]), roof + 0.86), P(at(u1 + n[0], v1 + n[1]), roof + 0.86), P(at(u0 + n[0], v0 + n[1]), roof + 0.86)); // prettier-ignore
    }
  });
  for (let i = 0; i < 5; i++) k.coolingTower(...at(48 + i * 4.3, -49.4), roof + 0.75, 2.2, { h: 1.1, color: 0xa9adac });
  // garden behind the skylight and under the climb
  const bed = (P, t, s) =>
    k.garden(at.poly(P), roof - 0.55, { grass: 'pl-lawn', trees: t, shrubs: s, seed: P[0][0] * 0.013, tall: [3.5, 7] });
  bed(
    [
      [50, -12],
      [110, -20],
      [110, -24],
      [88, -25.5],
      [54, -17.4],
    ],
    0.02,
    0.14,
  );
  bed(
    [
      [88, -28.5],
      [100, -26],
      [100, -30],
      [86, -36],
      [78, -36.5],
    ],
    0.012,
    0.16,
  );
  bed(
    [
      [113, -5],
      [180, -6],
      [180, -4.8],
      [113, -4],
    ],
    0,
    0.2,
  );
  bed(
    [
      [128, -36],
      [140, -39.6],
      [160, -44],
      [176, -49.4],
      [184, -32],
      [180, -38],
      [150, -42.6],
      [130, -34],
    ],
    0.012,
    0.2,
  );
  k.flat(
    at.poly([
      [52, -10.6],
      [108, -12.6],
      [108, -15.6],
      [53, -13.4],
    ]),
    roof - 0.5,
    'pl-deck',
    { a: at.a },
  );
  for (let i = 0; i < 34; i++) {
    // trees in two loose rows, hedges between the tables
    const q = (i * 0.618) % 1,
      u = 51 + i * 1.75,
      v = -14.6 - u * 0.05 - (i % 2) * 2.6 - q * 1.6;
    if (i % 3 === 0) k.palm(...at(u, v), roof - 0.5, 4.5 + q * 3);
    else k.tree(...at(u, v), roof - 0.5, 3.6 + q * 3.2);
    k.shrub(...at(u, -9 - q * 1.4), roof - 0.5, 0.8 + q * 0.7);
  }
  for (let i = 0; i < 6; i++) k.glow(...at(56 + i * 10, -14 - i * 0.5), 6, 0xffd79a, 1.6, roof - 0.4);
  for (let i = 0; i < 9; i++) k.part(i % 3 ? 'parasol' : 'lampBox', ...at(56 + i * 5.6, -12.4 - i * 0.2), roof - 0.5, i % 3 ? { color: 0xded6c4 } : { size: [0.3, 0.6, 0.3], color: 0xffc98a }); // prettier-ignore
  // boutiques along the pavement, names in small letters over their doors
  const shops = edge(3.4, 7, 2.55),
    names = ['MAISON LARN', 'ORCHID ATELIER', 'NARA', 'KRAM INDIGO', 'SILA JEWELS', 'TEA ROOM 8', 'PIM & DAUGHTERS', 'LONG LAE', 'KAEW']; // prettier-ignore
  names.forEach((text, i) => {
    const j = Math.round(((i + 0.5) / names.length) * (shops.length - 2)),
      p = shops[j],
      q = shops[j + 1];
    if (q) k.sign({ text, wall: [p, q], h: 4.78, w: min(0.44 * text.length + 0.5, 5), high: 0.5, style: 'letters', color: i % 3 ? 0xfff4e2 : 0xffd9a0, out: 0.32 }); // prettier-ignore
  });
  ['SALA SILK', 'ATELIER NOI', 'BAAN CHAROEN', 'LUMPHAN'].forEach((text, i) => {
    const [p, q] = [at(77 + i * 15, -55.75 - i * 0.4), at(85 + i * 15, -56 - i * 0.4)];
    k.sign({ text, wall: [p, q], h: 4.78, w: 0.44 * text.length + 0.5, high: 0.5, style: 'letters', color: i % 2 ? 0xfff4e2 : 0xffd9a0, out: 0.32 }); // prettier-ignore
  });
  k.sign({ text: 'PARK HYATT BANGKOK', wall: [at(180, -48.4), at(187.4, -30)], h: 11, w: 12, high: 0.9, style: 'letters', color: 0xfff0d8, out: 0.3 }); // prettier-ignore
  for (let i = 0; i < lip.length; i += 4) k.glow(lip[i][2], lip[i][3], 5, 0xffd9a8, 1.3);
  // the building's name, plain letters low on the skirt
  const n0 = at(38.5, -56.6),
    n1 = at(60, -57.2);
  k.sign({ text: 'CENTRAL EMBASSY', wall: [n0, n1], h: 12, w: 17, high: 1.5, style: 'letters', color: 0xfff2dc, out: 0.7 });
}
// loading side: grey ribbed metal with roller doors, a dock with buffers in front of some of them, a lamp over each
function service(k, pt, line, L) {
  const { H } = k;
  k.style({ name: 'ce-service', from: 'blank-metal', wall: 0x7d8587, joint: [0.65, 0], dirt: 0.3 });
  k.wall(line, 0, 9.8, 'ce-service', { seed: 0.83 });
  for (let s = 114, i = 0; s < L - 5; s += 8.4, i++) {
    const [p, q] = [pt(s - 3, -2.2), pt(s + 3, -2.2)],
      a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      small = i % 4 === 3,
      [w, h, z] = small ? [1.9, 2.3, 0] : [5.2, 4.2, i % 2 ? 1.1 : 0];
    k.solid((b) => {
      b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0);
      b.ink(0x2b3032, H.steel).box(0, z, 0.06, w + 0.5, h + 0.3, 0.16);
      b.ink(small ? 0x5d6668 : 0xa5abaa, H.steel);
      if (small) b.box(0, 0.05, 0.18, w, h, 0.06);
      else for (let j = 0; j < 14; j++) b.box(0, z + (j * h) / 14, 0.16 + (j % 2) * 0.035, w, h / 14, 0.08);
      b.ink(0x596163, H.steel).box(0, z + h + 0.35, 0.8, w + 0.9, 0.12, 1.6); // hood
      if (z) {
        b.ink(0x9c9a93, H.stone).box(0, 0, 0.9, w + 1.6, z, 1.7);
        b.ink(0x17191a, H.plain);
        for (const x of [-1.9, -0.7, 0.7, 1.9]) b.box(x, 0.45, 1.8, 0.28, 0.5, 0.14);
        b.ink(0xe2b21c, H.plain).box(0, z - 0.09, 1.76, w + 1.6, 0.09, 0.04);
      }
    });
    const c = pt(s, -1.1);
    k.lamp(c[0], c[1], z + h + 0.2, { color: 0xf4f0dc, size: 0.16, power: 1.7 });
    if (!small) k.glow(...pt(s, 2), 5, 0xf0e4c4, 1.1);
  }
}
// fronts of the shops along the pavement: bronze, white, black or pale stone, some with goods to the ceiling, some nearly empty
function boutiques(k, line, high, first = 0) {
  const kinds = [
    { wall: 0x6b5236, trim: 0xb08f5c, bay: 8, panes: [3, 1], side: 0.5, room: 'lobby', warm: 0.9 },
    { wall: 0xe9e6de, trim: 0xf4f2ec, bay: 4, panes: [1, 1], side: 0.7, sill: 0.35, room: 'shop', warm: 0.6 },
    { wall: 0x25282a, trim: 0xb9975f, bay: 8, panes: [4, 1], side: 0.25, room: 'shop', warm: 0.85 },
    { wall: 0xbfb09a, trim: 0x3a322a, bay: 4, panes: [2, 2], side: 0.35, room: 'lobby', warm: 0.95 },
    { wall: 0x16191b, trim: 0x4a5054, bay: 8, panes: [2, 1], side: 1.5, room: 'lobby', warm: 0.7 },
  ].map((o, i) => k.style({ name: 'ce-shop' + i, from: 'mall-glass', floor: high, ground: 0, corner: 0.3, crown: 0.95, head: 0.1, street: 'none', night: 'all', lit: 1.2, shine: 0.14, ...o })); // prettier-ignore
  for (let i = 0, n = first; i < line.length - 1; n++) {
    const j = min(line.length - 1, i + 2 + (n % 3 === 1 ? 1 : 0));
    k.wall(line.slice(i, j + 1), 0, high, kinds[(n * 2) % 5], { seed: (n * 0.618) % 1 });
    i = j;
  }
}
// the north-western corner: under the lifted hem a skirt of glass between white ribs spreads to the pavement
function corner(k, rib) {
  k.style({ name: 'ce-corner', from: 'ce-atrium', bay: 2.4, floor: 4.6, fins: [1, 0.1, 0.25], trim: 0xdfe2e0, glass: 0x18242a, lit: 1.1, warm: 0.78, shine: 0.24 }); // prettier-ignore
  const n = 14,
    foot = [],
    head = [],
    tops = [];
  for (let i = 0; i <= n; i++) {
    const g = 0.5 + (2.3 * i) / n,
      q = rib(key(g)),
      out = 4.6 * bump(0.45, 1.5, 2.85, g),
      e = (x) => at(q.u + q.r[0] * (q.w + x), q.v + q.r[1] * (q.w + x));
    foot.push(e(out - 1.4));
    head.push(e(-1.2));
    tops.push(q.z - q.R + 0.5);
  }
  k.wallTo(foot, 0, tops, 'ce-corner', { over: head, H: 27.6, seed: 0.77, up: true });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xeeefeb, k.H.white);
    for (let i = 1; i < n; i += 2) {
      const [p, q] = [foot[i], head[i]];
      b.rod([p[0], 0, -p[1]], [q[0], tops[i], -q[1]], 0.34, 0.26, 7);
    }
  });
  for (let i = 2; i < n; i += 3) k.glow(...foot[i], 6, 0xffdcae, 1.5);
}
// one long eye in the skirt over Ploenchit Road: glass between two lids of folded metal
function eye(k, rib) {
  const i0 = 3.35,
    i1 = 6.75,
    n = 64,
    mid = (t) => 19.5 + 5 * t + 1.3 * sin(t * 7),
    half = (t) => 0.05 + 2.5 * sin(PI * t) ** 0.8 * (0.62 + 0.38 * sin(t * 9 + 0.4)),
    side = (t, x) => {
      const q = rib(key(i0 + (i1 - i0) * t));
      return at(q.u + q.r[0] * (q.w + x), q.v + q.r[1] * (q.w + x));
    };
  k.surface((t, r) => [...side(t, 0.14), mid(t) + half(t) * (2 * r - 1)], n, 2, 'ce-atrium', {
    L: 66,
    y0: 14,
    H: 20,
    seed: 0.71,
    up: true,
  });
  k.solid((b) => {
    const P = (t, x, z) => {
      const p = side(t, x);
      return b.P(p[0], z, -p[1]);
    };
    b.at(0, 0, 0, 0);
    for (let i = 0; i < n; i++) {
      const [s, t] = [i / n, (i + 1) / n],
        [a, c] = [mid(s) + half(s), mid(t) + half(t)],
        [d, e] = [mid(s) - half(s), mid(t) - half(t)],
        o = (x) => 0.2 + 0.75 * sin(PI * x) ** 0.5;
      b.ink(0xe2e4e1, k.H.metal);
      b.quad(P(s, o(s), a), P(t, o(t), c), P(t, 0.02, c + 1.6), P(s, 0.02, a + 1.6));
      b.quad(P(s, 0.1, a), P(t, 0.1, c), P(t, o(t), c), P(s, o(s), a));
      b.quad(P(s, 0.02, d - 0.9), P(t, 0.02, e - 0.9), P(t, o(t) * 0.7, e), P(s, o(s) * 0.7, d));
      b.quad(P(s, o(s) * 0.7, d), P(t, o(t) * 0.7, e), P(t, 0.1, e), P(s, 0.1, d));
      b.ink(0xffd9a6, k.H.neon).quad(P(s, 0.17, a - 0.02), P(t, 0.17, c - 0.02), P(t, 0.17, c - 0.16), P(s, 0.17, a - 0.16));
    }
  });
}
// The sides towards the park and Wireless Road: a second sheet of shingles, parted by one long slit that opens like an eye twice
function northEast(k, roof) {
  const arc = (cu, cv, r, a0, a1, n) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [cu + r * cos(a), cv + r * sin(a)];
      }),
    // plan, walking so that the outside is on the right
    line = [[178.4, -50.4], [180.6, -45.4], [183.6, -38.4], [186.4, -31.8], ...arc(177.4, -13.6, 11.2, -0.46, PI / 2, 10), [160, -2.4], [140, -2.4], [120, -2.4], [100, -2.5], [86, -2.9], [74, -3.3], [62, -3.4], [52, -3.5], [45.6, -3.5]], // prettier-ignore
    cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const L = cum[cum.length - 1],
    pos = (s) => {
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const w = (s - cum[i - 1]) / (cum[i] - cum[i - 1]),
        a = line[i - 1],
        b = line[i];
      return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
    },
    // point at distance s, x metres in front of the line
    pt = (s, x) => {
      const a = pos(max(0, s - 1.2)),
        b = pos(min(L, s + 1.2)),
        c = pos(max(0, min(L, s))),
        l = hypot(b[0] - a[0], b[1] - a[1]);
      return at(c[0] + ((b[1] - a[1]) / l) * x, c[1] - ((b[0] - a[0]) / l) * x);
    },
    eye = (s, a, m, b, h) => h * bump(a, m, b, s) ** 0.85,
    // middle and half width of the slit
    mid = (s) => 24 + 5.5 * sin(s * 0.032 + 0.4),
    half = (s) => 0.32 + eye(s, 6, 44, 88, 4.4) + eye(s, 74, 128, 172, 5.4),
    hem = (s) => 8.6 + 1.1 * sin(s * 0.05 + 1),
    top = roof + 1.2,
    upper = (s) => {
      const lo = mid(s) + half(s),
        R = [];
      R.push([-1.1, lo], [-0.12, lo], [0, lo + 0.18], [0, (lo + top) / 2], [0, top - 1.5]);
      for (let i = 1; i <= 4; i++) R.push([-1.5 + 1.5 * cos((i * PI) / 8), top - 1.5 + 1.5 * sin((i * PI) / 8)]);
      R.push([-2.6, top], [-2.6, top - 1.9]);
      return R;
    },
    lower = (s) => {
      const hi = mid(s) - half(s),
        lo = min(hem(s), hi - 0.5);
      return [[-1.3, lo], [-0.12, lo], [0, lo + 0.18], [0, (lo + hi) / 2], [0, hi - 0.18], [-0.12, hi], [-1.1, hi]]; // prettier-ignore
    },
    n = 84;
  for (const [sec, seed] of [
    [upper, 0.37],
    [lower, 0.61],
  ]) {
    const M = sec(0).length - 1,
      len = (S, m) => {
        let l = 0;
        for (let i = 0; i < m; i++) l += hypot(S[i + 1][0] - S[i][0], S[i + 1][1] - S[i][1]);
        return l;
      };
    k.skin(
      (t, r) => {
        const s = t * L,
          S = sec(s),
          j = min(M - 1, Math.floor(r * M)),
          w = r * M - j;
        return [...pt(s, S[j][0] + (S[j + 1][0] - S[j][0]) * w), S[j][1] + (S[j + 1][1] - S[j][1]) * w];
      },
      n,
      M,
      'ce-skin',
      (t, r) => sec(t * L)[2][1] + len(sec(t * L), Math.round(r * M)),
      { L, seed },
    );
  }
  // glass behind the slit, and the shop storey under the hem; the service side has louvres
  const back = (x, a = 0, b = L, step = 5) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i, A) => pt(a + ((b - a) * i) / (Math.round((b - a) / step)), x)); // prettier-ignore
  k.wall(back(-0.95), 8, roof, 'ce-atrium', { seed: 0.52, up: true, relief: false });
  k.wall(back(-2.2, 0, 108), 0, 9.8, 'ce-front', { seed: 0.2 });
  service(k, pt, back(-2.2, 108, L), L);
  // a line of light in the lips of the slit
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xffd9a6, k.H.neon);
    const m = 110;
    for (let i = 0; i < m; i++) {
      const [s, q] = [(i * L) / m, ((i + 1) * L) / m],
        P = (v, d) => {
          const p = pt(v, -0.2);
          return b.P(p[0], mid(v) - half(v) + d, -p[1]);
        };
      b.quad(P(s, 0.02), P(q, 0.02), P(q, 0.14), P(s, 0.14));
    }
  });
  for (let s = 6; s < L; s += 12) k.glow(...pt(s, 2.5), 5.5, 0xffdcae, 1.2);
}
