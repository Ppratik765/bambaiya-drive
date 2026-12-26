// How a shop's board is drawn: a mark of its own beside the name, in one of six layouts. The mark is what the eye reads from across the
// street; names alone, centred on a coloured board, look like labels on a plan.
import { BRANDS, type, dot, path, css, fill } from './brands.js';
const { cos, sin, PI } = Math;
const ring = (c, x, y, r, color, w, a0 = 0, a1 = 7) => {
  c.strokeStyle = css(color);
  c.lineWidth = w;
  c.beginPath();
  c.arc(x, y, r, a0, a1);
  c.stroke();
};
const oval = (c, x, y, a, b, turn, color, w = 0) => {
  c.beginPath();
  c.ellipse(x, y, a, b, turn, 0, 7);
  if (w) ((c.strokeStyle = css(color)), (c.lineWidth = w), c.stroke());
  else ((c.fillStyle = css(color)), c.fill());
};
const bars = (c, color, L) => {
  c.fillStyle = css(color);
  for (const q of L) c.fillRect(...q);
};
const line = (c, P, color, w) => {
  c.strokeStyle = css(color);
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
};
const bowl = (c, x, y, r, f, b) => {
  c.fillStyle = css(f);
  c.beginPath();
  c.arc(x, y, r * 0.86, 0, PI);
  c.fill();
  bars(c, f, [[x - r, y - r * 0.12, r * 2, r * 0.16], [x - r * 0.4, y + r * 0.8, r * 0.8, r * 0.16]]); // prettier-ignore
  for (const d of [0, 0.24]) line(c, [[x - r * 0.1 + d * r, y - r * 0.2], [x + r * (0.6 + d), y - r]], f, r * 0.1); // prettier-ignore
  line(c, [[x - r * 0.5, y + r * 0.3], [x - r * 0.25, y + r * 0.45], [x, y + r * 0.3], [x + r * 0.25, y + r * 0.45], [x + r * 0.5, y + r * 0.3]], b, r * 0.1); // prettier-ignore
};
const leaf = (c, x, y, r, f, b) => {
  oval(c, x, y, r * 0.92, r * 0.46, -0.8, f);
  line(c, [[x - r * 0.6, y + r * 0.62], [x + r * 0.45, y - r * 0.46]], b, r * 0.09); // prettier-ignore
};
const petals = (c, x, y, r, f, n, k = 0.3) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI - PI / 2;
    oval(c, x + cos(a) * r * 0.56, y + sin(a) * r * 0.56, r * 0.44, r * k, a, f);
  }
};
const cloud = (c, x, y, r, f) => {
  for (const [u, v, s] of [[-0.5, 0.18, 0.44], [0.05, -0.16, 0.58], [0.58, 0.2, 0.4]]) dot(c, x + u * r, y + v * r, s * r, f); // prettier-ignore
  bars(c, f, [[x - r * 0.55, y + r * 0.2, r * 1.15, r * 0.42]]);
};
// marks: (canvas, centre x, y, radius, colour, ground)
const MARK = {
  moon: (c, x, y, r, f, b) => (dot(c, x, y, r, f), dot(c, x + r * 0.42, y - r * 0.24, r * 0.84, b), dot(c, x + r * 0.5, y - r * 0.2, r * 0.14, f)), // prettier-ignore
  paper: (c, x, y, r, f, b) => (bars(c, f, [[x - r * 0.8, y - r * 0.9, r * 1.6, r * 1.8]]), bars(c, b, [[x - r * 0.6, y - r * 0.66, r * 1.2, r * 0.32], [x - r * 0.6, y - r * 0.16, r * 0.54, r * 0.7], [x + r * 0.1, y - r * 0.16, r * 0.5, r * 0.1], [x + r * 0.1, y + r * 0.12, r * 0.5, r * 0.1], [x + r * 0.1, y + r * 0.4, r * 0.5, r * 0.1]])), // prettier-ignore
  nine: (c, x, y, r, f, b) => (dot(c, x, y, r, f), type(c, '9', x - r * 0.7, y - r * 0.92, r * 1.4, r * 1.8, { color: b, weight: 700 })), // prettier-ignore
  aey: (c, x, y, r, f) => line(c, [[x - r, y + r * 0.1], [x - r * 0.6, y - r * 0.05], [x - r * 0.25, y + r * 0.85], [x + r * 0.2, y - r * 0.8], [x + r, y - r * 0.8]], f, r * 0.24), // prettier-ignore
  ton: leaf,
  glow: (c, x, y, r, f) => (path(c, [[x, y - r], [x + r * 0.6, y + r * 0.2], [x - r * 0.6, y + r * 0.2]], f), dot(c, x, y + r * 0.3, r * 0.64, f)), // prettier-ignore
  snap: (c, x, y, r, f, b) => (bars(c, f, [[x - r, y - r * 0.55, r * 2, r * 1.35], [x - r * 0.4, y - r * 0.85, r * 0.8, r * 0.4]]), dot(c, x, y + r * 0.12, r * 0.48, b), dot(c, x, y + r * 0.12, r * 0.28, f)), // prettier-ignore
  mango: (c, x, y, r, f) => (oval(c, x - r * 0.06, y + r * 0.14, r * 0.86, r * 0.62, -0.6, f), oval(c, x + r * 0.6, y - r * 0.72, r * 0.42, r * 0.17, -0.3, 0x2f8a34)), // prettier-ignore
  noodle: bowl,
  tum: (c, x, y, r, f, b) => (path(c, [[x - r * 0.75, y - r * 0.2], [x + r * 0.75, y - r * 0.2], [x + r * 0.45, y + r * 0.9], [x - r * 0.45, y + r * 0.9]], f), line(c, [[x - r * 0.1, y - r * 0.1], [x + r * 0.6, y - r * 0.95]], f, r * 0.26), bars(c, b, [[x - r * 0.66, y + r * 0.08, r * 1.32, r * 0.1]])), // prettier-ignore
  velvet: (c, x, y, r, f) => (path(c, [[x - r, y - r * 0.8], [x - r * 0.15, y - r * 0.8], [x, y + r * 0.9]], f), path(c, [[x + r, y - r * 0.8], [x + r * 0.15, y - r * 0.8], [x, y + r * 0.9]], f)), // prettier-ignore
  toki: (c, x, y, r, f) => { for (let i = 0; i < 26; i++) { const a = i * 0.42, q = r * (0.08 + i * 0.034); dot(c, x + cos(a) * q, y + sin(a) * q, r * 0.13, f); } }, // prettier-ignore
  hang: (c, x, y, r, f, b) => (dot(c, x - r * 0.1, y + r * 0.12, r * 0.74, f), path(c, [[x + r * 0.5, y - r * 0.1], [x + r * 1.05, y + r * 0.16], [x + r * 0.5, y + r * 0.42]], 0xffd23a), [0, 1, 2].forEach((i) => dot(c, x - r * 0.4 + i * r * 0.32, y - r * 0.7, r * 0.24, 0xd61f2c)), dot(c, x + r * 0.2, y - r * 0.02, r * 0.13, b)), // prettier-ignore
  sole: (c, x, y, r, f) => (path(c, [[x - r, y - r * 0.3], [x - r * 0.3, y - r * 0.5], [x + r * 0.2, y], [x + r, y + r * 0.15], [x + r, y + r * 0.36], [x - r, y + r * 0.36]], f), bars(c, f, [[x - r, y + r * 0.46, r * 2, r * 0.18]])), // prettier-ignore
  thunder: (c, x, y, r, f) => path(c, [[x + r * 0.3, y - r], [x - r * 0.6, y + r * 0.15], [x - r * 0.02, y + r * 0.15], [x - r * 0.3, y + r], [x + r * 0.6, y - r * 0.22], [x + r * 0.04, y - r * 0.22]], f), // prettier-ignore
  bright: (c, x, y, r, f) => { dot(c, x, y, r * 0.5, f); for (let i = 0; i < 10; i++) { const a = i * 0.6283; line(c, [[x + cos(a) * r * 0.68, y + sin(a) * r * 0.68], [x + cos(a) * r * 0.95, y + sin(a) * r * 0.95]], f, r * 0.13); } }, // prettier-ignore
  eye: (c, x, y, r, f) => (ring(c, x - r * 0.52, y, r * 0.4, f, r * 0.17), ring(c, x + r * 0.52, y, r * 0.4, f, r * 0.17), line(c, [[x - r * 0.14, y - r * 0.06], [x + r * 0.14, y - r * 0.06]], f, r * 0.13)), // prettier-ignore
  cloud: (c, x, y, r, f) => (cloud(c, x, y - r * 0.05, r, f), type(c, '♪', x + r * 0.1, y - r, r * 0.9, r * 1.2, { color: 0xffe66b })), // prettier-ignore
  lolly: (c, x, y, r, f) => (dot(c, x, y - r * 0.25, r * 0.7, f), ring(c, x, y - r * 0.25, r * 0.44, 0xffd23a, r * 0.16), ring(c, x, y - r * 0.25, r * 0.16, 0xffd23a, r * 0.14), bars(c, f, [[x - r * 0.06, y + r * 0.4, r * 0.12, r * 0.6]])), // prettier-ignore
  pixel: (c, x, y, r, f) => { const s = r / 4; ['00100100', '01111110', '11011011', '11111111', '01011010', '10100101'].forEach((q, j) => [...q].forEach((v, i) => v === '1' && bars(c, f, [[x - r + i * s, y - r * 0.75 + j * s, s * 0.92, s * 0.92]]))); }, // prettier-ignore
  butter: (c, x, y, r, f) => (petals(c, x, y, r, f, 6, 0.24), dot(c, x, y, r * 0.2, 0xffb52e)),
  under: (c, x, y, r, f, b) => (path(c, [[x - r, y - r * 0.5], [x, y - r * 0.3], [x, y + r * 0.7], [x - r, y + r * 0.45]], f), path(c, [[x + r, y - r * 0.5], [x, y - r * 0.3], [x, y + r * 0.7], [x + r, y + r * 0.45]], f), line(c, [[x, y - r * 0.3], [x, y + r * 0.7]], b, r * 0.08)), // prettier-ignore
  pim: (c, x, y, r, f, b) => (oval(c, x, y - r * 0.12, r, r * 0.72, 0, f), path(c, [[x - r * 0.5, y + r * 0.4], [x - r * 0.05, y + r * 0.55], [x - r * 0.6, y + r]], f), type(c, 'Aa', x - r * 0.62, y - r * 0.62, r * 1.24, r, { color: b, weight: 700 })), // prettier-ignore
  octet: (c, x, y, r, f) => { ring(c, x, y, r * 0.36, f, r * 0.13); for (let i = 0; i < 8; i++) dot(c, x + cos((i >> 1) * PI / 2 + (i % 2 ? 0.2 : -0.2)) * r * 0.82, y + sin((i >> 1) * PI / 2 + (i % 2 ? 0.2 : -0.2)) * r * 0.82, r * 0.14, f); }, // prettier-ignore
  nail: (c, x, y, r, f) => [-0.62, -0.2, 0.22, 0.64].forEach((u, i) => (c.fillStyle = css(f), c.beginPath(), c.ellipse(x + u * r, y - [0.1, 0.35, 0.3, 0][i] * r, r * 0.17, r * 0.34, 0, 0, 7), c.fill(), bars(c, f, [[x + u * r - r * 0.17, y - [0.1, 0.35, 0.3, 0][i] * r + r * 0.42, r * 0.34, r * 0.5]]))), // prettier-ignore
  hair: (c, x, y, r, f) => (line(c, [[x, y - r * 0.55], [x, y + r * 0.8]], f, r * 0.17), ring(c, x, y - r * 0.74, r * 0.18, f, r * 0.12), line(c, [[x - r * 0.42, y - r * 0.3], [x + r * 0.42, y - r * 0.3]], f, r * 0.15), ring(c, x, y + r * 0.05, r * 0.76, f, r * 0.16, 0.35, PI - 0.35)), // prettier-ignore
  guitar: (c, x, y, r, f, b) => (dot(c, x - r * 0.42, y + r * 0.42, r * 0.5, f), dot(c, x - r * 0.02, y + r * 0.04, r * 0.36, f), line(c, [[x, y], [x + r * 0.8, y - r * 0.8]], f, r * 0.2), dot(c, x - r * 0.26, y + r * 0.26, r * 0.17, b)), // prettier-ignore
  toy: (c, x, y, r, f, b) => (bars(c, f, [[x - r, y - r * 0.1, r * 2, r * 0.55], [x - r * 0.6, y - r * 0.6, r * 1.1, r * 0.55]]), dot(c, x - r * 0.5, y + r * 0.5, r * 0.28, f), dot(c, x + r * 0.5, y + r * 0.5, r * 0.28, f), dot(c, x - r * 0.5, y + r * 0.5, r * 0.12, b), dot(c, x + r * 0.5, y + r * 0.5, r * 0.12, b), bars(c, b, [[x - r * 0.45, y - r * 0.46, r * 0.36, r * 0.32], [x + r * 0.02, y - r * 0.46, r * 0.34, r * 0.32]])), // prettier-ignore
  matcha: (c, x, y, r, f, b) => (bowl(c, x, y + r * 0.05, r * 0.84, f, b), leaf(c, x - r * 0.35, y - r * 0.5, r * 0.36, f, b)),
  crispy: (c, x, y, r, f, b) => (cloud(c, x, y - r * 0.1, r, f), [-0.35, 0.2].forEach((u) => dot(c, x + u * r, y, r * 0.1, b)), ring(c, x - r * 0.08, y + r * 0.12, r * 0.2, b, r * 0.09, 0.3, PI - 0.3)), // prettier-ignore
  loud: (c, x, y, r, f) => (path(c, [[x - r * 0.9, y - r * 0.28], [x - r * 0.5, y - r * 0.28], [x, y - r * 0.75], [x, y + r * 0.75], [x - r * 0.5, y + r * 0.28], [x - r * 0.9, y + r * 0.28]], f), ring(c, x, y, r * 0.5, f, r * 0.15, -0.8, 0.8), ring(c, x, y, r * 0.88, f, r * 0.15, -0.8, 0.8)), // prettier-ignore
  pailin: (c, x, y, r, f, b) => (path(c, [[x - r * 0.6, y - r * 0.7], [x + r * 0.6, y - r * 0.7], [x + r, y - r * 0.15], [x, y + r * 0.95], [x - r, y - r * 0.15]], f), line(c, [[x - r * 0.9, y - r * 0.15], [x + r * 0.9, y - r * 0.15]], b, r * 0.08), line(c, [[x - r * 0.35, y - r * 0.15], [x, y + r * 0.8], [x + r * 0.35, y - r * 0.15], [x, y - r * 0.65], [x - r * 0.35, y - r * 0.15]], b, r * 0.07)), // prettier-ignore
  orbit: (c, x, y, r, f) => (dot(c, x, y, r * 0.42, f), oval(c, x, y, r, r * 0.34, -0.45, f, r * 0.13)),
  phys: (c, x, y, r, f) => (dot(c, x, y, r * 0.17, f), [0, 1.047, 2.094].forEach((a) => oval(c, x, y, r * 0.95, r * 0.33, a, f, r * 0.1))), // prettier-ignore
  dorm: (c, x, y, r, f, b) => (bars(c, f, [[x - r * 0.75, y - r * 0.9, r * 1.5, r * 1.8]]), dot(c, x, y + r * 0.2, r * 0.54, b), dot(c, x, y + r * 0.28, r * 0.38, f), bars(c, b, [[x - r * 0.58, y - r * 0.74, r * 0.5, r * 0.18]])), // prettier-ignore
  sugar: (c, x, y, r, f) => (dot(c, x - r * 0.4, y - r * 0.28, r * 0.46, f), dot(c, x + r * 0.4, y - r * 0.28, r * 0.46, f), path(c, [[x - r * 0.83, y - r * 0.1], [x + r * 0.83, y - r * 0.1], [x, y + r * 0.9]], f)), // prettier-ignore
  octo: (c, x, y, r, f, b) => (dot(c, x, y - r * 0.25, r * 0.66, f), [-0.66, -0.24, 0.2, 0.62].forEach((u, i) => ring(c, x + u * r, y + r * 0.5, r * 0.22, f, r * 0.2, i % 2 ? 0 : PI * 0.9, i % 2 ? PI * 1.1 : 2 * PI)), dot(c, x - r * 0.22, y - r * 0.2, r * 0.13, b), dot(c, x + r * 0.22, y - r * 0.2, r * 0.13, b)), // prettier-ignore
  fern: (c, x, y, r, f) => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) oval(c, x + s * r * (0.44 - i * 0.05), y + r * (0.6 - i * 0.34), r * (0.42 - i * 0.05), r * 0.12, -s * 0.5, f); line(c, [[x, y + r], [x, y - r]], f, r * 0.09); }, // prettier-ignore
}; // prettier-ignore
const shade = (c, k) => [16, 8, 0].reduce((o, s) => o | (Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))) << s), 0);
// the board of a brand, filling x, y, w, h
export function board(c, x, y, w, h, key) {
  const [en, th, bg, fg, face = 0] = BRANDS[key],
    name = ['Noto Sans Devanagari', 'Noto Sans Devanagari', 'Noto Sans Devanagari', 'Noto Sans Devanagari'][face],
    mark = MARK[key] || leaf,
    kind = [...key].reduce((a, q) => a + q.charCodeAt(0), 0) % 6,
    m = h * 0.1,
    dark = shade(bg, 0.72);
  fill(c, x, y, w, h, [shade(bg, 1.1), bg, shade(bg, 0.9)]);
  if (w / h < 2) {
    // near square: the mark above, the name below
    if (kind % 2) (dot(c, x + w / 2, y + h * 0.36, h * 0.29, fg), mark(c, x + w / 2, y + h * 0.36, h * 0.19, bg, fg));
    else mark(c, x + w / 2, y + h * 0.35, h * 0.24, fg, bg);
    type(c, th, x + m, y + h * 0.65, w - 2 * m, h * 0.2, { color: fg, face: name });
    type(c, en, x + m * 1.4, y + h * 0.84, w - 2.8 * m, h * 0.1, { color: fg, weight: 500 });
    return;
  }
  const R = h * 0.34,
    text = (x0, w0, a = 0.08, b = 0.62) => {
      type(c, th, x0, y + h * a, w0, h * 0.55, { color: fg, face: name });
      type(c, en, x0, y + h * b, w0, h * 0.26, { color: fg, weight: 500 });
    };
  if (kind === 0) {
    mark(c, x + m + R, y + h / 2, R, fg, bg);
    text(x + 2 * R + 2.2 * m, w - 2 * R - 3.4 * m);
  } else if (kind === 1) {
    // the mark on a field of its own
    bars(c, fg, [[x, y, h * 1.05, h]]);
    mark(c, x + h * 0.52, y + h / 2, R * 0.95, bg, fg);
    text(x + h * 1.05 + m, w - h * 1.05 - 2 * m);
  } else if (kind === 2) {
    // the name large, a stripe below with the other
    bars(c, dark, [[x, y + h * 0.7, w, h * 0.3]]);
    mark(c, x + w - m - R * 0.86, y + h * 0.36, R * 0.8, fg, bg);
    type(c, en, x + m, y + h * 0.04, w - 2 * R - 3 * m, h * 0.62, { color: fg, face: name, weight: 700 });
    type(c, th, x + m, y + h * 0.71, w - 2 * m, h * 0.27, { color: fg, weight: 400 });
  } else if (kind === 3) {
    c.strokeStyle = css(fg);
    c.lineWidth = h * 0.035;
    c.strokeRect(x + m * 0.6, y + m * 0.6, w - m * 1.2, h - m * 1.2);
    for (const s of [0, 1]) mark(c, s ? x + w - m * 1.6 - R * 0.7 : x + m * 1.6 + R * 0.7, y + h / 2, R * 0.68, fg, bg);
    text(x + 1.4 * R + 2.6 * m, w - 2.8 * R - 5.2 * m, 0.12, 0.6);
  } else if (kind === 4) {
    dot(c, x + m + R * 1.1, y + h / 2, R * 1.22, fg);
    mark(c, x + m + R * 1.1, y + h / 2, R * 0.82, bg, fg);
    type(c, th, x + 2.6 * R + 1.6 * m, y + h * 0.1, w - 2.6 * R - 2.6 * m, h * 0.78, { color: fg, face: name, weight: 700 });
  } else {
    // a slanting field behind the mark
    path(c, [[x + w - h * 1.5, y], [x + w, y], [x + w, y + h], [x + w - h * 1.1, y + h]], fg); // prettier-ignore
    mark(c, x + w - h * 0.62, y + h / 2, R * 0.92, bg, fg);
    text(x + m, w - h * 1.6 - m);
  }
}
// an upright board: the mark at the head, letters one below the other
export function upright(c, x, y, w, h, key, text) {
  const [, th, bg, fg, face = 0] = BRANDS[key],
    mark = MARK[key] || leaf,
    thai = /[-]/.test(text),
    name = ['Noto Sans Devanagari', 'Noto Sans Devanagari', 'Noto Sans Devanagari', 'Noto Sans Devanagari'][face];
  fill(c, x, y, w, h, [shade(bg, 1.12), bg, shade(bg, 0.86)], 0);
  bars(c, fg, [[x, y, w, w * 0.98]]);
  mark(c, x + w / 2, y + w * 0.49, w * 0.33, bg, fg);
  const y0 = y + w * 1.12,
    H = y + h - y0 - w * 0.12;
  if (thai) {
    c.save();
    c.translate(x + w / 2, y0 + H / 2);
    c.rotate(PI / 2);
    type(c, th, -H / 2, -w * 0.4, H, w * 0.8, { color: fg, face: name });
    c.restore();
  } else
    [...text].forEach((q, i) =>
      type(c, q, x + w * 0.12, y0 + (i * H) / text.length, w * 0.76, H / text.length, { color: fg, weight: 700 }),
    );
}
