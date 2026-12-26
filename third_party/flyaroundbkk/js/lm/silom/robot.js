// The Robot Building, 1986: receding boxes in pale blue-grey, two round eyes with lids under the brow, antennas on the head, and rows of
// big concrete nuts on its sides. It looks north over Sathorn Road.
import { plan, frame } from './both.js';
import { box } from '../../hero/util.js';
const SKIN = 0xbccad2,
  EDGE = 0xd2dce0;
export default function robot(t) {
  const p = plan('robot'),
    B = box(p.P(43)),
    // u east along the road, v towards it
    F = frame(B.x, B.y, Math.cos(B.a) < 0 ? B.a + Math.PI : B.a),
    size = (id) => {
      const q = p.P(id).map(([x, y]) => F.back(x, y)),
        U = q.map((o) => o[0]),
        V = q.map((o) => o[1]);
      return { u0: Math.min(...U), u1: Math.max(...U), v0: Math.min(...V), v1: Math.max(...V) };
    },
    tiers = [[43, 0, 17], [110, 17, 33], [129, 33, 49], [175, 51, 72], [261, 72, 73.2]]; // prettier-ignore
  const plain = { program: 'none', parapet: 0.5, beacons: false };
  // the neck
  const n = size(204);
  t.mass(F.rect(n.u0, n.v0, n.u1, n.v1), 49, 51, 'rb-body', { roof: false });
  for (const [id, y0, y1] of tiers) {
    const s = size(id),
      head = y0 === 51;
    t.mass(F.rect(s.u0, s.v0, s.u1, s.v1), y0, y1, 'rb-side', {
      styles: head || y1 - y0 < 2 ? { 0: 'rb-body', 1: 'rb-body', 2: 'rb-body', 3: 'rb-body' } : {},
      roof: { ...plain, surface: 'roof-white' },
    });
    if (y1 - y0 < 2) continue;
    // the glass chest between heavy pale frames, front and back
    const w = (s.u1 - s.u0) * 0.29,
      c = (s.u0 + s.u1) / 2;
    if (!head) {
      t.mass(F.rect(c - w, s.v0 - 0.9, c + w, s.v0 + 1), y0 + 1.4, y1 - 1.4, 'rb-glass', {
        roof: { ...plain, parapet: 0.1 },
        up: true,
      });
      t.mass(F.rect(c - w, s.v1 - 1, c + w, s.v1 + 0.9), y0 + 1.4, y1 - 1.4, 'rb-glass', {
        roof: { ...plain, parapet: 0.1 },
        up: true,
      });
    }
    t.solid((b) => {
      b.at(F.x, F.y, F.a, 0).ink(EDGE, 33);
      const V = [[s.v0, -1], [s.v1, 1]]; // prettier-ignore
      if (!head)
        for (const [v, d] of V) {
          // Build's z runs the other way
          b.box(c, y1 - 1.5, -(v + d * 0.65), 2 * w + 2.4, 1.5, 1.3).box(c, y0, -(v + d * 0.65), 2 * w + 2.4, 1.5, 1.3);
          for (const q of [-1, 1]) b.box(c + q * (w + 0.6), y0 + 1.5, -(v + d * 0.65), 1.2, y1 - y0 - 3, 1.3);
        }
      if (t.near) nuts(b, s, y0, y1);
    });
  }
  const h = size(175),
    top = size(261);
  t.solid((b) => face(b, F, h, top, t.near));
  t.fine((k) => {
    k.glow(...F(0, size(43).v1 + 8), 14, 0xbfe0ff, 1.2);
    for (const q of [-1, 1]) {
      const [x, y] = F((h.u0 + h.u1) / 2 + q * eyeAt(h), h.v1 + 2.2);
      k.lamp(x, y, 63.2, { size: 1.6, color: 0x9fd4ff, power: 0.9 });
    }
    k.beacon(...F(top.u0 + 3, 0), 83.2, { size: 0.6 });
    k.beacon(...F(top.u1 - 3, 0), 83.2, { size: 0.6, phase: 0.5 });
    k.tower(k.U.rect(...F((h.u0 + h.u1) / 2, (h.v0 + h.v1) / 2 - 2), 7, 5, F.a), 72.8, 75.4, 'plant-louvre', {
      roof: { program: 'none', parapet: 0.3, beacons: false },
    });
  });
}
const eyeAt = (h) => (h.u1 - h.u0) * 0.235;
// hexagonal nuts, 3.8 m across, on the two flanks
function nuts(b, s, y0, y1) {
  if (y1 - y0 < 15 || y1 - y0 > 20) return;
  for (const [u, d] of [
    [s.u0, -1],
    [s.u1, 1],
  ])
    // prettier-ignore
    for (const f of [0.28, 0.72]) {
      const v = s.v0 + (s.v1 - s.v0) * f;
      b.push()
        .move(u, (y0 + y1) / 2, -v)
        .tilt(0, (-d * Math.PI) / 2);
      b.ink(0xc4cdd0, 33).loft([[1.95, 0], [1.95, 0.9], [1.7, 1.15], [1.15, 1.15]], 6); // prettier-ignore
      b.ink(0x8f9ca2, 33).loft([[1.1, 0], [1.1, 1.7], [0.9, 1.85], [0.05, 1.85]], 16); // prettier-ignore
      b.pop();
    }
}
function face(b, F, h, top, near) {
  const c = (h.u0 + h.u1) / 2,
    seg = near ? 40 : 14,
    y = 63.2,
    R = 3.2;
  for (const q of [-1, 1]) {
    b.at(F.x, F.y, F.a, 0)
      .push()
      .move(c + q * eyeAt(h), y, -h.v1)
      .tilt(-Math.PI / 2);
    // socket, glass ball, ring
    b.ink(EDGE, 33).loft([[R + 0.75, 0], [R + 0.75, 0.9], [R + 0.15, 1.15], [R, 0.7]], seg); // prettier-ignore
    b.ink(0x2f5d7d, near ? 20 : 2).loft([[R, 0.5], [R * 0.94, 1], [R * 0.7, 1.5], [R * 0.36, 1.78], [0.02, 1.86]], seg); // prettier-ignore
    b.ink(0xcfe8ff, near ? 28 : 0).loft([[R + 0.16, 1.16], [R + 0.05, 1.18]], seg); // prettier-ignore
    b.pop();
    if (near) {
      // the lid: curved metal blades over the upper half
      b.at(F.x, F.y, F.a, 0).ink(0xaebcc4, 33);
      for (let i = 0; i < 7; i++) {
        const z = i * 0.46 + 0.1,
          w = Math.sqrt(Math.max(0.2, (R + 0.2) ** 2 - z * z));
        b.box(c + q * eyeAt(h), y + z, -(h.v1 + 1.45), w * 2, 0.16, 1.1 + 0.5 * (w / R));
      }
    }
  }
  b.at(F.x, F.y, F.a, 0).ink(EDGE, 33);
  // brow, a narrow band of windows for a mouth, ears
  b.box(c, 68.4, -(h.v1 + 0.6), (h.u1 - h.u0) * 0.94, 1.3, 1.5);
  b.ink(0x33505f, near ? 20 : 0).box(c, 54, -(h.v1 + 0.05), (h.u1 - h.u0) * 0.56, 1.5, 0.3);
  b.ink(EDGE, 33);
  for (const [u, d] of [
    [h.u0, -1],
    [h.u1, 1],
  ])
    // prettier-ignore
    b.box(u + d * 0.8, 58, -(h.v0 + h.v1) / 2, 1.7, 7, 7)
      .ink(SKIN, 33)
      .box(u + d * 1.9, 60, -(h.v0 + h.v1) / 2, 0.8, 3, 3)
      .ink(EDGE, 33);
  // two antennas on conical feet
  for (const u of [top.u0 + 3, top.u1 - 3]) {
    b.ink(0xc8d2d6, near ? 11 : 7);
    b.loft([[1.5, 73], [1.2, 74.2], [0.5, 75], [0.3, 78.4]], near ? 16 : 6, u, 0, 0); // prettier-ignore
    b.loft([[0.7, 78.4], [0.75, 78.9], [0.3, 79.2], [0.13, 79.4], [0.08, 83.2]], near ? 12 : 5, u, 0, 0); // prettier-ignore
    if (near) for (const z of [76, 77, 78]) b.loft([[0.38, z], [0.62, z + 0.08], [0.38, z + 0.16]], 12, u, 0, 0); // prettier-ignore
  }
}
