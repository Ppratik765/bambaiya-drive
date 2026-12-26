// Trees, hedges, goals, lamps, the gate and the people.
import { T } from './skin.js';
import { WHITE, along, mix } from './mk.js';
import { W, PITCH, BANK } from './plan.js';
import { smooth } from './ground.js';
import { plant } from '../../trees.js';
import { addLamps } from '../../lights.js';
import { walkway } from '../../mod/people.js';
const hash = (n, m = 0) => {
  const x = Math.sin(n * 91.7 + m * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
// [u, v, height, kind]. The first lot stands where the satellites' tree cover has it, the rest where the photographs show them.
/* prettier-ignore */
const COVER = [[129,-35,8.6],[-86,114,7.5],[-31,-84.4,6.7],[-93,118,11],[119,-42,6.5],[-94,111,10.2],[-94,103,10.7],[137,-5,10.7],[-96.5,80,7],[-38,-83.4,6.6],[-98,97,9.6],[114,-55,6.7],[-82,140,6.9],[145,3,8.8],[-87,119.5,7.8],[-85,128,8.5],[-105,86,8.3],[124,-3.5,6.5],[-47,-80.4,11.7],[-100,85,8.2],[121,-52,9.4],[-12,-81.4,5.5],[127,-41,6.9],[-4,-80.3,6.2],[-105,78,7.1],[-83,-65.4,6],[-85,64,6.1],[-99,66,5.5],[137.5,3,10.8],[-91,62.5,5.5],[75,64,4.5],[70,65,5.5],[84,2,4.5],[-53,-78.2,6.5],[-90,-62.4,5.5],[-88,108,6.5],[124,-46,10],[-17,-82,5.5],[-103,94,7.9],[-86,133,6.5],[-100,104,13.2],[-90,125,10.8],[-109,-54.4,5.1],[-25,-83.8,6.5],[-101,-57.8,5.5],[116,-47,5.8],[-78,142,5.5]];
/* prettier-ignore */
const SEEN = [
  [-40.6,18.6,11.5,'rain'],[-33.4,17.2,11,'rain'],[-27.4,15.2,11,'rain'],[-50,18.4,9.5,'tamarind'], // between the field and the front
  [-62.6,22.6,4.8,'tamarind'],[-77,22.6,4.8,'tamarind'], // in the raised beds
  [-112.5,25.6,3.6,'frangipani'],[-116.5,26,3.8,'frangipani'],[-120.6,27,3.6,'frangipani'],
  [62,76.8,12,'rain'],[41,78.6,8,'mango'],[33.5,78,7.5,'tamarind'],[47.5,63,6,'mango'],[56,62.4,6.5,'tamarind'],[84,78,7,'mango'],[84,95,7,'angsana'],[84,110,7,'angsana'],
  [-133.6,25.4,5.5,'mango'],[-136.6,16.4,6,'mango'],[-147.2,-14.6,5,'mango'],[-126.6,33,4.6,'tamarind'],[-122.5,40,3.2,'frangipani'],[-88.6,84.6,5.5,'mango'], // by the water
  [-94.6,74.5,8,'mango'],[-88.6,74.5,6,'tamarind'],[-79,74.6,6.5,'mango'],[-76,63,5.5,'mango'],[-41.6,75,6,'mango'],[-31.6,75,6.5,'tamarind'],[-42,62.4,5.5,'mango'],[-24,62.4,5.5,'frangipani'],[-32,62.4,6,'mango'],
  [20,101,6.5,'mango'],[24,110,7,'tamarind'],[20,119,7,'mango'],
  [29,81.6,6,'royal'],[29,86,6.4,'royal'],[28.8,51.5,4.6,'banana'],[27.6,48.8,4,'banana'],
  [-21.6,-32.4,4.2,'frangipani'],[-25.4,-57.6,4,'frangipani'], // beside the glass
  [57,-71.4,5.4,'mango'],[51.6,-68.8,5.2,'mango'],[46.8,-65.2,5,'mango'],[43.8,-60.4,4.6,'mango'],[41.8,-54.6,4.6,'mango'], // the staked row
  [98,14,7,'angsana'],[99.5,26,7.5,'angsana'],[99.5,38,7,'angsana'],[100,48,7.5,'angsana'],
];
export function trees() {
  const BIG = ['rain', 'rain2', 'fig', 'angsana'],
    SMALL = ['mango', 'tamarind', 'angsana', 'trumpet', 'shower'];
  const rows = [...COVER, ...SEEN].map(([u, v, h, k], i) => {
    const [e, n] = W([u, v]);
    return [
      e,
      -n,
      h,
      k || (h > 8.5 ? BIG[(hash(i) * 4) | 0] : SMALL[(hash(i, 2) * 5) | 0]),
      hash(i, 5) * 6.28,
      ...(k === 'mango' && v < -50 ? [11, 0] : k === 'tamarind' && h < 5 ? [11, 1] : []),
    ];
  });
  // clipped cones along the foot of the long white wall
  for (const [u, v] of along([27.4, -53.6], [45, -71], 1.7))
    rows.push([W([u, v])[0], -W([u, v])[1], 2.3, 'mast', hash(u) * 6.28]);
  plant('shrewsbury', rows);
}
const hedge = (m, P, h, w) => {
  for (let i = 1; i < P.length; i++) {
    const L = m.edge(P[i - 1], P[i]);
    for (let k = 0, n = Math.max(1, Math.round(L / 2.5)); k < n; k++) m.ink(0x5a8a30, T.hedge).panel(0, 0).box(((k + 0.5) / n) * L, 0, 0, L / n + 0.05, h * (0.96 + 0.08 * hash(k, i)), w, 0.94); // prettier-ignore
  }
};
export function things(m, fine) {
  hedge(m, [[40.2, -33.5], [39.9, -55.2], [43.8, -62.9], [60, -70.2]], 0.9, 0.9); // prettier-ignore
  hedge(m, [[26.6, -53.2], [45.4, -71.8]], 1.7, 1); // prettier-ignore
  hedge(m, [[36, 11.2], [80, 11.2]], 0.5, 1.6); // prettier-ignore
  hedge(m, [[40.9, -27.6], [40.9, -1.4]], 0.7, 0.8); // prettier-ignore
  hedge(m, [[-21.6, -30], [-24.4, -36.6]], 0.45, 1.8); // prettier-ignore
  hedge(m, [[-25.6, -55.2], [-25, -60.6]], 0.45, 1.8); // prettier-ignore
  hedge(m, [[112.7, 26], [112.9, 113.6], [145.4, 113.4], [145, 25.8], [112.7, 26]], 0.9, 0.7); // prettier-ignore
  hedge(m, [[40.4, -32.4], [82.6, -32.4]], 0.9, 0.8); // prettier-ignore
  // stakes under the young trees
  m.base().ink(0x6a4a34, T.plain).panel(0, 0);
  for (const [u, v] of SEEN.filter((t) => t[3] === 'mango' && t[1] < -50))
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.4;
      m.rod(
        [u + Math.cos(a) * 0.85, 0, -v + Math.sin(a) * 0.85],
        [u + Math.cos(a) * 0.12, 1.5, -v + Math.sin(a) * 0.12],
        0.035,
        0.03,
        4,
      );
    }
  // goals
  const goal = (u, v, a, w = 7.32, h = 2.44) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      P = (x, y, z) => [u + c * x - s * z, y, -(v + s * x + c * z)], // x behind the line, z along it
      k = w / 2;
    m.base().ink(0xf4f4f2, T.plain).panel(0, 0);
    m.wire([P(0, 0, -k), P(0, h, -k), P(0, h, k), P(0, 0, k)], 0.06, 6);
    m.wire([P(0, h, -k), P(0.9, h, -k), P(2, 0, -k), P(0, 0, -k)], 0.03, 4).wire([P(0, h, k), P(0.9, h, k), P(2, 0, k), P(0, 0, k)], 0.03, 4).wire([P(2, 0, -k), P(2, 0, k)], 0.03, 4); // prettier-ignore
    if (!fine) return;
    m.ink(0xe8ebea, T.mesh).panel(0.14, 0);
    m.poly([P(0.9, h, -k), P(0.9, h, k), P(2, 0, k), P(2, 0, -k)], [[0, 0], [w, 0], [w, 2.6], [0, 2.6]]).poly([P(0, h, -k), P(0, h, k), P(0.9, h, k), P(0.9, h, -k)], [[0, 0], [w, 0], [w, 0.9], [0, 0.9]]); // prettier-ignore
  };
  const [cu, cv] = PITCH.c,
    c = Math.cos(PITCH.a),
    s = Math.sin(PITCH.a);
  goal(cu + c * PITCH.l, cv + s * PITCH.l, PITCH.a);
  goal(cu - c * PITCH.l, cv - s * PITCH.l, PITCH.a + Math.PI);
  goal(59.2, -34.6, 1.571, 4, 2);
  goal(59.2, -57.2, -1.571, 4, 2);
  // two grey marquees before the front
  for (const [u, v] of [
    [-69.6, 21.8],
    [-54.5, 21.8],
  ]) {
    // prettier-ignore
    m.base().ink(0xc4c7c8, T.cloth).loft([[2.5, 2.5], [0.05, 3.9]], [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [a * 0.9, b * 0.9]), u, 0, -v); // prettier-ignore
    m.ink(0xc9cbcb, T.plain);
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.rod([u + a * 2.2, 0, -v + b * 2.2], [u + a * 2.2, 2.5, -v + b * 2.2], 0.05, 0.05, 5); // prettier-ignore
  }
  // three blue sunshades by the water
  for (const [u, v, a] of [
    [-125.5, 25.5, 0.3],
    [-129, 24.9, 0.1],
    [-145.8, -24.2, 0.5],
  ]) {
    // prettier-ignore
    const p = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, z]) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]); // prettier-ignore
    m.base().ink(0x2c4fb4, T.cloth).panel(0, 0).loft([[1.55, 2.2], [1.55, 2.4], [0.05, 3.3]], p, u, 0, -v); // prettier-ignore
    m.ink(0xc9cbcb, T.plain);
    for (const [x, z] of p) m.rod([u + x * 1.45, 0, -v + z * 1.45], [u + x * 1.45, 2.3, -v + z * 1.45], 0.04, 0.04, 5);
  }
  // the quay: a wall from the bed of the river to the height of a hand rail
  for (let i = 1; i < BANK.length; i++) {
    const [p, q] = [BANK[i], BANK[i - 1]],
      L = m.edge(p, q);
    m.ink(0xb3aea2, T.white).panel(0, 0).quad(0, L, -3, 0.75, 0);
    m.ink(0xd6d3ca, T.white).poly([[0, 0.75, 0], [L, 0.75, 0], [L, 0.75, -0.3], [0, 0.75, -0.3]]); // prettier-ignore
    m.on(q, p).move(0, 0, 0.3).ink(0xd6d3ca, T.white).quad(0, L, 0, 0.75, 0);
  }
  m.rails.push([BANK, 0.75]);
  // the gate on the drive: a white lodge between two barriers
  m.at(...W([126.4, -5.4]), -0.3045 - 0.46).ink(WHITE, T.white).box(0, 0, 0, 3.4, 2.9, 2.2).ink(0x8b9094, T.plain).box(0, 2.9, 0, 4.4, 0.2, 3.2).ink(0x6a7674, T.shop).panel(0.8, 1.2); // prettier-ignore
  m.quad(-1.3, 1.3, 1, 2.2, 1.12, [[0, 0], [2.6, 0], [2.6, 1.2], [0, 1.2]]); // prettier-ignore
  for (const z of [2.2, -2.2]) {
    m.ink(0xd9a92c, T.plain).panel(0, 0).box(0.8, 0, z, 0.35, 1.1, 0.35);
    for (let i = 0; i < 6; i++)
      m.ink(i % 2 ? 0xf2f2ee : 0xc23a2c, T.plain).box(0.8, 0.92, z + Math.sign(z) * (0.5 + i * 0.75), 0.08, 0.1, 0.75);
  }
  // lamp posts
  for (const [u, v] of LAMPS) {
    m.base().ink(0xaab0b0, T.plain).panel(0, 0).loft([[0.09, 0], [0.05, 4.6]], 7, u, 0, -v).box(u, 4.55, -v, 0.7, 0.09, 0.28); // prettier-ignore
    m.ink(0xffffff, T.lamp, 0xb0b0b0).box(u, 4.51, -v, 0.6, 0.04, 0.22);
  }
}
const LAMPS = [[-22.6, -18.6], [-29.6, -40], [-31, -60], [-19, -76.4], [10, -78.4], [36, -31.4], [37.4, -44], [-10, -9.6], [14, -8.2], [38, 6], [60, 9.2], [84, 9], [27, 52], [28, 82], [44, 70.6], [60, 68], [76, 70.6], [90, 62], [90, 40], [90, 20], [104, 20], [104, 64], [104, 88], [104, 110], [-60, 60], [-30, 68], [-82, 70.5], [118, 14.6], [132, 14.6], [150.8, 40], [150.8, 70], [150.8, 100]]; // prettier-ignore
export const lamps = () => addLamps('shrewsbury', LAMPS.map((p) => [W(p)[0], 4.4, -W(p)[1], 0.4])); // prettier-ignore
export function people() {
  const go = (P, width, perMetre) => walkway('shrewsbury', P.map((p) => [...W(p), 0.05]), { width, perMetre }); // prettier-ignore
  go([[31, 69.3], [92, 69.4]], 3.4, 0.16); // prettier-ignore
  go([[-18, 66], [28, 66]], 8, 0.22); // prettier-ignore
  go([[-94, 69], [-22, 69.2]], 2, 0.1); // prettier-ignore
  go([[-23, -24], [-29, -34], [-30.4, -56]], 3, 0.12); // prettier-ignore
  go([[37.8, 8], [80, 8]], 2.4, 0.08); // prettier-ignore
  go([[-104, 21.9], [-44, 19]], 1.6, 0.06); // prettier-ignore
  go(smooth([[36, -6], [35.8, -28], [37.4, -46]], false, 1), 2, 0.1); // prettier-ignore
}
