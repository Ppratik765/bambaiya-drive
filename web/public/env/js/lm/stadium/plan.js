// The measured numbers of the stadium: where it stands, how the bowl is cut, how high everything is. Pure numbers: clear.js reads them in the worker.
// Local plan: p across the pitch (towards the east stand), q along it (towards the north end), metres from the centre spot.
// The rows follow an oval round the running track and are level all the way; a circle cuts them off. The stand is deep beside the pitch and
// shallow behind the goals, so the edge of the cut climbs and falls by itself: that is the great saddle of the rim.
export const O = [9882.475, 1268.7],
  TURN = 0.1963;
const cs = Math.cos(TURN),
  sn = Math.sin(TURN);
export const east = (p, q) => O[0] + p * cs - q * sn,
  north = (p, q) => O[1] + p * sn + q * cs,
  world = (p, q) => [east(p, q), north(p, q)],
  local = (e, n) => [(e - O[0]) * cs + (n - O[1]) * sn, -(e - O[0]) * sn + (n - O[1]) * cs];
// the outer circle
export const C = [-7.35, -3.57],
  R = 128.7;
export const ringAt = (a, r = R) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
// ---- the oval of the front row: two straights and two half circles ----
export const HALF = 42.195, // half a straight of the track
  LANE = 1.22,
  BEND = 36.5, // inner edge of lane 1
  FRONT = BEND + 8 * LANE + 5.2; // radius of the front wall in the bends
// ---- rows: [distance of the front edge of the tread from the front wall, height of the tread, depth of the tread, kind] ----
export const ROW = 0.9,
  WALK = 2.5; // width of a cross gangway
export const rows = [];
export const walks = []; // the gangways: { d, y, i }
{
  let d = 0,
    y = 1.9,
    n = 0;
  const step = (x) => ROW * (0.235 + 0.0052 * x);
  for (const count of [19, 30, 43]) {
    if (n) {
      walks.push({ d, y, i: rows.length });
      rows.push({ d, y, w: WALK, walk: true });
      d += WALK;
      y += 1.05; // the wall that the ways out go through
    }
    for (let i = 0; i < count; i++, n++) {
      rows.push({ d, y, w: ROW, n });
      d += ROW;
      if (i < count - 1) y += step(d);
    }
  }
}
export const DEEP = rows[rows.length - 1].d + ROW;
// height of the slope that joins the rows, for the plain model, the rim and everything that stands on the stands
export function rake(d) {
  if (d <= 0) return rows[0].y;
  let i = 0;
  while (i < rows.length - 1 && rows[i + 1].d <= d) i++;
  const a = rows[i],
    b = rows[i + 1];
  if (!b) return a.y;
  const t = Math.min(1, (d - a.d) / a.w);
  return a.walk || b.walk ? a.y : a.y + (b.y - a.y) * t;
}
// ---- blocks of seats between the aisles, counter-clockwise from the south end of the east side ----
export const PER = 6, // blocks on a straight
  ARC = 22; // blocks in a bend
export const bays = [];
{
  const L = (HALF * 2) / PER,
    A = Math.PI / ARC;
  for (let i = 0; i < PER; i++) bays.push({ side: 1, q: -HALF + (i + 0.5) * L, L });
  for (let i = 0; i < ARC; i++) bays.push({ cy: HALF, a: (i + 0.5) * A, A });
  for (let i = 0; i < PER; i++) bays.push({ side: -1, q: HALF - (i + 0.5) * L, L });
  for (let i = 0; i < ARC; i++) bays.push({ cy: -HALF, a: Math.PI + (i + 0.5) * A, A });
  bays.forEach((b, i) => (b.id = i));
}
// half the width of a block, d metres behind the front wall
export const wide = (b, d) => (b.L ? b.L / 2 : ((FRONT + d) * b.A) / 2);
// point of block b at t (-1 .. 1 from aisle to aisle), d metres behind the front wall
export function spot(b, t, d) {
  if (b.L) return [b.side * (FRONT + d), b.q + (b.side * t * b.L) / 2];
  const a = b.a + (t * b.A) / 2;
  return [Math.cos(a) * (FRONT + d), b.cy + Math.sin(a) * (FRONT + d)];
}
// the way up the stand at t
export function out(b, t) {
  if (b.L) return [b.side, 0];
  const a = b.a + (t * b.A) / 2;
  return [Math.cos(a), Math.sin(a)];
}
// how deep the stand is there before the circle of radius r cuts it off
export function depth(b, t, r = R - 1.1) {
  const f = spot(b, t, 0),
    n = out(b, t),
    x = f[0] - C[0],
    y = f[1] - C[1],
    k = x * n[0] + y * n[1];
  return -k + Math.sqrt(k * k - x * x - y * y + r * r);
}
// the same from outside: distance behind the front wall of any point of the plan
export function behind(p, q) {
  const y = Math.max(-HALF, Math.min(HALF, q));
  return Math.hypot(p, q - y) - FRONT;
}
// height of the rim at angle a of the circle
export const rim = (a) => {
  const [p, q] = ringAt(a, R - 1.1);
  return rake(behind(p, q));
};
// a smoother rim: the steps of the gangways are ironed out of the edge that the eye follows
const RIM = Array.from({ length: 361 }, (_, i) => {
  let s = 0,
    w = 0;
  for (let k = -12; k <= 12; k++) {
    const g = Math.exp((-k * k) / 40);
    s += rim(((i + k) * Math.PI) / 180) * g;
    w += g;
  }
  return s / w;
});
export const rimAt = (a) => {
  const x = ((((a * 180) / Math.PI) % 360) + 360) % 360,
    i = Math.floor(x);
  return RIM[i] + (RIM[i + 1] - RIM[i]) * (x - i);
};
// ---- the roof over the west stand: inner edge as measured, degrees round the circle and radius ----
const INNER = [95.4, 109.5, 101.5, 104.2, 107.8, 99.3, 116.8, 93.1, 121.5, 90.6, 126.3, 88.2, 136.5, 83.3, 144.9, 80.3, 158.6, 77.5, 173.9, 76.8, 187.1, 77.3, 201.1, 80.1, 216.7, 84.5, 232.6, 90.9, 240.1, 94.2, 247.7, 98.6, 252.9, 102.1, 260.1, 107.5, 263.7, 110.3]; // prettier-ignore
export const ROOF = [95.4, 263.7];
export function lip(deg) {
  let i = 0;
  while (i < INNER.length - 4 && INNER[i + 2] < deg) i += 2;
  const t = (deg - INNER[i]) / (INNER[i + 2] - INNER[i]);
  return INNER[i + 1] + (INNER[i + 3] - INNER[i + 1]) * t;
}
// underside of the roof at deg, f = 0 at the back, 1 at the leading edge
export function roofY(deg, f) {
  const deep = R - lip(deg),
    a = (deg * Math.PI) / 180;
  return rimAt(a) + 2.6 + deep * 0.045 + f * deep * 0.115 + Math.sin(f * Math.PI) * deep * 0.012;
}
// ---- the four floodlight masts, degrees round the circle ----
export const MASTS = [47, 124, 236, 313].map((g) => {
  const a = (g * Math.PI) / 180;
  return { a, at: ringAt(a, R + 11), h: 61 };
});
// ---- outside: storeys behind the ribs ----
export const STOREY = 5.6,
  RIBS = 144,
  LEAN = 0.13; // the ribs lean out by this much for every metre of height below the rim
export const face = (a, y) => R - LEAN * Math.max(0, rimAt(a) - y);
