// The shophouses along the road. far(b): plain prisms that stand for them from afar; near(k): the same outlines with the building kit.
import { Vector3 } from 'three';
import earcut from '../../../lib/earcut.js';
import { M } from '../../build.js';
import { H } from '../../hero/solid.js';
import { houses, dice } from './road.js';

// name: [kit style it grows from, changes, colour from afar]
const LOOKS = {
  steel: ['sh-steel', { lit: 1.7, warm: 0.7, street: 'shop' }, 0xb9b1a0],
  balcony: ['sh-balcony', { lit: 1.7, warm: 0.8, street: 'shop' }, 0xc2bbab],
  solid: ['sh-solid', { lit: 1.5, warm: 0.75, street: 'shop' }, 0xada491],
  crate: ['sh-crate', { lit: 1.4, warm: 0.5, street: 'shop' }, 0xb0a99a],
  blocks: ['sh-blocks', { lit: 1.2, warm: 0.85, street: 'shop' }, 0xb6ab95],
  clad: ['sh-clad', { lit: 1.2, warm: 0.3 }, 0x5d6468],
  tiled: [
    'sh-steel',
    {
      mat: 'tile',
      wall: 0x8f9a86,
      trim: 0xd8d0b8,
      joint: [0.24, 0.06],
      gap: 0.008,
      sill: 0.8,
      lit: 1.5,
      warm: 0.6,
      street: 'shop',
    },
    0x828c79,
  ],
  // stucco fronts of the first rows: tall arched windows, deep reveals, green or brown shutters behind the glass line
  stucco: ['sh-paint', { bay: 1.45, floor: 3.9, side: 0.3, sill: 0.35, head: 0.55, recess: 0.3, round: 0.42, wall: 0xd9c9a0, trim: 0xf2ead2, slab: [0.24, 0.32], lit: 1.7, warm: 1, relief: { ac: 0.15, plants: 0.4, lamps: 0.5, drain: 0.5 } }, 0xc9b98f], // prettier-ignore
  hotel: ['hotel-grid', { lit: 1.8, warm: 0.95, street: 'lobby' }, 0xbfb5a0],
  office: ['block-ribbon', { lit: 1.2, warm: 0.4, street: 'shop' }, 0xa9a69c],
  plain: ['blank-plaster', { wall: 0xb5ab98, dirt: 0.9 }, 0xa0978a],
  back: ['sh-back', { lit: 1.4, warm: 0.6 }, 0xa0978a],
};
// old paint: whitewash, cream, salmon, sea green, sky blue, yellow, soot, brick
const TINT = [[1.16, 1.18, 1.2], [1.04, 0.98, 0.84], [1.16, 0.82, 0.74], [0.72, 0.98, 0.84], [0.68, 0.88, 1.08], [1.18, 1, 0.6], [0.62, 0.62, 0.64], [1.0, 0.72, 0.56], [1.1, 1.12, 1.14], [0.86, 0.92, 0.78]]; // prettier-ignore
const MIX = ['steel', 'balcony', 'solid', 'crate', 'steel', 'tiled', 'stucco', 'balcony', 'clad', 'blocks', 'stucco', 'solid'];
const SPECIAL = {
  orchid: 'hotel',
  lotus: 'hotel',
  empire: 'hotel',
  mansion: 'stucco',
  round: 'office',
  bank: 'office',
  west: 'office',
  corner: 'steel',
};
// every house keeps its look and height in both models
for (const b of houses) {
  const r = dice(b.n + 5);
  b.look = SPECIAL[b.name] || MIX[(b.n * 5 + Math.floor(r() * 3)) % MIX.length];
  if (b.look === 'stucco' && b.h > 19 && !b.name) b.look = 'steel';
  b.tint = TINT[Math.floor(r() * TINT.length)].map((c) => c * (0.9 + 0.16 * r()));
  b.seed = r();
}
export const styles = (k) => {
  for (const n in LOOKS) k.style({ name: 'yw-' + n, from: LOOKS[n][0], ...LOOKS[n][1] });
};
const inside = (P, x, y) => {
  let n = false;
  P.forEach(([ax, ay], i) => {
    const [bx, by] = P[(i + 1) % P.length];
    if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) n = !n;
  });
  return n;
};
// how high the neighbour stands against a wall; 0 where a side wall is in full view
for (const b of houses)
  for (const w of b.wall) {
    const x = (w.p[0] + w.q[0]) / 2 + Math.sin(w.a) * 2.2,
      y = (w.p[1] + w.q[1]) / 2 - Math.cos(w.a) * 2.2;
    w.next = Math.max(
      0,
      ...houses.filter((o) => o !== b && Math.hypot(o.P[0][0] - x, o.P[0][1] - y) < 60 && inside(o.P, x, y)).map((o) => o.h),
    );
  }
const v = (x, y, h) => new Vector3(x, h, -y);
// flat lid over an outline
export function lid(b, P, h, c, m = M.plain) {
  const F = P.flat(),
    I = earcut(F),
    q = (i) => v(F[i * 2], F[i * 2 + 1], h);
  b.at(0, 0).ink(c, m);
  for (let i = 0; i < I.length; i += 3) {
    const [p, r, s] = [I[i], I[i + 1], I[i + 2]],
      A = (F[r * 2] - F[p * 2]) * (F[s * 2 + 1] - F[p * 2 + 1]) - (F[s * 2] - F[p * 2]) * (F[r * 2 + 1] - F[p * 2 + 1]);
    A > 0 ? b.tri(q(p), q(r), q(s)) : b.tri(q(p), q(s), q(r));
  }
}
export function sides(b, P, y0, y1, pick) {
  let s = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      [c, m, t] = pick(i);
    b.at(0, 0).ink(c, m);
    if (t) b.col = b.col.map((x, j) => x * t[j]);
    b.quad(v(...p, y0), v(...q, y0), v(...q, y1), v(...p, y1), null, [[s, 0], [s + l, 0], [s + l, y1 - y0], [s, y1 - y0]]); // prettier-ignore
    s += l;
  });
}
export function far(b) {
  for (const h of houses) {
    const c = LOOKS[h.look][2];
    sides(b, h.P, 0, h.h, (i) =>
      h.wall[i].k === 'x' ? [0xa0978a, M.white] : [c, 'flb'.includes(h.wall[i].k) ? M.rooms : M.white, h.tint],
    );
    lid(b, h.P, h.h, 0x8d8a80);
  }
}
export function* near(k) {
  styles(k);
  for (const h of houses) {
    const st = {},
      blind = [];
    h.wall.forEach((w, i) => {
      if ('xsb'.includes(w.k)) st[i] = w.next > h.h - 4 || w.l < 2 ? 'yw-plain' : 'yw-back';
      if (w.l < 1.2) blind.push(i);
    });
    k.tower(h.P, 0, h.h, 'yw-' + h.look, {
      styles: st,
      blind,
      seed: h.seed,
      tint: h.tint,
      roof: { program: h.h > 24 ? 'hotel' : 'small', parapet: 0.9 },
    });
    if (h.look === 'stucco') crown(k, h);
    if (h.n % 12 === 11) yield;
  }
}
// what the old builders put on top of a stucco front: string courses, urns on the corners and a gable with a round plate
function crown(k, h) {
  for (const f of h.front.slice(0, 2)) {
    const n = Math.max(1, Math.round(f.l / 4.3)),
      w = f.l / n,
      c = 0xe9dfc2;
    k.solid((b) => {
      b.at(...f.p, f.a, h.h).ink(c, H.white);
      b.box(f.l / 2, 0.55, 0.12, f.l + 0.2, 0.22, 0.75);
      b.box(f.l / 2, 0.85, 0.1, f.l, 0.14, 0.5);
      for (let i = 0; i <= n; i++) {
        b.box(i * w, 0.9, 0.05, 0.5, 0.75, 0.5);
        b.loft([[0.12, 1.65], [0.3, 1.95], [0.2, 2.3], [0.05, 2.6]], 6, i * w, 0, 0.05); // prettier-ignore
      }
      for (let i = 0; i < n; i++) {
        // stepped gable over every other house
        if ((i + h.n) % 2) continue;
        const x = (i + 0.5) * w;
        b.box(x, 0.95, -0.02, w * 0.7, 0.7, 0.3);
        b.box(x, 1.65, -0.02, w * 0.42, 0.55, 0.3);
        b.box(x, 2.2, -0.02, w * 0.2, 0.35, 0.3);
        b.ink(0x8a2a1c, H.white).box(x, 1.25, 0.16, 0.9, 0.62, 0.06).ink(c, H.white);
      }
      for (let y = 1; y * 3.9 < h.h - 5; y++)
        for (let i = 0; i <= n; i++) b.box(i * w, 4.4 + (y - 1) * 3.9 - h.h, 0.1, 0.34, 3.5, 0.22);
    });
  }
}
