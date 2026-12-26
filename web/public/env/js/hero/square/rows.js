// The shop rows. Roofs from north to south or west to east as the photographs show them: [metres, deck, height, what stands on it].
import { brand, poster, rooftop, plate, bar, face3, between, off, grid, rnd, box, H } from './lib.js';
import { row } from './shops.js';
import { giant } from './giants.js';
const { PI, hypot } = Math;
// plain dark front behind a screen that goes round a corner
const LED = { style: 'sq-led', signs: false, out: 0, h: 17.6 };
export function* rows(k) {
  const R = (id, foot, from, units, o) => (id && k.take(id), row(k, foot || k.b(id).foot, from, units, { seed: id || 7, ...o }));
  // ---- west of the picture house ----
  R(157, 0, 'N', [[16, 'g', 12.4, 'aj'], [16, 'g', 12.8, 'to'], [15, 'b', 12, 'aa'], [14, 'd', 12.6, 'dj'], [17, 'l', 11.6, 'jt']], { sides: { E: false, N: { wide: true, at: [{ giant: 'camera', brands: ['snap'], w: 7 }, { feature: 'media', w: 9 }] }, W: { show: 0.3 } } }); // prettier-ignore
  R(150, 0, 'N', [[22, 'r', 11.8, 'hat'], [8, 't', 10, 'j'], [10, 't', 12, 'a'], [14, 'b', 9.6, 'jd'], [10, 'w', 12.4, 'o'], [14, 'b', 11, 'ta']], { show: 0.22, sides: { W: false, S: { at: [{ giant: 'octopus', brands: ['octo'], w: 8 }] } } }); // prettier-ignore
  yield;
  R(
    297,
    0,
    'N',
    [
      [13, 'l', 13.4, 'a'],
      [14, 'l', 12.6, 'dj'],
      [10, 's', 10.4, ''],
    ],
    { sides: { E: false } },
  );
  R(
    282,
    0,
    'N',
    [
      [16, 'b', 14.2, 'aj'],
      [12, 'w', 13.2, 'k'],
      [14, 'g', 14, 'dt'],
    ],
    { sides: { W: false } },
  );
  k.take(22);
  R(0, [[166.7, 143.6], [147.7, 22.5], [165.4, 19.7], [184.8, 140.4]], 'N', [[12, 'w', 11.6, 'o'], [10, 's', 12.4, 'a'], [9, 'w', 13, 'jt'], [11, 'd', 12.2, 'a'], [10, 'l', 13.4, 'c'], [15, 'g', 12.6, 'aj'], [15, 'g', 12.6, 'd'], [14, 'd', 13.2, 'ah'], [12, 'l', 12, 'j']], { show: 0.22, sides: { E: false, N: { wide: true, at: [{ feature: 'shifted', w: 9 }, { feature: 'scales', w: 9 }] }, S: { at: [{ feature: 'tubes', brands: ['pixel'], w: 6 }, { giant: 'shoe', brands: ['sole'], w: 6.5 }] } }, seed: 22 }); // prettier-ignore
  yield;
  R(0, [[219, 134.7], [200.4, 13.9], [217.8, 11.2], [237.3, 131.2]], 'N', [[21, 'w', 13.4, 'o'], [6, 'w', 12, ''], [16, 'd', 13, 'aj'], [8, 'w', 12.4, 't'], [4, 'd', 11.6, ''], [8, 't', 13.2, 'a'], [11, 'b', 12.4, 'a'], [9, 'l', 13, 'jt'], [17, 'd', 12.6, 'ad'], [20, 'g', 13.6, 'B']], { show: 0.25, sides: { W: false, N: { wide: true, at: [{ feature: 'cubes', w: 8.4 }, { giant: 'lollies', brands: ['lolly'], w: 9 }] }, S: { at: [{ feature: 'wave', w: 9, hue: 0xff3d7f }, { giant: 'moon', brands: ['moon'], w: 8.8 }] } }, seed: 23 }); // prettier-ignore
  R(0, [[175.4, 57], [172, 39], [200.6, 34], [203.4, 54.6]], 'W', [[14, 'r', 15, 'aj'], [14, 'd', 14.6, 'dt']], { sides: { N: false, E: false }, seed: 24 }); // prettier-ignore
  lido(k);
  yield;
  // ---- Centre Point and its neighbours ----
  R(204, 0, 'N', [[8, 'w', 14.6, 'a'], [11, 'd', 14, 'a'], [9, 'w', 14.8, 't'], [7, 'd', 13.6, ''], [13, 't', 14.4, 'aj'], [8, 'd', 14.2, 'd']], { sides: { E: false, N: { wide: true } } }); // prettier-ignore
  R(
    337,
    0,
    'N',
    [
      [15, 'l', 18, 'ph'],
      [14, 'w', 17.4, 'aa'],
    ],
    { sides: { E: false } },
  );
  centre(k);
  yield;
  // ---- east of the mall ----
  R(161, 0, 'N', [[8, 'g', 13.4, 'a'], [8, 'l', 12.6, 't'], [24, 'b', 13.2, 'jda'], [7, 'l', 13, 'k'], [5, 'd', 12.4, ''], [14, 'g', 13.6, 'j'], [9, 'd', 12.8, 'a']], { show: 0.2, sides: { S: { at: [{ feature: 'stair', w: 9 }] }, N: { at: [{ giant: 'glasses', brands: ['eye'], w: 9 }] } } }); // prettier-ignore
  R(
    188,
    0,
    'W',
    [
      [17, 'b', 13.4, 'aj'],
      [12, 'w', 12.4, 'c'],
      [15, 's', 11.6, ''],
      [12, 'l', 13, 't'],
      [12, 'd', 12, 'ad'],
    ],
    {},
  );
  R(139, 0, 'N', [[12, 's', 13, ''], [20, 'l', 14.4, 'ah'], [4, 'w', 11.4, ''], [10, 'g', 13.4, 'j'], [14, 'd', 13.8, 'j'], [16, 'l', 12.6, 'at']], { sides: { E: false, S: false } }); // prettier-ignore
  R(138, 0, 'N', [[14, 'd', 13.6, 'a'], [12, 'b', 13, 'j'], [10, 'w', 12.4, 't'], [4, 'd', 11.6, ''], [9, 'l', 13.4, 'o'], [11, 'd', 13, 'a'], [10, 's', 12, ''], [8, 'l', 13.2, 't'], [8, 'w', 12.6, 'a']], { show: 0.2, sides: { W: false, N: { at: [{ feature: 'green', w: 7 }, { giant: 'record', brands: ['thunder'], w: 8 }] } }, busy: 1.15 }); // prettier-ignore
  yield;
  R(
    289,
    0,
    'N',
    [
      [12, 'l', 14.2, 'a'],
      [12, 'd', 13.4, 'j'],
      [14, 'r', 14, 'ct'],
    ],
    { sides: { N: false } },
  );
  R(
    349,
    0,
    'W',
    [
      [14, 'g', 11.2, 'aj'],
      [12, 'l', 11, 't'],
    ],
    { sides: { W: false } },
  );
  corner(k);
  // ---- south of the long lane ----
  R(151, [[195, -4.2], [149.5, 3.6], [146, -16.4], [191.4, -23.5]], 'W', [[12, 'g', 14.4, 'a'], [10, 'w', 13.6, 'c'], [12, 'b', 14, 'j'], [12, 'd', 13.4, 't']], { show: 0.3, sides: { N: { at: [{ feature: 'stair', w: 8.4, brands: ['hair'] }, { giant: 'bowl', brands: ['noodle'], w: 6.6 }, { feature: 'lanterns', brands: ['toki'], w: 6.4 }, { feature: 'cubes', w: 6.4, brands: ['velvet'] }], last: { ...LED, w: 12 } }, W: { at: [{ ...LED, w: 11 }] } } }); // prettier-ignore
  R(0, [[155.2, -17.2], [138, -20.6], [134.1, -42.1], [151, -45]], 'N', [[12, 't', 12.8, 'a'], [12, 'g', 13.4, 'j']], { sides: { N: false }, seed: 152 }); // prettier-ignore
  R(
    313,
    0,
    'W',
    [
      [12, 'l', 13.6, 'a'],
      [14, 'g', 13, 'dj'],
      [11, 'b', 13.8, 'a'],
    ],
    {},
  );
  R(241, 0, 'N', [[23, 'l', 19, 'o'], [23, 'w', 18.4, 'ao']], { sides: { N: { at: [{ style: 'sq-blank', paint: 0x1f2126, w: 17.7, kind: 'screen', h: 23 }] } } }); // prettier-ignore
  giant(k, 'cat', 208.8, -5.8, 23.1, 9.5, 1.75, 5);
  yield;
  R(58, [[294.7, -23.4], [221.9, -10], [218.8, -30.4], [291.7, -43]], 'W', [[24, 'g', 14.4, 'aja'], [8, 't', 13.2, 't'], [8, 'd', 14, ''], [16, 'w', 16, ''], [4, 'l', 13, ''], [13, 'd', 14.6, 'ad']], { show: 0.4, sides: { S: false, E: { at: [{ ...LED, w: 21 }] }, N: { at: [{ ...LED, w: 13 }, { giant: 'boba', brands: ['moon'], w: 5.6 }, { feature: 'blades', brands: ['toki'], w: 7 }, { giant: 'robot', brands: ['toy'], w: 7.4 }, { feature: 'ring', w: 9, brands: ['loud'] }, { giant: 'invader', brands: ['pixel'], w: 7 }, { feature: 'green', w: 6.4, brands: ['fern'] }, { giant: 'mangoes', brands: ['mango'], w: 6 }] } } }); // prettier-ignore
  R(0, [[290.8, -47.6], [217.8, -36], [215.3, -50.6], [288.4, -63.9]], 'W', [[10, 'l', 12.8, 'a'], [14, 'd', 13.2, 'd'], [28, 'b', 12.6, 'jat'], [14, 'g', 13.6, 'da'], [8, 'l', 13, 'k']], { sides: { N: false }, seed: 59 }); // prettier-ignore
  R(
    242,
    0,
    'N',
    [
      [16, 'g', 14, 'ja'],
      [18, 'b', 13.4, 'jt'],
      [13, 'l', 14.2, 'ta'],
    ],
    {},
  );
  R(
    240,
    0,
    'W',
    [
      [18, 'd', 14, 'aj'],
      [10, 'b', 13.4, 't'],
      [11, 'l', 14.2, 'k'],
      [11, 'l', 13.6, 'a'],
    ],
    {},
  );
  R(
    318,
    0,
    'N',
    [
      [8, 's', 10.8, ''],
      [8, 'S', 11, ''],
      [8, 's', 10.4, ''],
      [8, 'S', 11, ''],
    ],
    {},
  );
  R(
    419,
    0,
    'W',
    [
      [13, 'l', 14, 'o'],
      [12, 'l', 14, 'o'],
    ],
    {},
  );
  yield;
  // small ones round the edge, and the solar roof by the southern road
  k.auto(269, { h: 13, sign: false });
  k.auto(343, { h: 12.4, sign: false });
  k.auto(517, { h: 6.5, sign: false });
  for (const id of [823, 1147, 1133, 1301, 1004, 1085, 1129, 1347, 1453])
    k.auto(id, { h: { 1129: 6, 1085: 5, 1347: 3.2, 1453: 3.2 }[id] ?? 4, sign: false });
  boards(k);
}
// ---- Lido: the picture house, a long low gable behind a front on Rama I Road ----
function lido(k) {
  const { foot } = k.take(76),
    [ne, nw, sw, se] = foot,
    g = grid(sw[0], sw[1], Math.atan2(se[1] - sw[1], se[0] - sw[0])), // u east, v north
    W = hypot(se[0] - sw[0], se[1] - sw[1]),
    L = hypot(nw[0] - sw[0], nw[1] - sw[1]),
    sk = ((nw[0] - sw[0]) * Math.cos(g.a) + (nw[1] - sw[1]) * Math.sin(g.a)) / L, // the plan leans a little
    P = (u, v, h) => g.at(u + sk * v, v, h),
    e = 13,
    ridge = 16.8,
    M = W * 0.62;
  k.tower(
    [P(0, 0), P(W, 0), P(W, L - 9), P(0, L - 9)].map((p) => p.slice(0, 2)),
    0,
    e,
    'sh-back',
    { seed: 0.44, tint: [1.02, 0.98, 0.9], roof: false },
  );
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v0 = -0.5,
      v1 = L - 8;
    b.ink(0xe9e8e2, H.sheet);
    plate(b, [P(-0.8, v0, e), P(M, v0, ridge), P(M, v1, ridge), P(-0.8, v1, e)], 0.25);
    b.ink(0x9aa09f, H.sheet);
    plate(b, [P(M, v0, ridge), P(W + 0.8, v0, e), P(W + 0.8, v1, e), P(M, v1, ridge)], 0.25);
    b.ink(0xd7d5cd, H.steel);
    bar(b, P(M, v0, ridge + 0.15), P(M, v1, ridge + 0.15), 1.3, 0.5);
    b.ink(0xb9b4a8, H.plain);
    face3(b, [P(0, 0, e - 0.3), P(W, 0, e - 0.3), P(M, 0, ridge - 0.2)]);
    // hoops across the roof
    b.ink(0xc6c4bb, H.steel);
    for (let v = 6; v < L - 9; v += 8.2) (bar(b, P(-0.6, v, e + 0.12), P(M, v, ridge + 0.12), 0.16, 0.16), bar(b, P(M, v, ridge + 0.12), P(W + 0.6, v, e + 0.12), 0.16, 0.16)); // prettier-ignore
  });
  for (let i = 0; i < 7; i++) k.part('turbine', ...P(M - 0.2, 6 + i * 10), { a: g.a });
  for (let i = 0; i < 9; i++) k.part('vrf', ...P(W - 2.4, 5 + i * 7), 14.1, { a: g.a + PI / 2 });
  // the front: concrete fins over a deep foyer, a ribbon of lamps, the board with the changing programme
  k.style({ name: 'lido-front', from: 'mall-glass', bay: 1.25, floor: 4, ground: 5.6, streetBay: 5.6, street: 'lobby', room: 'lobby', wall: 0xddd6c6, trim: 0x34302a, side: 0.06, sill: 0.1, head: 0.2, slab: [0.4, 0.3], fins: [1, 0.24, 0.9], crown: 2, lit: 1.3, warm: 1, dirt: 0.35 }); // prettier-ignore
  const F = [P(0, L - 9), P(W, L - 9), P(W, L), P(0, L)].map((p) => p.slice(0, 2));
  k.tower(F, 0, 18.4, 'lido-front', { seed: 0.3, roof: { parapet: 1, program: 'small', beacons: false } });
  const N = [F[2], F[3]];
  k.solid((b) => {
    const a = Math.atan2(N[1][1] - N[0][1], N[1][0] - N[0][0]),
      m = between(N[0], N[1], 0.5);
    b.at(m[0], m[1], a, 5)
      .ink(0x1c1a18, H.steel)
      .box(0, 0, 2.4, W + 1, 1.2, 4.8)
      .ink(0xffd9a0, H.neon);
    b.box(0, 0.05, 4.82, W + 1, 0.12, 0.06)
      .box(0, 1.02, 4.82, W + 1, 0.12, 0.06)
      .ink(0xffe8c0, H.lamp);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) b.box((i - 5) * 2.4, -0.05, 0.8 + j * 1.5, 0.35, 0.06, 0.35);
  });
  k.sign({
    text: 'LIDO',
    wall: N,
    t: 0.22,
    h: 8.6,
    w: 9,
    high: 4.6,
    style: 'neon',
    color: 0xff4a3a,
    out: 1.3,
    depth: 0.2,
    bright: 1.1,
  });
  k.sign({ text: 'CONNECT', wall: N, t: 0.24, h: 6.9, w: 9, high: 1.2, style: 'letters', color: 0xfff0d8, out: 1.3 });
  poster(k, 'rain', { wall: N, t: 0.7, h: 7.2, w: 14.5, out: 1.3, bright: 1.35 });
  poster(k, 'expressway', { wall: [F[1], F[2]], h: 8.2, w: 7.6, out: 1.1 });
  k.sign({ text: 'NOW SHOWING · รอบฉายวันนี้ · ร่มแดงกลางสยาม 13.00 16.00 19.30 · MIDNIGHT EXPRESSWAY 21.45 · OPEN MIC EVERY FRIDAY · ', wall: N, h: 5.25, w: W - 1, high: 0.85, style: 'ticker', color: 0xffb030, out: 5, depth: 0.1 }); // prettier-ignore
  k.sign({
    text: 'LIDO',
    upright: true,
    side: true,
    wall: N,
    t: 0.02,
    h: 8,
    w: 2.2,
    high: 9,
    bg: 0xb3201c,
    color: 0xfff0d0,
    style: 'lightbox',
    out: 0.4,
  });
  k.glow(...between(...N, 0.5), 15, 0xffd9a0, 2.4);
}
// ---- Centre Point: a white barrel of cloth 85 m long over a food hall, black glass at its southern end, a bar of shops in the north ----
function centre(k) {
  k.take(78);
  k.take(478);
  k.take(418);
  const g = grid(253.5, 6, -0.171), // u east, v north, and the plan leans by 0.17 like all the rows here
    at = (u, v, h) => {
      const p = [253.5 + 0.1646 * (v / 0.9864), 6 + v];
      return h === undefined ? [p[0] + u, p[1] - u * 0.173] : [p[0] + u, p[1] - u * 0.173, h];
    },
    W = 15.6;
  k.style({ name: 'cp-black', from: 'office-dark', bay: 2.6, floor: 4, corner: 0, crown: 0.8, wall: 0x101315, glass: 0x141c20, trim: 0x2c3133, shine: 0.34, street: 'shop', ground: 5, streetBay: 5.2, room: 'shop', night: 'shop', lit: 1.1, warm: 0.7, sill: 0.04, head: 0.5, fins: [0, 0, 0] }); // prettier-ignore
  k.style({ name: 'cp-shops', from: 'mall-glass', bay: 2.6, floor: 4.4, ground: 5, streetBay: 5.2, wall: 0x35393b, trim: 0x5a5e5f, glass: 0x3a474b, crown: 0.4, lit: 1.3, warm: 0.8, slab: [0.5, 0.2] }); // prettier-ignore
  const q = (v0, v1, u0 = 0, u1 = W) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  k.tower(q(31, 93), 0, 17.6, 'cp-shops', { seed: 0.5, roof: { program: 'none', parapet: 0.4, beacons: false } });
  k.tower(q(-0.4, 31), 0, 24.9, 'cp-black', {
    seed: 0.21,
    roof: { program: 'none', parapet: 1, surface: 'roof-dark', beacons: false },
  });
  const J = 14,
    S = 10;
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v = (j) => 32 + (j * 66) / J,
      h = (t, j) => 18 + 5.6 * Math.sin((0.06 + 0.88 * t) * PI) ** 0.8 - (j % 2 ? 0 : 0.35);
    for (let j = 0; j < J; j++)
      for (let i = 0; i < S; i++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => at(0.6 + (x / S) * 13.6, v(y), h(x / S, y))); // prettier-ignore
        b.ink(0xf1f0ea, H.white);
        face3(b, c);
        b.ink(0xffe9c8, H.cloth);
        face3(b, c.map((p) => [p[0], p[1], p[2] - 0.12]).reverse());
      }
    b.ink(0x4d5355, H.steel);
    for (let j = 0; j <= J; j++) for (const u of [0.7, 14.1]) bar(b, at(u, v(j), 17.2), at(u, v(j), 19.6), 0.24);
    for (const u of [0.7, 14.1]) bar(b, at(u, 32, 19.4), at(u, 98, 19.4), 0.3, 0.4);
  });
  for (let j = 0; j < 12; j++) k.lamp(...at(7.4, 35 + j * 5.4), 20.6, { color: 0xffe0b0, size: 0.4, power: 1.6 });
  // roof of the black part
  const d = 23.9;
  for (let i = 0; i < 6; i++)
    k.part('vrf', ...at(3 + i * 1.5, 26), d, { a: g.a }).part('vrf', ...at(3 + i * 1.5, 23.4), d, { a: g.a });
  k.chiller(...at(4, 14), d, { a: g.a + PI / 2 })
    .stairHut(...at(11, 16), d, { a: g.a, L: 4, W: 3 })
    .duct([at(7.6, 4), at(7.6, 21)], d, { w: 1.1 });
  // northern bar with a boarded roof
  const north = [[304.9, 114.3], [254, 123.4], [251.6, 110.1], [270.9, 106.6], [302.5, 101]]; // prettier-ignore
  k.tower(north, 0, 24.8, 'cp-black', {
    seed: 0.72,
    roof: { parapet: 1, surface: 'roof-sheet', tint: [1.35, 1.33, 1.28], program: 'none', beacons: false },
  });
  const n = [[304.9, 114.3], [254, 123.4]]; // prettier-ignore
  k.board({ wall: n, t: 0.23, h: 12.4, w: 19, high: 9.6, out: 0.6, seed: 0.505, bright: 1.1 });
  k.screen({ wall: n, t: 0.7, h: 8.6, w: 23, high: 13, out: 0.7, power: 1.2, seed: 0.262 });
  k.sign({
    text: 'CENTER POINT',
    wall: n,
    t: 0.23,
    h: 9,
    w: 17,
    high: 1.9,
    style: 'letters',
    color: 0xfff0d0,
    out: 0.5,
    depth: 0.3,
  });
  const r = rnd(3.7),
    G = grid(279, 108, -0.177);
  for (let i = 0; i < 9; i++)
    k.part('parasol', ...G(-20 + i * 4.6, 5 + (i % 2) * 3), d, { color: 0xf1e8d4, a: r() * 3, s: 0.95 });
  for (let i = 0; i < 26; i++) k.shrub(...G(-24 + i * 1.95, 9.2), d, r.in(0.8, 1.5));
  for (let i = 0; i < 5; i++) k.bulbs(G.at(-22 + i * 9, 1.5, d + 3.5), G.at(-18 + i * 9, 9.4, d + 3.5), { n: 9, sag: 0.5 });
  k.glow(...G(-6, 5), 14, 0xffb468, 2, d + 0.12).glow(...G(12, 4), 12, 0xffb468, 1.8, d + 0.12);
  k.stairHut(...G(18, 1), d, { a: G.a, L: 6, W: 3.4 })
    .coolingCell(...G(23, -4), d, 2.6, {})
    .coolingCell(...G(23, -7), d, 2.6, {});
  // southern front on the lane: screen on black glass
  const s = [at(0, -0.4), at(W, -0.4)];
  wrap(k, at(0.2, -0.4), at(W, -0.4), at(W, 15.6), 7.4, 16.6, { power: 1.35, seed: 0.862 });
  brand(k, 'loud', 'letters', { wall: s, h: 5.4, high: 1.4, max: 13, out: 0.3 });
  // food lane between Centre Point and the row beside it: a glazed roof, lanterns, boards on both walls
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0x9db4b4, H.pane);
    for (let j = 0; j < 12; j++) face3(b, [at(-2.6, 34 + j * 5, 14.6), at(0.4, 34 + j * 5, 15.8), at(0.4, 38.8 + j * 5, 15.8), at(-2.6, 38.8 + j * 5, 14.6)]); // prettier-ignore
  });
  for (let j = 0; j < 16; j++) k.lamp(...at(-1.3, 34 + j * 3.8), 5 + (j % 3), { color: 0xff8a3a, size: 0.32, power: 1.5 });
  k.glow(...at(-1.3, 50), 9, 0xffa860, 2).glow(...at(-1.3, 75), 9, 0xffa860, 2);
  // the telephone shop with its white roof
  const o = [[196.1, 29.7], [171.2, 33.8], [169.1, 20.6], [193.9, 16.5]]; // prettier-ignore
  k.tower(o, 0, 20, 'sq-blank', {
    seed: 0.6,
    tint: [1.7, 1.7, 1.68],
    roof: { surface: 'roof-white', parapet: 0.8, program: 'none', beacons: false },
  });
  k.solid((b) => b.at(178, 26.4, g.a, 19.2).ink(0x2a2d30, H.grille).box(0, 0, 0, 5, 1.4, 5)).stairHut(188, 22, 19.2, { a: g.a });
  for (let i = 0; i < 4; i++) {
    const p = o[i],
      z = o[(i + 1) % 4];
    k.solid((b) => {
      const a = Math.atan2(z[1] - p[1], z[0] - p[0]),
        l = hypot(z[0] - p[0], z[1] - p[1]);
      b.at((p[0] + z[0]) / 2, (p[1] + z[1]) / 2, a - 0, 5).ink(0x9dff2a, H.neon);
      for (const h of [0, 14.6]) b.box(0, h, i % 2 ? 0.2 : 0.2, l, 0.22, 0.2);
    });
  }
  poster(k, 'orbit', { wall: [o[3], o[0]], h: 9, w: 11.6, out: 0.4, bright: 1.2 });
  k.sign({
    text: 'ORBIT MOBILE',
    wall: [o[2], o[3]],
    h: 14,
    w: 16,
    high: 1.9,
    style: 'letters',
    color: 0x9dff2a,
    out: 0.3,
    depth: 0.3,
  });
  k.screen({ wall: [o[2], o[3]], h: 6, w: 18, high: 7, out: 0.5, power: 1, seed: 0.15 });
}
// ---- the corner by the station stairs: a tall frame of boards round a stepped octagon, 20 m ----
function corner(k) {
  const { foot } = k.take(243),
    f = box(foot),
    P = foot;
  k.tower(P, 0, 17, 'sq-black', { seed: 0.36, roof: { program: 'small', parapet: 1, beacons: false } });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xd9d6cc, H.steel);
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      for (const h of [17.2, 19.8]) bar(b, [...p, h], [...q, h], 0.5, 0.5);
      bar(b, [...p, 16], [...p, 20], 0.5);
      const n = Math.max(1, Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 4));
      for (let j = 1; j < n; j++) bar(b, [...between(p, q, j / n), 17], [...between(p, q, j / n), 19.8], 0.22);
    });
  });
  const longest = P.map((p, i) => [p, P[(i + 1) % P.length]]).sort((a, c) => hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) - hypot(a[1][0] - a[0][0], a[1][1] - a[0][1])); // prettier-ignore
  const n = longest.find(([p, q]) => q[0] < p[0]),
    s = longest.find(([p, q]) => q[0] > p[0]);
  k.screen({ wall: n, t: 0.68, h: 6, w: 20, high: 10.6, out: 0.8, power: 1.2, seed: 0.392 });
  poster(k, 'fizz', { wall: n, t: 0.2, h: 6.6, w: 13.6, out: 0.5, bright: 1.25 });
  brand(k, 'pailin', 'long', { wall: s, t: 0.25, h: 5, w: 12, out: 0.3 });
  brand(k, 'cloud', 'letters', { wall: s, t: 0.66, h: 10, high: 1.8, max: 18, out: 0.3 });
  poster(k, 'mango', { wall: s, t: 0.24, h: 7.6, w: 13, out: 0.3 });
  k.chiller(f.x - 6, f.y, 16, { a: f.a }).chiller(f.x + 2, f.y, 16, { a: f.a });
}
// one screen round a corner c, from p to q, the corner itself a curve
function wrap(k, p, c, q, h, high, o) {
  const d = 0.75,
    A = off(p, c, 0, d),
    B = off(c, q, 1, d),
    a = Math.atan2(c[1] - p[1], c[0] - p[0]) - PI / 2, // way out of the first wall
    e = Math.atan2(q[1] - c[1], q[0] - c[0]) - PI / 2,
    path = [A];
  for (let i = 0; i <= 5; i++) {
    const t = a + ((((e - a + 3 * PI) % (2 * PI)) - PI) * i) / 5;
    path.push([c[0] + Math.cos(t) * d, c[1] + Math.sin(t) * d]);
  }
  k.screen({ path: [...path, B], h, high, ...o });
}
// ---- billboards and screens on the roofs, set to be seen from the station, the walkway and the junction ----
function boards(k) {
  wrap(k, [160.6, 1.7], [149.5, 3.6], [147.5, -7.8], 5.2, 11.8, { power: 0.85, seed: 0.41 });
  wrap(k, [291.8, -42], [294.7, -23.4], [282.4, -21.1], 5.2, 11.8, { power: 1.2, seed: 0.34 });
  for (const [x, y, h, face, o] of [
    [122.5, 147, 12, 8, { w: 13, high: 7.6, seed: 0.17 }],
    [142, 142, 11.4, 8, { w: 12.6, art: 'orbit' }],
    [176, 137, 11.2, 8, { w: 15, high: 8.4, screen: true, seed: 0.23 }],
    [227.5, 128.5, 13, 8, { w: 14, high: 8, seed: 0.64 }],
    [257, 99.5, 14.2, 8, { w: 12, art: 'exam' }],
    [161.6, 118, 12, -82, { w: 13, art: 'fizz' }],
    [150.4, 27, 11.6, 188, { w: 12, art: 'cat' }],
    [209.4, 15, 13, 188, { w: 13, art: 'rain' }],
    [243.6, 10, 16.8, 188, { w: 12.4, art: 'season' }],
    [165, -1.5, 13.4, 8, { w: 15, art: 'sea' }],
    [186, -20, 13, 188, { w: 12, high: 7, seed: 0.48 }],
    [232, -14, 13.8, 8, { w: 15, art: 'mango' }],
    [288, -26, 14, 8, { w: 10, high: 7.4, screen: true, seed: 0.78 }],
    [306, -65, 13.6, 188, { w: 12, art: 'exam' }],
    [335, -73, 13.4, 188, { w: 14, high: 7, seed: 0.28 }],
    [408, 50, 12.8, 8, { w: 12, art: 'drop' }],
    [397, -17, 12.2, 188, { w: 12, high: 6.6, seed: 0.55 }],
    [434, 68, 11.4, 8, { w: 14, art: 'season' }],
    [499, 82, 12.4, 8, { w: 13, art: 'expressway' }],
    [521, 78, 13, 8, { w: 14, high: 8, screen: true, seed: 0.11 }],
    [527.6, 50, 12.6, 98, { w: 15, art: 'orbit' }],
    [520.4, 18, 12.4, 98, { w: 14, high: 8, seed: 0.87 }],
    [487.6, -20, 13.4, 98, { w: 12, art: 'drop' }],
    [461, 90, 10.6, 8, { w: 13, high: 7, seed: 0.42 }],
  ]) rooftop(k, x, y, h, face, o); // prettier-ignore
}
