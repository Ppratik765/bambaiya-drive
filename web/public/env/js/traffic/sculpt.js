// The body under the clothes. It is described as a field, negative inside, that melts trunk, neck, arms and legs into one skin. Everything a
// passer-by wears is then a sheet: a grid of points found by looking outwards from the axis of the body until the field ends.
// Rest pose: facing +x, y up, right hand at +z, 1.70 m tall, arms held 14 degrees out from the sides. Metres.
export const TAU = Math.PI * 2;
export const ss = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
// a smooth curve through rows of [x, a, b, ...]; call it with x and the number of the column
export function curve(rows, N = 160) {
  const n = rows.length,
    K = rows[0].length - 1,
    lo = rows[0][0],
    k = N / (rows[n - 1][0] - lo),
    T = new Float64Array((N + 2) * K),
    slope = (i, j) => {
      if (!i || i === n - 1) return 0;
      const a = (rows[i][j] - rows[i - 1][j]) / (rows[i][0] - rows[i - 1][0]),
        b = (rows[i + 1][j] - rows[i][j]) / (rows[i + 1][0] - rows[i][0]);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b); // never overshoots
    };
  for (let q = 0, i = 0; q <= N + 1; q++) {
    const x = Math.min(lo + q / k, rows[n - 1][0]);
    while (i < n - 2 && x > rows[i + 1][0]) i++;
    const h = rows[i + 1][0] - rows[i][0],
      t = (x - rows[i][0]) / h;
    for (let j = 1; j <= K; j++) {
      const a = rows[i][j],
        b = rows[i + 1][j],
        u = slope(i, j) * h,
        v = slope(i + 1, j) * h,
        t2 = t * t,
        t3 = t2 * t;
      T[q * K + j - 1] = a * (2 * t3 - 3 * t2 + 1) + u * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + v * (t3 - t2);
    }
  }
  return (x, j = 0) => {
    const q = clamp((x - lo) * k, 0, N),
      i = q | 0,
      a = T[i * K + j];
    return a + (T[(i + 1) * K + j] - a) * (q - i);
  };
}
const smin = (a, b, k) => {
  const h = k - Math.abs(a - b);
  return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0);
};

// ---- the parts ----
const TRUNK = curve([
  // height, half width, depth in front and behind, centre
  [0.72, 0.146, 0.08, 0.092, -0.006],
  [0.8, 0.161, 0.093, 0.114, -0.007],
  [0.87, 0.169, 0.098, 0.124, -0.008],
  [0.93, 0.164, 0.1, 0.11, -0.004],
  [1.0, 0.147, 0.099, 0.09, 0.002],
  [1.06, 0.137, 0.095, 0.082, 0.004],
  [1.13, 0.141, 0.099, 0.086, 0.002],
  [1.21, 0.15, 0.106, 0.098, -0.002],
  [1.28, 0.156, 0.106, 0.107, -0.008],
  [1.33, 0.157, 0.097, 0.109, -0.014],
  [1.37, 0.152, 0.081, 0.101, -0.018],
  [1.405, 0.128, 0.06, 0.084, -0.022],
  [1.435, 0.088, 0.05, 0.066, -0.022],
  [1.47, 0.05, 0.044, 0.05, -0.016],
]);
const ARM = curve([
  // along the arm from the shoulder joint: half depth, half width, centre
  [-0.03, 0.036, 0.03, 0, -0.008],
  [0, 0.05, 0.044, 0, -0.002],
  [0.05, 0.052, 0.048, 0, 0.001],
  [0.11, 0.047, 0.045, 0.001, 0],
  [0.18, 0.043, 0.041, 0.003, 0],
  [0.25, 0.038, 0.036, 0.001, 0],
  [0.316, 0.036, 0.037, -0.003, 0],
  [0.36, 0.04, 0.038, 0.001, 0.001],
  [0.41, 0.037, 0.035, 0.002, 0],
  [0.48, 0.03, 0.028, 0.002, 0],
  [0.54, 0.0255, 0.0205, 0.002, 0],
  [0.58, 0.027, 0.019, 0.002, 0],
]);
export const LEG = curve([
  // height: half depth, half width, centre forward and sideways
  [0.04, 0.036, 0.031, -0.003, 0.068],
  [0.09, 0.033, 0.031, -0.005, 0.069],
  [0.14, 0.034, 0.032, -0.007, 0.07],
  [0.21, 0.043, 0.04, -0.01, 0.072],
  [0.29, 0.054, 0.05, -0.015, 0.075],
  [0.35, 0.056, 0.053, -0.014, 0.077],
  [0.42, 0.052, 0.05, -0.003, 0.078],
  [0.47, 0.057, 0.054, 0.005, 0.079],
  [0.53, 0.06, 0.058, 0.004, 0.08],
  [0.61, 0.07, 0.066, 0.005, 0.083],
  [0.7, 0.081, 0.074, 0.003, 0.086],
  [0.78, 0.089, 0.08, -0.002, 0.088],
  [0.86, 0.096, 0.082, -0.01, 0.089],
  [0.95, 0.09, 0.07, -0.012, 0.086],
]);
const DEG = Math.PI / 180,
  CA = Math.cos(14 * DEG),
  SA = Math.sin(14 * DEG);
export const SHOULDER = [-0.012, 1.372, 0.163],
  ELBOW = 0.316, // along the arm
  WRIST = 0.572;
// from the frame of the hanging arm (x forward, y up along the arm, z outward) to the rest pose
export const arm = ([x, y, z]) => [SHOULDER[0] + x, SHOULDER[1] + y * CA + z * SA, SHOULDER[2] - y * SA + z * CA];
export const armDir = ([x, y, z]) => [x, y * CA + z * SA, -y * SA + z * CA];

const oval = (x, z, a, b) => {
  // roughly the distance to an upright oval
  const u = Math.abs(x) / a,
    w = Math.abs(z) / b,
    k = Math.sqrt(u * u + w * w + 0.35 * u * w); // a little squarer than an ellipse
  return k < 1e-6 ? -Math.min(a, b) : Math.sqrt(x * x + z * z) * (1 - 1 / k);
};
const fTrunk = (x, y, z) => {
  const c = x - TRUNK(y, 3),
    d = oval(c, z, c > 0 ? TRUNK(y, 1) : TRUNK(y, 2), TRUNK(y, 0)),
    o = y > 1.47 ? y - 1.47 : y < 0.72 ? 0.72 - y : 0;
  return o ? Math.max(d, 0) + o : d;
};
const fNeck = (x, y, z) => {
  const t = clamp((y - 1.4) / 0.13);
  return Math.max(oval(x + 0.022 - 0.018 * t, z, 0.056 - 0.002 * t, 0.052), y - 1.56);
};
const fArm = (x, y, z) => {
  const Y = y - SHOULDER[1],
    Z = Math.abs(z) - SHOULDER[2],
    s = -(Y * CA - Z * SA),
    w = Y * SA + Z * CA,
    d = oval(x - SHOULDER[0] - ARM(s, 2), w - ARM(s, 3), ARM(s, 0), ARM(s, 1));
  return s < -0.008 ? Math.max(Math.hypot(Math.max(d + 0.036, 0), -0.008 - s) - 0.036, d) : d;
};
const fLeg = (x, y, z) => {
  const d = oval(x - LEG(y, 2), Math.abs(z) - LEG(y, 3), LEG(y, 0), LEG(y, 1));
  return y > 0.95 ? Math.max(d, 0) + y - 0.95 : d;
};
export const fCore = (x, y, z) => smin(fTrunk(x, y, z), fNeck(x, y, z), 0.05);
export const body = (x, y, z) => {
  let d = fCore(x, y, z);
  if (y > 1.05 || Math.abs(z) > 0.2) d = smin(d, fArm(x, y, z), 0.055);
  if (y < 1.02) d = smin(d, fLeg(x, y, z), 0.045);
  return d;
};
const grad = (f, p) => {
  const e = 0.004,
    d = f(...p),
    g = [f(p[0] + e, p[1], p[2]) - d, f(p[0], p[1] + e, p[2]) - d, f(p[0], p[1], p[2] + e) - d];
  return unit(g);
};
export const unit = (g) => {
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l];
};
// distance from o along d to the end of the body
const reach = (f, o, d, lim = 0.3) => {
  let t = 0.012;
  for (let i = 0; i < 14; i++) {
    const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
    t = Math.min(lim, Math.max(0.004, t - v));
    if (Math.abs(v) < 4e-4) break;
  }
  return t;
};
// moves a point out of the body until it clears it by m
export const clear = (p, m) => {
  for (let i = 0; i < 3; i++) {
    const v = m - body(...p);
    if (v < 1e-3) break;
    const g = grad(body, p);
    p = [p[0] + g[0] * v, p[1] + g[1] * v, p[2] + g[2] * v];
  }
  return p;
};

// ---- where the skin lies, measured once: radius by row and direction, for the trunk, the right arm and the right leg ----
// Rays: the trunk is seen from its axis below the chest and from a point inside it above, so that the shoulders are well covered;
// s is the height there, and beyond 1.28 goes on up over the shoulder towards the neck.
const CHEST = 1.28;
export const rays = {
  trunk(s, a) {
    if (s <= CHEST) return [[TRUNK(s, 3), s, 0], [Math.cos(a), 0, Math.sin(a)]]; // prettier-ignore
    const e = (s - CHEST) / 0.16;
    return [[TRUNK(CHEST, 3), CHEST, 0], [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]]; // prettier-ignore
  },
  // below 0.02 the rays of the arm fan out over the shoulder, to one point on top
  arm(s, a) {
    const c = Math.max(s, 0.02),
      e = ((c - s) / 0.075) * (TAU / 4);
    return [arm([ARM(c, 2), -c, ARM(c, 3)]), armDir([Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)])];
  },
  leg: (y, a) => [
    [LEG(y, 2), y, LEG(y, 3)],
    [Math.cos(a), 0, Math.sin(a)],
  ],
};
const LIMIT = {
  trunk: (o, d) => reach(fCore, o, d) + 0.016,
  arm: (o, d) => reach(fArm, o, d) + 0.014,
  leg: (o, d) => {
    const r = reach(fLeg, o, d) + 0.016;
    return d[2] < -1e-3 ? Math.min(r, (o[2] - 0.002) / -d[2]) : r; // up to the other leg
  },
};
function measure(kind, s0, s1, rows, cols) {
  const R = new Float32Array(rows * (cols + 1));
  for (let i = 0; i < rows; i++)
    for (let j = 0; j <= cols; j++) {
      const s = mix(s0, s1, i / (rows - 1)),
        a = (j / cols) * TAU - Math.PI;
      if (kind === 'trunk' && j > cols / 2) {
        R[i * (cols + 1) + j] = R[i * (cols + 1) + cols - j]; // both sides alike
        continue;
      }
      const [o, d] = rays[kind](s, a);
      R[i * (cols + 1) + j] = Math.min(LIMIT[kind](o, d), reach(body, o, d));
    }
  return (s, a) => {
    const v = clamp((s - s0) / (s1 - s0)) * (rows - 1),
      u = ((((a + Math.PI) / TAU) % 1) + 1) % 1 * cols, // prettier-ignore
      i = Math.min(v | 0, rows - 2),
      j = Math.min(u | 0, cols - 1),
      f = v - i,
      g = u - j,
      q = i * (cols + 1) + j;
    return mix(mix(R[q], R[q + 1], g), mix(R[q + cols + 1], R[q + cols + 2], g), f);
  };
}
export const skin = {};
// in steps, one limb each
export const measureBody = [
  () => (skin.trunk ??= measure('trunk', 0.72, 1.485, 36, 32)),
  () => (skin.arm ??= measure('arm', -0.055, 0.58, 48, 14)),
  () => (skin.leg ??= measure('leg', 0.04, 0.93, 26, 14)),
];
export const point = (kind, s, a, r) => {
  const [o, d] = rays[kind](s, a);
  return [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r];
};
export const smooth = (p) => grad(body, p);

// ---- weights: how far each point follows the joints ----
export const hipW = (y) => 1 - ss(0.8, 0.985, y);
export const kneeW = (y) => 1 - ss(0.405, 0.535, y);
export const ankleW = (y) => 1 - ss(0.055, 0.125, y);
export const headW = (y) => ss(1.44, 1.535, y);
export const elbowW = (s) => ss(ELBOW - 0.055, ELBOW + 0.055, s);
export const wristW = (s) => ss(WRIST - 0.035, WRIST + 0.02, s);
export const shoulderW = (p, own) => {
  const s = -((p[1] - SHOULDER[1]) * CA - (Math.abs(p[2]) - SHOULDER[2]) * SA);
  return ss(-0.055, 0.075, s) * (own ? 1 : ss(1.235, 1.335, p[1]) * ss(0.075, 0.14, Math.abs(p[2])));
};

// ---- a sheet ----
export const LIMB = { trunk: 0, leg: 1, arm: 2, hang: 3 };
// R rows of C + 1 points; f(i / (R - 1), j / C, i, j) gives { p, uv, w, limb, key, ao, cover, n?, keep? }: position, pattern coordinates in
// metres, weights [ankle or wrist or head, knee or elbow, hip or shoulder], colour key, and cover: cloth above 0, bare skin below.
// n: a normal to use instead of the measured one, and how much of it.
export class Sheet {
  constructor(R, C, f, { flip = 0, prio = null, wrap = true, mark = null } = {}) {
    this.R = R;
    this.C = C;
    this.mark = mark; // last row to use near by and far away
    this.prio = prio; // how much each row matters when there is room for a few only
    const n = R * (C + 1),
      P = (this.P = new Float32Array(n * 3)),
      N = (this.N = new Float32Array(n * 3));
    this.D = new Float32Array(n * 9); // u v cover ao key limb and three weights
    const given = [];
    for (let i = 0; i < R; i++)
      for (let j = 0; j <= C; j++) {
        const q = i * (C + 1) + j,
          o = f(i / (R - 1), j / C, i, j),
          w = o.w || [0, 0, 0];
        P.set(o.p, q * 3);
        this.D.set([o.uv?.[0] ?? 0, o.uv?.[1] ?? 0, o.cover ?? 1, o.ao ?? 1, o.key ?? 0, o.limb ?? 0, w[0], w[1], w[2]], q * 9);
        if (o.n) given.push(q, o.n, o.nw ?? 1);
      }
    const at = (i, j, k) => P[(i * (C + 1) + j) * 3 + k],
      closed = wrap && [0, 1, 2].every((k) => Math.abs(at(R >> 1, 0, k) - at(R >> 1, C, k)) < 1e-4);
    for (let i = 0; i < R; i++)
      for (let j = 0; j <= C; j++) {
        const i0 = Math.max(i - 1, 0),
          i1 = Math.min(i + 1, R - 1),
          j0 = j ? j - 1 : closed ? C - 1 : 0,
          j1 = j < C ? j + 1 : closed ? 1 : C,
          a = [0, 1, 2].map((k) => at(i1, j, k) - at(i0, j, k)),
          b = [0, 1, 2].map((k) => at(i, j1, k) - at(i, j0, k));
        let g = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        if (Math.hypot(...g) < 1e-9) {
          // a pole: straight on from the row next to it
          const k = i < R / 2 ? 1 : -1,
            m = Math.min(R - 1, Math.max(0, i + k));
          let c = [0, 0, 0];
          for (let q = 0; q < C; q++) for (let x = 0; x < 3; x++) c[x] += at(m, q, x) / C;
          g = [0, 1, 2].map((x) => (at(i, j, x) - c[x]) * 1);
        }
        N.set(unit(g), (i * (C + 1) + j) * 3);
      }
    // which side is out? flip says so for open sheets, the middle of each row for closed ones. Columns then run so that all sheets wind alike.
    let out = flip;
    if (!flip)
      for (let i = 1; i < R - 1; i++) {
        const c = [0, 0, 0];
        for (let j = 0; j < C; j++) for (let k = 0; k < 3; k++) c[k] += at(i, j, k) / C;
        for (let j = 0; j < C; j++) for (let k = 0; k < 3; k++) out += (at(i, j, k) - c[k]) * N[(i * (C + 1) + j) * 3 + k];
      }
    this.back = out < 0;
    if (this.back)
      for (let i = 0; i < R; i++) {
        const pole = Math.hypot(...[0, 1, 2].map((k) => at(i, 0, k) - at(i, C >> 1, k))) < 1e-6;
        if (!pole) for (let q = i * (C + 1) * 3; q < (i + 1) * (C + 1) * 3; q++) N[q] = -N[q];
      }
    // a pole looks the way the row next to it does on the whole
    for (const [i, m] of [
      [0, 1],
      [R - 1, R - 2],
    ]) {
      // prettier-ignore
      if (!this.point(i)) continue;
      const c = [0, 0, 0];
      for (let j = 0; j < C; j++) for (let k = 0; k < 3; k++) c[k] += N[(m * (C + 1) + j) * 3 + k] / C;
      if (Math.hypot(...c) > 0.25) for (let j = 0; j <= C; j++) N.set(unit(c), (i * (C + 1) + j) * 3);
    }
    for (let i = 0; i < given.length; i += 3) {
      const q = given[i] * 3,
        [a, w] = [given[i + 1], given[i + 2]];
      N.set(unit([mix(N[q], a[0], w), mix(N[q + 1], a[1], w), mix(N[q + 2], a[2], w)]), q);
    }
  }
  // whether a row has shrunk to a point
  point(i) {
    const q = i * (this.C + 1) * 3,
      o = q + (this.C >> 1) * 3;
    return Math.hypot(...[0, 1, 2].map((k) => this.P[q + k] - this.P[o + k])) < 0.004;
  }
  // the n rows out of [from, to] that matter most
  rows(n, from = 0, to = this.R - 1) {
    const c = Math.floor(this.C / 3),
      at = (i) => (i * (this.C + 1) + c) * 3,
      s = [0],
      { prio } = this;
    if (prio && n < 8) {
      // no room for the turned-in edge of a hem
      if (prio[from] < 0.1) from++;
      if (prio[to] < 0.1) to--;
    }
    for (let i = 1; i < this.R; i++)
      s[i] = s[i - 1] + 0.004 + Math.hypot(...[0, 1, 2].map((k) => this.P[at(i) + k] - this.P[at(i - 1) + k]));
    const pick = [from, to];
    prio?.forEach((q, i) => q >= 3 && i > from && i < to && pick.length < n && pick.push(i)); // hems always stay
    while (pick.length < Math.min(n, to - from + 1)) {
      let best = -1,
        m = -1;
      for (let i = from + 1; i < to; i++) {
        if (pick.includes(i)) continue;
        let d = 1e9;
        for (const k of pick) d = Math.min(d, Math.abs(s[k] - s[i]));
        d *= prio?.[i] ?? 1;
        if (d > m) [m, best] = [d, i];
      }
      pick.push(best);
    }
    while (pick.length < n) pick.push(to);
    return pick.sort((a, b) => a - b);
  }
  // writes rows x (cols + 1) points through put(p, n, d); fewer columns are pushed out a little, so that the outline keeps its width
  write(rows, cols, put) {
    const { P, N, D, C } = this,
      grow = cols < 12 && cols > 2 ? Math.min(1.25, 1 + 0.6 * (1 / Math.cos(Math.PI / cols) - 1)) : 1,
      p = [0, 0, 0],
      n = [0, 0, 0],
      d = new Array(9);
    for (const i of rows) {
      const c = [0, 0, 0];
      if (grow > 1) for (let j = 0; j < C; j++) for (let k = 0; k < 3; k++) c[k] += P[(i * (C + 1) + j) * 3 + k] / C;
      for (let j = 0; j <= cols; j++) {
        const u = ((this.back ? cols - j : j) / cols) * C,
          a = Math.min(u | 0, C - 1),
          f = u - a,
          q = i * (C + 1) + a;
        for (let k = 0; k < 3; k++) {
          p[k] = mix(P[q * 3 + k], P[q * 3 + 3 + k], f);
          n[k] = mix(N[q * 3 + k], N[q * 3 + 3 + k], f);
          if (grow > 1) p[k] = c[k] + (p[k] - c[k]) * grow;
        }
        for (let k = 0; k < 9; k++) d[k] = k === 4 || k === 5 ? D[q * 9 + k] : mix(D[q * 9 + k], D[q * 9 + 9 + k], f);
        put(p, unit(n), d);
      }
    }
  }
}
// a tube along points [x, y, z, half width across, half width towards `up`], closed at the ends where the widths go to nothing
export function sweep(path, C, up, info, o) {
  const V = path.map((_, i) => {
    const a = path[Math.max(i - 1, 0)],
      b = path[Math.min(i + 1, path.length - 1)],
      t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
      e = unit([up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]);
    return [e, [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]]];
  });
  let len = [0];
  path.forEach(
    (q, i) => i && len.push(len[i - 1] + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1], q[2] - path[i - 1][2])),
  );
  return new Sheet(
    path.length,
    C,
    (_, v, i) => {
      const a = v * TAU,
        [e, f] = V[i],
        q = path[i],
        c = Math.cos(a) * q[3],
        s = Math.sin(a) * (q[4] ?? q[3]),
        p = [0, 1, 2].map((k) => q[k] + e[k] * c + f[k] * s);
      return { p, uv: [v * TAU * Math.max(q[3], 0.004), len[i]], ...info(i / (path.length - 1), a, p, i) };
    },
    { ...o },
  );
}
