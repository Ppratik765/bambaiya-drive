// The National Stadium grounds west of MBK: gymnasium, swimming pools, courts, offices with red roofs, and the garden between them.
import { frame, plain, pitched, rounded, dist, angle, tree } from './plan.js';
const { cos, sin, PI } = Math;
export function* stadium(k) {
  gym(k);
  yield;
  pools(k);
  yield;
  courts(k);
  yield;
  sheds(k);
  tower168(k);
}
// a hall under a pitched roof of coloured sheet. o: { h eaves, rise, hip, color, mat, style, over, a: frame angle, vents }
export function hall(k, id, o) {
  const b = typeof id === 'number' ? k.take(id) : { foot: id },
    f = k.U.box(b.foot);
  k.tower(b.foot, 0, o.h, o.style || 'block-ribbon', { tint: o.tint, seed: o.seed ?? 0.3, styles: o.styles, roof: false });
  k.flat(b.foot, o.h - 0.05, 'roof-screed');
  k.solid((q) => {
    q.at(f.x, f.y, f.a, o.h).ink(o.color, o.mat ?? k.H.sheet);
    pitched(q, f.L, f.W, o.rise, { over: o.over ?? 0.9, hip: o.hip ?? 0, gable: [o.gable ?? 0xd8d2c4, k.H.plain] });
    // ridge cap, barge boards, gutters
    q.ink(o.trim ?? 0xb9bdba, k.H.steel).box(0, o.rise - 0.05, 0, f.L * (1 - (o.hip ?? 0) * 0.8 * (f.W / f.L)), 0.16, 0.7);
    for (const s of [-1, 1]) q.box(0, -(o.over ?? 0.9) * (o.rise / (f.W / 2)) - 0.12, s * (f.W / 2 + (o.over ?? 0.9)), f.L + 1.6, 0.2, 0.18); // prettier-ignore
  });
  const c = cos(f.a),
    s = sin(f.a);
  for (let i = 0; i < (o.vents ?? 0); i++) {
    const p = ((i + 0.5) / o.vents - 0.5) * f.L * 0.9;
    k.part('turbine', f.x + p * c, f.y + p * s, o.h + o.rise, { s: 1.5 });
  }
  return f;
}
// ---- Nimibutr Gymnasium: a rounded box under a shallow pale shell, with a gutter step all round ----
function gym(k) {
  k.take(21);
  const F = frame(-193.2, 120.6, -0.145),
    { P } = F,
    ring = (d, n = 7) => rounded(F, -41.5 + d, -35 + d, 41.5 - d, 35 - d, 13.5 - d * 0.4, n);
  k.style({
    name: 'gy-wall', from: 'block-sun', bay: 4.2, floor: 4.4, corner: 0, ground: 4.6, crown: 2.6, wall: 0xdcd6c6, trim: 0xe6e1d4, glass: 0x2c3a40, side: 0.3,
    sill: 1.4, head: 0.5, fins: [1, 0.45, 1.1], slab: [0.35, 1.2], night: 'office', room: 'lobby', lit: 0.5, warm: 0.45, street: 'lobby', streetBay: 4.2, dirt: 0.7,
    relief: { ac: 0.06, cage: 0, awning: 0, plants: 0, drain: 0.4 },
  }); // prettier-ignore
  k.style({ name: 'gy-band', from: 'coping', wall: 0xe5e1d6, dirt: 0.6 });
  k.style({ name: 'gy-shell', from: 'roof-sheet', wall: 0xd9d4c4, dirt: 0.3 });
  k.tower(ring(0.6), 0, 14.4, 'gy-wall', { smooth: 40, roof: false, seed: 0.21 });
  // eaves: a pale hoop, a gutter one step in, and a second hoop that carries the shell
  k.tower(ring(-0.7), 14.2, 16.2, 'gy-band', { smooth: 40, blank: true, up: true, roof: false });
  k.ring(ring(-0.7), ring(0.3), 16.2, 'coping');
  k.wall([...ring(0.3)].reverse(), 14.8, 16.2, 'gy-band', { closed: true, up: true, blank: true, relief: false });
  k.ring(ring(0.3), ring(3.4), 14.9, 'roof-dark');
  k.tower(ring(3.4), 14.8, 17.2, 'gy-band', { smooth: 40, blank: true, up: true, roof: false });
  k.ring(ring(3.4), ring(4.2), 17.2, 'coping');
  // the shell: concentric rings of sheet, almost flat towards the ridge
  const IN = [4.2, 9, 15, 22, 29, 34.4],
    R = IN.map((d, i) => [ring(d), 17.1 + [0, 1.5, 3.1, 4.5, 5.5, 5.9][i]]),
    H = (d) => {
      const i = Math.max(
        1,
        IN.findIndex((q) => q >= d),
      );
      return R[i - 1][1] + ((d - IN[i - 1]) / (IN[i] - IN[i - 1])) * (R[i][1] - R[i - 1][1]);
    };
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xd8d3c4, k.H.metal);
    const v = (p, h) => b.P(p[0], h, -p[1]);
    for (let i = 1; i < R.length; i++) {
      const [A, h] = R[i - 1],
        [B, g] = R[i];
      for (let j = 0; j < A.length; j++) {
        const m = (j + 1) % A.length;
        b.quad(v(A[j], h), v(A[m], h), v(B[m], g), v(B[j], g), null, [[j, h], [j + 1, h], [j + 1, g], [j, g]]); // prettier-ignore
      }
    }
    const [A, h] = R[R.length - 1],
      c = P(0, 0);
    for (let j = 0; j < A.length; j++) b.tri(v(c, h), v(A[j], h), v(A[(j + 1) % A.length], h));
    // ridge vent and the standing seams that show as fine lines
    F.pen(b, 1.4, 0, h - 0.1)
      .ink(0x8d8b80, k.H.steel)
      .box(0, 0, 0, 48, 0.55, 0.9);
    b.ink(0xbab5a6, k.H.steel);
    for (let x = -36; x <= 36; x += 6)
      for (const s of [-1, 1]) {
        const e = 41.5 - Math.abs(x),
          q = [];
        for (const u of [30.4, 24, 16, 8, 1]) q.push([x, s * u, H(Math.min(e, 35 - u))]);
        if (e > 9) for (let i = 1; i < q.length; i++) b.rod(yz(F, ...q[i - 1]), yz(F, ...q[i]), 0.09, 0.09, 3);
      }
  });
  for (let i = 0; i < 10; i++) k.part('chiller', ...P(-36 + i * 8, i % 2 ? -32.6 : 32.6), 14.9, { a: F.a, size: [4, 1.6, 1.7] });
  // porch on the west side, steps and ticket windows to the north
  k.tower(F.box(-47.4, -12, -40, 12), 0, 7.4, 'gy-wall', { roof: { ...plain, parapet: 0.8, surface: 'roof-screed' } });
  k.tower(F.box(-22, 34, 22, 40.4), 0, 5.4, 'gy-wall', { roof: { ...plain, parapet: 0.7, surface: 'roof-screed' } });
  k.solid((b) => {
    b.ink(0xc9c3b4, k.H.stone);
    for (let i = 0; i < 4; i++) F.pen(b, 0, 41.6 + i * 0.45, 0).box(0, 0, 0, 30, 0.6 - i * 0.15, 0.9);
  });
  k.sign({ text: 'NIMIBUTR GYMNASIUM', th: 'อาคารกีฬานิมิบุตร', wall: [P(22, 40.4), P(-22, 40.4)], h: 4.7, w: 20, high: 2.8, style: 'letters', color: 0x2c4a86, out: 0.1, depth: 0.3 }); // prettier-ignore
  for (const v of [-16, 0, 16]) k.glow(...P(v, 45), 7, 0xfff0d0, 0.9, 0.26);
}
const yz = (F, v, u, h) => {
  const [x, y] = F.P(v, u);
  return [x, h, -y];
};
// ---- the swimming stadium: two covered stands, a fifty-metre pool, a diving pool with its tower ----
function pools(k) {
  k.take(20);
  const f = frame(-206.3, 39.4, -0.168),
    { P, box } = f;
  k.style({
    name: 'po-wall',
    from: 'block-screen',
    bay: 3.8,
    floor: 3.4,
    wall: 0xd9d2c2,
    trim: 0xc9c1af,
    ground: 3.8,
    street: 'mixed',
    lit: 0.5,
    crown: 0.5,
  });
  const E = [[-181.4, 65.4], [-197.2, -22.6], [-168, -27], [-156.6, 60.6]], // prettier-ignore
    W = [[-240, 74.4], [-257, -13], [-237.6, -14.6], [-224, 72.4]]; // prettier-ignore
  k.flat([[-240, 74], [-256, -14], [-168, -26], [-157, 61]], 0.2, 'paving', { tint: [0.96, 0.95, 0.92] }); // prettier-ignore
  stand(k, E, 8.2, 1, 0xefece2, 0x9fb0b4);
  stand(k, W, 11.4, -1, 0xefeee8, 0xefeee8);
  const water = (Q, tiles) => {
    k.ring(k.U.inset(Q, -0.55), Q, 0.42, 'coping');
    k.tower(k.U.inset(Q, -0.55), 0, 0.42, 'coping', { blank: true, relief: false, roof: false });
    k.flat(Q, 0.34, 'pool', { a: f.a + PI / 2, tint: tiles });
  };
  const big = box(-13.4, -23.6, 12.8, 26.8);
  water(big, [0.62, 0.86, 1.2]);
  water([[-223, 8.4], [-226, -9.8], [-204.6, -13.4], [-201.6, 5.6]], [0.42, 0.62, 0.95]); // prettier-ignore
  k.style({ name: 'po-deck', from: 'paving', wall: 0x5d86a4, dirt: 0.5 });
  k.flat(box(13.6, -23, 19, 27), 0.25, 'po-deck', { a: f.a });
  k.solid((b) => {
    for (let i = 0; i < 9; i++) {
      f.pen(b, -10.4 + i * 2.62, 1.6, 0.35, PI / 2)
        .ink(0x11406c, k.H.plain)
        .box(0, 0, 0, 46, 0.02, 0.24);
      b.ink(i % 2 ? 0xd94a30 : 0xf0efe6, k.H.plain).box(0, 0.03, 1.31, 50, 0.06, 0.09);
      b.ink(0xe8e8e2, k.H.white).box(-25.8, 0.05, 0, 0.7, 0.55, 0.6).box(25.8, 0.05, 0, 0.7, 0.55, 0.6);
    }
    // the diving tower: platforms at 3, 5, 7.5 and 10 m on a concrete frame
    b.at(-215, -17.2, 0.06, 0).ink(0xd9d5ca, k.H.concrete);
    for (const x of [-3, 3]) for (const z of [-1.4, 1.4]) b.box(x, 0, z, 0.5, 10.6, 0.5);
    for (const [x, y, w] of [[-3.4, 3, 2], [3.4, 5, 2.2], [-3, 7.5, 2.4], [0, 10, 3]]) b.box(x, y, -2.4, w, 0.3, 7).ink(0x3f7fa8, k.H.steel).box(x, y + 1, -2.4, w, 0.06, 7).ink(0xd9d5ca, k.H.concrete); // prettier-ignore
    b.ink(0x8b9294, k.H.ladder).box(0, 0, 2.4, 1.6, 10, 0.1);
  });
  // flood lights over the water, umbrellas and benches along the edge
  for (const [x, y] of [
    [-229, 68],
    [-187, 62],
    [-240, -8],
    [-198, -14],
  ]) {
    // prettier-ignore
    k.pole(x, y, 0, 17, 0.16);
    k.part('lampBox', x, y, 16.6, { size: [2.6, 0.7, 0.4], color: 0xf4f8ff });
    k.lamp(x, y, 16.8, { color: 0xe8f2ff, size: 0.6, power: 3 });
  }
  k.glow(...P(0, 0), 27, 0x4fc4e8, 1.1, 0.5);
  k.glow(-214, -3, 13, 0x3aa8dc, 1, 0.5);
  for (let i = 0; i < 12; i++)
    k.part(i % 3 ? 'lounger' : 'parasol', ...P(16.6, -20 + i * 3.8), 0.26, { a: f.a, color: 0x4f86b4 });
  k.sign({ text: 'SWIMMING POOL', th: 'สระว่ายน้ำ วิสูตรารมย์', wall: [[-168, -27], [-156.6, 60.6]], t: 0.5, h: 5.2, w: 13, high: 1.7, style: 'letters', color: 0x1d5f96, out: 0.3 }); // prettier-ignore
}
// one stand: a long building towards the lane, seats stepping down to the water, a sheet roof over both. side: which way the water lies
function stand(k, Q, h, side, roof, seat) {
  // corners run north-inner.. so that Q[0]-Q[1] is the west side, Q[2]-Q[3] the east side
  const [a, b, c, d] = Q,
    mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
    back = side > 0 ? [mix(a, d, 0.55), mix(b, c, 0.55), c, d] : [a, b, mix(b, c, 0.45), mix(a, d, 0.45)];
  k.tower(back, 0, h - 0.9, 'po-wall', { roof: false, seed: 0.5 });
  k.flat(back, h - 0.92, 'roof-dark'); // the loft under the sheets, seen from the seats
  const inner = side > 0 ? [b, a] : [c, d],
    rear = side > 0 ? [mix(b, c, 0.55), mix(a, d, 0.55)] : [mix(b, c, 0.45), mix(a, d, 0.45)],
    n = 7;
  k.solid((q) => {
    for (let i = 0; i < n; i++) {
      const p = mix(inner[0], rear[0], (i + 0.5) / n),
        r = mix(inner[1], rear[1], (i + 0.5) / n),
        w = dist(mix(inner[0], rear[0], 0), rear[0]) / n;
      q.at((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, angle(p, r), 0);
      q.ink(0xb7b2a6, k.H.concrete).box(0, 0, 0, dist(p, r) - 1.4, 1 + i * 0.62, w);
      q.ink(i % 2 ? 0x2f6ea6 : seat, k.H.plain).box(0, 1 + i * 0.62, 0, dist(p, r) - 3, 0.34, w * 0.4);
    }
    // sloping sheet roof on posts
    const o = h + 1.1,
      C = [a, b, c, d].map((p, i) => [p, (side > 0 ? i < 2 : i > 1) ? o : h - 0.4]);
    q.at(0, 0, 0, 0).ink(roof, k.H.plain);
    const v = ([p, y], e = 0) => q.P(p[0], y + e, -p[1]),
      l = dist(a, b),
      w = dist(a, d),
      U = [[0, 0], [l, 0], [l, w], [0, w]]; // prettier-ignore
    q.quad(v(C[0]), v(C[1]), v(C[2]), v(C[3]), null, U);
    // seams across the sheets, and a few panes and patches of other sheet
    const top = (t, u) => {
      const m = (j) => C[0][0][j] + (C[1][0][j] - C[0][0][j]) * t,
        n = (j) => C[3][0][j] + (C[2][0][j] - C[3][0][j]) * t,
        y = C[0][1] + (C[3][1] - C[0][1]) * u;
      return [[m(0) + (n(0) - m(0)) * u, m(1) + (n(1) - m(1)) * u], y];
    };
    q.ink(0xbdb8aa, k.H.steel);
    for (let i = 1; i < 14; i++) q.quad(v(top(i / 14, 0.01), 0.04), v(top(i / 14 + 0.002, 0.01), 0.04), v(top(i / 14 + 0.002, 0.99), 0.04), v(top(i / 14, 0.99), 0.04)); // prettier-ignore
    for (const [t, u, a, e, c] of side > 0
      ? [
          [0.52, 0.42, 0.05, 0.2, 0x8a8372],
          [0.2, 0.66, 0.08, 0.16, 0xcfc4ac],
        ]
      : [
          [0.3, 0.5, 0.11, 0.3, 0xb5b2a8],
          [0.52, 0.3, 0.09, 0.3, 0xa9a69b],
        ])
      // prettier-ignore
      q.ink(c, k.H.plain).quad(v(top(t, u), 0.05), v(top(t + a, u), 0.05), v(top(t + a, u + e), 0.05), v(top(t, u + e), 0.05));
    q.ink(0x8b8d88, k.H.steel).quad(v(C[3], -0.35), v(C[2], -0.35), v(C[1], -0.35), v(C[0], -0.35));
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ])
      // prettier-ignore
      q.ink(0xd4d2c8, k.H.white).quad(v(C[i], -0.35), v(C[j], -0.35), v(C[j], 0.1), v(C[i], 0.1));
    q.ink(0x9aa09f, k.H.steel);
    for (let i = 0; i <= 11; i++) {
      const p = mix(inner[0], inner[1], 0.02 + (i / 11) * 0.96),
        r = mix(rear[0], rear[1], 0.02 + (i / 11) * 0.96);
      q.at(p[0], p[1], angle(p, r), 0).box(0.4, 0, 0, 0.3, o - 0.4, 0.3);
      q.box(dist(p, r) / 2, o - 1.3, 0, dist(p, r), 0.35, 0.2);
    }
  });
  for (let i = 0; i < 6; i++)
    k.lamp(...mix(inner[0], inner[1], (i + 0.5) / 6), h - 0.2, { color: 0xe8f0ff, size: 0.35, power: 1.7 });
}
// ---- two ball courts between the gymnasium and the station, and the car park round them ----
function courts(k) {
  k.style({ name: 'court-green', from: 'helipad', wall: 0x55705a, dirt: 0.55 });
  k.style({ name: 'court-edge', from: 'paving', wall: 0xaaa699, dirt: 0.6 });
  for (const [x, y] of [
    [-204.4, 187.4],
    [-156.6, 178.6],
  ]) {
    // prettier-ignore
    const f = frame(x, y, -0.17);
    k.flat(f.box(-21.6, -12.6, 21.6, 12.6), 0.2, 'court-edge', { a: f.a });
    k.flat(f.box(-18.4, -9.6, 18.4, 9.6), 0.26, 'court-green', { a: f.a });
    k.solid((b) => {
      f.pen(b, 0, 0, 0.27).ink(0xefece0, k.H.plain);
      const line = (x0, z0, l, w) => b.box(x0, 0, z0, l, 0.03, w);
      for (const s of [-1, 1]) {
        line(0, 9.5 * s, 36.8, 0.14);
        line(18.3 * s, 0, 0.14, 19);
        for (let i = 0; i < 10; i++) {
          const a = (i / 9 - 0.5) * PI;
          b.push().move(s * (18.3 - cos(a) * 6), 0, sin(a) * 6).turn(s * a).box(0, 0, 0, 0.14, 0.03, 2.15).pop(); // prettier-ignore
        }
        // goals
        b.ink(0xe9e9e4, k.H.steel).box(s * 18.5, 0, -1.6, 0.1, 2.1, 0.1).box(s * 18.5, 0, 1.6, 0.1, 2.1, 0.1).box(s * 18.5, 2.05, 0, 0.1, 0.1, 3.3); // prettier-ignore
        b.ink(0xdfe3e3, k.H.wire).quad(b.P(s * 19.4, 0, -1.6), b.P(s * 19.4, 0, 1.6), b.P(s * 18.5, 2.1, 1.6), b.P(s * 18.5, 2.1, -1.6), null, [[0, 0], [3.2, 0], [3.2, 2.2], [0, 2.2]]); // prettier-ignore
        b.ink(0xefece0, k.H.plain);
      }
      line(0, 0, 0.14, 19);
      for (let i = 0; i < 14; i++) b.push().turn((i / 14) * 2 * PI).box(3, 0, 0, 0.14, 0.03, 1.4).pop(); // prettier-ignore
    });
    k.fence([f.P(-21.6, -12.6), f.P(21.6, -12.6), f.P(21.6, 12.6), f.P(-21.6, 12.6), f.P(-21.6, -12.6)], 0.1, {
      H: 3.4,
      color: 0x3f6a58,
    });
    for (const [v, u] of [
      [-21, -12],
      [21, -12],
      [21, 12],
      [-21, 12],
    ]) {
      // prettier-ignore
      k.pole(...f.P(v, u), 0, 9.6, 0.1);
      k.part('lampBox', ...f.P(v, u), 9.4, { size: [1.2, 0.4, 0.4], a: f.a, color: 0xf4f8ff });
      k.lamp(...f.P(v * 0.97, u * 0.95), 9.4, { color: 0xeef6ff, size: 0.45, power: 2.6 });
    }
    k.glow(x, y, 19, 0xf0f6ff, 1.5, 0.32);
  }
  // shade roofs beside the courts
  for (const [x, y, l] of [
    [-196, 203.4, 24],
    [-163, 197.4, 12],
  ])
    // prettier-ignore
    k.solid((b) => {
      b.at(x, y, -0.17, 0).ink(0xe8e8e2, k.H.sheet);
      pitched(b.push().move(0, 3.2, 0), l, 4.6, 0.8, { over: 0.4 });
      b.pop().ink(0x7e8587, k.H.steel);
      for (let q = -l / 2 + 0.6; q < l / 2; q += 4) for (const s of [-2, 2]) b.box(q, 0, s, 0.12, 3.2, 0.12);
    });
  // trees round the grounds as in the photo
  const r = k.U.rnd(8.8);
  for (const [x, y, s] of [[-236, 206, 9], [-241, 198, 8], [-246, 189, 10], [-240, 182, 7], [-137, 66, 9], [-133, 56, 8], [-131, 44, 9], [-134, 28, 9.5], [-138, 16, 8], [-139, 74, 9], [-141, 62, 9.5], [-140, 50, 9], [-143, 38, 9], [-144, 26, 10], [-146, 14, 9], [-150, 24, 8], [-149, 44, 8], [-147, 56, 8.6], [-146, 70, 8], [-133, 80, 8], [-141, 84, 7], [-148, -18, 8], [-142, -26, 8], [-248, 60, 9], [-251, 48, 10], [-254, 38, 8], [-149, -8, 7], [-150, 4, 7.6], [-246, 150, 7], [-251, 162, 8], [-227, 171, 6], [-206, 168, 5.6], [-180, 163, 6]]) tree(k, x, y, s * r.in(0.85, 1.1)); // prettier-ignore
}
// ---- red-roofed offices round the garden in the south-west ----
function sheds(k) {
  k.style({
    name: 'cp-wall',
    from: 'block-sun',
    wall: 0xddd3c0,
    trim: 0xd2c8b4,
    bay: 3.6,
    floor: 3.3,
    ground: 3.6,
    lit: 0.5,
    street: 'mixed',
    night: 'office',
    dirt: 0.75,
  });
  k.style({ name: 'cp-ribbon', from: 'block-ribbon', wall: 0xe2dccd, ground: 3.6, lit: 0.55, floor: 3.4 });
  hall(k, 220, { h: 10.6, rise: 3, color: 0x9c5a50, style: 'cp-wall', hip: 0.15, vents: 9 });
  hall(k, 173, { h: 10.4, rise: 2.4, color: 0x8d8a84, style: 'cp-ribbon', vents: 6 });
  hall(k, 178, { h: 11.4, rise: 2.6, color: 0xa8796b, style: 'cp-wall', hip: 0.6 });
  hall(k, 463, { h: 10.8, rise: 2.6, color: 0xa87a6a, style: 'cp-ribbon', hip: 0.2 });
  hall(k, 257, { h: 9, rise: 3.2, color: 0x4c413c, style: 'cp-ribbon', vents: 7 });
  // red wing at the west end of the grey hall
  k.solid((b) => {
    b.at(-272, -118.6, -0.15, 12.2).ink(0xa8786a, k.H.sheet);
    pitched(b, 21, 12, 1.6, { over: 0.6, gable: [0xd8d2c4, k.H.plain] });
  });
  // Stadium House: two long walk-ups with galleries towards the grounds, a stair and an open yard between them
  k.take(251);
  k.style({
    name: 'st-house', from: 'block-balcony', wall: 0xe0dacb, trim: 0xb9b2a2, bay: 3.5, floor: 3.4, ground: 3.9, street: 'mixed', rail: 'bars', warm: 0.6, lit: 0.9,
  }); // prettier-ignore
  const H = frame(-172.6, -102, -0.14);
  for (const [u0, u1, seed] of [[0, 33, 0.35], [40.6, 65, 0.62]]) k.tower(H.box(0, u0, 12.9, u1), 0, 18.4, 'st-house', { seed, roof: { program: 'small', parapet: 0.9, surface: 'roof-dark', seed } }); // prettier-ignore
  k.tower(H.box(-0.9, 33, 3.4, 40.6), 0, 20, 'blank-plaster', { blank: true, roof: { program: 'none', beacons: false, parapet: 0.5, surface: 'roof-white' } }); // prettier-ignore
  k.tower(H.box(3.4, 33, 10.8, 40.6), 0, 4.2, 'st-house', { blank: true, roof: { program: 'none', beacons: false, parapet: 0.6, surface: 'roof-screed' } }); // prettier-ignore
  k.sign({
    text: 'STADIUM HOUSE',
    wall: [
      [-172.6, -102],
      [-159.8, -103.8],
    ],
    h: 14.6,
    w: 9,
    high: 1.4,
    style: 'letters',
    color: 0x37507a,
    out: 0.4,
  });
  // long sheds and the caretakers' row beside the pools
  hall(k, 473, { h: 4, rise: 1.6, color: 0x9aa3a4, style: 'house', vents: 3 });
  k.take(682);
  hall(k, [[-136.7, 95.4], [-129.3, 93.8], [-126.9, 104.4], [-134.3, 106]], { h: 3.4, rise: 1.1, color: 0x5d5a55, style: 'house', hip: 0.3 }); // prettier-ignore
  // three white fan drums by the lane behind the shopping centre
  for (const [x, y] of [[-130.6, 108.9], [-128.9, 115.6], [-127.8, 123.1]]) // prettier-ignore
    k.solid((q) => q.at(x, y, 0, 0).ink(0xeeeee8, k.H.white).loft([[2.7, 0], [2.9, 0.6], [2.9, 3.9], [2.5, 4.5], [1.7, 5.1], [1.5, 5.2], [1.5, 4.4]], 22).ink(0x202527, k.H.plain).loft([[1.5, 4.6], [0.01, 4.6]], 14).ink(0x9aa09f, k.H.ladder).box(0, 0, 2.95, 0.6, 4.6, 0.06)); // prettier-ignore
  // the garden: lawn with big rain trees over it
  k.flat([[-262, -62], [-268, -94], [-200, -104], [-201, -64]], 0.2, 'lawn'); // prettier-ignore
  const r = k.U.rnd(5.1);
  for (const [x, y, s] of [[-256, -70, 12], [-246, -78, 13], [-254, -88, 12], [-240, -90, 11], [-236, -70, 10], [-224, -84, 9], [-214, -78, 12], [-206, -90, 12], [-216, -94, 11], [-204, -72, 9], [-262, -80, 11], [-229, -96, 10], [-236, -126, 9], [-226, -128, 8], [-246, -127, 9], [-216, -132, 8], [-188, -136, 11], [-180, -142, 12], [-172, -138, 11], [-192, -144, 9], [-168, -146, 10], [-280, -40, 11], [-274, -26, 12], [-277, -52, 10]]) tree(k, x, y, s * r.in(0.9, 1.1)); // prettier-ignore
  for (let i = 0; i < 26; i++) k.shrub(-258 + r() * 54, -66 - r() * 32, 0.1, r.in(0.8, 1.8));
  for (let i = 0; i < 6; i++) k.palm(-200 + i * 0.6, -106 - i * 3.6, 0, r.in(6, 9));
}
// ---- the white twelve-storey office south of the pools: ribbons of glass to the west, close fins to the south, solar roof, no name on it ----
function tower168(k) {
  const b = k.take(168),
    T = 49;
  k.style({
    name: 'pk-fins', from: 'office-stone', bay: 1.7, floor: 3.8, corner: 0.8, crown: 3.4, ground: 5.4, wall: 0xeae5da, trim: 0xf3efe6, mat: 'plaster', joint: [0, 0],
    side: 0.45, sill: 0.35, head: 0.2, recess: 0.6, glass: 0x2a3236, fins: [1, 0.4, 0.95], slab: [0, 0], lit: 0.9, warm: 0.5, street: 'lobby', dirt: 0.35,
    spandrel: 'glass', roomBays: 3, relief: { canopy: 3 },
  }); // prettier-ignore
  k.style({ name: 'pk-ribbon', from: 'pk-fins', bay: 3.4, side: 0.04, sill: 1.5, head: 1.0, recess: 0.35, fins: [0, 0, 0], spandrel: 'wall', roomBays: 1, joint: [3.4, 1.9], gap: 0.02 }); // prettier-ignore
  k.style({ name: 'pk-hole', from: 'pk-ribbon', bay: 4, side: 1, sill: 1, head: 0.7, recess: 0.5 });
  k.style({ name: 'pk-plain', from: 'blank-plaster', vary: 0.06, wall: 0xece7dd, joint: [1.9, 3.8], gap: 0.02, dirt: 0.45 });
  // edges run from the north-west corner anticlockwise: stair, main west wall, its corner, the return with one window a floor, then the south
  const west = {
    1: 'pk-plain',
    2: 'pk-plain',
    3: 'pk-ribbon',
    4: 'pk-ribbon',
    5: 'pk-hole',
    0: 'pk-ribbon',
    12: 'pk-ribbon',
    14: 'pk-ribbon',
  };
  k.tower(b.foot, 0, T, 'pk-fins', {
    styles: west,
    seed: 0.3,
    roof: { ...plain, parapet: 1.2, surface: 'roof-membrane', beacons: true },
  });
  const F = frame(-252.1, -54.2, -0.172),
    { P, box } = F,
    d = T - 1.2;
  k.tower(box(8, 25, 28, 29.4), 0, T + 3, 'pk-plain', { blank: true, roof: { ...plain, parapet: 0.6, surface: 'roof-white' } });
  k.tower(box(40, 2, 46, 17.4), 0, T + 1.4, 'pk-plain', { blank: true, roof: { ...plain, parapet: 1, surface: 'roof-white' } });
  k.tower(box(13, -5, 27, 7), d, T + 3.4, 'pk-plain', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.6, surface: 'roof-white' },
  });
  for (const Q of [box(3.4, 14.6, 37.4, 23.4), box(3, 1.4, 7.6, 11.4), box(28.4, -1.6, 38.6, 9)]) {
    // prettier-ignore
    k.flat(Q, d + 0.3, 'roof-dark');
    k.solar(Q, d + 0.35, { a: F.a, pitch: 2.05 });
  }
  for (let i = 0; i < 4; i++) k.part('vrf', ...P(16 + i * 1.6, 9.6), d, { a: F.a });
  k.pipes([P(9.4, 12.8), P(38, 12.8)], d, { w: 0.8 }).mast(...P(20, 1), T + 3, 8);
  for (const [x, y] of [[-256, -30], [-259, -38], [-203, -30], [-201, -38], [-199, -48], [-236, -66], [-222, -68]]) tree(k, x, y, 7.4); // prettier-ignore
}
