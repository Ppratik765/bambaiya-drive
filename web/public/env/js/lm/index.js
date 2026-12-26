// Hand-made landmark sites outside the hero district. Each folder holds one site: see the comments in its index.js.
import * as arun from './arun/index.js';
import * as palace from './palace/index.js';
import * as pho from './pho/index.js';
import * as oldtown from './oldtown/index.js';
import * as silom from './silom/index.js';
import * as river from './river/index.js';
import * as bridges from './bridges/index.js';
import * as elephant from './elephant/index.js';
import * as asok from './asok/index.js';
import * as stadium from './stadium/index.js';
import * as chatuchak from './chatuchak/index.js';
import * as aphiwat from './aphiwat/index.js';
import * as lumphini from './lumphini/index.js';
import * as yaowarat from './yaowarat/index.js';
import * as shrewsbury from './shrewsbury/index.js';
import { hero, raise } from '../hero/index.js';
import { Kit } from '../hero/kit.js';
import { guard, from, places } from '../hooks.js';
export const sites = {
  arun,
  palace,
  pho,
  oldtown,
  silom,
  river,
  bridges,
  elephant,
  asok,
  stadium,
  chatuchak,
  aphiwat,
  lumphini,
  yaowarat,
  shrewsbury,
};
const gone = new Set(Object.values(sites).flatMap((s) => s.replaces));
// the full list of always-visible landmarks, with the old models that a site takes over left out
export const merge = (old) => [...old.filter((l) => !gone.has(l.name)), ...Object.values(sites).flatMap((s) => s.landmarks)];
const only = new URLSearchParams(location.search).get('sites')?.split(',');
const todo = new Set(Object.keys(sites).filter((n) => sites[n].default && (!only || only.includes(n))));
const run = async (n, what, ...a) => {
  try {
    await from(n, () => sites[n][what]?.(...a));
  } catch (e) {
    console.error('site', n, e.stack || e);
  }
};
// side by side, since some wait for their lettering
export const init = (ctx) => Promise.all(Object.keys(sites).map((n) => run(n, 'init', ctx)));
const update1 = guard('site', (n, dt, eye) => from(n, () => sites[n].update?.(dt, eye)));
for (const n in sites) places.set(n, sites[n].spots || [sites[n].at]);
export function update(dt, eye) {
  if (hero.field)
    for (const n of todo) {
      const { at, range } = sites[n];
      if (Math.hypot(at[0] - eye.x, at[1] + eye.z) > range) continue;
      todo.delete(n);
      from(n, () => raise((hero.kits[n] = new Kit(n, [], hero.sys)), sites[n].default));
    }
  for (const n in sites) update1(n, dt, eye);
}
