// The white battlemented wall with its gates and forts, offices of the outer court, plain houses of the inner one, clipped trees.
import { P, CUT, redent, ring, square } from './make.js';
import { hipped, thai, pitch } from './roof.js';
import { prasat, needle, prang } from './spire.js';
import { opening, steps, balustrade, lion, WHITE, MARBLE } from './parts.js';
import { win, front, block, column, hips, CREAM } from './euro.js';
import { WALL, WALLGATES, FORTS, HOUSES } from './plan.js';
const W = 0xffffff,
  PI = Math.PI,
  G0 = 0.3,
  HW = 4.7; // wall walk above the street
// one battlement, 0.92 wide and 1.15 high, standing on the local origin
function merlon(m, x, y, z) {
  const a = 0.44,
    t = 0.23,
    h = 0.66,
    H = 1.18;
  for (const s of [1, -1]) {
    const q = [[-a, 0], [a, 0], [a * 1.04, h], [-a * 1.04, h]].map(([u, v]) => [x + u * s, y + v, z + s * t]); // prettier-ignore
    m.quad(...q).face(q[3], q[2], [x, y + H, z + s * t]);
    const e = [x + s * a, y, z + t],
      f = [x + s * a, y, z - t],
      g = [x + s * a * 1.04, y + h, z - t],
      k = [x + s * a * 1.04, y + h, z + t];
    s > 0 ? m.quad(e, f, g, k) : m.quad(f, e, k, g);
    s > 0 ? m.quad(k, g, [x, y + H, z - t], [x, y + H, z + t]) : m.quad(g, k, [x, y + H, z + t], [x, y + H, z - t]);
  }
}
// stretch of wall from A to B (outside on the left of the way when going round clockwise)
function stretch(m, A, B, from, to) {
  const dx = B[0] - A[0],
    dy = B[1] - A[1],
    L = Math.hypot(dx, dy);
  m.at(A[0], A[1], Math.atan2(dy, dx) + PI, 0);
  // local x runs backwards, local +z looks outwards
  const mid = -(from + (L - to)) / 2,
    len = L - to - from;
  if (len < 0.5) return;
  m.ink(WHITE, P.plaster, 1);
  m.box(mid, 0, 0, len, HW, 1.9, { sides: 'sn', open: true });
  m.ink(WHITE, P.plaster);
  if (m.fine) m.box(mid, 0, 0, len, 0.7, 2.3, { sides: 'sn' });
  m.box(mid, HW, 0, len, 0.26, 2.3, { sides: m.fine ? 'sn' : '', under: m.fine, cap: [0xb9b2a2, P.stone] });
  if (m.fine) {
    const n = Math.round(len / 1.17);
    m.ink(WHITE, P.plaster);
    for (let i = 0; i < n; i++) merlon(m, mid - len / 2 + ((i + 0.5) * len) / n, HW + 0.26, 0.82);
  } else m.ink(WHITE, P.fringe, CUT.merlon).strip([[mid - len / 2, HW + 0.26, 0.82], [mid + len / 2, HW + 0.26, 0.82]], 1.18); // prettier-ignore
}
// all stretches whose middle lies in a part of the ring
function ringOf(m, i0, i1) {
  const n = WALL.length;
  for (let i = i0; i < i1; i++) {
    const A = WALL[i],
      B = WALL[(i + 1) % n],
      L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      cut = [];
    for (const [x, y, s] of WALLGATES) near(x, y, 4 * s);
    for (const [x, y, r] of FORTS) near(x, y, r * 0.9);
    function near(x, y, r) {
      const t = ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / L,
        d = Math.abs((x - A[0]) * (B[1] - A[1]) - (y - A[1]) * (B[0] - A[0])) / L;
      if (d < r && t > -r && t < L + r) cut.push([t - r, t + r]);
    }
    cut.sort((a, b) => a[0] - b[0]);
    let at = 0;
    for (const [a, b] of cut) {
      if (a > at) stretch(m, A, B, at, L - a);
      at = Math.max(at, b);
    }
    if (at < L) stretch(m, A, B, at, 0);
  }
}
// gate tower with a white crown; the way through runs along local z
function gate(m, x, y, s) {
  let best = 1e9,
    a = 0;
  WALL.forEach((A, i) => {
    const B = WALL[(i + 1) % WALL.length],
      L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      t = Math.max(0, Math.min(1, ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / L / L)),
      d = Math.hypot(A[0] + (B[0] - A[0]) * t - x, A[1] + (B[1] - A[1]) * t - y);
    if (d < best - 0.1 && L > 12) ((best = d), (a = Math.atan2(B[1] - A[1], B[0] - A[0]) + PI));
  });
  const f = m.fine;
  m.at(x, y, a, 0).size(s);
  m.ink(WHITE, P.plaster);
  // piers, pointed arch, block above
  for (const e of [1, -1]) m.box(e * 3.35, 0, 0, 2.3, 7.4, 5.8, { open: true });
  const k = f ? 6 : 2,
    arch = Array.from({ length: k + 1 }, (_, i) => {
      const t = i / k;
      return [2.2 * (1 - t), 3.7 + 1.9 * Math.sin((t * PI) / 2)];
    });
  for (const e of [1, -1]) {
    m.push().turn(e > 0 ? 0 : PI);
    for (let i = 0; i < k; i++) {
      const [p, q] = [arch[i], arch[i + 1]];
      for (const g of [1, -1]) {
        const c = [[g * p[0], p[1]], [g * p[0], 7.4], [g * q[0], 7.4], [g * q[0], q[1]]].map(([u, v]) => [u, v, 2.9]); // prettier-ignore
        g > 0 ? m.quad(c[0], c[1], c[2], c[3]) : m.quad(c[3], c[2], c[1], c[0]);
        if (e > 0) {
          const d = [[g * p[0], p[1], 2.9], [g * p[0], p[1], -2.9], [g * q[0], q[1], -2.9], [g * q[0], q[1], 2.9]]; // prettier-ignore
          g > 0 ? m.quad(d[3], d[2], d[1], d[0]) : m.quad(...d);
        }
      }
    }
    if (f) {
      for (const g of [1, -1]) {
        m.box(g * 2.45, 0, 2.98, 0.42, 4, 0.3, { sides: 'sew' }).box(g * 4.2, 0, 3, 0.6, 7.4, 0.3, { sides: 'sew' });
        m.ink(0x5a1812, P.door).quad(...[[0, 0, 1.4], [2, 0, 2.6], [2, 3.7, 2.6], [0, 3.7, 1.4]].map(([u, v, w]) => [g * (2.2 - (2.6 - w) * 0.2), v, 0.6 + w * 0.9 - 0.2])); // prettier-ignore
        m.ink(WHITE, P.plaster);
      }
    }
    m.pop();
  }
  m.box(0, 7.4, 0, 9.6, 0.35, 6.5, { under: true }).box(0, 7.75, 0, 8.8, 0.7, 5.8).box(0, 8.45, 0, 9.3, 0.25, 6.2, { under: f });
  // crown: folded tiers, then a slim tower
  const S = f ? redent(2, 0.13) : square,
    Q = f ? [] : [[2.9, 8.7], [2.6, 10], [1.8, 11.4], [1.4, 12.5]]; // prettier-ignore
  for (let i = 0; i < 3 && f; i++) {
    const w = 2.9 - i * 0.62,
      h = 8.7 + i * 1.3;
    Q.push([w, h], [w * 0.97, h + 0.7], [w * 1.12, h + 0.85], [w * 1.1, h + 1], [w * 0.85, h + 1.3]);
  }
  m.loft(Q, S, { sx: 1.2 });
  if (f)
    for (let i = 0; i < 3; i++) {
      const w = (2.9 - i * 0.62) * 1.12,
        h = 9.55 + i * 1.3;
      m.ink(WHITE, P.fringe, CUT.leaf).strip(S.map(([p, q]) => [p * w * 1.2, h, q * w]), 0.6, { closed: true }); // prettier-ignore
    }
  m.ink(WHITE, P.plaster).loft(f ? [[1.35, 12.5], [1.2, 13.1], [1.42, 13.3], [1.3, 14.2], [1.05, 15.1], [0.6, 15.9], [0.2, 16.3]] : [[1.35, 12.5], [1.3, 14.2], [0.2, 16.3]], S); // prettier-ignore
  m.loft(
    f
      ? [
          [0.2, 16.2],
          [0.26, 16.4],
          [0.1, 16.7],
          [0.02, 18.2],
        ]
      : [
          [0.2, 16.2],
          [0.02, 18.2],
        ],
    f ? 8 : 4,
  );
}
function fort(m, x, y, r, roof) {
  const f = m.fine,
    S = ring(8, PI / 8);
  m.at(x, y, 0.08, 0);
  m.ink(WHITE, P.plaster, 1).loft(f ? [[r * 1.06, 0], [r * 1.03, 0.9], [r, 1], [r * 0.985, 5.6], [r * 1.04, 5.75], [r * 1.04, 6]] : [[r * 1.04, 0], [r, 6]], S); // prettier-ignore
  m.ink(0xb0a898, P.stone).loft([[r * 1.04, 6], [0.05, 6.02]], S); // prettier-ignore
  if (f)
    for (let i = 0; i < 8; i++) {
      const [a, b] = [S[i], S[(i + 1) % 8]],
        l = Math.hypot(a[0] - b[0], a[1] - b[1]) * r,
        n = Math.round(l / 1.2);
      m.push()
        .move(((a[0] + b[0]) / 2) * r, 6, ((a[1] + b[1]) / 2) * r)
        .turn(Math.atan2(a[1] - b[1], b[0] - a[0]))
        .ink(WHITE, P.plaster);
      for (let k = 0; k < n; k++) merlon(m, -l / 2 + ((k + 0.5) * l) / n, 0, -0.1);
      m.pop();
    }
  else m.ink(WHITE, P.fringe, CUT.merlon).strip(S.map(([p, q]) => [p * r, 6, q * r]).reverse(), 1.18, { closed: true }); // prettier-ignore
  if (!roof) return;
  const q = r * 0.56;
  m.ink(WHITE, P.plaster).loft([[q, 6], [q, 9.4], [q * 1.14, 9.6], [q * 1.14, 9.9]], S); // prettier-ignore
  if (f)
    for (let i = 0; i < 8; i++) {
      m.push().turn((i * PI) / 4);
      win(m, 0, 6.6, q * 0.925, 1.1, 1.9, { arch: true, sill: false });
      m.pop();
    }
  m.ink(0x7a4a38, P.slate).loft([[q * 1.3, 9.8], [q * 0.5, 11.6], [0.05, 13.4]], S); // prettier-ignore
  m.ink(WHITE, P.plaster).loft([[0.3, 13.1], [0.2, 13.7], [0.02, 15]], f ? 6 : 4); // prettier-ignore
}
const G = (x, y) => y > 700 && x > -4300,
  part = (f) => (m) => {
    for (const [x, y, s] of WALLGATES) if (f(x, y)) gate(m, x, y, s);
    for (const [x, y, r, t] of FORTS) if (f(x, y)) fort(m, x, y, r, t);
  };
export const wallNE = (m) => (ringOf(m, 34, 36), ringOf(m, 0, 4), part((x, y) => G(x, y))(m));
export const wallE = (m) => (ringOf(m, 4, 14), part((x, y) => x > -4030 && y < 700)(m));
export const wallS = (m) => (ringOf(m, 14, 23), part((x, y) => y <= 330 && x < -4030)(m));
export const wallSW = (m) => (ringOf(m, 23, 27), part((x, y) => !G(x, y) && x < -4030 && y > 330 && y < 520)(m));
export const wallNW = (m) => (ringOf(m, 27, 34), part((x, y) => !G(x, y) && x < -4030 && y >= 520)(m));

// ---- offices of the outer court ----
const A1 = { h: 4.4, win: [1.3, 2.3, 0.6], arch: true, rust: true },
  B1 = { h: 4.4, win: [1.2, 2.5, 0.8], ped: 1, pil: true },
  B2 = { h: 4.4, win: [1.2, 2.5, 0.8], ped: 0 },
  C1 = { h: 3.6, win: [1.2, 1.8, 0.8], ped: 0 };
export function offices(m) {
  // museum block west of the avenue, with a round-ended wing to the garden
  m.at(-4326, 806, 0.055, G0);
  block(m, 0, -4, 76, 20, 18, 5, [A1, B1], { lite: true, c: 0xe9e4d6, roof: 0x8d8a86, parapet: 0.9, rise: 0.12 });
  block(m, 28, 14, 14, 18, 4, 5, [A1, B1], { lite: true, c: 0xe9e4d6, roof: 0x8d8a86, sides: 'sew', parapet: 0.9, rise: 0.12 });
  block(m, -14, 13, 15, 16, 4, 4, [A1, B1], { lite: true, c: 0xe9e4d6, roof: 0x8d8a86, sides: 'sew', rise: 0.2 });
  // long yellow hall of ministers
  m.at(-4328, 745.5, 0.1, G0);
  block(m, 0, 0, 78, 24, 20, 6, [A1, B1, C1], { lite: true, c: 0xe4cf98, roof: 0xb4aca0, rise: 0.2 });
  block(m, 0, 14, 15, 9, 5, 2, [A1, B1, C1], { lite: true, c: 0xe4cf98, roof: 0xb4aca0, sides: 'sew', rise: 0.3, gable: 1 });
  // square block round a court
  m.at(-4323.5, 694.6, 0.08, G0);
  for (const [x, z, l, d, a, b] of [
    [0, -19, 66, 15, 17, 4],
    [0, 19, 66, 15, 17, 4],
    [-26, 0, 14, 23, 3, 6],
    [26, 0, 14, 23, 3, 6],
    [0, 0, 9, 23, 2, 6],
  ])
    // prettier-ignore
    block(m, x, z, l, d, a, b, [A1, B2, C1], { lite: true, c: 0xe8dab8, roof: 0x9a9186, rise: 0.22 });
  // big white block in the north-west corner
  m.at(-4409, 786, 0.13, G0);
  for (const [x, z, l, d, a, b] of [
    [0, -25, 46, 14, 11, 3],
    [0, 25, 46, 14, 11, 3],
    [-16, 0, 14, 36, 3, 9],
    [16, 0, 14, 36, 3, 9],
  ])
    // prettier-ignore
    block(m, x, z, l, d, a, b, [A1, B1, C1], { lite: true, c: 0xefece2, roof: 0xc4beb2, rise: 0.22 });
  m.at(-4394, 733, 0.15, G0);
  block(m, 0, 0, 40, 15, 9, 3, [A1, B2], { lite: true, c: 0xeae2ce, roof: 0xb4aca0, rise: 0.2 });
  m.at(-4391.5, 685.5, 0.16, G0);
  block(m, 0, 0, 27, 42, 7, 11, [A1, B2, C1], { lite: true, c: 0xdfd6c4, roof: 0x9d958a, rise: 0.2 });
}
// halls along the road to the temple, and the gate between the courts
export function roadside(m) {
  m.at(-4299, 651.8, 0.09, G0);
  block(m, 0, 0, 49, 18, 13, 5, [A1, B2, C1], { lite: true, c: 0xf1ede2, roof: 0xd9d4c8, rise: 0.16 });
  m.at(-4220.4, 715.8, 0.1, G0);
  block(m, 0, 0, 62, 20, 15, 5, [A1, { ...B1, h: 5.6, win: [1.4, 3.4, 0.8] }], {
    lite: true,
    c: 0xf0e6cf,
    roof: 0x8d8278,
    rise: 0.26,
    gable: 0.2,
  });
  m.at(-4218.7, 688, 0.1, G0);
  block(m, 0, 0, 78, 15, 19, 4, [A1, B2], { lite: true, c: 0xefe6d2, roof: 0x94897d, rise: 0.26 });
  m.at(-4208.5, 666, 0.1, G0);
  block(m, 0, 0, 82, 11, 20, 3, [A1, B2], { lite: true, c: 0xefe6d2, roof: 0x94897d, rise: 0.3 });
  // gate between the outer and the middle court
  m.at(-4263, 663, 0.09, G0);
  m.ink(WHITE, P.plaster);
  for (const s of [1, -1]) m.box(s * 4.2, 0, 0, 3.4, 5, 7, { open: true });
  m.box(0, 5, 0, 12.4, 3.6, 7.6, { under: true });
  for (const a of [0, PI]) {
    m.push().turn(a);
    for (let i = -2; i <= 2; i++) win(m, i * 2.2, 5.6, 3.82, 1, 2, { arch: true });
    m.pop();
  }
  thai(m, {
    secs: [4.6, 7],
    tiers: pitch(4.8, 8.6, 12.4, 2),
    drop: 0.6,
    pal: 4,
    glass: 0x7a2a1c,
    board: 0.28,
    inset: 0.6,
    lite: true,
  });
}
// long two-storeyed rows that close off the inner court, and its houses
export function rows(m) {
  // storeys of painted bays under a low tiled roof; n storeys, pitch of the roof, side windows wide apart
  const r = (x, y, t, l, d, h, roof, { n = 1, pitch = 0.3, c = 0xe9e2d0, bay = 3.6 } = {}) => {
    m.at(x, y, t, G0);
    for (const [a, L, D] of [
      [0, l, d],
      [PI, l, d],
      [PI / 2, d, l],
      [-PI / 2, d, l],
    ]) {
      // prettier-ignore
      m.push().turn(a);
      for (let f = 0; f < n; f++) {
        const y0 = (f * h) / n,
          y1 = y0 + h / n;
        m.ink(c, P.bays, Math.max(1, Math.round(L / bay)));
        m.quad([-L / 2, y0, D / 2], [L / 2, y0, D / 2], [L / 2, y1, D / 2], [-L / 2, y1, D / 2], [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], L, y1 - y0, 0); // prettier-ignore
      }
      m.pop();
    }
    const Y = h + d * pitch;
    hipped(m, l / 2 + 0.8, d / 2 + 0.9, h - 0.1, Y, roof, { gable: 0.35 });
    if (!m.fine) return;
    hips(m, l / 2 + 0.8, d / 2 + 0.9, h - 0.1, Y, 0.35, 0xc8bfae);
    m.ink(WHITE, P.plaster).box(0, 0, 0, l + 0.3, 0.45, d + 0.3);
    m.ink(0x54443a, P.plaster).box(0, h - 0.2, 0, l + 1.5, 0.12, d + 1.7, { under: true, sides: 'snew' });
    // rafters' ends and drain pipes give the long eaves their beat
    for (const s of [1, -1]) for (let i = 0, k = Math.round(l / 10.8); i <= k; i++) m.rod([-l / 2 + 0.2 + (i * (l - 0.4)) / k, 0, s * (d / 2 + 0.1)], [-l / 2 + 0.2 + (i * (l - 0.4)) / k, h - 0.2, s * (d / 2 + 0.1)], 0.06, 0.06, 3); // prettier-ignore
  };
  r(-4178, 355.5, 0.09, 338, 8.6, 6, 0x6a5f57, { n: 2 });
  r(-4015, 414, PI / 2 + 0.145, 116, 8.6, 6, 0xb9b0a0, { n: 2 });
  r(-4379.5, 508, PI / 2 + 0.165, 84, 8.6, 6, 0x8f5a40, { n: 2 });
  r(-4020.6, 571, PI / 2 + 0.14, 48, 9, 3.9, 0x9a8f80);
  r(-4032, 802, PI / 2 + 0.12, 54, 10.6, 3.7, 0xb4ab9a, { pitch: 0.24 });
  r(-4035.6, 745, PI / 2 + 0.16, 40, 10, 3.8, 0xb4ab9a, { pitch: 0.24 });
  r(-4027, 695, PI / 2 + 0.14, 30, 9.6, 4.2, 0xa89e8e, { pitch: 0.24 });
  r(-4230.6, 821.1, 0.06, 84, 8.7, 3.3, 0xa89d8c, { pitch: 0.22 });
  r(-4160.4, 824, 0.05, 54, 6, 3.3, 0xb4ab9a, { pitch: 0.22 });
  r(-4442, 785.5, PI / 2 + 0.15, 57, 11, 6.6, 0x9a9184, { n: 2 });
  r(-4248.1, 428.2, 0.08, 64, 27, 9, 0xbab2a4, { n: 2, pitch: 0.2, bay: 4.2 });
  r(-4211.7, 478, PI / 2 + 0.04, 59, 25, 8.6, 0xaaa194, { n: 2, pitch: 0.24, bay: 4.2 });
  // pool of the garden in its marble rim
  m.at(-4121.6, 486, 0.08, G0);
  for (const [x, z, l, d] of [[0, 6.4, 25.6, 1.4], [0, -6.4, 25.6, 1.4], [12.1, 0, 1.4, 11.6], [-12.1, 0, 1.4, 11.6]]) m.ink(MARBLE, P.stone).box(x, 0, z, l, 0.45, d); // prettier-ignore
  m.ink(0x16231f, P.water).quad([-11.5, 0.2, 5.8], [11.5, 0.2, 5.8], [11.5, 0.2, -5.8], [-11.5, 0.2, -5.8]);
  // garden walls between the courts
  const w = (Q, h = 3.4) => {
    m.at(0, 0, 0, 0);
    for (let i = 1; i < Q.length; i++) {
      const [a, b] = [Q[i - 1], Q[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      m.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), 0);
      m.ink(WHITE, P.plaster).box(0, 0, 0, l, h, 0.7, { sides: 'sn', open: true }).box(0, h, 0, l, 0.3, 1.1, { sides: 'snew', under: m.fine }); // prettier-ignore
    }
  };
  w([[-4154, 602], [-4149, 560], [-4146, 520], [-4143, 456], [-4060, 463], [-4014, 468], [-4011, 472]]); // prettier-ignore
  w([[-4031, 655], [-4022, 600]]); // prettier-ignore
  w([[-4387, 648], [-4376, 646], [-4331, 653], [-4326, 640], [-4320, 616]], 2.6); // prettier-ignore
  w([[-4381, 562], [-4366, 565]]); // prettier-ignore
  w([[-4376, 561], [-4372, 548], [-4369, 520]]); // prettier-ignore
  for (let i = 0; i < HOUSES.length; i += 6) {
    const [x, y, l, d, t, h] = HOUSES.slice(i, i + 6),
      s = (i * 7) % 5;
    if (l * d < 95 && !m.fine) continue;
    m.at(x - 4000, y, t, G0);
    for (const [a, L, D] of [
      [0, l, d],
      [PI, l, d],
      [PI / 2, d, l],
      [-PI / 2, d, l],
    ]) {
      // prettier-ignore
      m.push().turn(a);
      const n = Math.max(1, Math.round(L / 4.2)),
        q = m.fine || h > 9 ? Math.max(1, Math.floor((h + 1) / 3.8)) : 1;
      for (let f = 0; f < q; f++) {
        const y0 = (f * h) / q,
          y1 = y0 + h / q;
        m.ink([0xe9e2d2, 0xe4d9c0, 0xeee9dd, 0xd9d2c2, 0xe6dccb][s], P.bays, n);
        m.quad([-L / 2, y0, D / 2], [L / 2, y0, D / 2], [L / 2, y1, D / 2], [-L / 2, y1, D / 2], [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], L, y1 - y0, 0); // prettier-ignore
      }
      m.pop();
    }
    const X = x - 4000,
      pale = (X < -4362 && y > 480) || (X > -4030 && y > 370),
      c = (pale ? [0xb9b1a3, 0xa39a8c, 0xc6c0b4, 0x98602f, 0xaaa294] : y < 372 ? [0x9a5a3c, 0x9a5a3c, 0x9a5a3c, 0x9a5a3c, 0x9a5a3c] : [0x6a6058, 0x6f6054, 0x5e5b59, 0x7c5a48, 0x716a62])[s], // prettier-ignore
      q = h + Math.min(l, d) * 0.3;
    hipped(m, l / 2 + 0.7, d / 2 + 0.7, h, q, c, { gable: s === 2 ? 0.6 : 0.1 });
    if (m.fine) hips(m, l / 2 + 0.7, d / 2 + 0.7, h, q, s === 2 ? 0.6 : 0.1, 0xb9b0a2);
  }
}
// tree clipped into balls on bare stems, or one round crown
export function clipped(m, x, y, h, kind) {
  m.at(x, y, (x * 1.7 + y) % 6.28, G0);
  const ball = (X, Y, Z, r, n = 6) =>
    m.ink(0x35521f, P.leaf).loft([[r * 0.35, -r * 0.62], [r * 0.95, -r * 0.2], [r * 0.86, r * 0.34], [0.03, r * 0.72]], n, { x: X, y: Y, z: Z, smooth: true }); // prettier-ignore
  if (!m.fine) return m.ink(0x35521f, P.leaf).loft([[h * 0.36, h * 0.42], [h * 0.38, h * 0.74], [0.02, h * 0.92]], 4, { smooth: true }); // prettier-ignore
  m.ink(0x5b4a38, P.plaster);
  if (kind) {
    m.rod([0, 0, 0], [0, h * 0.4, 0], 0.13, 0.1, 5);
    ball(0, h * 0.62, 0, h * 0.42, 8);
    return;
  }
  m.tube([[0, 0, 0, 0.16], [0.12 * h, h * 0.3, 0.05, 0.12], [0.02, h * 0.62, 0, 0.08]], 3); // prettier-ignore
  m.rod([0.12 * h, h * 0.3, 0], [-0.3 * h, h * 0.46, 0.1], 0.07, 0.05, 3).rod(
    [0.1 * h, h * 0.36, 0],
    [0.34 * h, h * 0.52, -0.1],
    0.07,
    0.05,
    3,
  );
  ball(0.02, h * 0.82, 0, h * 0.24);
  ball(-0.31 * h, h * 0.54, 0.1, h * 0.18);
  ball(0.35 * h, h * 0.6, -0.1, h * 0.19);
  ball(0.04 * h, h * 0.5, 0.22 * h, h * 0.15);
}
export { steps, balustrade, opening, lion, column, needle, prang, prasat, MARBLE, CREAM, W };
