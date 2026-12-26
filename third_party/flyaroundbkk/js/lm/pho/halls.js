// The halls: walls, columns, doors and windows under the roofs of roof.js, set out from the survey (plan metres, bearings from the footprints).
import { Q, SQUARE, eight, folded } from './mesh.js';
import { nave } from './nave.js';
import { roof, cross, horn, TILE, EDGE, pediment } from './roof.js';
const WALL = 0xf1ece0,
  GLASS = { red: 0x7a1c16, green: 0x14503a, blue: 0x1c3468 };
// square column with cut corners on a block, gilded lotus on top, and the bracket that props the eave; out: direction the bracket looks (x, z)
export function column(g, x, z, y0, y1, w, out, fine) {
  if (!fine) return g.ink(WALL, Q.white, 0.5).box(x, y0, z, w, y1 - y0, w, 0.9, { top: false });
  const h = y1 - y0,
    r = w / 2,
    S = w < 0.62 ? SQUARE : eight(0.72); // slender ones are plain square posts
  const slim = S === SQUARE ? (_, i) => i !== 3 : () => true;
  g.ink(WALL, Q.white, 0.62).loft([[r * 1.35, y0, 0.8], [r * 1.35, y0 + w * 0.35, 0.8], [r * 1.05, y0 + w * 0.5, 0.75], [r, y0 + w * 0.8, 0.75], [r * 0.9, y1 - w * 0.95, 0.4]].filter(slim), S, x, 0, z); // prettier-ignore
  // lotus petals open under the beam
  g.ink(0xffffff, Q.gold, 0.6, 0, 1).loft(
    [
      [r * 0.95, y1 - w * 0.95],
      [r * 1.45, y1 - w * 0.06],
    ],
    S,
    x,
    0,
    z,
  );
  if (!out) return g;
  // naga bracket: a slender S of carved wood from the post to the eave, with flames along its back
  const [a, b] = out,
    l = Math.min(1.5, h * 0.24),
    k = w * 0.47,
    p = (o, y, t = 0) => [x + a * (k + o * l) - b * t, y1 + y * l, z + b * (k + o * l) + a * t],
    o = { E: false };
  g.ink(0xffffff, Q.gold, 0.7);
  g.tube([[0.06, -1.55, 0], [0.1, -0.9, 0.09], [0.36, -0.44, 0.1], [0.9, 0.02, 0.07]].map(([u, y, r]) => [...p(u, y), r * l]), 3); // prettier-ignore
  // each flame is folded along its middle
  for (const [u, y, u1, y1, u2, y2] of [
    [0.1, -1.24, 0.38, -1.02, 0.15, -0.88],
    [0.2, -0.86, 0.62, -0.68, 0.38, -0.5],
  ]) {
    for (const t of [0.05, -0.05]) g.tri(p(u, y, t * l), p(u1, y1), p(u2, y2, t * l), o);
  }
  return g;
}
// opening with a gilded frame and a pointed crown, on the wall at z (looking to +z), foot at y
export function opening(g, x, y, z, w, h, door, fine) {
  if (!fine)
    return g
      .ink(0x2c1a12, Q.door, 0.3)
      .quad([x - w / 2, y, z + 0.06], [x + w / 2, y, z + 0.06], [x + w / 2, y + h, z + 0.06], [x - w / 2, y + h, z + 0.06]);
  const f = w * 0.16,
    a = w / 2;
  if (door !== null)
    g.ink(door, Q.door, 0.55).quad(
      [x - a, y, z + 0.05],
      [x + a, y, z + 0.05],
      [x + a, y + h, z + 0.05],
      [x - a, y + h, z + 0.05],
    );
  g.ink(0xffffff, Q.gold, 0.7);
  for (const s of [1, -1]) g.box(x + s * (a + f / 2), y - 0.1, z + 0.1, f, h + 0.1, 0.24, 0.9, { E: false, back: false });
  g.box(x, y - 0.32, z + 0.14, w + f * 3.4, 0.24, 0.36, 0.94, { E: false, back: false }).box(
    x,
    y + h,
    z + 0.12,
    w + f * 3,
    f * 1.1,
    0.32,
    0.92,
    { E: false, back: false },
  );
  // crown: two nested gables
  const t = y + h + f * 1.1,
    q = h * 0.42;
  g.ink(GLASS.red, Q.carved, 0.8).tri([x - a * 1.25, t, z + 0.14], [x + a * 1.25, t, z + 0.14], [x, t + q, z + 0.1], { U: [[-a, 0], [a, 0], [0, q]] }); // prettier-ignore
  g.ink(0xffffff, Q.gold, 0.8);
  for (const s of [1, -1])
    g.tube([[x + s * a * 1.42, t + 0.22, z + 0.16, 0.05], [x + s * a * 1.3, t, z + 0.16, 0.075], [x + s * a * 0.55, t + q * 0.52, z + 0.16, 0.07], [x, t + q * 1.12, z + 0.15, 0.05]], 4); // prettier-ignore
  g.tube(
    [
      [x, t + q * 0.95, z + 0.15, 0.06],
      [x, t + q * 1.75, z + 0.15, 0],
    ],
    4,
  );
  return g;
}
// plinth: rectangle l by w, as [height, how much wider] courses; mat of the riser per course
function plinth(g, l, w, courses, fine) {
  let y = 0;
  for (const [h, out, c, m] of courses) {
    g.ink(c, m, 0.55).box(0, y, 0, l + out * 2, h, w + out * 2);
    if (fine && h > 0.5) g.ink(0xe6e0d2, Q.clean, 0.5).box(0, y + h - 0.16, 0, l + out * 2 + 0.24, 0.18, w + out * 2 + 0.24);
    y += h;
  }
  return y;
}
const stair = (g, x, z, a, w, h, fine) => {
  // flight that climbs h towards local -x, its foot at the far end
  const n = Math.round(h / 0.17);
  g.push().move(x, 0, z).turn(a);
  if (!fine) g.ink(0xcfc8b8, Q.stone, 0.4).box(h * 0.6, 0, 0, h * 1.3, h * 0.6, w);
  else {
    g.ink(0xcfc8b8, Q.stone, 0.4);
    for (let i = 0; i < n; i++) g.box((n - i) * 0.3 * 0.5, (i * h) / n, 0, (n - i) * 0.3, h / n, w, 1, { E: false });
    g.ink(WALL, Q.white, 0.6);
    for (const s of [1, -1])
      g.box(n * 0.15, 0, s * (w / 2 + 0.22), n * 0.3 + 0.3, h * 0.7, 0.44).box(
        n * 0.3 + 0.05,
        0,
        s * (w / 2 + 0.22),
        0.5,
        h * 0.95,
        0.56,
      );
  }
  g.pop();
};
/* Great hall: colonnade all round, closed room within. half sizes of the column lines X, Z; bays along and across; floor and eave heights;
   room [half length, half width, top]; doors at the ends, windows along the sides */
function hall(g, o, fine) {
  const { X, Z, nx, nz, base, eave, room, w } = o,
    y0 = plinth(g, X * 2, Z * 2, base, fine);
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (i && j && i < nx && j < nz) continue;
      const ox = i === 0 ? -1 : i === nx ? 1 : 0,
        oz = j === 0 ? -1 : j === nz ? 1 : 0,
        l = Math.hypot(ox, oz);
      column(g, -X + (2 * X * i) / nx, -Z + (2 * Z * j) / nz, y0, eave, w, [ox / l, oz / l], fine);
    }
  const [rx, rz, top] = room;
  // beam over the columns
  g.ink(0xffffff, Q.gold, 0.45);
  for (const s of [1, -1]) {
    g.box(0, eave - 0.05, s * Z, X * 2 + w, 0.4, w * 0.8, 1, { E: false });
    g.box(s * X, eave - 0.05, 0, w * 0.8, 0.4, Z * 2, 1, { E: false });
  }
  g.ink(WALL, Q.white, 0.62);
  const n = o.windows,
    wh = o.wh,
    leaf = fine && o.enter ? null : 0x1a0f0c; // open where one can look in: walls and room are a part of their own, see room()
  if (!o.enter) g.box(0, y0, 0, rx * 2, top - y0, rz * 2);
  // carved frieze along the foot of the long walls
  if (fine) g.ink(0x8f8a80, Q.relief, 0.5);
  for (const s of fine ? [1, -1] : []) g.box(0, y0, s * (rz + 0.02), rx * 2, 1.0, 0.24);
  for (const s of [0, 1]) {
    g.push().turn(s * Math.PI);
    for (let i = 0; i < n; i++) opening(g, -rx + (2 * rx * (i + 0.5)) / n, y0 + 1.3, rz, wh * 0.44, wh, leaf, fine);
    g.pop();
    g.push().turn(s * Math.PI + Math.PI / 2);
    for (const q of o.doors) opening(g, q, y0 + 0.1, rx, wh * 0.56, wh * 1.35, leaf, fine);
    g.pop();
  }
  roof(g, { ...o.roof, fine });
  for (const [x, z, a, ww] of o.stairs || []) stair(g, x, z, a, ww, y0, fine);
}
// the walls of a hall one can enter: with real openings and all that is inside, or closed for whoever is further off
function room(g, o, fine) {
  const { base, room, windows: n, wh, doors } = o,
    [rx, rz, top] = room,
    y0 = base.reduce((s, c) => s + c[0], 0);
  const side = Array.from({ length: n }, (_, i) => [-rx + (2 * rx * (i + 0.5)) / n, wh * 0.44, y0 + 1.3, y0 + 1.3 + wh]),
    end = doors.map((q) => [q, wh * 0.56, y0 + 0.1, y0 + 0.1 + wh * 1.35]);
  if (fine) return nave(g, room, y0, side, end);
  g.ink(WALL, Q.white, 0.62).box(0, y0, 0, rx * 2, top - y0, rz * 2);
  g.ink(0x1a0f0c, Q.door, 0.55);
  for (let k = 0; k < 4; k++) {
    g.push().turn((k * Math.PI) / 2);
    const z = (k % 2 ? rx : rz) + 0.03;
    for (const [x, w, lo, hi] of k % 2 ? end : side)
      g.quad([x - w / 2, lo, z], [x + w / 2, lo, z], [x + w / 2, hi, z], [x - w / 2, hi, z]);
    g.pop();
  }
}
// ordination hall: frame of the double cloister, centre and bearing
export const UBOSOT = { x: -4047.6, y: 195.7, a: 0.2915 };
export function ubosot(g, fine) {
  g.push().at(UBOSOT.x, UBOSOT.y, UBOSOT.a);
  hall(
    g,
    {
      X: 22.1, Z: 11.3, nx: 12, nz: 6, eave: 10.3, w: 0.95,
      base: [[1.15, 2.2, 0xcac4b8, Q.relief], [1.0, 0.7, 0xe9e4d8, Q.white]],
      room: [17.2, 7.2, 14], windows: 9, wh: 3.4, doors: [-3.6, 3.6],
      stairs: [[24.3, -5.6, 0, 2.6], [24.3, 5.6, 0, 2.6], [-24.3, -5.6, Math.PI, 2.6], [-24.3, 5.6, Math.PI, 2.6], [12, 13.5, -Math.PI / 2, 2.2], [-12, 13.5, -Math.PI / 2, 2.2], [12, -13.5, Math.PI / 2, 2.2], [-12, -13.5, Math.PI / 2, 2.2]],
      roof: {
        tiers: [[0, 28, 4.5, 21.3], [4.2, 20.8, 7.2, 17.0], [6.9, 16.5, 9.6, 13.7]],
        runs: [[-10.4, 10.4, 0], [-14, 14, 0.95], [-17.4, 17.4, 1.9]],
        skirt: { x0: -23.8, x1: 23.8, z: 12.9, y: 10.4, xi0: -17.6, xi1: 17.6, zi: 9.0, yi: 12.6 },
        field: TILE.orange, edge: EDGE.green, bw: 0.62, ground: GLASS.red, board: 0.5, horn: 3.0,
      },
    },
    fine,
  ); // prettier-ignore
  g.pop();
}
// hall of the Reclining Buddha
export const RECLINE = { x: -4219.8, y: 190.2, a: 0.385 };
const SLEEP = {
  X: 28.2, Z: 11.5, nx: 14, nz: 6, eave: 10.9, w: 1.0,
  base: [[0.9, 2.3, 0xd2ccbf, Q.stone], [0.95, 0.8, 0xece7db, Q.white]],
  room: [23.4, 7.8, 14], windows: 13, wh: 3.5, doors: [-3.8, 3.8], enter: true,
  stairs: [[30.6, 0, 0, 7], [-30.6, 0, Math.PI, 7], [-18, 13.9, -Math.PI / 2, 2.6], [18, 13.9, -Math.PI / 2, 2.6], [-18, -13.9, Math.PI / 2, 2.6], [18, -13.9, Math.PI / 2, 2.6]],
  roof: {
    tiers: [[0, 30.3, 4.7, 22.9], [4.4, 22.3, 7.3, 18.3], [7.0, 17.7, 9.8, 14.4]],
    runs: [[-14.6, 21.6, 0], [-18.8, 23.5, 1.0], [-23, 25.4, 2.0]],
    skirt: { x0: -30.2, x1: 30.2, z: 13.1, y: 11.0, xi0: -23.2, xi1: 25.6, zi: 9.2, yi: 13.2 },
    field: TILE.green, edge: EDGE.orange, bw: 0.7, ground: GLASS.blue, board: 0.52, horn: 3.1,
  },
}; // prettier-ignore
const inHall = (f) => (g, fine) => {
  f(g.push().at(RECLINE.x, RECLINE.y, RECLINE.a), SLEEP, fine);
  g.pop();
};
export const reclining = inHall(hall);
export const recliningRoom = inHall(room);
// preaching hall in the south-west corner
export function study(g, fine) {
  g.push().at(-4166.1, 91.5, 0.392);
  hall(
    g,
    {
      X: 21.6, Z: 9.4, nx: 11, nz: 5, eave: 6.9, w: 0.75,
      base: [[0.6, 1.8, 0xd2ccbf, Q.stone], [0.6, 0.6, 0xece7db, Q.white]],
      room: [17, 6, 9], windows: 8, wh: 2.5, doors: [-2.8, 0, 2.8],
      stairs: [[22.4, 0, 0, 5], [-22.4, 0, Math.PI, 5]],
      roof: {
        tiers: [[0, 19.2, 3.5, 14.4], [3.2, 14.0, 5.7, 11.4], [5.4, 11.0, 7.9, 9.1]],
        runs: [[-11.5, 11.5, 0], [-14.4, 14.4, 0.7], [-17.4, 17.4, 1.4]],
        skirt: { x0: -23.4, x1: 23.4, z: 11.1, y: 7.0, xi0: -17.6, xi1: 17.6, zi: 7.4, yi: 8.6 },
        field: TILE.dark, edge: EDGE.cream, bw: 0.5, ground: GLASS.green, board: 0.42,
      },
    },
    fine,
  ); // prettier-ignore
  g.pop();
}
// the four halls that stand across the inner cloister, each on one side
export function vihara(g, k, fine) {
  g.push().at(UBOSOT.x, UBOSOT.y, UBOSOT.a + (k * Math.PI) / 2);
  g.move(k % 2 ? 44.3 : 54.4, 0, k % 2 ? 0.2 : 0);
  const y0 = plinth(g, 34, 10.8, [[0.75, 0.6, 0xd0cabd, Q.stone], [0.5, 0, 0xece7db, Q.white]], fine); // prettier-ignore
  g.ink(WALL, Q.white, 0.62).box(0, y0, 0, 24, 9.4 - y0, 8.2);
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      column(g, s * 16.2, -4.7 + i * 3.13, y0, 7.7, 0.62, [s, 0], fine);
      if (fine) column(g, s * 13.7, -4.7 + i * 3.13, y0, 8.6, 0.55, null, true);
    }
    g.push().turn(s > 0 ? 0 : Math.PI);
    for (let i = 0; i < 6; i++) opening(g, -10 + i * 4, y0 + 1.1, 4.1, 1.05, 2.3, 0x1a0f0c, fine);
    if (fine) for (let i = 0; i < 8; i++) column(g, -10.5 + i * 3, 5.0, y0, 7.9, 0.5, [0, 1], true);
    g.pop();
    g.push().turn((s * Math.PI) / 2);
    opening(g, 0, y0 + 0.1, 12, 1.9, 3.6, 0x140c0a, fine);
    g.pop();
    stair(g, s * 17.5, 0, s > 0 ? 0 : Math.PI, 5, y0, fine);
  }
  roof(g, {
    tiers: [[0, 19.2, 2.9, 14.2], [2.65, 13.8, 4.7, 11.2], [4.45, 10.8, 6.5, 8.9]],
    runs: [[-9.6, 9.6, 0], [-13.8, 13.8, 0.85], [-17.4, 17.4, 1.7]],
    field: TILE.orange, edge: EDGE.green, bw: 0.42, ground: GLASS.green, board: 0.38, horn: 2.3, fine,
  }); // prettier-ignore
  g.pop();
}
// a row of columns before a dim room, on one face looking to -z (or +z with x0 > x1): stands for the real ones in the distance
const colonnade = (g, x0, x1, y0, y1, z, bay, dark = 0x4a2a1c, glow = 0.8) =>
  g.ink(dark, Q.inside, glow, 0, bay / 8).quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], { U: [[bay * 0.5 + Math.abs(x1 - x0), 0], [bay * 0.5, 0], [bay * 0.5, 3], [bay * 0.5 + Math.abs(x1 - x0), 3]] }); // prettier-ignore
// open gallery from x0 to x1: wall along +z, columns along -z, a row of places for images on the plinth against the wall
export function gallery(g, x0, x1, o, fine, seats) {
  const L = x1 - x0,
    c = (x0 + x1) / 2,
    { W, eave, tiers } = o,
    n = Math.max(1, Math.round(L / (o.bay || 3.1))),
    glow = o.glow ?? 0.5,
    [m0, m1] = o.mitre || [0, 0],
    plain = { E: false },
    // box along the gallery between its (mitred) ends
    bar = (y, z, h, w) => {
      const a = x0 + m0 * (z + w / 2),
        b = x1 + m1 * (z + w / 2);
      g.box((a + b) / 2, y, z, b - a, h, w, 1, plain);
    };
  g.ink(0xd2cbbc, Q.stone, 0.4);
  bar(0, 0, 0.62, W * 2 - 0.5);
  g.ink(WALL, Q.white, glow);
  bar(0.6, W - 1.0, eave - 0.3, 0.42);
  if (fine) {
    // outside: base, cornice and piers
    g.ink(0xf4efe4, Q.clean, glow);
    bar(0.6, W - 0.76, 0.5, 0.2);
    bar(eave - 0.35, W - 0.76, 0.22, 0.24);
    for (let i = 0; i <= n; i++)
      g.box(x0 + (L * i) / n, 0.6, W - 0.74, 0.42, eave - 0.6, 0.2, 1, { E: false, back: false, top: false });
    // inside: bright wall, bench for the images, painted ceiling
    const face = (y, z0, z1, h) =>
      g.quad([x1 + m1 * z0, y, z0], [x0 + m0 * z0, y, z0], [x0 + m0 * z1, y + h, z1], [x1 + m1 * z1, y + h, z1]);
    g.ink(0xeee8da, Q.clean, 0.75);
    face(0.62, W - 1.25, W - 1.25, eave - 0.4);
    g.ink(0xd9d4c8, Q.relief, 0.6)
      .box(c, 0.62, W - 1.9, L, 0.62, 1.1)
      .ink(0xf4efe4, Q.clean, 0.6)
      .box(c, 1.24, W - 1.92, L, 0.08, 1.2, 1, plain);
    g.ink(0x7a2416, Q.wood, 0.7, 1);
    face(eave + 0.25, W - 1, 1 - W, 0);
    const m = Math.max(1, Math.round(L / 1.9));
    if (seats) for (let i = 0; i < m; i++) seats(g, x0 + ((i + 0.5) / m) * L, 1.32, W - 1.95);
    for (let i = 0; i <= n; i++) {
      column(g, x0 + (L * i) / n, 1.0 - W, 0.62, eave, o.w || 0.5, [0, -1], true);
      if (W > 4) column(g, x0 + (L * i) / n, 0.3, 0.62, eave + 0.4, 0.45, null, true);
    }
  } else colonnade(g, x0, x1, 0.62, eave + 0.1, 1.2 - W, L / n);
  roof(g, { ...o, runs: [[x0 - (o.lap ?? 0.4), x1 + (o.lap ?? 0.4), 0]], open: o.open || [1, -1], fine, tiers });
}
export const INNER = { W: 4.35, eave: 4.7, tiers: [[0, 10.0, 2.7, 6.6], [2.45, 6.2, 4.4, 4.8]], field: TILE.dark, edge: EDGE.cream, bw: 0.24, w: 0.55, glow: 0.55 }, // prettier-ignore
  OUTER = { W: 2.5, eave: 3.5, tiers: [[0, 6.6, 2.45, 3.6]], field: TILE.orange, edge: EDGE.green, bw: 0.3, w: 0.42, bay: 2.8 };
// the double cloister round the ordination hall. seats(g, x, y, z) puts an image there
export function cloister(g, fine, seats, only) {
  const at = (x, n, a) => g.push().at(UBOSOT.x, UBOSOT.y, UBOSOT.a).move(x, 0, -n).turn(a);
  const PAV = [[0, 11.6, 2.3, 8.0], [2.05, 7.6, 4.1, 5.7]], // prettier-ignore
    PAVO = [[0, 8.2, 2.1, 5.2]];
  for (const sx of [1, -1])
    for (const sn of [1, -1]) {
      if (only !== undefined && only !== (sx > 0 ? 0 : 2) + (sn > 0 ? 0 : 1)) continue;
      // inner: north and south sides, then east and west; the wall is always on the outside
      at(sx * 23.7, sn * 36, sn > 0 ? Math.PI : 0);
      gallery(g, -17.4, 17.4, INNER, fine, seats);
      g.pop();
      at(sx * 46.4, sn * 19, (sx * Math.PI) / 2);
      gallery(
        g,
        -13,
        13,
        { ...INNER, tiers: INNER.tiers.map((t) => [t[0] * 1.12, t[1], t[2] * 1.12, t[3]]), W: 4.9 },
        fine,
        seats,
      );
      g.pop();
      at(sx * 47, sn * 37.1, 0);
      g.ink(0xd2cbbc, Q.stone, 0.4).box(0, 0, 0, 13, 0.62, 10.8);
      g.ink(WALL, Q.white, 0.55).box(sx * 1.2, 0.6, -sn * 0.8, 8.4, 5.4, 7);
      if (fine) {
        // moulded foot, and a window in each outer wall
        g.ink(0xf4efe4, Q.clean, 0.55).box(sx * 1.2, 0.6, -sn * 0.8, 8.8, 0.35, 7.4, 1, { E: false }).box(sx * 1.2, 0.95, -sn * 0.8, 8.6, 0.2, 7.2, 1, { E: false }); // prettier-ignore
        for (let k = 0; k < 4; k++) {
          g.push()
            .move(sx * 1.2, 0, -sn * 0.8)
            .turn((k * Math.PI) / 2);
          for (const q of k % 2 ? [0] : [-2, 2]) opening(g, q, 1.75, k % 2 ? 4.2 : 3.5, 1.15, 2.5, 0x5a1a12, true);
          g.pop();
        }
      }
      if (fine)
        for (const [a, b] of [[5.6, 2.2], [5.6, -2.2], [-5.6, 2.2], [2.4, 4.6], [-2.4, 4.6]]) column(g, sx * a, -sn * b, 0.62, 5.6, 0.5, null, true); // prettier-ignore
      cross(g, 6.7, 5.7, PAV, { field: TILE.dark, edge: EDGE.cream, bw: 0.24, ground: GLASS.red, board: 0.3, horn: 1.7, fine });
      g.pop();
      // outer: lower, tied to the halls and to the inner corners
      at(sx * 19.6, sn * 51.8, sn > 0 ? Math.PI : 0);
      gallery(g, -14, 14, OUTER, fine, seats);
      g.pop();
      at(sx * 35.9, sn * 44.6, (sx * Math.PI) / 2);
      gallery(g, -4.4, 4.4, OUTER, fine, seats);
      g.pop();
      at(sx * 63, sn * 14.8, (sx * Math.PI) / 2);
      gallery(g, -8.6, 8.6, OUTER, fine, seats);
      g.pop();
      at(sx * 56, sn * 26.2, sn > 0 ? Math.PI : 0);
      gallery(g, -4.3, 4.3, OUTER, fine, seats);
      g.pop();
      for (const [x, n] of [[36.4, 52.1], [63.6, 26.4]]) {
        at(sx * x, sn * n, 0);
        g.ink(0xd2cbbc, Q.stone, 0.4).box(0, 0, 0, 7, 0.62, 6.6);
        g.ink(WALL, Q.white, 0.55).box(0, 0.6, 0, 4.4, 3.6, 4.2);
        cross(g, 3.7, 3.5, PAVO, { field: TILE.orange, edge: EDGE.green, bw: 0.3, ground: GLASS.red, board: 0.24, horn: 1.3, fine });
        g.pop();
      } // prettier-ignore
    }
}
// low wall round the ordination hall, with the eight boundary stones in their marble houses
export function boundary(g, fine) {
  g.push().at(UBOSOT.x, UBOSOT.y, UBOSOT.a);
  const X = 28.2,
    Z = 19.4;
  g.ink(0xcfc8b8, Q.stone, 0.4).box(0, 0, 0, X * 2 + 1.4, 0.4, Z * 2 + 1.4);
  const run = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0);
    g.push().move((x0 + x1) / 2, 0.4, (z0 + z1) / 2);
    if (Math.abs(x1 - x0) < 0.1) g.turn(Math.PI / 2);
    g.ink(0xe8e3d6, Q.white, 0.5).box(0, 0, 0, l, 0.95, 0.4);
    if (fine) {
      g.ink(0xf4efe4, Q.clean, 0.5).box(0, 0.95, 0, l + 0.2, 0.14, 0.62);
      g.ink(0xb9b4a8, Q.relief, 0.5).box(0, 0.12, 0, l - 0.5, 0.7, 0.48);
      for (const s of [1, -1]) g.ink(0xf4efe4, Q.clean, 0.5).box((s * l) / 2, 0, 0, 0.55, 1.35, 0.55).loft([[0.3, 1.35], [0.36, 1.5], [0.12, 1.75], [0, 2.1]], 6, (s * l) / 2, 0, 0); // prettier-ignore
    }
    g.pop();
  };
  for (const s of [1, -1]) {
    for (const [a, b] of [[-X, -14], [-10, -1.8], [1.8, 10], [14, X]]) run(a, s * Z, b, s * Z); // prettier-ignore
    for (const [a, b] of [[-Z, -7.5], [-3.7, 3.7], [7.5, Z]]) run(s * X, a, s * X, b); // prettier-ignore
  }
  for (const [x, z] of [[X, Z], [X, 0], [X, -Z], [0, -Z], [-X, -Z], [-X, 0], [-X, Z], [0, Z]]) {
    g.push().move(x, 0.4, z);
    g.ink(0xefeae0, Q.clean, 0.8);
    if (!fine) g.box(0, 0, 0, 1.3, 2.6, 1.3).loft([[0.8, 2.6], [0, 4.6]], 5); // prettier-ignore
    else {
      g.loft([[0.95, 0], [0.95, 0.3], [0.8, 0.4], [0.72, 0.6], [0.86, 0.95], [0.86, 1.1]], folded(1, 0.2)); // prettier-ignore
      for (const a of [1, -1]) for (const b of [1, -1]) g.box(a * 0.56, 1.1, b * 0.56, 0.22, 1.5, 0.22);
      g.box(0, 1.1, 0, 0.7, 1.05, 0.16, 0.4);
      g.loft([[1.0, 2.6], [1.0, 2.75], [0.78, 2.85], [0.8, 3.05], [0.55, 3.15], [0.58, 3.35], [0.36, 3.5], [0.38, 3.65], [0.16, 3.9], [0.06, 4.6], [0, 5.0]], folded(1, 0.2)); // prettier-ignore
    }
    g.pop();
  } // prettier-ignore
  g.pop();
}
// plain hall: pavilions along the walls, corner halls. [x, y, length, width, bearing]; o: { h eave, open, colour set, tiers count }
export function sala(g, [x, y, L, W, a], o, fine) {
  const h = o.h || 3.6,
    hw = W / 2,
    rise = hw * 1.14,
    X = L / 2 - 0.9,
    Z = hw - 0.95,
    n = Math.max(2, Math.round((X * 2) / 3.2));
  g.push().at(x, y, a);
  g.ink(0xd2cbbc, Q.stone, 0.4).box(0, 0, 0, L - 0.6, 0.55, W - 0.6);
  if (o.open !== true) {
    g.ink(WALL, Q.white, 0.55).box(0, 0.55, 0, X * 2 - 0.4, h - 0.2, Z * 2 - 1.6);
    for (const s of fine ? [0, 1] : []) {
      g.push().turn(s * Math.PI);
      for (let i = 0; i < n; i++) opening(g, -X + (2 * X * (i + 0.5)) / n, 1.2, Z - 0.8, 0.95, h * 0.5, 0x5a1a12, false);
      g.turn(Math.PI / 2);
      if (W > 6) opening(g, 0, 0.6, X - 0.2, 1.5, h * 0.66, 0x5a1a12, false);
      g.pop();
    }
  }
  if (!fine)
    for (const s of [1, -1]) colonnade(g, -X * s, X * s, 0.55, h + 0.1, -Z * s, (X * 2) / n, o.open ? undefined : 0xc2b7a8, 0.55);
  for (let i = 0; fine && i <= n; i++)
    for (const s of [1, -1]) column(g, -X + (2 * X * i) / n, s * Z, 0.55, h, 0.46, fine ? [0, s] : null, fine);
  roof(g, {
    tiers: W < 8.7 ? [[0, h + rise, hw * 0.55, h + rise * 0.4], [hw * 0.5, h + rise * 0.34, hw + 0.05, h]] : [[0, h + rise, hw * 0.42, h + rise * 0.5], [hw * 0.38, h + rise * 0.45, hw * 0.72, h + rise * 0.19], [hw * 0.68, h + rise * 0.15, hw + 0.1, h - 0.05]],
    runs: L > 15 ? [[-L * 0.32, L * 0.32, 0], [-L / 2, L / 2, 0.45]] : [[-L / 2, L / 2, 0]],
    field: o.field ?? TILE.orange, edge: o.edge ?? EDGE.green, bw: 0.3, ground: o.ground ?? GLASS.green, board: 0.27, horn: 1.5, gable: 0.6, fine,
  }); // prettier-ignore
  g.pop();
}
// two wings that meet at a corner
export function corner(g, C, A, B, fine) {
  for (const [P, k] of [[A, 0], [B, 1]]) {
    const dx = P[0] - C[0],
      dy = P[1] - C[1],
      l = Math.hypot(dx, dy),
      L = l + 4.4,
      f = (L / 2 - 4.4) / l;
    sala(g, [C[0] + dx * f, C[1] + dy * f, L - k * 0.3, 8.8, Math.atan2(dy, dx)], { h: 4.6, ground: GLASS.blue }, fine);
  } // prettier-ignore
}
// library with a crown of porcelain on four porches
export function mondop(g, fine) {
  g.push().at(-4188.2, 142.3, 0.352);
  const F = folded(2, 0.2);
  g.ink(0xd2cbbc, Q.stone, 0.5).loft(
    [
      [8.6, 0],
      [8.6, 0.6],
      [8.2, 0.6],
    ],
    F,
  );
  g.ink(0xece7db, Q.white, 0.6).loft([[8.0, 0.6], [8.0, 1.6], [7.7, 1.7]], F).ink(0xd8d1c2, Q.stone, 0.5).loft([[7.7, 1.7], [0, 1.71]], F); // prettier-ignore
  g.ink(WALL, Q.white, 0.7).box(0, 1.7, 0, 7.6, 6.2, 7.6);
  for (let k = 0; k < 4; k++) {
    g.push().turn((k * Math.PI) / 2);
    opening(g, 0, 1.8, 3.8, 1.8, 3.4, 0x140c0a, fine);
    for (const x of [-5.4, -2.9, 2.9, 5.4]) column(g, x, 6.3 - (Math.abs(x) > 3 ? 1.6 : 0), 1.7, 6.6, 0.55, [0, 1], fine);
    stair(g, 0, 7.8, -Math.PI / 2, 2.6, 1.7, fine);
    // porch gable
    roof(g.push().turn(-Math.PI / 2), {
      tiers: [[0, 11.4, 2.0, 8.6], [1.8, 8.3, 3.7, 6.7]], runs: [[2, 7.4, 0]], open: [-1],
      field: TILE.green, edge: EDGE.yellow, bw: 0.3, ground: GLASS.blue, board: 0.3, horn: 1.8, fine,
    }); // prettier-ignore
    g.pop().pop();
  }
  // tiers of the crown
  const T = [];
  for (let i = 0; i < 6; i++) {
    const r = 5.6 * Math.pow(1 - i / 7, 1.25) + 0.3,
      y = 7.6 + i * 1.55;
    T.push([r * 1.08, y], [r, y + 0.42], [r * 0.82, y + 0.98], [r * 0.8, y + 1.55]);
  }
  g.ink(0xe2dcc6, Q.china, 0.9, 0.36, 0.45).loft(fine ? T : T.filter((_, i) => i % 2 === 0), fine ? F : eight(0.6));
  g.ink(0xdf9a34, Q.china, 0.9, 0.24, 0.0).loft([[0.95, 16.9], [1.15, 17.3], [0.8, 17.6], [0.85, 18.1], [0.55, 18.4], [0.6, 18.9], [0.36, 19.3], [0.2, 21]], fine ? 12 : 6); // prettier-ignore
  g.ink(0xffffff, Q.gold, 0.7).loft([[0.2, 21], [0.28, 21.2], [0.1, 21.5], [0, 23.4]], 5); // prettier-ignore
  g.pop();
}
// bell towers: open brick storeys and a little crown
export function belfry(g, x, y, a, fine) {
  g.push().at(x, y, a);
  g.ink(0xd2cbbc, Q.stone, 0.4).box(0, 0, 0, 8.6, 0.5, 8.6).ink(WALL, Q.white, 0.6).box(0, 0.5, 0, 6, 4.6, 6, 0.96);
  for (let k = 0; k < 4; k++) {
    g.push().turn((k * Math.PI) / 2);
    opening(g, 0, 0.55, 2.98, 1.4, 2.4, 0x5a1a12, fine);
    if (fine) {
      // parapet of green glazed tiles, and porcelain strips up the corners
      g.ink(0x2f7a52, Q.china, 0.7, 0.3, 0.45).box(0, 5.35, 2.98, 3.9, 0.85, 0.18);
      for (const s of [1, -1])
        g.ink(0xf4efe4, Q.china, 0.7, 0.32, 0.45).quad(
          [s * 2.62 - 0.32, 0.6, 3.03],
          [s * 2.62 + 0.32, 0.6, 3.03],
          [s * 2.58 + 0.32, 4.9, 2.92],
          [s * 2.58 - 0.32, 4.9, 2.92],
        );
    }
    g.ink(WALL, Q.white, 0.6).box(2.3, 5.1, 2.3, 0.7, 3.8, 0.7);
    pediment(g.push().turn(-Math.PI / 2), 3.0, [[0, 12, 3.0, 8.9]], GLASS.green, 0.8); // prettier-ignore
    if (fine) {
      for (const s of [1, -1]) g.ink(0xffffff, Q.gold, 0.7).tube([[3.05, 12.1, 0, 0.13], [3.05, 9.3, s * 2.8, 0.15], [3.05, 9.2, s * 3.3, 0.12], [3.05, 9.7, s * 3.5, 0]], 4); // prettier-ignore
      horn(g, 3.0, 12.1, 0, 1.1, 1);
    }
    g.pop().pop();
  }
  g.ink(0xefe9dc, Q.clean, 0.5).box(0, 5.1, 0, 6.4, 0.25, 6.4).box(0, 8.8, 0, 6.6, 0.3, 6.6);
  g.ink(0xffffff, Q.bell, 0.5).loft([[0.75, 5.9], [0.7, 6.1], [0.55, 6.9], [0.3, 7.5], [0, 7.6]], 10); // prettier-ignore
  g.ink(0x2f7a52, Q.china, 0.9, 0.3, 0.3).loft([[3.2, 9.1], [2.6, 9.9], [2.7, 10.2], [1.9, 11], [1.95, 11.3], [1.2, 12.2], [1.25, 12.5], [0.5, 13.6], [0.15, 14.8], [0, 16]], fine ? folded(1, 0.2) : 6); // prettier-ignore
  g.pop();
}
