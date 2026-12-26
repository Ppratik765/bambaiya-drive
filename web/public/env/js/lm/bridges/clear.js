// Outlines (plan metres, east and north) whose generated buildings and trees make way for the models here. Read by the workers: numbers only.
export default [
  // Ananta Samakhom Hall and its park; the trees along the ring road stay
  [
    [-1967.9, 2926.7],
    [-1985.1, 2934.7],
    [-1985.2, 2945.6],
    [-1973.1, 2979.3],
    [-1985.3, 2991.5],
    [-1969.6, 3025.1],
    [-1945.3, 3029.7],
    [-1940.3, 3033.8],
    [-1939.3, 3049.5],
    [-1921.2, 3074.8],
    [-1885.2, 3058.1],
    [-1817.7, 3056.1],
    [-1801.4, 3047.6],
    [-1781.2, 3042.1],
    [-1760.6, 3030.7],
    [-1743.4, 3010.8],
    [-1737.0, 2989.9],
    [-1738.5, 2970.1],
    [-1749.0, 2942.4],
    [-1783.9, 2869.1],
    [-1804.0, 2850.5],
    [-1830.1, 2843.5],
    [-1853.4, 2846.6],
    [-1886.9, 2857.8],
    [-1967.1, 2900.8],
  ],
  // Wat Benchamabophit
  [
    [-1864.3, 2407.9],
    [-1762.5, 2363.6],
    [-1732.8, 2432.0],
    [-1834.6, 2476.3],
  ],
  // Victory Monument
  [
    [867.5, 2260.0],
    [864.6, 2278.5],
    [856.0, 2295.3],
    [842.8, 2308.5],
    [826.0, 2317.1],
    [807.5, 2320.0],
    [789.0, 2317.1],
    [772.2, 2308.5],
    [759.0, 2295.3],
    [750.4, 2278.5],
    [747.5, 2260.0],
    [750.4, 2241.5],
    [759.0, 2224.7],
    [772.2, 2211.5],
    [789.0, 2202.9],
    [807.5, 2200.0],
    [826.0, 2202.9],
    [842.8, 2211.5],
    [856.0, 2224.7],
    [864.6, 2241.5],
  ],
  // feet of the Rama VIII pylon
  [
    [-3816.8, 2731.2],
    [-3781.5, 2712.5],
    [-3749.6, 2772.6],
    [-3784.9, 2791.3],
  ],
  // promenade and lawn of the park beside it
  [
    [-3823, 2650],
    [-3797, 2714],
    [-3782, 2722],
    [-3806, 2748],
    [-3826, 2742],
    [-3850, 2724],
    [-3864, 2720],
    [-3868, 2690],
    [-3864, 2658],
  ],
  // pylons of the Memorial Bridge
  [
    [-3597.7, -733.0],
    [-3591.5, -714.0],
    [-3630.0, -701.4],
    [-3636.4, -720.4],
  ],
  [
    [-3548.8, -475.0],
    [-3543.3, -491.5],
    [-3552.8, -494.7],
    [-3558.3, -478.2],
  ],
  [
    [-3527.2, -483.0],
    [-3521.7, -499.5],
    [-3531.2, -502.7],
    [-3536.7, -486.2],
  ],
  // ferry landings on both sides of it
  [
    [-3594.0, -497.0],
    [-3567.0, -505.0],
    [-3573.0, -526.0],
    [-3612.0, -532.0],
    [-3608.0, -515.0],
  ],
  [
    [-3525.0, -520.5],
    [-3484.0, -534.0],
    [-3492.0, -565.0],
    [-3528.0, -556.0],
  ],
  // feet of the Bhumibol pylons
  [
    [861.0, -8526.0],
    [901.0, -8526.0],
    [901.0, -8486.0],
    [861.0, -8486.0],
  ],
  // feet of the Bhumibol pylons
  [
    [878.0, -8200.0],
    [918.0, -8200.0],
    [918.0, -8160.0],
    [878.0, -8160.0],
  ],
  // feet of the Bhumibol pylons
  [
    [933.0, -9111.0],
    [973.0, -9111.0],
    [973.0, -9071.0],
    [933.0, -9071.0],
  ],
  // feet of the Bhumibol pylons
  [
    [1036.0, -9494.0],
    [1076.0, -9494.0],
    [1076.0, -9454.0],
    [1036.0, -9454.0],
  ],
];
// The road decks inside these outlines are modelled here, not generated. The road on the ground and the traffic stay.
export const decks = {
  rama8: [
    [-3947.3, 2818],
    [-3500.3, 2580.9],
    [-3482.5, 2614.5],
    [-3929.5, 2851.6],
  ],
  rama9: [
    [-1576.4, -7273.6],
    [-1070.6, -6603],
    [-1140.8, -6550],
    [-1646.7, -7220.6],
  ],
  kanchana: [
    [494.2, -12510.6],
    [1366.2, -12109.3],
    [1347.8, -12069.4],
    [475.8, -12470.7],
  ],
  bhumibol: [
    [482, -8950],
    [700, -9200],
    [940, -9790],
    [1190, -9790],
    [1190, -8480],
    [990, -7950],
    [860, -7950],
    [840, -8480],
    [640, -8700],
    [482, -8800],
  ],
  memorial: [
    [-3622.9, -772.2],
    [-3539.4, -515.5],
    [-3562.2, -508],
    [-3645.7, -764.8],
  ],
  pokklao: [
    [-3616.4, -857.8],
    [-3368.3, -531.4],
    [-3405, -503.6],
    [-3653.1, -830],
  ],
  taksin: [
    [-2320.5, -2748.4],
    [-1844.2, -2863.2],
    [-1832.9, -2816.5],
    [-2309.3, -2701.8],
  ],
  pinklao: [
    [-4464, 2064],
    [-4083.4, 1574.6],
    [-4051.8, 1599.2],
    [-4432.4, 2088.6],
  ],
  krungthon: [
    [-3257.8, 4088],
    [-2866, 3910.9],
    [-2856.1, 3932.8],
    [-3248, 4109.9],
  ],
  rama3: [
    [-4417.1, -4706.3],
    [-3844.8, -5054.6],
    [-3801.1, -4982.9],
    [-4373.4, -4634.5],
  ],
  rama7: [
    [-1962.4, 7519.1],
    [-1678.1, 7905.8],
    [-1703.9, 7924.8],
    [-1988.2, 7538],
  ],
};
// The road data lies flat over the water where the real bridges climb in an arch, high enough for ships at Rama III. Along each line (plan
// metres) roads rise by up metres; [from, to]: heights in the data between which this takes hold, reach: how far to the side, c: classes of road
const ARCHES = [
  {
    up: 20.5,
    c: [2],
    from: 5,
    to: 7,
    reach: 26,
    P: [
      [-4709, -4514],
      [-4565, -4600],
      [-4483, -4644],
      [-4385, -4685],
      [-4284, -4726],
      [-4187, -4773],
      [-4092, -4827],
      [-4002, -4887],
      [-3917, -4955],
      [-3835, -5026],
      [-3760, -5104],
      [-3673, -5197],
    ],
  },
  {
    up: 7,
    c: [2],
    from: 5,
    to: 7,
    reach: 24,
    P: [
      [-2325, -2724],
      [-1690, -2875],
    ],
  },
  {
    up: 3.6,
    c: [2],
    from: 1.5,
    to: 5,
    reach: 24,
    P: [
      [-1990, 7509],
      [-1670, 7945],
    ],
  },
  {
    up: 2.8,
    c: [3],
    from: 0,
    to: 2.5,
    reach: 14,
    P: [
      [-3631, -760],
      [-3549, -515],
    ],
  },
  {
    up: 2.6,
    c: [2],
    from: 0,
    to: 3,
    reach: 22,
    P: [
      [-3625, -834],
      [-3380, -512],
    ],
  },
  {
    up: 2.5,
    c: [2],
    from: 0,
    to: 3,
    reach: 14,
    P: [
      [-3253, 4098],
      [-2861, 3922],
    ],
  },
].map((a) => {
  const X = a.P.map((p) => p[0]),
    Y = a.P.map((p) => p[1]),
    s = [0];
  for (let i = 1; i < X.length; i++) s.push(s[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]));
  const r = a.reach * 2;
  return { ...a, s, x0: Math.min(...X) - r, x1: Math.max(...X) + r, y0: Math.min(...Y) - r, y1: Math.max(...Y) + r };
});
const soft = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// distance of a place from the line of an arch, and how far along it the nearest point lies
function nearest({ P, s }, x, y) {
  let best = 1e9,
    at = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1],
      l = s[i] - s[i - 1],
      dx = (P[i][0] - ax) / l,
      dy = (P[i][1] - ay) / l,
      t = Math.max(0, Math.min(l, (x - ax) * dx + (y - ay) * dy)),
      d = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (d < best) ((best = d), (at = s[i - 1] + t));
  }
  return [best, at];
}
// height of a road of class c at this place, h: its height in the data
export function arched(x, y, h, c) {
  for (const a of ARCHES) {
    const { up, from, to, reach, s, x0, x1, y0, y1 } = a;
    if (h <= from || x < x0 || x > x1 || y < y0 || y > y1 || !a.c.includes(c)) continue;
    const [best, at] = nearest(a, x, y),
      L = s[s.length - 1];
    return h + up * soft(from, to, h) * (1 - soft(reach * 0.55, reach * 2, best)) * soft(0, 1, (2 * Math.min(at, L - at)) / L);
  }
  return h;
}
// the same for all points of a road { x[], y[], h[], c }; ox, oy: origin of its coordinates
export function arch(L, ox = 0, oy = 0) {
  for (let i = 0; i < L.x.length; i++) L.h[i] = arched(L.x[i] + ox, L.y[i] + oy, L.h[i], L.c);
}
const Z = Object.entries(decks).map(([name, P]) => {
  const X = P.map((p) => p[0]),
    Y = P.map((p) => p[1]);
  return { name, P, x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) };
});
// name of the bridge whose modelled deck covers this place, or null; h: height of the road there
export function decked(x, y, h) {
  if (h < 0.9) return null;
  for (const { name, P, x0, x1, y0, y1 } of Z) {
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    let q = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i],
        [c, d] = P[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) q = !q;
    }
    if (q) return name;
  }
  return null;
}
// Cuts a road { x[], y[], h[], ... } where a modelled deck begins and ends -> [{ name or null, x[], y[], h[] }, ...]; ox, oy: origin of its coordinates
export function pieces(L, ox = 0, oy = 0) {
  const n = L.x.length,
    at = (i) => [L.x[i], L.y[i], L.h[i]],
    // the footpath of Rama III is drawn in the data as a road of its own, ten metres out over the water: it belongs to the deck
    foot = L.c === 6 && L.h.some((h) => h > 5),
    test = (p) => (foot && nearest(ARCHES[0], p[0] + ox, p[1] + oy)[0] < 40 ? 'rama3' : decked(p[0] + ox, p[1] + oy, p[2]));
  let any = false;
  for (let i = 0; i < n && !any; i++)
    any =
      foot ||
      Z.some((z) => L.x[i] + ox > z.x0 - 60 && L.x[i] + ox < z.x1 + 60 && L.y[i] + oy > z.y0 - 60 && L.y[i] + oy < z.y1 + 60);
  if (!any) return [{ name: null, whole: true }];
  const out = [];
  let was = test(at(0)),
    P = [at(0)];
  const shut = () => {
    if (P.length > 1) out.push({ name: was, x: P.map((p) => p[0]), y: P.map((p) => p[1]), h: P.map((p) => p[2]) });
  };
  for (let i = 1; i < n; i++) {
    const a = at(i - 1),
      b = at(i),
      m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)),
      f = (t) => a.map((v, k) => v + (b[k] - v) * t);
    for (let k = 1; k <= m; k++) {
      const now = test(f(k / m));
      if (now === was) continue;
      let lo = (k - 1) / m,
        hi = k / m;
      for (let q = 0; q < 8; q++) test(f((lo + hi) / 2)) === was ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
      P.push(f(hi));
      shut();
      P = [f(hi)];
      was = now;
    }
    P.push(b);
  }
  shut();
  return out.length === 1 && out[0].name === null ? [{ name: null, whole: true }] : out;
}
