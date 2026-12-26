// The lanes behind the road and the roofs above them: canvas over the market lanes, lamps on the walls, goods at the doors,
// and up on top the tanks, sheds, washing and lights of the people who live there.
import * as people from '../../mod/people.js';
import { cleared } from '../clear.js';
import { ALLEYS, LANES, ROOFS } from './lanes-data.js';
import { along, dice, houses } from './road.js';
import { glow, KEY } from './street.js';

const CANVAS = [0xb8201a, 0x1f5fa8, 0xc89020, 0x2a7a4a, 0xd8d4c4, 0xb8481a, 0x2a8a9a, 0x8a8a80];
export const lanes = LANES.map(([c, w, d], n) => {
  const P = [];
  let x = 0,
    y = 0;
  for (let i = 0; i < d.length; i += 2) P.push([(x += d[i]), (y += d[i + 1])]);
  const near = Math.min(...P.map((p) => Math.abs(along(...p)[1])));
  // the narrow ones close by are markets by day and supper streets by night
  return { c, w: w / 10, P, n, near, market: c >= 5 && near < 150 && (n * 7) % 10 < 7 };
});
// f(east, north, angle, metres from the start) every so many metres
export function walk(P, step, f, from = step / 2) {
  let s = 0,
    next = from;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1],
      dx = P[i][0] - ax,
      dy = P[i][1] - ay,
      l = Math.hypot(dx, dy);
    for (; next < s + l; next += step) f(ax + (dx * (next - s)) / l, ay + (dy * (next - s)) / l, Math.atan2(dy, dx), next);
    s += l;
  }
}
const HUES = [[1, 0.66, 0.34], [1, 0.6, 0.28], [0.8, 1, 0.92], [1, 0.72, 0.42], [1, 0.5, 0.2], [0.75, 0.95, 1], [1, 0.62, 0.3], [1, 0.36, 0.5]]; // prettier-ignore
const lamps = []; // [east, north, height, colour, power]: seen as points from far off
export function laneLights() {
  for (const l of lanes) {
    const q = l.market ? 14 : l.c < 5 ? 9 : l.near < 220 ? 7 : 4;
    walk(l.P, l.market ? 7 : 11, (x, y, a, s) => {
      if (Math.abs(along(x, y)[1]) < 7) return;
      const r = dice(l.n * 97 + Math.round(s)),
        c = HUES[Math.floor(r() * HUES.length)];
      glow(x, y, 3, c, q * r.in(0.5, 1.4));
      lamps.push([x, y, 3.4, c, l.market ? 2.6 : 2]);
    });
  }
  ALLEYS.forEach(([x, y, , , market], i) => {
    const r = dice(i * 3 + 90001),
      c = HUES[Math.floor(r() * HUES.length)];
    if (market && i % 2) return;
    glow(x / 10, y / 10, 2.6, c, market ? r.in(8, 15) : r.in(4, 9));
    if (r.is(market ? 0.8 : 1)) lamps.push([x / 10, y / 10, market ? 3.2 : 3.6, c, market ? 2.2 : 2.4]);
  });
  for (const [x, y, h, , , t] of ROOFS) {
    const r = dice(x + t),
      c = r.is(0.6) ? HUES[0] : HUES[2];
    if (r.is(0.6)) glow(x / 10, y / 10, h / 10 + 1, c, r.in(1, 3));
  }
}
export function* fill(k, put) {
  let done = 0;
  for (const l of lanes) {
    if (l.near > 260) continue;
    const r = dice(l.n + 40000),
      e = l.w / 2 + 0.1;
    if (l.market) {
      walk(l.P, 3.2, (x, y, a) => {
        if (Math.abs(along(x, y)[1]) < 13 || r.is(0.28)) return;
        put('canopy', x, y, r.in(0, 0.5), { a, color: r.pick(CANVAS), size: [1, 1, l.w * r.in(0.75, 1.05)], seed: r() });
      });
      walk(l.P, 4, (x, y, a) => {
        if (Math.abs(along(x, y)[1]) < 12) return;
        for (const s of [1, -1]) {
          if (r.is(0.35)) continue;
          const X = x - Math.sin(a) * e * s,
            Y = y + Math.cos(a) * e * s;
          put(r.is(0.62) ? 'stock' : 'heap', X, Y, 0, { a: s > 0 ? a : a + Math.PI, color: r.pick(CANVAS), seed: r() });
        }
        if (r.is(0.12)) put('barrow', x, y, 0, { a: a + r.in(-0.3, 0.3), color: 0x3a62a8 });
      });
    }
    people.walkway(KEY, l.P.map(([x, y]) => [x, y, 0]), { width: l.w * 0.5, perMetre: l.market ? 0.3 : 0.08 }); // prettier-ignore
    walk(l.P, l.market ? 9 : 13, (x, y, a, s) => {
      const q = Math.round(s) % 2 ? 1 : -1;
      put('tube', x - Math.sin(a) * e * q, y + Math.cos(a) * e * q, l.market ? 0.6 : 2, {
        a: q > 0 ? a : a + Math.PI,
        color: r.is(0.6) ? 0xffc88a : 0xd8f0e8,
      });
    });
    if (++done % 4 === 0) yield;
  }
  yield* alleys(put);
  yield;
  yield* roofs(k, put);
  yield;
  for (const [x, y, h, c, power] of lamps) k.lamp(x, y, h, { color: hex(c), size: 0.3, power });
}
// the market lanes: a patchwork of canvas overhead, goods on both sides, porters between the shoppers
function* alleys(put) {
  let L = [];
  const people_ = () => {
    if (L.length > 2) people.walkway(KEY, L, { width: 1.6, perMetre: 0.55 });
    L = [];
  };
  for (const [i, [X, Y, t, w, market]] of ALLEYS.entries()) {
    if (i % 60 === 59) yield;
    if (!market) continue;
    const x = X / 10,
      y = Y / 10,
      a = (t * Math.PI) / 180,
      e = w / 10,
      r = dice(i + 60000);
    if (L.length && Math.hypot(L.at(-1)[0] - x, L.at(-1)[1] - y) > 9) people_();
    L.push([x, y, 0]);
    if (r.is(0.86)) put('canopy', x, y, r.in(0, 0.55), { a, color: r.pick(CANVAS), size: [r.in(0.9, 1.15), 1, 2 * e * r.in(0.9, 1.25)], seed: r() }); // prettier-ignore
    for (const s of [1, -1])
      if (r.is(0.72)) put(r.is(0.5) ? 'stock' : 'heap', x - Math.sin(a) * (e - 0.25) * s, y + Math.cos(a) * (e - 0.25) * s, 0, { a: s > 0 ? a : a + Math.PI, color: r.pick(CANVAS), seed: r(), s: 0.85 }); // prettier-ignore
    if (r.is(0.1)) put('barrow', x, y, 0, { a: a + r.in(-0.3, 0.3), color: 0x3a62a8 });
  }
  people_();
}
const hex = (c) => c.reduce((n, v) => n * 256 + Math.round(255 * Math.min(1, v) ** (1 / 2.2)), 0);
function* roofs(k, put) {
  let n = 0;
  const top = ROOFS.filter(([x, y]) => !cleared(x / 10, y / 10)).map(([x, y, h, l, w, t]) => [
    x / 10,
    y / 10,
    h / 10,
    l / 10,
    w / 10,
    (t * Math.PI) / 180,
  ]);
  for (const b of houses) {
    // the longest front gives the turn, the outline the middle
    const f = b.front[0];
    if (!f || b.h > 40) continue;
    const m = [0, 1].map((i) => b.P.reduce((s, p) => s + p[i], 0) / b.P.length);
    top.push([...m, b.h - 0.85, f.l, 9, f.a]);
  }
  for (const [x, y, h, L, W, a] of top) {
    if (++n % 90 === 0) yield;
    const r = dice(x * 3 + y * 7),
      go = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
    const kind = r();
    if (kind < 0.42 && L > 6) {
      const p = go(r.in(-0.3, 0.3) * L, r.in(-0.2, 0.2) * W);
      put('shed', ...p, h, {
        a: a + (r.is(0.5) ? 0 : Math.PI),
        color: r.pick([0xb8b4a8, 0x8a9a9a, 0xc8b8a0, 0x7a9a8a, 0xb8745a]),
        seed: r(),
        size: [r.in(0.8, 1.3), 1, r.in(0.8, 1.2)],
      });
    } else if (kind < 0.62 && L > 9)
      for (const v of [-0.2, 0.15]) {
        put('bulbs', ...go(0, v * W), h, { a, size: [Math.min(1, L / 9), 1, 1] });
        for (const u of [-0.4, -0.2, 0, 0.2, 0.4]) lamps.push([...go(u * Math.min(L, 9), v * W), h + 2.5, HUES[1], 0.9]);
      }
    if (r.is(0.55)) put('tank', ...go(r.in(-0.42, 0.42) * L, r.in(-0.4, 0.4) * W), h, { color: r.is(0.7) ? 0xc8ccd0 : 0x4a78a8 });
    if (r.is(0.5)) {
      const p = go(r.in(-0.4, 0.4) * L, r.in(-0.4, 0.4) * W),
        c = HUES[r.pick([0, 0, 2, 3, 5, 1])];
      put('tube', ...p, h, { a: r() * 6, color: hex(c) });
      lamps.push([...p, h + 2.5, c, 1.6]);
    }
    if (r.is(0.25)) put('wash', ...go(r.in(-0.3, 0.3) * L, r.in(-0.3, 0.3) * W), h, { a: a + 1.5 * r() });
  }
}
