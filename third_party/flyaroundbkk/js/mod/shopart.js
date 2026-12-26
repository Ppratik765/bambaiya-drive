// Artwork for the low city, painted on canvases at start-up: 48 wide shop signs, 16 upright ones, and the insides of 16 kinds of shop.
// Every business here is invented. The order matters: wide signs come in threes, one trio per kind of shop in ROOMS.
import { word } from '../words.js';
const TH = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif',
  FAT = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif',
  SOFT = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif',
  PEN = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif',
  HAN = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif';
export const FONTS = { TH, FAT, SOFT, PEN, HAN };

// kinds of shop, in the order the shader counts them
export const ROOMS = [
  'noodles',
  'pharmacy',
  'gold',
  'tailor',
  'hardware',
  'phones',
  'grocery',
  'massage',
  'home',
  'garage',
  'cafe',
  'store',
  'herbs',
  'clothes',
  'karaoke',
  'clinic',
];
// look, main line, small line, background, letters, second colour, Chinese or icon, font
export const WIDE = [
  ['bar', 'इरानी कॅफे अँड बेकरी', 'चहा  बन मस्का  केक', '#c4161c', '#ffe45c', '#fff', 'bowl', FAT],
  ['bar', 'चाय-नाश्ता कॉर्नर', 'वडा पाव  पोहे  समोसा', '#f6c21c', '#b01217', '#7a0d10', 'cup', TH],
  ['bar', 'मरीन ड्राइव्ह स्नॅक्स', 'पाव भाजी  भेल  सँडविच', '#fff4d6', '#c8251d', '#1d6b34', 'bowl', SOFT],
  ['icon', 'नवजीवन औषधालय', 'PHARMACY   केमिस्ट अँड ड्रगिस्ट', '#ffffff', '#0b7a3c', '#0b7a3c', 'cross', TH],
  ['icon', 'आनंद मेडिकल स्टोअर', 'DRUGSTORE   औषधे  24 तास', '#0f8a4a', '#ffffff', '#d8ffe4', 'cross', SOFT],
  ['icon', 'फोर्ट औषधालय', 'सकाळी 8.00 - रात्री 10.00', '#0a4f9e', '#ffffff', '#ffd84a', 'cross', TH],
  ['gold', 'सूर्य ज्वेलर्स', 'सोने  चांदी  दागिने', '#a80c12', '#ffd35a', '#ffe9a6', '', FAT],
  ['gold', 'मंगल ज्वेलर्स', 'खरेदी  विक्री  दुरुस्ती', '#8e0a10', '#ffcf4a', '#ffe9a6', '', TH],
  ['gold', 'दादर अलंकार', 'दागिने  घड्याळे  दुरुस्ती', '#b5130f', '#ffe06a', '#fff3c4', '', FAT],
  ['serif', 'COLABA TAILOR', 'दर्जी   SUITS  SHIRTS  ALTERATIONS', '#14203c', '#e9d8a6', '#e9d8a6', 'coat', FAT],
  ['bar', 'गिरगाव वस्त्र भांडार', 'कापड  साड्या  ड्रेस मटेरियल', '#5a1f63', '#ffd9f2', '#f3b84a', '', PEN],
  ['bar', 'वरळी फॅब्रिक्स', 'सुती  रेशीम  पडदे', '#0e6b78', '#ffffff', '#ffe27a', '', SOFT],
  ['bar', 'डेक्कन हार्डवेअर', 'रंग  नळ  बांधकाम साहित्य', '#f2b90f', '#0c2f7c', '#c4161c', 'tool', FAT],
  ['bar', 'प्रकाश इलेक्ट्रिकल्स', 'वायर  पंखे  बल्ब  दुरुस्ती', '#0c3f94', '#ffef5a', '#ffffff', 'bolt', TH],
  ['light', 'कोकण हार्डवेअर स्टोअर्स', 'टूल्स  पाईप  पेंट  022-5550-0148', '#f7f5ee', '#b3161b', '#0c2f7c', '', TH],
  ['grad', 'मोबाइल झोन', 'मोबाइल खरेदी  विक्री  दुरुस्ती', '#e0218a', '#ffffff', '#ffe95a', 'phone', SOFT],
  ['grad', 'त्वरित मोबाइल रिपेअर', 'स्क्रीन  बॅटरी  अॅक्सेसरीज', '#ff6a00', '#ffffff', '#2a0d00', 'phone', TH],
  ['light', 'QUICK FIX', 'कॉपी-प्रिंट  मोबाइल रिपेअर', '#ffffff', '#0a58ca', '#e0218a', 'phone', TH],
  ['bar', 'सागर किराना स्टोअर', 'धान्य  मसाले  किराना', '#1c5c34', '#fff1b8', '#ffd35a', '', TH],
  ['stripe', 'जनता सुपर मार्केट', 'MINI MART', '#ffffff', '#0b4ea2', '#f7a800', '', SOFT],
  ['bar', 'फळ भाजी भांडार', 'ताजी फळे व भाज्या  022-5550-0172', '#bfe4f5', '#0c3f94', '#c4161c', '', PEN],
  ['bar', 'कल्याणी सलून', 'हेअर कट  शेव्हिंग  केस रचना', '#4b1f6e', '#ffd87a', '#ffffff', 'lotus', PEN],
  ['light', 'MARINE SPA', 'वेलनेस  केअर  रिफ्रेश', '#2b2018', '#f0d9ae', '#f0d9ae', 'lotus', FAT],
  ['grad', 'सौंदर्य पार्लर', 'कटिंग  कलर  फेशियल', '#f0549b', '#ffffff', '#7a1048', '', PEN],
  ['light', 'भाड्याने देणे आहे', 'दुकाने व ऑफिसेस  022-5550-1937', '#fff36a', '#c4161c', '#111', '', TH],
  ['wood', 'कुलाबा निवास', 'वास्तु क्रमांक ९९', '#3a1a0c', '#e8b84a', '#e8b84a', '', FAT],
  ['light', 'सागर लॉज', 'स्वच्छ खोल्या  मासिक व दैनिक', '#eaf3ff', '#0b4ea2', '#c4161c', '', TH],
  ['bar', 'विश्वास ऑटो गॅरेज', 'सर्व्हिसिंग  पंक्चर  दुरुस्ती', '#d8261c', '#ffffff', '#ffe45c', 'gear', FAT],
  ['bar', 'महालक्ष्मी टायर्स', 'टायर  बॅटरी  अलाइनमेंट', '#111418', '#ffe21a', '#ff5a1f', 'gear', TH],
  ['light', 'शक्ती मोटर वर्क्स', 'मोटर  पंप  इलेक्ट्रिक दुरुस्ती', '#f4f1e4', '#10316b', '#c4161c', '', PEN],
  ['serif', 'FORT CAFE', 'चाय-नाश्ता  COFFEE  TOAST', '#191512', '#f4e6cb', '#d8a25a', 'cup', FAT],
  ['wood', 'चर्चगेट टी हाऊस', 'मसाला चहा  कॉफी  बिस्किट', '#5b2f14', '#ffe2a0', '#ffe2a0', '', PEN],
  ['light', 'आस्वाद बेकरी', 'पाव  टोस्ट  केक', '#fdf6ec', '#8a4b1f', '#e58a2e', 'cup', SOFT],
  ['light', 'बॅग हाऊस', 'प्रवासी बॅगा  होलसेल', '#ffffff', '#c4161c', '#111', '', TH],
  ['bar', 'पॅकिंग मटेरियल', 'खोके  पिशव्या  दोरी', '#e8dcc0', '#5b3212', '#1c5c34', '', TH],
  ['bar', 'खेळणी केंद्र', 'TOYS  खेळणी  भेटवस्तू', '#19a0d8', '#fff36a', '#ffffff', '', SOFT],
  ['bar', 'सह्याद्री आयुर्वेद', 'चूर्ण  तेल  औषधी वनस्पती', '#7a120e', '#ffd98a', '#ffd98a', '', TH],
  ['bar', 'चहा पत्ती भांडार', 'आसाम  दार्जिलिंग  मसाला चहा', '#0f4a2e', '#f6dc8c', '#f6dc8c', '', FAT],
  ['bar', 'ताजे ज्यूस सेंटर', 'आंबा  मोसंबी  उसाचा रस', '#b01217', '#ffffff', '#ffd35a', '', TH],
  ['grad', 'फॅशन कॉर्नर', 'नवीन कपडे  दररोज', '#7b2ff0', '#ffffff', '#ffe95a', '', SOFT],
  ['light', 'बूट हाऊस', 'SHOES  चप्पल  सँडल', '#fbfbf7', '#1a1a1a', '#c4161c', '', FAT],
  ['bar', 'गणवेश भांडार', 'शाळा व ऑफिस युनिफॉर्म', '#0f2f6e', '#ffffff', '#ffd84a', '', TH],
  ['neon', 'स्वरमंच संगीत', 'संगीत व वाद्ये', '#140a24', '#ff5ad0', '#58e6ff', 'star', PEN],
  ['neon', 'BAYVIEW CAFE', 'लाइव्ह संगीत  स्नॅक्स', '#07131f', '#54e0ff', '#ffb02e', 'star', PEN],
  ['neon', 'कोस्टल ग्रिल', 'मालवणी व सीफूड', '#1a0705', '#ff7a2a', '#7dff9a', 'fish', FAT],
  ['icon', 'स्मित दंत दवाखाना', 'DENTAL CLINIC  दंत तपासणी', '#ffffff', '#0a7bb5', '#0a7bb5', 'tooth', SOFT],
  ['icon', 'समर्थ क्लिनिक', 'सकाळी 9 - संध्या 8', '#e9f7ef', '#0b6b3c', '#0a7bb5', 'cross', TH],
  ['bar', 'कॉपी-प्रिंट केंद्र', 'COPY  PRINT  झेरॉक्स  लॅमिनेशन', '#ffe21a', '#0b2f7c', '#c4161c', '', TH],
].map((r) => r.map(word));
export const TALL = [
  ['दर्जी', 'TAILOR', '#4b1f6e', '#ffd87a'],
  ['औषधालय', 'PHARMACY', '#ffffff', '#0b7a3c'],
  ['ज्वेलर्स', 'GOLD', '#a80c12', '#ffd35a'],
  ['लॉज', 'HOTEL', '#0b2f6e', '#ffffff'],
  ['बूट हाऊस', 'SHOES', '#1a0a2c', '#ff6ad6'],
  ['किराना', 'GROCERY', '#0f6b36', '#ffe06a'],
  ['सलून', 'BARBER', '#f4f4f0', '#c4161c'],
  ['दंत सेवा', 'DENTIST', '#e8f6ff', '#0a6aa5'],
  ['निवास', 'ROOMS', '#c4161c', '#ffffff'],
  ['चाय-नाश्ता', 'CAFE', '#2a1810', '#f4dcae'],
  ['फळ भाजी', 'MARKET', '#d8261c', '#fff36a'],
  ['कापड', 'FABRICS', '#14203c', '#e9d8a6'],
  ['बेकरी', 'BAKERY', '#b5130f', '#ffe9a6'],
  ['मोबाइल', 'PHONES', '#ff6a00', '#ffffff'],
  ['हार्डवेअर', 'TOOLS', '#f2b90f', '#0c2f7c'],
  ['कॉपी-प्रिंट', 'PRINT', '#07131f', '#54e0ff'],
].map((r) => r.map(word));

// ---- system Devanagari/sans fonts only (no external Thai/CJK Google Fonts requests) ----
export async function fonts(ms = 2000) {
  if (!document.fonts?.load) return;
  const s = 'मुंबई A';
  await Promise.race([
    Promise.allSettled([
      document.fonts.load('700 64px "Noto Sans Devanagari"', s),
      document.fonts.load('600 64px "Nirmala UI"', s),
    ]),
    new Promise((r) => setTimeout(r, ms)),
  ]);
}

// ---- lettering ----
export const split = (t) =>
  /[\u4e00-\u9fff]/.test(t) || !window.Intl?.Segmenter
    ? [...t]
    : [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(t)].map((s) => s.segment);
// draws text so that its ink exactly fits inside the box x, y, w, h; returns the font size used
export function fit(
  c,
  t,
  font,
  x,
  y,
  w,
  h,
  { weight = 700, align = 0.5, stroke = 0, line = null, max = 999, squeeze = 0.72, dry = false } = {},
) {
  c.font = `${weight} 100px ${font}`;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  const m = c.measureText(t),
    mw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1,
    mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1;
  let s = Math.min((h / mh) * 100, max),
    k = Math.min(1, w / ((mw * s) / 100));
  if (k < squeeze) {
    s *= k / squeeze;
    k = squeeze;
  }
  if (dry) return s;
  c.save();
  c.font = `${weight} ${s}px ${font}`;
  const q = s / 100,
    ww = mw * q * k;
  c.translate(x + (w - ww) * align, y + (h - mh * q) / 2 + m.actualBoundingBoxAscent * q);
  c.scale(k, 1);
  c.translate(m.actualBoundingBoxLeft * q, 0);
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = stroke;
    c.strokeStyle = line;
    c.strokeText(t, 0, 0);
  }
  c.fillText(t, 0, 0);
  c.restore();
  return s;
}
// letters one under the other, all the same size
export function stack(c, L, font, x, y, w, h, o = {}) {
  const max = Math.min(...L.map((q) => fit(c, q, font, 0, 0, w, h * 0.9, { ...o, dry: true })));
  L.forEach((q, i) => fit(c, q, font, x, y + i * h + h * 0.05, w, h * 0.9, { ...o, max }));
  return max;
}
const R = (c, f, x, y, w, h) => {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
};
const disc = (c, f, x, y, r, r2 = r) => {
  c.fillStyle = f;
  c.beginPath();
  c.ellipse(x, y, r, r2, 0, 0, 7);
  c.fill();
};
export const goldInk = (c, y0, y1) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  [
    [0, '#fff6c8'],
    [0.35, '#ffd95e'],
    [0.52, '#c88a1a'],
    [0.6, '#ffe48a'],
    [1, '#b87412'],
  ].forEach((s) => g.addColorStop(...s));
  return g;
};
function icon(c, k, x, y, r, a, b) {
  c.save();
  c.translate(x, y);
  c.lineWidth = r * 0.14;
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = a;
  const ring = () => {
    disc(c, a, 0, 0, r);
    c.fillStyle = c.strokeStyle = b;
  };
  const path = (p, close) => {
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q[0] * r, q[1] * r) : c.moveTo(q[0] * r, q[1] * r)));
    if (close) c.closePath();
  };
  if (k === 'cross') {
    c.fillRect(-r * 0.32, -r * 0.9, r * 0.64, r * 1.8);
    c.fillRect(-r * 0.9, -r * 0.32, r * 1.8, r * 0.64);
  } else if (k === 'bowl') {
    ring();
    c.beginPath();
    c.arc(0, 0, r * 0.66, 0.05, Math.PI - 0.05);
    c.fill();
    for (const i of [-0.3, 0, 0.3]) {
      c.beginPath();
      c.moveTo(i * r, -r * 0.18);
      c.quadraticCurveTo(i * r + r * 0.18, -r * 0.4, i * r, -r * 0.66);
      c.stroke();
    }
  } else if (k === 'hen') {
    ring();
    disc(c, b, -r * 0.05, r * 0.15, r * 0.5, r * 0.42);
    disc(c, b, r * 0.38, -r * 0.3, r * 0.22);
    path(
      [
        [0.55, -0.35],
        [0.8, -0.25],
        [0.55, -0.18],
      ],
      1,
    );
    c.fill();
    path(
      [
        [-0.4, 0.1],
        [-0.8, -0.4],
        [-0.3, -0.12],
      ],
      1,
    );
    c.fill();
  } else if (k === 'coat') {
    path(
      [
        [-0.6, -0.8],
        [-0.2, -0.9],
        [0, 0],
        [0.2, -0.9],
        [0.6, -0.8],
        [0.62, 0.9],
        [-0.62, 0.9],
      ],
      1,
    );
    c.fill();
  } else if (k === 'tool' || k === 'gear') {
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.fillRect(-r * 0.17, -r * 0.95, r * 0.34, r * 0.5);
    }
    disc(c, a, 0, 0, r * 0.68);
    disc(c, b, 0, 0, r * 0.3);
  } else if (k === 'bolt') {
    path(
      [
        [0.15, -1],
        [-0.55, 0.15],
        [-0.05, 0.15],
        [-0.2, 1],
        [0.55, -0.25],
        [0.05, -0.25],
      ],
      1,
    );
    c.fill();
  } else if (k === 'phone') {
    c.fillRect(-r * 0.5, -r * 0.95, r, r * 1.9);
    R(c, b, -r * 0.4, -r * 0.72, r * 0.8, r * 1.3);
    disc(c, b, 0, r * 0.76, r * 0.1);
  } else if (k === 'lotus') {
    for (const q of [-0.9, 0.9, -0.45, 0.45, 0]) {
      c.save();
      c.translate(0, r * 0.6);
      c.rotate(q);
      disc(c, a, 0, -r * 0.72, r * 0.24, r * 0.72);
      c.restore();
    }
  } else if (k === 'cup') {
    c.fillRect(-r * 0.6, -r * 0.3, r, r * 0.95);
    c.beginPath();
    c.arc(r * 0.45, r * 0.1, r * 0.28, -1.5, 1.5);
    c.stroke();
  } else if (k === 'star') {
    path(
      Array.from({ length: 10 }, (_, i) => [
        Math.sin(i * 0.6283) * (i % 2 ? 0.42 : 1),
        -Math.cos(i * 0.6283) * (i % 2 ? 0.42 : 1),
      ]),
      1,
    );
    c.stroke();
  } else if (k === 'fish') {
    disc(c, a, -r * 0.1, 0, r * 0.7, r * 0.42);
    path(
      [
        [0.45, 0],
        [1, -0.45],
        [1, 0.45],
      ],
      1,
    );
    c.fill();
    disc(c, b, -r * 0.45, -r * 0.08, r * 0.09);
  } else if (k === 'tooth') {
    path(
      [
        [-0.7, -0.7],
        [0, -0.55],
        [0.7, -0.7],
        [0.75, 0],
        [0.4, 0.95],
        [0.12, 0.25],
        [-0.12, 0.25],
        [-0.4, 0.95],
        [-0.75, 0],
      ],
      1,
    );
    c.fill();
    c.stroke();
  }
  c.restore();
}

// ---- one wide sign, 512 x 128 ----
function wide(c, [look, main, sub, bg, ink, two, ic, font]) {
  const W = 512,
    H = 128;
  R(c, bg, 0, 0, W, H);
  let x = 16,
    w = W - 32;
  const weight = font === FAT || font === PEN ? 400 : font === SOFT ? 600 : 800;
  if (look === 'gold') {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, bg);
    g.addColorStop(1, '#4a0306');
    R(c, g, 0, 0, W, H);
    c.strokeStyle = goldInk(c, 0, H);
    c.lineWidth = 5;
    c.strokeRect(5, 5, W - 10, H - 10);
    c.lineWidth = 1.5;
    c.strokeRect(12, 12, W - 24, H - 24);
    c.fillStyle = goldInk(c, 18, 78);
    fit(c, main, font, 26, 16, W * 0.62, 62, { weight, stroke: 7, line: '#3a0204', align: 0.5 });
    c.fillStyle = two;
    fit(c, sub, TH, 26, 88, W * 0.62, 24, { weight: 600 });
    c.fillStyle = goldInk(c, 20, 108);
    fit(c, ic, HAN, W * 0.68, 22, W * 0.32 - 24, 84, { weight: 900, stroke: 6, line: '#3a0204' });
    return;
  }
  if (look === 'han') {
    R(c, two, 0, 0, W, 5);
    R(c, two, 0, H - 5, W, 5);
    const q = ic.length > 2 ? 0.4 : 0.32;
    c.fillStyle = ink;
    fit(c, ic, HAN, 14, 18, W * q - 24, 92, { weight: 900 });
    R(c, two, W * q, 14, 2.5, H - 28);
    x = W * q + 14;
    w = W - x - 14;
  } else if (look === 'icon') {
    icon(c, ic, 62, 64, 42, two, bg);
    x = 122;
    w = W - x - 16;
  } else if (look === 'grad') {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, bg);
    g.addColorStop(1, two);
    R(c, g, 0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      c.globalAlpha = 0.12;
      disc(c, '#fff', (i * 137) % W, (i * 71) % H, 18 + ((i * 29) % 40));
    }
    c.globalAlpha = 1;
  } else if (look === 'stripe') {
    R(c, two, 0, 0, W, 22);
    R(c, ink, 0, 22, W, 9);
    R(c, two, 0, H - 14, W, 14);
    c.fillStyle = ink;
    fit(c, main, font, 20, 40, W * 0.66, 62, { weight });
    c.fillStyle = two;
    fit(c, sub, TH, W * 0.72, 46, W * 0.25, 46, { weight: 800 });
    return;
  } else if (look === 'wood') {
    for (let i = 0; i < 60; i++) {
      c.globalAlpha = 0.1;
      R(c, i % 2 ? '#000' : '#d89a5a', 0, (i * 37) % H, W, 1 + (i % 3));
    }
    c.globalAlpha = 1;
    c.strokeStyle = ink;
    c.lineWidth = 4;
    c.strokeRect(6, 6, W - 12, H - 12);
    if (ic) {
      c.fillStyle = goldInk(c, 20, 108);
      fit(c, ic, HAN, W * 0.66, 22, W * 0.3, 84, { weight: 900 });
      w = W * 0.62 - 16;
    }
  } else if (look === 'neon') {
    c.strokeStyle = two;
    c.shadowColor = two;
    c.shadowBlur = 14;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(9, 9, W - 18, H - 18, 14);
    c.stroke();
    c.shadowBlur = 0;
    icon(c, ic, 56, 64, 28, two, bg);
    x = 98;
    w = W - x - 24;
    c.shadowColor = ink;
    c.shadowBlur = 16;
    c.fillStyle = '#fff2ff';
    fit(c, main, font, x, 20, w, 56, { weight, stroke: 5, line: ink });
    c.shadowBlur = 8;
    c.shadowColor = two;
    c.fillStyle = two;
    fit(c, sub, TH, x, 86, w, 22, { weight: 600 });
    c.shadowBlur = 0;
    return;
  } else if (look === 'bar') {
    R(c, two, 0, 90, W, H - 90);
    if (ic) {
      icon(c, ic, 54, 46, 34, ink, bg);
      x = 98;
      w = W - x - 14;
    }
    c.fillStyle = ink;
    fit(c, main, font, x, 12, w, 68, { weight, stroke: 6, line: 'rgba(0,0,0,.28)' });
    c.fillStyle = bg;
    fit(c, sub, TH, 16, 96, W - 32, 24, { weight: 700 });
    return;
  } else if (look === 'serif') {
    icon(c, ic, 52, 60, 30, ink, bg);
    x = 98;
    w = W - x - 18;
    R(c, two, x, 88, w, 1.5);
  } else if (look === 'light') {
    R(c, two, 0, H - 9, W, 9);
    if (ic) {
      icon(c, ic, 52, 58, 34, two, bg);
      x = 98;
      w = W - x - 14;
    }
  }
  c.fillStyle = look === 'wood' ? goldInk(c, 14, 84) : ink;
  fit(c, main, font, x, 14, w, 66, { weight, stroke: look === 'grad' ? 9 : 0, line: 'rgba(40,0,50,.65)' });
  c.fillStyle = look === 'han' ? ink : two;
  if (look === 'grad') c.fillStyle = '#fff';
  fit(c, sub, TH, x, 91, w, 24, { weight: 600 });
}
// ---- one upright sign, 128 x 512: letters stacked, a caption at the foot ----
function tall(c, [main, sub, bg, ink]) {
  const W = 128,
    H = 512,
    L = split(main),
    top = 26,
    cap = 74,
    h = (H - top - cap - 16) / Math.max(L.length, 3);
  R(c, bg, 0, 0, W, H);
  c.strokeStyle = ink;
  c.lineWidth = 5;
  c.strokeRect(7, 7, W - 14, H - 14);
  const y0 = top + ((Math.max(L.length, 3) - L.length) * h) / 2;
  c.fillStyle = ink;
  stack(c, L, TH, 18, y0, W - 36, h, { weight: 800, squeeze: 0.95 });
  R(c, ink, 7, H - cap - 6, W - 14, cap);
  c.fillStyle = bg;
  fit(c, sub, /[\u4e00-\u9fff]/.test(sub) ? HAN : TH, 15, H - cap + 6, W - 30, cap - 24, { weight: 800, squeeze: 0.6 });
}
const inCell = (c, x, y, w, h, f) => {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x, y);
  f(c);
  c.restore();
};
// jobs that paint the whole sheet, 2048 x 2048: twelve rows of four wide signs, then a row of sixteen upright ones
export const signJobs = (c) => [
  ...WIDE.map((s, i) => () => inCell(c, (i % 4) * 512, (i >> 2) * 128, 512, 128, () => wide(c, s))),
  ...TALL.map((s, i) => () => inCell(c, i * 128, 1536, 128, 512, () => tall(c, s))),
];

// ---- shop interiors: cells of 256 x 256, eight across; two rows of back walls, then two rows of the goods in front of them ----
const dice = (s) => () => {
  s = (s * 1103515245 + 12345) & 0x7fffffff;
  return s / 0x7fffffff;
};
const BRIGHT = ['#d9352b', '#f2b21a', '#2c6fd1', '#2f9e4f', '#f4f1e6', '#e86aa0', '#f07a1e', '#7a3fb0', '#10a6b8', '#fff8d8'];
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
// a shelf unit packed with things: rows from y0 to y1
function shelves(c, r, x, y, w, h, n, cols, { back = '#5a4a3a', board = '#c8b89a', dense = 1, tall: tl = 0.8, round = 0 } = {}) {
  R(c, back, x, y, w, h);
  const rh = h / n;
  for (let i = 0; i < n; i++) {
    let q = x + 1;
    while (q < x + w - 2) {
      const s = (2.5 + r() * 7) / dense,
        t = rh * (tl - 0.35 * r()),
        k = pick(r, cols);
      if (r() < 0.94) {
        R(c, k, q, y + (i + 1) * rh - 2 - t, Math.min(s, x + w - q), t);
        if (s > 3.5) R(c, 'rgba(255,255,255,.55)', q + s * 0.2, y + (i + 1) * rh - 2 - t * 0.62, s * 0.6, t * 0.22);
        if (round) R(c, 'rgba(0,0,0,.35)', q, y + (i + 1) * rh - 2 - t, s, t * 0.22);
      }
      q += s + 0.7;
    }
    R(c, board, x, y + (i + 1) * rh - 2, w, 2.4);
    R(c, 'rgba(0,0,0,.35)', x, y + i * rh, w, rh * 0.16);
  }
}
const wallTiles = (c, a, b, k = 16) => {
  R(c, a, 0, 0, 256, 256);
  c.fillStyle = b;
  for (let i = 0; i <= 256 / k; i++) {
    c.fillRect(i * k, 0, 1, 256);
    c.fillRect(0, i * k, 256, 1);
  }
};
const lampGlow = (c, x, y, r, k) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, k);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const shrine = (c, x, y) => {
  R(c, '#8e0d10', x, y, 26, 24);
  R(c, '#e8b030', x, y, 26, 3);
  R(c, '#e8b030', x + 10, y + 7, 6, 13);
  R(c, '#ff5a30', x + 3, y + 12, 3, 8);
  R(c, '#ff5a30', x + 20, y + 12, 3, 8);
  lampGlow(c, x + 13, y + 12, 34, 'rgba(255,50,20,.75)');
};
// someone standing in the shop, feet at (x, y): hair, face, a shirt with sleeves, arms bent to the counter, trousers and shoes
const person = (c, x, y, h, shirt, legs = '#2a2c38') => {
  const u = h / 7.4,
    lean = x % 3 ? 1 : -1,
    skin = ['#b98058', '#c99268', '#9c6844'][(x % 5) % 3];
  const poly = (k, pts) => {
    c.fillStyle = k;
    c.beginPath();
    pts.forEach(([a, b], i) => (i ? c.lineTo(x + a * u, y - b * u) : c.moveTo(x + a * u, y - b * u)));
    c.closePath();
    c.fill();
  };
  const limb = (k, w, pts) => {
    c.strokeStyle = k;
    c.lineWidth = w * u;
    c.beginPath();
    pts.forEach(([a, b], i) => (i ? c.lineTo(x + a * u, y - b * u) : c.moveTo(x + a * u, y - b * u)));
    c.stroke();
  };
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.save();
  c.shadowColor = 'rgba(20,16,14,.6)'; // stands clear of the wall behind
  c.shadowBlur = u * 1.1;
  poly(legs, [[-0.82, 3.5], [0.82, 3.5], [0.74, 0.2], [0.14, 0.2], [0.02, 2.9], [-0.12, 0.2], [-0.72, 0.2]]); // prettier-ignore
  poly(shirt, [[-0.42, 6.02], [0.42, 6.02], [1.12, 5.7], [1.0, 4.7], [0.86, 3.2], [-0.86, 3.2], [-1.0, 4.7], [-1.12, 5.7]]); // prettier-ignore
  disc(c, '#17110f', x, y - u * 6.86, u * 0.56, u * 0.62);
  c.restore();
  limb(shirt, 0.52, [
    [-0.95, 5.5],
    [-1.14, 4.75],
  ]);
  limb(shirt, 0.52, [
    [0.95, 5.5],
    [1.14, 4.75],
  ]);
  limb(skin, 0.3, [
    [-1.16, 4.5],
    [-1.1, 3.95],
    [-0.5, 3.7 + 0.25 * lean],
  ]);
  limb(skin, 0.3, [
    [1.16, 4.5],
    [1.1, 3.95],
    [0.5, 3.7 - 0.25 * lean],
  ]);
  poly('rgba(0,0,0,.16)', [
    [0.15, 6],
    [0.42, 6.02],
    [1.1, 5.7],
    [0.86, 3.2],
    [0.4, 3.2],
  ]);
  limb('rgba(0,0,0,.28)', 0.07, [
    [0, 5.8],
    [0.02, 3.3],
  ]);
  limb(skin, 0.4, [
    [0, 6.3],
    [0, 6.02],
  ]);
  disc(c, skin, x + u * 0.05 * lean, y - u * 6.72, u * 0.42, u * 0.5);
  c.fillStyle = '#17110f'; // fringe
  c.beginPath();
  c.ellipse(x, y - u * 7.02, u * 0.52, u * 0.34, 0.12 * lean, Math.PI, 0);
  c.fill();
  R(c, 'rgba(30,14,8,.75)', x - u * 0.2 + u * 0.05 * lean, y - u * 6.74, u * 0.1, u * 0.07);
  R(c, 'rgba(30,14,8,.75)', x + u * 0.12 + u * 0.05 * lean, y - u * 6.74, u * 0.1, u * 0.07);
  R(c, 'rgba(110,40,30,.6)', x - u * 0.09 + u * 0.05 * lean, y - u * 6.46, u * 0.2, u * 0.05);
  R(c, '#15120f', x - u * 0.8, y - u * 0.22, u * 0.66, u * 0.22);
  R(c, '#15120f', x + u * 0.14, y - u * 0.22, u * 0.66, u * 0.22);
  c.restore();
};
// a plant in a pot, foot at (x, y)
const potted = (c, r, x, y, h, pot = '#b0562c') => {
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.5,
      l = h * (0.4 + 0.42 * r()),
      ex = x + Math.cos(a) * l * 0.62,
      ey = y - h * 0.24 + Math.sin(a) * l;
    c.strokeStyle = pick(r, ['#1f5a24', '#2f7a30', '#458f3a', '#17441d']);
    c.lineWidth = h * 0.012;
    c.beginPath();
    c.moveTo(x, y - h * 0.26);
    c.quadraticCurveTo(x + (ex - x) * 0.3, ey, ex, ey);
    c.stroke();
    c.fillStyle = c.strokeStyle;
    c.beginPath();
    c.ellipse(ex, ey, h * 0.095, h * 0.034, a * 0.5 + (r() - 0.5), 0, 7);
    c.fill();
  }
  c.fillStyle = pot;
  c.beginPath();
  c.moveTo(x - h * 0.14, y - h * 0.27);
  c.lineTo(x + h * 0.14, y - h * 0.27);
  c.lineTo(x + h * 0.1, y);
  c.lineTo(x - h * 0.1, y);
  c.fill();
  R(c, 'rgba(0,0,0,.25)', x + h * 0.03, y - h * 0.27, h * 0.07, h * 0.27);
  R(c, pot, x - h * 0.155, y - h * 0.3, h * 0.31, h * 0.05);
  c.restore();
};
const stool = (c, x, k) => {
  R(c, k, x, 206, 26, 6);
  R(c, k, x + 2, 210, 4, 44);
  R(c, k, x + 20, 210, 4, 44);
  R(c, k, x + 4, 230, 18, 3);
};
const table = (c, x, w, k = '#c9ced2') => {
  R(c, k, x, 176, w, 6);
  R(c, '#6a6f73', x + 6, 182, 4, 74);
  R(c, '#6a6f73', x + w - 10, 182, 4, 74);
};
const moto = (c, x, k) => {
  for (const q of [0, 78]) {
    disc(c, '#15151a', x + 20 + q, 232, 21);
    disc(c, '#8b8f94', x + 20 + q, 232, 12);
    disc(c, '#2a2c30', x + 20 + q, 232, 4);
  }
  c.fillStyle = k;
  c.beginPath();
  c.moveTo(x + 18, 196);
  c.lineTo(x + 40, 178);
  c.lineTo(x + 74, 200);
  c.lineTo(x + 108, 190);
  c.lineTo(x + 100, 214);
  c.lineTo(x + 40, 226);
  c.closePath();
  c.fill();
  R(c, '#17181c', x + 58, 186, 52, 9);
  R(c, '#17181c', x + 18, 166, 24, 5);
  disc(c, '#ffe9b0', x + 17, 184, 7);
};
const BACKS = {
  noodles(c, r) {
    wallTiles(c, '#e9efe9', '#b9c9c0');
    R(c, '#2f7a5a', 0, 176, 256, 80);
    for (let i = 0; i < 4; i++) {
      R(c, i % 2 ? '#f5d21a' : '#c4161c', 12 + i * 42, 26, 37, 62);
      for (let j = 0; j < 6; j++) R(c, i % 2 ? '#8a1010' : '#fff2b0', 16 + i * 42, 32 + j * 9, 14 + r() * 14, 3.4);
    }
    R(c, '#bfe6ff', 186, 60, 58, 170);
    shelves(c, r, 190, 66, 50, 156, 5, ['#e23a2e', '#f29a1a', '#2f9e4f', '#5a2a14', '#f4f1e6'], {
      back: '#eef8ff',
      tall: 0.85,
      round: 1,
    });
    shrine(c, 120, 100);
    person(c, 78, 236, 128, '#f4f1e6');
  },
  pharmacy(c, r) {
    R(c, '#f2f6f3', 0, 0, 256, 256);
    R(c, '#0b7a3c', 0, 0, 256, 22);
    for (let i = 0; i < 4; i++)
      shelves(c, r, 6 + i * 62, 30, 58, 196, 9, ['#fff', '#e8f0ff', '#cfe8d6', ...BRIGHT], {
        back: '#dfe8e4',
        board: '#ffffff',
        dense: 1.4,
        tall: 0.75,
      });
    person(c, 150, 250, 124, '#e9eef0');
  },
  gold(c) {
    R(c, '#8e0a10', 0, 0, 256, 256);
    for (let k = 0; k < 3; k++) {
      R(c, '#b01018', 6 + k * 84, 34, 76, 150);
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 9; i++) {
          c.strokeStyle = (i + j) % 3 ? '#ffc93a' : '#ffe99a';
          c.lineWidth = 2.6;
          c.beginPath();
          c.ellipse(14 + k * 84 + i * 7.6, 42 + j * 20, 3.2, 8, 0, 0, 7);
          c.stroke();
        }
    }
    R(c, '#ffd35a', 0, 26, 256, 5);
    R(c, '#ffd35a', 0, 188, 256, 5);
    c.fillStyle = '#ffdf7a';
    fit(c, '金', HAN, 108, 2, 40, 22, { weight: 900 });
    R(c, '#5a0508', 0, 194, 256, 62);
    person(c, 60, 252, 118, '#d9352b');
    person(c, 196, 252, 118, '#d9352b');
  },
  tailor(c, r) {
    R(c, '#6a4a30', 0, 0, 256, 256);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 13; i++) {
        const k = pick(r, [
          '#22304e',
          '#5c1f2a',
          '#6d6a66',
          '#cdbf9d',
          '#2d4a3a',
          '#7a3f6e',
          '#1b1b20',
          '#a8322a',
          '#d8a24a',
          '#3f6f9a',
        ]);
        R(c, k, 6 + i * 19, 14 + j * 34, 17, 29);
        R(c, 'rgba(255,255,255,.18)', 8 + i * 19, 14 + j * 34, 4, 29);
      }
    for (let j = 0; j < 7; j++) R(c, '#3a2414', 0, 10 + j * 34, 256, 3);
    person(c, 172, 252, 122, '#e8e4da');
  },
  hardware(c, r) {
    R(c, '#7d7466', 0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      const x = 4 + r() * 240,
        y = 6 + r() * 84;
      R(c, pick(r, ['#b8bcc0', '#d9352b', '#f2b21a', '#2c2c30', '#2c6fd1']), x, y, 3 + r() * 5, 14 + r() * 22);
    }
    shelves(c, r, 4, 104, 150, 130, 5, ['#d9352b', '#f4f1e6', '#2c6fd1', '#2f9e4f', '#f2b21a', '#9aa0a5'], {
      dense: 0.7,
      round: 1,
    });
    for (let i = 0; i < 24; i++) disc(c, pick(r, BRIGHT), 164 + (i % 6) * 15, 116 + ((i / 6) | 0) * 30, 6.5);
    R(c, '#4a4036', 158, 236, 98, 20);
  },
  phones(c, r) {
    R(c, '#f4f7ff', 0, 0, 256, 256);
    R(c, '#e0218a', 0, 0, 256, 20);
    for (let i = 0; i < 5; i++) {
      R(c, pick(r, ['#1c5ce0', '#e0218a', '#ffcf1a', '#12b5a5', '#6a2ff0']), 6 + i * 50, 28, 45, 66);
      R(c, '#111', 20 + i * 50, 38, 17, 40);
      R(c, '#9fe0ff', 22 + i * 50, 41, 13, 32);
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 18; i++) {
        R(c, '#15161a', 6 + i * 14, 104 + j * 25, 10, 19);
        R(c, pick(r, ['#6ad0ff', '#ff9ad0', '#ffe27a', '#8affc0', '#fff']), 7.5 + i * 14, 106 + j * 25, 7, 14);
      }
    person(c, 120, 252, 120, '#1c5ce0');
  },
  grocery(c, r) {
    R(c, '#e8e4d2', 0, 0, 256, 256);
    shelves(c, r, 4, 16, 156, 214, 8, BRIGHT, { back: '#6a5a44', dense: 0.9 });
    R(c, '#d8f2ff', 168, 30, 80, 200);
    shelves(c, r, 172, 38, 72, 186, 6, ['#d9352b', '#f07a1e', '#2f9e4f', '#4a2412', '#2c6fd1', '#fff'], {
      back: '#f0fbff',
      board: '#9cc',
      tall: 0.88,
      round: 1,
    });
    R(c, '#c4161c', 168, 16, 80, 14);
  },
  massage(c) {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#e8bf86');
    g.addColorStop(1, '#8a5a34');
    R(c, g, 0, 0, 256, 256);
    for (let i = 0; i < 3; i++) {
      R(c, '#f7ecd6', 16 + i * 82, 40, 62, 92);
      R(c, '#c9e2ea', 20 + i * 82, 44, 54, 84);
      for (let j = 0; j < 5; j++) disc(c, '#fff6d8', 16 + i * 82 + j * 15.5, 38, 3.5);
      lampGlow(c, 47 + i * 82, 40, 50, 'rgba(255,220,150,.5)');
      R(c, '#7a2f56', 26 + i * 82, 170, 44, 60);
      R(c, '#a24878', 26 + i * 82, 160, 44, 26);
    }
    person(c, 128, 246, 118, '#7a2f56');
  },
  home(c, r) {
    R(c, '#c9d6c4', 0, 0, 256, 256);
    R(c, '#8aa08c', 0, 170, 256, 86);
    R(c, '#15161a', 26, 118, 78, 50);
    R(c, '#8fd0ff', 30, 122, 70, 42);
    lampGlow(c, 65, 142, 70, 'rgba(120,190,255,.55)');
    R(c, '#5a3a22', 14, 168, 104, 40);
    for (let i = 0; i < 5; i++)
      (R(c, '#6a4a2a', 18 + i * 44, 26, 32, 40), R(c, pick(r, ['#e8dcc0', '#c8b89a', '#dfe6ea']), 21 + i * 44, 29, 26, 34));
    shrine(c, 178, 78);
    R(c, '#7a2a24', 140, 178, 104, 62);
    R(c, '#99352c', 140, 160, 104, 26);
    person(c, 190, 238, 104, '#f4f1e6', '#4a5a7a');
  },
  garage(c, r) {
    R(c, '#5c5a55', 0, 0, 256, 256);
    R(c, '#3a4a5a', 90, 20, 120, 90);
    for (let i = 0; i < 40; i++)
      R(c, pick(r, ['#c8ccd0', '#d9352b', '#f2b21a', '#1a1a1d']), 94 + r() * 108, 24 + r() * 60, 3 + r() * 4, 10 + r() * 20);
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 7; j++) {
        R(c, '#17171a', 6 + k * 27, 230 - j * 25, 26, 23);
        R(c, '#34343a', 8 + k * 27, 238 - j * 25, 22, 4);
      }
    R(c, '#c4161c', 110, 140, 60, 100);
    for (let j = 0; j < 6; j++) R(c, '#8e0d10', 112, 144 + j * 16, 56, 2);
    shelves(c, r, 184, 126, 66, 110, 5, ['#f2b21a', '#d9352b', '#2c6fd1', '#1a1a1d', '#2f9e4f'], { round: 1 });
  },
  cafe(c, r) {
    R(c, '#2a211b', 0, 0, 256, 256);
    for (let i = 0; i < 20; i++) R(c, i % 2 ? '#7a5232' : '#6a4528', 0, 100 + i * 8, 256, 7);
    R(c, '#12100e', 20, 18, 130, 70);
    c.fillStyle = '#f4e6cb';
    fit(c, word('ताजा चहा'), FONTS.PEN, 30, 24, 60, 18, { weight: 400 });
    for (let j = 0; j < 5; j++)
      (R(c, 'rgba(244,230,203,.8)', 30, 48 + j * 7, 30 + r() * 40, 2), R(c, '#e8b84a', 120, 48 + j * 7, 14, 2));
    shelves(c, r, 162, 18, 88, 78, 3, ['#f4f1e6', '#c9a26a', '#3a2a1c', '#d8d2c4', '#8a5a34'], {
      back: '#1c1612',
      board: '#a87a4a',
    });
    person(c, 150, 236, 122, '#2f4a3a');
    R(c, '#d8cbb4', 30, 160, 180, 10);
    R(c, '#4a3524', 30, 170, 180, 86);
    R(c, '#b8bcc0', 60, 128, 46, 32);
    for (const x of [40, 110, 180]) {
      R(c, '#111', x, 0, 1.5, 24);
      disc(c, '#fff0c0', x, 30, 7);
      lampGlow(c, x, 30, 46, 'rgba(255,200,110,.8)');
    }
  },
  store(c, r) {
    R(c, '#8a8478', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) {
      let x = -r() * 20;
      while (x < 256) {
        const w = 24 + r() * 30;
        R(c, pick(r, ['#b98a55', '#a87a48', '#c89a64', '#9a6c3e']), x, 250 - (j + 1) * 29, w, 28);
        R(c, 'rgba(0,0,0,.25)', x + w - 1.5, 250 - (j + 1) * 29, 1.5, 28);
        R(c, '#e8d8b8', x + w * 0.4, 250 - (j + 1) * 29, 4, 28);
        if (r() < 0.4) R(c, '#c4161c', x + 5, 236 - (j + 1) * 29 + 8, 10, 6);
        x += w + 1;
      }
    }
  },
  herbs(c, r) {
    R(c, '#4a2412', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 12; i++) {
        R(c, '#7a4322', 5 + i * 20.6, 96 + j * 17, 18.6, 15);
        R(c, '#f0d9a0', 9 + i * 20.6, 99 + j * 17, 10, 6);
        disc(c, '#e8b84a', 14 + i * 20.6, 108 + j * 17, 1.6);
      }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 15; i++) {
        R(c, pick(r, ['#c88a4a', '#8a4a22', '#d8b070', '#6a7a4a', '#b0603a']), 6 + i * 16.6, 14 + j * 27, 12, 17);
        R(c, '#c4161c', 6 + i * 16.6, 11 + j * 27, 12, 4);
      }
      R(c, '#c8964a', 0, 32 + j * 27, 256, 2.5);
    }
    person(c, 90, 252, 116, '#e8e4da');
    shrine(c, 210, 200);
  },
  clothes(c, r) {
    R(c, '#f0ece4', 0, 0, 256, 256);
    for (let j = 0; j < 3; j++) {
      R(c, '#9aa0a5', 4, 20 + j * 78, 248, 3);
      let x = 6;
      while (x < 246) {
        const w = 6 + r() * 7,
          h = 40 + r() * 26;
        R(c, pick(r, [...BRIGHT, '#1b1b20', '#f7c9d8', '#a8c8e8']), x, 24 + j * 78, w, h);
        R(c, 'rgba(0,0,0,.2)', x + w - 1.5, 24 + j * 78, 1.5, h);
        x += w + 0.6;
      }
    }
  },
  karaoke(c, r) {
    R(c, '#1a0a26', 0, 0, 256, 256);
    lampGlow(c, 60, 60, 120, 'rgba(255,40,170,.75)');
    lampGlow(c, 200, 80, 120, 'rgba(40,140,255,.7)');
    c.lineWidth = 4;
    c.strokeStyle = '#ff6ad8';
    c.strokeRect(20, 26, 90, 60);
    R(c, '#bfe8ff', 28, 34, 74, 44);
    c.strokeStyle = '#5ae0ff';
    c.beginPath();
    c.arc(186, 62, 30, 0, 7);
    c.stroke();
    shelves(c, r, 130, 110, 116, 70, 3, ['#d9a03a', '#5a2a14', '#2f9e4f', '#c8e8ff', '#d9352b'], {
      back: '#3a1a56',
      board: '#ff8ae0',
      dense: 1.2,
    });
    R(c, '#5a1a4a', 0, 196, 256, 60);
    person(c, 90, 250, 118, '#1c1c24');
  },
  clinic(c) {
    R(c, '#eef4f4', 0, 0, 256, 256);
    R(c, '#b9d6d6', 0, 180, 256, 76);
    R(c, '#0a7bb5', 0, 24, 256, 8);
    disc(c, '#222', 206, 66, 17);
    disc(c, '#fff', 206, 66, 15);
    R(c, '#222', 205, 54, 2, 13);
    R(c, '#222', 206, 65, 9, 2);
    R(c, '#c9b79a', 30, 60, 56, 128);
    R(c, '#dfeaf0', 38, 68, 40, 60);
    person(c, 160, 214, 112, '#3f9aa0', '#2f7a82');
    R(c, '#f7f7f4', 104, 150, 150, 66);
    R(c, 'rgba(20,60,70,.18)', 104, 152, 150, 8);
    R(c, '#7fb6bd', 104, 186, 150, 5);
    R(c, '#c8ccd0', 104, 146, 150, 6);
    for (let i = 0; i < 3; i++) (R(c, '#dcdfe2', 104 + i * 28, 52, 22, 30), R(c, '#8ab', 107 + i * 28, 56, 16, 14));
  },
};
const FRONTS = {
  noodles(c, r) {
    R(c, '#aeb6ba', 0, 150, 116, 92);
    R(c, '#dfe5e8', 0, 146, 116, 7);
    R(c, 'rgba(215,240,250,.85)', 6, 92, 74, 54);
    for (let i = 0; i < 9; i++)
      R(c, pick(r, ['#c4602a', '#a8322a', '#e8c890', '#7a3a1c']), 11 + i * 7.5, 100, 5.5, 26 + r() * 10);
    R(c, '#f0b0a0', 10, 132, 66, 12);
    disc(c, '#8d9599', 98, 142, 17, 9);
    R(c, '#c4161c', 0, 172, 116, 26);
    R(c, '#ffe45c', 10, 181, 90, 8);
    table(c, 140, 100);
    stool(c, 134, '#d9352b');
    stool(c, 176, '#2c6fd1');
    stool(c, 222, '#d9352b');
    for (const x of [156, 184, 212]) R(c, pick(r, ['#c4161c', '#f2b21a', '#f4f1e6']), x, 162, 8, 14);
    R(c, '#222', 60, 0, 2, 40);
    disc(c, '#fffbe8', 61, 46, 11);
  },
  pharmacy(c, r) {
    R(c, '#f7f9f8', 14, 172, 228, 78);
    R(c, '#bfe6d2', 18, 178, 220, 48);
    for (let i = 0; i < 44; i++) R(c, pick(r, BRIGHT), 21 + (i % 22) * 9.8, 184 + ((i / 22) | 0) * 21, 7, 15);
    R(c, '#0b7a3c', 14, 236, 228, 10);
  },
  gold(c) {
    R(c, '#c4161c', 6, 176, 244, 76);
    R(c, '#ffd35a', 6, 172, 244, 6);
    R(c, '#fff3cf', 12, 182, 232, 34);
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = '#e8a21a';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(20 + i * 8.8, 198, 4.6, 0, 7);
      c.stroke();
    }
    R(c, '#ffd35a', 20, 228, 216, 3);
    for (const x of [70, 186]) {
      R(c, '#5a0508', x, 0, 1.5, 26);
      disc(c, '#e8201c', x, 42, 17, 14);
      R(c, '#ffd35a', x - 7, 27, 14, 3);
      R(c, '#ffd35a', x - 7, 55, 14, 3);
      R(c, '#ffb020', x - 1, 58, 3, 14);
    }
  },
  tailor(c) {
    for (const [x, k, t] of [
      [58, '#1c2a4a', '#a8322a'],
      [128, '#2c2c30', '#d8a24a'],
      [200, '#5a5a62', '#22304e'],
    ]) {
      disc(c, '#e0c8a8', x, 88, 9, 11);
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(x - 30, 112);
      c.lineTo(x - 9, 102);
      c.lineTo(x + 9, 102);
      c.lineTo(x + 30, 112);
      c.lineTo(x + 25, 196);
      c.lineTo(x - 25, 196);
      c.closePath();
      c.fill();
      c.fillStyle = '#f7f4ee';
      c.beginPath();
      c.moveTo(x - 8, 102);
      c.lineTo(x + 8, 102);
      c.lineTo(x, 142);
      c.fill();
      R(c, t, x - 2, 106, 4, 30);
      R(c, '#8a6a4a', x - 1.5, 196, 3, 52);
      R(c, '#5a4230', x - 14, 247, 28, 5);
    }
  },
  hardware(c, r) {
    for (let i = 0; i < 16; i++) R(c, pick(r, ['#2c6fd1', '#f4f1e6', '#f2b21a', '#8b8f94']), 6 + i * 5, 60 + r() * 50, 4, 190);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3 - (i % 2); j++) {
        R(c, pick(r, ['#d9352b', '#2c6fd1', '#2f9e4f', '#f2b21a']), 104 + i * 30, 226 - j * 27, 26, 25);
        R(c, 'rgba(255,255,255,.6)', 108 + i * 30, 233 - j * 27, 18, 9);
      }
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = pick(r, ['#f2b21a', '#1a1a1d', '#2f9e4f']);
      c.lineWidth = 6;
      c.beginPath();
      c.arc(130 + i * 34, 34, 13, 0, 7);
      c.stroke();
    }
  },
  phones(c, r) {
    R(c, '#1c5ce0', 0, 176, 256, 76);
    R(c, '#eaf6ff', 6, 180, 244, 38);
    for (let i = 0; i < 24; i++) {
      R(c, '#15161a', 10 + i * 10, 188, 7, 22);
      R(c, pick(r, ['#6ad0ff', '#ff9ad0', '#ffe27a', '#fff']), 11 + i * 10, 190, 5, 17);
    }
    c.fillStyle = '#fff36a';
    fit(c, word('कॉपी-प्रिंट व रिपेअर'), FONTS.TH, 20, 224, 216, 20, { weight: 800 });
  },
  grocery(c, r) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 1 + ((i * 7) % 3); j++) {
        R(c, ['#d9352b', '#2c6fd1', '#f2b21a'][(i + j) % 3], 4 + i * 28, 224 - j * 26, 26, 26);
        for (let q = 0; q < 4; q++) disc(c, pick(r, ['#5a2a14', '#2f9e4f', '#e8d8b8']), 8 + i * 28 + q * 6, 224 - j * 26, 2.6);
        R(c, 'rgba(0,0,0,.28)', 4 + i * 28, 234 - j * 26, 26, 5);
      }
    for (let i = 0; i < 3; i++) {
      disc(c, '#efe7d6', 190 + i * 24, 214 - (i % 2) * 14, 14, 22);
      R(c, '#c4161c', 182 + i * 24, 208 - (i % 2) * 14, 16, 5);
    }
    for (let i = 0; i < 22; i++) R(c, pick(r, BRIGHT), 6 + i * 11.4, 0, 9, 24 + r() * 22);
  },
  massage(c) {
    for (const x of [16, 100, 184]) {
      c.fillStyle = '#8a4a2a';
      c.beginPath();
      c.roundRect(x, 150, 56, 66, 12);
      c.fill();
      R(c, '#b46a40', x + 6, 156, 44, 40);
      R(c, '#e8dcc4', x + 8, 200, 40, 14);
      R(c, '#5a2f18', x + 2, 214, 52, 24);
      R(c, '#b46a40', x + 10, 236, 36, 14);
    }
  },
  home(c) {
    moto(c, 20, '#c4161c');
    R(c, '#3a4a5a', 170, 150, 50, 6);
    R(c, '#3a4a5a', 174, 156, 5, 96);
    R(c, '#3a4a5a', 210, 156, 5, 96);
    for (let i = 0; i < 3; i++) R(c, ['#2f9e4f', '#d9352b', '#2c6fd1'][i], 176 + i * 13, 134, 10, 16);
  },
  garage(c) {
    moto(c, 6, '#1c5ce0');
    moto(c, 132, '#d9352b');
    R(c, '#f2b21a', 118, 218, 22, 32);
    person(c, 126, 250, 78, '#3a4a5a');
  },
  cafe(c) {
    for (const x of [26, 156]) {
      R(c, '#a87a4a', x, 178, 74, 6);
      R(c, '#1a1a1d', x + 35, 184, 4, 66);
      R(c, '#1a1a1d', x + 18, 248, 38, 4);
      R(c, '#f4f1e6', x + 16, 168, 11, 10);
      R(c, '#f4f1e6', x + 46, 168, 11, 10);
      for (const q of [-18, 74]) {
        R(c, '#c8a06a', x + q, 206, 20, 5);
        R(c, '#c8a06a', x + (q < 0 ? q : q + 16), 168, 4, 42);
        R(c, '#1a1a1d', x + q + 2, 210, 3, 42);
        R(c, '#1a1a1d', x + q + 15, 210, 3, 42);
      }
    }
    person(c, 88, 236, 92, '#c86a8a');
  },
  store(c, r) {
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 1 + ((i * 5) % 4); j++) {
        R(c, pick(r, ['#c89a64', '#b98a55', '#a87a48', '#d8d2c4']), 4 + i * 36, 220 - j * 31, 34, 30);
        R(c, '#e8d8b8', 18 + i * 36, 220 - j * 31, 5, 30);
      }
  },
  herbs(c, r) {
    R(c, '#5a2a14', 0, 178, 256, 74);
    R(c, '#c8964a', 0, 172, 256, 7);
    for (let i = 0; i < 13; i++) {
      R(c, 'rgba(230,240,235,.95)', 6 + i * 19.4, 140, 15, 32);
      R(c, pick(r, ['#8a4a22', '#c88a4a', '#6a7a4a', '#b0603a']), 8 + i * 19.4, 150, 11, 21);
      R(c, '#c4161c', 6 + i * 19.4, 136, 15, 6);
    }
  },
  clothes(c, r) {
    for (const x of [8, 136]) {
      R(c, '#c8ccd0', x, 118, 112, 4);
      R(c, '#c8ccd0', x + 4, 118, 4, 132);
      R(c, '#c8ccd0', x + 104, 118, 4, 132);
      let q = x + 8;
      while (q < x + 100) {
        const w = 5 + r() * 6;
        R(c, pick(r, [...BRIGHT, '#1b1b20', '#f7c9d8']), q, 122, w, 62 + r() * 26);
        q += w + 0.5;
      }
    }
  },
  karaoke(c) {
    R(c, '#3a1a4a', 0, 180, 256, 72);
    R(c, '#ff5ad0', 0, 176, 256, 5);
    for (let i = 0; i < 5; i++) {
      disc(c, '#1a1a24', 28 + i * 50, 206, 14, 6);
      R(c, '#8a8f98', 26 + i * 50, 208, 4, 44);
    }
    person(c, 78, 214, 92, '#e0218a');
    person(c, 178, 214, 92, '#2c6fd1');
  },
  clinic(c, r) {
    for (let i = 0; i < 4; i++) {
      const g = c.createLinearGradient(0, 180, 0, 217);
      g.addColorStop(0, '#4aa6cc');
      g.addColorStop(0.62, '#1f6f94');
      g.addColorStop(0.64, '#57b2d6');
      g.addColorStop(1, '#2c8fb8');
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(14 + i * 42, 180, 36, 37, 5);
      c.fill();
      R(c, '#9aa0a5', 18 + i * 42, 217, 4, 34);
      R(c, '#9aa0a5', 42 + i * 42, 217, 4, 34);
    }
    potted(c, r, 220, 252, 96);
  },
};
// 2048 x 1024. Back walls fill their cell; the goods sit on a clear ground so the wall shows between them.
export const roomJobs = (c) =>
  ROOMS.flatMap((k, i) => {
    const x = (i % 8) * 256,
      y = (i >> 3) * 256,
      r = dice(977 + i * 131);
    return [
      () =>
        inCell(c, x, y, 256, 256, () => {
          BACKS[k](c, r);
          const g = c.createLinearGradient(0, 0, 0, 256);
          g.addColorStop(0, 'rgba(255,255,255,.10)');
          g.addColorStop(0.6, 'rgba(0,0,0,0)');
          g.addColorStop(1, 'rgba(0,0,0,.30)');
          R(c, g, 0, 0, 256, 256);
        }),
      () => inCell(c, x, y + 512, 256, 256, () => FRONTS[k](c, r)),
    ];
  });
