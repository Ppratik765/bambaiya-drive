// The square on Ratchadamri Road: a raised stone terrace in front of the glass wall, pavilions, a stage, a tree of lights and two shrines.
import { line, run, band, slab, sheet, TILT, cos, sin, PI, hypot, lerp } from './lib.js';
import { edge } from './mall.js';
import { crowds } from './crowd.js';
import { SHOPS } from '../sign.js';
const H0 = 0.34; // height of the terrace
export function plaza(k) {
  for (const id of [395, 437, 744, 749, 955, 1282]) k.take(id);
  k.step(() => terrace(k));
  k.step(() => stage(k));
  k.step(() => kiosks(k));
  k.step(() => shrines(k));
  k.step(crowds);
}
const A = PI / 2 - 0.137, // along the road, northwards
  out = (y, d) => [edge(y) + d, y - 0.13 * d];
function terrace(k) {
  const P = [...run(8, (t) => out(lerp(122, 277, t), 22 - 4 * t)), ...run(8, (t) => out(lerp(277, 122, t), 6.4))]; // prettier-ignore
  k.flat(P, H0, 'cw-plaza', { a: A });
  // bands of dark granite across the square, small lights let into the floor along them, pools of light from the masts
  for (let i = 0; i < 17; i++) {
    const y = 126.6 + i * 9.4,
      o = (d) => 22 - 4 * ((y - 122) / 155) - d;
    if (y > 276) break;
    k.flat([out(y, 6.5), out(y, o(0.4)), out(y + 0.7, o(0.4)), out(y + 0.7, 6.5)], H0 + 0.02, 'cw-plaza', { a: A, tint: [0.34, 0.35, 0.37] }); // prettier-ignore
    for (let j = 0; j < 4; j++)
      k.lamp(...out(y + 0.35, 8 + j * 3.1), H0 + 0.06, { color: j % 2 ? 0xffe2b8 : 0xdcecff, size: 0.16, power: 2.2 });
    k.glow(...out(y + 4.8, 13.5), 8.5, 0xffe0b4, 1.5, H0 + 0.05);
  }
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xb5b0a4, k.H.stone);
    band(b, P, 0.02, 0.5, H0 - 0.02, { closed: true, under: false });
    // two broad steps along the pavement and a line of light under the upper one
    band(b, P.slice(0, 9).map(([x, y]) => [x + 0.5, y]), 0.02, 0.7, 0.16, { under: false }); // prettier-ignore
    b.ink(0xffd9a4, k.H.neon);
    band(b, P.slice(0, 9).map(([x, y]) => [x + 0.27, y]), 0.2, 0.06, 0.08, { inner: false, under: false }); // prettier-ignore
  });
  // trees in round stone tubs, with small lamps wound round their trunks
  for (let i = 0; i < 13; i++) {
    const y = 128 + i * 11.8;
    if (Math.abs(y - 246) < 9 || Math.abs(y - 158) < 11) continue;
    const [x, z] = out(y, 18.6);
    k.solid((b) => {
      b.at(x, z, 0, H0).ink(0xc7c2b6, k.H.stone).loft([[1.5, 0], [1.6, 0.5], [1.35, 0.5], [1.3, 0.35]], 20);
      b.ink(0x5a4630, k.H.plain).loft([[1.3, 0.42], [0, 0.44]], 14);
    }); // prettier-ignore
    k.tree(x, z, H0 + 0.4, 6.4 + (i % 3) * 0.9);
    for (let j = 0; j < 12; j++)
      k.lamp(x + cos(j * 1.9) * (0.35 + j * 0.13), z + sin(j * 1.9) * (0.35 + j * 0.13), H0 + 1 + j * 0.42, {
        color: 0xffc880,
        size: 0.1,
        power: 1.5,
      });
  }
  // rows of small lamps from the wall to masts at the edge of the square
  for (let i = 0; i < 12; i++) {
    const y = 131 + i * 9.4;
    if (Math.abs(y - 158) < 12) continue;
    const p = out(y, 1.2),
      q = out(y + 4, 20.4);
    k.bulbs([...p, 10.2], [...q, 7], { n: 20, sag: 1.3, size: 0.12 });
    k.pole(...q, H0, 6.8, 0.07);
  }
  // benches
  k.solid((b) => {
    for (let i = 0; i < 16; i++) {
      const y = 126 + i * 9.4;
      if (Math.abs(y - 246) < 9 || Math.abs(y - 158) < 11) continue;
      const [x, z] = out(y, 15.6);
      b.at(x, z, A, H0).ink(0xa9793f, k.H.plain).box(0, 0.4, 0, 2.6, 0.09, 0.6).ink(0x565b5e, k.H.steel).box(-1, 0, 0, 0.12, 0.4, 0.5).box(1, 0, 0, 0.12, 0.4, 0.5); // prettier-ignore
    }
  });
  // ---- the tree of lights: rings of lamps on a steel cone, a star on top ----
  const [cx, cy] = out(268, 13);
  k.solid((b) => {
    b.at(cx, cy, 0, H0).ink(0x3a4043, k.H.steel).loft([[0.35, 0], [0.12, 21]], 10);
    b.ink(0xc5bfb1, k.H.stone).loft([[5.6, 0], [5.6, 0.55], [5.2, 0.6], [0, 0.6]], 32);
    b.ink(0x2f5a34, k.H.bed);
    for (let i = 0; i < 9; i++) b.loft([[4.6 - i * 0.48, 1.2 + i * 2.1], [3.5 - i * 0.4, 2.4 + i * 2.1], [2.2 - i * 0.24, 3.6 + i * 2.1]], 18);
    b.ink(0xffd070, k.H.neon);
    for (let i = 0; i < 9; i++) band(b, k.U.circle(cx, cy, 4.62 - i * 0.48, 20).map(([x, y]) => [x - cx, y - cy]), 1.1 + i * 2.1, 0.1, 0.12, { closed: true, inner: false });
    b.ink(0xffe9a0, k.H.lamp);
    for (let i = 0; i < 5; i++) b.rod([0, 21.6, 0], [cos(i * 1.2566 + 0.3) * 0.2, 21.6 + sin(i * 1.2566 + 0.314) * 1.3, cos(i * 1.2566 + 0.314) * 1.3], 0.22, 0.03, 4);
  }); // prettier-ignore
  for (let i = 0; i < 130; i++) {
    const t = i / 130,
      a = i * 2.399;
    k.lamp(cx + cos(a) * 4.75 * (1 - t * 0.93), cy + sin(a) * 4.75 * (1 - t * 0.93), H0 + 1.4 + t * 19, { color: [0xffd27a, 0xff5a44, 0x8fd8ff, 0xffe9c0][i % 4], size: 0.17, power: 2 }); // prettier-ignore
  }
  k.lamp(cx, cy, 22.4, { color: 0xffe4a0, size: 0.8, power: 3 }).glow(cx, cy, 11, 0xffc070, 2.2, H0 + 0.05);
}
// ---- the stage: a platform under a truss with a screen at its back, rows of lamps and two towers of loudspeakers ----
function stage(k) {
  const [x, y] = out(158, 12.6),
    a = A;
  k.solid((b) => {
    b.at(x, y, a, H0).ink(0x25282b, k.H.plain).box(0, 0, 0, 15, 1.1, 9);
    b.ink(0x3b4043, k.H.steel).box(0, 1.1, 0, 14.8, 0.05, 8.8);
    b.ink(0xffb45c, k.H.neon).box(0, 0.86, 4.52, 14.6, 0.09, 0.05);
    b.ink(0xb7bcbe, k.H.steel);
    const truss = (p, q) => {
      const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = hypot(...v), up = Math.abs(v[1]) > L * 0.7, s = 0.22;
      const c = up ? [[s, 0, s], [-s, 0, s], [-s, 0, -s], [s, 0, -s]] : Math.abs(v[0]) > Math.abs(v[2]) ? [[0, s, s], [0, s, -s], [0, -s, -s], [0, -s, s]] : [[s, s, 0], [s, -s, 0], [-s, -s, 0], [-s, s, 0]];
      const at = (t, o) => [p[0] + v[0] * t + o[0], p[1] + v[1] * t + o[1], p[2] + v[2] * t + o[2]];
      for (const o of c) b.rod(at(0, o), at(1, o), 0.035, 0.035, 4);
      const n = Math.round(L / 0.8);
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) b.rod(at(i / n, c[(i + j) % 4]), at((i + 1) / n, c[(i + j + 1) % 4]), 0.02, 0.02, 3);
    };
    for (const u of [-7.2, 7.2]) for (const w of [-4.2, 4.2]) truss([u, 0, w], [u, 8, w]);
    for (const w of [-4.2, 0, 4.2]) truss([-7.2, 8, w], [7.2, 8, w]);
    for (const u of [-7.2, 7.2]) truss([u, 8, -4.2], [u, 8, 4.2]);
    b.ink(0x17191b, k.H.plain);
    for (const u of [-8.8, 8.8]) for (let i = 0; i < 6; i++) b.box(u, 0.5 + i * 0.95, 3.4 - i * 0.05, 1.3, 0.9, 1);
    for (let i = 0; i < 9; i++) b.box(-6 + i * 1.5, 7.3, 4.2, 0.3, 0.42, 0.3);
    b.ink(0xffffff, k.H.lamp);
    for (let i = 0; i < 9; i++) b.box(-6 + i * 1.5, 7.24, 4.2, 0.24, 0.06, 0.24);
    b.ink(0xe9e6dc, k.H.sheet).quad(b.P(-7.4, 8.4, 4.5), b.P(7.4, 8.4, 4.5), b.P(7.4, 8.9, -4.5), b.P(-7.4, 8.9, -4.5), null, [[0, 0], [15, 0], [15, 9], [0, 9]]);
  }); // prettier-ignore
  const c = cos(a),
    s = sin(a),
    at = (u, w) => [x + c * u + s * w, y + s * u - c * w];
  k.screen({ path: [at(-6.4, -3.9), at(6.4, -3.9)], h: 2.2, high: 5.4, power: 0.8, seed: 0.522 });
  for (let i = 0; i < 9; i++)
    k.lamp(...at(-6 + i * 1.5, 4.3), H0 + 7.1, { color: [0xff4a6a, 0x5a8cff, 0xffd070][i % 3], size: 0.3, power: 3 });
  k.glow(...at(0, 1.5), 6, 0xffb0c8, 2, H0 + 1.2).glow(...at(0, 8), 7, 0x9ab4ff, 1.2, H0 + 0.05);
}
// ---- pavilions and stalls: pointed white tents, a glazed café and a row of kiosks ----
function kiosks(k) {
  const tent = k.prop('cw-tent', (b) => {
    b.ink(0xffffff, k.H.cloth);
    const c = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4], m = (t, r) => [lerp(p[0], q[0], t) * r, lerp(p[1], q[1], t) * r];
      const lv = [[1, 0.56], [0.55, 0.7], [0.22, 0.86], [0, 1]];
      for (let j = 0; j < 3; j++) {
        const A0 = m(0, lv[j][0]), A1 = m(1, lv[j][0]), B1 = m(1, lv[j + 1][0]), B0 = m(0, lv[j + 1][0]);
        b.quad(b.P(A0[0], lv[j][1], A0[1]), b.P(A1[0], lv[j][1], A1[1]), b.P(B1[0], lv[j + 1][1], B1[1]), b.P(B0[0], lv[j + 1][1], B0[1]));
      }
      b.quad(b.P(p[0], 0.5, p[1]), b.P(q[0], 0.5, q[1]), b.P(q[0], 0.56, q[1]), b.P(p[0], 0.56, p[1]));
      b.ink(0xa7acad, k.H.steel).rod([p[0] * 0.97, 0, p[1] * 0.97], [p[0] * 0.97, 0.56, p[1] * 0.97], 0.012, 0.012, 5).ink(0xffffff, k.H.cloth);
    }
    // under it: a counter with trays of food, shelves behind, a menu board, stools, bare bulbs along the front. In metres, scaled to the tent
    const m = 1 / 5.4, h = 1 / 5.2, r = k.U.rnd(7),
      box = (x, y, z, w, t, d) => b.box(x * m, y * h, z * m, w * m, t * h, d * m),
      food = [0xb8442a, 0xe0a030, 0x6f8f3a, 0xd9cbb0, 0x8a3b2a, 0xe8d8a8, 0x4f7a4a, 0xc96a30];
    b.ink(0x7a5534, k.H.plain);
    box(0, 0, 0.75, 3.8, 0.9, 0.6);
    box(-2, 0, -0.35, 0.6, 0.9, 1.7);
    b.ink(0xffffff, k.H.cloth);
    box(0, 0.12, 1.07, 3.7, 0.74, 0.03);
    b.ink(0xd9d2c2, k.H.metal);
    box(0, 0.9, 0.78, 4, 0.05, 0.8);
    box(-2, 0.9, -0.35, 0.7, 0.05, 1.8);
    for (let i = 0; i < 9; i++) {
      b.ink(0xc7cbcb, k.H.steel);
      box(-1.7 + i * 0.42, 0.95, 0.72, 0.36, 0.08, 0.5);
      b.ink(food[i % 8], k.H.plain);
      box(-1.7 + i * 0.42, 1.0, 0.72, 0.31, 0.07 + r() * 0.05, 0.44);
    }
    // sneeze guard, pots and a parasol fridge
    b.ink(0xb9d3d6, k.H.glass);
    box(-0.4, 0.98, 1.08, 2.6, 0.34, 0.02);
    b.ink(0x9da3a4, k.H.steel);
    for (const z of [0.1, -0.4]) b.at(-2 * m, -z * m, 0, 0.95 * h).loft([[0.2 * m, 0], [0.22 * m, 0.24 * h], [0, 0.27 * h]], 10);
    b.at(0, 0, 0, 0).ink(0xe9ecec, k.H.metal);
    box(1.6, 0, -1.4, 0.75, 1.85, 0.65);
    b.ink(0x4a6f7c, k.H.lamp);
    box(1.6, 0.3, -1.06, 0.62, 1.4, 0.03);
    b.ink(0x5a4028, k.H.plain);
    for (const y of [0.5, 0.95, 1.4, 1.85]) box(-0.4, y, -1.5, 2.8, 0.04, 0.45);
    for (const x of [-1.8, -0.4, 1]) box(x, 0, -1.5, 0.05, 1.9, 0.45);
    for (let i = 0; i < 24; i++) {
      b.ink(food[Math.floor(r() * 8)], k.H.plain);
      box(-1.6 + (i % 8) * 0.34, 0.54 + Math.floor(i / 8) * 0.45, -1.48, 0.16 + r() * 0.12, 0.16 + r() * 0.16, 0.26);
    }
    b.ink(0x20262a, k.H.plain);
    box(1.75, 0, 1.4, 0.7, 1.25, 0.06);
    b.ink(0xe8dcc0, k.H.plain);
    for (let i = 0; i < 5; i++) box(1.7 - (i % 2) * 0.04, 0.35 + i * 0.16, 1.44, 0.46 - (i % 2) * 0.08, 0.05, 0.01);
    b.ink(0xc8402c, k.H.plain);
    for (let i = 0; i < 4; i++) b.at((-1.4 + i * 0.8) * m, -1.85 * m, 0, 0).loft([[0.15 * m, 0], [0.12 * m, 0.42 * h], [0.17 * m, 0.45 * h], [0, 0.46 * h]], 9);
    b.at(0, 0, 0, 0).ink(0xffd9a0, k.H.lamp);
    for (let i = 0; i < 5; i++) box(-1.8 + i * 0.9, 2.45, 1.7, 0.1, 0.14, 0.1);
  }, { range: 900 }); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const [x, y] = out(182 + i * 6.1, 10.4);
    tent(x, y, H0, { a: A, size: [5.4, 5.2, 5.4], color: [0xf4f1e8, 0xf4f1e8, 0xe8c9a0][i % 3] });
    k.glow(x, y, 4.6, 0xffcd8c, 1.5, H0 + 0.05);
    const s = SHOPS[(i * 9 + 3) % SHOPS.length];
    k.sign({ shop: s, at: [...out(182 + i * 6.1, 13.2), 2.5], a: A, w: 2.8, high: 0.55 });
  }
  for (let i = 0; i < 12; i++)
    k.part('parasol', ...out(181 + i * 3.1, 16 + (i % 2) * 0.8), H0, { color: [0xb8432f, 0xefe7d6, 0x2f5a50][i % 3], s: 0.8 });
  // the café in front of the southern hall
  k.style({ name: 'cw-cafe', from: 'cw-prow', bay: 2.4, floor: 3.6, slab: [0, 0], lit: 1.5 });
  const P = [[1000, 110], [1005.6, 109.3], [1007.6, 125.6], [1000.8, 126.5], [993.2, 127.4], [991.2, 111.1]]; // prettier-ignore
  k.tower(P, 0, 3.9, 'cw-cafe', { roof: { program: 'none', parapet: 0.35, surface: 'roof-deck', beacons: false }, seed: 0.3 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xefeee8, k.H.white);
    band(b, P, 3.7, 2.6, 0.45, { closed: true });
    b.ink(0xffd9a6, k.H.neon);
    band(b, P, 3.6, 0.3, 0.1, { closed: true, inner: false });
  });
  for (let i = 0; i < 5; i++) k.shrub(994 + (i % 3) * 4, 114 + Math.floor(i / 3) * 7 + (i % 2), 3.6, 1.2);
  // white canopies on slender columns that lead from the footbridge to the doors
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const walk = [[1010.4, 118], [1012, 131], [1007, 138.6], [1004.6, 143.4]]; // prettier-ignore
    b.ink(0xf0efe9, k.H.white);
    band(b, walk, 3.7, 4.2, 0.3);
    b.ink(0x9aa0a2, k.H.steel);
    for (const [x, y] of walk) for (const o of [-1.4, 1.4]) b.rod([x + o, 0, -y], [x + o, 3.7, -y], 0.09, 0.07, 6);
    // stair tower and lift at the end of the footbridge
    b.at(1025.7, 104.6, TILT, 0).ink(0xa9c2c6, k.H.pane).box(0, 0, 0, 4.6, 7.2, 5.4);
    b.ink(0xe9e8e3, k.H.white).box(0, 7.2, 0, 6, 0.35, 7).box(-2.4, 0, -2.8, 0.25, 7.2, 0.25).box(2.4, 0, -2.8, 0.25, 7.2, 0.25).box(-2.4, 0, 2.8, 0.25, 7.2, 0.25).box(2.4, 0, 2.8, 0.25, 7.2, 0.25);
    // bus shelter and information kiosk on the southern pavement
    b.at(926.6, 47.5, 0, 0).ink(0xe9e8e3, k.H.white).box(0, 3.2, 0, 4.8, 0.3, 5).ink(0x5d6366, k.H.steel).box(0, 0, 0, 1.6, 3.2, 1.6);
  }); // prettier-ignore
}
// ---- two shrines at the northern end: a red one with a stepped golden roof, a white one with a tiled roof ----
function shrines(k) {
  const H = k.H;
  k.solid((b) => {
    const steps = (r, n, h) => { for (let i = 0; i < n; i++) b.box(0, i * h, 0, r - i * 0.7, h, r - i * 0.7); };
    // red shrine: paved court with a low rail, plinth in three steps, four golden columns, five diminishing roofs and a spire
    b.at(1032, 359.6, TILT, 0).ink(0xcfc8ba, H.stone).box(0, 0, 0, 11, 0.28, 11);
    b.at(1032, 359.6, TILT, 0.28).ink(0x9d2a22, H.tile);
    steps(4.6, 3, 0.36);
    b.ink(0xc99a3a, H.gold);
    for (const u of [-1.1, 1.1]) for (const w of [-1.1, 1.1]) b.rod([u, 1.08, w], [u, 3.7, w], 0.14, 0.12, 10);
    b.box(0, 1.08, 0, 1.2, 0.5, 1.2).loft([[0.36, 1.58], [0.42, 1.9], [0.24, 2.3], [0.3, 2.6], [0.18, 2.95], [0.05, 3.25]], 12);
    for (let i = 0; i < 5; i++) {
      const r = 3.6 - i * 0.62, y = 3.7 + i * 0.58;
      b.ink(i % 2 ? 0xb03324 : 0xd1a03c, i % 2 ? H.tile : H.gold).box(0, y, 0, r, 0.2, r).box(0, y + 0.2, 0, r - 0.3, 0.38, r - 0.3, 0.72);
    }
    b.ink(0xd8ab46, H.gold).loft([[0.3, 6.6], [0.36, 6.9], [0.12, 7.5], [0.03, 8.9]], 10);
    // offerings: red roses, incense, candles
    b.ink(0xc2182c, H.cloth);
    for (let i = 0; i < 10; i++) b.box(-2.2 + (i % 5) * 1.1, 0, 3 + Math.floor(i / 5) * 0.8, 0.5, 0.42, 0.4);
    b.ink(0xffb860, H.lamp);
    for (let i = 0; i < 12; i++) b.box(-2.4 + i * 0.44, 0.72, 2.5, 0.07, 0.18, 0.07);
    // white shrine: a small open hall with a green and orange tiled roof in two tiers
    b.at(1034.3, 375, TILT, 0).ink(0xd8d3c8, H.stone).box(0, 0, 0, 9, 0.3, 8);
    b.at(1034.3, 375, TILT, 0.3).ink(0xeeeae0, H.stone);
    steps(4.4, 2, 0.4);
    b.ink(0xf1ede4, H.white);
    for (const u of [-1.3, 1.3]) for (const w of [-1.1, 1.1]) b.rod([u, 0.8, w], [u, 3.5, w], 0.16, 0.14, 10);
    b.ink(0xb98a36, H.gold).box(0, 0.8, 0, 1.3, 0.6, 1.1).loft([[0.5, 1.4], [0.56, 1.8], [0.36, 2.2], [0.34, 2.6], [0.2, 2.9], [0.06, 3.1]], 12);
    for (const [y, L, W, h, c] of [[3.5, 4.4, 3.8, 1.5, 0x3c6b46], [4.5, 3, 2.4, 1.6, 0xb7562a]]) {
      for (const s of [1, -1]) b.ink(c, H.tile).quad(b.P(-L / 2, y, (s * W) / 2), b.P(L / 2, y, (s * W) / 2), b.P(L / 2, y + h, 0), b.P(-L / 2, y + h, 0), null, [[0, 0], [L, 0], [L, 2.4], [0, 2.4]]);
      for (const s of [1, -1]) b.ink(0xcaa04a, H.gold).tri(b.P((s * L) / 2, y, W / 2), b.P((s * L) / 2, y, -W / 2), b.P((s * L) / 2, y + h, 0), null, [[0, 0], [W, 0], [W / 2, h]]);
      for (const s of [1, -1]) b.rod([(s * L) / 2, y + h - 0.05, 0], [s * (L / 2 + 0.15), y + h + 0.65, 0], 0.07, 0.02, 5);
    }
    b.ink(0xf2b22c, H.cloth);
    for (let i = 0; i < 8; i++) b.box(-1.9 + i * 0.54, 0.4, 2.3, 0.36, 0.36, 0.36);
    b.ink(0xffb860, H.lamp);
    for (let i = 0; i < 8; i++) b.box(-1.7 + i * 0.48, 0.8, 1.9, 0.07, 0.18, 0.07);
  }); // prettier-ignore
  k.fence([[1027, 354.6], [1037.4, 353.2], [1038.8, 363.8], [1028.4, 365.2]], 0.25, { H: 0.9, color: 0xb08a3a }); // prettier-ignore
  k.glow(1032, 359.6, 6.4, 0xffa850, 2.2, 0.32).glow(1034.3, 375, 5.6, 0xffb868, 1.8, 0.34);
  k.lamp(1032, 359.6, 3.2, { color: 0xffb45a, size: 0.4, power: 2 }).lamp(1034.3, 375, 3.2, {
    color: 0xffc070,
    size: 0.35,
    power: 1.8,
  });
  for (const [x, y] of [[1026, 351.6], [1027.6, 368.4], [1040.6, 366.6], [1029, 380.6]]) k.shrub(x, y, 0, 1.5); // prettier-ignore
}
