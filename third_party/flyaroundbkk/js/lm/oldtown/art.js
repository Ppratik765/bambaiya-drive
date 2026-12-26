// Ornament sheets: carved scrolls, lacquer, lotus petals, a frieze of figures. Drawn once on a canvas as height maps; the shader (mat.js) turns them
// into relief, gold and glass. Eight square layers that repeat in both directions; red = height, green = what the gold or the solid part covers.
import * as THREE from 'three';
const S = 512,
  PI = Math.PI;
export const SHEET = { gable: 0, scroll: 1, lacquer: 2, lotus: 3, frieze: 4, flower: 5, chinese: 6, fret: 7 };
const grey = (k) => `rgb(${k | 0},${k > 40 ? 255 : 0},0)`;
// a rounded bead along a path: strokes that get thinner and lighter
function bead(c, path, w, lo = 90, hi = 250, n = 5) {
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    c.lineWidth = w * (1 - (i / n) ** 1.5);
    c.strokeStyle = grey(lo + ((hi - lo) * i) / (n - 1));
    c.beginPath();
    path(c);
    c.stroke();
  }
}
// one flame leaf from (x, y) in direction a, its tip curling to side d
function flame(c, x, y, a, l, d = 1, lo = 80, hi = 255) {
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.24;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(l, l * d);
    c.translate(0.42, 0);
    c.scale(k, k);
    c.translate(-0.42, 0);
    c.fillStyle = grey(lo + ((hi - lo) * i) / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(0.12, 0.36, 0.55, 0.38, 0.72, 0.1);
    c.bezierCurveTo(0.82, -0.02, 0.98, 0.02, 1.04, 0.2);
    c.bezierCurveTo(1.06, -0.16, 0.8, -0.3, 0.56, -0.24);
    c.bezierCurveTo(0.32, -0.2, 0.12, -0.18, 0, 0);
    c.fill();
    c.restore();
  }
}
// a curling stem with flames on its outer side
function scroll(c, x, y, r, a0, dir, turns = 1.35, leaf = 0.55) {
  const P = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      a = a0 + dir * t * turns * 2 * PI,
      q = r * Math.pow(1 - t, 0.75) + r * 0.05;
    P.push([x + Math.cos(a) * q, y + Math.sin(a) * q, a, q]);
  }
  for (let i = 0; i < 34; i += 4) {
    const [px, py, a, q] = P[i];
    flame(c, px, py, a + dir * 0.75, q * leaf + r * 0.09, -dir);
  }
  bead(c, (k) => P.forEach((p, i) => (i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1]))), r * 0.13);
  disc(c, x, y, r * 0.17);
}
function disc(c, x, y, r, lo = 90, hi = 255) {
  for (let i = 0; i < 5; i++) {
    c.fillStyle = grey(lo + ((hi - lo) * i) / 4);
    c.beginPath();
    c.arc(x, y, r * (1 - i * 0.19), 0, 7);
    c.fill();
  }
}
function rosette(c, x, y, r, n = 8, a0 = 0) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * 2 * PI;
    petal(c, x, y, a, r, (r * 2.6) / n);
  }
  disc(c, x, y, r * 0.3);
}
function petal(c, x, y, a, l, w, lo = 80, hi = 250) {
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.2;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = grey(lo + ((hi - lo) * i) / 3);
    c.beginPath();
    c.moveTo(l * 0.12 * i, 0);
    c.quadraticCurveTo(l * 0.5, w * k, l * (1 - i * 0.05), 0);
    c.quadraticCurveTo(l * 0.5, -w * k, l * 0.12 * i, 0);
    c.fill();
    c.restore();
  }
}
// draws again at the wrapped places, so that a sheet repeats
const wrap = (f, xs = [-S, 0, S], ys = [0]) => xs.forEach((x) => ys.forEach((y) => f(x, y)));
const draw = [
  // gable: the triangle fills the sheet, its tip in the middle of the top edge
  (c) => {
    for (const s of [1, -1]) {
      c.save();
      c.translate(S / 2, 0);
      c.scale(s, 1);
      scroll(c, 74, 418, 58, PI * 0.9, 1);
      scroll(c, 168, 452, 44, PI * 1.05, 1);
      scroll(c, 226, 482, 25, PI, 1, 1.2);
      scroll(c, 64, 296, 42, PI * 0.85, 1);
      scroll(c, 118, 356, 28, PI, 1, 1.2);
      scroll(c, 40, 196, 28, PI * 0.8, 1, 1.2);
      for (let i = 0; i < 11; i++) flame(c, 18 + i * 21, 78 + i * 39, 1.15, 26, -1);
      c.restore();
    }
    // the figure in the middle: a lotus throne and a flaming halo
    for (let i = 0; i < 13; i++) flame(c, 256, 330, -PI / 2 + (i - 6) * 0.42, 92 - Math.abs(i - 6) * 5, i < 6 ? 1 : -1, 70, 200);
    disc(c, 256, 322, 46, 60, 160);
    rosette(c, 256, 322, 40, 12);
    for (let i = 0; i < 7; i++) petal(c, 256, 420, -PI / 2 + (i - 3) * 0.34, 62, 13);
    flame(c, 250, 150, -PI / 2, 74, 1);
    flame(c, 262, 150, -PI / 2, 74, -1);
    disc(c, 256, 156, 13);
    bead(c, (k) => (k.moveTo(6, 500), k.lineTo(506, 500)), 16);
  },
  // running scroll
  (c) => {
    wrap((x) => {
      for (let i = 0; i < 4; i++)
        scroll(c, x + 64 + i * 128, 256 + (i % 2 ? 62 : -62), 88, i % 2 ? -PI * 0.62 : PI * 0.62, i % 2 ? 1 : -1, 1.3);
      for (let i = 0; i < 8; i++) petal(c, x + 32 + i * 64, 36, PI / 2, 44, 20);
      for (let i = 0; i < 8; i++) petal(c, x + 32 + i * 64, 476, -PI / 2, 44, 20);
    });
    for (const y of [18, 494, 84, 428]) bead(c, (k) => (k.moveTo(-20, y), k.lineTo(S + 20, y)), 13);
  },
  // gold on lacquer: lozenges with a flower in each
  (c) => {
    wrap(
      (x, y) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            const q = x + 64 + i * 128,
              p = y + 64 + j * 128;
            rosette(c, q, p, 40, 8);
            disc(c, q - 64, p - 64, 13);
            for (let k = 0; k < 4; k++) flame(c, q - 64, p - 64, k * (PI / 2) + 0.2, 40, 1, 90, 210);
          }
        bead(c, (k) => {
          for (let i = -4; i < 9; i++) {
            k.moveTo(x + i * 128, y);
            k.lineTo(x + i * 128 + S, y + S);
            k.moveTo(x + i * 128, y);
            k.lineTo(x + i * 128 - S, y + S);
          }
        }, 5, 120, 230, 3); // prettier-ignore
      },
      [0],
    );
  },
  // two rows of lotus petals, tips up
  (c) => {
    wrap((x) => {
      for (let i = 0; i < 9; i++) petal(c, x - 32 + i * 64, 470, -PI / 2, 400, 46, 60, 190);
      for (let i = 0; i < 8; i++) {
        petal(c, x + 32 + i * 64, 500, -PI / 2, 350, 50, 90, 250);
        petal(c, x + 32 + i * 64, 470, -PI / 2, 190, 22, 60, 170);
      }
    });
    bead(c, (k) => (k.moveTo(-20, 490), k.lineTo(S + 20, 490)), 34);
    bead(c, (k) => (k.moveTo(-20, 34), k.lineTo(S + 20, 34)), 30);
  },
  // people at work and on the march, shoulder to shoulder
  (c) => {
    const man = (x, y, h, r) => {
      const l = 0.2 + r() * 0.35,
        q = r() < 0.5 ? -1 : 1,
        a = r() * 1.6 - 0.2;
      const leg = h * 0.46,
        hip = y - leg,
        sh = hip - h * 0.34;
      for (const s of [1, -1]) bead(c, (k) => (k.moveTo(x, hip), k.lineTo(x + s * h * l * 0.42, hip + leg * 0.5), k.lineTo(x + s * h * l * 0.5 - q * 6, y)), h * 0.1, 70, 210); // prettier-ignore
      bead(c, (k) => (k.moveTo(x, hip), k.lineTo(x + q * h * 0.04, sh)), h * 0.19, 80, 235);
      bead(c, (k) => (k.moveTo(x + q * h * 0.02, sh), k.lineTo(x + q * h * 0.2, sh + h * (0.16 - a * 0.1)), k.lineTo(x + q * h * 0.32, sh - h * a * 0.16)), h * 0.065, 90, 245); // prettier-ignore
      bead(c, (k) => (k.moveTo(x - q * h * 0.04, sh), k.lineTo(x - q * h * 0.16, sh + h * 0.2), k.lineTo(x + q * h * 0.05, sh + h * 0.26)), h * 0.065, 90, 245); // prettier-ignore
      if (r() < 0.5)
        bead(
          c,
          (k) => (k.moveTo(x + q * h * 0.32, sh + h * 0.55), k.lineTo(x + q * h * 0.32, sh - h * 0.42)),
          h * 0.035,
          80,
          220,
        );
      disc(c, x + q * h * 0.05, sh - h * 0.13, h * 0.085, 90, 255);
      if (r() < 0.5)
        bead(c, (k) => (k.moveTo(x - h * 0.06, sh - h * 0.17), k.lineTo(x + h * 0.15, sh - h * 0.17)), h * 0.05, 120, 240);
    };
    const row = (n, y, h, seed) =>
      wrap((x) => {
        let s = seed;
        const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < n; i++)
          man(x + ((i + 0.5) / n) * S + (r() - 0.5) * 20, y + (r() - 0.5) * 14, h * (0.92 + r() * 0.14), r);
      });
    row(7, 440, 330, 991);
    row(6, 486, 390, 4711);
    bead(c, (k) => (k.moveTo(-20, 500), k.lineTo(S + 20, 500)), 24);
  },
  // porcelain flowers set in plaster
  (c) => {
    wrap(
      (x, y) => {
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            const q = x + 128 + i * 256,
              p = y + 128 + j * 256;
            rosette(c, q, p, 100, 8, 0.2);
            rosette(c, q, p, 56, 8, 0.6);
            for (let k = 0; k < 4; k++) petal(c, q + 128, p + 128, k * (PI / 2) + PI / 4, 78, 26);
            disc(c, q + 128, p + 128, 22);
            disc(c, q + 128, p, 14);
            disc(c, q, p + 128, 14);
          }
      },
      [-S, 0],
      [-S, 0],
    );
  },
  // Chinese stone: a fret above, clouds below
  (c) => {
    wrap((x) => {
      for (let i = 0; i < 4; i++)
        bead(
          c,
          (k) => {
            const q = x + i * 128;
            [[8, 150], [8, 30], [108, 30], [108, 126], [36, 126], [36, 62], [76, 62], [76, 94]].forEach(([a, b], j) => (j ? k.lineTo(q + a, b) : k.moveTo(q + a, b))); // prettier-ignore
          },
          16,
        );
      for (let i = 0; i < 6; i++) scroll(c, x + 44 + i * 86, 300 + (i % 3) * 56, 46, i * 1.7, i % 2 ? 1 : -1, 1.5, 0.3);
    });
    for (const y of [180, 200, 492]) bead(c, (k) => (k.moveTo(-20, y), k.lineTo(S + 20, y)), 14);
  },
  // pierced railing: crossed bars, solid where green
  (c) => {
    wrap(
      (x, y) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            const q = x + 64 + i * 128,
              p = y + 64 + j * 128;
            bead(c, (k) => k.rect(q - 34, p - 34, 68, 68), 17, 120, 250, 4);
            bead(c, (k) => (k.moveTo(q - 64, p), k.lineTo(q - 34, p), k.moveTo(q + 34, p), k.lineTo(q + 64, p), k.moveTo(q, p - 64), k.lineTo(q, p - 34), k.moveTo(q, p + 34), k.lineTo(q, p + 64)), 15, 120, 250, 4); // prettier-ignore
          }
      },
      [0],
    );
    for (const y of [0, S]) bead(c, (k) => (k.moveTo(-20, y), k.lineTo(S + 20, y)), 44);
  },
];
// draws one sheet per call of its iterator, then hands the texture to `done`
export function* sheets(done) {
  const n = draw.length,
    out = new Uint8Array(S * S * n * 2),
    el = document.createElement('canvas');
  el.width = el.height = S;
  const c = el.getContext('2d', { willReadFrequently: true });
  for (let k = 0; k < n; k++) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = '#000';
    c.fillRect(0, 0, S, S);
    draw[k](c);
    const d = c.getImageData(0, 0, S, S).data,
      o = k * S * S * 2;
    // rows run upwards in the texture
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = ((S - 1 - y) * S + x) * 4,
          j = o + (y * S + x) * 2;
        out[j] = d[i];
        out[j + 1] = d[i + 1];
      }
    yield;
  }
  const t = new THREE.DataArrayTexture(out, S, S, n);
  t.format = THREE.RGFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  done(t);
}
