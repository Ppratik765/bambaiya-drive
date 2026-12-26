// The sheet of signs: two columns of 32 lines. Names of the places in plain letters, the numbers of the sections, and invented stalls.
import * as THREE from 'three';
import { spent } from '../../hooks.js';
const F = "Noto Sans Devanagari, Noto Sans Devanagari, 'Noto Sans Devanagari', 'Noto Sans Devanagari', Noto Sans Devanagari, sans-serif";
// Thai, English, board, letters, width of the board to its height
const NAMES = [
  ['', 'CHATUCHAK MARKET', '#1f5f56', '#fff6dc', 9],
  [' ', 'CHATUCHAK PLAZA', '#3f6b3e', '#fffbe8', 10],
  [' ', 'JJ MALL', '#f3efe4', '#a02c22', 7],
  ['', 'MIXT CHATUCHAK', '#2a2623', '#f4ead2', 9],
  [' ...', 'OR TOR KOR MARKET', '#e9efe9', '#1d6b4c', 11],
  ['', 'FISH MARKET', '#1d4f7a', '#ffffff', 10],
  [' ', 'JJ OUTLET', '#efe9dc', '#23406b', 8],
  ['', 'KAMPHAENG PHET', '#1c3f94', '#ffffff', 9],
  ...Array.from({ length: 27 }, (_, i) => [' ' + (i + 1), 'SECTION ' + (i + 1), ['#1d5c8c', '#a4382a', '#2f6b3a', '#6a4a8a', '#b0701c'][i % 5], '#ffffff', 6]), // prettier-ignore
  [' ', 'VINTAGE TEES', '#201d1b', '#f2c14a', 6],
  [' ', 'CANVAS BAGS', '#e9dcc0', '#7a2d1c', 6],
  [' ', 'LEATHER SHOES', '#4a2a18', '#f4dcb0', 6],
  [' ', 'COCONUT', '#e8f3dc', '#2d6b34', 6],
  [' ', 'HILL TEXTILES', '#7a1f2e', '#f7d9a0', 6],
  [' ', 'CERAMICS', '#d8e3e6', '#274a5c', 6],
  ['', 'HOME DECOR', '#f4efe6', '#35302a', 6],
  ['', 'SILVER', '#17222e', '#dfe6ea', 6],
  [' ', 'OLD DENIM', '#22355c', '#ffffff', 6],
  [' ', 'PLANTS', '#2c5a2a', '#f3f6d8', 6],
  [' ', 'HERBAL SOAP', '#efe3ee', '#6a3a6a', 6],
  [' ', 'NOODLES', '#c0301e', '#fff2c8', 6],
  ['', 'USED BOOKS', '#e6d3a8', '#3a2412', 6],
  ['', 'DRIED FRUIT', '#f0a92c', '#5a1f10', 6],
  ['', 'KIDS WEAR', '#f7c8d4', '#b02a5c', 6],
  [' ', 'ART & PRINTS', '#fbfaf5', '#c0392b', 6],
  ['', 'LAMPS', '#2a2320', '#ffcf6a', 6],
  [' ', 'HATS', '#f3d34a', '#222222', 6],
  ['', 'GRILLED PORK', '#f2ead8', '#b3341c', 6],
  [' ', 'UMBRELLAS', '#2a7f86', '#ffffff', 6],
  [' ', 'GIFTS', '#e85a78', '#ffffff', 6],
  ['', 'CANDLES', '#efe7da', '#6a4a36', 6],
  ['', 'ELEPHANT PANTS', '#5a2f7a', '#ffe08a', 6],
  [' ', 'THAI TEA', '#a3561c', '#fff0d2', 6],
  ['', 'OLD CLOCKS', '#30281e', '#e4c98a', 6],
  ['', 'WOODWORK', '#6b4526', '#fbe9c8', 6],
  ['', 'TOILETS', '#1d4fa0', '#ffffff', 6],
  ['', 'EXIT', '#1d7a3c', '#ffffff', 6],
  [' ', 'CLOCK TOWER', '#fff8e4', '#8a4a1c', 7],
]; // prettier-ignore
export const PLACE = { market: 0, plaza: 1, mall: 2, mixt: 3, otk: 4, fish: 5, outlet: 6, mrt: 7, section: 8, stall: 35, stalls: 26, exit: 62, tower: 63 }; // prettier-ignore
export const wide = (i) => NAMES[i][4];
function* paintAll(c, W, H) {
  for (let i = 0; i < NAMES.length; i++) {
    const [th, en, bg, fg, a] = NAMES[i],
      w = H * a; // drawn in true proportion, squeezed into its line
    c.setTransform(W / w, 0, 0, 1, i >= 32 ? W : 0, (i % 32) * H);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, H);
    c.fillStyle = fg;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    const put = (t, x, s, room, wgt) => {
      c.font = `${wgt} ${s}px ${F}`;
      const k = Math.min(1, room / c.measureText(t).width);
      c.save();
      c.translate(x, H * 0.54);
      c.scale(k, 1);
      c.fillText(t, 0, 0);
      c.restore();
    };
    if (th) {
      put(th, w * 0.27, H * 0.62, w * 0.46, 600);
      put(en, w * 0.74, H * 0.5, w * 0.44, 500);
    } else put(en, w / 2, H * 0.7, w * 0.9, 600);
    if (i % 3 === 2) yield;
  }
}
export function* sheet(slot, aniso = 8) {
  const W = 1024,
    H = 64,
    cv = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 32 }),
    it = paintAll(cv.getContext('2d'), W, H);
  while (!it.next().done) yield;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = aniso;
  slot.value = spent(t);
}
