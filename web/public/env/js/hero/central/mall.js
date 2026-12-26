// The shopping centre: the glass front that ripples along Ratchadamri Road, the pointed glass prow over the main door, the drum, the
// white hall in the south, the closed store in the north-east corner, and nearly four hectares of roof plant.
import { line, run, band, slab, sheet, scatter, TILT, cos, sin, PI, lerp, min, max } from './lib.js';
import { roofs } from './roofs.js';
import { SHOPS } from '../sign.js';
const ROOF = 34,
  DECK = 33,
  YARD = 28, // sunken yard of the cooling towers
  HALL = 48,
  STORE = 45,
  LENS = 41;
// the property line along Ratchadamri Road: east coordinate at a given north
const EDGE = [[974.27, 46.06], [992.55, 168.68], [1002.06, 242.94], [1002.68, 247.76], [1012.65, 325.6], [1015.23, 377.26]]; // prettier-ignore
export function edge(y) {
  let i = 0;
  while (i < EDGE.length - 2 && EDGE[i + 1][1] < y) i++;
  const [a, b] = [EDGE[i], EDGE[i + 1]];
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
}
const LENS_P = [[912.69, 263.74], [911.16, 253.93], [921.05, 249.38], [930.05, 246.26], [938.19, 243.61], [947.2, 242.2], [956.2, 240.38], [964.91, 239.86], [974.48, 239.92], [982.3, 240.4], [991.3, 241.18], [1008.24, 244.61], [994.71, 252.01], [986.13, 255.56], [977.26, 258.82], [968.39, 261.5], [959.39, 263.61], [950.39, 264.7], [942.84, 265.52], [931.97, 265.16], [922.55, 264.81]]; // prettier-ignore
const YARD_P = [[933, 285.4], [996.3, 276.8], [1003.8, 334.4], [936, 343.4], [930.7, 295]]; // prettier-ignore
export function mallStyles(k) {
  k.style({
    name: 'cw-wave',
    from: 'mall-glass',
    bay: 1.55,
    floor: 5.52,
    corner: 0,
    crown: 0,
    sill: 0.35,
    head: 0.12,
    frame: 0.05,
    glass: 0x29505f,
    wall: 0x1c3038,
    trim: 0xe4e8e8,
    shine: 0.24,
    slab: [0, 0],
    fins: [0, 0, 0],
    street: 'none',
    ground: 0,
    night: 'all',
    lit: 1.5,
    warm: 0.62,
    depth: 9,
    roomBays: 5,
    dirt: 0.12,
  });
  k.style({ name: 'cw-wave-warm', from: 'cw-wave', room: 'lobby', warm: 0.92, lit: 1.7, roomBays: 9, depth: 12 });
  k.style({
    name: 'cw-wave-top',
    from: 'cw-wave',
    room: 'lobby',
    warm: 1,
    lit: 1.35,
    roomBays: 4,
    depth: 7,
    led: [0xffd9b0, 'pixels', 1, 0.5],
  });
  k.style({ name: 'cw-shops', from: 'mall-glass', bay: 3.2, floor: 2.2, ground: 5, streetBay: 6.4, street: 'shop', corner: 0.3, crown: 0, wall: 0xb9bcba, trim: 0x3a3f42, sill: 0.2, head: 0.1, fins: [0, 0, 0], lit: 1.5 }); // prettier-ignore
  k.style({ name: 'cw-lobby', from: 'mall-glass', bay: 4, floor: 2.8, ground: 5.6, streetBay: 4, street: 'lobby', corner: 0.2, crown: 0, wall: 0xb7bcbc }); // prettier-ignore
  k.style({
    name: 'cw-prow',
    from: 'cw-wave',
    bay: 1.8,
    floor: 4.1,
    glass: 0x3a5a62,
    shine: 0.22,
    slab: [0.16, 0.12],
    fins: [2, 0.08, 0.14],
    lit: 1.45,
    warm: 0.86,
    room: 'lobby',
    night: 'all',
  });
  k.style({ name: 'cw-panel', from: 'blank-metal', wall: 0xd3d1c8, joint: [2.4, 1.2], gap: 0.025, dirt: 0.5 });
  k.style({
    name: 'cw-panel2',
    from: 'mall-panels',
    wall: 0xcbc9c0,
    bay: 7.2,
    floor: 5.8,
    p: 0.74,
    ground: 7,
    joint: [2.4, 1.2],
    dirt: 0.5,
  });
  k.style({ name: 'cw-store', from: 'blank-metal', wall: 0xd9d2c2, joint: [4.2, 2.1], gap: 0.04, dirt: 0.5 });
  k.style({ name: 'cw-ribs', from: 'plant-louvre', wall: 0xb9bab5, trim: 0x9a9f9f, bay: 3.2, floor: 6.4, louvres: [16, 0.08, 0.16], glass: 0x1f2426, dirt: 0.6 }); // prettier-ignore
  k.style({ name: 'cw-metalroof', mat: 'sheet', wall: 0x82888a, dirt: 0.2 });
  k.style({ name: 'cw-paleroof', mat: 'membrane', wall: 0xc9c7be, dirt: 0.5 });
  k.style({ name: 'cw-greyroof', mat: 'membrane', wall: 0x84898a, dirt: 0.35 });
}
export function mall(k) {
  k.take(0);
  k.step(() => shell(k));
  k.step(() => front(k));
  k.step(() => lens(k));
  k.step(() => drum(k));
  k.step(() => southHall(k));
  k.step(() => store(k));
  k.step(() => yard(k));
  roofs(k, { BODY, LENS_P, deck: DECK });
  k.step(() => lane(k));
}
// ---- the body: walls that show, and the main roof ----
const BODY = [[911.5, 151.8], [974.5, 143.4], [973, 132.3], [982.8, 131], [988.4, 168.7], [997.9, 242.9], [998.6, 247.8], [1008.6, 325.6], [1009.5, 334.5], [935.3, 344.5], [929, 294.4], [861.8, 303.2], [861.4, 300], [850, 212.8], [918.3, 203.8]]; // prettier-ignore
function shell(k) {
  k.wall([BODY[13], BODY[14], BODY[0]], 0, ROOF, 'cw-panel2', { seed: 0.4 });
  k.wall([BODY[3], BODY[4], BODY[5]], 7, ROOF, 'cw-panel', { blank: true });
  k.wall([BODY[6], BODY[7], BODY[8]], 7, ROOF, 'cw-panel', { blank: true });
  k.roof(BODY, ROOF, { program: 'none', parapet: 1, surface: 'cw-paleroof', holes: [YARD_P], beacons: false, seed: 0.52 });
}
// ---- the front on Ratchadamri Road ----
// it lies calm behind the great screens and the name, and runs out towards the roof, whose edge is straight
const SCREENS = [[150, 202], [262, 282]], // prettier-ignore
  ease = (t) => t * t * (3 - 2 * t),
  still = (y) =>
    ease(SCREENS.reduce((m, [a, b]) => min(m, max(0, min(1, (Math.abs(y - (a + b) / 2) - (b - a) / 2 + 1) / 11))), 1)),
  swell = (y, r) => (1.25 - 2 * (r - 0.45) ** 2) * (0.12 + 0.88 * still(y));
const STOREY = 5.52,
  LEAN = 0.7, // how far each storey of glass leans out between its foot and its head
  wave = (y, r) => 2.7 + (1.75 * sin(y * 0.176 + r * 1.7) + 0.8 * sin(y * 0.41 - r * 2.6 + 1)) * swell(y, r),
  // how far the white ledge at floor i stands out of the glass: it swells and thins along the street, every floor out of step with the next
  ledge = (y, i) => 0.22 + (0.5 + 1.7 * (0.5 + 0.5 * sin(y * 0.103 + i * 2.1)) ** 1.6) * still(y);
const out = (y, d) => [edge(y) - 3.6 + d, y - 0.13 * d];
function front(k) {
  const runs = [[132, 240.4, 0.17], [251.5, 334, 0.58]]; // prettier-ignore
  for (const [y0, y1, seed] of runs) {
    const L = (y1 - y0) * 1.009;
    // five storeys, each a sheet of glass of its own that leans out over the one below, shops and restaurants in turn behind them
    for (let i = 0; i < 5; i++)
      k.surface(
        (t, r) => {
          const y = lerp(y0, y1, t);
          return [...out(y, wave(y, (i + r) / 5) + (r - 0.5) * LEAN), 7.6 + (i + r) * STOREY];
        },
        Math.round(L / 1.6),
        2,
        ['cw-wave', 'cw-wave-warm', 'cw-wave', 'cw-wave-warm', 'cw-wave-top'][i],
        { L, y0: 7.6 + i * STOREY, H: STOREY, up: true, seed: seed + i * 0.13 },
      );
    // the ends turn back to the wall behind
    for (const [y, s] of [
      [y0, 1],
      [y1, -1],
    ]) {
      // prettier-ignore
      const p = out(y, -1.2),
        q = out(y, wave(y, 0.5) + 0.2);
      k.wall(s > 0 ? [p, q] : [q, p], 7.6, 35.2, 'cw-panel', { blank: true, up: true });
    }
    k.wall([out(y0, -0.4), out((y0 + y1) / 2, -0.4), out(y1, -0.4)], 0, 7.2, 'cw-shops', { seed: seed + 0.2 });
    const n = Math.round(L / 2.2),
      top = run(n, (t) => out(lerp(y0, y1, t), wave(lerp(y0, y1, t), 1) - 0.2)),
      foot = run(n, (t) => out(lerp(y0, y1, t), wave(lerp(y0, y1, t), 0) - 0.3)),
      cano = run(Math.round(L / 5), (t) => out(lerp(y0, y1, t), 4.9));
    k.solid((b) => {
      b.at(0, 0, 0, 0).ink(0xf0efea, k.H.white);
      band(b, top, 34.9, 1.5, 1.1);
      band(b, foot, 6.9, 2.2, 0.9);
      // the ledges
      for (let i = 1; i < 5; i++) {
        const h = 7.6 + STOREY * i,
          m = Math.round(L / 1.9),
          at = (t, e) => {
            const y = lerp(y0, y1, t);
            return out(y, wave(y, i / 5) + (e ? LEAN / 2 + ledge(y, i) : -LEAN / 2 - 0.1));
          };
        for (let j = 0; j < m; j++) {
          const [p, q, P, Q] = [at(j / m, 1), at((j + 1) / m, 1), at(j / m, 0), at((j + 1) / m, 0)],
            v = (w, z) => b.P(w[0], z, -w[1]),
            U = [[j * 1.9, 0], [j * 1.9 + 1.9, 0], [j * 1.9 + 1.9, 0.5], [j * 1.9, 0.5]]; // prettier-ignore
          // rounded nose with a line of light let into it
          const n = (w, W) => [lerp(w[0], W[0], 0.16), lerp(w[1], W[1], 0.16)];
          b.ink(0xf4f3ee, k.H.white).quad(v(n(p, P), h), v(n(q, Q), h), v(q, h + 0.2), v(p, h + 0.2), null, U);
          b.quad(v(p, h + 0.34), v(q, h + 0.34), v(q, h + 0.55), v(p, h + 0.55), null, U);
          b.quad(v(p, h + 0.55), v(q, h + 0.55), v(n(q, Q), h + 0.74), v(n(p, P), h + 0.74), null, U);
          b.quad(v(n(p, P), h + 0.74), v(n(q, Q), h + 0.74), v(Q, h + 0.8), v(P, h + 0.8), null, U);
          b.quad(v(P, h - 0.06), v(Q, h - 0.06), v(n(q, Q), h), v(n(p, P), h), null, U);
          if (!j || j === m - 1) {
            // closed ends
            const [e, E] = j ? [q, Q] : [p, P],
              r = [v(E, h - 0.06), v(n(e, E), h), v(e, h + 0.2), v(e, h + 0.55), v(n(e, E), h + 0.74), v(E, h + 0.8)];
            for (let z = 1; z < 5; z++) j ? b.tri(r[0], r[z + 1], r[z]) : b.tri(r[0], r[z], r[z + 1]);
          }
          b.ink(i % 2 ? 0xffe0b0 : 0xa9d6ff, k.H.neon).quad(
            v(p, h + 0.2),
            v(q, h + 0.2),
            v(q, h + 0.34),
            v(p, h + 0.34),
            null,
            U,
          );
        }
      }
      // canopy over the pavement: white edge, glass between ribs, a line of light under it
      b.ink(0xb9bcba, k.H.white);
      band(b, run(Math.round(L / 5), (t) => out(lerp(y0, y1, t), 7.6)), 6.2, 0.35, 0.5); // prettier-ignore
      b.ink(0x8fa3a6, k.H.glass);
      band(b, cano, 6.64, 5.3, 0.05, { under: false, inner: false });
      // its soffit: white boards with two rows of lamps
      b.ink(0xe6e3da, k.H.white);
      band(b, cano, 6.52, 5.2, 0.1, { inner: false });
      b.ink(0xffe9c8, k.H.lamp);
      for (let y = y0 + 1.6; y < y1; y += 3.2)
        for (const d of [3.4, 5.9]) b.at(...out(y, d), -0.137, 6.48).box(0, 0, 0, 0.42, 0.05, 0.42);
      b.at(0, 0, 0, 0).ink(0xffe6c0, k.H.neon);
      band(b, top.map(([x, y]) => [x + 0.8, y]), 34.86, 0.16, 0.2, { inner: false }); // prettier-ignore
      band(b, foot, 6.72, 0.4, 0.16, { inner: false });
      b.ink(0xdfe2e0, k.H.steel);
      for (let y = y0 + 2; y < y1; y += 6.4) {
        const p = out(y, 1),
          q = out(y, 7.6);
        b.rod([p[0], 6.5, -p[1]], [q[0], 6.35, -q[1]], 0.11, 0.07, 5);
        b.rod([p[0], 9.4, -p[1]], [q[0], 6.6, -q[1]], 0.035, 0.035, 4);
      }
      // the trellis on the roof edge: two beams and square openings
      const T = [y0 > 200 ? 275 : 149.6, y0 > 200 ? 331 : 238]; // prettier-ignore
      b.ink(0xd9d8d1, k.H.white);
      for (const d of [-0.9, -4.4]) band(b, run(8, (t) => out(lerp(T[0], T[1], t), d)), ROOF + 0.9, 0.5, 0.45); // prettier-ignore
      for (let y = T[0]; y < T[1]; y += 3.05) {
        const [x, z] = out(y + 0.6, -2.65);
        b.at(x, z, 0.0 - 0.13, ROOF + 0.9).box(0, 0, 0, 3.4, 0.4, 1.2);
      }
    });
    for (let y = y0 + 4; y < y1; y += 6.4) k.glow(...out(y, 6.4), 4.6, 0xffe2b4, 1.15);
  }
  // two rows of shop signs under the canopy, and shop names standing out from it
  for (let i = 0; i < 24; i++) {
    const y = i < 16 ? 136 + i * 6.45 : 256 + (i - 16) * 9.2,
      s = SHOPS[(i * 7 + 3) % SHOPS.length];
    if (i % 3) k.sign({ shop: s, at: [...out(y, 0.1), 4.9], a: PI / 2 - 0.13, w: 4.4, high: 1.05, glow: 0.4 });
    else k.sign({ shop: s, at: [...out(y, 6.9), 4.95], a: PI / 2 - 0.13, w: 1.5, high: 1.1, side: true });
  }
  // the great screens: one long and curved in the middle of the southern run, a tall one beside the prow, a ribbon under the roof
  const path = (a, b, d, n = 14) => run(n, (t) => out(lerp(a, b, t), d + 1.1 * sin(t * PI)));
  k.screen({ path: path(...SCREENS[0], 3.9, 18), h: 11.6, high: 17.4, power: 1.15, seed: 0.949 });
  k.screen({ path: path(...SCREENS[1], 3.9, 6), h: 10.4, high: 21, power: 1, seed: 0.862 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xe9e9e4, k.H.white);
    band(b, path(149, 203, 3.6), 29.3, 1.1, 0.8);
    band(b, path(149, 203, 3.6), 10.4, 1.1, 0.8);
    b.ink(0xbfe2ff, k.H.neon);
    band(b, path(149, 203, 4.0), 29.2, 0.3, 0.1, { inner: false });
    band(b, path(149, 203, 4.0), 11.2, 0.3, 0.1, { inner: false });
  });
  k.sign({
    style: 'letters',
    text: 'CentralWorld',
    at: [...out(219, 6.9), 24.1],
    a: PI / 2 - 0.128,
    w: 29,
    high: 5,
    color: 0xffffff,
    bright: 1.25,
  });
  k.sign({ text: 'CENTRALWORLD  ·  ศูนย์การค้า  ·  OPEN DAILY 10:00–22:00', style: 'ticker', at: [...out(146, 4.6), 10.6], a: PI / 2 - 0.147, w: 20, high: 1.3, color: 0xffc46a }); // prettier-ignore
}
// ---- the lens: a long pointed roof over the main street of the mall that leaves the building as a glass prow ----
function lens(k) {
  const P = LENS_P,
    S = P.slice(1, 12), // southern edge, west to east
    N = P.slice(11).concat([P[0]]); // northern edge, east to west
  k.wall(P.slice(1, 11), DECK, LENS, 'cw-prow', { up: true, seed: 0.22 });
  k.wall(P.slice(13).concat([P[0]]), DECK, LENS, 'cw-prow', { up: true, seed: 0.26 });
  k.wall([P[9], P[10], [1000, 242.94], P[11]], 8.4, LENS, 'cw-prow', { up: true, seed: 0.22 });
  k.wall([P[11], [1001.4, 248.4], P[12], P[13]], 8.4, LENS, 'cw-prow', { up: true, seed: 0.26 });
  k.wall([[996, 240.6], [997.6, 252.4]], 0, 8.4, 'cw-lobby', { seed: 0.8 }); // prettier-ignore
  // widths of the bright glass strip that follows the southern edge
  const inner = S.map(([x, y], i) => [x, y + 6.6 * sin((PI * (i + 0.8)) / 11.4) + 0.2]),
    core = [...inner.map(([x, y]) => [x, y]), ...N.slice(1, -1), P[0]];
  k.flat(core, LENS + 0.5, 'cw-metalroof', { a: -0.05 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xf3f2ed, k.H.white);
    band(b, P, LENS - 0.5, 1.7, 1.35, { closed: true });
    band(b, inner, LENS + 0.3, 0.7, 0.6);
    // strip of milky glass between white bars, pale by day as on the photographs, a band of light after dark
    for (let i = 0; i < S.length - 1; i++) {
      for (let j = 0; j < 3; j++) {
        const p = (t, r) => [lerp(lerp(S[i][0], S[i + 1][0], t), lerp(inner[i][0], inner[i + 1][0], t), r), lerp(lerp(S[i][1], S[i + 1][1], t), lerp(inner[i][1], inner[i + 1][1], t), r)],
          q = [p(j / 3, 0), p((j + 1) / 3, 0), p((j + 1) / 3, 1), p(j / 3, 1)];
        b.ink((i * 3 + j) % 4 ? 0xc6c0ae : 0xb4ae9c, k.H.lamp).quad(...q.map((w, z) => b.P(w[0], LENS + (z > 1 ? 0.75 : 0.45), -w[1])));
        b.ink(0xf3f2ed, k.H.white).rod([q[0][0], LENS + 0.55, -q[0][1]], [q[3][0], LENS + 0.85, -q[3][1]], 0.09, 0.09, 4);
      }
    } // prettier-ignore
    // light along the edge of the prow, inside the white rim
    b.ink(0xffdba6, k.H.neon);
    band(b, P.slice(7, 15), LENS - 0.75, 0.5, 0.2, { inner: false });
    // two fields of roof lights, three by four each, and a hatch
    for (const [x, y] of [[940, 257.2], [960.6, 254]])
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++) {
          b.at(x + (i - 1) * 2.7 + (j - 1.5) * 0.35, y + (j - 1.5) * 2.5 - (i - 1) * 0.35, TILT, LENS + 0.5);
          b.ink(0xd4d5d0, k.H.white).box(0, 0, 0, 2.3, 0.35, 1.8).ink(0x182126, k.H.mirror).box(0, 0.35, 0, 2, 0.16, 1.5, 0.8);
        }
    b.at(977, 253.4, TILT, LENS + 0.5).ink(0xe8e6df, k.H.white).box(0, 0, 0, 2, 1.6, 3.4);
    // the point of the prow: a line of light from the canopy to the rim, and the door under it with its round columns
    b.at(0, 0, 0, 0).ink(0xffe6bd, k.H.neon).rod([1008.5, 8.7, -244.62], [1008.5, LENS - 0.5, -244.62], 0.16, 0.16, 6);
    b.at(0, 0, 0, 0).ink(0xf3f2ed, k.H.white);
    band(b, [[985, 240.1], [1000, 242.2], [1008.9, 244.6], [1001, 249.2], [986.4, 256]], 7.6, 1.6, 1.1); // prettier-ignore
    b.ink(0xe2e2dc, k.H.white);
    sheet(b, [[986, 240.6], [1000, 242.8], [1008, 244.6], [1001, 248.6], [987, 255.4]], 7.7); // prettier-ignore
    b.ink(0xffe9c8, k.H.lamp);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3 - (i > 4 ? 1 : 0) - (i > 5 ? 1 : 0); j++) b.at(998 + i * 1.35, 243.2 + j * 2.4 + i * 0.2, 0, 7.6).box(0, 0, 0, 0.5, 0.06, 0.5);
    b.ink(0xeceae4, k.H.white);
    for (const [x, y] of [[1005.2, 244.7], [999.6, 243.4], [1000.4, 248.1]]) b.at(x, y, 0, 0).loft([[0.42, 0], [0.36, 7.7]], 16);
  }); // prettier-ignore
  k.lamp(1008.2, 244.6, LENS + 1.2, { color: 0xffffff, size: 0.5, power: 2.4 });
  for (let i = 0; i < 9; i++) k.glow(948 + i * 5, 243.6 + (i > 5 ? (i - 5) * 0.4 : 0), 4.2, 0xffd7a0, 1.1, LENS + 0.7);
  k.glow(1003, 245.4, 9, 0xffd9a4, 2.6).glow(1011, 246, 8, 0xffd9a4, 1.3);
  k.mast(975, 249, LENS + 0.5, 5, { beacon: false });
}
// ---- the drum over the round court: a flat metal middle, glazed steps to both sides ----
function drum(k) {
  const [cx, cy, R] = [902.6, 262, 15.8],
    a = TILT,
    c = cos(a),
    s = sin(a),
    at = (u, w) => [cx + c * u - s * w, cy + s * u + c * w],
    chord = (u) => Math.sqrt(max(0, R * R - u * u)),
    H = 42,
    mid = 9.6;
  k.wall(k.U.circle(cx, cy, R, 48), DECK, H, 'cw-prow', { closed: true, up: true, seed: 0.6 });
  // strip of the disc between two chords
  const strip = (u0, u1, n = 6) => [...run(n, (t) => [lerp(u0, u1, t), -chord(lerp(u0, u1, t))]), ...run(n, (t) => [lerp(u1, u0, t), chord(lerp(u1, u0, t))])].map((p) => at(...p)); // prettier-ignore
  k.flat(strip(-mid, mid, 10), H + 3, 'cw-metalroof', { a: a + PI / 2, tint: [1.12, 1.12, 1.12] });
  k.wall(
    run(10, (t) => at(lerp(-mid, mid, t), -chord(lerp(-mid, mid, t)))),
    H,
    H + 3,
    'cw-panel',
    { blank: true, up: true },
  );
  k.wall(
    run(10, (t) => at(lerp(mid, -mid, t), chord(lerp(mid, -mid, t)))),
    H,
    H + 3,
    'cw-panel',
    { blank: true, up: true },
  );
  k.solid((b) => {
    for (const q of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const u0 = mid + i * 1.55,
          u1 = u0 + 1.55,
          y = H + 2.5 - i * 0.72;
        b.at(0, 0, 0, 0).ink(i % 2 ? 0x5a6a70 : 0xc6cac8, i % 2 ? k.H.glass : k.H.metal);
        sheet(b, strip(q > 0 ? u0 : -u1, q > 0 ? u1 : -u0), y);
        const p = at(q * u0, -chord(u0)),
          t = at(q * u0, chord(u0));
        b.ink(0x7d6340, k.H.neon).quad(b.P(p[0], y, -p[1]), b.P(t[0], y, -t[1]), b.P(t[0], y + 0.72, -t[1]), b.P(p[0], y + 0.72, -p[1])); // prettier-ignore
      }
    b.at(0, 0, 0, 0).ink(0xe6e4dc, k.H.white);
    band(b, k.U.circle(cx, cy, R + 0.2, 48), H - 0.4, 1, 0.9, { closed: true });
    b.ink(0xb0b4b3, k.H.steel);
    for (const u of [-mid, mid]) band(b, [at(u, -chord(u)), at(u, chord(u))], H + 2.7, 0.35, 0.45);
  });
  k.glow(...at(12.5, 0), 5, 0xffd9a2, 1, H + 2.6).glow(...at(-12.5, 0), 5, 0xffd9a2, 1, H + 2.6);
  // white wedge between the drum and the convention centre
  k.tower([[871.6, 256.6], [888.4, 258], [889, 268.2], [873, 273.2]], DECK, 38.4, 'cw-panel', { blank: true, roof: { program: 'none', parapet: 0.4, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 2; i++) k.coolingCell(872.5, 262.4 + i * 3, 38, 2.4, { a: TILT, h: 2 });
}
// ---- the white hall in the south ----
const HALL_P = [[905.5, 102], [976, 92.4], [981, 125.6], [972.5, 126.7], [973.2, 132], [974.5, 143.4], [911.5, 151.8]]; // prettier-ignore
function southHall(k) {
  const W = line([911.5, 151.8], [905.5, 102]),
    E = line([976, 92.4], [981, 125.6]),
    P = HALL_P;
  k.wall([P[6], P[0]], 0, HALL, 'cw-panel', { blank: true, seed: 0.1 });
  k.wall([P[0], P[1]], 28, HALL, 'cw-panel', { blank: true, up: true });
  k.wall([P[1], P[2]], 0, HALL, 'cw-panel', { blank: true, seed: 0.3 });
  k.wall([P[2], P[3], P[4], P[5]], ROOF - 1, HALL, 'cw-panel', { blank: true, up: true });
  k.wall([P[5], P[6]], ROOF - 1, HALL, 'cw-panel', { blank: true, up: true, seed: 0.35 });
  k.roof(P, HALL, { program: 'none', parapet: 0.9, thick: 0.6, surface: 'roof-white', beacons: false, seed: 0.15 });
  // west side: plant floors behind louvres between tall white ribs; a strip of windows and a deep slot near the northern end
  k.wall([W(20.5, 0.1), W(49, 0.1)], 22, 47, 'cw-ribs', { up: true, seed: 0.44 });
  k.wall([W(0.5, 0.1), W(19.5, 0.1)], 34.5, 46.5, 'cc-grey', { blank: true, up: true });
  k.wall([W(0.6, 0.06), W(16.5, 0.06)], 17.4, 21, 'cc-slot', { up: true, seed: 0.2 });
  k.wall([W(2.4, 0.08), W(5.6, 0.08)], 21, 29, 'plant-louvre', { up: true });
  k.wall([W(10.4, 0.08), W(14.6, 0.08)], 22.6, 25.6, 'cc-slot', { up: true });
  k.solid((b) => {
    b.ink(0xdddcd5, k.H.white);
    for (let i = 0; i < 6; i++) slab(b, W, 20.4 + i * 5.75, 22 + i * 5.75, 20.4, HALL - 0.6, -0.2, 2.1);
    slab(b, W, 20.4, 50, 19.4, 21.6, -0.2, 2.4);
    slab(b, W, 20.4, 50, 33.2, 33.8, -0.2, 1.6);
    b.ink(0xf0eee8, k.H.white);
    slab(b, W, -0.3, 50, HALL - 1, HALL + 0.3, -0.3, 0.3);
    // east side: a deep white frame that holds the screen
    slab(b, E, 0, E.L, HALL - 3.4, HALL + 0.4, -3.4, 2.6);
    slab(b, E, 0, 1.6, 13, HALL - 3.4, -0.4, 2.6);
    slab(b, E, E.L - 1.6, E.L, 13, HALL - 3.4, -0.4, 2.6);
    slab(b, E, 1.6, E.L - 1.6, 13, 15.4, -0.4, 2.6);
    b.ink(0x9fd0ff, k.H.neon);
    slab(b, E, 1.7, E.L - 1.7, HALL - 3.62, HALL - 3.45, 2.1, 2.3);
    slab(b, E, 1.7, E.L - 1.7, 15.4, 15.56, 2.1, 2.3);
  });
  for (const u of [0.1, E.L - 1.5]) k.wash(E(u, 2.7), E(u + 1.4, 2.7), 13.8, 30, { step: 0.7, color: 0xa9ccff, power: 1.5 });
  k.screen({ wall: [E(0), E(E.L)], t: 0.5, out: 1, h: 17.4, w: 28, high: 24.4, power: 1.25, seed: 0.567 });
  // shop podium in front of it with a planted terrace
  const F = [[971.5, 80.6], [978.6, 79.6], [985.6, 130.6], [979, 131.6], [976, 92.4]]; // prettier-ignore
  k.wall([F[0], F[1]], 0, 13, 'cw-prow', { seed: 0.8, up: true });
  k.wall([F[1], F[2]], 7.2, 13, 'cw-prow', { seed: 0.82, up: true });
  k.wall(
    [
      [F[1][0] - 0.8, F[1][1]],
      [F[2][0] - 0.8, F[2][1]],
    ],
    0,
    7.2,
    'cw-shops',
    { seed: 0.3 },
  );
  k.wall([F[2], F[3]], 0, 13, 'cw-panel', { blank: true });
  k.roof(F, 13.4, { program: 'none', parapet: 0.7, surface: 'roof-deck', beacons: false });
  const f = line(F[1], F[2]);
  k.solid((b) => {
    b.ink(0xf0efea, k.H.white);
    slab(b, f, 0, f.L, 12.7, 13.7, -0.3, 0.7);
    slab(b, f, 0, f.L, 6.9, 7.6, -0.6, 2.6);
    b.ink(0xffe2b8, k.H.neon);
    slab(b, f, 0.4, f.L - 0.4, 6.78, 6.9, 1.9, 2.2);
  });
  for (let i = 0; i < 15; i++)
    k.part('planter', ...f(2 + i * 3.4, -0.9), 12.9, { a: f.a }).shrub(...f(3.4 + i * 3.4, -1.4), 12.9, 1.2);
  for (let i = 0; i < 7; i++) k.part('parasol', ...f(5 + i * 6.6, -3.6), 12.7, { color: [0xe8ddc6, 0xc8543a][i % 2], s: 0.95 });
  k.bulbs([...f(1, -2), 17], [...f(25, -2), 17], { n: 22, sag: 1 }).bulbs([...f(25, -2), 17], [...f(50, -2), 17], {
    n: 22,
    sag: 1,
  });
  for (let i = 0; i < 7; i++) {
    const s = SHOPS[(i * 11 + 5) % SHOPS.length];
    k.sign({ shop: s, at: [...f(4 + i * 7.2, 0.1), 7.9], a: f.a, w: 5, high: 1.3 });
  }
  // what stands on the roof: a few hatches, rope anchors, the steel stair at the notch
  const d = HALL - 0.9;
  scatter(P, 16, [], 8, (x, y, r) => {
    k.part(r.pick(['hatch', 'mushroom', 'turbine']), x, y, d, { s: r.in(1, 1.7), color: 0xe2e2dc });
    return 6;
  }, 3); // prettier-ignore
  for (let i = 0; i < 6; i++) k.chiller(976.4 - i * 0.02, 133.2 + i * 2.6, DECK, { a: TILT, L: 4.6, W: 1.9, H: 2 });
  k.fence([[906.6, 103.4], [975, 94.1], [979.6, 124.6]], d, { H: 1.5 }); // prettier-ignore
  for (const p of [P[1], P[2], P[0], P[6]]) k.beacon(p[0], p[1], HALL, { period: 1.6 });
  // the low block that ties it to the southern tower
  k.tower([[903, 95.2], [930, 92.6], [941.5, 90.6], [968, 85], [973.6, 80.2], [976.2, 92.3], [905.5, 101.9]], 0, 31, 'cw-panel2', { seed: 0.9, roof: { program: 'office', surface: 'roof-screed', beacons: false } }); // prettier-ignore
}
// ---- the former department store in the north-east corner: a tall plain box under a folded metal roof ----
function store(k) {
  const P = [[935.3, 344.5], [1009.5, 334.5], [1015.2, 375.2], [1010.6, 380], [940.6, 388.3]], // prettier-ignore
    E = line(P[1], P[2]),
    N = line(P[3], P[4]);
  k.wall([P[0], P[1]], YARD, STORE, 'cw-store', { blank: true, up: true, seed: 0.2 });
  k.wall([P[1], P[2], P[3]], 7.4, STORE, 'cw-store', { blank: true, up: true, seed: 0.25 });
  k.wall([P[3], P[4]], 8, STORE, 'cw-store', { blank: true, up: true, seed: 0.3 });
  k.wall([P[1], P[2], P[3]], 0, 7.4, 'cw-shops', { seed: 0.61 });
  k.wall([P[3], P[4]], 0, 8, 'cc-drive', { seed: 0.6 });
  k.solid((b) => {
    // upright blades in front of the eastern wall, closer together towards the middle, lit from below at night
    for (let i = 0; i < 26; i++) {
      const u = 1 + i * 1.56,
        h = 27 + 9 * sin(i * 0.42) + 3 * sin(i * 1.13);
      b.ink(i % 3 ? 0xe9e5da : 0xc9a56a, k.H.white);
      slab(b, E, u, u + 0.28, 9.4, 9.4 + h * 0.92, 0, 1.15);
    }
    b.ink(0xf0eee8, k.H.white);
    slab(b, E, 0, E.L, 7.2, 8.6, -0.3, 3.4);
    slab(b, N, 0, N.L, 7.6, 8.8, -0.3, 2.6);
    slab(b, E, 0, E.L, STORE - 0.4, STORE + 0.7, -0.4, 0.4);
    slab(b, N, 0, N.L, STORE - 0.4, STORE + 0.7, -0.4, 0.4);
    band(b.at(0, 0, 0, 0), [P[2], P[3]], STORE - 0.4, 0.8, 1.1);
    b.ink(0xffe2b0, k.H.neon);
    slab(b, E, 0, E.L, STORE - 0.2, STORE + 0.1, 0.4, 0.5);
    slab(b, N, 0, N.L, STORE - 0.2, STORE + 0.1, 0.4, 0.5);
    b.ink(0xf0eee8, k.H.white);
    band(b.at(0, 0, 0, 0), [P[0], P[1]], STORE - 0.4, 0.8, 1.1);
    b.ink(0xffdba4, k.H.neon);
    slab(b, E, 0.6, E.L - 0.6, 8.6, 8.74, 0.4, 0.7);
    slab(b, E, 0.4, E.L - 0.4, 7.06, 7.2, 2.7, 3);
    // recessed panels and joints on the northern wall
    b.ink(0x8f8b80, k.H.plain);
    for (let i = 0; i < 8; i++) slab(b, N, 4 + i * 8.6, 4.3 + i * 8.6, 9, STORE - 1, -0.1, 0.05);
    slab(b, N, 0.5, N.L - 0.5, 26, 26.3, -0.1, 0.05);
    // roof: four shallow folds
    const s = line(P[0], P[1]),
      F = [0, 0.27, 0.5, 0.76, 1],
      Y = [0.2, 1.9, 0.6, 1.9, 0.2],
      nN = (t) => (t < 0.94 ? [lerp(P[4][0], P[3][0], t / 0.94), lerp(P[4][1], P[3][1], t / 0.94)] : [lerp(P[3][0], P[2][0], (t - 0.94) / 0.06), lerp(P[3][1], P[2][1], (t - 0.94) / 0.06)]),
      sN = (t) => s(t * s.L),
      y = (t) => {
        let i = 0;
        while (F[i + 1] < t && i < 3) i++;
        return STORE + lerp(Y[i], Y[i + 1], (t - F[i]) / (F[i + 1] - F[i]));
      };
    b.at(0, 0, 0, 0);
    for (let i = 0; i < 34; i++) {
      const t = i / 34,
        w = (i + 1) / 34,
        q = [sN(t), sN(w), nN(w), nN(t)],
        Q = [y(t), y(w), y(w), y(t)];
      b.ink([0xb7b3a9, 0xaba79e, 0xb3afa6][i < 13 ? 0 : i < 24 ? 1 : 2], k.H.metal).quad(...q.map((p, j) => b.P(p[0], Q[j], -p[1])));
      b.ink(0xaca89f, k.H.steel).rod([q[0][0], Q[0] + 0.05, -q[0][1]], [q[3][0], Q[3] + 0.05, -q[3][1]], 0.07, 0.07, 3);
    }
  }); // prettier-ignore
  k.screen({ wall: [E(0), E(E.L)], t: 0.5, out: 1.9, h: 12.6, w: 11.5, high: 24, power: 0.95, seed: 0.682 });
  for (let i = 0; i < 5; i++)
    k.sign({
      shop: SHOPS[(i * 5 + 13) % SHOPS.length],
      at: [...E(5 + i * 7.6, 0.12), 5.3],
      a: E.a,
      w: 4.8,
      high: 1.2,
      glow: 0.4,
    });
  for (const p of [P[2], P[3], P[1]]) k.beacon(p[0], p[1], STORE + 0.6, { period: 1.6 });
  // the wall over the cooling yard: piers, a long run of louvres, a walkway with its rail; floodlights on the three fronts
  const M = line(P[0], P[1]);
  k.wall([M(5, 0.3), M(M.L - 8, 0.3)], 38.4, 43, 'cw-ribs', { up: true, seed: 0.4 });
  k.solid((b) => {
    b.ink(0xe2ddd0, k.H.white);
    for (let i = 0; i < 9; i++) slab(b, M, 4 + i * 7.8, 4.9 + i * 7.8, YARD, STORE - 0.4, -0.1, 0.7);
    slab(b, M, 1, M.L - 1, 36.2, 36.5, -0.1, 1.5);
    b.ink(0x9ea5a6, k.H.bars);
    slab(b, M, 1, M.L - 1, 36.5, 37.6, 1.42, 1.46);
    b.ink(0x5d6365, k.H.plain);
    slab(b, M, 1, M.L - 1, 32.2, 32.34, -0.1, 0.05);
  });
  k.wash(E(1, 1.4), E(E.L - 1, 1.4), 9.5, 30, { step: 3.1, color: 0xffc27a, power: 1.5 });
  k.wash(N(3, 0.3), N(N.L - 3, 0.3), 9.2, 28, { step: 8.6, color: 0xffd9ae, power: 1.2 });
  k.wash(M(6, 0.8), M(M.L - 6, 0.8), 28.6, 14, { step: 7.8, color: 0xffd9ae, power: 0.8 });
  // walkway with pipes along the southern edge of the roof
  const f = line([953, 340.6], [1008, 333.2]);
  k.duct([f(2, 0.6), f(18, 0.6)], YARD + 9, { w: 1.2 });
  // ---- the ramp that climbs along the north side to the car park floors ----
  const r = line([1036, 385.4], [946, 396.4]);
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const pts = run(16, (t) => r(lerp(0, r.L, t))),
      yy = (i) => 0.2 + 7.2 * min(1, max(0, (i / 16 - 0.05) / 0.72));
    b.ink(0xa9a69d, k.H.concrete);
    band(b, pts, yy, 6.4, 0.55);
    b.ink(0xc9c6bd, k.H.concrete);
    band(b, pts.map((p) => [p[0] + 0.38, p[1] + 3.1]), yy, 0.28, 1.5);
    band(b, pts.map((p) => [p[0] - 0.38, p[1] - 3.1]), yy, 0.28, 1.5);
    for (let i = 4; i < 17; i += 2) b.at(pts[i][0], pts[i][1], r.a, 0).box(0, 0, 0, 0.8, yy(i), 3.4);
  }); // prettier-ignore
  for (let i = 0; i < 9; i++)
    k.lamp(...r(14 + i * 9, 3.1), 0.2 + 7.2 * min(1, max(0, ((14 + i * 9) / r.L - 0.05) / 0.72)) + 1.8, {
      color: 0xffc98a,
      size: 0.14,
    });
}
// ---- the cooling yard: eleven big round towers, four small ones, a row of seven cells, and all their pipes ----
function yard(k) {
  const d = YARD;
  k.wall([...YARD_P].reverse(), d, DECK, 'cc-stone', { closed: true, up: true, blank: true, relief: false });
  k.flat(YARD_P, d, 'roof-screed', { dirt: 0.4 });
  // a wide shouldered tub with a narrow stack: the fan sits deep in a dark well
  const tub = k.prop('cw-cooling', (b) => {
    b.ink(0x7c8182, k.H.steel);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      b.rod([cos(a) * 0.9, 0, sin(a) * 0.9], [cos(a) * 0.94, 0.16, sin(a) * 0.94], 0.025, 0.025, 4);
    }
    b.ink(0x34393b, k.H.grille).loft([[0.95, 0.03], [0.97, 0.2]], 28);
    b.ink(0xffffff, k.H.white).loft([[0.97, 0.15], [1.02, 0.2], [1.02, 0.48], [0.99, 0.54], [0.6, 0.78], [0.55, 0.84], [0.55, 1], [0.59, 1.02], [0.51, 1.02], [0.5, 0.82]], 32);
    b.ink(0x7d8384, k.H.fan);
    for (let i = 0; i < 16; i++) {
      const p = (i / 16) * 2 * PI, q = ((i + 1) / 16) * 2 * PI;
      b.tri(b.P(0, 0.86, 0), b.P(cos(q) * 0.51, 0.86, sin(q) * 0.51), b.P(cos(p) * 0.51, 0.86, sin(p) * 0.51), null, [[0, 0], [cos(q), sin(q)], [cos(p), sin(p)]]);
    }
    b.ink(0x9a9fa0, k.H.steel).box(0, 0.86, 0, 0.13, 0.1, 0.13).rod([-0.53, 1.0, 0], [0.53, 1.0, 0], 0.014, 0.014, 4);
    b.rod([0.7, 0, 0.78], [0.42, 1.0, 0.44], 0.012, 0.012, 3).rod([0.78, 0, 0.7], [0.5, 1.0, 0.36], 0.012, 0.012, 3);
    for (let i = 0; i < 9; i++) b.rod([0.7 - i * 0.031, i * 0.111, 0.78 - i * 0.038], [0.78 - i * 0.031, i * 0.111, 0.7 - i * 0.038], 0.008, 0.008, 3);
    b.ink(0xd9dbd8, k.H.pipe).rod([-1.35, 0.26, 0], [-0.95, 0.26, 0], 0.06, 0.06, 8);
  }, { range: 1500, max: 60, shade: 'drum', lift: 0.05 }); // prettier-ignore
  const BIG = [[966.5, 333.7], [976.2, 336.2], [986.2, 331.7], [996.6, 330.2], [960.4, 325.6], [970.6, 324.2], [982.8, 322], [962, 305.6], [972.2, 304], [991.4, 308.4], [997, 299.4]]; // prettier-ignore
  BIG.forEach(([x, y], i) =>
    tub(x, y, d + 0.5, { a: 2.2 + i * 1.7, size: [4.25, 6.6, 4.25], color: [0xf0ede3, 0xe8e4d8, 0xf2f0e8][i % 3] }),
  );
  for (const [x, y] of [[976.2, 297.4], [981.8, 296.4], [986.8, 295.8], [991.4, 295.2]]) tub(x, y, d + 0.4, { a: 1, size: [2.15, 3.9, 2.15], color: 0xeceadf }); // prettier-ignore
  tub(966, 294.2, d + 0.4, { a: 0.6, size: [2.6, 5, 2.6], color: 0xe2dccb });
  // the row of cells on a common basin along the southern wall
  const f = line([937.4, 289.2], [987.6, 282.6]);
  k.solid((b) => {
    b.ink(0xb7b3a8, k.H.concrete);
    slab(b, f, -1, f.L, d, d + 1.2, -3.3, 3.3);
    // plinths, pipe racks and headers between the towers
    for (const [p, q] of [[[956, 329.8], [1001, 324]], [[955, 316], [992, 311.4]], [[958, 299.8], [1000, 293.6]]]) {
      const r = line(p, q);
      b.ink(0x8c9293, k.H.steel);
      for (let u = 2; u < r.L; u += 6) {
        slab(b, r, u, u + 0.2, d, d + 2.6, -1, -0.8);
        slab(b, r, u, u + 0.2, d, d + 2.6, 0.8, 1);
        slab(b, r, u, u + 0.2, d + 2.4, d + 2.6, -1, 1);
      }
      for (const [o, w, c] of [[-0.55, 0.36, 0xd7d8d3], [0.1, 0.3, 0xc6cac9], [0.65, 0.22, 0x6f9a86]]) {
        const s = r(0, o), t = r(r.L, o);
        b.at(0, 0, 0, 0).ink(c, k.H.pipe).rod([s[0], d + 2.95, -s[1]], [t[0], d + 2.95, -t[1]], w, w, 8);
      }
    }
    // the biggest header, white, that bends round the middle of the yard
    b.at(0, 0, 0, 0).ink(0xeeece4, k.H.white);
    const h = [[978.6, 316.6], [986.4, 315.4], [988.6, 320], [992.8, 319.4]]; // prettier-ignore
    for (let i = 0; i < 3; i++) b.rod([h[i][0], d + 3.8, -h[i][1]], [h[i + 1][0], d + 3.8, -h[i + 1][1]], 0.85, 0.85, 10);
    for (const [x, y] of h) b.at(x, y, 0, d).loft([[0.95, 0], [0.95, 4.2], [0.6, 4.7], [0, 4.8]], 12);
  }); // prettier-ignore
  for (let i = 0; i < 7; i++) tub(...f(3 + i * 7.05, 0), d + 1.1, { a: f.a, size: [2.9, 5.2, 2.9], color: 0xf0ede2 });
  for (let i = 0; i < 7; i++) k.part('block', ...f(3 + i * 7.05, 0), d + 1.2, { a: f.a, size: [6.6, 2.6, 5.8], color: 0xe9e6db });
  const keep = [...BIG.map(([x, y]) => [x, y, 5]), [962, 286, 6], [950, 288, 7], [978, 284, 8], [940, 289, 6], [983, 297, 5], [989, 296, 4], [977, 297, 3.6], [966, 294, 3.6]]; // prettier-ignore
  for (const [x, y, L, W, H] of [
    [981, 312.6, 8, 4, 3.4],
    [952, 304, 7, 5, 3.2],
    [996, 317.4, 6, 4, 3],
    [945, 318, 7, 9, 3.6],
    [948, 336, 8, 5, 3.2],
  ]) {
    // prettier-ignore
    k.plantRoom(x, y, d, { L, W, H, a: TILT, style: x > 990 ? 'plant-metal' : 'plant-concrete' });
    keep.push([x, y, L * 0.6]);
  }
  scatter(YARD_P, 70, keep, 77, (x, y, r) => {
    const t = r();
    if (t < 0.22) k.chiller(x, y, d, { a: TILT + (r.is(0.4) ? PI / 2 : 0), L: 4.2, W: 1.8, H: 1.9 });
    else if (t < 0.42) k.part('grilleBox', x, y, d, { a: TILT, size: [1.8, 1.9, 1.1], color: 0xbfc2bf });
    else if (t < 0.6) k.tank(x, y, d, 0.8, 2);
    else if (t < 0.8) k.part('vrf', x, y, d, { a: TILT });
    else k.pipes([[x - 2, y + 0.3], [x + 2, y - 0.3]], d, { w: 1 });
    return 2.6;
  }, 1.4); // prettier-ignore
  for (const [x, y] of [[958, 314], [984, 303], [975, 328.6], [995, 323]]) k.lamp(x, y, d + 4.4, { color: 0xdfeaff, size: 0.2, power: 1.8 }).glow(x, y, 7, 0xd4e4ff, 0.8, d + 0.2); // prettier-ignore
  k.fence([[934, 284.6], [996.6, 276], [1004.6, 334]], DECK, {}); // prettier-ignore
}
// ---- the covered lane between the office tower and the mall: grey sheet between white ribs ----
function lane(k) {
  const P = [[867.6, 122], [907.6, 117.4], [918, 203.8], [879.4, 208.9]], // prettier-ignore
    h = 9.2;
  k.wall([P[0], P[1]], 6.4, h, 'cw-panel', { blank: true, up: true });
  k.wall([P[2], P[3]], 6.4, h, 'cw-panel', { blank: true, up: true });
  k.wall([P[3], P[0]], 6.4, h, 'cw-panel', { blank: true, up: true });
  k.flat(P, h - 0.2, 'cw-metalroof', { a: TILT });
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const along = (t, u) => [lerp(lerp(P[0][0], P[1][0], t), lerp(P[3][0], P[2][0], t), u), lerp(lerp(P[0][1], P[1][1], t), lerp(P[3][1], P[2][1], t), u)];
    b.ink(0xdedcd4, k.H.white);
    for (const t of [0.02, 0.23, 0.78]) band(b, [along(t, 0), along(t, 1)], h - 0.3, 2.5, 1.1);
    b.ink(0xc3c2bb, k.H.white);
    band(b, [along(0, 0.14), along(1, 0.14)], h - 0.25, 0.7, 0.5);
    // clear strip beside the mall
    b.ink(0x2a363b, k.H.mirror);
    band(b, [along(0.94, 0), along(0.94, 1)], h - 0.1, 2.6, 0.35);
    b.ink(0xe9e7e0, k.H.white);
    for (let i = 0; i < 24; i++) {
      const p = along(0.9, i / 24), q = along(0.98, i / 24);
      b.rod([p[0], h + 0.32, -p[1]], [q[0], h + 0.32, -q[1]], 0.07, 0.07, 4);
    }
    b.ink(0x969c9d, k.H.steel);
    for (const t of [0.04, 0.96]) for (let i = 0; i < 9; i++) { const p = along(t, i / 8); b.at(p[0], p[1], 0, 0).loft([[0.3, 0], [0.3, h - 0.3]], 10); }
  }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.glow(lerp(890, 900, i / 5), lerp(128, 200, i / 5), 11, 0xffdcae, 1);
}
