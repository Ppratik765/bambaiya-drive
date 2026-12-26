// What makes the squares and terraces of this block look used: tall palms, people, market stalls, light poles.
const { cos, sin, PI, max } = Math;

// royal palm, 1 high: pale ringed trunk, green crownshaft, arching fronds with drooping leaflets
function frond(b, a, lift, drop, reach, n, w) {
  const c = cos(a),
    s = sin(a),
    at = (t) => [reach * t * (1 - 0.1 * t), 0.86 + lift * t - drop * t ** 2.3], // out along the frond, up
    P = (r, y, q) => b.P(c * r - s * q, y, s * r + c * q);
  for (let i = 0; i < n; i++) {
    const t0 = 0.12 + (0.88 * i) / n,
      t1 = 0.12 + (0.88 * (i + 1)) / n,
      [r0, y0] = at(t0),
      [r1, y1] = at(t1),
      l = w * sin(PI * Math.min(1, 0.16 + t0 * 0.86)) + 0.006;
    for (const e of [-1, 1]) {
      // one leaflet group a side: broad at the rib, pointed at its tip, hanging
      b.tri(P(r0, y0, 0), P(r1, y1, 0), P(r1 + l * 0.5, y1 - l * 0.62, e * l));
      b.tri(P(r0, y0, 0), P(r1 + l * 0.5, y1 - l * 0.62, e * l), P(r0 + l * 0.62, y0 - l * 0.5, e * l * 0.86));
    }
  }
}
const royal = (k) =>
  k.prop('pg-palm', (b) => {
    b.ink(0x9d978a, k.H.concrete).loft([[0.03, 0], [0.022, 0.05], [0.0185, 0.3], [0.021, 0.5], [0.0155, 0.74]], 9); // prettier-ignore
    b.ink(0x5f7f3c, k.H.plain).loft([[0.0165, 0.74], [0.014, 0.85], [0.006, 0.89]], 8); // prettier-ignore
    for (let i = 0; i < 15; i++) {
      const up = i % 3;
      b.ink([0x4d7430, 0x5d8436, 0x6c9140][up], k.H.plain);
      frond(b, i * 2.4 + up * 0.2, [0.1, 0.24, 0.42][up], [0.22, 0.26, 0.26][up], [0.3, 0.28, 0.21][up], 9, 0.062);
    }
    b.ink(0x8a8a3a, k.H.plain).rod([0, 0.86, 0], [0.012, 1.04, 0.01], 0.006, 0.002, 4);
  }, { range: 620, max: 400, shade: 'drum', lift: 0.8, slim: 0.55 }); // prettier-ignore
let turn = 0;
export function palm(k, x, y, h, tall) {
  royal(k)(x, y, h, { a: (turn += 2.4) % 6.28, size: [max(tall, 9), tall, max(tall, 9)] });
}

// ---- people: 1.7 m, facing +x, a few dozen triangles; the copy's colour is the shirt ----
const SKIN = 0xb07a55,
  HAIR = 0x17120f,
  SHIRTS = [
    0xe8e6e0, 0x23262b, 0x9fb8cc, 0xc8553d, 0xd9b44a, 0x4f7f6b, 0xd79aa8, 0x3a4d78, 0xb9b2a4, 0x7a3b46, 0xf0ece0, 0x5a5f66,
  ];
function head(b, k, x, y) {
  b.ink(SKIN, k.H.plain).loft([[0.045, y - 0.1], [0.085, y], [0.095, y + 0.1], [0.05, y + 0.2]], 6, x); // prettier-ignore
  b.ink(HAIR, k.H.plain).loft([[0.075, y - 0.02], [0.108, y + 0.1], [0.075, y + 0.23], [0, y + 0.25]], 6, x - 0.03); // prettier-ignore
}
const limb = (b, a, c, r, q = r) => b.rod(a, c, r, q, 5);
const oval = (rx, rz, n = 7) => Array.from({ length: n }, (_, i) => [cos((i / n) * 2 * PI) * rx, -sin((i / n) * 2 * PI) * rz]);
const set = (k) => ({
  walk: k.prop('pg-walk', (b) => {
    const { H } = k;
    b.ink(0x2c3440, H.plain);
    limb(b, [0.24, 0.05, 0.08], [0, 0.88, 0.07], 0.055, 0.085);
    limb(b, [-0.25, 0.08, -0.08], [0, 0.88, -0.07], 0.055, 0.085);
    b.ink(0xffffff, H.plain).loft([[1, 0.82], [1.15, 1.12], [1.25, 1.36], [0.5, 1.46]], oval(0.13, 0.19)); // prettier-ignore
    limb(b, [-0.02, 1.38, 0.23], [-0.2, 0.86, 0.26], 0.05, 0.035);
    limb(b, [-0.02, 1.38, -0.23], [0.2, 0.9, -0.25], 0.05, 0.035);
    b.ink(0x4a3527, H.plain).box(-0.02, 0.78, 0.33, 0.26, 0.3, 0.1);
    head(b, k, 0.02, 1.52);
  }, { range: 230, max: 700, slim: 0.6 }),
  stand: k.prop('pg-stand', (b) => {
    const { H } = k;
    b.ink(0x5a5148, H.plain);
    limb(b, [0.02, 0.04, 0.09], [0, 0.6, 0.08], 0.05, 0.06);
    limb(b, [-0.03, 0.04, -0.09], [0, 0.6, -0.08], 0.05, 0.06);
    b.ink(0x3f4a5c, H.plain).loft([[1.35, 0.45], [1.05, 0.9]], oval(0.13, 0.18)); // prettier-ignore
    b.ink(0xffffff, H.plain).loft([[1.02, 0.88], [1.1, 1.14], [1.18, 1.34], [0.5, 1.44]], oval(0.125, 0.185)); // prettier-ignore
    limb(b, [0, 1.36, 0.22], [0.05, 0.92, 0.27], 0.048, 0.034);
    limb(b, [0, 1.36, -0.22], [0.24, 1.12, -0.12], 0.048, 0.034); // looks at a phone
    b.ink(0x9fc4ff, H.neon).box(0.27, 1.14, -0.1, 0.01, 0.13, 0.07);
    head(b, k, 0.03, 1.5);
  }, { range: 230, max: 500, slim: 0.6 }),
  // three round one table; fits the chairs of the cafe tables
  dine: k.prop('pg-dine', (b) => {
    const { H } = k;
    for (const [q, c] of [[0, 0xffffff], [1, 0x2b3038], [2, 0xd8d2c6]]) { // prettier-ignore
      const a = q * PI * 0.5 + 0.5;
      b.push().move(cos(a) * 0.86, 0, sin(a) * 0.86).turn(PI - a);
      b.ink(q ? 0x4a5670 : 0x2f2a28, H.plain);
      for (const e of [-0.09, 0.09]) {
        limb(b, [0, 0.52, e], [0.4, 0.5, e], 0.075, 0.06);
        limb(b, [0.4, 0.5, e], [0.42, 0.04, e], 0.055, 0.045);
      }
      b.ink(c, H.plain).loft([[1, 0.46], [1.05, 0.72], [1.2, 0.98], [0.5, 1.08]], oval(0.13, 0.18)); // prettier-ignore
      limb(b, [0.02, 1, 0.21], [0.34, 0.76, 0.14], 0.046, 0.034);
      limb(b, [0.02, 1, -0.21], [0.34, 0.76, -0.14], 0.046, 0.034);
      head(b, k, 0.04, 1.14);
      b.pop();
    }
    b.ink(0xf4f0e6, H.plain).loft([[0.12, 0.76], [0.13, 0.78], [0, 0.775]], 7).box(0.16, 0.76, 0.18, 0.07, 0.13, 0.07); // prettier-ignore
  }, { range: 230, max: 300, slim: 0.6 }),
}); // prettier-ignore
export function people(k, seed = 3) {
  const P = set(k),
    r = k.U.rnd(seed),
    shirt = () => r.pick(SHIRTS);
  const one = (x, y, h, kind = r.is(0.55) ? 'walk' : 'stand', a = r() * 6.28) =>
    P[kind](x, y, h, { a, s: r.in(0.92, 1.06), color: shirt() });
  return {
    one,
    dine: (x, y, h, a = 0) => P.dine(x, y, h, { a, color: shirt() }),
    // small knots of two to four, most of them with somewhere to go
    crowd(n, spot, h = 0.2) {
      for (let i = 0; i < n; i++) {
        const p = spot(r);
        if (!p) continue;
        const m = 1 + Math.floor(r() * r() * 4),
          a = r() * 6.28,
          go = r.is(0.62);
        for (let j = 0; j < m; j++)
          one(p[0] - sin(a) * j * 0.62 + r.in(-0.12, 0.12), p[1] + cos(a) * j * 0.62 + r.in(-0.12, 0.12), h, go ? 'walk' : 'stand', go ? a : a + j * 1.7); // prettier-ignore
      }
    },
  };
}

// ---- market: a counter under a pitched cloth, goods and a bar of light; the front looks along -z of the part ----
export function stall(k, x, y, h, a, color) {
  k.prop('pg-stall', (b) => {
    const { H } = k;
    b.ink(0x7b5b3e, H.deck).box(0, 0, 0.85, 2.5, 0.92, 0.6).ink(0x4a3a2c, H.plain).box(0, 0, -0.9, 2.4, 1.7, 0.4);
    b.ink(0xd8d8d2, H.steel);
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.box(s * 1.28, 0, e * 1.12, 0.06, 2.35, 0.06);
    b.ink(0xffffff, H.cloth);
    const v = (p, q, z) => b.P(p, q, z),
      U = [[0, 0], [2.9, 0], [2.9, 1.5], [0, 1.5]]; // prettier-ignore
    b.quad(v(-1.45, 2.3, 1.5), v(1.45, 2.3, 1.5), v(1.45, 2.95, 0), v(-1.45, 2.95, 0), null, U);
    b.quad(v(1.45, 2.3, -1.5), v(-1.45, 2.3, -1.5), v(-1.45, 2.95, 0), v(1.45, 2.95, 0), null, U);
    b.quad(v(-1.45, 2.02, 1.52), v(1.45, 2.02, 1.52), v(1.45, 2.32, 1.5), v(-1.45, 2.32, 1.5), null, U);
    // baskets of fruit heaped on a sloping counter, dresses on a rail behind, bags and lanterns along the eaves
    b.ink(0x7b5b3e, H.deck).box(0, 0.92, 0.66, 2.5, 0.12, 0.22);
    const FRUIT = [0xc9502c, 0xe0a22e, 0x7d9a3a, 0xb8324a, 0xd9c17a, 0x6d3f63, 0xd9782c, 0x93a84a];
    for (let i = 0; i < 8; i++) {
      const x = -1.02 + (i % 4) * 0.68,
        z = i < 4 ? 0.98 : 0.66,
        y = i < 4 ? 0.92 : 1.04;
      b.ink(0xa98456, H.plain).loft([[0.2, 0], [0.27, 0.12]], 8, x, y, z); // prettier-ignore
      b.ink(FRUIT[i], H.plain).loft([[0.25, 0.11], [0.17, 0.2], [0, 0.25]], 7, x, y, z); // prettier-ignore
    }
    const DRESS = [0x33506e, 0xb5563c, 0xe3dccb, 0x55705a, 0x8a3f55, 0xd3a24a, 0x2c2e33, 0x9db3b8, 0xc9826a];
    b.ink(0xb9bcba, H.steel).box(0, 1.94, -0.5, 2.5, 0.03, 0.03);
    for (let i = 0; i < 9; i++) {
      const x = -1.08 + i * 0.27,
        l = 1.02 - (i % 3) * 0.12;
      b.ink(DRESS[i], H.plain); // shoulders narrower than the hem
      b.quad(v(x - 0.13, l, -0.52), v(x + 0.13, l, -0.44), v(x + 0.07, 1.92, -0.48), v(x - 0.07, 1.92, -0.52));
    }
    for (let i = 0; i < 4; i++) b.ink(DRESS[i * 2], H.plain).box(-1.05 + i * 0.7, 1.72, 1.34, 0.26, 0.28, 0.1);
    b.ink(0xffd9a0, H.neon).box(0, 2.24, 1.2, 2.4, 0.05, 0.07).box(0, 2.24, -0.6, 2.4, 0.05, 0.07);
  }, { range: 420, max: 200, shade: 'box', slim: 0.9 })(x, y, h, { a, color }); // prettier-ignore
  k.glow(x + sin(a) * 1.7, y - cos(a) * 1.7, 4.4, 0xffc98a, 1.7, h + 0.04);
}

// slender pole that is a tube of light after dark; there are few of them, so they are not worth a part of their own
export function wand(k, x, y, h, tall, color) {
  const r = 0.075;
  k.solid((b) => {
    b.at(x, y, 0, h).ink(0x3a3e41, k.H.steel).loft([[1.6 * r, 0], [1.6 * r, 0.1], [0.9 * r, 0.16], [0.9 * r, 0.5]], 8); // prettier-ignore
    b.ink(color, k.H.neon).loft([[0.72 * r, 0.5], [0.72 * r, tall - 0.04], [0, tall]], 8);
    b.ink(0xdfe2e2, k.H.steel).loft([[0.8 * r, tall * 0.55], [0.8 * r, tall * 0.57]], 8);
  }); // prettier-ignore
}
