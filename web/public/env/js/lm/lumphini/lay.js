// Reads the plan (plan.js) and answers questions about places in the park: how high the ground lies, what water runs where.
import * as PLAN from './plan.js';
// "x,y x,y ..." -> [[x, y], ...]; tables are the same with more numbers in a row
export const read = (s) =>
  s
    .trim()
    .split(/\s+/)
    .map((q) => q.split(',').map(Number));
export const rows = (L) => L.flatMap(read);
export const MOUND = read(PLAN.MOUND[0]);
export const LOOP = read(PLAN.LOOP[0]);
const { hypot, max, min, cos, sin, PI, abs } = Math;
export const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// called many thousand times while the park is built, hence the plain arithmetic
const boxes = new WeakMap(); // the least and greatest x and y of an outline
const box = (P) => {
  let b = boxes.get(P);
  if (!b) {
    b = [1e9, -1e9, 1e9, -1e9];
    for (const [x, y] of P) b = [min(b[0], x), max(b[1], x), min(b[2], y), max(b[3], y)];
    boxes.set(P, b);
  }
  return b;
};
export const inside = (P, x, y) => {
  const o = box(P);
  if (x < o[0] || x > o[1] || y < o[2] || y > o[3]) return false;
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      p = P[j];
    if (a[1] > y !== p[1] > y && x < ((p[0] - a[0]) * (y - a[1])) / (p[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
export const edge = (P, x, y) => {
  let m = 1e18;
  for (let i = 0, n = P.length; i < n; i++) {
    const a = P[i],
      b = P[i + 1 < n ? i + 1 : 0],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      u = x - a[0],
      v = y - a[1],
      q = (u * dx + v * dy) / (dx * dx + dy * dy || 1),
      t = q < 0 ? 0 : q > 1 ? 1 : q,
      e = u - dx * t,
      f = v - dy * t,
      d = e * e + f * f;
    if (d < m) m = d;
  }
  return Math.sqrt(m);
};
// The forecourt between the south-west gate and the crossroads: paving between two lawns, a long pool, and one planted circle at its head.
// Its axis runs from the crossroads into the park: fore(along, across) counts metres from the middle of the pool
export const PLAZA = [[706, -1555], [690, -1591], [675, -1629], [674, -1641], [686, -1651], [722, -1665.5], [750, -1676], [796, -1692], [797, -1664], [806, -1640], [825, -1603], [811, -1577], [787, -1553]]; // prettier-ignore
export const fore = (u, v) => [714 + 0.923 * u - 0.385 * v, -1625 + 0.385 * u + 0.923 * v];
export const CIRCLE = [...fore(42, 0), 12];
export const panels = (i = 0) => [1, -1].map((s) => [[-6 + i, 9 + i], [25 - i, 9 + i], [25 - i, 21 - i], [-6 + i, 21 - i]].map(([u, v]) => fore(u, v * s))); // prettier-ignore
export const PANELS = panels();
// a row of young trees in round pits along either side
export const PITS = [1, -1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => fore(4 + i * 12, 32 * s)));
export const SHADE_TREES = [1, -1].flatMap((s) => [0, 1, 2, 3].map((i) => fore(-2 + i * 7.6, 15 * s)));
// lamps of the plan and those of the forecourt: x, y, 0 tall or 1 low
export const lights = () => [...rows(PLAN.LAMPS), ...[0, 1, 2, 3, 4, 5].map((i) => [CIRCLE[0] + 17 * cos(i * 1.047), CIRCLE[1] + 17 * sin(i * 1.047), 0]), ...[-8, 8].flatMap((v) => [-14, 0, 14].map((u) => [...fore(u, v), 0])), ...[-30, 30].flatMap((v) => [10, 22, 34, 46].map((u) => [...fore(u, v), 0]))]; // prettier-ignore
export const disc = (r, n = 40, [x, y] = CIRCLE) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]); // prettier-ignore
// the palm mound, a low hill between the two avenues
export const MOUND_TOP = 2.1;
export const mound = (x, y) =>
  x < 1118 || x > 1264 || y < -1502 || y > -1402 || !inside(MOUND, x, y) ? 0 : MOUND_TOP * smooth(0, 21, edge(MOUND, x, y));
// Bridges: middle, half length with its ramps, width, how far the deck rises, direction in degrees, kind.
//   road: a carriageway with stone parapets; hump: the arched white footbridges; beam: a long low deck on piles; wood: planks
export const BRIDGES = [
  { n: 'gate 2', x: 1401.5, y: -1905.6, l: 10.5, w: 10, up: 0.55, a: -3, kind: 'road' },
  { n: 'neck', x: 1187.6, y: -1385.6, l: 11, w: 12.4, up: 1.0, a: 72, kind: 'road' },
  { n: 'island', x: 1124.4, y: -1258.3, l: 13, w: 3.4, up: 1.9, a: 20.5, kind: 'hump' },
  { n: 'long', x: 924.8, y: -1379, l: 21, w: 3.6, up: 0.75, a: 47.7, kind: 'beam' },
  { n: 'north', x: 1145.6, y: -1214.6, l: 11.5, w: 12.4, up: 0.8, a: -50, kind: 'road' },
  { n: 'nursery', x: 1296.2, y: -1235.6, l: 9, w: 6, up: 0.6, a: 67.7, kind: 'road' },
  { n: 'clock', x: 1411, y: -1829, l: 10.5, w: 6.2, up: 0.9, a: -57.6, kind: 'road' },
  { n: 'east', x: 1326.4, y: -1611.4, l: 12.5, w: 6.4, up: 1.0, a: 12.4, kind: 'road' },
  { n: 'avenue', x: 1283, y: -1417.8, l: 11, w: 12.6, up: 1.15, a: 18.2, kind: 'road' },
  { n: 'round', x: 1500.2, y: -1661.2, l: 9.5, w: 6, up: 0.7, a: -23.6, kind: 'road' },
  { n: 'plank', x: 1523.7, y: -1554.2, l: 13.5, w: 2.4, up: 1.0, a: -12.8, kind: 'wood' },
  { n: 'gate 1', x: 1514, y: -1333, l: 11.5, w: 19, up: 0.55, a: 19.2, kind: 'road' },
  { n: 'moat', x: 1081.4, y: -1797.6, l: 15.5, w: 7, up: 0.8, a: 66.5, kind: 'road' },
].map((b) => ({ ...b, c: cos((b.a * PI) / 180), s: sin((b.a * PI) / 180) }));
export const deck = (b, u) => 0.06 + b.up * (0.5 + 0.5 * cos((PI * min(abs(u), b.l)) / b.l));
export const onBridge = (x, y) => {
  for (const b of BRIDGES) {
    const dx = x - b.x,
      dy = y - b.y,
      u = dx * b.c + dy * b.s;
    if (abs(u) < b.l && abs(dy * b.c - dx * b.s) < b.w / 2) return deck(b, u);
  }
  return 0;
};
export const level = (x, y) => onBridge(x, y) || mound(x, y);
// equal steps along a line: f(x, y, direction, metres)
export function along(P, step, f, first = step / 2) {
  let next = first,
    d = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1],
      dx = P[i][0] - ax,
      dy = P[i][1] - ay,
      l = hypot(dx, dy);
    for (; next < d + l; next += step) f(ax + (dx * (next - d)) / l, ay + (dy * (next - d)) / l, Math.atan2(dy, dx), next);
    d += l;
  }
  return d;
}
export const dice = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

// ---- the waterline ----
// The open map draws the lakes with a few straight strokes. Here each outline becomes a string laid along it on the water's side and pulled smooth, so
// that corners turn into bays and points; it never leaves the water, for the city cuts the lakes out along the old outline.
// Each point is [x, y, x and y on the old outline]; water lies to the left as one walks round.
const STEP = 3;
const wave = (u) => sin(u * 0.23) * 0.5 + sin(u * 0.61 + 1.3) * 0.3 + sin(u * 1.37 + 4) * 0.2;
function string(R, tidy) {
  const P = R.filter((p, i) => hypot(p[0] - R[(i + 1) % R.length][0], p[1] - R[(i + 1) % R.length][1]) > 0.05),
    n = P.length,
    left = P.map((p, i) => {
      const q = P[(i + 1) % n],
        l = hypot(q[0] - p[0], q[1] - p[1]);
      return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    }),
    base = [];
  let u = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % n],
      l = hypot(q[0] - p[0], q[1] - p[1]),
      k = Math.max(1, Math.round(l / STEP));
    for (let j = 0; j < k; j++) base.push([p[0] + ((q[0] - p[0]) * j) / k, p[1] + ((q[1] - p[1]) * j) / k, i, u + (l * j) / k]);
    u += l;
  });
  const m = base.length,
    // keeps a point on the water's side of the few strokes around it
    hold = (x, y, i, gap) => {
      let d = 1e9,
        c,
        on;
      for (let k = -2; k <= 2; k++) {
        const s = (i + k + 2 * n) % n,
          a = P[s],
          b = P[(s + 1) % n],
          ex = b[0] - a[0],
          ey = b[1] - a[1],
          f = Math.max(0, min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey))),
          gx = a[0] + ex * f - x,
          gy = a[1] + ey * f - y,
          e = Math.sqrt(gx * gx + gy * gy);
        if (e < d - 1e-6) {
          d = e;
          c = [a[0] + ex * f, a[1] + ey * f];
          const o = f <= 0 ? left[(s + n - 1) % n] : f >= 1 ? left[(s + 1) % n] : left[s];
          on = [left[s][0] + o[0], left[s][1] + o[1]];
        }
      }
      const wet = (x - c[0]) * on[0] + (y - c[1]) * on[1] >= 0;
      if (wet && d >= gap) return [x, y];
      const l = hypot(on[0], on[1]) || 1,
        w = wet && d > 0.02 ? [(x - c[0]) / d, (y - c[1]) / d] : [on[0] / l, on[1] / l];
      return [c[0] + w[0] * gap, c[1] + w[1] * gap];
    };
  const rest = base.map(([x, y, i, v]) => hold(x, y, i, 1.15 + 0.6 * wave(v)));
  let S = rest;
  for (let t = 0; t < 26; t++)
    S = S.map((p, i) => {
      const a = S[(i + m - 1) % m],
        b = S[(i + 1) % m],
        r = rest[i];
      return hold(
        p[0] * 0.24 + (a[0] + b[0]) * 0.36 + r[0] * 0.04,
        p[1] * 0.24 + (a[1] + b[1]) * 0.36 + r[1] * 0.04,
        base[i][2],
        0.2,
      );
    });
  // straight stretches need no points
  const out = [];
  S.forEach((p, i) => {
    const a = out.at(-1),
      b = S[(i + 1) % m];
    if (a && hypot(p[0] - a[0], p[1] - a[1]) < 14) {
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (
        Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l < tidy &&
        base[i][2] === base[(i + 1) % m][2]
      )
        return;
    }
    out.push([p[0], p[1], base[i][0], base[i][1]]);
  });
  return out;
}
const shores = [];
export const shoreline = () => shores;
export function* layShores() {
  for (const w of PLAN.WATER) yield shores.push(string(read(w), 0.07));
}
