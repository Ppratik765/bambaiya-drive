// The old town: Golden Mount and Wat Saket (mount.js); Loha Prasat, Wat Thepthidaram, Mahakan fort (loha.js); Wat Suthat, Giant Swing, City Hall
// square (suthat.js); Democracy Monument (demo.js) and the blocks along its avenue (avenue.js).
// Own meshes: mk.js draws, halls.js knows temple architecture, models.js holds what is repeated, mat.js the surfaces, stage.js what is shown when.
import { later } from '../../hooks.js';
import { plant } from '../../trees.js';
import { camera } from '../../engine.js';
import { sheets } from './art.js';
import { tArt } from './mat.js';
import { Site, T } from './halls.js';
import { Mk } from './mk.js';
import { showFar, showNear, showCopies, watch } from './stage.js';
import { mount, footing, C as HILL, TURN } from './mount.js';
import { loha } from './loha.js';
import { suthat } from './suthat.js';
import { demo } from './demo.js';
import { quarters } from './quarters.js';
import { avenue, piers, plain } from './avenue.js';
import { grounds, lights } from './grounds.js';
export const at = [-2880, 1060];
export const range = 1500;
export const replaces = ['Golden Mount', 'Loha Prasat', 'Wat Suthat', 'Giant Swing', 'Democracy Monument'];
export const landmarks = [];
// height of the hill under a place in the world
const ground = (x, z) => {
  const c = Math.cos(TURN),
    s = Math.sin(TURN),
    e = x - HILL[0],
    n = -z - HILL[1];
  return footing(e * c + n * s, e * s - n * c);
};
export function* build() {
  yield* sheets((t) => (tArt.value = t));
  const far = new Mk(),
    lod = new Mk(),
    copies = {},
    onHill = [],
    flat = [];
  for (const f of [mount, loha, suthat, demo, quarters]) {
    const S = new Site(far, lod, copies);
    for (const _ of f(S, f === mount ? onHill : flat)) yield;
    if (f === demo) (plain(S, T), piers(S, T));
    yield showNear(S);
  }
  yield showFar(far, lod);
  yield* showCopies(copies);
  yield plant('golden mount', onHill, { ground, far: 7000 });
  plant('old town', flat);
}
export function init() {
  const it = build(),
    step = () => !it.next().done && later(step);
  later(step);
}
export const update = (dt, eye) => watch(eye, camera);
export default function* (k) {
  grounds(k);
  lights(k);
  yield* avenue(k);
}
