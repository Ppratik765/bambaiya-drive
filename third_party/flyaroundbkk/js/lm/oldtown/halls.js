// Thai halls: tiered roofs that telescope along their ridge, gilded gables, colonnades, terraces; and the bell-shaped chedi.
import { T, Mk } from './mk.js';
import { SHEET } from './art.js';
export { T, SHEET };
export const square = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // prettier-ignore
// square with its corners folded in k steps of width d
export const redent = (k = 2, d = 0.13) => {
  const q = [];
  for (let i = 0; i <= k; i++) {
    q.push([1 - d * i, -(1 - d * (k - i))]);
    if (i < k) q.push([1 - d * (i + 1), -(1 - d * (k - i))]);
  }
  const o = [];
  for (let r = 0; r < 4; r++) for (const [x, z] of q) o.push([[x, z], [z, -x], [-x, -z], [-z, x]][r]); // prettier-ignore
  return o;
};
// colours of the real roofs
export const TERRA = 0xc4602c,
  DKGREEN = 0x1d3f2c,
  NIGHT = 0x26302e,
  ORANGE = 0xd0742c,
  LIME = 0xe9e4d6,
  GOLD = 0xffffff,
  RED = 0x7d1f14,
  GLASS = 0x18385e;
// slope layers: [from, height, to, height]; 0 ridge .. 1 eave across, 1 ridge .. 0 eave up
export const R4 = [[0, 1, 0.4, 0.46], [0.415, 0.405, 0.62, 0.225], [0.635, 0.18, 0.82, 0.065], [0.835, 0.03, 1, -0.055]]; // prettier-ignore
export const R3 = [[0, 1, 0.46, 0.41], [0.475, 0.355, 0.74, 0.14], [0.755, 0.09, 1, -0.05]]; // prettier-ignore
export const R2 = [[0, 1, 0.6, 0.3], [0.62, 0.235, 1, -0.03]]; // prettier-ignore

// A site under construction. far: always drawn; lod: stand-ins seen beyond the reach of the near parts; near: detail; put(): copies of a small model.
export class Site {
  constructor(far, lod, rows = {}) {
    this.far = far;
    this.lod = lod;
    this.near = new Mk();
    this.rows = rows;
    this.all = [this.far, this.lod, this.near];
  }
  at(...a) {
    for (const b of this.all) b.at(...a);
    return this;
  }
  push() {
    for (const b of this.all) b.push();
    return this;
  }
  pop() {
    for (const b of this.all) b.pop();
    return this;
  }
  move(x, y, z) {
    for (const b of this.all) b.move(x, y, z);
    return this;
  }
  turn(a) {
    for (const b of this.all) b.turn(a);
    return this;
  }
  size(...a) {
    for (const b of this.all) b.size(...a);
    return this;
  }
  flood(...a) {
    for (const b of this.all) b.flood(...a);
    return this;
  }
  // n visitors in twos and threes over a patch of ground, l x w round (x, z)
  folk(x, y, z, l, w, n) {
    let q = Math.round(Math.abs(x * 31 + z * 17 + n * 7)) + 5;
    const r = () => (q = (q * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 4; i++) r();
    let a = [0, 0];
    for (let i = 0; i < n; i++) {
      if (i % 3 !== 1) a = [x + (r() - 0.5) * l, z + (r() - 0.5) * w];
      const c = [0xf0eee6, 0x2c5f8a, 0xb23a34, 0xe0b040, 0x3a3f4a, 0x8fb8a0, 0xd8a0b0][Math.floor(r() * 7)];
      this.put('person', a[0] + (i % 3 === 1 ? 0.7 : 0), y, a[1] + (i % 3 === 1 ? 0.25 : 0), r() * 6.28, 0.94 + r() * 0.12, {
        tint: c,
      });
    }
    return this;
  }
  // draws a thing twice: finely for close by, coarsely for the view from afar
  both(f) {
    f(this.near, true);
    f(this.lod, false);
    return this;
  }
  // kind: a model in models.js; local place, turn and size; tint: hex colour for parts inked white; light: share of the model's floodlight
  // pitch: leans the model forward (about its x axis) before it is turned
  put(kind, x, y, z, a = 0, s = 1, { tint = 0xffffff, light = 1, pitch = 0 } = {}) {
    const m = this.far.m,
      k = Math.hypot(m[0], m[4], m[8]),
      yaw = Math.atan2(m[2], m[0]) + a,
      S = typeof s === 'number' ? [s, s, s] : s,
      c = [16, 8, 0].map((q) => Math.pow(((tint >> q) & 255) / 255, 2.2)),
      r = (this.rows[kind] ??= []);
    r.push(
      m[0] * x + m[1] * y + m[2] * z + m[3],
      m[4] * x + m[5] * y + m[6] * z + m[7],
      m[8] * x + m[9] * y + m[10] * z + m[11],
      yaw,
    );
    r.push(S[0] * k, S[1] * k, S[2] * k, pitch, c[0], c[1], c[2], light);
    return this;
  }
}

// bar with a rectangular section through points that lie in one plane x = const: bargeboards and gable frames
function board(b, P, x, w, up, dn) {
  for (let i = 1; i < P.length; i++) {
    const [y0, z0] = P[i - 1],
      [y1, z1] = P[i],
      q = (y, z, sx, sy) => [x + (sx * w) / 2, y + sy, z],
      A = [q(y0, z0, 1, -dn), q(y1, z1, 1, -dn), q(y1, z1, 1, up), q(y0, z0, 1, up)],
      B = [q(y0, z0, -1, -dn), q(y1, z1, -1, -dn), q(y1, z1, -1, up), q(y0, z0, -1, up)];
    b.poly(A).poly([B[3], B[2], B[1], B[0]]).poly([A[3], A[2], B[2], B[3]]);
  }
}
// roof with its ridge along local x. o:
//   W width over the eaves, y eave height, hr ridge above eave, segs [[half length, drop], ...] from the middle outwards, layers, field, rim (colours),
//   ends: which ends are gables (1, -1), glass: ground of the gable, gold: tint of the gilding, from: |x| where an inner part begins (porches), trim: detail
export function gableRoof(S, o) {
  const {
      W,
      y,
      hr,
      segs,
      layers = R3,
      field = TERRA,
      rim = DKGREEN,
      ends = [1, -1],
      glass = GLASS,
      gold = GOLD,
      from = 0,
      teeth = true,
      light = 0.55,
    } = o,
    b = S.far,
    half = W / 2,
    bw = Math.max(0.16, Math.min(0.42, W * 0.016)), // bargeboard
    sag = o.sag ?? 0.035;
  // point on a layer: k 0 at its upper edge, 1 at its lower edge; returns [height, distance from the ridge]
  const at = (L, k, d) => {
    // the end pieces are lower along the ridge, but every piece rests on the same row of pillars
    const len = Math.hypot((L[2] - L[0]) * half, (L[1] - L[3]) * hr),
      r = L[0] + (L[2] - L[0]) * k;
    return [y + (L[1] + (L[3] - L[1]) * k) * hr - d * (1 - 0.95 * r) - sag * len * Math.sin(Math.PI * k), r * half];
  };
  let l0 = from;
  segs.forEach(([l1, d], s) => {
    layers.forEach((L, j) => {
      const len = Math.hypot((L[2] - L[0]) * half, (L[1] - L[3]) * hr),
        parts = s === 0 && !from ? [[-l1, l1, 0]] : ends.map((e) => (e > 0 ? [l0 - 0.4, l1, 1] : [-l1, -(l0 - 0.4), -1]));
      for (const [x0, x1, e] of parts)
        for (const z of [1, -1])
          S.both((b, fine) => {
            // from afar the layers of a small roof are one plane
            const one = !fine && W < 15;
            if (one && j) return;
            const LL = x1 - x0,
              pad = e ? 4 : 0,
              Q = one ? [0, 1, 1, layers[layers.length - 1][3]] : L,
              len = Math.hypot((Q[2] - Q[0]) * half, (Q[1] - Q[3]) * hr);
            b.ink(field, T.tile, rim).panel(LL + pad, len);
            b.sheet(
              (q, t) => {
                const p = at(Q, 1 - t, d);
                return [z > 0 ? x0 + (x1 - x0) * q : x1 + (x0 - x1) * q, p[0], z * p[1]];
              },
              1,
              fine ? (j ? 2 : 4) : 1,
              // metres from the inner end are padded so that only real edges get a border
              (q, t) => {
                const x = z > 0 ? q * LL : (1 - q) * LL;
                return [e > 0 ? x + pad : x, (1 - t) * len];
              },
            );
          });
      // the step down to the next layer
      const M = layers[j + 1];
      if (M)
        for (const [x0, x1] of s === 0 && !from ? [[-l1, l1]] : ends.map((e) => (e > 0 ? [l0 - 0.4, l1] : [-l1, 0.4 - l0])))
          // prettier-ignore
          for (const z of [1, -1]) {
            const [a, c] = [at(L, 1, d), at(M, 0, d)],
              q = a[1] - (a[1] - c[1]) * 0.2 - 0.12,
              low = 0.03 + hr * 0.035; // reaches below the next layer, so that nobody sees in
            S.near.ink(0x6a2114, T.lacquer).poly([[x0, c[0] - low, q * z], [x1, c[0] - low, q * z], [x1, a[0], q * z], [x0, a[0], q * z]]); // prettier-ignore
          }
    });
    // gable ends
    for (const e of ends) {
      const x = e * (l1 - bw * 0.5),
        P0 = layers.map((L, j) => [0, 0.5, 1].slice(0, 3).map((k) => at(L, k, d)));
      b.panel(0, 0);
      for (const z of [1, -1])
        P0.forEach((P, j) => {
          S.near.ink(gold, T.gilt).flood(light, y, hr * 1.3);
          board(
            S.near,
            P.map(([h, q]) => [h, q * z]),
            x,
            bw,
            bw * 0.95,
            bw * 0.75,
          );
          S.near.flood(0);
          if (!j) {
            const w = P0[P0.length - 1][2],
              xo = x + e * bw * 0.6;
            S.lod.ink(gold, T.gilt).flood(light, y, hr * 1.3);
            S.lod.poly([[xo, P[0][0] + bw, 0], [xo, w[0] + bw, w[1] * z], [xo, w[0] - bw * 1.5, w[1] * z], [xo, P[0][0] - bw * 1.5, 0]]).flood(0); // prettier-ignore
          }
          // the drop to the next length of roof is boarded up
          if (s < segs.length - 1) {
            const [a, c] = [P[0], P[2]],
              [da, dc] = [a, c].map((v) => (segs[s + 1][1] - d) * (1 - (0.95 * v[1]) / half) + 0.12),
              xx = e * (l1 - bw * 1.2);
            for (const q of W > 18 ? [S.near, S.lod] : [S.near]) q.ink(RED, T.lacquer).poly([[xx, a[0], a[1] * z], [xx, c[0], c[1] * z], [xx, c[0] - dc, c[1] * z], [xx, a[0] - da, a[1] * z]]); // prettier-ignore
          }
          const end = P[2],
            top = P[0];
          if (teeth) {
            // flames along the board, a curling finial at its foot
            const l = Math.hypot(end[0] - top[0], end[1] - top[1]),
              nT = Math.max(3, Math.round(l / (bw * 1.42)));
            for (let i = 0; i < nT; i++) {
              const p = at(layers[j], (i + 0.7) / (nT + 0.4), d),
                w = at(layers[j], Math.min(1, (i + 0.8) / (nT + 0.4)), d),
                sl = Math.atan2(p[0] - w[0], w[1] - p[1]);
              S.put('tooth', x, p[0] + bw * 0.8, p[1] * z, z > 0 ? 0 : Math.PI, bw * 1.62, { light, pitch: sl });
            }
            S.put('hook', x, end[0] + bw * 0.3, end[1] * z, z > 0 ? 0 : Math.PI, bw * 3.3, { light });
          }
        });
      const apex = P0[0][0],
        foot = P0[0][2];
      if (s === segs.length - 1 || s === 0) {
        const xx = e * (l1 - bw * 1.6),
          q = [[xx, foot[0], foot[1] * e], [xx, foot[0], -foot[1] * e], [xx, apex[0], 0]]; // prettier-ignore
        b.ink(gold, T.carve, glass)
          .panel(SHEET.gable, 0)
          .flood(light, y, hr * 1.3);
        b.poly(q, [[0, 0], [1, 0], [0.5, 1]]); // prettier-ignore
        if (s === segs.length - 1 && !o.open) {
          // tie beams and the panels between them, one below each layer
          for (let j = 1; j < layers.length; j++) {
            const a = P0[j - 1][2],
              c = P0[j][0],
              g = P0[j][2],
              t = j === layers.length - 1 ? g[0] + (c[0] - g[0]) * 0.25 : g[0],
              w0 = c[1] + (g[1] - c[1]) * (j === layers.length - 1 ? 0.75 : 1),
              top = a[0] + 0.1,
              wide = Math.max(1, Math.round((c[1] * 2) / Math.max(0.6, top - t)) * 1);
            b.ink(gold, T.carve, j % 2 ? 0x6a1713 : glass).panel(SHEET.scroll, 0);
            b.poly([[xx, t, w0 * e], [xx, t, -w0 * e], [xx, c[0], -c[1] * e], [xx, top, -a[1] * e], [xx, top, a[1] * e], [xx, c[0], c[1] * e]], [[-w0 / c[1] * wide / 2, 0], [w0 / c[1] * wide / 2, 0], [wide / 2, 0.86], [a[1] / c[1] * wide / 2, 1], [-a[1] / c[1] * wide / 2, 1], [-wide / 2, 0.86]]); // prettier-ignore
            S.near
              .ink(gold, T.gilt)
              .flood(light, y, hr * 1.3)
              .box(xx, a[0] - bw * 0.2, 0, bw * 1.2, bw * 0.9, a[1] * 2)
              .flood(0);
            const [bx, by] = [xx + e * bw * 0.6, a[0] - bw * 0.2];
            S.lod.ink(gold, T.gilt).flood(light, y, hr * 1.3).poly([[bx, by, a[1] * e], [bx, by, -a[1] * e], [bx, by + bw * 0.9, -a[1] * e], [bx, by + bw * 0.9, a[1] * e]]).flood(0); // prettier-ignore
          }
        }
        b.flood(0);
      }
      // the bird's neck on the tip
      const h = Math.max(1.1, Math.min(3.2, hr * 0.17));
      S.put('chofa', x, apex[0] + bw * 0.6, 0, e > 0 ? 0 : Math.PI, h, { light });
      S.lod.ink(gold, T.gilt).flood(light, y, hr * 1.3);
      S.lod.poly([[x - e * h * 0.1, apex[0], 0], [x + e * h * 0.5, apex[0] + h * 0.6, 0], [x + e * h * 0.45, apex[0] + h * 1.5, 0], [x + e * h * 0.1, apex[0] + h * 0.7, 0]]).flood(0); // prettier-ignore
    }
    // ridge
    const r = at(layers[0], 0, d)[0];
    for (const [x, l] of s === 0 && !from ? [[0, l1 * 2 - bw]] : ends.map((e) => [(e * (l0 + l1)) / 2, l1 - l0 - bw])) {
      // prettier-ignore
      S.near.ink(rim, T.tile, rim).panel(9, 9).box(x, r - bw * 0.3, 0, l, bw * 0.9, bw * 1.1, 0.8).panel(0, 0);
      S.lod.ink(rim, T.tile, rim).panel(9, 9).poly([[x - l / 2, r - 0.1, 0], [x + l / 2, r - 0.1, 0], [x + l / 2, r + bw * 0.7, 0], [x - l / 2, r + bw * 0.7, 0]]).panel(0, 0); // prettier-ignore
    }
    l0 = l1;
  });
  return S;
}
// square lotus-topped pillars at the given places: h from y; w wide
export function pillars(S, P, y, h, w, { c = LIME, light = 0.8, cap = true, mat = T.plaster, c2, afar = true } = {}) {
  for (const b of [S.near, S.lod]) b.ink(c, mat, c2).flood(light, y, h * 0.8);
  for (const [x, z, side] of P) {
    S.near.box(x, y, z, w, h, w, 0.86, { lid: false });
    if (afar) for (const [i, k] of side === undefined ? [[w / 2, 0], [0, w / 2]] : [side ? [0, w / 2] : [w / 2, 0]]) S.lod.poly([[x - i, y, z - k], [x + i, y, z + k], [x + i, y + h, z + k], [x - i, y + h, z - k]]); // prettier-ignore
    if (cap) S.put('capital', x, y + h - w * 0.95, z, 0, w * 0.86, { light: 0.6 });
    S.put('plinth', x, y, z, 0, w, { tint: c, light });
  }
  (S.near.flood(0), S.lod.flood(0));
}
// places round a rectangle, nL bays by nW bays, corners once; third: which way a pillar between the corners looks (0 along z, 1 along x)
export const around = (L, W, nL, nW) => {
  const P = [];
  for (let i = 0; i <= nL; i++)
    for (const s of [1, -1]) P.push([-L / 2 + (i / nL) * L, (s * W) / 2, ...(i && i < nL ? [0] : [])]);
  for (let i = 1; i < nW; i++) for (const s of [1, -1]) P.push([(s * L) / 2, -W / 2 + (i / nW) * W, 1]);
  return P;
};
// terrace: walls, moulded edge, paving; gaps in the railing where stairs arrive
export function terrace(
  S,
  L,
  W,
  y0,
  y1,
  { c = LIME, floor = 0x9f8e7a, rail = true, gaps = [], slab = 0.6, light = 0.35, railH = 0.95, open = 3.2 } = {},
) {
  const b = S.far,
    h = y1 - y0;
  b.ink(c, T.plaster).flood(light, y0, 4).box(0, y0, 0, L, h, W, 1, { lid: false });
  S.near.ink(c, T.plaster).flood(light, y0, 4);
  for (const [q, k] of [[0, 0.22], [h - 0.26, 0.2]]) S.near.box(0, y0 + q, 0, L + 0.36, k, W + 0.36).box(0, y0 + q + k, 0, L + 0.18, 0.08, W + 0.18); // prettier-ignore
  b.ink(floor, T.paving).panel(slab, slab).flood(0);
  b.poly([[-L / 2, y1, W / 2], [L / 2, y1, W / 2], [L / 2, y1, -W / 2], [-L / 2, y1, -W / 2]]).panel(0, 0); // prettier-ignore
  S.near.flood(0);
  if (!rail) return;
  // solid from afar; posts and a pierced panel close by
  const side = (x0, z0, x1, z1, g) => {
    const l = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(-(z1 - z0), x1 - x0);
    let cuts = [[0, l]];
    for (const c0 of g) cuts = cuts.flatMap(([p, q]) => [[p, Math.min(q, l / 2 + c0 - open / 2)], [Math.max(p, l / 2 + c0 + open / 2), q]].filter((k) => k[1] - k[0] > 0.4)); // prettier-ignore
    S.push().move(x0, y1, z0).turn(a);
    for (const [p, q] of cuts) {
      const n = Math.max(1, Math.round((q - p) / 2.6));
      S.lod.ink(c, T.plaster).flood(light, y1, 3).poly([[p, 0, 0], [q, 0, 0], [q, railH, 0], [p, railH, 0]]).flood(0); // prettier-ignore
      S.near.ink(c, T.carve, c).panel(SHEET.fret, 3).flood(light, y1, 3);
      S.near.poly([[p, 0.12, 0], [q, 0.12, 0], [q, railH - 0.1, 0], [p, railH - 0.1, 0]], [[p, 0], [q, 0], [q, 1], [p, 1]].map(([u, w]) => [u / 0.9, w])); // prettier-ignore
      S.near
        .ink(c, T.plaster)
        .panel(0, 0)
        .box((p + q) / 2, railH - 0.12, 0, q - p, 0.14, 0.22)
        .box((p + q) / 2, 0, 0, q - p, 0.14, 0.2);
      S.near.flood(0);
      for (let i = 0; i <= n; i++) S.put('post', p + ((q - p) * i) / n, 0, 0, 0, [1, railH / 0.95, 1], { tint: c, light });
    }
    S.pop();
  };
  const L2 = L / 2 - 0.25,
    W2 = W / 2 - 0.25;
  side(
    -L2,
    W2,
    L2,
    W2,
    gaps.filter((g) => g[0] === 'S').map((g) => g[1]),
  );
  side(
    L2,
    -W2,
    -L2,
    -W2,
    gaps.filter((g) => g[0] === 'N').map((g) => -g[1]),
  );
  side(
    L2,
    W2,
    L2,
    -W2,
    gaps.filter((g) => g[0] === 'E').map((g) => -g[1]),
  );
  side(
    -L2,
    -W2,
    -L2,
    W2,
    gaps.filter((g) => g[0] === 'W').map((g) => g[1]),
  );
}
// flight of steps rising towards +x from x = 0 at height y0; run and width in metres
export function stairs(S, x, z, a, y0, y1, w, run, { c = LIME, cheek = 0.5, light = 0.3 } = {}) {
  const h = y1 - y0,
    n = Math.max(2, Math.round(h / 0.17));
  S.push().move(x, y0, z).turn(a);
  S.lod.ink(c, T.stone).poly([[0, 0, w / 2], [0, 0, -w / 2], [run, h, -w / 2], [run, h, w / 2]].reverse()); // prettier-ignore
  S.near.ink(c, T.stone);
  for (let i = 0; i < n; i++) {
    const X = (i / n) * run,
      Y = (i / n) * h;
    S.near.poly([[X, Y, -w / 2], [X, Y, w / 2], [X, Y + h / n, w / 2], [X, Y + h / n, -w / 2]]); // prettier-ignore
    S.near.poly([[X, Y + h / n, w / 2], [X + run / n, Y + h / n, w / 2], [X + run / n, Y + h / n, -w / 2], [X, Y + h / n, -w / 2]]); // prettier-ignore
  }
  S.near.ink(c, T.plaster).flood(light, y0, 4);
  for (const s of [1, -1]) {
    const z0 = s * (w / 2 + cheek / 2) - cheek / 2,
      P = [[-0.5, 0], [run + 0.1, 0], [run + 0.1, h + 0.75], [0, 0.75], [-0.5, 0.75]]; // prettier-ignore
    S.near.plate(P, z0, z0 + cheek);
  }
  S.near.flood(0);
  S.pop();
}
// a wall opening from outside: frame, pointed crown, leaves half open. wall faces local +z at z = 0; w x h with its sill at y
export function window(
  S,
  x,
  y,
  z,
  a,
  w,
  h,
  { crown = true, door = false, inside = 0x8a7a62, lamp = 0xc87830, light = 0.9, shut = 0.55 } = {},
) {
  S.push().move(x, y, z).turn(a);
  S.far.ink(inside, T.opening, lamp).panel(w, h);
  S.far.poly([[-w / 2, 0, 0.04], [w / 2, 0, 0.04], [w / 2, h, 0.04], [-w / 2, h, 0.04]], [[0, 0], [w, 0], [w, h], [0, h]]).panel(0, 0); // prettier-ignore
  S.lod.ink(GOLD, T.gilt).flood(light, y - 1, 5);
  if (crown) S.lod.poly([[-w * 0.72, h * 0.98, 0.1], [w * 0.72, h * 0.98, 0.1], [0, h * 1.45, 0.1]]); // prettier-ignore
  S.lod.flood(0);
  S.put(door ? 'doorframe' : 'winframe', 0, 0, 0.02, 0, [w, h, (w + h) / 3], { light });
  S.pop();
}
// Whole hall, ridge along local x, standing on the ground at height 0. o:
//   L, W: length and width between the outer pillars; y: floor; h: pillars; cella [length, width]; bays [along, across]; roof: see gableRoof (W, y, hr
//   are filled in); win: windows a side; doors: across the ends; base: terraces [[length, width, height], ...] from the ground up
export function hall(S, o) {
  const { L, W, y, h, cella = [L - 6, W - 6], bays = [8, 4], win = 5, doors = 1, base = [[L + 3, W + 3, y]], c = LIME, wall = LIME, roof, pw = Math.max(0.5, W * 0.045), light = 0.7, stair = 3.2, gate = true } = o, // prettier-ignore
    b = S.far,
    [cl, cw] = cella;
  let y0 = 0;
  base.forEach(([l, w, top], i) => {
    terrace(S, l, w, y0, top, { c, rail: o.rail ?? top - y0 > 0.8, gaps: [['E', 0], ['W', 0]], open: stair + 1.2, light }); // prettier-ignore
    const next = base[i + 1]?.[0] ?? L,
      run = Math.min((top - y0) * 1.7, Math.max(1.2, (l - next) / 2 + (top - y0) * 1.2));
    if (gate && top - y0 > 0.3)
      for (const e of [1, -1]) stairs(S, e * (l / 2 + run), 0, e > 0 ? Math.PI : 0, y0, top, stair, run, { c, light });
    y0 = top;
  });
  pillars(S, around(L - pw, W - pw, ...bays), y, h, pw, { c, light });
  // the walled room
  b.ink(wall, T.plaster)
    .flood(light * 0.9, y, h)
    .box(0, y, 0, cl, h + 0.4, cw, 1, { lid: false });
  S.near.ink(wall, T.plaster).flood(light * 0.9, y, h);
  S.near
    .box(0, y, 0, cl + 0.5, 0.45, cw + 0.5)
    .box(0, y + 0.45, 0, cl + 0.25, 0.25, cw + 0.25)
    .box(0, y + h - 0.55, 0, cl + 0.3, 0.5, cw + 0.3);
  for (const s of [1, -1]) {
    // beam on the pillars
    b.ink(GOLD, T.carve, RED)
      .panel(SHEET.scroll, 0)
      .flood(light * 0.8, y, h);
    const bh = Math.max(0.42, h * 0.062),
      q = (l, z) => b.poly([[-l / 2, y + h, z], [l / 2, y + h, z], [l / 2, y + h + bh, z], [-l / 2, y + h + bh, z]], [[0, 0], [l / bh / 1.4, 0], [l / bh / 1.4, 1], [0, 1]]); // prettier-ignore
    (b.push().turn(s > 0 ? 0 : Math.PI), q(L - pw, W / 2 - pw * 0.45), b.pop());
    (b.push().turn((s * Math.PI) / 2), q(W - pw, L / 2 - pw * 0.45), b.pop());
    b.flood(0).panel(0, 0);
    const ww = Math.min(1.5, (cl / win) * 0.42),
      wh = Math.min(ww * 2.3, h * 0.48);
    for (let i = 0; i < win; i++)
      window(S, s * ((i + 0.5) / win - 0.5) * cl * 0.96, y + h * 0.17, (s * cw) / 2, s > 0 ? 0 : Math.PI, ww, wh, { light });
    const dw = Math.min(2, cw * 0.16),
      dh = Math.min(dw * 2.2, h * 0.6);
    for (let i = 0; i < doors; i++)
      window(S, (s * cl) / 2, y + 0.4, s * (i - (doors - 1) / 2) * dw * 3, (s * Math.PI) / 2, dw, dh, { door: true, light });
  }
  S.near.flood(0);
  // ceiling over the gallery
  S.near.ink(0x6d1a12, T.carve, 0).panel(SHEET.lacquer, 2);
  S.near.poly([[-L / 2, y + h + 0.05, -W / 2], [L / 2, y + h + 0.05, -W / 2], [L / 2, y + h + 0.05, W / 2], [-L / 2, y + h + 0.05, W / 2]], [[0, 0], [L / 2.4, 0], [L / 2.4, W / 2.4], [0, W / 2.4]]).panel(0, 0); // prettier-ignore
  if (roof) gableRoof(S, { W: W + (roof.over ?? 1.6) * 2, y: y + h + (roof.up ?? 0.35), light: light * 0.7, ...roof });
  return S;
}
// bell-shaped chedi on a redented base, r = radius of its foot, h = height. mat for the body: T.mosaic, T.gilt or T.plaster
export function chedi(
  b,
  r,
  h,
  {
    c = GOLD,
    mat = T.mosaic,
    base = GOLD,
    bmat = T.mosaic,
    seg = 40,
    rings = 20,
    light = 1,
    y0 = 0,
    rd = redent(3, 0.09),
    foot = 0.15,
    fine = true,
  } = {},
) {
  b.flood(light, y0, h * 0.75).ink(base, bmat);
  const f = h * foot;
  b.loft([[r * 1.12, 0], [r * 1.12, f * 0.16], [r * 1.02, f * 0.22], [r * 1.02, f * 0.42], [r * 1.09, f * 0.5], [r * 1.09, f * 0.6], [r * 0.95, f * 0.66], [r * 0.95, f * 0.88], [r * 1.0, f * 0.93], [r * 1.0, f], [r * 0.5, f]], rd); // prettier-ignore
  b.ink(c, mat);
  // three fat rings, a lotus collar, the bell
  const P = [],
    ring = (q, y, k, n = fine ? 5 : 2) => {
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI;
        P.push([q + Math.sin(t) * k, y + ((1 - Math.cos(t)) / 2) * k * 1.7]);
      }
    };
  const u = (h - f) / 100,
    k = r * 0.075;
  ring(r * 0.84, f, k);
  ring(r * 0.775, f + k * 1.8, k);
  ring(r * 0.71, f + k * 3.6, k);
  const y1 = f + k * 5.5,
    H = u * 34;
  P.push([r * 0.685, y1], [r * 0.7, y1 + H * 0.03]);
  for (let i = 1; i <= (fine ? 12 : 7); i++) {
    const t = i / (fine ? 12 : 7);
    // flares at the lip, straightens, then closes into the shoulder
    P.push([r * (0.7 - 0.17 * Math.pow(t, 0.55) - 0.27 * Math.pow(t, 4.2)), y1 + H * (0.03 + 0.97 * t)]);
  }
  b.loft(P, seg);
  const y2 = y1 + H,
    q = r * 0.27;
  // the square box is let into the shoulder of the bell and closed below
  b.loft([[q * 0.5, y2 - H * 0.1], [q * 1.05, y2 - H * 0.1], [q * 1.05, y2 + u * 1], [q * 0.95, y2 + u * 1.4], [q * 0.95, y2 + u * 4.6], [q * 1.12, y2 + u * 5.2], [q * 1.12, y2 + u * 6.2]], square); // prettier-ignore
  const y3 = y2 + u * 6.2,
    s = Math.max(10, Math.round(seg * 0.7));
  b.loft(
    [
      [q * 0.6, y3],
      [q * 0.55, y3 + u * 3],
    ],
    s,
  );
  // the ringed spire
  const C = [],
    top = h - u * 15,
    y4 = y3 + u * 3;
  for (let i = 0; i < rings; i++) {
    const t = i / rings,
      w = q * (0.9 * (1 - t) + 0.12),
      e = (top - y4) / rings;
    C.push([w * 0.74, y4 + i * e], [w, y4 + (i + 0.35) * e], [w * 0.97, y4 + (i + 0.62) * e]);
  }
  C.push([q * 0.12, top], [q * 0.15, top + u * 2.5], [q * 0.07, top + u * 5]);
  b.loft(C, s);
  b.loft([[q * 0.07, top + u * 4.8], [q * 0.17, top + u * 6.4], [q * 0.05, top + u * 8.2], [q * 0.1, top + u * 9.4], [0.004, h]], 8); // prettier-ignore
  return b.flood(0);
}
