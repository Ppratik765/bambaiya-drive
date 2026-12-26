// Outlines (plan metres, east and north) whose generated buildings and trees make way for the models here. Read by the workers: numbers only.
import { world, local, BOX, LOW, HIGH, PLOTS, EMPTY } from './plan.js';
const box = (s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map((p) => world(...p)); // prettier-ignore
export default [
  box(-296, 300, -158, 141), // the station with its side wings and courts
  box(-332, -268, -132, -94), // plant block
  box(300, 660, -80, 62), // under the northern fan
  box(-560, -296, -96, 48), // and the southern one
  box(-366, 148, 311, 364), // depot shed
  box(-350, 12, 374, 412), // open platforms with their long roofs
  box(0, 160, 180, 250), // the square with young trees
  box(-140, 260, 141, 180), // the road in front
  box(-250, -120, 356, 376), // depot offices
  ...PLOTS.map((q) => q.P), // nothing is built on the red earth
  ...EMPTY,
];
// Called for every generated line { x[], y[], h[]|null, c, w } (js/rail/line.js); ox, oy is the origin of its coordinates.
// Returns the pieces to draw, or nothing when the line is no business of this place.
export function lines(L, ox, oy) {
  if (L.c !== 8 && !(L.c === 6 && L.h && L.w < 4.6)) return;
  const n = L.x.length,
    P = Array.from({ length: n }, (_, i) => [L.x[i] + ox, L.y[i] + oy, L.h ? L.h[i] : 0]),
    S = P.map((p) => local(p[0], p[1]));
  if (!S.some((q) => Math.abs(q[0]) < 3200 && Math.abs(q[1]) < 700)) return;
  if (L.h && L.c === 8) {
    // the data lets the viaducts sink to the ground at the hall; in truth they run into it level
    if (!S.some((q) => Math.abs(q[0]) < 700 && Math.abs(q[1]) < 160)) return;
    return [{ ...L, h: L.h.map((h, i) => (Math.abs(S[i][0]) < 700 && Math.abs(S[i][1]) < 160 ? Math.max(h, LOW) : h)) }];
  }
  const ours = L.h
      ? (i) => S[i][0] < 618 && S[i][0] > -700 && Math.abs(S[i][1]) < 160
      : (i) => P[i][0] >= BOX[0] && P[i][0] <= BOX[2] && P[i][1] >= BOX[1] && P[i][1] <= BOX[3],
    lift = L.h && S.some((q) => q[0] > 618) ? HIGH : 0,
    X = [];
  let run = [];
  for (let i = 0; i < n; i++) {
    if (!ours(i)) run.push(i);
    if (ours(i) || i === n - 1) {
      if (run.length > 1) X.push(run);
      run = [];
    }
  }
  if (!lift && X.length === 1 && X[0].length === n) return;
  const pick = (a, r, f = (v) => v) => Float32Array.from(r, (i) => f(a[i]));
  return X.map((r) => ({
    ...L,
    x: pick(L.x, r),
    y: pick(L.y, r),
    h: L.h && pick(L.h, r, (v) => (lift ? Math.max(v, lift) : v)),
  }));
}
