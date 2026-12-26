// Gaysorn Village on the corner: luxury shops behind tall framed windows, a veil of pleated champagne metal over them, lantern drums at the
// corners, and on the roof two office blocks, the atrium skylight, a helipad and four big cooling towers.
import { frame, folded, inQuad, quadPart, lerp, dir, len } from './shape.js';
const { cos, sin, PI } = Math;
const GOLD = 0xe6dac0;
export default function (k) {
  k.take(31);
  const H = k.H,
    DECK = 22,
    a = -0.166; // direction of the short sides
  // the drums on the corners are part of the outline: SW, SE, NW
  const drums = [[1060.4, 33.2, 4.7], [1094.4, 27.4, 4.7], [1077.2, 129.4, 5]], // prettier-ignore
    body = [[1061.2, 32.5], [1093.6, 27], [1100.2, 32.2], [1116, 127.7], [1076, 134.2], [1059.6, 38.6]]; // prettier-ignore
  k.style({
    name: 'gv-shops',
    from: 'mall-glass',
    bay: 5.4,
    floor: 10.4,
    side: 0.55,
    sill: 0.35,
    head: 1.45,
    recess: 0.6,
    panes: [3, 3],
    frame: 0.12,
    mullion: 0.07,
    mat: 'stone',
    wall: 0xe7e1d3,
    trim: 0x5a4c38,
    spandrel: 'wall',
    joint: [1.35, 0.9],
    glass: 0x2c3230,
    shine: 0.1,
    fins: [0, 0, 0],
    slab: [0, 0],
    street: 'none',
    ground: 0,
    crown: 0.6,
    lit: 1.5,
    warm: 0.82,
    room: 'shop',
    roomBays: 1,
    depth: 7,
    dirt: 0.12,
  });
  k.style({ name: 'gv-behind', from: 'office-dark', bay: 1.8, floor: 5, corner: 0, crown: 0.3, sill: 0.3, glass: 0x1c2324, wall: 0x232826, trim: 0x4a4436, night: 'shop', room: 'shop', lit: 1.25, warm: 0.85, fins: [0, 0, 0], street: 'none', depth: 7 }); // prettier-ignore
  // one pleat: a leaf of perforated metal, washed from below after dark
  k.style({
    name: 'gv-leaf',
    from: 'blank-metal',
    bay: 9,
    floor: 0.2,
    crown: 10.6,
    corner: 0,
    wall: GOLD,
    joint: [0.24, 0.24],
    gap: 0.05,
    rough: 0.34,
    gloss: 0.12,
    dirt: 0.08,
    vary: 0.12,
    glow: [0xffd3a0, 1.15],
  });
  k.style({ name: 'gv-leaf-side', from: 'gv-leaf', glow: [0xffc488, 0.55] }); // prettier-ignore
  k.style({ name: 'gv-lantern', from: 'office-dark', bay: 1.15, floor: 3.8, corner: 0, crown: 0.5, sill: 0.12, head: 0.12, glass: 0x51534a, wall: 0x6b6350, trim: GOLD, slab: [0.28, 0.3], fins: [1, 0.09, 0.25], shine: 0.14, night: 'all', room: 'lobby', lit: 1.45, warm: 0.9, street: 'lobby', ground: 5.2, streetBay: 2.4, roomBays: 5, depth: 4 }); // prettier-ignore
  const n = body.length;
  for (let i = 0; i < n; i++) {
    const p = body[i],
      q = body[(i + 1) % n],
      L = len(p, q),
      east = i === 2;
    k.wall([p, q], 0, 11, 'gv-shops', { seed: 0.2 + i * 0.01 });
    k.wall([p, q], 11, DECK + 1.2, 'gv-behind', { up: true, seed: 0.4 });
    if (L < 6 || east) continue;
    // the veil hangs 1.1 m in front and opens in places
    const N = Math.round(L / 1.25),
      A = dir(p, q),
      off = ([x, y], d) => [x + sin(A) * d, y - cos(A) * d],
      Z = folded(off(p, 0.75), off(q, 0.75), N, 0.75, 0.62);
    for (let j = 0; j < Z.length - 1; j++) {
      const s = ((j >> 1) + 0.5) / N,
        gap = i === 4 && (Math.abs(s - 0.3) < 0.035 || Math.abs(s - 0.68) < 0.035),
        lift = 1.5 * (0.5 + 0.5 * sin(s * 7.1 + i * 2)) ** 2;
      if (!gap) k.wall([Z[j], Z[j + 1]], 11.5 + lift, DECK + 1.9, j % 2 ? 'gv-leaf' : 'gv-leaf-side', { up: true, relief: false, seed: (s * 5.3) % 1, tint: j % 2 ? [1, 0.99, 0.97] : [0.93, 0.92, 0.9] }); // prettier-ignore
    }
    k.solid((g) => {
      // canopy over the pavement with a lit edge, and the rail the veil hangs from
      const m = lerp(p, q, 0.5);
      g.at(m[0], m[1], A, 0)
        .ink(0xf0ebdf, H.white)
        .box(0, 10.6, 1.3, L - 2, 0.55, 2.8);
      g.ink(0xffd9a0, H.neon).box(0, 10.72, 2.74, L - 2.2, 0.14, 0.06);
      g.ink(0xc9b78f, H.steel).box(0, DECK + 1.5, 0.75, L, 0.5, 1.5);
    });
  }
  // lantern drums with a slow spiral on the roof of the northern one
  for (const [x, y, r] of drums) {
    k.tower(k.U.circle(x, y, r, 28), 0, 24.4, 'gv-lantern', {
      roof: { program: 'none', parapet: 0.3, surface: 'roof-dark', beacons: false },
    });
    k.solid((g) => {
      g.at(x, y, 0, 24.3).ink(0xefe8d8, H.white).loft([[r + 0.1, -0.2], [r + 0.9, 0], [r + 0.9, 0.45], [r - 0.4, 0.6]], 32); // prettier-ignore
      g.ink(0xffd69a, H.neon).loft(
        [
          [r + 0.93, 0.08],
          [r + 0.93, 0.26],
        ],
        32,
      );
      g.ink(0xd9ccb0, H.steel);
      for (let i = 0; i < 26; i++) {
        const t = i / 26,
          u = (i + 1) / 26,
          R = r * (0.9 - 0.75 * t),
          S = r * (0.9 - 0.75 * u);
        g.rod(
          [cos(t * 9.4) * R, 0.7 + t * 0.9, sin(t * 9.4) * R],
          [cos(u * 9.4) * S, 0.7 + u * 0.9, sin(u * 9.4) * S],
          0.16,
          0.16,
          4,
        );
      }
    });
    k.glow(x, y, r * 3, 0xffc880, 2.2);
  }
  // ---- roof ----
  const S = [[1064.6, 33.6], [1092.9, 28.8], [1099.1, 63.4], [1070.9, 68.4]], // prettier-ignore
    N = [[1074.7, 91.6], [1103.4, 86.9], [1109, 120.6], [1080.3, 125.6]], // prettier-ignore
    X = [[1088.4, 63.8], [1103.4, 61.3], [1108.4, 86.8], [1093.2, 89.4]]; // prettier-ignore
  const mid = (Q) => inQuad(Q, 0.5, 0.5);
  k.roof(body, DECK + 1.2, { program: 'none', parapet: 1.2, surface: 'gy-roof', beacons: false, tint: [1.12, 1, 0.92] }); // prettier-ignore
  // green edge along Ratchadamri: beds of different lengths, hedge, small trees, lights
  const bed = [[1061.8, 40], [1066.6, 39.2], [1080.6, 124], [1075.8, 124.8]]; // prettier-ignore
  for (let i = 0; i < 11; i++) k.flat(quadPart(bed, 0, i / 11 + 0.006, 0.55 + ((i * 0.37) % 0.45), (i + 1) / 11 - 0.012), DECK + 0.1, 'gy-bed'); // prettier-ignore
  for (let i = 0; i < 62; i++) {
    const p = lerp([1062.6, 41], [1077, 124], (i + 0.5) / 62);
    k.shrub(p[0], p[1], DECK, 1.2 + ((i * 7) % 5) * 0.22);
    if ((i * 5) % 7 < 4) k.shrub(p[0] + 1.6 + ((i * 3) % 4) * 0.4, p[1] - 0.4, DECK, 0.9 + (i % 3) * 0.3);
    if (i % 5 === 1) k.tree(p[0] + 3.6, p[1] - 0.6, DECK, 3.6 + (i % 3) * 0.6);
    if (i % 4 === 0) k.lamp(p[0] + 1.2, p[1], DECK + 0.5, { size: 0.12, power: 1.2 });
  }
  // office blocks: three dark ribbons under white bands
  k.style({
    name: 'gv-block',
    from: 'office-bands',
    bay: 1.7,
    floor: 2.9,
    corner: 0.6,
    crown: 0.6,
    sill: 1.05,
    head: 0.2,
    recess: 0.35,
    wall: 0xe6e2d6,
    trim: 0x5c5c58,
    glass: 0x1d2628,
    slab: [0.35, 0.55],
    dirt: 0.35,
    warm: 0.6,
    lit: 1.3,
    roomBays: 6,
  });
  const T = 31.4;
  k.tower(S, DECK, T, 'gv-block', {
    roof: { program: 'none', parapet: 0.8, surface: 'gy-roof', beacons: false, tint: [0.95, 0.94, 0.92] },
  });
  k.tower(N, DECK, T, 'gv-block', { roof: { program: 'none', parapet: 0.8, surface: 'gy-roof-pale', beacons: false } });
  k.style({ name: 'gv-white', from: 'plant-concrete', wall: 0xe9e7df, bay: 6, side: 2.2, dirt: 0.4 });
  k.tower(X, DECK, T + 2.6, 'gv-white', { roof: false });
  // louvred lid over the chillers in the block between them
  k.flat(X, T + 1.2, 'roof-dark');
  k.solid((g) => {
    const c = mid(X);
    g.at(c[0], c[1], dir(X[0], X[1]), T + 1.6).ink(0xd8d9d4, H.white);
    for (const s of [-1, 1]) g.box(s * 7.4, 0, 0, 0.5, 1.2, 25.6).box(0, 0, s * 12.7, 15, 1.2, 0.5);
    g.ink(0x3a3d3e, H.steel);
    for (let i = 0; i < 40; i++) g.box(0, 0.4, -12.3 + i * 0.63, 14.6, 0.36, 0.1);
    g.ink(0xcfd0cb, H.white);
    for (let i = 1; i < 9; i++) g.box(0, 0.8, -12.6 + i * 2.8, 14.8, 0.3, 0.28);
  });
  for (let i = 0; i < 4; i++) k.chiller(...inQuad(X, 0.5, 0.15 + i * 0.23), T + 1.2, { a: dir(X[0], X[1]), L: 10 });
  // south block: helipad markings on the deck, two louvred wells, plant along the back
  const c = [1084.6, 56.6],
    hd = T - 0.72;
  k.solid((g) => {
    g.at(c[0], c[1], -0.17, hd).ink(0xe9e6da, H.plain);
    const bar = (x0, z0, x1, z1) => g.quad(g.P(x0, 0, z1), g.P(x1, 0, z1), g.P(x1, 0, z0), g.P(x0, 0, z0));
    bar(-1.7, -2.1, -0.9, 2.1);
    bar(0.9, -2.1, 1.7, 2.1);
    bar(-0.9, -0.4, 0.9, 0.4);
    g.ink(0xf3f1e8, H.plain);
    for (let i = 0; i < 40; i++) {
      const p = (i / 40) * 2 * PI,
        q = ((i + 1) / 40) * 2 * PI,
        w = (t, r) => g.P(cos(t) * r, 0, sin(t) * r);
      g.quad(w(p, 5.6), w(p, 4.6), w(q, 4.6), w(q, 5.6));
    }
  });
  for (let i = 0; i < 12; i++)
    k.lamp(c[0] + cos(i * 0.5236) * 5.9, c[1] + sin(i * 0.5236) * 5.9, hd + 0.2, { color: 0x7dff9a, size: 0.1, power: 1.4 });
  for (const [s, t] of [
    [0.2, 0.36],
    [0.84, 0.36],
  ]) {
    // prettier-ignore
    const q = inQuad(S, s, t);
    k.tower(k.U.rect(...q, 5.4, 5, a), hd, hd + 1, 'coping', { up: true, blank: true, relief: false, roof: { program: 'none', parapet: 0.6, surface: 'roof-dark', beacons: false } }); // prettier-ignore
    for (let i = 0; i < 2; i++) k.part('vrf', q[0] - 1 + i * 2, q[1], hd + 0.4, { a });
  }
  for (let i = 0; i < 10; i++) k.part('vrf', ...inQuad(S, 0.08 + (i % 5) * 0.045, 0.08 + Math.floor(i / 5) * 0.06), hd, { a });
  k.plantRoom(...inQuad(S, 0.72, 0.14), hd, { L: 9, W: 5, H: 2.8, a }).duct([inQuad(S, 0.3, 0.1), inQuad(S, 0.55, 0.1)], hd, {
    w: 0.9,
  });
  k.fence([inQuad(S, 0.02, 0.98), inQuad(S, 0.62, 0.98)], hd + 0.7, {});
  k.dish(...inQuad(S, 0.93, 0.62), hd, 1.1).dish(...inQuad(S, 0.93, 0.72), hd, 0.8);
  // north block: four white cooling towers, plant between pipe runs, white sheds
  for (const [s, t] of [
    [0.6, 0.83],
    [0.88, 0.84],
    [0.88, 0.56],
    [0.88, 0.28],
  ]) {
    // prettier-ignore
    k.coolingTower(...inQuad(N, s, t), hd + 0.7, 3.7, { h: 5.6, color: 0xf0f0ea });
    k.part('block', ...inQuad(N, s, t), hd, { size: [6.4, 0.7, 6.4], a, color: 0xa9a8a0 });
  }
  k.tower(quadPart(N, 0.12, 0.66, 0.44, 0.94), hd, hd + 3, 'ic-white', { blank: true, up: true, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower(quadPart(N, 0.1, 0.4, 0.22, 0.55), hd, hd + 3.6, 'ic-white', { blank: true, up: true, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.chiller(...inQuad(N, 0.24 + (i % 2) * 0.24, 0.1 + (i >> 1) * 0.12), hd, { a, L: 5.4 });
  k.chiller(...inQuad(N, 0.4, 0.46), hd, { a: a + PI / 2, L: 6 }).chiller(...inQuad(N, 0.52, 0.46), hd, { a: a + PI / 2, L: 6 });
  k.pipes([inQuad(N, 0.68, 0.06), inQuad(N, 0.68, 0.94)], hd, { w: 1.1 }).pipes(
    [inQuad(N, 0.3, 0.34), inQuad(N, 0.68, 0.34)],
    hd,
    { w: 0.9 },
  );
  k.duct([inQuad(N, 0.06, 0.05), inQuad(N, 0.06, 0.6)], hd, { w: 0.9 });
  for (let i = 0; i < 9; i++) k.part('vrf', ...inQuad(N, 0.32 + (i % 3) * 0.045, 0.4 + Math.floor(i / 3) * 0.07), hd, { a });
  // atrium: a shallow glass vault on a white grid, a pale deck beside it, stairs up to the plant
  vault(k, [1081.6, 78.8], 13, 15, a, DECK);
  k.flat(
    [
      [1066.6, 72],
      [1071.6, 71],
      [1074.8, 89.4],
      [1069.8, 90.4],
    ],
    DECK + 0.05,
    'roof-white',
    { a, tint: [1, 0.93, 0.88] },
  );
  for (const t of [0.2, 0.5, 0.8]) k.part('parasol', ...lerp([1069.4, 73], [1072, 88], t), DECK, { color: 0xf0e6d4 });
  for (const s of [0.1, 0.9]) k.beacon(...inQuad(S, s, 0.03), T, { size: 0.45 });
  // ---- names and light ----
  k.sign({
    text: 'GAYSORN',
    th: 'เกษร',
    wall: [body[5], body[0]],
    t: 0.5,
    h: 13,
    w: 5,
    high: 1.4,
    style: 'letters',
    color: 0xfff0d2,
    out: 1.6,
  });
  k.sign({
    text: 'GAYSORN VILLAGE',
    wall: [body[4], body[5]],
    t: 0.49,
    h: 16.2,
    w: 22,
    high: 2.3,
    style: 'letters',
    color: 0xfff4de,
    out: 1.75,
  });
  k.sign({
    text: 'GAYSORN VILLAGE',
    wall: [body[0], body[1]],
    t: 0.5,
    h: 15.6,
    w: 17,
    high: 1.9,
    style: 'letters',
    color: 0xfff4de,
    out: 1.75,
  });
  // dark bronze boards behind the names, or white letters vanish on the pale veil by day
  k.solid((g) => {
    for (const [p, q, t, y, w, h] of [[body[4], body[5], 0.49, 15.65, 24.4, 3.3], [body[0], body[1], 0.5, 15.1, 19, 2.8]]) {
      const c = lerp(p, q, t);
      g.at(c[0], c[1], dir(p, q), y).ink(0x3b3226, H.metal).box(0, 0, 1.58, w, h, 0.16);
    } // prettier-ignore
  });
  // one house name over every second window
  const names = [
      'LAMAI',
      'ORCHID & CO',
      'NOPPARAT',
      'SILK ROW',
      'ATELIER SUDA',
      'BAAN PHLOI',
      'ISARA',
      'MALI',
      'TERRE ROUGE',
      'KANOK',
    ],
    fascia = (p, q, from) => {
      const n = Math.round(len(p, q) / 5.4);
      for (let i = 0; i < n; i += 2) k.sign({ text: names[(from + i / 2) % names.length], wall: [p, q], t: (i + 0.5) / n, h: 9.3, w: 5, high: 0.86, style: 'letters', color: 0xfff6e8, out: 0.12 }); // prettier-ignore
      // brass portals at some of them, lanterns between
      const A = dir(p, q);
      for (let i = 0; i <= n; i++) {
        const c = lerp(p, q, i / n);
        k.lamp(c[0] + sin(A) * 0.35, c[1] - cos(A) * 0.35, 4.6, { size: 0.2, power: 1.5, color: 0xffd8a0 });
        // the windows spill over the pavement
        if (i < n) k.glow(...lerp(p, q, (i + 0.5) / n).map((v, j) => v + (j ? -cos(A) : sin(A)) * 2.2), 4.6, 0xffd6a0, 2);
      }
      k.solid((g) => {
        for (let i = 0; i < n; i += 2) {
          const c = lerp(p, q, (i + 0.5) / n);
          g.at(c[0], c[1], A, 0).ink(0x54483a, H.steel);
          for (const s of [-1, 1]) g.box(s * 1.5, 0, 0.2, 0.22, 3.3, 0.7);
          g.box(0, 9.16, 0.05, 5, 1.14, 0.08);
          g.box(0, 3.3, 0.35, 3.3, 0.25, 1.1);
          g.ink(0xffe2b4, H.neon).box(0, 3.26, 0.45, 2.7, 0.04, 0.5);
        }
      });
    };
  fascia(body[4], body[5], 0);
  fascia(body[0], body[1], 4);
  fascia(body[3], body[4], 7);
  k.screen({ wall: [body[1], body[2]], t: 0.5, h: 11.5, w: 7.6, high: 10.5, power: 0.9 });
  // white covered link to the hotel next door
  k.style({ name: 'gv-link', from: 'office-dark', bay: 1.5, floor: 3.6, corner: 0, crown: 0.4, sill: 0.4, glass: 0x4a585a, wall: 0xe4e4de, mat: 'metal', trim: 0xe4e4de, night: 'all', room: 'lobby', lit: 1.1, warm: 0.7, fins: [2, 0.1, 0.15] }); // prettier-ignore
  k.tower([[1110.6, 93.4], [1128.6, 90.4], [1129.2, 95], [1111.4, 98]], 9.6, 14, 'gv-link', { up: true, skip: [1, 3], roof: { program: 'none', parapet: 0.2, surface: 'roof-white', beacons: false } }); // prettier-ignore
  // lane between the two: paving, planters, bulbs overhead
  k.flat(
    [
      [1101, 32],
      [1115, 20],
      [1134, 128],
      [1117, 128],
    ],
    0.12,
    'paving',
    { a },
  );
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9,
      p = lerp([1102.8, 34], [1118, 124], t),
      q = lerp([1114.6, 32], [1130, 122], t);
    if (i % 2) k.bulbs([...p, 6.6], [...q, 6.4], { n: 9, sag: 0.7 });
    k.part('planter', p[0] + 1.6, p[1], 0.12, { a: a + PI / 2, s: 1.4 });
    if (i % 3 === 1) k.palm(q[0] - 1.6, q[1], 0.12, 6.5);
  }
}
// curved skylight L by W metres on a white grid
function vault(k, [x, y], L, W, a, h) {
  const H = k.H;
  k.solid((b) => {
    b.at(x, y, a, h).ink(0xe6e6e0, H.white);
    for (const s of [-1, 1]) b.box(0, 0, (s * W) / 2, L + 0.6, 1, 0.5).box((s * L) / 2, 0, 0, 0.5, 1, W);
    const n = 10,
      z = (i) => -W / 2 + (W * i) / n,
      y_ = (i) => 1 + 2.6 * Math.sin((PI * i) / n);
    for (let i = 0; i < n; i++) {
      const q = [[-L / 2, y_(i + 1), z(i + 1)], [L / 2, y_(i + 1), z(i + 1)], [L / 2, y_(i), z(i)], [-L / 2, y_(i), z(i)]]; // prettier-ignore
      b.ink(0x4c6266, H.glass).quad(...q.map((p) => b.P(...p)));
      b.ink(0xe2e4e0, H.white).rod([-L / 2, y_(i), z(i)], [L / 2, y_(i), z(i)], 0.09, 0.09, 4);
      for (let j = 0; j <= 8; j++)
        b.rod([-L / 2 + (L * j) / 8, y_(i), z(i)], [-L / 2 + (L * j) / 8, y_(i + 1), z(i + 1)], 0.08, 0.08, 4);
    }
  });
  for (let i = 0; i < 6; i++)
    k.lamp(x - 4 + (i % 3) * 4, y - 3 + Math.floor(i / 3) * 6, h + 2, { size: 0.5, power: 0.9, color: 0xffd9a0 });
}
