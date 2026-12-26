// What is not modelled by hand, built by rule. The survey took the height of a leaning tower's roof for that of the houses under it,
// so rows of shophouses get four or five storeys here; roof colours and kinds as the aerial photo shows them.
import { hedge } from './tools.js';
const KIND = {
  319: { type: 'block', h: 14 },
  331: { type: 'block', h: 11 },
  385: { type: 'block', h: 17 },
  371: { type: 'block', h: 16 },
  402: { type: 'condo', h: 24 },
  404: { type: 'block', h: 13 },
  410: { type: 'canopy' },
  423: { type: 'block', h: 14 },
  357: { type: 'block', h: 10 },
  351: { type: 'block', h: 9 },
  366: { type: 'block', h: 8 },
  367: { type: 'house', h: 7 },
  368: { type: 'block', h: 14 },
  365: { type: 'block', h: 7 },
  345: { type: 'block', h: 16 },
  650: { type: 'block', h: 15 },
};
// old trees in the gardens and yards between the houses [east, north, height]
const TREES = [
  [1512, 214, 9], [1520, 206, 11], [1527, 197, 10], [1516, 190, 8], [1536, 214, 10], [1545, 224, 9], [1552, 236, 11], [1566, 226, 9], [1573, 214, 8], [1561, 206, 10], [1590, 214, 9], [1600, 224, 11], [1604, 244, 10],
  [1478, 118, 8], [1487, 116, 9], [1494, 112, 7], [1546, 108, 9], [1556, 104, 8],
  [1352, -4, 8], [1362, 6, 9], [1370, -12, 7], [1374, 12, 8],
  [1507, -150, 7], [1572, -128, 9], [1574, -146, 10], [1576, -166, 9], [1572, -186, 8], [1515, -188, 11], [1519, -178, 9],
  [1448, -204, 8], [1440, -290, 9], [1452, -289, 8], [1466, -291, 9], [1510, -340, 11], [1522, -352, 12], [1534, -362, 10], [1512, -360, 9], [1548, -330, 10], [1556, -344, 11], [1548, -368, 9],
  [1418, -396, 7], [1372, -352, 8], [1374, -372, 9], [1370, -392, 8], [1282, -352, 9], [1294, -354, 8], [1314, -372, 7], [1318, -386, 8],
  [1500, 356, 10], [1492, 366, 9], [1482, 374, 11], [1470, 366, 8], [1456, 384, 9], [1500, 384, 8],
]; // prettier-ignore
export default function (k) {
  const o = { ...KIND };
  for (const b of k.list) {
    if (k.done.has(b.id) || o[b.id] || b.area > 260 || b.h < 16.5) continue;
    // the same height along a row
    const row = Math.round((b.c[0] * 0.166 + b.c[1] * 0.986) / 22);
    o[b.id] = { h: 13.5 + (((row * 0.618) % 1) + 1) % 1 * 4.2, type: b.area > 125 ? undefined : 'shophouse' }; // prettier-ignore
  }
  k.autoRest(o);
  for (const [x, y, h] of TREES) k.tree(x, y, 0.05, h);
  hedge(k, [1372, 14], [1398, 9], 0.05, { step: 1.6, s: 1.3 });
  hedge(k, [1504, -352], [1496, -372], 0.05, { step: 1.6, s: 1.4, tall: 6 });
}
