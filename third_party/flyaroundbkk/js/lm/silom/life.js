// People and furniture on the decks, plazas and roof gardens of this site. Shared models: every deck in reach uses the same few draw calls.
import { model } from '../../props.js';
import { box, ccw, edgeDist, insideP, rnd } from '../../hero/util.js';
import { frame } from './both.js';
const CLOTHES = [0xd8d4cc, 0x3a4a66, 0xa83a34, 0xe0c060, 0x2f2f33, 0x6a8a7a, 0xc8a8b0, 0x88a0b8, 0xf0f0ea, 0x7a5a48, 0x4c5a40];
// person(x, y, h, { a, color })
export const folk = (k) =>
  k.prop(
    'si-person',
    (b) => {
      const { cloth, plain } = k.H;
      b.ink(0x2c2f38, plain).loft([[0.1, 0], [0.12, 0.42], [0.16, 0.86]], 6); // prettier-ignore
      b.ink(0xffffff, plain).loft([[0.18, 0.84], [0.21, 1.15], [0.2, 1.38], [0.07, 1.46]], 7); // prettier-ignore
      b.rod([0, 1.34, 0.2], [0.1, 0.92, 0.27], 0.05, 0.04, 4).rod([0, 1.34, -0.2], [0.14, 0.95, -0.24], 0.05, 0.04, 4);
      b.ink(0xb98a66, plain).loft([[0.05, 1.44], [0.1, 1.52], [0.1, 1.63]], 7).ink(0x191513, cloth === 0 ? 0 : plain).loft([[0.112, 1.56], [0.115, 1.68], [0.04, 1.77]], 7, -0.02); // prettier-ignore
    },
    {
      range: 210,
      near: 55,
      far: model((b) => b.ink(0x2c2f38, 0).loft([[0.14, 0], [0.16, 0.86]], 4).ink(0xffffff, 0).loft([[0.2, 0.86], [0.2, 1.4], [0.08, 1.75]], 4)), // prettier-ignore
    },
  );
// people scattered by a function that returns [x, y] or nothing
export function crowd(k, n, h, at, r) {
  const f = folk(k);
  for (let i = 0; i < n; i++) {
    const p = at(i);
    if (!p) continue;
    const a = r() * 6.28;
    f(p[0], p[1], h, { a, s: r.in(0.92, 1.05), color: r.pick(CLOTHES) });
    // every other one has company
    if (r.is(0.5)) f(p[0] + Math.cos(a) * 0.75, p[1] + Math.sin(a) * 0.75, h, { a: a + Math.PI + r.in(-0.5, 0.5), s: r.in(0.9, 1.03), color: r.pick(CLOTHES) }); // prettier-ignore
  }
}
// a round table under a white cloth with four chairs, a candle burns on it after dark
export const table = (k) =>
  k.prop(
    'si-table',
    (b) => {
      b.ink(0xf3efe6, k.H.clean).loft([[0.52, 0.18], [0.5, 0.74], [0.02, 0.75]], 10); // prettier-ignore
      b.ink(0xffc070, k.H.neon).box(0, 0.75, 0, 0.07, 0.13, 0.07);
      b.ink(0x4a3426, k.H.clean);
      for (let i = 0; i < 4; i++) {
        const c = Math.round(Math.cos((i * Math.PI) / 2)),
          s = Math.round(Math.sin((i * Math.PI) / 2));
        b.box(c * 0.86, 0, s * 0.86, 0.44, 0.45, 0.44).box(c * 1.07, 0.45, s * 1.07, c ? 0.06 : 0.44, 0.5, s ? 0.06 : 0.44);
      }
    },
    {
      range: 240,
      near: 60,
      far: model((b) => b.ink(0xf3efe6, 33).loft([[0.52, 0.2], [0.52, 0.75], [0.02, 0.75]], 5).ink(0x4a3426, 33).box(0.86, 0, 0, 0.4, 0.8, 0.5).box(-0.86, 0, 0, 0.4, 0.8, 0.5)), // prettier-ignore
    },
  );
// slatted bench without a back, 2 m
export const bench = (k) =>
  k.prop(
    'si-bench',
    (b) => b.ink(0x9a6f45, k.H.deck).box(0, 0.36, 0, 2, 0.09, 0.5).ink(0x3a3c3e, k.H.clean).box(-0.8, 0, 0, 0.08, 0.36, 0.42).box(0.8, 0, 0, 0.08, 0.36, 0.42), // prettier-ignore
    { range: 200, shade: 'box' },
  );
// low lamp post, 0.9 m, lights the path at its foot
export const bollard = (k) => {
  const p = k.prop(
    'si-bollard',
    (b) => b.ink(0x2c2e30, k.H.clean).loft([[0.08, 0], [0.08, 0.72]], 7).ink(0xffd49a, k.H.neon).loft([[0.075, 0.72], [0.075, 0.86]], 7).ink(0x2c2e30, k.H.clean).loft([[0.1, 0.86], [0.02, 0.92]], 7), // prettier-ignore
    { range: 170 },
  );
  return (x, y, h) => (p(x, y, h), k.glow(x, y, 3.2, 0xffcf94, 1.2, h + 0.06));
};
// A garden on a podium: beds of grass and shrubs with a path between them, trees, benches and people. holes: outlines that stand in it.
export function garden(k, P, h, holes, { seed = 1, n = 14, people = 14, edge = 4 } = {}) {
  const Q = ccw(P),
    b = box(Q),
    f = frame(b.x, b.y, b.a),
    r = rnd(seed * 7.7 + 1),
    sit = bench(k),
    beds = [],
    free = (x, y, d) => insideP(Q, x, y) && edgeDist(Q, x, y) > d && holes.every((H) => !insideP(H, x, y) && edgeDist(H, x, y) > d); // prettier-ignore
  for (let i = 0; i < n * 14 && beds.length < n; i++) {
    const L = r.in(8, 26),
      W = r.in(5, 11),
      [u, v] = [r.in(-0.5, 0.5) * b.L, r.in(-0.5, 0.5) * b.W],
      R = f.rect(u - L / 2, v - W / 2, u + L / 2, v + W / 2);
    if (!R.every(([x, y]) => free(x, y, edge)) || !free(...f(u, v), W / 2 + 1)) continue;
    if (beds.some((q) => Math.abs(q[0] - u) < (q[2] + L) / 2 + 2.2 && Math.abs(q[1] - v) < (q[3] + W) / 2 + 2.2)) continue;
    beds.push([u, v, L, W]);
    // a stone kerb wide enough to sit on, soil and grass inside
    k.solid((s) =>
      s
        .at(...f(u, v), b.a, h)
        .ink(0xcfc8ba, k.H.clean)
        .box(0, 0, 0, L, 0.45, W),
    );
    // a clipped hedge along one long side and round shrubs in drifts keep the bed green from far off
    k.solid((s) => s.at(...f(u, v + W / 2 - 0.9), b.a, h + 0.45).ink(r.pick(GREENS), k.H.bed).box(0, 0, 0, L - 1, r.in(0.8, 1.5), 1.1)); // prettier-ignore
    k.flat(f.rect(u - L / 2 + 0.4, v - W / 2 + 0.4, u + L / 2 - 0.4, v + W / 2 - 0.4), h + 0.5, 'si-lawn');
    for (let j = 0; j < (L * W) / 24; j++) k.tree(...f(u + r.in(-0.4, 0.4) * L, v + r.in(-0.3, 0.3) * W), h + 0.4, r.in(4, 8.5));
    for (let j = 0; j < (L * W) / 9; j++)
      k.shrub(...f(u + r.in(-0.45, 0.45) * L, v + r.in(-0.42, 0.42) * W), h + 0.45, r.in(0.7, 1.6), r.pick(GREENS));
    if (r.is(0.6)) sit(...f(u, v - W / 2 - 0.9), h, { a: b.a });
    if (r.is(0.7)) k.glow(...f(u, v - W / 2 - 1), 5, 0xffd2a0, 1, h + 0.06);
  }
  crowd(k, people, h, () => {
    const [x, y] = f(r.in(-0.48, 0.48) * b.L, r.in(-0.48, 0.48) * b.W);
    return free(x, y, 1.4) && !beds.some((q) => { const [u, v] = f.back(x, y); return Math.abs(u - q[0]) < q[2] / 2 + 0.4 && Math.abs(v - q[1]) < q[3] / 2 + 0.4; }) && [x, y]; // prettier-ignore
  }, r); // prettier-ignore
}
export const GREENS = [0x4e7a34, 0x5f8a3c, 0x3f6b2a, 0x6a8f3e, 0x4a6f3a];
