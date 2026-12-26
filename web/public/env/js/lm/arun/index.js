// Wat Arun, the Temple of Dawn: the great prang on its terraces, four satellites and four mondops, the ordination hall in its cloister,
// the halls, gates and pavilions round them, and the river front. One light mesh of the whole site is always there; the full
// models and the figures take over near the eye, dithered into each other over some 90 metres so that nothing jumps.
import * as THREE from 'three';
import { add, mat, Q, shadowsDirty } from '../../engine.js';
import { later } from '../../hooks.js';
import { addLamps } from '../../lights.js';
import { plant } from '../../trees.js';
import { Clay } from './clay.js';
import { SKIN_VS, SKIN_FS } from './skin.js';
import { at, TURN, world } from './site.js';
import * as P from './prang.js';
import { halls } from './halls.js';
import { ground, furnish, LAMPS, TREES } from './grounds.js';
import { company } from './company.js';
export { at };
export const range = 1300;
export const replaces = ['Wat Arun'];
export const landmarks = [];
const NEAR = 700, // the full models stand within this distance
  BLEND = 90,
  DEPTH = 'void main(){gl_FragColor=vec4(1.);}',
  v = (value) => ({ value }),
  fig = v(0), // reach of the figures; 0 until they are there
  far = [],
  near = [];
let crowds = [];
// a model in the site's frame becomes a mesh in the world
function put(b, list, o = {}) {
  const g = b.geo(),
    M = new THREE.Matrix4().makeRotationY(TURN).setPosition(at[0], 0, -at[1]),
    n = g.attributes.aN,
    c = Math.cos(TURN),
    s = Math.sin(TURN);
  g.applyMatrix4(M);
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i),
      z = n.getZ(i);
    n.setXYZW(i, x * c + z * s, n.getY(i), -x * s + z * c, n.getW(i));
  }
  const m = add(
    g,
    mat(SKIN_VS, SKIN_FS, { uBand: v(new THREE.Vector4(0, 0, 0, 0)), uFig: fig, ...o.uniforms }, { side: 2, ...o.opts }),
    mat(SKIN_VS, DEPTH, {}, { side: 2 }),
    o.order ?? 0,
  );
  m.tris = b.tris();
  list.push(m);
  shadowsDirty();
  return m;
}
function* temple(b, fine) {
  P.platform(b, fine);
  yield;
  P.greatPrang(b, fine);
  yield;
  for (let k = 0; k < 4; k++) {
    corner(b, k, fine);
    yield;
  }
}
// a satellite on its corner and the mondop on the side next to it
function corner(b, k, fine) {
  b.push().turn((k * Math.PI) / 2);
  b.push().move(P.SAT, 0, P.SAT);
  P.satellite(b, fine);
  b.pop().push().move(0, 0, P.MON);
  P.mondop(b, fine);
  b.pop().pop();
}
// run a shared-out job in one go
const all = (job) => {
  while (!job.next().done);
};
export function init() {
  const b = new Clay(60000);
  later(() => all(temple(b, false)));
  later(() => {
    all(halls(b, b, false));
    furnish(b, false);
  });
  later(() => put(b, far));
  later(() => {
    const g = new Clay(3000);
    ground(g, true);
    const posts = LAMPS.map(([x, z]) => new THREE.Vector2(...world(x, z)));
    put(g, [], {
      uniforms: { uPost: v(posts) },
      opts: { defines: { GROUND: 1, POSTS: posts.length }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 },
      order: -5,
    });
  });
  later(() => {
    plant(
      'arun',
      TREES.map(([x, z, h, k]) => [...world(x, z), h, k]),
    );
    // what glows from afar: lamp posts, and the floodlights at the feet of the prangs
    const L = LAMPS.map(([x, z]) => {
      const [X, Z] = world(x, z);
      return [X, 3.6, Z, 0.3];
    });
    addLamps('arun', L);
  });
}
// The full models stand in parts, so that what lies outside the picture costs nothing.
export default function* () {
  const part = (n) => new Clay(n),
    a = part(70000);
  P.platform(a, true);
  yield;
  P.greatPrang(a, true);
  yield;
  put(a, near);
  yield;
  // the satellites and mondops, two sides to a part
  for (const side of [0, 2]) {
    const b = part(40000);
    for (const k of [side, side + 1]) {
      corner(b, k, true);
      yield;
    }
    put(b, near);
    yield;
  }
  // the halls to the north and west, those before the prang with the river front
  const n = part(60000),
    e = part(70000);
  yield* halls(n, e, true);
  put(n, near);
  yield;
  furnish(e, true);
  yield;
  put(e, near);
  yield;
  crowds = company(fig);
}
export function update(dt, eye) {
  if (!far.length) return;
  const d = Math.hypot(eye.x - at[0], eye.y - 20, eye.z + at[1]),
    small = Q.near < 2000,
    n = small ? NEAR * 0.5 : NEAR,
    ready = crowds.length > 0,
    full = ready && d < n + BLEND + 90;
  fig.value = ready ? (small ? 87 : 175) : 0;
  // both sets are drawn while they dissolve into each other; only one of them casts shadows
  const set = (list, on, shade, ...band) => {
    for (const o of list) {
      o.a.visible = on;
      o.a.material.uniforms.uBand.value.set(...band);
      if (o.b.visible !== shade) ((o.b.visible = shade), shadowsDirty());
    }
  };
  set(near, full, full, 0, 0, n, BLEND);
  set(far, !ready || d > n - 130, !full, ...(ready ? [n, BLEND] : [0, 0]), 0, 0);
  for (const c of crowds) c.update(eye);
}
// for measuring: triangles of every part
export const count = () => ({
  far: far.map((o) => o.tris),
  near: near.map((o) => o.tris),
  crowds: crowds.map((c) => c.tris + ' x ' + c.g.instanceCount),
});
