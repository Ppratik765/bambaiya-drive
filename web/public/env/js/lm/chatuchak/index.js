// Chatuchak weekend market: twenty-seven sections of long low sheds on their surveyed lines, roof by roof (plan.js, sheds.js), the stalls in
// their alleys (lanes.js), the lane with its canopies, the clock tower (tower.js), and the market halls and malls around them (halls.js).
import * as THREE from 'three';
import { hooks, later } from '../../hooks.js';
import { camera, shadowsDirty, hour, Q } from '../../engine.js';
import { Mk } from '../oldtown/mk.js';
import { clock, uni } from './skin.js';
import { far as roofs, fine, LANE } from './sheds.js';
import { ground, lines } from './ground.js';
import { tower } from './tower.js';
import { halls } from './halls.js';
import { depot, cars } from './depot.js';
import { lanes } from './lanes.js';
import { MODELS, Copies } from './models.js';
import { sheet } from './signs.js';
import { always, show, copies, watch, load } from './stage.js';
import * as life from './life.js';
export const at = [2102, 6132];
export const range = 1500;
export const replaces = [];
export const landmarks = [];
export const stat = { load };
const FINE = [900, 1250], // the smaller parts of roofs and halls
  CLOSE = [190, 270]; // stalls and alleys
function* build() {
  const F = new Mk(),
    N = new Mk();
  ground(F);
  yield;
  yield* roofs(F);
  yield* halls(F, N);
  tower(F, N);
  depot(F, N);
  yield;
  stat.far = F.tris;
  always(F);
  shadowsDirty();
  yield;
  lines(N);
  yield* fine(N);
  stat.fine = N.tris;
  show(N, ...FINE);
  yield;
  yield* sheet(uni.tSign);
  const near = [],
    K = new Copies();
  yield* lanes((i) => (near[Math.min(i, 4)] ??= new Mk()), K);
  stat.near = near.map((m) => m.tris);
  for (const m of near) {
    show(m, ...CLOSE, false);
    yield;
  }
  stat.copies = {};
  for (const k in K.k) {
    const [draw, reach, shade] = MODELS[k],
      m = new Mk();
    draw(m.at(0, 0));
    stat.copies[k] = [K.k[k].length / 12, m.tris];
    // tents and umbrellas colour the lane from far off: small machines see them as far as the others do
    const roof = k === 'tent' || k === 'umbrella';
    copies(m, Q.near < 2000 && !roof ? half(K.k[k]) : K.k[k], Q.near < 2000 && roof ? reach * 1.8 : reach, {
      shade,
      from: { ac: MODELS.acNear[1], soul: Q.near < 2000 ? 330 : 350 }[k] || 0,
      walk: k === 'soul',
    });
    yield;
  }
  life.green();
  yield;
  life.lamps();
  life.wheels();
  cars();
  yield;
  life.carts();
  yield;
  life.people(hour);
}
// every other copy, for small machines
const half = (a) => a.filter((_, i) => Math.floor(i / 12) % 2 === 0);
export function init() {
  hooks.hour.push(clock);
  life.start();
  clock(hour);
  // the lit lane, for the light it throws
  LANE.mid.forEach((p, i) => {
    const q = LANE.mid[i + 1];
    if (q) uni.uRing.value[i] = new THREE.Vector4(p[0], -p[1], q[0], -q[1]);
  });
  const it = build(),
    step = () => {
      const t = performance.now(),
        end = it.next().done;
      stat.ms = (stat.ms || 0) + performance.now() - t;
      if (!end) later(step);
    };
  later(step);
}
export const update = (dt, eye) => watch(eye, camera);
