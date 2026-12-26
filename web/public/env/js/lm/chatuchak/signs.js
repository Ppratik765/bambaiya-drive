// The sheet of signs: two columns of 32 lines. Names of the places in plain letters, the numbers of the sections, and invented stalls.
import * as THREE from 'three';
import { spent } from '../../hooks.js';
const F = "Kanit, Loma, 'Noto Sans Thai', 'Leelawadee UI', Thonburi, sans-serif";
// Thai, English, board, letters, width of the board to its height
const NAMES = [
  ['ตลาดนัดจตุจักร', 'CHATUCHAK MARKET', '#1f5f56', '#fff6dc', 9],
  ['จตุจักร พลาซ่า', 'CHATUCHAK PLAZA', '#3f6b3e', '#fffbe8', 10],
  ['เจเจ มอลล์', 'JJ MALL', '#f3efe4', '#a02c22', 7],
  ['', 'MIXT CHATUCHAK', '#2a2623', '#f4ead2', 9],
  ['ตลาด อ.ต.ก.', 'OR TOR KOR MARKET', '#e9efe9', '#1d6b4c', 11],
  ['ตลาดปลาสวยงาม', 'FISH MARKET', '#1d4f7a', '#ffffff', 10],
  ['เจเจ เอาท์เล็ต', 'JJ OUTLET', '#efe9dc', '#23406b', 8],
  ['สถานีกำแพงเพชร', 'KAMPHAENG PHET', '#1c3f94', '#ffffff', 9],
  ...Array.from({ length: 27 }, (_, i) => ['โครงการ ' + (i + 1), 'SECTION ' + (i + 1), ['#1d5c8c', '#a4382a', '#2f6b3a', '#6a4a8a', '#b0701c'][i % 5], '#ffffff', 6]), // prettier-ignore
  ['เสื้อยืด มือสอง', 'VINTAGE TEES', '#201d1b', '#f2c14a', 6],
  ['กระเป๋าผ้า ป้าแมว', 'CANVAS BAGS', '#e9dcc0', '#7a2d1c', 6],
  ['รองเท้าหนัง ช่างหนุ่ม', 'LEATHER SHOES', '#4a2a18', '#f4dcb0', 6],
  ['น้ำมะพร้าว เย็นๆ', 'COCONUT', '#e8f3dc', '#2d6b34', 6],
  ['ผ้าทอ บ้านดอย', 'HILL TEXTILES', '#7a1f2e', '#f7d9a0', 6],
  ['เซรามิก ดินเผา', 'CERAMICS', '#d8e3e6', '#274a5c', 6],
  ['ของแต่งบ้าน', 'HOME DECOR', '#f4efe6', '#35302a', 6],
  ['เครื่องเงิน', 'SILVER', '#17222e', '#dfe6ea', 6],
  ['ยีนส์ เก่าเก็บ', 'OLD DENIM', '#22355c', '#ffffff', 6],
  ['ไม้ประดับ สวนลุงพร', 'PLANTS', '#2c5a2a', '#f3f6d8', 6],
  ['สบู่ สมุนไพร', 'HERBAL SOAP', '#efe3ee', '#6a3a6a', 6],
  ['ก๋วยเตี๋ยว เจ๊ติ๋ม', 'NOODLES', '#c0301e', '#fff2c8', 6],
  ['หนังสือเก่า', 'USED BOOKS', '#e6d3a8', '#3a2412', 6],
  ['ผลไม้อบแห้ง', 'DRIED FRUIT', '#f0a92c', '#5a1f10', 6],
  ['เสื้อผ้าเด็ก', 'KIDS WEAR', '#f7c8d4', '#b02a5c', 6],
  ['โปสการ์ด งานศิลป์', 'ART & PRINTS', '#fbfaf5', '#c0392b', 6],
  ['โคมไฟ', 'LAMPS', '#2a2320', '#ffcf6a', 6],
  ['หมวก แว่นตา', 'HATS', '#f3d34a', '#222222', 6],
  ['ข้าวเหนียวหมูปิ้ง', 'GRILLED PORK', '#f2ead8', '#b3341c', 6],
  ['ร่ม กระเป๋า', 'UMBRELLAS', '#2a7f86', '#ffffff', 6],
  ['ตุ๊กตา ของขวัญ', 'GIFTS', '#e85a78', '#ffffff', 6],
  ['เทียนหอม', 'CANDLES', '#efe7da', '#6a4a36', 6],
  ['กางเกงช้าง', 'ELEPHANT PANTS', '#5a2f7a', '#ffe08a', 6],
  ['ชาเย็น กาแฟโบราณ', 'THAI TEA', '#a3561c', '#fff0d2', 6],
  ['นาฬิกาเก่า', 'OLD CLOCKS', '#30281e', '#e4c98a', 6],
  ['เฟอร์นิเจอร์ไม้', 'WOODWORK', '#6b4526', '#fbe9c8', 6],
  ['ห้องน้ำ', 'TOILETS', '#1d4fa0', '#ffffff', 6],
  ['ทางออก', 'EXIT', '#1d7a3c', '#ffffff', 6],
  ['จุดนัดพบ หอนาฬิกา', 'CLOCK TOWER', '#fff8e4', '#8a4a1c', 7],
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
