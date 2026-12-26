// Round the feet: the forecourt under the trunk, shops along the lane, the ramp to the car park, the cleared land to the north with its tin
// fence and scrub, and the strip where half the neighbourhood leaves its cars.
import { Vector3 } from 'three';
import { frame, prism } from './both.js';
import { F, portal } from './chang.js';
import { FORECOURT, LANE, SERVICE, VACANT, CARPARK } from './plan.js';
import { folk, bench, table, crowd as company } from '../silom/life.js';
import { SHOPS } from '../../hero/sign.js';
import { rnd, insideP, edgeDist, box } from '../../hero/util.js';
import { plant } from '../../trees.js';
import { walkway, crowd } from '../../mod/people.js';
const PAINT = [0xe8e8e4, 0xe8e8e4, 0xd0d3d4, 0x9ba0a3, 0x2a2d30, 0x2a2d30, 0x5a6066, 0x7d1f1c, 0x24364f, 0x8d8370, 0xd9b82c];
const CLOTHES = [0xd8d4cc, 0x3a4a66, 0xa83a34, 0xe0c060, 0x2f2f33, 0x6a8a7a, 0xc8a8b0, 0x88a0b8, 0xf0f0ea, 0xe07a28];
const PARK = frame(4005, 9085.5, -0.447);
const SHED = PARK.rect(84, 12, 101, 22);

export default function foot(t) {
  t.mass(SHED, 0, 4.6, 'el-blank', { roof: { program: 'none', parapet: 0, surface: 'roof-sheet', beacons: false } });
  t.solid((b) => ramp(b, t));
  t.fine(ground, gate, shops, lane, vacant, cars, tents);
}
// cars climb along the back wall to the first deck
function ramp(b, t) {
  const p = (u, v, y) => {
      const [x, z] = F(u, v);
      return new Vector3(x, y, -z);
    },
    [a, c, v0, v1, y] = [172, 128, 32.6, 38.4, 5.2],
    slope = (w0, w1, lo, hi, ink, m) => {
      b.at(0, 0).ink(ink, m);
      b.quad(p(c, w0, y + hi), p(a, w0, hi), p(a, w1, hi), p(c, w1, y + hi));
      b.quad(p(a, w0, hi), p(c, w0, y + hi), p(c, w0, y + lo), p(a, w0, lo));
      b.quad(p(c, w1, y + hi), p(a, w1, hi), p(a, w1, lo), p(c, w1, y + lo));
      b.quad(p(c, w0, y + lo), p(c, w1, y + lo), p(a, w1, lo), p(a, w0, lo));
    };
  slope(v0, v1, -0.35, 0.12, 0x8f8c84, t.near ? 19 : 0);
  if (!t.near) return;
  slope(v1 - 0.25, v1, -0.5, 1.05, 0xc9c2b4, 33);
  slope(v1 - 0.27, v1 + 0.02, 0.62, 0.86, 0xd8a83a, 33);
  prism(b.ink(0xc9c2b4, 33), F.rect(121, v0, c, v1), y - 0.4, y + 0.1);
  prism(b, F.rect(121, v1 - 0.25, c, v1), y, y + 1.1);
  for (let u = 124; u < 160; u += 7) b.at(...F(u, 35.6), F.a).ink(0xaaa69c, 19).box(0, 0, 0, 0.7, Math.min(y, ((a - u) / (a - c)) * y) - 0.3, 3.4); // prettier-ignore
}
function ground(k) {
  k.flat(FORECOURT, 0.14, 'el-stone', { a: 1.14 });
  k.flat(LANE, 0.1, 'el-tar');
  k.flat(SERVICE, 0.1, 'el-tar');
  k.flat(CARPARK, 0.1, 'el-tar', { dirt: 0.4 });
  k.flat(VACANT, 0.08, 'el-soil');
}
// the way in: letters on the yellow gate, planters, taxis' motorbikes, two carts under umbrellas
function gate(k) {
  const face = Math.atan2(-0.909, -0.4168), // direction along the front, the street on the right
    at = (a, o) => F(...portal(a, o)),
    r = rnd(2.7),
    on = (a, o, h, q) => ({ at: [...at(a, o), h], a: face, ...q }),
    man = folk(k);
  k.sign(on(0, 3.08, 13.2, { text: 'ตึกช้าง', w: 9, high: 2.7, style: 'letters', color: 0xffffff, depth: 0.3, out: 0.05 }));
  k.sign(on(0, 3.4, 10.4, { text: 'ELEPHANT TOWER', w: 9.6, high: 1.35, style: 'letters', color: 0xffffff, depth: 0.3, out: 0.05 })); // prettier-ignore
  k.wash(at(6, 3.3), at(-6, 3.3), 6.2, 11, { step: 2.4, out: 1, power: 1.5, color: 0xffd890 });
  k.glow(...at(0, 5), 8, 0xffe2b0, 1.8);
  for (const a of [-6, 0, 6]) k.lamp(...at(a, 5), 5.35, { color: 0xffe0b0, size: 0.35, power: 1.8 });
  // round planters keep cars off the paving
  const pot = k.prop('el-pot', (b) => b.ink(0xb9b1a2, k.H.clean).loft([[0.62, 0], [0.8, 0.62], [0.72, 0.62], [0.68, 0.5], [0.02, 0.5]], 14), { range: 260 }); // prettier-ignore
  for (const a of [-13, -10.5, 10.5, 13]) {
    const p = at(a, 5.5);
    pot(...p, 0.14, {});
    k.palm(...p, 0.6, r.in(3.4, 4.6));
    k.shrub(...p, 0.6, 0.8);
  }
  const sit = bench(k);
  for (const a of [-11.5, 11.5]) sit(...at(a, 3), 0.14, { a: face });
  // totem at the kerb
  const q = at(-13.5, 9.5);
  k.solid((b) => b.at(...q, face, 0.1).ink(0xd69a2c, 33).box(0, 0, 0, 2.6, 6.4, 0.5).ink(0xefece2, 33).box(0, 6.4, 0, 2.9, 0.25, 0.7)); // prettier-ignore
  for (const s of [0, Math.PI]) {
    k.sign({ text: 'ELEPHANT', th: 'ตึกช้าง', at: [...q, 3.6], a: face + s, out: 0.3, w: 2.3, high: 1.7, style: 'lightbox', bg: 0x2e2118, color: 0xffd98a, bright: 1.3 }); // prettier-ignore
  }
  // motorcycle taxis wait beside the gate, their riders in orange
  for (let i = 0; i < 7; i++) {
    const p = at(9 + i * 0.95, 9 + (i % 2) * 0.2);
    bike(k)(...p, 0.14, { a: face + 1.4 + r.in(-0.1, 0.1), color: r.pick([0x22252a, 0xa82218, 0x1f4b8a, 0xd8d8d4]) });
    if (i % 2) man(...at(9 + i * 0.95, 7.4), 0.14, { a: r() * 6, color: 0xe06a1c });
  }
  for (const [a, c] of [[-7.5, 0xc8402c], [-10.4, 0x2e7d5a], [15.6, 0xe2b53a]]) stall(k)(...at(a, 11), 0.14, { a: face, color: c }); // prettier-ignore
  for (let i = 0; i < 8; i++) man(...at(r.in(-12, 8), r.in(4.5, 10)), 0.14, { a: r() * 6.28, s: r.in(0.92, 1.05), color: r.pick(CLOTHES) }); // prettier-ignore
}
// motor scooter, 1.9 m; painted parts take the copy's colour
const bike = (k) =>
  k.prop('el-bike', (b) => {
    const { plain, metal, clean } = k.H;
    for (const x of [-0.6, 0.64]) {
      b.push().move(x, 0.28, -0.055).tilt(Math.PI / 2);
      b.ink(0x141517, plain).loft([[0.19, 0], [0.28, 0], [0.28, 0.11], [0.19, 0.11]], 14); // prettier-ignore
      b.ink(0x9a9fa2, metal).loft([[0.02, 0.03], [0.19, 0.03], [0.19, 0.08], [0.02, 0.08]], 14).pop(); // prettier-ignore
    }
    b.ink(0xffffff, metal).box(-0.42, 0.42, 0, 0.72, 0.26, 0.26, 0.82).box(0.02, 0.3, 0, 0.5, 0.09, 0.3).box(0.66, 0.54, 0, 0.34, 0.06, 0.16); // prettier-ignore
    b.push().move(0.38, 0.32, 0).tilt(0, 0.32).box(0, 0, 0, 0.08, 0.66, 0.36, 0.8).pop();
    b.ink(0x17181a, clean).box(-0.3, 0.68, 0, 0.74, 0.1, 0.27, 0.9).rod([0.62, 0.3, 0], [0.3, 1, 0], 0.03, 0.03, 6);
    b.rod([0.28, 1, -0.34], [0.28, 1, 0.34], 0.02, 0.02, 6).box(-0.86, 0.5, 0, 0.2, 0.04, 0.14).rod([-0.1, 0.1, 0.16], [-0.72, 0.3, 0.18], 0.045, 0.05, 7); // prettier-ignore
    b.ink(0xf4f2e4, clean).box(0.34, 0.84, 0, 0.1, 0.12, 0.2).ink(0xa01a14, clean).box(-0.8, 0.56, 0, 0.04, 0.08, 0.2);
    for (const z of [-0.28, 0.28]) b.ink(0x2a2c2e, clean).rod([0.3, 1, z], [0.26, 1.22, z * 1.2], 0.01, 0.01, 4).box(0.25, 1.2, z * 1.25, 0.03, 0.09, 0.13); // prettier-ignore
  }, { range: 170 }); // prettier-ignore
// food cart: painted front, steel counter with trays, glass case under a lamp, pot, umbrella; stools behind
const stall = (k) =>
  k.prop('el-stall', (b) => {
    const { steel, clean, neon, plain, mirror } = k.H;
    b.ink(0xffffff, clean).box(0, 0.42, 0, 1.86, 0.5, 0.78).ink(0xe8e4d8, clean).box(0, 0.5, 0.395, 1.5, 0.3, 0.02);
    b.ink(0xa9adae, steel).box(0, 0.92, 0, 2, 0.05, 0.9);
    for (const x of [-0.7, 0.7]) b.ink(0x17191b, plain).push().move(x, 0.26, -0.47).tilt(Math.PI / 2).loft([[0.02, 0], [0.26, 0], [0.26, 0.06], [0.02, 0.06]], 12).pop(); // prettier-ignore
    // case: posts, shelf of chicken and greens, lid
    b.ink(0x7f8486, clean);
    for (const x of [-0.88, -0.06]) for (const z of [-0.12, 0.34]) b.box(x, 0.97, z, 0.03, 0.55, 0.03);
    b.box(-0.47, 1.52, 0.11, 0.9, 0.04, 0.54).ink(0xffe0a8, neon).box(-0.47, 1.46, 0.11, 0.7, 0.04, 0.08);
    for (let i = 0; i < 5; i++) b.ink([0xb5642a, 0x9c4a22, 0x5f8a3c, 0xd8b45a, 0xb03a28][i], clean).box(-0.8 + i * 0.165, 1.06, 0.1, 0.12, 0.2, 0.3, 0.8);
    b.ink(0x9aa0a2, steel).loft([[0.24, 0.97], [0.24, 1.25], [0.02, 1.27]], 12, 0.5, 0, 0).ink(0x2a2c2e, mirror).box(0.82, 0.97, 0.1, 0.2, 0.16, 0.3); // prettier-ignore
    b.ink(0x6a6e70, clean).rod([0.95, 0.4, 0.5], [0.95, 2.5, 0.5], 0.03, 0.03, 5);
    b.ink(0xffffff, clean).loft([[1.55, 2.2], [1.5, 2.3], [0.03, 2.85]], 8, 0.3, 0, 0.2);
    for (const x of [-0.9, 0, 0.9]) b.ink(0xb03028, clean).loft([[0.17, 0], [0.13, 0.42], [0.02, 0.43]], 8, x, 0, 1.35);
  }, { range: 230 }); // prettier-ignore
const FRONTS = [
  [[1, 0], [66, 0], 11], [[68.5, -4], [174, -4], 17], [[110, 32.47], [68.5, 32.47], 7], [[66, 28.4], [37, 26.45], 5],
]; // prettier-ignore
function shops(k) {
  const r = rnd(7.3);
  let n = 5;
  for (const [a, b, m] of FRONTS) {
    const wall = [F(...a), F(...b)];
    for (let i = 0; i < m; i++) {
      if (r.is(0.14)) continue;
      k.sign({ shop: SHOPS[(n = (n * 7 + 5) % 48)], wall, t: (i + 0.5) / m, h: 3.85, w: 5.1, high: 1, style: r.is(0.75) ? 'lightbox' : 'painted', out: 0.12 }); // prettier-ignore
      if (r.is(0.3)) k.sign({ shop: SHOPS[n], side: true, wall, t: (i + 0.95) / m, h: 5.6, w: 1.1, high: 1.5 });
    }
  }
}
function lane(k) {
  const r = rnd(3.1),
    man = folk(k),
    y = 0.12;
  // awnings on poles, tables and motorbikes in front of the shops
  for (let i = 0; i < 9; i++) {
    const u = 74 + i * 11 + r.in(-1, 1);
    r.is(0.5) ? stall(k)(...F(u, -6.6), y, { a: F.a + Math.PI, color: r.pick([0xc8402c, 0x2e7d5a, 0xe2b53a, 0x3a6ea5]) }) : k.part('parasol', ...F(u, -6.4), y, { color: r.pick([0xc8402c, 0xe9e1cd]) }); // prettier-ignore
    man(...F(u + 0.4, -5.3), y, { a: r() * 6, color: r.pick(CLOTHES) });
  }
  for (const [u0, u1, v] of [[4, 24, -1.1], [44, 62, -1.1], [70, 92, -5.1], [140, 168, -5.1]]) // prettier-ignore
    for (let u = u0; u < u1; u += 0.85) if (r.is(0.7)) bike(k)(...F(u, v), y, { a: F.a + 1.57 + r.in(-0.16, 0.16), color: r.pick([0x22252a, 0xa82218, 0x1f4b8a, 0xd8d8d4, 0xd9762c]) }); // prettier-ignore
  for (let u = 6; u < 176; u += 17) {
    const v = u < 67 ? -0.4 : -4.4;
    k.lamp(...F(u, v), 5.5, { color: 0xffd8a0, size: 0.3, power: 1.6 });
    k.glow(...F(u, v - 1.5), 5.5, 0xffd8a0, 1.1);
  }
  const line = (P) => P.map((p) => [...F(...p), y]);
  walkway('elephant lane', line([[-14, -3.2], [30, -3], [66, -3], [72, -7.2], [172, -7.2]]), { width: 2, perMetre: k.sys.small ? 0.15 : 0.3 }); // prettier-ignore
  walkway('elephant front', [portal(-15, 9), portal(0, 8), portal(16, 9)].map((p) => [...F(...p), 0.15]), { width: 3.6, perMetre: k.sys.small ? 0.4 : 0.9 }); // prettier-ignore
  crowd('elephant front', ...F(...portal(3, 6)), 0.15, 9, 4);
}
// corrugated sheets on posts along plan points
function hoarding(b, P, h, ink) {
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
    b.ink(ink, 24).box(0, 0.15, 0, l, h, 0.05);
    b.ink(0x6f7476, 33);
    for (let x = -l / 2; x <= l / 2; x += 3) b.box(x, 0, 0.1, 0.08, h + 0.25, 0.08);
  }
}
function vacant(k) {
  const r = rnd(8.1),
    X = box(VACANT),
    f = frame(X.x, X.y, X.a);
  k.solid((b) => {
    hoarding(b, [[3925.5, 8990], [3951, 9043], [3966, 9069]], 2.3, 0x4f7f8c); // prettier-ignore
    hoarding(b, [[3971, 9078], [3974.5, 9084], [4004, 9084.4], [4029, 9071.6], [4058, 9057.6], [4091, 9041.6], [4119, 9030]], 2.1, 0xb9bbb4); // prettier-ignore
    // heaps of rubble and red earth
    for (const [x, y, s, c] of [
      [3950, 9010, 4.6, 0xb9ae9c],
      [3954, 9005, 3.2, 0xa89c8a],
      [4022, 9012, 4.2, 0xb5a07c],
      [4040, 9048, 6, 0xa4623a],
      [4051, 9041, 5, 0x9c5a34],
      [4030, 9055, 4.4, 0xa86a40],
      [3993, 9052, 3.4, 0xaaa090],
    ]) {
      // prettier-ignore
      const n = 11,
        S = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.283) * r.in(0.8, 1.2), -Math.sin((i / n) * 6.283) * r.in(0.8, 1.2)]); // prettier-ignore
      b.at(x, y, r() * 6, 0).ink(c, 19).loft([[s, 0], [s * 0.74, s * 0.2], [s * 0.36, s * 0.4], [0.02, s * 0.44]], S); // prettier-ignore
      for (let i = 0; i < 9; i++) b.push().move(r.in(-1, 1) * s, 0, r.in(-1, 1) * s).turn(r() * 6).box(0, 0, 0, r.in(0.4, 1.4), r.in(0.3, 0.8), r.in(0.4, 1)).pop(); // prettier-ignore
    }
    // what is left of an old floor
    prism(b.ink(0x8f8a7e, 19), frame(3985, 9018, 0.2).rect(-14, -8, 14, 8), 0, 0.28);
    for (const u of [-13, -4.5, 4.5, 13]) for (const v of [-7, 7]) b.at(...frame(3985, 9018, 0.2)(u, v), 0.2).box(0, 0, 0, 0.4, r.in(0.8, 2.6), 0.4); // prettier-ignore
    // a sign on two legs: the land is for rent
    b.at(3957, 9036, 1.09, 0).ink(0x6f7476, 33).box(-2.6, 0, 0, 0.14, 5.4, 0.14).box(2.6, 0, 0, 0.14, 5.4, 0.14).ink(0xe9e6dc, 33).box(0, 2.6, 0, 6.4, 3, 0.1); // prettier-ignore
  });
  k.sign({ text: 'LAND FOR RENT', th: 'ที่ดินให้เช่า', at: [3957, 9036, 2.8], a: 1.09 + Math.PI, out: 0.1, w: 6, high: 2.6, style: 'painted', bg: 0xe9e6dc, color: 0xa02018 }); // prettier-ignore
  // grass takes back what nobody uses, a track of bare earth runs from the gate to the hut
  const blob = (x, y, a, b, t) =>
    Array.from({ length: 18 }, (_, i) => {
      const q = (i / 18) * 6.283,
        s = 0.8 + 0.2 * Math.sin(q * 3 + x) + 0.12 * Math.sin(q * 5 + y);
      return [x + Math.cos(q) * a * s * Math.cos(t) - Math.sin(q) * b * s * Math.sin(t), y + Math.cos(q) * a * s * Math.sin(t) + Math.sin(q) * b * s * Math.cos(t)]; // prettier-ignore
    });
  // the ground itself: what is left of old floors, gravel, red fill by the car park, puddles in the ruts
  const GROUND = [
    [3944, 9008, 15, 9, 1.1, 'el-rubble', [1.1, 1.08, 1.02]], [3966, 9036, 17, 8, 1.05, 'el-rubble', [1, 0.97, 0.9]], [3990, 9012, 24, 10, 0.1, 'el-rubble', [0.9, 0.88, 0.84]], [4046, 9038, 24, 10, -0.45, 'el-soil', [1.22, 0.82, 0.6]],
    [4024, 9052, 20, 8, -0.4, 'el-soil', [1.3, 0.86, 0.62]], [4098, 9012, 18, 7, -0.2, 'el-soil', [0.72, 0.74, 0.7]], [4016, 9004, 34, 4.4, 0.03, 'el-soil', [0.66, 0.66, 0.66]], [3984, 9040, 26, 5, 0.75, 'el-soil', [0.7, 0.7, 0.7]],
  ]; // prettier-ignore
  GROUND.forEach(([x, y, a, b, t, s, tint], i) => k.flat(blob(x, y, a, b, t), 0.09 + i * 0.003, s, { tint, dirt: 0.9, a: t }));
  for (const [x, y, a, b, t] of [[3979, 9028, 5, 1.6, 0.8], [4004, 9005, 7, 1.4, 0.05], [4034, 9031, 4, 2.2, -0.3], [3957, 9026, 3, 1.5, 1]]) k.flat(blob(x, y, a, b, t), 0.135, 'el-puddle'); // prettier-ignore
  const GRASS = [[3956, 9022, 13, 8, 1], [3972, 9058, 18, 9, 1.05], [4008, 9032, 17, 8, 0.1], [4076, 9022, 32, 12, -0.25], [4042, 9022, 14, 8, 0.4], [3996, 9068, 14, 7, 0]]; // prettier-ignore
  GRASS.forEach(([x, y, a, b, t], i) => k.flat(blob(x, y, a, b, t), 0.12 + i * 0.004, 'el-scrub', { dirt: 0.9 })); // prettier-ignore
  for (let i = 0; i < (k.sys.small ? 80 : 190); i++) {
    const g = GRASS[i % GRASS.length],
      q = r() * 6.28,
      d = Math.sqrt(r()) * 0.95,
      x = g[0] + Math.cos(q) * g[2] * d * Math.cos(g[4]) - Math.sin(q) * g[3] * d * Math.sin(g[4]),
      y = g[1] + Math.cos(q) * g[2] * d * Math.sin(g[4]) + Math.sin(q) * g[3] * d * Math.cos(g[4]);
    if (insideP(VACANT, x, y)) k.shrub(x, y, 0.1, r.in(0.6, 1.9), r.pick([0x6a7034, 0x5f6a30, 0x7a7a40, 0x4e5f2c]));
  }
  // trees: a thicket at the back of the plot, a few that seeded themselves along the fence, shade over the forecourt
  const T = [[3904.5, 8952.5, 9, 'angsana'], [3910.6, 8976.5, 9, 'angsana'], [3916, 8983, 10, 'rain2']]; // prettier-ignore
  for (let i = 0; i < 400 && T.length < 58; i++) {
    const p = f(r.in(-0.5, 0.5) * X.L, r.in(-0.5, 0.5) * X.W),
      thick = p[0] > 4046 + (p[1] - 8996) * 0.5;
    if (!insideP(VACANT, ...p) || edgeDist(VACANT, ...p) < 2 || (!thick && edgeDist(VACANT, ...p) > 6) || (!thick && r.is(0.5))) continue; // prettier-ignore
    if (T.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < (thick ? 4.6 : 8))) continue;
    T.push([...p, thick ? r.in(8, 14) : r.in(4, 9), r.pick(thick ? ['rain', 'fig', 'tamarind', 'mango', 'bamboo'] : ['mango', 'banana', 'tamarind', 'shrub'])]); // prettier-ignore
  }
  for (let u = 74; u < 122; u += 5.2) T.push([...F(u, 36.4), r.in(9, 12), 'mast']);
  k.step(() => plant('elephant', T.map(([x, y, h, kind]) => [x, -y, h, kind]))); // prettier-ignore
}
function cars(k) {
  const r = rnd(4.9),
    car = k.prop('el-car', () => {}),
    put = (u, v, a) => car(...PARK(u, v), 0.12, { a: PARK.a + a + r.in(-0.04, 0.04) + (r.is(0.4) ? Math.PI : 0), color: r.pick(PAINT), size: [r.in(0.92, 1.06), r.in(0.94, 1.2), 1] }), // prettier-ignore
    free = (u, v) => insideP(CARPARK, ...PARK(u, v)) && edgeDist(CARPARK, ...PARK(u, v)) > 2.2 && !(u > 78 && u < 107 && v > 7 && v < 27); // prettier-ignore
  for (const [v, full] of [[3.6, 0.9], [14.4, 0.86], [19.4, 0.9], [30.6, 0.95]])
    for (let u = 2; u < 150; u += 2.6) if (free(u, v) && r.is(full)) put(u, v, Math.PI / 2); // prettier-ignore
  // attendant's hut, lamps
  k.solid((b) => b.at(...PARK(112, 17), PARK.a, 0.1).ink(0xe4e2d8, 33).box(0, 0, 0, 2.2, 2.4, 2).ink(0x3a6ea5, 33).box(0, 2.4, 0, 2.9, 0.18, 2.7).ink(0x2a3a42, 20).box(0, 1, 0, 2.24, 0.9, 1.5)); // prettier-ignore
  for (const u of [12, 40, 68, 118]) {
    const p = PARK(u, 17);
    k.pole(...p, 0.1, 8, 0.07, 0x7d8285);
    k.lamp(...p, 8.1, { color: 0xf0f4ff, size: 0.5, power: 2.6 });
    k.glow(...p, 15, 0xe8efff, 1);
  }
}
// market canopies beside the car park: carts round the edge, tables in the middle
function tents(k) {
  const f = frame(4150, 9036, -0.52),
    tent = k.prop('el-tent', (b) => {
      b.ink(0xffffff, k.H.washed); // canvas glows with the lamps under it
      b.loft([[8.2, 3.1], [4, 4.3], [0.4, 6.6], [0.05, 7.4]], [[0.707, -0.707], [-0.707, -0.707], [-0.707, 0.707], [0.707, 0.707]]); // prettier-ignore
      b.loft([[8.2, 2.75], [8.2, 3.1]], [[0.707, -0.707], [-0.707, -0.707], [-0.707, 0.707], [0.707, 0.707]]); // prettier-ignore
      b.ink(0x8a8f92, k.H.clean);
      for (const x of [-5.6, 5.6]) for (const z of [-5.6, 5.6]) b.rod([x, 0, z], [x, 2.9, z], 0.07, 0.07, 6);
    }, { range: 900 }); // prettier-ignore
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const p = f(6 + i * 11.8, -6 - j * 11.8);
    tent(...p, 0, { a: f.a, color: 0xf1ede2 });
    k.lamp(...p, 3, { color: 0xffd8a0, size: 0.3, power: 1.5 });
    k.glow(...p, 7, 0xffd8a0, 1.3);
  } // prettier-ignore
  const r = rnd(8.3),
    few = k.sys.small,
    n = few ? 5 : 9;
  for (const [v, a] of [
    [-2.6, 0],
    [-21.2, Math.PI],
  ])
    for (let i = 0; i < n; i++) {
      const p = f(3 + (i * 41) / n, v);
      stall(k)(...p, 0.05, { a: f.a + a, color: r.pick([0xc8402c, 0x2e7d5a, 0xe2b53a, 0x3a6ea5, 0xe8e4d8]) });
      if (r.is(0.7)) folk(k)(...f(3 + (i * 41) / n + 0.3, v + (a ? -1 : 1)), 0.05, { a: f.a + a - Math.PI / 2, color: r.pick(CLOTHES) }); // prettier-ignore
    }
  for (let i = 0; i < n; i++) for (const v of [-9, -14.8]) table(k)(...f(4 + (i * 40) / n, v), 0.05, { a: f.a + r.in(-0.2, 0.2) }); // prettier-ignore
  company(k, few ? 5 : 12, 0.05, () => f(r.in(2, 41), r.pick([-6, -11.9, -17.8])), r);
}
