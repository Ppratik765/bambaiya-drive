// Grand Hyatt Erawan and the Erawan Bangkok shops: a white slab of bowed bays that steps in at both ends as it rises, on a broad cream
// podium with porticoes of giant columns towards Ratchadamri Road; lagoon, palms and sunk courts on the podium roof.
import { sin, PI, RAD, mix, frame, moulding, column, chaikin } from './tools.js';
const WHITE = 0xf0ece1,
  BAY = 8.4,
  BOW = 1.45,
  DECK = 20;
export default function (k) {
  const H = k.H,
    b = k.take(16);
  k.take(98);
  styles(k);
  // ---- the tower. u runs east from the west front, v north from the north end ----
  const T = frame(1069.9, -74.6, -7.7 * RAD),
    W = 25.2,
    L = 75.6;
  // one bowed bay from p to q in local coordinates; the outside is on the right
  const bow = (p, q, d = BOW, n = 7) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(dx, dy),
        f = d * sin(t * PI) ** 0.8;
      return T(p[0] + dx * t + (dy / l) * f, p[1] + dy * t - (dx / l) * f);
    });
  // bays round a storey block that starts `in_` metres from either end
  const ring = (in_) => {
    const o = [],
      side = (p, q, cuts, d) => {
        let a = 0;
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          at = (s) => [p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l];
        for (const c of [...cuts, l]) {
          if (c - a > 0.5) o.push(bow(at(a), at(c), (d * Math.min(BAY, c - a)) / BAY, c - a > 5 ? 7 : 4));
          a = c;
        }
      },
      half = in_ % BAY > 1,
      l = L - 2 * in_,
      cuts = [];
    for (let s = half ? BAY / 2 : BAY; s < l - 1; s += BAY) cuts.push(s);
    side([0, -in_], [0, -L + in_], cuts, BOW);
    side([0, -L + in_], [W, -L + in_], [BAY, 2 * BAY], BOW * 0.8);
    side([W, -L + in_], [W, -in_], cuts, BOW);
    side([W, -in_], [0, -in_], [BAY, 2 * BAY], BOW * 0.8);
    return o;
  };
  const cap = (R, y, next) => {
    const P = R.flatMap((q) => q.slice(0, -1)),
      form = [[0, 0], [0.55, 0.25], [0.6, 2], [-0.45, 2], [-0.45, 0.2]], // prettier-ignore
      // along the flanks the wall runs straight up into the next tier; only the terraces at both ends have a parapet
      free = (q) => {
        const [x, y] = q[q.length >> 1],
          v = (x - T(0, 0)[0]) * -sin(T.a) + (y - T(0, 0)[1]) * Math.cos(T.a);
        return v > -next || v < next - L;
      };
    k.solid((m) => {
      m.at(0, 0, 0, 0).ink(WHITE, H.washed);
      if (next) for (const q of R.filter(free)) moulding(m, q, y - 0.5, form);
      else moulding(m, P, y - 0.5, form, { closed: true });
    });
    return P;
  };
  const tiers = [
    [0, DECK, 46.5],
    [BAY / 2, 46.5, 64.5],
    [BAY, 64.5, 82],
  ];
  tiers.forEach(([in_, y0, y1], i) => {
    const R = ring(in_);
    R.forEach((q, j) => {
      const seed = (0.17 + j * 0.031) % 1;
      if (i) k.wall(q, y0, y1, 'gh-bow', { seed, up: true });
      else {
        k.wall(q, y0, y0 + 7.4, 'gh-tall', { seed, up: true });
        k.wall(q, y0 + 7.4, y1, 'gh-bow', { seed, up: true });
      }
    });
    const P = cap(R, y1, tiers[i + 1]?.[0]);
    k.flat(P, y1 - 0.05, i < 2 ? 'er-deck' : 'roof-screed', { a: T.a });
    // white band over the tall storey
    if (!i)
      k.solid((m) => {
        m.at(0, 0, 0, 0).ink(WHITE, H.clean);
        moulding(m, P, y0 + 7, [[0, 0], [0.7, 0.15], [0.7, 0.75], [0, 0.9]], { closed: true }); // prettier-ignore
      });
  });
  for (const v of [-2.2, -L + 2.2, -6.3, -L + 6.3]) {
    const y = abs1(v, L) < 4 ? 46.5 : 64.5;
    for (let i = 0; i < 7; i++) k.shrub(...T(2.5 + i * 3.3, v), y, 1 + (i % 3) * 0.35);
    k.part('parasol', ...T(8, v), y, { color: 0xeee6d4 });
    k.part('parasol', ...T(17, v), y, { color: 0xeee6d4 });
  }
  // roof: gardens at both ends, between them the plant house with its painted pattern of rings
  const Y = 82;
  k.tower(T.rect(3.4, -53, 22.6, -27.6), Y, Y + 4.4, 'plant-louvre', { tint: [1.16, 1.12, 1.02], roof: { program: 'none', parapet: 0.7, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.solid((m) => {
    const c = T(13, -40.4);
    m.at(...c, T.a, Y + 3.78).ink(0xe9e2d2, H.plain);
    const bar = (x, z, l, w) =>
      m.quad(
        m.P(x - l / 2, 0, z + w / 2),
        m.P(x + l / 2, 0, z + w / 2),
        m.P(x + l / 2, 0, z - w / 2),
        m.P(x - l / 2, 0, z - w / 2),
      );
    for (const s of [-1, 1]) (bar(0, s * 7.6, 15.6, 0.5), bar(s * 7.6, 0, 0.5, 15.6));
    for (const [r, w] of [
      [5.6, 0.5],
      [4.2, 0.35],
      [2.2, 0.5],
    ])
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * 2 * PI,
          e = ((i + 1) / 32) * 2 * PI,
          P = (q, t) => m.P(Math.cos(t) * q, 0, Math.sin(t) * q);
        m.quad(P(r, a), P(r - w, a), P(r - w, e), P(r, e));
      }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      m.quad(m.P(Math.cos(a) * 2.2, 0, sin(a) * 2.2), m.P(Math.cos(a + 0.12) * 2.2, 0, sin(a + 0.12) * 2.2), m.P(Math.cos(a + 0.06) * 4.2, 0, sin(a + 0.06) * 4.2), m.P(Math.cos(a - 0.06) * 4.2, 0, sin(a - 0.06) * 4.2)); // prettier-ignore
    }
  });
  // both ends are gardens: trees close together to the north, lawn and a curved path to the south
  k.garden(T.rect(2.2, -26.6, W - 2.2, -BAY - 2), Y + 0.05, {
    trees: 0.09,
    shrubs: 0.35,
    grass: 'er-roof-lawn',
    tall: [2.6, 4.6],
  });
  k.garden(T.rect(2.2, -L + BAY + 2, W - 2.2, -54.4), Y + 0.05, { trees: 0.025, shrubs: 0.12, grass: 'er-roof-lawn', tall: [2.4, 3.6] }); // prettier-ignore
  const path = [0, 1, 2, 3, 4, 5].map((i) => [11.6 + sin(i * 0.62) * 1.6, -54.4 - i * 2.1]);
  k.flat(k.U.ccw(chaikin([...path.map(([u, v]) => T(u - 0.6, v)), ...path.map(([u, v]) => T(u + 0.6, v)).reverse()], 1)), Y + 0.12, 'paving', { tint: [1.3, 1.26, 1.16] }); // prettier-ignore
  k.part('parasol', ...T(11, -17), Y, { color: 0xffffff }).stairHut(...T(19.6, -62.8), Y, { a: T.a });
  for (let i = 0; i < 3; i++) k.part('vrf', ...T(4.4 + i * 1.5, -54.9), Y, { a: T.a });
  k.sign({ text: 'GRAND HYATT ERAWAN', wall: [T(0, -30), T(0, -46)], t: 0.5, out: 0.2, h: 83.3, w: 17, high: 1.9, style: 'letters', color: 0xfff3d8 }); // prettier-ignore
  k.sign({ text: 'GRAND HYATT ERAWAN', wall: [T(W - 3, -BAY), T(3, -BAY)], t: 0.5, out: 1.5, h: 80, w: 15, high: 1.6, style: 'letters', color: 0xfff3d8 }); // prettier-ignore
  // small lamps along the top edge
  for (let i = 0; i <= 7; i++) k.lamp(...T(-0.2, -BAY - i * BAY), Y + 1.7, { color: 0xffe2b0, size: 0.3, power: 1.5 });

  // ---- podium: cream stone, main wall set back behind the porticoes ----
  const f = b.foot,
    C = [f[27], f[28], f[29], f[30], f[31], f[32], f[33], f[0], [1055.3, -41.4], [1050.9, -75.1], f[3], f[4], f[5], f[6], [1052.6, -101], [1051, -117.6], f[9], f[10], [1047.2, -142.8], [1042.8, -176.3], f[16], f[17], f[18], f[19], f[20], f[21], f[22], f[23], f[24], f[25], f[26]]; // prettier-ignore
  const well = [[1071.6, -24.8], [1071, -42], [1077.6, -43], [1078.4, -30], [1090.6, -31.8], [1089.2, -44.6], [1096.4, -45.6], [1098.4, -28.4]].reverse(), // prettier-ignore
    side = [
      [1092.2, -50],
      [1099.6, -51],
      [1097.2, -67],
      [1090, -66],
    ],
    hall = T.rect(-13.2, -54, -3.4, -14.5);
  const shops = Object.fromEntries([...Array(8).keys(), 28, 29, 30].map((i) => [i, 'er-shops']));
  k.tower(C, 0, 21.1, 'gh-podium', {
    styles: { ...shops, 24: 'er-side', 25: 'er-side', 26: 'er-side' },
    seed: 0.4,
    roof: {
      deck: DECK,
      thick: 0.5,
      program: 'none',
      surface: 'paving',
      holes: [well, side, hall],
      beacons: false,
      tint: [0.68, 0.64, 0.6],
    },
  });
  for (const [q, y] of [
    [well, 2],
    [side, 2],
  ]) {
    k.wall([...q].reverse(), y, DECK, 'er-court', { closed: true, up: true, relief: false });
    k.flat(q, y, 'roof-dark');
  }
  // white attic, four metres broad, over the street sides
  const attic = (P) =>
    k.solid((m) => {
      m.at(0, 0, 0, 0).ink(WHITE, H.clean);
      moulding(m, P, 19.2, [[0.05, 0], [0.75, 0.25], [0.75, 0.9], [0.3, 1], [0.3, 4.2], [0.75, 4.35], [0.75, 4.8], [-3.7, 4.8], [-3.7, 0.8]]); // prettier-ignore
    });
  attic([
    [1106.4, -33.5],
    f[24],
    f[25],
    f[26],
    f[27],
    f[28],
    f[29],
    f[30],
    f[31],
    f[32],
    f[33],
    f[0],
    [1055.3, -41.4],
    [1050.9, -75.1],
  ]);
  attic([f[5], [1052.6, -101]]);
  attic([[1047.2, -142.8], [1042.8, -176.3], f[16], f[17], f[18], f[19]]);
  // giant columns with an open beam roof back to the wall
  const col = k.prop('er-hyatt-column', (m) => column(m, H, 17.2, 1.05, { ink: WHITE, ionic: false, seg: 16 }), { range: 900 });
  const portico = (p, q, n, back) => {
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      F = frame(p[0], p[1], a); // v to the left is towards the building
    for (let i = 0; i < n; i++) {
      const c = F((l * i) / (n - 1), 0);
      col(c[0], c[1], 0, { a });
      if (i % 2) k.glow(c[0], c[1], 5, 0xffd9a0, 1.3);
      k.lamp(...F((l * i) / (n - 1), 1.2), 1, { color: 0xffd9a0, size: 0.22, power: 2 });
      if (i < n - 1 && back < 8) for (let j = 1; j < 5; j++) k.shrub(...F((l * (i + j / 5)) / (n - 1), 0.2), 0.1, 1.15 + (j % 2) * 0.2); // prettier-ignore
    }
    k.solid((m) => {
      m.ink(WHITE, H.clean).at(...F(l / 2, 0), a, 17.2).box(0, 0, 0, l + 3.4, 2, 2.3).box(0, 2, 0, l + 4.2, 0.6, 3.1); // prettier-ignore
      for (let i = 0; i < n; i++) m.at(...F((l * i) / (n - 1), back / 2), a, 17.4).box(0, 0, 0, 1.25, 1.7, back);
    });
  };
  portico([1050.2, -43], [1046.4, -72.6], 5, 5);
  portico([1036.8, -143.6], [1032.9, -173.6], 5, 7.5);
  // planted slopes in the two bays of the front beside the porch: hedges in stone boxes, palms lit from below
  const r = k.U.rnd(4.7);
  for (const G of [
    [
      [1055, -80.2],
      [1047.6, -76.4],
      [1044.4, -99],
      [1052.2, -100.2],
    ],
    [
      [1050.4, -118.4],
      [1042.8, -117.4],
      [1040, -137.6],
      [1047.8, -138.8],
    ],
  ]) {
    // prettier-ignore
    k.flat(G, 0.42, 'er-lawn', { a: T.a });
    k.solid((m) => {
      m.at(0, 0, 0, 0).ink(0xd8cfba, H.stone);
      moulding(m, G, 0.1, [[0.35, 0], [0.35, 0.7], [-0.15, 0.7], [-0.15, 0.2]], { closed: true }); // prettier-ignore
    });
    const at = (u, v) => [mix(mix(G[1][0], G[0][0], u), mix(G[2][0], G[3][0], u), v), mix(mix(G[1][1], G[0][1], u), mix(G[2][1], G[3][1], u), v)]; // prettier-ignore
    for (let i = 0; i < 13; i++) {
      k.shrub(...at(0.09, (i + 0.5) / 13), 0.5, r.in(1.2, 1.7)).shrub(...at(0.86, (i + 0.5) / 13), 0.5, r.in(1.4, 2.2));
      if (i % 3 === 1) {
        const p = at(r.in(0.3, 0.5), (i + 0.5) / 13);
        k.palm(...p, 0.42, r.in(8, 11)).lamp(p[0] - 0.7, p[1], 0.6, { color: 0xffe2b0, size: 0.16, power: 1.6 }).glow(...p, 3.4, 0xe8e0a0, 1.2, 0.5); // prettier-ignore
      } else if (r() < 0.5) k.shrub(...at(r.in(0.25, 0.7), (i + 0.5) / 13), 0.42, r.in(0.8, 1.3), 0x9a3f5c);
    }
  }
  // the carriage porch in the middle has a solid roof with a dark skylight
  portico([1042.6, -101.4], [1040.6, -115.2], 3, 8.8);
  const G = frame(1043.2, -99.6, -7.6 * RAD);
  k.tower(G.rect(-0.6, -17.2, 9.4, 0.2), 16.4, 22.5, 'gh-attic', { up: true, blank: true, roof: { program: 'none', parapet: 1, beacons: false, surface: 'roof-dark' } }); // prettier-ignore
  k.flat(G.rect(-0.6, -17.2, 9.4, 0.2), 16.38, 'coping');
  for (let i = 0; i < 6; i++)
    k.lamp(...G(2 + (i % 2) * 5, -3 - Math.floor(i / 2) * 5.4), 16.1, { color: 0xffe0b0, size: 0.35, power: 2.4 });
  k.glow(...G(3, -8.5), 13, 0xffd9a0, 2.4);
  k.sign({ text: 'GRAND HYATT ERAWAN BANGKOK', wall: [G(-0.6, 0), G(-0.6, -17)], t: 0.5, out: 1.35, h: 17.7, w: 12.5, high: 0.9, style: 'letters', color: 0x8a6428, bright: 2.2 }); // prettier-ignore
  k.sign({
    text: 'ERAWAN BANGKOK',
    wall: [f[26], f[27]],
    t: 0.5,
    out: 0.4,
    h: 20.7,
    w: 14,
    high: 1.7,
    style: 'letters',
    color: 0x8a6428,
    bright: 2.2,
  });
  k.sign({
    text: 'ERAWAN',
    wall: [f[28], f[29]],
    t: 0.5,
    out: 0.4,
    h: 20.7,
    w: 7,
    high: 1.5,
    style: 'letters',
    color: 0x8a6428,
    bright: 2.2,
  });
  // pilasters on the shop front along Phloen Chit Road and round the stepped corner: the same column, smaller
  for (const [i, n] of [
    [26, 5],
    [28, 3],
    [30, 2],
    [32, 2],
  ]) {
    const p = f[i], q = f[(i + 1) % f.length], a = Math.atan2(q[1] - p[1], q[0] - p[0]); // prettier-ignore
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      col(p[0] + (q[0] - p[0]) * t + sin(a) * 0.75, p[1] + (q[1] - p[1]) * t - Math.cos(a) * 0.75, 6.2, {
        a,
        size: [0.68, 0.756, 0.68],
      });
    }
  }
  // glass over the lobby garden, a long ridge west of the tower
  k.skylight(hall, DECK - 0.2, { a: T.a + PI / 2, H: 4.2 });
  k.glow(...T(-8.3, -34), 13, 0xffd39a, 1.6, DECK + 0.4);
  // ballroom: its own pale roof with cut corners
  const hallS = [
    [1046.6, -152.2],
    [1040.6, -174.6],
    [1047.4, -184.6],
    [1079.4, -188.8],
    [1085.4, -183],
    [1089.2, -157.8],
  ];
  k.tower(hallS, DECK, 25, 'gh-attic', { up: true, blank: true, roof: { program: 'none', parapet: 0.5, thick: 0.6, surface: 'roof-sheet', beacons: false, tint: [1.02, 1.03, 1.02] } }); // prettier-ignore
  k.solid((m) => {
    m.at(1065.4, -171, -7.7 * RAD, 24.5)
      .ink(0xb9bab4, H.steel)
      .box(0, 0, 0, 46, 0.35, 0.9);
  });
  for (let i = 0; i < 6; i++) k.part('turbine', 1050 + i * 6.4, -178 - i * 0.9, 24.5, { s: 1.3 });
  // north terrace: lagoon with a sandy edge, loungers, parasols, palms; tables between the two arms of the court
  const lagoon = chaikin([[1057, -51], [1063, -48.6], [1070, -50], [1073.6, -55], [1071, -60], [1074, -66], [1070, -72.4], [1062.4, -71.4], [1056.4, -66], [1059.4, -59.6]].reverse(), 2); // prettier-ignore
  k.flat(k.U.inset(lagoon, -1.1), DECK + 0.05, 'coping', { tint: [1.1, 1, 0.86] }).flat(lagoon, DECK + 0.12, 'er-pool', {
    seed: 0.3,
    tint: [0.62, 0.72, 0.72],
  });
  k.glow(1065.5, -60.5, 11, 0x43cbd8, 0.26, DECK + 0.3);
  for (let i = 0; i < 16; i++) k.part(i % 5 === 2 ? 'parasol' : 'lounger', 1077 + (i % 2) * 4.2, -51 - Math.floor(i / 2) * 2.5, DECK, { a: T.a, color: 0xf0ead9 }); // prettier-ignore
  const R = k.U.rnd(3.1);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283,
      x = 1065.4 + Math.cos(a) * R.in(9.6, 11.6),
      y = -60.4 + sin(a) * R.in(12.4, 14.6);
    if (y < -73 || x < 1055.6 + (y + 42) * 0.13) continue;
    k.shrub(x, y, DECK, R.in(0.9, 1.9));
    if (i % 4 === 0) k.palm(x, y, DECK, R.in(5, 8));
    if (i % 4 === 2) k.tree(x, y, DECK, R.in(3.6, 5.6));
  }
  // beds round the lagoon, two rows of cabanas with tables between them, a planted strip along the attic
  const beds = [
    [[1057, -46], [1069.6, -46.4], [1069, -48.2], [1062.6, -47], [1056.8, -49.4]],
    [[1053.6, -68], [1055.4, -66.6], [1061.8, -73], [1068, -74.2], [1067, -75.6], [1053.4, -74.6]],
    [[1074.6, -56.4], [1076.2, -56.2], [1075.4, -73.6], [1072, -73.8], [1075.4, -66]],
  ]; // prettier-ignore
  for (const B of beds) k.garden(k.U.ccw(B), DECK + 0.08, { trees: 0.09, shrubs: 0.5, grass: 'er-lawn', tall: [3, 5.6] });
  for (let i = 0; i < 6; i++) {
    const [x, y] = [1086.4 - i * 0.45, -52.4 - i * 3.6];
    k.part('parasol', x, y, DECK, { color: 0xf4efe2, s: 1.15 }).shrub(x + 2.1, y + 1.6, DECK, 1.3).lamp(x, y, DECK + 2.1, { color: 0xffc27a, size: 0.16, power: 1.6 }); // prettier-ignore
  }
  for (const [x, y] of [[1080.4, -34.4], [1084.6, -34.8], [1088.2, -35.4], [1080, -38.4], [1084, -39], [1087.8, -39.6], [1083.6, -43]]) k.part('parasol', x, y, DECK, { color: 0xffffff, s: 1.1 }).lamp(x, y, DECK + 2, { color: 0xffc27a, size: 0.16, power: 1.6 }); // prettier-ignore
  for (let i = 0; i < 14; i++) k.shrub(1100.6 - i * 0.06, -30 - i * 1.5, DECK, 1.2);
  k.fence(
    [
      [1077.4, -43],
      [1078.2, -29.8],
      [1090.8, -31.6],
      [1089.4, -44.8],
    ],
    DECK,
    { glass: true },
  );
  k.fence(
    [
      [1071.4, -42.2],
      [1071.8, -24.4],
      [1098.7, -28],
      [1096.7, -46],
    ],
    DECK,
    { glass: true },
  );
  // service yard of the podium: plant between the porch and the ballroom, east side
  for (let i = 0; i < 6; i++) k.coolingCell(1099.2 - i * 0.5, -92 - i * 3.4, DECK, 3, { a: T.a });
  k.plantRoom(1096.6, -118, DECK, { L: 12, W: 4.6, H: 3.8, a: T.a + PI / 2 }).plantRoom(1093.8, -138, DECK, {
    L: 14,
    W: 4.4,
    H: 3.2,
    a: T.a + PI / 2,
  });
  k.duct(
    [
      [1098.6, -112],
      [1099.6, -104],
    ],
    DECK,
    { w: 1.4 },
  ).pipes(
    [
      [1095.4, -126],
      [1096.4, -132],
    ],
    DECK,
    { w: 1.2 },
  );
  k.plantRoom(1052.4, -127, DECK, { L: 8, W: 4, H: 3, a: T.a + PI / 2, style: 'plant-concrete' });
  for (let i = 0; i < 9; i++) k.shrub(1047.4 - i * 0.55, -147 - i * 3.2, DECK, 1.1);
}
// distance of v from the nearer end of the slab
const abs1 = (v, L) => Math.min(-v, L + v);
function styles(k) {
  k.style({
    name: 'gh-bow',
    from: 'hotel-grid',
    bay: 1.5,
    floor: 3.2,
    corner: 0.12,
    crown: 0,
    side: 0.07,
    sill: 0.86,
    head: 0.16,
    recess: 0.2,
    panes: [1, 1],
    mat: 'plaster',
    joint: [0, 0],
    wall: 0xe9e4d8,
    trim: 0x5c5148,
    glass: 0x232b2e,
    shine: 0.18,
    slab: [0.3, 0.32],
    roomBays: 3,
    lit: 0.72,
    warm: 0.95,
    curtain: 0.6,
    dirt: 0.32,
    relief: { canopy: 0 },
  });
  k.style({
    name: 'gh-tall',
    from: 'gh-bow',
    bay: 2.9,
    floor: 7.4,
    side: 0.35,
    sill: 0.5,
    head: 1.1,
    round: 1,
    recess: 0.6,
    panes: [2, 3],
    room: 'lobby',
    depth: 8,
    roomBays: 1,
    slab: [0, 0],
    lit: 1.2,
  });
  k.style({
    name: 'gh-podium',
    from: 'hotel-grid',
    bay: 4.2,
    floor: 5,
    corner: 0.6,
    crown: 1.2,
    side: 0.85,
    sill: 0.8,
    head: 0.9,
    recess: 0.5,
    panes: [2, 3],
    mat: 'stone',
    wall: 0xe4dac4,
    trim: 0x6a5846,
    glass: 0x2b3436,
    joint: [1.4, 0.7],
    ground: 6,
    street: 'lobby',
    streetBay: 5.4,
    room: 'lobby',
    lit: 1,
    warm: 0.95,
    slab: [0.3, 0.12],
    dirt: 0.4,
    relief: { canopy: 0 },
  });
  k.style({ name: 'er-shops', from: 'gh-podium', bay: 3.6, side: 0.4, sill: 0.35, head: 0.6, room: 'shop', night: 'shop', street: 'shop', streetBay: 5, lit: 1.1, warm: 0.85 }); // prettier-ignore
  k.style({ name: 'er-side', from: 'gh-podium', bay: 6, side: 1.9, sill: 1.6, head: 1.4, recess: 0.2, night: 'office', room: 'office', street: 'shutter', dirt: 0.8, lit: 0.6 }); // prettier-ignore
  k.style({
    name: 'er-court',
    from: 'gh-podium',
    bay: 3,
    side: 0.2,
    sill: 0.4,
    head: 0.5,
    room: 'shop',
    night: 'shop',
    street: 'none',
    lit: 0.9,
    warm: 0.85,
  });
  k.style({ name: 'gh-attic', from: 'blank-plaster', wall: 0xeae4d6, dirt: 0.5 });
}
