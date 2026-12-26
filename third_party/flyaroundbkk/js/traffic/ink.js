// Everything written on vehicles, on one small sheet: plate characters, taxi doors, destination boards, lorry flanks, delivery boxes.
// All names are invented. Sixteen by sixteen cells of 64 pixels; one channel, how much ink there is.
import * as THREE from 'three';
import { word } from '../words.js';
const N = 1024,
  C = 64;
// [column, row, cells across, text, weight, style]
const LINES = [
  ...'0123456789ABCDEF'.split('').map((t, i) => [i, 0, 1, t, 600]),
  ...'GHJKLMNPRSTUVWXY'.split('').map((t, i) => [i, 1, 1, t, 600]),
  [0, 2, 8, 'MH-01 मुंबई', 500],
  [8, 2, 8, 'KAALI-PEELI', 700],
  [0, 3, 3, 'खाली', 700],
  [3, 3, 5, 'MH-02', 500],
  [8, 3, 8, 'MAX 60 KM/H', 500],
  // fictional cab doors; fictional phone numbers only
  [0, 4, 8, 'सागर कॅब सेवा', 600],
  [8, 4, 8, 'पश्चिम टॅक्सी', 600],
  [0, 5, 8, 'दक्षिण मुंबई मीटर कॅब', 600],
  [8, 5, 8, '022-5550-0148', 500],
  // destination boards
  [0, 6, 8, 'कुलाबा - दादर', 500],
  [8, 6, 8, 'चर्चगेट - वरळी', 500],
  [0, 7, 8, 'फोर्ट - लोअर परेल', 500],
  [8, 7, 8, 'गिरगाव - महालक्ष्मी', 500],
  // buses and coaches
  [0, 8, 8, 'शहर बस सेवा', 500],
  [8, 8, 8, 'इलेक्ट्रिक बस सेवा', 500],
  [0, 9, 8, 'कोकण किनारा टूर्स', 700],
  [8, 9, 8, 'सह्याद्री ट्रॅव्हल्स', 700],
  // lorries and pickups
  [0, 10, 8, 'डेक्कन ट्रान्सपोर्ट', 700],
  [8, 10, 8, 'वेग पार्सल सेवा', 700],
  [0, 11, 8, 'बर्फ आणि शीतपेय', 700],
  [8, 11, 8, 'बाजार - बंदर - स्थानक', 600],
  // delivery boxes and vests
  [0, 12, 5, 'झटपट', 800],
  [5, 12, 5, 'डिलिव्हरी', 800],
  [10, 12, 6, 'ताजे गरम', 800],
  [0, 13, 8, 'चाय-नाश्ता सेवा', 600],
  [8, 13, 8, 'फळ भाजी घरपोच', 600],
  [0, 14, 4, 'TAXI', 700],
];
let tex = null;
function paint(g) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  for (const [x, y, w, said, k] of LINES) {
    const t = word(said);
    const W = w * C;
    let s = w === 1 ? 62 : 46;
    g.font = `${k} ${s}px "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif`;
    const m = g.measureText(t).width;
    g.save();
    g.beginPath();
    g.rect(x * C, y * C, W, C);
    g.clip();
    g.translate((x + w / 2) * C, y * C + (w === 1 ? 53 : 46));
    if (m > W - 10) g.scale((W - 10) / m, 1);
    g.fillText(t, 0, 0);
    g.restore();
  }
}
export function sheet() {
  if (tex) return tex;
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }),
    g = c.getContext('2d', { willReadFrequently: true }),
    one = new Uint8Array(N * N);
  const read = () => {
    paint(g);
    const d = g.getImageData(0, 0, N, N).data;
    // upside down, so that the sheet's rows count upwards like texture coordinates
    for (let y = 0; y < N; y++) for (let x = 0, o = (N - 1 - y) * N, i = y * N * 4; x < N; x++) one[o + x] = d[i + x * 4];
  };
  tex = new THREE.DataTexture(one, N, N, THREE.RedFormat);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  const ready = () => {
    read();
    tex.needsUpdate = true;
  };
  ready();
  // once more when the lettering has arrived
  if (document.fonts?.load)
    Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 48px "Noto Sans Devanagari"`, 'मुंबई MH12')))
      .then(ready)
      .catch(() => {});
  return tex;
}
// where a line lies on the sheet: x, y of its foot, width, height, all 0..1
export const cell = (x, y, w = 1, h = 1) => [x / 16, 1 - (y + h) / 16, w / 16, h / 16];
