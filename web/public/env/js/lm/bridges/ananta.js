// Ananta Samakhom Hall: a long hall and transepts in white Carrara marble, one large copper dome on the crossing and six smaller ones round it,
// with the drives, lawns and lamps of its forecourt. Frame: x along the hall towards its south-eastern front, z towards the square.
import { S, arch, box2, circle, mix, stamp } from './mason.js';
import { MARBLE, SHADE, WARM, T1, STYLES, storey, fringe, balustrade } from './storey.js';
import { bay } from './green.js';
import { LAWNS, LAMPS } from './lawns.js';
const COPPER = 0x74786a, // brown metal under old patina: greyer from afar than a new green dome
  ROOF = 0x7b7a6f;
const T2 = 21.4; // main cornice
const at = [-1912, 2990],
  ang = (-25 * Math.PI) / 180,
  Z0 = 1.7;
// ---- outlines: points walked with the outside on the right, and what stands on each side: b bays, w one window, p a pier, o nothing ----
const outline = () => ({
  P: [],
  K: [],
  to(x, z, k = 'b') {
    this.P.push([x, z]);
    this.K.push(k);
    return this;
  },
  // round part, from angle a0 to a1 (0 = x axis, quarter turn = +z), in n windows with piers between them; the last point keeps kind k
  arc(x, z, r, a0, a1, n, k = 'b', rz = r) {
    const m = n * 2 + 1,
      W = 0.68,
      t = (i) => (Math.floor(i / 2) + (i % 2 ? 1 - W : 0)) / (n + 1 - W); // piers take the smaller share
    for (let i = 0; i <= m; i++) {
      const a = a0 + (a1 - a0) * t(i);
      this.to(x + Math.cos(a) * r, z + Math.sin(a) * rz, i === m ? k : i % 2 ? 'w' : 'p');
    }
    return this;
  },
});
const H = Math.PI / 2;
// ground floor
function lower() {
  const o = outline();
  // walking clockwise on the map: along the north side eastwards the outside would be on the left, so go east on the south side
  o.arc(-53, 0, 11.3, 3 * H, H, 7, 'b');
  o.arc(-37.3, 9.2, 9.6, H + 1.15, H - 1.15, 5, 'b');
  o.to(-10.4, 11.3).to(-10.4, 21.2, 'b');
  o.arc(1, 20.4, 7.6, 2 * H + 0.12, -0.12, 5, 'b');
  o.to(12.4, 21.2).to(12.4, 10.2).to(20.4, 10.2).to(20.4, 6.6, 'o').to(31.2, 6.6).to(31.2, 10.2).to(45.6, 10.2, 'b');
  o.to(45.6, -10.2).to(31.2, -10.2).to(31.2, -6.6, 'o').to(20.4, -6.6).to(20.4, -10.2).to(12.4, -10.2).to(12.4, -21.2, 'b');
  o.arc(1, -20.4, 7.6, 0.12, -2 * H - 0.12, 5, 'b');
  o.to(-10.4, -21.2).to(-10.4, -11.3);
  o.arc(-37.3, -9.2, 9.6, -H + 1.15, -H - 1.15, 5, 'b');
  return o;
}
// main floor
function upper() {
  const o = outline();
  o.arc(-51.4, 0, 7.9, 3 * H, H, 5, 'b');
  o.to(-7, 7.9).to(-7, 17.2, 'b');
  o.arc(1, 17, 6.9, 2 * H + 0.03, -0.03, 5, 'b');
  o.to(9, 17.2).to(9, 7.9).to(18.8, 7.9).to(18.8, 5.6, 'b').to(31, 5.6).to(31, 8.8).to(44.4, 8.8, 'b');
  o.to(44.4, -8.8).to(31, -8.8).to(31, -5.6).to(18.8, -5.6).to(18.8, -7.9).to(9, -7.9).to(9, -17.2, 'b');
  o.arc(1, -17, 6.9, 0.03, -2 * H - 0.03, 5, 'b');
  o.to(-7, -17.2).to(-7, -7.9);
  return o;
}
const CORNICE = [
  [0, 0],
  [0.16, 0.05],
  [0.16, 0.55],
  [0.26, 0.6],
  [0.26, 0.72],
  [0.1, 0.78],
  [0.1, 1.35],
  [0.3, 1.42],
  [0.34, 1.62],
  [0.95, 1.72],
  [1.05, 1.95],
  [1.12, 2.2],
  [1.12, 2.3],
  [0.3, 2.42],
];
export function* ananta(b) {
  const fine = b.fine;
  b.at(at[0], at[1], ang, 0).move(0, 0, Z0);
  // floodlights in the lawns, on the terraces and round the drum
  for (const s of [-1, 1]) {
    for (const x of [-60, -45, -22, -4, 8, 26, 40]) b.flood(x, 0.6, s * (Math.abs(x - 2) < 8 ? 33 : 21), 1.05, 6.2, WARM);
    for (const x of [-42, -28, -14, 14, 38]) b.flood(x, T1 + 1, s * 13.5, 1.0, 3.6, WARM);
    for (const x of [-9, 11]) b.flood(x, T2 + 2, s * 11, 1.35, 5.4, WARM);
  }
  b.flood(-68, 0.6, 0, 1.1, 7, WARM)
    .flood(57, 0.6, 0, 1.2, 8, WARM)
    .flood(56, 0.6, 12, 0.9, 7, WARM)
    .flood(56, 0.6, -12, 0.9, 7, WARM);
  const low = lower(),
    up = upper();
  // ---- steps and ground floor ----
  b.ink(0xdcd6c8, S.granite).mould(
    low.P,
    [
      [1.3, 0],
      [1.3, 0.25],
      [0.95, 0.25],
      [0.95, 0.5],
      [0.6, 0.5],
      [0.6, 0.75],
      [0, 0.75],
    ],
    { closed: true },
  );
  storey(b, low, STYLES.low);
  yield;
  b.ink(MARBLE, S.marble).mould(
    low.P,
    fine
      ? [
          [0.4, 0],
          [0.4, 0.9],
          [0.12, 1.2],
          [0, 1.2],
        ]
      : [
          [0.2, 0],
          [0, 1.2],
        ],
    { closed: true },
  );
  if (fine) {
    b.ink(MARBLE, S.chalk).mould(
      low.P,
      [
        [0, 6.15],
        [0.2, 6.25],
        [0.2, 6.5],
        [0, 6.6],
      ],
      { closed: true },
    );
    // rustication: the joints of the ground floor cut deep, drawn as thin shadow lines
    fringe(
      b,
      low,
      [
        [0, 0],
        [0.12, 0.1],
        [0.12, 0.4],
        [0.55, 0.52],
        [0.62, 0.72],
        [0.62, 0.86],
        [0, 0.95],
      ],
      T1 - 0.95,
    );
  } else
    fringe(
      b,
      low,
      [
        [0, 0],
        [0.6, 0.6],
        [0, 0.95],
      ],
      T1 - 0.95,
    );
  b.ink(0xd9d2c4, S.paving).floor(low.P, T1);
  balustrade(b, low.P, T1);
  yield;
  // ---- main floor ----
  b.ink(MARBLE, S.marble).mould(
    up.P,
    [
      [0.35, 0],
      [0.35, 0.7],
      [0, 1],
    ],
    { closed: true, y: T1 },
  );
  storey(b, up, STYLES.high);
  yield;
  fringe(
    b,
    up,
    fine
      ? CORNICE
      : [
          [0, 0],
          [0.12, 1.6],
          [1.1, 2],
          [1.1, 2.3],
          [0.3, 2.42],
        ],
    18.6,
  );
  if (fine)
    b.small((t) => {
      // dentils under the cornice
      t.ink(SHADE, S.chalk);
      const n = up.P.length;
      up.P.forEach((a, i) => {
        const c = up.P[(i + 1) % n],
          L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (L < 0.3) return;
        const d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L],
          m = Math.floor(L / 0.62);
        t.push().frame([a[0], 0, a[1]], [d[0], 0, d[1]], [0, 1, 0], [-d[1], 0, d[0]]);
        for (let k = 0; k < m; k++) t.box(((k + 0.5) * L) / m, 20.03, 0.55, 0.3, 0.26, 0.42, 1, 'nt');
        t.pop();
      });
    });
  b.ink(0xb9b6aa, S.lead).floor(up.P, T2 - 0.35);
  balustrade(b, up.P, T2 - 0.42, 1.2);
  yield;
  // the carriage way runs through under the narrow wing: an arch on each side
  b.push();
  for (const s of [-1, 1]) {
    b.push()
      .move(25.8, 0, s * 6.6)
      .turn(s > 0 ? 0 : Math.PI);
    b.ink(MARBLE, S.marble);
    if (fine) {
      b.plate(arch(0, 6.6, 0, 4.8, 14), [arch(0, 5.2, 0.01, 4.8, 14)], 0.5, -0.2, { rim: true, inner: 0.9 });
      b.ink(0x15171a, S.smooth)
        .shine([0.25, 0.17, 0.09])
        .plate(arch(0, 5.2, 0, 4.8, 14), [], 0.02, 0);
      b.shine(null)
        .ink(MARBLE, S.chalk)
        .sides((k) =>
          b
            .push()
            .move(k * 3.9, 0, 0.9)
            .loft(
              [
                [0.62, 0],
                [0.62, 0.6],
                [0.46, 0.8],
                [0.42, 6.8],
                [0.62, 7.3],
                [0.7, 7.6],
              ],
              16,
            )
            .pop(),
        );
      b.box(0, 7.6, 0.75, 9.4, 0.7, 1.5, 1.02, 'n').ink(MARBLE, S.chalk).box(0, 8.3, 0.7, 9.9, 0.3, 1.9, 1, 'n');
    } else b.ink(0x15171a, S.smooth).quad([-2.6, 0, 0.06], [2.6, 0, 0.06], [2.6, 7, 0.06], [-2.6, 7, 0.06]);
    b.pop();
  }
  b.pop();
  yield;
  // ---- roofs: low copper vaults behind the balustrades ----
  vault(b, -51.6, -8, 0, 7, T2 - 0.2, 3.1);
  vault(b, 9.4, 18, 0, 7, T2 - 0.2, 3.1);
  vault(b, 18, 31.6, 0, 4.8, T2 - 0.3, 1.8);
  for (const s of [-1, 1])
    (b
      .push()
      .move(1, 0, 0)
      .turn(-s * H),
      vault(b, 8, 16.4, 0, 7, T2 - 0.2, 3.1),
      b.pop());
  yield;
  // half-domes over the apses, each behind its gable wall
  halfDome(b, -51.6, 0, Math.PI, 7.3);
  halfDome(b, 1, 17, -H, 6.5);
  halfDome(b, 1, -17, H, 6.5);
  yield;
  // the little round pavilions with their own domes
  for (const s of [-1, 1]) {
    b.push().move(-37.3, 0, s * 13.4);
    small(b, 5.1, T1 + 0.3, 4.4);
    b.pop();
  }
  yield;
  // the oval dome over the front
  b.push().move(37.8, 0, 0).size(1, 1, 1.38);
  round(b, 5.5, T2 - 0.4, 2.6, 5, fine ? 12 : 0, 0.9);
  b.pop();
  // ---- the great dome ----
  great(b);
  yield;
  front(b);
  yield;
  forecourt(b);
}
function vault(b, x0, x1, z, r, y, h) {
  const n = b.fine ? 12 : 4,
    P = Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * 2 - 1;
      return [z - t * r, y + h * (1 - Math.pow(Math.abs(t), 2.2))];
    });
  b.ink(ROOF, S.copper);
  b.sheet(
    (s, t) => {
      const k = t * n,
        i = Math.min(n - 1, Math.floor(k)),
        f = k - i;
      return [mix(x0, x1, s), mix(P[i][1], P[i + 1][1], f), mix(P[i][0], P[i + 1][0], f)];
    },
    1,
    n,
    (s, t) => [mix(x0, x1, s), t * r * 2.2],
  );
  // gable ends
  b.ink(MARBLE, S.chalk);
  for (const [x, d] of [
    [x0, -1],
    [x1, 1],
  ])
    for (let i = 0; i < n; i++) {
      const p = P[i],
        q = P[i + 1],
        a = [x, y, p[0]],
        c = [x, y, q[0]],
        e = [x, q[1], q[0]],
        g = [x, p[1], p[0]];
      d > 0 ? b.quad(a, c, e, g) : b.quad(c, a, g, e);
    }
}
function halfDome(b, x, z, a, r) {
  const n = b.fine ? 24 : 8,
    m = b.fine ? 9 : 3,
    y = T2 + 0.1;
  b.push().move(x, 0, z);
  b.ink(MARBLE, S.chalk).loft(
    [
      [r + 0.1, y - 0.4],
      [r + 0.1, y + 0.5],
      [r - 0.2, y + 0.6],
    ],
    n,
    { arc: [a - H, a + H] },
  );
  b.ink(COPPER, S.copper).loft(
    Array.from({ length: m + 1 }, (_, i) => [Math.cos((i / m) * H) * (r - 0.25), y + 0.55 + Math.sin((i / m) * H) * r * 0.54]),
    n,
    { arc: [a - H, a + H], u: r, along: true },
  );
  b.turn(a);
  // the gable wall that closes it, with a moulded rim
  const k = (q, s = 0.54) =>
    Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * q, y + 0.55 + Math.sin((i / n) * Math.PI) * q * s]);
  b.push().turn(-H).ink(MARBLE, S.chalk);
  b.plate([[-r - 0.5, y - 0.5], [r + 0.5, y - 0.5], ...k(r + 0.45, 0.58)], [], 0.55, -0.35, { rim: true, back: true });
  b.pop();
  b.pop();
}
// a drum with windows and a copper dome with ribs and a small lantern
function round(b, r, y, hd, hc, win, k = 1) {
  const n = b.fine ? 40 : 14,
    m = b.fine ? 12 : 4,
    y1 = y + hd;
  b.ink(MARBLE, S.chalk).loft(
    [
      [r + 0.7, y],
      [r + 0.7, y + 0.5],
      [r + 0.2, y + 0.7],
      [r + 0.2, y1 - 0.5],
      [r + 0.45, y1 - 0.4],
      [r + 0.6, y1 - 0.1],
      [r + 0.6, y1],
      [r + 0.1, y1 + 0.15],
    ],
    n,
  );
  if (win && b.fine)
    b.round(win, () => {
      b.push()
        .move(r + 0.18, 0, 0)
        .turn(H)
        .ink(MARBLE, S.chalk);
      const w = 0.95,
        c = (q) => circle(q, 14, 0, (y + 0.7 + y1 - 0.5) / 2);
      b.plate(c(w * 0.62), [c(w * 0.42)], 0.16, 0, { rim: true })
        .ink(0x20272c, S.glass)
        .shine(WARM)
        .plate(c(w * 0.45), [], 0.03, 0)
        .shine(null);
      b.pop();
    });
  const D = Array.from({ length: m + 1 }, (_, i) => [
    Math.max(0.5, Math.cos((i / m) * H) * r),
    y1 + 0.1 + Math.sin((i / m) * H) * hc * k,
  ]);
  b.ink(COPPER, S.copper).loft(D, n, { u: r, along: true });
  if (b.fine) {
    b.ink(0x5c6054, S.steel);
    b.round(12, () =>
      b.tube(
        D.map(([q, h]) => [q + 0.05, h, 0]),
        0.09,
        5,
      ),
    );
  }
  const t = y1 + hc * k;
  b.ink(COPPER, S.copper).loft(
    [
      [0.8, t - 0.1],
      [0.8, t + 0.35],
      [0.45, t + 0.5],
      [0.42, t + 1.2],
      [0.62, t + 1.35],
      [0.3, t + 1.9],
      [0.08, t + 2.2],
      [0.05, t + 3],
    ],
    b.fine ? 12 : 5,
  );
}
function small(b, r, y, hd) {
  round(b, r - 0.3, y, hd - 1.2, r * 0.92, 10);
}
function great(b) {
  const fine = b.fine,
    n = fine ? 64 : 20,
    y = T2 - 0.4;
  b.push().move(1, 0, 0);
  // square base with cut corners, then the drum: sixteen windows between pairs of columns
  b.ink(MARBLE, S.marble).mould(
    [
      [-8.8, -6],
      [-6, -8.8],
      [6, -8.8],
      [8.8, -6],
      [8.8, 6],
      [6, 8.8],
      [-6, 8.8],
      [-8.8, 6],
    ],
    [
      [0, 0],
      [0, 3],
      [0.35, 3.15],
      [0.35, 3.5],
      [-0.9, 3.7],
    ],
    { closed: true, y },
  );
  const y0 = y + 3.7,
    y1 = y0 + 8.6,
    r = 7.7;
  b.ink(MARBLE, S.chalk).loft(
    [
      [8.9, y0 - 0.2],
      [8.9, y0 + 0.5],
      [8.5, y0 + 0.7],
      [8.5, y0 + 1.1],
      [r, y0 + 1.1],
    ],
    n,
  );
  b.ink(MARBLE, S.marble).loft(
    [
      [r, y0 + 1],
      [r, y1],
    ],
    n,
  );
  if (fine) {
    const N = 16;
    b.round(N, () => {
      b.push()
        .move(r - 0.02, 0, 0)
        .turn(H);
      b.ink(MARBLE, S.chalk).plate(arch(0, 1.85, y0 + 1.5, y0 + 5.4, 10), [arch(0, 1.25, y0 + 1.7, y0 + 5.4, 10)], 0.3, 0, {
        rim: true,
      });
      b.ink(0x20272c, S.glass)
        .shine(WARM.map((v) => v * 1.3))
        .plate(arch(0, 1.3, y0 + 1.6, y0 + 5.4, 10), [], 0.1, 0)
        .shine(null);
      b.ink(0x8d7a52, S.steel)
        .box(0, y0 + 1.7, 0.13, 0.08, 4.3, 0.06, 1, 'nbt')
        .box(0, y0 + 5.3, 0.13, 1.25, 0.09, 0.06, 1, 'newb')
        .box(0, y0 + 3.4, 0.13, 1.25, 0.08, 0.06, 1, 'newb');
      b.pop();
    });
    // columns
    b.round(
      N * 2,
      (i) => {
        b.push()
          .turn((i % 2 ? -1 : 1) * 0.045)
          .move(8.25, 0, 0);
        b.ink(MARBLE, S.chalk).loft(
          [
            [0.38, y0 + 1.1],
            [0.38, y0 + 1.35],
            [0.27, y0 + 1.5],
            [0.29, y0 + 3.5],
            [0.24, y0 + 6.7],
            [0.38, y0 + 7.2],
            [0.42, y0 + 7.3],
          ],
          10,
        );
        b.pop();
      },
      Math.PI / 32,
    );
  } else {
    b.ink(0x2c3338, S.glass).shine(WARM);
    b.round(16, () =>
      b.quad([r + 0.05, y0 + 1.7, 0.65], [r + 0.05, y0 + 1.7, -0.65], [r + 0.05, y0 + 5.9, -0.65], [r + 0.05, y0 + 5.9, 0.65]),
    );
    b.shine(null);
  }
  b.ink(MARBLE, S.chalk).loft(
    [
      [r, y1 - 1.35],
      [8.6, y1 - 1.3],
      [8.6, y1 - 0.55],
      [8.95, y1 - 0.45],
      [9.15, y1 - 0.1],
      [9.15, y1 + 0.05],
      [8.2, y1 + 0.2],
      [8.2, y1 + 1.2],
      [8.35, y1 + 1.3],
      [8.35, y1 + 1.45],
      [7.6, y1 + 1.6],
    ],
    n,
  );
  // the dome: seams, sixteen ribs, a ring of round dormers
  const m = fine ? 18 : 6,
    yd = y1 + 1.5,
    D = Array.from({ length: m + 1 }, (_, i) => {
      const a = (i / m) * H * 0.93;
      return [Math.cos(a) * 7.65, yd + Math.sin(a) * 7.9];
    });
  b.ink(COPPER, S.copper).loft(D, n, { u: 7.65, along: true });
  if (fine) {
    b.ink(0x5c6054, S.steel);
    b.round(16, () =>
      b.tube(
        D.map(([q, h]) => [q + 0.06, h, 0]),
        0.14,
        5,
      ),
    );
    b.round(
      8,
      () => {
        b.push()
          .move(6.95, yd + 3.2, 0)
          .turn(H);
        b.ink(COPPER, S.steel)
          .plate(circle(0.72, 14), [circle(0.46, 14)], 0.55, -0.5, { rim: true })
          .ink(0x20272c, S.glass)
          .shine(WARM)
          .plate(circle(0.5, 14), [], 0.3, 0)
          .shine(null);
        b.pop();
      },
      Math.PI / 16,
    );
  }
  const t = yd + 7.8;
  b.ink(MARBLE, S.chalk).loft(
    [
      [1.7, t - 0.3],
      [1.75, t + 0.2],
      [1.35, t + 0.35],
    ],
    fine ? 24 : 8,
  );
  if (fine) {
    b.round(8, () =>
      b
        .push()
        .move(1.12, 0, 0)
        .loft(
          [
            [0.15, t + 0.3],
            [0.12, t + 0.5],
            [0.12, t + 2.1],
            [0.18, t + 2.3],
          ],
          6,
        )
        .pop(),
    );
    b.ink(0x20272c, S.glass)
      .shine([2.6, 1.7, 0.8])
      .loft(
        [
          [0.8, t + 0.3],
          [0.8, t + 2.3],
        ],
        12,
      )
      .shine(null);
  } else
    b.ink(MARBLE, S.chalk).loft(
      [
        [1.1, t + 0.3],
        [1.1, t + 2.3],
      ],
      6,
    );
  b.ink(COPPER, S.copper).loft(
    [
      [1.45, t + 2.25],
      [1.5, t + 2.5],
      [1.2, t + 2.7],
      [1.05, t + 3.2],
      [0.6, t + 3.8],
      [0.22, t + 4.2],
      [0.3, t + 4.45],
      [0.1, t + 4.8],
      [0.06, t + 6.4],
      [0, t + 6.6],
    ],
    fine ? 16 : 6,
  );
  b.pop();
}
// arched doorway: two panelled leaves of dark wood, a glazed fan above them, a moulded frame
function door(b, x, y, w, head, z) {
  const r = w / 2;
  b.ink(0x20272c, S.glass)
    .shine([0.9, 0.6, 0.3])
    .plate(arch(x, w, head, head, 12), [], z + 0.02, z);
  b.shine(null).ink(0x3a2415, S.smooth);
  b.quad([x - r, y, z], [x + r, y, z], [x + r, head, z], [x - r, head, z]);
  b.sides((s) => {
    for (const [lo, hi] of [
      [0.3, 1.1],
      [1.35, 2.75],
      [3, 4.05],
    ])
      b.ink(0x3a2415, S.smooth)
        .box(x + s * r * 0.5, y + lo, z, r * 0.72, hi - lo, 0.16, 1)
        .ink(0x4a2f1d, S.smooth)
        .box(x + s * r * 0.5, y + lo + 0.13, z + 0.02, r * 0.72 - 0.26, hi - lo - 0.26, 0.2, 1);
    b.ink(0xb08a3e, S.gold).box(x + s * 0.12, y + 1.05, z + 0.12, 0.06, 0.42, 0.08, 1, '');
  });
  b.ink(0x2c1c10, S.smooth).box(x, y, z + 0.06, 0.07, head - y, 0.1, 1);
  b.box(x, head - 0.12, z + 0.05, w, 0.24, 0.2, 1, '');
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    b.beam([x, head, z + 0.05], [x + Math.cos(a) * r, head + Math.sin(a) * r, z + 0.05], 0.07, 0.07);
  }
  b.ink(MARBLE, S.chalk).plate(arch(x, w + 0.8, y, head, 12), [arch(x, w, y + 0.01, head, 12)], z + 0.22, z, { rim: true });
}
// the south-eastern front: steps, three tall arches between columns, a balcony above
function front(b) {
  b.push().move(45.6, 0, 0).turn(-0).turn(0);
  b.ink(0xdcd6c8, S.granite);
  for (let i = 0; i < 7; i++) b.box(3.4 - i * 0.24, i * 0.17, 0, 7.4 - i * 0.62, 0.17, 19 - i * 0.7, 1, 'bw');
  if (!b.fine) return b.pop();
  b.push()
    .move(0, 0, 0)
    .turn(-H + Math.PI);
  // x now runs along the front as seen from outside
  b.ink(MARBLE, S.marble);
  const A = [-5.4, 0, 5.4].map((x) => arch(x, 3.1, 1.21, 5.6, 12));
  b.plate(box2(-9.4, 1.2, 9.4, 8.6), A, 2.6, 1.9, { rim: true });
  for (const x of [-5.4, 0, 5.4]) door(b, x, 1.21, 3, 5.5, 0.35);
  b.ink(MARBLE, S.chalk);
  for (const x of [-8.4, -2.7, 2.7, 8.4])
    for (const d of [-0.5, 0.5])
      b.push()
        .move(x + d, 0, 3.1)
        .loft(
          [
            [0.44, 1.2],
            [0.44, 1.5],
            [0.33, 1.7],
            [0.35, 3.6],
            [0.3, 7.1],
            [0.35, 7.14],
            [0.35, 7.22],
            [0.3, 7.25],
            [0.33, 7.45],
            [0.42, 7.68],
            [0.5, 7.72],
            [0.5, 7.95],
          ],
          14,
        )
        .pop();
  b.box(0, 7.95, 2.4, 19.6, 0.75, 2.4, 1, 'n').box(0, 8.7, 2.45, 20.2, 0.3, 2.9, 1, 'n');
  b.pop().pop();
}
// ---- drives, lawns and lamps, as they lie on the map ----
// plan metres to the frame of the hall
const plan = ([e, n]) => {
  const x = e - at[0],
    y = n - at[1],
    c = Math.cos(ang),
    s = Math.sin(ang);
  return [x * c + y * s, x * s - y * c - Z0];
};
// from the frame of the hall to the ground of the park: a line from the map
const line = (P) => P.map(plan);
function forecourt(b) {
  const GRASS = 0x4b5b2e,
    KERB = 0xc4bba8,
    fine = b.fine;
  for (const L of LAWNS) {
    const P = line(fine ? L : L.filter((_, i) => i % 3 === 0));
    if (fine)
      b.ink(KERB, S.concrete).mould(
        P,
        [
          [0, 0],
          [0, 0.2],
          [-0.3, 0.2],
        ],
        { closed: true },
      );
    b.ink(GRASS, S.grass).floor(P, 0.19);
  }
  // clipped hedges round the square lawn before the front, open in the middle of every side
  const Q = line([
    [-1842.5, 2990],
    [-1866.2, 2935.3],
    [-1803, 2906.5],
    [-1777.5, 2962],
  ]);
  b.ink(0x33521f, S.hedge);
  Q.forEach((p, i) => {
    const q = Q[(i + 1) % 4],
      o = Q[(i + 3) % 4],
      to = (t, k) => [p[0] + (k[0] - p[0]) * t, p[1] + (k[1] - p[1]) * t];
    b.mould(
      [to(0.45, o), p, to(0.45, q)],
      fine
        ? [
            [0.6, 0.15],
            [0.65, 1.05],
            [0.5, 1.2],
            [-0.5, 1.2],
            [-0.65, 1.05],
            [-0.6, 0.15],
          ]
        : [
            [0.6, 0.15],
            [0.5, 1.2],
            [-0.5, 1.2],
            [-0.6, 0.15],
          ],
      { ends: true },
    );
  });
  for (const [x, y] of LAMPS) {
    const [u, v] = plan([x, y]);
    b.small((t) => t.put(lampOf(), u, 0.2, v, { a: x + y }));
    b.halo(u, 4, v, 0.42);
  }
  if (!fine) return;
  // fence towards the square: white piers, iron bars between them, the drive passes through
  for (const [p, q] of [
    [
      [-1978.5, 2892.5],
      [-1964.6, 2885.2],
    ],
    [
      [-1957.4, 2881.6],
      [-1915, 2860],
    ],
  ]) {
    const [a, c] = line([p, q]),
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      n = Math.round(L / 3.6);
    b.push().frame(
      [a[0], 0, a[1]],
      [(c[0] - a[0]) / L, 0, (c[1] - a[1]) / L],
      [0, 1, 0],
      [-(c[1] - a[1]) / L, 0, (c[0] - a[0]) / L],
    );
    b.ink(MARBLE, S.chalk).box(L / 2, 0, 0, L, 0.55, 0.4, 1);
    b.ink(0x2f3a33, S.rail).quad([0, 0.55, 0], [L, 0.55, 0], [L, 1.9, 0], [0, 1.9, 0]);
    b.ink(0x2f3a33, S.steel).box(L / 2, 1.86, 0, L, 0.07, 0.07, 1, '');
    b.ink(MARBLE, S.chalk);
    for (let i = 0; i <= n; i++) {
      const x = (i * L) / n,
        big = i === 0 || i === n ? 1.5 : 1;
      b.box(x, 0, 0, 0.5 * big, 2.1 * big, 0.5 * big, 1).box(x, 2.1 * big, 0, 0.68 * big, 0.14, 0.68 * big, 1, '');
      b.push()
        .move(x, 2.1 * big + 0.14, 0)
        .loft(
          [
            [0.1 * big, 0],
            [0.24 * big, 0.2 * big],
            [0.2 * big, 0.38 * big],
            [0, 0.5 * big],
          ],
          8,
        )
        .pop();
    }
    b.pop();
  }
  // bay trees along the walls and on both sides of the front steps
  b.small((t) => {
    for (const s of [-1, 1]) {
      for (const x of [-44, -38, -32, -26, -20, 24, 29.5]) t.put(bay(), x, 0, s * 16.6);
      for (const x of [50.5, 53.5, 56.5]) t.put(bay(), x, 0, s * 9.5);
    }
  });
}
let post;
const lampOf = () =>
  (post ??= stamp((b) => {
    // a cast candelabrum with three globes
    b.ink(0x2f3a33, S.steel).loft(
      [
        [0.32, 0],
        [0.32, 0.3],
        [0.18, 0.5],
        [0.12, 1],
        [0.08, 3.5],
        [0.14, 3.65],
        [0.05, 3.8],
      ],
      8,
    );
    b.round(2, () =>
      b.tube(
        [
          [0, 3.4, 0],
          [0.45, 3.35, 0],
          [0.62, 3.6, 0],
        ],
        0.04,
        5,
      ),
    );
    b.ink(0xfff4e2, S.lamp).shine([3.6, 2.5, 1.4]);
    for (const [x, y] of [
      [0, 4],
      [0.62, 3.78],
      [-0.62, 3.78],
    ])
      b.push()
        .move(x, y, 0)
        .loft(
          [
            [0.05, -0.16],
            [0.18, 0],
            [0.18, 0.1],
            [0.06, 0.24],
          ],
          8,
        )
        .pop();
    b.shine(null);
  }));
