// Roofs after dark: bulkhead lamps along the parapets, floodlights over the plant, lit wells and stair heads. Each lamp is a point of light and
// a soft pool on the deck below it.
import { PALMS } from './hotel.js';
import { lerp, dir, len, inQuad } from './shape.js';
const { cos, sin } = Math;
const WARM = 0xffb868,
  TUBE = 0xcfe6ff,
  SODIUM = 0xff9a48;
export default function (k) {
  // lamps every `step` metres along points P on the deck at height h; the deck lies to the left of the line
  const bulkheads = (P, h, step = 8, { color = WARM, power = 2.6, r = 4.2, up = 0.7 } = {}) => {
      for (let i = 1; i < P.length; i++) {
        const p = P[i - 1],
          q = P[i],
          n = Math.max(1, Math.round(len(p, q) / step)),
          a = dir(p, q);
        for (let j = 0; j < n; j++) {
          const m = lerp(p, q, (j + 0.5) / n);
          k.lamp(m[0], m[1], h + up, { color, size: 0.16, power: 1.5 });
          k.glow(m[0] - sin(a) * 1.1, m[1] + cos(a) * 1.1, r, color, power, h + 0.09);
        }
      }
    },
    // a floodlight on a pole
    flood = (x, y, h, { r = 9, high = 4.2, color = TUBE, power = 3.4 } = {}) => {
      k.pole(x, y, h, high, 0.07, 0x8b9092);
      k.part('block', x, y, h + high, { size: [0.7, 0.16, 0.34], color: 0x55595b });
      k.lamp(x, y, h + high - 0.1, { color, size: 0.34, power: 2.4 });
      k.glow(x, y, r, color, power, h + 0.1);
    },
    loop = (Q) => [...Q, Q[0]];
  // ---- the corner village: work lights by the towers and chillers, the helipad washed white, lanterns by the skylight ----
  const S = [[1065.4, 34.4], [1092.3, 29.8], [1098.2, 62.8], [1071.5, 67.5]], // prettier-ignore
    N = [[1075.5, 92.4], [1102.7, 87.9], [1108, 119.8], [1081, 124.6]]; // prettier-ignore
  bulkheads(loop(S), 30.7, 11);
  k.glow(1084.6, 56.6, 8, 0xfff0dc, 4.4, 30.8);
  flood(...inQuad(N, 0.55, 0.32), 30.7, { r: 11 });
  flood(...inQuad(N, 0.42, 0.62), 30.7, { r: 9, color: SODIUM });
  flood(...inQuad(N, 0.74, 0.66), 30.7, { r: 8 });
  bulkheads([N[3], N[0], N[1]], 30.7, 10);
  bulkheads([[1069.6, 73], [1073.4, 88.6]], 22.1, 5, { r: 4.6, power: 3.4 }); // prettier-ignore
  k.glow(1081.6, 78.8, 10, 0xffd8a0, 2.6, 22.2);
  // ---- hotel podium: a service walk along the west edge, the chiller yard ----
  bulkheads([[1130.6, 86], [1119.4, 22]].reverse(), 12.2, 9); // prettier-ignore
  bulkheads([[1121, 20.6], [1138, 18.4]], 12.2, 8); // prettier-ignore
  flood(1143.4, 111, 20, { r: 12 });
  flood(1160, 106.8, 20, { r: 11, color: SODIUM });
  k.glow(1157.6, 67, 12, 0xffecd0, 3.6, 137.95);
  // forecourt: uplights at the palms, low lights along the drive and the lane to the hotel behind, a lit edge on the long canopy
  for (const p of PALMS) k.glow(...p, 3.4, WARM, 3.2, 0.22);
  bulkheads([[1136, 8], [1182, 0.8]].reverse(), 0.15, 5.5, { r: 3.4, power: 3 }); // prettier-ignore
  bulkheads([[1187.6, 42], [1190.4, 60], [1200.6, 112]], 0.12, 9, { r: 5, power: 2.8, up: 3.2 }); // prettier-ignore
  k.solid((b) => {
    const P = [[1171.4, 6.2], [1176.6, 5.4], [1179.4, 14], [1180, 21], [1182.6, 33.4]]; // prettier-ignore
    b.at(0, 0, 0, 0).ink(0xffdcaa, k.H.neon);
    for (let i = 1; i < P.length; i++) b.rod([P[i - 1][0], 4.72, -P[i - 1][1]], [P[i][0], 4.72, -P[i][1]], 0.06, 0.06, 4);
  });
  // service lanes: a lamp over each back door, tubes in the yard
  bulkheads([[1137.6, 187.4], [1101, 193.6]].reverse(), 0.12, 9, { r: 5, up: 3 }); // prettier-ignore
  flood(1200, 186.4, 0.06, { r: 10, high: 5.2 });
  flood(1230, 181.2, 0.06, { r: 10, high: 5.2 });
  // ---- office tower: the cooling well glows, two lamps on the main deck ----
  k.glow(1118.8, 175.4, 9, TUBE, 3.6, 129.2);
  k.glow(1128.8, 173.6, 9, TUBE, 3.6, 129.2);
  bulkheads([[1099.2, 153], [1104.4, 183]].reverse(), 124.7, 8, { color: TUBE }); // prettier-ignore
  bulkheads([[1100, 148.6], [1134, 142.6]], 124.7, 9, { color: TUBE }); // prettier-ignore
  flood(1121, 163, 135, { r: 9, high: 3 });
  // ---- Arnoma: both wells, the lift house, the roof garden on the drive ----
  const a = -0.163,
    at = (u, w) => [1129.3 + u * cos(a) - w * sin(a), 225.4 + u * sin(a) + w * cos(a)];
  for (const s of [-17.6, -7.4]) k.glow(...at(s, 1.6), 6.4, TUBE, 3.2, 77.4);
  flood(...at(3.4, -1.6), 76.8, { r: 9, high: 3.4, color: WARM });
  for (let i = 0; i < 4; i++) k.glow(...at(-34.6, -8 + i * 7), 5.4, WARM, 3, 11.5);
  bulkheads([at(-24, -13.6), at(34, -16)], 11.4, 10);
  // ---- President: the deck of the podium, the ring on the cap ----
  bulkheads([[1179, 130], [1190, 130.6], [1197, 134.4], [1215.6, 136]], 39.8, 8); // prettier-ignore
  bulkheads([[1182, 166], [1179, 134]], 39.8, 9); // prettier-ignore
  k.glow(1203.4, 152.3, 9, 0xfff0dc, 3.2, 93.75);
  // ---- Holiday Inn: corridor spine on the south slab, roof of the north one ----
  bulkheads([[1202.6, 2], [1213.6, 68]], 31.5, 9, { up: 0.5 }); // prettier-ignore
  flood(1233, 98.6, 46, { r: 9, high: 3 });
  bulkheads([[1204, 100], [1242, 94]], 42.2, 9); // prettier-ignore
  // ---- Big C: the terrace with the cooling towers, the goods ramp ----
  for (let i = 0; i < 4; i++) flood(1255.6 + i * 1.9, 250 + i * 12.4, 8.4, { r: 10, color: i % 2 ? SODIUM : TUBE });
  // ---- the plain block behind Arnoma ----
  flood(1216, 214, 20, { r: 10, color: SODIUM });
  bulkheads([[1204, 197.6], [1238, 191.4]], 20.1, 11); // prettier-ignore
}
