// Artwork of the lit cloths on the malls: invented houses, drawn with a few flat shapes on a canvas.
const line = (c, P, close = true) => {
  c.beginPath();
  P.forEach((p, i) => (p.length === 2 ? (i ? c.lineTo(...p) : c.moveTo(...p)) : c.bezierCurveTo(...p)));
  if (close) c.closePath();
};
const ground = (c, x, y, a, b, stops) => {
  const g = c.createLinearGradient(x, y, x + a * 0.3, y + b);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(x, y, a, b);
};
// widely spaced capitals, squeezed to the width given
function name(c, text, x, y, w, size, color) {
  c.fillStyle = color;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.font = `500 ${size}px Prompt, sans-serif`;
  const gap = size * 0.22,
    W = [...text].map((q) => c.measureText(q).width + gap),
    L = W.reduce((p, q) => p + q, -gap),
    s = Math.min(1, w / L);
  c.save();
  c.translate(x - (L * s) / 2, y);
  c.scale(s, s);
  let u = 0;
  [...text].forEach((q, i) => (c.fillText(q, u, 0), (u += W[i])));
  c.restore();
}
const DRAW = {
  // a woman in a long red dress, the cloth carried off by the wind
  dress(c, x, y, a, b) {
    ground(c, x, y, a, b, ['#f3d9c4', '#e8b79a', '#c97f6a']);
    const X = (u) => x + a * u,
      Y = (v) => y + b * 0.16 + a * v * 1.25,
      p = (u, v) => [X(u), Y(v)],
      q = (...n) => [X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5])];
    c.fillStyle = '#f7ead9';
    c.beginPath();
    c.arc(X(0.62), Y(0.75), a * 0.42, 0, 7);
    c.fill();
    c.fillStyle = '#a3161f';
    line(c, [p(0.4, 0.62), q(0.36, 1.1, 0.1, 1.9, -0.08, 2.75), p(0.86, 2.75), q(0.9, 1.9, 0.62, 1.3, 0.6, 0.62)]);
    c.fill();
    c.fillStyle = '#d4313a';
    line(c, [p(0.58, 0.85), q(0.8, 0.9, 1, 0.7, 1.1, 0.5), p(1.1, 1.5), q(0.9, 1.5, 0.72, 1.3, 0.6, 1.05)]);
    c.fill();
    c.strokeStyle = '#7c0f18';
    c.lineWidth = a * 0.012;
    for (const [u, v] of [[0.46, 0.22], [0.52, 0.45], [0.55, 0.66]]) line(c, [p(u, 1.05), q(u, 1.6, v, 2.1, v, 2.75)], false), c.stroke(); // prettier-ignore
    c.fillStyle = '#c98b66';
    line(c, [p(0.4, 0.64), q(0.42, 0.52, 0.44, 0.48, 0.46, 0.4), p(0.54, 0.4), q(0.56, 0.48, 0.58, 0.52, 0.6, 0.64)]);
    c.fill();
    line(c, [p(0.4, 0.55), q(0.28, 0.8, 0.26, 1, 0.38, 1.16), p(0.43, 1.12), q(0.34, 0.98, 0.36, 0.8, 0.46, 0.62)]);
    c.fill();
    c.beginPath();
    c.ellipse(X(0.5), Y(0.29), a * 0.085, a * 0.115 * 1.2, 0, 0, 7);
    c.fill();
    c.fillStyle = '#1d1210';
    line(c, [p(0.4, 0.34), q(0.36, 0.12, 0.6, 0.06, 0.62, 0.28), q(0.8, 0.3, 0.9, 0.42, 1.02, 0.36), q(0.86, 0.56, 0.68, 0.46, 0.56, 0.4), q(0.6, 0.24, 0.48, 0.2, 0.43, 0.3)]); // prettier-ignore
    c.fill();
    name(c, 'VAELLE', x + a / 2, y + b * 0.09, a * 0.8, a * 0.17, '#4a1a18');
    name(c, 'ฤดูกาลใหม่', x + a / 2, y + b * 0.965, a * 0.6, a * 0.11, '#fff2e4');
  },
  // a bottle of scent and orchids on deep blue
  scent(c, x, y, a, b) {
    ground(c, x, y, a, b, ['#0c1c3c', '#1f3f78', '#6f7fc0', '#e7c7d8']);
    const X = (u) => x + a * u,
      Y = (v) => y + b * 0.5 + a * v;
    c.fillStyle = '#f0d9a0';
    c.fillRect(X(0.41), Y(-0.36), a * 0.18, a * 0.26);
    const g = c.createLinearGradient(X(0.2), 0, X(0.8), 0);
    ['#e9a75a', '#ffe9bd', '#f2bd6c', '#fff3d8', '#d98f45'].forEach((s, i) => g.addColorStop(i / 4, s));
    c.fillStyle = g;
    line(c, [[X(0.28), Y(-0.08)], [X(0.72), Y(-0.08)], [X(0.82), Y(0.06)], [X(0.82), Y(1.02)], [X(0.18), Y(1.02)], [X(0.18), Y(0.06)]]); // prettier-ignore
    c.fill();
    c.fillStyle = '#fffaf0';
    c.fillRect(X(0.3), Y(0.36), a * 0.4, a * 0.3);
    name(c, 'KHWAN', X(0.5), Y(0.56), a * 0.32, a * 0.1, '#33261a');
    for (const [u, v, s] of [
      [0.14, 1.12, 0.3],
      [0.8, 1.24, 0.36],
      [0.46, 1.5, 0.3],
      [0.9, -0.5, 0.22],
      [0.12, -0.75, 0.26],
    ]) {
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * 6.283 - 1.57;
        c.fillStyle = i % 2 ? '#e0a0d0' : '#f3cbe4';
        c.beginPath();
        c.ellipse(X(u) + Math.cos(t) * a * s * 0.42, Y(v) + Math.sin(t) * a * s * 0.42, a * s * 0.42, a * s * 0.27, t, 0, 7);
        c.fill();
      }
      c.fillStyle = '#a02a7c';
      c.beginPath();
      c.arc(X(u), Y(v), a * s * 0.16, 0, 7);
      c.fill();
    }
    name(c, 'KHWAN', x + a / 2, y + b * 0.1, a * 0.82, a * 0.2, '#f4dfae');
    name(c, 'กลิ่นแรกของวัน', x + a / 2, y + b * 0.155, a * 0.66, a * 0.1, '#e8dcf4');
    name(c, 'EAU DE NUIT', x + a / 2, y + b * 0.95, a * 0.6, a * 0.1, '#1a2850');
  },
  // a wrist watch, big and round
  watch(c, x, y, a, b) {
    ground(c, x, y, a, b, ['#f0ede6', '#cfd4d2', '#8fa3a4']);
    const X = x + a / 2,
      Y = y + b * 0.5,
      r = Math.min(a * 0.4, b * 0.24);
    c.fillStyle = '#5a3b26';
    c.fillRect(X - r * 0.5, y + b * 0.14, r, b * 0.72);
    for (const [q, s] of [[1.12, '#c8a45c'], [1.02, '#f0dba4'], [0.94, '#12344a']]) ((c.fillStyle = s), c.beginPath(), c.arc(X, Y, r * q, 0, 7), c.fill()); // prettier-ignore
    c.strokeStyle = '#f4efe0';
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * 6.283;
      c.lineWidth = r * (i % 3 ? 0.03 : 0.07);
      line(c, [[X + Math.cos(t) * r * 0.72, Y + Math.sin(t) * r * 0.72], [X + Math.cos(t) * r * 0.86, Y + Math.sin(t) * r * 0.86]], false); // prettier-ignore
      c.stroke();
    }
    c.lineWidth = r * 0.07;
    line(c, [[X - r * 0.42, Y - r * 0.26], [X, Y], [X + r * 0.36, Y - r * 0.56]], false); // prettier-ignore
    c.stroke();
    name(c, 'OSTREVA', X, y + b * 0.09, a * 0.8, Math.min(a * 0.16, b * 0.08), '#25343a');
    name(c, 'เวลาเป็นของคุณ', X, y + b * 0.95, a * 0.7, Math.min(a * 0.1, b * 0.06), '#16262c');
  },
  // two trainers in mid air over hot colours
  street(c, x, y, a, b) {
    ground(c, x, y, a, b, ['#ff5a36', '#ff9a2c', '#ffd23c']);
    c.fillStyle = '#1a1030';
    for (let i = 0; i < 7; i++) c.fillRect(x + a * (0.05 + i * 0.14), y + b * (0.2 + 0.05 * ((i * 3) % 5)), a * 0.05, b * 0.6);
    const shoe = (u, v, s, t, col) => {
      c.save();
      c.translate(x + a * u, y + b * v);
      c.rotate(t);
      c.scale(s, s);
      c.fillStyle = col;
      line(c, [[-0.5, -0.3], [-0.2, -0.34], [-0.05, -0.18, 0.2, -0.04, 0.46, 0.02], [0.56, 0.06, 0.56, 0.14, 0.52, 0.16], [-0.52, 0.16]]); // prettier-ignore
      c.fill();
      c.fillStyle = '#ffffff';
      line(c, [
        [-0.54, 0.14],
        [0.54, 0.14],
        [0.52, 0.25],
        [-0.52, 0.25],
      ]);
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 0.03;
      for (let i = 0; i < 4; i++) line(c, [[-0.16 + i * 0.11, -0.22 + i * 0.06], [-0.24 + i * 0.11, -0.08 + i * 0.05]], false), c.stroke(); // prettier-ignore
      c.restore();
    };
    const s = Math.min(a * 0.8, b * 0.5);
    shoe(0.46, 0.4, s, -0.35, '#2f6fe0');
    shoe(0.56, 0.68, s, 0.18, '#e02a6a');
    name(c, 'วิ่งเลย', x + a / 2, y + b * 0.14, a * 0.7, Math.min(a * 0.18, b * 0.12), '#1a1030');
    name(c, 'KRATAI RUN', x + a / 2, y + b * 0.93, a * 0.8, Math.min(a * 0.14, b * 0.1), '#1a1030');
  },
  // film night: moon, river, long-tailed boat
  film(c, x, y, a, b) {
    ground(c, x, y, a, b, ['#120a2a', '#4a1f5e', '#e0563e', '#ffc46a']);
    c.fillStyle = '#fff0c4';
    c.beginPath();
    c.arc(x + a * 0.66, y + b * 0.36, Math.min(a, b) * 0.2, 0, 7);
    c.fill();
    c.fillStyle = '#1c0d2c';
    line(c, [[x, y + b * 0.62], [x + a * 0.2, y + b * 0.5], [x + a * 0.34, y + b * 0.6], [x + a * 0.55, y + b * 0.52], [x + a * 0.8, y + b * 0.62], [x + a, y + b * 0.55], [x + a, y + b * 0.7], [x, y + b * 0.7]]); // prettier-ignore
    c.fill();
    c.fillStyle = 'rgba(255,214,140,.55)';
    for (let i = 0; i < 9; i++)
      c.fillRect(x + a * (0.5 + 0.03 * ((i * 5) % 4)), y + b * (0.71 + i * 0.022), a * (0.3 - i * 0.02), b * 0.007);
    c.fillStyle = '#0c0616';
    line(c, [[x + a * 0.12, y + b * 0.78], [x + a * 0.2, y + b * 0.84, x + a * 0.5, y + b * 0.84, x + a * 0.66, y + b * 0.72], [x + a * 0.6, y + b * 0.84, x + a * 0.5, y + b * 0.88, x + a * 0.2, y + b * 0.88]].map((p) => p)); // prettier-ignore
    c.fill();
    name(c, 'คลองคืนจันทร์', x + a / 2, y + b * 0.17, a * 0.84, Math.min(a * 0.16, b * 0.15), '#ffe6b0');
    name(c, 'MOON OVER THE KLONG', x + a / 2, y + b * 0.955, a * 0.8, Math.min(a * 0.1, b * 0.07), '#ffe6b0');
  },
};
const IDS = Object.keys(DRAW);
// what k.sign() needs besides place and size
export const poster = (id) => ({ text: id, seed: 900 + IDS.indexOf(id), style: 'lightbox', color: '#ffffff', bg: '#101010', draw: DRAW[id] }); // prettier-ignore
