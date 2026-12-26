// Asiatique: the 60 m wheel over the river, the quayside warehouses of the East Asiatic Company as a night market, the two white domes.
import * as THREE from 'three';
import { add, mat, moving } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { SOLID_VS, SOLID_FS } from '../../hero/solid.js';
import { lights } from '../../hero/pool.js';
import { Build } from '../../build.js';
import { M, U, frame, shed, tables, cos, sin, PI, hash } from './lib.js';
import { ship } from './ship.js';
import { floodlit } from './floodlit.js';
import { palms } from './palm.js';
export const WHEEL = [-2928.5, -4380], // its foot; the axle runs across the long, narrow base
  WA = -0.759,
  R = 27.6,
  HUB = 31.6,
  CABINS = 42;
const HALLS = [
  // centre, length, width, bearing, eave, rise, roofs, colour, raised vent
  [-2994.1, -4384, 56.6, 32.9, -0.714, 7.5, 4.2, 2, 0xd9c9a4],
  [-3018.7, -4415.2, 68.1, 35.6, -0.777, 7.5, 4.2, 2, 0xcfc4a8],
  [-3047.1, -4442.4, 71.8, 33.6, -0.822, 7.5, 4.2, 2, 0xdedcd4],
  [-2941.1, -4420.1, 37.8, 23, -0.769, 7, 4, 1, 0xc07a4c],
  [-2974.5, -4451.9, 36.4, 35.9, -0.781, 7, 4, 2, 0xc07a4c],
  [-2900.9, -4465.2, 76.9, 33.1, -0.726, 8, 5, 1, 0xd8bfa2, 1],
  [-2932.1, -4496.9, 73.2, 42.6, -0.793, 8, 5.4, 1, 0xd8bfa2, 1],
  [-2960.8, -4539.6, 99, 35.6, -0.806, 7.5, 4.6, 2, 0xb49a90],
  [-2992.5, -4568.6, 108, 33.1, -0.811, 7.5, 4.6, 2, 0xb49a90],
  [-3071, -4480.6, 83.7, 39.5, -0.807, 9, 5, 2, 0x7d4a40],
  [-3007.7, -4485.4, 37, 32.4, -0.826, 7, 3.6, 2, 0x6a5a56],
];
const DOMES = [[-3137.6, -4490, 24.8, 17], [-3099.8, -4524.7, 20.4, 13]]; // prettier-ignore
const ring = (b, r, z, w, seg = 84) => {
  for (let i = 0; i < seg; i++) {
    const [t, u] = [(i / seg) * 2 * PI, ((i + 1) / seg) * 2 * PI];
    b.rod([r * cos(t), r * sin(t), z], [r * cos(u), r * sin(u), z], w, w, 5);
  }
};
export function asiatiqueFar(b) {
  for (const [x, y, L, W, a, e, r, n, c] of HALLS) {
    const long = W > L,
      [l, m] = long ? [W / 2 - 0.4, L] : [L / 2 - 0.4, W];
    b.at(x, y, a + (long ? PI / 2 : 0));
    b.ink(0xcdb98e, M.white).box(0, 0, 0, 2 * l, e - 0.4, m - 0.8);
    for (let i = 0; i < n; i++) {
      const w = m / n,
        z = -m / 2 + (i + 0.5) * w,
        P = (s, k) => b.P(s * l, e - 0.4 + (k ? 0 : r), z + (k * (w - 0.8)) / 2);
      b.ink(c, M.leaf).quad(P(-1, 1), P(1, 1), P(1, 0), P(-1, 0));
      b.quad(P(1, -1), P(-1, -1), P(-1, 0), P(1, 0));
      b.ink(0xcdb98e, M.white).tri(P(1, 1), P(1, -1), P(1, 0));
      b.tri(P(-1, -1), P(-1, 1), P(-1, 0));
    }
    // the light of the shops, one line round the foot of the walls
    b.ink(0xffc98a, M.lamp);
    for (const s of [-1, 1]) b.box(0, 2.4, s * (m / 2 - 0.3), 2 * l, 0.7, 0.1).box(s * (l + 0.1), 2.4, 0, 0.1, 0.9, m - 1);
  }
  for (const [x, y, r, h] of DOMES) b.at(x, y).ink(0xeceae4, M.white).loft([[r - 0.5, 0], [r * 0.93, h * 0.4], [r * 0.7, h * 0.74], [r * 0.36, h * 0.94], [0.1, h - 0.4]], 20); // prettier-ignore
  // the legs of the wheel; the wheel itself turns, see below
  b.at(...WHEEL, WA).ink(0xe8eaec, M.metal);
  legs(b, 5);
}
function legs(b, seg) {
  for (const s of [-1, 1]) {
    for (const u of [-15.5, 15.5]) b.rod([u, 1.6, s * 5.6], [0, HUB, s * 2.6], 0.62, 0.42, seg + 1);
    b.rod([-9.3, 13.4, s * 4.4], [9.3, 13.4, s * 4.4], 0.22, 0.22, seg);
    b.rod([0, HUB, s * 1.4], [0, HUB, s * 3.4], 1.3, 1.3, seg + 5);
  }
  b.box(0, 0, 0, 46, 1.6, 15);
}
// ---- the turning wheel: one mesh for rim and spokes, one instanced for the cabins ----
let wheel;
export function wheelInit({ small }) {
  const b = new Build(),
    H = { steel: 11, led: 13, neon: 28 };
  b.ink(0xf0f2f4, H.steel);
  for (const s of [-1, 1]) {
    ring(b, R, s * 1.15, 0.2, small ? 42 : 84);
    ring(b, R - 1.9, s * 0.9, 0.12, small ? 42 : 84);
    for (let i = 0; i < CABINS; i++) {
      const t = (i / CABINS) * 2 * PI,
        [c, q] = [cos(t), sin(t)];
      b.ink(0xf0f2f4, H.steel).rod([c, q, s * 1.5], [R * c, R * q, s * 1.1], 0.06, 0.06, 4);
      b.rod([R * c, R * q, 1.15 * s], [R * c, R * q, 0], 0.09, 0.09, 4);
      const u = ((i + 0.5) / CABINS) * 2 * PI;
      b.rod([(R - 1.9) * c, (R - 1.9) * q, s * 0.9], [R * cos(u), R * sin(u), s * 1.15], 0.07, 0.07, 3);
    }
  }
  // tubes of light on the spokes and the rim: a separate material so that their colours can run
  b.ink(0xffffff, H.neon);
  for (const s of [-1, 1]) {
    ring(b, R + 0.05, s * 1.42, 0.09, small ? 42 : 84);
    for (let i = 0; i < CABINS; i++) {
      const t = (i / CABINS) * 2 * PI;
      b.rod([3 * cos(t), 3 * sin(t), s * 1.6], [(R - 0.4) * cos(t), (R - 0.4) * sin(t), s * 1.24], 0.075, 0.075, 3);
    }
  }
  const spin = { uA: { value: 0 }, uAt: { value: new THREE.Vector4(WHEEL[0], HUB, -WHEEL[1], WA) }, ...lights },
    // turn in the plane of the wheel, then stand it on its foot
    head = 'uniform float uA; uniform vec4 uAt;\n',
    place = `
  float cA = cos(uA), sA = sin(uA), cB = cos(uAt.w), sB = sin(uAt.w);
  vec3 q0 = vec3(position.x * cA - position.y * sA, position.x * sA + position.y * cA, position.z);
  vec3 n0 = vec3(normal.x * cA - normal.y * sA, normal.x * sA + normal.y * cA, normal.z);`,
    out = `
  vP = vec3(q0.x * cB + q0.z * sB, q0.y, -q0.x * sB + q0.z * cB) + uAt.xyz;
  vN = vec3(n0.x * cB + n0.z * sB, n0.y, -n0.x * sB + n0.z * cB);`,
    // colours chase round the wheel in slow waves after dark
    fs = SOLID_FS.replace(
      'e = a * uNight * 3.4;',
      'float wr = length(vW), wt = vW.x; vec3 hue = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + wr * .022 - uTime * .07 + wt * .16)); e = mix(vec3(1.), hue, .8) * a * uNight * 3.;',
    ),
    vs = SOLID_VS.slice(0, SOLID_VS.indexOf('void main'));
  // vW of the light tubes: their own place on the wheel
  const g = b.geo(),
    W = g.attributes.aW.array,
    P = g.attributes.position.array,
    m = g.attributes.aM.array;
  for (let i = 0; i < m.length; i++)
    if (m[i] === H.neon) {
      const [x, y] = [P[i * 3], P[i * 3 + 1]];
      W[i * 2] = x;
      W[i * 2 + 1] = y;
    }
  const main = (inst) => `void main() { vM = aM; vW = aW; vC = aC; vK = vec3(0., .5, 0.); ${inst ? '' : place}${out}
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const wm = moving(mat(head + vs + main(false), COMMON + fs, spin, { side: 2 }));
  wheel = { spin, rim: add(g, wm, null) };
  // a cabin hangs level whatever the wheel does
  const c = new Build();
  c.ink(0xf4f5f6, 33).loft([[0.2, 0.05], [0.95, 0], [1.02, 0.5]], 10, 0, -2.5).loft([[1.02, 1.75], [0.9, 2.15], [0.3, 2.35], [0.1, 2.4]], 10, 0, -2.5); // prettier-ignore
  c.ink(0x28343a, 20).loft([[1, 0.5], [1, 1.75]], 10, 0, -2.5); // prettier-ignore
  c.ink(0xffd9a0, 28).loft([[1.03, 1.62], [1.03, 1.74]], 10, 0, -2.5); // prettier-ignore
  c.ink(0xd8dcde, 11).rod([0, -0.2, -1.1], [0, 0, -1.1], 0.08, 0.08, 4);
  const cg = c.geo(),
    ig = new THREE.InstancedBufferGeometry();
  for (const n in cg.attributes) ig.setAttribute(n, cg.attributes[n]);
  ig.setAttribute(
    'iN',
    new THREE.InstancedBufferAttribute(
      new Float32Array(CABINS).map((_, i) => (i / CABINS) * 2 * PI),
      1,
    ),
  );
  ig.instanceCount = CABINS;
  ig.boundingSphere = new THREE.Sphere(new THREE.Vector3(WHEEL[0], HUB, -WHEEL[1]), 40);
  const cabin = `attribute float iN;
void main() {
  vM = aM; vW = aW; vK = vec3(0., .5, 0.);
  vC = aC;
  float t = iN + uA, cB = cos(uAt.w), sB = sin(uAt.w);
  vec3 q0 = position + vec3(cos(t), sin(t), 0.) * ${R.toFixed(2)}, n0 = normal;${out}
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
  wheel.cabs = add(ig, moving(mat(head + vs + cabin, COMMON + SOLID_FS, spin, { side: 2 })), null);
  g.computeBoundingSphere();
  g.boundingSphere.center.set(WHEEL[0], HUB, -WHEEL[1]);
}
export function wheelTurn(dt, eye) {
  if (!wheel) return;
  const d = Math.hypot(WHEEL[0] - eye.x, WHEEL[1] + eye.z, eye.y);
  wheel.spin.uA.value += Math.min(dt, 0.1) * 0.021; // five minutes a turn
  wheel.cabs.a.visible = d < 3200;
  wheel.rim.a.visible = d < 9000;
}
const NAMES = ['โกดัง 1  CHAROENKRUNG', 'โกดัง 2  FACTORY ROW', 'โกดัง 3  TOWN SQUARE', 'โกดัง 4  RIVERSIDE', 'โกดัง 5  NIGHT MARKET', 'โกดัง 6  THE SAWMILL', 'โกดัง 7  PUPPET HOUSE', 'โกดัง 8  RICE STORE']; // prettier-ignore
export function* asiatique(k) {
  const H = k.H;
  k.style({ name: 'rv-hall', from: 'rv-ware', mat: 'plaster', wall: 0xcdb98e, trim: 0x3d4a48, joint: [0, 0], bay: 4, side: 0.7, sill: 1.2, head: 0.5, panes: [4, 3], street: 'shop', ground: 4.4, streetBay: 4.1, lit: 1.3, warm: 0.9, dirt: 0.55 }); // prettier-ignore
  for (const [x, y, L, W, a, e, r, n, c, vent] of HALLS)
    shed(k, U.rect(x, y, L, W, a), e, r, { n, roof: c, style: 'rv-hall', vent });
  yield;
  // ---- the ends of the halls: pilasters, a steel window in every gable lit from inside, a striped awning over the shops, a name board ----
  const ends = [];
  HALLS.forEach(([x, y, L, W, a, e, r, n], h) => {
    const long = W > L,
      [l, m] = long ? [W, L] : [L, W],
      A = a + (long ? PI / 2 : 0);
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const w = m / n,
          c = frame(x, y, A)((s * l) / 2, -s * (-m / 2 + (i + 0.5) * w));
        ends.push({ c, a: A + (s > 0 ? 0 : PI), w, e, r, h, i }); // a: the way this front looks
      }
  });
  for (let q = 0; q < ends.length; q += 6) {
    const E = ends.slice(q, q + 6);
    floodlit(
      k,
      E.flatMap(({ c, a, w, e }) => {
        const f = frame(...c, a);
        return [-0.33, 0.33].map((t) => ({ at: [...f(2.7, t * w), 4.9], aim: [...f(0, t * w * 0.7), e + 1], color: 0xffd6a6, power: 1.15, wide: 0.72, near: 3.6 })); // prettier-ignore
      }),
      (b) => {
        for (const { c, a, w, e, r, h } of E) {
          b.at(...c, a);
          const plaster = 0xd8c598,
            steel = 0x2f3b3a,
            up = (z) => e + r * (1 - Math.abs(z) / (w / 2)),
            bar = (p, q, t = 0.07) => b.rod(p, q, t, t, 4);
          // wall skin over the plain one, pilasters, a coping that follows the gable
          b.ink(plaster, H.clean);
          // in small pieces, so that the cones of the lamps come out round
          for (let i = 0; i < 16; i++) {
            const [z0, z1] = [-w / 2 + (i * w) / 16, -w / 2 + ((i + 1) * w) / 16],
              y = (z, j) => 4.5 + ((up(z) - 4.5) * j) / 5;
            for (let j = 0; j < 5; j++)
              b.quad(b.P(0.12, y(z1, j), z1), b.P(0.12, y(z0, j), z0), b.P(0.12, y(z0, j + 1), z0), b.P(0.12, y(z1, j + 1), z1));
          }
          for (const s of [-1, 1]) {
            b.box(0.2, 0, s * (w / 2 - 0.45), 0.5, e + 0.5, 0.9).box(0.25, e + 0.5, s * (w / 2 - 0.45), 0.75, 0.3, 1.1);
            b.rod([0.22, up(w / 2) + 0.1, (s * w) / 2], [0.22, up(0) + 0.1, 0], 0.24, 0.24, 4);
          }
          b.box(0.22, 4.4, 0, 0.4, 0.35, w);
          // the window: five panes wide, its head stepped under the slope
          const W2 = w * 0.29,
            top = (z) => Math.min(up(z) - 1.1, e + r * 0.62);
          for (let i = 0; i < 6; i++) {
            const [z0, z1] = [-W2 + (i * W2) / 3, -W2 + ((i + 1) * W2) / 3],
              t0 = top(z0),
              t1 = top(z1),
              g = hash(h * 7 + i, w);
            b.ink([0x5a4226, 0x6e5534, 0x3f3020, 0x5c5546, 0x2c2c30][(g * 5) | 0], H.neon).quad(
              b.P(0.17, 5.5, z1),
              b.P(0.17, 5.5, z0),
              b.P(0.17, t0, z0),
              b.P(0.17, t1, z1),
            );
            b.ink(steel, H.steel);
            bar([0.22, 5.5, z0], [0.22, t0, z0], 0.05);
            bar([0.22, t0, z0], [0.22, t1, z1]);
          }
          for (const y of [5.5, 6.9, 8.3]) if (y < e + r * 0.5) bar([0.22, y, -W2], [0.22, y, W2], y < 6 ? 0.12 : 0.05);
          bar([0.22, 5.5, W2], [0.22, top(W2), W2]);
          b.ink(steel, H.grille).box(0.2, e + r * 0.7, 0, 0.2, 0.8, 0.9);
          // awning: striped canvas on brackets, a scalloped edge, a line of bulbs under it
          b.ink([0xa8402c, 0x2f5a4c, 0xb07a2a, 0x2f4a6a][h % 4], H.cloth);
          const aw = w / 2 - 1;
          b.quad(b.P(0.4, 4.5, aw), b.P(0.4, 4.5, -aw), b.P(2.9, 3.5, -aw), b.P(2.9, 3.5, aw), null, [[aw, 0], [-aw, 0], [-aw, 2.7], [aw, 2.7]]); // prettier-ignore
          b.quad(b.P(2.9, 3.5, aw), b.P(2.9, 3.5, -aw), b.P(2.9, 3.1, -aw), b.P(2.9, 3.1, aw), null, [[aw, 2.7], [-aw, 2.7], [-aw, 3.1], [aw, 3.1]]); // prettier-ignore
          b.ink(0xffd8a0, H.neon);
          for (let z = -aw + 0.6; z < aw; z += 1.25) b.loft([[0.01, 2.85], [0.08, 2.9], [0.08, 2.99], [0.01, 3.08]], 5, 2.75, 0, z); // prettier-ignore
          // swan-neck lamps over the board
          b.ink(steel, H.steel);
          for (const t of [-0.33, 0.33]) bar([0.2, 5.1, t * w], [1.5, 5.7, t * w], 0.04), b.loft([[0.04, 5.75], [0.28, 5.5]], 8, 1.6, 0, t * w); // prettier-ignore
        }
      },
      { cut: 3.2 },
    );
    yield;
  }
  ends.forEach(({ c, a, w, h, i }) => {
    if (i) return;
    const f = frame(...c, a);
    k.sign({ text: NAMES[h % NAMES.length], wall: [f(0.5, -w * 0.42), f(0.5, w * 0.42)], t: 0.5, h: 4.95, w: Math.min(w * 0.7, 11), high: 0.85, style: 'letters', color: 0xffe6bc, bright: 1.2 }); // prettier-ignore
  });
  for (const { c, a, w } of ends) { const f = frame(...c, a); k.glow(...f(3.4, 0), w * 0.5, 0xffd2a4, 3.4, 0.24); } // prettier-ignore
  yield;
  // roofs: strips of clear sheet that glow at night, ridge capping, a warm line under the long eaves
  k.solid((b) => {
    for (const [x, y, L, W, a, e, r, n] of HALLS) {
      const long = W > L,
        [l, m] = long ? [W, L] : [L, W];
      b.at(x, y, a + (long ? PI / 2 : 0));
      for (const s of [-1, 1]) b.ink(0xffb45e, H.neon).box(0, e - 0.25, s * (m / 2 + 0.3), l, 0.1, 0.08);
      for (let i = 0; i < n; i++) {
        const w = m / n / 2,
          z = -m / 2 + (2 * i + 1) * w,
          P = (u, t, s) => b.P(u, e + r * (1 - t) + 0.2, z + s * t * w);
        b.ink(0x8a8478, H.pipe).box(0, e + r + 0.12, z, l + 1, 0.14, 0.7);
        for (let u = -l / 2 + 5; u < l / 2 - 3; u += 9.2)
          for (const s of [-1, 1]) {
            const q = [P(u + 1.1 * s, 0.82, s), P(u - 1.1 * s, 0.82, s), P(u - 1.1 * s, 0.22, s), P(u + 1.1 * s, 0.22, s)];
            b.ink(0xf2e2bd, H.flood).quad(q[1], q[0], q[3], q[2]);
          }
      }
    }
  });
  yield;
  k.solid((b) => {
    b.at(...WHEEL, WA).ink(0xe8eaec, H.steel);
    legs(b, 9);
    // white light runs up the legs
    b.ink(0xcfe4ff, H.neon);
    for (const s of [-1, 1]) for (const u of [-15.5, 15.5]) b.rod([u, 1.6, s * 6.24], [0, HUB, s * 3.04], 0.1, 0.1, 4);
    b.ink(0x8a5a3c, H.deck).box(0, 1.6, 0, 46, 0.12, 15);
    b.ink(0x4fb0ff, H.neon).box(0, 1.2, 7.55, 46, 0.18, 0.06).box(0, 1.2, -7.55, 46, 0.18, 0.06);
    b.ink(0xe9e6dc, H.clean).box(-17, 1.7, 0, 9, 3.2, 6).ink(0xffd49a, H.neon).box(-17, 2, 3.04, 7, 2, 0.05);
    for (const [x, y, r, h] of DOMES) {
      b.at(x, y).ink(0xf2f0ea, H.washed).loft([[r, 0], [r, 0.4], [r * 0.93, h * 0.42], [r * 0.72, h * 0.75], [r * 0.38, h * 0.95], [0.1, h]], 40); // prettier-ignore
      b.ink(0xb060ff, H.neon).loft([[r + 0.05, 0.6], [r + 0.03, 0.8]], 40); // prettier-ignore
    }
  });
  yield;
  // ---- lanes between the halls: strings of bulbs from eave to eave, two rows of stalls ----
  const stall = k.prop('river stall', (b) => {
    b.ink(0x5a4632, H.steel);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.rod([s * 1.25, 0, t * 0.95], [s * 1.25, 2.15, t * 0.95], 0.03, 0.03, 4);
    b.ink(0xffffff, H.cloth);
    for (const t of [-1, 1]) b.quad(b.P(-1.4 * t, 2.1, 1.15 * t), b.P(1.4 * t, 2.1, 1.15 * t), b.P(1.4 * t, 2.75, 0), b.P(-1.4 * t, 2.75, 0), null, [[0, 0], [2.8, 0], [2.8, 1.3], [0, 1.3]]); // prettier-ignore
    b.ink(0x7a5a3a, H.deck).box(0, 0, 0.3, 2.5, 0.8, 1).ink(0xd9cdb4, H.clean).box(0, 0.8, 0.3, 2.6, 0.05, 1.1);
    const goods = [0xc0392b, 0xe0a030, 0x2f7f6a, 0xe8e0d0, 0x31507a, 0xb0563a, 0xd6c23a];
    for (let i = 0; i < 9; i++) b.ink(goods[(i * 5) % 7], H.clean).box(-1.05 + (i % 5) * 0.52, 0.85, 0.05 + ((i / 5) | 0) * 0.45, 0.4, 0.12 + 0.22 * hash(i), 0.34);
    b.ink(goods[4], H.cloth).box(0, 0.9, -0.9, 2.4, 1.1, 0.04);
    b.ink(0xffd49a, H.neon);
    for (const u of [-0.8, 0, 0.8]) b.loft([[0.01, 1.92], [0.08, 1.96], [0.08, 2.05], [0.01, 2.12]], 5, u, 0, 0.5); // prettier-ignore
  }, { range: 420 }); // prettier-ignore
  const lane = (x0, y0, x1, y1, n, w) => {
    const a = Math.atan2(y1 - y0, x1 - x0),
      L = Math.hypot(x1 - x0, y1 - y0),
      f = frame(x0, y0, a);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * L) / n;
      k.bulbs([...f(u - 2.5, -w / 2), 6.6], [...f(u + 2.5, w / 2), 6.6], { n: 8, sag: 1 });
      k.bulbs([...f(u + 2.5, w / 2), 6.6], [...f(u + L / n - 2.5, -w / 2), 6.6], { n: 8, sag: 1 });
      k.glow(...f(u, 0), 8, i % 3 ? 0xffb768 : 0xffd2a0, 1.2);
      for (const s of [-1, 1])
        if (hash(i, s + x0) > 0.25 && w > 6)
          stall(...f(u + 1.2 * hash(i, s), s * (w / 2 - 1.5)), 0.1, { a: a + (s > 0 ? 0 : PI), color: [0xb23a28, 0xe8dcc0, 0x2f6a58, 0x3a5f8a, 0xd8962e][(hash(i * 3, s + y0) * 5) | 0] }); // prettier-ignore
    }
  };
  lane(-2978, -4421, -2908, -4488, 13, 9);
  lane(-3026, -4392, -2990, -4436, 7, 4);
  lane(-3058, -4424, -3006, -4474, 9, 5);
  lane(-2990, -4478, -2930, -4538, 11, 8);
  lane(-3004, -4512, -2948, -4570, 10, 4);
  lane(-2990, -4432, -2966, -4408, 5, 14);
  yield;
  const palm = palms(k),
    table = tables(k);
  // ---- the quay: paving, a boarded walk along the edge, palms, lamps with bulbs between them, tables ----
  const quay = frame(-3030, -4362, 0.73); // u along the river upstream, v towards the water
  k.flat([quay(-92, -14), quay(70, -14), quay(70, 13), quay(-92, 13)], 0.2, 'rv-paving');
  k.flat([quay(-92, 7.4), quay(70, 7.4), quay(70, 12.6), quay(-92, 12.6)], 0.27, 'rv-boards');
  let last = null;
  for (let i = 0; i < 17; i++) {
    palm(...quay(-86 + i * 9.4, 6.6), 0.2, 8 + (i % 3), i);
    const p = quay(-81 + i * 9.4, 12);
    k.lamp(...p, 4.4, { color: 0xffd08a, size: 0.26, power: 2.2 });
    k.glow(...quay(-81 + i * 9.4, 10), 6.5, 0xffc27c, 4.5, 0.3);
    k.pole(...p, 0.2, 4.2, 0.07, 0x30302c);
    if (last) k.bulbs([...last, 4.1], [...p, 4.1], { n: 10, sag: 0.8 });
    last = p;
  }
  for (const [P, o] of [[[quay(-92, 12.7), quay(-14, 12.7)], 0], [[quay(-8, 12.7), quay(70, 12.7)], 0]]) k.fence(P, 0.27, { glass: false }); // prettier-ignore
  for (let i = 0; i < 30; i++) {
    const u = -90 + i * 5.4 + hash(i, 5) * 2,
      v = i % 2 ? -4.5 : -8;
    if (u > -12 && u < 12) continue;
    const p = quay(u, v + hash(i, 8));
    table(...p, 0.2, { a: i, color: [0xa8402c, 0xe8dcc0, 0x2f5a4c][i % 3] });
    k.lamp(...p, 2.2, { color: 0xffc27a, size: 0.13, power: 1.5 });
    k.glow(...p, 3.6, 0xffc27a, 3, 0.26);
  }
  yield;
  // tall plain letters on a frame over the awnings of the third hall, as on the old company's sheds
  const [p, q] = [quay(-52, -10.8), quay(-82, -10.8)];
  k.sign({ text: 'ASIATIQUE', wall: [p, q], t: 0.5, h: 8.3, w: 29, high: 3.7, style: 'letters', color: 0xffe0a8, bright: 1.5, depth: 0.5 }); // prettier-ignore
  k.solid((b) => {
    b.at(-3030, -4362, 0.73).ink(0x3a3834, H.steel);
    for (const h of [8, 12.2]) b.rod([-82, h, 11], [-52, h, 11], 0.09, 0.09, 5);
    for (let i = 0; i <= 8; i++) {
      const u = -82 + i * 3.75;
      b.rod([u, 8, 11], [u, 12.2, 11], 0.05, 0.05, 4).rod([u, 8, 11], [u, 7.4, 12.6], 0.06, 0.06, 4).rod([u, 12.2, 11], [u, 8, 12.4], 0.04, 0.04, 4); // prettier-ignore
    }
  });
  carousel(k, ...quay(1, -3.4), 6.2);
  const lee = quay(12, 20.4);
  ship(k, ...lee, 0.73, -1.6);
  // gangway from the quay up to her rail
  k.solid((b) => {
    b.at(...quay(15, 13), 0.73).ink(0x8f6e4c, H.deck);
    b.quad(b.P(-0.9, 0.3, 1.2), b.P(0.9, 0.3, 1.2), b.P(0.9, 2.1, -4), b.P(-0.9, 2.1, -4));
    b.ink(0xffc070, H.neon);
    for (const s of [-0.95, 0.95]) b.rod([s, 0.5, 1.2], [s, 2.3, -4], 0.05, 0.05, 4);
  });
}
// a merry-go-round under a striped tent, as the round roof on the quay in the photograph
function carousel(k, x, y, r) {
  const H = k.H;
  k.solid((b) => {
    b.at(x, y, 0, 0.2).ink(0x7a2f26, H.clean).loft([[r, 0], [r, 0.4], [0, 0.4]], 28); // prettier-ignore
    b.ink(0xe8c274, H.neon).loft([[1.5, 0.5], [1.5, 3.9]], 14); // prettier-ignore
    b.ink(0xd8b050, H.gilt).loft([[1.62, 0.4], [1.62, 0.9]], 14).loft([[1.62, 3.4], [1.9, 4.1]], 14); // prettier-ignore
    const n = 16;
    for (let i = 0; i < n; i++) {
      const [t, u] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI],
        P = (q, h, w) => b.P(q * cos(w), h, q * sin(w));
      b.ink(i % 2 ? 0xc23c2e : 0xf2e6cc, H.flood);
      b.quad(P(r + 0.5, 4.1, u), P(r + 0.5, 4.1, t), P(1.2, 6.6, t), P(1.2, 6.6, u));
      b.tri(P(1.2, 6.6, u), P(1.2, 6.6, t), P(0, 7.9, t));
      b.quad(P(r + 0.5, 3.4, u), P(r + 0.5, 3.4, t), P(r + 0.5, 4.1, t), P(r + 0.5, 4.1, u));
      b.ink(0xffe0a8, H.neon);
      for (const w of [t, (t + u) / 2]) b.loft([[0.01, 3.2], [0.1, 3.32], [0.01, 3.45]], 5, (r + 0.55) * cos(w), 0, (r + 0.55) * sin(w)); // prettier-ignore
      b.loft([[0.01, 0], [0.07, 0.08], [0.01, 0.16]], 4, (r * 0.55 + 0.5) * cos(t), 5.2, (r * 0.55 + 0.5) * sin(t)); // prettier-ignore
      // horses on brass poles
      const q = i % 2 ? r - 1.1 : r - 2.7,
        lift = 0.9 + 0.35 * sin(i * 2.4);
      b.ink(0xe0b860, H.gilt).rod([q * cos(t), 0.4, q * sin(t)], [q * cos(t), 3.9, q * sin(t)], 0.045, 0.045, 5);
      b.push()
        .move(q * cos(t), lift, q * sin(t))
        .turn(-t - PI / 2);
      b.ink([0xf2efe6, 0x8a5a3a, 0x3a3634, 0xd8c8a8][i % 4], H.clean).box(0, 0, 0, 1.1, 0.42, 0.36, 0.85).box(0.62, 0.25, 0, 0.3, 0.7, 0.22, 0.7).box(0.82, 0.78, 0, 0.5, 0.24, 0.2, 0.8); // prettier-ignore
      for (const [g, v] of [[0.42, 0.1], [0.42, -0.1], [-0.42, 0.1], [-0.42, -0.1]]) b.box(g, -0.55, v, 0.12, 0.6, 0.1); // prettier-ignore
      b.ink([0xb23a28, 0x2f5a8a, 0xd8962e][i % 3], H.clean).box(-0.02, 0.36, 0, 0.42, 0.12, 0.42);
      b.pop();
    }
    b.ink(0xe0b860, H.gilt).loft([[0.12, 7.8], [0.24, 8.1], [0.03, 8.9]], 7); // prettier-ignore
  });
  k.glow(x, y, r * 1.7, 0xffc88a, 5, 0.26);
  k.lamp(x, y, 3.7, { color: 0xffd6a0, size: 0.5, power: 2 });
}
