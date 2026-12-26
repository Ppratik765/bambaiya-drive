// Victory Monument: five bayonets joined back to back into one obelisk of 50 metres, five groups in bronze round its drum, a wide round
// platform on an oval lawn in the middle of the traffic, and the elevated walkway that follows the Skytrain round the circus.
import { S, mix, circle } from './mason.js';
import { bronze } from './figures.js';
import { Path, sweep, along, railing } from './span.js';
const STONE = 0xc9c2b4,
  PALE = 0xdcd6ca,
  BRONZE = 0x5a4326,
  WARM = [1, 0.8, 0.56],
  TAU = Math.PI * 2;
const at = [807.5, 2260];
// distance from the middle to the kerb of the circus, every 15 degrees counter-clockwise from east
const KERB = [
  51, 54.7, 60.2, 62.1, 61.2, 59.4, 56.2, 53.1, 50, 47.8, 47.3, 47.4, 49.3, 53.2, 60, 62.1, 62.4, 59.6, 57.9, 54.8, 50.9, 49.1,
  48.5, 48.8,
];
const oval = (inset, n = 72) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 24,
      k = Math.floor(t),
      f = t - k,
      q = (j) => KERB[(k + j + 24) % 24],
      r =
        q(0) +
        0.5 * f * (q(1) - q(-1) + f * (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2) + f * (3 * (q(0) - q(1)) + q(2) - q(-1)))) -
        inset,
      a = (t / 24) * TAU;
    return [Math.cos(a) * r - 1.5, -Math.sin(a) * r];
  });
// the bundle of blades: five edges pointing outwards, hollows between them
const star = (R, k) => {
  const P = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU,
      q = (d, r) => P.push([Math.cos(a + d) * r, Math.sin(a + d) * r]);
    q(-Math.PI / 5, R * k);
    q(-0.34, R * 0.62);
    q(-0.24, R * 0.8);
    q(0, R);
    q(0.24, R * 0.8);
    q(0.34, R * 0.62);
  }
  return P;
};
export function* victory(b) {
  const fine = b.fine;
  b.at(at[0], at[1], 0, 0);
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    b.flood(c * 13, 1.2, s * 13, 1.15, 11, WARM);
    b.flood(c * 7.4, 6.2, s * 7.4, 1.25, 11, WARM);
    b.flood(c * 24, 1.0, s * 24, 0.5, 9, WARM);
  }
  for (let i = 0; i < 5; i++)
    b.flood(Math.cos((i / 5) * TAU + 0.3) * 30, 14, Math.sin((i / 5) * TAU + 0.3) * 30, 0.3, 16, [1, 0.86, 0.68]);
  // ---- platform ----
  const n = fine ? 80 : 28;
  b.ink(STONE, S.granite).loft(
    [
      [24.7, 0],
      [24.7, 0.22],
      [24.2, 0.22],
      [24.2, 0.44],
      [23.7, 0.44],
      [23.7, 0.66],
      [23.2, 0.66],
      [23.2, 0.88],
    ],
    n,
  );
  for (const [r1, r0, c] of [
    [23.2, 20.6, 0xb4a994],
    [20.6, 19.9, 0x7d6f5c],
    [19.9, 13.8, 0xcac0ac],
    [13.8, 13.2, 0x7d6f5c],
    [13.2, 11.4, 0xb4a994],
  ])
    b.ink(c, S.paving).loft(
      [
        [r1, 0.88],
        [r0, 0.88],
      ],
      n,
      { u: r1 },
    );
  b.ink(STONE, S.granite).loft(
    [
      [11.4, 0.88],
      [11.4, 1.1],
      [10.9, 1.1],
      [10.9, 1.32],
      [10.4, 1.32],
      [10.4, 1.54],
      [9.9, 1.54],
      [9.9, 1.76],
      [8.6, 1.76],
    ],
    n,
  );
  // the drum with its tablets of names, and a cornice to stand on
  b.ink(PALE, S.marble).loft(
    [
      [8.6, 1.7],
      [8.6, 2.1],
      [8.3, 2.3],
      [8.3, 5],
      [8.45, 5.1],
      [8.75, 5.35],
      [8.75, 5.65],
      [8.2, 5.75],
      [3, 5.75],
    ],
    fine ? 60 : 20,
  );
  if (fine) {
    b.ink(BRONZE, S.bronze);
    b.round(15, () => b.quad([8.34, 2.6, 0.95], [8.34, 2.6, -0.95], [8.34, 4.7, -0.95], [8.34, 4.7, 0.95]), 0.21);
    b.ink(PALE, S.chalk).round(15, () => b.box(8.36, 2.3, 0, 0.3, 2.75, 0.42, 1, 'bw'));
  }
  yield;
  // ---- five bayonets ----
  const Y = [
      [5.7, 3.25, 0.72],
      [8, 3.2, 0.72],
      [8, 3.55, 0.74],
      [8.7, 3.55, 0.74],
      [8.7, 3.1, 0.6],
      [9.2, 3.0, 0.42],
      [14, 2.86, 0.4],
      [24, 2.6, 0.4],
      [34, 2.36, 0.4],
      [42, 2.14, 0.4],
      [44.5, 1.9, 0.42],
      [47, 1.4, 0.46],
      [49, 0.75, 0.55],
      [50.4, 0.04, 0.6],
    ],
    Q = fine ? Y : [Y[0], Y[2], Y[4], Y[9], Y[11], Y[13]];
  b.ink(PALE, S.granite);
  const P = star(1, 1);
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    let v = 0;
    for (let k = 0; k + 1 < Q.length; k++) {
      const [y0, r0, h0] = Q[k],
        [y1, r1, h1] = Q[k + 1],
        A = star(r0, h0),
        B = star(r1, h1),
        l = Math.hypot(A[i][0] - A[j][0], A[i][1] - A[j][1]);
      if (Math.hypot(y1 - y0, r1 - r0) < 0.01) continue;
      // star() runs clockwise seen from above, so take each side backwards
      b.quad(
        [A[j][0], y0, A[j][1]],
        [A[i][0], y0, A[i][1]],
        [B[i][0], y1, B[i][1]],
        [B[j][0], y1, B[j][1]],
        [
          [0, y0],
          [l, y0],
          [l, y1],
          [0, y1],
        ],
      );
      v += y1 - y0;
    }
  }
  if (fine) {
    // guards and rivets at the hilts, and thin bright edges to the blades
    b.ink(0xb7ad9a, S.chalk);
    b.round(5, () => b.box(3.42, 7.95, 0, 0.7, 0.8, 0.9, 1, '').box(3.35, 6.4, 0, 0.3, 1.3, 0.55, 1, 'w'));
    b.ink(0xefeae0, S.chalk);
    b.round(5, () =>
      b.tube(
        Y.slice(5).map(([y, r]) => [r + 0.01, y, 0]),
        0.06,
        4,
      ),
    );
  }
  b.ink(0xffffff, S.beacon).loft(
    [
      [0.12, 50.3],
      [0.16, 50.5],
      [0, 50.8],
    ],
    5,
  );
  yield;
  // ---- the five groups between the hilts ----
  b.round(
    5,
    (i) => {
      b.push().move(5.6, 5.75, 0);
      b.ink(PALE, S.chalk).box(0, 0, 0, 2.6, 0.7, 2.9, 0.94);
      if (fine) b.put(bronze(i, BRONZE), 0.1, 0.7, 0);
      else
        b.ink(BRONZE, S.bronze).loft(
          [
            [0.9, 0.7],
            [0.7, 2.6],
            [0.85, 3.8],
            [0.35, 4.3],
            [0.3, 5],
          ],
          5,
        );
      b.pop();
    },
    Math.PI / 5,
  );
  // low hedges on the platform and lamps between them
  if (fine) {
    b.ink(0x33551f, S.hedge);
    for (let i = 0; i < 5; i++)
      b.loft(
        [
          [19.2, 0.88],
          [19.15, 1.65],
          [18.0, 1.65],
          [17.95, 0.88],
        ],
        14,
        { arc: [(i / 5) * TAU + 0.28, (i / 5) * TAU + 0.98], ends: true },
      );
    b.round(5, () =>
      b
        .push()
        .move(18.6, 0.88, 0)
        .ink(STONE, S.granite)
        .box(0, 0, 0, 1.6, 0.9, 1.6, 0.9)
        .ink(0x4a4438, S.steel)
        .loft(
          [
            [0.3, 0.9],
            [0.18, 1.2],
            [0.12, 5],
          ],
          8,
        )
        .ink(0xfff1dc, S.lamp)
        .shine([4, 3, 1.9])
        .loft(
          [
            [0.12, 5],
            [0.42, 5.3],
            [0.42, 5.7],
            [0.1, 6],
          ],
          10,
        )
        .shine(null)
        .pop(),
    );
  }
  for (let i = 0; i < 5; i++) b.halo(Math.cos((i / 5) * TAU) * 18.6, 6.4, Math.sin((i / 5) * TAU) * 18.6, 0.6);
  yield;
  lawns(b);
  yield;
  walkway(b);
}
function lawns(b) {
  const fine = b.fine,
    n = fine ? 96 : 36;
  const rim = oval(1.7, n);
  b.ink(0xc9c2b2, S.concrete).mould(
    rim,
    [
      [0, 0],
      [0, 0.28],
      [-0.4, 0.28],
    ],
    { closed: true },
  );
  b.ink(0x46592b, S.grass).floor(rim, 0.24, [circle(24.6, fine ? 48 : 20)]);
  // two paved ways lead over the lawn, along the long axis
  b.ink(0xb9ae98, S.paving);
  for (const s of [1, -1]) {
    b.push().turn(s > 0 ? 1.25 : 1.25 + Math.PI);
    const g = (x, z) => [x, 0.28, z];
    b.quad(g(24, 4), g(44, 4), g(44, -4), g(24, -4), [
      [24, -4],
      [44, -4],
      [44, 4],
      [24, 4],
    ]);
    b.pop();
  }
  // clipped hedges in a stepped line, as on the map
  const Hd = [
    [9, -50],
    [15, -49],
    [18, -42],
    [28, -37.5],
    [36, -38],
    [39, -32],
    [39.5, -18],
  ];
  b.ink(0x2f5220, S.hedge);
  for (const s of [1, -1]) {
    const P = Hd.map(([x, z]) => [x * s, z * s]);
    b.mould(
      P,
      fine
        ? [
            [0.6, 0],
            [0.62, 0.95],
            [0.5, 1.1],
            [-0.5, 1.1],
            [-0.62, 0.95],
            [-0.6, 0],
          ]
        : [
            [0.6, 0],
            [0.5, 1.1],
            [-0.5, 1.1],
            [-0.6, 0],
          ],
      { y: 0.2, ends: true },
    );
    if (!fine) continue;
    b.ink(0xb0563c, S.hedge)
      .mould(
        P,
        [
          [-0.7, 0],
          [-0.75, 0.45],
          [-1.9, 0.45],
          [-2, 0],
        ],
        { y: 0.2, ends: true },
      )
      .ink(0x2f5220, S.hedge);
  }
}
// covered footway on its own columns, tucked under the inner side of the railway, with arms over the four avenues
function walkway(b) {
  const fine = b.fine,
    h = 6.4,
    main = [
      [741, 2146],
      [762, 2152],
      [790, 2163],
      [820, 2172],
      [850, 2184],
      [872, 2200],
      [886, 2222],
      [892, 2250],
      [890, 2284],
      [884, 2320],
      [879, 2350],
      [874, 2377],
    ],
    arms = [
      [
        [741, 2146],
        [728, 2156],
        [716, 2163],
      ],
      [
        [874, 2377],
        [858, 2374],
        [838, 2377],
      ],
      [
        [886, 2222],
        [906, 2212],
        [921, 2204],
      ],
      [
        [874, 2377],
        [866, 2392],
      ],
      [
        [694, 2288],
        [704, 2306],
        [713, 2324],
      ],
    ];
  [main, ...arms].forEach((L, k) => {
    const p = new Path(round(L).map(([x, y]) => [x, y, h])),
      s1 = p.len;
    b.ink(0xb8b2a6, S.concrete).shade(0.95);
    sweep(
      b,
      p,
      0,
      s1,
      fine
        ? [
            [-2, 0],
            [2, 0],
            [2.1, -0.15],
            [2.1, -0.75],
            [1.2, -0.95],
            [-1.2, -0.95],
            [-2.1, -0.75],
            [-2.1, -0.15],
          ]
        : [
            [-2, 0],
            [2, 0],
            [1.8, -0.9],
            [-1.8, -0.9],
          ],
      { closed: true, caps: fine, step: fine ? 0 : 14 },
    );
    b.shade(1);
    if (fine) {
      for (const u of [-1.95, 1.95]) railing(b, p, 0, s1, u, 0, 1.15, 0x8b9296);
      // light curved roof on slim posts, with a line of light below
      b.ink(0x9fa8a6, S.lead);
      sweep(
        b,
        p,
        0.2,
        s1 - 0.2,
        [
          [-2.4, 2.75],
          [-1.3, 3.15],
          [0, 3.28],
          [1.3, 3.15],
          [2.4, 2.75],
        ],
        {},
      );
      b.ink(0xf2ead8, S.led).shine([2.2, 1.9, 1.5]);
      sweep(
        b,
        p,
        0.4,
        s1 - 0.4,
        [
          [0.09, 3.2],
          [-0.09, 3.2],
        ],
        {},
      );
      b.shine(null).ink(0x7d8488, S.steel);
      along(b, p, 1, s1 - 1, 5.5, () =>
        b
          .box(0, 0, 1.95, 0.12, 2.9, 0.12, 1)
          .box(0, 0, -1.95, 0.12, 2.9, 0.12, 1)
          .beam([0, 2.85, -2.2], [0, 2.85, 2.2], 0.1, 0.16),
      );
    } else
      (b.ink(0x9fa8a6, S.lead),
        sweep(
          b,
          p,
          0,
          s1,
          [
            [-2.4, 2.75],
            [0, 3.28],
            [2.4, 2.75],
          ],
          { step: 14 },
        ));
    b.ink(0xaaa396, S.concrete);
    along(b, p, k ? 2 : 4, s1 - (k ? 2 : 4), 20, () =>
      b.loft(
        [
          [0.55, -h],
          [0.5, -1.6],
          [1.3, -0.9],
        ],
        fine ? 12 : 3,
      ),
    );
    if (k) {
      // stairs down at the free end
      const e = p.at(s1);
      b.push().at(e.x, e.y, e.ang, 0);
      b.ink(0xb8b2a6, S.concrete);
      if (fine) for (let i = 0; i < 20; i++) b.box(0.3 + i * 0.42, 0, 0, 0.44, h - i * (h / 20), 2.4, 1);
      else
        b.quad([0, 0, 1.2], [8.6, 0, 1.2], [8.6, 0, 1.2], [0, h, 1.2])
          .quad([8.6, 0, -1.2], [0, 0, -1.2], [0, h, -1.2], [8.6, 0, -1.2])
          .quad([0, h, 1.2], [8.6, 0, 1.2], [8.6, 0, -1.2], [0, h, -1.2]);
      b.pop();
    }
  });
}
// rounds off the corners of a line
function round(P, n = 2) {
  for (let k = 0; k < n; k++) {
    const Q = [P[0]];
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, c] = [P[i], P[i + 1]];
      if (i) Q.push([mix(a[0], c[0], 0.22), mix(a[1], c[1], 0.22)]);
      if (i + 2 < P.length) Q.push([mix(a[0], c[0], 0.78), mix(a[1], c[1], 0.78)]);
    }
    Q.push(P[P.length - 1]);
    P = Q;
  }
  return P;
}
