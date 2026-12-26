// Across the junction: the bank's headquarters at Ratchayothin, two eight-sided towers, a tall one under a steep roof and a long slab with
// two turrets, all on one podium. Along Phahonyothin Road a dark glass tower, a slim block of flats, and the low rows that lie between.
import { Vector3 } from 'three';
import { frame, mid, prism } from './both.js';
import { box, ccw, inset, rnd } from '../../hero/util.js';
const V = (p, y) => new Vector3(p[0], y, -p[1]);
const STONE = 0xc2b7a8,
  ROOF = 0x6f7f80;
const plain = { program: 'none', parapet: 0.9, beacons: false };

// a steep roof over an outline: every side leans in to a small platform; r0: share of the outline left at the top
function spire(t, P, y0, y1, r0, { ink = ROOF, mat = 11, fins = true } = {}) {
  const Q = ccw(P),
    [mx, my] = mid(Q),
    S = Q.map((p) => [mx + (p[0] - mx) * r0, my + (p[1] - my) * r0]);
  t.solid((b) => {
    b.at(0, 0);
    Q.forEach((p, i) => {
      const j = (i + 1) % Q.length,
        l = Math.hypot(Q[j][0] - p[0], Q[j][1] - p[1]),
        h = Math.hypot(y1 - y0, (l * (1 - r0)) / 2);
      b.ink(ink, mat).quad(V(p, y0), V(Q[j], y0), V(S[j], y1), V(S[i], y1), null, [[0, 0], [l, 0], [l * r0, h], [0, h]]); // prettier-ignore
      // standing seams of the metal sheets run up the fall line and die at the hips
      if (t.near) {
        const e = [(Q[j][0] - p[0]) / l, (Q[j][1] - p[1]) / l],
          on = (o) => (o[0] - p[0]) * e[0] + (o[1] - p[1]) * e[1],
          [a, c] = [on(S[i]), l - on(S[j])],
          up = [S[i][0] - p[0] - e[0] * a, S[i][1] - p[1] - e[1] * a];
        b.ink(0x8d9c9c, 33);
        for (let s = 0.7; s < l - 0.4; s += 1.15) {
          const f = Math.min(1, s / a, (l - s) / c);
          if (f < 0.06) continue;
          const at = (d, r, o) => V([p[0] + e[0] * d + up[0] * r, p[1] + e[1] * d + up[1] * r], y0 + (y1 - y0) * r + o);
          for (const d of [-0.05, 0.05]) b.quad(at(s + d, 0, 0), at(s + d, f, 0), at(s + d, f, 0.14), at(s + d, 0, 0.14));
          b.quad(at(s - 0.05, 0, 0.14), at(s + 0.05, 0, 0.14), at(s + 0.05, f, 0.14), at(s - 0.05, f, 0.14));
        }
      }
      if (t.near && fins) b.ink(0xcfc6b8, 33).rod([p[0], y0, -p[1]], [S[i][0], y1, -S[i][1]], 0.34, 0.24, 6);
    });
    prism(b.ink(0xcfc6b8, 33), S, y1 - 0.2, y1 + 0.5);
  });
  return [mx, my];
}
// ledges that go right round
const courses = (t, P, list, ink = 0xd2c8ba) =>
  t.solid((b) => {
    for (const [y, h, d] of list) prism(b.ink(ink, 33), inset(P, -d), y, y + h, { holes: [inset(P, 0.05)] });
  });

/* prettier-ignore */
const EAST = [[3745.3,9162.3],[3722.4,9146.7],[3723.4,9133],[3724.5,9119.3],[3749.4,9107.3],[3772.4,9122.9],[3770.3,9150.3]],
  WEST = [[3479.9,9307.3],[3482.5,9272.4],[3495,9266.5],[3524.1,9286.2],[3523,9299.9],[3491.3,9315]],
  HEAD = [[3488.4,9130.3],[3489,9122.7],[3493.9,9120.3],[3526.1,9104.9],[3532.5,9109.2],[3529.4,9150.1],[3522.5,9153.4]],
  SLAB = [[3492.3,9078.3],[3492.9,9070.7],[3520.8,9057.4],[3528.6,9052.8],[3535.8,9057.7],[3535.2,9066.2],[3564.8,9086.3],[3572.6,9082.6],[3579.8,9087.4],[3579.1,9096],[3575.9,9127.7],[3569.7,9130.7],[3535.7,9107.7],[3532.5,9109.2],[3526.1,9104.9],[3526.4,9101.3],[3496.8,9081.3]],
  LOW = [[3719.9,9172.8],[3718.5,9191.6],[3677.4,9211.4],[3661.5,9200.6],[3662.4,9188],[3709.3,9165.6]],
  FOOT = [[3541.1,9048.3],[3549.6,9044.3],[3604,9081.1],[3621.4,9072.7],[3662.9,9100.8],[3661.5,9118.9],[3655.1,9122],[3653.6,9141.8],[3675,9156.2],[3723.4,9133],[3724.5,9119.3],[3749.4,9107.3],[3772.4,9122.9],[3785.5,9116.6],[3806.8,9131],[3805.1,9153.3],[3666,9219.8],[3647.6,9207.3],[3648.7,9191.8],[3631.8,9180.3],[3614,9172],[3585.9,9141.3],[3579.9,9137.2],[3571.3,9141.3],[3570.5,9151.5],[3545.1,9163.6],[3536.7,9157.9],[3523.4,9164.2],[3563.6,9246.8],[3551.6,9257.6],[3549.9,9267.5],[3553.1,9274.4],[3551.2,9279.8],[3523.5,9293],[3523,9299.9],[3491.3,9315],[3479.9,9307.3],[3482.5,9272.4],[3490.5,9165.6],[3516,9182.9],[3525.8,9178.1],[3519.6,9165.4],[3505.9,9156.1],[3498,9159.9],[3462.1,9135.5],[3463.3,9118.8],[3471.3,9115],[3475.7,9056.1],[3515.1,9037.2],[3521.9,9041.8],[3527.6,9039.1]];
export const BANK = [FOOT, WEST];

// broad sides of glass between stone corners: the long edges of an outline get a glazed bay in their middle third
function shaft(t, P, y0, y1, seed) {
  t.mass(P, y0, y1, 'pp-body', { roof: false, seed, smooth: 1, up: true });
  const Q = ccw(P);
  Q.forEach((p, i) => {
    const q = Q[(i + 1) % Q.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 13) return;
    const f = frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])),
      w = l * 0.24;
    // the glazed bay stands a little proud and ends under a stone hood
    t.mass(f.rect(l / 2 - w, -1.3, l / 2 + w, 0.4), y0 + 7.7, y1 - 5.6, 'pp-glass', { roof: false, skip: [2], up: true, seed: seed + 0.07 }); // prettier-ignore
    t.solid((b) => {
      for (const y of [y0 + 6.9, y1 - 5.7]) prism(b.ink(0xd2c8ba, 33), f.rect(l / 2 - w - 0.5, -1.8, l / 2 + w + 0.5, 0.2), y, y + 0.9); // prettier-ignore
    });
  });
}
function octagon(t, P, y1, seed) {
  shaft(t, P, 9, y1 - 7, seed);
  const S = inset(P, 1.9);
  t.flat(P, y1 - 7, 'roof-screed');
  t.mass(S, y1 - 7, y1, 'pp-glass', { roof: false, seed: seed + 0.3, up: true });
  courses(t, P, [[y1 - 8, 1.3, 0.7], [y1 - 27, 0.7, 0.4], [22, 0.7, 0.4]]); // prettier-ignore
  courses(t, S, [[y1 - 0.5, 0.9, 0.6]]); // prettier-ignore
  const m = spire(t, S, y1 + 0.3, y1 + 7.5, 0.42);
  t.fine((k) => {
    k.mast(...m, y1 + 8, 7);
    k.roof(inset(S, S.length), y1 + 8, { program: 'none', parapet: 0 });
  });
}
export function bank(t) {
  t.mass(FOOT, 0, 10.2, 'pp-foot', { roof: { program: 'none', parapet: 1.1, surface: 'roof-dark', beacons: false }, seed: 0.2 });
  octagon(t, EAST, 91, 0.31);
  octagon(t, WEST, 91, 0.62);
  // the headquarters: 110 m of stone and glass under a roof of 25
  shaft(t, HEAD, 9, 104, 0.44);
  const S = inset(HEAD, 1.6);
  t.flat(HEAD, 104, 'roof-screed');
  t.mass(S, 104, 110, 'pp-crown', { roof: false, up: true, seed: 0.5 });
  courses(t, HEAD, [[103, 1.4, 0.8], [78, 0.7, 0.4], [40, 0.7, 0.4], [22, 0.7, 0.4]]); // prettier-ignore
  courses(t, S, [[109.4, 1, 0.7]]); // prettier-ignore
  const m = spire(t, S, 110.3, 134, 0.13);
  t.fine((k) => k.beacon(...m, 134.6));
  // the slab and its turrets
  t.mass(SLAB, 9, 80, 'pp-body', { seed: 0.71, smooth: 1, up: true, roof: { ...plain, program: 'office' } });
  courses(t, SLAB, [[79.4, 1, 0.5], [22, 0.7, 0.4]]); // prettier-ignore
  for (const [x, y] of [
    [3528.4, 9059.4],
    [3572.4, 9089.2],
    [3499, 9077],
  ]) {
    // prettier-ignore
    const T = frame(x, y, 0.59).rect(-5.4, -5.4, 5.4, 5.4);
    t.mass(T, 79, 84.6, 'pp-glass', { roof: false, up: true, seed: 0.3 });
    courses(t, T, [[84.4, 0.8, 0.6]]); // prettier-ignore
    spire(t, inset(T, -0.4), 85.1, 91, 0.1);
  }
  t.mass(LOW, 9, 25, 'pp-body', { seed: 0.83, smooth: 1, up: true, roof: { ...plain, program: 'office' } });
  // the wing between the slab and the west tower
  const W = frame(3507, 9209, 1.638).rect(-39, -21, 39, 21);
  t.mass(W, 0, 45, 'pp-body', { seed: 0.9, smooth: 1, roof: { ...plain, program: 'mall' } });
  courses(t, W, [[44.2, 1, 0.5], [22, 0.7, 0.4]]); // prettier-ignore
  t.fine((k) => {
    k.wash(HEAD[6], HEAD[0], 104.5, 32, { step: 4, out: 0.6, power: 1.1, color: 0xffe0b0 });
    k.wash(HEAD[2], HEAD[3], 104.5, 32, { step: 4, out: 0.6, power: 1.1, color: 0xffe0b0 });
    // lawns and trees of the forecourt are generated; the podium carries planted strips
    const r = rnd(4.4);
    for (let i = 0; i < 26; i++) k.shrub(3738 + i * 2.2, 9124 + r.in(-2, 2) + (i > 14 ? 6 : 0), 9.2, r.in(0.8, 1.6));
  });
}

// ---- along Phahonyothin Road ----
const DARK = [[3876.6, 9100.1], [3907.1, 9080.7], [3921.4, 9103], [3890.9, 9122.4]]; // prettier-ignore
export function darkTower(t) {
  const f = frame(3876.6, 9100.1, Math.atan2(-19.4, 30.5)),
    [L, W] = [36.15, 26.5];
  t.mass(f.rect(-1.5, -2, L + 1.5, W + 2), 0, 21, 'rt-dark-foot', { roof: { ...plain, surface: 'roof-deck' }, seed: 0.14 });
  // two blades of unequal height with a dark slot between them
  t.mass(f.rect(0, 0, L * 0.6, W), 21, 124, 'rt-dark', { seed: 0.33, up: true, roof: { program: 'office', parapet: 1.6 } });
  t.mass(f.rect(L * 0.6 + 1, 0.8, L, W - 0.8), 21, 116, 'rt-dark', { seed: 0.71, up: true, roof: { program: 'office', parapet: 1.4 } }); // prettier-ignore
  t.mass(f.rect(L * 0.6 - 0.5, 1.4, L * 0.6 + 1.5, W - 1.4), 21, 118, 'rt-band', { seed: 0.71, up: true, roof: false });
  t.solid((b) => {
    // bright edges
    b.ink(0xaeb9bd, 33);
    for (const [u, y] of [
      [0, 125],
      [L * 0.6, 125],
      [L * 0.6 + 1, 117],
      [L, 117],
    ])
      // prettier-ignore
      for (const v of [0, W]) prism(b, f.rect(u - 0.3, v - 0.3, u + 0.3, v + 0.3), 21, y);
    for (const y of [54, 88]) prism(b, f.rect(-0.25, -0.25, L + 0.25, W + 0.25), y, y + 0.5, { holes: [f.rect(1, 1, L - 1, W - 1)] }); // prettier-ignore
  });
  t.fine((k) => {
    const r = rnd(2.2);
    for (let i = 0; i < 12; i++) k.shrub(...f(-0.6, 1 + i * 2.2), 20, r.in(0.7, 1.4));
    k.glow(...f(L / 2, -5), 9, 0xffe0b0, 1.4);
    k.glow(...f(L + 5, W / 2), 9, 0xffe0b0, 1.4);
  });
}
export function flats(t) {
  const f = frame(3791.1, 8950.8, Math.atan2(9.4, 42.7)),
    [L, W] = [43.7, 11.6];
  t.mass(f.rect(-2, -7, L + 3, W + 5), 0, 17.4, 'kb-foot', { roof: { ...plain, surface: 'roof-deck' }, seed: 0.4 });
  const P = f.rect(0, 0, L, W);
  t.mass(P, 17.4, 115, 'kb-white', { styles: { 1: 'kb-dark', 3: 'kb-dark' }, seed: 0.21, up: true, roof: { program: 'condo', parapet: 1.3 } }); // prettier-ignore
  t.solid((b) => {
    // white frames that step round the balconies
    b.ink(0xf0f0ea, 33);
    for (const u of [0, L / 3, (2 * L) / 3, L]) for (const [a, c] of [[-1.35, 0.2], [W - 0.2, W + 1.35]]) prism(b, f.rect(u - 0.35, a, u + 0.35, c), 17.4, u % L ? 108 : 117.5); // prettier-ignore
    for (const y of [48.6, 79.1, 109.6]) prism(b, f.rect(-0.5, -1.5, L + 0.5, W + 1.5), y, y + 0.7, { holes: [P] });
    prism(b, f.rect(-0.7, -1.7, L + 0.7, W + 1.7), 117.2, 117.9, { holes: [f.rect(3, 1.6, L - 3, W - 1.6)] });
  });
  t.fine((k) => {
    for (const u of [5, L - 5]) {
      k.flat(f.rect(u - 3.6, 1.2, u + 3.6, 5.4), 114.4, 'pool', { a: f.a });
      k.glow(...f(u, 3.2), 5, 0x3ccbd8, 1.3, 114.5);
    }
    const r = rnd(6.1);
    for (let i = 0; i < 9; i++) k.tree(...f(3 + i * 4.8, -4.6), 16.4, r.in(3.5, 6));
  });
}
// low rows: [east, north, length, width, angle, height, style, long side with balconies?]
/* prettier-ignore */
export const ROWS = [
  [3931.5, 8941.3, 41, 10.6, .035, 13.8, 'fl-white'],
  [3993, 8944.2, 79, 11.4, .044, 13.8, 'fl-white'],
  [4066, 8944.6, 33, 15.5, .05, 16.6, 'fl-side'],
  [4103, 8946, 26, 15.5, .05, 13.2, 'fl-white'],
];
const outline = ([x, y, l, w, a]) => frame(x, y, a).rect(-l / 2, -w / 2, l / 2, w / 2);
export const STRIP = [[3947.4, 9133.5], [3849.6, 9181.2], [3842.8, 9166.5], [3940.6, 9119.2]]; // prettier-ignore
export function rows(t) {
  ROWS.forEach((q, i) => {
    const P = outline(q),
      c = box(P);
    t.mass(P, 0, q[5], q[6], { styles: { 1: 'fl-side', 3: 'fl-side' }, seed: 0.1 + i * 0.23, roof: { program: 'small', parapet: 0.8, surface: 'roof-white', beacons: false } }); // prettier-ignore
    // sheet roof over most of the terrace, as everywhere
    t.solid((b) => {
      b.at(c.x, c.y, q[4], q[5]).ink(0xd9d8d2, t.near ? 24 : 0);
      const [l, w] = [q[2] * 0.42, q[3] / 2 + 0.6];
      const p = (u, y, z) => new Vector3(u, y, z);
      for (const s of [-1, 1]) {
        const k = [p(-l * s, 1.7, w * s), p(l * s, 1.7, w * s), p(l * s, 3, 0), p(-l * s, 3, 0)];
        b.quad(...k, null, [[0, 0], [l * 2, 0], [l * 2, w], [0, w]]); // prettier-ignore
      }
      if (t.near) for (let u = -l; u <= l + 0.01; u += (2 * l) / 6) for (const z of [-w + 0.8, w - 0.8]) b.box(u, 0, z, 0.12, 1.8, 0.12); // prettier-ignore
    });
  });
  // the bank's low row of shops on the corner of the junction, a yellow band under its flat roof
  const f = frame(3842.8, 9166.5, Math.atan2(-47.3, 97.8)),
    L = 108.6,
    W = 15.4;
  t.mass(f.rect(0, 0, L, W), 0, 6.8, 'lo-shop', { seed: 0.37, roof: { program: 'small', parapet: 0.9, surface: 'roof-white', beacons: false } }); // prettier-ignore
  t.solid((b) => prism(b.ink(0xd8a83a, 33), f.rect(-0.3, -0.9, L + 0.3, W + 0.9), 5.9, 6.9, { holes: [f.rect(0.4, 0.4, L - 0.4, W - 0.4)] })); // prettier-ignore
}
