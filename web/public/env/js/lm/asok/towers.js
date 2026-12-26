// The towers along Asok Montri Road, Soi 23 and south of Sukhumvit: the known ones with a shape of their own, the rest from a table.
import { band } from '../silom/masonry.js';
import { beam, foot, frame, grow, V, U, wedge } from './both.js';
const quiet = { program: 'none', beacons: false };
const letters = (k, text, wall, h, w, high, o = {}) =>
  k.sign({ text, wall, h, w, high, out: 0.45, style: 'letters', color: 0xfff2dc, ...o });
// ---- Ashton Asoke: a black slab of fifty storeys on a striped car park ----
export function ashton(t) {
  const F = foot('ashton'),
    P = [[3277.6, -549], [3262.4, -548.2], [3258.6, -621.6], [3273.8, -622.4]], // prettier-ignore
    seed = 0.83;
  t.mass(F, 0, 34, 'aq-ic-park', { seed, roof: { ...quiet, parapet: 1.2, surface: 'aq-deck' } });
  t.mass(P, 33, 172, 'aq-ashton', { seed, roof: { ...quiet, parapet: 1.2 } });
  t.mass([[3276.6, -560], [3264, -559.4], [3261.6, -606], [3274.4, -606.6]], 170.6, 180, 'aq-ashton', { seed, roof: { program: 'condo', parapet: 1.4, beacons: true } }); // prettier-ignore
  t.solid((b) => {
    b.ink(0xd9d7ce, 33);
    const Q = U.ccw(P);
    band(b, Q, [[0, 169.6], [0.7, 170], [0.7, 172.6], [0, 173]]); // prettier-ignore
    // three white frames run up the long sides
    for (const v of [0.02, 0.36, 0.68, 0.98])
      for (const [p, q, o] of [[P[1], P[2], -0.7], [P[0], P[3], 0.7]]) b.at(p[0] + (q[0] - p[0]) * v + o, p[1] + (q[1] - p[1]) * v, 0, 33).box(0, 0, 0, 1.2, 139, 0.8); // prettier-ignore
  });
  t.fine((k) => {
    letters(k, 'ASHTON', [P[2], P[3]], 162, 11, 2.6);
    letters(k, 'ASHTON', [P[0], P[1]], 162, 11, 2.6);
    k.solid((b) => {
      b.ink(0xffe0b0, k.H.neon);
      for (const [p, q] of [[P[2], P[3]], [P[0], P[1]]]) beam(b, [...p, 172.8], [...q, 172.8], 0.5, 0.24); // prettier-ignore
    });
    k.poolDeck(3266, -590, 33, { L: 20, W: 6, a: 1.52 });
    U.ccw(P).forEach((p, i, A) => k.wash(p, A[(i + 1) % 4], 156, 17, { step: 5, out: 1.1, power: 1.8, color: 0xffdcb0 }));
  });
}
// ---- the hotel with the white sails: curved blades rise past a glass body that is cut open to the north ----
export function hilton(t) {
  const P = foot('hilton'), // ccw from the north-west corner
    tops = P.map(([x]) => 108 - ((x - 3378) / 45) * 34),
    seed = 0.37;
  t.mass(P, 0, 22, 'aq-pod', { seed, roof: quiet });
  wedge(t, grow(P, 0.94), 21, tops, 'aq-hilton', { seed });
  t.solid((b) => {
    b.ink(0xf4f4ef, 34);
    // blades: bent upwards along the western curve
    const W = P.slice(0, 5);
    W.forEach((p, i) => {
      if (!i) return;
      const q = W[i - 1];
      for (const h of [0, 1]) {
        const a = tops[i] + 3 - h * 9,
          c = tops[i - 1] + 3 - h * 9;
        b.at(0, 0).quad(V(...p, a - 5), V(...q, c - 5), V(...q, c), V(...p, a));
      }
    });
    for (let h = 30; h < 100; h += 7)
      for (let i = 1; i < W.length; i++) {
        const [p, q] = [W[i], W[i - 1]];
        if (h < Math.min(tops[i], tops[i - 1]) - 6) beam(b, [...p, h], [...q, h], 2.2, 0.9);
      }
  });
  t.fine((k) => {
    letters(k, 'HILTON GRANDE ASOKE', [P[4], P[5]], 66, 24, 2.4, { color: 0xffffff });
    letters(k, 'HILTON GRANDE ASOKE', [P[3], P[4]], 84, 20, 2, { color: 0xffffff });
    for (let i = 1; i < 5; i++) k.wash(P[i - 1], P[i], 24, 70, { step: 4.5, out: 1.6, power: 1.6, color: 0xffdcb4 });
  });
}
export function colinas(t) {
  const P = foot('colinas'),
    seed = 0.17,
    top = 143;
  t.mass(P, 0, 12, 'aq-pod', { seed, roof: quiet });
  t.mass(grow(P, 0.96), 11, top, 'aq-ribs', { seed, roof: { ...quiet, parapet: 1.2 } });
  t.mass(grow(P, 0.62, 0.7), top - 1.2, top + 6, 'aq-white', { seed, roof: { ...quiet, parapet: 1, beacons: true } });
  t.solid((b) => (b.ink(0xf0ece0, 34), band(b, U.ccw(grow(P, 0.96)), [[0, top - 4], [0.8, top - 3.6], [0.8, top + 0.6], [0, top + 1]]))); // prettier-ignore
  t.fine((k) => {
    k.helipad(3388.2, -764.2, top + 6.4, 8);
    const Q = grow(P, 0.96);
    letters(k, 'LAS COLINAS', [Q[2], Q[3]], 133, 15, 2.2);
    Q.forEach((p, i) => k.wash(p, Q[(i + 1) % 4], 128, 15, { step: 5, out: 1.6, power: 1.5, color: 0xffd8a8 }));
  });
}
// ---- heads for the towers of the table; P is the outline of the shaft, top its roof ----
const HEADS = {
  // terraces: two smaller storeys, and a smaller one again
  step(t, P, top, style, seed) {
    const [A, B] = [grow(P, 0.84, 0.84), grow(P, 0.62, 0.66)];
    t.mass(A, top - 1.3, top + 6.6, style, { seed, roof: { ...quiet, parapet: 1 } });
    t.mass(B, top + 5.4, top + 12.6, style, { seed, roof: { program: 'none', parapet: 1, beacons: top > 90 } });
    t.solid((b) => {
      b.ink(0xeae5d8, 33);
      for (const [Q, h] of [[A, top + 6], [B, top + 12]]) band(b, Q, [[0, h - 0.6], [0.9, h - 0.3], [0.9, h + 0.7], [0, h + 0.8]]); // prettier-ignore
    });
    return [A, top + 0.4, 6];
  },
  // an open frame of posts and beams over the roof garden
  pergola(t, P, top, style, seed) {
    const Q = grow(P, 0.88, 0.88);
    t.mass(grow(P, 0.46, 0.5), top - 1.3, top + 5.4, style, { seed, roof: { ...quiet, parapet: 0.8 } });
    t.solid((b) => {
      b.ink(0xeae5d8, 33);
      Q.forEach((p, i) => {
        const q = Q[(i + 1) % Q.length],
          n = t.near ? Math.max(1, Math.round(len([p, q]) / 4.2)) : 1;
        beam(b, [...p, top + 5.2], [...q, top + 5.2], 0.8, 0.8);
        for (let j = 0; j < n; j++) b.at(p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n, 0, top - 0.2).box(0, 0, 0, 0.55, 4.8, 0.55); // prettier-ignore
      });
      if (!t.near) return;
      const o = U.box(Q),
        [p, q, r, s] = Q.length === 4 ? Q : U.rect(o.x, o.y, o.L, o.W, o.a);
      for (let i = 1; i < 9; i++) beam(b, [...at(p, q, i / 9), top + 5.1], [...at(s, r, i / 9), top + 5.1], 0.3, 0.5);
    });
    return null;
  },
  // the walls run on as a tall screen of posts under one heavy beam, lit from inside
  frame(t, P, top, style, seed) {
    const Q = grow(P, 0.97, 0.97),
      up = top > 100 ? 9.5 : 6.5;
    t.mass(grow(P, 0.6, 0.6), top - 1.3, top + up - 2.4, style, {
      seed,
      roof: { program: 'office', parapet: 1, beacons: top > 90 },
    });
    t.solid((b) => {
      b.ink(0xe2e0d6, 33);
      band(b, Q, [[-1, top + up - 1.9], [0.5, top + up - 1.9], [0.5, top + up], [-1, top + up]]); // prettier-ignore
      Q.forEach((p, i) => {
        const q = Q[(i + 1) % Q.length],
          n = Math.max(1, Math.round(len([p, q]) / (t.near ? 2.7 : 9)));
        for (let j = 0; j < n; j++) b.at(...at(p, q, j / n), Math.atan2(q[1] - p[1], q[0] - p[0]), top - 0.3).box(0, 0, 0, j ? 0.35 : 1.1, up - 1.4, j ? 0.7 : 1.1); // prettier-ignore
      });
    });
    return [grow(P, 0.6, 0.6), top + 0.2, up - 2];
  },
  // the glass is cut off at a slant
  slant(t, P, top, style, seed) {
    const Q = grow(P, 0.94, 0.94),
      E = Q.map(([x, y]) => x * 0.8 + y * 0.6),
      [lo, hi] = [Math.min(...E), Math.max(...E)];
    const tops = E.map((e) => top + 2 + (12 * (e - lo)) / (hi - lo));
    wedge(t, Q, top - 1, tops, style, { seed });
    t.solid((b) => {
      b.ink(0xdfe3e2, 33);
      Q.forEach((p, i) => beam(b, [...p, tops[i] + 0.5], [...Q[(i + 1) % Q.length], tops[(i + 1) % Q.length] + 0.5], 0.7, 1.1));
    });
    return null;
  },
  // two thin walls rise past the roof on the long sides, the plant stands between them
  blades(t, P, top, style, seed) {
    t.mass(grow(P, 0.6, 0.72), top - 1.3, top + 6.4, style, { seed, roof: { program: 'none', parapet: 1, beacons: true } });
    const L = P.map((p, j) => [p, P[(j + 1) % P.length]])
      .sort((a, b) => len(b) - len(a))
      .slice(0, 2);
    t.solid((b) => {
      b.ink(0xe6e1d4, 33);
      L.forEach(([p, q], i) => {
        const f = frame(...p, Math.atan2(q[1] - p[1], q[0] - p[0])),
          l = len([p, q]);
        b.at(...f(l / 2, -0.55), f.a, top - 16).box(0, 0, 0, l * 0.72, 27 - i * 4, 0.7);
      });
    });
    return [grow(P, 0.6, 0.72), top + 0.3, 6];
  },
};
const at = (p, q, s) => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
// name, roof height, style, podium height, size of the shaft on its plot, head, name in letters
/* prettier-ignore */
const TABLE = [
  ['bridge19', 92, 'aq-cream', 10, [0.94, 0.8], 'pergola'],
  ['premier', 68, 'aq-white', 9, [0.96, 0.92], 'step'],
  ['muniq', 122, 'aq-dark', 14, [0.9, 0.86], 'frame', 'MUNIQ'],
  ['celes', 141, 'aq-celes', 24, [0.86, 0.9], 'blades', 'CELES ASOKE'],
  ['choda', 98, 'aq-cream', 18, [0.62, 0.92], 'step'],
  ['chodb', 30, 'aq-white', 6, [0.96, 0.9]],
  ['taipan', 62, 'aq-grid', 10, [0.94, 0.94], 'step', 'TAI-PAN'],
  ['column', 158, 'aq-blue', 26, [0.56, 0.94], 'frame', 'COLUMN'],
  ['lakes', 116, 'aq-bands', 12, [0.94, 0.94], 'blades', 'THE LAKES'],
  ['citylake', 94, 'aq-blue', 12, [0.92, 0.92], 'slant'],
  ['windsor', 112, 'aq-grid', 20, [0.96, 0.94], 'step', 'WINDSOR'],
  ['domus16', 60, 'aq-ribs', 8, [0.96, 0.92], 'pergola'],
  ['domus18', 52, 'aq-ribs', 8, [0.97, 0.97], 'pergola'],
  ['sinothai', 116, 'aq-blue', 14, [0.96, 0.96], 'slant'],
  ['wattana', 124, 'aq-cream', 12, [0.9, 0.9], 'step'],
  ['flat695', 98, 'aq-white', 10, [0.94, 0.94], 'pergola'],
  ['sofitel', 116, 'aq-radi', 18, [0.94, 0.94], 'frame', 'SOFITEL'],
  ['grandville', 78, 'aq-cream', 10, [0.96, 0.9], 'step'],
  ['bangkapi', 68, 'aq-ribs', 8, [0.97, 0.97], 'pergola'],
  ['canopy', 116, 'aq-solaria', 24, [0.66, 0.6], 'blades'],
  ['office367', 58, 'aq-bands', 12, [0.96, 0.96], 'frame'],
  ['parkplaza', 30, 'aq-solaria', 6, [0.97, 0.97], '', 'PARK PLAZA'],
];
export const others = TABLE.map(([name, top, style, pod, [u, v], head, text], i) => (t) => {
  const F = foot(name),
    P = U.ccw(grow(F, u, v)),
    seed = (i * 0.377 + 0.09) % 1,
    kind = /ribs|cream|white|dark|celes/.test(style) ? 'condo' : /grid|solaria|radi/.test(style) ? 'hotel' : 'office',
    pale = kind === 'office' ? 0xc4ccd0 : 0xeae5d8;
  t.mass(F, 0, pod, 'aq-pod', { seed, roof: { ...quiet, parapet: 1 } });
  t.mass(P, pod - 1, top, style, { seed, roof: { program: head ? 'none' : kind, parapet: 1.3, beacons: !head && top > 90 } });
  const crown = HEADS[head]?.(t, P, top, style, seed);
  t.solid((b) => {
    b.ink(pale, 33);
    band(b, P, [[0, top - 2], [0.5, top - 1.7], [0.5, top + 0.5], [0, top + 0.7]]); // prettier-ignore
  });
  t.fine((k) => {
    // hoops at the floors where the plan changes, piers up the corners
    if (top > 60)
      k.solid((b) => {
        b.ink(pale, 33);
        for (const h of [pod + 1.2, pod + (top - pod) * 0.52]) band(b, P, [[0, h - 0.6], [0.7, h - 0.4], [0.7, h + 0.7], [0, h + 0.9]]); // prettier-ignore
        if (kind !== 'office') P.forEach((p) => b.at(...p, Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]), pod).box(0, 0, 0, 1.3, top - pod - 1, 1.3)); // prettier-ignore
      });
    if (text) {
      // the name looks towards the junction and away from it
      const L = P.map((p, j) => [p, P[(j + 1) % P.length]]).sort((a, b) => len(b) - len(a));
      for (const w of L.slice(0, 2)) letters(k, text, w, top - 8, Math.min(len(w) * 0.8, text.length * 2.1), 2.4);
    }
    const color = [0xffd8a8, 0xdfe8ff, 0xffe8cc][i % 3];
    if (crown) {
      const [Q, h, high] = crown;
      Q.forEach((p, j) => len([p, Q[(j + 1) % Q.length]]) > 5 && k.wash(p, Q[(j + 1) % Q.length], h, high, { step: 3.6, out: 0.7, power: 2.2, color })); // prettier-ignore
    }
    if (top > 60 && i % 2 === 0) P.forEach((p, j) => len([p, P[(j + 1) % P.length]]) > 7 && k.wash(p, P[(j + 1) % P.length], top - 13, 14, { step: 5.5, out: 1.1, power: 1.5, color })); // prettier-ignore
  });
});
const len = ([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]);
