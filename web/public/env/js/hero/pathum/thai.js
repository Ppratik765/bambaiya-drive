// The parts of a Thai temple hall: sweeping roofs in layers and tiers, white bargeboards with a crest of gilded flames, naga ends and
// slender finials, carved gables, pillars with lotus heads, framed windows, moulded plinths and balustrades.
// Lengths are metres; `at(p, q)` of a hall gives the plan point p metres along it and q metres to its right.
import { model } from '../../props.js';
import { stepped, cos, sin, PI, max, hypot, round } from './shared.js';
export const WHITE = 0xf1ede2,
  GOLD = 0xc8952e,
  DOOR = 0x4a1512,
  MORTAR = 0xe9dfca;
// ---- roof section: overlapping layers from the ridge to the eave, [share of the half width, share of the rise] at both ends of each ----
const THREE_LAYERS = [
    [0, 1, 0.47, 0.4],
    [0.43, 0.345, 0.76, 0.1],
    [0.72, 0.045, 1.04, -0.09],
  ],
  TWO_LAYERS = [
    [0, 1, 0.62, 0.3],
    [0.57, 0.235, 1.04, -0.07],
  ],
  CURVE = 3;
// where a point of the section lies: layer i, t down the layer, tier s (0 the highest); returns [metres out from the ridge, height]
function section(o, i, t, s) {
  const [q0, h0, q1, h1] = o.layers[i],
    q = q0 + (q1 - q0) * t,
    h = h0 + (h1 - h0) * t - 0.075 * (h0 - h1) * 4 * t * (1 - t);
  return [(q * o.W) / 2, o.y + h * o.rise - o.drop * o.rise * s * (1 - 0.75 * q)];
}
// L, W: over the eaves; y: height of the wall plate; tiers: how many times the ends step down; field, rim: tile colours
export function thaiRoof(k, P, at, a, o) {
  o = { tiers: 3, step: 0.17, drop: 0.12, layers: o.W > 7 ? THREE_LAYERS : TWO_LAYERS, orn: 1, ...o };
  const H = k.H,
    { L, W, tiers, orn } = o,
    half = (s) => (L / 2) * (1 - o.step * (tiers - 1 - s)),
    N = o.layers.length,
    board = 0.13 + 0.05 * orn;
  k.solid((b) => {
    const [x, y] = at(0, 0);
    b.at(x, y, a, 0);
    const V = (p, q, h) => b.P(p, h, q);
    for (let s = 0; s < tiers; s++) {
      const l = half(s),
        runs = s ? [[-l, -half(s - 1) + 0.5], [half(s - 1) - 0.5, l]] : [[-l, l]]; // prettier-ignore
      for (const [x0, x1] of runs)
        for (const sd of [-1, 1])
          for (let i = 0; i < N; i++) {
            const pts = Array.from({ length: CURVE + 1 }, (_, j) => section(o, i, j / CURVE, s)),
              len = [0];
            for (let j = 1; j <= CURVE; j++) len.push(len[j - 1] + hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
            const nrm = (j) => {
              const u = pts[max(0, j - 1)],
                v = pts[Math.min(CURVE, j + 1)],
                d = hypot(v[0] - u[0], v[1] - u[1]);
              return b.P(0, (v[0] - u[0]) / d, (sd * (u[1] - v[1])) / d);
            };
            const strip = (p, q, n, m, c) =>
              b.ink(c, H.tile).quad(V(x0, sd * p[0], p[1]), V(x1, sd * p[0], p[1]), V(x1, sd * q[0], q[1]), V(x0, sd * q[0], q[1]), [n, n, m, m], [[x0, p[2]], [x1, p[2]], [x1, q[2]], [x0, q[2]]]); // prettier-ignore
            pts.forEach((p, j) => p.push(len[j]));
            for (let j = 0; j < CURVE; j++) {
              if (j < CURVE - 1) strip(pts[j], pts[j + 1], nrm(j), nrm(j + 1), o.field);
              else {
                // the lowest courses are of another colour
                const t = 1 - 0.36 / (len[j + 1] - len[j]),
                  m = pts[j].map((v, i) => v + (pts[j + 1][i] - v) * t);
                strip(pts[j], m, nrm(j), nrm(j), o.field);
                strip(m, pts[j + 1], nrm(j), nrm(j + 1), o.rim);
              }
            }
            // eave board, and the red underside of the lowest layer
            const e = pts[CURVE],
              out = b.P(0, 0, sd),
              down = b.P(0, -1, 0);
            b.ink(i === N - 1 ? GOLD : MORTAR, i === N - 1 ? H.gilt : H.white);
            b.quad(V(x0, sd * e[0], e[1] - 0.2), V(x1, sd * e[0], e[1] - 0.2), V(x1, sd * e[0], e[1] + 0.02), V(x0, sd * e[0], e[1] + 0.02), [out, out, out, out], [[x0, 1], [x1, 1], [x1, 1.2], [x0, 1.2]]); // prettier-ignore
            if (i < N - 1) {
              // a boarded riser closes the slot down to the next layer
              const q = section(
                o,
                i + 1,
                ((e[0] * 2) / W - 0.02 - o.layers[i + 1][0]) / (o.layers[i + 1][2] - o.layers[i + 1][0]),
                s,
              );
              b.ink(0x5c2a1e, H.plain).quad(V(x0, sd * q[0], q[1] - 0.1), V(x1, sd * q[0], q[1] - 0.1), V(x1, sd * q[0], e[1]), V(x0, sd * q[0], e[1]), [out, out, out, out]); // prettier-ignore
            } else {
              b.ink(0x6d2318, H.plain);
              // a lower tier hangs below its neighbour: a board closes the step between the two
              if (s) {
                const x = x0 < 0 ? x1 : x0,
                  up = (j) => section(o, i, j / CURVE, s - 1)[1],
                  n = b.P(x0 < 0 ? 1 : -1, 0, 0);
                for (let j = 0; j < CURVE; j++) b.quad(V(x, sd * pts[j][0], pts[j][1] - 0.24), V(x, sd * pts[j + 1][0], pts[j + 1][1] - 0.2), V(x, sd * pts[j + 1][0], up(j + 1) - 0.1), V(x, sd * pts[j][0], up(j) - 0.1), [n, n, n, n]); // prettier-ignore
              }
              for (let j = 0; j < CURVE; j++) b.quad(V(x0, sd * pts[j][0], pts[j][1] - 0.24), V(x1, sd * pts[j][0], pts[j][1] - 0.24), V(x1, sd * pts[j + 1][0], pts[j + 1][1] - 0.19), V(x0, sd * pts[j + 1][0], pts[j + 1][1] - 0.19), [down, down, down, down]); // prettier-ignore
            }
          }
      // white mortar on the ridge
      const top = section(o, 0, 0, s)[1];
      for (const [x0, x1] of runs) b.ink(MORTAR, H.white).box((x0 + x1) / 2, top - 0.12, 0, x1 - x0, 0.34, 0.36, 0.72);
      // bargeboards on both ends: gilded face, white back and top
      for (const g of [-1, 1])
        for (const sd of [-1, 1])
          for (let i = 0; i < N; i++)
            for (let j = 0; j < CURVE; j++) {
              const p = section(o, i, j / CURVE, s),
                q = section(o, i, (j + 1) / CURVE, s),
                f = g * (l + 0.08),
                r = g * (l + 0.08 - board * 1.4),
                lo = 0.24 * orn,
                hi = 0.2 * orn,
                U = [[p[0], p[1] - o.floor], [q[0], q[1] - o.floor], [q[0], q[1] - o.floor], [p[0], p[1] - o.floor]]; // prettier-ignore
              b.ink(GOLD, H.gilt).quad(V(f, sd * p[0], p[1] - lo), V(f, sd * q[0], q[1] - lo), V(f, sd * q[0], q[1] + hi * 0.45), V(f, sd * p[0], p[1] + hi * 0.45), [1, 1, 1, 1].map(() => b.P(g, 0, 0)), U); // prettier-ignore
              b.ink(WHITE, H.limelit).quad(V(f, sd * p[0], p[1] + hi * 0.45), V(f, sd * q[0], q[1] + hi * 0.45), V(f - g * 0.05, sd * q[0], q[1] + hi), V(f - g * 0.05, sd * p[0], p[1] + hi), null, U); // prettier-ignore
              b.quad(V(f - g * 0.05, sd * p[0], p[1] + hi), V(f - g * 0.05, sd * q[0], q[1] + hi), V(r, sd * q[0], q[1] + hi), V(r, sd * p[0], p[1] + hi), null, U); // prettier-ignore
              b.quad(V(r, sd * p[0], p[1] + hi), V(r, sd * q[0], q[1] + hi), V(r, sd * q[0], q[1] - 0.05), V(r, sd * p[0], p[1] - 0.05), null, U); // prettier-ignore
            }
    }
  });
  // crest of flames, naga ends and finials stand on the bargeboards
  for (let s = 0; s < tiers; s++)
    for (const g of [-1, 1]) {
      const p = g * (half(s) + 0.02);
      for (const sd of [-1, 1]) {
        const dir = a - (sd * PI) / 2;
        for (let i = 0; i < N; i++) {
          const u = section(o, i, 0, s),
            v = section(o, i, 1, s),
            n = max(3, round(hypot(v[0] - u[0], v[1] - u[1]) / (0.5 * orn)));
          for (let j = 0; j < n - 1; j++) {
            const c = section(o, i, (j + (i ? 0.45 : 0.9)) / n, s);
            P.flame(...at(p, sd * c[0]), c[1] + 0.14 * orn, { a: dir, size: [0.42 * orn, 0.46 * orn, 0.42 * orn] });
          }
          P.naga(...at(p, sd * v[0]), v[1] - 0.1 * orn, { a: dir, s: (i === N - 1 ? 0.98 : 0.7) * orn });
        }
      }
      P.chofa(...at(p, 0), section(o, 0, 0, s)[1] + 0.1, { a: g > 0 ? a : a + PI, s: 1.75 * orn });
    }
  gables(k, P, at, a, o, half(tiers - 1));
}
// both gable ends: coloured glass with carved gold scrolls, a carved frieze below, gold beams between
function gables(k, P, at, a, o, l) {
  const H = k.H,
    s = o.tiers - 1,
    apex = section(o, 0, 0, s),
    e1 = section(o, 0, 1, s),
    e2 = o.layers.length > 2 ? section(o, 1, 1, s) : null,
    foot = e1[1] + 0.1,
    wide = e1[0] * 0.95,
    low = e2 ? e2[1] + 0.05 : o.y + 0.1,
    lw = e2 ? e2[0] * 0.95 : e1[0] * 1.08,
    d = l - 0.42;
  k.solid((b) => {
    const [x, y] = at(0, 0);
    b.at(x, y, a, 0);
    for (const g of [-1, 1]) {
      const n = b.P(g, 0, 0),
        F = (q, h) => b.P(g * d, h, q),
        U = (h) => [1, h - o.floor];
      b.ink(o.glass, H.limelit);
      b.tri(F(-wide, foot), F(wide, foot), F(0, apex[1] - 0.1), [n, n, n], [U(foot), U(foot), U(apex[1])]);
      b.quad(F(-lw, low), F(lw, low), F(wide, foot), F(-wide, foot), [n, n, n, n], [U(low), U(low), U(foot), U(foot)]);
      b.ink(GOLD, H.gilt);
      for (const [h, w, t] of [[foot, wide, 0.3], [low, lw, 0.34]]) b.box(g * (d + 0.06), h - t * 0.5, 0, 0.3, t, w * 2).box(g * (d + 0.12), h + t * 0.5, 0, 0.42, 0.08, w * 2); // prettier-ignore
    }
  });
  for (const g of [-1, 1]) {
    const f = a + (g * PI) / 2, // the model's z then looks out of the gable
      p = g * (d + 0.03);
    P.gable(...at(p, 0), foot + 0.16, { a: f, size: [wide * 0.93, (apex[1] - foot - 0.2) * 0.9, 1] });
    const n = max(2, round((lw * 2) / 1.5)),
      w = (lw * 1.72) / n;
    if (foot - low > 0.7) for (let i = 0; i < n; i++) P.scroll(...at(p, (i - (n - 1) / 2) * w), low + 0.2, { a: f, size: [w, foot - low - 0.42, 1] }); // prettier-ignore
  }
}
// ---- plinth or platform with mouldings; prof: [metres outwards, height] from the ground up ----
export function mould(b, L, W, prof, x = 0, z = 0) {
  for (let i = 1; i < prof.length; i++) {
    const [o0, h0] = prof[i - 1],
      [o1, h1] = prof[i],
      c = (o, h, sx, sz) => b.P(x + sx * (L / 2 + o), h, z + sz * (W / 2 + o));
    for (const [A, B] of [
      [
        [-1, 1],
        [1, 1],
      ],
      [
        [1, 1],
        [1, -1],
      ],
      [
        [1, -1],
        [-1, -1],
      ],
      [
        [-1, -1],
        [-1, 1],
      ],
    ]) {
      // prettier-ignore
      const l = A[0] === B[0] ? W : L;
      b.quad(c(o0, h0, ...A), c(o0, h0, ...B), c(o1, h1, ...B), c(o1, h1, ...A), null, [[0, h0], [l, h0], [l, h1], [0, h1]]); // prettier-ignore
    }
  }
  const [o, h] = prof[prof.length - 1],
    t = [[-9e3, h], [-9e3, h], [-9e3, h], [-9e3, h]]; // prettier-ignore
  b.quad(b.P(x - L / 2 - o, h, z + W / 2 + o), b.P(x + L / 2 + o, h, z + W / 2 + o), b.P(x + L / 2 + o, h, z - W / 2 - o), b.P(x - L / 2 - o, h, z - W / 2 - o), null, t); // prettier-ignore
}
export const LOTUS = (h) => [[0.1, 0], [0.1, 0.22 * h], [0, 0.26 * h], [-0.05, 0.36 * h], [-0.24, 0.46 * h], [-0.24, 0.58 * h], [-0.04, 0.7 * h], [0.04, 0.8 * h], [0.04, h]]; // prettier-ignore
// ---- repeated pieces ----
export function pieces(k) {
  const H = k.H,
    small = { shade: null },
    V = (b, x, y, z = 0) => b.P(x, y, z);
  // a curl of foliage: a ribbon with a raised spine that winds inwards, with flames on its back
  const curl = (b, x, y, r, dir, from, turns = 1.15, n = 8, w = 0.46, q = 1) => {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const g = from + dir * turns * 2 * PI * (i / n),
        R = r * (1 - 0.8 * (i / n)),
        e = r * w * (1 - 0.55 * (i / n)) * 0.5;
      p.push([V(b, x + cos(g) * (R + e) * q, y + sin(g) * (R + e)), V(b, x + cos(g) * R * q, y + sin(g) * R, 0.055), V(b, x + cos(g) * (R - e) * q, y + sin(g) * (R - e)), g]); // prettier-ignore
    }
    for (let i = 0; i < n; i++) {
      b.quad(p[i][0], p[i + 1][0], p[i + 1][1], p[i][1]);
      b.quad(p[i][1], p[i + 1][1], p[i + 1][2], p[i][2]);
      if (i % 2 === 0 && i < n - 2) {
        const g = p[i][3] + dir * 0.95,
          t = r * 1.62;
        b.tri(p[i][0], p[i + 1][0], V(b, x + cos(g) * t * q, y + sin(g) * t, 0.04));
      }
    }
  };
  // pointed petal
  const petal = (b, x, y, w, h, lean = 0, z = 0.07) => {
    const l = V(b, x - w, y + h * 0.36, 0),
      r = V(b, x + w, y + h * 0.36, 0),
      t = V(b, x + lean, y + h, z * 0.6),
      f = V(b, x, y, z * 0.4),
      m = V(b, x + lean * 0.35, y + h * 0.4, z);
    b.tri(f, r, m).tri(r, t, m).tri(t, l, m).tri(l, f, m);
  };
  const chain = (b, P, R, seg = 5) => {
    for (let i = 1; i < P.length; i++) b.rod([...P[i - 1], 0], [...P[i], 0], R[i - 1], R[i], seg);
  };
  // a tube that bends smoothly through the points; R: radius at every point, flat: thickness across the plane of the curve
  const tube = (b, P, R, n = 12, seg = 7, flat = 1) => {
    const m = P.length - 1,
      spline = (Q, i, t) => {
        const [a, c, d, e] = [Q[max(0, i - 1)], Q[i], Q[i + 1], Q[Math.min(m, i + 2)]];
        return c + 0.5 * t * (d - a + t * (2 * a - 5 * c + 4 * d - e + t * (3 * (c - d) + e - a)));
      },
      X = P.map((p) => p[0]),
      Y = P.map((p) => p[1]),
      C = Array.from({ length: n + 1 }, (_, j) => {
        const g = (j / n) * m,
          i = Math.min(m - 1, Math.floor(g));
        return [spline(X, i, g - i), spline(Y, i, g - i), max(0.004, spline(R, i, g - i))];
      }),
      ring = C.map(([x, y, r], j) => {
        const u = C[max(0, j - 1)],
          v = C[Math.min(n, j + 1)],
          l = hypot(v[0] - u[0], v[1] - u[1]) || 1,
          [nx, ny] = [(u[1] - v[1]) / l, (v[0] - u[0]) / l];
        return Array.from({ length: seg + 1 }, (_, q) => {
          const c = cos((q / seg) * 2 * PI),
            w = sin((q / seg) * 2 * PI);
          return [V(b, x + nx * r * c, y + ny * r * c, r * w * flat), b.P(nx * c, ny * c, w)];
        });
      });
    for (let j = 0; j < n; j++)
      for (let q = 0; q < seg; q++) {
        // prettier-ignore
        const [A, B, D, E] = [ring[j][q], ring[j][q + 1], ring[j + 1][q + 1], ring[j + 1][q]];
        b.quad(A[0], B[0], D[0], E[0], [A[1], B[1], D[1], E[1]]);
      }
    return C;
  };
  // flame with a raised spine, from the base u..v to the tip
  const fin = (b, u, v, tip, z) => {
    for (const g of [-z, z]) {
      const c = V(b, (u[0] + v[0]) * 0.36 + tip[0] * 0.28, (u[1] + v[1]) * 0.36 + tip[1] * 0.28, g);
      b.tri(V(b, ...u), V(b, ...v), c)
        .tri(V(b, ...v), V(b, ...tip), c)
        .tri(V(b, ...tip), V(b, ...u), c);
    }
  };
  // Build.tri returns nothing; let calls be chained
  const chained = (f) => (b) => {
    const t = b.tri.bind(b);
    b.tri = (...a) => (t(...a), b);
    f(b);
  };
  const add = (name, f, o, far) => {
    const F = k.sys.field;
    if (!F.pools.has(name)) k.prop(name, chained(f), { ...o, far: far && model(chained(far)) });
    return (x, y, h, q) => k.part(name, x, y, h, q);
  };
  return {
    flame: add('roof flame', (b) => {
      b.ink(GOLD, H.gilt);
      const l = V(b, -0.42, 0), r = V(b, 0.42, 0), m = V(b, 0.3, 0.42), n = V(b, -0.34, 0.45), t = V(b, -0.42, 1.02); // prettier-ignore
      for (const z of [-0.12, 0.12]) {
        const c = V(b, 0, 0.3, z);
        b.tri(l, r, c).tri(r, m, c).tri(m, t, c).tri(t, n, c).tri(n, l, c);
      }
    }, { range: 230, max: 9000, ...small }), // prettier-ignore
    // the lower end of a bargeboard: a serpent's head that rears up, a comb of flames down its neck
    naga: add('naga end', (b) => {
      b.ink(GOLD, H.gilt);
      tube(b, [[-0.42, 0.12], [-0.05, -0.02], [0.3, 0.05], [0.5, 0.34], [0.42, 0.66], [0.44, 0.9], [0.6, 1.2]], [0.1, 0.13, 0.125, 0.1, 0.062, 0.03, 0.004], 13, 7, 0.75); // prettier-ignore
      for (const [u, v, t] of [
        [[0.33, -0.02], [0.52, 0.2], [0.74, 0.16]], [[0.5, 0.2], [0.58, 0.42], [0.82, 0.44]], [[0.54, 0.42], [0.47, 0.64], [0.72, 0.74]], // prettier-ignore
        [[0.12, -0.08], [0.32, -0.02], [0.44, -0.12]], [[0.34, 0.5], [0.37, 0.7], [0.2, 0.84]], [[0.4, 0.28], [0.35, 0.46], [0.2, 0.48]]]) // prettier-ignore
        fin(b, u, v, t, 0.045);
    }, { range: 300, near: 42, max: 900, ...small }, (b) => {
      b.ink(GOLD, H.gilt);
      chain(b, [[-0.4, 0.1], [0, 0], [0.34, 0.1], [0.5, 0.42], [0.42, 0.74], [0.58, 1.14]], [0.09, 0.13, 0.13, 0.1, 0.06, 0.008], 4); // prettier-ignore
      for (const [x, y, l, h] of [[0.42, 0.3, 0.34, 0.2], [0.5, 0.52, 0.28, 0.26]]) b.tri(V(b, x, y), V(b, x + 0.02, y + 0.17), V(b, x + l, y + h)); // prettier-ignore
    }), // prettier-ignore
    // finial on the ridge: a slender bird's neck with a beak and a crest
    chofa: add('roof finial', (b) => {
      b.ink(GOLD, H.gilt);
      tube(b, [[-0.16, -0.08], [0.05, 0.1], [0.13, 0.32], [0.05, 0.54], [-0.03, 0.8], [-0.02, 1.1], [0.06, 1.48]], [0.08, 0.105, 0.085, 0.052, 0.036, 0.024, 0.003], 14, 7, 0.8); // prettier-ignore
      tube(b, [[0.1, 0.33], [0.22, 0.39], [0.35, 0.38]], [0.05, 0.03, 0.003], 4, 5);
      fin(b, [-0.06, 0.06], [0.04, 0.32], [-0.24, 0.42], 0.03);
      fin(b, [0.02, 0.34], [0.0, 0.58], [-0.17, 0.68], 0.025);
      fin(b, [-0.05, 0.6], [-0.05, 0.78], [-0.15, 0.9], 0.02);
    }, { range: 700, near: 55, max: 300, ...small }, (b) => {
      b.ink(GOLD, H.gilt);
      chain(b, [[-0.12, -0.05], [0.06, 0.13], [0.13, 0.32], [0.05, 0.52], [-0.02, 0.8], [-0.02, 1.08], [0.05, 1.45]], [0.09, 0.105, 0.08, 0.05, 0.036, 0.024, 0.004], 6); // prettier-ignore
      b.rod([0.12, 0.34, 0], [0.34, 0.42, 0], 0.045, 0.004, 5);
      b.tri(V(b, -0.05, 0.1), V(b, 0.02, 0.36), V(b, -0.22, 0.42)).tri(V(b, 0.0, 0.34), V(b, 0.01, 0.56), V(b, -0.16, 0.66));
    }), // prettier-ignore
    // gable carving for a triangle two wide and one high: an open lotus, scrolls branching from it in rows
    gable: add('gable carving', (b) => {
      b.ink(GOLD, H.gilt);
      for (const g of [-1, 1]) {
        const c = (x, y, r, up = 1) => curl(b, g * x, y, r, g * up, g > 0 ? PI * 1.1 : -PI * 0.1);
        c(0.25, 0.12, 0.1); c(0.47, 0.11, 0.095, -1); c(0.68, 0.09, 0.075); c(0.83, 0.05, 0.045, -1); // prettier-ignore
        c(0.2, 0.36, 0.095, -1); c(0.41, 0.33, 0.085); c(0.58, 0.27, 0.055, -1); // prettier-ignore
        c(0.14, 0.58, 0.075); c(0.3, 0.53, 0.055, -1); // prettier-ignore
        c(0.08, 0.75, 0.05, -1); // prettier-ignore
        // vines
        for (const [x, y, u, v] of [[0.1, 0.02, 0.86, 0.01], [0.09, 0.24, 0.66, 0.2], [0.07, 0.47, 0.42, 0.44]]) b.quad(V(b, g * x, y - 0.012), V(b, g * u, v - 0.006), V(b, g * u, v + 0.006), V(b, g * x, y + 0.012)); // prettier-ignore
      }
      for (const [x, w, h, z] of [[0.13, 0.05, 0.3, 0.05], [-0.13, 0.05, 0.3, 0.05], [0.07, 0.055, 0.4, 0.08], [-0.07, 0.055, 0.4, 0.08], [0, 0.07, 0.5, 0.12]]) petal(b, x * 0.6, 0.06, w, h, x * 0.7, z); // prettier-ignore
      petal(b, 0, 0.56, 0.035, 0.24, 0, 0.08);
      petal(b, 0, 0.8, 0.022, 0.17, 0, 0.06);
    }, { range: 320, max: 60, near: 120, ...small }, (b) => {
      b.ink(GOLD, H.gilt);
      for (let r = 0; r < 5; r++) for (let i = 0; i < 9 - r * 2; i++) petal(b, (i - (8 - r * 2) / 2) * 0.205, r * 0.18 + 0.01, 0.07, 0.17); // prettier-ignore
    }), // prettier-ignore
    scroll: add('carved frieze', (b) => {
      b.ink(GOLD, H.gilt);
      for (const g of [-1, 1]) {
        curl(b, g * 0.27, 0.46, 0.2, g, g > 0 ? PI * 1.1 : -PI * 0.1, 1.1, 7, 0.36, 0.92);
        b.quad(V(b, g * 0.5, 0.02), V(b, 0, 0.02), V(b, 0, 0.09), V(b, g * 0.5, 0.09));
      }
      petal(b, 0, 0.1, 0.1, 0.86, 0, 0.1);
    }, { range: 190, max: 260, ...small }), // prettier-ignore
    // square pillar with folded corners, a gilded band and a head of lotus petals; one metre high and wide, stretched when placed
    pillar: add('temple pillar', (b) => {
      const Q = stepped(1, 0.17);
      b.ink(WHITE, H.limelit).loft([[0.66, 0], [0.66, 0.035], [0.54, 0.05], [0.58, 0.075], [0.47, 0.095], [0.42, 0.85]], Q); // prettier-ignore
      b.ink(GOLD, H.gilt).loft([[0.44, 0.775], [0.47, 0.785], [0.44, 0.8]], Q);
      b.loft([[0.43, 0.85], [0.5, 0.865], [0.42, 0.885], [0.62, 0.95], [0.66, 0.965], [0.6, 1]], Q);
    }, { range: 650, max: 1500, shade: 'box', near: 75 }, (b) => {
      b.ink(WHITE, H.limelit).box(0, 0, 0, 1.2, 0.06, 1.2).box(0, 0.06, 0, 0.84, 0.8, 0.84, 0.94);
      b.ink(GOLD, H.gilt).loft([[0.44, 0.86], [0.42, 0.9], [0.62, 1]], [[1, 1], [1, -1], [-1, -1], [-1, 1]]); // prettier-ignore
    }), // prettier-ignore
    // carved bracket from a pillar up to the eave; x points outwards
    bracket: add('eave bracket', (b) => {
      b.ink(GOLD, H.gilt);
      tube(b, [[0.1, -0.02], [0.02, 0.07], [0.13, 0.16], [0.13, 0.34], [0.23, 0.54], [0.46, 0.7], [0.74, 0.85], [0.99, 1]], [0.012, 0.045, 0.066, 0.056, 0.05, 0.046, 0.04, 0.008], 16, 6, 1.1); // prettier-ignore
      for (const [u, v, t] of [
        [[0.17, 0.13], [0.18, 0.27], [0.33, 0.24]], [[0.17, 0.29], [0.22, 0.44], [0.37, 0.4]], [[0.26, 0.48], [0.38, 0.6], [0.5, 0.52]], // prettier-ignore
        [[0.44, 0.63], [0.58, 0.72], [0.7, 0.63]], [[0.66, 0.76], [0.79, 0.84], [0.89, 0.76]], [[0.08, 0.3], [0.13, 0.46], [0.02, 0.5]], [[0.3, 0.64], [0.42, 0.74], [0.3, 0.8]]]) // prettier-ignore
        fin(b, u, v, t, 0.03);
    }, { range: 170, near: 26, max: 500, ...small }, (b) => {
      b.ink(GOLD, H.gilt);
      const p = [[0, 0.02], [0.13, 0.1], [0.12, 0.3], [0.22, 0.5], [0.42, 0.66], [0.72, 0.86], [0.98, 1]];
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1], [x1, y1] = p[i], w = 0.05 * (1.4 - i * 0.1); // prettier-ignore
        for (const z of [-0.06, 0.06]) b.quad(V(b, x0 + w, y0 - w, z), V(b, x1 + w, y1 - w, z), V(b, x1 - w, y1 + w, z), V(b, x0 - w, y0 + w, z)); // prettier-ignore
      }
      b.tri(V(b, 0.2, 0.2), V(b, 0.24, 0.42), V(b, 0.42, 0.36)).tri(V(b, 0.44, 0.52), V(b, 0.56, 0.66), V(b, 0.72, 0.6));
    }), // prettier-ignore
    // gilded lace that hangs between two pillars, one wide; y = 0 is the beam it hangs from
    lace: add('pillar lace', (b) => {
      b.ink(GOLD, H.gilt).box(0, -0.12, 0, 1, 0.12, 0.09);
      const n = 11,
        f = (x) => 0.2 + 0.8 * Math.abs(2 * x) ** 2.4;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n - 0.5,
          w = 0.46 / n,
          y = -0.12 - f(x) * 0.5;
        b.quad(V(b, x - w * 1.08, -0.12), V(b, x + w * 1.08, -0.12), V(b, x + w, y), V(b, x - w, y));
        b.tri(V(b, x - w * 1.3, y, 0.02), V(b, x + w * 1.3, y, 0.02), V(b, x + Math.sign(x) * 0.012, y - 0.12 - f(x) * 0.4, 0.03));
      }
    }, { range: 200, max: 500, ...small }), // prettier-ignore
    // window or door in a gilded frame under a small spired crown; one metre wide, the opening one high
    window: add('temple window', (b) => {
      b.ink(GOLD, H.gilt);
      for (const x of [-0.46, 0.46]) b.box(x, 0, 0.05, 0.17, 0.05, 0.26).box(x, 0.05, 0.03, 0.11, 0.63, 0.18).box(x, 0.68, 0.05, 0.17, 0.035, 0.26); // prettier-ignore
      b.box(0, -0.07, 0.06, 1.26, 0.03, 0.34).box(0, -0.04, 0.04, 1.14, 0.045, 0.24);
      b.box(0, 0.715, 0.06, 1.24, 0.025, 0.32).box(0, 0.74, 0.04, 1.02, 0.03, 0.22);
      // three gables, one before the other, then the spire
      for (const [w, y, h, z] of [[0.56, 0.77, 0.16, 0.06], [0.42, 0.8, 0.19, 0.11], [0.26, 0.82, 0.2, 0.16]]) {
        petal(b, 0, y, w * 0.6, h, 0, z);
        for (const g of [-1, 1]) petal(b, g * w, y - 0.005, 0.05, 0.1, g * 0.03, z);
      }
      b.box(0, 0.93, 0.05, 0.12, 0.05, 0.1, 0.7).box(0, 0.98, 0.05, 0.075, 0.06, 0.07, 0.6).box(0, 1.04, 0.05, 0.035, 0.12, 0.035, 0.1);
      b.ink(DOOR, H.plain).box(0, 0, 0.0, 0.8, 0.72, 0.07);
      b.ink(GOLD, H.gilt).box(0, 0, 0.04, 0.05, 0.71, 0.05);
      for (const x of [-0.21, 0.21]) for (let i = 0; i < 4; i++) petal(b, x, 0.05 + i * 0.165, 0.075, 0.15, 0, 0.055);
    }, { range: 420, max: 800, near: 70, ...small }, (b) => {
      b.ink(GOLD, H.gilt).box(-0.46, 0, 0.04, 0.14, 0.72, 0.18).box(0.46, 0, 0.04, 0.14, 0.72, 0.18).box(0, -0.06, 0.06, 1.2, 0.07, 0.28);
      b.box(0, 0.72, 0.06, 1.16, 0.06, 0.26).box(0, 0.78, 0.05, 0.74, 0.14, 0.18, 0.3).box(0, 0.92, 0.05, 0.12, 0.2, 0.1, 0.1);
      b.ink(DOOR, H.plain).box(0, 0, 0.02, 0.8, 0.72, 0.08);
      b.ink(GOLD, H.gilt).box(-0.21, 0.08, 0.05, 0.13, 0.55, 0.03).box(0.21, 0.08, 0.05, 0.13, 0.55, 0.03);
    }), // prettier-ignore
    // spray of leaves at the end of a branch: leaning cards with torn edges round a common middle
    spray: add('bodhi spray', (b) => {
      b.ink(0xffffff, H.leaves);
      for (let i = 0; i < 6; i++) {
        const g = i * 2.4, c = cos(g), s = sin(g), t = 0.45 + 0.4 * sin(i * 3.1), y = 0.3 * sin(i * 1.9), o = 0.3; // prettier-ignore
        b.quad(V(b, -c + s * o, y - 0.5, -s - c * o), V(b, c + s * o, y - 0.62, s - c * o), V(b, c - s * t + s * o, y + 0.62, s + c * t - c * o), V(b, -c - s * t + s * o, y + 0.5, -s + c * t - c * o), null, [[-1, -1], [1, -1], [1, 1], [-1, 1]]); // prettier-ignore
      }
    }, { range: 900, max: 400, shade: 'drum', slim: 0.8 }), // prettier-ignore
    // post with a lotus bud: 2.2 m on the precinct wall, smaller on balustrades
    bud: add('lotus post', (b) => {
      b.ink(WHITE, H.limelit).box(0, 0, 0, 0.42, 1.5, 0.42).box(0, 1.5, 0, 0.56, 0.12, 0.56).loft([[0.12, 1.62], [0.21, 1.78], [0.15, 1.96], [0.02, 2.2]], 7); // prettier-ignore
    }, { range: 260, max: 1600 }), // prettier-ignore
    // balustrade: green glazed panels between white rails; one wide, one high
    rail: add('temple balustrade', (b) => {
      b.ink(WHITE, H.limelit).box(0, 0, 0, 1, 0.16, 0.3).box(0, 0.86, 0, 1, 0.14, 0.32);
      b.ink(0x2e5a44, H.mosaic).box(0, 0.16, 0, 0.94, 0.7, 0.1);
      b.ink(WHITE, H.limelit);
      for (const x of [-0.25, 0.25]) b.box(x, 0.16, 0, 0.045, 0.7, 0.18);
      b.box(0, 0.48, 0, 1, 0.045, 0.17);
    }, { range: 360, max: 1400 }), // prettier-ignore
  };
}
