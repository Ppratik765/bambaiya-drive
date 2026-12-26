// What stands on the roofs of the nearest few hundred towers: cooling towers, tanks, ducts, masts, dishes, helipads, window-cleaning
// cranes, pools and gardens. And what stands proud of their walls: balconies, fins, ledges. The lamps are in lights.js.
import './lights.js';
import { G, Q, cells } from '../engine.js';
import { hooks, later } from '../hooks.js';
import { Props, model, boxes } from '../props.js';
import { rgb } from '../massing.js';
import { ROOFTOP_FS, FRAME_VS, FRAME_FS } from '../shade/plant.js';

// surfaces of the models, see shade/plant.js
const PAINT = 0,
  LOUVRE = 1,
  LATTICE = 2,
  FAN = 3,
  LEAF = 4,
  CONCRETE = 6,
  METAL = 7,
  BANDS = 8,
  PAD = 9;
const WHITE = [1, 1, 1], // takes the colour of the row
  GREY = 0x8d9193,
  DARK = 0x2c2f31;
const disc = (b, r, y, n = 10) => b.loft([[r, y], [0.001, y]], n); // prettier-ignore
// flat pieces carry their own x and z as texture coordinates
const planar = (g) => {
  const p = g.attributes.position.array,
    m = g.attributes.aM.array,
    w = g.attributes.aW.array;
  for (let i = 0; i < m.length; i++)
    if (m[i] === FAN || m[i] === PAD) {
      w[i * 2] = p[i * 3];
      w[i * 2 + 1] = p[i * 3 + 2];
    }
  return g;
};
const MODELS = {
  // one cell of a cooling tower, 3 m wide
  cool: (b) => {
    b.ink(DARK, PAINT).box(0, 0, 0, 2.7, 0.5, 2.7);
    b.ink(WHITE, LOUVRE).box(0, 0.5, 0, 3, 1.5, 3);
    b.ink(WHITE, PAINT).box(0, 2, 0, 3.1, 0.9, 3.1);
    b.ink(WHITE, PAINT).loft([[1.25, 2.9], [1.12, 3.2], [1.2, 3.6], [1.1, 3.6], [1.05, 3.35]], 12); // prettier-ignore
    disc(b.ink(DARK, FAN), 1.05, 3.35, 12);
    b.ink(GREY, METAL).rod([1.62, 0, 1.2], [1.62, 2.9, 1.2], 0.11, 0.11, 5);
  },
  tank: (b) => {
    b.ink(DARK, METAL).box(0, 0, 0, 1.7, 0.45, 1.7);
    b.ink(WHITE, PAINT).loft([[1, 0.45], [1, 2.55], [0.62, 2.86], [0.24, 2.92], [0.24, 3.05]], 10); // prettier-ignore

    b.ink(GREY, METAL).box(1.04, 0.45, 0, 0.05, 2.3, 0.36);
  },
  // a bank of condensers with two fans
  chill: (b) => {
    b.ink(DARK, PAINT).box(0, 0, 0, 2.3, 0.22, 1);
    b.ink(WHITE, LOUVRE).box(0, 0.22, 0, 2.4, 1.35, 1.15);
    for (const x of [-0.6, 0.6]) {
      b.ink(GREY, METAL).loft([[0.47, 1.57], [0.47, 1.75]], 7); // prettier-ignore
      disc(b.ink(DARK, FAN), 0.46, 1.7, 7);
    }
  },
  // lattice mast, 1 high, 1 wide at the foot
  mast: (b) => {
    const at = (i, r) => [Math.cos(i * 2.0944) * r, Math.sin(i * 2.0944) * r];
    for (let i = 0; i < 3; i++) {
      const [x, z] = at(i, 0.5),
        [x1, z1] = at(i + 1, 0.5),
        s = 0.34;
      b.ink(WHITE, BANDS).rod([x, 0, z], [x * s, 0.86, z * s], 0.045, 0.03, 3);
      b.ink(WHITE, LATTICE).quad(b.P(x, 0, z), b.P(x1, 0, z1), b.P(x1 * s, 0.86, z1 * s), b.P(x * s, 0.86, z * s), null, [[0, 0], [1, 0], [0.7, 0.86], [0.3, 0.86]]); // prettier-ignore
    }
    b.ink(WHITE, BANDS).rod([0, 0.8, 0], [0, 1, 0], 0.05, 0.02, 4);
  },
  dish: (b) => {
    b.ink(DARK, METAL).box(0, 0, 0, 0.7, 0.12, 0.7).rod([0, 0, 0], [0, 0.95, 0], 0.07, 0.07, 5);
    b.push().move(0, 1.1, 0.1).tilt(0.75);
    b.ink(WHITE, PAINT).loft([[0.05, 0], [0.5, 0.09], [0.82, 0.24], [1, 0.4]], 12); // prettier-ignore
    b.ink(GREY, METAL).rod([0.9, 0.36, 0], [0, 0.95, 0], 0.025, 0.025, 3).rod([-0.9, 0.36, 0], [0, 0.95, 0], 0.025, 0.025, 3);
    b.box(0, 0.88, 0, 0.16, 0.18, 0.16).pop();
  },
  // window-cleaning crane: carriage, mast, jib over the roof edge (+x), cradle
  crane: (b) => {
    b.ink(DARK, METAL).box(0, 0, 0, 2.6, 0.35, 1.9);
    b.ink(WHITE, PAINT).box(0, 0.35, 0, 1.9, 1.5, 1.5).box(0, 1.85, 0, 0.8, 1.6, 0.8);
    b.box(2.2, 3.45, 0, 7.6, 0.55, 0.55, 0.8).box(-2.3, 3.2, 0, 1.4, 1.05, 1);
    b.box(6, 3.4, 0, 0.35, 0.5, 2.4);
    b.ink(DARK, METAL).box(6, 2.35, 0, 0.06, 1.1, 0.06);
    b.ink(GREY, METAL).box(6, 1.3, 0, 0.7, 1.05, 2.8);
  },
  // helicopter deck on legs with a safety net, radius 1, legs to y = 0
  pad: (b) => {
    for (let i = 0; i < 6; i++) {
      const x = Math.cos((i * Math.PI) / 3) * 0.66,
        z = Math.sin((i * Math.PI) / 3) * 0.66;
      b.ink(GREY, METAL).rod([x, 0, z], [x * 1.1, 0.86, z * 1.1], 0.022, 0.022, 4);
    }
    b.ink(CONCRETE_ANY, CONCRETE).loft([[0.94, 0.84], [1, 0.88], [1, 1]], 16); // prettier-ignore
    disc(b.ink(WHITE, PAD), 1, 1, 16);
    b.ink(GREY, LATTICE).loft([[1, 0.97], [1.16, 1.05]], 16); // prettier-ignore
  },
  // phone aerials on a pole
  aerial: (b) => {
    b.ink(GREY, METAL).rod([0, 0, 0], [0, 4.2, 0], 0.05, 0.035, 5);
    for (let i = 0; i < 3; i++) {
      b.push().turn(i * 2.0944);
      b.ink(0xd8dadb, PAINT).box(0, 2.5, 0.36, 0.28, 1.5, 0.12);
      b.ink(GREY, METAL).box(0, 3.1, 0.18, 0.05, 0.05, 0.3).pop();
    }
    b.ink(0xb9bdbf, PAINT).box(0.34, 0, 0, 0.5, 1.1, 0.4);
  },
  palm: (b) => {
    b.ink(0x7a6a55, CONCRETE).rod([0, 0, 0], [0.12, 0.62, 0.05], 0.028, 0.018, 5);
    b.ink(WHITE, LEAF);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + (i % 2) * 0.2,
        c = Math.cos(a),
        s = Math.sin(a),
        up = 0.16 - (i % 3) * 0.06,
        w = 0.045,
        P = (r, y, k) => b.P(0.12 + c * r - s * w * k, 0.62 + y, 0.05 + s * r + c * w * k);
      b.quad(P(0, 0, -1), P(0, 0, 1), P(0.24, up, 1.5), P(0.24, up, -1.5));
      b.quad(P(0.24, up, -1.5), P(0.24, up, 1.5), P(0.46, up - 0.2, 0.3), P(0.46, up - 0.2, -0.3));
    }
  },
  bush: (b) => b.ink(WHITE, LEAF).loft([[0.28, 0], [0.5, 0.3], [0.46, 0.66], [0.24, 0.94], [0.01, 1]], 7), // prettier-ignore
  // everything square: ducts, pipes, screens, solar panels, water, planters. The row's kind picks the surface.
  block: (b) => b.ink(WHITE, 20).box(0, 0, 0, 1, 1, 1),
  edge: (b) => b.ink(WHITE, 20).box(0, 0, 0, 1, 1, 1), // the same for parapets,
  bit: (b) => b.ink(WHITE, 20).box(0, 0, 0, 1, 1, 1), // and for what is too small to be seen from afar
};
// what throws the shadow in place of the models that are many and round
const SHADOWS = {
  cool: (b) => b.box(0, 0, 0, 3, 3.2, 3),
  tank: (b) => b.loft([[0.98, 0], [0.98, 2.7]], 6), // prettier-ignore
  chill: (b) => b.box(0, 0, 0, 2.4, 1.6, 1.15),
};
const CONCRETE_ANY = 0x9a968c;
export const BLOCK = { duct: 0, concrete: 1, screen: 2, solar: 3, water: 4, hedge: 5, rail: 6, deck: 7, lamp: 8, crate: 9 };

const small = Q.near < 2000 && !/[?&]lite/.test(location.search), // phones
  REACH = small ? 650 : 1300, // metres within which roofs are furnished
  WALLS = 640 * (small ? 0.5 : 1); // and walls have depth
let kit = {},
  frames;
export function init() {
  const p = (name, range, max, shadow = true) =>
    (kit[name] = new Props({
      geo: planar(model(MODELS[name])),
      range: REACH * range,
      max: small ? max >> 2 : max,
      shadow: shadow && (!small || name === 'block') && (SHADOWS[name] ? model(SHADOWS[name]) : true),
      fs: ROOFTOP_FS,
    }));
  p('block', 0.8, 14000);
  p('edge', 0.45, 9000);
  p('bit', 0.4, 9000);
  p('cool', 0.75, 1000);
  p('tank', 0.55, 1200);
  p('chill', 0.42, 1800);
  p('mast', 1.2, 160);
  p('dish', 0.6, 500, false);
  p('crane', 1, 200);
  p('pad', 1, 120);
  p('aerial', 0.7, 500, false);
  p('palm', 0.6, 1500);
  p('bush', 0.6, 1800, false);
  frames = new Props({ geo: FRAME(), range: WALLS, max: small ? 3000 : 16000, vs: FRAME_VS, fs: FRAME_FS, side: 0 });
}
// a slab one metre square with a rail on its two long edges; fins and ledges use the same model with the rail folded away
const FRAME = () =>
  model((b) => {
    b.ink([1, 1, 1], 0).box(0, 0, 0, 1, 1, 1);
    b.quad(b.P(-0.5, 0, -0.5), b.P(0.5, 0, -0.5), b.P(0.5, 0, 0.5), b.P(-0.5, 0, 0.5)); // underside
    for (const s of [1, -1]) {
      const z = 0.5 * s;
      b.ink([1, 1, 1], s).quad(b.P(-0.5, 0, z), b.P(0.5, 0, z), b.P(0.5, 1, z), b.P(-0.5, 1, z));
      b.quad(b.P(0.5, 0, z), b.P(-0.5, 0, z), b.P(-0.5, 1, z), b.P(0.5, 1, z));
    }
  });

const dice = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const STEEL = [0.42, 0.44, 0.45],
  IVORY = [0.62, 0.6, 0.53],
  WHITISH = [0.7, 0.71, 0.7],
  PALE_BLUE = [0.3, 0.45, 0.55],
  GREENISH = [0.24, 0.36, 0.3];
// Places things on one roof without letting them stand in each other. Everything is in the tower's own axes, u along, w across.
class Roof {
  constructor(t, part, taken, out, r) {
    [this.u, this.w, this.l, this.d, this.y] = part;
    this.t = t;
    this.out = out;
    this.r = r;
    this.taken = taken.map(([u, w, l, d]) => [u - l / 2 - 0.5, w - d / 2 - 0.5, u + l / 2 + 0.5, w + d / 2 + 0.5]);
  }
  fits(u, w, l, d, edge = 1) {
    if (Math.abs(u - this.u) + l / 2 > this.l / 2 - edge || Math.abs(w - this.w) + d / 2 > this.d / 2 - edge) return false;
    for (const q of this.taken) if (u + l / 2 > q[0] && u - l / 2 < q[2] && w + d / 2 > q[1] && w - d / 2 < q[3]) return false;
    return true;
  }
  spot(l, d, edge = 1, tries = 10) {
    for (let i = 0; i < tries; i++) {
      const u = this.u + (this.r() - 0.5) * (this.l - l - edge * 2),
        w = this.w + (this.r() - 0.5) * (this.d - d - edge * 2);
      if (this.fits(u, w, l, d, edge)) {
        this.taken.push([u - l / 2 - 0.25, w - d / 2 - 0.25, u + l / 2 + 0.25, w + d / 2 + 0.25]);
        return [u, w];
      }
    }
    return null;
  }
  put(name, u, w, y, turn, sx, sy, sz, kind, c) {
    const t = this.t;
    (this.out[name] ??= []).push(
      t.x + t.cs * u + t.sn * w,
      y,
      t.z - t.sn * u + t.cs * w,
      t.ang + turn,
      sx,
      sy,
      sz,
      kind,
      c[0],
      c[1],
      c[2],
      t.seed, // prettier-ignore
    );
  }
  block(kind, u, w, y, l, h, d, c = STEEL) {
    const small_ = kind === 'crate' || kind === 'lamp' || (kind === 'duct' && h < 0.6);
    this.put(small_ ? 'bit' : 'block', u, w, y, 0, l, h, d, BLOCK[kind], c);
  }
}
const some = (r, a) => a[Math.floor(r() * a.length)];
function furnish(t, out) {
  const r = dice(Math.round(t.seed * 1e6) + Math.round(t.x * 7 + t.z * 13)),
    office = t.kind === 4,
    body = rgb(t.col),
    top = Math.max(...t.parts.map((p) => p[4]));
  for (const part of t.parts) {
    const [u, w, l, d, y] = part;
    if (l < 7 || d < 7 || t.wedge) continue;
    const high = y > top - 1,
      over = t.parts.filter((p) => p !== part && p[4] > y),
      R = new Roof(t, part, [...over, ...(high ? t.plant : [])], out, r),
      free = l * d - R.taken.reduce((s, q) => s + Math.max(0, Math.min(q[2], u + l / 2) - Math.max(q[0], u - l / 2)) * Math.max(0, Math.min(q[3], w + d / 2) - Math.max(q[1], w - d / 2)), 0); // prettier-ignore
    if (free < 30) continue;
    // the parapet seen from inside
    const cope = body.map((q) => q * 0.92);
    for (const s of [1, -1]) {
      R.put('edge', u, w + s * (d / 2 - 0.13), y, 0, l, 1.32, 0.26, BLOCK.concrete, cope);
      R.put('edge', u + s * (l / 2 - 0.13), w, y, 0, 0.26, 1.32, d - 0.5, BLOCK.concrete, cope);
    }
    // a terrace on a setback: pool, timber deck, palms
    if (!high && !office && free > 90 && r() < 0.75) {
      const p = R.spot(Math.min(12, l * 0.4), Math.min(4.5, d * 0.35), 1.6, 20);
      if (p) {
        const pl = Math.min(12, l * 0.4),
          pd = Math.min(4.5, d * 0.35);
        R.block('deck', p[0], p[1], y, pl + 1.6, 0.22, pd + 1.6, [0.3, 0.2, 0.12]);
        R.block('water', p[0], p[1], y, pl, 0.26, pd, [0.05, 0.3, 0.36]);
      }
      for (let i = 0, n = 5 + free / 40; i < n; i++) {
        const q = R.spot(1.2, 1.2, 0.7);
        if (!q) break;
        const h = 3 + r() * 4;
        if (r() < 0.4) R.put('palm', ...q, y, r() * 6, h, h, h, 0, [0.06, 0.12, 0.03]);
        else
          R.put('bush', ...q, y, r() * 6, 1.2 + r(), 0.9 + r() * 1.2, 1.2 + r(), 0, [0.05 + r() * 0.03, 0.1 + r() * 0.05, 0.03]);
      }
      continue;
    }
    if (high && t.H > 90 && Math.min(l, d) > 15 && !t.plant.some((p) => Math.min(p[2], p[3]) > 9) && r() < 0.5) {
      const p = R.spot(13, 13, 0.5, 16);
      if (p) R.put('pad', ...p, y, 0, 6.8, 3.4, 6.8, 0, body);
    }
    // heavy plant first
    if (office || r() < 0.25) {
      const n = Math.min(7, 2 + Math.floor((free / 110) * (0.6 + r()))),
        c = some(r, [IVORY, WHITISH, STEEL, GREENISH]),
        across = d > l || r() < 0.3,
        L = across ? 3.3 : n * 3.3,
        W = across ? n * 3.3 : 3.3;
      const p = R.spot(L, W, 1.2, 24);
      if (p) {
        const k = 0.8 + r() * 0.35;
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * 3.3;
          R.put('cool', p[0] + (across ? 0 : o), p[1] + (across ? o : 0), y, 0, 1, k, 1, 0, c);
        }
        R.block('duct', p[0] + (across ? 1.9 : 0), p[1] + (across ? 0 : 1.9), y + 0.5, across ? 0.36 : L + 2, 0.36, across ? W + 2 : 0.36, [0.16, 0.3, 0.24]); // prettier-ignore
        if (r() < 0.4)
          for (const s of [1, -1]) {
            R.block('screen', p[0], p[1] + s * (W / 2 + 0.9), y, L + 1.9, 3.6, 0.12, body);
            R.block('screen', p[0] + s * (L / 2 + 0.9), p[1], y, 0.12, 3.6, W + 1.9, body);
          }
      }
    }
    for (let i = 0, n = office ? 1 + free / 110 : 1 + free / 80; i < n && i < 5; i++) {
      const m = 1 + Math.floor(r() * 4),
        p = R.spot(m * 2.7, 1.6, 1);
      if (!p) break;
      for (let j = 0; j < m; j++)
        R.put('chill', p[0] + (j - (m - 1) / 2) * 2.7, p[1], y, 0, 1, 0.8 + r() * 0.5, 1, 0, some(r, [WHITISH, IVORY]));
    }
    if (!office || r() < 0.4) {
      const m = 2 + Math.floor(r() * 3),
        k = 0.9 + r() * 0.5,
        c = some(r, [STEEL, WHITISH, PALE_BLUE, IVORY]),
        p = R.spot(m * 2.4 * k, 2.4 * k, 0.8);
      if (p)
        for (let j = 0; j < m; j++)
          R.put('tank', p[0] + (j - (m - 1) / 2) * 2.3 * k, p[1], y, r() * 6, k, 0.8 + r() * 0.4, k, 0, c);
    }
    // ducts and pipes run between them
    for (let i = 0, n = 3 + free / 60; i < n && i < 13; i++) {
      const along = r() < 0.6,
        len = (along ? l : d) * (0.2 + r() * 0.45),
        fat = r() < 0.5 ? 0.9 : 0.35,
        p = R.spot(along ? len : fat, along ? fat : len, 1);
      if (p) R.block('duct', ...p, y + 0.35, along ? len : fat, fat * 0.8, along ? fat : len, fat > 0.5 ? STEEL : some(r, [[0.45, 0.1, 0.06], [0.16, 0.3, 0.24], STEEL])); // prettier-ignore
    }
    for (let i = 0, n = 4 + free / 32; i < n && i < 24; i++) {
      const s = 0.6 + r() * 1.5,
        p = R.spot(s, s, 0.8);
      if (p)
        R.block(
          'crate',
          ...p,
          y,
          s,
          0.5 + r() * 1.4,
          s * (0.6 + r() * 0.4),
          some(r, [STEEL, WHITISH, IVORY, [0.2, 0.2, 0.2], [0.34, 0.3, 0.24]]),
        );
    }
    if (high && r() < 0.18 && free > 120) {
      const p = R.spot(9, 5, 1.4, 14);
      if (p) for (let j = 0; j < 3; j++) R.block('solar', p[0], p[1] + (j - 1) * 1.7, y + 0.5, 9, 0.5, 1.2, [0.03, 0.045, 0.09]);
    }
    if (r() < 0.45)
      for (let i = 0, n = 1 + r() * 3; i < n; i++) {
        const k = 0.7 + r() * 0.9,
          p = R.spot(k * 2, k * 2, 0.8);
        if (p) R.put('dish', ...p, y, -t.ang + Math.PI * 0.35 + r() * 0.3, k, k, k, 0, WHITISH);
      }
    if (r() < 0.4)
      for (let i = 0, n = 1 + r() * 3; i < n; i++)
        R.put(
          'aerial',
          u + (r() < 0.5 ? 1 : -1) * (l / 2 - 0.7),
          w + (r() - 0.5) * (d - 2),
          y,
          r() * 6,
          1,
          0.9 + r() * 0.5,
          1,
          0,
          WHITISH,
        );
    if (high && t.H > 60 && (office || t.style > 5) && r() < 0.55) {
      const s = r() < 0.5 ? 1 : -1;
      if (R.fits(u + s * (l / 2 - 3), w, 4, 2.4, 0.2))
        R.put('crane', u + s * (l / 2 - 3), w, y, s > 0 ? 0 : Math.PI, 1, 1, 1, 0, some(r, [IVORY, WHITISH, body]));
    }
    // the light over the stair door
    const door = R.spot(0.4, 0.4, 0.6);
    if (door) R.block('lamp', ...door, y + 2.2, 0.35, 0.16, 0.35, r() < 0.5 ? [1, 0.8, 0.5] : [0.85, 1, 0.95]);
  }
  const p = t.plant[1] || t.plant[0];
  if (p) {
    const R = new Roof(t, p, [], out, r);
    if (t.mast) R.put('mast', p[0], p[1], p[4], r() * 6, 1 + t.mast * 0.05, t.mast, 1 + t.mast * 0.05, 0, WHITISH);
    else if (r() < 0.4) R.put('aerial', p[0], p[1], p[4], r() * 6, 1, 1.1, 1, 0, WHITISH);
    const q = t.plant[0];
    if (t.H > 90 && Math.min(q[2], q[3]) > 11 && !t.mast && t.plant.length < 2)
      R.put('pad', q[0], q[1], q[4], 0, 6.6, 1.5, 6.6, 0, body);
    for (let i = 0; i < 3; i++) {
      const s = R.spot(1.6, 1.2, 0.4);
      if (s) R.block('crate', ...s, p[4], 1.2, 0.8 + r(), 1, STEEL);
    }
  }
}
// Ordinary middle-height blocks: a stair head, tanks, condensers, pipes. R is the roof, area its size in square metres.
function modest(R, area, H, kind, r, stairs) {
  const big = Math.min(7, area / 260),
    { l, d } = R;
  if (stairs)
    for (let i = 0; i < 1 + (area > 900); i++) {
      const p = R.spot(4.6, 3.4, 0.6, 16);
      if (!p) break;
      const c = some(r, [[0.5, 0.48, 0.44], [0.62, 0.6, 0.55], [0.4, 0.4, 0.39]]); // prettier-ignore
      R.block('concrete', ...p, H, 4.6, 2.7, 3.4, c);
      R.block('concrete', ...p, H + 2.7, 5, 0.16, 3.8, c);
      if (r() < 0.6) R.put('tank', ...p, H + 2.86, r() * 6, 0.8, 0.8, 0.8, 0, some(r, [STEEL, WHITISH, PALE_BLUE]));
    }
  if (r() < 0.7) {
    const m = 1 + Math.floor(r() * 3),
      k = 0.75 + r() * 0.4,
      c = some(r, [STEEL, WHITISH, PALE_BLUE, IVORY]),
      p = R.spot(m * 2.4 * k, 2.4 * k, 0.6);
    if (p)
      for (let j = 0; j < m; j++)
        R.put('tank', p[0] + (j - (m - 1) / 2) * 2.3 * k, p[1], H, r() * 6, k, 0.8 + r() * 0.3, k, 0, c);
  }
  for (let i = 0; i < 1 + big * 0.45; i++) {
    const m = 1 + Math.floor(r() * 3),
      p = R.spot(m * 2.7, 1.6, 0.8);
    if (p)
      for (let j = 0; j < m; j++)
        R.put('chill', p[0] + (j - (m - 1) / 2) * 2.7, p[1], H, 0, 1, 0.8 + r() * 0.4, 1, 0, some(r, [WHITISH, IVORY]));
  }
  for (let i = 0; i < 2 + big; i++) {
    const along = r() < 0.6,
      len = Math.min(24, (along ? l : d) * (0.15 + r() * 0.35)),
      p = R.spot(along ? len : 0.5, along ? 0.5 : len, 0.8);
    if (p) R.block('duct', ...p, H + 0.3, along ? len : 0.5, 0.45, along ? 0.5 : len);
  }
  for (let i = 0; i < 2 + big * 1.6; i++) {
    const w = 0.7 + r() * 1.6,
      p = R.spot(w, w, 0.7);
    if (p)
      R.block('crate', ...p, H, w, 0.5 + r() * 1.1, w * (0.5 + r() * 0.5), some(r, [STEEL, WHITISH, IVORY, [0.34, 0.3, 0.24]]));
  }
  if (kind === 6 && area > 900) {
    const n = 2 + Math.floor(r() * 4),
      p = R.spot(n * 3.3, 3.4, 1.5);
    if (p) for (let j = 0; j < n; j++) R.put('cool', p[0] + (j - (n - 1) / 2) * 3.3, p[1], H, 0, 1, 0.9, 1, 0, IVORY);
  }
  if (r() < 0.16) {
    const p = R.spot(9, 5, 1);
    if (p) for (let j = 0; j < 3; j++) R.block('solar', p[0], p[1] + (j - 1) * 1.7, H + 0.4, 9, 0.4, 1.2, [0.03, 0.045, 0.09]);
  }
}
function boxed(q, out) {
  const [x, z, ang, L, W, H, kind, seed] = q,
    t = { x, z, ang, cs: Math.cos(ang), sn: Math.sin(ang), seed },
    r = dice(Math.round(x * 31 + z * 17));
  modest(new Roof(t, [0, 0, L, W, H], [[0, 0, Math.min(L * 0.3, 9), Math.min(W * 0.42, 7)]], out, r), L * W, H, kind, r);
}
// Buildings drawn from their true outline come as a run of walls, four points each, then the roof: its points, its triangles.
function* traced(D) {
  if (!D.poly) return;
  const { p, n, a, i: I } = D.poly,
    N = p.length / 3;
  for (let v = 0, t = 0; v < N;) {
    const w0 = v;
    while (v < N && n[v * 3 + 1] < 0.5) v += 4;
    const r0 = v;
    while (v < N && n[v * 3 + 1] > 0.5) v++;
    while (t < I.length && I[t] < r0) t += 3;
    const t0 = t;
    let area = 0;
    for (; t < I.length && I[t] < v; t += 3) {
      const [i, j, k] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
      area += Math.abs((p[j] - p[i]) * (p[k + 2] - p[i + 2]) - (p[k] - p[i]) * (p[j + 2] - p[i + 2])) / 2;
    }
    const H = a[r0 * 5 + 4],
      q = a[r0 * 5 + 3],
      kind = Math.floor(q);
    // shophouses and the lowest blocks are dressed with the rest of the low city
    if (area > 130 && ((kind === 2 && H > 13) || ((kind === 3 || kind === 4 || kind === 6) && H > 9)))
      yield { w0, r0, t0, t1: t, area, H, kind, seed: q - kind };
  }
}
// a roof of any outline: things stand square to its longest wall, all four corners on solid roof
class Outline extends Roof {
  constructor(t, tri, out, r, H) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; // prettier-ignore
    for (let i = 0; i < tri.length; i += 2) {
      a = Math.min(a, tri[i]), c = Math.max(c, tri[i]), b = Math.min(b, tri[i + 1]), d = Math.max(d, tri[i + 1]); // prettier-ignore
    }
    super(t, [(a + c) / 2, (b + d) / 2, c - a, d - b, H], [], out, r);
    this.tri = tri;
  }
  on(u, w) {
    const T = this.tri;
    for (let i = 0; i < T.length; i += 6) {
      const e = (j, k) => (T[i + k] - T[i + j]) * (w - T[i + j + 1]) - (T[i + k + 1] - T[i + j + 1]) * (u - T[i + j]),
        x = e(0, 2),
        y = e(2, 4),
        z = e(4, 0);
      if ((x >= 0 && y >= 0 && z >= 0) || (x <= 0 && y <= 0 && z <= 0)) return true;
    }
    return false;
  }
  fits(u, w, l, d, edge = 1) {
    const a = l / 2 + edge,
      b = d / 2 + edge;
    return super.fits(u, w, l, d, 0) && this.on(u, w) && this.on(u - a, w - b) && this.on(u + a, w - b) && this.on(u - a, w + b) && this.on(u + a, w + b); // prettier-ignore
  }
}
function outlined(q, { p, i: I }, mid, out) {
  const r = dice(Math.round(q.seed * 1e6) + q.r0),
    cope = some(r, [[0.55, 0.53, 0.49], [0.64, 0.63, 0.6], [0.44, 0.43, 0.41]]), // prettier-ignore
    walls = [];
  let best = 0,
    ang = 0;
  for (let v = q.w0; v < q.r0; v += 4) {
    const dx = p[v * 3 + 6] - p[v * 3],
      dz = p[v * 3 + 8] - p[v * 3 + 2],
      len = Math.hypot(dx, dz),
      a = Math.atan2(-dz, dx);
    if (len > best) [best, ang] = [len, a];
    if (len > 1.2) walls.push([(p[v * 3] + p[v * 3 + 6]) / 2, (p[v * 3 + 2] + p[v * 3 + 8]) / 2, len, a]);
  }
  if (walls.length < 60)
    for (const [x, z, len, a] of walls)
      (out.edge ??= []).push(mid.x + x, q.H, mid.z + z, a, len + 0.12, 1.05, 0.24, BLOCK.concrete, ...cope, q.seed);
  const t = { x: mid.x, z: mid.z, ang, cs: Math.cos(ang), sn: Math.sin(ang), seed: q.seed },
    tri = [];
  for (let k = q.t0; k < q.t1; k++) {
    const x = p[I[k] * 3],
      z = p[I[k] * 3 + 2];
    tri.push(t.cs * x - t.sn * z, t.sn * x + t.cs * z);
  }
  modest(new Outline(t, tri, out, r, q.H), q.area, q.H, q.kind, r, true);
}

// ---- walls with depth ----
const F = Math.fround,
  fr = (v) => F(v - Math.floor(v)),
  h11 = (p) => {
    p = fr(F(F(p) * F(0.1031)));
    p = F(p * F(p + F(33.33)));
    p = F(p * F(p + p));
    return fr(p);
  },
  mix = (a, b, t) => a + (b - a) * t;
const KIND = { plain: 0, solid: 1, glass: 2, metal: 3 };
function walls(t, out) {
  if (t.wedge) return;
  const { seed: s, kind: k, style } = t,
    s2 = h11(s * 91.7 + k),
    s3 = h11(s * 57.3 + 3),
    c = rgb(t.col),
    row = (u, w, y, l, h, d, kind, m = 1) =>
      out.push(t.x + t.cs * u + t.sn * w, y, t.z - t.sn * u + t.cs * w, t.ang, l, h, d, kind, c[0] * m, c[1] * m, c[2] * m, s);
  for (const [u, w, l, d, h] of t.parts) {
    if (l < 6 || d < 6) continue;
    if (k === 3) {
      const fh = mix(3.0, 3.25, s2),
        want = style > 5.5 ? mix(2.6, 3.4, s3) : mix(3.2, 4.3, s3),
        nb = Math.max(1, Math.floor(l / want + 0.5)),
        bw = l / nb,
        first = Math.max(Math.ceil((t.base + 3) / fh), t.base < 0.1 && t.H > 45 ? 3 + Math.floor(s2 * 5) : 2),
        n = Math.floor(h / fh),
        at = (j, wide) => u + Math.max((wide - l) / 2 + 0.02, Math.min((l - wide) / 2 - 0.02, j * bw - l / 2));
      if (style === 2) {
        for (let i = first; i <= n; i++)
          row(u, w, i * fh - 0.16, l, i < n ? 1.05 : 0.2, d + 3, i < n ? (s3 > 0.6 ? KIND.solid : KIND.glass) : 0);
        for (let j = 0; j <= nb; j += 2) row(at(j, 0.18), w, first * fh, 0.18, (n - first) * fh, d + 2.8, 0, 0.94);
      } else if (style === 3) {
        for (let j = 0; j <= nb; j += 2) row(at(j, 0.62), w, t.base, 0.62, h - t.base - 0.02, d + 0.7, 0, 1.1);
        for (let i = 10; i < n; i += 10) if (i > first) row(u, w, i * fh - 0.1, l + 1, 0.5, d + 1, 0, 1.12);
      } else if (style === 5) for (let i = first; i < n; i++) row(u, w, i * fh - 0.1, l + 0.1, 0.13, d + 1, 0);
      else if (style === 6) for (let i = first; i < n; i++) row(u, w, i * fh - 0.1, l + 1.7, 1.05, d + 1.7, KIND.glass);
      else if (style === 7) for (let j = 0; j <= nb; j++) row(at(j, 0.1), w, first * fh, 0.1, h - first * fh, d + 1, KIND.metal);
      else if (style === 1) for (let i = first; i < n; i++) row(u, w, i * fh - 0.13, l + 0.02, 0.16, d + 0.36, 0, 1.04);
    } else {
      const fh = mix(3.8, 4.3, s3),
        want = mix(1.25, 1.75, s2),
        n = Math.floor(h / fh),
        first = Math.max(2, Math.ceil((t.base + 1) / fh)),
        sides = (step, wide, deep, m, kind) => {
          for (const [len, dep, turned] of [
            [l, d, 0],
            [d, l, 1],
          ]) {
            const np = Math.max(1, Math.floor(len / want + 0.5)),
              pw = len / np;
            for (let j = 0; j <= np; j += step) {
              const e = (len - wide * pw) / 2 - 0.02, // corner fins step in, or their flank would cover the next face
                o = Math.max(-e, Math.min(e, -len / 2 + j * pw));
              if (turned) row(u, w - o, first * fh, dep + deep * 2, h - first * fh, wide * pw, kind, m);
              else row(u + o, w, first * fh, wide * pw, h - first * fh, dep + deep * 2, kind, m);
            }
          }
        };
      if (style === 1) sides(2 + Math.floor(s3 * 4), 0.1, 0.16, 1, KIND.metal);
      else if (style === 2)
        for (let i = first; i < n; i++) row(u, w, (i - 0.03) * fh, l + 0.6, (mix(0.36, 0.5, s) + 0.03) * fh, d + 0.6, 0);
      else if (style === 3) sides(4 + Math.floor(s3 * 3), 0.64, 0.4, 1, 0);
      else if (style === 4) sides(1 + Math.floor(s3 * 2), 0.09, 0.5, 1, KIND.metal);
      else if (style === 6 && s <= 0.8)
        for (let i = first * 3; i < n * 3; i++) row(u, w, (i / 3) * fh, l + 1.1, 0.07, d + 1.1, KIND.metal);
      else if (style === 7) for (let i = 6; i < n; i += 6) if (i > first) row(u, w, i * fh, l + 0.8, 0.4, d + 0.8, 0, 1.15);
    }
  }
}

// ---- which cells are near enough to be furnished ----
let wait = 0; // frames until the next look round
const info = new WeakMap(), // cell -> { towers, blocks }
  done = new Map(); // cell key -> what has been built: 1 roofs, 2 walls too
hooks.cell.push((cell, D) => {
  const mid = [];
  for (const q of boxes(cell, D))
    if (
      q.H > 13 &&
      q.base < 0.1 &&
      (q.kind === 2 || q.kind === 6 || ((q.kind === 3 || q.kind === 4) && q.H < 36)) &&
      q.W > 9 &&
      q.L * q.W > 150
    )
      mid.push([q.x, q.z, q.ang, q.L, q.W, q.H, q.kind, q.seed]);
  cell.towers = D.towers || []; // see shape() in massing.js; other parts may read it
  wait = 0; // look again at the next frame
  info.set(cell, { towers: cell.towers, mid, traced: [...traced(D)], D });
});
hooks.drop.push((cell) => clear(cell.key));
function clear(key) {
  if (!done.delete(key)) return;
  for (const n in kit) kit[n].drop(key);
  frames.drop(key);
}
// done in small jobs, a few towers at a time, then handed over in one go
function build(cell, lv) {
  const q = info.get(cell),
    out = {},
    w = [],
    jobs = [];
  if (!q) return;
  for (let i = 0; i < q.towers.length; i += 12) {
    const part = q.towers.slice(i, i + 12);
    jobs.push(() => part.forEach((t) => furnish(t, out)));
    if (lv >= 2) jobs.push(() => part.forEach((t) => walls(t, w)));
  }
  for (let i = 0; i < q.mid.length; i += 40) jobs.push(() => q.mid.slice(i, i + 40).forEach((m) => boxed(m, out)));
  for (let i = 0; i < q.traced.length; i += 15)
    jobs.push(() => q.traced.slice(i, i + 15).forEach((m) => outlined(m, q.D.poly, cell.mid, out)));
  jobs.push(() => {
    if (!cells.has(cell.key) || !done.has(cell.key)) return;
    for (const n in out) kit[n]?.set(cell.key, new Float32Array(out[n]));
    if (lv >= 2) frames.set(cell.key, new Float32Array(w));
  });
  jobs.forEach(later);
}
export function update(dt, eye) {
  if (!frames) return;
  if ((wait -= 1) > 0) return;
  wait = 12; // frames
  for (const c of cells.values()) {
    const d = Math.hypot(Math.max(0, Math.abs(c.mid.x - eye.x) - 625), eye.y * 0.5, Math.max(0, Math.abs(c.mid.z - eye.z) - 625)),
      lv = d < WALLS + 250 ? 2 : d < REACH + 300 ? 1 : 0,
      has = done.get(c.key) || 0;
    if (lv > has && c.full) {
      done.set(c.key, lv);
      build(c, lv);
    } else if (has && d > REACH + 900) clear(c.key);
  }
}
