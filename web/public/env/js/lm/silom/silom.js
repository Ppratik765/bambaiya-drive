// Silom and Surawong Roads.
import { plan, grow, frame, dec } from './both.js';
import { band, len, plate, along } from './masonry.js';
import { crown, front, parts, quiet, title } from './towers.js';
import { ids } from './sathorn.js';
import { model } from '../../props.js';
import { cornerDir, order, ring, ringFar } from './classic.js';
import { box, ccw, circle } from '../../hero/util.js';
import { TALL } from './plan.js';

// ---- the bank's headquarters: close-set white piers from the ground to a deep plain crown ----
export function bangkokBank(t) {
  const p = plan('bangkokBank'),
    P = ccw(p.P(17)),
    y = 134;
  t.mass(p.P(0), 0, 25, 'bb-base', { roof: { program: 'garden', parapet: 1.2, surface: 'si-stone' } });
  t.mass(P, 25, 33, 'bb-crown', { roof: false });
  t.mass(P, 33, 123, 'bb-piers', { roof: false });
  t.mass(P, 123, y, 'bb-crown', { roof: { program: 'office', parapet: 3, beacons: true } });
  t.solid((b) => {
    b.ink(0xf0ece2, 33);
    band(b, P, [[0, 122.4], [0.9, 122.8], [0.9, 124], [0.35, 124.2], [0.35, y], [-0.6, y + 0.02]]); // prettier-ignore
    band(b, P, [[0, 32], [0.8, 32.3], [0.8, 33.3], [0, 33.6]]); // prettier-ignore
  });
  crown(t, P, y, { high: 11, color: 0xf4f2ff, power: 2.2, step: 4.2 });
  title(t, P, 160, 'BANGKOK BANK', 126, 4.6, { color: 0x2a4fae });
  title(t, P, 340, 'BANGKOK BANK', 126, 4.6, { color: 0x2a4fae });
}
export function cpTower(t) {
  const p = plan('cpTower');
  t.mass(p.foot, 0, 17, 'sc-mall', { roof: { program: 'mall', parapet: 1.2 } });
  t.mass(p.P(18), 17, 106, 'cp-bands', { roof: { program: 'office', parapet: 2.4 } });
  title(t, p.P(18), 160, 'C.P. TOWER', 101.6, 2.4);
}
// ---- United Center: rose granite with a quarter-round front of blue glass; steps lead down to Silom ----
export function unitedCenter(t) {
  const p = plan('united');
  for (const id of [393, 388, 362, 352, 342, 113, 81]) {
    const q = p.part(id);
    q && t.mass(q.P, 0, q.y1, 'un-rose', { seed: 0.4, roof: { ...quiet, program: q.y1 === 32 ? 'garden' : 'none', parapet: 1 } });
  }
  const P = ccw(p.P(147)),
    styles = {};
  // short edges belong to the curve
  P.forEach((q, i) => (styles[i] = len(q, P[(i + 1) % P.length]) < 7.5 ? 'un-glass' : 'un-rose'));
  t.mass(P, 28, 177, 'un-rose', { styles, smooth: 30, roof: { ...quiet, parapet: 1.4 } });
  t.mass(p.P(206), 177, 183, 'un-glass', { smooth: 30, roof: { ...quiet, program: 'office' } });
  t.mass(p.P(242), 177, 187, 'un-rose', { roof: { ...quiet, program: 'office', beacons: true } });
  crown(t, P, 177, { high: 14, color: 0xffd9b0 });
  title(t, P, 60, 'UNITED CENTER', 169, 3);
}
// ---- Jewelry Trade Center: pale stone corners round blue glass, a stepped head with a steep glass roof ----
export function jewelry(t) {
  const p = plan('jewelry');
  for (const id of p.ids) {
    const q = p.part(id),
      a = box(q.P);
    if (q.y1 < 15) t.mass(q.P, 0, 12, 'sc-mall', { roof: { program: 'mall' } });
    else if (a.L * a.W < 260 && q.y0 < 1) t.mass(q.P, 12, Math.min(q.y1, 200), 'jt-stone', { seed: 0.2, roof: { ...quiet, parapet: 1.2, beacons: true } }); // prettier-ignore
  }
  const P = p.P(101),
    b = box(P),
    f = frame(b.x, b.y, b.a),
    R = (k, l) => f.rect((-b.L / 2) * k, (-b.W / 2) * l, (b.L / 2) * k, (b.W / 2) * l);
  t.mass(P, 12, 200, 'jt-glass', { roof: { ...quiet, parapet: 1.2 } });
  t.mass(R(0.8, 0.8), 199, 208, 'jt-stone', { roof: { ...quiet, parapet: 1 } });
  t.mass(R(0.62, 0.62), 207, 213, 'jt-glass', { roof: false });
  t.shell([{ y: 213, pts: R(0.62, 0.62) }, { y: 221, pts: R(0.34, 0.08) }], 'jt-glass', { up: true, tint: [0.7, 0.66, 0.68], roof: { ...quiet, parapet: 0 } }); // prettier-ignore
  t.fine((k) => k.beacon(b.x, b.y, 221.4, { size: 0.9, period: 1.9 }));
  crown(t, P, 200, { high: 12, color: 0xffe2bc });
  crown(t, R(0.62, 0.62), 213, { high: 5, color: 0x9fd8e6, power: 3 });
  title(t, R(0.8, 0.8), 100, 'JEWELRY TRADE CENTER', 201.4, 3.4);
  // hotel and flats on the same block
  const h = plan('holidayInn');
  t.mass(h.foot, 0, 16, 'sc-mall', { roof: { program: 'mall' } });
  t.mass(h.P(135), 16, 102, 'ho-cream', { roof: { program: 'hotel' } });
  t.mass(h.P(153), 16, 88, 'ho-cream', { roof: { program: 'hotel' } });
  t.mass(h.P(205), 16, 30, 'sc-mall', { smooth: 30, roof: { ...quiet } });
}
// ---- stepped stone and glass towers of the nineties ----
export function abdulrahim(t) {
  const p = plan('abdulrahim');
  for (const id of p.ids) {
    const q = p.part(id),
      a = box(q.P),
      thin = Math.min(a.L, a.W) < 2.2;
    if (id === 245 || q.y1 > 151) continue;
    t.mass(q.P, q.y0 < 28 && q.y1 > 40 ? 0 : q.y0, q.y1, q.y1 < 36 ? 'em-podium' : thin || q.y1 < 100 ? 'ab-stone' : q.y1 > 145 ? 'ab-glass' : id % 2 ? 'ab-stone' : 'ab-glass', { seed: 0.2, roof: { ...quiet, program: q.y1 < 36 && a.L > 40 ? 'garden' : 'none', parapet: thin ? 0.2 : 1 } }); // prettier-ignore
  }
  // the steep glass head over the last floors
  const top = p.P(145),
    b = box(top),
    f = frame(b.x, b.y, b.a),
    R = (k) => f.rect((-b.L / 2) * k, (-b.W / 2) * k, (b.L / 2) * k, (b.W / 2) * k);
  t.shell([{ y: 150, pts: R(0.86) }, { y: 165, pts: R(0.1) }], 'ab-glass', { up: true, tint: [0.62, 0.6, 0.62], roof: { ...quiet, parapet: 0 } }); // prettier-ignore
  t.fine((k) => (k.mast(b.x, b.y, 165, 15), k.beacon(b.x, b.y, 180.4, { size: 0.7 })));
  crown(t, R(0.86), 150, { high: 14, color: 0xd8f0e2 });
  title(t, p.foot, 340, 'ABDULRAHIM PLACE', 29, 2);
}
export function uChuLiang(t) {
  parts(t, 'uChuLiang', ids('uChuLiang').map(([id, y1]) => [id, null, null, y1 < 60 ? 'em-podium' : 'uc-grid', { program: y1 > 158 ? 'office' : y1 < 60 ? 'garden' : 'none', parapet: 1.2, beacons: y1 > 150 }])); // prettier-ignore
}
export function silomComplex(t) {
  parts(t, 'silomComplex', ids('silomComplex').map(([id, y1]) => [id, null, null, y1 < 50 ? 'sc-mall' : y1 > 115 ? 'un-glass' : 'sc-stone', { program: y1 > 117 ? 'office' : id === 6 ? 'mall' : 'none', parapet: 1 }])); // prettier-ignore
}
// a big screen on the corner of the mall over the Sala Daeng crossing
export function screens(t) {
  t.fine((k) => {
    for (const [name, deg, y, w, high] of [
      ['silomComplex', 340, 14, 17, 10],
      ['crowne', 160, 12, 14, 8],
    ]) {
      // prettier-ignore
      const [p, q] = front(ccw(plan(name).foot), deg);
      k.screen({ wall: [p, q], t: 0.5, h: y, w, high, power: 0.9 });
    }
  });
}
export function neighbours(t) {
  parts(t, 'crowne', [[202, 0, 26, 'sc-mall', { program: 'garden' }], [182, 0, 26, 'sc-mall', { program: 'mall' }], [127, 0, 86, 'ho-cream', { program: 'hotel', parapet: 1.4 }]]); // prettier-ignore
  parts(t, 'silomOctagon', ids('silomOctagon').map(([id, y1]) => [id, null, null, y1 < 30 ? 'p-shop' : 'cy-white', { program: y1 > 95 ? 'office' : y1 < 30 ? 'mall' : 'none', parapet: 1 }])); // prettier-ignore
  parts(t, 'liberty', ids('liberty').map(([id, y1]) => [id, null, null, y1 > 86 ? 'lb-screen' : 'un-glass', { program: y1 > 86 ? 'office' : 'none', parapet: 0.4 }])); // prettier-ignore
  parts(t, 'chamchuri', ids('chamchuri').map(([id, y1]) => [id, null, null, y1 < 35 ? 'sc-mall' : y1 > 137 && y1 !== 150 ? 'un-glass' : 'ct-stone', { program: y1 > 154 ? 'office' : y1 < 35 ? 'garden' : 'none', parapet: 1 }])); // prettier-ignore
  title(t, plan('chamchuri').foot, 190, 'CHAMCHURI SQUARE', 22, 2.4);
  // the glass office over the round corner of the Samyan crossing, a mall below
  const s = plan('samyan');
  t.mass(s.foot, 0, 34, 'dc-mall', { smooth: 34, roof: { program: 'garden', parapet: 1.2 } });
  t.mass(s.P(25), 34, 128, 'pk-glass', { roof: { program: 'office', parapet: 3 } });
  // Park Silom: a glass block floating over a garden
  const P = dec(TALL[19]),
    b = box(P),
    f = frame(b.x, b.y, b.a),
    Q = f.rect(-b.L * 0.42, -b.W * 0.3, b.L * 0.3, b.W * 0.34);
  t.mass(P, 0, 22, 'dc-mall', { roof: { program: 'garden', parapet: 1.1, surface: 'si-deck' } });
  t.mass(grow(Q, 0.9), 22, 40, 'in-core', { roof: false });
  t.mass(Q, 40, 172, 'pk-glass', { roof: { program: 'office', parapet: 4, beacons: true } });
  t.solid((s) => (s.ink(0xe3ded2, 34), plate(s, ccw(Q), 39.98, true)));
  crown(t, Q, 172, { high: 8, color: 0xffe6c4, line: true });
  title(t, Q, 340, 'PARK SILOM', 165, 3);
}
// ---- the unfinished tower: columns and balconies of a classical block of flats, bare concrete since 1997 ----
export function ghost(t) {
  const P = ccw(dec(TALL[167])),
    b = box(P),
    f = frame(b.x, b.y, b.a),
    R = (k, l = k) => f.rect((-b.L / 2) * k, (-b.W / 2) * l, (b.L / 2) * k, (b.W / 2) * l);
  t.mass(P, 0, 28, 'gh-frame', { roof: { ...quiet, parapet: 1 } });
  t.mass(R(0.9), 28, 162, 'gh-frame', { roof: { ...quiet, parapet: 0.8, beacons: true } });
  t.mass(R(0.7), 162, 176, 'gh-frame', { roof: { ...quiet, parapet: 0.6 } });
  // the same hand drew State Tower: round bays on the corners, ring balconies, a colossal order at the foot. Here all of it is raw concrete
  const body = ccw(R(0.9)),
    foot = ccw(P),
    RAW = [0xa79f8e, t.near ? 19 : 0];
  for (const c of body) t.mass(circle(...c, 3.3, t.near ? 18 : 8), 28, 166, 'gh-frame', { smooth: 60, roof: { ...quiet, parapet: 0.4 } }); // prettier-ignore
  t.solid((s) => {
    foot.forEach((p, i) => {
      const q = foot[(i + 1) % foot.length];
      if (len(p, q) > 16) order(s, p, q, 6, 23, Math.round(len(p, q) / 6.5), { r: 0.8, out: 1.1, fine: t.near, mats: { stone: RAW, shaft: RAW, plain: true } }); // prettier-ignore
    });
  });
  t.solid((s) => {
    // the empty rotunda on top
    s.at(b.x, b.y, 0, 176).ink(0x9d9686, 19).loft([[8.4, 0], [8.4, 1], [0.1, 1]], 24).loft([[0.1, 8.6], [8, 8.6], [8.3, 9.2], [8.3, 10], [6.8, 10.1], [6.2, 12.6], [4.4, 14.6], [0.1, 15.6]], 24); // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI;
      s.at(b.x + Math.cos(a) * 7.2, b.y + Math.sin(a) * 7.2, 0, 177).loft([[0.55, 0], [0.5, 7.8]], t.near ? 8 : 4); // prettier-ignore
    }
    band(s, ccw(R(0.9)), [[0, 160.6], [0.8, 161], [0.8, 162.1], [-0.4, 162.12]]); // prettier-ignore
  });
  t.fine((k) => {
    const INK = [0xffffff, k.H.concrete],
      col = 0xa89f8d,
      turn = k.prop('gh-ring', (b) => ring(b, 3.3, INK, { posts: 12, seg: 10 }), { range: 520, max: 300, near: 45, shade: null, far: model((b) => ringFar(b, 3.3, INK, [0xb8b0a0, k.H.bars])) }), // prettier-ignore
      half = (b, n, parts = 6) => {
        const S = Array.from({ length: n }, (_, i) => [Math.cos(Math.PI * (1 + i / (n - 1))), -Math.sin(Math.PI * (1 + i / (n - 1))) * 0.8]); // prettier-ignore
        b.ink(...INK).loft([[1.3, -0.5], [1.8, -0.05], [1.8, 0.95], [1.62, 0.95], [1.62, 0.05], [0.05, 0.05]].slice(0, parts), S); // prettier-ignore
      },
      bow = k.prop('gh-bow', (b) => half(b, 9), {
        range: 520,
        max: 900,
        near: 60,
        shade: null,
        far: model((b) => half(b, 4, 3)),
      });
    const n = 40,
      f = 134 / n;
    body.forEach((c, i) => {
      const q = body[(i + 1) % 4],
        l = len(c, q),
        a = Math.atan2(q[1] - c[1], q[0] - c[0]),
        m = Math.max(1, Math.round((l - 10) / 8));
      for (let j = 1; j < n; j++) {
        turn(...c, 28 + j * f + 0.1, { a: cornerDir(body, i), color: col });
        for (let e = 0; e < m; e++) {
          const s = (5 + ((e + 0.5) / m) * (l - 10)) / l;
          // some were never cast
          if ((j * 7 + e * 5 + i * 3) % 23 > 1) bow(c[0] + (q[0] - c[0]) * s, c[1] + (q[1] - c[1]) * s, 28 + j * f + 0.1, { a, color: col }); // prettier-ignore
        }
      }
    });
    // stripped crown and creepers
    along(R(0.9), 9, (x, y, a, i) => i % 3 === 0 && k.shrub(x, y, 162, 1.6, 0x5a7a34), true);
  });
}
