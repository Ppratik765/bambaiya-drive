// Black box of stacked frames on the corner, white roof, and the office tower that stands in its eastern half.
import { band, each, face, lerp, pot, shift, slab, dist } from './common.js';
import { SHOPS } from '../sign.js';
import { poster } from './posters.js';
const { cos, sin, PI, floor, max, round } = Math;
const TOP = 41.4;
// edge of the white roof, counter-clockwise from the western corner; the last long side faces north
const R = [[44.6, 254.1], [50.6, 247.1], [82.1, 200.6], [117.5, 194.6], [124.6, 203], [127.3, 222], [129.7, 234.46], [135.93, 239.21], [112.57, 271.87], [49.6, 282]]; // prettier-ignore

export function* discovery(k) {
  k.take(19);
  const base = { from: 'mall-glass', corner: 0, crown: 0, street: 'none', relief: { canopy: 0 }, room: 'shop', night: 'shop' };
  // dark glass wall behind the boxes
  k.style({ ...base, name: 'sd-dark', bay: 1.75, floor: 5.9, sill: 0.35, wall: 0x1f2225, glass: 0x1d262b, trim: 0x34383b, slab: [0.3, 0.1], fins: [1, 0.07, 0.22], lit: 0.75, warm: 0.62, roomBays: 4, dirt: 0.25 }); // prettier-ignore
  // what the frames hold: clear glass, perforated metal, slats (milk glass is a plain solid)
  k.style({ ...base, name: 'sd-clear', bay: 1.5, floor: 5.9, sill: 0.1, head: 0.05, side: 0.03, wall: 0x2a2e31, glass: 0x33454d, trim: 0x4b5054, lit: 1.5, warm: 0.6, roomBays: 5, depth: 7, shine: 0.22 }); // prettier-ignore
  k.style({ ...base, name: 'sd-mesh', bay: 0.98, floor: 0.98, side: 0.24, sill: 0.24, head: 0.24, recess: 0.1, panes: [1, 1], mullion: 0, frame: 0, wall: 0x3b4043, mat: 'metal', glass: 0x15181a, shine: 0.05, lit: 1.1, warm: 0.75, curtain: 1.4, roomBays: 24, room: 'flat', night: 'all', spandrel: 'wall', slab: [0, 0], fins: [0, 0, 0] }); // prettier-ignore
  k.style({ ...base, name: 'sd-slats', bay: 1.4, floor: 5.9, louvres: [16, 0.12, 0.2], wall: 0x55595b, trim: 0x7b7f80, glass: 0x20282c, lit: 0.8 }); // prettier-ignore
  k.style({ name: 'sd-street', from: 'mall-glass', street: 'shop', ground: 6, streetBay: 7, wall: 0x1b1d1f, trim: 0x2b2e30, crown: 0, relief: { canopy: 0 } }); // prettier-ignore
  // front line on the south-west stands lower: the main roof is set back behind a white ledge
  const sw = face(R[1], R[2]),
    ledge = 35.4,
    back = 4.6;
  const wall = (i, y0, y1, s, o = {}) => k.wall([R[i], R[(i + 1) % R.length]], y0, y1, s, o);
  for (let i = 0; i < R.length; i++) {
    if (i === 7) continue; // the tower comes down here
    const y1 = i === 1 ? ledge : TOP;
    if (i === 8) {
      wall(i, 0, 6.4, 'carpark', { seed: 0.4 });
      wall(i, 6.4, y1, 'sd-mesh', { seed: 0.4 });
      continue;
    }
    wall(i, 0, 6, 'sd-street', { seed: 0.4, street: true });
    wall(i, 6, y1, 'sd-dark', { seed: 0.4 });
  }
  yield;
  boxes(k, sw);
  yield;
  // roofs
  const a = [sw.at(0, -back), sw.at(sw.L, -back)],
    M = [R[0], [47.4, 251], a[0], a[1], R[3], R[4], R[5], R[6], R[7], R[8], R[9]]; // prettier-ignore
  k.wall(a, ledge - 1, TOP, 'sd-dark', { up: true, seed: 0.5 });
  k.flat([R[1], R[2], a[1], a[0]], ledge - 0.1, 'roof-white');
  k.flat(M, TOP - 0.9, 'roof-white', { a: sw.a, seed: 0.3 });
  k.solid((b) => {
    b.ink(0xe9e9e6, k.H.white);
    band(b, [...M, M[0]], TOP - 0.9, TOP + 0.15, 0.25, 0.4);
    band(b, [R[1], R[2]], ledge - 0.7, ledge + 0.5, 0.5, 0.4);
    // expansion joints and the walkway across the sheet
    b.ink(0x8e908e, k.H.metal);
    for (const u of [6, 47]) band(b, [sw.at(u, -back - 0.5), sw.at(u, -36)], TOP - 0.88, TOP - 0.72, 0.35, 0.35);
    band(b, [sw.at(6, -9.4), sw.at(47, -9.4)], TOP - 0.88, TOP - 0.6, 0.8, 0.8);
    band(
      b,
      [
        [118, 213],
        [126, 208.6],
      ],
      TOP - 0.88,
      TOP - 0.7,
      0.3,
      0.3,
    );
    band(
      b,
      [
        [62, 262],
        [82, 254.4],
      ],
      TOP - 0.88,
      TOP - 0.7,
      0.3,
      0.3,
    );
  });
  for (let i = 0; i < 11; i++) k.part('mushroom', ...sw.at(13 + i * 2.7, -19.6), TOP - 0.9, { s: 1.7 });
  for (let i = 0; i < 6; i++) k.part('mushroom', ...sw.at(16 + i * 5, -24.4), TOP - 0.9, { s: 1.4 });
  for (let i = 0; i < 5; i++) k.part('mushroom', 116 + (i % 2) * 3.4, 200.4 + i * 2.6, TOP - 0.9, { s: 1.4 });
  k.part('hatch', ...sw.at(8.6, -21), TOP - 0.9, { a: sw.a, s: 1.5 });
  k.part('hatch', 60, 270, TOP - 0.9, { a: sw.a, s: 1.5 });
  // sunken corner with plant next to the tower's northern foot
  k.solid((b) => band(b.ink(0xe4e4e0, k.H.white), [[96, 273.4], [97.4, 264.6], [108.6, 272.2]], TOP - 0.9, TOP + 1.6, 0.2, 0.2, true)); // prettier-ignore
  for (let i = 0; i < 3; i++) k.part('vrf', 99 + i * 2, 268.6 + i * 1.3, TOP - 0.9, { a: 0.6, s: 1.2 });
  yield;
  street(k, sw);
}

// The skin: picture frames of many sizes stacked on one grid in front of the dark glass. White and charcoal frames, each with
// something else inside: a lit shop, milk glass, black mesh, slats, or a poster made of light.
const SIZES = [[4, 2], [3, 2], [2, 3], [3, 3], [2, 2], [2, 2], [3, 1], [2, 1], [1, 2], [1, 1]]; // prettier-ignore
const WALLS = ['street', 'film', 'watch'];
function boxes(k, sw) {
  const r = k.U.rnd(4021),
    y0 = 5.9;
  let shown = 0;
  for (const i of [1, 2, 3, 4, 5, 8, 9]) {
    const f = i === 1 ? sw : face(R[i], R[(i + 1) % R.length]),
      quiet = i === 8, // the service side: charcoal only, hardly any light
      top = i === 1 ? 35.3 : 41.1,
      cols = max(3, round(f.L / 2.95)),
      rows = i === 1 ? 10 : 12,
      w = f.L / cols,
      h = (top - y0) / rows,
      used = new Set(),
      free = (c, q, m, n) => {
        for (let a = c; a < c + m; a++)
          for (let b = q; b < q + n; b++) if (a >= cols || b >= rows || used.has(a * 99 + b)) return false;
        return true;
      },
      fill = (c, q, m, n) => {
        for (let a = c; a < c + m; a++) for (let b = q; b < q + n; b++) used.add(a * 99 + b);
      };
    // room for the big screens and the name
    if (i === 1) (fill(5, 4, 10, 4), fill(4, 9, 11, 1));
    if (i === 2) (fill(cols - 6, 2, 6, 4), fill(1, 7, 8, 1));
    if (i === 3) fill(0, 2, cols, 4);
    for (let q = 0; q < rows; q++)
      for (let c = 0; c < cols; c++) {
        if (used.has(c * 99 + q)) continue;
        const [m, n] = SIZES.slice(floor(r() * 7)).find(([a, b]) => free(c, q, a, b)) || [1, 1];
        fill(c, q, m, n);
        const t = r();
        if (t < (quiet ? 0.4 : 0.16)) continue; // the dark glass shows
        const big = m * n >= 6,
          light = !quiet && r() < 0.52,
          out = 0.55 + r() * r() * 1.9 + (big ? 0.5 : 0),
          u0 = c * w + 0.07,
          u1 = (c + m) * w - 0.07,
          a = y0 + q * h + 0.07,
          z = y0 + (q + n) * h - 0.07,
          lip = big ? 0.3 : 0.2,
          art = big && !quiet && shown < 7 && m >= n && r() < 0.4,
          v = r(),
          kind = quiet ? (v < 0.7 ? 'sd-mesh' : 'sd-slats') : big ? (v < 0.75 ? 'sd-clear' : 'sd-mesh') : v < 0.34 ? 'sd-clear' : v < 0.62 ? 'milk' : v < 0.86 ? 'sd-mesh' : 'sd-slats'; // prettier-ignore
        frame(k, f, u0, u1, a, z, out, lip, light ? 0xe9eae8 : quiet ? 0x2c2f31 : v < 0.5 ? 0x1f2224 : 0x6a6e70, big && !art);
        const s = [f.at(u0 + lip, out - 0.42), f.at(u1 - lip, out - 0.42)];
        if (art) {
          const L = u1 - u0 - 2 * lip;
          k.sign({ ...poster(WALLS[shown++ % 3]), wall: s, t: 0.5, h: a + lip, w: L, high: z - a - 2 * lip, out: 0.02, depth: 0.05, bright: 1.15, px: 34 }); // prettier-ignore
        } else if (kind === 'milk') milk(k, f, u0 + lip, u1 - lip, a + lip, z - lip, out - 0.42, r);
        else k.wall(s, a + lip, z - lip, kind, { up: true, seed: r(), relief: false });
      }
  }
  k.screen({ path: [sw.at(15.2, 1.7), sw.at(43.2, 1.7)], h: y0 + 4 * 2.94 + 0.25, high: 11.2, power: 1.15, seed: 0.37 });
  const s = face(R[2], R[3]);
  k.screen({ path: [s.at(s.L - 17.4, 2.2), s.at(s.L - 0.2, 2.2), face(R[3], R[4]).at(10.6, 2)], h: y0 + 2 * 2.93 + 0.3, high: 11, power: 1.1, seed: 0.81 }); // prettier-ignore
}
// panes of milk glass, lit from behind
function milk(k, f, u0, u1, a, z, out, r) {
  const n = max(1, round((u1 - u0) / 1.4)),
    w = (u1 - u0) / n,
    tone = [0xb4c2c8, 0xc6cecf, 0xd3cbbb][floor(r() * 3)];
  k.solid((b) => {
    b.ink(0x2a2d2f, k.H.metal);
    slab(b, f, u0, u1, a, z, out - 0.03, -out + 0.06);
    b.ink(tone, k.H.lamp);
    for (let i = 0; i < n; i++) slab(b, f, u0 + i * w + 0.03, u0 + (i + 1) * w - 0.03, a + 0.03, z - 0.03, out, -out + 0.04);
  });
}
// one frame: four sides, a flat lip, deep reveals; a line of light runs round inside the larger ones
function frame(k, f, u0, u1, a, z, out, lip, color, glow) {
  k.solid((b) => {
    const v = (u, y, o) => {
        const p = f.at(u, o);
        return b.P(p[0], y, -p[1]);
      },
      ring = [[u0, a], [u1, a], [u1, z], [u0, z]], // prettier-ignore
      hole = [[u0 + lip, a + lip], [u1 - lip, a + lip], [u1 - lip, z - lip], [u0 + lip, z - lip]], // prettier-ignore
      deep = out - 0.44;
    b.at(0, 0, 0, 0).ink(color, k.H.metal);
    for (let i = 0; i < 4; i++) {
      const p = ring[i],
        q = ring[(i + 1) % 4],
        c = hole[i],
        d = hole[(i + 1) % 4];
      b.quad(v(...p, 0), v(...q, 0), v(...q, out), v(...p, out));
      b.quad(v(...p, out), v(...q, out), v(...d, out), v(...c, out));
      b.quad(v(...c, out), v(...d, out), v(...d, deep), v(...c, deep));
    }
    if (!glow) return;
    b.ink(0xfff3e2, k.H.neon);
    const e = 0.07;
    slab(b, f, u0 + lip, u1 - lip, z - lip - e, z - lip, out - 0.06, -(out - 0.16));
    slab(b, f, u0 + lip, u1 - lip, a + lip, a + lip + e, out - 0.06, -(out - 0.16));
    for (const u of [u0 + lip, u1 - lip - e]) slab(b, f, u, u + e, a + lip, z - lip, out - 0.06, -(out - 0.16));
  });
}

function street(k, sw) {
  const s = face(R[2], R[3]),
    e = face(R[4], R[5]);
  k.sign({ text: 'SIAM DISCOVERY', wall: [R[1], R[2]], t: 0.5, h: 32, w: 24, high: 2.6, style: 'letters', color: 0xffffff, out: 1.4 }); // prettier-ignore
  k.sign({ text: 'SIAM DISCOVERY', wall: [R[2], R[3]], t: 0.41, h: 26.6, w: 20, high: 2.2, style: 'letters', color: 0xffffff, out: 1.2 }); // prettier-ignore
  k.sign({ text: 'SIAM DISCOVERY', wall: [R[4], R[5]], t: 0.55, h: 12.6, w: 13, high: 1.7, style: 'letters', color: 0xffffff, out: 3.3 }); // prettier-ignore
  // glass entrance on the plaza between the two malls
  k.solid((b) => {
    b.ink(0x202325, k.H.steel);
    slab(b, e, 2, e.L - 1, 5.4, 6, 5.2);
    b.ink(0xffedd0, k.H.neon);
    slab(b, e, 3, e.L - 2, 5.32, 5.4, 4.8, -0.6);
    b.ink(0x202325, k.H.steel);
    slab(b, s, 4, 32, 5.4, 5.9, 4.4);
    slab(b, sw, 6, 50, 5.4, 5.9, 3.6);
    b.ink(0xfff0d8, k.H.neon);
    slab(b, s, 5, 31, 5.32, 5.4, 4, -3.6);
    slab(b, sw, 7, 49, 5.32, 5.4, 3.2, -2.9);
  });
  each([R[1], R[2]], 9, (x, y) => k.glow(x - 2.4, y - 1.8, 7.5, 0xffe9cc, 1.6));
  each([R[2], R[3]], 9, (x, y) => k.glow(x, y - 3, 7.5, 0xffe9cc, 1.6));
  each([R[4], R[5]], 8, (x, y) => k.glow(x + 3, y, 7, 0xffe6c0, 1.8));
  for (let i = 0; i < 4; i++) k.sign({ shop: SHOPS[(i * 11 + 2) % SHOPS.length], side: true, wall: [R[1], R[2]], t: (i + 0.5) / 4, h: 3, w: 1.3, high: 1.3, out: 0.8 }); // prettier-ignore
  // curved glass lantern on the western corner, thin white floors
  const c = [46.6, 257.8],
    L = Array.from({ length: 15 }, (_, i) => {
      const t = PI * 0.62 + (i / 14) * PI * 1.02;
      return [c[0] + 1.6 + cos(t) * 7.4, c[1] + sin(t) * 10.4];
    });
  k.style({ name: 'sd-lantern', from: 'mall-glass', bay: 1.5, floor: 5, corner: 0, crown: 0.4, slab: [0.45, 0.8], wall: 0x2a3034, trim: 0xf2f2ee, glass: 0x31434a, lit: 1.35, warm: 0.7, street: 'shop', ground: 5.4, streetBay: 5 }); // prettier-ignore
  k.tower(L, 0, 30, 'sd-lantern', { smooth: true, skip: [14], roof: { program: 'none', parapet: 0.6, surface: 'roof-white', beacons: false } }); // prettier-ignore
  // two glass stair houses in the forecourt
  k.style({ name: 'sd-stair', from: 'mall-glass', bay: 1.4, floor: 5.4, street: 'lobby', ground: 5.4, streetBay: 2.8, crown: 0, corner: 0.1, wall: 0x2a2e31, trim: 0xe9e9e4, relief: { canopy: 0 } }); // prettier-ignore
  for (const id of [1255, 1283]) {
    const q = k.U.box(k.take(id).foot),
      P = k.U.rect(q.x, q.y, q.L, q.W, q.a);
    k.tower(P, 0, 5.4, 'sd-stair', { street: true, roof: false });
    k.tower(k.U.rect(q.x, q.y, q.L + 2, q.W + 1.8, q.a), 5.4, 5.9, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.1, surface: 'roof-white', beacons: false } }); // prettier-ignore
    k.glow(q.x, q.y, 6, 0xffe6c4, 1.4);
  }
  // forecourt: paving, planters, a long bench wall and steps along the two streets
  const apron = [[39.6, 246.2], [43.55, 235.57], [65.1, 204.12], [69.39, 197.85], [120.81, 188.79], [124.6, 203], [117.5, 194.6], [82.1, 200.6], [50.6, 247.1], [44.6, 254.1], [36.2, 262]]; // prettier-ignore
  k.style({ name: 'sd-paving', from: 'paving', wall: 0x8f8c86, joint: [1.8, 0.6], dirt: 0.35 });
  k.flat(apron, 0.12, 'sd-paving', { a: sw.a });
  k.flat([[128.1, 226.4], [120.8, 188.8], [135.9, 186.6], [142.3, 224.1]], 0.09, 'sd-paving', { a: -0.17, tint: [1.12, 1.1, 1.06] }); // prettier-ignore
  const O = shift([[43.55, 235.57], [65.1, 204.12], [69.39, 197.85], [120.81, 188.79]], -1.6); // prettier-ignore
  each(O, 7.2, (x, y, a, i) => {
    pot(k, x, y, 0.1, 1.55, 5.2 + (i % 3) * 0.8);
    for (let q = 0; q < 4; q++) k.shrub(x + cos(q * 1.57) * 0.95, y + sin(q * 1.57) * 0.95, 0.65, 0.8);
    if (i % 2) k.glow(x, y, 4.5, 0xffd4a0, 1);
  });
}

export function* tower(k) {
  k.take(113);
  const W = [77.38, 247.98],
    S = [100.92, 214.73],
    E = [135.93, 239.21],
    N = [112.57, 271.87],
    F = [W, S, E, N],
    H1 = 103.4,
    H2 = 133.4,
    H3 = 144.8;
  // ribbons of dark glass and pale panels, four metres a floor
  k.style({
    name: 'pw-ribbon',
    from: 'office-bands',
    bay: 1.5,
    floor: 4,
    corner: 0.5,
    crown: 0,
    side: 0.02,
    sill: 1.75,
    head: 0.1,
    recess: 0.28,
    panes: [1, 1],
    mullion: 0.05,
    mat: 'metal',
    wall: 0xb4b2aa,
    trim: 0xc6c4bc,
    joint: [1.5, 1.75],
    glass: 0x1f2a31,
    shine: 0.26,
    slab: [0.16, 0.14],
    room: 'office',
    night: 'office',
    lit: 0.95,
    warm: 0.28,
    roomBays: 4,
    dirt: 0.4,
    street: 'lobby',
    ground: 8,
  });
  k.style({ name: 'pw-panel', from: 'blank-metal', wall: 0xc3c1b8, joint: [3, 2] });
  // plan with the corners cut off by d metres, and with square notches n metres deep
  const cutAt = (d) => F.flatMap((p, i) => [lerp(p, F[(i + 3) % 4], d / dist(p, F[(i + 3) % 4])), lerp(p, F[(i + 1) % 4], d / dist(p, F[(i + 1) % 4]))]), // prettier-ignore
    notch = (n) =>
      F.flatMap((p, i) => {
        const a = lerp(p, F[(i + 3) % 4], n / dist(p, F[(i + 3) % 4])),
          c = lerp(p, F[(i + 1) % 4], n / dist(p, F[(i + 1) % 4]));
        return [a, [a[0] + c[0] - p[0], a[1] + c[1] - p[1]], c];
      });
  const mid = cutAt(7.4),
    top = notch(9.4);
  k.tower(F, 40.4, H1, 'pw-ribbon', { up: true, skip: [2], roof: false, seed: 0.5 });
  k.wall([E, N], 0, H1, 'pw-ribbon', { seed: 0.5 });
  k.tower(mid, H1, H2, 'pw-ribbon', { up: true, roof: false, seed: 0.51 });
  yield;
  k.tower(top, H2, H3 - 2.4, 'pw-ribbon', { up: true, roof: false, seed: 0.52 });
  k.tower(top, H3 - 2.4, H3, 'pw-panel', { blank: true, up: true, roof: false });
  k.solid((b) => {
    // sloping pale triangles where the corners step in
    b.at(0, 0, 0, 0).ink(0xdcdad2, k.H.white);
    const v = (p, h) => b.P(p[0], h, -p[1]);
    for (let i = 0; i < 4; i++) {
      const a = mid[i * 2],
        c = mid[i * 2 + 1];
      b.tri(v(a, H1 + 6.2), v(F[i], H1), v(c, H1 + 6.2));
      b.tri(v(F[i], H1), v(a, H1 + 6.2), v(a, H1));
      b.tri(v(F[i], H1), v(c, H1), v(c, H1 + 6.2));
    }
    b.ink(0xcfcdc5, k.H.white);
    band(b, top, H3 - 0.4, H3 + 0.4, 0.35, 0.5, true);
    band(b, top, H2 + 7.6, H2 + 8.2, 0.3, 0.05, true);
  });
  k.flat(mid, H2, 'roof-screed', { tint: [0.9, 0.9, 0.9] });
  k.style({ name: 'pw-rim', from: 'coping', wall: 0xc3c1b8 });
  k.solid((b) => band(b.ink(0xbdbbb3, k.H.concrete), mid, H2, H2 + 1, 0.1, 0.35, true));
  const deck = H3 - 2.6;
  k.flat(top, deck, 'roof-screed', { tint: [0.74, 0.72, 0.7] });
  k.wall([...top].reverse(), deck, H3, 'pw-panel', { closed: true, blank: true, up: true, relief: false });
  const c = [106.7, 243.4],
    a = Math.atan2(S[1] - W[1], S[0] - W[0]),
    at = (u, w) => [c[0] + cos(a) * u - sin(a) * w, c[1] + sin(a) * u + cos(a) * w];
  // raised square landing pad with fans and lift rooms in the corners round it
  k.tower(k.U.rect(...c, 18.4, 18.4, a), deck, H3 + 1.2, 'plant-louvre', { up: true, roof: { program: 'none', parapet: 0.05, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.helipad(...c, H3 + 1.25, 8.2, { a });
  for (const [u, w] of [[-13.6, -6], [-13.6, 6], [13.8, -5], [13.8, 6]]) k.coolingTower(...at(u, w), deck, 2.5, { h: 3 }); // prettier-ignore
  for (const [u, w] of [[-5.4, 13.8], [4.4, 13.8], [-6, -14.2], [6, -14.2]]) k.coolingCell(...at(u, w), deck + 0.4, 4.6, { a, h: 2.8 }); // prettier-ignore
  for (const [u, w] of [[-12.6, 12.4], [12.6, -12.4]]) k.gondola(...at(u * 0.98, w * 1), deck, { a }); // prettier-ignore
  k.mast(...at(-9.6, 15.6), deck, 13)
    .mast(...at(9.6, 15.6), deck, 9)
    .dish(...at(10.6, -15), deck, 1.2);
  for (const i of [0, 3, 6, 9]) k.beacon(...top[i], H3 + 1, { period: 1.8 });
  for (let i = 0; i < 4; i++) k.part('vrf', ...lerp(mid[i * 2], mid[i * 2 + 1], 0.5).map((q, j) => q + (c[j] - q) * 0.1), H2, { a, s: 1.4 }); // prettier-ignore
  yield;
  // south-west: a banner as tall as thirteen floors, the name of the building above it
  const f = face(W, S),
    y0 = 66.6,
    y1 = 119.4;
  k.wall([f.at(7.6, 0.25), f.at(33.1, 0.25)], 56, 67, 'pw-panel', { blank: true, up: true });
  k.wall([f.at(7.6, 0.25), f.at(33.1, 0.25)], y1, 136, 'pw-panel', { blank: true, up: true });
  k.solid((b) => {
    b.ink(0xd2d0c8, k.H.white);
    slab(b, f, 7.4, 8.6, 56, 136, 0.9);
    slab(b, f, 32.1, 33.3, 56, 136, 0.9);
    slab(b, f, 7.4, 33.3, y0 - 0.5, y0 + 0.3, 1);
    slab(b, f, 7.4, 33.3, y1 - 0.3, y1 + 0.5, 1);
    slab(b, f, 7.4, 33.3, 135.4, 136.4, 1);
    b.ink(0x171b2c, k.H.plain);
    slab(b, f, 8.6, 32.1, y0 + 0.3, y1 - 0.3, 0.5);
    banner(k, b, f, y0 + 0.3, y1 - 0.3);
    // flood lights on arms below it
    b.ink(0x303437, k.H.steel);
    for (let i = 0; i < 6; i++) slab(b, f, 10.4 + i * 4, 10.8 + i * 4, y0 - 0.9, y0 - 0.6, 2.6);
  });
  for (let i = 0; i < 6; i++) k.lamp(...f.at(10.6 + i * 4, 2.5), y0 - 0.4, { color: 0xfff2dc, size: 0.4, power: 3 });
  k.wash(f.at(8.6), f.at(32.1), y0, 52, { step: 4, out: 0.75, power: 0.45, color: 0xffe6c4 });
  k.wash(f.at(8.6), f.at(32.1), y1 + 0.6, 15, { step: 4, out: 0.4, power: 1.3 });
  k.sign({ text: 'SIAM PIWAT', wall: [W, S], t: 20.35 / f.L, h: 126.4, w: 20.5, high: 4, style: 'letters', color: 0xffffff, out: 0.75 }); // prettier-ignore
  const g = face(E, N);
  k.sign({ text: 'SIAM PIWAT TOWER', wall: [E, N], t: 0.5, h: 139.4, w: 20, high: 2.4, style: 'letters', color: 0xffffff, out: 0.6 }); // prettier-ignore
  // light under the cap, on all sides
  for (let i = 0; i < 12; i++) k.wash(top[i], top[(i + 1) % 12], H2 + 8, 3, { step: 3, out: 0.4, power: 1.6, color: 0xdfeaff });
  k.solid((b) => band(b.ink(0xdfeaff, k.H.neon), top, H3 - 0.62, H3 - 0.42, 0.3, 0.02, true));
  // drop-off on the northern street
  k.solid((b) => {
    b.ink(0xd9d8d2, k.H.white);
    slab(b, g, 9, 31, 6.4, 7.1, 6);
    b.ink(0xffeccc, k.H.neon);
    slab(b, g, 10, 30, 6.3, 6.4, 5.4, -4.8);
  });
  k.glow(...g.at(20, 4), 11, 0xffe6c0, 1.6);
}

// artwork of the banner: a golden tree under a night sky, built from flat leaves so that it needs no picture file
function banner(k, b, f, y0, y1) {
  const r = k.U.rnd(9),
    H = y1 - y0,
    cx = 20.35,
    put = (u, y, w, h, c, m = k.H.plain, o = 0.56) => {
      b.ink(c, m);
      slab(b, f, u - w / 2, u + w / 2, y - h / 2, y + h / 2, o, -o + 0.03);
    };
  for (let i = 0; i < 12; i++) put(cx, y0 + H * (0.02 + i * 0.022), 23, H * 0.024, [0x26305a, 0x2a3866, 0x314474][i % 3]);
  for (let i = 0; i < 60; i++) put(9.4 + r() * 22, y0 + H * (0.35 + r() * 0.62), 0.2, 0.2, 0xdfe6ff, k.H.neon, 0.55);
  put(cx, y0 + H * 0.3, 1.1, H * 0.3, 0xb98a3c, k.H.gold, 0.6);
  for (let i = 0; i < 190; i++) {
    const t = r() * 2 * PI,
      q = Math.sqrt(r()),
      u = cx + cos(t) * q * 8.6,
      y = y0 + H * 0.56 + sin(t) * q * 9.6;
    put(u, y, 0.7 + r() * 0.9, 0.35 + r() * 0.5, [0xe8b64a, 0xf4d27a, 0xc98a2c, 0xf0a03c, 0xd9635a][floor(r() * 5)], i % 2 ? k.H.neon : k.H.gold, 0.62 + r() * 0.05); // prettier-ignore
  }
  for (let i = 0; i < 9; i++) put(cx - 7.2 + i * 1.8, y0 + H * 0.115, 1.2, 1.2, 0xf6e3b4, k.H.neon, 0.6);
}
