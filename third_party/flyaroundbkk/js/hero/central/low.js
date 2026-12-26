// The low parts west and south of the mall: restaurants under folded grey roofs, the glazed gallery beside them, the plant building in the
// lane and the low roof at the foot of the offices.
import { line, band, slab, sheet, scatter, TILT, PI, lerp, max } from './lib.js';
import { SHOPS } from '../sign.js';
export function low(k) {
  k.style({ name: 'gr-front', from: 'mall-glass', bay: 4.6, floor: 4.6, ground: 4.6, streetBay: 4.6, street: 'shop', corner: 0.3, crown: 0.8, wall: 0x57534c, trim: 0x2c2f31, glass: 0x33464c, warm: 0.92, lit: 1.3 }); // prettier-ignore
  k.style({ name: 'gr-roof', mat: 'membrane', wall: 0xe6e5df, dirt: 0.22 });
  k.style({ name: 'cw-footroof', mat: 'sheet', wall: 0xc9c8c1, dirt: 0.35 });
  k.style({ name: 'cw-yard', from: 'carpark', bay: 5.2, floor: 5.4, wall: 0xc8c5bb, side: 0.5, sill: 0.4, head: 1, glass: 0x181c1e, ground: 0, street: 'none', night: 'dark', room: 'none' }); // prettier-ignore
  k.step(() => groove(k));
  k.step(() => plantHouse(k));
}
function groove(k) {
  const W = [[778.6, 82], [780.9, 78.3], [823.5, 72.6], [825.8, 73.5], [827, 75.4], [828.7, 87], [832.6, 113.5], [834.2, 125.2], [787.4, 131.2], [784.9, 128.9]], // prettier-ignore
    E = [[831.8, 86.5], [829.7, 70.9], [831.9, 67.6], [866.4, 63], [880.4, 61.1], [887.6, 61.4], [887.8, 80], [890.6, 91], [890.9, 119.5], [867.6, 122.4], [837.4, 126.4]], // prettier-ignore
    G = [[891.4, 96.4], [902.6, 96.2], [904.4, 101.8], [906.4, 117.2], [893.2, 118.8]], // prettier-ignore
    dW = 8.2,
    dE = 7.6;
  k.tower(W, 0, dW + 0.8, 'gr-front', { seed: 0.3, roof: { program: 'none', parapet: 0.8, surface: 'gr-roof', beacons: false } });
  k.tower(E, 0, dE + 0.8, 'gr-front', { seed: 0.6, roof: { program: 'none', parapet: 0.8, surface: 'gr-roof', beacons: false } });
  k.tower(G, 0, 10.6, 'cw-prow', { seed: 0.7, roof: { program: 'none', parapet: 0.5, surface: 'cw-metalroof', beacons: false } });
  k.skylight([[894.6, 99.4], [900.6, 98.8], [903.4, 115], [896.4, 115.8]], 10.2, { H: 1.4 }); // prettier-ignore
  // grey metal roofs let into the white ones: each a plane of standing seams, tilted a little, inside a white kerb. heights above the deck
  const plane = (P, d, rise, a, tint) => {
    const [x, y, r] = rise, // rises towards the north-east by x and y metres for every metre, r at its first corner
      Q = P.map((p) => [...p, d + max(0.35, r + (p[0] - P[0][0]) * x + (p[1] - P[0][1]) * y)]);
    k.slope(Q, 'cw-metalroof', { a, tint });
    k.solid((b) => {
      b.at(0, 0, 0, 0);
      Q.forEach((p, i) => {
        const q = Q[(i + 1) % Q.length];
        b.ink(0xe9e7df, k.H.white).quad(b.P(p[0], d - 0.1, -p[1]), b.P(q[0], d - 0.1, -q[1]), b.P(q[0], q[2], -q[1]), b.P(p[0], p[2], -p[1])); // prettier-ignore
        b.rod([p[0], p[2], -p[1]], [q[0], q[2], -q[1]], 0.22, 0.22, 4);
      });
    });
  };
  plane([[787.1, 103.5], [810.1, 101.7], [812.3, 117], [789.4, 117.6]], dW, [0.055, 0, 0.4], TILT, [0.95, 0.95, 0.95]); // prettier-ignore
  plane([[810.4, 101.9], [812.2, 101.2], [814.8, 113.4], [812.6, 117]], dW, [-0.3, 0, 1.6], TILT, [0.55, 0.57, 0.58]); // prettier-ignore
  plane([[820.2, 113.2], [839.7, 105.6], [841.6, 124.2], [826.2, 126.6]], dW, [0, -0.05, 1.7], TILT + PI / 2, [1.02, 1.02, 1.02]); // prettier-ignore
  plane([[857.7, 78.9], [869.4, 77.8], [873.3, 99.4], [862.7, 99.7]], dE, [0, 0.05, 0.4], TILT, [1.05, 1.05, 1.05]); // prettier-ignore
  k.flat([[836.4, 74], [839.7, 71.6], [841.8, 75.4], [845.1, 102.3], [840.2, 102.6]], dE + 0.1, 'cw-greyroof'); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    // rotated roof light of five panes in a broad white frame; the lamps of the court below show through it after dark
    const S = [[812.3, 100.8], [833.9, 92], [839.3, 105.1], [815.7, 113.2]], // prettier-ignore
      y = (t) => dW + 1.1 + t * 1.5,
      at = (t, r) => [lerp(lerp(S[0][0], S[1][0], t), lerp(S[3][0], S[2][0], t), r), lerp(lerp(S[0][1], S[1][1], t), lerp(S[3][1], S[2][1], t), r)],
      quad = (t0, t1, r0, r1, o) => b.quad(...[[t0, r0], [t1, r0], [t1, r1], [t0, r1]].map(([t, r]) => b.P(at(t, r)[0], y(t) + o, -at(t, r)[1])));
    for (let i = 0; i < 5; i++) {
      b.ink(i ? 0x8d8678 : 0x2b3033, i ? k.H.lamp : k.H.glass);
      quad(i / 5, (i + 1) / 5, 0, 1, 0);
      for (let j = 1; j < 4; j++) b.ink(0xb9bfbf, k.H.steel).rod([at(i / 5, j / 4)[0], y(i / 5) + 0.05, -at(i / 5, j / 4)[1]], [at((i + 1) / 5, j / 4)[0], y((i + 1) / 5) + 0.05, -at((i + 1) / 5, j / 4)[1]], 0.05, 0.05, 4);
    }
    b.ink(0xf2f0e9, k.H.white);
    for (let i = 0; i <= 5; i++) quad(i / 5 - (i ? 0.012 : 0.03), i / 5 + (i < 5 ? 0.012 : 0.03), -0.05, 1.05, 0.14);
    quad(0, 1, -0.07, 0, 0.16);
    quad(0, 1, 1, 1.07, 0.16);
    S.forEach((p, i) => {
      const q = S[(i + 1) % 4], h = [y(0), y(1), y(1), y(0)];
      b.quad(b.P(p[0], dW - 0.1, -p[1]), b.P(q[0], dW - 0.1, -q[1]), b.P(q[0], h[(i + 1) % 4] + 0.14, -q[1]), b.P(p[0], h[i] + 0.14, -p[1]));
    });
    // stair well behind it, open to the sky
    b.ink(0x22272a, k.H.plain);
    sheet(b, [[811.8, 120.4], [821.7, 119.7], [825.3, 128], [808.6, 128]], dW + 0.12);
    b.ink(0x5a6062, k.H.concrete);
    for (let i = 0; i < 9; i++) b.at(816 + i * 0.72, 124.2 + i * 0.1, TILT, dW + 0.1).box(0, 0, 0, 0.62, 0.12 + i * 0.1, 4.6);
    b.at(0, 0, 0, 0).ink(0xf2f0e9, k.H.white);
    band(b, [[811.8, 120.4], [821.7, 119.7], [825.3, 128], [808.6, 128]], dW, 0.45, 1, { closed: true });
    // the pointed roof light on the eastern part
    const A = [[862.9, 100], [873.3, 99.7], [873.9, 110.4], [869.7, 115.8]];
    b.ink(0x45535a, k.H.glass);
    sheet(b, A, dE + 0.95);
    b.ink(0xf2f0e9, k.H.white);
    band(b, A, dE, 0.6, 1.15, { closed: true });
    for (let i = 1; i < 5; i++) band(b, [[lerp(A[0][0], A[3][0], i / 5), lerp(A[0][1], A[3][1], i / 5)], [lerp(A[1][0], A[2][0], i / 5), lerp(A[1][1], A[2][1], i / 5)]], dE + 0.9, 0.12, 0.2);
    // white hut beside the planting
    b.at(848.2, 104.8, TILT, dE).box(0, 0, 0, 7, 2.9, 9).ink(0xd8d6ce, k.H.white).box(0, 2.9, 0, 7.3, 0.2, 9.3);
    // folded canopy along the southern pavement
    b.at(0, 0, 0, 0).ink(0xc9c5ba, k.H.white);
    band(b, [[783, 76.6], [796, 74.6], [809, 73.2], [822.5, 71.2]], (i) => 4.5 + (i % 2) * 0.6, 3.2, 0.3);
    band(b, [[832.5, 65.8], [845, 64.2], [856, 62.8], [868, 61.2], [881, 59.6]], (i) => 4.4 + (i % 2) * 0.6, 3.2, 0.3);
    b.ink(0xffc98a, k.H.neon);
    band(b, [[782.6, 77.6], [823, 72]], 4.34, 0.14, 0.12, { inner: false });
    band(b, [[832, 66.9], [881, 60.5]], 4.24, 0.14, 0.12, { inner: false });
  }); // prettier-ignore
  k.garden([[790, 118.6], [800.2, 118.6], [800.2, 128.6], [790.8, 128.6]], dW + 0.1, { trees: 0.04, shrubs: 0.4, seed: 0.5, tall: [2.5, 4.5] }); // prettier-ignore
  k.garden([[842.6, 110.9], [853.4, 110.2], [854, 121.4], [843.2, 121.6]], dE + 0.1, { trees: 0.05, shrubs: 0.42, seed: 0.62, tall: [2.5, 5] }); // prettier-ignore
  k.fence([[789.8, 118.2], [800.6, 118.2], [800.6, 129], [790.6, 129]], dW, { H: 0.7 }); // prettier-ignore
  // terrace of timber with parasols and strings of lamps
  const T = [[793.9, 84.4], [808.2, 82.8], [809.1, 93.4], [795, 95.2]]; // prettier-ignore
  k.flat(T, dW + 0.12, 'roof-deck', { a: TILT, tint: [1.05, 1.15, 1.25] }).fence([...T, T[0]], dW, { glass: true });
  for (let i = 0; i < 6; i++)
    k.part('parasol', 797.2 + (i % 3) * 4.4, 86.6 + Math.floor(i / 3) * 4.8 - (i % 3) * 0.6, dW + 0.1, {
      color: [0xc9502e, 0xe9e0cc][i % 2],
      s: 0.95,
    });
  k.bulbs([T[0][0], T[0][1], dW + 3.6], [T[2][0], T[2][1], dW + 3.6], { n: 16, sag: 0.5 }).bulbs(
    [T[1][0], T[1][1], dW + 3.6],
    [T[3][0], T[3][1], dW + 3.6],
    { n: 16, sag: 0.5 },
  );
  for (const p of T) k.pole(p[0], p[1], dW, 3.7, 0.05);
  k.glow(801.6, 89, 9, 0xffb566, 1.4, dW + 0.2);
  // what little plant there is stands along the back, against the offices
  k.chiller(880, 113.6, dE, { a: TILT, L: 6, W: 2, H: 2 }).chiller(872.6, 116.6, dE, { a: TILT, L: 5, W: 2, H: 2 });
  k.duct([[876, 110.6], [886, 109.2]], dE, { w: 0.9 }).stairHut(884, 92, dE, { a: TILT }).stairHut(831.4, 118.4, dW, { a: TILT }); // prettier-ignore
  for (const [P, d, s] of [[W, dW, 3], [E, dE, 5]]) scatter(P, 10, [[798, 109, 15], [831, 99, 17], [801, 89, 10], [827, 117, 14], [866, 88, 13], [868, 106, 9], [849, 112, 12], [840, 88, 7]], s, (x, y, r) => {
      k.part(r.pick(['mushroom', 'hatch', 'turbine']), x, y, d, { a: TILT, s: r.in(0.8, 1.1), color: 0xe4e2da });
      return 2;
    }, 1.4); // prettier-ignore
  const sW = line([782.6, 78], [823.5, 72.6]),
    sE = line([832, 67.6], [887, 60.4]);
  for (let i = 0; i < 9; i++) {
    const f = i < 4 ? sW : sE,
      u = i < 4 ? 5 + i * 10 : 5 + (i - 4) * 11,
      s = SHOPS[(i * 5 + 8) % SHOPS.length];
    k.sign({ shop: s, at: [...f(u, 0.12), 5.4], a: f.a, w: 5.2, high: 1.3, glow: 0.5, style: i % 2 ? 'letters' : 'lightbox' });
  }
  k.sign({ style: 'letters', text: 'GARDEN LANE', at: [...sW(20, 0.2), 6.9], a: sW.a, w: 12, high: 1.6, color: 0xffd9a0 });
  // ---- low roof at the foot of the office tower, with three dark hatches ----
  const S = [[788.1, 131.6], [834.2, 125.4], [852, 123.2], [854, 138.6], [790, 147.2]]; // prettier-ignore
  k.tower(S, 0, 10.6, 'cw-base', {
    seed: 0.44,
    roof: { program: 'none', parapet: 0.7, surface: 'cw-footroof', beacons: false },
  });
  k.solid((b) => {
    for (const [x, y] of [
      [810.6, 141.2],
      [820.3, 139.4],
      [830, 138],
    ]) {
      b.at(x, y, TILT, 9.9).ink(0xb7b4ab, k.H.concrete).box(0, 0, 0, 4.6, 1, 4);
      b.ink(0x0d1012, k.H.mirror).box(0, 1, 0, 3.7, 0.06, 3);
    }
    b.at(839.6, 136.7, TILT, 9.9).ink(0x8e9394, k.H.grille).box(0, 0, 0, 5, 1.2, 4);
  });
  k.stairHut(797, 136, 9.9, { a: TILT }).pipes(
    [
      [800, 134.6],
      [846, 128.4],
    ],
    9.9,
    { w: 0.7 },
  );
}
// ---- the plant building in the western lane: a long shape with round ends, its deck sunk behind a stepped white rim ----
function plantHouse(k) {
  const P = [[768.95, 207.39], [766.91, 204.81], [756.42, 143.48], [756.91, 140.24], [758.48, 137.36], [760.95, 135.17], [764.01, 133.97], [767.31, 133.88], [770.91, 135.18], [773.37, 137.36], [774.49, 140.17], [784.57, 202.28], [783.35, 205.32], [781.15, 207.77], [778.25, 209.32], [774.98, 209.78], [771.75, 209.11]], // prettier-ignore
    f = line([765.4, 140.4], [775.6, 203.6]), // its long axis, south to north
    d = 6.2, // its shadow in the photo is that of a building 8 to 9 m high
    top = 8.5,
    I = k.U.inset(P, 3);
  k.wall(P, 0, top - 0.9, 'cw-yard', { closed: true, seed: 0.4 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xe7e4da, k.H.white);
    band(b, k.U.inset(P, 0.7), top - 1.1, 1.9, 1.1, { closed: true });
    b.ink(0xd5d2c7, k.H.white);
    band(b, k.U.inset(P, 2.2), top - 1.6, 1.8, 0.9, { closed: true });
  });
  k.wall([...I].reverse(), d, top - 0.8, 'cc-stone', { closed: true, up: true, blank: true, relief: false });
  k.flat(I, d, 'roof-membrane');
  // white machines in pairs, three groups of them, slatted towards the east; a grey tank roof and small units farther north
  k.solid((b) => {
    for (const [u0, u1] of [[2, 16], [18.4, 31.4], [34.6, 42.4]])
      for (const o of [-2.9, 2.9]) {
        b.ink(0xf0eee6, k.H.white);
        slab(b, f, u0, u1, d, d + 2.5, o - 1.35, o + 1.35);
        b.ink(0x2b2f31, k.H.grille);
        slab(b, f, u0 + 0.3, u1 - 0.3, d + 0.4, d + 2.1, o + 1.3, o + 1.42);
        for (let u = u0 + 1.2; u < u1 - 0.8; u += 1.9) slab(b, f, u, u + 0.5, d + 2.5, d + 2.56, o - 0.2, o + 1.2);
      }
    b.ink(0x9ca1a2, k.H.metal);
    slab(b, f, 45, 55.4, d, d + 1.8, -5.4, 0.2);
    b.ink(0xf0eee6, k.H.white);
    for (let i = 0; i < 6; i++) slab(b, f, 44 + i * 2.6, 45.6 + i * 2.6, d, d + 1.4 + (i % 3) * 0.4, 1.8 + (i % 2), 3.6 + (i % 2));
  }); // prettier-ignore
  k.pipes([f(3, 0), f(43, 0)], d, { w: 1.2 })
    .tank(...f(58.4, -1.6), d, 1.1, 1.9)
    .tank(...f(58.4, 1.4), d, 1.1, 1.9);
  for (let i = 0; i < 4; i++)
    k.lamp(...f(8 + i * 15, 0), d + 2.6, { color: 0xe2ecff, size: 0.16, power: 1.3 }).glow(
      ...f(8 + i * 15, 0),
      5,
      0xd4e4ff,
      0.6,
      d + 0.2,
    );
}
