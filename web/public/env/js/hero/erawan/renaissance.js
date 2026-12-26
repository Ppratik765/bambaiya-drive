// Renaissance: a blue-black glass crystal, ruled by thin white fins, that folds inwards above the hundredth metre; a sunk roof with a lit rim,
// and a podium whose edge runs in an S towards the crossing of the lanes.
import { sin, cos, RAD, mix, frame, moulding, sweep, chaikin, panel } from './tools.js';
const TOP = 145,
  WHITE = 0xe9ebec;
export default function (k) {
  const H = k.H,
    b = k.take(41);
  k.style({
    name: 'rn-glass',
    from: 'office-dark',
    bay: 1.38,
    floor: 3.55,
    corner: 0,
    crown: 0,
    side: 0.03,
    sill: 0.5,
    head: 0.05,
    glass: 0x070c12,
    wall: 0x0a1016,
    trim: 0xe4e7e8,
    slab: [0, 0],
    fins: [4, 0.5, 0.85],
    shine: 0.13,
    night: 'hotel',
    room: 'hotel',
    roomBays: 3,
    lit: 0.7,
    warm: 0.85,
    curtain: 0.7,
    street: 'none',
    top: 'plain',
    dirt: 0.08,
  });
  k.style({ name: 'rn-top', from: 'rn-glass', curtain: 1.1, lit: 0.6 });
  k.style({ name: 'rn-facet', from: 'rn-glass', fins: [0, 0, 0], glass: 0x04080c });
  k.style({ name: 'rn-podium', from: 'hotel-glass', bay: 2.8, floor: 5, ground: 6, crown: 1.4, wall: 0x2c3134, glass: 0x202c32, trim: 0xc9c4b8, fins: [1, 0.14, 0.5], slab: [0.5, 0.5], street: 'lobby', streetBay: 5.6, room: 'lobby', night: 'hotel', lit: 1.15, warm: 0.95, relief: { canopy: 0 } }); // prettier-ignore
  k.style({ name: 'rn-back', from: 'blank-metal', wall: 0x8b8f90, joint: [2.4, 1.2], dirt: 0.5 });
  // corners of the tower: foot, fold, top
  const LOW = [[1185.4, -157.8], [1176.3, -213.5], [1203.6, -217.6], [1213.1, -162.8]], // prettier-ignore
    FOLD = [94, 90, 91, 86],
    HIGH = [[1191, -165.6], [1187, -208], [1204, -211], [1211, -168.6]], // prettier-ignore
    n = 4,
    low = 17,
    // above the fold every corner is cut: IN[i] ends the wall that arrives at it, OUT[i] starts the next
    cut = (i, j, c = 3.4) => {
      const [p, q] = [HIGH[i], HIGH[(j + n) % n]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + ((q[0] - p[0]) * c) / l, p[1] + ((q[1] - p[1]) * c) / l];
    },
    IN = HIGH.map((_, i) => cut(i, i - 1)),
    OUT = HIGH.map((_, i) => cut(i, (i + 1) % n)),
    CROWN = HIGH.flatMap((_, i) => [IN[i], OUT[i]]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      p = LOW[i],
      q = LOW[j],
      at = (a, z, t) => [mix(a[0], z[0], t), mix(a[1], z[1], t)];
    k.surface(
      (t, r) => [...at(p, q, t), mix(0, mix(FOLD[i], FOLD[j], t), r)],
      6,
      10,
      'rn-glass',
      { y0: 0, H: FOLD[i], seed: 0.31, up: false }, // prettier-ignore
    );
    k.surface(
      (t, r) => {
        const a = at(p, q, t),
          z = at(OUT[i], IN[j], t);
        return [...at(a, z, r), mix(mix(FOLD[i], FOLD[j], t), TOP, r)];
      },
      6,
      6,
      'rn-top',
      { y0: 0, H: TOP, seed: 0.31, up: true }, // prettier-ignore
    );
    k.surface(
      (t, r) => {
        const z = at(IN[i], OUT[i], t);
        return [mix(p[0], z[0], r), mix(p[1], z[1], r), mix(FOLD[i], TOP, r)];
      },
      1,
      6,
      'rn-facet',
      { y0: 0, H: TOP, L: 4.8, seed: 0.31, up: true }, // prettier-ignore
    );
  }
  // pale sunblinds fill every other bay of the upper walls: a ladder of ten from the fold upwards, one bay shorter than the rest
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(0xc4c6c1, H.clean);
    for (const [i, bays, list] of [
      [0, 10, { 1: 0.05, 3: 0.05, 4: 0.42, 6: 0.05, 8: 0.05 }],
      [1, 4, { 1: 0.05, 2: 0.42 }],
      [2, 10, { 1: 0.05, 3: 0.05, 5: 0.42, 6: 0.05, 8: 0.05 }],
      [3, 5, { 1: 0.05, 3: 0.05 }],
    ]) {
      const j = (i + 1) % n,
        P = (t, r) => {
          const e = [mix(LOW[i][0], LOW[j][0], t), mix(LOW[i][1], LOW[j][1], t)],
            z = [mix(OUT[i][0], IN[j][0], t), mix(OUT[i][1], IN[j][1], t)],
            q = [HIGH[j][1] - HIGH[i][1], HIGH[i][0] - HIGH[j][0]],
            l = Math.hypot(...q) / 0.14; // just in front of the glass
          return [mix(e[0], z[0], r) + q[0] / l, mix(e[1], z[1], r) + q[1] / l, mix(mix(FOLD[i], FOLD[j], t), TOP, r)];
        },
        step = 3.55 / (TOP - 92);
      for (const [b, from] of Object.entries(list))
        for (let r = from; r < 0.7; r += step)
          panel(m, P((+b + 0.1) / bays, r), P((+b + 0.9) / bays, r), P((+b + 0.9) / bays, r + step * 0.56), P((+b + 0.1) / bays, r + step * 0.56)); // prettier-ignore
    }
  });
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.white);
    // the white line of the fold, and corner lines up to the roof
    const out = (P, d) => k.U.inset(P, -d),
      L1 = out(LOW, 0.4),
      L0 = out(LOW, -0.4),
      top = out(CROWN, 0.4);
    const row = (P, dz) => P.map((p, i) => [p[0], p[1], FOLD[i] + dz]);
    sweep(m, [row(L0, -0.15), row(L1, -0.15), row(L1, 0.2), row(L0, 0.3)], { closed: true });
    for (let i = 0; i < n; i++) {
      m.at(0, 0, 0, 0).rod([L1[i][0], 0, -L1[i][1]], [L1[i][0], FOLD[i], -L1[i][1]], 0.2, 0.2, 5);
      for (const h of [top[2 * i], top[2 * i + 1]]) m.rod([L1[i][0], FOLD[i], -L1[i][1]], [h[0], TOP, -h[1]], 0.18, 0.18, 5);
    }
    moulding(m, CROWN, TOP - 0.6, [[-0.1, 0], [0.6, 0], [0.6, 1.9], [-0.9, 1.9], [-0.9, 0.4]], { closed: true }); // prettier-ignore
    m.ink(0x6f86a0, H.neon); // cool line of light under the rim
    moulding(m, CROWN, TOP - 0.4, [[0.63, 0], [0.63, 0.55]], { closed: true }); // prettier-ignore
    // the fins run on above the roof as a comb of posts
    m.ink(WHITE, H.clean);
    CROWN.forEach((p, i) => {
      const q = CROWN[(i + 1) % 8],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        c = Math.max(1, Math.round(l / 5));
      for (let e = 0; e < c; e++)
        m.at(mix(p[0], q[0], e / c), mix(p[1], q[1], e / c), Math.atan2(q[1] - p[1], q[0] - p[0]), TOP + 1).box(0, 0, 0, 0.5, 3.4, 0.8); // prettier-ignore
    });
    m.at(0, 0, 0, 0).ink(0x6f86a0, H.neon);
    const at = (dz) => out(LOW, 0.43).map((p, i) => [p[0], p[1], FOLD[i] + dz]);
    sweep(m, [at(-0.12), at(0.14)], { closed: true });
  });
  // sunk roof
  const inn = k.U.inset(CROWN, 0.9),
    d = TOP - 3.6,
    T = frame(HIGH[1][0], HIGH[1][1], 1.476); // u north along the west side, v west
  k.wall([...inn].reverse(), d, TOP + 1.3, 'blank-plaster', {
    closed: true,
    up: true,
    blank: true,
    relief: false,
    tint: [1.25, 1.26, 1.28],
  });
  k.flat(inn, d, 'roof-membrane', { tint: [0.85, 0.87, 0.9] });
  k.plantRoom(...T(9, -9), d, { L: 11, W: 8, H: 5.2, a: T.a, style: 'rn-back' }).liftOverrun(...T(21, -9.6), d, {
    L: 7,
    W: 6,
    H: 5.4,
    a: T.a,
  });
  for (let i = 0; i < 4; i++) k.coolingTower(...T(28.4 + (i % 2) * 5.2, -6.2 - (i >> 1) * 5.6), d, 2.2, { h: 4 });
  for (let i = 0; i < 6; i++) k.part('vrf', ...T(38 + (i % 3) * 1.5, -7 - (i >> 1) * 2.2), d, { a: T.a });
  k.pipes([T(27, -14.6), T(37, -14.6)], d, { w: 1.1 })
    .duct([T(16, -5), T(26, -5)], d, { w: 1.2 })
    .gondola(...T(20, -15), d, { a: T.a, color: 0xc4c8c8 })
    .mast(...T(9, -9), d + 5.2, 12)
    .dish(...T(4, -14), d, 1.5);
  OUT.forEach((p, i) => k.beacon(...p, TOP + 4.6, { size: 0.8, period: 1.8, phase: (i % 2) * 0.5 }));
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++) {
      const p = HIGH[i], q = HIGH[(i + 1) % 4], t = (j + 0.5) / 5; // prettier-ignore
      k.lamp(mix(p[0], q[0], t), mix(p[1], q[1], t), TOP + 1.5, { color: 0xbcd8ff, size: 0.3, power: 1.8 });
    }
  k.sign({
    text: 'RENAISSANCE',
    wall: [HIGH[0], HIGH[1]],
    t: 0.5,
    out: 1.4,
    h: 138,
    w: 24,
    high: 2.7,
    style: 'letters',
    color: 0xf2f6fa,
  });
  k.sign({
    text: 'RENAISSANCE',
    wall: [HIGH[3], HIGH[0]],
    t: 0.5,
    out: 1.4,
    h: 138.4,
    w: 15,
    high: 1.9,
    style: 'letters',
    color: 0xf2f6fa,
  });
  // ---- podium: everything of the footprint outside the tower ----
  const f = b.foot,
    pod = [f[0], f[1], [1203.4, -218.6], f[3], ...f.slice(4)].filter(Boolean);
  k.tower(pod, 0, low + 1.2, 'rn-podium', { seed: 0.66, styles: { 1: 'rn-back', 2: 'rn-back' }, roof: { deck: low, program: 'none', surface: 'er-deck', beacons: false, holes: [k.U.inset(LOW, 0.6)], tint: [0.92, 0.9, 0.86] } }); // prettier-ignore
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.white);
    const E = f.slice(4).concat([f[0]]);
    moulding(m, E, low - 0.2, [[0, 0], [1.1, 0.1], [1.2, 0.5], [1.2, 1.5], [-0.4, 1.5]]); // prettier-ignore
    moulding(m, E, 6.2, [[0, 0], [2.2, 0.25], [2.3, 0.7], [0, 0.95]]); // prettier-ignore
  });
  const P = frame(1213.6, -166, -9 * RAD);
  // terrace: pool towards the south, planting along the curve
  const pool = chaikin([[1216.6, -188.6], [1213, -207.4], [1221.4, -208.8], [1222.6, -199], [1227.4, -196], [1226.8, -187.2]].map((p) => p), 1); // prettier-ignore
  k.flat(k.U.inset(k.U.ccw(pool), -0.9), low + 0.05, 'coping').flat(k.U.ccw(pool), low + 0.12, 'er-pool');
  k.glow(1219, -198, 10, 0x55c4e0, 0.27, low + 0.3);
  for (let i = 0; i < 12; i++)
    k.part(i % 4 === 1 ? 'parasol' : 'lounger', 1231.4 - (i % 6) * 0.3 + (i > 5 ? 3.2 : 0), -187.6 - (i % 6) * 2.4, low, {
      a: P.a,
      color: 0xe9ecec,
    });
  const edge = k.U.inset(k.U.ccw(pod), 1.8);
  for (let i = 0; i < edge.length; i++) {
    const p = edge[i], q = edge[(i + 1) % edge.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); // prettier-ignore
    for (let s = 0.6; s < l; s += 1.7) {
      const x = mix(p[0], q[0], s / l), y = mix(p[1], q[1], s / l); // prettier-ignore
      if (x > 1214 + (y + 160) * 0.16) k.shrub(x, y, low, 0.9 + ((i * 7 + s * 3) % 5) * 0.16);
    }
  }
  k.tree(1236, -186.6, low, 4.4).tree(1246.6, -190.4, low, 4.8).tree(1231, -206, low, 4);
  k.plantRoom(1239.6, -213.4, low, { L: 16, W: 7, H: 4, a: P.a, style: 'rn-back' }).plantRoom(1220.6, -215.4, low, {
    L: 9,
    W: 4.4,
    H: 3.4,
    a: P.a,
  });
  for (let i = 0; i < 4; i++) k.coolingCell(1233.4 + i * 3.2, -205 - i * 0.55, low, 2.8, { a: P.a });
  k.sign({
    text: 'RENAISSANCE BANGKOK',
    wall: [f[8], f[10]],
    t: 0.4,
    out: 2.6,
    h: 7.4,
    w: 10,
    high: 0.9,
    style: 'letters',
    color: 0xf4ead4,
  });
  k.glow(1217, -160, 8, 0xffd9a0, 1.8);
  for (const i of [6, 8, 10, 12, 14]) k.lamp(f[i][0] + 0.6, f[i][1] + 0.6, 6, { color: 0xffdfae, size: 0.3, power: 2 });
}
