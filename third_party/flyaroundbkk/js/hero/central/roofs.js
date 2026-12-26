// What lies on the main roof of the mall, zone by zone as on the photographs: planes of different roofing with their kerbs, the fields of solar
// panels, the long service spine, white air handlers with their ducts, files of condensers and round fans.
import { line, band, scatter, TILT, cos, sin, PI, max } from './lib.js';
export function roofs(k, { BODY, LENS_P, deck: d }) {
  k.step(() => planes(k, d));
  k.step(() => blocks(k, d));
  k.step(() => machines(k, d));
  k.step(() => small(k, d, BODY, LENS_P));
}
const NORTH = TILT + PI / 2;
// ---- roofing: [outline or [x, y, length, width], tint, seams along the building?] ----
const PLANES = [
  [[[922.5, 251], [917, 237.6], [943.9, 235], [944.5, 243.3]], 0.92], // prettier-ignore
  [[[952, 233.4], [970.4, 230.7], [970.4, 238.2], [952, 240.4]], 1.02], // prettier-ignore
  [[[970.4, 230.7], [987.7, 228], [988.6, 238], [970.4, 238.2]], 0.84], // prettier-ignore
  [[948.4, 238.2, 6.6, 8.4], 1.7],
  [[958.4, 193.4, 13, 31], 1.08],
  [[930.8, 201.4, 10, 9], 1.12],
  [[939.2, 164.6, 12, 29], 1.5, 1],
  [[952.4, 164, 13, 28], 1.32, 1],
  [[971.7, 156.8, 22, 22], 1.16],
  [[973.7, 203, 9, 7], 1.42],
  [[896.6, 210.4, 34, 11.6], 1.62, 1],
  [[874, 221.6, 8, 14], 1.3],
  [[868.6, 241.6, 11, 9], 1.05],
];
function planes(k, d) {
  const out = PLANES.map(([p]) => (Array.isArray(p[0]) ? p : k.U.rect(p[0], p[1], p[2], p[3], TILT)));
  out.forEach((P, i) => {
    const t = PLANES[i][1];
    k.flat(P, d + 0.14, PLANES[i][2] ? 'cw-metalroof' : 'cw-greyroof', { a: NORTH, tint: [t, t, t * 0.985], seed: i * 0.13 });
  });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xe6e4dc, k.H.white);
    for (const P of out) band(b, k.U.ccw(P), d, 0.34, 0.36, { closed: true, under: false });
    // the spine: a covered way for pipes from the lens to the southern hall, with gratings for a lid, and a second one farther east
    const way = (p, q, w, h) => {
      const f = line(p, q);
      b.at(...f(f.L / 2), f.a, d).ink(0x9da2a1, k.H.metal).box(0, 0, 0, f.L, h, w);
      b.ink(0x5f6567, k.H.grille).box(0, h, 0, f.L - 0.4, 0.06, w - 0.5);
      b.ink(0xdedcd4, k.H.white).box(0, h, w / 2, f.L, 0.14, 0.2).box(0, h, -w / 2, f.L, 0.14, 0.2);
      for (let u = 4; u < f.L; u += 6) b.at(...f(u), f.a, d).box(0, 0, 0, 0.5, h + 0.18, w + 0.3);
    };
    way([938.2, 184], [941.4, 234], 2, 1.7);
    way([960.6, 146.4], [963, 176], 1.3, 1.2);
    way([966.4, 178], [969.6, 207.6], 1.3, 1.2);
    way([918.6, 226.8], [938, 224], 1.6, 1.3);
    way([871, 233.6], [915, 227.6], 1.5, 1.3);
    // two dark wells with round fans under a mesh
    for (const [x, y] of [[951.2, 160.6], [949.9, 151.6]]) {
      b.at(x, y, TILT, d).ink(0xdedcd4, k.H.white).box(0, 0, 0, 12.4, 0.9, 5.6);
      b.ink(0x15191b, k.H.plain).box(0, 0.9, 0, 11.8, 0.05, 5);
      b.ink(0x565c5e, k.H.fan);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) b.at(x + (i - 2) * 2.3 * cos(TILT) - (j - 0.5) * 2.4 * sin(TILT), y + (i - 2) * 2.3 * sin(TILT) + (j - 0.5) * 2.4 * cos(TILT), 0, d + 0.95).loft([[1, 0], [1, 0.16], [0.9, 0.16]], 12);
    }
  }); // prettier-ignore
}
// ---- white screens, boxes and the low grey sheds on both sides of the lens ----
function blocks(k, d) {
  const a = TILT;
  k.solid((b) => {
    b.at(947.8, 195, NORTH + 0.012, d).ink(0xf0eee7, k.H.white).box(0, 0, 0, 30.6, 3.4, 2.2);
    b.ink(0xc7c6be, k.H.white).box(0, 3.4, 0, 30.9, 0.25, 2.5);
    b.at(985.4, 184.2, NORTH + 0.01, d).ink(0xf4f2ec, k.H.white).box(0, 0, 0, 22, 1.5, 9.4);
    b.ink(0xdad8d0, k.H.white).box(0, 1.5, 0, 22.3, 0.2, 9.7);
    b.at(931.4, 231.4, a, d).ink(0xf0eee7, k.H.white).box(0, 0, 0, 18, 2.8, 5.2);
    b.ink(0xdad8d0, k.H.white).box(0, 2.8, 0, 18.3, 0.2, 5.5);
    b.at(936.4, 219.4, a, d).ink(0xf0eee7, k.H.white).box(0, 0, 0, 6.8, 3.2, 7.4).ink(0xdad8d0, k.H.white).box(0, 3.2, 0, 7.1, 0.2, 7.7);
    // the pale roof west of the solar panels has a sunk pit for plant with a kerb round it, and a white wall at its end
    b.at(901.8, 209.6, a, d).ink(0xefede5, k.H.white).box(0, 0, 0, 10, 1.1, 7.6).ink(0x4b5153, k.H.plain).box(0, 1.1, 0, 9.2, 0.05, 6.8);
    b.at(879.6, 219, NORTH, d).ink(0xf0eee7, k.H.white).box(0, 0, 0, 16, 2.6, 1.4);
    for (const [x, y, L, W, H] of [[936, 270.4, 34, 10.6, 3.4], [973.6, 264.8, 37, 13, 4.2]]) {
      b.at(x, y, a, d).ink(H > 4 ? 0xc6c5bd : 0x868b8c, k.H.metal).box(0, 0, 0, L, H, W);
      b.ink(0x9da2a2, k.H.steel);
      for (let i = 0; i < L / 2.2; i++) b.box(-L / 2 + 1 + i * 2.2, H, 0, 0.08, 0.1, W);
      b.ink(0xdcdad2, k.H.white).box(0, H - 0.3, W / 2, L + 0.3, 0.5, 0.3).box(0, H - 0.3, -W / 2, L + 0.3, 0.5, 0.3);
    }
  }); // prettier-ignore
  k.wall([[991.2, 255.6], [992.9, 268.6]], d, d + 4.1, 'plant-louvre', { up: true }); // prettier-ignore
  // three dark roof lights in a file beside the white screen
  for (const y of [202.4, 194.6, 186.6]) k.skylight(k.U.rect(943.6, y, 4.6, 6, a), d, { H: 1.2 });
  for (const [x, y, L, W, H, s] of [
    [866, 262, 6, 8, 4.4, 'plant-concrete'],
    [869, 285, 10, 14, 5, 'plant-metal'],
    [951, 279, 14, 5, 3, 'plant-metal'],
    [976, 275.6, 10, 4, 3, 'plant-metal'],
    [857.4, 226, 5, 9, 3.2, 'plant-louvre'],
    [972, 169.6, 7, 2.6, 2.6, 'plant-metal'],
  ])
    k.plantRoom(x, y, d, { L, W, H, a, style: s });
  // roof of the banqueting hall against the tall block, bright and plain
  k.tower([[878, 281.6], [922, 275.8], [924, 295.2], [880.6, 300.8]], d, 42, 'cw-panel', { blank: true, roof: { program: 'none', parapet: 0.6, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.part('mushroom', 886 + i * 9.4, 296 - i * 1.3, 41.4, { s: 1.1, color: 0xe4e2da });
}
// ---- fields of solar panels and the larger machines ----
function machines(k, d) {
  const a = TILT,
    solar = (x, y, L, W, pitch = 2.5) => k.solar(k.U.rect(x, y, L + 0.6, W + 0.6, a), d + 0.25, { a, pitch }),
    white = 0xe9e7df,
    grid = (x, y, nx, ny, dx, dy, f) => {
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) f(x + i * dx * cos(a) - j * dy * sin(a), y + i * dx * sin(a) + j * dy * cos(a), i, j); // prettier-ignore
    };
  solar(917, 225, 25.4, 5.2);
  solar(911.4, 218.4, 17, 2.6);
  solar(949.4, 228.4, 17, 5.2);
  solar(972.4, 225.4, 25.4, 10.4, 3.2);
  solar(960, 216.4, 34, 13, 3.4);
  // the big field turned the other way, east of the white screen, and three small ones
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++)
      k.part('solar', 951.6 + i * 2.2 + (j - 1.5) * 0.6, 188.6 + j * 4.15 - i * 0.3, d + 0.25, { a: NORTH, size: [4, 1, 2] });
  grid(971.6, 196, 2, 3, 0, 1.9, (x, y) => k.part('solar', x, y, d + 0.2, { a, size: [3.9, 1.1, 1.8] }));
  grid(970.8, 188.6, 1, 3, 0, 1.9, (x, y) => k.part('solar', x, y, d + 0.2, { a, size: [3.9, 1.1, 1.8] }));
  grid(976.8, 187.4, 2, 3, 4, 1.9, (x, y) => k.part('solar', x - 1.2, y, d + 0.2, { a, size: [3.9, 1.1, 1.8] }));
  // two files of condensers down the western side
  const f = line([930.4, 197], [925.6, 160]);
  for (let i = 0; i < 12; i++) {
    const u = 1.6 + i * 3.08;
    k.coolingCell(...f(u, 1.7), d + 0.3, 2.7, { a: f.a, h: 2.6 });
    if (i % 5 !== 4) k.coolingCell(...f(u, -1.7), d + 0.3, 2.7, { a: f.a, h: 2.6, color: 0xb9bcb8 });
    k.part('grilleBox', ...f(u, 4.4), d, { a: f.a, size: [2.4, 1.6, 1.4], color: 0x9ea3a2 });
  }
  k.duct([f(0, -4.2), f(37, -4.2)], d, { w: 1.2, h: 1 });
  // white air handlers south of the drum, end to end in three files, joined by trunks
  for (let r = 0; r < 3; r++) {
    const g = line([872 + r * 0.6, 248.4 - r * 4.3], [898 + r * 7, 244.8 - r * 5.1]);
    for (let u = 3; u < g.L - 2; u += 7.4) k.chiller(...g(u), d, { a: g.a, L: 5.8, W: 2.1, H: 2.2, color: white });
    k.duct([g(0, -1.9), g(g.L, -1.9)], d + 0.4, { w: 0.9, color: white });
  }
  k.duct([[899.6, 247.6], [898, 236.6]], d + 1.5, { w: 1.3, color: white }).duct([[909, 244.6], [907.4, 233.6]], d + 1.5, { w: 1.1, color: white }); // prettier-ignore
  // machines on the eastern side: small white units in files between pipe runs
  grid(971, 172.6, 4, 4, 2.9, 3.3, (x, y, i, j) =>
    (i + j) % 3
      ? k.chiller(x, y, d, { a: NORTH, L: 2.8, W: 1.5, H: 1.8, color: white })
      : k.part('vrf', x, y, d, { a, color: white }),
  );
  for (const y of [170.6, 177.3, 184.2]) k.pipes([[969.4, y + 1], [980.6, y - 0.6]], d, { w: 0.6 }); // prettier-ignore
  grid(966, 198, 1, 4, 1, 2.6, (x, y) => k.tank(x - 0.6, y - 9, d, 0.7, 1.9));
  // round fans beside the grey plane at the head of the condensers
  grid(927.4, 213.6, 3, 3, 2.6, 2.6, (x, y) => k.coolingCell(x, y, d + 0.2, 2.3, { a, h: 2.1, color: white }));
  grid(922.6, 160.6, 1, 4, 1, 2.2, (x, y) => k.part('vrf', x, y - 4, d, { a: NORTH, color: white }));
  // chillers stood about the drum and the convention terrace
  for (const [x, y, q] of [
    [983, 206.4, 0],
    [872, 254, 1],
    [857, 239, 1],
    [886, 226, 0],
    [899, 235.4, 0],
    [984, 222, 1],
    [978.6, 151, 0],
    [968, 151.6, 0],
  ])
    k.chiller(x, y, d + 0.14, { a: q ? NORTH : a, L: 7 });
  // white pipework: bends as thick as a man north of the big solar field and by the convention centre
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xefede5, k.H.white);
    const bent = (P, y, r) => {
      for (let i = 1; i < P.length; i++) b.rod([P[i - 1][0], y, -P[i - 1][1]], [P[i][0], y, -P[i][1]], r, r, 8);
      for (const [x, z] of P) b.at(x, z, 0, y - r * 1.05).loft([[r * 1.08, 0], [r * 1.08, r * 2.1]], 10).at(0, 0, 0, 0); // prettier-ignore
    };
    bent([[977.6, 218.6], [990, 217]], d + 2, 0.7);
    bent([[979, 214.4], [986, 213.4], [986.8, 219.4]], d + 1.6, 0.6);
    bent([[978, 210.8], [990.4, 209.2]], d + 2, 0.7);
    bent([[886, 222.6], [891, 222], [891.6, 227.4], [896, 226.8]], d + 1.7, 0.75);
    bent([[901.6, 230.6], [901, 226.6], [903.6, 223], [903, 218.4]], d + 1.9, 0.85);
    bent([[866.4, 232], [865.6, 222.6]], d + 1.9, 0.85);
    bent([[884, 233], [883.2, 226]], d + 1.4, 0.55);
  }); // prettier-ignore
  k.tank(905, 208.8, d + 1.1, 1.2, 1.8).tank(901.8, 209.4, d + 1.1, 1.2, 1.8).chiller(897.6, 210.2, d + 1.1, { a: NORTH, L: 5, W: 2, H: 1.8 }); // prettier-ignore
  k.dish(966, 160, d + 0.14, 1.6)
    .dish(970, 160, d + 0.14, 1.3)
    .mast(979, 163, d, 9, { beacon: false })
    .stairHut(934, 152.6, d + 0.14, { a, L: 4 });
  for (const [x, y] of [[941, 212], [968, 166], [925, 216], [888, 236], [935, 157], [993, 262], [912, 240], [958, 207]]) k.lamp(x, y, d + 3.2, { color: 0xffd6a0, size: 0.18, power: 1.6 }).pole(x, y, d, 3.2, 0.05).glow(x, y, 7, 0xffd6a0, 0.9, d + 0.2); // prettier-ignore
}
// ---- vents and hatches, along the edges of the planes rather than on them ----
function small(k, d, BODY, LENS_P) {
  const keep = PLANES.flatMap(([p]) => {
    if (!Array.isArray(p[0])) return [[p[0], p[1], max(p[2], p[3]) * 0.5]];
    const n = p.length;
    return [[p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n, 9]];
  });
  keep.push([917, 225, 13], [949, 228, 9], [972, 225, 14], [952, 216, 9], [966, 216, 9], [948, 189, 4], [948, 203, 4], [985, 178, 7], [985, 190, 7], [931, 231, 10], [936, 220, 6], [976, 179, 9], [928, 178, 20], [885, 244, 14], [900, 240, 12], [931, 216, 6]); // prettier-ignore
  keep.push([926, 271, 9], [944, 268, 10], [962, 267, 10], [980, 263, 11], [984, 214, 7], [890, 291, 13], [901, 288, 13], [913, 286, 13], [902.6, 262, 17.5], [872, 265, 8], [940, 200, 3], [941, 190, 3], [940, 210, 3], [941, 220, 3]); // prettier-ignore
  for (const [x, y] of LENS_P) keep.push([x, y, 4]);
  for (let x = 920; x < 996; x += 9) keep.push([x, 252, 10]);
  scatter([...BODY.slice(0, 1), ...BODY.slice(1, 7), [998, 275], [933, 284], [929, 294.4], ...BODY.slice(11)], 70, keep, 5, (x, y, r) => {
    k.part(r.pick(['mushroom', 'mushroom', 'turbine', 'hatch', 'grilleBox']), x, y, d, { a: TILT, s: r.in(0.9, 1.5), color: r.pick([0xe4e2da, 0xdedcd4, 0xb9bcb8]) });
    return 2.4;
  }, 6.2); // prettier-ignore
}
