// What the buildings of this block share: a grid laid over each building, pitched and canopy roofs, rims, solar fields, parked cars.
import { model } from '../../props.js';
const { cos, sin, PI, min, max, hypot, round, sqrt } = Math;
// A building's own grid: u metres east and w metres south of its north-west corner, turned by a.
// Outlines made here run SW, SE, NE, NW, so edge 0 is the south wall, 1 east, 2 north, 3 west.
export function frame(x, y, L, W, a = 0) {
  const c = cos(a),
    s = sin(a),
    at = (u, w) => [x + u * c + w * s, y + u * s - w * c];
  return {
    a,
    L,
    W,
    at,
    mid: at(L / 2, W / 2),
    sub: (u, w, l, d) => [at(u, w + d), at(u + l, w + d), at(u + l, w), at(u, w)],
    in: (u, w, l, d) => frame(...at(u, w), l, d, a),
    all: [at(0, W), at(L, W), at(L, 0), at(0, 0)],
  };
}
// the same grid laid over a mapped outline; grow: metres added all round
export function frameOf(k, P, grow = 0) {
  let { x, y, L, W, a } = k.U.box(P);
  a = ((((a + PI / 2) % PI) + PI) % PI) - PI / 2;
  if (Math.abs(a) > PI / 4) [L, W, a] = [W, L, a - Math.sign(a) * (PI / 2)];
  L += grow * 2;
  W += grow * 2;
  const c = cos(a),
    s = sin(a);
  return frame(x - (L / 2) * c - (W / 2) * s, y - (L / 2) * s + (W / 2) * c, L, W, a);
}
export const S = 0,
  EA = 1,
  N = 2,
  WE = 3;
// Pitched roof over a frame. ns: ridge runs north-south; hip: 0 gabled .. 1 hipped; caps: pale mortar on ridges and hips, as the photos show;
// mat 'sheet' is drawn by the wall shader (standing seams, a little rust), everything else by the solids
export function pitched(k, f, eave, rise, o = {}) {
  const { ns = false, hip = 1, over = 0.9, color = 0x9a4a2c, mat = 'tile', caps = 0xd8cbb8, gable = 0xe6dfd0, rust = 0.3 } = o,
    H = k.H,
    [L, W] = ns ? [f.W, f.L] : [f.L, f.W],
    l = L / 2 + over,
    w = W / 2 + over,
    e = hip ? max(0, l - w * hip) : l,
    a = f.a + (ns ? PI / 2 : 0),
    sheet = mat === 'sheet';
  if (sheet) {
    const st = k.style({ name: 'sheet-' + color.toString(16) + '-' + rust, from: 'roof-sheet', wall: color, dirt: rust }),
      [x, y] = f.mid,
      c = cos(a),
      s = sin(a),
      at = (p, q, h) => [x + p * c + q * s, y + p * s - q * c, eave + h],
      go = (f, L) => k.surface(f, 1, 1, st, { L, y0: eave, H: rise, blank: true, up: true });
    for (const t of [-1, 1]) {
      go((u, r) => at(-t * (1 - 2 * u) * (l + (e - l) * r), t * w * (1 - r), rise * r), 2 * l);
      if (hip) go((u, r) => at(t * (l + (e - l) * r), t * w * (1 - 2 * u) * (1 - r), rise * r), 2 * w);
    }
  }
  k.solid((b) => {
    const s = hypot(w, rise),
      U = (x0, x1, a, c) => [[x0, 0], [x1, 0], [c, s], [a, s]]; // prettier-ignore
    b.at(...f.mid, a, eave).ink(color, H[mat]);
    if (!sheet) {
      b.quad(b.P(-l, 0, w), b.P(l, 0, w), b.P(e, rise, 0), b.P(-e, rise, 0), null, U(-l, l, -e, e));
      b.quad(b.P(l, 0, -w), b.P(-l, 0, -w), b.P(-e, rise, 0), b.P(e, rise, 0), null, U(-l, l, -e, e));
    }
    for (const t of [-1, 1])
      if (!hip) {
        b.ink(gable, H.plain);
        b.tri(b.P(t * (l - over), 0, t * w * 0.93), b.P(t * (l - over), 0, -t * w * 0.93), b.P(t * (l - over), rise * 0.95, 0));
        b.ink(color, H[mat]);
      } else if (!sheet) {
        b.tri(b.P(t * l, 0, t * w), b.P(t * l, 0, -t * w), b.P(t * e, rise, 0), null, [[-w, 0], [w, 0], [0, s]]); // prettier-ignore
      }
    b.ink(0xd8d2c4, H.plain).quad(b.P(-l, -0.03, -w), b.P(l, -0.03, -w), b.P(l, -0.03, w), b.P(-l, -0.03, w));
    b.ink(o.fascia ?? 0x8a8478, H.steel);
    for (const t of [-1, 1]) b.box(0, -0.14, t * w, 2 * l, 0.16, 0.12);
    for (const t of [-1, 1]) if (hip) b.box(t * l, -0.14, 0, 0.12, 0.16, 2 * w);
    if (caps) {
      b.ink(caps, H.plain).rod([-e, rise, 0], [e, rise, 0], 0.17, 0.17, 4);
      for (const t of [-1, 1]) for (const q of [-1, 1]) b.rod([t * l, 0.02, q * w], [t * e, rise, 0], 0.13, 0.13, 4);
    }
  });
}
// white metal plant house with a clean pale roof and two fans on it
export function cabin(k, f, u, w, l, d, h, H, style = 'cabin') {
  k.tower(f.sub(u, w, l, d), h, h + H, style, {
    up: true,
    roof: { program: 'none', parapet: 0.2, thick: 0.15, surface: 'roof-white', beacons: false },
  });
  const n = max(1, round(l / 7));
  for (let i = 0; i < n; i++)
    k.part('mushroom', ...f.at(u + (l * (i + 0.5)) / n, w + d * (i % 2 ? 0.35 : 0.65)), h + H - 0.2, { s: 1.4 });
}
// body and roof of a small pitched building
export function lodge(k, f, eave, rise, style, o = {}) {
  k.tower(f.all, o.y0 ?? 0, eave, style, { seed: o.seed, tint: o.tint, up: o.up, roof: false });
  pitched(k, f, eave - 0.05, rise, o);
}
// tables of solar modules standing in rows; f: the frame they fill
export function solarField(k, f, h, { rows = round(f.W / 2.6), cols = 1, tilt = 0.35, gap = 0.5, ns = false } = {}) {
  k.solid((b) => {
    const [L, W] = ns ? [f.W, f.L] : [f.L, f.W],
      p = W / rows,
      l = L / cols;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        b.at(...f.mid, f.a + (ns ? PI / 2 : 0), h);
        b.move((j + 0.5) * l - L / 2, 0.35, (i + 0.5) * p - W / 2);
        const x = (l - gap) / 2,
          z = p * 0.43;
        b.ink(0x15202e, k.H.solar);
        b.quad(b.P(-x, 0, z), b.P(x, 0, z), b.P(x, tilt, -z), b.P(-x, tilt, -z), null, [[0, 0], [2 * x, 0], [2 * x, 2 * z], [0, 2 * z]]); // prettier-ignore
        b.ink(0x8a9296, k.H.steel)
          .box(0, -0.35, -z * 0.6, 2 * x, 0.12, 0.08)
          .box(0, -0.35, z * 0.6, 2 * x, 0.12, 0.08);
      }
  });
}
// flat canopy on posts
export function canopy(k, f, h, { color = 0xe6e6e0, thick = 0.35, posts = 6, mat = 'white', under = true } = {}) {
  k.solid((b) => {
    b.at(...f.mid, f.a, 0)
      .ink(color, k.H[mat])
      .box(0, h - thick, 0, f.L, thick, f.W);
    b.ink(0x9aa0a2, k.H.steel);
    const nx = max(1, round(f.L / posts)),
      nz = f.W > 5 ? 2 : 1;
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j < nz; j++)
        b.box((i / nx - 0.5) * (f.L - 0.8), 0, nz > 1 ? (j - 0.5) * (f.W - 0.8) : 0, 0.2, h - thick, 0.2);
  });
  if (under) for (let u = 3; u < f.L; u += 6) k.lamp(...f.at(u, f.W / 2), h - thick - 0.1, { color: 0xfff0d8, size: 0.16 });
  if (under && h < 7) k.glow(...f.mid, max(f.L, f.W) * 0.5, 0xffe2b8, 0.7);
}
// a horizontal slab that stands out from a wall between two points, for ledges and sunshades
export function ledge(k, p, q, h, { out = 1, thick = 0.4, color = 0xe8e6de, mat = 'white', back = 0.2 } = {}) {
  k.solid((b) => {
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      l = hypot(q[0] - p[0], q[1] - p[1]);
    b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, h).ink(color, k.H[mat]);
    b.box(0, 0, (out - back) / 2, l, thick, out + back);
  });
}
// a point part-way along an edge of an outline
export const along = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
// parked cars, one model in many colours: u along the bays, w at right angles to them
const PAINT = [0xe8e8e4, 0xe8e8e4, 0xd8d8d6, 0xb9bdc0, 0x8f9498, 0x3a3d42, 0x24262a, 0x24262a, 0x7a2522, 0x2c3f5e, 0xc9b98a];
export function parked(k) {
  k.prop(
    'parked car',
    (b) => {
      const H = k.H;
      for (const x of [-1.36, 1.34]) for (const z of [-0.74, 0.74]) b.ink(0x141517, H.plain).rod([x, 0.31, z - 0.11], [x, 0.31, z + 0.11], 0.32, 0.32, 8).ink(0x9a9ea0, H.steel).rod([x, 0.31, z + Math.sign(z) * 0.1], [x, 0.31, z + Math.sign(z) * 0.12], 0.3, 0.02, 8); // prettier-ignore
      // side view of body and cabin: [along, lower edge, upper edge, half width below, above]
      const shell = (c, m, R) => {
        b.ink(c, m);
        for (let i = 1; i < R.length; i++) {
          const [x, l, h, w, v] = R[i - 1],
            [X, l1, h1, w1, v1] = R[i];
          for (const s of [-1, 1]) b.quad(b.P(x, l, s * w), b.P(X, l1, s * w1), b.P(X, h1, s * v1), b.P(x, h, s * v));
          b.quad(b.P(x, h, v), b.P(X, h1, v1), b.P(X, h1, -v1), b.P(x, h, -v));
        }
      };
      shell(0xffffff, H.steel, [[-2.22, 0.36, 0.5, 0.7, 0.66], [-2.16, 0.3, 0.88, 0.8, 0.74], [-1.5, 0.24, 0.94, 0.89, 0.82], [1, 0.24, 0.92, 0.89, 0.82], [2.02, 0.28, 0.74, 0.84, 0.74], [2.24, 0.34, 0.5, 0.7, 0.62]]); // prettier-ignore
      shell(0x10161a, H.mirror, [[-2.02, 0.86, 0.9, 0.7, 0.68], [-1.35, 0.86, 1.4, 0.8, 0.6], [0.1, 0.86, 1.43, 0.8, 0.62], [1.08, 0.86, 0.9, 0.78, 0.74]]); // prettier-ignore
      b.ink(0xffffff, H.steel).box(-0.62, 1.4, 0, 1.36, 0.05, 1.2, 0.94);
      for (const z of [-0.56, 0.56])
        b.ink(0x8a1a14, H.plain).box(-2.2, 0.62, z, 0.06, 0.14, 0.34).ink(0xe8ecec, H.plain).box(2.13, 0.55, z, 0.12, 0.12, 0.34);
    },
    {
      range: 1300,
      max: 1500,
      near: 90,
      shade: 'box',
      far: model((b) => {
        b.ink(0xffffff, k.H.steel).box(0, 0.24, 0, 4.4, 0.66, 1.74, 0.96);
        b.ink(0x12181c, k.H.mirror).box(-0.45, 0.88, 0, 2.7, 0.5, 1.56, 0.72);
        b.ink(0xffffff, k.H.steel).box(-0.6, 1.36, 0, 1.4, 0.06, 1.14);
      }),
    },
  );
  const r = k.U.rnd(41);
  return (f, h, { bays = 2.5, rows = [[0, 1]], full = 0.86 } = {}) => {
    for (const [w, dir] of rows)
      for (let u = 1.3; u < f.L - 1; u += bays)
        if (r.is(full))
          k.part('parked car', ...f.at(u, w + 2.5 + r.in(-0.25, 0.25)), h, { a: f.a + (PI / 2) * dir + r.in(-0.03, 0.03), color: r.pick(PAINT) }); // prettier-ignore
  };
}
export { cos, sin, PI, min, max, hypot, round, sqrt };

// Thai redented square: corners folded inward in k steps of d (outline for loft, clockwise seen from above like the round ones)
export function stepped(k = 2, d = 0.13) {
  const q = [],
    o = [];
  for (let i = 0; i <= k; i++) {
    q.push([1 - d * i, 1 - d * (k - i)]);
    if (i < k) q.push([1 - d * (i + 1), 1 - d * (k - i)]);
  }
  for (let r = 0; r < 4; r++) for (const [x, z] of q) o.push([[x, z], [-z, x], [-x, -z], [z, -x]][r]); // prettier-ignore
  return o.reverse();
}
// line of light along a roof edge, after dark only
export function strip(k, pts, h, color, { closed = false, high = 0.22, wide = 0.12 } = {}) {
  k.solid((b) => {
    b.ink(color, k.H.neon);
    for (let i = closed ? 0 : 1; i < pts.length; i++) {
      const p = pts[(i || pts.length) - 1],
        q = pts[i];
      b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]), h).box(0, 0, 0, hypot(q[0] - p[0], q[1] - p[1]), high, wide); // prettier-ignore
    }
  });
}
// lamps of open galleries: a thin line of light under every floor along a wall, after dark only
export function galleries(k, pts, y0, floors, floor, { color = 0xffe3b8, high = 0.14 } = {}) {
  k.solid((b) => {
    b.ink(color, k.H.neon);
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]],
        l = hypot(q[0] - p[0], q[1] - p[1]);
      b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]), y0);
      for (let f = 0; f < floors; f++) b.quad(b.P(-l / 2, f * floor, 0), b.P(l / 2, f * floor, 0), b.P(l / 2, f * floor + high, 0), b.P(-l / 2, f * floor + high, 0)); // prettier-ignore
    }
  });
}
