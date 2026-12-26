// The market measured off the aerial photograph. Every block has a frame of its own: u runs along its sheds, v to the left of that.
// A shed is seven metres wide: an alley down the middle under a raised vent, stalls on both sides, a gutter to the next shed.
// Wider alleys cross the sheds every twenty-odd metres, each under its own coloured roof caps, one cap to a shed.
export const DEG = Math.PI / 180;
export const frame = (x, y, deg) => {
  const a = deg * DEG,
    c = Math.cos(a),
    s = Math.sin(a),
    f = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  f.a = a;
  f.back = (e, n) => [(e - x) * c + (n - y) * s, -(e - x) * s + (n - y) * c];
  return f;
};
export const PITCH = 7;
// value at x on a line through [[x, y], ...]
export const along = (L, x) => {
  for (let i = 1; i < L.length; i++)
    if (x <= L[i][0] || i === L.length - 1) {
      const t = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
      return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t;
    }
};
const all = (n) => Array.from({ length: n }, (_, i) => i);
// rows: middle of each shed, with its two ends. caps: [u, width, sheds it covers]. lanes: narrow open gaps under strips of canvas [u, sheds].
// lean: low roofs outside the last sheds [side, width, end u's]
export const W = frame(2085, 6110, 60.6),
  C = frame(2010, 6018, 3),
  B = frame(2222, 6300, 95);
export const BLOCKS = [
  {
    name: 'west',
    f: W,
    rows: [
      [29, -49, 262], [22, -54, 252.5], [15, -58.5, 243], [8, -62, 233], [1, -65.5, 223], [-6, -69.5, 213.5], [-13, -74.5, 202], // beside the canopies
      [-20, 153.5, 193.5], [-27, 153.5, 184.5], [-34, 153.5, 174], [-41, 153.5, 163], // beyond their end
    ], // prettier-ignore
    caps: [
      [-39.3, 7, all(7)],
      [-12.4, 7, all(6)],
      [14.3, 7, all(7)],
      [49.3, 7, all(7)],
      [80.4, 7, all(7)],
      [118.8, 7, [0, 3, 4, 5, 6]],
      [149.8, 6.6, [5]],
      [180.5, 7, all(9)],
      [218.9, 7, all(5)],
    ],
    lanes: [
      [118, [1, 2]],
      [146, [0, 1, 2, 3, 4]],
      [-12.4, [6]],
    ],
    lean: [{ side: 1, w: 3, u: [-48, 266], tone: 0x5a4c44 }],
  },
  {
    name: 'east',
    f: W,
    rows: [[-44, -87, 153], [-51, -91.5, 153], [-58, -94.5, 153], [-65, -99, 153.5], [-72, -104.5, 153.5], [-79, -108.5, 154], [-86, -112, 154.5]], // prettier-ignore
    caps: [
      [-66.3, 7, [2, 3, 4, 5, 6]],
      [-39.7, 7, all(7)],
      [-12.8, 7, all(7)],
      [12.6, 6.4, all(7)],
      [78.7, 7.4, all(7)],
      [117.6, 7.4, all(7)],
    ],
    lanes: [[51.6, all(7)]],
    lean: [{ side: -1, w: 4.4, u: [-112, 150], tone: 0x9a9088 }],
  },
  {
    name: 'south',
    f: C,
    rows: [
      [61, -62, 23.5], [54, -62, 27.5], [47, -62, 31.5], [40, -62, 35.5], [33, -62, 39], [26, -62, 42.5], [19, -62, 46.5],
      [12, -62, -18.5], [5, -62, -18.5], [-2, -62, -18.5],
      [-9, -62, 63], [-16, -62, 67.5], [-23, -62, 72], [-30, -62, 77], [-37, -62, 81.5], [-44, -62, 86], [-51, -62, 91], [-58, -62, 95],
    ], // prettier-ignore
    caps: [
      [-41, 7.2, all(18)],
      [-14.4, 7.2, [0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15, 16, 17]],
      [13, 7.6, [0, 1, 2, 3, 4, 5, 6, 11, 13, 14, 15]],
      [39, 7.4, [10, 11, 12, 13, 14, 15, 16, 17]],
      [65.7, 7.2, [11, 12, 13, 14, 15, 16, 17]],
    ],
    lanes: [[12, [16, 17]]],
    lean: [
      { end: -1, w: 6.6, tone: 0x5e534d }, // low roofs across the western ends
      { side: 1, w: 3, u: [-66, 22], tone: 0x6a605a },
    ],
    // re-roofed in blue-green sheet: shed, from, to
    teal: [[0, -10.6, 9], [1, -10.6, 9], [2, -10.6, 9], [3, -10.6, 9], [4, -10.6, 9], [4, 17, 38]], // prettier-ignore
  },
  {
    name: 'north',
    f: B,
    rows: [[20, -76, 68], [13, -80.5, 77], [6, -84, 81.5], [-1, -86.5, 84]], // prettier-ignore
    caps: [
      [-50.2, 7, all(4)],
      [-24.2, 7, all(4)],
      [2.7, 7.2, all(4)],
      [29.6, 7.2, all(4)],
      [55.8, 7, all(4)],
    ],
    lanes: [],
    lean: [{ side: -1, w: 4.6, u: [-88, 86], tone: 0x8f8a86 }],
  },
  // outside the ring road
  {
    name: 'park side',
    f: frame(2259.5, 6298, 95),
    out: true,
    rows: [[10.6, -82, 83], [4, -82, 83], [-2.6, -82, 83], [-9.2, -78, 80]], // prettier-ignore
    caps: [],
    lanes: [[-57, all(4)], [-30.6, all(4)], [0.4, all(4)], [27.3, all(4)], [54.3, all(4)]], // prettier-ignore
    lean: [],
  },
  {
    name: 'top',
    f: frame(2232, 6432, 95),
    out: true,
    rows: [[23, -29, -13], [16.2, -29, -1], [9.4, -29, 9], [2.6, -29, 11], [-4.2, -29, 11], [-11, -29, 11]], // prettier-ignore
    caps: [],
    lanes: [],
    lean: [],
  },
  {
    name: 'east side',
    f: frame(2243, 6151, 60.6),
    out: true,
    rows: [[7, -43, 22.5], [0.2, -43, 22.5], [-6.6, -42, 22]], // prettier-ignore
    caps: [],
    lanes: [[-25.4, all(3)], [1.2, all(3)]], // prettier-ignore
    lean: [],
  },
  {
    name: 'east side, top',
    f: frame(2255.2, 6170.5, 64),
    out: true,
    rows: [[6.6, 2, 27], [-0.2, 2, 25.5]], // prettier-ignore
    caps: [],
    lanes: [],
    lean: [],
  },
  {
    name: 'corner',
    f: frame(2185, 6040, 60.6),
    out: true,
    rows: [[8.4, -63, -45], [1.6, -62, -46], [8.4, -15, 41], [1.6, -22, 41]], // prettier-ignore
    caps: [],
    lanes: [[21.6, [2, 3]], [-1, [2, 3]]], // prettier-ignore
    lean: [],
  },
  {
    name: 'bend',
    f: frame(2126, 5943, 33),
    out: true,
    rows: [[7, -11, 14], [0.2, -13, 16]], // prettier-ignore
    caps: [],
    lanes: [[1, all(2)]], // prettier-ignore
    lean: [],
  },
  {
    name: 'south side',
    f: frame(2020, 5937, 3),
    out: true,
    rows: [[6.6, -65, 80], [0, -60, -16]], // prettier-ignore
    caps: [[-41.5, 6.6, [0]]],
    lanes: [[-14, [0]], [4, [0]], [31, [0]], [56, [0]]], // prettier-ignore
    lean: [],
  },
  {
    name: 'west side',
    f: frame(1912, 6010, 93),
    out: true,
    rows: [[9.2, 1, 60], [2.4, 1, 60], [-4.4, 1, 60], [-11.2, 1, 60]], // prettier-ignore
    caps: [],
    lanes: [[29.6, all(4), 4.2]], // prettier-ignore
    lean: [],
  },
];
// Cuts a block into its pieces of roof, each between two crossing alleys: { b, r, v, u0, u1, teal }
export function sheds(b) {
  const out = [];
  b.rows.forEach(([v, u0, u1], r) => {
    const cuts = [
      ...b.caps.filter((c) => c[2].includes(r)).map((c) => [c[0] - c[1] / 2 + 0.35, c[0] + c[1] / 2 - 0.35]),
      ...b.lanes.filter((c) => c[1].includes(r)).map((c) => [c[0] - (c[2] ?? 2.2) / 2, c[0] + (c[2] ?? 2.2) / 2]),
    ].sort((p, q) => p[0] - q[0]);
    let u = u0;
    for (const [a, e] of [...cuts, [u1, u1]]) {
      if (a - u > 1.2) out.push({ b, r, v, u0: u, u1: Math.min(a, u1), teal: !!b.teal?.some(([i, p, q]) => i === r && a > p && u < q) }); // prettier-ignore
      u = Math.max(u, e);
    }
  });
  return out;
}
export const caps = (b) => b.caps.flatMap(([u, w, rows]) => rows.map((r) => ({ b, r, u, w, v: b.rows[r][0] })));
