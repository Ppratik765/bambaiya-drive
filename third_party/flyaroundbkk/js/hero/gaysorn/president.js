// President Tower: rooms in a boat-shaped slab with white balconies wrapped round its western corners, a tilted ellipse on top like a cap,
// and a plain podium with louvred parking floors.
import { frame, ellipse, lerp, dir, line, rim, whips } from './shape.js';
const { cos, sin, PI } = Math;
export default function (k) {
  k.take(82);
  const H = k.H,
    Y = 92,
    B = [[1184.6, 166.2], [1183.3, 160.7], [1182.6, 153.2], [1184.6, 147.7], [1196.3, 142.2], [1210.3, 142.2], [1222.3, 146.7], [1224.3, 150.7], [1223.8, 155.2], [1205.8, 163.7], [1200.8, 166.7]]; // prettier-ignore
  k.style({
    name: 'pt-balcony',
    from: 'condo-balcony',
    bay: 3.9,
    floor: 3.65,
    corner: 0.2,
    crown: 1.2,
    wall: 0xe9e8e2,
    trim: 0xf0f0ec,
    balcony: 1.3,
    rail: 'solid',
    railH: 1,
    glass: 0x3a474c,
    street: 'none',
    dirt: 0.5,
    lit: 0.95,
    warm: 0.66,
  });
  k.style({ name: 'pt-dark', from: 'office-dark', bay: 2.2, floor: 3.65, corner: 0, crown: 1, sill: 0.4, glass: 0x26343a, wall: 0x5b6266, trim: 0x8d9294, slab: [0.2, 0.15], fins: [0, 0, 0], street: 'none', night: 'flat', room: 'flat', lit: 0.9, warm: 0.7 }); // prettier-ignore
  k.style({ name: 'pt-bands', from: 'office-bands', bay: 2.7, floor: 3.65, corner: 0.6, crown: 1.2, sill: 1.15, head: 0.25, wall: 0xecebe5, glass: 0x33444b, trim: 0xf0f0ec, slab: [0.9, 0.35], street: 'none', night: 'hotel', room: 'hotel', lit: 0.9, warm: 0.75, dirt: 0.5 }); // prettier-ignore
  k.style({ name: 'pt-foot', from: 'blank-plaster', wall: 0xf3f2ed, joint: [6, 3.4], gap: 0.03, dirt: 0.4 });
  k.style({ name: 'pt-park', from: 'carpark', bay: 5.4, floor: 3.2, wall: 0xe4e3dd, trim: 0xd9d8d2, dirt: 0.6 });
  const TOPS = 41 - 1.2;
  const st = ['pt-balcony', 'pt-dark', 'pt-balcony', 'pt-balcony', 'pt-balcony', 'pt-balcony', 'pt-dark', 'pt-dark', 'pt-bands', 'pt-bands', 'pt-bands']; // prettier-ignore
  B.forEach((p, i) => k.wall([p, B[(i + 1) % B.length]], TOPS, Y, st[i], { up: true, seed: 0.31 }));
  // the balcony slabs run round both western corners and stop at the dark recess
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xf1f0ea, H.white);
    const n = 14,
      dy = (Y - TOPS - 1.2) / n;
    const turns = [
      [[1190.4, 167.1], [1186.6, 168.2], [1182.9, 166.2], [1181.6, 162.2], [1183.1, 160.4], [1184.9, 165.6]],
      [[1182.4, 153.4], [1180.9, 151.6], [1181.6, 147.6], [1185.2, 145.2], [1190.6, 143.3], [1191.2, 144.8], [1184.8, 147.9]],
    ]; // prettier-ignore
    for (let i = 0; i < n; i++)
      for (const P of turns) {
        const y = TOPS + 1.2 + i * dy,
          Q = k.U.ccw(P),
          v = (p, h) => b.P(p[0], h, -p[1]);
        for (let j = 0; j < Q.length; j++) b.quad(v(Q[j], y - 0.25), v(Q[(j + 1) % Q.length], y - 0.25), v(Q[(j + 1) % Q.length], y + 1), v(Q[j], y + 1)); // prettier-ignore
        for (let j = 1; j < Q.length - 1; j++) (b.tri(v(Q[0], y + 0.05), v(Q[j], y + 0.05), v(Q[j + 1], y + 0.05)), b.tri(v(Q[0], y - 0.25), v(Q[j + 1], y - 0.25), v(Q[j], y - 0.25))); // prettier-ignore
      }
  });
  // ---- cap: dark deck in a deep white ring, slightly larger than the slab ----
  const e = [1201.8, 153.9],
    A = (-8 * PI) / 180,
    f = frame(...e, A),
    E = ellipse(...e, 43, 26, A, 48),
    E2 = k.U.inset(E, 0.5);
  k.roof(B, Y, { program: 'none', parapet: 0, surface: 'gy-roof', beacons: false });
  k.style({
    name: 'pt-cap',
    from: 'blank-metal',
    wall: 0xf0f0ec,
    joint: [3.4, 1.4],
    crown: 3.4,
    dirt: 0.25,
    glow: [0xbfe6ff, 0.9],
  });
  k.wall(E, Y - 0.3, Y + 2.1, 'pt-cap', { closed: true, up: true, relief: false });
  k.flat([...E], Y - 0.28, 'roof-white');
  rim(k, E, Y + 2, 0.3, 0.12, 0xf4f4f0);
  line(k, E, Y - 0.25, 0.05, 0xbfe2ff, 0.2);
  k.wall([...E2].reverse(), Y + 1.6, Y + 2.3, 'pt-cap', { closed: true, up: true, blank: true, relief: false });
  k.ring(E, E2, Y + 2.3, 'coping');
  k.flat(E2, Y + 1.6, 'roof-dark');
  const D = Y + 1.6;
  k.solid((b) => {
    // old ring marking on the deck
    b.at(...f(1.5, -1.5), 0, D + 0.05).ink(0xd8d6cc, H.plain);
    for (const [r0, r1] of [
      [6.2, 5.7],
      [4.4, 4.05],
    ])
      // prettier-ignore
      for (let i = 0; i < 36; i++) {
        const p = (i / 36) * 2 * PI,
          q = ((i + 1) / 36) * 2 * PI,
          w = (t, r) => b.P(cos(t) * r, 0, sin(t) * r);
        b.quad(w(p, r0), w(p, r1), w(q, r1), w(q, r0));
      }
  });
  k.liftOverrun(...f(-14.6, 1), D, { L: 5.4, W: 9, H: 3.8, a: A }).liftOverrun(...f(14.8, 0.6), D, {
    L: 5,
    W: 8.4,
    H: 3.4,
    a: A,
  });
  for (let i = 0; i < 3; i++) k.coolingCell(...f(9.6, -5 + i * 3.4), D, 3, { a: A, h: 3.2 });
  k.tank(...f(-9.4, 6), D, 1.5, 2.6)
    .tank(...f(-9.4, -5.6), D, 1.5, 2.6)
    .dish(...f(15, 3), D + 3.4, 1.1);
  k.pipes([f(-9, 1), f(-4.5, 7.6), f(6, 8)], D, { w: 0.7 });
  for (let i = 0; i < 12; i++) k.part('vrf', ...f(-3 + i * 1.05, 9.4 - Math.abs(i - 5.5) * 0.16), D, { a: A });
  for (const [u, v] of [
    [20.5, 0],
    [-20.5, 0],
    [0, 12.4],
    [0, -12.4],
  ])
    k.beacon(...f(u, v), Y + 2.4, { size: 0.7, period: 2.2, phase: 0.1 });
  k.sign({
    text: 'PRESIDENT TOWER',
    wall: [B[4], B[5]],
    t: 0.5,
    h: Y + 0.3,
    w: 20,
    high: 1.7,
    style: 'letters',
    color: 0xe8f4ff,
    out: 2.2,
  });
  whips(k, ...f(-15, -2), D + 3.8, 8);
  // ---- podium ----
  const P = [[1176.5, 127.6], [1190.7, 128.1], [1197.7, 132.1], [1216.7, 133.6], [1218.7, 140.1], [1224.6, 146], [1226, 157], [1207, 166.6], [1199, 169.6], [1183.6, 170]], // prettier-ignore
    Q = [[1171.4, 117.4], [1190, 114.4], [1192.4, 128.3], [1174.2, 128]]; // prettier-ignore
  k.tower(P, 0, 41, 'pt-foot', { styles: { 1: 'pt-park', 2: 'pt-park', 3: 'pt-park' }, roof: { program: 'none', parapet: 1.2, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.tower(Q, 0, 30, 'pt-park', {
    styles: { 3: 'pt-foot' },
    roof: { program: 'small', parapet: 1, surface: 'gy-roof', beacons: false },
  });
  // western wall: a stack of square windows, four open parking floors beside it near the top, one long slit low down
  const w0 = P[9],
    w1 = P[0],
    wa = dir(w0, w1),
    face = (t, d) => {
      const p = lerp(w0, w1, t);
      return [p[0] + sin(wa) * d, p[1] - cos(wa) * d];
    };
  k.style({ name: 'pt-slots', from: 'carpark', bay: 20, floor: 4.45, corner: 0, crown: 0, side: 0.25, sill: 1.1, head: 1.05, wall: 0xf3f2ed, trim: 0xe4e3dd, dirt: 0.45 }); // prettier-ignore
  k.wall([face(0.485, 0.14), face(0.955, 0.14)], 22.9, 40.7, 'pt-slots', { up: true, seed: 0.3 });
  k.solid((b) => {
    const s = (p, y, l, h) =>
      b
        .at(p[0], p[1], wa, y)
        .ink(0xf4f3ee, H.white)
        .box(0, -0.25, 0, l + 0.6, 0.25, 0.7)
        .box(0, h, 0, l + 0.6, 0.25, 0.7)
        .box(-l / 2 - 0.15, 0, 0, 0.3, h, 0.7)
        .box(l / 2 + 0.15, 0, 0, 0.3, h, 0.7)
        .ink(0x1b2529, H.mirror)
        .box(0, 0, 0, l, h, 0.12);
    [6, 12.3, 18.5].forEach((y) => s(face(0.42, 0), y - 1.4, 2.7, 2.8));
    [25.1, 29.6, 34, 38.4].forEach((y) => s(face(0.42, 0), y - 1.1, 2.7, 2.3));
    s(face(0.81, 0), 13.2, 14, 1.7);
    const q = lerp(Q[3], Q[0], 0.46);
    s([q[0] - 0.02, q[1]], 13.2, 8.6, 1.7);
    // edge of the slab above and below the parking floors
    for (const y of [22.6, 40.6]) {
      const m = face(0.72, 0);
      b.at(m[0], m[1], wa, y).ink(0xf4f3ee, H.white).box(0, 0, 0, 20.6, 0.4, 0.9);
    }
  });
  for (let i = 0; i < 5; i++) k.lamp(...face(0.55 + i * 0.09, 0.4), 22.4, { color: 0xffc47c, size: 0.14, power: 1.4 });
  for (let i = 0; i < 10; i++) k.part('vrf', 1181 + (i % 5) * 1.3, 133.4 + Math.floor(i / 5) * 1.8, 39.8, { a: -0.17 });
  for (let i = 0; i < 6; i++) k.part(i % 2 ? 'mushroom' : 'hatch', 1194 + i * 3.6, 137.4 + (i % 2), 39.8, { s: 1.3 });
  k.pipes(
    [
      [1180, 131],
      [1181.4, 141],
    ],
    39.8,
    { w: 0.8 },
  ).plantRoom(1213, 138, 39.8, { L: 6, W: 4, H: 2.8, a: -0.17 });
  // rear part of the plot: a lower block and its yard
  const R = [[1226.4, 128.4], [1237.9, 126.2], [1244.6, 163.6], [1227.6, 166.8], [1224.8, 150]]; // prettier-ignore
  k.tower(R, 0, 15, 'pt-park', { roof: { program: 'mall', parapet: 1, surface: 'gy-roof', beacons: false } });
  k.tower([[1199.4, 118], [1226, 114.4], [1226.4, 128.4], [1219, 133], [1198, 131.4]], 0, 7, 'pt-park', { roof: { program: 'garden', parapet: 1, surface: 'gy-deck', beacons: false } }); // prettier-ignore
  // arcade of small shops and the drive between here and the office tower
  k.flat(
    [
      [1149.6, 142],
      [1171, 118],
      [1177, 128],
      [1183, 171],
      [1146, 177],
      [1142, 150],
    ],
    0.12,
    'paving',
    { a: -0.17 },
  );
  k.style({
    name: 'pt-arcade',
    from: 'mall-glass',
    bay: 4,
    floor: 4.2,
    wall: 0xdedbd0,
    street: 'none',
    ground: 0,
    sill: 0.3,
    head: 0.6,
    side: 0.25,
    recess: 0.4,
    fins: [0, 0, 0],
    room: 'shop',
    crown: 0.6,
  });
  k.tower([[1163.4, 128.4], [1169.6, 127.3], [1175.6, 161], [1169.4, 162]], 0, 5, 'pt-arcade', { roof: { program: 'none', parapet: 0.3, surface: 'roof-sheet', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 7; i++) k.tree(1157 + (i % 2) * 2 + i * 0.7, 129 + i * 6, 0.1, 5.5 + (i % 3));
  k.glow(1156, 145, 12, 0xffc27a, 1.2);
}
