// European storeys of the palace: arched ground floors, tall windows between pilasters, cornices, balustrades, hipped slate roofs.
import { P, redent } from './make.js';
import { hipped } from './roof.js';
import { balustrade, steps, WHITE, MARBLE } from './parts.js';
export const CREAM = 0xf0e8d6,
  BUFF = 0xe3d6b6;
const G = 0x1a2228;
// mouldings and pilasters stand a shade paler than the wall behind them
const pale = (c) => [16, 8, 0].reduce((o, s) => o | (Math.round(((c >> s) & 255) * 0.45 + 250 * 0.55 - (s ? 0 : 8)) << s), 0);
// window or door on a wall at depth z facing +z: arch: round head; ped: 1 triangular, 2 curved pediment, 0 flat hood
export function win(m, x, y, z, w, h, { arch = false, ped = -1, c = CREAM, sill = true, shut, lite } = {}) {
  m.push().move(x, y, z);
  const a = w / 2,
    f = w * 0.16,
    k = m.fine && !lite ? 8 : 4;
  m.ink(G, P.glass).quad([-a, 0, 0.03], [a, 0, 0.03], [a, h, 0.03], [-a, h, 0.03]);
  if (arch) {
    const p = Array.from({ length: k + 1 }, (_, i) => [Math.cos((i / k) * Math.PI) * a, h + Math.sin((i / k) * Math.PI) * a]);
    for (let i = 0; i < k; i++) m.face([0, h, 0.03], [p[i][0], p[i][1], 0.03], [p[i + 1][0], p[i + 1][1], 0.03]);
    if (m.fine && !lite) {
      m.ink(c, P.plaster);
      for (let i = 0; i < k; i++) {
        const [q, r] = [p[i], p[i + 1]].map(([X, Y]) => [X * (1 + f / a), h + (Y - h) * (1 + f / a)]);
        m.quad([p[i][0], p[i][1], 0.16], [q[0], q[1], 0.16], [r[0], r[1], 0.16], [p[i + 1][0], p[i + 1][1], 0.16]);
        m.quad(
          [p[i + 1][0], p[i + 1][1], 0.03],
          [p[i][0], p[i][1], 0.03],
          [p[i][0], p[i][1], 0.16],
          [p[i + 1][0], p[i + 1][1], 0.16],
        );
      }
      m.box(0, h + a - 0.05, 0.12, f * 1.4, f * 2.2, 0.26, { sides: 'sew' });
    }
  }
  if (!m.fine) return m.pop();
  if (lite) {
    m.ink(c, P.plaster).box(0, arch ? h + a : h, 0.12, w + 3 * f, 0.2, 0.3, { sides: 's', under: true });
    if (sill) m.box(0, -0.16, 0.1, w + 2 * f, 0.16, 0.24, { sides: 's' });
    if (ped === 1) m.face([-a - f, h + 0.2, 0.14], [a + f, h + 0.2, 0.14], [0, h + 0.2 + a * 0.6, 0.14]);
    return m.pop();
  }
  m.ink(c, P.plaster);
  for (const s of [1, -1]) m.box(s * (a + f / 2), 0, 0.1, f, h, 0.2, { sides: 'sew', open: true });
  if (sill) m.box(0, -0.16, 0.16, w + 3.4 * f, 0.16, 0.36, { sides: 'sew', under: true });
  if (shut)
    for (const s of [1, -1]) m.ink(shut, P.door).quad([s * (a + 0.02) + (s < 0 ? -a * 0.9 : 0), 0, 0.24], [s * (a + 0.02) + (s > 0 ? a * 0.9 : 0), 0, 0.24], [s * (a + 0.02) + (s > 0 ? a * 0.9 : 0), h, 0.24], [s * (a + 0.02) + (s < 0 ? -a * 0.9 : 0), h, 0.24]); // prettier-ignore
  m.ink(c, P.plaster);
  if (ped >= 0 && !arch) {
    const y0 = h + f * 0.6,
      b = a + f * 2;
    m.box(0, h, 0.1, w + 2 * f, f * 0.6, 0.2, { sides: 's' });
    m.box(0, y0, 0.24, 2 * b, 0.16, 0.5, { sides: 'sew', under: true });
    if (ped === 1) {
      m.face([-b, y0 + 0.16, 0.2], [b, y0 + 0.16, 0.2], [0, y0 + 0.16 + b * 0.5, 0.2]);
      for (const s of [1, -1]) m.rod([s * b, y0 + 0.2, 0.28], [0, y0 + 0.2 + b * 0.5, 0.28], 0.1, 0.1, 4);
    }
    if (ped === 2)
      for (let i = 0; i < 5; i++) {
        const t = (j) => [b * Math.cos((j / 5) * Math.PI), y0 + 0.16 + b * 0.42 * Math.sin((j / 5) * Math.PI)],
          [A, B] = [t(i), t(i + 1)];
        m.face([0, y0 + 0.16, 0.2], [...A, 0.2], [...B, 0.2]).rod([...A, 0.28], [...B, 0.28], 0.1, 0.1, 4);
      }
  }
  m.pop();
}
// a stretch of front of width w on the plane z: storeys from the ground; bays n
//   floors  [{ h, win: [width, height, sill], arch, ped, rust, pil }]
export function front(m, x, z, w, n, floors, { c = BUFF, y = 0, skip = [], shut, lite } = {}) {
  let Y = y;
  const t = pale(c);
  floors.forEach((f, i) => {
    const s = w / n,
      wall = (k) => m.quad([x - w / 2, Y, z], [x + w / 2, Y, z], [x + w / 2, Y + f.h, z], [x - w / 2, Y + f.h, z], [[0, 0], [w, 0], [w, f.h], [0, f.h]], w, f.h, k); // prettier-ignore
    if (m.fine) (m.ink(c, f.rust ? P.ashlar : P.plaster, 2), wall(s));
    else (m.ink(c, P.bays, n), wall(f.arch ? 1 : 0));
    for (let k = 0; k < n && m.fine; k++) {
      if (skip.includes(i + ',' + k)) continue;
      const X = x - w / 2 + (k + 0.5) * s;
      win(m, X, Y + f.win[2], z, f.win[0], f.win[1], {
        arch: f.arch,
        ped: f.ped ?? -1,
        c: t,
        sill: f.win[2] > 0.3,
        shut: f.shut ?? shut,
        lite,
      });
    }
    if (f.pil)
      for (let k = 0; k <= n; k++) {
        const X = x - w / 2 + Math.min(w - 0.35, Math.max(0.35, k * s));
        if (!m.fine) continue;
        m.ink(t, P.plaster).box(X, Y, z + 0.1, 0.56, f.h - 0.5, 0.2, { sides: lite ? 's' : 'sew', open: true });
        if (lite) continue;
        m.box(X, Y, z + 0.13, 0.7, 0.35, 0.26, { sides: 'sew' }).box(X, Y + f.h - 0.62, z + 0.14, 0.72, 0.5, 0.28, {
          sides: 'sew',
          under: true,
        });
      }
    Y += f.h;
    // string course or cornice
    const last = i === floors.length - 1,
      e = last ? 0.6 : 0.24;
    if (m.fine || last) {
      m.ink(t, P.plaster).box(x, Y - 0.16, z + e / 2, w + (last ? 1 : 0), last ? 0.5 : 0.3, e, {
        sides: m.fine ? 'sew' : 's',
        under: m.fine,
      });
      if (last && m.fine && !lite)
        for (let k = 0, q = Math.round(w / 1.1); k < q; k++) m.box(x - w / 2 + ((k + 0.5) * w) / q, Y - 0.42, z + 0.2, 0.26, 0.26, 0.4, { sides: 's', open: true }); // prettier-ignore
    }
  });
  return Y;
}
// free block with the same storeys on all sides (bays along x, bays along z), roof on top
export function block(
  m,
  x,
  z,
  l,
  d,
  nx,
  nz,
  floors,
  { c = BUFF, roof = 0x6b625a, rise = 0.24, parapet = 0, gable = 0, sides = 'snew', flat, shut, skip, lite } = {},
) {
  // prettier-ignore
  let Y = 0;
  m.push().move(x, 0, z);
  const go = (a, w, dep, n) => {
    m.push().turn(a);
    Y = front(m, 0, dep, w, n, floors, { c, shut, skip, lite });
    m.pop();
  };
  if (sides.includes('s')) go(0, l, d / 2, nx);
  if (sides.includes('n')) go(Math.PI, l, d / 2, nx);
  if (sides.includes('e')) go(Math.PI / 2, d, l / 2, nz);
  if (sides.includes('w')) go(-Math.PI / 2, d, l / 2, nz);
  if (parapet) {
    const Q = [[-l / 2, d / 2], [l / 2, d / 2], [l / 2, -d / 2], [-l / 2, -d / 2]]; // prettier-ignore
    balustrade(m, Q, Y + 0.3, parapet, { closed: true, c: pale(c), posts: 4.2 });
  }
  if (flat)
    m.ink(flat, P.stone).quad(
      [-l / 2, Y + 0.25, d / 2],
      [l / 2, Y + 0.25, d / 2],
      [l / 2, Y + 0.25, -d / 2],
      [-l / 2, Y + 0.25, -d / 2],
    );
  else {
    const o = parapet ? -0.6 : 0.8;
    hipped(m, l / 2 + o, d / 2 + o, Y + 0.3, Y + 0.3 + Math.min(l, d) * rise, roof, { gable });
    if (m.fine) hips(m, l / 2 + o, d / 2 + o, Y + 0.3, Y + 0.3 + Math.min(l, d) * rise, gable);
  }
  m.pop();
  return Y;
}
// pale ridge and hip tiles on a hipped roof
export function hips(m, a, b, y0, y1, gable = 0, c = 0xd8d0c0) {
  const long = a >= b,
    r = Math.max(0, Math.abs(a - b)) + gable * Math.min(a, b),
    X = long ? r : 0,
    Z = long ? 0 : r;
  m.ink(c, P.plaster);
  if (r > 0.1) m.rod([-X, y1, -Z], [X, y1, Z], 0.16, 0.16, 4);
  for (const s of [1, -1]) for (const t of [1, -1]) m.rod([s * a, y0, t * b], [s * X, y1, t * Z], 0.13, 0.13, 3);
}
// round column with base and capital
export function column(m, x, z, y0, y1, r, c = WHITE) {
  const h = y1 - y0,
    n = m.fine ? 10 : 4;
  m.ink(c, P.plaster);
  if (!m.fine) return m.box(x, y0, z, r * 1.8, h, r * 1.8, { open: true });
  m.box(x, y0, z, r * 2.9, r * 0.6, r * 2.9);
  m.loft([[r * 1.3, r * 0.6], [r * 1.25, r * 1.1], [r, r * 1.3], [r * 0.84, h - r * 2.2], [r * 0.95, h - r * 2.1], [r * 1.25, h - r * 0.6]], n, { x, y: y0, z }); // prettier-ignore
  m.box(x, y1 - r * 0.6, z, r * 2.9, r * 0.6, r * 2.9, { under: true });
}
export { pale, redent, steps, balustrade, MARBLE, WHITE };
