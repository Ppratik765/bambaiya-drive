// The hero district's measured ground, when that part is present: real carriageways, crossings, signals and street furniture.
// Everything here works without it; `hero` then stays null.
import { CITY } from '../city.js';
export let hero = null,
  settled = false; // whether we know if it is there
export const heroReady = Promise.race([
  import('../hero/ground.js').then(async (m) => {
    await m.ready;
    hero = m.data ? m : null;
  }),
  new Promise((r) => setTimeout(r, 12000)),
])
  .catch(() => {})
  .then(() => (settled = true));

// footprints of the modelled buildings, [[x, y], ...] rings in metres
export const plots = [];
export const plotsReady = (CITY.siam ? fetch('data/hero.json').then((r) => (r.ok ? r.json() : null)) : Promise.resolve(null))
  .then((D) => {
    if (!D?.blocks) return;
    for (const b of Object.values(D.blocks).flat()) {
      const a = b?.[5]?.[0];
      if (!Array.isArray(a)) continue;
      const o = [];
      let x = 0,
        y = 0;
      for (let i = 0; i < a.length; i += 2) o.push([(x += a[i]) * 0.1, (y += a[i + 1]) * 0.1]);
      plots.push(o);
    }
  })
  .catch(() => {});

// ---- signals: groups are numbered junction * 2 + axis, axis 0 along the grid's east-west streets and 1 along its north-south ones ----
export const axisOf = (a) => (Math.abs(Math.cos(a)) > 0.7 ? 0 : 1);
export function junctionAt(x, y, r = 75) {
  let best = r,
    j = -1;
  (hero?.data?.junction || []).forEach((q, i) => {
    const d = Math.hypot(q[0] - x, q[1] - y);
    if (d < best) [best, j] = [d, i];
  });
  return j;
}
// { at: when in its cycle the group turns red, cycle, red: for how long }
const held = [];
export function heldFrom(i) {
  if (held[i]) return held[i];
  let last = hero.signalPhase(i, 0).state,
    first = -1,
    green = -1;
  for (let t = 0.25; t < 500; t += 0.25) {
    const s = hero.signalPhase(i, t).state;
    if (s === 0 && last !== 0) {
      if (first >= 0) return (held[i] = { at: first, cycle: t - first, red: green - first });
      first = t;
    }
    if (s !== 0 && last === 0 && first >= 0) green = t;
    last = s;
  }
  return (held[i] = { at: 0, cycle: 84, red: 45 });
}

// Painted crossings, one to a carriageway: centre, direction of the road, its width there, and when people walk
let zeb = null;
export function zebras() {
  if (zeb || !hero?.data) return zeb || [];
  zeb = [];
  for (const [k, X, Y, deg, l, w] of hero.data.stamp || []) {
    if (k !== 4) continue;
    const x = X / 20,
      y = Y / 20,
      a = (deg * Math.PI) / 180,
      j = junctionAt(x, y),
      { at: when, cycle } = j < 0 ? { at: Math.abs(x * 7 + y) % 60, cycle: 60 } : heldFrom(j * 2 + axisOf(a));
    zeb.push({ x, y, a, w: w / 10, half: l / 20, j, when, cycle, secs: 3 + (w / 10 + 5.8) / 1.15 });
  }
  return zeb;
}
// How far from the middle of a crossing people wait at its two ends: on the nearest pavement or island, and where the median
// is cut away for the crossing, on the pavement beyond the other carriageway. Sets how long the crossing is then in use.
export function banks(z) {
  const edge = z.w / 2 + 0.5,
    bank = (s) => {
      for (let d = edge; d < edge + 32; d += 0.5)
        if (hero.isRaised(z.x - Math.sin(z.a) * s * d, -(z.y + Math.cos(z.a) * s * d))) return d + 0.6;
      return edge + 0.8;
    };
  z.ends = z.ends || [bank(1), bank(-1)];
  z.secs = 3 + (z.ends[0] + z.ends[1] + 2) / 1.15;
  return z.ends;
}
// stop lines, as points on the measured carriageways with the direction of travel
export function stopLines() {
  const o = [];
  for (const L of hero?.lanes || [])
    for (const d of L.stop || []) {
      let s = 0;
      for (let i = 1; i < L.pts.length; i++) {
        const dx = L.pts[i][0] - L.pts[i - 1][0],
          dy = L.pts[i][1] - L.pts[i - 1][1],
          l = Math.hypot(dx, dy);
        if (s + l >= d) {
          const t = (d - s) / (l || 1);
          o.push({ x: L.pts[i - 1][0] + dx * t, y: L.pts[i - 1][1] + dy * t, a: Math.atan2(dy, dx) });
          break;
        }
        s += l;
      }
    }
  return o;
}

// ---- the carriageway under a street: the map's centre lines are a metre or three off the real tarmac ----
// Takes a street in plan metres; gives { x, y, h, w, lanes } following the measured carriageway, or null when there is none.
function nearest(L, px, py, ux, uy) {
  let best = 13,
    r = null;
  const P = L.pts;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1],
      dx = P[i][0] - ax,
      dy = P[i][1] - ay,
      l = Math.hypot(dx, dy) || 1;
    if ((dx * ux + dy * uy) / l < 0.8) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (l * l))),
      x = ax + dx * t,
      y = ay + dy * t,
      d = Math.hypot(px - x, py - y);
    if (d < best) [best, r] = [d, [x, y]];
  }
  return r && { d: best, p: r };
}
export function measured(X, Y, flags) {
  if (!hero?.lanes?.length) return null;
  // the whole street has to lie along one carriageway; the map calls some two-way that are in truth half of a divided road
  const find = (X, Y) => {
    const n = X.length,
      m = n >> 1,
      mx = n > 2 ? X[m] : (X[0] + X[1]) / 2,
      my = n > 2 ? Y[m] : (Y[0] + Y[1]) / 2,
      ux = X[Math.min(n - 1, m + 1)] - X[m - 1],
      uy = Y[Math.min(n - 1, m + 1)] - Y[m - 1],
      ul = Math.hypot(ux, uy) || 1;
    let lane = null,
      best = 13;
    for (const L of hero.lanes) {
      const q = nearest(L, mx, my, ux / ul, uy / ul);
      if (q && q.d < best) [best, lane] = [q.d, L];
    }
    return { lane, best };
  };
  let { lane, best } = find(X, Y),
    turned = false;
  if (!(flags & 2)) {
    const rx = Array.from(X).reverse(),
      ry = Array.from(Y).reverse(),
      back = find(rx, ry);
    if (back.best < best) {
      turned = true;
      [lane, best, back.best] = [back.lane, back.best, best];
      X = rx;
      Y = ry;
    }
    if (best > 7 || back.best < best + 5) return null;
  }
  if (!lane) return null;
  const n = X.length;
  const x = [],
    y = [],
    h = [];
  for (let i = 0; i < n; i++) {
    const j = Math.min(i + 1, n - 1),
      dx = X[j] - X[i],
      dy = Y[j] - Y[i],
      l = Math.hypot(dx, dy),
      k = i < n - 1 ? Math.max(1, Math.ceil(l / 6)) : 1;
    const a =
      i < n - 1
        ? [dx / l, dy / l]
        : [
            (X[i] - X[i - 1]) / Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]),
            (Y[i] - Y[i - 1]) / Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]),
          ];
    for (let s = 0; s < k; s++) {
      const px = X[i] + (dx * s) / k,
        py = Y[i] + (dy * s) / k,
        q = nearest(lane, px, py, ...a),
        [qx, qy] = q ? q.p : [px, py];
      // clamped projections at a carriageway's end would pile up on one point
      if (x.length && Math.hypot(qx - x[x.length - 1], qy - y[y.length - 1]) < 0.3) continue;
      x.push(qx);
      y.push(qy);
      h.push(hero.swell ? hero.swell(qx, qy) : 0);
    }
  }
  if (x.length < 2) return null;
  return {
    x: Float32Array.from(x),
    y: Float32Array.from(y),
    h: h.some((v) => v > 0.01) ? Float32Array.from(h) : null,
    w: lane.w,
    lanes: lane.lanes,
  };
}
