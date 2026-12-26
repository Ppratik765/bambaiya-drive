import { line, slab } from './lib.js';
const { cos, sin, PI } = Math;
// ---- the office tower: 180 m of dark glass, a set-back crown to 199 m, its plant in an open well ----
export function officeStyles(k) {
  const glass = {
    name: 'cw-office',
    from: 'office-dark',
    bay: 1.45,
    floor: 4.1,
    sill: 1.25,
    head: 0.12,
    crown: 0,
    glass: 0x1a242a,
    wall: 0x232d33,
    trim: 0x8b9295,
    slab: [0.55, 0.1],
    fins: [0, 0, 0],
    street: 'none',
    shine: 0.3,
    warm: 0.42,
    roomBays: 5,
  };
  k.style(glass);
  // three columns of small chequered windows run up the middle of every face
  k.style({
    name: 'cw-check',
    from: 'cw-office',
    bay: 1.75,
    floor: 2.05,
    side: 0.34,
    sill: 0.42,
    head: 0.3,
    recess: 0.16,
    slab: [0, 0],
    mat: 'metal',
    wall: 0x565e62,
    spandrel: 'wall',
    pattern: 'stagger',
    joint: [0, 0],
    frame: 0.05,
    shine: 0.22,
    roomBays: 3,
    lit: 1.05,
    warm: 0.46,
  });
  k.style({
    name: 'cw-base',
    bay: 3.4,
    floor: 4.2,
    corner: 1.2,
    crown: 1.4,
    side: 0.9,
    sill: 1.4,
    head: 0.9,
    recess: 0.3,
    mat: 'stone',
    wall: 0x8f9190,
    trim: 0x6d7374,
    joint: [1.7, 1.05],
    glass: 0x2a3438,
    night: 'office',
    room: 'office',
    pattern: 'random',
    p: 0.72,
    street: 'lobby',
    ground: 7,
    streetBay: 5.6,
    dirt: 0.35,
    relief: { canopy: 5 },
  });
  k.style({ name: 'cw-entry', from: 'cw-prow', bay: 2, floor: 4.6, slab: [0.2, 0.15], lit: 1.3 });
  k.style({
    name: 'cw-crown',
    from: 'plant-louvre',
    bay: 3,
    floor: 6.3,
    wall: 0x6a7174,
    trim: 0x7d8487,
    louvres: [20, 0.05, 0.12],
    fins: [1, 0.14, 0.3],
    dirt: 0.2,
    led: [0xbfdcff, 'slabs', 3, 0.7],
    slab: [0.3, 0.15],
  });
}
export function office(k) {
  k.take(64);
  const P = [[790.17, 147.33], [852.44, 138.82], [858.14, 179.91], [795.87, 188.42]]; // prettier-ignore
  k.tower(P, 0, 20, 'cw-base', { roof: false, seed: 0.31 });
  // entrances on the western lane: three pairs of white bands with glass between them, under a thin canopy
  const west = line(P[3], P[0]),
    south = line(P[0], P[1]),
    faces = [0, 1, 2, 3].map((i) => line(P[i], P[(i + 1) % 4]));
  for (const u of [3, 17, 31]) k.wall([west(u, 0.15), west(u + 8, 0.15)], 0, 14, 'cw-entry', { seed: 0.4 + u * 0.01 });
  k.solid((b) => {
    b.ink(0xe6e6e1, k.H.white);
    for (const u of [3, 17, 31]) {
      slab(b, west, u - 0.4, u + 8.4, 13.4, 14.6, -0.2, 1.5);
      slab(b, west, u - 0.4, u + 8.4, 8, 9.2, -0.2, 1.5);
      slab(b, west, u - 0.4, u + 0.1, 9.2, 13.4, -0.2, 1.2);
      slab(b, west, u + 7.9, u + 8.4, 9.2, 13.4, -0.2, 1.2);
    }
    slab(b, west, 1, 41, 5, 5.35, 0, 4.4);
    b.ink(0xfff0d8, k.H.neon);
    slab(b, west, 1.4, 40.6, 4.9, 5, 3.9, 4.15);
    // the change from stone to glass, and the pale bands under the crown
    b.ink(0xb9bdbc, k.H.steel);
    for (const f of faces) {
      slab(b, f, -0.3, f.L + 0.3, 19.6, 20.6, -0.3, 0.5);
      slab(b, f, -0.25, f.L + 0.25, 172.6, 174.8, -0.3, 0.42);
      slab(b, f, -0.15, f.L + 0.15, 165.6, 168.8, -0.3, 0.24);
    }
    b.ink(0xe9ebe9, k.H.white);
    for (const f of faces) slab(b, f, -0.3, f.L + 0.3, 180.6, 181.8, -0.4, 0.5);
  });
  for (const u of [7, 21, 35]) k.glow(...west(u, 3), 6, 0xffe3bd, 1.4);
  k.sign({ style: 'letters', text: 'THE OFFICES', at: [...west(20.7, 0.9), 191], a: west.a, w: 17, high: 2.4, color: 0xeaf3ff });
  k.sign({ style: 'letters', text: 'THE OFFICES', at: [...south(31, 0.9), 191], a: south.a, w: 22, high: 2.8, color: 0xeaf3ff });
  for (let i = 0; i < 4; i++) {
    const p = P[i],
      q = P[(i + 1) % 4],
      at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      m = i % 2 ? 0.29 : 0.33, // share of the plain flanks
      o = { up: true, seed: 0.31 + i * 0.11 };
    k.wall([at(0), at(m)], 20, 172, 'cw-office', o);
    k.wall([at(m), at(1 - m)], 20, 172, 'cw-check', o);
    k.wall([at(1 - m), at(1)], 20, 172, 'cw-office', o);
    // pale bars up the corners of the crown
    k.solid((b) => {
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      for (const t of [0.012, 0.045, 0.078, 0.922, 0.955, 0.988]) {
        const [x, y] = at(t);
        b.at(x, y, a, 150).ink(0xc4c8c6, k.H.steel).box(0, 0, 0.25, 0.42, 33, 0.7);
      }
    });
  }
  k.tower(P, 172, 181.2, 'cw-crown', { roof: { program: 'none', parapet: 1.2, surface: 'roof-dark', beacons: true } });
  // the ring on top, open in the middle
  const out = [[852.16, 178.94], [802.16, 185.77], [801.75, 182.82], [798.78, 183.23], [794.48, 152.21], [797.45, 151.81], [797.04, 148.85], [847.05, 142.03], [847.45, 144.97], [850.43, 144.57], [854.73, 175.59], [851.75, 175.99]], // prettier-ignore
    well = [[799.7, 153.51], [845.75, 147.22], [849.5, 174.29], [803.45, 180.58]]; // prettier-ignore
  k.tower(out, 180, 199, 'cw-crown', { roof: false, seed: 0.7 });
  k.wall([...well].reverse(), 183, 199, 'blank-metal', { closed: true, blank: true, up: true, relief: false });
  k.flat(out, 199, 'roof-membrane', { holes: [well] });
  k.flat(well, 183, 'roof-membrane');
  const a = Math.atan2(well[1][1] - well[0][1], well[1][0] - well[0][0]),
    at = (u, w) => [well[0][0] + cos(a) * u - sin(a) * w, well[0][1] + sin(a) * u + cos(a) * w];
  for (let i = 0; i < 7; i++) k.coolingCell(...at(6 + i * 5.6, 22.8), 183.4, 4.8, { a, h: 5.2 });
  for (let i = 0; i < 3; i++) k.chiller(...at(8 + i * 9.4, 4.4), 183, { a, L: 8.2, W: 2.6 });
  k.plantRoom(...at(15, 13), 183, { L: 17, W: 8, H: 9, a });
  k.plantRoom(...at(32, 12), 183, { L: 9, W: 7, H: 6, a, style: 'plant-concrete' });
  k.duct([at(24, 9), at(24, 19)], 183, { w: 1.6, h: 1.3 }).duct([at(4, 17.6), at(40, 17.6)], 183, { w: 1.2 });
  k.pipes([at(3, 8), at(43, 8)], 183, { w: 1.4 });
  // tall white fins along the southern side of the well
  k.solid((b) => {
    b.ink(0xdfe1df, k.H.white);
    const f = line(well[0], well[1]);
    for (let i = 0; i < 14; i++) slab(b, f, 2 + i * 3.1, 2.5 + i * 3.1, 183, 196.5, -2.4, -0.1);
  });
  k.gondola(...at(41, 5), 183, { a: a + PI / 2 });
  k.mast(...at(15, 13), 192, 16).dish(...at(20, 13), 192, 1.5);
  for (const p of [out[0], out[1], out[6], out[7]]) k.beacon(p[0], p[1], 199, { period: 1.9, size: 0.9, phase: 0.2 });
}
