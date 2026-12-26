// Small helpers for writing down a tower in a few lines.
import { plan } from './both.js';
import { band } from './masonry.js';
const quiet = { program: 'none', beacons: false };
// several surveyed parts of one building in one style: [[part, foot, top, style, roof], ...]; null keeps the surveyed height
export function parts(t, name, list, o = {}) {
  const p = plan(name),
    seed = (name.length * 0.137 + name.charCodeAt(1) * 0.0411) % 1,
    all = list.map(([id, y0, y1, style, roof]) => ({
      P: p.part(id).P,
      y0: y0 ?? p.part(id).y0,
      y1: y1 ?? p.part(id).y1,
      style,
      roof,
    })),
    peak = Math.max(...all.map((q) => q.y1));
  for (const q of all) {
    // red lights belong on the highest roof, not on every setback on the way up
    const roof =
      q.roof === undefined ? { ...quiet, parapet: 0.9 } : q.roof && { beacons: peak > 100 && q.y1 > peak - 2, ...q.roof };
    t.mass(q.P, q.y0, q.y1, q.style, { seed, ...o, roof });
  }
  return p;
}
export { quiet };
// the longest edge of an outline that looks towards a bearing (degrees): [p, q], for signs
export function front(P, deg) {
  const a = (deg * Math.PI) / 180,
    n = [Math.sin(a), Math.cos(a)];
  let best = null,
    m = -1;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      s = (q[1] - p[1]) * n[0] - (q[0] - p[0]) * n[1];
    if (s > m) ((m = s), (best = [p, q]));
  });
  return best;
}
// a name high on a wall that looks towards a bearing
export function title(t, P, deg, text, h, high = 2.4, o = {}) {
  t.fine((k) => {
    const [p, q] = front(k.U.ccw(P), deg),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    k.sign({ text, wall: [p, q], h, w: Math.min(l * 0.86, text.length * high * 0.72), high, out: 0.35, style: 'letters', color: 0xfff4e0, ...o }); // prettier-ignore
  });
}
// light on the head of a tower after dark: beams that climb the top storeys, and with `line` a bright edge along the parapet
export function crown(t, P, top, { high = 14, color = 0xffd2a0, power = 2.8, step = 4.6, line = false } = {}) {
  t.fine((k) => {
    const Q = k.U.ccw(P);
    Q.forEach((p, i) => {
      const q = Q[(i + 1) % Q.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.5) k.wash(p, q, top - high, high + 1, { step, out: 0.9, power, color });
    });
    if (line) k.solid((s) => (s.ink(color, k.H.neon), band(s, Q, [[0.14, top - 0.6], [0.18, top - 0.1]]))); // prettier-ignore
  });
}
