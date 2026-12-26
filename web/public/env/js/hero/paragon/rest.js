// The quiet neighbours: a white block with a landing pad, a school round two covered courts, the yard behind the old mall.
import { band, face, lerp, pot, shift, slab } from './common.js';
const { PI } = Math;

export function* rest(k) {
  whiteBlock(k);
  yield;
  school(k);
  yield;
  yard(k);
  yield;
  sheds(k);
  pavilions(k);
}

function whiteBlock(k) {
  k.take(88);
  k.style({ name: 'pg-crate', from: 'block-grid', relief: { ac: 0.05, cage: 0, drain: 0, awning: 0 }, bay: 3.1, floor: 3.5, side: 0.72, sill: 1, head: 0.5, recess: 0.9, panes: [2, 1], wall: 0xe4e2da, trim: 0xf0eee7, corner: 1.2, crown: 1, street: 'none', night: 'office', lit: 0.3, dirt: 0.45, balcony: 0, rail: 'none' }); // prettier-ignore
  k.style({ name: 'pg-darkside', from: 'office-bands', bay: 3, floor: 3.5, wall: 0x6d7072, glass: 0x20282d, trim: 0x8a8d8e, street: 'none', lit: 0.3, crown: 1, corner: 0.6 }); // prettier-ignore
  const T = [[113.8, 312.6], [139.6, 309], [143.4, 336.4], [117.6, 340]], // prettier-ignore
    a = -0.138;
  k.tower(T, 0, 59, 'pg-crate', { styles: { 2: 'pg-darkside' }, seed: 0.3, roof: { program: 'none', parapet: 1.6, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  const c = lerp(T[0], T[2], 0.5),
    pad = k.U.rect(...c, 21, 22.6, a);
  k.tower(pad, 57.4, 60.4, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.12, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.helipad(...c, 60.4, 6.4, { a });
  for (const p of k.U.inset(pad, 0.4)) k.beacon(...p, 60.8, { period: 2.2, power: 2.6 });
  k.solid((b) => {
    b.ink(0xf0eee7, k.H.white);
    band(b, T, 58.2, 59.5, 0.5, 0.2, true);
    // open white frame that runs round the landing pad
    const O = shift([T[3], ...T, T[0]], -1.1).slice(1, -1);
    for (let i = 0; i < 4; i++) {
      const f = face(O[i], O[(i + 1) % 4]);
      for (let u = 0; u < f.L; u += 3.2) slab(b, f, u, u + 0.3, 57.4, 60.2, 0.15, 0.15);
    }
  });
  // lower steps on the west and the south, lift tower, white annexe
  k.tower([[104.4, 309], [113.6, 307.6], [117.8, 342.4], [108.8, 343.6]], 0, 45, 'pg-crate', { seed: 0.34, roof: { program: 'condo', parapet: 1, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.tower([[106.6, 299.4], [138.4, 295], [139.6, 309], [113.8, 312.6], [108, 313]], 0, 50, 'pg-crate', { seed: 0.36, roof: { program: 'none', parapet: 1.2, surface: 'roof-gravel', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.chiller(113 + i * 4.2, 304.2 - i * 0.58, 48.8, { a: a + PI / 2, L: 7, W: 2.1 });
  k.tower([[138.4, 295], [150.6, 293.4], [152, 304.6], [139.8, 306.2]], 0, 47, 'pg-crate', { blind: [1], seed: 0.38, roof: { program: 'none', parapet: 0.8, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower([[108.6, 341.6], [147, 336], [147.7, 344.1], [109.6, 349.2]], 0, 14, 'pg-crate', { seed: 0.4, roof: { program: 'office', parapet: 1, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.tower(k.U.rect(121.4, 340.8, 7, 5, a), 14, 63, 'blank-plaster', { blank: true, up: true, tint: [1.2, 1.2, 1.18], roof: { program: 'none', parapet: 0.5, surface: 'roof-white', beacons: false } }); // prettier-ignore
}

function school(k) {
  k.take(61);
  k.style({ name: 'pg-school', from: 'block-grid', relief: { ac: 0.12, cage: 0, awning: 0 }, bay: 3.6, floor: 3.7, side: 0.35, sill: 1, head: 0.4, recess: 1.4, wall: 0xd9d2c4, trim: 0xb7a48f, slab: [0.4, 0.5], rail: 'solid', balcony: 1.2, street: 'arcade', ground: 4.2, streetBay: 3.6, night: 'office', lit: 0.22, crown: 0.4, corner: 0.4, dirt: 0.4 }); // prettier-ignore
  k.style({ name: 'pg-tin', from: 'roof-sheet', wall: 0xc79a86, dirt: 0.35 });
  const P = [[570.4, 248.5], [607.7, 242.7], [614.1, 282.2], [618.9, 311.9], [580.9, 317.5]], // prettier-ignore
    h = 19.6,
    I = [[579, 257.6], [599.6, 254.4], [604.6, 282.4], [608.2, 304.2], [587.6, 307.4]], // prettier-ignore
    n = P.length;
  k.tower(P, 0, h, 'pg-school', { seed: 0.2, roof: false });
  // roofs fall outwards from an inner ridge, sheet in two shades
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    k.slope([[...shiftOut(P, i, 0.9), h - 0.1], [...shiftOut(P, j, 0.9), h - 0.1], [...I[j], h + 2.4], [...I[i], h + 2.4]], 'pg-tin', { a: Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]), tint: i % 2 ? [1.12, 1.16, 1.18] : [1, 1, 1], seed: 0.1 * i }); // prettier-ignore
  }
  k.wall([...I].reverse(), h - 5, h + 2.4, 'pg-school', { closed: true, up: true, seed: 0.3 });
  k.flat(I, h - 5, 'roof-screed');
  // stretched white covers over the two courts
  for (const [x, y] of [
    [590.4, 268.6],
    [597, 293.4],
  ]) {
    const a = 1.41,
      L = 19,
      W = 14.6,
      m = 10,
      z = (u, v) => h - 1.6 + 5.2 * (1 - Math.abs(u) ** 3.2) * (1 - Math.abs(v) ** 3.2);
    k.solid((b) => {
      b.at(x, y, a, 0).ink(0xf4f3ee, k.H.white);
      const at = (i, j) => {
        const u = (i / m) * 2 - 1,
          v = (j / m) * 2 - 1,
          s = 1 - 0.06 * (u * u) * (v * v);
        return b.P((u * L * s) / 2, z(u, v), (v * W * s) / 2);
      };
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) b.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)); // prettier-ignore
      b.ink(0xc9ccca, k.H.steel);
      for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) b.box((i / 4 - 0.5) * L * 0.98, h - 5, (s * W) / 2 * 0.98, 0.25, 3.5, 0.25); // prettier-ignore
    });
  }
  k.tank(594, 281, h - 5, 1.2, 2.4).tank(597, 280.6, h - 5, 1.2, 2.4);
  for (let i = 0; i < 9; i++) k.part('vrf', ...lerp([585, 262], [588, 300], i / 8), h - 5, { a: 1.4, s: 1.1 });
}
const shiftOut = (P, i, d) => {
  const n = P.length,
    a = P[(i + n - 1) % n],
    b = P[(i + 1) % n];
  return shift([a, P[i], b], d)[1];
};

// service yard: two dark sheds, a red-earth court, a nursery garden, delivery bays
function yard(k) {
  k.take(24);
  const f = face([144.74, 239.72], [316.92, 211.3]),
    a = f.a,
    R = (u, w, L, W) => k.U.rect(...f.at(u, -w), L, W, a);
  k.flat([[322.06, 241.97], [149.87, 270.39], [144.74, 239.72], [316.92, 211.3]], 0.07, 'paving', { a, tint: [0.72, 0.7, 0.66], dirt: 0.7 }); // prettier-ignore
  const low = (u, w, L, W, h, o = {}) =>
    k.tower(R(u, w, L, W), 0, h, o.s || 'shed', { seed: u * 0.01, roof: { program: o.p || 'none', parapet: 0.5, surface: o.r || 'roof-dark', beacons: false } }); // prettier-ignore
  low(42, 17, 11, 15, 6.2, { r: 'roof-dark' });
  low(61, 19, 9, 12, 5.4, { r: 'roof-dark' });
  low(22, 15, 22, 18, 7, { s: 'block-grid', r: 'roof-screed', p: 'plain' });
  low(74, 14, 10, 16, 5, { r: 'roof-screed', p: 'small' });
  low(140, 9, 26, 8, 6, { s: 'block-grid', r: 'roof-screed', p: 'plain' });
  low(160, 20, 14, 10, 4.6, { r: 'roof-sheet' });
  k.flat(R(88, 14, 15, 22), 0.1, 'paving', { a, tint: [1.1, 0.66, 0.5] });
  k.flat(R(114, 16, 34, 24), 0.1, 'lawn', { a, tint: [0.7, 0.85, 0.6] });
  k.solid((b) => {
    b.ink(0xe6e4dc, k.H.white);
    band(b, [f.at(84, -4.6), f.at(133, -4.6)], 0, 2.6, 0.12, 0.12);
    band(b, [f.at(0, -29.6), f.at(174, -29.6)], 0, 2.8, 0.12, 0.12);
    // greenhouse frames
    b.ink(0xcfd4d2, k.H.steel);
    for (let i = 0; i < 9; i++) {
      const [x, y] = f.at(101 + i * 2.6, -22);
      b.at(x, y, a, 0).box(0, 0, -3.4, 0.12, 2.8, 0.12).box(0, 0, 3.4, 0.12, 2.8, 0.12).box(0, 2.8, 0, 0.12, 0.12, 6.9);
    }
  });
  const r = k.U.rnd(24);
  for (let i = 0; i < 46; i++) {
    const [x, y] = f.at(98 + r() * 32, -(5.6 + r() * 21));
    i % 5 ? k.shrub(x, y, 0.1, r.in(0.8, 1.9)) : k.tree(x, y, 0.1, r.in(3.5, 6.5));
  }
  for (let i = 0; i < 9; i++) pot(k, ...f.at(81.5 + (i % 3) * 5, -(5 + Math.floor(i / 3) * 8)), 0.1, 0.9, 2.4);
  for (let i = 0; i < 5; i++) k.lamp(...f.at(14 + i * 36, -2.4), 5, { color: 0xffe2b8, size: 0.3, power: 2.2 });
  for (let i = 0; i < 7; i++) k.glow(...f.at(14 + i * 24, -3), 7, 0xffe0b4, 0.6);
}

// white service pavilions between the wall and the forecourt
function pavilions(k) {
  k.style({ name: 'pg-pavilion', from: 'mall-glass', bay: 2.2, floor: 3.6, street: 'shutter', ground: 3.6, streetBay: 4.4, crown: 0.6, wall: 0xd9d5ca, trim: 0xeceae2, mat: 'plaster', side: 0.5, sill: 0.9 }); // prettier-ignore
  for (const [id, h] of [
    [1003, 5.2],
    [1197, 4],
    [1320, 4],
    [1261, 3.8],
  ]) {
    const P = k.U.ccw(k.take(id).foot);
    k.tower(P, 0, h, 'pg-pavilion', { street: true, roof: { program: h > 5 ? 'small' : 'none', parapet: 0.4, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  }
  for (let i = 0; i < 7; i++) k.tree(319 + (i % 2) * 2.6, 214 + i * 4.4, 0, 5 + (i % 3) * 1.6);
}

// long low roofs with white beams between dark panels, seen from above only
function sheds(k) {
  for (const [id, nx, ny, h] of [
    [302, 6, 2, 6.4],
    [303, 7, 2, 6.4],
    [490, 6, 1, 5.6],
  ]) {
    const b0 = k.take(id);
    if (!b0) continue;
    const q = k.U.box(b0.foot);
    k.tower(k.U.rect(q.x, q.y, q.L, q.W, q.a), 0, h, 'block-grid', { roof: { program: 'none', parapet: 0.35, surface: 'roof-dark', edge: 'coping', edgeTint: [1.4, 1.4, 1.36], beacons: false } }); // prettier-ignore
    k.solid((b) => {
      b.at(q.x, q.y, q.a, h - 0.4).ink(0xe9e7df, k.H.white);
      for (let i = 0; i <= nx; i++) b.box((i / nx - 0.5) * (q.L - 1.4), 0, 0, 1.3, 0.75, q.W);
      for (let j = 0; j <= ny; j++) b.box(0, 0, (j / ny - 0.5) * (q.W - 1.4), q.L, 0.75, 1.3);
    });
  }
}
