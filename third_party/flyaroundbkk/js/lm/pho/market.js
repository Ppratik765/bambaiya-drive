// The riverside at Tha Tien: the cream market block with its three arched gateways, the market hall in its yard, the pier and the river terrace.
// Bodies and roofs are here; the shop fronts, windows, rooms and signs come from the building kit, see tatien.js.
import { Q } from './mesh.js';
import { TILE, EDGE } from './roof.js';
// the block in five lengths: outer corners a, b (the street on the right as one walks from a to b), inner corners d, c; g: gateway in the middle
export const BLOCK = [
  { a: [-4304.1, 76.5], b: [-4251.3, 107.3], c: [-4270.8, 114.3], d: [-4311.2, 91.6], gate: true },
  { a: [-4251.3, 107.3], b: [-4250.2, 112.7], c: [-4270.8, 114.3], d: [-4270.8, 114.3] },
  { a: [-4250.2, 112.7], b: [-4291.4, 185.1], c: [-4302.4, 170.2], d: [-4270.8, 114.3], gate: true },
  { a: [-4291.4, 185.1], b: [-4313.5, 191.7], c: [-4311.7, 173.4], d: [-4302.4, 170.2] },
  { a: [-4313.5, 191.7], b: [-4357.3, 166.5], c: [-4349.2, 151.6], d: [-4311.7, 173.4], gate: true },
];
export const H = 8.7; // to the cornice
export const FRONT = { bay: 2.1, corner: 0.3, ground: 4.3 }; // grid of the fronts
export const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const RIDGE = 11.6,
  CREAM = 0xe8d9ae,
  TRIM = 0xf4efe0,
  V = (p, h) => [p[0], h, -p[1]];
const bays = (l) => {
  const n = Math.max(1, Math.floor((l - 2 * FRONT.corner) / FRONT.bay + 0.5));
  return [n, (l - 2 * FRONT.corner) / n];
};
// slope between two edges in the plan
const slope = (g, p, q, h0, r, s, h1) => g.quad(V(p, h0), V(q, h0), V(r, h1), V(s, h1));
export function market(g, fine) {
  g.push().at(0, 0);
  for (const { a, b, c, d, gate } of BLOCK) {
    const at = (t, u) => mix(mix(a, b, t), mix(d, c, t), u),
      l = len(a, b);
    // plain walls just behind the fronts of the kit; they do for the distance
    g.ink(CREAM, Q.rooms, 0.25);
    g.quad(V(at(0, 0.008), 0), V(at(1, 0.008), 0), V(at(1, 0.008), H), V(at(0, 0.008), H));
    g.ink(CREAM, Q.white, 0.1);
    if (len(c, d) > 1) {
      g.quad(V(c, 0), V(d, 0), V(d, 5.4), V(c, 5.4));
      g.quad(V(at(1, 0.68), 5), V(at(0, 0.68), 5), V(at(0, 0.68), 8.9), V(at(1, 0.68), 8.9));
    }
    // roofs: the front range with its ridge, the low one behind
    g.ink(0xc9c1ae, Q.tile, 0, 0.12, 3 / 255);
    slope(g, at(0, -0.03), at(1, -0.03), H + 0.15, at(1, 0.4), at(0, 0.4), RIDGE);
    slope(g, at(1, 0.7), at(0, 0.7), 8.8, at(0, 0.4), at(1, 0.4), RIDGE);
    g.ink(0xd2cbba, Q.tile, 0, 0.06, 3 / 255);
    if (len(c, d) > 1) slope(g, at(1, 1.03), at(0, 1.03), 5.3, at(0, 0.68), at(1, 0.68), 7.4);
    // tanks, coolers and crates along the gutter between the two roofs
    if (fine)
      for (let x = 2; x < l - 2; x += 1.7 + 3.1 * ((x * 7.31) % 1)) {
        const [e, n] = at(x / l, 0.7),
          q = (x * 3.77) % 1;
        g.ink([0xd9d6cc, 0x8f979a, 0x9c8f7c, 0x6d7f8a][Math.floor(q * 4)], q < 0.3 ? Q.clean : Q.wood);
        g.push().at(e, n, Math.atan2(b[1] - a[1], b[0] - a[0]), 7.4);
        if (q < 0.25)
          g.loft([[0.55, 0], [0.55, 1.3], [0.2, 1.5], [0, 1.52]], 8); // prettier-ignore
        else g.box(0, 0, 0, 0.8 + q, 0.6 + 0.8 * q, 0.7, 1, { E: false });
        g.pop();
      }
    // party walls stand up through the tiles
    const n = Math.max(1, Math.round(l / 13));
    g.ink(TRIM, Q.white, 0.1);
    for (let i = 0; i <= n; i++) {
      if (l < 8 && i) continue;
      const w = 0.17 / l,
        t = i / n,
        P = [
          [-0.035, H + 0.1],
          [0.4, RIDGE],
          [0.71, 8.8],
        ];
      for (let k = 0; k < 2; k++) {
        const [u0, h0] = P[k],
          [u1, h1] = P[k + 1];
        for (const s of [1, -1])
          g.quad(
            V(at(t + s * w, u0), h0 - 0.2),
            V(at(t + s * w, u1), h1 - 0.2),
            V(at(t + s * w, u1), h1 + 0.42),
            V(at(t + s * w, u0), h0 + 0.42),
            { E: false },
          );
        g.quad(
          V(at(t - w, u0), h0 + 0.42),
          V(at(t + w, u0), h0 + 0.42),
          V(at(t + w, u1), h1 + 0.42),
          V(at(t - w, u1), h1 + 0.42),
          { E: false },
        );
      }
    }
    dress(g, a, b, l, gate, fine);
  }
  // the two ends
  g.ink(CREAM, Q.white, 0.2);
  for (const [p, q] of [
    [BLOCK[0].d, BLOCK[0].a],
    [BLOCK[4].b, BLOCK[4].c],
  ]) {
    const o = p === BLOCK[0].d;
    const at = (u) => (o ? mix(q, p, u) : mix(p, q, u)),
      R = [[0, 5.3], [1, 5.3], [0.68, 7.4], [0.7, 8.8], [0.4, RIDGE], [0, H]]; // prettier-ignore
    const k = R.map(([u, h]) => V(at(u), h));
    g.ink(CREAM, Q.rooms, 0.2).quad(V(at(0), 0), V(at(1), 0), k[1], k[0]);
    g.ink(TRIM, Q.clean, 0.2).quad(V(at(0), 4.35), V(at(1), 4.35), V(at(1), 4.6), V(at(0), 4.6), { E: false });
    g.ink(CREAM, Q.white, 0.2);
    for (let i = 1; i + 1 < k.length; i++) g.tri(k[0], k[i], k[i + 1], { E: false });
  }
  g.pop();
  hall(g, fine);
  pier(g, fine);
}
// cornice, string course, pilasters, shutters and the gateway on one front; x runs along it, the street is at +z
function dress(g, a, b, l, gate, fine) {
  g.push().at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]));
  const o = { E: false },
    G = 3.4;
  g.ink(TRIM, Q.clean, 0.45).box(0, H - 0.25, 0.1, l + 0.4, 0.42, 0.7, 1, o);
  if (fine) {
    g.box(0, H - 0.5, 0.05, l + 0.2, 0.2, 0.42, 1, o).box(0, 4.35, 0.04, l + 0.1, 0.24, 0.36, 1, o);
    const [n, w] = bays(l);
    for (let i = 0; i <= n; i++) {
      const x = -l / 2 + FRONT.corner + i * w;
      if (gate && Math.abs(x) < G) continue;
      if (i % 2 === 0)
        g.ink(TRIM, Q.clean, 0.4)
          .box(x, 0, 0.02, 0.36, H - 0.3, 0.26, 1, o)
          .box(x, 4.0, 0.06, 0.5, 0.3, 0.4, 1, o)
          .box(x, H - 0.8, 0.06, 0.5, 0.3, 0.4, 1, o);
      if (i === n) break;
      if (gate && Math.abs(x + w / 2) < G) continue;
      // open shutters, and a label moulding over the window
      g.ink(0x3f6a56, Q.wood, 0.2);
      for (const s of [1, -1]) g.box(x + w / 2 + s * 0.76, 5.3, 0.14, 0.5, 2.05, 0.05, 1, o);
      g.ink(TRIM, Q.clean, 0.4).box(x + w / 2, 7.42, 0.08, 1.35, 0.14, 0.26, 1, o);
      if ((i * 7 + Math.round(l)) % 5 < 2) {
        // canvas over the shop
        g.ink([0x9a4a34, 0x3f6a56, 0xd8cfb8, 0x4a6a8a][(i * 5) % 4], Q.cloth, 0.3);
        g.quad([x + 0.1, 2.9, 1.7], [x + w - 0.1, 2.9, 1.7], [x + w - 0.1, 3.7, 0.12], [x + 0.1, 3.7, 0.12], o);
      }
    }
  }
  if (gate) {
    // projecting bay with an arch, a pediment and urns
    g.ink(CREAM, Q.white, 0.7);
    for (const s of [1, -1]) g.box(s * 2.55, 0, 0.35, 1.5, H + 0.6, 0.9, 1, o);
    const n = fine ? 10 : 4;
    for (let i = 0; i < n; i++) {
      const p = (k) => [Math.cos((k / n) * Math.PI) * 1.8, 3.5 + Math.sin((k / n) * Math.PI) * 1.75],
        [x0, y0] = p(i),
        [x1, y1] = p(i + 1);
      g.quad([x1, y1, 0.8], [x0, y0, 0.8], [x0, H + 0.6, 0.8], [x1, H + 0.6, 0.8], o);
      g.quad([x0, y0, 0.8], [x1, y1, 0.8], [x1, y1, -0.6], [x0, y0, -0.6], o);
    }
    g.ink(0x2c1a12, Q.inside, 0.9).quad([-1.8, 0, 0.1], [1.8, 0, 0.1], [1.8, 5.3, 0.1], [-1.8, 5.3, 0.1]);
    g.ink(TRIM, Q.clean, 0.75).box(0, H + 0.6, 0.35, 7.2, 0.35, 1.2, 1, o);
    g.loft([[1, 0], [1, 1.1]].map(([r, y]) => [r, y]), [[2.9, 0.3], [-2.9, 0.3], [-2.9, -0.3], [2.9, -0.3]], 0, H + 0.95, 0.35); // prettier-ignore
    const m = fine ? 12 : 5;
    for (let i = 0; i < m; i++) {
      const p = (k) => [Math.cos((k / m) * Math.PI) * 2.3, H + 2.05 + Math.sin((k / m) * Math.PI) * 1.5],
        [x0, y0] = p(i),
        [x1, y1] = p(i + 1);
      for (const z of [0.68, 0.02]) g.tri([0, H + 2.05, z], [x0, y0, z], [x1, y1, z], o);
      g.quad([x0, y0, 0.78], [x1, y1, 0.78], [x1, y1, -0.08], [x0, y0, -0.08], o);
    }
    if (fine) for (const x of [-3.1, 3.1]) g.loft([[0.3, 0], [0.3, 0.3], [0.14, 0.42], [0.34, 0.75], [0.36, 0.95], [0.16, 1.15], [0.05, 1.5], [0, 1.6]], 8, x, H + 0.95, 0.35); // prettier-ignore
  }
  g.pop();
}
// ten tiled ridges side by side over the market hall
function hall(g, fine) {
  const L = 47.2,
    W = 43.4,
    n = 10,
    w = W / n;
  g.push().at(-4304.3, 124.7, 0.513);
  g.ink(0xb9ab90, Q.rooms, 0.3).box(0, 0, 0, L - 1.4, 4.4, W - 1.2, 1, { top: false });
  for (let i = 0; i < n; i++) {
    const z = -W / 2 + (i + 0.5) * w;
    for (const s of [1, -1]) {
      g.ink([0x7a5a4a, 0x6a584e, 0x84604c, 0x625650][(i * 7) % 4], Q.tile, 0, 0.04, 3 / 255);
      const q = [[-L / 2, 4.5, z + s * w * 0.5], [L / 2, 4.5, z + s * w * 0.5], [L / 2, 6.3, z], [-L / 2, 6.3, z]]; // prettier-ignore
      if (s > 0) g.quad(...q);
      else g.quad(q[1], q[0], q[3], q[2]);
      g.ink(0xa7977c, Q.wood).tri(
        [s * (L / 2 - 0.4), 4.5, z + w / 2],
        [s * (L / 2 - 0.4), 4.5, z - w / 2],
        [s * (L / 2 - 0.4), 6.2, z],
        { E: false },
      );
    }
    if (fine) g.ink(0xd8cdb8, Q.white).box(0, 6.22, z, L, 0.2, 0.3, 0.8, { E: false });
  }
  g.pop();
}
export const RIVER = -0.84; // bearing of the bank here
function pier(g, fine) {
  const box = { E: false };
  // piles and beams of the pier that is being rebuilt, with the finished end under a roof
  g.push().at(-4297.6, 9, RIVER - 0.02);
  g.ink(0x8f8a80, Q.stone);
  const nx = 8,
    nz = 4;
  for (let i = 0; i <= nx; i++) {
    g.box(-19 + i * 4.75, 0.55, 0, 0.35, 0.45, 15, 1, box);
    if (fine) for (let j = 0; j <= nz; j++) g.box(-19 + i * 4.75, -3.5, -7.4 + j * 3.7, 0.42, 4.1, 0.42, 1, box);
  }
  for (let j = 0; j <= nz; j++) g.box(0, 0.57, -7.4 + j * 3.7, 38.4, 0.45, 0.35, 1, box);
  g.ink(0xa49c8c, Q.paving, 0.3).box(-12, 1.0, 0, 14.4, 0.22, 15.2);
  for (const x of [-18, -12, -6]) for (const z of [-6, 6]) g.ink(0xf1ece0, Q.white, 0.5).box(x, 1.2, z, 0.32, 3.5, 0.32, 1, box);
  for (const s of [1, -1]) {
    g.ink(0x8a4a38, Q.tile, 0, 0.2, EDGE.cream / 255);
    const q = [[-19.4, 4.5, s * 7.4], [-4.6, 4.5, s * 7.4], [-4.6, 8, 0], [-19.4, 8, 0]]; // prettier-ignore
    if (s > 0) g.quad(...q);
    else g.quad(q[1], q[0], q[3], q[2]);
    g.ink(0xf1ece0, Q.white, 0.6).tri([-12 + s * 7.1, 4.5, 7], [-12 + s * 7.1, 4.5, -7], [-12 + s * 7.1, 7.8, 0], { E: false });
  }
  g.pop();
  // river terrace on its wall
  const T = [[-4288, 0], [-4248.5, -53], [-4231, -39], [-4263, 5]].map(([x, y]) => [x + 2.5, y - 3.2]); // prettier-ignore
  g.push().at(0, 0);
  g.ink(0xc9c1ae, Q.paving, 0.35).floor(T.map(([x, y]) => [x, -y]), 1.15); // prettier-ignore
  g.ink(0xbdb5a4, Q.stone, 0.2);
  T.forEach((p, i) => {
    const q = T[(i + 1) % 4];
    g.quad(V(q, -3), V(p, -3), V(p, 1.15), V(q, 1.15), box);
    g.quad(V(p, -3), V(q, -3), V(q, 1.15), V(p, 1.15), box);
  });
  g.pop();
  const rail = (p, q) => {
    const l = len(p, q);
    g.push().at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]), 1.15);
    g.ink(TRIM, Q.clean, 0.4).box(0, 0.8, 0, l, 0.16, 0.3, 1, box);
    if (fine) for (let i = 0; i <= Math.round(l / 0.55); i++) g.box(-l / 2 + i * 0.55, 0, 0, 0.16, 0.8, 0.16, 1, box);
    else g.box(0, 0, 0, l, 0.7, 0.1, 1, box);
    g.pop();
  };
  rail(T[0], T[1]);
  rail(T[1], T[2]);
  for (const [x, y] of [[-4268.5, -12.2], [-4247.6, -37.5]]) {
    g.push().at(x, y, 0.72, 1.15);
    g.ink(0xddd6c6, Q.stone, 0.4).box(0, 0, 0, 9.6, 0.4, 9.6);
    for (const a of [1, -1]) for (const b of [1, -1]) for (const [p, q] of [[3.9, 3.9], [3.9, 1.5]]) g.ink(TRIM, Q.white, 0.7).box(a * p, 0.4, b * q, 0.4, 3.6, 0.4, 1, box); // prettier-ignore
    g.ink(0xefeadc, Q.clean, 0.7).box(0, 4.0, 0, 9, 0.4, 9);
    g.ink(0xe7e1d2, Q.tile, 0.15, 0.15, 3 / 255).loft([[5.1, 4.35], [2.3, 5.9]], [[1, 1], [-1, 1], [-1, -1], [1, -1]]); // prettier-ignore
    g.loft([[2.5, 6.5], [0, 8.3]], [[1, 1], [-1, 1], [-1, -1], [1, -1]]).ink(TRIM, Q.clean, 0.6).box(0, 5.7, 0, 4.2, 0.9, 4.2); // prettier-ignore
    g.pop();
  } // prettier-ignore
  // landing stages with their gangways
  for (const [x, y] of [[-4281, -20.2], [-4257.5, -47.7]]) {
    g.push().at(x, y, RIVER);
    g.ink(0x5a6266, Q.plain).box(0, -2.1, 0, 25, 1.1, 8.6);
    g.ink(0x9a8f7c, Q.paving, 0.3).box(0, -1.0, 0, 24.6, 0.1, 8.2);
    for (const a of [-9, 0, 9]) for (const b of [-3.4, 3.4]) g.ink(0xe9e4d8, Q.white, 0.5).box(a, -0.9, b, 0.2, 3.2, 0.2, 1, box); // prettier-ignore
    g.ink(0x6f7f86, Q.cloth, 0.2);
    g.quad([-10.5, 2.3, 4.4], [10.5, 2.3, 4.4], [10.5, 2.9, 0], [-10.5, 2.9, 0]).quad([10.5, 2.3, -4.4], [-10.5, 2.3, -4.4], [-10.5, 2.9, 0], [10.5, 2.9, 0]);
    for (const a of [-12, 12]) g.ink(0x3c4448, Q.wood).loft([[0.3, -4], [0.3, 2.2], [0, 2.7]], 6, a, 0, 4.7); // prettier-ignore
    g.pop();
  } // prettier-ignore
}
