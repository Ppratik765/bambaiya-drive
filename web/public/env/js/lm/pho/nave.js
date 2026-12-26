// Inside the hall of the Reclining Buddha: walls with real openings, painted from floor to ceiling, two rows of patterned columns, and the
// great gilded figure on its long couch. Frame of the hall: x along the ridge, z to the south, where one enters; the head lies to the west.
import { Q } from './mesh.js';
import { head } from './face.js';
const PLASTER = 0xf1ece0,
  PLAIN = { E: false };
// one wall from x = -r to r at distance z (looking out to +z), t thick, y0..y1, with holes [[x, width, sill, head], ...] from left to right
function pierced(g, r, z, t, y0, y1, holes) {
  const face = (a, b, lo, hi) => {
    if (b - a < 0.01 || hi - lo < 0.01) return;
    g.ink(PLASTER, Q.white, 0.62).quad([a, lo, z], [b, lo, z], [b, hi, z], [a, hi, z], PLAIN);
    g.ink(0x5c5a44, Q.mural, 0.5).quad([b, lo, z - t], [a, lo, z - t], [a, hi, z - t], [b, hi, z - t], PLAIN);
  };
  let from = -r;
  for (const [x, w, sill, head] of holes) {
    const a = x - w / 2,
      b = x + w / 2;
    face(from, a, y0, y1);
    face(a, b, y0, sill);
    face(a, b, head, y1);
    // the thickness of the wall, and two red leaves folded back into it
    g.ink(0x9c2b1c, Q.door, 0.5);
    g.quad([a, sill, z], [a, sill, z - t], [a, head, z - t], [a, head, z], { U: [[-t / 2, 0], [t / 2, 0], [t / 2, head - sill], [-t / 2, head - sill]] }); // prettier-ignore
    g.quad([b, sill, z - t], [b, sill, z], [b, head, z], [b, head, z - t], { U: [[-t / 2, 0], [t / 2, 0], [t / 2, head - sill], [-t / 2, head - sill]] }); // prettier-ignore
    g.ink(PLASTER, Q.clean, 0.5).quad([a, sill, z], [b, sill, z], [b, sill, z - t], [a, sill, z - t], PLAIN);
    g.quad([a, head, z - t], [b, head, z - t], [b, head, z], [a, head, z], PLAIN);
    from = b;
  }
  face(from, r, y0, y1);
}
export function nave(g, [rx, rz, top], y0, side, end) {
  const T = 0.9;
  for (const s of [0, 1]) {
    g.push().turn(s * Math.PI);
    pierced(g, rx, rz, T, y0, top, side);
    g.pop()
      .push()
      .turn(s * Math.PI + Math.PI / 2);
    pierced(g, rz, rx, T, y0, top, end);
    g.pop();
  }
  // red ceiling with gilded stars
  g.ink(0x7d1d14, Q.china, 0.5, 0.95, 0.3).quad([-rx, top - 0.6, -rz], [rx, top - 0.6, -rz], [rx, top - 0.6, rz], [-rx, top - 0.6, rz], PLAIN); // prettier-ignore
  g.ink(0x8a8378, Q.paving, 0.35).floor([[-rx + T, rz - T], [rx - T, rz - T], [rx - T, T - rz], [-rx + T, T - rz]], y0 + 0.03); // prettier-ignore
  for (let i = 0; i < 9; i++)
    for (const z of [rz - 2.2, 2.2 - rz]) {
      const x = -rx + 3 + (i * (2 * rx - 6)) / 8;
      g.ink(0x233f74, Q.china, 0.7, 0.3, 0.3).box(x, y0, z, 0.8, top - 0.6 - y0, 0.8, 1, { top: false });
      g.ink(0xffffff, Q.gold, 0.6)
        .box(x, y0, z, 0.95, 0.5, 0.95)
        .box(x, top - 1.7, z, 0.82, 1.1, 0.82, 1.35, { top: false });
    }
  golden(g.push().move(0, y0, -0.4));
  g.pop();
}
// forty metres from the soles to the flame on the head
function golden(g) {
  const B = 1.25; // top of the couch
  g.ink(0x26452f, Q.china, 0.6, 0.42, 0.3).box(1.2, 0, 0, 40.5, B - 0.25, 6.2, 0.99);
  g.ink(0xffffff, Q.buddha, 0.5, 0, 0.42).box(1.2, B - 0.25, 0, 40.7, 0.25, 6.4);
  g.ink(0xffffff, Q.buddha, 0.62, 0, 0.42);
  // legs, hips, waist, chest, neck. Deeper than high, so it is drawn round and pressed flat
  g.push().move(0, B, 0).size(1, 1, 0.82);
  g.tube([[18.9, 1.55, 0, 1.25], [16.5, 1.45, 0, 1.3], [12, 1.85, 0, 1.8], [8.5, 2.1, 0, 2.05], [4, 2.45, 0, 2.4], [0.5, 2.75, 0, 2.72], [-2.8, 2.45, 0, 2.35], [-5.8, 2.5, 0, 2.2], [-9, 3.1, 0, 2.55], [-11.4, 3.75, 0, 2.6], [-12.9, 4.5, 0, 1.9], [-13.9, 5.35, 0, 1.12], [-14.6, 6.0, 0, 1.02]], 14); // prettier-ignore
  g.pop();
  // folds of the robe along the legs and over the shoulder
  for (const [a, b] of [[0.35, 0.62], [0.9, 0.3], [1.35, -0.15]]) // prettier-ignore
    g.tube([[17.5, B + 1.4 + a * 0.9, 1.1 - a * 0.35, 0.09], [9, B + 2.0 + a * 1.2, 1.62 - a * 0.25, 0.11], [1, B + 2.6 + a * 1.5, 2.15 - a * 0.4, 0.11], [-6, B + 2.4 + b, 1.85, 0.1]], 4); // prettier-ignore
  g.tube(
    [
      [-5, B + 1.2, 1.42, 0.12],
      [-7.6, B + 2.8, 1.95, 0.14],
      [-10.4, B + 5.0, 1.68, 0.14],
      [-11.6, B + 6.2, 0.5, 0.12],
    ],
    4,
  );
  // the arm that lies along the body, and the one that props the head
  g.tube([[-12.5, B + 5.1, 0.3, 0.1], [-12.2, B + 5.3, 0.45, 0.75], [-11.4, B + 5.4, 0.7, 1.05], [-9, B + 5.35, 1.2, 1.0], [-5, B + 4.75, 1.45, 0.82], [-1.5, B + 5.1, 1.3, 0.68], [2.6, B + 5.25, 1.0, 0.5], [4.2, B + 5.05, 1.0, 0.42], [6.6, B + 4.6, 1.0, 0.12]], 9); // prettier-ignore
  g.tube([[-9.6, B + 3.0, 0.6, 0.1], [-10.0, B + 2.8, 0.8, 0.9], [-11.6, B + 2.0, 1.2, 1.1], [-14.6, B + 0.95, 1.4, 0.95], [-17.0, B + 0.8, 1.1, 0.85], [-17.4, B + 2.6, 0.8, 0.72], [-17.3, B + 5.0, 0.4, 0.55], [-16.9, B + 6.6, 0.25, 0.4], [-16.4, B + 7.8, 0.2, 0.14]], 9); // prettier-ignore
  // the head leans back on the hand
  const m = g.push().move(-14.1, B + 5.35, 0.1).m,
    [c, s] = [0.785, 0.62];
  g.m = [...m];
  for (let i = 0; i < 3; i++) {
    g.m[i] = m[i] * c + m[3 + i] * s;
    g.m[3 + i] = m[3 + i] * c - m[i] * s;
  }
  head(g, [Q.buddha, 0.62, 0, 0.42]).pop();
  // pillows of glass mosaic under the arm
  g.ink(0x1d3f86, Q.china, 0.8, 0.3, 0.3).box(-14.9, B, -0.6, 4.2, 1.5, 3.4).box(-15.2, B + 1.5, -0.6, 3.2, 1.3, 3.0).box(-15.6, B + 2.8, -0.6, 2.3, 1.2, 2.6); // prettier-ignore
  // the soles, inlaid with mother of pearl, and ten toes of one length
  for (const h of [0.12, 1.72]) {
    g.ink(0xffffff, Q.buddha, 0.62, 0, 0.42).box(19.3, B + h, 0.35, 1.7, 1.5, 4.5);
    g.ink(0x1b1a26, Q.china, 0.9, 0.36, 0.1).quad([20.17, B + h + 0.08, 2.5], [20.17, B + h + 0.08, -1.8], [20.17, B + h + 1.42, -1.8], [20.17, B + h + 1.42, 2.5]); // prettier-ignore
    g.ink(0xffffff, Q.buddha, 0.62, 0, 0.42);
    for (let i = 0; i < 5; i++) g.tube([[19.6, B + h + 0.16 + i * 0.295, 2.4, 0.17], [19.6, B + h + 0.16 + i * 0.295, 3.3, 0.16], [19.6, B + h + 0.16 + i * 0.295, 3.45, 0.02]], 8); // prettier-ignore
  }
}
