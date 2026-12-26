// The Chao Phraya riverside, Memorial Bridge to Asiatique: about 4 km of hotels, towers, warehouses, churches and piers.
// The far view (landmarks) is always there; the stretches of bank in `zones` are built in detail, each when the eye first comes near,
// and rest again while it is far away.
import { Q, shadowsDirty } from '../../engine.js';
import { hero, raise } from '../../hero/index.js';
import { Kit } from '../../hero/kit.js';
import { styles } from './styles.js';
import { icsFar, icsStyles, ics, wall } from './iconsiam.js';
import { hotels, hotelsFar } from './hotels.js';
import { oriental, orientalFar } from './oriental.js';
import { south, southFar } from './south.js';
import { asiatique, asiatiqueFar, wheelInit, wheelTurn } from './asiatique.js';
import { churches, churchesFar } from './churches.js';
import { piers } from './piers.js';
import { fountainInit, fountainUpdate } from './fountain.js';
import { walkway, crowd } from '../../mod/people.js';
import { petals, petalsFar } from './petals.js';
import { gardenPalms } from './palm.js';
export const at = [-2300, -2300]; // centre of the site, plan metres
export const range = 0; // the stretches below look after themselves
export const replaces = [];
// Each far model holds two stretches, one after the other. A stretch that stands in full detail takes its far half out of the picture.
const pair = (name, x, y, one, fa, two, fb) => {
  const L = { name, x, y, halves: [one, two], cut: 0, f: (b) => (fa(b), (L.cut = b.p.length / 3), fb(b)) };
  return L;
};
export const landmarks = [
  pair('ICONSIAM', -2150, -1950, 'icon', (b) => (icsFar(b), petalsFar(b)), 'bend', hotelsFar),
  pair('The Oriental bank', -1950, -2550, 'mid', orientalFar, 'north', churchesFar),
  pair('Asiatique', -2500, -3900, 'south', southFar, 'asia', asiatiqueFar),
];
function trim() {
  for (const L of landmarks) {
    const g = L.o?.a.geometry,
      [a, b] = L.halves.map((n) => zones[n].on);
    if (!g) continue;
    const n = g.attributes.position.count,
      from = a ? L.cut : 0;
    g.setDrawRange(from, (b ? L.cut : n) - from);
    L.o.a.visible = !(a && b);
  }
  shadowsDirty();
}
const both = (...F) =>
  function* (k) {
    styles(k);
    for (const f of F) {
      const it = f(k);
      if (it?.next) yield* it;
      yield;
    }
  };
export const zones = {
  north: { at: [-3700, -720], range: 1900, f: both(churches) },
  south: { at: [-2250, -3650], range: 2500, f: both(south, piers('south')) },
  asia: { at: [-3000, -4450], range: 2000, f: both(asiatique, piers('asia')) },
  mid: { at: [-1950, -2500], range: 2800, f: both(oriental, piers('mid')) },
  bend: { at: [-2000, -1600], range: 2600, f: both(hotels, piers('bend')) },
  icon: { at: [-2150, -1950], range: 3300, f: both(icsStyles, ics, petals, piers('icon')) },
};
// who strolls where, once a stretch is built: lines of [east, north, height], width and walkers per metre; groups that stand about
const PEOPLE = {
  icon: () => {
    walkway('river-icon', [[-2071, -1908, 0.2], [-2071, -1960, 0.2], [-2075, -2010, 0.2], [-2071, -2072, 0.2]], { width: 7, perMetre: 0.9 }); // prettier-ignore
    walkway('river-icon', [[-2042.3, -1960, 0.34], [-2040.4, -2060, 0.34]], { width: 2.4, perMetre: 0.5 }); // prettier-ignore
    walkway('river-icon', [[-2090, -1948, 22.7], [-2100, -1975, 22.7], [-2101, -2010, 22.7], [-2097, -2038, 22.7]], { width: 2, perMetre: 0.3 }); // prettier-ignore
    walkway('river-icon', [[-2100, -1950, 35.5], [-2109, -1972, 35.5], [-2112, -2010, 35.5], [-2108, -2040, 35.5]], { width: 2, perMetre: 0.3 }); // prettier-ignore
    for (const [x, y] of [[-2067, -1985], [-2070, -2030], [-2068, -1950]]) crowd('river-icon', x, y, 0.2, 16, 4, 0); // prettier-ignore
  },
  asia: () => {
    walkway('river-asia', [[-3095, -4408, 0.3], [-2989, -4313, 0.3]], { width: 5, perMetre: 0.8 }); // prettier-ignore
    for (const [a, b] of [[[-2978, -4421], [-2908, -4488]], [[-2990, -4478], [-2930, -4538]], [[-2992, -4434], [-2964, -4406]]]) // prettier-ignore
      walkway('river-asia', [[...a, 0.12], [...b, 0.12]], { width: 4, perMetre: 0.7 }); // prettier-ignore
  },
  bend: () => walkway('river-bend', [[-1935, -1530, 0.15], [-1903, -1620, 0.15]], { width: 2.5, perMetre: 0.3 }), // prettier-ignore
  north: () => walkway('river-north', [[-3848, -845, 0.2], [-3821, -851, 0.2], [-3792, -838, 0.2]], { width: 3, perMetre: 0.3 }), // prettier-ignore
};
export const spots = Object.values(zones).map((z) => z.at);
const only = new URLSearchParams(location.search).get('river')?.split(','); // ?river=icon,mid builds only these stretches
let next = 0,
  settled = false;
export function init({ small }) {
  wheelInit({ small });
  fountainInit({ small });
}
export function update(dt, eye) {
  wheelTurn(dt, eye);
  fountainUpdate(eye);
  if (!hero.field || performance.now() < next) return;
  next = performance.now() + 250;
  let flip = false;
  const near = Q.near < 2000 ? 0.45 : 1; // phones wait until they are closer
  for (const n in zones) {
    const z = zones[n],
      d = Math.hypot(z.at[0] - eye.x, z.at[1] + eye.z, eye.y * 0.7),
      on = d < z.range * near * (z.kit ? 1.12 : 1);
    if (on && !z.kit && (!only || only.includes(n))) {
      const k = (z.kit = hero.kits['river-' + n] = new Kit('river-' + n, [], hero.sys)),
        palm = gardenPalms(k);
      k.palm = (x, y, h, tall = 7) => palm(x, y, h, tall, k.made); // the kit's own gardens get the better palms as well
      raise(k, z.f);
    }
    if (z.kit && z.on !== on) {
      const M = ['wallMesh', 'solidMesh'].map((m) => z.kit[m]?.a).concat(z.kit.screenMesh?.a || z.kit.screenMesh, z.kit.washMesh?.a || z.kit.washMesh, z.kit.own?.a, ...(z.kit.owns || []).map((o) => o.a)); // prettier-ignore
      if (!z.kit.stat) continue; // still being built
      if (z.on === undefined) PEOPLE[n]?.();
      z.on = on;
      for (const m of M) if (m) m.visible = on;
      flip = true;
    }
  }
  // the far models arrive on their own time, so this is repeated until they are there
  if (flip || !settled) {
    trim();
    settled = landmarks.every((L) => L.o);
  }
}
export const previewMeshes = () => [{ t: 'pleat', ...wall() }];
