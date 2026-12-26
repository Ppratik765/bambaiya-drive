// The tall blocks as seen from Ratchadamri Road, over the roofs of the mall: the eastern front of the convention centre and the southern and
// eastern fronts of the hall. No photograph shows them, so they are built from what stands behind them: foyers with terraces, stair towers,
// plant floors, risers and escape stairs.
import { line, slab, PI } from './lib.js';
export function backStyles(k) {
  // foyers: tall clear glass, people and lamps behind it
  k.style({ name: 'cb-foyer', from: 'cc-ribbon', bay: 2.7, floor: 6.4, sill: 0.08, head: 0.5, panes: [2, 1], mullion: 0.06, glass: 0x31444b, wall: 0x3a4447, trim: 0x8f9694, fins: [2, 0.16, 0.4], slab: [0, 0], night: 'all', room: 'lobby', roomBays: 4, depth: 10, lit: 1.35, warm: 0.88, curtain: 0, shine: 0.16 }); // prettier-ignore
  // a curtain of upright aluminium blades over a dark glass wall
  k.style({ name: 'cb-veil', from: 'cc-ribbon', bay: 1.3, floor: 4.4, sill: 0.4, head: 0.2, panes: [1, 1], glass: 0x20292c, wall: 0x2c3133, trim: 0xd9ccb1, fins: [1, 0.3, 0.75], slab: [0.3, 0.2], night: 'hotel', room: 'lobby', roomBays: 5, depth: 8, lit: 1.5, warm: 0.92, shine: 0.1 }); // prettier-ignore
  // stair towers: a slot of glass up the middle of a plain shaft
  k.style({ name: 'cb-stair', from: 'cc-white', bay: 9, floor: 4.6, corner: 0, crown: 0, side: 2.7, sill: 0.18, head: 0.18, recess: 0.5, panes: [3, 2], mullion: 0.07, glass: 0x33424a, trim: 0x59605f, night: 'all', room: 'office', depth: 5, lit: 0.95, warm: 0.3, shine: 0.12, dirt: 0.3 }); // prettier-ignore
  k.style({ name: 'cb-deck', from: 'cc-drive', bay: 7.2, floor: 4.2, side: 0.35, sill: 0.95, head: 0.5, recess: 1.1, street: 'none', ground: 0, wall: 0xa9a79e, glass: 0x15181a, lit: 0.7, warm: 0.35 }); // prettier-ignore
}
// a volume that stands `o` metres out of the wall line f: its own front, white cheeks, a ledge above and below with lamps under them
function bay(
  k,
  f,
  u0,
  u1,
  y0,
  y1,
  o,
  style,
  { lip = 0.5, sill = lip, seed = 0.3, blank = false, rail = false, light = 0xffd9a4 } = {},
) {
  const c = { up: true, blank: true, seed: 0.4 };
  k.wall([f(u0, o), f(u1, o)], y0, y1, style, { up: true, seed, blank });
  k.wall([f(u0, 0), f(u0, o)], y0, y1, 'cc-white', c);
  k.wall([f(u1, o), f(u1, 0)], y0, y1, 'cc-white', c);
  k.solid((b) => {
    b.ink(0xebe9e1, k.H.white);
    slab(b, f, u0 - 0.35, u1 + 0.35, y1, y1 + 0.55, -0.1, o + lip);
    slab(b, f, u0 - 0.35, u1 + 0.35, y0 - 0.55, y0, -0.1, o + sill);
    if (light) {
      b.ink(light, k.H.neon);
      slab(b, f, u0, u1, y1 - 0.1, y1, o + lip - 0.35, o + lip - 0.2);
      slab(b, f, u0, u1, y0 - 0.65, y0 - 0.55, o + sill - 0.35, o + sill - 0.2);
    }
    if (rail) {
      b.ink(0xb9d3d6, k.H.pane);
      slab(b, f, u0, u1, y0, y0 + 1.1, o + sill - 0.12, o + sill - 0.08);
      b.ink(0x9ea5a6, k.H.steel);
      slab(b, f, u0, u1, y0 + 1.1, y0 + 1.16, o + sill - 0.14, o + sill - 0.06);
    }
  });
}
// zigzag escape stair of galvanised steel in its cage, `w` long, one flight per half storey
function escape(k, f, u, y0, y1, w = 5) {
  const rise = 2.3,
    flight = k.prop('cw-flight', (b) => {
      // x: 0..1 along the flight, one unit = its length; drawn for a run of 5 m and a rise of 2.3 m
      b.ink(0xa4a9a8, k.H.steel);
      for (const z of [0.1, 1.1]) b.rod([-1.7, 0.1, z], [1.7, 2.4, z], 0.08, 0.08, 4).rod([-1.7, 1.15, z], [1.7, 3.45, z], 0.025, 0.025, 4);
      b.ink(0x8d9291, k.H.grille).quad(b.P(-1.7, 0.1, 1.1), b.P(1.7, 2.4, 1.1), b.P(1.7, 2.4, 0.1), b.P(-1.7, 0.1, 0.1), null, [[0, 0], [0, 4], [1, 4], [1, 0]]);
      b.ink(0x9a9f9e, k.H.steel).box(2.15, 2.32, 1.15, 1, 0.1, 2.2);
      for (const x of [-2.5, 2.5]) for (const z of [0.05, 2.25]) b.box(x, 0, z, 0.12, 2.42, 0.12);
      b.ink(0xb5bab9, k.H.bars);
      b.quad(b.P(-2.5, 0, 2.28), b.P(2.5, 0, 2.28), b.P(2.5, 1.15, 2.28), b.P(-2.5, 1.15, 2.28), null, [[0, 0], [5, 0], [5, 1.15], [0, 1.15]]);
    }, { range: 700, shade: 'box' }); // prettier-ignore
  const n = Math.floor((y1 - y0) / rise);
  for (let i = 0; i < n; i++) {
    const [x, y] = f(u, i % 2 ? 2.7 : 0.35);
    flight(x, y, y0 + i * rise, { a: i % 2 ? f.a + PI : f.a, size: [w / 5, 1, 1] });
    if (i % 2) k.lamp(...f(u - w * 0.4, 1.4), y0 + i * rise + 2.1, { color: 0xdfeaff, size: 0.16, power: 1.5 });
  }
}
// risers: lagged pipes and sheet-metal shafts that climb a wall to the roof
function risers(k, f, u, y0, y1, list) {
  k.solid((b) => {
    let at = u;
    for (const [r, tone, square] of list) {
      const [x, y] = f(at + r, r + 0.25);
      b.at(x, y, f.a, y0);
      if (square) {
        b.ink(tone, k.H.metal).box(0, 0, 0, r * 2, y1 - y0, r * 1.7);
        b.ink(0x7f8687, k.H.steel);
        for (let h = 2.4; h < y1 - y0; h += 3.1) b.box(0, h, 0, r * 2 + 0.14, 0.12, r * 1.7 + 0.14);
      } else {
        b.ink(tone, k.H.pipe).loft([[r, 0], [r, y1 - y0]], 12); // prettier-ignore
        b.ink(0x6d7475, k.H.steel);
        for (let h = 3; h < y1 - y0; h += 5.2) b.box(0, h, -r * 0.6, r * 2.5, 0.16, r * 1.6);
      }
      at += r * 2 + 0.35;
    }
  });
}
export function backs(k) {
  k.step(() => foyers(k));
  k.step(() => hallSouth(k));
  k.step(() => hallEast(k));
}
const white = { up: true, blank: true };
// ---- the convention centre: five foyers that step in and out over the roofs of the mall, a stair tower to the south, risers to the north ----
function foyers(k) {
  const E = [[850, 212.8], [856.5, 262], [861.8, 300], [862, 319]], // prettier-ignore
    f = line(E[0], E[2]),
    top = 85;
  k.wall(E, 30, top, 'cc-white', { ...white, seed: 0.71 });
  k.wall([f(9, 0.3), f(f.L - 0.4, 0.3)], 33, 42.4, 'cb-deck', { up: true, seed: 0.2 });
  bay(k, f, 0.2, 9.2, 33, 87.2, 2.2, 'cb-stair', { seed: 0.12, light: 0, lip: 0.3, sill: 0 });
  // [from, to, foot, head, out, ledge]
  const L = [
    [11, 70, 44, 50, 1.4, 2],
    [15, 74, 52.4, 58.4, 0.5, 1.7],
    [11, 64, 60.8, 66.8, 1.9, 2],
    [19, 74, 69.2, 75.2, 0.8, 1.9],
  ];
  L.forEach(([a, c, y0, y1, o, lip], i) =>
    bay(k, f, a, c, y0, y1, o, 'cb-foyer', { seed: 0.17 + i * 0.23, lip: 0.8, sill: lip, rail: true }),
  );
  // planting on two of the terraces
  for (let i = 0; i < 26; i++) {
    const [a, c, y0, , o, lip] = L[i % 2 ? 2 : 0];
    k.shrub(...f(a + 1.4 + (c - a - 3) * ((i + 0.5) / 26), o + lip - 0.7), y0, 0.8 + 0.4 * ((i * 7) % 3));
  }
  k.wall([f(75.6, 0.12), f(87.6, 0.12)], 42.6, 80, 'cc-grey', { ...white });
  risers(k, f, 76.4, 34, 85.6, [[0.75, 0xcfd2d0], [0.75, 0xc4c8c6], [0.45, 0xd9d9d3], [0.9, 0xb9bdbc, 1]]); // prettier-ignore
  escape(k, f, 84.6, 34, 82, 5);
  // the head of the wall: a deep white band of fluted panels with the light coming up from its foot
  k.solid((b) => {
    b.ink(0xe9e7df, k.H.white);
    slab(b, f, 9.4, 74.6, 77.4, 78, -0.2, 1.5);
    for (let u = 10.4; u < 74; u += 2.72) slab(b, f, u, u + 0.34, 78, top - 0.9, -0.1, 0.55);
    slab(b, f, 0, f.L, top - 1, top + 0.1, -0.3, 0.7);
    b.ink(0xffdca8, k.H.neon);
    slab(b, f, 9.4, f.L, top - 1.12, top - 1, 0.4, 0.55);
    // piers of the plant floors
    b.ink(0xb9b7ae, k.H.concrete);
    for (let i = 0; i < 10; i++) slab(b, f, 9.4 + i * 7.2, 10.3 + i * 7.2, 33, 42.6, -0.1, 0.9);
    slab(b, f, 9.2, f.L, 42.4, 43.1, -0.1, 1.4);
    b.ink(0x595e60, k.H.plain);
    for (const u of [11.2, 22, 33, 44, 55, 66, 74.8]) slab(b, f, u - 0.08, u + 0.08, 50.6, 77.4, -0.1, 0.06);
  });
  k.wash(f(10, 0.55), f(74, 0.55), 78, 6.4, { step: 5.44, color: 0xffd2a0, power: 1.5 });
  k.wash(f(0.4, 2.2), f(9, 2.2), 78, 9, { step: 3, color: 0xffe2bd, power: 1.1, down: true });
  k.sign({
    style: 'letters',
    text: 'BANGKOK CONVENTION CENTRE',
    at: [...f(43, 0.75), 80],
    a: f.a,
    w: 46,
    high: 3.1,
    color: 0xfff1d8,
  });
}
// ---- the hall towards the drum ----
function hallSouth(k) {
  const f = line([861.8, 303.2], [929, 294.4]);
  k.wall([f(0), f(f.L)], 30, 77, 'cc-white', { ...white, seed: 0.31 });
  k.wall([f(1, 0.3), f(f.L - 10, 0.3)], 41, 46.6, 'cc-louvre', { up: true, seed: 0.3 });
  bay(k, f, 6, f.L - 12, 50, 68, 1.1, 'cb-veil', { seed: 0.36, lip: 0.5 });
  bay(k, f, f.L - 9.4, f.L - 0.4, 33, 79, 1.8, 'cb-stair', { seed: 0.52, light: 0, lip: 0.3, sill: 0 });
  k.solid((b) => {
    b.ink(0xe9e7df, k.H.white);
    slab(b, f, 0, f.L, 75.6, 77.1, -0.3, 0.55);
    slab(b, f, 0, f.L - 10, 46.8, 47.5, -0.1, 1.2);
    b.ink(0x595e60, k.H.plain);
    for (let u = 6; u < f.L - 10; u += 7.3) slab(b, f, u - 0.08, u + 0.08, 68.6, 75.6, -0.1, 0.06);
  });
  k.wash(f(6, 0.1), f(f.L - 12, 0.1), 69, 7, { step: 7.3, color: 0xffd2a0, power: 1.2 });
}
// ---- the hall towards the road: plant floors, a long terrace, the curtain of blades and the name of the house over it ----
function hallEast(k) {
  const f = line([929, 294.4], [939.4, 377.4]),
    top = 77;
  k.wall([f(0), f(f.L), [940.6, 388.3]], 26, top, 'cc-white', { ...white, seed: 0.36 });
  k.wall([f(9, 0.3), f(50, 0.3)], 28, 45.4, 'cb-deck', { up: true, seed: 0.3 });
  bay(k, f, 0.2, 9, 28, 79, 2, 'cb-stair', { seed: 0.72, light: 0, lip: 0.3, sill: 0 });
  bay(k, f, 11, 81.6, 48.4, 54.4, 1.2, 'cb-foyer', { seed: 0.41, lip: 0.7, sill: 2.2, rail: true });
  bay(k, f, 11, 81.6, 56.8, 69, 1.5, 'cb-veil', { seed: 0.47, lip: 0.6 });
  risers(k, f, 45.6, 29, 47, [[0.6, 0xcfd2d0], [0.6, 0xc4c8c6], [0.8, 0xb4b9b8, 1]]); // prettier-ignore
  escape(k, f, 14, 29, 46, 5);
  for (let i = 0; i < 24; i++) if (i % 5) k.shrub(...f(13 + i * 2.9, 2.7), 48.4, 0.8 + 0.35 * ((i * 5) % 3));
  k.solid((b) => {
    b.ink(0xb9b7ae, k.H.concrete);
    for (let i = 0; i < 6; i++) slab(b, f, 9.2 + i * 7.4, 10.1 + i * 7.4, 28, 46, -0.1, 0.9);
    b.ink(0xe9e7df, k.H.white);
    slab(b, f, 9, f.L, 45.6, 46.4, -0.1, 1.5);
    slab(b, f, 0, f.L, top - 1.2, top + 0.1, -0.3, 0.7);
    b.ink(0xffdca8, k.H.neon);
    slab(b, f, 0, f.L, top - 1.32, top - 1.2, 0.4, 0.55);
    b.ink(0x595e60, k.H.plain);
    for (let u = 11; u < f.L; u += 11.76) slab(b, f, u - 0.08, u + 0.08, 69.6, top - 1.2, -0.1, 0.06);
  }); // prettier-ignore
  k.sign({ style: 'letters', text: 'CENTRALWORLD LIVE', at: [...f(46, 0.3), 70.9], a: f.a, w: 34, high: 3.6, color: 0xffffff });
  k.wash(f(11, 0.05), f(81, 0.05), 69.6, 6.4, { step: 5.88, color: 0xffd2a0, power: 1.4 });
  k.wash(f(11, 1.9), f(81.6, 1.9), 57, 12, { step: 5.9, color: 0xffb877, power: 1.6 });
}
