// On the elephant's back, a hundred metres up: a garden with a pergola behind the forehead, a long pool, sun decks round the light wells and,
// over the hind legs, four tiled houses about a planted court. Between the legs, thirty metres up, lie two more gardens in the shade of the body.
import { Vector3 } from 'three';
import { prism } from './both.js';
import {
  F,
  BODY,
  SHAFTS,
  COURT,
  TOP,
  BELLY,
  EYE_Y,
  FOOT,
  STEP,
  LEGS,
  LOBE,
  earDeck,
  north,
  trunkAt,
  ringOf,
  run,
} from './chang.js';
import { crowd, folk, table, bench, bollard } from '../silom/life.js';
import { inset, rnd, insideP, edgeDist, box } from '../../hero/util.js';
const DECK = TOP - 1.25;
const HOUSES = [[134.5, 1, 153, 9.4], [156, 1, 168.6, 9.4], [136.6, 18.6, 154.6, 27.4], [157.4, 18.6, 168.6, 27.4]]; // prettier-ignore
const POOL = [64.6, 20, 96.6, 26.2];
const GREENS = [0x4e7a34, 0x5f8a3c, 0x3f6b2a, 0x6a8f3e, 0x4a6f3a];
const V = (p, y) => new Vector3(p[0], y, -p[1]);

// a hipped roof of clay tiles over a rectangle of the frame
function hip(t, [u0, v0, u1, v1], y, h, over) {
  const R = [u0 - over, v0 - over, u1 + over, v1 + over],
    w = (R[3] - R[1]) / 2,
    long = R[2] - R[0] > R[3] - R[1],
    m = (R[1] + R[3]) / 2,
    a = F(R[0] + w * 0.95, m),
    c = F(R[2] - w * 0.95, m),
    [p, q, r, s] = F.rect(...R);
  if (!long) return;
  t.solid((b) => {
    b.at(0, 0).ink(0xb4552c, t.near ? 4 : 0);
    const W = w * 1.15,
      L = R[2] - R[0],
      face = (P, U) => (P.length === 4 ? b.quad(...P, null, U) : b.tri(...P, null, U));
    face([V(p, y), V(q, y), V(c, y + h), V(a, y + h)], [[0, 0], [L, 0], [L - w, W], [w, W]]); // prettier-ignore
    face([V(r, y), V(s, y), V(a, y + h), V(c, y + h)], [[0, 0], [L, 0], [L - w, W], [w, W]]); // prettier-ignore
    face([V(q, y), V(r, y), V(c, y + h)], [[0, 0], [2 * w, 0], [w, W]]); // prettier-ignore
    face([V(s, y), V(p, y), V(a, y + h)], [[0, 0], [2 * w, 0], [w, W]]); // prettier-ignore
    b.ink(0xd8d0be, 33);
    prism(b, [p, q, r, s], y - 0.28, y);
    if (!t.near) return;
    // ridge and hips
    b.at(0, 0).ink(0x8e4424, 33);
    const rod = (e, f, g = 0) => b.rod([e[0], y + g + 0.05, -e[1]], [f[0], y + h + 0.05, -f[1]], 0.16, 0.16, 6);
    rod(p, a);
    rod(s, a);
    rod(q, c);
    rod(r, c);
    rod(a, c, h);
  });
}
export default function roof(t) {
  // kerbs round the shafts
  t.solid((b) => {
    b.ink(0xd8d1c2, 33);
    for (const s of [...SHAFTS, COURT]) prism(b, inset(F.all(s), -0.35), DECK, TOP, { holes: [F.all(s)], foot: false });
    // the planted ground seen from far above
    if (!t.near) {
      const patch = (R, c) => prism(b.ink(c, 5), F.rect(...R), DECK, DECK + 0.35, { foot: false });
      patch([13, 1.5, 40, 22], 0x4c6a34);
      patch([42, 0.8, 130, 2.6], 0x4c6a34);
      patch([128, 11, 169, 17.5], 0x446030);
      prism(b.ink(0x39a7b4, 0), F.rect(...POOL), DECK, DECK + 0.6, { foot: false });
      prism(b.ink(0x9a7a56, 0), F.rect(62, 18, 100, 27.4), DECK, DECK + 0.45, { foot: false });
    }
  });
  for (const [i, R] of HOUSES.entries()) {
    t.mass(F.rect(...R), DECK, DECK + 3.6, 'el-house', { roof: false, up: true, seed: 0.1 + i * 0.2 });
    hip(t, R, DECK + 3.6, 2.9, 0.75);
  }
  // lift and plant rooms over the middle leg, and one behind the forehead
  for (const [u0, v0, u1, v1, h] of [[88, 9.6, 101, 16, 4.6], [33.2, 14.5, 39.8, 20.5, 3.8]]) // prettier-ignore
    t.mass(F.rect(u0, v0, u1, v1), DECK, DECK + h, 'el-blank', { up: true, roof: { program: 'none', parapet: 0.35, beacons: false, surface: 'roof-screed' } }); // prettier-ignore
  pergola(t);
  t.fine(garden, pool, courts, voids, ears, cradle, lights);
}
// a grid of concrete beams on posts, open to the sky
function pergola(t) {
  const [u0, v0, u1, v1] = [20.5, 3.4, 32.5, 13],
    y = DECK + 3.1;
  t.solid((b) => {
    b.at(F.x, F.y, F.a, 0).ink(0xe2dccd, 33);
    const nu = 6,
      nv = t.near ? 5 : 3;
    for (let i = 0; i <= nu; i++) {
      const u = u0 + ((u1 - u0) * i) / nu;
      b.box(u, y, -(v0 + v1) / 2, 0.3, 0.5, v1 - v0 + 1);
      if (i % 2 === 0) for (const v of [v0, (v0 + v1) / 2, v1]) b.box(u, DECK, -v, 0.42, 3.1, 0.42);
    }
    for (let j = 0; j <= nv; j++) b.box((u0 + u1) / 2, y + 0.06, -(v0 + ((v1 - v0) * j) / nv), u1 - u0 + 1, 0.42, 0.28);
  });
}
const lift = (R, out) => [R[0] - out, R[1] - out, R[2] + out, R[3] + out];
// a bed: kerb, soil or grass, shrubs and a few trees. n: trees; dense: shrubs per square metre
export function bed(k, P, h, r, { trees = 0, dense = 0.35, kerb = 0.45, tall = [3, 5.5], palms = 0.3 } = {}) {
  const Q = F.all(P),
    f = box(Q);
  k.solid((b) => prism(b.ink(0xcfc7b7, 33), Q, h, h + kerb, { foot: false, holes: [inset(Q, 0.22)] }));
  k.flat(inset(Q, 0.22), h + kerb - 0.06, 'el-lawn');
  const free = (d) => {
    for (let i = 0; i < 12; i++) {
      const p = [f.x + r.in(-0.5, 0.5) * f.L, f.y + r.in(-0.5, 0.5) * f.L];
      if (insideP(Q, ...p) && edgeDist(Q, ...p) > d) return p;
    }
  };
  for (let i = 0; i < f.L * f.W * dense * (k.sys.small ? 0.5 : 1); i++) {
    const p = free(0.4);
    if (p) k.shrub(...p, h + kerb - 0.1, r.in(0.6, 1.5), r.pick(GREENS));
  }
  for (let i = 0; i < trees; i++) {
    const p = free(0.7);
    if (p)
      r.is(palms)
        ? k.palm(...p, h + kerb - 0.1, r.in(...tall))
        : k.tree(...p, h + kerb - 0.1, r.in(...tall), r.pick([0x5f8a3c, 0x6f9444, 0x557f38, 0x7d9a4c]));
  }
}
const rectOf = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; // prettier-ignore
function garden(k) {
  const r = rnd(5.3);
  k.roof(F.all(BODY), TOP, { program: 'none', parapet: 1.25, surface: 'el-slab', beacons: false, holes: [...SHAFTS, COURT].map(F.all) }); // prettier-ignore
  // beds along the face and both sides of the head, a lawn in the middle
  bed(k, [[13.2, 1.2], [19, 1.2], [19, 23.4], [14.4, 23.6], [10.4, 15]], DECK, r, { trees: 7, tall: [3.5, 6.5] }); // prettier-ignore
  bed(k, rectOf(20.5, 0.9, 41, 2.5), DECK, r, { trees: 5 });
  bed(k, rectOf(20.5, 14.6, 31.5, 23.6), DECK, r, { trees: 6, tall: [3.5, 6.5] });
  bed(k, rectOf(33.5, 21.4, 52, 24.6), DECK, r, { trees: 6 });
  bed(k, rectOf(43, 0.9, 82, 2.4), DECK, r, { trees: 9, dense: 0.5 });
  bed(k, rectOf(84, 0.9, 132, 2.6), DECK, r, { trees: 12, dense: 0.5 });
  bed(k, rectOf(104, 19.4, 131, 22), DECK, r, { trees: 7 });
  bed(k, rectOf(62, 4.2, 69, 7), DECK, r, { trees: 2 });
  k.flat(F.rect(21, 3.9, 32, 12.5), DECK + 0.05, 'el-stone', { a: F.a });
  k.flat(F.rect(82, 3.5, 103.5, 8.6), DECK + 0.05, 'el-stone', { a: F.a });
  const sit = bench(k),
    t = table(k);
  for (const [u, v] of [[22.7, 6], [26.5, 10.5], [30.3, 6], [86, 6], [91, 6.4], [96, 5.8]]) t(...F(u, v), DECK + 0.05, {}); // prettier-ignore
  for (const [u, v] of [[34, 3.4], [36.5, 12.8], [50, 6], [66, 8.2], [110, 5], [120, 5]]) sit(...F(u, v), DECK, { a: F.a }); // prettier-ignore
  crowd(k, 16, DECK, () => {
    const u = r.in(21, 130),
      v = r.in(3.4, 8);
    return F(u, v);
  }, r); // prettier-ignore
  // plant behind louvres on the middle leg
  for (let i = 0; i < 3; i++) k.coolingTower(...F(91 + i * 3.4, 12.8), DECK + 4.3, 1.45);
  k.tank(...F(35, 17.5), DECK + 3.5, 1.2, 2.2);
  k.tank(...F(38, 17.5), DECK + 3.5, 1.2, 2.2);
  k.dish(...F(99.6, 11.4), DECK + 4.3, 1.1);
  k.mast(...F(100, 15), DECK + 4.3, 9);
}
function pool(k) {
  const y = DECK + 0.45,
    r = rnd(8.8),
    [u0, v0, u1, v1] = POOL,
    shallow = [u1 - 6, v0, u1, v1],
    deep = [u0, v0, u1 - 6, v1];
  k.solid((b) => prism(b.ink(0xe9e4d6, 33), F.rect(...lift(POOL, 0.45)), DECK, y + 0.08, { foot: false, holes: [F.rect(...POOL)] })); // prettier-ignore
  k.flat(F.rect(61, 18.4, 101, 27.6), y, 'roof-deck', { a: F.a, holes: [F.rect(...lift(POOL, 0.3))] });
  k.solid((b) => prism(b.ink(0x8a6a48, 33), F.rect(61, 18.4, 101, 27.6), DECK, y - 0.02, { foot: false, top: false }));
  k.flat(F.rect(...deep), y - 0.08, 'pool', { a: F.a });
  k.flat(F.rect(...shallow), y - 0.08, 'pool', { a: F.a, tint: [2, 1.75, 1.6] });
  for (let i = 0; i < 12; i++) {
    const u = u0 + 1.4 + i * 2.4;
    k.part('lounger', ...F(u, 19.1), y, { a: F.a + Math.PI, seed: r() });
    if (i % 2) k.part('parasol', ...F(u + 1.2, 18.9), y, { color: i % 4 === 1 ? 0xe9e1cd : 0xd9a03a, s: 0.85 });
  }
  for (const u of [62, 98, 100]) for (const v of [21, 25.6]) k.palm(...F(u, v), y, r.in(4, 6)); // prettier-ignore
  for (const u of [70, 80, 90]) k.glow(...F(u, 23), 6.5, 0x3ccbd8, 1.5, y + 0.1);
  // round whirlpool under a white canopy
  const c = F(56, 22.4);
  k.solid((b) => {
    b.at(...c, 0, DECK).ink(0xeeeae0, 33).loft([[2.6, 0], [2.6, 0.7], [2.1, 0.7], [2.1, 0.45]], 24); // prettier-ignore
    for (let i = 0; i < 6; i++) b.rod([Math.cos(i * 1.047) * 2.4, 0.6, Math.sin(i * 1.047) * 2.4], [Math.cos(i * 1.047) * 2.4, 3, Math.sin(i * 1.047) * 2.4], 0.06, 0.06, 6); // prettier-ignore
    b.ink(0xf4f2ec, 33).loft([[2.95, 2.95], [2.95, 3.12], [1.5, 3.5], [0.02, 3.62]], 24); // prettier-ignore
  });
  k.flat(ringOf(56, 22.4, 2.15, 20), DECK + 0.6, 'pool');
  k.glow(...c, 3, 0x3ccbd8, 1.2, DECK + 0.7);
}
function courts(k) {
  const r = rnd(12.1);
  // between the four houses
  bed(k, rectOf(136, 11.4, 151, 16.6), DECK, r, { trees: 7, palms: 0.6, tall: [4, 7] });
  bed(k, rectOf(158, 11.4, 168, 16.6), DECK, r, { trees: 5, palms: 0.6, tall: [4, 7] });
  k.flat(F.rect(133.4, 10.4, 169.4, 17.6), DECK + 0.05, 'el-stone', { a: F.a });
  k.glow(...F(154.5, 14), 5, 0xffc890, 1.3, DECK + 0.15);
  for (const [u0, v0, u1, v1] of HOUSES) k.glow(...F((u0 + u1) / 2, v0 < 9 ? v1 + 1 : v0 - 1), 5, 0xffc890, 1.1, DECK + 0.15);
  // the sunken court beside the pool
  bed(k, rectOf(72, 10.2, 83, 12), COURT_FLOOR, r, { trees: 3, tall: [3, 5] });
}
const COURT_FLOOR = TOP - 1.25 - 2 * STEP;
// gardens on the car park in the two gaps, under the belly
function voids(k) {
  const r = rnd(3.7),
    sit = bench(k),
    post = bollard(k),
    h = FOOT;
  for (const [a, b] of [
    [LEGS[0][1], LEGS[1][0]],
    [LEGS[1][1], LEGS[2][0]],
  ]) {
    // prettier-ignore
    const s = a > 90 ? -3 : 0.6;
    k.flat(F.rect(a + 0.5, s + 0.6, b - 0.5, a > 90 ? 31 : 24), h + 0.05, 'el-stone', { a: F.a });
    bed(k, rectOf(a + 2, s + 1.4, b - 2, s + 4.4), h, r, { trees: 6, tall: [4, 6.5], palms: 0.2 });
    bed(k, rectOf(a + 2, a > 90 ? 26 : 20.4, b - 2, a > 90 ? 30 : 23.4), h, r, { trees: 6, tall: [4, 6.5], palms: 0.2 });
    bed(k, rectOf(a + 9, 9.4, b - 9, 15.6), h, r, { trees: 5, tall: [4.5, 7], palms: 0.2 });
    for (const u of [a + 5, b - 5]) for (const v of [8, 17]) (sit(...F(u, v), h, { a: F.a + 1.57 }), post(...F(u + 1.6, v), h)); // prettier-ignore
    crowd(k, 5, h, () => F(r.in(a + 3, b - 3), r.is(0.5) ? r.in(5.5, 8.5) : r.in(16.5, 19.5)), r);
    // lamps under the belly show the ribs after dark
    for (const u of [a + 1, b - 1]) k.wash(F(u, 3), F(u, 23), h + 1, 60, { step: 7, out: 0.4, power: 0.5, color: 0xffd9a0, down: false }); // prettier-ignore
  }
  // the ledge along the hind part, where the car park is wider than the legs
  bed(k, rectOf(104, 29.6, 134, 31.4), h, r, { trees: 0 });
  for (const [u0, u1] of [[69, 101], [136, 173]]) bed(k, rectOf(u0, 29.6, u1, 31.4), h, r, { trees: 5, tall: [3, 5] }); // prettier-ignore
}
// plants, chairs and people on the ear terraces, a lamp by every door
function ears(k) {
  const r = rnd(9.1),
    man = folk(k);
  for (const s of [-1, 1])
    for (let i = 0; i < LOBE.length; i++) {
      const { y, P, deep } = earDeck(s, i),
        wall = (u) => (s < 0 ? 0 : north(u));
      for (let j = 3; j < P.length - 1; j++) {
        const [u, v] = P[j];
        if (Math.abs(v - wall(u)) < 1.5 || r.is(0.45)) continue;
        k.shrub(...F(u - 0.3, v - s * 0.5), y + (r.is(0.4) ? 0.4 : 0), r.in(0.5, 1.15), r.pick(GREENS));
      }
      const [u0, u1] = [Math.min(P[0][0], P[P.length - 1][0]), Math.max(P[0][0], P[P.length - 1][0])];
      for (let u = u0 + 2.4; u < u1 - 2; u += 5.4)
        k.lamp(...F(u, wall(u) + s * 0.4), y + 2.45, { color: 0xffc27a, size: 0.26, power: 1.3 });
      k.glow(...F((u0 + u1) / 2 + 1, wall((u0 + u1) / 2) + s * deep * 0.45), 4.5, 0xffb870, 1.1, y + 0.03);
      if (deep > 5 && r.is(0.7)) man(...F(r.in(u0 + 7, u1 - 5), wall(36) + s * r.in(1.6, 3)), y, { a: r() * 6, color: r.pick([0xd8d4cc, 0x3a4a66, 0xa83a34]) }); // prettier-ignore
    }
}
// somebody has to clean two thousand windows: a cradle on ropes, the crane that holds it stands on the roof
function cradle(k) {
  const [u, v, y] = [112, -0.9, 87.4];
  k.solid((b) => {
    b.at(F.x, F.y, F.a, 0).ink(0xc98a22, 33);
    b.box(u, y, -v, 4.2, 0.12, 0.75);
    for (const z of [-0.36, 0.36]) for (const h of [0.45, 0.8, 1.1]) b.box(u, y + h, -v + z, 4.2, 0.05, 0.04);
    for (const x of [-2.1, -0.7, 0.7, 2.1]) for (const z of [-0.36, 0.36]) b.box(u + x, y, -v + z, 0.05, 1.12, 0.05);
    b.ink(0x5a5f62, 33);
    for (const x of [-1.9, 1.9]) {
      b.rod([u + x, y + 1.1, -v], [u + x, TOP + 1.9, -v], 0.022, 0.022, 4);
      b.rod([u + x, TOP + 1.9, -v + 0.2], [u + x, TOP + 1.1, -v - 3.6], 0.09, 0.12, 6);
    }
    b.box(u, DECK, -v - 3.8, 5, 1.5, 1.4);
  });
  const man = folk(k);
  man(...F(u - 1, v), y + 0.1, { a: F.a + 1.57, color: 0xe0a020 });
  man(...F(u + 0.9, v), y + 0.1, { a: F.a + 1.2, color: 0xe0a020 });
}
function lights(k) {
  // floodlit trunk, tusks and eyes: the animal is there at night as well
  const [u, v] = trunkAt(0);
  // the trunk is lit storey by storey from its folds, on the front and on both flanks
  for (let h = 17; h < TOP - 4; h += 3 * STEP) {
    const o = { step: 2, out: 0.9, power: 2.1 - h * 0.006, color: 0xffc468 },
      high = Math.min(4.4 * STEP, TOP + 1 - h);
    k.wash(F(u - 0.4, v + 4), F(u - 0.4, v - 4), h, high, o);
    k.wash(F(u + 1.7, v - 4.75), F(h > FOOT ? 0 : 8, v - 4.75), h, high, { ...o, out: 0.1 });
    k.wash(F(h > FOOT ? 0 : 8, v + 4.75), F(u + 1.7, v + 4.75), h, high, { ...o, out: 0.1 });
  }
  k.wash(F(17, -3.8), F(-4.6, -3.8), 70, 11, { step: 2.4, out: 0.8, power: 1.2, color: 0xf4f0e6 });
  k.wash(F(-4.6, 27.4), F(17, 28.8), 70, 11, { step: 2.4, out: 0.8, power: 1.2, color: 0xf4f0e6 });
  k.wash(F(173.6, 11), F(173.6, 17.4), 47.5, 52, { step: 1.6, out: 0.9, power: 1.5, color: 0xffcf80 });
  k.wash(F(8, -0.3), F(22, -0.3), 81.5, 18, { step: 3.4, out: 1.1, power: 1, color: 0xffe2b4 });
  k.wash(F(28.6, north(28.6) + 0.3), F(14.6, north(14.6) + 0.3), 81.5, 18, { step: 3.4, out: 1.1, power: 1, color: 0xffe2b4 });
  // soft light on the flanks: up the legs from the car park's roof, along the back from the ledge under it
  const up = (a, b, h, high, step, power) => k.wash(a, b, h, high, { step, out: 0.7, power, color: 0xffdcb0 });
  up(F(0.5, -0.4), F(170, -0.4), BELLY + 0.5, 19, 5.2, 0.85);
  up(F(170, 28.9), F(67.5, 28.9), BELLY + 0.5, 19, 5.2, 0.85);
  up(F(67, 28.9), F(36.5, 26.8), BELLY + 0.5, 19, 5.2, 0.85);
  for (const [a, b] of LEGS) {
    up(F(a + 1, -0.4), F(b - 1, -0.4), FOOT + 1.2, 40, 6.8, 1.1);
    up(F(b - 1, north(b) + 0.4), F(a + 1, north(a) + 0.4), FOOT + 1.2, 40, 6.8, 1.1);
  }
  // a line of light under the parapet and along the belly draws the back of the animal
  k.solid((b) => {
    b.at(F.x, F.y, F.a, 0).ink(0xffd49a, k.H.neon);
    for (const y of [TOP - 0.92, BELLY + 0.42]) {
      b.box(85.15, y, 0.12, 170.3, 0.1, 0.1);
      for (const [p, q] of [[[170.3, 28.46], [67.05, 28.46]], [[67.05, 28.46], [36.1, 26.37]], [[36.1, 26.37], [18.2, 25.13]], [[18.2, 25.13], [11.35, 24.69]]]) run(b, p, q, y, 0.1, 0.16); // prettier-ignore
    }
  });
  // lamps round the eyes
  for (const s of [-1, 1])
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.2832,
        [u, y] = [(s < 0 ? 15 : 21.6) + Math.cos(a) * 4.9, EYE_Y + Math.sin(a) * 4.9];
      k.lamp(...F(u, s < 0 ? -1.5 : north(u) + 1.5), y, { color: 0xffe0b0, size: 0.24, power: 1.5 });
    }
  for (const [a, b] of [[1.5, 1], [169, 1], [169, 27.4], [12.4, 24]]) k.beacon(...F(a, b), TOP, { phase: 0.2 }); // prettier-ignore
}
