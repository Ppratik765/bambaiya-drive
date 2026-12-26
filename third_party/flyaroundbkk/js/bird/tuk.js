// A flying tuk-tuk, seen mostly from behind: candy red over chrome, a quilted bench, a fringed canopy, two jets under the tail, and three
// wheels that lie down flat in the air and hold it up. Axes: x forward, y up, z right, metres; y = 0 is the road when it stands.
import { Mesh, mix, ss } from '../traffic/mesh.js';
import { K } from '../traffic/kinds.js';
import { person } from '../traffic/rider.js';
const { sin, cos, PI, max, min, abs, exp, hypot } = Math,
  TAU = 2 * PI,
  S2 = [1, -1],
  seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
// what a surface is made of; numbers the traffic (kinds.js) needs here too keep their meaning: 2 visor, 3 rubber, 4 tyre, 8 chrome, 9 cloth,
// 10 skin, 16 helmet, 20 mirror. Read by skin.js
export const F = {
  body: 0, // lacquer: aW = (way along the shell, height)
  gold: 1,
  quilt: 5, // buttoned vinyl: aW in metres
  roof: 6, // canopy: aW = (x, way round from edge to edge)
  fringe: 7,
  steel: 11, // embossed sheet: aW in metres
  neon: 15, // aC = colour, aW.x = way along the tube
  glass: 12,
  lamp: 13, // aW = place on the lens
  tail: 14,
  pipe: 17, // nozzle outside: aW.x = 0 cold .. 1 at the lip
  fire: 18, // and inside: aW.x = 0 deep .. 1 lip
  hub: 19, // the lifting side of a wheel: aW = place on it, 1 at the rim
  logo: 21, // glass tubes on the tail: aW on the sheet
  sign: 22, // lit box over the roof: aW on the sheet
  plate: 23,
  scarf: 24, // aW.x = way along it
  mat: 25,
  bead: 26,
};
// moving parts: the shader turns them. 1 front wheel, 2 right, 3 left, 4 the bars
export const PART = { front: 1, right: 2, left: 3, bars: 4 };
export const WHEEL = [
  [1.3, 0.255, 0],
  [-0.9, 0.275, 0.6],
  [-0.9, 0.275, -0.6],
];
export const BARS = [0.98, 1.08, 0];
export const JET = [-1.78, 0.33, 0.3]; // the lip of the right one
export const LAMP = [1.55, 0.86, 0];
export const TAIL = [-1.53, 0.66, 0.52];
const RED = [1, 1, 1],
  CHROME = [0.76, 0.77, 0.78],
  GOLD = [0.83, 0.56, 0.17],
  BLACK = [0.014, 0.014, 0.016],
  PINK = [1, 0.06, 0.42],
  CYAN = [0.05, 0.72, 1],
  AMBER = [1, 0.42, 0.05];
const HW = 0.655; // half the width of the tub

// ---- the shell of the passengers' tub: one wall that runs from the right step round the tail to the left one ----
// way along it from the middle of the tail: [x, z, outward x, outward z]
function plan(s) {
  const R = 0.17,
    a = HW - R,
    b = a + (PI / 2) * R;
  const bow = (z) => -1.5 - 0.035 * (1 - (z / HW) ** 2);
  if (s < a) return [bow(s), s, -1, 0.05 * (s / a)];
  if (s < b) {
    const t = (s - a) / R;
    return [bow(a) + R - cos(t) * R, a + sin(t) * R, -cos(t), sin(t)];
  }
  return [bow(a) + R + (s - b), HW, 0, 1];
}
const LEN = HW - 0.17 + (PI / 2) * 0.17 + 1.4;
const belt = (x) => mix(0.63, 0.985, ss(0.14, -1.15, x)) + 0.03 * ss(-1.1, -1.5, x); // its upper edge
function tub(b) {
  const T = [0, 0.03, 0.09, 0.17, 0.27, 0.38, 0.49, 0.58, 0.66, 0.74, 0.83, 0.92, 0.965, 0.99, 1];
  const row = (s) => {
    const [x, z, nx, nz] = plan(s),
      y1 = belt(x),
      y0 = 0.3;
    const side = ss(0.1, 0.9, nz),
      arch = side * exp(-(((x + 0.9) / 0.4) ** 4)); // swells over the wheel
    const out = T.map((t) => {
      const o =
          -0.075 * (1 - ss(0, 0.13, t)) ** 2 +
          arch * 0.085 * ss(0.0, 0.2, t) * (1 - ss(0.5, 0.8, t)) +
          0.018 * sin(PI * t) -
          0.03 * ss(0.93, 1, t) ** 2,
        q = nz > 0.98 ? 1 : nz;
      return [x + nx * o, mix(y0, y1, t) + (t > 0.95 ? 0.012 * sin(((t - 0.95) / 0.05) * PI) : 0), max(z + q * o, 0)];
    });
    // over the lip and down inside
    const inn = [[1, 0.055], [0.93, 0.07], [0.5, 0.075], [0.05, 0.075]].map(([t, d]) => [x - nx * d, mix(y0, y1, t) - 0.004, max(z - nz * d, 0)]); // prettier-ignore
    return out.concat(inn);
  };
  const n = 46,
    at = (i) => LEN * (i / n) ** 0.92,
    P = seq(n, (_, i) => row(at(i))),
    J = T.length;
  b.ink(RED, F.body).sheet(P, {
    mirror: true,
    out: 1,
    mat: (i, j) => (j >= J ? F.mat : F.body),
    ink: (i, j) => (j >= J ? [0.05, 0.02, 0.02] : RED),
    uv: (i, j) => [at(i), P[i][min(j, J - 1)][1]],
    hardJ: [J - 1],
  });
  // chrome along the lip, gold lower down, a tube of light at the foot
  for (const s of S2) {
    const run = (t, o, i0 = 0, i1 = n) =>
      seq(i1 - i0, (_, i) => {
        const [x, z, nx, nz] = plan(at(i + i0)),
          j = T.findIndex((q) => q >= t),
          p = P[i + i0][max(j, 0)];
        return [p[0] + nx * o, p[1], s * (z < 1e-6 ? 0 : p[2] + nz * o)];
      });
    b.ink(CHROME, K.chrome).tube(run(0.99, -0.012), 0.017, 8);
    b.ink(GOLD, F.gold).tube(run(0.17, 0.006), 0.0095, 6);
    const N = run(0.03, 0.012).map((p) => [p[0], p[1] - 0.016, p[2]]);
    b.ink(CYAN, F.neon).tube(N, 0.0135, 7, { uv: (i) => [(i / n) * LEN, 0] });
    // a closed end where the shell stops at the step
    const e = P[n].slice(0, J).map((p) => [p[0], p[1], p[2] * s]),
      f = e.map((p) => [p[0] - 0.0, p[1], p[2] - 0.075 * s]);
    b.ink(RED, F.body).sheet([e, f], { out: 1 * s, uv: (i, j) => [LEN, e[j][1]] });
    b.ink(CHROME, K.chrome).tube([[0.045, 0.3, s * (HW - 0.03)], [0.052, 0.47, s * (HW + 0.0)], [0.052, 0.62, s * (HW - 0.012)]], 0.013, 6); // prettier-ignore
  }
}
// ---- the tail: embossed steel, the sign, lamps in chromed cups, jets ----
function tail(b) {
  const bow = (z) => -1.5 - 0.035 * (1 - (z / HW) ** 2);
  const on = (z, y, o) => [bow(z) - o, y, z];
  // sheet of quilted steel between the lamps, held by a gold frame
  const W = 0.375,
    y0 = 0.525,
    y1 = 0.925;
  b.ink(CHROME, F.steel).sheet(
    [y0, y0 + 0.012, y1 - 0.012, y1].map((y, i) => seq(12, (t) => on(mix(-W, W, t), y, i === 0 || i === 3 ? 0.012 : 0.026))),
    { out: [0, 0.7, 0], uv: (i, j) => [mix(-W, W, j / 12), [y0, y0, y1, y1][i]] },
  );
  b.ink(GOLD, F.gold).tube([...seq(12, (t) => on(mix(-W, W, t), y0, 0.026)), ...seq(4, (t) => on(W, mix(y0 + 0.02, y1 - 0.02, t), 0.026)), ...seq(12, (t) => on(mix(W, -W, t), y1, 0.026)), ...seq(4, (t) => on(-W, mix(y1 - 0.02, y0 + 0.02, t), 0.026)), on(-W, y0, 0.026)], 0.0085, 6); // prettier-ignore
  // the mark in glass tubing, standing off the steel
  const lw = 0.2,
    h = (lw * 2 * 126.5) / 149.7 / 2;
  b.ink(PINK, F.logo).quad(on(-lw, 0.725 - h, 0.05), on(lw, 0.725 - h, 0.05), on(lw, 0.725 + h, 0.05), on(-lw, 0.725 + h, 0.05), [[0, 0], [1, 0], [1, 1], [0, 1]], [-1, 0, 0]); // prettier-ignore
  // lamps, two a side
  for (const s of S2)
    for (const [y, r, k] of [
      [0.815, 0.078, 0],
      [0.625, 0.078, 1],
    ]) {
      const c = [bow(0.515) - 0.012, y, s * 0.515];
      const prof = [[r * 1.0, 0.05], [r * 1.16, 0.02], [r * 1.24, -0.012], [r * 1.2, -0.034], [r * 1.08, -0.038], [r * 1.0, -0.02]]; // prettier-ignore
      b.ink(CHROME, K.chrome).lathe(c, 0, prof, 26, { out: c });
      const n = 26,
        D = [1, 0.8, 0.5, 0.2, 0];
      b.ink(k ? AMBER : [1, 0.03, 0.02], F.tail).sheet(
        D.map((q) => seq(n, (t) => [c[0] - 0.018 - 0.022 * (1 - q * q), c[1] + sin(t * TAU) * r * q, c[2] + cos(t * TAU) * r * q])),
        { loop: true, out: [0, y, c[2]], uv: (i, j) => [cos((j / n) * TAU) * D[i], sin((j / n) * TAU) * D[i]] },
      );
    }
  // plate under a little lamp
  const py = 0.43,
    pw = 0.17,
    ph = 0.062;
  b.ink([0.02, 0.02, 0.022], K.dark).soft(bow(0) - 0.022, py, 0, 0.012, ph * 2 + 0.02, pw * 2 + 0.02, 0.005);
  b.ink([1, 1, 1], F.plate).quad([bow(0) - 0.03, py - ph, -pw], [bow(0) - 0.03, py - ph, pw], [bow(0) - 0.03, py + ph, pw], [bow(0) - 0.03, py + ph, -pw], [[0, 0], [1, 0], [1, 1], [0, 1]], [-1, 0, 0]); // prettier-ignore
  b.ink(CHROME, K.chrome).soft(bow(0) - 0.045, py + ph + 0.018, 0, 0.05, 0.02, 0.16, 0.008);
  // bumper: two bent tubes and what holds them
  for (const [y, r] of [
    [0.345, 0.021],
    [0.285, 0.015],
  ])
    b.ink(CHROME, K.chrome).tube(
      seq(20, (t) => {
        const a = mix(-1, 1, t),
          c = ss(0.72, 1, abs(a));
        return [-1.615 + 0.2 * c * c - 0.02 * (1 - a * a), y, a * 0.64];
      }),
      r,
      9,
      { cap: true },
    );
  // jets: turned bells with a ring of petals, their pipes running forward under the floor
  for (const s of S2) {
    const c = [0, JET[1] - 0.03, s * JET[2]];
    const O = [[0.055, -0.95], [0.062, -1.02], [0.062, -1.2], [0.085, -1.26], [0.112, -1.33], [0.122, -1.4], [0.122, -1.47], [0.13, -1.475], [0.13, -1.5], [0.118, -1.505], [0.11, -1.6], [0.12, -1.69], [0.135, -1.765], [0.139, -1.78]]; // prettier-ignore
    b.ink(CHROME, F.pipe).lathe(c, 0, O, 30, { uv: (i) => [ss(-1.35, -1.78, O[i][1]), 0], out: 1, hardI: [6, 8] });
    const I = [[0.139, -1.78], [0.128, -1.782], [0.108, -1.7], [0.094, -1.6], [0.06, -1.5], [0, -1.47]]; // prettier-ignore
    b.ink([1, 1, 1], F.fire).lathe(c, 0, I, 30, { uv: (i) => [1 - i / 5, 0], out: -1 });
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU,
        p = (x, r) => [x, c[1] + sin(a) * r, c[2] + cos(a) * r];
      b.ink(CHROME, F.pipe).tube([p(-1.52, 0.121), p(-1.61, 0.115), p(-1.7, 0.125), p(-1.768, 0.14)], [0.004, 0.006, 0.006, 0.003], 5, { uv: (i) => [0.3 + i * 0.2, 0] }); // prettier-ignore
    }
    b.ink(GOLD, F.gold).lathe(c, 0, [[0.123, -1.4], [0.13, -1.41], [0.13, -1.43], [0.123, -1.44]], 30); // prettier-ignore
    b.ink(CHROME, F.pipe).tube([[-0.95, c[1], c[2]], [-0.6, c[1] - 0.02, c[2] * 0.95], [-0.1, 0.24, c[2] * 0.8], [0.4, 0.235, c[2] * 0.7]], 0.036, 10); // prettier-ignore
  }
}
// ---- seats: rolls and buttons are in the shader, the body of the cushion here ----
function cushion(b, [x, y, z], [l, h, w], turn, r = 0.05, mat = F.quilt, ink = [0.42, 0.012, 0.022]) {
  b.put([x, y, z], [0, turn, 0], null, () => {
    const n = 5,
      sec = (k) => {
        const Q = [];
        for (const [cx, cy, a0] of [
          [l / 2 - r, h / 2 - r, 0],
          [-l / 2 + r, h / 2 - r, PI / 2],
          [-l / 2 + r, -h / 2 + r, PI],
          [l / 2 - r, -h / 2 + r, 1.5 * PI],
        ])
          for (let i = 0; i <= n; i++) {
            const a = a0 + ((i / n) * PI) / 2;
            Q.push([cx * k + cos(a) * r * k, cy * k + sin(a) * r * k]);
          }
        Q.push(Q[0]);
        return Q;
      };
    const Z = [-w / 2, -w / 2 + 0.008, -w / 2 + 0.03, -w / 2 + 0.07, w / 2 - 0.07, w / 2 - 0.03, w / 2 - 0.008, w / 2],
      k = [0.3, 0.82, 0.96, 1, 1, 0.96, 0.82, 0.3],
      P = Z.map((q, i) => sec(k[i]).map(([a, c]) => [a, c, q]));
    b.ink(ink, mat).sheet(P, {
      loop: true,
      out: [0, 0, 0],
      uv: (i, j) => {
        const p = P[i][j];
        return [p[2], l > h ? p[0] : p[1]];
      },
    });
  });
}
function cabin(b) {
  // floor with its mat, step, engine box
  b.ink([0.03, 0.03, 0.032], F.mat).soft(-0.2, 0.3, 0, 2.3, 0.05, 1.2, 0.02);
  b.ink(RED, F.body);
  for (const s of S2) {
    b.soft(0.44, 0.3, s * 0.585, 0.78, 0.075, 0.07, 0.028);
    b.ink(CYAN, F.neon).tube([[0.08, 0.258, s * 0.612], [0.82, 0.258, s * 0.612]], 0.0125, 7, { uv: (i) => [LEN + i, 0] }); // prettier-ignore
    b.ink(CHROME, K.chrome).tube([[0.76, 0.225, s * 0.6], [0.72, 0.2, s * 0.69], [0.16, 0.2, s * 0.69], [0.12, 0.225, s * 0.6]], 0.014, 8); // prettier-ignore
    b.ink(RED, F.body);
  }
  b.soft(0.36, 0.5, 0, 0.4, 0.36, 0.76, 0.05);
  // the passengers' bench with a tall back, the driver's saddle
  cushion(b, [-0.8, 0.66, 0], [0.56, 0.16, 1.14], 0);
  cushion(b, [-1.2, 1.0, 0], [0.13, 0.62, 1.14], 0.17);
  cushion(b, [0.36, 0.75, 0], [0.42, 0.12, 0.78], 0);
  // gold piping round the bench's back
  const back = (y, z) => [-1.2 - sin(0.17) * (y - 1.0) - 0.07, y, z];
  b.ink(GOLD, F.gold).tube([back(0.74, -0.565), back(1.22, -0.565), back(1.285, -0.5), back(1.305, -0.3), back(1.31, 0), back(1.305, 0.3), back(1.285, 0.5), back(1.22, 0.565), back(0.74, 0.565)], 0.009, 6); // prettier-ignore
}
// ---- canopy ----
const X0 = -1.62,
  X1 = 1.22;
const eaves = (x) => 1.735 - 0.02 * ((x - X0) / (X1 - X0)) - 0.05 * ss(0.95, X1, x) - 0.012 * ss(-1.4, X0, x);
function canopy(b) {
  const hoops = [-1.52, -0.98, -0.44, 0.1, 0.62, 1.08],
    sag = (x) => {
      let d = 9;
      for (const h of hoops) d = min(d, abs(x - h));
      return -0.02 * ss(0.02, 0.24, d);
    };
  const X = [];
  for (let i = 0; i <= 56; i++) X.push(mix(X0, X1, i / 56));
  const U = seq(26, (t) => t * 2 - 1);
  const over = (x, u) => {
    const a = abs(u),
      e = ss(X0, X0 + 0.16, x) * (1 - 0.8 * ss(X1 - 0.2, X1, x)),
      z = 0.79 * (1 - (1 - a) ** 1.0) * (1 - 0.02 * a) * Math.sign(u);
    // round over the shoulder and down to the eaves
    const h = 0.245 * (1 - a ** 3.2) * (0.62 + 0.38 * e);
    return [x, eaves(x) + h + sag(x) * (1 - a ** 4), z];
  };
  const P = X.map((x) => U.map((u) => over(x, u)));
  b.ink([0.012, 0.022, 0.085], F.roof).sheet(P, { out: 1, uv: (i, j) => [X[i], U[j]] });
  if (P[1][13][1] < 0) throw 0;
  // hoops under it, piping round it
  b.ink(CHROME, K.chrome);
  for (const x of [-1.5, -0.44, 1.05]) b.tube(U.map((u) => { const p = over(x, u * 0.985); return [p[0], p[1] - 0.026, p[2]]; }), 0.012, 6); // prettier-ignore
  const rim = [
    ...X.map((x) => over(x, 1)),
    ...U.slice()
      .reverse()
      .map((u) => over(X1, u)),
    ...X.slice()
      .reverse()
      .map((x) => over(x, -1)),
    ...U.map((u) => over(X0, u)),
  ];
  b.ink(GOLD, F.gold).tube(rim, 0.0125, 7);
  // the fringe: scallops with a tassel at every point
  const hang = (at, n, out) => {
    const rows = [0, 0.35, 0.7, 1],
      m = n * 6,
      Q = rows.map((r) =>
        seq(m, (t, i) => {
          const f = (i % 6) / 6,
            d = 0.052 + 0.044 * sin(PI * (i % 6 === 0 ? 0 : f)),
            p = at(t);
          return [p[0], p[1] - 0.006 - d * r, p[2]];
        }),
      );
    b.ink([0.92, 0.6, 0.12], F.fringe).sheet(Q, { out, uv: (i, j) => [j / 6, rows[i]] });
  };
  for (const s of S2) hang((t) => { const p = over(mix(X0 + 0.02, X1 - 0.02, t), s); return [p[0], p[1], p[2] * 1.006]; }, 27, [0, 1.6, 0]); // prettier-ignore
  hang((t) => { const p = over(X0, mix(-0.985, 0.985, t)); return [p[0] - 0.006, min(p[1], eaves(X0) + 0.2 * (1 - abs(mix(-1, 1, t)) ** 3)), p[2]]; }, 16, [0, 1.6, 0]); // prettier-ignore
  hang((t) => { const p = over(X1, mix(-0.985, 0.985, t)); return [p[0] + 0.006, p[1], p[2]]; }, 16, [0, 1.6, 0]); // prettier-ignore
  // light along the eaves, just inside the piping
  for (const s of S2) b.ink(PINK, F.neon).tube(X.filter((_, i) => i % 4 === 0).map((x) => { const p = over(x, s); return [p[0], p[1] + 0.028, p[2] * 1.012]; }), 0.0125, 7, { uv: (i) => [i * 0.2, 0] }); // prettier-ignore
  b.ink(PINK, F.neon).tube(U.map((u) => { const p = over(X0, u); return [p[0] - 0.016, p[1] + 0.022, p[2]]; }), 0.0125, 7, { uv: (i) => [i * 0.06, 0] }); // prettier-ignore
  // lit box over the tail, on two legs
  const sx = -1.3,
    sy = eaves(sx) + 0.262,
    sw = 0.46,
    sh = 0.17;
  b.ink(CHROME, K.chrome);
  for (const s of S2) b.tube([[sx, sy - 0.05, s * 0.3], [sx, sy + 0.02, s * 0.3]], 0.012, 7);
  b.ink([0.02, 0.02, 0.024], K.dark).soft(sx, sy + 0.012 + sh / 2, 0, 0.11, sh + 0.024, sw * 2 + 0.03, 0.02);
  b.ink([1, 1, 1], F.sign);
  for (const s of S2) {
    const x = sx + s * 0.0565;
    b.quad([x, sy + 0.012, s * sw], [x, sy + 0.012, -s * sw], [x, sy + 0.012 + sh, -s * sw], [x, sy + 0.012 + sh, s * sw], [[0, 0], [1, 0], [1, 1], [0, 1]], [s, 0, 0]); // prettier-ignore
  }
  b.ink(CYAN, F.neon).tube([[sx - 0.06, sy, -sw - 0.012], [sx - 0.06, sy + sh + 0.024, -sw - 0.012], [sx - 0.06, sy + sh + 0.024, sw + 0.012], [sx - 0.06, sy, sw + 0.012], [sx - 0.06, sy, -sw - 0.012]], 0.009, 6, { uv: (i) => [i * 0.6, 0] }); // prettier-ignore
}
function frame(b) {
  const t = (p, r, n = 9) => b.ink(CHROME, K.chrome).tube(p, r, n);
  for (const s of S2) {
    t([[-1.42, 0.96, s * 0.6], [-1.47, 1.3, s * 0.645], [-1.5, 1.73, s * 0.72]], 0.021); // prettier-ignore
    t([[0.04, 0.63, s * 0.625], [0.03, 1.2, s * 0.665], [0.06, 1.72, s * 0.735]], 0.021); // prettier-ignore
    t([[1.0, 0.98, s * 0.53], [0.94, 1.4, s * 0.62], [0.9, 1.72, s * 0.715]], 0.021); // prettier-ignore
    t([[0.03, 1.04, s * 0.658], [-0.35, 1.1, s * 0.69], [-0.95, 1.13, s * 0.69], [-1.42, 1.13, s * 0.628]], 0.017); // prettier-ignore
    t([[0.035, 0.9, s * 0.65], [-0.5, 1.0, s * 0.685], [-0.75, 1.13, s * 0.69]], 0.011, 7); // prettier-ignore
    t([[1.06, 1.7, s * 0.755], [-1.5, 1.715, s * 0.755]], 0.014, 7);
    for (const x of [-0.5, -0.95]) b.ink(GOLD, F.gold).ball(x, 1.13, s * 0.69, 0.028, 0.028, 0.028, 12, 8);
  }
  t([[-1.5, 1.55, -0.69], [-1.505, 1.555, 0], [-1.5, 1.55, 0.69]], 0.013, 7); // prettier-ignore
  t([[1.0, 1.0, -0.53], [1.0, 1.0, 0.53]], 0.021);
  t([[0.91, 1.68, -0.7], [0.91, 1.68, 0.7]], 0.017);
}
// ---- nose ----
function nose(b) {
  const half = (x, y0, y1, w, k = 0.93) =>
    [[y0, 0], [y0, w * 0.6], [y0 + 0.02, w * 0.86], [y0 + 0.07, w * 0.97], [mix(y0, y1, 0.45), w], [mix(y0, y1, 0.8), w * 0.985], [y1 - 0.035, w * 0.96], [y1 - 0.008, w * k * 0.97], [y1, w * k * 0.86], [y1 + 0.012, w * 0.4], [y1 + 0.016, 0]].map(([y, z]) => [x, y, z]); // prettier-ignore
  const R = [half(1.53, 0.7, 0.82, 0.04), half(1.52, 0.6, 0.93, 0.115), half(1.47, 0.53, 0.985, 0.165), half(1.38, 0.48, 1.01, 0.2), half(1.29, 0.44, 1.02, 0.25), half(1.22, 0.41, 1.02, 0.33), half(1.17, 0.385, 1.015, 0.44), half(1.12, 0.37, 1.01, 0.54), half(1.05, 0.36, 1.005, 0.6), half(0.96, 0.35, 0.99, 0.615), half(0.88, 0.345, 0.97, 0.6)]; // prettier-ignore
  b.ink(RED, F.body).sheet(R, { mirror: true, out: [1.05, 0.7, 0], uv: (i, j) => [3 + R[i][j][2], R[i][j][1]] });
  // a tube of light round its foot
  const foot = R.slice(1).map((r) => [r[2][0] + 0.012, r[2][1] - 0.004, r[2][2] + 0.006]);
  const ring = [...foot.slice().reverse(), [1.54, 0.62, 0.05], [1.545, 0.625, 0], [1.54, 0.62, -0.05], ...foot.map(([x, y, z]) => [x, y, -z])];
  b.ink(CYAN, F.neon).tube(ring, 0.012, 7, { uv: (i) => [i * 0.1, 0] });
  // lamps
  const lamp = (x, y, z, r) => {
    b.ink(CHROME, K.chrome).lathe([x, y, z], 0, [[r * 0.5, -0.1], [r * 0.95, -0.05], [r * 1.14, 0], [r * 1.18, 0.03], [r * 1.08, 0.045], [r, 0.04]], 26); // prettier-ignore
    const D = [1, 0.75, 0.45, 0];
    b.ink([1, 1, 1], F.lamp).sheet(D.map((q) => seq(26, (t) => [x + 0.038 + 0.02 * (1 - q * q), y + sin(t * TAU) * r * q, z + cos(t * TAU) * r * q])), { loop: true, out: [x - 1, y, z], uv: (i, j) => [cos((j / 26) * TAU) * D[i], sin((j / 26) * TAU) * D[i]] }); // prettier-ignore
  };
  lamp(1.5, 0.86, 0, 0.105);
  for (const s of S2) lamp(1.13, 0.84, s * 0.42, 0.06);
  // screen in a frame, a garland on it for luck
  b.ink([1, 1, 1], F.glass).quad([1.0, 1.02, -0.52], [1.0, 1.02, 0.52], [0.905, 1.66, 0.67], [0.905, 1.66, -0.67], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [1, 0.12, 0]); // prettier-ignore
  const g = 26;
  for (let k = 0; k <= g; k++) {
    const a = mix(-1, 1, k / g),
      y = 1.62 - 0.22 * (1 - a * a);
    b.ink(k % 4 === 0 ? [0.75, 0.02, 0.05] : k % 4 === 2 ? [0.95, 0.5, 0.02] : [0.85, 0.84, 0.78], F.bead).ball(0.93 - 0.06 * (1 - y / 1.7), y, a * 0.24, 0.019, 0.019, 0.019, 7, 5); // prettier-ignore
  }
  for (let k = 0; k < 6; k++) b.ink(k > 3 ? [0.75, 0.02, 0.05] : [0.85, 0.84, 0.78], F.bead).ball(0.9, 1.37 - k * 0.034, 0, 0.017, 0.019, 0.017, 7, 5); // prettier-ignore
  // bumper
  b.ink(CHROME, K.chrome).tube([[1.3, 0.42, 0.42], [1.52, 0.44, 0.36], [1.66, 0.45, 0.16], [1.68, 0.45, 0], [1.66, 0.45, -0.16], [1.52, 0.44, -0.36], [1.3, 0.42, -0.42]], 0.019, 9); // prettier-ignore
  // horns
  for (const s of S2) b.ink(GOLD, F.gold).lathe([1.08, 1.045, s * 0.3], 0, [[0.012, -0.16], [0.014, -0.02], [0.022, 0.05], [0.042, 0.09], [0.046, 0.095], [0.036, 0.09], [0.01, 0.03]], 16); // prettier-ignore
}
// ---- a wheel about its own middle: the outside faces +z, which is up once it has laid itself down ----
function wheel(b, part, r, w) {
  b.only(part, () => {
    const n = 40,
      ri = r * 0.72;
    const T = [[ri, w * 0.42], [r * 0.86, w * 0.52], [r * 0.95, w * 0.44], [r * 0.99, w * 0.24], [r, 0], [r * 0.99, -w * 0.24], [r * 0.95, -w * 0.44], [r * 0.86, -w * 0.52], [ri, -w * 0.42]]; // prettier-ignore
    b.ink(BLACK, K.tyre).lathe([0, 0, 0], 2, T, n, { uv: (i, k) => [T[i][0] / r, k / n], out: 1 });
    const face = (s) => {
      const D = [[ri, w * 0.42], [ri * 0.95, w * 0.4], [ri * 0.9, w * 0.2], [ri * 0.5, w * 0.12], [ri * 0.3, w * 0.32], [ri * 0.2, w * 0.44], [0, w * 0.46]]; // prettier-ignore
      b.ink([s, 1, 1], F.hub).lathe([0, 0, 0], 2, D.map(([q, h]) => [q, h * s]), n, { uv: (i, k) => [(cos((k / n) * TAU) * D[i][0]) / ri, (sin((k / n) * TAU) * D[i][0]) / ri], out: [0, 0, -s] }); // prettier-ignore
    };
    face(1);
    face(-1);
    for (const s of S2) b.ink(CYAN, F.neon).tube(seq(n, (t) => [cos(t * TAU) * ri * 0.985, sin(t * TAU) * ri * 0.985, s * w * 0.45]), 0.0095, 6, { uv: (i) => [i * 0.05, 0] }); // prettier-ignore
  });
}
function bars(b) {
  // about the steering head
  b.only(PART.bars, () => {
    b.ink(CHROME, K.chrome).tube([[-0.1, 0.05, -0.32], [-0.04, 0.045, -0.2], [0, 0, 0], [-0.04, 0.045, 0.2], [-0.1, 0.05, 0.32]], 0.0135, 9); // prettier-ignore
    b.ink(BLACK, K.dark);
    for (const s of S2) b.tube([[-0.085, 0.05, s * 0.255], [-0.115, 0.05, s * 0.36]], 0.019, 9, { cap: true });
  });
  b.ink(BLACK, K.dark).tube([[0.98, 1.08, 0], [1.1, 0.75, 0]], 0.026, 8);
  for (const s of S2) {
    b.ink(CHROME, K.chrome).tube([[0.97, 1.3, s * 0.6], [1.03, 1.33, s * 0.7], [1.02, 1.35, s * 0.8]], 0.008, 6);
    b.lathe([1.0, 1.35, s * 0.85], 0, [[0.0, 0.028], [0.04, 0.02], [0.06, 0], [0.064, -0.008], [0.058, -0.01]], 20); // prettier-ignore
    b.ink([1, 1, 1], K.mirror).lathe([1.0, 1.35, s * 0.85], 0, [[0.058, -0.009], [0, -0.0095]], 20, { out: 1 });
  }
}
function pilot(b) {
  person(b, 2, { hip: [0.34, 0.9, 0], lean: 0.05, hand: [0.5, 0.24, 0.3], foot: [0.44, -0.53, 0.2], helmet: true, shirt: [0.93, 0.36, 0.03], legs: [0.03, 0.036, 0.06] }); // prettier-ignore
  // a scarf for the wind: a strip that the shader sets fluttering
  const n = 22;
  for (const [z, l, q] of [
    [0.035, 0.62, 0],
    [-0.035, 0.5, 1],
  ])
    b.ink(q ? [0.95, 0.62, 0.06] : [0.95, 0.7, 0.1], F.scarf).sheet(seq(n, (t) => [-1, 0, 1].map((k) => [0.26 - t * l, 1.4 + 0.02 * k * 0 - t * 0.05, z + k * (0.045 + 0.03 * t)])), { out: 1, uv: (i, j) => [i / n, j - 1 + q * 7] }); // prettier-ignore
  b.ink([0.95, 0.66, 0.08], F.scarf).tube(seq(14, (t) => [0.36 + cos(t * TAU) * 0.08, 1.4 + 0.012 * sin(t * TAU * 2), sin(t * TAU) * 0.08]), 0.03, 7, { uv: () => [0, 0] }); // prettier-ignore
}
function belly(b) {
  b.ink([0.05, 0.05, 0.055], F.steel).quad([-1.42, 0.262, -0.56], [0.9, 0.262, -0.56], [0.9, 0.262, 0.56], [-1.42, 0.262, 0.56], [[-1.42, -0.56], [0.9, -0.56], [0.9, 0.56], [-1.42, 0.56]], [0, -1, 0]); // prettier-ignore
  for (const [x, r] of [
    [-0.3, 0.27],
    [0.42, 0.2],
  ]) {
    b.ink(CHROME, K.chrome).lathe([x, 0.262, 0], 1, [[r, 0], [r * 1.04, -0.03], [r * 0.98, -0.045], [r * 0.9, -0.02]], 32); // prettier-ignore
    const D = [0.92, 0.6, 0.3, 0];
    b.ink([1, 1, 1], F.hub).lathe([x, 0.262, 0], 1, D.map((q) => [q * r, -0.018 - 0.02 * (1 - q)]), 32, { out: -1, uv: (i, k) => [cos((k / 32) * TAU) * D[i], sin((k / 32) * TAU) * D[i]] }); // prettier-ignore
  }
}
// built in pieces, so that no frame waits long for it
export const STEPS = [tub, tail, cabin, canopy, frame, nose, bars, pilot, belly, (b) => { wheel(b, PART.front, 0.255, 0.12); wheel(b, PART.right, 0.275, 0.15); wheel(b, PART.left, 0.275, 0.15); }]; // prettier-ignore
export const start = () => new Mesh(60000);
