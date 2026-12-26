// Soi Chidlom itself: the condominiums and offices along its upper and middle part.
import * as U from '../util.js';
import { H } from '../solid.js';
import { frame, plain, onWall, len, band, bar, pitched, pergola, hedge, glowLine } from './tools.js'; // prettier-ignore
const { cos, sin, PI } = Math;
const none = (o) => ({ program: 'none', beacons: false, ...o });

// x, y: corner of the picture on the canvas; a, b: its size
function mural(c, x, y, a, b) {
  c.fillStyle = '#c9d3c4';
  c.fillRect(x, y, a, b);
  const disc = (u, v, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x + u * a, y + v * b, r * a, 0, 7);
    c.fill();
  };
  disc(0.62, 0.27, 0.42, '#e8873a');
  disc(0.62, 0.27, 0.31, '#f2ad4e');
  const leaf = (u, v, l, t, col, rib) => {
    c.save();
    c.translate(x + u * a, y + v * b);
    c.rotate(t);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(l * a * 0.5, -l * a * 0.36, l * a, 0);
    c.quadraticCurveTo(l * a * 0.5, l * a * 0.36, 0, 0);
    c.fill();
    c.strokeStyle = rib;
    c.lineWidth = a * 0.008;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(l * a, 0);
    for (let i = 1; i < 8; i++)
      for (const s of [-1, 1])
        (c.moveTo((i / 9) * l * a, 0), c.lineTo((i / 9 + 0.09) * l * a, s * l * a * 0.16 * sin((i / 9) * PI)));
    c.stroke();
    c.restore();
  };
  const G = ['#1f5a4c', '#2f7a55', '#17443f', '#4d9160', '#0f3536', '#7fae62'];
  for (let i = 0; i < 26; i++) {
    const r = (i * 0.618) % 1;
    leaf(
      i % 2 ? -0.05 : 1.05,
      0.2 + (i / 26) * 0.82,
      0.62 + 0.3 * r,
      (i % 2 ? 0 : PI) + (r - 0.5) * 1.5,
      G[i % 6],
      i % 3 ? '#a9c98a' : '#0c2a2b',
    );
  }
  // the bird: body, breast, tail, then the great bill and its casque
  c.save();
  c.translate(x + 0.5 * a, y + 0.47 * b);
  const path = (col, ...P) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(P[0] * a, P[1] * a);
    for (let i = 2; i < P.length; i += 4) c.quadraticCurveTo(P[i] * a, P[i + 1] * a, P[i + 2] * a, P[i + 3] * a);
    c.fill();
  };
  path('#f4efe2', 0.1, 0.3, 0.22, 0.75, 0.12, 1.02, 0.05, 1.05, 0.0, 1.0, -0.02, 0.6, 0.1, 0.3);
  path('#14181c', -0.12, -0.18, 0.28, -0.12, 0.24, 0.3, 0.2, 0.62, 0.04, 0.72, -0.16, 0.4, -0.12, -0.18);
  path('#f4efe2', -0.12, -0.06, 0.02, 0.0, 0.0, 0.26, -0.18, 0.18, -0.12, -0.06);
  path('#14181c', -0.16, -0.3, 0.06, -0.42, 0.1, -0.16, 0.0, 0.0, -0.14, -0.04, -0.24, -0.16, -0.16, -0.3);
  path('#f0b51f', -0.14, -0.22, -0.4, -0.3, -0.52, -0.02, -0.34, -0.12, -0.14, -0.08);
  path('#d9512c', -0.12, -0.28, -0.24, -0.46, -0.42, -0.34, -0.28, -0.32, -0.14, -0.2);
  c.restore();
  disc(0.47, 0.455 - 0.0, 0.026, '#f4efe2');
  disc(0.47, 0.455, 0.013, '#14181c');
}

export default function* (k) {
  upper(k);
  yield;
  lower(k);
}

// ---- upper Soi Chidlom ----
function upper(k) {
  // tall cream condominium: a lower front block, bay windows, a white cornice on brackets under a set-back penthouse
  {
    const b = k.take(132),
      f = frame(1521, 338.4, -0.143);
    k.style({ name: 'ch-corn', from: 'condo-balcony', bay: 3.1, floor: 2.95, corner: 0.5, crown: 1.2, side: 0.55, sill: 0.25, head: 0.35, wall: 0xd9d2c2, trim: 0x5d5a52, glass: 0x141a1c, shine: 0.12, slab: [0.2, 0.75], balcony: 0.75, rail: 'glass', street: 'none', lit: 0.9, dirt: 0.45, fins: [2, 0.7, 0.8], relief: { ac: 0.35 } }); // prettier-ignore
    k.style({
      name: 'ch-corn-side',
      from: 'ch-corn',
      wall: 0xe0dccf,
      balcony: 0,
      rail: 'none',
      slab: [0.16, 0.1],
      fins: [0, 0, 0],
      side: 0.9,
      sill: 0.9,
    });
    k.tower(b.foot, 0, 10, 'ch-park', {
      styles: { 0: 'ch-lobby' },
      seed: 0.33,
      roof: none({ surface: 'roof-green', parapet: 1 }),
    });
    k.tower(f.box(1, 1.5, 13, 29), 9, 75, 'ch-corn', {
      styles: { 0: 'ch-corn-side', 2: 'ch-corn-side' },
      seed: 0.6,
      roof: none({ surface: 'ch-planks', parapet: 1.1 }),
    });
    k.tower(f.box(12, 1.5, 45.6, 29), 9, 86, 'ch-corn', {
      styles: { 0: 'ch-corn-side', 2: 'ch-corn-side' },
      seed: 0.6,
      roof: none({ surface: 'ch-roof-grey', parapet: 1 }),
    });
    const C = f.box(11, 0.5, 46.6, 30),
      D = f.box(15.5, 5, 42, 25.5);
    k.style({ name: 'ch-corn-top', from: 'ch-corn-side', crown: 5.2, glow: [0xffc88a, 1.1] });
    k.tower(C, 86, 96.5, 'ch-corn-top', {
      tint: [1.12, 1.13, 1.15],
      seed: 0.6,
      roof: { program: 'none', surface: 'ch-roof-grey', parapet: 1.4, edgeTint: [1.6, 1.6, 1.6], beacons: true },
    });
    k.solid((q) => {
      plain(q, 0xf0eee6, H.white);
      band(q, C, 85.6, 1.1, 0.9, 0.3);
      band(q, C, 95.7, 1.2, 1.3, 0.4);
      for (let i = 0; i < 4; i++) {
        const p = C[i],
          r = C[(i + 1) % 4],
          L = len(p, r),
          n = Math.round(L / 2.1);
        onWall(q, p, r);
        for (let j = 0; j <= n; j++) bar(q, (j / n) * (L - 0.5), 93.9, 0.5, 1.8, 0, 1);
      }
    });
    glowLine(k, C, 93.5, 0xffc27a, { out: 0.25 });
    k.tower(D, 95, 97.4, 'ch-lit', {
      roof: { program: 'condo', surface: 'roof-dark', parapet: 0.8, seed: 0.35, beacons: false },
    });
    k.tower(f.box(27, 9.5, 38, 20.5), 96.6, 103, 'ch-lit', {
      roof: none({ surface: 'roof-white', parapet: 0.6, beacons: true }),
    });
    // terrace on the front block: pool, arches of a garden room
    k.tower(f.box(4, 4, 11, 13), 73.9, 77, 'ch-grille', { roof: none({ surface: 'roof-dark', parapet: 0.5 }) });
    hedge(k, f(2, 3), f(2, 28), 74, { step: 1.5, s: 1.3 });
    k.solid((q) => {
      q.ink(0xeeeae0, H.white);
      for (let i = 0; i < 3; i++) {
        const [x, y] = f(6.5, 21.4 + i * 2.6);
        q.at(x, y, f.a, 73.9);
        for (let j = 0; j < 8; j++) {
          const p = (j / 8) * PI,
            t = ((j + 1) / 8) * PI;
          q.rod([cos(p) * 4, sin(p) * 4.6, 0], [cos(t) * 4, sin(t) * 4.6, 0], 0.2, 0.2, 5);
        }
      }
    });
  }
  // office with a light-well roof
  {
    const b = k.take(143),
      f = frame(1511.2, 399.4, -0.17);
    k.style({
      name: 'ch-well',
      from: 'block-sun',
      wall: 0xb8b1a2,
      floor: 3.5,
      bay: 3,
      night: 'office',
      room: 'office',
      lit: 0.8,
    });
    k.tower(b.foot, 0, 24, 'ch-well', {
      seed: 0.21,
      roof: {
        program: 'condo',
        surface: 'ch-roof-grey',
        keep: [
          [...f(15, 14), 11],
          [...f(15, 30), 11],
        ],
        seed: 0.9,
      },
    });
    for (const u of [6, 16.4]) {
      k.flat(f.box(u, 7, u + 7, 38), 22.95, 'roof-dark');
      k.solid((q) => band(plain(q, 0xc9c5ba, H.white), f.box(u, 7, u + 7, 38), 22.9, 1.1, 0.35, 0.05));
      k.skylight(f.box(u + 0.8, 9, u + 6.2, 24), 22.95);
    }
  }
  // plain tower on parking floors
  {
    const b = k.take(214),
      f = frame(1454, 401.9, -0.135);
    k.style({
      name: 'ch-plain',
      from: 'condo-white',
      bay: 3.4,
      floor: 3.1,
      wall: 0xc8c6be,
      trim: 0x565c60,
      street: 'none',
      pattern: 'grid',
      lit: 0.85,
    });
    k.tower(b.foot, 0, 11, 'ch-park', {
      seed: 0.9,
      roof: { program: 'garden', surface: 'roof-green', beacons: false, keep: [[...f(14, 21), 16]] },
    });
    const R = f.box(3.5, 10, 24, 32);
    k.tower(R, 10, 76, 'ch-plain', {
      styles: { 1: 'ch-gable', 3: 'ch-gable' },
      seed: 0.13,
      roof: none({ parapet: 1.1, surface: 'ch-roof-grey' }),
    });
    k.tower(f.box(7.5, 13, 20, 29), 74.8, 82, 'ch-plain', { seed: 0.4, roof: { program: 'office', beacons: true, seed: 0.2 } });
    k.solid((q) => band(plain(q, 0xdedcd3, H.white), R, 75.2, 1.1, 0.7, 0.5));
    // painted on the blank west end: a hornbill in the leaves
    k.sign({ draw: mural, seed: 7, px: 13, wall: [R[3], R[0]], h: 17, w: 17, high: 46, style: 'painted', out: 0.12, depth: 0.06, bright: 0.5 }); // prettier-ignore
    // drains and bathroom vents down the east end
    k.solid((q) => {
      onWall(q, R[1], R[2]).ink(0xa19d93, H.pipe);
      for (const u of [3, 9.6, 16.8]) q.box(u, 11, 0.12, 0.16, 64, 0.16);
      q.ink(0x2b3033, H.grille);
      for (let i = 0; i < 20; i++) for (const u of [4.2, 10.8]) q.box(u, 13.2 + i * 3.1, 0.04, 0.7, 0.55, 0.06);
    });
  }
  // wide low block
  {
    const b = k.take(125);
    k.style({
      name: 'ch-low',
      from: 'block-ribbon',
      wall: 0xc9c4b8,
      floor: 3.6,
      street: 'mixed',
      ground: 4.2,
      night: 'office',
      lit: 0.6,
    });
    k.tower(b.foot, 0, 14, 'ch-low', { seed: 0.5, roof: { program: 'mall', surface: 'ch-roof-grey', seed: 0.66 } });
  }
  // white tower with files of narrow windows and a stepped head
  {
    const b = k.take(181),
      f = frame(1573.9, 165.2, -0.204);
    k.style({ name: 'ch-files', from: 'condo-white', bay: 2.6, floor: 3.05, corner: 1.2, crown: 1.2, wall: 0xe9e6dc, trim: 0x565a58, pattern: 'widths', side: 0.55, sill: 0.35, slab: [0.16, 0.3], balcony: 0, rail: 'none', recess: 0.35, glass: 0x2f3a3c, street: 'none', lit: 0.9, warm: 0.75 }); // prettier-ignore
    k.style({ name: 'ch-files-deep', from: 'ch-deck', bay: 4.2, wall: 0xe9e6dc, floor: 3.05 });
    k.tower(b.foot, 0, 9, 'ch-lobby', { seed: 0.7, roof: none({ surface: 'ch-planks', parapet: 1 }) });
    const cap = (o) => none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.45, 1.42, 1.36], ...o });
    k.tower(f.box(1, 2, 22, 27.5), 8, 69, 'ch-files', {
      styles: { 0: 'ch-files-deep', 2: 'ch-files-deep' },
      seed: 0.8,
      roof: cap(),
    });
    k.tower(f.box(14, 1, 36.5, 28.5), 8, 78, 'ch-files', {
      styles: { 0: 'ch-files-deep', 2: 'ch-files-deep' },
      seed: 0.8,
      roof: cap(),
    });
    k.tower(f.box(16.5, 3.5, 35, 26), 77, 85, 'ch-files', {
      seed: 0.3,
      roof: cap({ program: 'condo', surface: 'roof-gravel', beacons: true }),
    });
    k.solid((q) => {
      plain(q, 0xf0ede4, H.white);
      band(q, f.box(14, 1, 36.5, 28.5), 77.4, 0.8, 0.9, 0.4);
      band(q, f.box(16.5, 3.5, 35, 26), 84.3, 0.9, 0.9, 0.5);
      band(q, f.box(1, 2, 22, 27.5), 68.4, 0.8, 0.8, 0.4);
    });
    glowLine(k, f.box(16.5, 3.5, 35, 26), 83.8, 0xffe3bd, { out: 0.3 });
  }
  // small tower with dark balconies either side of a white pier, and a garden wing
  {
    k.take(290);
    const f = frame(1473.8, 166.2, -0.172);
    k.style({
      name: 'ch-pier',
      from: 'condo-slim',
      bay: 3.6,
      floor: 3.05,
      wall: 0x6b625a,
      trim: 0x2a2826,
      slab: [0.24, 1.3],
      balcony: 1.3,
      rail: 'bars',
      street: 'none',
      glass: 0x222a2c,
      lit: 0.85,
    });
    k.tower(f.box(0, 0, 28.4, 9.5), 0, 12, 'ch-files', { seed: 0.1, roof: none({ surface: 'ch-planks', parapet: 1 }) });
    k.poolDeck(...f(10, 4.8), 11.1, { L: 15, W: 7, a: f.a, seed: 0.8 });
    hedge(k, f(19, 5), f(27, 5), 11, { step: 1.2, s: 1.6, tall: 4 });
    k.tower(f.box(0.4, 9.5, 27.4, 23), 0, 42, 'ch-files', {
      styles: { 1: 'ch-pier', 3: 'ch-pier' },
      seed: 0.5,
      roof: { program: 'condo', surface: 'roof-white', beacons: false, seed: 0.4 },
    });
    k.tower(f.box(16, 12, 26, 21), 41, 47.5, 'ch-lit', { roof: none({ surface: 'roof-white', beacons: true }) });
    k.solid((q) => {
      onWall(q, f(0.4, 23), f(0.4, 9.5)).ink(0xefece4, H.white);
      bar(q, 4.6, 0, 4.2, 43, 0, 1.7);
      q.ink(0x28302f, H.mirror);
      for (let i = 0; i < 13; i++) q.box(6.7, 3 + i * 3.05, 1.72, 2.6, 1.7, 0.08);
    });
    k.sign({
      text: 'SITHAKARN',
      wall: [f(0.4, 9.5), f(0.4, 0)],
      h: 8,
      w: 6.5,
      high: 1,
      style: 'letters',
      color: 0xffe6c0,
      out: 0.2,
    });
  }
}

// ---- between the two: office in a white portal, the red-roofed lanes ----
function lower(k) {
  // black glass held between white frames, on a parking podium
  {
    const b = k.take(47),
      f = frame(1368.1, 190.9, -0.187);
    k.style({ name: 'ch-held', from: 'ch-ink', floor: 3.75, glass: 0x11181d, slab: [0.25, 0.06], lit: 1.05, warm: 0.4 });
    k.tower(b.foot, 0, 12, 'ch-park', {
      seed: 0.4,
      styles: { 0: 'ch-lobby' },
      roof: none({ surface: 'ch-roof-grey', parapet: 1 }),
    });
    const R = f.box(15, 6.4, 64, 28);
    k.tower(R, 11, 58, 'ch-held', {
      seed: 0.7,
      roof: { program: 'office', surface: 'ch-roof-grey', parapet: 1.3, edgeTint: [1.6, 1.6, 1.55], beacons: true, seed: 0.55 },
    });
    k.solid((q) => {
      q.ink(0xecebe5, H.white);
      const f4 = [f.box(11.5, 5.2, 65.2, 29.2)][0];
      // blades on the long sides run past the ends; a beam closes each end
      for (const [p, r] of [
        [f4[0], f4[1]],
        [f4[2], f4[3]],
      ]) {
        // prettier-ignore
        const L = len(p, r);
        onWall(q, p, r);
        bar(q, 0, 11, 1.5, 48.4, -1.2, 0);
        bar(q, L - 1.5, 11, 1.5, 48.4, -1.2, 0);
        bar(q, 1.5, 57.4, L - 3, 2, -1.2, 0);
        bar(q, 1.5, 11, L - 3, 1.4, -1.2, 0);
      }
      onWall(q, f4[3], f4[0]);
      bar(q, 1.2, 57.4, 21.6, 2, -3.5, 0);
      bar(q, 1.2, 11, 21.6, 1.4, -3.5, 0);
      onWall(q, f4[1], f4[2]);
      bar(q, 1.2, 57.4, 21.6, 2, -1.2, 0);
    });
    glowLine(k, f.box(12.7, 6.4, 64, 28), 57, 0xd8ecff, { out: 0.05 });
    k.solid((q) => {
      const [x, y] = f(6.2, 20);
      q.at(x, y, f.a + PI / 2, 11.05)
        .ink(0xe4e4de, H.steel)
        .box(0, 0, 0, 37, 2.6, 5);
    });
    for (let i = 0; i < 6; i++) k.part('vrf', ...f(68 + (i % 2) * 2, 9 + i * 3), 11, { a: f.a });
    pergola(k, f, 20, 1, 44, 5, 11, { high: 3 });
    hedge(k, f(48, 3), f(74, 3), 11, { step: 1.4, s: 1.5, tall: 4 });
  }
  // white seven-storey block with a black roof, lower wing behind
  {
    k.take(205);
    const f = frame(1358.2, 159.7, -0.2);
    k.style({
      name: 'ch-seven',
      from: 'block-ribbon',
      wall: 0xe2dfd6,
      floor: 3.3,
      bay: 1.7,
      street: 'mixed',
      night: 'office',
      lit: 0.75,
      dirt: 0.55,
    });
    k.tower([[1385.9, 177.2], [1362.9, 182], [1358.2, 159.7], [1381.3, 155]], 0, 24, 'ch-seven', { seed: 0.2, roof: none({ surface: 'roof-dark', parapet: 0.8, edgeTint: [1.6, 1.6, 1.5] }) }); // prettier-ignore
    k.solar(f.box(1.5, 1.5, 20, 21), 23.2, { a: f.a });
    k.tower([[1414.7, 162.8], [1384.2, 169.1], [1381.3, 155], [1411.9, 148.6]], 0, 12, 'ch-seven', { seed: 0.5, roof: { program: 'small', surface: 'ch-roof-grey', seed: 0.2 } }); // prettier-ignore
    k.tower(f.box(21, 1, 25, 20), 23, 27.5, 'ch-gable-white', { roof: none({ surface: 'roof-white' }) });
  }
  // grey slab office with egg-crate shades to the south
  {
    const b = k.take(145),
      f = frame(1387.5, 118.5, -0.207);
    k.style({ name: 'ch-crate', from: 'block-sun', wall: 0x6f7170, trim: 0x8f9290, floor: 3.7, bay: 3.6, slab: [0.3, 1.1], fins: [2, 0.4, 1.1], glass: 0x1e282c, night: 'office', room: 'office', street: 'lobby', ground: 5, lit: 0.95, warm: 0.35 }); // prettier-ignore
    k.style({ name: 'ch-crate-end', from: 'blank-concrete', wall: 0xaaa9a2, joint: [5.4, 3.7], gap: 0.05 });
    k.tower(b.foot, 0, 22, 'ch-crate', {
      seed: 0.3,
      styles: { 1: 'ch-crate-end' },
      roof: none({ surface: 'ch-roof-grey', parapet: 1 }),
    });
    const R = [f(5, 0.4), [1429.9, 109.9], [1437.6, 137.2], f(7.4, 28.6)]; // prettier-ignore
    k.tower(R, 21, 42, 'ch-crate', {
      seed: 0.3,
      styles: { 3: 'ch-crate-end' },
      roof: { program: 'office', surface: 'ch-roof-grey', beacons: false, seed: 0.44 },
    });
    k.solid((q) => {
      onWall(q, R[3], R[0]).ink(0x24282a, H.mirror);
      bar(q, 9, 22, 1.2, 19, 0, 0.06);
      bar(q, 19, 22, 0.6, 19, 0, 0.06);
    });
    k.take(247);
    k.style({ name: 'ch-grey', from: 'block-screen', wall: 0xb9b7ae, floor: 3.4 });
    k.tower(k.b(247).foot, 0, 17.5, 'ch-grey', { seed: 0.9, roof: { program: 'condo', surface: 'ch-roof-grey', seed: 0.25 } });
  }
  // sheet-roofed halls and studios in the lane behind
  const hall = (id, h, wall, color, n = 1, o = {}) => {
    const b = k.take(id),
      B = U.box(b.foot),
      f = frame(...[B.x, B.y], B.a);
    k.tower(b.foot, 0, h, wall, { seed: (id * 0.37) % 1, roof: false });
    for (let i = 0; i < n; i++)
      pitched(k, f, -B.L / 2, -B.W / 2 + (B.W * i) / n, B.L / 2, -B.W / 2 + (B.W * (i + 1)) / n, h, { rise: (B.W / n) * 0.14 + 0.6, color, mat: H.steel, over: n > 1 ? 0.05 : 0.7, along: 'u', ...o }); // prettier-ignore
    for (let i = 0; i < 5; i++)
      k.part('turbine', ...f(-B.L / 2 + (B.L * (i + 0.5)) / 5, B.W * 0.02), h + (B.W / n) * 0.14 + 0.3, { s: 1.4 });
  };
  hall(321, 13, 'shed', 0xcfd2cd, 2);
  hall(446, 12, 'shed', 0xd9dad4);
  hall(170, 12.5, 'block-ribbon', 0x9da3a1, 2);
  hall(274, 10.9, 'sh-paint', 0xb9bab2, 1);
  hall(301, 7.7, 'house', 0xc4bdae, 1, { hip: 5 });
}
