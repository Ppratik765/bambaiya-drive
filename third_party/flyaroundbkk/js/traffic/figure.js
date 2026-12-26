// The people of the city, tailored in code. A person is put together from slots (head, hair, trunk, arms, legs, ...), and each slot has a
// rack of shapes that all share one grid of points. The shapes lie in a table on the graphics card; a passer-by only carries the numbers of
// the shapes worn, so that one draw call shows a crowd in which no two are dressed alike. Five levels of detail are cut from the same
// shapes, which is why nobody changes when they come closer. The vertex shader in gait.js reads the table, moves and dresses it.
import * as THREE from 'three';
import {
  TAU, LEG, LIMB, SHOULDER, WRIST, Sheet, ankleW, arm, armDir, bell, clamp, clear, curve, elbowW, headW, hipW, kneeW, measureBody, mix, point,
  rays, shoulderW, skin, smooth, ss, sweep, unit, wristW,
} from './sculpt.js'; // prettier-ignore
// What a point is made of. The colour behind each key belongs to the person.
export const KEY = {
  face: 0, skin: 1, top: 2, low: 3, hair: 4, shoe: 5, gear: 6, dark: 7, screen: 8, trim: 9, hat: 10, brolly: 11, hose: 12, clear: 13,
}; // prettier-ignore
const { trunk: T, leg: L, arm: A, hang: H } = LIMB;
const PI = Math.PI,
  front = (a) => Math.cos(a) * 0.5 + 0.5; // 1 in front, 0 behind

// ---- heads ----
const ell = (x, y, z, cx, cy, cz, a, b, c) => {
  const X = (x - cx) / a,
    Y = (y - cy) / b,
    Z = (z - cz) / c,
    k = Math.sqrt(X * X + Y * Y + Z * Z),
    q = Math.sqrt((X / a) ** 2 + (Y / b) ** 2 + (Z / c) ** 2);
  return q < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / q;
};
const rod = (x, y, z, a, b, r) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(r[0], r[1], t);
};
const smin = (a, b, k) => {
  const h = k - Math.abs(a - b);
  return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0);
};
const EYE = [0.008, 1.585, 0]; // the middle of the head, from where it is measured
// v: width of the jaw, chin, size of the nose, its bridge, cheeks, brow, roundness of the skull
const skull = (x, y, z, v) =>
  smin(
    ell(x, y, z, -0.009, 1.621, 0, 0.093, 0.08, 0.0745 * (v.wide ?? 1)),
    ell(x, y, z, 0.028, 1.553, 0, 0.055, 0.077, 0.054 * v.jaw),
    0.035,
  );
function face(x, y, z, v) {
  z = Math.abs(z);
  let d = skull(x, y, z, v);
  d = smin(d, rod(x, y, z, [-0.002, 1.524, 0.048 * v.jaw], [0.063, 1.488, 0.013 * v.jaw], [0.016, 0.014]), 0.042);
  d = smin(d, rod(x, y, z, [0.069, 1.4895, 0], [0.069, 1.4895, 0.008 * v.jaw], [0.0165 * v.chin, 0.0155 * v.chin]), 0.02);
  d = smin(d, ell(x, y, z, 0.05, 1.561, 0.042, 0.023, 0.02, 0.024 * v.cheek), 0.036);
  d = smin(d, rod(x, y, z, [0.081, 1.609, 0.008], [0.062, 1.609, 0.046], [0.0105 * v.brow, 0.01]), 0.016);
  d = -smin(-d, Math.hypot(x - 0.1005, (y - 1.5905) * 1.12, z - 0.0325) - 0.0185, 0.014); // hollows of the eyes
  d = smin(d, Math.hypot(x - 0.0725, y - 1.589, z - 0.0315) - 0.0135, 0.004);
  d = smin(
    d,
    rod(x, y, z, [0.082 - 0.004 * v.nose, 1.597, 0], [0.1025 + 0.0045 * v.nose, 1.5578, 0], [0.006, 0.0102 * v.nose]),
    0.013,
  );
  d = smin(d, rod(x, y, z, [0.076, 1.5565, 0], [0.098 + 0.0045 * v.nose, 1.558, 0], [0.0125 * v.nose, 0.0094 * v.nose]), 0.006); // its base
  d = smin(d, Math.hypot(x - 0.0945, y - 1.5542, z - 0.0128 * v.nose) - 0.0077 * v.nose, 0.008);
  d = smin(d, ell(x, y, z, 0.069, 1.519, 0, 0.0205, 0.021, 0.034), 0.028);
  d = smin(d, ell(x, y, z, 0.0905, 1.5243, 0, 0.0068, 0.0046, 0.0215 * v.lip), 0.005);
  d = smin(d, ell(x, y, z, 0.0885, 1.5133, 0, 0.0074, 0.0058, 0.0185 * v.lip), 0.005);
  return d;
}
const look = (f, o, d) => {
  let t = 0.15; // from outside, so that nothing that juts out is missed
  for (let i = 0; i < 16; i++) {
    const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
    t = Math.max(0.02, t - v * 0.9);
    if (Math.abs(v) < 2e-4) break;
  }
  return t;
};
const toward = (e, a) => [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)];
const turn = (v) => ((v = v * 2 - 1), PI * v * (0.44 + 0.56 * v * v)); // prettier-ignore : closer columns over the face
const RISE = [-90, -76, -66, -59, -54, -49, -45, -41, -38, -35, -31, -28, -25, -22, -19, -16, -13, -9, -5, -1, 3, 7, 11, 16, 21, 28, 36, 45, 55, 66, 78, 90]; // prettier-ignore
const HC2 = 16, // columns from the nose to the nape
  carved = new Map();
// how far the head reaches in every direction, one side of it: rows from .. to
function carve(v, from, to) {
  if (!carved.has(v)) carved.set(v, []);
  const half = carved.get(v);
  for (let i = from; i < to; i++)
    for (let k = 0; k <= HC2; k++)
      half[i * 40 + k] ??= look((x, y, z) => face(x, y, z, v), EYE, toward((RISE[i] * PI) / 180, turn(k / (HC2 * 2)))); // prettier-ignore
  return half;
}
export function head(v) {
  const C = HC2 * 2,
    half = carve(v, 0, RISE.length);
  return new Sheet(
    RISE.length,
    C,
    (_, u, i, j) => {
      const e = (RISE[i] * PI) / 180,
        a = turn(u),
        k = j <= C / 2 ? j : C - j,
        r = half[i * 40 + k],
        d = toward(e, a),
        p = [EYE[0] + d[0] * r, EYE[1] + d[1] * r, EYE[2] + d[2] * r],
        z = Math.abs(p[2]);
      let ao = 1 - 0.45 * bell(p[1], 1.589, 0.012) * bell(z, 0.017, 0.012) * ss(0.04, 0.07, p[0]);
      ao *= 1 - 0.3 * bell(p[1], 1.545, 0.006) * bell(z, 0, 0.02) * ss(0.06, 0.08, p[0]);
      ao *= mix(0.55, 1, ss(-68, -44, RISE[i]));
      return { p, uv: [a * 0.08, p[1]], w: [headW(p[1]), 0, 0], limb: T, key: KEY.face, ao };
    },
    {
      prio: RISE.map((e) =>
        e === -59 || e === -38 || e === -16 ? 2.4 : e === 3 || e === 16 || e === -22 ? 1.9 : e > 30 ? 0.6 : 1,
      ),
    },
  );
}
const ear = (s) =>
  sweep(
    [[-0.004, 1.541, 0.0725, 0.001, 0.001], [0.0, 1.55, 0.0775, 0.0085, 0.004], [-0.004, 1.567, 0.0805, 0.0125, 0.006], [-0.009, 1.588, 0.083, 0.0165, 0.007], [-0.012, 1.602, 0.082, 0.012, 0.005], [-0.013, 1.61, 0.079, 0.001, 0.001]].map(([x, y, z, a, b]) => [x, y, z * s, a, b]),
    8,
    [0, 0, 1],
    (t, a, p) => ({ w: [1, 0, 0], limb: T, key: KEY.face, ao: 0.72 + 0.28 * ss(0.077, 0.087, Math.abs(p[2])) }),
  ); // prettier-ignore
export const HEADS = {
  man: { jaw: 1.03, chin: 1, nose: 1.02, cheek: 1, brow: 1.05, lip: 1 },
  broad: { jaw: 1.17, chin: 1.1, nose: 1.16, cheek: 1.08, brow: 1.12, lip: 1.08, wide: 1.03 },
  lady: { jaw: 0.92, chin: 0.86, nose: 0.88, cheek: 1.02, brow: 0.8, lip: 1 },
  round: { jaw: 1.03, chin: 0.88, nose: 0.96, cheek: 1.14, brow: 0.8, lip: 0.98 },
  child: { jaw: 1.02, chin: 0.78, nose: 0.72, cheek: 1.16, brow: 0.65, lip: 0.86, wide: 1.05 },
  elder: { jaw: 0.98, chin: 1.04, nose: 1.14, cheek: 0.94, brow: 1.12, lip: 0.92 },
};

// ---- hair ----
// edge: height of the hairline by direction, end: where it stops when it hangs, thick: how far it stands off the skull
const EDGE = curve([[0, 1.647], [0.55, 1.648], [0.88, 1.64], [1.08, 1.612], [1.2, 1.584], [1.34, 1.574], [1.52, 1.608], [1.75, 1.606], [2.0, 1.55], [2.5, 1.512], [PI, 1.503]]); // prettier-ignore
const bald = { jaw: 1, wide: 1 };
const scalp = (x, y, z) => smin(skull(x, y, z, bald), rod(x, y, z, [-0.026, 1.42, 0], [-0.01, 1.53, 0], [0.052, 0.05]), 0.03); // with the nape
let dome = null; // radius of the bare skull, once for all styles
const DE = 24,
  DA = 20;
function skullR(e, a) {
  if (!dome) {
    dome = new Float32Array((DE + 1) * (DA + 1));
    for (let i = 0; i <= DE; i++) for (let j = 0; j <= DA; j++) dome[i * (DA + 1) + j] = look(scalp, EYE, toward((i / DE) * 2.77 - 1.2, (j / DA) * PI)); // prettier-ignore
  }
  const v = clamp((e + 1.2) / 2.77) * DE,
    u = clamp(Math.abs(a) / PI) * DA,
    i = Math.min(v | 0, DE - 1),
    j = Math.min(u | 0, DA - 1),
    q = i * (DA + 1) + j;
  return mix(mix(dome[q], dome[q + 1], u - j), mix(dome[q + DA + 1], dome[q + DA + 2], u - j), v - i);
}
const HR = 18;
export function hair({ edge = EDGE, end = null, thick, wave = 0, out = 0, key = KEY.hair, soft = 0.012, off = 0.032 }) {
  return new Sheet(
    HR,
    32,
    (v, u, i) => {
      const a = (u * 2 - 1) * PI,
        A = Math.abs(a),
        stop = end ? end(A) : edge(A),
        low = end ? Math.max(stop, stop > 1.62 ? stop : 1.598) : stop, // where it leaves the skull
        hang = Math.max(0, low - stop);
      // elevation at which the skull reaches that height
      let e0 = 0;
      for (let k = 0; k < 7; k++) e0 += (low - EYE[1] - Math.sin(e0) * skullR(e0, A)) / 0.085;
      const part = hang > 0.01 ? 0.5 : 1,
        t = Math.min(1, v / part),
        e = mix(PI / 2, e0, t),
        d = toward(e, a),
        th =
          mix(thick(A, e, t), thick(1.2, e, t), ss(1.0, 1.45, e)) * // the same all round where the strands meet
          (1 - 0.75 * ss(0.9, 1, t) * (hang > 0.01 ? 0 : 1)),
        r = skullR(e, i ? A : 1.2) + th; // all strands start from one point
      let p = [EYE[0] + d[0] * r, EYE[1] + d[1] * r, EYE[2] + d[2] * r];
      if (v > part) {
        const q = (v - part) / (1 - part),
          y = low - hang * q,
          f = 1 + out * q + wave * Math.sin(q * 7 + a * 3) * q;
        p = clear([(p[0] + 0.02) * f - 0.02 - 0.012 * q * (1 - front(a)), y, p[2] * f], off);
        if (i === HR - 1) p = [p[0] * 0.97, p[1] + 0.004, p[2] * 0.95];
      }
      const left = hang > 0.01 ? (1 - v) * hang * 0.5 + 0.004 : (Math.sin(e) - Math.sin(e0)) * 0.09;
      return {
        p,
        uv: [a * 0.09, 1.72 - v * 0.24],
        w: [headW(p[1]), 0, 0],
        limb: T,
        key,
        cover: soft ? left / soft - 0.35 : 1,
        ao: mix(1, 0.62, ss(1.62, 1.5, p[1]) * (A > 1 ? 1 : 0.4)),
      };
    },
    { prio: Array.from({ length: HR }, (_, i) => (i === 9 || i === HR - 2 ? 1.6 : 1)) },
  );
}
const lock = (path, up = [0, 0, 1], key = KEY.hair) =>
  sweep(path, 10, up, (t, a, p) => ({ w: [headW(p[1]), 0, 0], limb: T, key, uv: [a * 0.03, p[1]], ao: 0.92 }), { prio: null });
const TAIL = [[-0.092, 1.625, 0, 0.008, 0.008], [-0.112, 1.63, 0, 0.02, 0.018], [-0.14, 1.612, 0, 0.032, 0.026], [-0.153, 1.57, 0, 0.034, 0.028], [-0.155, 1.51, 0, 0.03, 0.026], [-0.148, 1.45, 0, 0.026, 0.021], [-0.14, 1.39, 0, 0.018, 0.013], [-0.136, 1.345, 0, 0.002, 0.002]]; // prettier-ignore
const knot = (x, y, r) => [-1, -0.8, -0.5, -0.15, 0.2, 0.5, 0.8, 1].map((t) => [x - r * 0.25 * t, y + r * t, 0, r * Math.sqrt(1 - t * t) * 1.12 + 1e-4, r * Math.sqrt(1 - t * t) + 1e-4]); // prettier-ignore
const hangs = (front_, side, back) => (A) =>
  A < 0.86 ? front_ : A < 1.12 ? mix(front_, side, ss(0.86, 1.12, A)) : mix(side, back, ss(1.75, 2.35, A));
export const HAIR = {
  crop: () => [hair({ thick: (A, e, t) => 0.007 + 0.013 * ss(0.2, 1.1, e) })],
  parted: () => [hair({ thick: (A, e, t) => 0.009 + 0.022 * ss(0.15, 0.9, e) * (0.75 + 0.5 * front(A)) })],
  fringe: () => [hair({ edge: (A) => EDGE(A) - 0.032 * (1 - ss(0.5, 1.0, A)), thick: (A, e) => 0.013 + 0.02 * ss(0.05, 0.9, e) + 0.006 * Math.cos(A * 9) * (1 - ss(0.7, 1.2, e)) })],
  bob: () => [hair({ end: hangs(1.628, 1.505, 1.485), thick: (A, e) => 0.02 + 0.01 * ss(0, 0.9, e) + 0.006 * ss(0.9, 1.6, A), out: 0.1 })],
  shoulder: () => [hair({ end: hangs(1.652, 1.44, 1.39), thick: (A, e) => 0.018 + 0.009 * ss(0, 0.9, e) + 0.004 * ss(0.9, 1.6, A), out: 0.03 })],
  long: () => [hair({ end: hangs(1.653, 1.43, 1.19), thick: (A, e) => 0.017 + 0.007 * ss(0, 0.9, e) + 0.004 * ss(0.9, 1.6, A), out: -0.05 })],
  waves: () => [hair({ end: hangs(1.65, 1.425, 1.26), thick: (A, e) => 0.021 + 0.01 * ss(0, 0.9, e), out: 0.12, wave: 0.07 })],
  tail: () => [hair({ thick: () => 0.009 }), lock(TAIL)],
  bun: () => [hair({ thick: () => 0.01 }), lock(knot(-0.1, 1.655, 0.036))],
  low: () => [hair({ thick: (A, e) => 0.01 + 0.006 * ss(0.2, 1, e) }), lock(knot(-0.118, 1.56, 0.034))],
  perm: () => [hair({ edge: (A) => EDGE(A) - 0.02 * ss(1, 1.7, A), thick: (A, e, t) => 0.026 + 0.008 * Math.sin(A * 7 + e * 11) * Math.sin(e * 9 + 2) + 0.008 * ss(0, 1, e) })],
  thin: () => [hair({ edge: (A) => EDGE(A) + 0.03 * (1 - ss(0.7, 1.25, A)), thick: (A, e) => 0.003 + 0.006 * (1 - ss(0.4, 1.0, e)), soft: 0.05 })],
  shaved: () => [hair({ thick: () => 0.0012, soft: 0.03 })],
  // a scarf over the head: seen as rings round the face, with its hem on the shoulders
  scarf,
}; // prettier-ignore
function scarf() {
  const wrap = new Sheet(
    HR,
    32,
    (v, u) => {
      const b = u * TAU, // round the face, 0 at the crown
        g = mix(0.86 + 0.12 * Math.cos(b * 2), PI, v), // away from it
        d = [Math.cos(g), Math.sin(g) * Math.cos(b), Math.sin(g) * Math.sin(b)],
        e = Math.asin(d[1]),
        r = skullR(Math.max(e, -1.0), Math.atan2(d[2], d[0])) + 0.013 + 0.008 * ss(0, 0.2, v) + (e < -0.5 ? 0.02 : 0);
      const p = clear([EYE[0] + d[0] * r, EYE[1] + d[1] * r, EYE[2] + d[2] * r], 0.014);
      return { p, uv: [b * 0.07, v * 0.3], w: [headW(p[1]), 0, 0], limb: T, key: KEY.hat, ao: mix(0.7, 1, ss(0, 0.12, v)) };
    },
    {},
  );
  const bib = new Sheet(
    8,
    10,
    (v, u) => {
      const a = (u * 2 - 1) * PI,
        y = mix(1.505, 1.3 - 0.05 * front(a), v),
        r = mix(0.062, 0.155, ss(0, 0.8, v)),
        p = clear([-0.012 + Math.cos(a) * r * 0.8, y, Math.sin(a) * r * 1.06], 0.02);
      return { p, uv: [a * 0.1, y], w: [headW(p[1]) * 0.8, 0, shoulderW(p) * 0.5], limb: T, key: KEY.hat, ao: 0.6 + 0.4 * v };
    },
    {},
  );
  return [wrap, bib];
}

// ---- the trunk and what covers it ----
// cloth falls: below the chest it can only come in as fast as `cling` lets it
const crew = (a) => 1.451 - 0.02 * front(a) ** 3,
  vee = (d) => (a) => 1.455 - d * Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / 0.8);
const folds = (a, s, k) => Math.sin(5 * a + k + 3 * Math.sin(s * 5 + k)) * 0.6 + Math.sin(9 * a - s * 21 + k * 2) * 0.4;
let RS = 0; // counts sheets, so that no two fold alike
export function shirt({
  hem = 0.86,
  ease = 0.013,
  cling = 0.12,
  neck = crew,
  crease = 0.005,
  flare = 0,
  tuck = 0,
  bare = null,
  key = KEY.top,
  thick = 0.007,
  top = 1.478,
}) {
  const k = (RS += 1.7),
    C = 32,
    S = [hem + 0.012, hem];
  for (const s of [0.88, 0.91, 0.945, 0.98, 1.015, 1.05, 1.085, 1.12, 1.155, 1.19, 1.22, 1.25, 1.28, 1.305, 1.33, 1.355, 1.38, 1.4, 1.42, 1.435, 1.45, 1.464, 1.478]) if (s > hem + 0.012 && s <= top + 1e-3) S.push(s); // prettier-ignore
  const R = S.length,
    rad = new Float32Array(R * (C + 1));
  for (let j = 0; j <= C; j++) {
    const a = (j / C) * TAU - PI;
    let last = 0;
    for (let i = R - 1; i >= 0; i--) {
      const s = S[i],
        b = skin.trunk(s, a),
        line = neck(a),
        on = ss(line + 0.006, line - 0.012, s),
        e =
          (tuck ? ease : mix(Math.max(ease, 0.0145), ease, ss(1.05, 1.12, s))) *
          on *
          (s > 1.3 ? mix(1, 0.55, ss(1.3, 1.42, s)) : 1);
      let r = b + e;
      if (s < 1.23) {
        const d = S[Math.min(i + 1, R - 1)] - s;
        r = Math.max(r, last - (tuck ? mix(cling, 1.2, ss(tuck + 0.07, tuck + 0.02, s)) : cling) * d + flare * d);
        if (tuck) r = mix(r + 0.007 * bell(s, tuck + 0.065, 0.025), b + 0.001, ss(tuck + 0.045, tuck + 0.02, s));
      }
      last = r;
      r += on * crease * (0.5 + 0.5 * folds(a, s, k)) * mix(1, 0.35, ss(1.05, 1.3, s)) * (tuck ? ss(tuck, tuck + 0.05, s) : 1);
      if (i === 0) r = Math.max(b + 0.002, r - thick - 0.008);
      rad[i * (C + 1) + j] = r;
    }
  }
  const close = (s, a, r) => {
    const p = point('trunk', s, a, r);
    return s < 1.47 ? p : [mix(-0.012, p[0], 0.6), p[1] + 0.004, p[2] * 0.6]; // shut inside the neck
  };
  const iC = S.indexOf(1.28),
    at0 = Float32Array.from(
      { length: C * 3 },
      (_, k) => point('trunk', 1.28, (((k / 3) | 0) / C) * TAU - PI, rad[iC * (C + 1) + ((k / 3) | 0)])[k % 3],
    );
  return new Sheet(
    R,
    C,
    (_, u, i, j) => {
      const s = S[i],
        a = u * TAU - PI,
        q = j === C ? 0 : j,
        p = close(s, a, rad[i * (C + 1) + q]),
        pit = Math.hypot(p[1] - 1.27, Math.abs(p[2]) - 0.155, p[0] * 0.7),
        blend = ss(1.2, 1.3, p[1]) * ss(0.06, 0.12, Math.abs(p[2])),
        cover = bare ? bare(p, a, s) : (neck(a) - s) * 25;
      let ao =
        mix(0.5, 1, ss(0.01, 0.12, pit)) *
        (0.9 + 0.14 * folds(a, s, k) * ss(1.3, 1.1, s)) *
        mix(1, 0.72, ss(1.4, 1.46, p[1]) * front(a));
      if (!i) ao = 0.3;
      return {
        p,
        uv: [
          a *
            0.145 *
            (s > 1.28
              ? Math.min(1, Math.hypot(p[0], p[2]) / Math.hypot(...[0, 2].map((k) => at0[(j === C ? 0 : j) * 3 + k])))
              : 1),
          p[1],
        ],
        w: [0, kneeW(p[1]), p[1] > 1.15 ? shoulderW(p) : hipW(p[1])],
        limb: T,
        key,
        cover,
        ao,
        n: blend > 0.01 ? smooth(p) : null,
        nw: blend,
      };
    },
    {
      prio: S.map((s, i) =>
        i === 1
          ? 3
          : i === 0
            ? 0.05
            : Math.abs(s - 1.38) < 0.01 || Math.abs(s - 1.05) < 0.01 || Math.abs(s - 1.25) < 0.01
              ? 1.6
              : 1,
      ),
    },
  );
}
const strap = (p) => (Math.abs(p[2]) < 0.108 ? (0.108 - Math.abs(p[2])) * 30 : -1);
const singlet = (p, a, s) =>
  Math.min(
    (vee(0.075)(a) - s) * 22,
    s > 1.29 ? Math.max(strap(p), (1.33 - p[1]) * 20) : 1,
    s > 1.38 ? (Math.abs(p[2]) - 0.05) * 30 : 1,
  );
// a robe over the left shoulder only, from the right armpit up to the neck
const robe = (p) => (1.262 + (0.15 - p[2]) * 0.9 - p[1]) * 16;
export const TRUNKS = {
  tee: () => [shirt({})],
  loose: () => [shirt({ hem: 0.82, ease: 0.02, cling: 0.05, crease: 0.009, flare: 0.02 })],
  open: () => [shirt({ hem: 0.85, ease: 0.014, cling: 0.09, neck: vee(0.05), crease: 0.007 })], // a buttoned shirt worn outside
  tucked: () => [shirt({ hem: 1.0, ease: 0.013, cling: 0.1, neck: vee(0.05), crease: 0.007, tuck: 1.03 })],
  blouse: () => [shirt({ hem: 0.89, ease: 0.009, cling: 0.32, neck: vee(0.05), crease: 0.004, flare: 0.05 })],
  singlet: () => [shirt({ hem: 0.89, ease: 0.006, cling: 0.35, bare: singlet, crease: 0.003 })],
  bodice: () => [shirt({ hem: 1.0, ease: 0.008, cling: 0.45, neck: vee(0.05), crease: 0.002, tuck: 1.03 })],
  robe: () => [shirt({ hem: 0.95, ease: 0.02, cling: 0.03, bare: robe, crease: 0.011 })],
  jacket: () => [shirt({ hem: 0.84, ease: 0.024, cling: 0.07, neck: () => 1.462, crease: 0.009 })],
  slipped: () => [shirt({ hem: 1.0, ease: 0.012, cling: 0.14, crease: 0.006, tuck: 1.03 })], // a T-shirt in the waistband
};
export const neck = () =>
  new Sheet(
    9,
    16,
    (v, u) => {
      const y = mix(1.405, 1.535, v),
        a = u * TAU - PI,
        t = (y - 1.4) / 0.13,
        k = 1,
        p = [-0.022 + 0.018 * t + Math.cos(a) * 0.055 * k, y, Math.sin(a) * 0.0515 * k];
      // the two cords that run down to the collar bones
      const cord = 0.004 * bell(Math.abs(a), mix(0.25, 1.1, t), 0.22) * ss(1.52, 1.47, y);
      p[0] += cord * Math.cos(a);
      p[2] += cord * Math.sin(a);
      return {
        p,
        uv: [a * 0.05, y],
        w: [headW(y), 0, 0],
        limb: T,
        key: KEY.skin,
        n: y < 1.47 ? smooth(p) : null,
        nw: ss(1.47, 1.42, y),
        ao: mix(0.92, 0.42, ss(1.45, 1.515, y) * mix(0.6, 1, front(a))),
      };
    },
    {},
  );

// ---- arms: sleeve, then skin down to the wrist; the last rows are a simple hand for people far away ----
export function sleeve({ end = 0.19, ease = 0.009, stand = 0.014, cling = 0.1, crease = 0.003, key = KEY.top, cuff = 0 }) {
  const k = (RS += 1.7),
    C = 16,
    S = [];
  const all = [
    -0.055, -0.025, 0, 0.03, 0.06, 0.095, 0.13, 0.17, 0.21, 0.25, 0.285, 0.316, 0.35, 0.39, 0.43, 0.47, 0.51, 0.545, 0.575,
  ];
  for (const s of all) if (s < end - 0.012) S.push([s, 1]);
  if (end > 0) S.push([end, 1], [end - 0.006, 1, 1]);
  for (const s of all) if (s > end + 0.004) S.push([s, 0]);
  if (end > 0 && end < 0.55)
    S.splice(
      S.findIndex((q) => !q[1]),
      0,
      [end - 0.004, 0],
    );
  const hand = S.length - 1; // the last row before the simple hand
  S.push([0.6, 0], [0.655, 0], [0.71, 0], [0.735, 0]);
  const R = S.length,
    rad = new Float32Array(R * C);
  for (let j = 0; j < C; j++) {
    const a = (j / C) * TAU - PI / 2;
    let last = 0,
      was = 0;
    for (let i = 0; i < R; i++) {
      const [s, on, lip] = S[i],
        b = skin.arm(s, a);
      let r = b;
      if (on) {
        // cloth stands off more below and behind, where it hangs
        const h = stand * ss(0.02, end, s) * (0.75 - 0.25 * Math.cos(a)) + mix(0.001, ease, ss(-0.035, 0.07, s));
        r = Math.max(b + h, i && s > 0.03 ? last - cling * Math.abs(s - was) : 0);
        last = r;
        was = s;
        r += crease * folds(a, s * 2.4, k) * ss(0, 0.08, s);
        if (cuff) r -= 0.5 * (r - b - 0.004) * ss(end - 0.045, end - 0.03, s);
        if (lip) r = b + 0.003;
      }
      rad[i * C + j] = r;
    }
  }
  return new Sheet(
    R,
    C,
    (_, u, i, j) => {
      const [s, on, lip] = S[i],
        a = u * TAU - PI / 2;
      let p;
      if (i > hand) {
        const t = (s - 0.6) / 0.135,
          x = mix(0.041, 0.028, t) * (t >= 1 ? 0.2 : 1),
          z = 0.016 * (t >= 1 ? 0.2 : 1),
          curl = 0.035 * t * t;
        p = arm([0.003 + Math.cos(a) * x, -s, Math.sin(a) * z - curl]);
      } else p = point('arm', s, a, rad[i * C + (j % C)]);
      const blend = ss(0.12, 0.03, s) * ss(1.24, 1.3, p[1]),
        inner = ss(0.35, -0.9, Math.sin(a)) * ss(0.02, 0.1, s) * ss(0.3, 0.12, s); // towards the ribs
      return {
        p,
        uv: [a * 0.045, 1.385 - s],
        w: [wristW(s), elbowW(s), shoulderW(p, true)],
        limb: A,
        key: end > 0 ? key : KEY.skin,
        cover: end > 0 ? (on ? Math.max((end - s) * 4, 0.05) : Math.min((end - s) * 4, -0.05)) : -1,
        ao: (lip ? 0.3 : 1) * mix(1, 0.55, inner) * (on ? 0.92 + 0.12 * folds(a, s * 2.4, k) : !on && s < end + 0.02 ? 0.45 : 1),
        n: blend > 0.01 ? smooth(p) : null,
        nw: blend,
      };
    },
    { prio: S.map(([s, on, lip], i) => (i > hand ? 1 : lip || (!on && s < end) ? 0.25 : Math.abs(s - end) < 0.001 ? 3 : s === 0.316 || s === 0.575 || s === 0.03 ? 1.8 : 1)), mark: { near: hand, far: R - 2, first: 2 } },
  ); // prettier-ignore
}
export const SLEEVES = {
  tee: () => sleeve({}),
  loose: () => sleeve({ end: 0.27, ease: 0.014, stand: 0.026, cling: 0.02, crease: 0.005 }),
  long: () => sleeve({ end: 0.558, ease: 0.012, stand: 0.013, cling: 0.3, crease: 0.005, cuff: 1 }),
  none: () => sleeve({ end: -1 }),
  cap: () => sleeve({ end: 0.11, ease: 0.008, stand: 0.012 }),
  rolled: () => sleeve({ end: 0.35, ease: 0.013, stand: 0.015, cling: 0.12, crease: 0.005 }),
  robe: () => sleeve({ end: 0.5, ease: 0.022, stand: 0.03, cling: 0.02, crease: 0.01 }),
  jacket: () => sleeve({ end: 0.565, ease: 0.021, stand: 0.022, cling: 0.12, crease: 0.007, cuff: 1 }),
};

// ---- hands, modelled on the hanging right arm: thumb forward, palm to the thigh ----
// bend: how far the knuckles and the joints of the fingers are closed; spread and thumb likewise
function hand({ bend = [0.35, 0.55, 0.35], grow = 0.12, thumb = [0.35, 0.25], simple = false }) {
  const w = [1, 1, 1],
    put = (o) => ({ ...o, w, limb: A, key: KEY.skin, cover: -1 }),
    at = (path) => path.map(([x, y, z, a, b]) => [...arm([x, y, z]), a, b]);
  const info = (dark) => (t, a, p) => put({ ao: dark });
  const palm = sweep(
    at([[0.002, -0.556, 0.001, 0.021, 0.0165], [0.002, -0.58, 0.001, 0.027, 0.0165], [0.004, -0.605, 0.0, 0.0355, 0.0175], [0.004, -0.632, -0.001, 0.0405, 0.016], [0.002, -0.656, -0.002, 0.0405, 0.0135], [0.001, -0.668, -0.004, 0.034, 0.007], [0.001, -0.67, -0.004, 0.001, 0.001]]),
    12,
    armDir([0, 0, 1]),
    info(0.95),
  ); // prettier-ignore
  const F = [[0.029, 0.67, 0.0092, 0.072], [0.0095, 0.673, 0.0094, 0.08], [-0.0105, 0.669, 0.009, 0.074], [-0.029, 0.66, 0.0078, 0.058]]; // prettier-ignore : x, start, radius, length
  const finger = ([x, y, r, len], i) => {
    const P = [[x, -y + 0.016, -0.001, r * 0.9, r * 0.9]];
    let q = 0,
      X = x,
      Y = -y,
      Z = -0.002;
    [0.44, 0.31, 0.25].forEach((f, k) => {
      P.push([X, Y, Z, r * (1 - 0.1 * k), r * (0.98 - 0.12 * k)]);
      q += bend[k] * (1 + grow * i);
      X -= x * 0.06 * bend[0];
      Y -= Math.cos(q) * len * f;
      Z -= Math.sin(q) * len * f;
    });
    P.push([X, Y + 0.0015 * Math.cos(q), Z + 0.0015 * Math.sin(q), r * 0.62, r * 0.55], [X, Y, Z, 0.0008, 0.0008]);
    return sweep(at(P), 6, armDir([1, 0, 0]), (t) => put({ ao: 0.72 + 0.28 * ss(0.1, 0.5, t) }));
  };
  const [ta, tb] = thumb,
    dig = [[0.02, -0.588, -0.006, 0.0125, 0.0125], [0.038, -0.612, -0.012 - 0.01 * tb, 0.0118, 0.0118]];
  let X = 0.038,
    Y = -0.612,
    Z = -0.012 - 0.01 * tb;
  for (const [l, r, k] of [[0.03, 0.0104, 1], [0.022, 0.0088, 1.7], [0.006, 0.004, 1.9]]) {
    X += Math.sin(ta) * l * (1.4 - k * 0.7);
    Y -= Math.cos(ta) * l;
    Z -= Math.sin(tb * k) * l;
    dig.push([X, Y, Z, r, r]);
  }
  dig.push([X, Y - 0.001, Z, 0.0005, 0.0005]);
  // the same hand as one mitten, for the middle distance
  let q = 0,
    y = -0.664,
    z = -0.003;
  const mitt = [[0.002, -0.558, 0.001, 0.022, 0.017], [0.003, -0.605, 0, 0.0365, 0.018], [0.002, -0.655, -0.002, 0.041, 0.0145]];
  [0.036, 0.024, 0.018].forEach((l, k) => {
    q += bend[k] * 1.15;
    y -= Math.cos(q) * l;
    z -= Math.sin(q) * l;
    mitt.push([0, y, z, [0.0385, 0.035, 0.022][k], [0.0105, 0.009, 0.005][k]]);
  });
  mitt.push([0, y - 0.001 * Math.cos(q), z - 0.001 * Math.sin(q), 0.001, 0.001]);
  return { palm, fingers: F.map(finger), thumb: sweep(at(dig), 6, armDir([0, 0, 1]), info(0.95)), mitt: sweep(at(mitt), 10, armDir([0, 0, 1]), info(0.92)) };
} // prettier-ignore
export const HANDS = {
  easy: () => hand({}),
  fist: () => hand({ bend: [1.15, 1.5, 0.8], grow: 0.03, thumb: [0.15, 0.85] }),
  hold: () => hand({ bend: [0.42, 0.62, 0.45], grow: 0.03, thumb: [0.12, 0.62] }),
  flat: () => hand({ bend: [0.12, 0.2, 0.12], grow: 0.1, thumb: [0.55, 0.1] }),
};

// ---- legs ----
export function leg({
  hem = 0.06,
  ease = 0.012,
  cling = 0.5,
  flare = 0,
  stand = 0,
  crease = 0.003,
  key = KEY.low,
  cuff = 0,
  hose = 0,
}) {
  const k = (RS += 1.7),
    C = 16,
    S = [],
    all = [
      0.9, 0.86, 0.82, 0.78, 0.735, 0.69, 0.645, 0.6, 0.56, 0.52, 0.485, 0.45, 0.415, 0.37, 0.32, 0.27, 0.22, 0.175, 0.135, 0.1,
      0.07, 0.045,
    ];
  for (const y of all) if (y > hem + 0.012) S.push([y, 1]);
  if (hem < 0.9) S.push([hem, 1], [hem + 0.006, 1, 1]);
  if (hem > 0.08 && hem < 0.9) S.push([hem + 0.004, 0]);
  for (const y of all) if (y < hem - 0.004) S.push([y, 0]);
  const R = S.length,
    rad = new Float32Array(R * C);
  for (let j = 0; j < C; j++) {
    const a = (j / C) * TAU - PI / 2;
    let last = 0,
      was = 0;
    for (let i = 0; i < R; i++) {
      const [y, on, lip] = S[i],
        b = skin.leg(y, a);
      let r = b;
      if (on) {
        r = b + ease * mix(0.4, 1, ss(0.9, 0.7, y)) + stand * ss(0.8, hem, y);
        if (i) r = Math.max(r, last + (flare - cling) * (was - y));
        last = r;
        was = y;
        // folds behind the knee, and cloth that settles on the shoe
        r += crease * folds(a, y * 1.7, k) * ss(0.88, 0.7, y);
        if (hem < 0.1) r += crease * 1.6 * ss(0.24, 0.1, y) * Math.sin(y * 130 + 1.5 * Math.sin(a + k));
        if (cuff) r -= (r - b - 0.008) * ss(hem + 0.05, hem + 0.02, y);
        if (lip) r = Math.max(b + 0.002, r - 0.012);
        if (y > 0.5 && a < 0) r = Math.min(r, (LEG(y, 3) + 0.004) / Math.max(1e-3, -Math.sin(a))); // room for the other leg
      }
      rad[i * C + j] = r;
    }
  }
  return new Sheet(
    R,
    C,
    (_, u, i, j) => {
      const [y, on, lip] = S[i],
        a = u * TAU - PI / 2,
        p = point('leg', y, a, rad[i * C + (j % C)]),
        inner = ss(0.2, -0.95, Math.sin(a)) * ss(0.45, 0.8, y),
        blend = ss(0.69, 0.8, y);
      return {
        p,
        uv: [a * 0.07, y],
        w: [ankleW(y), kneeW(y), hipW(y)],
        limb: L,
        key: hem < 0.9 ? key : hose ? KEY.hose : KEY.skin, // what is not covered is skin
        cover: hem < 0.9 ? (on ? Math.max((y - hem) * 4, 0.05) : Math.min((y - hem) * 4, -0.05)) : hose ? (hose - y) * 4 : -1,
        ao: (lip ? 0.3 : 1) * mix(1, 0.45, inner) * (on ? 0.92 + 0.12 * folds(a, y * 1.7, k) : y > hem - 0.03 && hem < 0.9 ? 0.55 : 1) * mix(0.75, 1, ss(0.05, 0.3, y)),
        n: blend > 0.01 ? smooth(p) : null,
        nw: blend,
      };
    },
    { prio: S.map(([y, on, lip]) => (lip || (!on && y > hem) ? 0.25 : Math.abs(y - hem) < 0.001 ? 3 : y === 0.485 || y === 0.32 ? 1.8 : y === 0.415 ? 1.4 : 1)) },
  ); // prettier-ignore
}
export const LEGS = {
  slim: () => leg({ hem: 0.085, ease: 0.007, cling: 0.6, crease: 0.0025 }),
  straight: () => leg({ hem: 0.05, ease: 0.013, cling: 0.075, crease: 0.004 }),
  wide: () => leg({ hem: 0.05, ease: 0.02, cling: 0, flare: 0.03, crease: 0.006 }),
  shorts: () => leg({ hem: 0.47, ease: 0.016, cling: 0.03, stand: 0.012, crease: 0.004 }),
  brief: () => leg({ hem: 0.68, ease: 0.012, cling: 0, stand: 0.012, crease: 0.003 }),
  bare: () => leg({ hem: 1 }),
  hose: () => leg({ hem: 1, hose: 0.4 }),
  sock: () => leg({ hem: 1, hose: 0.17 }),
  harem: () => leg({ hem: 0.12, ease: 0.03, cling: -0.02, crease: 0.009, cuff: 1 }),
  cropped: () => leg({ hem: 0.2, ease: 0.014, cling: 0.09, crease: 0.004 }),
};

// ---- skirts, and the seat of the trousers ----
export function skirt({
  top = 1.045,
  hem = 0.78,
  ease = 0.014,
  flare = 0,
  cling = 0.3,
  pleat = 0,
  wave = 0,
  key = KEY.low,
  tie = 0,
  seat = 0,
  melt = 0,
}) {
  const k = (RS += 1.7),
    C = 36,
    R = 14,
    y = (i) => (i === R - 1 ? hem + 0.012 : i ? mix(top - 0.004, hem, ((i - 1) / (R - 3)) ** (hem < 0.6 ? 1.15 : 1)) : top),
    rad = new Float32Array(R * (C + 1));
  for (let j = 0; j <= C; j++) {
    const a = (j / C) * TAU - PI;
    let last = 0;
    for (let i = 0; i < R; i++) {
      const s = y(i),
        d = i ? Math.abs(y(i - 1) - s) : 0,
        b = s > 0.8 ? skin.trunk(s, a) : 0;
      let r = Math.max(
        b + Math.max(0.011, ease * mix(0.5, 1, ss(top, top - 0.08, s))),
        last + (flare * ss(1, 0.85, s) - cling * ss(0.7, 0.9, s)) * d,
      );
      if (s < 0.8 && flare < 0) r = Math.max(r, 0.112 + 0.02 * Math.abs(Math.sin(a)));
      last = r;
      if (seat) r = b + mix(-0.014, 0.0075, ss(0.8, 0.9, s));
      if (pleat) r += pleat * ss(0.98, 0.9, s) * (j % 2 ? 1 : -1);
      if (wave) r += wave * ss(0.95, hem, s) * folds(a, s * 0.4, k);
      if (tie) r += tie * bell(a, 0.35, 0.25) * ss(1.1, 1.0, s) * 0.5;
      if (i === R - 1) r -= 0.012;
      if (melt)
        r = mix(b + 0.002, r, ss(top, top - 0.15, s)); // comes out from under the cloth above it
      else if (!i) r = b + 0.002;
      rad[i * (C + 1) + j] = r;
    }
  }
  return new Sheet(
    R,
    C,
    (_, u, i, j) => {
      const s = y(i),
        a = u * TAU - PI,
        o = s > 0.8 ? rays.trunk(s, a)[0][0] : -0.007,
        r = rad[i * (C + 1) + (j === C ? 0 : j)],
        p = [o + Math.cos(a) * r, s, Math.sin(a) * r];
      return {
        p,
        uv: [a * 0.17, s],
        w: [0, kneeW(s), hipW(s)],
        limb: T,
        key,
        n: seat ? smooth(p) : null,
        nw: 0.9,
        ao: (i === R - 1 ? 0.3 : 1) * (pleat ? (j % 2 ? 1 : mix(1, 0.6, ss(0.98, 0.9, s))) : 0.92 + 0.12 * (wave ? folds(a, s * 0.4, k) : 0)) * (seat ? 1 - 0.5 * bell(p[2], 0, 0.05) * ss(0.92, 0.82, s) : 1),
      };
    },
    { prio: Array.from({ length: R }, (_, i) => (i === R - 1 ? 0.05 : i === R - 2 ? 3 : 1)) },
  ); // prettier-ignore
}
export const SKIRTS = {
  seat: () => skirt({ seat: 1, hem: 0.785 }),
  pencil: () => skirt({ hem: 0.5, flare: -0.05, ease: 0.012 }),
  aline: () => skirt({ hem: 0.5, flare: 0.2, wave: 0.006 }),
  pleats: () => skirt({ hem: 0.47, flare: 0.17, pleat: 0.008 }),
  maxi: () => skirt({ hem: 0.13, flare: 0.13, wave: 0.014 }),
  sarong: () => skirt({ hem: 0.12, flare: -0.02, ease: 0.016, wave: 0.004, tie: 0.03 }),
  monk: () => skirt({ top: 1.16, hem: 0.24, flare: 0.03, ease: 0.034, wave: 0.016, key: KEY.top, melt: 1 }),
  mini: () => skirt({ hem: 0.63, flare: 0.16, wave: 0.004 }),
  midi: () => skirt({ hem: 0.3, flare: 0.16, wave: 0.011 }),
};

// ---- feet ----
// rows from heel to toe: x, height of the upper, half width, how far the sole stands out
function foot({ bulk = 0, tall = 1, sole = 0.022, wide = 1, toe = 1, lift = 0, bare = 0, key = KEY.shoe }) {
  const F = [[-0.071, 0.03, 0.006], [-0.069, 0.055, 0.021], [-0.058, 0.078, 0.03], [-0.035, 0.09, 0.034], [-0.005, 0.088, 0.034], [0.03, 0.074, 0.036], [0.065, 0.06, 0.04], [0.1, 0.05, 0.045], [0.135, 0.042, 0.046], [0.162, 0.036, 0.043], [0.182, 0.029, 0.033], [0.192, 0.02, 0.014]]; // prettier-ignore
  return new Sheet(
    F.length,
    14,
    (_, u, i) => {
      const [x, h0, w0] = F[i],
        a = u * TAU - PI / 2, // from the middle of the sole outward and over the top
        h =
          (x > 0.12 ? mix(h0, h0 * toe, 0.7) : h0) * (x < 0.02 ? mix(1, tall, 0.8) : 1) +
          (bare ? 0.012 : 0) +
          bulk * bell(x, 0.035, 0.065),
        c = Math.cos(a),
        s = Math.sin(a),
        w = w0 * wide * (s < -0.35 ? 1.03 : mix(1, 0.72, ss(-0.2, 1, s))),
        y = s < 0 ? mix(0, sole + 0.004, ss(-0.95, -0.2, s)) : mix(sole + 0.004, h, Math.sqrt(s) * 0.35 + s * 0.65),
        side = x * 0.12 + (x > 0.1 ? -0.006 : 0),
        z = 0.068 + side + Math.sign(c) * Math.abs(c) ** 0.7 * w;
      return {
        p: [x, y + lift * ss(0.05, -0.05, x), z],
        uv: [z - 0.068 - side, x],
        w: [1, 1, 1],
        limb: L,
        key,
        cover: bare ? (sole + 0.003 - y) * 40 : 1,
        ao: mix(0.55, 1, ss(0, 0.04, y)),
      };
    },
    {},
  );
}
export const FEET = {
  trainer: () => foot({ bulk: 0.02, sole: 0.03, wide: 1.1, toe: 1.3, tall: 1.06 }),
  leather: () => foot({ bulk: 0.01, sole: 0.014, wide: 0.96, toe: 0.95, tall: 0.95 }),
  thong: () => foot({ sole: 0.017, wide: 1.04, toe: 0.72, bare: 1 }),
  flat: () => foot({ sole: 0.009, wide: 0.93, toe: 0.85, tall: 0.62 }),
  sandal: () => foot({ sole: 0.02, wide: 1.0, toe: 0.72, bare: 1 }),
  bare: () => foot({ sole: 0.002, wide: 0.98, toe: 0.7, bare: 1, key: KEY.skin }),
};

// ---- things carried: every one is a body and two straps or sticks ----
const blob = (C, R, f, o) => new Sheet(R, C, (v, u, i, j) => f(v, u * TAU - PI, i, j), o);
// a box with rounded corners about c, half sizes h; e: 2 round .. 6 square
const pillow = (c, h, e, info, slack = 0, R = 12, C = 24) =>
  blob(C, R, (v, a, i) => {
    const t = mix(-PI / 2, PI / 2, i / (R - 1)),
      q = (x, k) => Math.sign(x) * Math.abs(x) ** k,
      r = Math.abs(Math.cos(t)) ** (2 / e),
      p = [
        c[0] + h[0] * q(Math.cos(a), 2 / e) * r * (1 - slack * 0.25 * Math.sin(t)),
        c[1] + h[1] * q(Math.sin(t), 2 / e),
        c[2] + h[2] * q(Math.sin(a), 2 / e) * r * (1 - slack * 0.8 * Math.sin(t)) * (1 + slack * 0.12 * Math.sin(3 * a + 4 * t)),
      ];
    return { p, uv: [a * 0.12, p[1]], ...info(p, a, t) };
  });
// a ribbon laid along points, w wide, lying on the body
function ribbon(path, w, info, { off = 0.02, side = null, n = 18, lie = true } = {}) {
  const c = curve(
      path.map((q, i) => [i / (path.length - 1), ...q]),
      60,
    ),
    at = (t) => [c(t, 0), c(t, 1), c(t, 2)];
  return new Sheet(
    2,
    n,
    (v, u) => {
      const a = at(Math.max(u - 0.02, 0)),
        b = at(Math.min(u + 0.02, 1)),
        t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      let p = at(u);
      if (lie) p = clear(p, off);
      const m = side || (lie ? smooth(p) : [0, 0, 1]),
        e = unit([m[1] * t[2] - m[2] * t[1], m[2] * t[0] - m[0] * t[2], m[0] * t[1] - m[1] * t[0]]),
        k = (v - 0.5) * w;
      return { p: [p[0] + e[0] * k, p[1] + e[1] * k, p[2] + e[2] * k], uv: [v * w, u], n: m, ...info(p, u) };
    },
    { flip: -1, wrap: false },
  );
}
const worn = (key) => (p) => ({ key, limb: T, w: [0, 0, p[1] < 1.15 ? hipW(p[1]) * 0.3 : 0] });
const NONE = null;
const packStrap = (s) => ribbon([[-0.1, 1.38, 0.07 * s], [-0.05, 1.45, 0.082 * s], [0.03, 1.42, 0.09 * s], [0.09, 1.32, 0.1 * s], [0.095, 1.2, 0.115 * s], [0.04, 1.1, 0.15 * s], [-0.08, 1.05, 0.15 * s]], 0.036, worn(KEY.gear), { off: 0.022 }); // prettier-ignore
const bagLoop = (z) => ribbon([[z, 1.0, 0.232], [z * 0.8, 1.2, 0.205], [z * 0.35, 1.4, 0.13], [0, 1.455, 0.098], [-z * 0.35, 1.4, 0.12]], 0.02, (p) => ({ key: KEY.gear, limb: T, w: [0, 0, 0] }), { off: 0.018 }); // prettier-ignore
export const GEAR = {
  pack: () => [pillow([-0.2, 1.2, 0], [0.085, 0.2, 0.142], 3.4, (p, a, t) => ({ key: KEY.gear, limb: T, ao: mix(0.55, 1, ss(-0.115, -0.2, p[0])) })), packStrap(1), packStrap(-1)],
  tote: () => [pillow([0.01, 0.86, 0.236], [0.165, 0.16, 0.034], 6, (p) => ({ key: KEY.gear, limb: T, w: [0, 0, 0] }), 0.8), bagLoop(0.1), bagLoop(-0.07)],
  cross: () => [
    pillow([0.05, 0.93, 0.195], [0.095, 0.07, 0.035], 4, worn(KEY.gear)),
    ribbon([[0.06, 0.99, 0.185], [0.1, 1.12, 0.09], [0.1, 1.28, -0.02], [0.02, 1.44, -0.085], [-0.1, 1.38, -0.05], [-0.11, 1.2, 0.05], [-0.09, 1.04, 0.13], [0.02, 0.98, 0.19]], 0.026, worn(KEY.gear), { n: 24, off: 0.02 }),
    NONE,
  ],
  apron: () => [apron(), ribbon([[0.105, 1.3, 0.075], [0.02, 1.445, 0.07], [-0.09, 1.45, 0], [0.02, 1.445, -0.07], [0.105, 1.3, -0.075]], 0.016, worn(KEY.gear), { off: 0.018 }), ribbon([[0.05, 1.04, 0.15], [-0.05, 1.045, 0.14], [-0.1, 1.05, 0], [-0.05, 1.045, -0.14], [0.05, 1.04, -0.15]], 0.02, worn(KEY.gear), { off: 0.024 })],
  pass: () => [pillow([0.124, 1.075, 0], [0.003, 0.046, 0.032], 6, () => ({ key: KEY.clear, limb: T })), ribbon([[-0.08, 1.45, 0], [0.01, 1.445, 0.066], [0.08, 1.35, 0.052], [0.112, 1.2, 0.02], [0.122, 1.12, 0.004]], 0.012, worn(KEY.trim), { off: 0.016 }), ribbon([[-0.08, 1.45, 0], [0.01, 1.445, -0.066], [0.08, 1.35, -0.052], [0.112, 1.2, -0.02], [0.122, 1.12, -0.004]], 0.012, worn(KEY.trim), { off: 0.016 })],
  poncho: () => [poncho(), NONE, NONE],
}; // prettier-ignore
function apron() {
  return new Sheet(
    12,
    24,
    (v, u, i) => {
      const s = mix(1.31, 0.57, v),
        w = mix(0.62, 1.22, ss(1.12, 1.02, s)),
        a = (u * 2 - 1) * w,
        b = s > 0.8 ? skin.trunk(s, a) : skin.trunk(0.86, a) + 0.01 * (0.86 - s),
        r = Math.max(b, s < 1.05 ? skin.trunk(1.0, a) : 0) + 0.024 + 0.004 * folds(a, s, 3) * ss(1, 0.7, s),
        o = rays.trunk(Math.min(Math.max(s, 0.8), 1.28), a)[0][0],
        p = s > 1.28 ? [o + Math.cos(a) * r, s, Math.sin(a) * r] : [o + Math.cos(a) * r, s, Math.sin(a) * r];
      return { p, uv: [a * 0.15, s], limb: T, key: KEY.gear, w: [0, kneeW(s), hipW(s)], ao: 0.95 };
    },
    { flip: -1, wrap: false },
  );
}
function poncho() {
  return new Sheet(
    12,
    24,
    (v, u, i) => {
      const a = u * TAU - PI,
        s = mix(1.475, 0.66 + 0.05 * Math.cos(2 * a), v ** 0.9),
        t = ss(1.47, 1.3, s),
        k = 1 + 0.12 * ss(1.3, 0.7, s),
        x = mix(0.062, 0.175, t) * k,
        z = mix(0.062, 0.285, t) * k,
        f = 0.012 * folds(a, s * 0.5, 5) * t,
        p = clear([-0.02 + Math.cos(a) * (x + f), s, Math.sin(a) * (z + f)], 0.022);
      return {
        p,
        uv: [a * 0.2, s],
        limb: T,
        key: KEY.gear,
        w: [0, kneeW(s) * 0.6, s < 1.15 ? hipW(s) * 0.35 : 0],
        ao: 0.92 + 0.1 * folds(a, s * 0.5, 5),
      };
    },
    {},
  );
}
// ---- things in the hand ----
const held = (key) => () => ({ key, limb: A, w: [1, 1, 1] });
const inArm = (S) => {
  // a sheet drawn in the frame of the hanging arm
  for (let i = 0; i < S.P.length; i += 3) {
    S.P.set(arm([S.P[i], S.P[i + 1], S.P[i + 2]]), i);
    S.N.set(armDir([S.N[i], S.N[i + 1], S.N[i + 2]]), i);
  }
  return S;
};
const turned = (rows, info, C = 24, axis = 'y', wob = null) =>
  new Sheet(rows.length, C, (_, u, i) => {
    const a = u * TAU - PI,
      [r, h, k = 1] = rows[i],
      q = r * (wob ? wob(a, r) : 1),
      p = axis === 'y' ? [Math.cos(a) * q, h, Math.sin(a) * q * k] : [h, Math.sin(a) * q, Math.cos(a) * q * k];
    return { p, uv: [a / TAU, r], ...info(p, a, i) };
  }); // prettier-ignore
const pad = (rows, n = 12) => {
  while (rows.length < n) rows.push(rows[rows.length - 1]);
  return rows;
};
const shift = (S, d) => {
  for (let i = 0; i < S.P.length; i++) S.P[i] += d[i % 3];
  return S;
};
const lean = (S, x, z) => {
  for (let i = 0; i < S.P.length; i += 3) {
    S.P[i] += S.P[i + 1] * x;
    S.P[i + 2] += S.P[i + 1] * z;
  }
  return S;
};
const stick = (a, b, r, info, key) =>
  new Sheet(2, 18, (v, u) => {
    const t = u * TAU;
    return {
      p: [mix(a[0], b[0], v) + Math.cos(t) * r, mix(a[1], b[1], v), mix(a[2], b[2], v) + Math.sin(t) * r],
      uv: [u, v],
      ...info(),
    };
  });
const free =
  (key, ao = 1) =>
  () => ({ key, limb: H, ao });
const canopy = [[0.001, 0.86], [0.09, 0.852], [0.19, 0.828], [0.3, 0.783], [0.39, 0.728], [0.46, 0.665], [0.5, 0.612], [0.497, 0.608], [0.45, 0.66], [0.33, 0.752], [0.17, 0.82], [0.002, 0.848]]; // prettier-ignore
export const HOLD = {
  phone: () => [inArm(pillow([0.004, -0.648, -0.029], [0.037, 0.077, 0.0048], 9, (p) => ({ key: p[2] < -0.0325 && Math.abs(p[0] - 0.004) < 0.034 ? KEY.screen : KEY.dark, limb: A, w: [1, 1, 1] }))), NONE, NONE],
  bag: () => [
    pillow([0, -0.3, 0], [0.12, 0.15, 0.05], 5, () => ({ key: KEY.gear, limb: H, w: [1, 0, 0] }), 1),
    ribbon([[-0.07, -0.16, 0.03], [-0.03, -0.03, 0.01], [0, 0, 0], [0.03, -0.03, 0.01], [0.07, -0.16, 0.03]], 0.014, () => ({ key: KEY.gear, limb: H, w: [1, 0, 0] }), { lie: false }),
    ribbon([[-0.07, -0.16, -0.03], [-0.03, -0.03, -0.01], [0, 0, 0], [0.03, -0.03, -0.01], [0.07, -0.16, -0.03]], 0.014, () => ({ key: KEY.gear, limb: H, w: [1, 0, 0] }), { lie: false }),
  ],
  brolly: () => [
    Object.assign(lean(turned(canopy, (p, a, i) => ({ key: KEY.brolly, limb: H, ao: i > 6 ? 0.5 : 1 }), 24, 'y', (a, r) => 1 - 0.07 * ss(0.2, 0.5, r) * Math.cos(a * 8) ** 2), -0.24, -0.16), { mark: { far: 6 } }),
    lean(stick([0, -0.12, 0], [0, 0.86, 0], 0.006, free(KEY.dark)), -0.24, -0.16),
    NONE,
  ],
  cup: () => [
    shift(inArm(turned(pad([[0.001, -0.052], [0.026, -0.052], [0.03, 0], [0.036, 0.055], [0.038, 0.06], [0.034, 0.072], [0.018, 0.082], [0.001, 0.083]]), held(KEY.clear), 24, 'x')), armDir([0, -0.645, -0.042])),
    NONE,
    NONE,
  ],
  bowl: () => [
    shift(turned(pad([[0.001, 0.9], [0.05, 0.905], [0.095, 0.94], [0.112, 0.99], [0.108, 1.03], [0.09, 1.055], [0.092, 1.062], [0.06, 1.082], [0.02, 1.09], [0.001, 1.09]]), (p) => ({ key: KEY.dark, limb: T })), [0.245, 0, 0]),
    ribbon([[0.2, 1.05, 0.08], [0.08, 1.3, 0.11], [-0.02, 1.445, 0.075], [-0.1, 1.3, -0.02], [0.02, 1.1, -0.15], [0.18, 1.04, -0.08]], 0.03, worn(KEY.top), { off: 0.03 }),
    NONE,
  ],
}; // prettier-ignore

// ---- hats and collars ----
const HC = [-0.008, 0, 0]; // over the crown
const onHead = (S) => {
  for (let i = 0; i < S.P.length; i += 3) {
    const y = S.P[i + 1] - 1.64,
      x = S.P[i];
    S.P[i] = x * 0.996 + y * 0.09 + HC[0]; // tipped back a little
    S.P[i + 1] = 1.64 + y - x * 0.09;
  }
  return S;
};
const hat = (rows, out, key = KEY.hat, wob = 0) =>
  onHead(
    new Sheet(
      rows.length,
      24,
      (_, u, i) => {
        const a = u * TAU - PI,
          [r, y, b = 0, dy = 0] = rows[i],
          k = b * out(a),
          q = r + k,
          p = [
            Math.cos(a) * (q + r * 0.02),
            y + dy * (k / Math.max(b, 1e-4)) + wob * Math.sin(3 * a + 1) * b,
            Math.sin(a) * (r * 0.84 + k),
          ];
        return { p, uv: [a * 0.1, y], w: [1, 0, 0], limb: T, key, ao: b < 0 ? 0.5 : 1 };
      },
      {},
    ),
  );
const peak = (a) => Math.sqrt(Math.max(0, 1 - (Math.abs(a) / 0.95) ** 2)),
  round = () => 1;
export const HATS = {
  cap: () => [hat([[0.001, 1.733], [0.05, 1.727], [0.083, 1.706], [0.101, 1.672], [0.1065, 1.636], [0.107, 1.626], [0.107, 1.624, 0.072, -0.012], [0.107, 1.62, 0.07, -0.012], [0.1, 1.622]], peak)],
  sun: () => [hat([[0.001, 1.74], [0.055, 1.737], [0.086, 1.72], [0.1, 1.685], [0.107, 1.65], [0.11, 1.64, 0.05, -0.008], [0.11, 1.636, 0.1, -0.028], [0.11, 1.632, 0.1, -0.028], [0.105, 1.64]], round, KEY.hat, 0.1)],
  ngob: () => [hat([[0.001, 1.775], [0.06, 1.77], [0.092, 1.762], [0.1, 1.73], [0.1, 1.715, 0.03, -0.01], [0.1, 1.71, 0.09, -0.045], [0.1, 1.705, 0.125, -0.07], [0.1, 1.698, 0.122, -0.07], [0.1, 1.69]], round)],
  bucket: () => [hat([[0.001, 1.732], [0.07, 1.73], [0.093, 1.715], [0.103, 1.68], [0.108, 1.648], [0.108, 1.645, 0.022, -0.018], [0.108, 1.642, 0.048, -0.045], [0.108, 1.638, 0.046, -0.045], [0.104, 1.64]], round)],
}; // prettier-ignore
// a folded collar: up the neck, over, and down to its points
const collar = (o) =>
  new Sheet(
    5,
    18,
    (_, u, i) => {
      const a = (u * 2 - 1) * (PI - o.gap), // 0 at the nape
        t = PI - a,
        f = ss(1.7, 2.8, Math.abs(a)), // towards the front, where it opens
        line = o.neck(t),
        on = (s, off, da = 0) => point('trunk', s, t + da, skin.trunk(s, t + da) + off),
        base = on(line - 0.006, 0.009),
        r = mix(0.0655, Math.hypot(base[0] + 0.014, base[2]) * 0.98, 0.75 * f),
        top = [-0.014 + Math.cos(t) * r, base[1] + mix(0.034, 0.014, f), Math.sin(t) * r],
        tip = on(line - 0.02 - 0.03 * f * o.point, 0.02, 0.3 * f * o.point * Math.sign(a)),
        p =
          i === 0
            ? base
            : i === 1
              ? top
              : i === 2
                ? [top[0] + Math.cos(t) * 0.006, top[1] + 0.002, top[2] + Math.sin(t) * 0.006]
                : i === 3
                  ? [0, 1, 2].map((k) => mix(top[k], tip[k], 0.5) + [Math.cos(t), 0.5, Math.sin(t)][k] * 0.007)
                  : tip;
      return { p, uv: [a * 0.06, p[1]], w: [0, 0, 0], limb: T, key: o.key ?? KEY.top, ao: i < 1 ? 0.5 : 1 };
    },
    { flip: 1, wrap: false },
  );
const hood = () => {
  const C = 18;
  return new Sheet(
    5,
    C,
    (_, u, i) => {
      const t = (u * 2 - 1) * 2.5,
        c = [-0.045 - Math.cos(t) * 0.068, 1.432 - 0.05 * Math.cos(t), Math.sin(t) * 0.085],
        b = (i / 4) * TAU,
        r = 0.032 * (0.45 + 0.55 * Math.max(0, Math.cos(t * 0.6)));
      return { p: [c[0] - Math.cos(t) * Math.cos(b) * r, c[1] + Math.sin(b) * r, c[2] + Math.sin(t) * Math.cos(b) * r], uv: [t * 0.08, b * 0.02], w: [0, 0, 0], limb: T, key: KEY.top };
    },
    {},
  );
}; // prettier-ignore
const sash = () =>
  new Sheet(
    5,
    18,
    (_, u, i) => {
      const q = mix(-1, 1, u),
        z = mix(0.15, -0.075, Math.abs(q)),
        c = clear([q > 0 ? 0.09 - 0.07 * q ** 3 : -0.1 + 0.06 * -(q ** 3), mix(1.245, 1.445, Math.abs(q)), z], 0.014),
        b = (i / 4) * TAU,
        n = smooth(c);
      return { p: [c[0] + n[0] * Math.cos(b) * 0.012, c[1] + n[1] * Math.cos(b) * 0.012 + Math.sin(b) * 0.022, c[2] + n[2] * Math.cos(b) * 0.012 + Math.sin(b) * 0.012], uv: [u, b * 0.02], w: [0, 0, 0], limb: T, key: KEY.top }; // prettier-ignore
    },
    {},
  );
export const COLLARS = { shirt: () => [collar({ gap: 0.02, point: 1, neck: vee(0.05) })], polo: () => [collar({ gap: 0.12, point: 0.6, neck: crew, key: KEY.trim })], hood: () => [hood()], sash: () => [sash()] }; // prettier-ignore

// ---- racks and levels ----
const rack = (o) => Object.values(o),
  H1 = (f) => () => {
    const { palm, fingers, thumb, mitt } = f();
    return [palm, ...fingers, thumb, mitt];
  };
// For each slot: what hangs on its rack, and how finely every sheet is cut at the five levels: [rows, columns], 0 = left out.
const HEAD = [[24, 26], [13, 16], [7, 8], [4, 6], [3, 4]], EAR = [[6, 8], [4, 6], 0, 0, 0], FINGER = [[6, 6], 0, 0, 0, 0],
  STRAP = [[2, 18], [2, 8], [2, 4], 0, 0], ARMS = [[16, 12], [9, 8], [5, 5], [4, 4], [2, 4]], LEG_ = [[17, 14], [10, 10], [6, 6], [4, 4], [3, 4]], SHOE = [[12, 12], [7, 8], [4, 5], [2, 4], 0]; // prettier-ignore
const PALMS = [[[7, 10], 0, 0, 0, 0], FINGER, FINGER, FINGER, FINGER, [[6, 6], [3, 4], 0, 0, 0], [0, [5, 6], [3, 4], 0, 0]]; // prettier-ignore
export const SLOTS = [
  { name: 'head', rack: rack(HEADS).map((v) => () => [head(v), ear(1), ear(-1)]), cut: [HEAD, EAR, EAR] },
  { name: 'hair', rack: rack(HAIR), cut: [[[15, 28], [9, 16], [6, 8], [4, 6], [3, 4]], [[8, 10], [6, 6], [4, 4], [3, 3], 0]] },
  { name: 'trunk', rack: rack(TRUNKS), cut: [[[22, 28], [11, 16], [7, 8], [4, 6], [3, 4]]] },
  { name: 'neck', rack: [() => [neck()]], cut: [[[7, 14], [3, 8], [2, 6], 0, 0]] },
  { name: 'armR', rack: rack(SLEEVES).map((f) => () => [f()]), cut: [ARMS] },
  { name: 'armL', like: 'armR', cut: [ARMS] },
  { name: 'handR', rack: rack(HANDS).map(H1), cut: PALMS },
  { name: 'handL', like: 'handR', cut: PALMS },
  { name: 'legR', rack: rack(LEGS).map((f) => () => [f()]), cut: [LEG_] },
  { name: 'legL', like: 'legR', cut: [LEG_] },
  { name: 'skirt', rack: rack(SKIRTS).map((f) => () => [f()]), cut: [[[12, 32], [7, 18], [4, 10], [3, 6], [2, 4]]] },
  { name: 'footR', rack: rack(FEET).map((f) => () => [f()]), cut: [SHOE] },
  { name: 'footL', like: 'footR', cut: [SHOE] },
  { name: 'gear', rack: rack(GEAR), cut: [[[12, 20], [7, 12], [4, 6], [3, 5], 0], STRAP, STRAP] },
  { name: 'hold', rack: rack(HOLD), cut: [[[12, 20], [7, 12], [4, 7], [3, 6], [2, 6]], STRAP, STRAP] },
  { name: 'hat', rack: rack(HATS), cut: [[[9, 24], [6, 14], [4, 8], [3, 6], 0]] },
  { name: 'collar', rack: rack(COLLARS), cut: [[[5, 18], [4, 12], 0, 0, 0]] },
]; // prettier-ignore
const LEFT = /L$/,
  WIDE = 1024; // points to a line of the table
export const names = { head: HEADS, hair: HAIR, trunk: TRUNKS, arm: SLEEVES, hand: HANDS, leg: LEGS, skirt: SKIRTS, foot: FEET, gear: GEAR, hold: HOLD, hat: HATS, collar: COLLARS }; // prettier-ignore
const number = {};
for (const k in names) Object.keys(names[k]).forEach((n, i) => ((number[k] ??= {})[n] = i));
export { number };

// Makes room for the table and the five geometries; the shapes themselves are cut by the jobs, a millisecond or two each.
export function figures() {
  const by = {},
    levels = [0, 1, 2, 3, 4].map(() => ({ v: [], i: [] }));
  let total = 0;
  for (const s of SLOTS) {
    by[s.name] = s;
    s.size = s.cut[0].map((_, l) => s.cut.reduce((n, c) => n + (c[l] ? c[l][0] * (c[l][1] + 1) : 0), 0));
    s.base = s.like
      ? by[s.like].base
      : s.size.map((n) => {
          const b = total;
          total += n * s.rack.length;
          return b;
        });
  }
  for (const [n, s] of SLOTS.entries())
    levels.forEach(({ v, i }, l) => {
      const o = v.length / 4;
      for (let k = 0; k < s.size[l]; k++) v.push(s.base[l] + k, s.size[l], n, LEFT.test(s.name) ? -1 : 1);
      let q = o;
      for (const c of s.cut) {
        if (!c[l]) continue;
        const [R, C] = c[l];
        for (let r = 0; r < R - 1; r++)
          for (let j = 0; j < C; j++) {
            const a = q + r * (C + 1) + j,
              d = a + C + 1;
            // left limbs are mirrored, so they are wound the other way
            LEFT.test(s.name) ? i.push(a, a + 1, d, a + 1, d + 1, d) : i.push(a, d, a + 1, a + 1, d, d + 1);
          }
        q += R * (C + 1);
      }
    });
  const rows = Math.ceil(total / WIDE),
    data = new Float32Array(rows * WIDE * 8),
    table = new THREE.DataTexture(data, WIDE * 2, rows, THREE.RGBAFormat, THREE.FloatType);
  table.internalFormat = 'RGBA32F';
  const q12 = (x) => Math.round(clamp(x) * 4095),
    q8 = (x) => Math.round(clamp(x) * 255);
  let o = 0;
  const put = (p, n, d) => {
    const s = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]);
    let x = n[0] / s,
      z = n[2] / s;
    if (n[1] < 0) [x, z] = [(1 - Math.abs(z)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (z < 0 ? -1 : 1)];
    data[o] = p[0];
    data[o + 1] = p[1];
    data[o + 2] = p[2];
    data[o + 3] = d[5] + 8 * d[4] + 128 * Math.round(clamp(d[3]) * 127);
    data[o + 4] = q12(x * 0.5 + 0.5) + 4096 * q12(z * 0.5 + 0.5);
    data[o + 5] = q12(d[0] * 0.25 + 0.5) + 4096 * q12(d[1] * 0.25 + 0.5);
    data[o + 6] = q8(d[6]) + 256 * q8(d[7]) + 65536 * q8(d[8]);
    data[o + 7] = d[2];
    o += 8;
  };
  const jobs = [...measureBody];
  // half of every face ahead of its turn
  for (const v of Object.values(HEADS)) jobs.push(() => carve(v, 0, 16));
  for (const s of SLOTS) {
    if (s.like) continue;
    s.rack.forEach((make, k) =>
      jobs.push(() => {
        const S = make();
        for (let l = 0; l < 5; l++) {
          o = (s.base[l] + k * s.size[l]) * 8;
          s.cut.forEach((c, i) => {
            if (!c[l]) return;
            const q = S[i],
              [R, C] = c[l],
              end = o + R * (C + 1) * 8;
            // far away there is no room for the points in which a shape closes: it is cut off just before them
            const far = l > 2;
            if (q)
              q.write(
                q.rows(
                  R,
                  far ? (q.mark?.first ?? +q.point(0)) : 0,
                  q.mark?.[far ? 'far' : 'near'] ?? q.R - 1 - (far && q.point(q.R - 1)),
                ),
                C,
                put,
              );
            o = end;
          });
        }
      }),
    );
  }
  jobs.push(() => (table.needsUpdate = true));
  return {
    table,
    jobs,
    total,
    levels: levels.map(({ v, i }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(v), 4));
      g.setIndex(new THREE.BufferAttribute(v.length / 4 > 65535 ? new Uint32Array(i) : new Uint16Array(i), 1));
      return g;
    }),
  };
}
