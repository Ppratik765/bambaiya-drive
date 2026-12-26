// The long colonnades on both sides, their links to the hall, the porch in front of the great arch, courts and gates.
import { M, box as text } from './mat.js';
import { ARCH } from './plan.js';
import { floor, wall, block, gable } from './shape.js';
const TRIM = 0xf6f6f4,
  WHITE = 0xf1f1ee,
  EAVE = 15,
  RIDGE = 16.7;
// [from, to, west edge, east edge]
export const WINGS = [
  [-127, 254, -143, -129.5],
  [-22, 249, 124, 137],
  [-117, -39, 124, 137],
];
// gabled links between a wing and the hall: [middle, half width, from t, to t]
export const LINKS = [
  [-101.5, 5.5, -130, -97],
  [-46.5, 5.5, -130, -97],
  [59, 6.6, -130, -97],
  [138, 6.6, -130, -97],
  [188, 6.6, -130, -97],
  [251, 4, -130, -97],
  [73.5, 6.6, 98, 125],
  [133.5, 6.6, 98, 125],
  [193.5, 6.6, 98, 125],
  [-16, 5.8, 111, 125],
  [-46, 5.8, 111, 125],
];
export const PORCH = [-54, -9, 98, 113]; // flat roof before the main doors
const BAY = 7.94;
// feet of all columns: [s, t, height]
export const COLUMNS = [];
for (const [s0, s1, t0, t1] of WINGS) {
  const n = Math.round((s1 - s0 - 2) / BAY);
  for (let i = 0; i <= n; i++)
    for (const t of [t0 + 1.1, t1 - 1.1]) COLUMNS.push([s0 + 1 + ((s1 - s0 - 2) * i) / n, t, EAVE - 0.7]);
}
for (const [s, w, t0, t1] of LINKS)
  for (const d of [-1, 1])
    for (let i = 1; i < 4; i++) {
      const t = t0 + ((t1 - t0) * i) / 4;
      if (t1 - t0 > 20 || i === 2) COLUMNS.push([s + d * (w - 0.9), t, EAVE - 0.7]);
    }
for (let i = 0; i < 7; i++) COLUMNS.push([-52 + i * 6.83, 111.4, 15.4]);
export function far(b) {
  WINGS.forEach(([s0, s1, t0, t1], i) => {
    // the two eastern wings are cut off on the slant where they face each other
    gable(b, s0, s1, t0, t1, EAVE, RIDGE, { hip: [i === 1 ? 6 : 0, i === 2 ? 6 : 0] });
    b.ink(0xb9b3a8, M.paving, 0x9d968a).panel(1.2, 1.2);
    floor(b, s0 - 1, s1 + 1, t0 - 1.5, t1 + 1.5, 0.32);
    b.ink(0xa7a196, M.concrete).panel(4, 0);
    for (const [p, q] of [[[s0 - 1, t1 + 1.5], [s1 + 1, t1 + 1.5]], [[s1 + 1, t0 - 1.5], [s0 - 1, t0 - 1.5]]]) wall(b, p, q, 0, 0.32); // prettier-ignore
  });
  for (const [s, w, t0, t1] of LINKS) {
    gable(b, s - w, s + w, t0, t1, EAVE - 0.4, RIDGE - 0.4, { across: true, hip: t0 > 0 ? [0, 0] : [0, 0] });
    b.ink(0xb9b3a8, M.paving, 0x9d968a).panel(1.2, 1.2);
    floor(b, s - w, s + w, t0, t1, 0.34);
  }
  // porch
  const [a, c, t0, t1] = PORCH;
  b.ink(TRIM, M.paint).panel(3.4, 0).flood(0.5, 14, 30);
  block(b, a, c, t0, t1, 15.4, 17.2, { bottom: true, lid: false });
  b.ink(0x8d9294, M.roof).panel(0.8, 15);
  floor(b, a + 0.4, c - 0.4, t0, t1 - 0.4, 17.05);
  b.flood(0);
  b.ink(0xc9c4ba, M.paving, 0xa79f92).panel(1.2, 1.2);
  floor(b, a - 8, c + 8, 98, 124, 0.33);
  floor(b, -39, -22, 118, 141, 0.3);
  // clock in the great window
  b.ink(0xffffff, M.dial).panel(0, 0);
  const s = ARCH.s + 3.5,
    y = 26,
    r = 4.5,
    z = 99.6;
  b.poly([[s - r, y - r, z], [s + r, y - r, z], [s + r, y + r, z], [s - r, y + r, z]], [[-1, -1], [1, -1], [1, 1], [-1, 1]]); // prettier-ignore
  // the name on the edge of the porch
  letters(b, 'th', s, 17.3, t1 - 0.4, 3.9, 1, 0xffffff, 0xfff3dc);
  letters(b, 'en', s, 15.7, t1 + 0.06, 1.25);
}
// a line of lettering on a wall that faces east (turn = 1) or west (-1), its lower edge at y
export function letters(b, k, s, y, t, high, turn = 1, ink = 0x2b3a55, glow = 0xfff0d0) {
  const [u0, v0, u1, v1, r] = text(k),
    w = (high * r * turn) / 2;
  b.push().ink(ink, M.text, glow);
  b.poly([[s - w, y, t], [s + w, y, t], [s + w, y + high, t], [s - w, y + high, t]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); // prettier-ignore
  return b.pop();
}
// square stand-ins for the columns
export function lod(b) {
  b.ink(WHITE, M.paint).panel(0, 0).flood(0.7, 2, 16);
  for (const [s, t, h] of COLUMNS) b.box(s, 0.3, t, 0.95, h, 0.95, 1, { lid: false });
  b.flood(0);
}
