// The hero district, Siam to Ploenchit. Every block is a file with `export default function (k)` (or function*, which is run in steps);
// k is its Kit. Blocks are built nearest first, in small jobs between frames.
import { G, Q, dbg, shadowsDirty } from '../engine.js';
import { later, from, places } from '../hooks.js';
import { heroData } from './list.js';
import { Styles } from './style.js';
import { presets } from './styles.js';
import { Field } from './pool.js';
import { relief, roofs } from './parts.js';
import { Signs, RES } from './sign.js';
import { Kit } from './kit.js';
import * as glow from './glow.js';
// written out one by one so that a bundler can follow them
const LOAD = {
  mbk: () => import('./mbk.js'),
  paragon: () => import('./paragon.js'),
  square: () => import('./square.js'),
  pathum: () => import('./pathum.js'),
  central: () => import('./central.js'),
  gaysorn: () => import('./gaysorn.js'),
  erawan: () => import('./erawan.js'),
  chidlom: () => import('./chidlom.js'),
  ploenchit: () => import('./ploenchit.js'),
};
const BLOCKS = Object.keys(LOAD);
export const hero = { kits: {}, ready: false };
let sys, still;
export async function init(ctx) {
  still = ctx.still;
  const P = new URLSearchParams(location.search);
  if (P.has('nohero')) return;
  const small = Q.near < 2000 && !P.has('lite'),
    data = await heroData(),
    only = P.get('blocks')?.split(',');
  sys = { styles: new Styles(), field: new Field(small ? 0.5 : 1), signs: new Signs(), later, small };
  presets(sys.styles);
  relief(sys.field);
  roofs(sys.field);
  const t0 = performance.now();
  await sys.signs.init(small);
  sys.ms = Math.round(performance.now() - t0);
  Object.assign(hero, sys, { sys });
  const eye = G.uEye.value,
    far = (n) => {
      const L = data[n],
        x = L.reduce((a, b) => a + b.c[0], 0) / L.length,
        y = L.reduce((a, b) => a + b.c[1], 0) / L.length;
      return Math.hypot(x - eye.x, y + eye.z);
    },
    todo = BLOCKS.filter((n) => data[n] && (!only || only.includes(n))).sort((a, b) => far(a) - far(b)),
    mods = await Promise.all(todo.map((n) => LOAD[n]()));
  // buildings that a block models although they stand in another block's list
  sys.claimed = new Set(mods.flatMap((m) => m.claims || []));
  let left = todo.length;
  todo.forEach((n, i) => {
    const k = (hero.kits[n] = new Kit(n, data[n], sys)),
      L = data[n];
    k.at = [0, 1].map((c) => L.reduce((s, b) => s + b.c[c], 0) / L.length); // its middle, metres east and north
    // each block is a place of its own, so the nearest is finished before the next is begun
    places.set('siam ' + n, [k.at]);
    from('siam ' + n, () => raise(k, mods[i].default, () => --left || (hero.ready = true)));
  });
}
// Builds one block with its kit in small bites: f(k) or function*(k)
export function raise(k, f, done) {
  k.step(() => {
    const it = f(k);
    if (it?.next) {
      const go = () => k.step(() => it.next().done || go());
      go();
    }
  });
  // everything a block queued runs before this comes round again
  const end = () =>
    later(() => {
      if (k.pending) return end();
      const t = performance.now();
      k.finish();
      k.stat.finish = Math.round(performance.now() - t);
      shadowsDirty();
      done?.();
    });
  end();
}
export function update(dt, eye) {
  if (!sys) return;
  RES.value.set(dbg.T.w, dbg.T.h);
  sys.field.update(eye, still ? 1e9 : 2.5);
  sys.signs.update(eye);
  glow.update(hero);
}
