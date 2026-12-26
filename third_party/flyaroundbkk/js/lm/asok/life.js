// People and small furniture of the site. Shared models: every deck and pavement in reach uses the same few draw calls.
import { model } from '../../props.js';
import * as U from '../../hero/util.js';
import { Q } from '../../engine.js';
let odd = false;
const away = () => Q.near < 2000 && (odd = !odd); // phones: every second one stays at home
// grown trees of the city's own kinds: collected here, planted by index.js. where: 'street' or 'roof'
export const TREES = { street: [], roof: [] };
export const tree = (x, y, high, kind, where = 'street') => TREES[where].push([x, -y, high, kind]);
export const CLOTHES = [0xd8d4cc, 0x3a4a66, 0xa83a34, 0xe0c060, 0x2f2f33, 0x6a8a7a, 0xc8a8b0, 0x88a0b8, 0xf0f0ea, 0x7a5a48, 0x4c5a40]; // prettier-ignore
const limbs = (b, stride) => {
  // legs apart for those who walk
  b.ink(0x2c2f38, 0);
  if (stride) b.rod([0.02, 0.88, 0.07], [0.2, 0.04, 0.08], 0.085, 0.055, 5).rod([0.02, 0.88, -0.07], [-0.2, 0.06, -0.08], 0.085, 0.055, 5); // prettier-ignore
  else b.loft([[0.1, 0], [0.12, 0.42], [0.16, 0.86]], 6); // prettier-ignore
  b.ink(0xffffff, 0).loft([[0.17, 0.84], [0.21, 1.15], [0.2, 1.38], [0.07, 1.46]], 7); // prettier-ignore
  b.rod([0, 1.34, 0.2], [stride ? 0.16 : 0.1, 0.92, 0.27], 0.05, 0.04, 4).rod([0, 1.34, -0.2], [stride ? -0.12 : 0.14, 0.93, -0.25], 0.05, 0.04, 4); // prettier-ignore
  b.ink(0xb98a66, 0).loft([[0.05, 1.44], [0.1, 1.52], [0.1, 1.63]], 7).ink(0x191513, 0).loft([[0.112, 1.56], [0.115, 1.68], [0.04, 1.77]], 7, -0.02); // prettier-ignore
};
const far = () => model((b) => b.ink(0x2c2f38, 0).loft([[0.14, 0], [0.16, 0.86]], 4).ink(0xffffff, 0).loft([[0.2, 0.86], [0.2, 1.4], [0.08, 1.75]], 4)); // prettier-ignore
// person(kit, x, y, h, direction, random, walking)
export function person(k, x, y, h, a, r, walk = false) {
  if (away()) return;
  k.folk ??= [false, true].map((w) => k.prop(w ? 'aq-walker' : 'aq-person', (b) => limbs(b, w), { range: 200, near: 50, max: 1400, far: far(), slim: 0.6 })); // prettier-ignore
  k.folk[walk ? 1 : 0](x, y, h, { a, s: r.in(0.92, 1.06), color: r.pick(CLOTHES) });
}
// people under umbrellas: this is where the rain is
export function umbrella(k, x, y, h, a, r) {
  person(k, x, y, h, a, r, true);
  if (Q.near < 2000 && odd) return;
  k.brolly ??= k.prop(
    'aq-brolly',
    (b) => b.ink(0xffffff, 0).loft([[0.58, 1.72], [0.42, 1.9], [0.03, 2.02]], 8).ink(0x33363a, 11).rod([0, 1.05, 0], [0, 2, 0], 0.014, 0.014, 4), // prettier-ignore
    { range: 160, max: 300, shade: null },
  );
  k.brolly(x + 0.08 * Math.cos(a), y + 0.08 * Math.sin(a), h, { a, color: r.pick([0x1f2a44, 0xa8322c, 0x2c2c30, 0xd8c23c, 0x3a7a6a, 0xd06a90, 0x4a6ab0]) }); // prettier-ignore
}
// walkers strewn along a line, d metres to either side; the outer ones keep left like the pavement does
export function stream(k, P, h, step, wide, seed, wet = 0) {
  const r = U.rnd(seed);
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let d = r.in(0, step); d < l; d += r.in(step * 0.4, step * 1.6)) {
      const o = r.in(-wide, wide),
        x = p[0] + ((q[0] - p[0]) * d) / l + Math.sin(a) * o,
        y = p[1] + ((q[1] - p[1]) * d) / l - Math.cos(a) * o,
        H = typeof h === 'function' ? h((d + 0.001) / l, i - 1) : h,
        b = (o > 0 ? a : a + Math.PI) + r.in(-0.2, 0.2);
      (r() < wet ? umbrella : person)(k, x, y, H, b, r, true);
    }
  }
}
