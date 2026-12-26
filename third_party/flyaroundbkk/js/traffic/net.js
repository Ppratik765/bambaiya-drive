// The street network as a graph: ways (one direction of one street), lanes, junctions with signals, and the small streets
// decoded from the road ribbons, which the worker does not list.
import { S, GX, GY } from '../engine.js';
import { KEEP } from '../place.js';
import { hero, measured, junctionAt, axisOf, heldFrom, zebras, stopLines } from './hero.js';
const TAU = Math.PI * 2,
  wrap = (a) => a - TAU * Math.round(a / TAU);
export const nodes = new Map();
export const edges = new Map(); // cell key -> edges
const key = (x, y) => Math.floor(x / 2) + ',' + Math.floor(y / 2);
function nodeAt(x, y) {
  const a = Math.floor(x / 2),
    b = Math.floor(y / 2);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const q = nodes.get(a + i + ',' + (b + j));
      if (q) for (const n of q) if (Math.abs(n.x - x) < 0.6 && Math.abs(n.y - y) < 0.6) return n;
    }
  const n = { x, y, out: [], in: [], k: key(x, y) },
    q = nodes.get(n.k);
  q ? q.push(n) : nodes.set(n.k, [n]);
  return n;
}
// lane layout, the same rule the road shader paints
export const laneCount = (w, c) => Math.max(1, Math.floor((w - 0.8) / (c < 1.5 ? 3.6 : c < 4.5 ? 3.25 : 2.7)));
export class Way {
  constructor(e, dir) {
    this.e = e;
    this.dir = dir;
    this.len = e.len;
    this.c = e.c;
    this.lanes = [];
    this.sig = null;
    this.stop = 1.5; // how far short of the end to stop at a red light
    this.ahead = 0; // how far past that line motorbikes creep
    this.zebra = []; // crossings on this way: { s: where, half: half its depth, when, cycle, secs: when people are on it }
    const n = e.X.length,
      h = (i, j) => Math.atan2(e.Y[j] - e.Y[i], e.X[j] - e.X[i]);
    this.a0 = dir > 0 ? h(0, 1) : h(n - 1, n - 2);
    this.a1 = dir > 0 ? h(n - 2, n - 1) : h(1, 0);
    this.from = dir > 0 ? e.a : e.b;
    this.to = dir > 0 ? e.b : e.a;
    this.from.out.push(this);
    this.to.in.push(this);
    this.next = null;
    this.t = 0;
  }
  // ways that can follow this one, with the turn each asks for
  options() {
    if (this.next) return this.next;
    let o = this.to.out.filter((w) => w.e !== this.e).map((w) => ({ w, turn: wrap(w.a0 - this.a1) }));
    const ok = o.filter((q) => Math.abs(q.turn) < 2.5);
    if (ok.length) o = ok;
    for (const q of o)
      q.p =
        Math.exp(-Math.abs(q.turn) * 1.1) *
        (q.w.c > 4.5 ? (this.c > 4.5 ? 0.8 : 0.05) : 1) *
        (Math.abs(q.w.c - this.c) < 1 ? 1.6 : 1) *
        (q.w.e.f & 1 && Math.abs(q.turn) > 0.6 ? 0.3 : 1);
    return (this.next = o);
  }
}
class Lane {
  constructor(way, o, moto) {
    this.way = way;
    this.o = o; // metres to the left of the centre line, along the street's own direction
    this.moto = moto;
    this.q = []; // vehicles, the leader first
  }
}
function edge(x, y, h, w, c, f, cell) {
  // streets meet where the map says they do, whatever their measured shape
  let A = [x[0], y[0]],
    B = [x[x.length - 1], y[y.length - 1]];
  const real = c > 0.5 && c < 4.5 && !(f & 4) ? measured(x, y, f) : null;
  if (real) {
    ({ x, y, h, w } = real);
    f |= 2;
    if (real.turned) [A, B] = [B, A];
  }
  const n = x.length,
    D = new Float32Array(n);
  for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
  const len = D[n - 1];
  if (len < 0.8) return null;
  const e = { X: x, Y: y, h, D, len, w, c, f, cell, ways: [] };
  e.a = nodeAt(...A);
  e.b = nodeAt(...B);
  const one = (f & 2) > 0,
    k = real?.lanes || laneCount(w, c),
    lw = (w - 0.8) / k,
    W = {};
  for (const d of one ? [1] : [1, -1]) e.ways.push((W[d] = new Way(e, d)));
  for (let l = 0; l < k; l++) {
    const o = -w / 2 + 0.4 + (l + 0.5) * lw,
      d = one ? 1 : l < k * 0.5 ? -KEEP : KEEP;
    if (k === 1 && !one) {
      // a soi: both directions squeeze past each other
      W[1].lanes.push(new Lane(W[1], KEEP * w * 0.2, false));
      W[-1].lanes.push(new Lane(W[-1], -KEEP * w * 0.2, false));
    } else W[d].lanes.push(new Lane(W[d], o, false));
  }
  // motorbikes thread the gaps: between the lanes and along the kerb
  for (const v of e.ways) {
    v.lanes.sort((a, b) => (b.o - a.o) * v.dir * KEEP); // kerb side first
    const L = v.lanes;
    v.cars = L.length;
    if (c > 0.5) {
      const kerb = L[0].o + v.dir * KEEP * (lw * 0.5 - 0.15);
      L.push(new Lane(v, kerb, true));
      for (let i = 1; i < v.cars; i++) L.push(new Lane(v, (L[i].o + L[i - 1].o) / 2, true));
    }
  }
  return e;
}
// small streets come only as ribbons: pairs of kerb points, x z about the cell centre
export function minor(D) {
  const g = D.g,
    out = [];
  if (!g) return out;
  const { p, a } = g;
  let cur = null,
    last = 1e9;
  const close = () => {
    if (cur && cur.x.length > 1) {
      // the ribbon runs a little past both ends to close junctions: take that back
      const n = cur.x.length,
        e = Math.min(cur.w * 0.35, 3),
        fix = (i, j) => {
          const dx = cur.x[j] - cur.x[i],
            dy = cur.y[j] - cur.y[i],
            l = Math.hypot(dx, dy) || 1;
          cur.x[i] += (dx / l) * e;
          cur.y[i] += (dy / l) * e;
        };
      fix(0, 1);
      fix(n - 1, n - 2);
      out.push(cur);
    }
    cur = null;
  };
  for (let v = 0; v < a.length / 4; v += 2) {
    const cf = a[v * 4 + 3],
      c = cf % 16,
      s = a[v * 4 + 1];
    if (c < 4.5 || c > 6.5) {
      close();
      last = 1e9;
      continue;
    }
    if (!cur || s <= last || cf !== cur.cf || a[v * 4 + 2] !== cur.w) {
      close();
      cur = { x: [], y: [], w: a[v * 4 + 2], c, f: Math.floor(cf / 16), cf };
    }
    cur.x.push((p[v * 3] + p[v * 3 + 3]) / 2);
    cur.y.push(-(p[v * 3 + 2] + p[v * 3 + 5]) / 2);
    last = s;
  }
  close();
  return out;
}
export const centre = (cell) => [GX + (cell.cx + 0.5) * S, GY + (cell.cy + 0.5) * S];
export function addCell(cell, small) {
  const [ox, oy] = centre(cell),
    list = [];
  for (const L of cell.cars) {
    if (L.c > 4.5) continue;
    const e = edge(
      Float32Array.from(L.x, (v) => v + ox),
      Float32Array.from(L.y, (v) => v + oy),
      L.h,
      L.w,
      L.c,
      L.f,
      cell,
    );
    if (e) list.push(e);
  }
  for (const L of small) {
    if (L.c > 5.5) continue;
    const e = edge(
      Float32Array.from(L.x, (v) => v + ox),
      Float32Array.from(L.y, (v) => v + oy),
      null,
      L.w,
      L.c,
      L.f,
      cell,
    );
    if (e) list.push(e);
  }
  edges.set(cell.key, list);
  dirty();
}
export function dropCell(k) {
  const list = edges.get(k);
  if (!list) return;
  edges.delete(k);
  for (const e of list)
    for (const w of e.ways) {
      w.from.out.splice(w.from.out.indexOf(w), 1);
      w.to.in.splice(w.to.in.indexOf(w), 1);
      w.dead = true;
      for (const n of [w.from, w.to])
        if (!n.out.length && !n.in.length) {
          const q = nodes.get(n.k);
          if (q) q.length > 1 ? q.splice(q.indexOf(n), 1) : nodes.delete(n.k);
        }
    }
  dirty();
}
let stale = true;
const dirty = () => (stale = true);
export let junctions = [];
// Junctions: nodes of the main network tied together by short links. Those with traffic from two axes get signals.
export function link() {
  if (!stale) return false;
  stale = false;
  const all = [];
  for (const l of edges.values()) for (const e of l) all.push(e);
  const up = new Map(),
    find = (n) => {
      let r = n;
      while (up.get(r) && up.get(r) !== r) r = up.get(r);
      return r;
    };
  for (const e of all) {
    for (const w of e.ways) {
      w.next = null;
      w.sig = null;
      w.inner = false;
      w.zebra = [];
    }
    if (e.c > 4.5 || (e.h && Math.max(e.h[0], e.h[e.h.length - 1]) > 2.5)) continue;
    for (const n of [e.a, e.b]) if (!up.has(n)) up.set(n, n);
    if (e.len < 30) up.set(find(e.a), find(e.b));
  }
  const groups = new Map();
  for (const n of up.keys()) {
    const r = find(n);
    groups.has(r) ? groups.get(r).push(n) : groups.set(r, [n]);
  }
  junctions = [];
  for (const [, g] of groups) {
    const inside = new Set(g),
      app = [];
    for (const n of g)
      for (const w of n.in)
        if (w.c < 4.5 && w.len > 24 && !(inside.has(w.from) && w.len < 30) && !(w.e.h && w.e.h[0] > 2.5)) app.push(w);
    if (app.length < 2) continue;
    const main = app.reduce((a, b) => (b.c < a.c || (b.c === a.c && b.e.w > a.e.w) ? b : a)),
      side = app.filter((w) => Math.abs(Math.cos(w.a1 - main.a1)) < 0.72);
    if (!side.length || main.c > 3.5) continue;
    // slip roads and merges without a real crossing carry no lights
    const x = g.reduce((a, n) => a + n.x, 0) / g.length,
      y = g.reduce((a, n) => a + n.y, 0) / g.length,
      r = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5) % 1;
    const J = {
      x,
      y,
      cycle: 64 + r * 34,
      off: r * 977,
      share: side.some((w) => w.c <= main.c) ? 0.5 : 0.62,
      app: [],
      hero: junctionAt(x, y),
    };
    for (const n of g) for (const w of n.in) if (w.len < 30 && inside.has(w.from)) w.inner = true;
    for (const w of app) {
      const k = side.includes(w) ? 1 : 0;
      w.sig = J;
      w.grp = k;
      const cross = Math.max(
        4,
        ...w.to.out
          .concat(w.to.in)
          .filter((q) => Math.abs(Math.sin(q.a0 - w.a1)) > 0.6)
          .map((q) => q.e.w),
      );
      w.stop = Math.min(w.len * 0.45, cross * 0.5 + 6.5);
      w.ahead = 1.5;
      J.app.push(w);
      if (J.hero >= 0) continue;
      // people cross here two seconds after this approach has gone red
      const back = Math.max(1.5, w.stop - 3.9),
        z = {
          s: w.len - back,
          half: 1.6,
          when: (k ? J.cycle : J.cycle * J.share) - 1 - J.off,
          cycle: J.cycle,
          secs: 3 + (w.e.w + 5) / 1.15,
        };
      w.zebra.push(z);
      w.e.ways.find((q) => q !== w)?.zebra.push({ ...z, s: back });
    }
    junctions.push(J);
  }
  if (hero) painted(all);
  for (const J of junctions) for (const w of J.app) for (const q of w.e.ways) q.zebra.sort((a, b) => a.s - b.s);
  return true;
}
// where a point lies on a street: metres along it and to its left, or null when it is off either end
function on(e, x, y) {
  let best = 1e9,
    r = null;
  for (let i = 1; i < e.X.length; i++) {
    const dx = e.X[i] - e.X[i - 1],
      dy = e.Y[i] - e.Y[i - 1],
      l = Math.hypot(dx, dy) || 1,
      t = ((x - e.X[i - 1]) * dx + (y - e.Y[i - 1]) * dy) / l,
      o = ((y - e.Y[i - 1]) * dx - (x - e.X[i - 1]) * dy) / l;
    if (t > (i > 1 ? 0 : -1) && t < l + (i < e.X.length - 1 ? 0 : 1) && Math.abs(o) < best) {
      best = Math.abs(o);
      r = { s: e.D[i - 1] + t, o, a: Math.atan2(dy, dx) };
    }
  }
  return r;
}
// the stop lines and crossings really painted in the hero district take the place of the reckoned ones
function painted(all) {
  const Z = zebras(),
    L = stopLines();
  for (const e of all) {
    if (e.c > 4.5 || (e.h && e.h[0] > 2.5)) continue;
    const m = e.X.length >> 1,
      near = (q) => Math.hypot(q.x - e.X[m], q.y - e.Y[m]) < e.len + 12;
    for (const z of Z) {
      if (!near(z)) continue;
      const q = on(e, z.x, z.y);
      if (!q || Math.abs(q.o) > z.w / 2 + 2 || Math.abs(Math.cos(q.a - z.a)) < 0.85) continue;
      for (const w of e.ways) w.zebra.push({ ...z, of: z, s: w.dir > 0 ? q.s : e.len - q.s });
    }
    for (const l of L) {
      if (!near(l)) continue;
      const q = on(e, l.x, l.y);
      if (!q || Math.abs(q.o) > 6) continue;
      for (const w of e.ways) {
        const s = w.dir > 0 ? q.s : e.len - q.s;
        if (Math.cos(q.a + (w.dir > 0 ? 0 : Math.PI) - l.a) > 0.85 && w.len - s < 70) w.stop = w.len - s;
      }
    }
    for (const w of e.ways) {
      w.zebra.sort((a, b) => a.s - b.s);
      const z = w.zebra.find((q) => q.s > w.len - w.stop);
      if (z) w.ahead = Math.max(0, Math.min(3.4, z.s - z.half - 0.7 - (w.len - w.stop)));
    }
  }
}
// are people on this crossing
export const busyZebra = (z, t) => (((t - z.when) % z.cycle) + z.cycle) % z.cycle < (z.of || z).secs;
// 0 red, 1 amber, 2 green
export function light(w, t) {
  const J = w.sig;
  if (!J) return 2;
  if (J.hero >= 0) return hero.signalPhase(J.hero * 2 + axisOf(w.a1), t).state;
  const u = (t + J.off) % J.cycle,
    s = J.cycle * J.share,
    v = w.grp ? u - s : u,
    T = w.grp ? J.cycle - s : s;
  return v < 0 || v > T ? 0 : v < T - 6 ? 2 : v < T - 3 ? 1 : 0;
}
// how long the light has been red, in seconds, or 0 when it is not
export function redFor(w, t) {
  const J = w.sig;
  if (!J || light(w, t)) return 0;
  if (J.hero >= 0) {
    const q = heldFrom(J.hero * 2 + axisOf(w.a1));
    return (((t - q.at) % q.cycle) + q.cycle) % q.cycle;
  }
  const u = (t + J.off) % J.cycle,
    s = J.cycle * J.share,
    end = w.grp ? J.cycle - 3 : s - 3;
  return (u - end + J.cycle) % J.cycle;
}
const P = [0, 0, 0, 0];
// point on a way p metres from its start, o metres to the left of the street's own direction: x, north, height, heading of travel
export function at(w, p, o, out = P) {
  const e = w.e,
    D = e.D,
    s = w.dir > 0 ? p : e.len - p;
  let a = 0,
    b = D.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    D[m] <= s ? (a = m) : (b = m);
  }
  const l = D[b] - D[a] || 1,
    t = (s - D[a]) / l,
    tx = (e.X[b] - e.X[a]) / l,
    ty = (e.Y[b] - e.Y[a]) / l,
    c = t < 0 ? 0 : t > 1 ? 1 : t;
  out[0] = e.X[a] + tx * t * l - ty * o;
  out[1] = e.Y[a] + ty * t * l + tx * o;
  out[2] = e.h ? e.h[a] + (e.h[b] - e.h[a]) * c : 0;
  out[3] = w.dir > 0 ? Math.atan2(ty, tx) : Math.atan2(-ty, -tx);
  return out;
}
export { wrap };
