// Every sign, poster and shop board of the street furniture, drawn on one sheet. All businesses and films are invented.
import * as THREE from 'three';
import { word } from '../words.js';
import { spent } from '../hooks.js';
const W = 2048,
  H = 1024;
// blocks of equal cells: x, y, width, height, cells per row, count
export const SHEET = {
  guide: [0, 0, 512, 192, 4, 8], // overhead direction signs
  plate: [0, 384, 128, 128, 16, 16], // traffic signs
  poster: [0, 512, 160, 320, 8, 8],
  board: [0, 832, 128, 192, 8, 8], // A-boards
  stall: [1280, 512, 256, 80, 2, 8], // food carts
  name: [1024, 832, 256, 64, 4, 12], // soi names
  route: [1792, 512, 256, 320, 1, 1],
};
// the same table for shaders: rect(block, i) -> x, y, width, height in texture coordinates (y up)
export const SHEET_GLSL = `
vec4 sheet(int b, float i) {
  vec4 r = b == 0 ? vec4(0., 0., 512., 192.) : b == 1 ? vec4(0., 384., 128., 128.) : b == 2 ? vec4(0., 512., 160., 320.) : b == 3 ? vec4(0., 832., 128., 192.)
         : b == 4 ? vec4(1280., 512., 256., 80.) : b == 5 ? vec4(1024., 832., 256., 64.) : vec4(1792., 512., 256., 320.);
  vec2 n = b == 0 ? vec2(4., 8.) : b == 1 ? vec2(16., 16.) : b == 2 ? vec2(8., 8.) : b == 3 ? vec2(8., 8.) : b == 4 ? vec2(2., 8.) : b == 5 ? vec2(4., 12.) : vec2(1.);
  i = mod(i, n.y);
  vec2 o = r.xy + vec2(mod(i, n.x), floor(i / n.x)) * r.zw + 1.;
  return vec4(o.x / 2048., 1. - (o.y + r.w - 2.) / 1024., (r.z - 2.) / 2048., (r.w - 2.) / 1024.);
}
`;
const FONT = 'Kanit, "Noto Sans Thai", Loma, sans-serif';
const GUIDE = [
  // colour, then rows of [arrow, Thai, English]
  ['b', ['up', 'สีลม', 'Si Lom'], ['left', 'เพลินจิต', 'Phloen Chit']],
  ['g', ['up', 'ประตูน้ำ', 'Pratunam'], ['right', 'ทางด่วน', 'Expressway']],
  ['g', ['up', 'สุขุมวิท', 'Sukhumvit'], ['left', 'ประตูน้ำ', 'Pratunam']],
  ['g', ['up', 'ปทุมวัน', 'Pathum Wan'], ['left', 'สีลม', 'Si Lom']],
  ['b', ['up', 'สามย่าน', 'Sam Yan'], ['left', 'สยาม', 'Siam']],
  ['b', ['up', 'พญาไท', 'Phaya Thai'], ['left', 'ยศเส', 'Yotse']],
  ['b', ['up', 'สยาม', 'Siam'], ['right', 'จุฬาฯ', 'Chula']],
  ['b', ['up', 'ศาลาแดง', 'Sala Daeng'], ['left', 'สวนลุมพินี', 'Lumphini Park']],
];
const NAMES = [
  ['ซอยเกษมสันต์ 1', 'SOI KASEM SAN 1'],
  ['ซอยเกษมสันต์ 2', 'SOI KASEM SAN 2'],
  ['ซอยเกษมสันต์ 3', 'SOI KASEM SAN 3'],
  ['ซอยสมคิด', 'SOI SOM KHIT'],
  ['ซอยต้นสน', 'SOI TON SON'],
  ['ถนนหลังสวน', 'LANG SUAN ROAD'],
  ['ซอยร่วมฤดี', 'SOI RUAM RUEDI'],
  ['ถนนชิดลม', 'CHIT LOM ROAD'],
  ['ซอยเพชรบุรี 30', 'SOI PHETCHABURI 30'],
  ['ซอยเพชรบุรี 32', 'SOI PHETCHABURI 32'],
  ['สยามสแควร์ ซอย 5', 'SIAM SQUARE SOI 5'],
  ['สยามสแควร์ ซอย 7', 'SIAM SQUARE SOI 7'],
];
const STALLS = [
  ['ลูกชิ้นปิ้ง', '#c8261c', '#fff3c4'],
  ['ผลไม้สด', '#1c7a3a', '#fff'],
  ['ส้มตำ ไก่ย่าง', '#f2b21b', '#7a1710'],
  ['หมูปิ้ง ข้าวเหนียว', '#8d1b14', '#ffd95a'],
  ['ก๋วยเตี๋ยวเรือ', '#fff3dc', '#a3201a'],
  ['โรตี กล้วยหอม', '#1f3f8c', '#ffe27a'],
  ['น้ำส้มคั้นสด', '#ef7d14', '#fff'],
  ['ชานมเย็น', '#f7d9c2', '#6a3218'],
];
const BOARDS = [
  ['กาแฟสด', '45.-', 'เย็น ปั่น ร้อน', '#20231f', '#f4efe0'],
  ['นวดแผนไทย', '300.-', '1 HOUR', '#1f5b43', '#ffe9b0'],
  ['ข้าวมันไก่', '50.-', 'พิเศษ 60', '#d9341f', '#fff'],
  ['SALE', '-50%', 'ลดทั้งร้าน', '#c01026', '#fff'],
  ['ผัดไทย', '60.-', 'กุ้งสด', '#f3ead2', '#8f2016'],
  ['สมูทตี้', '55.-', 'MANGO • PASSION', '#f49a1d', '#fff'],
  ['HAPPY HOUR', '99.-', '16:00 - 19:00', '#171a2c', '#ff8bd0'],
  ['แลกเงิน', 'USD EUR', 'EXCHANGE', '#12448c', '#ffe14d'],
];
function draw(c) {
  const text = (t, x, y, px, w, font = 600, align = 'center') => {
      t = word(t);
      c.font = `${font} ${px}px ${FONT}`;
      c.textAlign = align;
      const m = c.measureText(t).width,
        k = Math.min(1, w / m);
      c.save();
      c.translate(x, y);
      c.scale(k, 1);
      c.fillText(t, 0, 0);
      c.restore();
    },
    box = (x, y, w, h, r) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
    },
    cell = (block, i, f) => {
      const [x, y, w, h, n] = SHEET[block];
      c.save();
      c.translate(x + (i % n) * w, y + Math.floor(i / n) * h);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      f(w, h);
      c.restore();
    },
    arrow = (x, y, s, a) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.lineWidth = s * 0.22;
      c.lineCap = 'butt';
      c.beginPath();
      c.moveTo(0, s * 0.5);
      c.lineTo(0, -s * 0.2);
      c.stroke();
      c.beginPath();
      c.moveTo(0, -s * 0.58);
      c.lineTo(s * 0.38, -s * 0.05);
      c.lineTo(-s * 0.38, -s * 0.05);
      c.fill();
      c.restore();
    };
  c.fillStyle = '#777';
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  GUIDE.forEach(([col, ...rows], i) =>
    cell('guide', i, (w, h) => {
      c.fillStyle = col === 'b' ? '#0a3f94' : '#0b6b3a';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = c.fillStyle = '#f4f6f5';
      c.lineWidth = 5;
      box(7, 7, w - 14, h - 14, 14);
      c.stroke();
      c.fillRect(20, h / 2 - 2, w - 40, 3);
      rows.forEach(([a, th, en], k) => {
        const y = h * (0.27 + 0.47 * k);
        arrow(k && a === 'right' ? w - 50 : 50, y, 62, a === 'left' ? -Math.PI / 2 : a === 'right' ? Math.PI / 2 : 0);
        const x = a === 'right' ? w / 2 - 34 : w / 2 + 34;
        text(th, x, y - 14, 46, w - 150);
        text(en, x, y + 26, 28, w - 150, 500);
      });
    }),
  );
  const disc = (r, f) => {
      c.beginPath();
      c.arc(64, 64, r, 0, 7);
      c.fillStyle = f;
      c.fill();
    },
    square = (f) => {
      c.fillStyle = f;
      box(4, 4, 120, 120, 10);
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      box(9, 9, 110, 110, 7);
      c.stroke();
      c.fillStyle = '#fff';
    };
  const PLATE = [
    () => (
      disc(62, '#c4161c'),
      disc(48, '#12439b'),
      (c.fillStyle = '#c4161c'),
      c.save(),
      c.translate(64, 64),
      c.rotate(0.785),
      c.fillRect(-52, -7, 104, 14),
      c.restore()
    ),
    () => (disc(62, '#c4161c'), disc(48, '#fff'), (c.fillStyle = '#111'), text('50', 64, 68, 66, 80, 700)),
    () => (square('#1450ad'), text('รถประจำทาง', 64, 34, 24, 104), bus(64, 80)),
    () => (square('#1450ad'), walker()),
    () => (square('#1450ad'), text('จุดจอดรถ', 64, 32, 26, 100), bus(64, 80)),
    () => (disc(62, '#12439b'), (c.strokeStyle = c.fillStyle = '#fff'), arrow(64, 66, 74, 0)),
    () => (disc(62, '#c4161c'), (c.fillStyle = '#fff'), c.fillRect(20, 52, 88, 24)),
    () => ((c.fillStyle = '#f5b916'), diamond(), (c.fillStyle = '#111'), (c.strokeStyle = '#111'), arrow(64, 66, 60, 0.6)),
    () => (disc(62, '#12439b'), (c.strokeStyle = c.fillStyle = '#fff'), arrow(64, 66, 74, -Math.PI / 2)),
    () => (square('#1450ad'), text('ห้ามจอด', 64, 42, 30, 100), text('05:00-22:00', 64, 88, 22, 100)),
    () => (
      disc(62, '#c4161c'),
      disc(48, '#fff'),
      (c.strokeStyle = c.fillStyle = '#111'),
      arrow(64, 66, 60, Math.PI / 2),
      slash()
    ),
    () => (square('#137a42'), text('สถานี', 64, 38, 34, 100), text('STATION', 64, 84, 24, 100)),
    () => (square('#1450ad'), text('P', 64, 70, 92, 90, 700)),
    () => (square('#7a4a1c'), text('พิพิธภัณฑ์', 64, 42, 26, 104), text('MUSEUM', 64, 86, 24, 100)),
    () => (disc(62, '#c4161c'), disc(48, '#fff'), (c.fillStyle = '#111'), text('3.5 t', 64, 68, 42, 80, 700)),
    () => ((c.fillStyle = '#f5b916'), diamond(), (c.fillStyle = '#111'), text('ช้าๆ', 64, 68, 40, 70, 700)),
  ];
  function diamond() {
    c.save();
    c.translate(64, 64);
    c.rotate(0.785);
    box(-43, -43, 86, 86, 8);
    c.fill();
    c.restore();
  }
  function slash() {
    c.save();
    c.translate(64, 64);
    c.rotate(0.785);
    c.fillStyle = '#c4161c';
    c.fillRect(-48, -6, 96, 12);
    c.restore();
  }
  function bus(x, y) {
    c.fillStyle = '#fff';
    box(x - 36, y - 20, 72, 36, 6);
    c.fill();
    c.fillStyle = '#1450ad';
    for (let i = 0; i < 4; i++) c.fillRect(x - 31 + i * 16, y - 14, 13, 12);
    c.fillStyle = '#fff';
    for (const u of [-20, 20]) {
      c.beginPath();
      c.arc(x + u, y + 17, 7, 0, 7);
      c.fill();
    }
  }
  function walker() {
    c.beginPath();
    c.moveTo(64, 14);
    c.lineTo(114, 108);
    c.lineTo(14, 108);
    c.fill();
    c.fillStyle = c.strokeStyle = '#111';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(65, 46, 6, 0, 7);
    c.fill();
    for (const l of [
      [64, 56, 62, 76, 52, 98],
      [62, 76, 74, 84, 78, 99],
      [64, 60, 78, 72],
      [64, 60, 52, 73],
    ]) {
      c.beginPath();
      c.moveTo(l[0], l[1]);
      for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]);
      c.stroke();
    }
  }
  PLATE.forEach((f, i) =>
    cell('plate', i, () => {
      c.fillStyle = '#8d9194';
      c.fillRect(0, 0, 128, 128);
      f();
    }),
  );
  // ---- posters ----
  const fade = (w, h, ...s) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  };
  const POSTER = [
    (w, h) => {
      fade(w, h, '#0b1230', '#3a1a55', '#d8502a');
      c.fillStyle = '#ffd38a';
      c.beginPath();
      c.arc(w / 2, 190, 42, 0, 7);
      c.fill();
      c.fillStyle = '#0a0d1c';
      c.beginPath();
      c.moveTo(0, 232);
      c.lineTo(30, 226);
      c.lineTo(44, 240);
      c.lineTo(126, 240);
      c.lineTo(150, 214);
      c.lineTo(160, 232);
      c.lineTo(160, 320);
      c.lineTo(0, 320);
      c.fill();
      c.fillStyle = '#fff1d6';
      text('เรือเที่ยวสุดท้าย', w / 2, 52, 26, 144);
      text('THE LAST FERRY', w / 2, 84, 16, 140, 500);
      text('ทุกโรงภาพยนตร์', w / 2, 292, 15, 140, 400);
    },
    (w, h) => {
      fade(w, h, '#ffcf3f', '#ff9a1f');
      for (const [x, y, r] of [
        [60, 190, 44],
        [104, 204, 40],
        [80, 150, 36],
      ]) {
        const g = c.createRadialGradient(x - 12, y - 14, 4, x, y, r);
        g.addColorStop(0, '#fff3a8');
        g.addColorStop(1, '#e77b0c');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, r * 0.8, r, 0.5, 0, 7);
        c.fill();
      }
      c.fillStyle = '#7a2508';
      text('มะม่วง', w / 2, 48, 44, 140, 700);
      text('ข้าวเหนียว', w / 2, 88, 28, 140);
      text('หน้าร้อนนี้เท่านั้น', w / 2, 282, 17, 140);
    },
    (w, h) => {
      fade(w, h, '#0c1f4a', '#0d5c8f');
      c.strokeStyle = '#7be0ff';
      c.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(w / 2, 330, 60 + i * 26, 3.6, 5.8);
        c.globalAlpha = 1 - i * 0.14;
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = '#fff';
      text('CITY NIGHT RUN', w / 2, 46, 22, 144, 700);
      text('10K', w / 2, 106, 78, 144, 700);
      text('วิ่งกลางคืน 14 ธ.ค.', w / 2, 164, 18, 144);
    },
    (w, h) => {
      c.fillStyle = '#d40f2c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      text('SALE', w / 2, 78, 62, 146, 700);
      text('70%', w / 2, 158, 78, 146, 700);
      text('ลดทั้งร้าน', w / 2, 226, 32, 146);
      text('วันนี้ - สิ้นเดือน', w / 2, 276, 17, 140, 400);
    },
    (w, h) => {
      fade(w, h, '#bfe6ee', '#eaf6ee', '#9bc7a0');
      c.fillStyle = '#33596a';
      for (let i = 0; i < 3; i++) c.fillRect(34 + i * 34, 130 - i * 26, 26, 140 + i * 26);
      c.fillStyle = '#e9f4f2';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) c.fillRect(38 + i * 34, 138 - i * 26 + j * 14, 18, 7);
      c.fillStyle = '#17323b';
      text('คอนโดติดรถไฟฟ้า', w / 2, 36, 20, 146);
      text('เริ่ม 3.9 ล้าน', w / 2, 68, 26, 146, 700);
      text('THE CANAL HOUSE', w / 2, 296, 15, 140, 500);
    },
    (w, h) => {
      fade(w, h, '#1a0f2c', '#5a1470', '#ff4fa0');
      c.fillStyle = '#6ff2ff';
      text('SYNTH', w / 2, 66, 44, 144, 700);
      text('SIAM', w / 2, 112, 44, 144, 700);
      c.fillStyle = '#ffe9f6';
      for (let i = 0; i < 16; i++) {
        const b = 14 + ((i * 37) % 90);
        c.fillRect(14 + i * 8.4, 240 - b, 5, b);
      }
      text('คอนเสิร์ตฟรี ลานหน้าห้าง', w / 2, 282, 15, 144);
    },
    (w, h) => {
      fade(w, h, '#f6efe2', '#e6d2b4');
      c.fillStyle = '#5b2f17';
      box(48, 130, 64, 92, 10);
      c.fill();
      c.fillStyle = '#e98f3c';
      box(52, 150, 56, 68, 6);
      c.fill();
      c.fillStyle = '#5b2f17';
      text('ชาไทย', w / 2, 52, 44, 144, 700);
      text('เย็นชื่นใจ แก้วละ 35', w / 2, 94, 17, 146);
      text('EST. 2519', w / 2, 270, 16, 140, 500);
    },
    (w, h) => {
      fade(w, h, '#f4f7f8', '#cfe3ea');
      c.fillStyle = '#0c5c7a';
      text('ยิ้มสวย', w / 2, 60, 42, 144, 700);
      text('ใน 1 วัน', w / 2, 104, 30, 144);
      c.lineWidth = 16;
      c.strokeStyle = '#0c9cb8';
      c.beginPath();
      c.arc(w / 2, 150, 46, 0.35, 2.8);
      c.stroke();
      text('คลินิกทันตกรรม ชั้น 3', w / 2, 274, 16, 146);
    },
  ];
  POSTER.forEach((f, i) => cell('poster', i, f));
  BOARDS.forEach(([a, b, d, bg, fg], i) =>
    cell('board', i, (w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = c.fillStyle = fg;
      c.lineWidth = 2;
      c.strokeRect(7, 7, w - 14, h - 14);
      text(a, w / 2, 50, 34, 106, 700);
      text(b, w / 2, 104, 40, 106, 700);
      text(d, w / 2, 152, 20, 106, 500);
    }),
  );
  STALLS.forEach(([t, bg, fg], i) =>
    cell('stall', i, (w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = fg;
      text(t, w / 2, h / 2 + 2, 48, 236, 700);
    }),
  );
  NAMES.forEach(([t, e], i) =>
    cell('name', i, (w, h) => {
      c.fillStyle = '#0d4a9c';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = c.fillStyle = '#fff';
      c.lineWidth = 2;
      c.strokeRect(4, 4, w - 8, h - 8);
      text(t, w / 2, 25, 27, 236);
      text(e, w / 2, 48, 15, 236, 500);
    }),
  );
  cell('route', 0, (w, h) => {
    c.fillStyle = '#eef1f0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#12439b';
    c.fillRect(0, 0, w, 44);
    c.fillStyle = '#fff';
    text('ป้ายรถประจำทาง', w / 2, 23, 24, 236);
    ['15', '16', '25', '40', '48', '54', '73', '79', '204', '501', '508', '511'].forEach((n, i) => {
      c.fillStyle = ['#12439b', '#c4161c', '#0b6b3a'][i % 3];
      box(12 + (i % 4) * 60, 56 + Math.floor(i / 4) * 40, 52, 32, 5);
      c.fill();
      c.fillStyle = '#fff';
      text(n, 38 + (i % 4) * 60, 73 + Math.floor(i / 4) * 40, 22, 48);
    });
    c.lineWidth = 6;
    for (const [col, p] of [
      ['#c4161c', [20, 200, 90, 200, 130, 240, 236, 240]],
      ['#12439b', [30, 300, 80, 250, 80, 190, 180, 190]],
      ['#0b6b3a', [120, 304, 150, 270, 230, 270]],
    ]) {
      c.strokeStyle = col;
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
      c.stroke();
    }
  });
}
let tex = null;
export function signSheet() {
  if (tex) return tex;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }),
    c = cv.getContext('2d');
  draw(c);
  tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  // drawn again once the web font is in, if it was not already
  document.fonts?.load(`600 40px Kanit`, 'กA').then(
    (f) => {
      if (f.length) draw(c);
      spent(tex);
    },
    () => spent(tex),
  );
  return tex;
}
