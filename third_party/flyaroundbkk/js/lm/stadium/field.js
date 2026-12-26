// What stands on the field: goals and their nets, benches under shells, the lit boards along the pitch, hurdles, the cage of the hammer throwers;
// and the picture on the video board. Names on the boards are invented.
import * as THREE from 'three';
import { T } from './skin.js';
import { U } from './light.js';
import { BEND, HALF, LANE } from './plan.js';
const P = (p, q, y) => [p, y, -q];
export function goals(m) {
  for (const s of [-1, 1]) {
    const q = s * 52.5,
      b = s * 54.5,
      w = 3.72;
    m.ink(0xf2f2ee, T.plain).panel(0, 0);
    for (const x of [-w, w]) m.rod(P(x, q, 0), P(x, q, 2.5), 0.07, 0.07, 6);
    m.rod(P(-w, q, 2.5), P(w, q, 2.5), 0.07, 0.07, 6);
    m.ink(0x9aa0a3, T.plain);
    for (const x of [-w, w]) m.rod(P(x, s * 55.4, 0), P(x, b, 2.4), 0.04, 0.04, 5);
    m.ink(0xf4f4f0, T.net).panel(0.13, 0.07);
    const L = 2 * w;
    m.poly([P(-w, b, 2.35), P(w, b, 2.35), P(w, s * 55, 0), P(-w, s * 55, 0)], [[0, 2.4], [L, 2.4], [L, 0], [0, 0]]); // prettier-ignore
    m.poly(
      [P(-w, q, 2.5), P(w, q, 2.5), P(w, b, 2.35), P(-w, b, 2.35)],
      [
        [0, 0],
        [L, 0],
        [L, 2],
        [0, 2],
      ],
    );
    for (const x of [-w, w]) m.poly([P(x, q, 0), P(x, s * 55, 0), P(x, b, 2.35), P(x, q, 2.5)], [[0, 0], [2.5, 0], [2, 2.35], [0, 2.5]]); // prettier-ignore
  }
  for (const x of [-34, 34])
    for (const y of [-52.5, 52.5]) {
      m.ink(0xf0e9c0, T.plain).rod(P(x, y, 0), P(x, y, 1.5), 0.02, 0.02, 4);
      m.ink(0xd8331f, T.plain).poly([P(x, y, 1.5), P(x + 0.4, y, 1.35), P(x, y, 1.2)]);
    }
}
export function* gear(m) {
  goals(m);
  // benches of the two sides on the apron below the west stand
  for (const q of [-13, 13]) {
    const x = -(BEND + 8 * LANE + 2.6);
    m.push().move(x, 0, -q);
    m.ink(0x8a8d90, T.plain).box(-0.2, 0, 0, 1.8, 0.12, 9);
    for (let i = 0; i < 12; i++) m.ink(q < 0 ? 0x2f5b9e : 0xb23a33, T.plain).box(-0.5, 0.42, -3.9 + i * 0.71, 0.45, 0.1, 0.5).box(-0.72, 0.5, -3.9 + i * 0.71, 0.08, 0.55, 0.5); // prettier-ignore
    const S = [[-1, 0.1], [-1.05, 1.5], [-0.7, 2.05], [0, 2.3], [0.7, 2.3]]; // prettier-ignore
    for (let i = 1; i < S.length; i++) {
      const [a, b] = [S[i - 1], S[i]];
      m.ink(0xb9c9d2, T.plain).poly([
        [a[0], a[1], -4.5],
        [a[0], a[1], 4.5],
        [b[0], b[1], 4.5],
        [b[0], b[1], -4.5],
      ]);
    }
    for (const z of [-4.5, 4.5]) m.ink(0xb9c9d2, T.plain).poly([...S.map((p) => [p[0], p[1], z]), [0.2, 0.1, z]]);
    m.pop();
  }
  yield;
  // lit boards: along the far touchline and behind the goals, facing the main stand
  const lit = (a, b, i) => {
    const h = 0.95,
      v = i % 2 ? 0.1 : 0;
    m.ink(0xffffff, T.board).poly([P(...a, 0.08), P(...b, 0.08), P(...b, h), P(...a, h)], [[0, v], [1, v], [1, v + 0.1], [0, v + 0.1]]); // prettier-ignore
    // the back: a dark case on struts, turned away from the pitch
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      o = Math.sign(-t[1] * a[0] + t[0] * a[1]),
      Q = (d, z, y) => P(a[0] + t[0] * d - t[1] * o * z, a[1] + t[1] * d + t[0] * o * z, y);
    m.ink(0x2b2e32, T.plain).panel(0, 0);
    m.poly([Q(0, 0.1, 0.06), Q(L, 0.1, 0.06), Q(L, 0.1, h + 0.02), Q(0, 0.1, h + 0.02)]);
    m.poly([Q(0, -0.01, h + 0.02), Q(L, -0.01, h + 0.02), Q(L, 0.1, h + 0.02), Q(0, 0.1, h + 0.02)]);
    for (const d of [0, L]) m.poly([Q(d, -0.01, 0.06), Q(d, 0.1, 0.06), Q(d, 0.1, h + 0.02), Q(d, -0.01, h + 0.02)]);
    m.ink(0x8f9497, T.plain);
    for (let d = 0.6; d < L; d += 1.92) {
      m.rod(Q(d, 0.11, 0.05), Q(d, 0.11, h), 0.022, 0.022, 4).rod(Q(d, 0.11, h - 0.1), Q(d, 0.62, 0.05), 0.02, 0.02, 4);
      m.rod(Q(d, 0.05, 0.05), Q(d, 0.68, 0.05), 0.03, 0.03, 4);
    }
  };
  for (let i = 0; i < 6; i++) lit([37.4, 43.2 - i * 14.4], [37.4, 28.8 - i * 14.4], i);
  for (const s of [-1, 1])
    for (const [a, b] of [
      [-19.5, -5.2],
      [5.2, 19.5],
    ])
      // prettier-ignore
      s > 0 ? lit([a, 57.2], [b, 57.2], a < 0 ? 0 : 1) : lit([b, -57.2], [a, -57.2], a < 0 ? 0 : 1);
  // the cage for hammer and discus in the south-east of the infield, high-jump mats in the half moon
  m.ink(0x8d9295, T.plain);
  const C = [30, -58];
  for (let i = 0; i <= 6; i++) {
    const a = 0.2 - 2.6 + (i * 5.2) / 6 - Math.PI / 2,
      p = [C[0] - 8 + Math.cos(a) * 3.6, C[1] + 0.5 + Math.sin(a) * 3.6];
    m.ink(0x8d9295, T.plain).rod(P(...p, 0), P(...p, 5.4), 0.06, 0.05, 5);
    if (i) {
      const b = a - 5.2 / 6,
        o = [C[0] - 8 + Math.cos(b) * 3.6, C[1] + 0.5 + Math.sin(b) * 3.6];
      m.ink(0x3d5a46, T.net).panel(0.12, 0.14).poly([P(...o, 0.1), P(...p, 0.1), P(...p, 5.2), P(...o, 5.2)], [[0, 0], [3, 0], [3, 5], [0, 5]]); // prettier-ignore
    }
  }
  m.ink(0x2f5b9e, T.plain).box(-6, 0, -66, 6, 0.75, 4);
  for (const x of [-9.3, -2.7]) m.ink(0xe8e6df, T.plain).rod(P(x, 63.6, 0), P(x, 63.6, 2.2), 0.03, 0.03, 5);
  m.ink(0xd8331f, T.plain).rod(P(-9.3, 63.6, 1.9), P(-2.7, 63.6, 1.9), 0.02, 0.02, 4);
  // hurdles stacked by the start of the straight, seats of the judges by the finish
  for (let i = 0; i < 9; i++) m.ink(i % 2 ? 0xe8e6df : 0x33373a, T.plain).box(-49.5, 0.75, 62 + i * 0.16 - 14, 1.1, 0.07, 0.03).box(-50, 0, 62 + i * 0.16 - 14, 0.04, 0.8, 0.04).box(-49, 0, 62 + i * 0.16 - 14, 0.04, 0.8, 0.04); // prettier-ignore
  for (let i = 0; i < 6; i++) m.ink(0xe8e6df, T.plain).box(-47.9 - i * 0.5, i * 0.45, HALF + 0.6, 0.5, 0.06, 0.8).box(-48.1 - i * 0.5, 0, HALF + 0.6, 0.05, i * 0.45, 0.05); // prettier-ignore
}
// ---- the picture ----
let ctx, tex, was;
export function board(hour) {
  if (!ctx) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 640;
    ctx = c.getContext('2d');
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    U.tBoard.value = tex;
  }
  const min = Math.floor((hour - 19) * 60),
    play = min < 45 ? min : min < 60 ? 45 : min - 15, // fifteen minutes between the halves
    mode = hour < 17.3 || hour > 22.9 ? 'day' : min < 0 ? 'soon' : play > 92 ? 'end' : 'on',
    key = mode + (mode === 'on' ? play : '');
  if (key === was) return;
  was = key;
  const g = ctx,
    text = (s, x, y, px, col, al = 'center', w = 700) => {
      g.font = `${w} ${px}px "Noto Sans Thai", "Sarabun", sans-serif`;
      g.fillStyle = col;
      g.textAlign = al;
      g.fillText(s, x, y);
    };
  g.fillStyle = '#04070f';
  g.fillRect(0, 0, 1024, 640);
  if (mode === 'day') {
    g.fillStyle = '#0b2a5c';
    g.fillRect(0, 0, 1024, 512);
    text('ราชมังคลากีฬาสถาน', 512, 220, 96, '#ffffff');
    text('RAJAMANGALA NATIONAL STADIUM', 512, 330, 50, '#ffd35a');
    text('HUA MAK · BANGKOK', 512, 420, 40, '#a9c4ff');
  } else {
    g.fillStyle = '#0a2f7a';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#7a1212';
    g.fillRect(512, 0, 512, 512);
    text('ไทย', 256, 120, 90, '#ffffff');
    text('ทีมเยือน', 768, 120, 80, '#ffffff');
    if (mode === 'soon') text('19:00', 512, 360, 190, '#ffe27a');
    else {
      const [a, b] = play > 71 ? [2, 1] : play > 38 ? [1, 1] : play > 22 ? [1, 0] : [0, 0];
      text(a, 256, 380, 260, '#ffffff');
      text(b, 768, 380, 260, '#ffffff');
      g.fillStyle = '#04070f';
      g.fillRect(352, 410, 320, 102);
      text(mode === 'end' ? 'FT' : `${play}'`, 512, 492, 86, '#ffe27a');
    }
  }
  g.fillStyle = '#0a3f9c';
  g.fillRect(0, 512, 1024, 64);
  text('ช้างศึกสู้ ๆ   ·   GO THAILAND', 512, 560, 46, '#ffffff');
  g.fillStyle = '#a8141c';
  g.fillRect(0, 576, 1024, 64);
  text('HUA MAK SPORTS COMPLEX', 512, 624, 46, '#ffffff');
  tex.needsUpdate = true;
}
