// The ground between the buildings: service lanes, food stalls, parked motorcycles and vans, gates, bollards and low planting.
import { few, lerp, dir, len } from './shape.js';
const { cos, sin, PI } = Math;
export default function (k) {
  const H = k.H,
    N = 0.02, // everything stands on the lanes laid here
    LIT = 0.13; // and light lies above their paving
  k.style({ name: 'gy-lane', from: 'paving', wall: 0x5f5e5a, dirt: 0.7 });
  const lanes = [
    [[1092, 246], [1173, 232.2], [1246, 222.4], [1256, 233.6], [1112, 258.4], [1091, 262]], // Big C to Arnoma
    [[1074, 197.6], [1142, 185.4], [1150, 176], [1180, 172], [1184, 192], [1166, 195.2], [1083, 212]], // Arnoma to the office tower
    [[1174, 230], [1168, 196], [1184, 190], [1186, 176], [1240, 166.6], [1241, 187.6], [1201, 195], [1207, 231]], // yard behind
    [[1186, 40], [1192, 40], [1202, 96.6], [1199, 117], [1181, 119], [1178, 96], [1190, 90]], // hotel to Holiday Inn
    [[1269.6, 304], [1276, 303], [1262, 235], [1257.4, 236]], // back of Big C
  ]; // prettier-ignore
  for (const P of lanes) k.flat(P, 0.09, 'gy-lane', { a: -0.17 });
  // ---- things to put there ----
  const stall = few(k, (b, color) => {
    b.ink(0xb9bdc0, H.steel).box(0, 0.55, 0, 2, 0.4, 0.8).box(0, 0.95, -0.35, 2, 0.45, 0.06);
    b.ink(color, H.cloth).quad(b.P(-1.4, 2.15, 1.3), b.P(1.4, 2.15, 1.3), b.P(1.4, 2.65, 0), b.P(-1.4, 2.65, 0));
    b.quad(b.P(1.4, 2.15, -1.1), b.P(-1.4, 2.15, -1.1), b.P(-1.4, 2.65, 0), b.P(1.4, 2.65, 0));
    b.box(0, 1.95, 1.3, 2.8, 0.22, 0.03);
    b.ink(0x8a8d8f, H.steel);
    for (const x of [-1.35, 1.35]) for (const z of [-1.05, 1.25]) b.rod([x, 0, z], [x, 2.2, z], 0.03, 0.03, 4);
    b.ink(0xfff0cc, H.neon).box(0, 2.05, 0.2, 1.4, 0.05, 0.08);
    b.ink(0x2b2d30, H.steel).loft([[0.3, 0.95], [0.38, 1.12]], 10, -0.5).loft([[0.26, 0.95], [0.34, 1.1]], 10, 0.35); // prettier-ignore
    b.ink(0xc8432e, H.plain);
    for (const [x, z] of [[-1, 1.7], [-0.3, 1.9], [0.5, 1.75], [1.1, 1.95]]) b.box(x, 0, z, 0.3, 0.45, 0.3, 0.8); // prettier-ignore
    b.ink(0x3d6fae, H.plain).box(1.25, 0, -0.4, 0.45, 0.42, 0.65);
  });
  // folding table, four plastic stools, a rack of sauces
  const table = few(k, (b, color) => {
    b.ink(0xc9cccd, H.steel).box(0, 0.7, 0, 1.2, 0.04, 0.7);
    for (const x of [-0.5, 0.5]) for (const z of [-0.28, 0.28]) b.rod([x, 0, z], [x, 0.7, z], 0.02, 0.02, 4);
    b.ink(color, H.plain);
    for (const [x, z] of [[-0.35, 0.68], [0.36, 0.62], [-0.3, -0.66], [0.42, -0.7]]) b.box(x, 0, z, 0.3, 0.45, 0.3, 0.8); // prettier-ignore
    b.ink(0xb8492c, H.plain).box(-0.1, 0.74, 0, 0.08, 0.2, 0.08).ink(0xe8e2d0, H.plain).box(0.06, 0.74, 0.05, 0.08, 0.16, 0.08); // prettier-ignore
  });
  const bike = k.prop(
    'gy-bike',
    (b) => {
      b.ink(0x1b1c1e, H.steel);
      for (const x of [-0.62, 0.62]) for (let i = 0; i < 8; i++) {
        const p = (i / 8) * 2 * PI,
          q = ((i + 1) / 8) * 2 * PI;
        b.rod([x + cos(p) * 0.27, 0.29 + sin(p) * 0.27, 0], [x + cos(q) * 0.27, 0.29 + sin(q) * 0.27, 0], 0.05, 0.05, 4);
      } // prettier-ignore
      b.box(-0.25, 0.72, 0, 0.75, 0.1, 0.24)
        .rod([0.62, 0.3, 0], [0.42, 0.98, 0], 0.04, 0.04, 4)
        .box(0.42, 0.96, 0, 0.05, 0.05, 0.62);
      b.ink(0xffffff, H.metal).box(-0.1, 0.36, 0, 0.8, 0.36, 0.26, 0.85).box(0.52, 0.42, 0, 0.1, 0.5, 0.3);
    },
    { range: 130 },
  );
  const van = few(k, (b, color) => {
    b.ink(color, H.metal)
      .box(-0.75, 0.55, 0, 3.4, 1.75, 1.85)
      .box(1.75, 0.55, 0, 1.6, 0.75, 1.75)
      .box(1.45, 1.3, 0, 1, 0.75, 1.65, 0.86);
    b.ink(0x1d262b, H.mirror).box(1.5, 1.38, 0, 1.02, 0.5, 1.68, 0.88);
    b.ink(0x17181a, H.plain);
    for (const x of [-1.6, 1.7]) for (const z of [-0.82, 0.82]) b.rod([x, 0.36, z - 0.12], [x, 0.36, z + 0.12], 0.36, 0.36, 10);
    b.ink(0xc33a2c, H.lamp).box(-2.46, 0.8, 0.75, 0.04, 0.2, 0.15).box(-2.46, 0.8, -0.75, 0.04, 0.2, 0.15);
  });
  const bollard = few(k, (b) => b.ink(0x3a3c3e, H.steel).loft([[0.09, 0], [0.09, 0.78], [0.11, 0.8], [0.11, 0.9], [0.01, 0.94]], 8)); // prettier-ignore
  const rows = (f, p, q, step, o = {}) => {
    const n = Math.floor(len(p, q) / step),
      a = dir(p, q) + (o.turn || 0),
      R = k.U.rnd(p[0] + q[1]);
    for (let i = 0; i <= n; i++) {
      if (o.share && !R.is(o.share)) continue;
      const c = lerp(p, q, n ? i / n : 0);
      f(...c, 0.1 + N, { a: a + (o.loose ? R.in(-0.08, 0.08) : 0), color: o.colors ? R.pick(o.colors) : 0xffffff });
      if (f === stall) k.glow(c[0], c[1], 3.4, 0xffe2ae, 1.5, LIT); // the tube under each awning
    }
  };
  const CLOTH = [0xd9483b, 0x2f8f5b, 0xe9b23a, 0x3c6fc0, 0xf0efe8, 0xe07c2c],
    PAINT = [0xc62f2a, 0x2457a6, 0x222326, 0xe5e5e0, 0x2f7d4a, 0xd98a1f],
    BODY = [0xf0f0ec, 0xf0f0ec, 0xc9ccce, 0x3c5f8a, 0xd8d2c0];
  // food lane between Big C and the hotel: stalls either side under strings of bulbs
  rows(stall, [1100, 256.6], [1168, 244.8], 4.1, { colors: CLOTH, share: 0.72, loose: true });
  rows(stall, [1129, 243.2], [1160, 237.8], 4.6, { colors: CLOTH, share: 0.6, turn: PI, loose: true });
  for (let i = 0; i < 8; i++)
    k.bulbs([1102 + i * 9, 258.6 - i * 1.56, 5.6], [1104 + i * 9, (i < 3 ? 250.6 : 243.4) - i * 1.5, 5.2], {
      n: i < 3 ? 7 : 12,
      sag: i < 3 ? 0.4 : 0.8,
    }); // the hotel wall is nearer at the start
  // light has to lie above the lane's own paving (0.09)
  for (let i = 0; i < 4; i++) k.glow(1106 + i * 18, (i < 2 ? 254 : 250) - i * 3.1, 11, 0xffc070, 1.1, LIT);
  rows(table, [1103, 252.6], [1127, 248.4], 3.4, { colors: CLOTH, share: 0.75, loose: true });
  rows(table, [1131, 247], [1163, 241.4], 3.2, { colors: CLOTH, share: 0.6, loose: true });
  rows(bike, [1176, 243.6], [1212, 237.2], 0.75, { colors: PAINT, turn: PI / 2, share: 0.85, loose: true });
  rows(van, [1216, 233.4], [1244, 228.6], 6, { colors: BODY, share: 0.8, loose: true });
  // service yard behind the towers
  rows(van, [1190, 183], [1190.6, 189], 3, { colors: BODY, turn: -PI / 2 });
  rows(bike, [1151, 181.6], [1166, 179], 0.75, { colors: PAINT, turn: PI / 2, share: 0.8, loose: true });
  rows(van, [1206, 178.6], [1230, 174.4], 5.8, { colors: BODY, share: 0.7, loose: true });
  rows(bike, [1181, 100], [1183.6, 114], 0.75, { colors: PAINT, turn: PI / 2, share: 0.8, loose: true });
  rows(van, [1266, 246], [1273, 288], 6.2, { colors: BODY, share: 0.75, loose: true });
  // arrival courts
  rows(bollard, [1071, 147.4], [1077.6, 144.2], 1.4);
  rows(bollard, [1134, 6.6], [1160, 2.8], 1.6);
  rows(bollard, [1086, 206], [1082.8, 199], 1.4);
  for (const [x, y] of [[1090, 209.4], [1112, 205.8], [1134, 202], [1156, 198.4]]) (k.tree(x, y, 0.1, 6.4), k.part('planter', x + 3, y - 0.5, 0.1, { a: -0.17, s: 1.5 })); // prettier-ignore
  // gatehouses with a striped bar
  for (const [x, y, a] of [
    [1093.6, 250, 1.4],
    [1080, 203.4, 1.4],
    [1185, 42, -0.17],
  ])
    // prettier-ignore
    k.solid((b) => {
      b.at(x, y, a, 0.1).ink(0xeeede6, H.white).box(0, 0, 0, 1.6, 0.95, 1.6).box(0, 2.3, 0, 2.1, 0.18, 2.1);
      b.ink(0x33444a, H.glass).box(0, 0.95, 0, 1.5, 1.35, 1.5);
      for (let i = 0; i < 6; i++) b.ink(i % 2 ? 0xf4f4f0 : 0xcf3328, H.plain).box(1.3 + i * 0.7, 1, 0, 0.7, 0.1, 0.06);
      b.ink(0x44484a, H.steel).box(1, 0, 0, 0.25, 1.1, 0.25);
    });
}
