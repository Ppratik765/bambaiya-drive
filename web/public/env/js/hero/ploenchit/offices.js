// The three office towers round the junction of Ploenchit and Wireless Road: One City Centre, Krungsri Ploenchit Tower and Park Ventures.
import { frame, rounded, spline } from './plan.js';
import { canopy, trough, row } from './threshold.js';
const { cos, sin, PI, min, max, hypot, floor } = Math;
const fract = (x) => x - floor(x),
  rnd = (i, j) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
// ---- One City Centre, 276 m: two slabs of glass that slip past each other, long slanting fins scattered over them ----
export function* occ(k) {
  k.take(87);
  const at = frame(1656.7, -300.5, -0.171),
    H = k.H;
  k.style({
    name: 'occ-glass',
    from: 'office-dark',
    bay: 1.5,
    floor: 4.36,
    corner: 0,
    crown: 0,
    sill: 0.62,
    head: 0.1,
    recess: 0.05,
    glass: 0x1d2b33,
    wall: 0x2a363d,
    trim: 0x8d989d,
    shine: 0.36,
    slab: [0.3, 0.3],
    fins: [1, 0.05, 0.1],
    street: 'none',
    warm: 0.5,
    lit: 1.05,
    roomBays: 6,
    dirt: 0.06,
  });
  k.style({ name: 'occ-slot', from: 'occ-glass', glass: 0x10181d, wall: 0x182126, slab: [0.24, 0.1], fins: [2, 0.05, 0.06], lit: 0.5, led: [0xcfe2ff, 'slabs', 4, 0.16] }); // prettier-ignore
  k.style({ name: 'occ-lobby', from: 'mall-glass', bay: 3, floor: 5, crown: 0.6, corner: 0, ground: 8, street: 'lobby', streetBay: 6, fins: [1, 0.12, 0.4], trim: 0xa9afb0, warm: 0.62, lit: 1.1, relief: { canopy: 0 } }); // prettier-ignore
  k.style({ name: 'occ-lattice', from: 'mall-glass', bay: 1.6, floor: 3.6, corner: 0, crown: 0, side: 0.05, sill: 0.08, head: 0.05, glass: 0x51626a, wall: 0x59666c, trim: 0xb4bcbd, shine: 0.3, spandrel: 'glass', fins: [1, 0.1, 0.3], slab: [0.12, 0.3], street: 'none', night: 'all', room: 'lobby', curtain: 0, lit: 0.55, warm: 0.45, dirt: 0.05 }); // prettier-ignore
  const east = [
      [23.7, -3],
      [53, -3, 2.2],
      [53, 43.6, 2.2],
      [23.7, 43.6],
    ],
    west = [
      [9.8, 3.7, 7.5],
      [24, 3.7],
      [24, 38],
      [9.8, 38, 3.5],
    ],
    E = at.poly(rounded(east, 4)),
    W = at.poly(rounded(west, 7)),
    topE = 261.6,
    topW = 262;
  // the slab towards Wireless Road; its flank over the lower slab is the dark slot
  k.tower(E, 13, topE, 'occ-glass', { roof: false, seed: 0.21, up: true, styles: { [E.length - 1]: 'occ-slot' } });
  k.tower(W, 13, topW, 'occ-glass', { roof: false, seed: 0.21, up: true, skip: [8] });
  yield;
  // the crown: a lattice that leans in at both ends round the plant, open to the sky
  const inn = at.poly([
      [24.4, 7],
      [51.6, 7],
      [51.6, 33.6],
      [24.4, 33.6],
    ]),
    edge = at.poly([
      [23.7, -3],
      [53, -3],
      [53, 43.6],
      [23.7, 43.6],
    ]);
  for (const [i, j] of [[0, 1], [2, 3]]) k.wallTo([edge[i], edge[j]], topE, [276, 276], 'occ-lattice', { over: [inn[i], inn[j]], seed: 0.3, up: true }); // prettier-ignore
  for (const [i, j] of [
    [1, 2],
    [3, 0],
  ]) {
    // side pieces: a sloping top at either end
    const p = edge[i],
      q = edge[j],
      m = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    k.wallTo([p, m(0.2145), m(0.785), q], topE, [topE + 0.05, 276, 276, topE + 0.05], 'occ-lattice', { seed: 0.3, up: true });
  }
  k.solid((b) => {
    const v = (p, h) => [p[0], h, -p[1]];
    b.at(0, 0, 0, 0).ink(0x9aa2a3, H.steel);
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ]) {
      b.rod(v(inn[i], 276), v(inn[j], 276), 0.35, 0.35, 6).rod(v(edge[i], topE), v(edge[j], topE), 0.3, 0.3, 6);
      b.rod(v(edge[i], topE), v(inn[i], 276), 0.35, 0.35, 6);
      // diagonal net on the leaning ends
      if (i === 0 || i === 2) {
        const L = (t, s) => {
          const a = [edge[i][0] + (edge[j][0] - edge[i][0]) * t, edge[i][1] + (edge[j][1] - edge[i][1]) * t],
            c = [inn[i][0] + (inn[j][0] - inn[i][0]) * t, inn[i][1] + (inn[j][1] - inn[i][1]) * t];
          return [a[0] + (c[0] - a[0]) * s, topE + 14.4 * s + 0.35, -(a[1] + (c[1] - a[1]) * s)];
        };
        for (let n = 0; n < 10; n++) {
          b.rod(L(n / 10, 0), L((n + 1) / 10, 0.5), 0.13, 0.13, 4).rod(L((n + 1) / 10, 0), L(n / 10, 0.5), 0.13, 0.13, 4);
          b.rod(L(n / 10, 0.5), L((n + 1) / 10, 1), 0.13, 0.13, 4).rod(L((n + 1) / 10, 0.5), L(n / 10, 1), 0.13, 0.13, 4);
        }
      }
    }
  });
  k.solid((b) => {
    // pale trellis over the middle of the roof
    b.at(...at(38, 20.3), at.a, 275.2).ink(0xe3e6e4, H.white);
    for (const x of [-13.4, -4.6, 4.6, 13.4]) b.box(x, 0, 0, 0.55, 0.9, 26.4);
    for (const z of [-13, -4.4, 4.4, 13]) b.box(0, 0.1, z, 27, 0.7, 0.5);
    b.at(...at(38, 20.3), at.a, topE - 0.4);
    for (const x of [-13.4, 13.4]) for (const z of [-4.4, 4.4]) b.box(x, 0, z, 0.6, 14, 0.6);
  });
  k.flat(E, topE - 0.4, 'roof-membrane', { a: at.a });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) k.coolingCell(...at(30 + i * 5.4, 12 + j * 5.2), topE + 0.2, 4.6, { a: at.a, h: 5 });
  k.plantRoom(...at(38, 26), topE - 0.3, { L: 18, W: 9, H: 9.5, a: at.a });
  k.plantRoom(...at(47, 38), topE - 0.3, { L: 7, W: 6, H: 5, a: at.a, style: 'plant-concrete' });
  k.gondola(...at(28, 37), topE - 0.3, { a: at.a, color: 0xb4b9ba }).gondola(...at(48, 3), topE - 0.3, {
    a: at.a + 1.6,
    color: 0xb4b9ba,
  });
  k.duct([at(28, 20), at(48, 20)], topE - 0.3, { w: 1.4, h: 1.2 });
  k.pipes([at(27, 31.5), at(50, 31.5)], topE - 0.3, { w: 1.2 });
  k.mast(...at(38, 26), topE + 9.2, 9);
  for (const p of inn) k.beacon(...p, 276, { size: 1, period: 1.9, phase: 0.15 });
  // sky terrace on the lower slab: white paving, a round pavilion, trees in tubs, a glass rail
  k.flat(W, topW - 1.2, 'roof-white', { a: at.a });
  k.wall([...W].reverse(), topW - 1.2, topW, 'coping', { closed: true, up: true, blank: true, relief: false });
  k.fence(
    at.poly(
      rounded(
        [
          [23, 4.4],
          [10.5, 4.4, 7],
          [10.5, 37.3, 3],
          [23, 37.3],
        ],
        5,
      ),
    ),
    topW,
    { glass: true },
  );
  k.style({ name: 'occ-pavilion', from: 'occ-lobby', bay: 1.4, floor: 3.4, street: 'none', night: 'all', room: 'lobby', warm: 0.92, lit: 1.25, trim: 0xe8e6de, fins: [0, 0, 0] }); // prettier-ignore
  const bar = k.U.circle(...at(20.2, 21), 4.2, 22);
  k.tower(bar, topW - 1.2, topW + 3.2, 'occ-pavilion', {
    up: true,
    roof: { program: 'none', parapet: 0.25, surface: 'roof-white', beacons: false },
  });
  k.glow(...at(18, 21), 9, 0xffb468, 2, topW - 1.1);
  for (let i = 0; i < 16; i++) k.shrub(...at(11.5 + (i % 2) * 0.3, 11 + i * 1.6), topW - 0.8, 0.8 + rnd(i, 3) * 0.5);
  for (const [u, v, h] of [
    [21.8, 6, 3.6],
    [21.9, 11, 4.2],
    [21.9, 31.5, 4],
    [21.6, 36, 3.4],
    [13, 36, 3.2],
  ])
    k.tree(...at(u, v), topW - 1.1, h);
  for (const [a, b] of [[[12.4, 9], [21.8, 11]], [[12.4, 14], [21.8, 11]], [[12.4, 28], [21.8, 31.5]], [[12.4, 34], [21.8, 31.5]]]) k.bulbs([...at(...a), topW + 1.9], [...at(...b), topW + 2.2], { n: 11, sag: 0.5 }); // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const v = 7 + i * 3.6;
    k.part('planter', ...at(11.7, v), topW - 1.2, { a: at.a + PI / 2 });
    if (abs(v - 21) > 5) {
      k.part('parasol', ...at(16.5 + (i % 2) * 4, v), topW - 1.2, { color: 0xeae4d6, s: 0.9 });
      k.lamp(...at(14, v), topW + 0.2, { color: 0xffb86a, size: 0.16, power: 1.6 });
    }
  }
  yield;
  // slanting slips of pale glass set proud of the wall like the slubs in raw silk: long ones three floors tall, and between them many short ones
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const put = (p, q, y0, y1, long, short, sd) => {
      const L = hypot(q[0] - p[0], q[1] - p[1]),
        d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L],
        n = [d[1], -d[0]],
        long_ = [],
        slip = (u, z, tall, w, lit) => {
          const dx = tall * 0.32,
            P = (e, t, o) => {
              const x = u + e + t * dx;
              return b.P(p[0] + d[0] * x + n[0] * o, z + t * tall, -(p[1] + d[1] * x + n[1] * o));
            };
          // one edge stands off the wall, so that every slip mirrors another piece of sky
          b.ink(0xd9e1e2, H.metal).quad(P(0, 0, 0.12), P(w, 0, 0.46), P(w, 1, 0.46), P(0, 1, 0.12));
          b.ink(0x59666b, H.steel).quad(P(w, 0, 0.46), P(w, 0, 0.04), P(w, 1, 0.04), P(w, 1, 0.46));
          if (lit) b.ink(0xe9f0ff, H.neon).quad(P(w - 0.02, 0, 0.49), P(w + 0.07, 0, 0.49), P(w + 0.07, 1, 0.49), P(w - 0.02, 1, 0.49)); // prettier-ignore
        },
        // even but not regular: one place per cell, nudged about inside it; short slips keep clear of the long ones
        scatter = (cu, cz, share, size, w, k0) => {
          const nu = max(1, Math.round(L / cu)),
            nz = floor((y1 - y0 - size) / cz);
          for (let j = 0; j < nz; j++)
            for (let i = 0; i < nu; i++) {
              if (rnd(i + k0, j * 1.7 + sd) > share) continue;
              const tall = size * (0.9 + 0.2 * rnd(j + 3, i + k0)),
                u = 0.3 + ((i + ((j % 2) * 0.5 + 0.55 * rnd(i, j + k0)) * 0.9) / nu) * (L - tall * 0.32 - w - 0.6),
                z = y0 + (j + 0.6 * rnd(j, i + k0)) * cz;
              if (size > 9) long_.push([u, z, tall]);
              else if (long_.some(([a, c, h]) => z + tall > c - 0.6 && z < c + h + 0.6 && Math.abs(u - a - (z - c) * 0.32) < 1.7))
                continue;
              slip(u, z, tall, w, size > 9 && rnd(j, i * 3 + k0) < 0.5);
            }
        };
      scatter(7.4, 16.4, long, 11.6, 0.95, sd * 37);
      scatter(3.9, 7.4, short, 5.2, 0.85, sd * 53 + 9);
    };
    const wall = (a, c, top, long, short, sd) => put(at(...a), at(...c), 16, top - 2, long, short, sd);
    wall([9.8, 34.5], [9.8, 11.2], topW, 0.95, 0.9, 1);
    wall([24, 38], [13.3, 38], topW, 0.9, 0.8, 2);
    wall([50.8, 43.6], [23.7, 43.6], topE, 0.8, 0.75, 3);
    wall([53, -0.8], [53, 41.4], topE, 0.55, 0.55, 4);
    wall([23.7, -3], [50.8, -3], topE, 0.45, 0.5, 5);
  });
  // ---- foot: a tall lobby, a drive under a thin roof ----
  const foot = at.poly(rounded([[3, 1.5, 6], [23.7, 1.5], [23.7, -2.6], [52.6, -2.6, 2], [52.6, 43.2, 2], [23.7, 43.2], [3, 43.2, 5]], 5)); // prettier-ignore
  k.tower(foot, 0, 13.6, 'occ-lobby', { roof: { program: 'garden', parapet: 0.8, surface: 'pl-deck', keep: [[...at(38, 20), 30]], beacons: false }, seed: 0.4 }); // prettier-ignore
  k.solid((b) => {
    const roof = at.poly(
        rounded(
          [
            [-2, 41, 5],
            [40, 41],
            [40, 54, 5],
            [6, 54, 8],
          ],
          5,
        ),
      ),
      v = (p, h) => b.P(p[0], h, -p[1]);
    b.at(0, 0, 0, 0).ink(0xdfe1dd, H.white);
    for (let i = 1; i < roof.length - 1; i++) (b.tri(v(roof[0], 6.6), v(roof[i], 6.6), v(roof[i + 1], 6.6)), b.tri(v(roof[0], 6.2), v(roof[i + 1], 6.2), v(roof[i], 6.2))); // prettier-ignore
    roof.forEach((p, i) => {
      const q = roof[(i + 1) % roof.length];
      b.quad(v(p, 6.2), v(q, 6.2), v(q, 6.6), v(p, 6.6));
    });
    b.ink(0x9aa0a2, H.steel);
    for (const [u, w] of [
      [4, 50],
      [14, 51.5],
      [24, 51.5],
      [34, 51],
    ]) {
      const p = at(u, w);
      b.rod([p[0], 0, -p[1]], [p[0], 6.2, -p[1]], 0.22, 0.22, 8);
    }
  });
  for (const u of [10, 20, 30]) k.glow(...at(u, 47), 7, 0xffd9a8, 1.6);
  k.sign({
    text: 'ONE CITY CENTRE',
    wall: [at(36, 43.2), at(24, 43.2)],
    h: 9.6,
    w: 10.5,
    high: 1,
    style: 'letters',
    color: 0xf4f6f6,
  });
}
const abs = Math.abs;
// ---- Krungsri Ploenchit Tower, 182 m: a sail of white bands that curves back from the street in three overlapping sheets ----
export function* krungsri(k) {
  k.take(70);
  const at = frame(1733.9, -193.9, -0.1585),
    H = k.H,
    W = 53.9;
  // how far the sail stands from the southern edge at height z
  const prof = spline([
      [43.2, 0],
      [42.6, 16],
      [41.2, 34],
      [38.9, 60],
      [35.6, 90],
      [31.6, 116],
      [26, 138],
      [18.6, 156],
      [11, 170],
      [4, 182],
    ]),
    TOP = 182,
    // the eastern edge draws in as it rises
    UE = (z) => W - 6 * max(0, (z - 70) / 112),
    V = (z) => {
      let a = 0,
        b = 1;
      for (let i = 0; i < 22; i++) {
        const m = (a + b) / 2;
        prof(m)[1] < z ? (a = m) : (b = m);
      }
      return prof(a)[0];
    };
  const bands = { bay: 1.5, floor: 4.13, corner: 0, crown: 0, side: 0.02, sill: 1.5, head: 0.12, recess: 0.22, panes: [1, 1], mat: 'metal', wall: 0xe9ebea, trim: 0xf0f1ef, spandrel: 'wall', joint: [3, 0], slab: [0.3, 0.42], fins: [0, 0, 0], glass: 0x1b262b, shine: 0.3, street: 'none', dirt: 0.12, warm: 0.42, lit: 1.05, roomBays: 6 }; // prettier-ignore
  k.style({ name: 'kr-bands', from: 'office-bands', ...bands });
  k.style({ name: 'kr-south', from: 'office-dark', bay: 1.5, floor: 4.13, corner: 0, crown: 0, sill: 0.9, head: 0.1, wall: 0x232c31, spandrel: 'glass', trim: 0x6f797d, slab: [0.14, 0.12], fins: [1, 0.05, 0.12], glass: 0x1a242a, shine: 0.34, street: 'none', lit: 1.05, warm: 0.42, roomBays: 6, dirt: 0.06 }); // prettier-ignore
  k.style({ name: 'kr-inner', from: 'office-dark', bay: 1.6, floor: 4.13, corner: 0, crown: 0, street: 'none', glass: 0x222f35, trim: 0xc9cecc, fins: [1, 0.08, 0.2], lit: 0.9, warm: 0.6 }); // prettier-ignore
  k.style({ name: 'kr-lobby', from: 'mall-glass', bay: 2.2, floor: 5.2, corner: 0, crown: 0.4, ground: 7, street: 'lobby', streetBay: 5.5, trim: 0xd6d9d6, fins: [1, 0.1, 0.3], lit: 1.1, warm: 0.7, relief: { canopy: 0 } }); // prettier-ignore
  const base = 12.4,
    seed = 0.47,
    o = { H: 173.6, seed, up: true };
  // three sheets: west, middle, east. u0, u1, how far proud of the curve, top
  const sheets = [
    [0, 18.4, 0, 157],
    [18.4, 33.6, 2.6, 174],
    [37.6, W, 1.2, TOP],
  ];
  const face = (u0, u1, d, z0, z1, style, x = {}) =>
    k.surface((t, r) => {
      const z = z0 + (z1 - z0) * r;
      const e = u1 === W ? UE(z) : u1;
      return [...at(e + (u0 - e) * t, max(V(z) + d, 1)), z];
    }, 2, 40, style, { L: u1 - u0, y0: base, H: 173.6, seed, up: true, ...x }); // prettier-ignore
  const zs = (z0, z1, n = 26) => Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n);
  // a flank from the southern edge to the curve; dir 1 looks west, -1 east
  const flank = (u, d, z0, z1, dir, style, v0 = 0, x = {}) => {
    const A = zs(z0, z1).map((z) => [max(V(z) + d, v0), z]);
    A.push([v0, z1]);
    if (dir < 0) A.reverse();
    k.wallTo(at.poly(A.map(([v]) => [u, v])), base, A.map((q) => max(q[1], z0 + 0.05)), style, { ...o, ...x, feet: x.foot ? A.map(() => x.foot) : undefined }); // prettier-ignore
  };
  for (const [u0, u1, d, z1] of sheets) face(u0, u1, d, base, z1, 'kr-bands');
  yield;
  flank(0, 0, base, 157, 1, 'kr-bands');
  k.surface((t, r) => {
    const z = base + (TOP - base) * r;
    return [...at(UE(z), t * max(V(z) + 1.2, 1)), z];
  }, 6, 40, 'kr-bands', { ...o, y0: base, L: 40 }); // prettier-ignore
  // the higher sheets show their edges past the lower ones
  flank(18.4, 2.6, base, 174, 1, 'kr-inner', 12);
  flank(33.6, 2.6, base, 174, -1, 'kr-inner', 12);
  flank(37.6, 1.2, base, TOP, 1, 'kr-inner', 8);
  // the white fold between the middle and the eastern sheet
  k.skin((t, r) => {
    const z = base + (180 - base) * r,
      s = 0.4 + 6.5 * smooth(120, 175, z);
    return [...at(37.6 - 4 * t, max(V(z) - s, 2)), z];
  }, 2, 40, 'blank-metal', (t, r) => r * 180, { L: 4, tint: [1.25, 1.27, 1.27] }); // prettier-ignore
  // south wall with its white light shaft
  k.wall([at(0, 0), at(27.6, 0)], base, TOP, 'kr-south', { ...o, relief: false });
  const zz = [base, 70, TOP];
  for (const i of [0, 1]) {
    const P = [at(31.4, 0), at(UE(zz[i]), 0)],
      Q = [at(31.4, 0), at(UE(zz[i + 1]), 0)];
    k.wallTo(P, base, [zz[i + 1], zz[i + 1]], 'kr-south', { ...o, seed: 0.52, over: Q, plumb: true, feet: [zz[i], zz[i]] });
  }
  k.style({ name: 'kr-shaft', from: 'office-dark', bay: 3.8, floor: 4.13, corner: 0, crown: 0, side: 0.5, sill: 0.3, head: 0.2, mat: 'metal', wall: 0xe9ebe8, spandrel: 'wall', trim: 0xffffff, fins: [0, 0, 0], glass: 0x3a474c, street: 'none', night: 'all', lit: 0.8, warm: 0.3, room: 'none', curtain: 0 }); // prettier-ignore
  k.tower(at.poly([[27.6, -1.3], [31.4, -1.3], [31.4, 0.2], [27.6, 0.2]]), base, 160, 'kr-shaft', { roof: { program: 'none', parapet: 0, beacons: false }, up: true, relief: false }); // prettier-ignore
  k.wall([at(27.6, 0), at(31.4, 0)], 160, TOP, 'kr-south', { ...o, H: undefined, relief: false });
  yield;
  // ---- terraces where the sheets stop ----
  // west: planted steps climbing from 157 m to the peak
  for (let i = 0; i < 6; i++) {
    const z = 157 + i * 4.17,
      v = max(V(157) * (1 - i / 6), 0.6),
      w = V(157) * (1 - (i + 1) / 6);
    k.flat(
      at.poly([
        [0, w],
        [18.4, w],
        [18.4, v],
        [0, v],
      ]),
      z,
      'roof-white',
      { a: at.a },
    );
    k.wall([at(18.4, w), at(0, w)], z, z + 4.17, 'kr-inner', { up: true, relief: false, seed });
    k.wall([at(0, v), at(0, w)], z - 4.17 * 0 - 0.3, z + 0.25, 'blank-metal', { up: true, blank: true, tint: [1.2, 1.2, 1.2] });
    k.wall([at(0, w), at(0, 0)], z, z + 4.17, 'kr-bands', { up: true, relief: false, seed });
    k.fence([at(17.6, v - 0.3), at(0.4, v - 0.3)], z, { glass: true });
    for (let j = 0; j < 7; j++) k.shrub(...at(1.4 + j * 2.6 + (i % 2), v - 0.9), z, 1.1 + rnd(i, j) * 0.9);
    if (i < 3) (k.tree(...at(4 + i * 4, v - 1.4), z, 4.2), k.tree(...at(13 - i * 2, v - 1.5), z, 3.6));
    k.lamp(...at(9, w + 0.3), z + 2.6, { color: 0xffc88a, size: 0.2, power: 1.4 });
  }
  // middle and top decks
  k.flat(
    at.poly([
      [18.4, 0.3],
      [37.6, 0.3],
      [37.6, V(174) + 1.6],
      [18.4, V(174) + 2.6],
    ]),
    174,
    'roof-white',
    { a: at.a },
  );
  k.wall([at(33.6, 1), at(18.4, 1)], 174, TOP, 'kr-inner', { up: true, relief: false });
  const E = UE(TOP),
    cap = at.poly([[0, 0], [E, 0], [E, 5.4], [37.6, 5.4], [33.6, 1.2], [0, 1.2]]); // prettier-ignore
  k.flat(cap, 181.7, 'roof-screed', { a: at.a });
  k.fence([at(0.2, 0.3), at(E - 0.2, 0.3)], 181.7, { glass: true });
  for (let i = 0; i < 5; i++) k.coolingTower(...at(20.5 + i * 2.6, 6.2), 174.1, 1.1, { h: 2 });
  k.plantRoom(...at(43, 2.9), 181.7, { L: 8, W: 3.4, H: 3, a: at.a });
  k.mast(...at(46.4, 2), 181.7, 8);
  for (const [u, v, z] of [[0.6, 0.5, TOP], [E - 0.6, 0.5, TOP], [E - 0.6, 5, TOP], [27, 11, 174.6]]) k.beacon(...at(u, v), z, { size: 0.9, period: 1.9, phase: 0.6 }); // prettier-ignore
  // ---- foot ----
  k.tower(
    at.poly([
      [1.4, 1],
      [W - 1.4, 1],
      [W - 1.4, 41.4],
      [1.4, 41.4],
    ]),
    0,
    base + 0.2,
    'kr-lobby',
    { roof: false, seed: 0.6 },
  );
  k.flat(
    at.poly([
      [0, 0],
      [W, 0],
      [W, 45],
      [0, 45],
    ]),
    base - 0.2,
    'roof-white',
  );
  k.solid((b) => {
    // thin roof over the drive on the street side, on slanting legs
    b.at(...at(W / 2, 47.4), at.a, 7.6)
      .ink(0xe6e7e3, H.white)
      .box(0, 0, 0, 34, 0.45, 9.5);
    b.ink(0xffe1b4, H.lamp).box(0, -0.06, 0, 32, 0.06, 0.4).box(0, -0.06, 3, 32, 0.06, 0.2);
    b.ink(0xa4aaab, H.steel);
    for (const x of [-15, -5, 5, 15]) b.rod([x, -7.6, -3.8], [x * 0.96, 0, -3.4], 0.2, 0.14, 7);
  });
  for (const u of [14, 27, 40]) k.glow(...at(u, 47), 8, 0xffdcae, 1.7);
  // the lane beside the garden: trees against the western foot, hedges by the ramp behind
  row(k, at(-4.4, 2), at(-4.4, 64), 11, { h: 8, spread: 3.4 });
  trough(k, at(-2.4, 6), at(-2.4, 38), {});
  trough(k, at(4, -3), at(34, -3), {});
  k.sign({
    text: 'KRUNGSRI PLOENCHIT TOWER',
    wall: [at(38, 43), at(16, 43)],
    h: 9.6,
    w: 18,
    high: 1.1,
    style: 'letters',
    color: 0xfafaf4,
    out: 0.5,
  });
}
const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// ---- Park Ventures, 142 m: offices below, hotel above; two cupped blades face the junction like hands in a wai, the lotus-bud slit between them ----
export function* ventures(k) {
  const at = frame(1832.9, -204.8, -0.153),
    H = k.H,
    top = 120,
    L = 65;
  // edges of the two blades at the western end by height, from the slanted photo: south edge, inner edges, north edge
  const at_ = (K) => {
      const f = spline(K.map((q) => [q[1], q[0]]));
      return (z) => {
        let a = 0,
          b = 1;
        for (let i = 0; i < 20; i++) {
          const m = (a + b) / 2;
          f(m)[1] < z ? (a = m) : (b = m);
        }
        return f(a)[0];
      };
    },
    sS = at_([[0, 0.7], [20, -4], [45, -7.2], [70, -7.7], [95, -4.6], [top, -0.4]]), // prettier-ignore
    sN = at_([[0, 13.4], [20, 9.6], [45, 6.4], [70, 6], [95, 8.6], [top, 13.6]]), // prettier-ignore
    nS = at_([[0, 14.8], [20, 18.6], [45, 21.8], [70, 22], [95, 19], [top, 14.4]]), // prettier-ignore
    nN = at_([[0, 27.4], [20, 31], [45, 33], [70, 32.6], [95, 30.4], [top, 28.2]]); // prettier-ignore
  k.style({ name: 'pv-blade', from: 'kr-bands', bay: 1.4, floor: 4, wall: 0xcfd3d2, trim: 0xdadddb, sill: 1.55, slab: [0.28, 0.35], glass: 0x1d2a30, warm: 0.55 }); // prettier-ignore
  k.style({ name: 'pv-slit', from: 'office-dark', bay: 1.6, floor: 4, corner: 0, crown: 0, street: 'none', glass: 0x141c20, wall: 0x1b2428, trim: 0x59656a, fins: [1, 0.09, 0.25], slab: [0.2, 0.2], lit: 0.75, warm: 0.8 }); // prettier-ignore
  k.style({ name: 'pv-office', from: 'office-bands', bay: 1.5, floor: 4, corner: 0, crown: 0, sill: 0.95, head: 0.12, recess: 0.08, mat: 'metal', wall: 0x9aa5a8, joint: [1.5, 0], glass: 0x33474f, shine: 0.34, slab: [0.18, 0.3], trim: 0xaab3b4, street: 'none', dirt: 0.12, lit: 1.1 }); // prettier-ignore
  k.style({ name: 'pv-hotel', from: 'hotel-glass', bay: 3.9, floor: 3.55, corner: 0, crown: 0, side: 0.1, sill: 0.75, wall: 0x2f3b40, glass: 0x1e2a2f, trim: 0x8b9698, slab: [0.45, 0.55], fins: [1, 0.1, 0.3], street: 'none', lit: 1.15, warm: 0.97, dirt: 0.1 }); // prettier-ignore
  k.style({ name: 'pv-crown', from: 'mall-glass', bay: 2.32, floor: 4.6, corner: 0, crown: 0, side: 0.05, sill: 0.08, head: 0.05, glass: 0x5b6d70, wall: 0x4a585c, trim: 0xb9c1bf, shine: 0.2, fins: [2, 0.1, 0.2], slab: [0.1, 0.1], street: 'none', night: 'all', room: 'lobby', lit: 0.75, warm: 0.9 }); // prettier-ignore
  k.style({ name: 'pv-lobby', from: 'mall-glass', bay: 2.4, floor: 5.4, corner: 0, crown: 0.5, ground: 7.4, street: 'lobby', streetBay: 6.5, trim: 0xbfc4c2, lit: 1.1, warm: 0.85, relief: { canopy: 0 } }); // prettier-ignore
  const low = 13,
    deep = 23, // where the blades have run into the body
    seed = 0.33,
    o = { y0: low, H: 107, seed, up: true },
    z = (r) => low + (top - low) * r,
    ease = (t) => t * t * (3 - 2 * t),
    mixv = (a, b, t) => a + (b - a) * t;
  const surf = (f, nu, nv, style, L_) => k.surface(f, nu, nv, style, { ...o, L: L_ });
  // ends of the blades, slightly pointed in plan so that they catch the light like fingers
  surf((t, r) => [...at(-1.6 * sin(PI * t), mixv(sN(z(r)), sS(z(r)), t)), z(r)], 6, 24, 'pv-blade', 13.4);
  surf((t, r) => [...at(-1.6 * sin(PI * t), mixv(nN(z(r)), nS(z(r)), t)), z(r)], 6, 24, 'pv-blade', 11.4);
  // their inner sides, folding in to the slit
  surf((t, r) => [...at(deep * 0.62 * (1 - t), mixv(12.8, sN(z(r)), ease(t))), z(r)], 8, 24, 'pv-slit', 16);
  surf((t, r) => [...at(deep * 0.62 * t, mixv(nS(z(r)), 15.2, ease(t))), z(r)], 8, 24, 'pv-slit', 16);
  k.wall([at(deep * 0.62, 15.2), at(deep * 0.62, 12.8)], low, top, 'pv-slit', { seed, up: true, relief: false });
  yield;
  // outer sides, running back into the long walls
  const sB = (h) => (h < 82 ? -2.4 : 1.4),
    nB = 28.2;
  for (const [z0, z1, style] of [
    [low, 82, 'pv-office'],
    [82, top, 'pv-hotel'],
  ]) {
    const Y = (r) => z0 + (z1 - z0) * r,
      p = { y0: z0, H: z1 - z0, seed, up: true };
    k.surface((t, r) => [...at(deep * t, mixv(sS(Y(r)), sB(z1 - 1), ease(t))), Y(r)], 10, 14, style, { ...p, L: deep });
    k.surface((t, r) => [...at(deep * (1 - t), mixv(nB, nN(Y(r)), ease(t))), Y(r)], 10, 14, style, { ...p, L: deep });
    k.wall([at(deep, sB(z1 - 1)), at(L, sB(z1 - 1)), at(L, nB), at(deep, nB)], z0, z1, style, { seed, up: true, relief: false });
  }
  // terrace and pool where the hotel steps back, with a lip of light
  k.flat(
    at.poly([
      [18, -2.4],
      [L, -2.4],
      [L, 1.6],
      [18, 1.6],
    ]),
    82,
    'pl-deck',
    { a: at.a },
  );
  k.flat(
    at.poly([
      [34, -1.9],
      [56, -1.9],
      [56, 0.8],
      [34, 0.8],
    ]),
    82.1,
    'pool',
    { a: at.a },
  );
  k.glow(...at(45, -0.5), 8, 0x46c4d6, 2, 82.3);
  k.fence([at(18, -2.3), at(L - 0.1, -2.3)], 82, { glass: true });
  yield;
  // ---- crown: leaning glass between slanting frames, a tray of white gravel and plant inside ----
  const lo = [
      [1.5, 0],
      [L, 1.4],
      [L, nB],
      [1.5, nB],
    ],
    hi = [
      [6.6, 5.4],
      [L - 3.4, 6],
      [L - 3.4, nB - 4],
      [6.6, nB - 4],
    ],
    zt = 134.5;
  k.flat(
    at.poly([
      [-1, -0.6],
      [L, 1.4],
      [L, nB],
      [-1, nB],
    ]),
    top,
    'roof-membrane',
    { a: at.a },
  );
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      n = i % 2 ? 3 : 8,
      seg = (Q) => Array.from({ length: n + 1 }, (_, m) => [mixv(Q[i][0], Q[j][0], m / n), mixv(Q[i][1], Q[j][1], m / n)]);
    k.wallTo(at.poly(seg(lo)), top, Array(n + 1).fill(zt), 'pv-crown', {
      over: at.poly(seg(hi)),
      seed: 0.71 + i * 0.05,
      up: true,
    });
  }
  k.solid((b) => {
    const v = ([u, w], h) => {
      const p = at(u, w);
      return [p[0], h, -p[1]];
    };
    b.at(0, 0, 0, 0).ink(0x4b5559, H.steel);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        n = i % 2 ? 3 : 7,
        A = (m) => v([mixv(lo[i][0], lo[j][0], m / n), mixv(lo[i][1], lo[j][1], m / n)], top),
        B = (m) => v([mixv(hi[i][0], hi[j][0], m / n), mixv(hi[i][1], hi[j][1], m / n)], zt),
        out = (p, q, d) => {
          const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2],
            m = at(L / 2, nB / 2),
            l = hypot(c[0] - m[0], c[2] + m[1]);
          return [c[0] + ((c[0] - m[0]) / l) * d, c[1], c[2] + ((c[2] + m[1]) / l) * d];
        };
      for (let m = 0; m < n; m++) {
        // each bay is folded: two struts meet at a knuckle that stands out half way up
        const kn = out(A(m), B(m), 1.5);
        b.rod(A(m), kn, 0.22, 0.22, 5)
          .rod(kn, B(m), 0.22, 0.22, 5)
          .rod(kn, A(m + 1), 0.13, 0.13, 4)
          .rod(kn, B(m + 1), 0.1, 0.1, 4);
      }
      b.rod(B(0), B(n), 0.3, 0.3, 6);
    }
    // the ring that ties the hands together high over the entrance
    const P = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      P.push(v([1 - 9.5 * sin(PI * t) * 0.45, mixv(4.4, 24, t)], 71));
    }
    b.ink(0xe2e4e0, H.white);
    for (let i = 0; i < 14; i++) b.rod(P[i], P[i + 1], 0.42, 0.42, 7);
    b.ink(0xffdca6, H.neon);
    for (let i = 0; i < 14; i++) b.rod([P[i][0], 70.45, P[i][2]], [P[i + 1][0], 70.45, P[i + 1][2]], 0.12, 0.12, 4);
  });
  const deck = zt - 1.4,
    tray = at.poly(hi);
  k.flat(tray, deck, 'roof-white', { a: at.a });
  k.wall([...tray].reverse(), deck, zt, 'coping', { closed: true, blank: true, up: true, relief: false });
  k.solid((b) => {
    for (const [u, w, l, d] of [[41, 17, 27, 3.4], [36, 12.6, 11, 1.8]]) b.at(...at(u, w), at.a, deck).ink(0xb7bab6, H.white).box(0, 0, 0, l + 0.8, 0.9, d + 0.8).ink(0x16191b, H.grille).box(0, 0.9, 0, l, 0.03, d); // prettier-ignore
  });
  for (const [u, w, r] of [
    [44, 12, 1.3],
    [48, 12, 1.3],
    [51.5, 11.8, 1.1],
  ])
    k.coolingTower(...at(u, w), deck, r, { h: 1.6 });
  for (let i = 0; i < 11; i++) k.part('vrf', ...at(24 + i * 3, 22.3), deck, { a: at.a, s: 1.25 });
  k.dish(...at(13, 19), deck, 1.8).gondola(...at(21, 9.5), deck, { a: at.a, color: 0xb4b9ba });
  k.mast(...at(58, 9), deck, 7);
  for (const p of tray) k.beacon(...p, zt, { size: 0.8, period: 1.9, phase: 0.35 });
  // ---- foot: glass hall under the blades, thin canopy, still water on the corner ----
  k.tower(
    at.poly([
      [7, 0],
      [L - 0.6, -1.8],
      [L - 0.6, nB - 0.6],
      [7, nB - 1],
    ]),
    0,
    low + 0.3,
    'pv-lobby',
    { roof: false, seed: 0.8 },
  );
  k.flat(
    at.poly([
      [0, -2.4],
      [L, -2.4],
      [L, nB],
      [0, nB],
    ]),
    low,
    'roof-membrane',
  );
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xdcdfdc, H.white);
    const v = (u, w, h) => {
      const p = at(u, w);
      return b.P(p[0], h, -p[1]);
    };
    // pointed canopy between the two hands
    const C = [[8, 22], [-8, 14.2], [8, 6.4]];
    b.tri(v(...C[2], 8.8), v(...C[0], 8.8), v(...C[1], 7.2));
    b.tri(v(...C[0], 8.4), v(...C[2], 8.4), v(...C[1], 6.9));
    b.ink(0x8d9597, H.steel);
    for (const w of [2, 26]) for (const u of [2, 5]) {
      const p = at(u, w);
      b.rod([p[0], 0, -p[1]], [p[0], low, -p[1]], 0.55, 0.45, 10);
    }
  }); // prettier-ignore
  const water = at.poly([
    [8, 38],
    [34, 38.5],
    [34, 45],
    [8, 44.5],
  ]);
  k.flat(water, 0.35, 'pl-mirror', { a: at.a });
  k.ring(k.U.inset(water, -0.6), water, 0.45, 'coping');
  k.wall(k.U.inset(water, -0.6), 0, 0.45, 'coping', { closed: true, blank: true, relief: false });
  k.glow(...at(2, 14), 11, 0xffc98c, 1.9);
  k.sign({ text: 'PARK VENTURES', wall: [at(7, 3), at(7.02, -0.2)], h: 9.4, w: 3, high: 0.5, style: 'letters', color: 0xffffff });
  k.sign({
    text: 'THE OKURA PRESTIGE',
    wall: [at(48, nB - 0.6), at(24, nB - 0.6)],
    h: 10.4,
    w: 14,
    high: 1,
    style: 'letters',
    color: 0xffe9c8,
  });
}
// ---- Wave Place, 85 m: brown stone office that steps back three times from Wireless Road, showroom with a round front at its foot ----
export function* wave(k) {
  const at = frame(1845, -88, -0.17);
  k.style({ name: 'wp-stone', from: 'office-stone', bay: 4.4, floor: 3.9, corner: 0.6, crown: 1.2, side: 0.75, sill: 0.95, head: 0.45, recess: 0.55, mat: 'stone', wall: 0xa58f78, trim: 0xb7a48e, joint: [1.1, 0.65], glass: 0x141b1f, ground: 6.5, street: 'shop', streetBay: 5.8, lit: 1, warm: 0.45, dirt: 0.4 }); // prettier-ignore
  k.style({ name: 'wp-band', from: 'wp-stone', bay: 5.2, side: 0.3, sill: 1.5, slab: [0.5, 0.5], street: 'none' });
  const o = { up: true, seed: 0.29 },
    box = (u0, v0, u1, v1) => at.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), // prettier-ignore
    plain = { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false };
  k.tower(box(0, 0, 27, 70), 0, 52, 'wp-stone', { seed: 0.29, roof: plain });
  k.tower(box(9.5, 1.5, 26.6, 68.5), 51, 71, 'wp-stone', { ...o, roof: plain });
  k.tower(box(3, 16, 9.6, 30), 51, 58, 'wp-band', { ...o, roof: { ...plain, program: 'plain' } });
  k.tower(box(3, 44, 9.6, 58), 51, 58, 'wp-band', { ...o, roof: { ...plain, program: 'plain' } });
  k.tower(box(11, 3, 26.2, 67), 70, 76, 'wp-band', { ...o, roof: plain });
  k.tower(box(12.6, 4.6, 25.8, 65.4), 75, 80.6, 'wp-band', { ...o, roof: { ...plain, parapet: 0.8, beacons: true } });
  // glazed ridge along the top and the plant behind it
  k.skylight(box(13.6, 6, 22.4, 63), 79.8, { a: at.a + PI / 2, H: 3 });
  for (let i = 0; i < 7; i++) k.coolingTower(...at(24.2, 28 + i * 4.6), 79.8, 1.4, { h: 2.4 });
  k.mast(...at(24, 10), 79.8, 12);
  for (const v of [5, 12, 34, 40, 62]) k.shrub(...at(2, v), 51, 1.6).shrub(...at(3.4, v + 1.6), 51, 1.2);
  k.sign({
    text: 'WAVE PLACE',
    wall: [at(11, 46), at(11, 24)],
    h: 73.4,
    w: 14,
    high: 1.8,
    style: 'letters',
    color: 0xfff1d6,
    out: 0.7,
  });
  k.style({ name: 'wp-show', from: 'mall-glass', bay: 3, floor: 4.6, crown: 1.4, ground: 5.4, street: 'shop', trim: 0xd8d2c4, lit: 1.2, warm: 0.7 }); // prettier-ignore
  const P = at.poly(
    rounded(
      [
        [2, -26, 15],
        [28, -26, 4],
        [28, -1.6],
        [2, -1.6],
      ],
      9,
    ),
  );
  k.tower(P, 0, 15, 'wp-show', { seed: 0.7, roof: { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false } });
  k.solid((b) => {
    // shallow dome and the pale canopy that follows the round corner
    b.at(...at(16, -13), at.a, 14).ink(0xb9b2a3, k.H.concrete).loft([[6.4, 0], [6, 1], [4.6, 1.9], [2.4, 2.5], [0, 2.7]], 24); // prettier-ignore
    b.at(0, 0, 0, 0).ink(0xefece2, k.H.white);
    const O = k.U.inset(P, -2.6),
      v = (p, h) => b.P(p[0], h, -p[1]);
    if (O.length === P.length)
      P.forEach((p, i) => {
        const j = (i + 1) % P.length;
        b.quad(v(O[i], 5.7), v(O[j], 5.7), v(P[j], 5.9), v(p, 5.9));
        b.quad(v(p, 5.4), v(P[j], 5.4), v(O[j], 5.4), v(O[i], 5.4));
        b.quad(v(O[i], 5.4), v(O[j], 5.4), v(O[j], 5.7), v(O[i], 5.7));
      });
  });
  k.coolingTower(...at(24, -5), 14, 1.6).coolingTower(...at(24, -9), 14, 1.6);
  // front towards Wireless Road: a door in the middle under glass, hedges in troughs on either side, a pale court
  k.flat(at.poly([[-7.4, 1], [-0.2, 1], [-0.2, 69], [-7.4, 69]]), 0.21, 'paving', { a: at.a, tint: [1.16, 1.08, 0.96] }); // prettier-ignore
  canopy(k, at(0, 70), at(0, 0), { h: 5.2, deep: 4.4, from: 0.38, to: 0.6, color: 0x6d5c49 });
  for (const [a, b] of [
    [3, 9],
    [12, 22],
    [46, 56],
    [59, 67],
  ])
    trough(k, at(-5.6, a), at(-5.6, b), { tint: 0x9c8a74 });
  canopy(k, at(27, 8), at(27, 62), { h: 4.6, deep: 2.6, from: 0.1, to: 0.35, color: 0x6d5c49, posts: false });
  yield;
}
