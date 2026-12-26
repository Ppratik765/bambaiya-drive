// What the eye finds within a few hundred metres: frames of the great window, fins on the walls, gutters, lamps under the eaves,
// doors, steps, planters and benches of the forecourt, the ways down to the underground railway.
import { M } from './mat.js';
import { END, ARCH, arch, top, RIBS } from './plan.js';
import { floor, wall, block } from './shape.js';
import { WINGS, LINKS, PORCH, letters } from './wings.js';
import { FOLDS } from './hall.js';
import { dice } from './yard.js';
const TRIM = 0xf6f6f4,
  STEEL = 0x8f9699,
  LAMP = 0xffeccb;
export function* near(b) {
  // the great window: posts every third pane, rails at each storey
  b.ink(TRIM, M.paint).panel(0, 0).flood(0.4, 8, 60);
  for (let s = ARCH.s - 70.4; s <= ARCH.s + 70.5; s += 6.4) {
    const y = arch(s) - 1.4;
    b.box(s, 8.7, 98.45, 0.28, y - 8.7, 0.9, 1, { lid: false });
  }
  for (let y = 12.8; y < 42; y += 4.2) {
    const w = ARCH.r * Math.sqrt(Math.max(0, 1 - (Math.max(0, y + 1.2 - ARCH.y) / ARCH.h) ** 2)) - 1;
    if (w > 4) b.box(ARCH.s, y, 98.35, w * 2, 0.22, 0.6, 1, { bottom: true });
  }
  b.flood(0);
  yield;
  // fins on the long walls
  b.ink(TRIM, M.paint).panel(0, 0).flood(0.35, 8, 14);
  for (let s = -END + 3.2; s < END; s += 6.4) {
    b.box(s, 8.6, -97.4, 0.16, top(s) - 9.4 - 8.6, 0.7, 1, { lid: false });
    if (s > 46) b.box(s, 8.6, 98.4, 0.16, 12.4, 0.7, 1, { lid: false });
    if (s < -114) b.box(s, 8.6, 47.4, 0.16, top(s) - 1.3 - 8.6, 0.7, 1, { lid: false });
  }
  for (let t = 50; t < 98; t += 6.4) b.box(END + 0.4, 8.6, t, 0.7, 12.4, 0.16, 1, { lid: false });
  b.flood(0);
  // gutters and walkways between the shells, stairs over the folded roof, lightning rods
  RIBS.forEach(([, e], k) => {
    if (k > 4) return;
    b.ink(0x9b9f9f, M.paint).panel(3, 0);
    wall(b, [-END, e + 1.9], [END, e + 1.9], (p) => top(-END + 2 * END * p) - 2.75, (p) => top(-END + 2 * END * p) - 2.35, 22); // prettier-ignore
    b.ink(0xb8bcbb, M.paint).panel(0, 0);
    for (let s = -260; s <= 260; s += 26) b.rod([s, top(s) - 0.4, e + 0.4], [s, top(s) + 1.3, e + 0.4], 0.03, 0.015, 4);
  });
  for (const s of FOLDS)
    b.ink(STEEL, M.paint)
      .box(s, 22.9, 83.4, 1.2, 0.9, 1.2)
      .box(s + 9, 22.6, 90, 2.4, 1.3, 1.8);
  yield;
  // wings: lamps in the ceiling, bands on the ridge
  for (const [s0, s1, t0, t1] of WINGS) {
    b.ink(LAMP, M.lamp).panel(0.55, 2.6);
    for (let s = s0 + 5; s < s1 - 3; s += 7.94) for (const t of [t0 + 3.6, t1 - 3.6]) b.box(s, 14.18, t, 1.5, 0.12, 0.3, 1, { bottom: true, lid: false }); // prettier-ignore
    b.ink(TRIM, M.paint).panel(4, 0);
    block(b, s0 + 7, s1 - 7, (t0 + t1) / 2 - 0.5, (t0 + t1) / 2 + 0.5, 16.5, 16.95);
    // steps towards the road and the court
    b.ink(0xaaa499, M.concrete).panel(3, 0);
    for (const [t, d] of [[t0 - 1.5, -1], [t1 + 1.5, 1]]) block(b, s0 + 2, s1 - 2, Math.min(t, t + d * 0.4), Math.max(t, t + d * 0.4), 0, 0.16); // prettier-ignore
  }
  for (const [s, , t0, t1] of LINKS) {
    b.ink(LAMP, M.lamp).panel(0.55, 2.6);
    for (let t = t0 + 4; t < t1 - 2; t += 6) b.box(s, 13.78, t, 0.3, 0.12, 1.5, 1, { bottom: true, lid: false });
  }
  // cooling fans in the open top of the plant block
  for (let s = -319; s < -280; s += 9)
    for (const t of [-120.2, -108.8]) {
      b.ink(0xb9bbb6, M.ribbed).panel(1, 0).box(s, 15.6, t, 7, 2.3, 8.4);
      b.ink(0x8f9496, M.paint).panel(0, 0).loft([[2.7, 17.9], [2.5, 18.7], [2.35, 18.7], [2.3, 18.1]], 14, s, 0, t); // prettier-ignore
      b.ink(0x2a2c2d, M.dark).box(s, 18.05, t, 4.4, 0.06, 0.5).box(s, 18.05, t, 0.5, 0.07, 4.4);
    }
  // porch: lamps, doors behind it
  const [a, c] = PORCH;
  b.ink(LAMP, M.lamp).panel(0.6, 3);
  for (let s = a + 3; s < c; s += 5.1)
    for (const t of [102, 106, 110]) b.box(s, 15.3, t, 1.6, 0.12, 0.3, 1, { bottom: true, lid: false });
  // four portals with sliding doors, a board above each
  for (let i = 0; i < 4; i++) {
    const s = a + 5.6 + i * 11.3;
    b.ink(TRIM, M.paint).panel(0, 0);
    for (const d of [-3.4, 3.4]) block(b, s + d - 0.25, s + d + 0.25, 97.8, 99.9, 0.33, 4.6);
    block(b, s - 3.65, s + 3.65, 97.8, 99.9, 3.5, 4.75, { bottom: true });
    b.ink(0x3c4a50, M.glass, 0xffe9c4).panel(1.55, 3.2);
    wall(b, [s - 3.15, 98.9], [s + 3.15, 98.9], 0.33, 3.5);
    b.ink(0xb9bdbf, M.paint).panel(0, 0);
    for (const d of [-1.55, 0, 1.55]) block(b, s + d - 0.05, s + d + 0.05, 98.85, 99, 0.33, 3.5);
    b.ink(0x1c3f77, M.paint);
    block(b, s - 3.4, s + 3.4, 99.88, 99.96, 3.65, 4.6, { bottom: true });
    letters(b, 'g' + (i + 1), s, 3.82, 99.98, 0.62, 1, 0xf6f6f2, 0xffffff);
  }
  yield;
  signs(b);
  forecourt(b);
  yield;
  court(b);
}
function board(b, k, s, y, t, high, turn) {
  // dark board with white letters, hung between columns
  const w = high * 7.6;
  b.ink(0x1c3f77, M.paint).panel(0, 0);
  block(b, s - w / 2, s + w / 2, t - 0.12, t + 0.12, y, y + high * 1.5, { bottom: true });
  letters(b, k, s, y + high * 0.25, t + turn * 0.14, high, turn, 0xf6f6f2, 0xffffff);
}
function signs(b) {
  for (const [t, d] of [
    [137.2, 1],
    [-143.2, -1],
  ]) {
    // prettier-ignore
    for (const [s, k] of d > 0 ? [[73.5, 'g5'], [193.5, 'g6'], [-80, 'g1']] : [[59, 'g7'], [188, 'g6'], [-46.5, 'g8']]) board(b, k, s, 11.4, t, 1.05, d);
    for (const s of d > 0 ? [20, -62] : [100]) board(b, 'taxi', s, 9.6, t, 0.8, d);
    for (const s of d > 0 ? [160] : [10]) board(b, 'bus', s, 9.6, t, 0.8, d);
  }
}
// small shop under the colonnade, open to both sides
// a stall open on both long sides: counters all round, a back bar with shelves in the middle, two small tables at one end
function kiosk(b, s, t, k, hue) {
  const r = dice(Math.round(s * 7 + 900)),
    desk = k === 'info' || k === 'ticket';
  b.push().move(s, 0.32, t);
  b.shade(0.8)
    .ink(desk ? 0xe9e7e1 : 0xa98255, M.paint)
    .panel(0.22, 1.2);
  for (const d of [-1, 1]) b.box(0, 0.08, d * 1.18, 5.3, 0.95, 0.4).box(d * 2.45, 0.08, 0, 0.4, 0.95, 1.96);
  b.ink(0x2b2b2a, M.paint).panel(0, 0).box(0, 0, 0, 5.2, 0.08, 2.66);
  b.ink(desk ? 0xf2f1ec : 0xd9d3c6, M.paint);
  for (const d of [-1, 1]) b.box(0, 1.03, d * 1.18, 5.6, 0.05, 0.62).box(d * 2.45, 1.03, 0, 0.62, 0.05, 1.74);
  b.shade(0.5).ink(0x3a3c3c, M.paint);
  for (const d of [-1, 1]) for (const e of [-1, 1]) b.box(d * 2.62, 0, e * 1.3, 0.08, 2.5, 0.08, 1, { lid: false });
  // back bar
  b.shade(0.45)
    .ink(desk ? 0xcfd6dc : 0x4d3d30, M.paint)
    .box(0, 0.08, 0, 2.5, 2.42, 0.3, 1, { lid: false });
  for (const d of [-1, 1]) {
    b.ink(0x15191a, M.paint).box(0, 1.98, d * 0.17, 2.4, 0.44, 0.04, 1, { bottom: true });
    b.shade(1).ink(0xfff2d8, M.lamp).panel(0.5, 1.1);
    for (let i = 0; i < 6; i++) b.box(-0.8 + (i % 3) * 0.8, 2.27 - (i > 2) * 0.17, d * 0.195, 0.36 + r() * 0.24, 0.05, 0.01);
    b.shade(0.5).panel(0, 0);
    for (const y of [1.12, 1.52]) {
      b.ink(0xb89a72, M.paint).box(0, y, d * 0.27, 2.5, 0.03, 0.26, 1, { bottom: true });
      for (let x = -1.15; x < 1.1;) {
        const w = 0.08 + r() * 0.16,
          h = 0.12 + r() * 0.17;
        b.ink([0xb5432e, 0xe4d7bd, 0x3f6d58, 0xd9a441, 0x6b4a34, 0x7f95a6, 0xf1efe8][Math.floor(r() * 7)], M.paint);
        if (r() < 0.8) b.box(x + w / 2, y + 0.03, d * 0.28, w * 0.86, h, 0.15);
        x += w + 0.02;
      }
    }
    // on the counter: a steel machine, a tray of cakes or papers, cups
    b.shade(0.8).ink(0xb9bdbe, M.rail);
    if (!desk) {
      b.box(-1.5 * d, 1.08, d * 1.12, 0.62, 0.4, 0.42).ink(0x26282a, M.paint).box(-1.5 * d, 1.18, d * 1.34, 0.5, 0.12, 0.04).box(-1.5 * d, 1.48, d * 1.12, 0.56, 0.05, 0.36); // prettier-ignore
      b.ink(0xf4f2ec, M.paint);
      for (let i = 0; i < 4; i++) b.loft([[0.03, 1.08], [0.042, 1.2 + r() * 0.12]], 6, -0.9 * d + i * 0.1, 0, d * 1.2); // prettier-ignore
      b.ink(0xe7e4da, M.paint).box(1.4 * d, 1.08, d * 1.18, 1.1, 0.04, 0.42).box(1.4 * d, 1.28, d * 1.1, 1.1, 0.03, 0.26);
      for (let i = 0; i < 12; i++) b.ink([0xc98a4a, 0x8a4a2c, 0xe8c98a, 0xd8707c][i % 4], M.paint).box(1.4 * d - 0.44 + (i % 6) * 0.176, i < 6 ? 1.12 : 1.31, d * (i < 6 ? 1.26 : 1.1), 0.12, 0.07, 0.12, 0.8); // prettier-ignore
    } else for (const x of [-1.3, 0.2, 1.6]) b.ink(0x1d2124, M.paint).box(x, 1.2, d * 1.05, 0.52, 0.32, 0.03).box(x, 1.08, d * 1.0, 0.1, 0.14, 0.05); // prettier-ignore
  }
  b.shade(1).ink(hue, M.paint).panel(0, 0).box(0, 2.5, 0, 5.8, 0.72, 3.2, 1, { bottom: true });
  b.ink(0xe9e4d8, M.paint).box(0, 2.44, 0, 5.9, 0.06, 3.3, 1, { bottom: true });
  b.ink(LAMP, M.lamp).panel(1.1, 2.6);
  for (const d of [-1, 1]) b.box(0, 2.4, d * 0.8, 4.6, 0.04, 0.1, 1, { bottom: true, lid: false });
  if (!desk)
    for (const d of [-1, 1]) {
      const x = 4.6 + (d > 0 ? 0.5 : 0),
        z = d * 1.25;
      b.ink(0x3a3c3c, M.paint).rod([x, 0, z], [x, 0.72, z], 0.03, 0.03, 6).loft([[0.24, 0], [0.24, 0.03], [0.03, 0.05]], 10, x, 0, z); // prettier-ignore
      b.ink(0xd2b48a, M.paint).loft(
        [
          [0.36, 0.72],
          [0.36, 0.76],
          [0.01, 0.765],
        ],
        14,
        x,
        0,
        z,
      );
      for (const e of [-1, 1]) b.ink(0x3a3c3c, M.paint).loft([[0.17, 0], [0.15, 0.42]], 8, x + e * 0.62, 0, z).ink(hue, M.paint).loft([[0.18, 0.42], [0.18, 0.46], [0.01, 0.47]], 8, x + e * 0.62, 0, z); // prettier-ignore
    }
  b.pop();
  for (const d of [-1, 1]) letters(b, k, s, 2.92, t + d * 1.62, 0.5, d, 0xf8f6f0, 0xffffff);
}
export const KIOSKS = [[14, 130.5, 'coffee', 0x5a3a28], [54, 130.5, 'food', 0xa83a22], [108, 130.5, 'info', 0x1c3f77], [164, 130.5, 'coffee', 0x2f5a44], [222, 130.5, 'food', 0x8a2a4a], [-70, 130.5, 'ticket', 0x7c1420], [-96, 130.5, 'coffee', 0x5a3a28], [20, -136.2, 'food', 0xa83a22], [98, -136.2, 'coffee', 0x5a3a28], [162, -136.2, 'info', 0x1c3f77]]; // prettier-ignore
// round-ended planter with a clipped hedge
function planter(b, s, t, l, w, h = 0.55) {
  b.ink(0xc9c4b8, M.concrete).panel(1.5, 0).box(s, 0, t, l, h, w);
  b.ink(0x3f5a22, M.green).box(s, h - 0.02, t, l - 0.35, 0.5, w - 0.35, 0.94);
}
const seat = (b, s, t) => b.ink(0xb9b4a9, M.concrete).panel(0, 0).box(s, 0.3, t, 2.4, 0.45, 0.6, 0.96);
function forecourt(b) {
  // entrance square and the pavement along the road
  b.ink(0xa39b8d, M.paving, 0x8b8377).panel(1.8, 1.8);
  floor(b, -142, 258, 99, 138.4, 0.045);
  floor(b, -138, 258, -144.4, -98, 0.045);
  b.ink(0xc4bcae, M.paving, 0x8f877b).panel(0.9, 0.9);
  floor(b, -128, 254, 138.4, 146.5, 0.14);
  floor(b, -134, 258, -151, -144.4, 0.14);
  b.ink(0xb0aa9d, M.concrete).panel(2, 0);
  wall(b, [-128, 146.5], [254, 146.5], 0, 0.14);
  wall(b, [258, -151], [-134, -151], 0, 0.14);
  // yellow guiding path from the road to the doors
  b.ink(0xc79a2a, M.platform).panel(0.6, 0);
  floor(b, -30.8, -30.2, 113.5, 146, 0.345);
  for (const s of [-37, -24]) {
    planter(b, s, 122, 1.6, 6);
    planter(b, s, 133, 1.6, 8);
    for (const t of [127.4, 116.5]) seat(b, s, t);
  }
  b.ink(0x5d6265, M.paint).panel(0, 0);
  for (let s = -120; s < 252; s += 3.2) if (Math.abs(s + 30) > 5) b.loft([[0.09, 0.1], [0.09, 0.95], [0.02, 1]], 6, s, 0, 146); // prettier-ignore
  for (const k of KIOSKS) kiosk(b, ...k);
  shelter(b, 40, 116, 144.2, 1, false);
  shelter(b, 142, 210, 144.2, 1, true);
  shelter(b, -112, -62, 144.2, 1, true);
  shelter(b, 66, 142, -148, -1, true);
  underground(b, 24, 142.6, 1);
  underground(b, 24, -147.6, -1);
  // V-shaped struts in front of the south court, and its low walls
  b.ink(TRIM, M.paint).panel(0, 0).flood(0.5, 0, 14);
  for (const t of [58, 70, 82, 94]) for (const d of [-1, 1]) b.rod([-121, 0.3, t], [-114.5, 15.6, t + d * 4.6], 0.42, 0.3, 10);
  b.flood(0);
  b.ink(TRIM, M.paint);
  block(b, -119.5, -113, 47, 99, 15.6, 16.7, { bottom: true });
  b.ink(0xcfc8ba, M.paving, 0xa9a192).panel(1.2, 1.2);
  floor(b, -142, -113.2, 50, 99, 0.3);
  for (const t of [56, 68, 80, 92]) planter(b, -133, t, 9, 5, 0.6);
}
// light canopy on a row of single posts: people wait for taxis and buses under it. d: side of the road
function shelter(b, s0, s1, t, d, seats) {
  const n = Math.round((s1 - s0) / 7.6),
    l = (s1 - s0) / n;
  b.ink(TRIM, M.paint).panel(0, 0).flood(0.5, 0, 6);
  for (let i = 0; i <= n; i++) {
    const s = s0 + i * l;
    b.rod([s, 0.1, t], [s, 3.3, t], 0.11, 0.09, 8).rod([s, 2.7, t], [s, 3.45, t + d * 1.9], 0.06, 0.05, 5).rod([s, 2.7, t], [s, 3.5, t - d * 1.5], 0.06, 0.05, 5); // prettier-ignore
  }
  b.flood(0).ink(0xeef0ef, M.roof).panel(0.6, 4);
  const y = (q) => 3.42 + 0.34 * (2 * q - 0.9) ** 2;
  const roof = (h, up) => b.sheet((u, q) => [up ? s1 + 0.8 - (s1 - s0 + 1.6) * u : s0 - 0.8 + (s1 - s0 + 1.6) * u, y(q) + h, t - 2.1 + 4.6 * q], 1, 6, (u, q) => [u * (s1 - s0), q * 4.6]); // prettier-ignore
  roof(0.12, true);
  b.ink(TRIM, M.paint).panel(3, 0);
  roof(0, false);
  b.ink(LAMP, M.lamp).panel(0.4, 3.2);
  for (let i = 0; i < n; i++) b.box(s0 + (i + 0.5) * l, 3.36, t, 2.2, 0.06, 0.16, 1, { bottom: true, lid: false });
  if (seats) for (let i = 0; i < n; i++) seat(b, s0 + (i + 0.5) * l, t - d * 1.1);
}
// stairs down to the underground railway under a glass roof; open towards -s
function underground(b, s, t, d) {
  b.push().move(s, 0, t);
  b.ink(0xc6c1b6, M.concrete).panel(2.4, 0);
  for (const z of [-2.6, 2.6]) b.box(0, 0, z, 13, 1.25, 0.35);
  b.box(6.3, 0, 0, 0.35, 3.1, 5.5);
  b.ink(0x14161a, M.dark);
  b.poly([
    [-6.4, 0.16, 2.4],
    [6.1, 0.16, 2.4],
    [6.1, 0.16, -2.4],
    [-6.4, 0.16, -2.4],
  ]);
  b.ink(0x8d9396, M.paint).panel(0, 0);
  for (let i = 0; i < 9; i++) b.box(-6 + i * 0.6, 0.18 - 0.001 * i, 0, 0.3, 0.02, 4.7);
  for (const x of [-6.2, -2.1, 2, 6.1]) for (const z of [-2.6, 2.6]) b.rod([x, 1.2, z], [x, 3.15, z], 0.07, 0.07, 6);
  b.ink(0x6f8d96, M.strip, LAMP).panel(1.4, 0);
  b.sheet(
    (u, q) => [7.2 - 14.6 * u, 3.1 + Math.sin(q * Math.PI) * 0.75, -3.1 + 6.2 * q],
    1,
    8,
    (u, q) => [14.6 * u, q * 6.6],
  );
  b.ink(0x1c3f77, M.paint).box(-7.2, 3.2, 0, 0.3, 0.9, 5.8, 1, { bottom: true });
  // name board hung under the edge of the roof, readable from both sides
  b.box(0, 2.3, d * 2.75, 9.4, 0.78, 0.1, 1, { bottom: true });
  b.pop();
  for (const e of [-1, 1]) letters(b, 'mrt', s, 2.44, t + d * 2.75 + e * 0.06, 0.55, e, 0xf6f6f2, 0xffffff);
}
// gardens in the courts between hall and wings
function court(b) {
  const E = [[-9, 66], [82, 126], [142, 186], [202, 246], [-112, -53]], // prettier-ignore
    W = [[-95, -53], [-40, 51], [66.5, 130.5], [145.5, 180.5], [195.5, 246]]; // prettier-ignore
  for (const [list, t0, t1] of [
    [E, 100, 122],
    [W, -127.5, -98.5],
  ])
    for (const [p, q] of list) {
      b.ink(0xbdb3a5, M.paving, 0x9d8478).panel(1.2, 1.2);
      floor(b, p, q, t0, t1, 0.06);
      const m = (t0 + t1) / 2,
        n = Math.max(1, Math.round((q - p) / 15)),
        l = (q - p) / n;
      for (let i = 0; i < n; i++) {
        planter(b, p + (i + 0.5) * l, m - 4.6, l - 3.4, 5.2);
        planter(b, p + (i + 0.5) * l, m + 4.6, l - 3.4, 5.2);
        seat(b, p + (i + 0.5) * l, m);
      }
    }
}
export const COURTS = [[-9, 66, 111], [82, 126, 111], [142, 186, 111], [202, 246, 111], [-112, -53, 111], [-95, -53, -113], [-40, 51, -113], [66.5, 130.5, -113], [145.5, 180.5, -113], [195.5, 246, -113]]; // prettier-ignore
// lamp post for the roads: two arms, 9 m
export const lamp = (b) => {
  b.ink(0x8e9496, M.paint).panel(0, 0).loft([[0.22, 0], [0.16, 0.5], [0.1, 9]], 8).rod([0, 8.9, -1.7], [0, 8.9, 1.7], 0.05, 0.05, 5); // prettier-ignore
  b.ink(0x5f6466, M.paint).box(0, 8.9, -1.6, 0.3, 0.1, 0.9).box(0, 8.9, 1.6, 0.3, 0.1, 0.9);
  b.ink(0xffe2b4, M.lamp).panel(0.3, 7).box(0, 8.86, -1.6, 0.24, 0.04, 0.8, 1, { bottom: true }).box(0, 8.86, 1.6, 0.24, 0.04, 0.8, 1, { bottom: true }); // prettier-ignore
};
// mast of the overhead line, one arm; stands beside a track whose middle lies at z = 0
export const catenary = (b) => {
  b.ink(0x969c9d, M.paint).panel(0, 0).box(0, 0, 2.6, 0.24, 7.2, 0.24, 0.8);
  b.rod([0, 6.5, 2.6], [0, 6.1, -0.2], 0.04, 0.04, 4).rod([0, 5.3, 2.6], [0, 6.1, -0.2], 0.03, 0.03, 4).rod([0, 5.5, 1.6], [0, 5.2, -0.5], 0.025, 0.025, 4); // prettier-ignore
  b.ink(0x5a3326, M.paint).rod([0, 6.5, 2.4], [0, 6.44, 2.1], 0.09, 0.09, 6);
};
