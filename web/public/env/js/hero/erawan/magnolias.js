// Magnolias Ratchadamri Boulevard with the Waldorf Astoria in its lower floors: 242 m. A long low wing towards the road grows into a round
// tower; a white ribbon runs round every floor, swells into solid petals on two sides that climb and lean towards each other,
// and at the top the petals peel back from the west in nine plates under a ring cut at a slant.
import { cos, sin, PI, RAD, mix, smooth, clamp, min, max, chaikin, resample, normals, sweep, frame } from './tools.js';
const X = 1100.2,
  Y = -229,
  TURN = -10 * RAD, // the long axis of the plan
  WING = 66, // roof of the wing
  FLOOR = 3.8,
  TOP = 242,
  CROWN = 198,
  WHITE = 0xe9e8e4;
export default function (k) {
  const b = k.take(94),
    H = k.H;
  styles(k);
  // ---- plans ----
  const low = resample(chaikin(b.foot, 2), 96),
    axis = frame(X, Y, TURN);
  // the tower: slimmer to the south-west low down, full and round from the thirtieth floor. d: distance out from the ribbon line
  const oval = (h, d = 0, n = 64) => {
    const w = smooth(60, 118, h),
      A = 20.2,
      B = mix(16.6, 19.4, w);
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * PI;
      return axis((A + d) * cos(t), (B + d) * sin(t) + mix(-0.6, 0.6, w));
    });
  };
  // the crown (measured from both slanted photos): the tower goes on to an oval ring that is cut at a slant, low in the north-west and
  // 17 m higher in the south-east. body(t, r): point of the skin at bearing t (radians from east), r from the last full floor to the ring
  const LOW = 233.4, // middle of the ring
    SLOPE = 0.565, // metres up per metre towards the high end
    HIGH = -66 * RAD;
  const body = (t, r, d = 0) => {
    const a = mix(20.2, 15.2, r),
      b = mix(19.4, 11.6, r),
      th = mix(TURN, -35.6 * RAD, r),
      cx = mix(X, 1107.6, r),
      cy = mix(Y + 0.6, -228.7, r),
      c = cos(t - th) * b,
      q = sin(t - th) * a,
      R = (a * b) / Math.sqrt(c * c + q * q) + d,
      x = R * cos(t),
      y = R * sin(t);
    return [cx + x, cy + y, mix(CROWN, LOW, r) + SLOPE * r * (R - d) * cos(t - HIGH)];
  };
  // the petal of the crown opens from the west: plates lie between bearings NORTH(r) and SOUTH(r), floors with ribbons run on beside them
  const NORTH = (r) => mix(126, 84, r) * RAD,
    SOUTH = (r) => mix(186, 240, r) * RAD;
  // how solid the ribbon is at bearing t (radians from the long axis) and height h: two petals, 1 on their spines
  const bump = (t, c, w) => {
    const d = Math.atan2(sin(t - c), cos(t - c)) / w;
    return Math.exp(-d * d);
  };
  const petal = (t, h) => {
    const u = clamp((h - 20) / (CROWN - 20));
    return clamp(
      bump(t, mix(252, 212, u ** 1.4) * RAD, mix(33, 42, u) * RAD) + bump(t, mix(98, 156, u ** 1.6) * RAD, mix(20, 38, u) * RAD),
    );
  };
  const bearing = (p) => Math.atan2(p[1] - Y, p[0] - X) - TURN;
  // ---- glass behind the ribbons ----
  const out = (P, d) => {
    const N = normals(P);
    return P.map((p, i) => {
      const q = typeof d === 'number' ? d : d(p);
      return [p[0] + N[i][0] * q, p[1] + N[i][1] * q];
    });
  };
  const GLASS = 0.62, // the ribbon line stands this far in front of the glass, at the road end only half as far
    nose = (p) => 1 - smooth(1036, 1050, p[0]);
  k.tower(
    out(low, (p) => -mix(GLASS, 0.3, nose(p))),
    0,
    WING,
    'mag-hotel',
    { roof: false, seed: 0.13, up: false },
  );
  for (const [a, z] of [[WING, 92], [92, 118]]) k.tower(oval((a + z) / 2, -GLASS, 56), a, z, 'mag-flat', { roof: false, seed: 0.37 + a * 0.001 }); // prettier-ignore
  k.tower(oval(150, -GLASS, 56), 118, CROWN, 'mag-flat', { roof: false, seed: 0.61 });
  k.surface((t, r) => body(t * 2 * PI, r, -GLASS), 56, 9, 'mag-crown', { y0: CROWN, H: TOP - CROWN, seed: 0.61, up: true });
  // ---- ribbons ----
  // inner foot, outer foot, outer top, inner top: d metres out, tall metres high, leaning back a little
  const ribbon = (m, P, y, d, tall, lean = 0.22, inner = -0.8) => {
    const N = normals(P),
      row = (f, z) => P.map((p, i) => [p[0] + N[i][0] * f(i), p[1] + N[i][1] * f(i), y + z(i)]);
    sweep(m, [row(() => inner, () => 0), row((i) => d[i], () => 0), row((i) => d[i] - lean * min(1.6, tall[i]), (i) => tall[i]), row((i) => max(inner, d[i] - lean * tall[i] - 0.5), (i) => tall[i]), row((i) => max(inner, d[i] - lean * tall[i] - 0.5), (i) => min(tall[i], 0.4))], { closed: true }); // prettier-ignore
  };
  // a thread of light along the lower lip of a ribbon, strongest on the petals
  const line = (m, P, y, d, fade) => {
    const N = normals(P),
      row = (z) => P.map((p, i) => [p[0] + N[i][0] * (d[i] + 0.03), p[1] + N[i][1] * (d[i] + 0.03), y + z]);
    m.ink(0xd9b98c, H.lamp); // cream by day, so that the strip does not draw a dark line round every floor
    sweep(m, [row(0.02), row(0.18)], { closed: true, fade });
    m.ink(WHITE, H.clean);
  };
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.clean);
    // the wing: thin blades that stand well out at the road end, ribbons along the sides
    for (let i = 0; i < 15; i++) {
      const y = 9 + i * FLOOR,
        d = [],
        t = [];
      for (const p of low) {
        const e = nose(p),
          f = petal(bearing(p), y) * smooth(1080, 1096, p[0]),
          wave = 0.5 + 0.5 * sin(p[0] * 0.16 - i * 0.22);
        d.push(mix(mix(0.3 + 0.5 * wave, 1.1, f), 0.15, e));
        t.push(mix(mix(0.42 + 0.3 * wave, 2.7, f ** 1.6), 0.32, e));
      }
      ribbon(m, low, y, d, t);
      line(m, low, y, d, (j) => 0.4 + 0.6 * (1 - smooth(1034, 1060, low[j][0])));
    }
    // the tower
    const fl = Math.round((CROWN - WING) / 3.52),
      fh = (CROWN - WING) / fl;
    for (let i = 0; i < fl; i++) {
      const y = WING + i * fh,
        P = oval(y),
        f = P.map((p) => petal(bearing(p), y)),
        d = f.map((q) => mix(0.3, 1.3, q)),
        t = f.map((q) => mix(0.5, 2.75, q ** 1.4));
      ribbon(m, P, y, d, t);
      line(m, P, y, d, (j) => 0.3 + 0.6 * f[j] ** 2);
    }
    // the crown. Ribbons at floor height on the east and south, as far up as the slant allows
    for (let i = 0; i < 13; i++) {
      const y = CROWN + i * 3.52,
        n = 80,
        run = [];
      for (let j = 0; j <= n; j++) {
        const t = -200 * RAD + (j / n) * 352 * RAD; // from the west round the south and east to the north-west
        let lo = 0,
          hi = 1;
        if (body(t, 1)[2] < y + 0.9) continue; // cut off by the ring
        for (let s = 0; s < 12; s++) body(t, (lo + hi) / 2)[2] < y ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
        const edge = min(t - (SOUTH(lo) - 2 * PI), NORTH(lo) - t); // radians to the nearer seam
        if (edge > -0.3) run.push([t, lo, smooth(-0.12, 0.06, edge)]);
      }
      if (run.length < 3) continue;
      const row = (d, z) => run.map((q) => {
        const p = body(q[0], q[1], d(q));
        return [p[0], p[1], y + z(q)];
      }); // prettier-ignore
      const f = (q) => petal(q[0] - TURN, y) * q[2],
        d = (q) => mix(0.3, 1.2, f(q)),
        tall = (q) => mix(0.5, 2.5, f(q) ** 1.4);
      sweep(m, [row(() => -0.8, () => 0), row(d, () => 0), row((q) => d(q) - 0.22 * tall(q), tall), row((q) => max(-0.8, d(q) - 0.22 * tall(q) - 0.45), tall)]); // prettier-ignore
    }
    // nine plates that overlap like petals, wider and further back the higher they stand
    const PL = 9;
    for (let j = 0; j < PL; j++) {
      const r0 = j / PL,
        r1 = (j + 1) / PL,
        n = 34,
        P = Array.from({ length: n + 1 }, (_, i) => {
          const s = i / n;
          return { t: mix(NORTH(r0), SOUTH(r0), s), w: smooth(0, 0.42, s) * (0.12 + 0.88 * smooth(1, 0.9, s)) };
        }),
        row = (d, r, z = 0) => P.map((q) => {
          const p = body(q.t, r0 + (r1 - r0) * r(q.w), d(q.w));
          return [p[0], p[1], p[2] + z];
        }); // prettier-ignore
      const zero = () => 0;
      sweep(m, [row(() => -0.9, zero), row((w) => mix(0.3, 1.75, w), zero)]);
      const skin = [
        row((w) => mix(0.3, 1.75, w), zero),
        row((w) => mix(0.28, 1.85, w), (w) => mix(0.05, 0.16, w)),
        row((w) => mix(0.24, 1.6, w), (w) => mix(0.1, 0.4, w)),
        row((w) => mix(0.2, 1.1, w), (w) => mix(0.14, 0.64, w)),
        row((w) => mix(0.1, 0.3, w), (w) => mix(0.17, 0.84, w)),
      ]; // prettier-ignore
      m.ink(WHITE, H.washed); // washed with light from the ledge below
      sweep(m, skin);
      m.ink(WHITE, H.clean);
      sweep(m, [
        skin[4],
        row(
          () => -0.9,
          (w) => mix(0.18, 0.88, w),
        ),
      ]);
    }
  });
  // ---- the ring: a sloping oval of close-set posts between two rails, solid where the last petal stands ----
  const at = (t, d, z) => {
      const p = body(t, 1, d);
      return [p[0], p[1], p[2] + z];
    },
    ringRow = (d, z, n = 72) => Array.from({ length: n }, (_, i) => at((i / n) * 2 * PI, d, z)),
    deck = LOW - SLOPE * 13.2 - 0.6; // the roof floor lies level, at the low lip
  const floorAt = (t) => body(t, 1, -1.5).slice(0, 2);
  k.flat(
    Array.from({ length: 48 }, (_, i) => floorAt((i / 48) * 2 * PI)),
    deck,
    'roof-membrane',
    { tint: [0.9, 0.9, 0.9] },
  );
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.clean);
    const loop = (...rows) => sweep(m, rows, { closed: true });
    // the wall behind the posts seen from inside the bowl
    const inner = ringRow(-1.5, 0.1),
      foot = inner.map((p) => [p[0], p[1], min(p[2], deck)]);
    sweep(m, [inner, foot], { closed: true });
    loop(ringRow(-1.5, -0.55), ringRow(0.45, -0.55), ringRow(0.45, 0.15), ringRow(-1.5, 0.15), ringRow(-1.5, -0.55));
    loop(ringRow(-0.35, 2.5), ringRow(0.35, 2.5), ringRow(0.15, 3.5), ringRow(-0.35, 3.5), ringRow(-0.35, 2.5));
    loop(ringRow(-2.3, 2.7), ringRow(-1.6, 2.7), ringRow(-1.6, 3.4), ringRow(-2.3, 3.4), ringRow(-2.3, 2.7));
    for (let i = 0; i < 84; i++) {
      const t = ((i + 0.5) / 84) * 2 * PI,
        west = Math.abs(Math.atan2(sin(t - 165 * RAD), cos(t - 165 * RAD))) < 66 * RAD;
      if (west) continue;
      const p = at(t, -0.6, 0);
      m.at(p[0], p[1], t, p[2]).box(0.4, 0, 0, 0.6, 2.6, 0.45).box(-0.4, 2.75, 0, 1.6, 0.6, 0.5);
    }
    const W = Array.from({ length: 27 }, (_, i) => (99 + i * 5.08) * RAD),
      R2 = (d, z) => W.map((t) => at(t, d, z));
    m.at(0, 0, 0, 0);
    sweep(m, [R2(0.35, 0.1), R2(0.2, 2.6)]);
    sweep(m, [R2(-1.45, 2.6), R2(-1.45, 0.1)]);
    m.ink(0x5b4426, H.neon); // a warm line of light under the rail
    loop(ringRow(0.3, 2.44), ringRow(-0.3, 2.46));
  });
  // inside the bowl: a round roof under the high side, the plant on the lower deck behind a long white screen
  const T = frame(1107.6, -228.7, -32 * RAD), // u towards the high side
    UP = LOW + 0.4,
    high = Array.from({ length: 27 }, (_, i) => floorAt((-122 + i * 6.92) * RAD));
  k.tower(high, deck, UP, 'mag-lid', { up: true, blank: true, relief: false, roof: false });
  k.flat(high, UP, 'roof-dark', { tint: [0.8, 0.82, 0.86] });
  k.plantRoom(...T(-2.2, 0.4), deck, { L: 15, W: 3, H: 7.4, a: T.a + PI / 2, style: 'mag-lid' });
  for (const v of [-6.4, -2.6, 1.2, 5]) k.coolingCell(...T(-6.4, v), deck, 3, { a: T.a + PI / 2, h: 3.6 });
  for (const v of [-3.6, 0, 3.6]) k.part('vrf', ...T(-9.8, v), deck, { a: T.a + PI / 2, s: 1.3 });
  k.gondola(...T(5.4, 0.4), UP, { a: T.a + 0.8, color: 0xc4c8c8 }).pipes([T(-4.2, -6.4), T(-4.2, 6.4)], deck, { w: 1.1 });
  k.mast(...T(-2.2, -4), deck + 7.4, 8, { color: 0xd8dadc });
  for (const [t, ph] of [[-66, 0], [20, 0.5], [114, 0], [205, 0.5]]) { const p = at(t * RAD, -0.6, 3.6); k.beacon(...p, { size: 0.9, period: 1.9, phase: ph }); } // prettier-ignore
  k.glow(...T(4, 0), 9, 0xffd9a8, 1.1, UP + 0.2).glow(...T(-6, 0), 8, 0xffd9a8, 0.9, deck + 0.2);
  // ---- roof of the wing: a white lid with a sunk court for the plant, a terrace at the road end ----
  const lid = out(low, -1.4).filter((p) => p[0] < 1084),
    hole = [axis(-38, -2.6), axis(-24, -2.4), axis(-24, 5), axis(-38, 5)],
    front = lid.filter((p) => p[0] > 1041.5);
  k.flat(out(low, -1.2), WING, 'er-deck', { tint: [0.85, 0.85, 0.85] });
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.clean);
    const N2 = normals(low),
      row = (d, z) => low.map((p, i) => [p[0] + N2[i][0] * d, p[1] + N2[i][1] * d, WING + z]);
    sweep(m, [row(-1.4, -0.6), row(0.9, -0.6), row(0.8, 0.5), row(0.2, 0.5), row(0.2, -0.1)], { closed: true });
  });
  k.wall([...front, front[0]], WING, WING + 3.6, 'mag-lid', { up: true, relief: false });
  k.flat(front, WING + 3.6, 'roof-white', { holes: [hole], tint: [1.22, 1.22, 1.2] });
  k.wall([...hole].reverse(), WING + 0.4, WING + 3.6, 'blank-metal', { closed: true, up: true, blank: true, relief: false });
  k.flat(hole, WING + 0.4, 'roof-white', { tint: [0.95, 0.95, 0.94] });
  for (let i = 0; i < 2; i++) k.coolingCell(...axis(-36 + i * 3.2, 3), WING + 0.4, 2.7, { a: TURN });
  k.chiller(...axis(-34, -0.8), WING + 0.4, { a: TURN, L: 6.2 }).chiller(...axis(-27.5, -0.8), WING + 0.4, { a: TURN, L: 5 });
  k.duct([axis(-31, 1), axis(-31, 4)], WING + 0.5, { w: 1.1 });
  for (let i = 0; i < 7; i++)
    k.part(i % 3 ? 'lounger' : 'parasol', ...axis(-61.5, -5.5 + i * 1.7), WING, { a: TURN, color: 0xe9e2d2 });
  for (let i = 0; i < 9; i++) k.shrub(...axis(-65.6 + (i % 2) * 0.5, -6 + i * 1.6), WING, 1.1);
  // ---- foot: a glass hall under a disc-edged canopy, drive with a round pool and planting towards the road ----
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(0xe9e6df, H.clean);
    const P = low.filter((p) => p[0] < 1066 && p[1] > -222).sort((p, q) => q[0] - p[0]),
      n = normals(P, false),
      row = (d, z) => P.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d, z]);
    sweep(m, [row(-1, 6.6), row(5.2, 6.8), row(5.4, 7.2), row(-1, 7.4)]);
    m.ink(0x4a3520, H.neon);
    sweep(m, [row(4.9, 6.72), row(5.1, 6.72)]);
  });
  const pool = [1027.8, -216.4];
  k.tower(k.U.circle(...pool, 2.9, 28), 0, 0.7, 'coping', { roof: false, blank: true, up: true, relief: false });
  k.flat(k.U.circle(...pool, 2.6, 28), 0.62, 'er-pool').glow(...pool, 6, 0x9fd8e8, 0.26, 0.7);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.5236;
    k.shrub(pool[0] + cos(a) * 3.6, pool[1] + sin(a) * 3.6, 0.1, 0.8);
    k.lamp(pool[0] + cos(a) * 2.2, pool[1] + sin(a) * 2.2, 0.8, { color: 0xbfe8ff, size: 0.14, power: 1.6 });
  }
  k.sign({ text: 'WALDORF ASTORIA BANGKOK', wall: [[1032, -213.5], [1032, -226.2]], t: 0.5, out: 1.7, h: 9.6, w: 10, high: 0.8, style: 'letters', color: 0xfff0d2 }); // prettier-ignore
  k.sign({
    text: 'MAGNOLIAS',
    wall: [
      [1112, -218.6],
      [1096, -215.8],
    ],
    t: 0.5,
    out: 0.5,
    h: 5.2,
    w: 8,
    high: 0.9,
    style: 'letters',
    color: 0xfff0d2,
  });
  for (const [x, y] of [[1049, -206], [1057, -207], [1064, -208.4], [1121, -243.8], [1027.6, -224.6], [1027, -229.4]]) k.tree(x, y, 0.1, 7.5); // prettier-ignore
}
function styles(k) {
  k.style({
    name: 'mag-hotel',
    from: 'hotel-glass',
    bay: 3.6,
    floor: FLOOR,
    corner: 0,
    crown: 0,
    side: 0.07,
    sill: 0.1,
    head: 0.5,
    recess: 0.12,
    panes: [2, 1],
    wall: 0x2a3338,
    glass: 0x1c282e,
    trim: 0x6a6f70,
    spandrel: 'trim',
    shine: 0.24,
    slab: [0, 0],
    fins: [0, 0, 0],
    street: 'lobby',
    ground: 9,
    streetBay: 5.4,
    lit: 0.8,
    warm: 0.95,
    curtain: 0.3,
    dirt: 0.1,
    relief: { canopy: 0 },
  });
  k.style({
    name: 'mag-flat',
    from: 'mag-hotel',
    bay: 4.2,
    floor: 3.52,
    night: 'flat',
    room: 'flat',
    lit: 0.68,
    warm: 0.8,
    curtain: 0.35,
    street: 'none',
    ground: 0,
  });
  k.style({ name: 'mag-crown', from: 'mag-flat', floor: 4.75, bay: 3.4, lit: 0.7, warm: 0.9, head: 0.8, room: 'hotel' });
  k.style({ name: 'mag-lid', from: 'blank-metal', wall: 0xeceae4, joint: [3, 0], dirt: 0.3, rough: 0.6 });
}
