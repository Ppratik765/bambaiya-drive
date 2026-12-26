// Measures of Krung Thep Aphiwat Central Terminal. Loaded by the workers too: numbers only.
// Everything is laid out along the building: s metres from its middle towards the north-north-east, t metres to the right of that line.
export const O = [1160, 6570];
export const ANG = (68.8 * Math.PI) / 180;
const c = Math.cos(ANG),
  n = Math.sin(ANG);
export const world = (s, t) => [O[0] + s * c + t * n, O[1] + s * n - t * c];
export const local = (x, y) => [(x - O[0]) * c + (y - O[1]) * n, (x - O[0]) * n - (y - O[1]) * c];
export const END = 271; // the hall reaches this far either way
const ease = (x) => x * x * (3 - 2 * x);
// piecewise smooth curve through [[at, value], ...]
export const curve = (K) => (x) => {
  if (x <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++)
    if (x < K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * ease((x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return K.at(-1)[1];
};
// height of the roof along the hall: it swells over the main entrance
export const top = curve([
  [-271, 26.2],
  [-215, 33.5],
  [-85, 42],
  [-10, 36.4],
  [62, 27.4],
  [271, 26.4],
]);
// the shells of the roof, [west, east]: each starts below the edge of the one before
export const RIBS = [
  [-97, -71],
  [-71, -50],
  [-50, -29],
  [-29, -8],
  [-8, 13],
  [13, 47],
];
export const STEP = 5.4; // height of the glass between two shells
// cross-section of a shell, q = 0..1 from its western foot to its eastern edge: [t, below the top]
export const shell = (k, q) => {
  const [a, b] = RIBS[k],
    w = b - a,
    r = k ? 9 : 14, // the outermost one comes down further
    x = q * w,
    d = k ? STEP : 9.5;
  if (x >= r) return [a + x, 0.35 * (1 - (x - r) / (w - r)) ** 2 - 0.35];
  const u = 1 - x / r;
  return [a + x, -d * (1 - Math.sqrt(Math.max(0, 1 - u * u)))];
};
// the great arch over the entrance hall
export const ARCH = { s: -35, r: 78, y: 16, h: 27, t0: 47, t1: 98 };
export const arch = (s) => ARCH.y + ARCH.h * Math.sqrt(Math.max(0, 1 - ((s - ARCH.s) / ARCH.r) ** 2));
export const LOW = 9.5, // rails of the lower level: red commuter and long-distance trains
  HIGH = 17.5; // the upper level, kept for lines still to come
export const PLAT = 1.1; // platforms stand this much above the rails
export const RAILS = [-78, -61, -57, -41, -37, -19, -15, 1, 5, 22, 26, 42]; // middle lines of the tracks in the hall
export const PLATFORMS = [
  [-76.2, -62.8],
  [-55.2, -42.8],
  [-35.2, -20.8],
  [-13.2, -0.8],
  [6.8, 20.2],
  [27.8, 40.2],
];
// Bare decks of the upper level outside the hall: [half width, [s, t], ...]. Read from the photograph, whose picture leans 0.34 m a metre of height
export const DECKS = [
  // north
  [8.4, [271, -58.6], [304, -58.2], [336, -57.5]],
  [3.4, [271, -72], [304, -67], [336, -62.5]],
  [16, [336, -56], [365, -55], [397, -53.5]],
  [8, [397, -52], [430, -51.2], [520, -51.2], [620, -51.3], [660, -53], [700, -55.5], [750, -59.5], [800, -64], [850, -70], [900, -77.5], [950, -86], [1000, -96], [1060, -109], [1120, -122], [1197, -140]],
  [8, [271, -37.4], [304, -37.2]],
  [4.2, [304, -41.5], [320, -40.2], [336, -39]],
  [4.2, [304, -33], [336, -32.4], [365, -31], [397, -29.2], [425, -27.5]],
  [5.8, [271, -15.5], [304, -15.6], [365, -15.8], [425, -16]],
  [10.2, [425, -20], [470, -19.8], [515, -19.6]],
  [6.2, [271, 5], [304, 5], [350, 4.4], [397, 3], [425, 2]],
  [8.6, [425, 5.5], [470, 2.5], [515, -.6]],
  [11, [515, -11.8], [560, -11.8], [620, -12], [660, -13.2]],
  [7.2, [660, -14.6], [720, -14.8], [830, -15]],
  [4, [630, -45], [660, -43], [700, -38], [740, -32], [780, -27.5], [830, -24]],
  [11.4, [830, -18.6], [870, -17], [900, -15.4]],
  [7.6, [900, -15.4], [950, -17.2], [1000, -20], [1050, -25.4], [1100, -33], [1150, -43.5], [1200, -56], [1260, -70]],
  [8, [271, 27], [304, 27]],
  [3.8, [304, 23.2], [336, 21.8], [365, 19], [397, 15], [425, 11.4]],
  [4.6, [304, 31.5], [336, 33]],
  [3.4, [271, 44], [304, 43.6], [336, 43.2]],
  [9.8, [336, 37.2], [365, 38], [397, 38.6], [430, 40], [470, 42], [520, 44], [570, 46], [620, 47.6]],
  // south
  ...[-78, -59, -38, -16.5, 4.5].map((t) => [t < -70 ? 4 : 5.4, [-271, t], [-293, t]]),
  [4.6, [-271, 21.5], [-300, 19.5], [-340, 13.5], [-380, 5], [-420, -5.5], [-460, -17], [-500, -30], [-546, -47.5]],
  [4.6, [-271, 38], [-310, 31], [-345, 22], [-380, 13], [-420, .8], [-460, -10.8], [-500, -23.5], [-546, -41]],
]; // prettier-ignore
// Where the generated lines (class 8 rail, 6 the bare viaducts) end or change near the station; the ground tracks inside BOX are drawn from tracks.js.
export const BOX = [640, 5870, 1770, 7560];
// flood-light masts of the depot, set where no track passes: [s, t]
export const MASTS = [[-420, 246.5], [-300, 233.5], [-170, 252.5], [-40, 250], [80, 270], [-420, 372], [-330, 372], [-200, 371], [-70, 374], [60, 370.5], [-400, 443.5], [-270, 450.5], [-130, 451], [0, 441], [114, 446.5], [-300, 510], [-162, 503.5], [-18, 503]]; // prettier-ignore
export const MAST_H = 20.6;
// The plots of red earth between the slip roads, planted with bushes round their edges: [east, north] in the city's grid. `trees`: a grove instead
export const PLOTS = [
  { P: [[1411, 6810], [1352, 6830], [1347, 6848], [1395, 6960], [1406, 6961], [1454, 6938], [1456, 6931]] },
  { P: [[1471, 7000], [1453, 6999], [1420, 7016], [1410, 7032], [1416, 7100], [1440, 7190], [1468, 7200], [1486, 7100], [1485, 7015]] },
  { P: [[1117, 6880], [1142, 6874], [1172, 6945], [1172, 6985], [1150, 6972]] },
  { P: [[1157, 7052], [1182, 7082], [1243, 7066], [1230, 7050], [1190, 7046]] },
  { P: [[1192, 7112], [1230, 7156], [1279, 7148], [1258, 7094]] },
  { P: [[1250, 7172], [1306, 7246], [1284, 7164]] },
  { P: [[850, 6297], [912, 6254], [890, 6212], [830, 6132], [770, 6048], [745, 6035], [800, 6195]] },
  { P: [[1200, 6350], [1155, 6184], [1097, 6200], [1144, 6305]], trees: true },
  { P: [[1468, 6961], [1452, 6965], [1391, 6985], [1391, 6995], [1405, 6996], [1449, 6980], [1470, 6970]], dense: true },
  { P: [[1401, 6788], [1355, 6796], [1348, 6813], [1403, 6796]], dense: true },
  { P: [[1122, 6395], [1165, 6400], [1185, 6385], [1118, 6325]], dense: true },
]; // prettier-ignore
// Nothing is built or parked here: the edges of two plots, and the pavement of white slabs beside the pond, its left and right side from south to north
export const SLABS = [
  [[1391, 6665.5], [1417.5, 6733], [1430.5, 6767], [1465, 6855], [1482, 6898], [1497, 6942]],
  [[1422, 6652], [1446, 6716], [1462, 6758.5], [1501, 6861], [1506.5, 6897], [1513, 6936]],
]; // prettier-ignore
export const EMPTY = [
  [[1408, 6804], [1349, 6826], [1344, 6848], [1394, 6966], [1408, 6967], [1462, 6943], [1466, 6930], [1446, 6886], [1424, 6826], [1420, 6804]],
  [[1476, 6961], [1452, 6960], [1388, 6981], [1386, 6998], [1406, 7001], [1452, 6985], [1474, 6975]],
  [...SLABS[0], [1500, 6992], [1534, 6992], [1534, 6900], [1524, 6862], [1512, 6868], ...[...SLABS[1]].reverse().slice(3)],
]; // prettier-ignore
