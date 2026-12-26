// The other tall buildings of the skyline: outline from the survey, height from the storeys counted there, a facade picked to suit.
import { Vector3 } from 'three';
import { TALL } from './plan.js';
import { dec, grow, frame } from './both.js';
import { along, band, plate } from './masonry.js';
import { GREENS } from './life.js';
import { crown, quiet } from './towers.js';
import { box, ccw } from '../../hero/util.js';
// map number: [height, facade, head, podium height (0: none), podium facade]
// heads: 0 flat with plant, 1 set back, 2 open frame, 3 two heights
/* prettier-ignore */
const LIST = {
  112: [135, 'h-glass', 1, 18], 204: [158, 'c-dark', 2, 16], 212: [90, 'c-white', 0, 12], 232: [118, 'h-dark', 1, 16], 340: [108, 'c-cream', 1, 12],
  33: [192, 'h-glass', 3, 26], 64: [104, 'o-bands', 1, 16], 151: [206, 'c-frame', 2, 24], 266: [181, 'c-dark', 2, 22], 97: [188, 'c-frame', 3, 18],
  195: [132, 'c-brown', 1, 14], 96: [151, 'c-white', 1, 18], 182: [110, 'pl-classic', 1, 14], 273: [134, 'h-glass', 2, 16], 278: [114, 'o-blue', 1, 0],
  593: [90, 'c-dark', 0, 8], 1257: [92, 'c-grey', 0, 0], 1160: [90, 'c-white', 1, 0], 590: [88, 'c-glass', 0, 8], 586: [142, 'c-frame', 2, 10],
  789: [118, 'c-grey', 1, 9], 797: [118, 'c-grey', 1, 9], 526: [104, 'c-cream', 1, 9], 465: [132, 'c-dark', 2, 10], 388: [102, 'c-white', 1, 9],
  486: [82, 'c-brown', 0, 8], 491: [106, 'c-glass', 1, 10], 644: [110, 'c-cream', 1, 8], 694: [86, 'c-white', 0, 8], 835: [80, 'c-brown', 1, 7],
  277: [96, 'c-cream', 1, 12], 393: [120, 'c-dark', 2, 12], 146: [115, 'c-white', 3, 18], 308: [95, 'c-cream', 1, 12], 713: [102, 'c-frame', 0, 10],
  949: [84, 'h-dark', 0, 9], 884: [100, 'c-glass', 1, 8], 405: [88, 'h-glass', 0, 11], 413: [149, 'h-dark', 1, 14], 332: [83, 'h-grid', 1, 14],
  456: [92, 'h-glass', 0, 14], 213: [106, 'c-cream', 1, 14], 812: [114, 'o-blue', 1, 18], 1086: [76, 'h-grid', 0, 8], 94: [146, 'c-dark', 3, 18],
  245: [122, 'c-frame', 2, 14], 252: [108, 'c-white', 1, 14], 1926: [94, 'c-grey', 0, 0], 882: [104, 'c-glass', 2, 9], 357: [92, 'c-cream', 1, 12],
  71: [132, 'c-white', 3, 20], 349: [74, 'c-frame', 0, 14], 452: [80, 'c-brown', 1, 10], 185: [76, 'c-cream', 1, 12], 89: [92, 'o-fins', 1, 16],
  95: [82, 'o-green', 1, 14], 40: [122, 'h-glass', 1, 24], 85: [112, 'h-dark', 3, 22], 107: [38, 'p-grey', 0, 0], 110: [62, 'o-stone', 0, 12],
  159: [80, 'c-brown', 1, 12], 460: [73, 'c-white', 0, 8], 98: [76, 'c-cream', 1, 14], 140: [88, 'c-dark', 1, 14],
  1346: [106, 'c-frame', 1, 0], 569: [66, 'h-grid', 0, 12], 30: [72, 'o-bands', 1, 24], 295: [52, 'o-stone', 0, 12],
  163: [68, 'o-bands', 1, 14], 177: [42, 'p-grey', 0, 0], 86: [46, 'o-green', 0, 12], 237: [44, 'o-stone', 0, 8],
};
// hipped roof over an outline, cut off level at the ridge
function hip(s, P, y, H, k, color, m) {
  const Q = ccw(P),
    R = grow(Q, k, k * 0.5),
    v = (p, h) => new Vector3(p[0], h, -p[1]);
  s.at(0, 0).ink(color, m);
  Q.forEach((p, i) => {
    const j = (i + 1) % Q.length;
    s.quad(v(p, y), v(Q[j], y), v(R[j], y + H), v(R[i], y + H));
  });
  plate(s, R, y + H);
}
const LIGHT = { c: 0xe8e2d4, h: 0xd9cfba, o: 0xc9d0d2, p: 0xd8d2c6 };
// What makes one slab differ from the next: stacks of projecting bays, blades on the corners, solid strips, belts. All of it is less than
// 1.3 m deep, so it can come and go with the fine model.
function dress(t, T, y, top, style, seed, kind) {
  const Q = ccw(T),
    c = LIGHT[style[0]];
  Q.forEach((p, i) => {
    const q = Q[(i + 1) % Q.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    if (l < 14) return;
    const on = (x, out = 0) => [p[0] + Math.cos(a) * x + Math.sin(a) * out, p[1] + Math.sin(a) * x - Math.cos(a) * out];
    if (kind === 0) {
      // bays of another glass, ending at different heights
      const n = Math.max(1, Math.round(l / 15)),
        w = Math.min(6.4, (l / n) * 0.42);
      for (let j = 0; j < n; j++) {
        const m = ((j + 0.5) / n) * l,
          e = top - 4 - ((j * 2 + i) % 3) * 6.8;
        t.mass([on(m - w / 2, -0.2), on(m - w / 2, 1.15), on(m + w / 2, 1.15), on(m + w / 2, -0.2)], y + 6, e, style === 'c-glass' ? 'c-white' : 'c-glass', { seed, up: true, relief: false, roof: { ...quiet, parapet: 0.2 } }); // prettier-ignore
      }
    } else if (kind === 1)
      // blades that run past the parapet
      t.solid((s) => {
        s.ink(c, 33);
        const n = Math.max(2, Math.round(l / 13));
        for (let j = 0; j <= n; j++) s.at(...on(Math.min(l - 0.3, Math.max(0.3, (j / n) * l)), 0.45), a, y + 3).box(0, 0, 0, 0.6, top - y - 1.4, 1.1); // prettier-ignore
      });
    else if (kind === 2)
      // broad solid strips beside a sunk middle, belts between
      t.solid((s) => {
        s.ink(c, 33);
        for (const [x, w] of [[l * 0.09, l * 0.1], [l * 0.91, l * 0.1]]) s.at(...on(x, 0.3), a, y + 2).box(0, 0, 0, w, top - y - 2.4, 0.8); // prettier-ignore
        for (let h = y + 14; h < top - 5; h += 20.4) s.at(...on(l / 2, 0.35), a, h).box(0, 0, 0, l * 0.74, 0.7, 0.9);
      });
  });
}
export function one(t, id) {
  const [h, style, head, pod, podStyle = 'p-shop'] = LIST[id],
    P = ccw(dec(TALL[id])),
    b = box(P),
    seed = (id * 0.6180339) % 1,
    kind = Math.floor(((id * 0.381966) % 1) * 4),
    f = frame(b.x, b.y, b.a),
    solid = P.length > 7; // keep outlines with many corners, plain boxes get room at the foot
  let T = P,
    y = 0;
  if (pod) {
    t.mass(P, 0, pod, podStyle, { seed, roof: { program: 'garden', parapet: 1.1, surface: 'si-deck' } });
    T = solid ? grow(P, 0.9) : grow(P, 0.84, b.W > 34 ? 0.62 : 0.84);
    y = pod;
  }
  const program = style[0] === 'c' || style[0] === 'p' ? 'condo' : style[0] === 'h' ? 'hotel' : 'office',
    main = { program, parapet: 1.3, beacons: h > 120 };
  if (head === 3) {
    // two leaves of unequal height with a glass joint
    const [L, W] = [b.L * 0.42, (b.W / 2) * (b.W > 34 ? 0.62 : 0.84)],
      [A, B] = [f.rect(-L, -W, -1.4, W), f.rect(1.4, -W, L, W)];
    t.mass(A, y, h, style, { seed, roof: main });
    t.mass(B, y, h - 14, style, { seed: seed + 0.1, roof: main });
    t.mass(f.rect(-1.5, -W + 2, 1.5, W - 2), y, h - 6, 'c-dark', { seed, roof: quiet });
    if (t.near) (dress(t, A, y, h, style, seed, kind % 3), dress(t, B, y, h - 14, style, seed, kind % 3));
    return;
  }
  const cap = head === 1 ? 9 : head === 2 ? 7 : 0,
    top = h - cap,
    roof = cap ? { ...quiet, parapet: 1.1 } : main,
    // tall flats and hotels have a storey or two cut out for a garden
    cutAt = h > 100 && program !== 'office' && kind !== 1 ? y + (top - y) * (0.42 + seed * 0.24) : 0;
  if (cutAt) {
    t.mass(T, y, cutAt, style, { seed, roof: { ...quiet, parapet: 1.1, surface: 'si-lawn' } });
    t.mass(grow(T, 0.8, 0.7), cutAt - 1.1, cutAt + 6.8, 'c-dark', { seed, up: true, relief: false, roof: false });
    t.mass(T, cutAt + 6.8, top, style, { seed, up: true, roof });
    t.solid((s) => (s.ink(0xe6e1d6, t.near ? 33 : 3), plate(s, T, cutAt + 6.8, true)));
    t.fine((k) => {
      along(grow(T, 0.92, 0.88), 4.6, (x, y0, a, i) => {
        i % 5 ? k.shrub(x, y0, cutAt - 0.7, 1.7, GREENS[i % 5]) : k.tree(x, y0, cutAt - 0.9, 5);
        if (i % 4 === 0) k.lamp(x, y0, cutAt + 6.4, { size: 0.25, color: 0xffd096, power: 1.4 });
      }, true); // prettier-ignore
    });
  } else t.mass(T, y, top, style, { seed, roof });
  if (t.near && !solid) {
    if (cutAt) (dress(t, T, y, cutAt - 1.2, style, seed, kind), dress(t, T, cutAt + 1, top, style, seed, kind));
    else dress(t, T, y, top, style, seed, kind);
  }
  // after dark about half of them show a lit crown, a few a line of light up two corners
  if (h > 84 && seed > 0.42) {
    const color = [0xffcf96, 0xfff0dc, 0xffb866, 0xbfd8ff][Math.floor(seed * 40) % 4];
    crown(t, T, top, { high: 10, color, line: seed > 0.74 });
    if (seed > 0.86) t.fine((k) => k.solid((s) => (s.ink(color, k.H.neon), [0, 2].forEach((i) => s.at(...ccw(T)[i % T.length], b.a, y + 4).box(0, 0, 0, 0.35, top - y - 4, 0.35))))); // prettier-ignore
  }
  if (head === 1) {
    const C = grow(T, 0.72, 0.66),
      pale = /cream|white|brown|grid|stone|classic/.test(style);
    if (pale && seed > 0.35) {
      // a hipped roof of tile or copper on a set-back storey
      t.mass(C, top - 1.1, h - 4, style, { seed, up: true, relief: false, roof: false });
      t.solid((s) => {
        s.ink(0xe6e1d6, t.near ? 34 : 3);
        band(s, C, [[0, h - 4.6], [0.9, h - 4.2], [0.9, h - 3.7], [0, h - 3.6]]); // prettier-ignore
        hip(s, grow(C, 1.05), h - 3.7, 7.5, 0.3, seed > 0.68 ? 0x7c4a38 : 0x5f7f78, t.near ? 33 : 0);
      });
    } else if (seed > 0.6) {
      // a wedge: the upper storey rises to one side
      t.mass(C, top - 1.1, h - 3, style, { seed, up: true, relief: false, roof: { ...main, parapet: 0.4 } });
      t.solid((s) => {
        const R = box(C);
        s.at(R.x, R.y, R.a, h - 3).ink(LIGHT[style[0]], t.near ? 34 : 3).push().tilt(0, 0.1).box(0, 1.4, 0, R.L * 1.08, 0.4, R.W * 1.06).pop(); // prettier-ignore
        if (t.near)
          for (const e of [-1, 1])
            for (const g of [-1, 0, 1]) s.box(g * R.L * 0.46, 0, e * R.W * 0.44, 0.4, 1.5 + g * R.L * 0.046, 0.4);
      });
    } else t.mass(C, top - 1.1, h, style, { seed, up: true, relief: false, roof: main });
  }
  if (head === 2) {
    t.mass(grow(T, 0.6, 0.5), top - 1.1, h - 2, 'o-fins', { seed, up: true, relief: false, roof: { ...main, parapet: 0.8 } });
    t.solid((s) => {
      s.ink(0xd6d4cc, t.near ? 34 : 3);
      const Q = grow(T, 0.985);
      band(s, Q, [[0, h - 0.6], [0, h], [-0.7, h], [-0.7, h - 0.6], [0, h - 0.6]]); // prettier-ignore
      if (t.near) along(Q, 5.2, (x, y0, a) => s.at(x, y0, a, top - 0.4).box(0, 0, -0.35, 0.32, cap, 0.5), true);
      else Q.forEach(([x, y0]) => s.at(x, y0, b.a, top - 0.4).box(0, 0, 0, 0.9, cap, 0.9));
    });
  }
}
export const OTHERS = Object.keys(LIST).map(Number);
