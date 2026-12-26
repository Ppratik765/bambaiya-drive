// The people of the park: runners and cyclists on the ring, aerobics in the evening, tai chi in the morning, picnics in the shade, readers
// on the benches, couples in the swan boats. They are drawn with the people of the streets (js/mod/people.js); who is where is decided here.
import * as E from '../../engine.js';
import { walkway, lead, outfitOf, strideOf } from '../../mod/people.js';
import { S, PI, cos, sin, hypot, max, min } from './make.js';
import { Copies } from './skin.js';
import { model, mat, wet } from './furniture.js';
import { riders } from './lake.js';
import { read, rows, level, dice, fore, inside, edge } from './lay.js';
import * as PLAN from './plan.js';
// the poses, as lead() numbers them
const WALK = 0,
  RUN = 1,
  BIKE = 2,
  GROUND = 3,
  DANCE = 4,
  TAICHI = 5,
  PEDAL = 6,
  SEAT = 7;
const DRESS = ['walk', 'sport', 'sport', 'mat', 'sport', 'silk', 'mat', 'bench']; // what people wear for each
// a city bicycle, wheels on the ground, the saddle over x = -.16
const bicycle = (b) => {
  const wheel = (x) => {
    b.ink(0x1c1d1e, S.smooth);
    const n = 14,
      P = Array.from({ length: n + 1 }, (_, i) => [x + cos((i / n) * 2 * PI) * 0.33, 0.34 + sin((i / n) * 2 * PI) * 0.33, 0]);
    b.tube(P, 0.018, 4);
    b.ink(0x9da2a4, S.steel);
    for (let i = 0; i < 4; i++) b.beam([x + cos(i * 0.785) * 0.32, 0.34 + sin(i * 0.785) * 0.32, 0], [x - cos(i * 0.785) * 0.32, 0.34 - sin(i * 0.785) * 0.32, 0], 0.005); // prettier-ignore
  };
  wheel(-0.52);
  wheel(0.54);
  b.ink(0xffffff, S.steel);
  for (const [p, q] of [[[-0.52, 0.34], [-0.02, 0.3]], [[-0.02, 0.3], [-0.2, 0.82]], [[-0.52, 0.34], [-0.17, 0.74]], [[-0.17, 0.74], [0.38, 0.78]], [[-0.02, 0.3], [0.4, 0.68]], [[0.54, 0.34], [0.36, 0.95]]]) b.rod([...p, 0], [...q, 0], 0.017, 0.017, 5); // prettier-ignore
  b.ink(0x18191a, S.smooth).box(-0.22, 0.83, 0, 0.26, 0.05, 0.13, 0.8).rod([0.38, 0.98, -0.26], [0.38, 0.98, 0.26], 0.014, 0.014, 5).box(-0.02, 0.2, 0, 0.17, 0.02, 0.3); // prettier-ignore
};
let bikes;
const boaters = [];
// the ring as a table: one row every two metres, [x, y, height, direction]
let ring = [];
const STEP = 2;
const table = (Q) => {
  const T = [];
  let next = 0,
    d = 0;
  for (let i = 1; i < Q.length; i++) {
    const [ax, ay] = Q[i - 1],
      dx = Q[i][0] - ax,
      dy = Q[i][1] - ay,
      l = hypot(dx, dy) || 1e-6;
    for (; next < d + l; next += STEP) {
      const x = ax + (dx * (next - d)) / l,
        y = ay + (dy * (next - d)) / l;
      T.push([x, y, max(level(x, y), 0.01), Math.atan2(dy, dx)]);
    }
    d += l;
  }
  return T;
};
const movers = [],
  still = { all: [], dance: [], taichi: [] };
// a few lists instead of one: each new way copies the list it joins
let asked = 0;
const key = () => 'lumphini ' + (asked++ >> 3);
export function* people(Q, seats, trees, small) {
  const r = dice(21),
    k = small ? 0.4 : 1;
  ring = table(Q);
  const room = rows(PLAN.ROOM);
  const L = ring.length * STEP;
  // how far from the lane someone keeps: runners on foot use the wider side of the road
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = room[Math.min(room.length - 1, Math.round((i * STEP) / 10))];
    ring[i].push(b > 2.4 ? -min(5.2, b - 0.5) : a > 2.4 ? min(5.2, a - 0.5) : -1.9);
  }
  // everybody goes round the same way
  for (let i = 0; i < 430 * k; i++) {
    const kind = i % 7 === 0 ? BIKE : i % 7 < 5 ? RUN : WALK;
    movers.push({
      kind,
      at: r() * L,
      v: kind === BIKE ? 4.2 + r() * 2.6 : kind === RUN ? 2.4 + r() * 1.3 : 1.1 + r() * 0.5,
      off: kind === BIKE ? (r() - 0.5) * 1.5 : r(),
      seed: r(),
      rank: r(),
    });
    const m = movers[movers.length - 1];
    m.who = outfitOf(m.seed, DRESS[kind]);
    m.step = strideOf(m.v, m.seed, m.who);
  }
  yield;
  const put = (L, x, y, h, yaw, pose, kid) => {
    const seed = r();
    L.push({ x, h, z: -y, yaw, pose, seed, who: outfitOf(seed, kid ? 'child' : DRESS[pose]) });
  };
  seats.forEach(([x, y, a], i) => {
    if (r() < 0.3 * k) put(still.all, x, y, level(x, y), (a * PI) / 180, SEAT);
    if (r() < 0.12 * k)
      put(still.all, x + sin((a * PI) / 180) * 0.55, y - cos((a * PI) / 180) * 0.55, level(x, y), (a * PI) / 180, SEAT);
  });
  // strollers on all the paths, walked by the city's own crowd
  for (const s of PLAN.WALKS) {
    const P = read(s),
      R = [];
    // short pieces where the way climbs, so that nobody walks inside a bridge
    P.forEach((p, i) => {
      const q = P[i + 1],
        n = q ? Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / 5) : 1,
        at = (t) => (q ? [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] : p),
        hilly = Array.from({ length: n + 1 }, (_, j) => level(...at(j / n))).some((h) => h > 0.1);
      for (let j = 0; j < (hilly ? n : 1); j++) {
        const [x, y] = at(j / n);
        R.push([x, y, max(level(x, y), 0.01)]);
      }
    });
    walkway(key(), R, { width: 2, perMetre: small ? 0.012 : 0.028 });
  }
  // across the forecourt: from the crossing to the gate on either side of the circle, and along its edges
  for (const P of [[[-34, 3], [4, 4], [24, 5], [36, 16], [60, 18], [88, 8]], [[-34, -4], [2, -4], [24, -5], [36, -16], [60, -18], [88, -8]], [[-20, 26], [30, 27], [66, 25]], [[-14, -27], [34, -27], [78, -24]]]) // prettier-ignore
    walkway(key(), P.map(([u, v]) => [...fore(u, v), 0.02]), { width: 2.4, perMetre: small ? 0.03 : 0.07 }); // prettier-ignore
  // and some who rest on the kerbs
  for (let i = 0; i < 22 * k; i++) {
    const s = r() < 0.5 ? 1 : -1,
      out = r() < 0.6, // towards the middle or to the outside
      [x, y] = fore(-4 + r() * 27, s * (out ? 8.85 : 21.15));
    put(still.all, x, y, 0, 0.395 + (s * (out ? -1 : 1) * PI) / 2, SEAT);
  }
  yield;
  // which trees stand near a place: lists for squares of 12 metres
  const near_ = new Map();
  for (const t of trees)
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        const q = (Math.floor(t[0] / 12) + i) * 1e4 + Math.floor(t[1] / 12) + j;
        near_.has(q) ? near_.get(q).push(t) : near_.set(q, [t]);
      }
  // picnics: a mat in the grass near the trees, three to five people round it
  const mats = [],
    lawns = PLAN.LAWNS.map(read);
  for (let i = 0; i < 4000 && mats.length < 84 * k * 8; i++) {
    const P = lawns[Math.floor(r() * lawns.length)],
      q = P[Math.floor(r() * P.length)],
      x = q[0] + (r() - 0.5) * 60,
      y = q[1] + (r() - 0.5) * 60;
    if (!inside(P, x, y) || edge(P, x, y) < 2.5 || wet(x, y)) continue;
    let d = 99;
    for (const t of near_.get(Math.floor(x / 12) * 1e4 + Math.floor(y / 12)) || []) d = min(d, hypot(t[0] - x, t[1] - y));
    if (d < 1.8 || d > 9) continue;
    let ok = true;
    for (let j = 0; j < mats.length; j += 8) if (hypot(mats[j] - x, mats[j + 1] - y) < 7) ok = false;
    if (!ok) continue;
    const a = r() * 6.28;
    mats.push(x, y, level(x, y), a, 1, ...[[0.35, 0.05, 0.04], [0.05, 0.13, 0.33], [0.42, 0.36, 0.22], [0.08, 0.24, 0.13], [0.5, 0.3, 0.06]][i % 5]); // prettier-ignore
    const n = 2 + Math.floor(r() * 3.4);
    for (let j = 0; j < n; j++) {
      const w = a + (j / n) * 6.28 + r() * 0.5;
      put(
        still.all,
        x + cos(w) * 0.85,
        y + sin(w) * 0.7,
        level(x, y) + 0.02,
        w + PI + (r() - 0.5) * 0.8,
        GROUND,
        j > 1 && r() < 0.5,
      );
    }
  }
  yield new Copies(model(mat), mats, { reach: 120, shade: false, name: 'mats' });
  // aerobics on the great lawn, tai chi on the lawn before the bandstand
  for (let i = 0; i < 84 * k; i++) {
    const u = (i % 12) - 5.5,
      v = Math.floor(i / 12);
    put(still.dance, 1253 + u * 1.75 + (v % 2) * 0.8 + (r() - 0.5) * 0.5, -1693 + v * 1.9 + (r() - 0.5) * 0.5, 0, -PI / 2, DANCE);
  }
  put(still.dance, 1253.5, -1698.5, 0, PI / 2, DANCE);
  for (let i = 0; i < 30 * k; i++) put(still.taichi, 1345 + (i % 6) * 2.5 + (r() - 0.5) * 0.4, -1537 + Math.floor(i / 6) * 2.5, 0, 0.4, TAICHI); // prettier-ignore
  // children in the sand of the two playgrounds, someone who watches them
  for (const [x, y] of [
    [1238, -1322],
    [1270, -1801],
  ])
    for (let i = 0; i < 9 * k; i++) {
      const a = r() * 6.28,
        d = 4.5 + r() * 5;
      put(still.all, x + cos(a) * d, y + sin(a) * d, 0.02, r() * 6.28, GROUND, i > 1);
    }
  const n = movers.filter((m) => m.kind === BIKE).length;
  bikes = new Copies(model(bicycle), Array.from({ length: n }, (_, i) => [0, 0, -50, 0, 1, ...[[0.5, 0.04, 0.03], [0.03, 0.03, 0.035], [0.55, 0.55, 0.53], [0.03, 0.14, 0.4]][i % 4]]).flat(), { reach: 170, live: true, name: 'bicycles' }); // prettier-ignore
}
const ramp = (h, a, b, c, d) => max(0, min(1, (h - a) / (b - a))) * max(0, min(1, (d - h) / (d - c)));
let clock = 0;
export function lifeUpdate(dt, eye, here) {
  if (!bikes) return;
  clock += dt;
  const h = E.hour,
    wetness = E.G.uRain?.value ?? 0,
    on = here && eye.y < 330;
  if (!on) return;
  // the park opens before dawn; the ring is fullest early and after work
  const crowd =
    max(ramp(h, 4.4, 5.6, 7.8, 9.4), ramp(h, 15.6, 17, 19.6, 21.6), ramp(h, 7, 9, 16, 18) * 0.16) * (1 - 0.8 * wetness);
  const reach = E.Q.near < 2000 ? 180 : 270,
    give = (x, h, z, yaw, pose, step, pace, seed, who) => {
      if (hypot(x - eye.x, h - eye.y, z - eye.z) < reach) lead(x, h, z, yaw, pose < 2 ? 1 : 0, step, pace, 0, seed, who, pose);
    };
  const T = ring.length,
    R = bikes.rows;
  let k = 0;
  for (const m of movers) {
    const s = ((m.at + clock * m.v) / STEP) % T,
      i = Math.floor(s),
      f = s - i,
      p = ring[i],
      q = ring[(i + 1) % T],
      here_ = m.rank < crowd,
      wide = p[4] + (q[4] - p[4]) * f,
      off = m.kind === BIKE ? m.off : Math.sign(wide) * 1.6 + (wide - Math.sign(wide) * 1.6) * m.off,
      cx = -sin(p[3]) * off,
      cy = cos(p[3]) * off,
      x = p[0] + (q[0] - p[0]) * f + cx,
      y = p[1] + (q[1] - p[1]) * f + cy,
      hh = p[2] + (q[2] - p[2]) * f;
    let turn = q[3] - p[3];
    turn -= Math.round(turn / (2 * PI)) * 2 * PI;
    const yaw = p[3] + turn * f;
    if (m.kind === BIKE) {
      const o = k++ * 8;
      R[o] = x;
      R[o + 1] = y;
      R[o + 2] = here_ ? hh : -60;
      R[o + 3] = yaw;
    }
    if (here_) give(x, hh, -y, yaw, m.kind, ((clock * m.v) / (m.kind === BIKE ? 4.2 : m.step) + m.seed) % 64, m.v, m.seed, m.who);
  }
  const day = h > 6 && h < 20.5 && wetness < 0.15,
    all = (L) => {
      for (const p of L) give(p.x, p.h, p.z, p.yaw, p.pose, 0, 0, p.seed, p.who);
    };
  // fewer at noon than in the late afternoon
  if (day) all(h > 10.5 && h < 15 ? still.all.filter((p) => p.seed >= 0.35) : still.all);
  if (wetness < 0.15 && ((h > 5.4 && h < 8) || (h > 16.8 && h < 19.2))) all(still.dance);
  if (wetness < 0.15 && h > 5.6 && h < 9) all(still.taichi);
  if (day)
    riders.forEach(([x, y, w], i) => {
      for (const s of [1, -1]) {
        if (s < 0 && i % 4 === 3) continue;
        const seed = (i * 0.137 + (s > 0 ? 0.05 : 0.6)) % 1;
        give(x - cos(w) * 0.42 + sin(w) * s * 0.3, -1.58, -(y - sin(w) * 0.42 - cos(w) * s * 0.3), w, PEDAL, 0, 0, seed, (boaters[i * 2 + (s > 0 ? 1 : 0)] ??= outfitOf(seed, 'mat'))); // prettier-ignore
      }
    });
}
export { rows };
