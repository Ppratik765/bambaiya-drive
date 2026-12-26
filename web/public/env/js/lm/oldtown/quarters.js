// Builds the houses listed in kuti.js.
import { T, LIME, DKGREEN } from './halls.js';
import { HOUSES } from './kuti.js';
const PI = Math.PI;
export function* quarters(S) {
  const b = S.far;
  let n = 0;
  for (const [x, y, L, W, a, H] of HOUSES) {
    n++;
    const h = H * 0.62,
      r = Math.min(H * 0.55, W * 0.34),
      dark = y > 565 && y < 585,
      field = dark ? 0x2f3432 : [0x8f4c36, 0x96563c, 0x87503f, 0x8f4c36, 0x7a4638][n % 5],
      rim = dark ? 0xd9cbb0 : 0xcdb090,
      l = L / 2 + 0.6,
      w = W / 2 + 0.8,
      hip = L < 22 && L > 9 ? Math.min(w * 0.8, l * 0.45) : 0, // short houses have hipped ends
      e = h - 0.25,
      slope = Math.hypot(w, r + 0.25);
    S.at(x, y, a);
    b.ink([0xe6e0d0, 0xddd5c2, 0xe9e2cf][n % 3], T.plaster)
      .flood(0.1, 0, 5)
      .box(0, 0, 0, L, h, W, 1, { lid: false })
      .flood(0);
    b.ink(field, T.tile, rim).panel(l * 2, slope);
    for (const s of [1, -1]) b.poly([[-l * s, e, w * s], [l * s, e, w * s], [(l - hip) * s, h + r, 0], [-(l - hip) * s, h + r, 0]], [[0, slope], [l * 2, slope], [l * 2 - hip, 0], [hip, 0]]); // prettier-ignore
    b.panel(w * 2, Math.hypot(hip, r));
    for (const s of [1, -1])
      if (hip) b.poly([[l * s, e, w * s], [l * s, e, -w * s], [(l - hip) * s, h + r, 0]], [[0, slope], [w * 2, slope], [w, 0.1]]); // prettier-ignore
      else b.push().panel(0, 0).ink(0xded6c4, T.plaster).poly([[(L / 2) * s, h - 0.1, (W / 2) * s], [(L / 2) * s, h - 0.1, (-W / 2) * s], [(L / 2) * s, h + r - 0.2, 0]]).pop(); // prettier-ignore
    b.panel(0, 0);
    // storeys of shuttered windows, seen from close by
    const f = Math.max(1, Math.round(h / 3)),
      c = Math.max(2, Math.round(L / 3));
    for (let j = 0; j < f; j++)
      for (const s of [1, -1]) {
        for (let i = 0; i < c; i++) S.put('shutter', ((i + 0.5) / c - 0.5) * L * 0.97, (j / f) * h + (i % 3 || j ? 0.9 : 0.1), (s * W) / 2, s > 0 ? 0 : PI, [1, i % 3 || j ? 1 : 1.55, 1], { tint: [0x4a6a58, 0x6b4630, 0x7a6a50][n % 3] }); // prettier-ignore
        for (let i = 0; i < 2; i++)
          S.put('shutter', (s * L) / 2, (j / f) * h + 0.9, (i - 0.5) * W * 0.5, (s * PI) / 2, 1, {
            tint: [0x4a6a58, 0x6b4630, 0x7a6a50][n % 3],
          });
      }
    if (n % 12 === 0) yield;
  }
}
