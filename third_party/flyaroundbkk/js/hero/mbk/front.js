// The front of MBK Center towards Phaya Thai Road: 235 m of brushed aluminium broken by three glass halls with escalators behind them,
// a giant screen under the name, a blade of white metal where the footbridge comes in, printed boards, canopy and doors.
// Local frame as in center.js: v across towards the road (the wall stands at 86.4), u along it to the north.
import { frame, dist, lerp, angle } from './plan.js';
const { sin, cos, PI } = Math;
const F = frame(-129.2, 18.39, -0.1414),
  { P } = F,
  V = 86.4,
  E = (u0, u1, v = V) => [P(v, u0), P(v, u1)],
  DOORS = [98, 2, -88];
export const HALLS = [
  // [from, to, foot, top]
  [-96, -80, 9.8, 37.6],
  [13, 29, 7.4, 38.6],
  [90, 106, 9.8, 26.2],
];
export function frontStyles(k) {
  // long aluminium trays in brick bond, a shadow gap and a thin line of light at every floor
  k.style({
    name: 'mbk-east', from: 'mall-panels', bay: 7.2, floor: 5.2, corner: 0, ground: 5.6, crown: 1.1, wall: 0xc6cbcd, trim: 0x8d9498, joint: [3.6, 1.3], shift: 0.5,
    gap: 0.024, vary: 0.05, rough: 0.56, gloss: 0.07, dirt: 0.16, pattern: 'strips', p: 1, slab: [0.2, 0.22], street: 'shop', streetBay: 7.2, warm: 0.45, lit: 1.1,
    led: [0xffe9cf, 'slabs', 2, 0.3], relief: { canopy: 0 },
  }); // prettier-ignore
  k.style({
    name: 'mbk-fold',
    from: 'blank-metal',
    wall: 0xd4d8d9,
    joint: [0, 2.6],
    gap: 0.03,
    vary: 0.05,
    dirt: 0.14,
    rough: 0.32,
  });
  // what stands behind the glass halls: a shop on every floor
  k.style({
    name: 'mbk-shops', from: 'mall-glass', bay: 5.2, floor: 5.2, corner: 0.2, ground: 0, crown: 0.4, side: 0.3, sill: 0.15, head: 1.1, recess: 0.3, wall: 0xe4ddd0,
    trim: 0x9a8f80, mat: 'plaster', spandrel: 'wall', glass: 0x3a4448, panes: [3, 1], roomBays: 1, lit: 1.7, warm: 0.6, street: 'none', fins: [0, 0, 0],
    slab: [0, 0], shine: 0.06,
  }); // prettier-ignore
  k.style({
    name: 'mbk-attic', from: 'mall-glass', bay: 2.4, floor: 5.2, corner: 0, ground: 0, crown: 0.3, glass: 0x2b3d45, wall: 0x39474d, trim: 0xd8dcdc, fins: [1, 0.12, 0.5],
    slab: [0.35, 0.4], lit: 1.2, warm: 0.7, street: 'none', roomBays: 3,
  }); // prettier-ignore
  k.style({ name: 'mbk-ribs', from: 'crown-screen', bay: 1.2, floor: 5.2, wall: 0xb9bfc1, trim: 0xe3e6e4, glass: 0x8b9295, louvres: [0, 0, 0], fins: [1, 0.22, 0.45], spandrel: 'wall' }); // prettier-ignore
}
export function front(k) {
  folds(k);
  HALLS.forEach((h, i) => hall(k, ...h, i));
  middle(k);
  boards(k);
  attic(k);
  street(k);
}
// pleats of white metal at the hotel end, taller than a man can see from the pavement; light stands in every other valley
function folds(k) {
  for (const [u0, u1, y0, y1] of [
    [-121.6, -97.2, 7.2, 38.4],
    [-78.8, -63.6, 7.2, 38.4],
  ]) {
    const n = Math.round((u1 - u0) / 3.05),
      w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const a = P(V + 0.1, u0 + i * w),
        m = P(V + 1.5, u0 + (i + 0.72) * w),
        b = P(V + 0.1, u0 + (i + 1) * w);
      k.wall([a, m], y0, y1, 'mbk-fold', { up: true, relief: false, seed: 0.31 });
      k.wall([m, b], y0, y1, 'mbk-fold', { up: true, relief: false, seed: 0.31, tint: [0.93, 0.95, 0.97] });
    }
    k.solid((b) => {
      const c = (u0 + u1) / 2,
        l = u1 - u0 + 0.6;
      F.pen(b, V, c, 0, PI / 2).ink(0xe3e6e5, k.H.steel);
      b.box(0, y0 - 0.35, 0.85, l, 0.4, 1.9).box(0, y1, 0.85, l, 0.35, 1.9);
      b.ink(0xffe2bd, k.H.neon);
      for (let i = 1; i < n; i++) b.box(-(u1 - u0) / 2 + i * w - 0.12, y0 + 0.4, 0.34, 0.07, y1 - y0 - 0.8, 0.07);
    });
  }
}
// a glass hall hung on the front: floors, two runs of escalators, people of light behind clear panes, all in a deep white frame
function hall(k, u0, u1, y0, y1, no) {
  const c = (u0 + u1) / 2,
    L = u1 - u0,
    D = 4.4,
    n = Math.max(2, Math.round((y1 - y0) / 5.2)),
    fh = (y1 - y0) / n;
  k.wall(E(u0, u1, V + 0.12), y0, y1, 'mbk-shops', { up: true, seed: 0.13 + no * 0.29, relief: false });
  k.solid((b) => {
    F.pen(b, V, c, 0, PI / 2);
    // frame: two flanks, head and sill, thin bright line round the mouth
    b.ink(0xf1f2ee, k.H.clean);
    for (const s of [-1, 1]) b.box(s * (L / 2 + 0.35), y0 - 0.7, D / 2 + 0.2, 0.7, y1 - y0 + 1.6, D + 0.4);
    b.box(0, y1, D / 2 + 0.2, L, 0.9, D + 0.4).box(0, y0 - 0.7, D / 2 + 0.2, L, 0.7, D + 0.4);
    b.ink(0xffeacb, k.H.neon);
    for (const s of [-1, 1]) b.box(s * (L / 2 + 0.35), y0 - 0.6, D + 0.42, 0.09, y1 - y0 + 1.4, 0.06);
    b.box(0, y1 + 0.42, D + 0.42, L + 0.7, 0.09, 0.06);
    // floors with a lit edge, stopped short of the glass; their ceilings glow
    for (let i = 0; i < n; i++) {
      const y = y0 + i * fh;
      if (i) b.ink(0xe9e5da, k.H.clean).box(0, y - 0.45, 0.75, L, 0.5, 1.4).ink(0xfff0d6, k.H.lamp).box(0, y - 0.47, 0.8, L - 1, 0.04, 0.9); // prettier-ignore
      b.ink(0xfff0d6, k.H.lamp).box(0, y + fh - 0.56, 1.1, L - 1.4, 0.05, 0.5);
      // balustrade
      if (i) b.ink(0xbcd0d2, k.H.pane).box(0, y + 0.05, 1.45, L, 1.05, 0.05).ink(0x8d9395, k.H.steel).box(0, y + 1.08, 1.45, L, 0.07, 0.09); // prettier-ignore
    }
    // escalators cross from floor to floor, one up and one down side by side
    for (let i = 0; i < n - 1; i++) {
      const y = y0 + i * fh,
        s = i % 2 ? -1 : 1,
        l = 8.6;
      for (const z of [2.15, 3.35]) {
        const p = (x, h, q) => b.P(s * x, y + h, z + q),
          run = (q0, q1, h0, h1, mat, col) => {
            // a sloping slab between two depths
            const A = [p(-l / 2, h0, q0), p(l / 2, fh + h0, q0), p(l / 2, fh + h1, q0), p(-l / 2, h1, q0)],
              B = [p(-l / 2, h0, q1), p(l / 2, fh + h0, q1), p(l / 2, fh + h1, q1), p(-l / 2, h1, q1)];
            b.ink(col, mat);
            for (const q of [[A[0], A[1], A[2], A[3]], [B[1], B[0], B[3], B[2]], [A[0], B[0], B[1], A[1]], [A[3], A[2], B[2], B[3]]]) b.quad(...q); // prettier-ignore
          };
        run(-0.5, 0.5, -0.95, -0.1, k.H.clean, 0xd5d8d6);
        run(-0.42, 0.42, -0.1, 0, k.H.plain, 0x23272a);
        run(-0.5, -0.46, 0, 0.85, k.H.pane, 0xc9dadb);
        run(0.46, 0.5, 0, 0.85, k.H.pane, 0xc9dadb);
        run(-0.52, -0.44, 0.85, 0.95, k.H.plain, 0x17191b);
        run(0.44, 0.52, 0.85, 0.95, k.H.plain, 0x17191b);
        run(0.5, 0.53, -0.62, -0.5, k.H.lamp, 0xfff3dc);
      }
    }
    // clear front: large panes on slim white mullions
    b.ink(0x9db4ba, k.H.pane);
    const m = Math.round(L / 2.7);
    for (let i = 0; i < m; i++) b.box(-L / 2 + ((i + 0.5) * L) / m, y0, D, L / m - 0.1, y1 - y0, 0.05);
    b.ink(0xe8ebea, k.H.clean);
    for (let i = 1; i < m; i++) b.box(-L / 2 + (i * L) / m, y0, D + 0.05, 0.1, y1 - y0, 0.28);
    for (let i = 1; i < n; i++) b.box(0, y0 + i * fh - 0.2, D + 0.05, L, 0.16, 0.2);
    // shoppers on the galleries
    const r = k.U.rnd(3 + no);
    for (let i = 1; i < n; i++)
      for (let j = 0; j < 5; j++) {
        if (r() < 0.3) continue;
        const x = r.in(-L / 2 + 1, L / 2 - 1),
          y = y0 + i * fh + 0.05,
          t = r.in(0.92, 1.05);
        b.ink(r.pick([0x23262b, 0x7a2f2a, 0x2d4a6b, 0xd8d4c8, 0x8a7a55, 0x40584a]), k.H.cloth).loft([[0.13 * t, 0], [0.2, 0.75], [0.23, 1.3], [0.1, 1.45]], 6, x, y, 1.05); // prettier-ignore
        b.ink(0x6b4a38, k.H.plain).loft(
          [
            [0.02, 1.44],
            [0.11, 1.56],
            [0.1, 1.68],
            [0.01, 1.74],
          ],
          6,
          x,
          y,
          1.05,
        );
      }
  });
  // the glow of the hall on the pavement and a few real lamps inside
  for (let i = 0; i < n; i++)
    for (const t of [0.2, 0.5, 0.8])
      k.lamp(...P(V + 1, u0 + L * t), y0 + (i + 1) * fh - 0.8, { color: 0xffe3b8, size: 0.22, power: 1.1 });
  k.glow(...P(V + 6, c), 11, 0xffdcae, 1.5, 0.27);
}
// under the solar hall: the giant screen bows out of the wall in a frame of its own, the white blade beside the footbridge
function middle(k) {
  const c = -40,
    w = 34,
    n = 14,
    bow = (t, o = 0) => P(V + 0.9 + sin(t * PI) * 2.1 + o, c - w / 2 + t * w),
    pts = (o, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => bow(a + ((b - a) * i) / n, o));
  k.screen({ path: pts(0), h: 11.4, high: 15.2, power: 1.1, seed: 0.234, frame: false });
  k.solid((b) => {
    const Q = pts(-0.02);
    for (let i = 0; i < n; i++) {
      const p = Q[i],
        q = Q[i + 1],
        a = angle(p, q),
        l = dist(p, q) + 0.08;
      b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0);
      b.ink(0x16181a, k.H.steel).box(0, 11.2, -0.7, l, 15.6, 1.2);
      b.ink(0xeceeeb, k.H.clean).box(0, 26.8, -0.6, l, 0.9, 2.2).box(0, 10.3, -0.6, l, 0.9, 2.2);
      b.ink(0xcfe4ff, k.H.neon).box(0, 27.2, 0.52, l, 0.1, 0.05).box(0, 10.7, 0.52, l, 0.1, 0.05);
    }
    for (const s of [-1, 1]) F.pen(b, V, c + s * (w / 2 + 0.4), 10.3, PI / 2).ink(0xeceeeb, k.H.clean).box(0, 0, 0.8, 0.9, 17.4, 1.9); // prettier-ignore
  });
  // the blade: a lift tower of white metal, the name read from both sides of the road
  const u = -15.4;
  k.style({ name: 'mbk-blade', from: 'blank-metal', wall: 0xeef0ee, joint: [0, 1.6], gap: 0.03, vary: 0.04, dirt: 0.12 });
  k.tower(F.box(86, u - 2.3, 92, u + 2.3), 6.8, 30.6, 'mbk-blade', { up: true, blank: true, relief: false, roof: { program: 'none', beacons: false, parapet: 0.4, surface: 'roof-white' } }); // prettier-ignore
  k.solid((b) => {
    F.pen(b, 92, u, 6.8, PI / 2)
      .ink(0x8fb0b6, k.H.pane)
      .box(0, 1, 0.1, 2.6, 21.4, 0.1)
      .ink(0xffe9c8, k.H.neon);
    for (const s of [-1, 1]) b.box(s * 1.75, 0.6, 0.06, 0.1, 22.4, 0.06);
    b.ink(0xffe6c2, k.H.lamp).box(0, 1.2, 0.05, 2.3, 20.8, 0.02).ink(0x4a5257, k.H.steel);
    for (let i = 1; i < 9; i++) b.box(0, 1 + i * 2.4, 0.16, 2.6, 0.12, 0.1);
  });
  for (const [s, wall] of [
    [-1, [P(86.6, u - 2.3), P(92, u - 2.3)]],
    [1, [P(92, u + 2.3), P(86.6, u + 2.3)]],
  ])
    k.sign({ text: 'MBK', wall, t: s < 0 ? 0.5 : 0.5, h: 9.6, w: 3.4, high: 18.6, style: 'letters', upright: true, color: 0xe4275f, out: 0.12, bright: 1.5 }); // prettier-ignore
  // where the covered bridge arrives: a glass porch in the wall at walkway height
  k.solid((b) => {
    F.pen(b, V, -27.6, 6.4, PI / 2);
    b.ink(0xeceeeb, k.H.clean).box(-3.9, 0, 0.7, 0.6, 4.2, 1.6).box(3.9, 0, 0.7, 0.6, 4.2, 1.6).box(0, 3.7, 0.7, 8.4, 0.5, 1.6);
    b.ink(0xffecd0, k.H.lamp).box(0, 3.62, 0.7, 7, 0.06, 1.2).box(0, 0.3, 0.02, 7.1, 3.3, 0.04);
    b.ink(0x8d9698, k.H.steel);
    for (const x of [-2.4, -0.8, 0.8, 2.4]) b.box(x, 0.2, 0.16, 0.12, 3.5, 0.16);
  });
}
// printed boards on steel frames, a tall screen at the junction end
function boards(k) {
  const board = (u, w, h, high, seed) => {
    k.board({ path: E(u - w / 2, u + w / 2, V + 0.75), h, high, seed, bright: 1 });
    k.solid((b) => {
      F.pen(b, V, u, h, PI / 2).ink(0x5b6165, k.H.steel);
      for (let x = -w / 2 + 0.8; x < w / 2; x += 3) b.box(x, 0.2, 0.2, 0.12, high - 0.4, 0.5);
    });
  };
  board(36.4, 8.4, 9.2, 18.6, 0.112);
  board(47.4, 8.4, 9.2, 18.6, 0.527);
  board(58.4, 8.4, 9.2, 18.6, 0.302);
  board(-3.4, 14.4, 12.6, 12, 0.873);
  board(67.2, 5.4, 9.2, 13, 0.648);
  k.screen({ path: E(75, 86, V + 0.9), h: 8.2, high: 17.4, power: 0.95, seed: 0.717 });
}
// the food floor behind a long ribbon of glass, and the steel ledge with floodlights below the name
function attic(k) {
  k.wall(E(32, 70.2, V + 0.5), 30.4, 38.4, 'mbk-attic', { up: true, seed: 0.42, relief: false });
  k.solid((b) => {
    F.pen(b, V, 51.1, 0, PI / 2)
      .ink(0xe6e9e7, k.H.clean)
      .box(0, 29.6, 0.6, 38.8, 0.8, 1.7)
      .box(0, 38.4, 0.6, 38.8, 0.7, 1.7);
    for (const s of [-1, 1]) b.box(s * 19.2, 29.6, 0.6, 0.6, 9.4, 1.7);
    // lattice in front of the hall, as the photo shows it: a rail of trusses with lamps that look up at the letters
    F.pen(b, 85.6, -25, 27.1, PI / 2)
      .ink(0xd3d7d6, k.H.ladder)
      .box(0, 0, 0, 70, 1.8, 0.05)
      .box(0, 0, -0.9, 70, 1.8, 0.05);
    b.ink(0xc3c8c7, k.H.steel).box(0, 1.8, -0.45, 70, 0.14, 1.1);
    for (let x = -34; x <= 34; x += 4) b.box(x, 0, -0.45, 0.14, 1.9, 1.1).box(x, 1.95, 0.1, 0.9, 0.35, 0.5);
  });
  k.wall(E(-62.6, 10.2, 82.72), 27.2, 47, 'mbk-ribs', { up: true, blank: false, relief: false, seed: 0.6 });
  // its open ends, back to the hall behind it
  k.wall([P(79.5, -62.6), P(82.72, -62.6)], 27.2, 47.6, 'mbk-white', { up: true, blank: true });
  k.wall([P(82.72, 10.2), P(79.5, 10.2)], 27.2, 47.6, 'mbk-white', { up: true, blank: true });
  k.letters({ text: 'MBK CENTER', wall: E(-60, 8), t: 0.5, h: 36.6, w: 50, high: 7, color: 0xffffff, out: -1.4, bright: 1.7 });
}
// canopy, doors and shop boards at the pavement
function street(k) {
  const N = [P(50, 148.4), P(4.6, 148.4)];
  k.solid((b) => {
    for (const [p, q, e] of [
      [...E(-122, 111.4), 3.4],
      [N[0], N[1], 2.6],
    ]) {
      const l = dist(p, q);
      b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, angle(p, q), 5.3);
      b.ink(0xe3e6e5, k.H.clean)
        .box(0, 0, e / 2, l, 0.5, e)
        .ink(0xffe9cf, k.H.neon)
        .box(0, 0.16, e + 0.02, l, 0.1, 0.06);
      b.ink(0xfff0d8, k.H.lamp);
      for (let x = -l / 2 + 3.6; x < l / 2 - 2; x += 7.2) b.box(x, -0.05, e * 0.55, 4.4, 0.06, 0.4);
      b.ink(0x9aa1a3, k.H.steel);
      for (let x = -l / 2 + 1.8; x < l / 2; x += 7.2) b.rod([x, 0.5, e - 0.3], [x, 2, 0.05], 0.05, 0.05, 5);
    }
  });
  for (let u = -118; u < 110; u += 14.4) k.glow(...P(89.4, u), 8, 0xffe4bc, 1, 0.27);
  // three doors: a taller lit portal that breaks through the canopy, with the name on its brow
  for (const u of DOORS) {
    k.solid((b) => {
      F.pen(b, V, u, 0, PI / 2);
      b.ink(0xf1f2ee, k.H.clean).box(-6.6, 0, 2.3, 0.8, 7.4, 4.8).box(6.6, 0, 2.3, 0.8, 7.4, 4.8).box(0, 7.2, 2.3, 14, 1.9, 4.8);
      b.ink(0xfff2dc, k.H.lamp).box(0, 7.12, 2.3, 11.6, 0.07, 3.8).ink(0xffe2bd, k.H.neon).box(0, 7.16, 4.72, 12.4, 0.1, 0.06);
      b.box(-6.18, 0.3, 4.72, 0.08, 6.8, 0.06).box(6.18, 0.3, 4.72, 0.08, 6.8, 0.06);
      b.ink(0x9fb8bd, k.H.pane).box(0, 0, 0.7, 12.4, 7, 0.08).ink(0xb9bfc1, k.H.steel).box(0, 3, 0.75, 12.4, 0.18, 0.2);
      for (const x of [-4.1, -1.4, 1.4, 4.1]) b.box(x, 0, 0.75, 0.12, 7, 0.16);
      b.ink(0xc8c2b4, k.H.stone).box(0, 0, 3.4, 15, 0.3, 6);
    });
    k.sign({ text: 'MBK CENTER', wall: E(u - 7, u + 7, V + 4.72), h: 7.5, w: 8.6, high: 1.3, style: 'letters', color: 0xe4275f, out: 0.06, bright: 1.3 }); // prettier-ignore
    k.glow(...P(92, u), 9, 0xffe0b4, 1.7, 0.28);
  }
  // the north wall faces the trains: two printed boards under the name
  k.board({ wall: N, t: 0.28, w: 17.4, h: 7.9, high: 9.6, seed: 0.446, bright: 0.9 });
  k.board({ wall: N, t: 0.7, w: 14.6, h: 7.9, high: 13.6, seed: 0.958, bright: 0.9 });
  k.sign({
    text: 'MBK CENTER',
    th: 'เอ็มบีเค เซ็นเตอร์',
    wall: N,
    t: 0.28,
    h: 19.4,
    w: 18,
    high: 5,
    style: 'letters',
    color: 0xffffff,
    out: 0.3,
  });
  k.sign({
    text: 'MBK CENTER',
    wall: [P(8.4, 34), P(8.4, -60)],
    t: 0.3,
    h: 38.4,
    w: 27,
    high: 4,
    style: 'letters',
    color: 0x2f5fa8,
    out: 0.1,
    depth: 0.3,
  });
  const T = [['PHONE CITY', 'มือถือ ชั้น 4', 0x1a5fb0], ['LUCKY LUGGAGE', 'กระเป๋าเดินทาง', 0xb3261e], ['NOODLE LANE', 'ก๋วยเตี๋ยว 5 ภาค', 0x8f1420], ['TUK TUK TEES', 'เสื้อยืด', 0xf2b01e], ['PEARL TEA BAR', 'ชานมไข่มุก', 0xf4b8c8], ['GAME ARCADE', 'เกมเซ็นเตอร์', 0x4a1f8c], ['SILK & CO', 'ผ้าไหม', 0x3a1030], ['MONEY EXCHANGE', 'แลกเงิน', 0x0b6b3a]]; // prettier-ignore
  T.forEach(([text, th, bg], i) => {
    const u = [-112, -70, -54, -33, -8, 35, 52, 68][i]; // clear of the halls and the doors
    k.sign({ text, th, wall: E(u - 4, u + 4), h: 5.95, w: 7, high: 1.7, style: 'lightbox', bg, color: i % 5 === 3 || i === 4 ? 0x4a1420 : 0xffffff, out: 3.2 }); // prettier-ignore
  });
  // boards that stand out over the pavement at right angles, small ones between the large
  const S = [['THAI MASSAGE', 'นวดเท้า', 0x2f7d5a], ['GOLD & PAWN', 'ห้างทอง', 0xa81f2a], ['CAMERA 9', 'กล้อง เลนส์', 0x23303c], ['SPICE 88', 'ส้มตำ ไก่ย่าง', 0xe07a1f], ['OPTIC', 'แว่นตา', 0x1e8f9c], ['PHARMACY', 'ร้านขายยา', 0x1c7a4c]]; // prettier-ignore
  S.forEach(([text, th, bg], i) => {
    const u = [-104, -76, -46, -20, 42, 78][i];
    k.sign({ text, th, wall: E(u - 1, u + 1), h: 3.4, w: 1.9, high: 1.1, side: true, style: 'lightbox', bg, color: 0xffffff });
  });
}
