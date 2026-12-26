import { CITY } from './city.js';
// The sixteen kinds of tree, and the rule that decides which one stands where.
// H: height of the model in metres. wide: crown radius as a share of the height. bloom: share of these trees in flower.
// Colours are linear reflectance, dark leaf to light leaf (a, b), dark petal to light petal (f, g), and bark (w).
export const SPECIES = [
  { id: 'rain', H: 17, wide: 0.72, bloom: 0, a: [0.03, 0.06, 0.013], b: [0.088, 0.132, 0.03], w: [0.075, 0.062, 0.05] },
  { id: 'rain2', H: 15, wide: 0.84, bloom: 0, a: [0.034, 0.062, 0.014], b: [0.1, 0.138, 0.034], w: [0.07, 0.058, 0.047] },
  { id: 'fig', H: 15, wide: 0.62, bloom: 0, a: [0.016, 0.039, 0.012], b: [0.056, 0.096, 0.027], w: [0.135, 0.122, 0.1] },
  { id: 'tamarind', H: 13, wide: 0.5, bloom: 0, a: [0.034, 0.056, 0.016], b: [0.098, 0.124, 0.036], w: [0.06, 0.052, 0.044] },
  { id: 'mango', H: 9, wide: 0.5, bloom: 0, a: [0.016, 0.042, 0.012], b: [0.078, 0.104, 0.026], w: [0.09, 0.076, 0.06] },
  { id: 'angsana', H: 14, wide: 0.52, bloom: 0, a: [0.026, 0.062, 0.012], b: [0.1, 0.152, 0.028], w: [0.1, 0.085, 0.066] },
  {
    id: 'shrub',
    H: 3,
    wide: 0.62,
    bloom: 0.24,
    a: [0.028, 0.06, 0.014],
    b: [0.108, 0.148, 0.034],
    f: [0.4, 0.02, 0.16],
    g: [0.86, 0.12, 0.42],
    w: [0.08, 0.066, 0.05],
  },
  { id: 'mast', H: 13, wide: 0.16, bloom: 0, a: [0.018, 0.045, 0.012], b: [0.066, 0.122, 0.024], w: [0.1, 0.09, 0.075] },
  {
    id: 'flame',
    H: 10,
    wide: 0.78,
    bloom: 0.62,
    a: [0.03, 0.062, 0.014],
    b: [0.096, 0.15, 0.03],
    f: [0.36, 0.016, 0.006],
    g: [0.92, 0.15, 0.022],
    w: [0.15, 0.135, 0.115],
  },
  {
    id: 'shower',
    H: 9,
    wide: 0.46,
    bloom: 0.72,
    a: [0.03, 0.068, 0.014],
    b: [0.1, 0.16, 0.03],
    f: [0.56, 0.31, 0.01],
    g: [0.96, 0.74, 0.07],
    w: [0.13, 0.118, 0.095],
  },
  {
    id: 'trumpet',
    H: 11,
    wide: 0.44,
    bloom: 0.8,
    a: [0.03, 0.062, 0.016],
    b: [0.098, 0.14, 0.036],
    f: [0.5, 0.15, 0.24],
    g: [0.95, 0.56, 0.64],
    w: [0.12, 0.105, 0.085],
  },
  {
    id: 'frangipani',
    H: 5,
    wide: 0.58,
    bloom: 0.75,
    a: [0.024, 0.056, 0.014],
    b: [0.088, 0.142, 0.03],
    f: [0.78, 0.55, 0.2],
    g: [0.95, 0.9, 0.78],
    w: [0.2, 0.185, 0.16],
  },
  { id: 'bamboo', H: 11, wide: 0.46, bloom: 0, a: [0.048, 0.08, 0.014], b: [0.155, 0.19, 0.045], w: [0.14, 0.16, 0.045] },
  { id: 'coconut', H: 13, wide: 0.33, bloom: 0, a: [0.03, 0.056, 0.012], b: [0.112, 0.136, 0.03], w: [0.16, 0.142, 0.118] },
  { id: 'royal', H: 14, wide: 0.27, bloom: 0, a: [0.022, 0.052, 0.012], b: [0.086, 0.132, 0.028], w: [0.25, 0.238, 0.21] },
  { id: 'banana', H: 4.5, wide: 0.52, bloom: 0, a: [0.038, 0.085, 0.013], b: [0.142, 0.21, 0.04], w: [0.12, 0.13, 0.05] },
];
export const slotOf = Object.fromEntries(SPECIES.map((s, i) => [s.id, i]));

// how likely each kind is for a given height and room to spread
const W = (h, room) => {
  const big = Math.max(0, Math.min(1, (h - 8) / 5)),
    small = Math.max(0, Math.min(1, (6.5 - h) / 2.5)),
    mid = Math.max(0, 1 - big - small),
    open = Math.max(0, Math.min(1, (room - 2.5) / 5));
  return [
    big * 26 * open,
    big * 17 * open + mid * 3 * open,
    (big * 12 + mid * 3) * (0.3 + open),
    big * 9 + mid * 12,
    mid * 22 + small * 8 + big * 3,
    big * 20 + mid * 17,
    small * 40,
    (big * 7 + mid * 4) * (open < 0.4 ? 3 : 1),
    (mid * 9 + big * 3) * open,
    mid * 8 + small * 2,
    mid * 6 + big * 3,
    small * 13 + mid * 1.5,
    (mid * 4 + big * 2) * (0.4 + open),
    big * 7 + mid * 7,
    (big * 4 + mid * 3) * (open < 0.4 ? 2 : 1),
    small * 11,
  ];
};
const fr = (x) => x - Math.floor(x),
  hash = (a, b, c) => fr(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453);
const pick = (w, r) => {
  let t = 0;
  for (const q of w) t += q;
  r *= t;
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return i;
  return w.length - 1;
};
// Neighbours tend to be of one kind, as when a street or a garden was planted: each 80 m patch has two favourites.
export function species(x, y, h, room, seed) {
  const w = W(h, room);
  // Mumbai flora weighting: coconut (13) and royal (14) palms favour the western coastline
  // (Marine Drive, Nariman Point, Worli Sea Face, Haji Ali), while inland avenues favour
  // rain trees (0, 1), banyan/fig (2), and gulmohar/flame (8).
  if (CITY.id === 'mumbai') {
    const coastal = x < -450 && y > -3800 && y < 9500 ? Math.min(1, (-450 - x) / 600) : 0;
    if (coastal > 0) {
      w[13] *= 1 + 2.4 * coastal;
      w[14] *= 1 + 2.0 * coastal;
    } else {
      w[0] *= 1.15;
      w[1] *= 1.15;
      w[2] *= 1.2;
      w[8] *= 1.3;
    }
  }
  if (h < 3.4) return pick(w, seed);
  const px = Math.floor(x / 80 + 0.35 * hash(Math.floor(y / 80), 3, 1)),
    py = Math.floor(y / 80 + 0.35 * hash(Math.floor(x / 80), 5, 2)),
    k = fr(seed * 97.3);
  return pick(w, k < 0.45 ? hash(px, py, 1) : k < 0.68 ? hash(px, py, 2) : fr(seed * 31.7));
}
// Put a square's trees in order of 16 x 16 small squares, so that the ones around the eye can be found without looking at the rest.
export function byBins(a) {
  const n = a.length / 4,
    bins = new Uint32Array(257),
    b = (i) => (a[i * 4 + 1] >> 12) * 16 + (a[i * 4] >> 12);
  for (let i = 0; i < n; i++) bins[b(i) + 1]++;
  for (let i = 0; i < 256; i++) bins[i + 1] += bins[i];
  const at = bins.slice(),
    t = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) t.set(a.subarray(i * 4, i * 4 + 4), at[b(i)]++ * 4);
  // and once more by size, with some luck
  const luck = Float32Array.from(
      { length: n },
      (_, i) => (a[i * 4 + 2] & 255) * (0.45 + (((a[i * 4 + 3] >> 3) * 0.6180339) % 1)),
    ),
    order = Uint32Array.from(luck, (_, i) => i).sort((p, q) => luck[q] - luck[p]),
    show = new Uint16Array(n * 4);
  order.forEach((i, j) => show.set(a.subarray(i * 4, i * 4 + 4), j * 4));
  return { t, bins, show };
}
// The large parks, as circles: x east, y north, radius. Their paths are lit after dark by low lamps among the trees.
const PARKS = CITY.parks || [];
// a lamp beside every tree that has none within 24 m, away from houses and lit streets; out: the packed trees of a cell
function pathLamps(out, near, X0, Y0, S) {
  const L = [],
    P = PARKS.filter(([x, y, r]) => Math.hypot(Math.max(X0 - x, 0, x - X0 - S), Math.max(Y0 - y, 0, y - Y0 - S)) < r);
  if (!P.length) return L;
  for (let i = 0; i < out.length; i += 4) {
    const a = (out[i + 3] % 64) * 0.098,
      x = (out[i] / 65535) * S + Math.cos(a) * 2.6,
      y = (out[i + 1] / 65535) * S + Math.sin(a) * 2.6;
    if (x < 0 || y < 0 || x >= S || y >= S || (out[i + 2] & 255) < 28) continue;
    if (!P.some((p) => Math.hypot(X0 + x - p[0], Y0 + y - p[1]) < p[2])) continue;
    if (L.some((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 576)) continue;
    const [room, road] = near(x, y);
    if (room > 5 && road > 13) L.push([x, y]);
  }
  for (let i = 0; i < out.length; i += 4) {
    const x = (out[i] / 65535) * S,
      y = (out[i + 1] / 65535) * S;
    let d = 1e6;
    for (const q of L) d = Math.min(d, (q[0] - x) ** 2 + (q[1] - y) ** 2);
    const k = Math.round(13 * Math.max(0, 1 - Math.sqrt(d) / 17));
    if (k > out[i + 2] >> 12) out[i + 2] = (out[i + 2] & 4095) + 4096 * k;
  }
  return L.map(([x, y]) => [X0 + x, 3.7, -(Y0 + y), 0.3]);
}
// Thin a cell's raw tree spots into real crowns, choose a kind for each, and note how near a lit street it stands.
// spots: [x, y, h] in metres from the cell's south-west corner; near(x, y) gives [metres to the nearest building, metres to the nearest street edge]
export function wood(spots, near, X0, Y0, S) {
  const G = 10,
    n = Math.ceil(S / G) + 1,
    grid = new Map(),
    out = [];
  spots.sort((a, b) => b[2] - a[2]);
  for (const [x, y, h] of spots) {
    const seed = hash(x, y, 7),
      cx = Math.floor(x / G),
      cy = Math.floor(y / G);
    let ok = true;
    for (let j = -2; j <= 2 && ok; j++)
      for (let i = -2; i <= 2 && ok; i++) {
        const q = grid.get((cy + j) * n + cx + i);
        if (q)
          for (const t of q)
            if ((t[0] - x) ** 2 + (t[1] - y) ** 2 < t[2]) {
              ok = false;
              break;
            }
      }
    if (!ok) continue;
    const [room, road] = near(x, y),
      k = species(X0 + x, Y0 + y, h, room, seed),
      r = SPECIES[k].wide * h,
      wd = Math.max(
        0,
        Math.min(7, Math.round((Math.min(1.25, Math.max(0.6, (room + 2.2) / r)) * (0.86 + 0.28 * fr(seed * 13.7)) - 0.6) * 10)),
      ),
      R = r * (0.6 + 0.1 * wd),
      lamp = Math.round(15 * Math.max(0, Math.min(1, 1 - (road - 5) / 16)));
    const c = cy * n + cx;
    (grid.get(c) || grid.set(c, []).get(c)).push([x, y, (R * 0.74) ** 2]);
    out.push(
      (x / S) * 65535,
      (y / S) * 65535,
      Math.min(255, Math.round(h * 7)) + 256 * k + 4096 * lamp,
      Math.floor(seed * 8191) * 8 + wd,
    );
  }
  const a = Uint16Array.from(out);
  return { lamps: pathLamps(a, near, X0, Y0, S), ...byBins(a) };
}
