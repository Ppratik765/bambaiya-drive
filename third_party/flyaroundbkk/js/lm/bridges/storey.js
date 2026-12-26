// One storey of a neo-Renaissance facade: windows between pilasters, and the open balustrade that ends it at the top.
import { S, arch, box2, stamp } from './mason.js';
export const MARBLE = 0xf3efe6,
  SHADE = 0xe6e0d2,
  WARM = [1, 0.76, 0.46];
export const T1 = 10.4; // terrace over the ground floor
// ---- one storey ----
export const STYLES = {
  low: { y0: 1.2, y1: 9.5, pitch: 4.3, w: 1.55, sill: 2.4, head: 5.2, attic: true, pil: 0.95, out: 0.22, warm: 0.5 },
  high: { y0: T1 + 1, y1: 18.6, pitch: 4.3, w: 1.95, sill: T1 + 2.1, head: 15.8, pil: 0.8, out: 0.34, warm: 1 },
};
export function storey(b, o, st) {
  const { P, K } = o,
    n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i],
      c = P[(i + 1) % n],
      dx = c[0] - a[0],
      dz = c[1] - a[1],
      L = Math.hypot(dx, dz);
    if (L < 0.05) continue;
    b.push().frame([a[0], 0, a[1]], [dx / L, 0, dz / L], [0, 1, 0], [-dz / L, 0, dx / L]);
    const k = K[i],
      m = k === 'b' ? Math.max(1, Math.round(L / st.pitch)) : k === 'w' ? 1 : 0;
    if (!m || L < 1.9)
      b.ink(MARBLE, S.marble).quad(
        [0, st.y0, 0],
        [L, st.y0, 0],
        [L, st.y1, 0],
        [0, st.y1, 0],
        [
          [0, st.y0],
          [L, st.y0],
          [L, st.y1],
          [0, st.y1],
        ],
      );
    else for (let j = 0; j < m; j++) bay(b, (L * j) / m, (L * (j + 1)) / m, st, k === 'w');
    if (b.fine && m && L >= 1.9 && k === 'b')
      for (let j = 0; j <= m; j++) pilaster(b, (L * j) / m + (j === 0 ? st.pil / 2 : j === m ? -st.pil / 2 : 0), st);
    if (b.fine && k === 'p') pilaster(b, L / 2, st);
    b.pop();
  }
}
function bay(b, x0, x1, st, tight) {
  const x = (x0 + x1) / 2,
    w = Math.min(st.w, (x1 - x0) * (tight ? 0.62 : 0.5));
  b.ink(MARBLE, S.marble);
  if (!b.fine) {
    b.quad(
      [x0, st.y0, 0],
      [x1, st.y0, 0],
      [x1, st.y1, 0],
      [x0, st.y1, 0],
      [
        [x0, st.y0],
        [x1, st.y0],
        [x1, st.y1],
        [x0, st.y1],
      ],
    );
    if (st.warm === 1)
      b.ink(0x2c3338, S.glass)
        .shine(WARM.map((v) => v * 0.7))
        .quad(
          [x - w / 2, st.sill, 0.03],
          [x + w / 2, st.sill, 0.03],
          [x + w / 2, st.head + w * 0.4, 0.03],
          [x - w / 2, st.head + w * 0.4, 0.03],
        )
        .shine(null);
    return;
  }
  const O = [arch(x, w, st.sill, st.head, 8)];
  if (st.attic) O.push(box2(x - w * 0.42, 7, x + w * 0.42, 8.5));
  b.plate(box2(x0, st.y0, x1, st.y1), O, 0, -0.5, { inner: 0.7 });
  // glass, glazing bars
  b.ink(0x20272c, S.glass).shine(WARM.map((v) => v * st.warm));
  b.quad(
    [x - w / 2, st.sill, -0.42],
    [x + w / 2, st.sill, -0.42],
    [x + w / 2, st.head + w / 2, -0.42],
    [x - w / 2, st.head + w / 2, -0.42],
  );
  if (st.attic) b.quad([x - w / 2, 7, -0.42], [x + w / 2, 7, -0.42], [x + w / 2, 8.5, -0.42], [x - w / 2, 8.5, -0.42]);
  b.shine(null).ink(0x8d7a52, S.steel);
  b.box(x, st.sill, -0.38, 0.09, st.head - st.sill + w / 2, 0.07, 1, 'nbt');
  for (const y of [st.head, (st.sill + st.head) / 2]) b.box(x, y, -0.38, w, 0.09, 0.07, 1, 'newb');
  // moulding round the arch, sill, keystone
  b.ink(MARBLE, S.chalk);
  const r = (k, y) => arch(x, w + k, y, st.head, 8);
  b.plate(r(0.62, st.sill), [r(0, st.sill + 0.01)], 0.13, 0, { rim: true, inner: 0.95 });
  b.box(x, st.sill - 0.32, 0.12, w + 0.95, 0.32, 0.36, 1, 'n');
  b.box(x, st.head + w / 2 - 0.12, 0.16, 0.42, 0.78, 0.3, 1.25, 'n');
  if (!st.attic) {
    // a little hood on brackets above the window
    b.box(x, st.head + w / 2 + 0.82, 0.16, w + 0.9, 0.2, 0.44, 1, 'n');
    b.small((t) =>
      t.ink(SHADE, S.chalk).sides((s) => t.box(x + (s * (w + 0.5)) / 2, st.head + w / 2 + 0.36, 0.1, 0.2, 0.46, 0.26, 1.4, 'n')),
    );
  }
}
function pilaster(b, x, st) {
  const { y0, y1, out: z, pil: w } = st;
  b.ink(MARBLE, S.chalk);
  b.box(x, y0, z / 2, w * 1.3, 0.5, z * 1.35, 1, 'nb').box(x, y0 + 0.5, z / 2, w, y1 - y0 - 1.4, z, 0.97, 'nbt');
  b.box(x, y1 - 0.92, z / 2, w * 1.02, 0.12, z * 1.25, 1, 'n')
    .box(x, y1 - 0.8, z / 2, w * 1.02, 0.55, z * 1.1, 1.32, 'n')
    .box(x, y1 - 0.25, z / 2, w * 1.42, 0.25, z * 1.6, 1, 'n');
  if (!st.attic)
    b.small((t) =>
      t.ink(SHADE, S.chalk).sides((s) =>
        t
          .push()
          .move(x + s * w * 0.55, y1 - 0.42, z + 0.05)
          .loft(
            [
              [0.17, -0.07],
              [0.17, 0.07],
            ],
            8,
          )
          .pop(),
      ),
    );
}
export const fringe = (b, o, prof, y, c = MARBLE) => b.ink(c, S.chalk).mould(o.P, prof, { closed: true, y });
// open balustrade on a wall top: plinth, balusters, rail, and piers with urns at the corners
export function balustrade(b, P, y, h = 1.15, urns = true) {
  if (!b.fine)
    return b.ink(SHADE, S.chalk).mould(
      P,
      [
        [0.05, 0],
        [0.05, h],
        [-0.35, h],
      ],
      { closed: true, y },
    );
  b.ink(MARBLE, S.chalk).mould(
    P,
    [
      [0.08, 0],
      [0.08, 0.22],
      [-0.38, 0.22],
      [-0.38, 0],
    ],
    { closed: true, y },
  );
  b.mould(
    P,
    [
      [-0.36, h - 0.18],
      [0.06, h - 0.18],
      [0.1, h - 0.1],
      [0.06, h],
      [-0.36, h],
      [-0.36, h - 0.18],
    ],
    { closed: true, y },
  );
  const n = P.length;
  b.ink(MARBLE, S.baluster);
  let last = null;
  const Q = [];
  for (let i = 0; i < n; i++) {
    const a = P[i],
      c = P[(i + 1) % n],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 0.05) continue;
    const d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L],
      q = [d[1] * 0.15, -d[0] * 0.15];
    b.quad(
      [a[0] + q[0], y + 0.22, a[1] + q[1]],
      [c[0] + q[0], y + 0.22, c[1] + q[1]],
      [c[0] + q[0], y + h - 0.16, c[1] + q[1]],
      [a[0] + q[0], y + h - 0.16, a[1] + q[1]],
      [
        [0, 0],
        [L, 0],
        [L, 1],
        [0, 1],
      ],
    );
    const turn = last && Math.abs(last[0] * d[1] - last[1] * d[0]);
    if (!last || turn > 0.5) Q.push([a, d]);
    last = d;
    if (L > 7)
      for (let k = 1, m = Math.round(L / 4.3); k < m; k++)
        Q.push([[a[0] + (d[0] * L * k) / m, a[1] + (d[1] * L * k) / m], d, k % 2]);
  }
  for (const [p, d, mid] of Q) {
    b.push()
      .move(p[0] + d[1] * 0.15, y, p[1] - d[0] * 0.15)
      .turn(-Math.atan2(d[1], d[0]));
    b.ink(MARBLE, S.chalk)
      .box(0, 0, 0, 0.62, h + 0.12, 0.62, 1)
      .box(0, h + 0.1, 0, 0.8, 0.14, 0.8, 1, '');
    if (urns && !mid) b.small((t) => t.put(urn(), 0, h + 0.24, 0));
    b.pop();
  }
}
let vase;
const urn = () =>
  (vase ??= stamp((b) => {
    b.ink(MARBLE, S.chalk).loft(
      [
        [0.24, 0],
        [0.24, 0.12],
        [0.1, 0.24],
        [0.12, 0.34],
        [0.36, 0.72],
        [0.4, 0.95],
        [0.3, 1.08],
        [0.36, 1.16],
        [0.16, 1.24],
        [0.1, 1.42],
        [0, 1.56],
      ],
      12,
    );
  }));
