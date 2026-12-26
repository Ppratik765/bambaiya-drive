// Who stands where: supporters and bird-women round every terrace, gods in the high niches, Buddhas along the cloister,
// stone guardians by the stairs, and the day's visitors.
import * as THREE from 'three';
import { Q } from '../../engine.js';
import { faces } from './clay.js';
import { TIERS, PROFILE, ROWS, SATROW, SAT, FLOOR } from './prang.js';
import { seats, YARD, GATE } from './halls.js';
import { LAMPS, lampPost, R } from './grounds.js';
import { Crowd } from './crowd.js';
import { loc } from './site.js';
import * as F from './figures.js';
const { PI, cos, sin, max, floor } = Math;
const SKINS = [0x4f8a5e, 0xe2dccb, 0x4a6ea3, 0xb5563f, 0xc99a45, 0x76516f];
const rnd = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const spin = (k, x, z) => [x * cos((k * PI) / 2) + z * sin((k * PI) / 2), -x * sin((k * PI) / 2) + z * cos((k * PI) / 2)];
// one figure to every bay that skin.js draws on the facets of a row; skip: half-width of the stairs
function bays(out, plan, d, y, h, pitch, tall, wide, foot, skip, turn = [0, 0], lip = null) {
  for (const f of faces(plan.r, plan.f, plan.n, d)) {
    const n = max(floor(f.w / pitch + 0.5), 1),
      s = f.w / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * s - f.w / 2;
      if (f.flat && Math.abs(t) < skip) continue;
      out.push({ x: turn[0] + f.x + f.nz * t + f.nx * 0.01, y, z: turn[1] + f.z - f.nx * t + f.nz * 0.01, a: f.a, nx: f.nx, nz: f.nz, s: h / tall, sx: Math.min(h / tall, s / wide), foot, k: out.length, lip }); // prettier-ignore
    }
  }
}
// the Buddhas sit behind the cloister's outer wall: only seen from the yard, or over its roofs
const inYard = (eye) => {
  const [x, z] = loc(eye.x, -eye.z);
  return eye.y > 7.5 || (Math.abs(x - YARD.c[0]) < YARD.x + 1 && Math.abs(z - YARD.c[1]) < YARD.z + 1);
};
export function company(fig) {
  const demons = [],
    birds = [],
    all = [];
  for (const w of ROWS.filter(Boolean)) {
    const plan = TIERS[w.tier],
      foot = w.y - (PROFILE[w.tier].y0 - 0.2),
      skip = w.tier < 3 ? 1.95 : w.tier === 4 && w.y < 33 ? 2.7 : 0;
    // the edge of the terrace below: how far out it stands, how high its parapet is. Whoever stands under it sees nothing above
    const b = w.tier - 1,
      lip = w.tier ? [0.9 * (TIERS[b].r + PROFILE[b].d - plan.r - w.d), PROFILE[b].top + (b < 3 ? 0.9 : 0)] : null;
    if (w.kind === 'niche') bays(birds, plan, w.d, w.y, w.h, 1.15, 1.3, 1.16, foot, skip, [0, 0], lip);
    else bays(demons, plan, w.d, w.y, w.h, 1.12, 1.46, 1.12, foot, skip, [0, 0], lip);
  }
  for (const x of [SAT, -SAT]) for (const z of [SAT, -SAT]) bays(demons, SATROW, SATROW.d, SATROW.y, SATROW.h, 1.12, 1.46, 1.12, 1.6, 0, [x, z]); // prettier-ignore
  demons.forEach((q, i) => (q.c = SKINS[(i * 7 + (i >> 3)) % SKINS.length]));
  birds.forEach((q, i) => (q.c = [0x4f8a5e, 0x3f629c, 0xc58b35, 0xb5563f][(i * 5 + (i >> 2)) % 4]));
  const small = Q.near < 2000,
    k = small ? 0.5 : 1,
    near = 21 * k, // finely modelled up to here
    reach = 175 * k,
    V = (...a) => new THREE.Vector4(...a),
    two = (fine, low, rows, m, M) => {
      all.push(new Crowd(fine, rows, { reach: near + 5, from: 1.1, max: m * k, band: V(0, 0, near, 4), sink: true }, fig));
      all.push(new Crowd(low, rows, { reach, from: 0.72, max: M * k, band: V(near, 4, 0, 0), sink: true }, fig));
    };
  two(F.demon, F.demonLow, demons.filter((_, i) => i % 2), 62, 210); // prettier-ignore
  two(F.monkey, F.monkeyLow, demons.filter((_, i) => !(i % 2)), 62, 210); // prettier-ignore
  two(F.kinnari, F.kinnariLow, birds, 90, 300);
  // Indra in the four porches, riders in the niches of the satellites
  const gods = [],
    riders = [];
  for (let s = 0; s < 4; s++) {
    const [x, z] = spin(s, 0, 7.15),
      [nx, nz] = spin(s, 0, 1);
    gods.push({ x, y: PROFILE[3].top + 1.55, z, a: (s * PI) / 2, nx, nz, s: 0.94, foot: 0.5 });
    for (const X of [SAT, -SAT])
      for (const Z of [SAT, -SAT]) {
        const [u, w] = spin(s, 0, 2.95);
        riders.push({ x: X + u, y: SATROW.niche, z: Z + w, a: (s * PI) / 2, nx, nz, s: 0.92, foot: 0.7 });
      }
  }
  all.push(new Crowd(F.indra, gods, { reach: 420 * k, max: 4 }, fig));
  all.push(new Crowd(F.rider, riders, { reach: 210 * k, max: 16 }, fig));
  // seated Buddhas along the gallery
  all.push(new Crowd(F.buddha, seats.map(([s, x, z]) => {
    const [u, w] = spin(s, x, z);
    return { x: YARD.c[0] + u, y: 0.55, z: YARD.c[1] + w, a: (s * PI) / 2 + PI, s: 1.12, c: 0xffffff, foot: 0.6 };
  }), { reach: 60 * k, still: true, when: inYard }, fig)); // prettier-ignore
  // stone from China
  const guards = [],
    clerks = [],
    towers = [];
  for (let s = 0; s < 4; s++) {
    for (const g of [12.2, -12.2])
      for (const e of [1, -1]) {
        const [x, z] = spin(s, g + e * 2.0, 28.1);
        guards.push({ x, y: 0.08, z, a: (s * PI) / 2, s: 1.12, c: 0x9a9b8b, foot: 0.2 });
      }
    for (const e of [1, -1]) {
      const [x, z] = spin(s, e * 2.5, 21.3);
      guards.push({ x, y: FLOOR, z, a: (s * PI) / 2, s: 1.0, c: 0xa3a293, foot: 0.2 });
    }
    for (const t of [-16, -5.4, 5.4, 16]) {
      const [x, z] = spin(s, t, s % 2 ? 22.6 : 13.2);
      (Math.abs(t) > 9 ? towers : clerks).push({
        x: YARD.c[0] + x,
        y: 0.08,
        z: YARD.c[1] + z,
        a: (s * PI) / 2,
        s: 1.05,
        c: 0x9c9d8e,
      });
    }
  }
  for (let u = -30; u < 40; u += 8.6)
    for (const [v, a] of [
      [37.6, PI],
      [-35.4, 0],
    ]) {
      // prettier-ignore
      const [x, z] = R(u, v);
      (((u + 60) / 8.6) & 1 ? clerks : towers).push({ x, y: 0.08, z, a: a + PI, s: 1.1, c: 0x97988a }); // prettier-ignore
    }
  const [gx, gz] = GATE;
  for (const e of [6.4, 9.2]) for (const s of [1, -1]) guards.push({ x: gx + 9 + e, y: 0.08, z: gz + s * 5.9, a: PI / 2, s: 1.1, c: 0x9a9b8b }); // prettier-ignore
  const st = { reach: 260 * k, still: true };
  all.push(new Crowd(F.warrior, guards, st, fig), new Crowd(F.scholar, clerks, st, fig), new Crowd(F.pagoda, towers, st, fig));
  all.push(new Crowd(lampPost, LAMPS.map(([x, z]) => ({ x, y: 0.1, z, a: 0 })), { reach: 520 * k, still: true }, fig)); // prettier-ignore
  // clipped trees in jars: along the foot of the platform, round the ordination hall, down the avenue, on the terrace by the river
  const jars = [],
    benches = [];
  for (let s = 0; s < 4; s++)
    for (const t of [-20.6, -4.6, 4.6, 20.6]) {
      const [x, z] = spin(s, t, 29.6);
      jars.push({ x, y: 0.08, z, a: t, s: 1 + 0.12 * sin(t * 3 + s) });
    }
  for (const x of [-15.5, -9.3, 9.3, 15.5]) for (const z of [-15.6, 15.6]) jars.push({ x: YARD.c[0] + x, y: 0.08, z: YARD.c[1] + z, a: x }); // prettier-ignore
  for (let u = 15; u < 60; u += 14) for (const v of [90.9, 103.1]) jars.push({ ...at(u, v), y: 0.1, a: u, s: 1.15 });
  for (const s of [1, -1]) for (const e of [3.6, 6.6]) jars.push({ x: GATE[0] + 11.6, y: 0.08, z: GATE[1] + s * e * 1.75, a: e, s: 1.2 }); // prettier-ignore
  for (const [u, v, a] of [[68.4, 88, 0], [73.4, 77, 0.2], [74.6, 56, 0], [82.6, 33, 0.35], [88.6, 19, 0.3], [92.4, 7, 0.2], [95, -8, 0.1], [22.6, 71, 0], [22.6, 53, 0], [47.6, 86, PI / 2], [30, 41.9, PI / 2], [-30, 57, PI / 2], [-14, 57, PI / 2]]) benches.push({ ...at(u, v), y: 0.1, a: a + PI / 2 }); // prettier-ignore
  all.push(new Crowd(F.jar, jars, { reach: 190 * k, still: true }, fig), new Crowd(F.bench, benches, { reach: 120 * k, still: true }, fig)); // prettier-ignore
  // visitors in small groups, many of them in hired costumes
  const r = rnd(77),
    kinds = [[], [], []],
    SILK = [0xc2305a, 0xe0a52c, 0x2f7f9e, 0x7a3f8f, 0x2f8f5b, 0xe7d9c0, 0xd8674a, 0xe58fae],
    SHIRT = [0xf0eee6, 0xe6e2d8, 0x3e6d8e, 0xb23a48, 0x2f4f3e, 0xd8b6a4, 0x23252b, 0x7ea3b8],
    pick = (L) => L[floor(r() * L.length)],
    put = (x, y, z, n) => {
      const t = r() * 6.28,
        party = r() < 0.55;
      for (let i = 0; i < n; i++) {
        const q = t + (i * 6.28) / n,
          o = n > 1 ? 0.5 + r() * 0.35 : 0,
          kind = party ? (r() < 0.35 ? 1 : r() < 0.7 ? 0 : 2) : r() < 0.88 ? 2 : 0;
        kinds[kind].push({ x: x + sin(q) * o, y, z: z + cos(q) * o, a: q + PI + (r() - 0.5), s: 0.92 + r() * 0.12, c: kind < 2 ? pick(SILK) : pick(SHIRT) }); // prettier-ignore
      }
    };
  for (let i = 0; i < (small ? 9 : 18); i++) {
    const s = floor(r() * 4),
      [x, z] = spin(s, (r() - 0.5) * 48, 31 + r() * 3.6);
    put(x, 0.08, z, 1 + floor(r() * 3.2));
    if (i % 3 === 0)
      put(...((p) => [p[0], FLOOR, p[1]])(spin(s, 6 + r() * 8 * (r() < 0.5 ? 1 : -1), 19.2 + r() * 1.6)), 1 + floor(r() * 2));
    if (i % 2 === 0) put(...((p) => [p[0], 0.1, p[1]])(R(8 + r() * 56, 92.5 + r() * 9)), 1 + floor(r() * 3)); // prettier-ignore
    if (i % 2) put(...((p) => [p[0], 0.1, p[1]])(R(73 + r() * 3, 46 + r() * 28)), 1 + floor(r() * 3)); // prettier-ignore
  }
  // a few always pose where the eye falls first: at the foot of the stairs, before the giants
  for (const [x, z, y] of [[2.6, 23.4, FLOOR], [23.4, -2.4, FLOOR], [-22.8, 3, FLOOR], [GATE[0] + 14, GATE[1] + 1.6, 0.1], [GATE[0] + 17.5, GATE[1] - 2.2, 0.1]]) put(x, y, z, 2); // prettier-ignore
  // waiting for the ferry on the floating stages
  for (const [u, v, n] of [[86.2, 91.5, 2], [86.9, 98.5, 3], [109.8, 1.6, 2], [109, 8, 1], [113.6, -19, 2]]) put(...((q) => [q[0], -0.9, q[1]])(R(u, v)), n); // prettier-ignore
  const monks = [[20, 95.6, 1.7], [21.1, 95.9, 1.6], [-24, 63, 0.2], [-23, 62.4, -0.4], [24, 34, 2.2]].map(([u, v, a]) => ({ ...at(u, v), y: 0.1, a, s: 1 })); // prettier-ignore
  monks.push({ x: YARD.c[0] + 13, y: 0.1, z: YARD.c[1] + 17, a: 1, s: 1 }, { x: YARD.c[0] - 3, y: 0.1, z: YARD.c[1] - 17.4, a: 2, s: 1 }); // prettier-ignore
  all.push(new Crowd(F.monk, monks, { reach: 140 * k, still: true, sway: 0.01 }, fig));
  [F.lady, F.parasol, F.traveller].forEach((f, i) => {
    if (!kinds[i].length) return;
    all.push(new Crowd((b) => f(b, true), kinds[i], { reach: 20 * k, from: 1, max: 12, band: V(0, 0, 15 * k, 4), sway: 0.012 }, fig)); // prettier-ignore
    all.push(new Crowd((b) => F.passer(b, i), kinds[i], { reach: 140 * k, still: true, band: V(15 * k, 4, 0, 0), sway: 0.012 }, fig)); // prettier-ignore
  });
  return all;
}
const at = (u, v) => (([x, z]) => ({ x, z }))(R(u, v));
