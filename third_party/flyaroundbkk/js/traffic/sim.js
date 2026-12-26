// Who drives where: lanes, following distances, red lights, motorbikes filtering to the front.
import { edges, light, redFor, at, wrap, link, addCell, dropCell, busyZebra } from './net.js';
import { TYPES } from './models.js';
import { CITY } from '../city.js';
import { KEEP } from '../place.js';
export const cars = new Set();
export let clock = 0;
const rnd = Math.random,
  pick = (a) => a[(rnd() * a.length) | 0];
// share of the road's capacity in use through the day
const HOURS = [
  0.36, 0.26, 0.18, 0.13, 0.12, 0.24, 0.6, 0.95, 1, 0.92, 0.8, 0.78, 0.8, 0.78, 0.8, 0.88, 0.96, 1, 1, 0.96, 0.86, 0.72, 0.6,
  0.48,
];
export const busy = (h) => {
  const i = Math.floor(h) % 24,
    t = h - Math.floor(h);
  return HOURS[i] * (1 - t) + HOURS[(i + 1) % 24] * t;
};
// private cars: every third one white, then black, greys and silver, few colours
const PAINT = [
    [0.74, 0.74, 0.73],
    [0.74, 0.74, 0.73],
    [0.71, 0.71, 0.7],
    [0.74, 0.74, 0.73],
    [0.68, 0.68, 0.66],
    [0.46, 0.47, 0.48],
    [0.4, 0.41, 0.42],
    [0.2, 0.21, 0.22],
    [0.02, 0.02, 0.022],
    [0.02, 0.02, 0.022],
    [0.03, 0.03, 0.035],
    [0.09, 0.095, 0.1],
    [0.33, 0.012, 0.015],
    [0.02, 0.05, 0.17],
    [0.2, 0.15, 0.1],
    [0.3, 0.27, 0.2],
  ],
  // taxis: [paint, tone]; tone 1 is yellow above, 5 has another colour on the bonnet and boot
  TAXI = CITY.taxis || [[[0.6, 0.38, 0.01], 0]],
  // buses: old ones in cream and red with their windows open, cooled ones in blue, orange or white, new electric ones, a tour coach.
  // [paint, tone, variant]
  BUS = [
    [[0.7, 0.62, 0.45], 5, 1],
    [[0.7, 0.62, 0.45], 5, 1],
    [[0.7, 0.62, 0.45], 5, 1],
    [[0.02, 0.14, 0.52], 4, 2],
    [[0.02, 0.14, 0.52], 4, 2],
    [[0.72, 0.27, 0.02], 2, 2],
    [[0.7, 0.68, 0.66], 6, 2],
    [[0.015, 0.12, 0.42], 0, 3],
    [[0.015, 0.12, 0.42], 0, 3],
    [[0.7, 0.68, 0.66], 0, 4],
    [[0.05, 0.03, 0.2], 2, 4],
  ].filter((b) => CITY.tuktuks || b[2] !== 1),
  // motorbikes for every one that threads through the queues of Bangkok
  BIKES = CITY.motorbikes ?? 0.12,
  TUK = [
    [[0.02, 0.09, 0.42], 1],
    [[0.02, 0.09, 0.42], 1],
    [[0.02, 0.2, 0.09], 1],
    [[0.45, 0.02, 0.02], 4],
    [[0.55, 0.3, 0.01], 4],
  ];
const bike = () => {
  const r = rnd();
  return r < 0.26
    ? { vr: rnd() < 0.55 ? 1 : 0, tone: 1 }
    : r < 0.52
      ? { vr: 2, tone: 2 + ((rnd() * 4) | 0) }
      : { vr: rnd() < 0.3 ? 1 : 0, tone: 0 };
};
// parked: no drivers wanted, so no buses and few taxis
export function outfit(c, moto, parked = false) {
  const r = rnd();
  let k,
    col = pick(PAINT),
    vr = 0,
    tone = 0;
  if (moto) {
    k = 'moto';
    ({ vr, tone } = bike());
  } else if (c > 4.5)
    k =
      r < 0.46
        ? 'sedan'
        : r < 0.64
          ? 'hatch'
          : r < 0.76
            ? 'suv'
            : r < 0.9
              ? 'pickup'
              : r < 0.97
                ? 'van'
                : parked
                  ? 'sedan'
                  : 'tuk';
  else if (c < 0.5)
    k = r < 0.42 ? 'sedan' : r < 0.54 ? 'hatch' : r < 0.72 ? 'suv' : r < 0.86 ? 'pickup' : r < 0.94 ? 'van' : 'truck';
  else
    k =
      r < 0.52
        ? 'sedan'
        : r < 0.62
          ? 'hatch'
          : r < 0.74
            ? 'suv'
            : r < 0.83
              ? 'pickup'
              : r < 0.9
                ? 'van'
                : r < 0.945
                  ? 'bus'
                  : r < 0.985
                    ? 'tuk'
                    : 'truck';
  if (k === 'tuk' && !CITY.tuktuks) k = 'suv';
  if (k === 'sedan' && rnd() < (parked ? 0.12 : 0.6) * (CITY.taxiShare ?? 0.25)) {
    vr = 1;
    [col, tone] = pick(TAXI);
  } else if (k === 'bus') [col, tone, vr] = pick(BUS);
  else if (k === 'tuk') {
    [col, tone] = pick(TUK);
    vr = rnd() < 0.6 ? 1 : 0;
  } else if (k === 'pickup') {
    const q = rnd();
    vr = q < 0.55 ? 0 : q < 0.72 ? 1 : q < 0.86 ? 2 : 3;
    if (vr === 2) col = rnd() < 0.5 ? [0.45, 0.02, 0.02] : [0.02, 0.1, 0.3];
  } else if (k === 'truck') {
    const q = rnd();
    vr = q < 0.55 ? 1 : q < 0.85 ? 2 : 3;
    col =
      vr === 3
        ? [0.02, 0.2, 0.09]
        : rnd() < 0.6
          ? [0.7, 0.7, 0.69]
          : pick([
              [0.02, 0.1, 0.35],
              [0.03, 0.2, 0.12],
              [0.62, 0.35, 0.02],
            ]);
  } else if (k === 'van' && rnd() < 0.7) col = rnd() < 0.6 ? [0.72, 0.72, 0.71] : [0.46, 0.47, 0.48];
  return { k, col, vr, tone, sd: rnd() * 0.998 };
}
const SPEED = (c) => (c < 0.5 ? 23 : c < 1.5 ? 18 : c < 2.5 ? 13 : c < 3.5 ? 11.5 : c < 4.5 ? 9.5 : 5.2);
// vehicles per lane-metre when the road is full, and motorbikes per gap-metre
const LOAD = (c) => (c < 0.5 ? 0.03 : c < 1.5 ? 0.04 : c < 2.5 ? 0.076 : c < 3.5 ? 0.066 : c < 4.5 ? 0.048 : 0.007),
  LOADM = (c) => (c < 1.5 ? 0.006 : c < 4.5 ? 0.042 : 0.008) * BIKES;
const pose = [0, 0, 0, 0];
function add(lane, p, i) {
  const w = lane.way,
    fit = outfit(w.c, lane.moto),
    size = TYPES[fit.k].size,
    m = lane.moto,
    big = fit.k === 'bus' || fit.k === 'truck',
    v = {
      ...fit,
      lane,
      p,
      v: 0,
      L: size[0],
      wb: m ? 1.2 : size[0] * 0.58,
      nose: (size[0] - (m ? 1.2 : size[0] * 0.58)) / 2, // bodywork ahead of the front axle, which is what p measures
      v0: SPEED(w.c) * (0.82 + rnd() * 0.3) * (m ? 1.12 : big ? 0.82 : fit.k === 'tuk' ? 0.85 : 1),
      f: 0.8 + rnd() * 0.45, // how close this driver follows
      a: m ? 2.8 : big ? 1 : 1.7,
      s0: m ? 0.55 + rnd() * 0.5 : 1.5 + rnd() * 1.3,
      j: m ? (rnd() - 0.5) * 0.3 : big ? 0 : (rnd() - 0.5) * 0.3,
      path: [],
      ex: 0,
      ey: 0,
      ed: 1e3,
      run: rnd() * 6,
      br: 0,
      ind: 0,
      wait: 0,
      clear: 40, // open road ahead, for the headlights
      block: 1e3, // room to the nearest vehicle crossing in front, in a junction
      ahead: 1e3, // and to the nearest one going our way, which only a long wait gets anybody past
      pass: 0, // metres to push on regardless, after waiting long enough
      W: size[1],
      x: 0,
      y: 0,
      h: 0,
      rx: 0,
      ry: 0,
      rh: 0,
      roll: 0,
    };
  i === undefined ? lane.q.push(v) : lane.q.splice(i, 0, v);
  route(v);
  at(w, p, lane.o + v.j, pose);
  v.x = pose[0];
  v.y = pose[1];
  v.h = pose[2];
  v.rx = v.x - Math.cos(pose[3]) * v.wb;
  v.ry = v.y - Math.sin(pose[3]) * v.wb;
  v.rh = v.h;
  cars.add(v);
  return v;
}
// keep the next few ways decided, so drivers can look past a junction
function pickLane(v) {
  const n = v.path[0],
    w = n.way,
    L = w.lanes.filter((l) => l.moto === n.moto);
  if (L.length < 2) return n;
  const next = v.path[1]?.turn || 0,
    c = L.length;
  let best = n,
    top = -1e9;
  for (let k = 0; k < c; k++) {
    const u = L[k].q[L[k].q.length - 1],
      room = Math.min(60, u ? u.p - u.L : w.len),
      // turning in, stay on the near side; then be on the side of the next turn
      side =
        (n.turn * KEEP > 0.6 ? k : n.turn * KEEP < -0.6 ? c - 1 - k : Math.abs(k - w.lanes.indexOf(n)) * 0.5) * 9 +
        (next * KEEP > 0.6 ? k * 14 : next * KEEP < -0.6 ? (c - 1 - k) * 14 : 0),
      s = room - side + rnd() * 8;
    if (s > top) [top, best] = [s, L[k]];
  }
  best.turn = n.turn;
  return best;
}
function route(v) {
  while (v.path.length < 3) {
    const last = v.path.length ? v.path[v.path.length - 1] : v.lane,
      o = last.way.options();
    if (!o.length) return;
    let s = 0;
    for (const q of o) s += q.p;
    let r = rnd() * s,
      c = o[0];
    for (const q of o)
      if ((r -= q.p) <= 0) {
        c = q;
        break;
      }
    const L = c.w.lanes.filter((l) => l.moto === !!v.lane.moto);
    let l;
    if (!L.length) l = c.w.lanes[0];
    else if (c.turn * KEEP > 0.6)
      l = L[0]; // turns to the near side hug the kerb, the others take the inside
    else if (c.turn * KEEP < -0.6) l = L[L.length - 1];
    else {
      const i = last.way.lanes.filter((q) => q.moto === last.moto).indexOf(last),
        t = Math.min(L.length - 1, Math.max(0, i + (rnd() < 0.2 ? (rnd() < 0.5 ? 1 : -1) : 0)));
      l = L[t];
    }
    l.turn = c.turn;
    v.path.push(l);
    v.turns = null;
  }
}
// is there room in the street beyond the junction for one more, after those already on their way there
const due = new Map(); // metres of road spoken for, by the lane they are heading into
const beyond = (v) => v.path.find((n) => n.way.len >= 24);
function clear(v) {
  const n = beyond(v);
  if (!n) return true;
  const u = n.q[n.q.length - 1],
    z = n.way.zebra[0],
    room = u ? u.p - u.L + (u.v > 1.5 ? 10 : 0) : n.way.len;
  return room - (due.get(n) || 0) > v.L + 3 + (z && z.s < 30 ? z.s + z.half : 0);
}
// Metres to the next crossing with people on it, or on which we would come to rest: behind a queue whose tail is `gap` metres off
function zebra(v, rest, gap, lv) {
  let d = -v.p - v.nose;
  for (let i = 0, w = v.lane.way; w; w = v.path[i++]?.way) {
    for (const z of w.zebra) {
      const s = d + z.s - z.half;
      if (s < -0.7) continue;
      if (s > 32) continue;
      if (busyZebra(z, clock) || (lv < 1.2 && gap < s + z.half * 2 + v.L + 1.5)) return s;
    }
    d += w.len;
    if (d > 32) break;
  }
  return 1e3;
}
// Inside junctions lanes cross, so there drivers look at what is really in front of them
const grid = new Map(),
  hot = [];
// metres to the nearest part of u in front of v, or a lot
function sees(v, u, spare = 0.25) {
  const dx = u.x - v.x,
    dy = u.y - v.y,
    side = (v.W + u.W) * 0.5 + spare;
  if (dx * v.fx + dy * v.fy < -u.L) return 1e3;
  let best = 1e3;
  // points along its body, close enough together that nothing slips between them
  const each = u.L / Math.ceil(u.L / 2.6);
  for (let t = -u.nose; t < u.L; t += each) {
    const x = dx - u.fx * t,
      y = dy - u.fy * t,
      a = x * v.fx + y * v.fy;
    if (a > 0.3 && a < 9 && a < best && Math.abs(x * v.fy - y * v.fx) < side) best = a;
  }
  return best - 1;
}
function mind() {
  grid.clear();
  due.clear();
  hot.length = 0;
  for (const v of cars) {
    v.block = v.ahead = 1e3;
    const w = v.lane.way;
    const inside = w.inner || (w.sig && w.len - v.p < w.stop);
    if (inside) {
      const n = beyond(v);
      if (n) due.set(n, (due.get(n) || 0) + v.L + 2);
    }
    if (v.ed > v.el + 5 && !inside) continue;
    hot.push(v);
    v.fx = Math.cos(v.an);
    v.fy = Math.sin(v.an);
    const k = Math.floor(v.x / 12) * 40009 + Math.floor(v.y / 12);
    v.more = grid.get(k); // vehicles of one square hang together in a chain
    grid.set(k, v);
  }
  for (const v of hot) {
    const x = v.x + v.fx * 3,
      y = v.y + v.fy * 3,
      i0 = Math.floor(x / 12) - 1,
      j0 = Math.floor(y / 12) - 1;
    // a bus is filed under its front axle, and its tail can be a square away
    for (let i = i0; i < i0 + 3; i++)
      for (let j = j0; j < j0 + 3; j++)
        for (let u = grid.get(i * 40009 + j); u; u = u.more) {
          if (u === v || u.lane === v.lane) continue;
          const along = v.fx * u.fx + v.fy * u.fy > 0.6;
          // settled in their own lanes they pass side by side, and bikes squeeze by with a hand's breadth to spare
          if (along && u.lane.way === v.lane.way && u.ed >= u.el && v.ed >= v.el) continue;
          const spare = !along ? 0.25 : v.lane.moto || u.lane.moto ? -0.12 : 0,
            g = sees(v, u, spare);
          // nose to nose, one of the two goes first
          if (g > 99 || (v.sd < u.sd && sees(u, v, spare) < 99)) continue;
          if (along) v.ahead = Math.min(v.ahead, Math.max(0.05, g));
          else v.block = Math.min(v.block, Math.max(0.05, g));
        }
  }
}
let beat = 0;
const leave = (v) => {
  const q = v.lane.q,
    i = q.indexOf(v);
  if (i >= 0) q.splice(i, 1);
  cars.delete(v);
};
export function step(dt) {
  clock += dt;
  for (const w of live) {
    const l = light(w, clock);
    for (const lane of w.lanes) {
      const q = lane.q;
      for (let i = 0; i < q.length; i++) {
        const v = q[i],
          rest = w.len - v.p;
        let gap = 1e3,
          lv = v.v0,
          v0 = v.v0;
        if (i > 0) {
          const u = q[i - 1];
          gap = u.p - u.L - v.p;
          lv = u.v;
        } else {
          let d = rest;
          for (const n of v.path) {
            if (n.way.dead) {
              v.path.length = 0;
              break;
            }
            if (n.q.length) {
              const u = n.q[n.q.length - 1];
              gap = d + u.p - u.L;
              lv = u.v;
              break;
            }
            d += n.way.len;
            if (d > 45) break;
          }
        }
        v.clear = gap - v.nose;
        // signals: this way's own, then the next one's if it is close
        if (l < 2 && w.sig) {
          const s = rest - w.stop - v.nose + (lane.moto ? w.ahead + v.j : 0);
          if (s > -1.5 && (l === 0 || s > (v.v * v.v) / 5) && s + 0.5 < gap) {
            gap = Math.max(s, 0.02) + v.s0 * 0.8;
            lv = 0;
          }
        } else if (i === 0 && rest < 40 && v.path[0]?.way.sig && light(v.path[0].way, clock) < 2) {
          const n = v.path[0].way,
            s = rest + n.len - n.stop - v.nose;
          if (s > 0 && s < gap) {
            gap = s + v.s0 * 0.8;
            lv = 0;
          }
        }
        // keep the box clear when the street beyond is full; not everyone does
        if (i === 0 && w.sig && l === 2 && v.sd > 0.06) {
          const s = rest - w.stop - v.nose + (lane.moto ? w.ahead : 0);
          if (s > -1 && s < 14 && s + 0.5 < gap && !clear(v)) {
            gap = Math.max(s, 0.02) + v.s0 * 0.8;
            lv = 0;
          }
        }
        // people on a crossing, or no room yet beyond it
        if (rest < 40 || w.zebra.length) {
          const s = zebra(v, rest, gap, lv);
          if (s < 30 && s + 0.4 < gap && (s > 0.3 || v.v < 1) && s > (v.v * v.v) / 12) {
            gap = Math.max(s, 0.02) + v.s0 * 0.7;
            lv = 0;
          }
        }
        // somebody merging into our lane, or across the way
        if (v.ahead < gap && v.wait < 9 + v.sd * 8) {
          gap = v.ahead;
          lv = Math.min(lv, v.v * 0.5);
        }
        if (v.block < gap && v.pass <= 0) {
          gap = v.block;
          lv = 0;
        }
        // coming up to the next street, take whichever of its suitable lanes is emptiest
        if (i === 0 && rest < 14 && v.picked !== v.path[0] && v.path[0]) v.picked = v.path[0] = pickLane(v);
        // slow for the corner
        const t = v.path[0] ? Math.abs(wrap(v.path[0].way.a0 - w.a1)) : 0;
        if (t > 0.35 && rest < 30) v0 = Math.min(v0, Math.sqrt((t > 1 ? 16 : 40) + 3.4 * Math.max(rest, 0)));
        if (v.ed < 9 && v.turned > 0.8) v0 = Math.min(v0, 4.6);
        const s0 = v.s0,
          ds = s0 + v.v * v.f + (v.v * (v.v - lv)) / (2 * Math.sqrt(v.a * 2.4)),
          r = v.v / Math.max(v0, 0.5);
        let a = v.a * (1 - r * r * r * r - (gap < 200 ? (Math.max(ds, s0) / Math.max(gap, 0.12)) ** 2 : 0));
        a = Math.max(-7, Math.min(a, v.a));
        // nobody waits for ever inside a junction
        v.wait = v.v < 0.15 && !(w.sig && l < 2) ? v.wait + dt : 0;
        if (v.wait > 1.6 + v.sd * 2.5 && v.block < 1e3) v.pass = 6;
        if (v.wait > 22 && i === 0 && w.len < 40) a = v.a;
        const was = v.v;
        v.v = Math.max(0, v.v + a * dt);
        if (gap < s0 * 0.5 && v.wait < 22) v.v = Math.min(v.v, Math.max(0, gap));
        const d = ((v.v + was) / 2) * dt;
        v.p += d;
        v.run += d;
        v.br = a < -0.7 || v.v < 0.25 ? Math.min(1, v.br + dt * 6) : Math.max(0, v.br - dt * 4);
        v.go = d;
        if (v.pass > 0) v.pass -= d;
        // indicators
        v.ind = rest < 45 && t > 0.5 ? (wrap(v.path[0].way.a0 - w.a1) > 0 ? 1 : 2) : v.ed < 12 && v.turned > 0.5 ? v.ind : 0;
      }
      // move the leaders on to their next street
      while (q.length && q[0].p >= w.len) {
        const v = q[0];
        q.shift();
        const n = v.path.shift();
        if (!n || n.way.dead || !n.way.on) {
          cars.delete(v);
          continue;
        }
        v.p -= w.len;
        const ox = v.x,
          oy = v.y;
        v.lane = n;
        v.turned = Math.abs(wrap(n.way.a0 - w.a1));
        v.v0 = SPEED(n.way.c) * (0.82 + ((v.sd * 7.7) % 1) * 0.3) * (n.moto ? 1.12 : 1);
        at(n.way, v.p, n.o + v.j, pose);
        v.ex = ox - pose[0];
        v.ey = oy - pose[1];
        v.el = Math.min(20, Math.max(7, Math.hypot(v.ex, v.ey) * 2.6));
        v.ed = 0;
        // slot in behind whoever is already there
        let i = n.q.length;
        while (i > 0 && n.q[i - 1].p < v.p) i--;
        n.q.splice(i, 0, v);
        route(v);
      }
    }
  }
  // bodies: the front axle follows the lane, the rear axle is towed behind it
  for (const v of cars) {
    at(v.lane.way, v.p, v.lane.o + v.j + (v.lane.moto ? Math.sin(v.p * 0.11 + v.sd * 60) * 0.22 : 0), pose);
    let x = pose[0],
      y = pose[1];
    if (v.ed < v.el) {
      const t = v.ed / v.el,
        k = 1 - t * t * (3 - 2 * t);
      x += v.ex * k;
      y += v.ey * k;
      v.ed += v.go || 0;
    }
    v.x = x;
    v.y = y;
    v.h = pose[2];
    let dx = x - v.rx,
      dy = y - v.ry,
      d = Math.hypot(dx, dy);
    if (d < 0.01 || d > v.wb + 9) {
      dx = Math.cos(pose[3]) * v.wb;
      dy = Math.sin(pose[3]) * v.wb;
      d = v.wb;
      v.rh = pose[2];
    }
    const an = Math.atan2(dy, dx);
    if (v.lane.moto && dt > 0) {
      const turn = wrap(an - (v.an ?? an)) / dt;
      v.roll += (Math.max(-0.5, Math.min(0.5, (turn * v.v) / 9.8)) - v.roll) * Math.min(1, dt * 5);
    }
    v.an = an;
    v.rx = x - (dx / d) * v.wb;
    v.ry = y - (dy / d) * v.wb;
    v.rh += (v.h - v.rh) * Math.min(1, (v.go || 0) / v.wb + (v.h ? 0 : 1));
  }
  if (++beat & 1) mind();
}
// streets fuller than others of their kind: f(east, north) gives how many times as full, for the middle of a street
export const crawl = [];
const thick = (w) => (w.thick ??= crawl.reduce((n, f) => n * f(w.e.X[w.e.X.length >> 1], w.e.Y[w.e.Y.length >> 1]), 1));
const want = (w, dens) => w.len * dens * thick(w) * (w.cars * LOAD(w.c) + (w.lanes.length - w.cars) * LOADM(w.c));
// fill a street in one go: queues at the lights, open spacing elsewhere
function fill(w, dens) {
  if (w.len < 26) return; // the inside of a junction fills by itself
  const red = redFor(w, clock);
  for (const lane of w.lanes) {
    const rate = (lane.moto ? LOADM(w.c) : LOAD(w.c)) * dens * thick(w);
    if (!rate) continue;
    let p = w.len - 1,
      n = 0;
    if (red) {
      p = w.len - w.stop - (lane.moto ? 0.4 - w.ahead : 1.1);
      n = Math.min(12, Math.floor(red * rate * 6 * (0.5 + rnd())));
    }
    while (p > 2) {
      const queued = n-- > 0;
      if (!queued) p -= -Math.log(1 - rnd() * 0.999) * Math.max(0.5, 1 / rate - 8);
      if (p <= 2) break;
      const v = add(lane, p);
      // no tails left sticking out into the junction behind
      if (p < v.L) {
        leave(v);
        break;
      }
      v.v = queued ? 0 : v.v0 * 0.7;
      p -= v.L + v.s0 + (queued ? rnd() * 0.6 : 2);
    }
  }
}
// ---- only the streets near the eye have cars on them ----
let live = [],
  gates = []; // the ways by which traffic enters
export const alive = () => live.length;
const clearWay = (w) => {
  for (const q of w.lanes) {
    for (const v of q.q) cars.delete(v);
    q.q.length = 0;
  }
};
// wake the streets within R of a point (metres east and north), put the rest to sleep; gives how many were woken
export function focus(x, y, R, dens) {
  live = [];
  let woke = 0;
  for (const list of edges.values())
    for (const e of list) {
      const m = e.X.length >> 1,
        d = Math.hypot(e.X[m] - x, e.Y[m] - y) - e.len * 0.5,
        on = d < (e.on ? R + 90 : R);
      if (on !== !!e.on) {
        e.on = on;
        for (const w of e.ways) {
          w.on = on;
          on ? fill(w, dens) : clearWay(w);
        }
        if (on) woke++;
      }
      if (on) live.push(...e.ways);
    }
  // cars come in from the streets beyond
  gates = live.filter((w) => w.len > 8 && !w.from.in.some((q) => q.on && q.e !== w.e));
  return woke;
}
let pace = 3, // how fast traffic moves on average, m/s
  turn = 0,
  owed = 0,
  tick = 0;
// Hold the numbers near what the hour calls for. Traffic flows in where streets enter the circle; elsewhere it changes only
// where nobody is looking.
export function regulate(dens, hidden, hurry, dt = 0) {
  if (!live.length) return;
  if (hurry) {
    // the hour was changed by hand: thin out or top up in proportion
    for (const w of live) {
      const W = want(w, dens);
      let have = 0;
      for (const l of w.lanes) have += l.q.length;
      if (have > W * 1.15 + 1) {
        for (const l of w.lanes) for (const v of [...l.q]) if (rnd() > (W * 1.05) / have) leave(v);
      } else if (have < W * 0.6)
        for (const l of w.lanes) {
          const m = Math.round(((l.moto ? LOADM : LOAD)(w.c) * dens * thick(w) * w.len - l.q.length) * 0.9 + rnd() - 0.5);
          for (let k = 0; k < m; k++) squeeze(l);
        }
    }
    return;
  }
  // when hardly anybody moves, let fewer in and thin out where nobody looks, or the whole circle would lock up
  let sum = 0;
  for (const v of cars) sum += v.v;
  pace += (sum / Math.max(1, cars.size) - pace) * Math.min(1, dt / 12);
  dens *= 0.35 + 0.65 * Math.max(0, Math.min(1, (pace - 0.7) / 1.5));
  const load = (w) => {
    let n = 0;
    for (const l of w.lanes) n += l.q.length;
    return n;
  };
  tick += dt;
  if (tick > 0.4) {
    for (const w of gates) {
      const W = want(w, dens);
      // a vehicle every couple of seconds on each lane of a busy road, and no more than the street is meant to hold
      if (load(w) < W * 1.1 + 0.5 && rnd() < Math.min(0.95, tick * dens * w.cars * (w.c < 4.5 ? 0.45 : 0.03)))
        squeeze(w.lanes[(w.gate = ((w.gate || 0) + 1) % w.lanes.length)], true);
    }
    tick = 0;
  }
  for (owed = Math.min(owed + (live.length * dt) / 0.8, 200); owed > 1; owed--) {
    const w = live[turn++ % live.length],
      W = want(w, dens),
      have = load(w);
    // whoever has been stuck for long, and not at a red light, is quietly taken off the road
    if (hidden(w)) for (const l of w.lanes) if (l.q[0]?.wait > 25) leave(l.q[0]);
    if (have < W * 0.8 && w.len > 14 && hidden(w)) squeeze(pick(w.lanes));
    else if (have > W * 1.3 + 2 && hidden(w)) {
      const l = pick(w.lanes);
      if (l.q.length) leave(l.q[l.q.length - 1]);
    }
  }
}
function squeeze(lane, start) {
  const p = start ? 1 : 3 + rnd() * Math.max(1, lane.way.len - 6),
    q = lane.q;
  let i = 0;
  while (i < q.length && q[i].p > p) i++;
  if (i > 0 && q[i - 1].p - q[i - 1].L - p < 3) return;
  if (i < q.length && p - 6 - q[i].p < 3) return;
  const v = add(lane, p, i);
  if (i < q.length - 1 && p - v.L - q[i + 1].p < 1) return leave(v);
  v.v = i > 0 ? Math.min(v.v0 * 0.6, q[i - 1].v) : v.v0 * 0.6;
}
export function enter(cell, small) {
  addCell(cell, small);
  link();
}
export function exit(k) {
  const l = edges.get(k);
  if (!l) return;
  for (const e of l) for (const w of e.ways) clearWay(w);
  live = live.filter((w) => w.e.cell.key !== k);
  gates = gates.filter((w) => w.e.cell.key !== k);
  dropCell(k);
  link();
}
export const relink = link;
export const point = (w, p, o) => at(w, p, o, [0, 0, 0, 0]);
