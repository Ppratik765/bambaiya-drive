// Things that stand about on the ground of the site: lamp posts, the fence on the main road, coaches, and the trees and people.
import { Mk } from '../oldtown/mk.js';
import { T } from './skin.js';
import { ROADS, RING, EDGE, ring, mid } from './places.js';
import { TREES } from './trees.js';
import { DEG } from './frame.js';
import { plant, uproot } from '../../trees.js';
import { addLamps } from '../../lights.js';
import { walkway, crowd, remove } from '../../mod/people.js';
const hash = (n, m = 0) => {
  const x = Math.sin(n * 91.7 + m * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
// lamp posts: [east, north, turn of the arm]
export const LAMPS = [];
for (let i = 0; i < 26; i++) {
  const a = ((i + 0.5) / 26) * Math.PI * 2,
    r = RING - 5.2;
  LAMPS.push([mid[0] + Math.cos(a) * r, mid[1] + Math.sin(a) * r, a]);
}
ROADS.forEach(([h, , P], k) => {
  if (k > 11) return;
  let s0 = 14;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = P[i - 1],
      [c, d] = P[i],
      l = Math.hypot(c - a, d - b);
    for (; s0 < l; s0 += 30) {
      const x = a + ((c - a) * s0) / l + ((d - b) / l) * (h + 1),
        y = b + ((d - b) * s0) / l - ((c - a) / l) * (h + 1);
      if (Math.hypot(x - mid[0], y - mid[1]) > RING + 8) LAMPS.push([x, y, Math.atan2(c - a, b - d)]);
    }
    s0 -= l;
  }
});
export function* extras() {
  const m = new Mk();
  for (const [x, y, a] of LAMPS) {
    m.at(x, y, a, 0.05);
    m.ink(0x8f9698, T.plain).loft([[0.16, 0], [0.16, 0.5], [0.09, 0.55], [0.06, 8.4]], 7); // prettier-ignore
    m.rod([0, 8.3, 0], [1.5, 8.8, 0], 0.045, 0.04, 5).box(1.75, 8.74, 0, 0.75, 0.13, 0.3);
    m.ink(0xffd9a4, T.lamp, [22, 255, 0]).poly([[1.42, 8.735, 0.13], [1.42, 8.735, -0.13], [2.08, 8.735, -0.13], [2.08, 8.735, 0.13]]); // prettier-ignore
  }
  yield m;
  // the fence along Ramkhamhaeng Road, open at the gates
  m.at(0, 0, 0);
  let u = 0;
  for (let i = 0; i < 20; i++) {
    const [a, b] = EDGE[i],
      [c, d] = EDGE[i + 1],
      l = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(l / 6));
    for (let k = 0; k < n; k++) {
      const p = [a + ((c - a) * k) / n, b + ((d - b) * k) / n],
        q = [a + ((c - a) * (k + 1)) / n, b + ((d - b) * (k + 1)) / n],
        o = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if ([[9909, 1097, 7], [9931, 1106, 7], [9918, 1102, 8], [10218, 1202, 7], [10234, 1208, 7]].some((g) => Math.hypot(g[0] - o[0], g[1] - o[1]) < g[2])) continue; // prettier-ignore
      const w = l / n;
      m.ink(0xb9b1a2, T.concrete).panel(0, 0).prism([p, q], 0.05, 0.6, { open: true });
      m.ink(0x4d6472, T.net).panel(0.15, 0.17);
      m.poly([[p[0], 0.6, -p[1]], [q[0], 0.6, -q[1]], [q[0], 2.1, -q[1]], [p[0], 2.1, -p[1]]], [[u, 0], [u + w, 0], [u + w, 0.3], [u, 0.3]]); // prettier-ignore
      m.ink(0xb9b1a2, T.concrete).panel(0, 0).at(p[0], p[1], Math.atan2(d - b, c - a)).box(0, 0, 0, 0.4, 2.3, 0.4).at(0, 0, 0); // prettier-ignore
      u += w;
    }
  }
  yield m;
  // coaches of the teams and the visitors by the west entrance and in the north
  const coach = (x, y, a, c) => {
    m.at(x, y, a, 0.05).panel(0, 0);
    // the body in outline, seen from the side; its windows are dark panes a finger proud of it
    m.ink(c, T.plain).plate([[-5.95, 0.4], [5.85, 0.4], [6.02, 1.2], [5.72, 3.05], [5.4, 3.3], [-5.8, 3.3], [-5.95, 3.1]], -1.24, 1.24); // prettier-ignore
    m.ink(0x10151a, T.glass);
    for (let i = 0; i < 7; i++) {
      const p = -5.7 + i * 1.46;
      m.plate([[p, 1.55], [p + 1.38, 1.55], [p + 1.38, 2.7], [p, 2.7]], -1.262, 1.262); // prettier-ignore
    }
    m.plate(
      [
        [4.55, 0.6],
        [5.45, 0.6],
        [5.45, 2.7],
        [4.55, 2.7],
      ],
      1.2,
      1.262,
    ); // the door // prettier-ignore
    m.plate([[5.98, 1.25], [6.05, 1.25], [5.77, 2.95], [5.7, 2.95]], -1.12, 1.12); // prettier-ignore
    m.ink(0xb9bcbc, T.plain).box(-1.5, 3.3, 0, 3, 0.2, 1.7).box(2.2, 3.3, 0, 0.8, 0.12, 0.8);
    m.ink(0x2a2c2e, T.plain).box(6.0, 0.4, 0, 0.12, 0.35, 2.4).box(0, 0.2, 0, 11, 0.22, 2.2);
    m.ink(0xf2f0e4, T.plain).box(6.02, 0.8, 0.95, 0.06, 0.16, 0.4).box(6.02, 0.8, -0.95, 0.06, 0.16, 0.4);
    for (const s of [-4.1, -2.9, 3.6])
      for (const z of [-1.32, 0.97]) {
        m.ink(0x141516, T.plain).push().move(s, 0.5, z).tilt(Math.PI / 2).loft([[0, 0], [0.5, 0], [0.5, 0.35], [0, 0.35]], 14); // prettier-ignore
        m.ink(0x9b9d9c, T.plain).loft([[0, -0.06], [0.14, -0.06], [0.26, -0.02], [0.26, 0.37], [0.14, 0.41], [0, 0.41]], 10).pop(); // prettier-ignore
      }
    m.at(0, 0, 0);
  };
  const by = (deg, r, turn, c) => coach(mid[0] + Math.cos(deg * DEG) * r, mid[1] + Math.sin(deg * DEG) * r, deg * DEG + Math.PI / 2 + turn, c); // prettier-ignore
  [
    [178, 0xe6e3da],
    [184, 0x2f5b9e],
    [172, 0xb23a33],
  ].forEach(([g, c]) => by(g + 11, RING - 6, 0, c));
  [0xe6e3da, 0x6d8f3a, 0xd98a2b, 0x7a4a8a, 0xe6e3da].forEach((c, i) => coach(10136 + i * 0.6 - 26, 1481 + i * 4.1, 0.14, c)); // prettier-ignore
  yield m;
}
export function trees() {
  const BIG = ['rain', 'rain', 'rain2', 'angsana', 'fig'],
    SMALL = ['mango', 'tamarind', 'trumpet', 'flame', 'shower', 'mast', 'angsana'];
  plant(
    'stadium',
    TREES.map(([e, n, h], i) => {
      const kind = h > 10.5 ? BIG[(hash(i) * 5) | 0] : SMALL[(hash(i, 2) * 7) | 0];
      return [e, -n, Math.min(17, Math.max(4.5, h)), kind, hash(i, 5) * 6.28];
    }),
  );
}
export const cut = () => uproot('stadium');
export const lamps = () => addLamps('stadium', LAMPS.map(([x, y, a]) => [x + Math.cos(a) * 1.7, 8.75, -(y + Math.sin(a) * 1.7), 0.55])); // prettier-ignore
// ---- who is about: a few by day, thousands before and after a match ----
const arc = (a0, a1, r) =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / 8) * DEG;
    return [mid[0] + Math.cos(a) * r, mid[1] + Math.sin(a) * r, 0.05];
  });
let state = '';
export function people(full) {
  const s = full > 0.02 ? 'match' : 'day';
  if (s === state) return;
  state = s;
  remove('stadium');
  const k = s === 'match' ? 1 : 0.13,
    W = (P, width, perMetre) => walkway('stadium', P, { width, perMetre: perMetre * k });
  W(arc(250, 312, 137), 11, 1.6);
  W(arc(312, 372, 137), 9, 0.8);
  W(arc(12, 100, 137), 9, 0.9);
  W(arc(100, 250, 137), 8, 0.35);
  W([[9912, 1108, 0.05], [9908, 1140, 0.05]], 14, 2.2); // prettier-ignore
  W([[9935, 1108, 0.05], [9968, 1150, 0.05]], 8, 0.5); // prettier-ignore
  W([[10190, 1376, 0.05], [10110, 1364, 0.05], [10040, 1336, 0.05]], 5, 0.5); // prettier-ignore
  W([[10030, 1420, 0.05], [9990, 1395, 0.05], [9960, 1372, 0.05]], 6, 0.6); // prettier-ignore
  for (let i = 0; i < (s === 'match' ? 34 : 6); i++) {
    const a = (i % 2 ? 262 : 286) + hash(i) * 16,
      r = 139;
    crowd('stadium', mid[0] + Math.cos(a * DEG) * r, mid[1] + Math.sin(a * DEG) * r, 0.05, 4, 1.6);
  }
}
