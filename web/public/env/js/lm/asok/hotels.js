// The hotels and shops west of the junction (the Westin over Robinson, Sheraton Grande, Times Square, Solaria) and the white slabs
// to the east (Jasmine City, the tower on Soi 23, Glas Haus, Radisson Blu).
import { band, shift } from '../silom/masonry.js';
import { beam, foot, frame, round, V, U } from './both.js';
const quiet = { program: 'none', beacons: false };
const letters = (k, text, wall, h, w, high, o = {}) =>
  k.sign({ text, wall, h, w, high, out: 0.45, style: 'letters', color: 0xfff2dc, ...o });
// ---- the Westin: a curved pale wall that runs out into a sharp point at both ends ----
/* prettier-ignore */
const BOW = [[3126,-613],[3122.6,-622],[3119.6,-632],[3117,-642.2],[3114.6,-655],[3112.4,-669],[3111.1,-683],[3111.6,-693.4],[3114.4,-701.3],[3119,-708]],
  DECK = [[3125.4,-699],[3129.6,-687],[3132,-673],[3133,-658],[3132.6,-644],[3131,-630.5],[3128.6,-620]];
export function westin(t) {
  const P = [...BOW, ...DECK],
    seed = 0.57,
    top = 84;
  // the department store fills the block, lower to the east
  t.mass([[3135.6, -609.2], [3098.4, -604.8], [3088.1, -691.8], [3090.4, -695.4], [3118.7, -715]], 0, 25, 'aq-robin', { seed, roof: { program: 'mall', parapet: 1.2, beacons: false } }); // prettier-ignore
  t.mass([[3118.7, -715], [3143, -703.6], [3145.9, -687.9], [3151.5, -673.2], [3155.4, -632.8], [3156.5, -613], [3135.6, -609.2]], 0, 30, 'aq-robin', { seed, styles: { 0: 'aq-times-pod' }, roof: { program: 'mall', parapet: 1.2, beacons: false } }); // prettier-ignore
  t.mass(P, 24, top, 'aq-westin', {
    seed,
    styles: { 0: 'aq-westin-end', 1: 'aq-westin-end', 8: 'aq-westin-end', 9: 'aq-westin-end', 16: 'aq-westin-end' },
    smooth: 40,
    roof: { program: 'none', parapet: 1.3, beacons: true },
  });
  t.solid((b) => {
    // the wall on the west side stands above the roof and rises to the points
    b.ink(0xf1ebdd, 33).at(0, 0);
    const n = BOW.length - 1,
      up = (i) => 86.5 + 7.5 * Math.abs((i / n) * 2 - 1) ** 3,
      inn = shift(BOW, -0.9);
    for (let i = 1; i <= n; i++) {
      const [p, q, r, s] = [BOW[i - 1], BOW[i], inn[i], inn[i - 1]],
        [h, g] = [up(i - 1), up(i)];
      b.quad(V(...p, top - 0.6), V(...q, top - 0.6), V(...q, g), V(...p, h));
      b.quad(V(...r, top - 1.4), V(...s, top - 1.4), V(...s, h), V(...r, g));
      b.quad(V(...p, h), V(...q, g), V(...r, g), V(...s, h));
    }
  });
  t.fine((k) => {
    for (const [x, y] of [
      [3121, -634],
      [3121.5, -645],
      [3127.5, -637],
      [3127.8, -647],
    ])
      k.coolingTower(x, y, top - 1.3, 2.2);
    for (const [x, y] of [
      [3126, -657],
      [3126, -665],
    ])
      k.coolingCell(x, y, top - 1.3, 4.4);
    k.plantRoom(3119.6, -676, top - 1.3, { L: 13, W: 8, H: 4.5, a: 1.4 });
    k.helipad(3121.5, -690, top + 0.4, 5.5);
    letters(k, 'THE WESTIN GRANDE', [BOW[4], BOW[7]], 77, 25, 2.6);
    letters(k, 'THE WESTIN GRANDE', [DECK[2], DECK[4]], 77, 24, 2.6);
    letters(
      k,
      'ROBINSON',
      [
        [3118.7, -715],
        [3143, -703.6],
      ],
      24,
      15,
      2.8,
      { color: 0xffffff },
    );
    k.screen({
      wall: [
        [3118.7, -715],
        [3143, -703.6],
      ],
      t: 0.5,
      h: 10,
      w: 19,
      high: 11,
      power: 1.1,
      seed: 0.62,
    });
    k.board({
      wall: [
        [3088.1, -691.8],
        [3118.7, -715],
      ],
      t: 0.5,
      h: 9,
      w: 22,
      high: 13,
      seed: 0.24,
    });
    BOW.slice(1).forEach((q, i) => k.wash(BOW[i], q, 60, 26, { step: 5, out: 1, power: 1.8, color: 0xffd6a0 }));
    DECK.slice(1).forEach((q, i) => k.wash(DECK[i], q, 62, 22, { step: 5, out: 1, power: 1.6, color: 0xffd6a0 }));
    // the flight of steps down to Sukhumvit
    k.solid((b) => {
      b.ink(0xcfc8ba, k.H.stone);
      for (let i = 0; i < 9; i++) beam(b, [3121 - i * 0.18, -716.6 - i * 0.42, 1.5 - i * 0.16], [3141 - i * 0.18, -707.2 - i * 0.42, 1.5 - i * 0.16], 0.44, 1.5 - i * 0.16); // prettier-ignore
    });
  });
}
// ---- Sheraton Grande: a pale slab with small windows, its western end blank ----
export function sheraton(t) {
  const seed = 0.48,
    P = [[3039.4, -784.3], [3059.3, -799.7], [3095.6, -804.7], [3101.4, -772.4], [3075, -768.4], [3061.4, -765.4]], // prettier-ignore
    top = 121;
  t.mass(foot('sheraton'), 0, 21, 'aq-pod', { seed, roof: { program: 'mall', parapet: 1.2, beacons: false } });
  t.mass(P, 20, top, 'aq-sheraton', {
    seed,
    styles: { 5: 'aq-blank' },
    roof: { program: 'office', parapet: 1.6, beacons: true },
  });
  // the half drum of the ballroom towards Sukhumvit
  t.mass(round(3083, -751, 12.4, 26), 0, 34, 'aq-times-pod', { seed, roof: { ...quiet, parapet: 0.8 } });
  t.solid((b) => {
    b.ink(0xf3eee1, 34);
    band(b, P, [[0, top - 4.6], [0.9, top - 4.2], [0.9, top + 0.8], [0, top + 1]]); // prettier-ignore
    band(b, round(3083, -751, 12.4, 26), [[0, 32.6], [0.8, 33], [0.8, 34.6], [0, 35]]); // prettier-ignore
  });
  t.fine((k) => {
    letters(k, 'SHERATON GRANDE', [P[2], P[3]], 111, 24, 2.8);
    letters(k, 'SHERATON GRANDE', [P[5], P[0]], 111, 21, 2.8);
    letters(k, 'SHERATON GRANDE', [P[1], P[2]], 111, 24, 2.8);
    P.forEach((p, i) => k.wash(p, P[(i + 1) % 6], 98, 20, { step: 5, out: 1, power: 2.2, color: 0xffd39a }));
    k.poolDeck(3083, -786, 20, { L: 16, W: 7, a: 0.2 });
    k.wash([3076, -738], [3094, -752], 6, 26, { step: 4, power: 1.8, color: 0xffd9a8 });
  });
}
// ---- Times Square ----
export function times(t) {
  const F = foot('times'),
    f = frame(3035.4, -733.2, -0.588),
    T = f.rect(-18.5, -15.5, 18.5, 15.5),
    seed = 0.29;
  t.mass(F, 0, 33, 'aq-times-pod', { seed, roof: { program: 'mall', parapet: 1.2, beacons: false } });
  t.mass(T, 31, 82, 'aq-times', { seed, roof: { ...quiet, parapet: 1.1 } });
  t.mass(f.rect(-15, -12, 9, 12), 80.8, 87.5, 'aq-times', { seed, roof: { program: 'office', parapet: 1.1, beacons: false } });
  t.mass(f.rect(-9, -8, 3, 8), 86.4, 92.5, 'aq-times', { seed, roof: { ...quiet, parapet: 1, beacons: true } });
  // a glass drum on the corner that looks up Sukhumvit
  const D = round(...f(21, -13), 7.4, 20);
  t.mass(D, 0, 42, 'aq-times-pod', { seed, roof: { ...quiet, parapet: 0.8 } });
  t.solid((b) => (b.ink(0xe9e2d4, 33), band(b, T, [[0, 79.6], [0.7, 80], [0.7, 82.6], [0, 83]]), band(b, D, [[0, 40.6], [0.7, 41], [0.7, 42.6], [0, 43]]))); // prettier-ignore
  t.fine((k) => {
    letters(k, 'TIMES SQUARE', [T[1], T[2]], 74, 22, 2.8);
    letters(k, 'TIMES SQUARE', [T[2], T[3]], 74, 22, 2.8);
    k.board({ wall: [f(18.5, -15.5), f(18.5, 15.5)], t: 0.62, h: 38, w: 17, high: 24, seed: 0.47 });
    k.screen({ wall: [F[4], F[5]], t: 0.4, h: 9, w: 24, high: 12, power: 1.1, seed: 0.88 });
    T.forEach((p, i) => k.wash(p, T[(i + 1) % 4], 70, 13, { step: 5, out: 1, power: 1.2, color: 0xffdcae }));
  });
}
export function solaria(t) {
  const P = foot('solaria'),
    top = 103;
  t.mass(P, 0, top, 'aq-solaria', { seed: 0.67, roof: { program: 'none', parapet: 1.4, beacons: false, surface: 'roof-sheet-red' } }); // prettier-ignore
  t.solid((b) => (b.ink(0x4a4038, 33), band(b, P, [[0, 99], [0.6, 99.4], [0.6, 103.4], [0, 103.8]]))); // prettier-ignore
  t.fine((k) => {
    k.helipad(3205, -854, top + 0.6, 8, { color: 0xa85a44 });
    letters(k, 'SOLARIA NISHITETSU', [P[2], P[3]], 94, 21, 1.9);
    letters(k, 'SOLARIA NISHITETSU', [P[3], P[0]], 94, 19, 1.8);
    letters(k, 'SOLARIA NISHITETSU', [P[1], P[2]], 94, 19, 1.8);
    P.forEach((p, i) => k.wash(p, P[(i + 1) % 4], 91, 12, { step: 5, out: 0.9, power: 1.6, color: 0xffd29a }));
  });
}
// ---- Jasmine City: white piers from the street to the roof ----
export function jasmine(t) {
  const P = foot('jasmine'),
    Q = [[3517.8, -908.7], [3474.5, -902.3], [3467.4, -955], [3496.7, -959.6], [3510, -956.3]], // prettier-ignore
    seed = 0.41;
  t.mass(P, 0, 18, 'aq-pod', { seed, roof: { ...quiet, parapet: 1.1, surface: 'aq-deck' } });
  t.mass(Q, 17, 108, 'aq-jasmine', { seed, roof: { program: 'office', parapet: 1.4, beacons: true } });
  t.mass([[3511.6, -914], [3480, -909.4], [3478, -925], [3509.6, -929.6]], 106.6, 114, 'aq-jasmine', { seed, roof: { ...quiet, parapet: 1 } }); // prettier-ignore
  t.solid((b) => (b.ink(0xf6f3ea, 33), band(b, U.ccw(Q), [[0, 104.6], [0.7, 105], [0.7, 108.6], [0, 109]]))); // prettier-ignore
  t.fine((k) => {
    const C = U.ccw(Q);
    C.forEach((p, i) => {
      const q = C[(i + 1) % 5];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 20) letters(k, 'JASMINE CITY', [p, q], 98, 18, 2.6);
      k.wash(p, q, 92, 14, { step: 5, out: 1, power: 1.7, color: 0xe6ecff });
    });
    k.board({
      wall: [
        [3465.9, -966],
        [3492.1, -982.4],
      ],
      h: 6,
      w: 22,
      high: 11,
      seed: 0.33,
    });
  });
}
// ---- the white tower with the eight-cornered roof on Soi 23 ----
export function edge(t) {
  const P = foot('edge'),
    f = (u, v) => [P[2][0] + (P[3][0] - P[2][0]) * u + (P[1][0] - P[2][0]) * v, P[2][1] + (P[3][1] - P[2][1]) * u + (P[1][1] - P[2][1]) * v], // prettier-ignore
    O = [[0.18, 0], [0.82, 0], [1, 0.14], [1, 0.86], [0.82, 1], [0.18, 1], [0, 0.86], [0, 0.14]].map((q) => f(...q)); // prettier-ignore
  t.mass(P, 0, 14, 'aq-pod', { seed: 0.13, roof: quiet });
  t.mass(O, 12, 114, 'aq-edge', { seed: 0.13, roof: { program: 'condo', parapet: 2.4, beacons: true } });
  t.solid((b) => (b.ink(0xf4f2ea, 33), band(b, O, [[0, 110], [0.5, 110.4], [0.5, 114.4], [0, 114.8]]))); // prettier-ignore
  t.fine((k) => O.forEach((p, i) => k.wash(p, O[(i + 1) % 8], 101, 13, { step: 4, out: 0.9, power: 1.6, color: 0xffe2bc })));
}
// ---- Glas Haus: bands of glass bent round the end that faces Sukhumvit ----
export function glashaus(t) {
  const [a, b, c, d] = foot('glashaus'),
    end = (p, q) => Array.from({ length: 9 }, (_, i) => {
      // the street front bulges
      const w = i / 8,
        o = Math.sin(w * Math.PI) * 7;
      return [p[0] + (q[0] - p[0]) * w - 0.45 * o, p[1] + (q[1] - p[1]) * w - 0.9 * o];
    }), // prettier-ignore
    P = [a, ...end(b, c), d];
  t.mass(P, 0, 62, 'aq-glas', { seed: 0.19, smooth: 40, roof: { program: 'office', parapet: 1.2, beacons: false } });
  t.solid((s) => (s.ink(0xf4f4f0, 33), band(s, U.ccw(P), [[0, 60], [0.8, 60.4], [0.8, 62.6], [0, 63]]))); // prettier-ignore
  t.fine((k) => {
    letters(k, 'GLAS HAUS', [P[4], P[6]], 58, 9, 1.8, { out: 1.2 });
    k.wash(b, c, 46, 16, { step: 4, out: 8, power: 1.6, color: 0xe0ecff });
  });
}
export function radisson(t) {
  const P = foot('radisson');
  t.mass(P, 0, 24, 'aq-pod', { seed: 0.71, roof: { program: 'mall', parapet: 1.2, beacons: false } });
  t.mass([[3626, -997], [3594, -990.4], [3586, -1030], [3612, -1046]], 22, 112, 'aq-radi', { seed: 0.71, roof: { program: 'hotel', parapet: 1.4, beacons: true } }); // prettier-ignore
  t.solid((b) => (b.ink(0xeef2f2, 33), band(b, U.ccw([[3626, -997], [3594, -990.4], [3586, -1030], [3612, -1046]]), [[0, 108], [0.7, 108.4], [0.7, 112.4], [0, 112.8]]))); // prettier-ignore
  t.fine((k) => {
    letters(
      k,
      'RADISSON BLU',
      [
        [3586, -1030],
        [3612, -1046],
      ],
      102,
      20,
      2.8,
      { color: 0xd8ecff },
    );
    letters(
      k,
      'RADISSON BLU',
      [
        [3594, -990.4],
        [3586, -1030],
      ],
      102,
      22,
      2.8,
      { color: 0xd8ecff },
    );
    k.wash([3586, -1030], [3612, -1046], 97, 14, { step: 5, power: 2, color: 0xa8ccff });
  });
}
