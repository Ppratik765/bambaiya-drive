// Everything printed: pier numbers, station signs, line maps, train displays and invented adverts, drawn once on a canvas.
import * as THREE from 'three';
import { spent } from '../hooks.js';
import { renderer } from '../engine.js';
import { STATIONS } from './line.js';
const W = 2048,
  H = 2816;
const rect = (x, y, w, h, m = 1) => [(x + m) / W, 1 - (y + h - m) / H, (x + w - m) / W, 1 - (y + m) / H];
export const ORDER = STATIONS.map((s) => s.id);
export const UV = {
  number: (n) => rect(((n - 1) % 32) * 64, Math.floor((n - 1) / 32) * 32, 64, 32, 0.5),
  name: (id) => rect(0, 128 + ORDER.indexOf(id) * 96, 512, 96),
  fascia: (id) => rect(512, 128 + ORDER.indexOf(id) * 96, 640, 96),
  way: (i) => rect(1152, 128 + i * 80, 896, 80),
  poster: (i) => rect((i & 7) * 256, 608, 256, 512, 2),
  wide: (i) => rect((i & 3) * 512, 1120 + ((i >> 2) & 1) * 256, 512, 256, 2),
  map: rect(0, 1632, 2048, 128),
  board: (i) => rect((i & 3) * 512, 1760, 512, 128),
  led: (i) => rect((i & 3) * 256, 1888, 256, 64),
  gate: rect(1024, 1888, 160, 160),
  vending: rect(1184, 1888, 96, 160),
  tickets: rect(1280, 1888, 128, 160),
  area: rect(1408, 1888, 224, 160),
  strip: rect(0, 1952, 1024, 48),
  plain: rect(1700, 1960, 8, 8),
  // eight shops: sign, shelves behind the counter, front of the counter
  sign: (i) => rect((i & 3) * 512, 2048 + (i >> 2) * 384, 512, 72, 2),
  shop: (i) => rect((i & 3) * 512, 2120 + (i >> 2) * 384, 512, 222, 2),
  counter: (i) => rect((i & 3) * 512, 2342 + (i >> 2) * 384, 512, 90, 2),
};
const F = 'Kanit, "Noto Sans Thai", "Leelawadee UI", Thonburi, sans-serif';
function posters(g) {
  const T = (s, x, y, size, color, align = 'left', weight = 600, max = 0) => {
    g.font = `${weight} ${size}px ${F}`;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(s, x, y, max || undefined);
  };
  const wash = (x, y, w, h, a, b, tilt = 0) => {
    const q = g.createLinearGradient(x, y, x + w * tilt, y + h);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
  };
  const disc = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const poly = (c, ...p) => {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.fill();
  };
  // each picture is drawn in a box w x h, so the same campaign fills a poster and a banner
  const art = [
    (w, h) => {
      wash(0, 0, w, h, '#ffb45e', '#c2410c');
      const x = w * (h > w ? 0.5 : 0.8),
        y = h * (h > w ? 0.6 : 0.62),
        s = Math.min(w, h) * 0.3;
      poly('#f6e3c8', x - s * 0.62, y - s, x + s * 0.62, y - s, x + s * 0.45, y + s, x - s * 0.45, y + s);
      poly(
        '#d9641c',
        x - s * 0.56,
        y - s * 0.6,
        x + s * 0.56,
        y - s * 0.6,
        x + s * 0.43,
        y + s * 0.94,
        x - s * 0.43,
        y + s * 0.94,
      );
      for (let i = 0; i < 6; i++)
        disc(x + Math.sin(i * 2.1) * s * 0.33, y - s * 0.4 + ((i * 37) % 50) * s * 0.018, s * 0.13, 'rgba(255,236,206,.45)');
      poly('#4a2511', x + s * 0.1, y - s * 1.45, x + s * 0.22, y - s * 1.45, x + s * 0.1, y, x, y);
      T('ชาเย็นบ้านสวน', w * 0.07, h * 0.16, Math.min(w * 0.13, 46), '#fff');
      T('หวานน้อย สดชื่นมาก', w * 0.07, h * 0.16 + 34, 22, '#ffe9c9', 'left', 400);
      T('BAAN SUAN TEA', w * 0.07, h - 22, 20, '#fff', 'left', 500);
    },
    (w, h) => {
      wash(0, 0, w, h, '#0c1c3f', '#3b6ea8');
      for (let i = 0; i < 9; i++) {
        const bw = w * 0.09,
          bh = h * (0.18 + 0.33 * Math.abs(Math.sin(i * 1.9 + 0.7)));
        g.fillStyle = `rgba(${190 + i * 6},${205 + i * 4},235,${0.25 + 0.07 * i})`;
        g.fillRect(w * 0.06 + i * w * 0.1, h * 0.84 - bh, bw, bh);
        g.fillStyle = 'rgba(255,214,140,.8)';
        for (let k = 0; k < 9; k++)
          if ((i * 7 + k * 5) % 3)
            g.fillRect(
              w * 0.06 + i * w * 0.1 + 4 + (k % 3) * bw * 0.28,
              h * 0.84 - bh + 8 + Math.floor(k / 3) * 14,
              bw * 0.16,
              7,
            );
      }
      T('ลานดาว คอนโด', w / 2, h * 0.15, Math.min(w * 0.13, 44), '#fff', 'center');
      T('LANDAO RESIDENCES', w / 2, h * 0.15 + 28, 18, '#cfe0ff', 'center', 400);
      T('เริ่ม 3.9 ล้าน', w / 2, h * 0.94, 32, '#ffd98a', 'center');
    },
    (w, h) => {
      wash(0, 0, w, h, '#10181f', '#5c1220');
      disc(w * 0.62, h * 0.4, Math.min(w, h) * 0.3, '#d8402f');
      poly('#080b0f', w * 0.3, h, w * 0.42, h * 0.42, w * 0.5, h * 0.36, w * 0.58, h * 0.42, w * 0.72, h);
      disc(w * 0.5, h * 0.33, Math.min(w, h) * 0.07, '#080b0f');
      g.strokeStyle = 'rgba(220,230,240,.35)';
      for (let i = 0; i < 70; i++) {
        const x = (i * 97) % w,
          y = (i * 61) % h;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - 5, y + 24);
        g.stroke();
      }
      T('คืนฝนสุดท้าย', w / 2, h * 0.78, Math.min(w * 0.16, 54), '#fff', 'center');
      T('THE LAST RAIN', w / 2, h * 0.78 + 28, 20, '#e9c7b7', 'center', 400);
      T('เข้าฉายแล้ววันนี้', w / 2, h * 0.95, 18, '#fff', 'center', 400);
    },
    (w, h) => {
      wash(0, 0, w, h, '#fff3b0', '#f7b500');
      for (let i = 0; i < 5; i++) {
        const x = w * (0.2 + 0.16 * i),
          y = h * (0.56 + 0.1 * Math.sin(i * 2));
        g.fillStyle = i & 1 ? '#f59e0b' : '#facc15';
        g.beginPath();
        g.ellipse(x, y, w * 0.12, w * 0.085, 0.6 + i, 0, 7);
        g.fill();
        poly('#2f7d32', x, y - w * 0.1, x + w * 0.08, y - w * 0.16, x + w * 0.03, y - w * 0.08);
      }
      T('มะม่วงเฟส', w / 2, h * 0.2, Math.min(w * 0.2, 60), '#14532d', 'center', 700);
      T('MANGO FEST', w / 2, h * 0.2 + 32, 24, '#166534', 'center', 500);
      T('ข้าวเหนียวมะม่วง 99.-', w / 2, h * 0.92, 24, '#7c2d12', 'center');
    },
    (w, h) => {
      wash(0, 0, w, h, '#fde7ee', '#f3a6bd', 0.4);
      const x = w * (h > w ? 0.5 : 0.78),
        y = h * 0.58,
        s = Math.min(w, h) * 0.26;
      g.fillStyle = '#fffafc';
      g.fillRect(x - s * 0.4, y - s * 0.6, s * 0.8, s * 1.7);
      g.fillStyle = '#c0567a';
      g.fillRect(x - s * 0.18, y - s * 1.1, s * 0.36, s * 0.5);
      T('MILA', x, y + s * 0.3, s * 0.27, '#c0567a', 'center', 400);
      T('ผิวฉ่ำใน 7 วัน', w * 0.08, h * 0.15, Math.min(w * 0.13, 42), '#8f2d50');
      T('ไมลา ซิกา เซรั่ม', w * 0.08, h * 0.15 + 30, 20, '#a94c6c', 'left', 400);
    },
    (w, h) => {
      wash(0, 0, w, h, '#05a3b8', '#0b3d63', 0.5);
      for (let i = 5; i > 0; i--)
        disc(w * 0.8, h * 0.62, i * Math.min(w, h) * 0.11, `rgba(255,255,255,${0.09 + 0.03 * (5 - i)})`);
      T('ฟ้าใส', w * 0.07, h * 0.2, Math.min(w * 0.22, 64), '#fff', 'left', 700);
      T('เน็ตไม่อั้น ไม่ลดสปีด', w * 0.07, h * 0.2 + 34, 22, '#d7f7ff', 'left', 400);
      T('299.-', w * 0.07, h * 0.86, Math.min(w * 0.3, 92), '#fff36b', 'left', 700);
    },
    (w, h) => {
      wash(0, 0, w, h, '#ffd9a0', '#7c9cc4');
      disc(w * 0.7, h * 0.36, Math.min(w, h) * 0.1, '#fff4d6');
      ['#7f93b8', '#5a7598', '#3d5c70', '#24423f'].forEach((c, k) => {
        const p = [0, h];
        for (let i = 0; i <= 8; i++) p.push((w * i) / 8, h * (0.5 + 0.1 * k) + Math.sin(i * 1.7 + k * 2) * h * 0.06);
        p.push(w, h);
        poly(c, ...p);
      });
      T('ขึ้นเหนือกัน', w * 0.07, h * 0.16, Math.min(w * 0.17, 54), '#3a2c26');
      T('GO NORTH THIS WINTER', w * 0.07, h * 0.16 + 26, 17, '#5a463b', 'left', 500);
      T('รถไฟตู้นอน เริ่ม 890.-', w * 0.07, h * 0.95, 20, '#fff', 'left', 500);
    },
    (w, h) => {
      wash(0, 0, w, h, '#b91c1c', '#5f0f0f');
      const x = w * (h > w ? 0.5 : 0.76),
        y = h * 0.58,
        s = Math.min(w, h) * 0.32;
      disc(x, y, s, '#fff7ea');
      disc(x, y, s * 0.84, '#e39a3b');
      g.strokeStyle = '#ffe39a';
      g.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.arc(x + Math.sin(i) * s * 0.3, y + Math.cos(i * 1.7) * s * 0.3, s * (0.15 + (i % 4) * 0.08), i, i + 3);
        g.stroke();
      }
      g.lineWidth = 1;
      disc(x + s * 0.3, y - s * 0.2, s * 0.22, '#fff');
      disc(x + s * 0.3, y - s * 0.2, s * 0.1, '#f59e0b');
      T('หมีหิว บะหมี่ชามโต', w * 0.07, h * 0.15, Math.min(w * 0.115, 42), '#fff');
      T('อิ่มเดียว 59.-', w * 0.07, h * 0.93, 32, '#ffe08a');
    },
  ];
  const place = (f, x, y, w, h) => {
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    f(w, h);
    g.restore();
  };
  art.forEach((f, i) => {
    place(f, i * 256, 608, 256, 512);
    place(art[(i * 3 + 1) % 8], (i & 3) * 512, 1120 + (i >> 2) * 256, 512, 256);
  });
  return T;
}
// The shops of the concourse. goods: how the shelves are filled; ink, tint: sign and walls
const SHOPS = [
  { th: 'เบเกอรี่ปุยฝ้าย', en: 'PUIFAI BAKERY', ink: '#6b2f12', on: '#ffe7bf', tint: '#e9cfa6', goods: 'bread' },
  { th: 'ชาดอยหมอก', en: 'MOK TEA', ink: '#0f5a46', on: '#eafff4', tint: '#cfe3d2', goods: 'menu' },
  { th: 'ร้านสะดวกแวะ', en: 'WAE MART', ink: '#c2410c', on: '#ffffff', tint: '#eef0ee', goods: 'packs' },
  { th: 'เคสมือถือ โฟนโฟน', en: 'CASES & CABLES', ink: '#1d2a6b', on: '#bfe0ff', tint: '#dfe3f2', goods: 'cases' },
  { th: 'น้ำผลไม้ปั่นสด', en: 'FRESH JUICE', ink: '#3f7d20', on: '#fff6b8', tint: '#f3efc8', goods: 'fruit' },
  { th: 'หนังสือหัวมุม', en: 'CORNER BOOKS', ink: '#7a1f2b', on: '#ffe9dc', tint: '#e2d6c4', goods: 'books' },
  { th: 'ซาลาเปาอุ่นใจ', en: 'WARM BUNS', ink: '#a31616', on: '#ffe08a', tint: '#f1ddc3', goods: 'bread' },
  { th: 'กาแฟชานชาลา', en: 'PLATFORM COFFEE', ink: '#231a16', on: '#f0c98b', tint: '#c9b8a2', goods: 'menu' },
];
function shops(g, T) {
  SHOPS.forEach((q, i) => {
    const x = (i & 3) * 512,
      y = 2048 + (i >> 2) * 384;
    let s = 91 + i * 733;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
      box = (c, a, b, w, h) => {
        g.fillStyle = c;
        g.fillRect(x + a, y + b, w, h);
      };
    g.save();
    g.beginPath();
    g.rect(x, y, 512, 384);
    g.clip();
    box(q.ink, 0, 0, 512, 72);
    T(q.th, x + 20, y + 49, 44, q.on, 'left', 600, 330);
    T(q.en, x + 494, y + 46, 22, q.on, 'right', 500, 150);
    // back wall, darker towards the top corners
    const w = g.createLinearGradient(x, y + 72, x, y + 294);
    w.addColorStop(0, '#fff7e6');
    w.addColorStop(0.25, q.tint);
    w.addColorStop(1, '#6f665a');
    g.fillStyle = w;
    g.fillRect(x, y + 72, 512, 222);
    const C = {
      packs: ['#d1493f', '#e9c04b', '#4b9a5b', '#4a78b5', '#efe9dd', '#7a3f8f', '#e0762a', '#2aa6a6'],
      cases: ['#20242c', '#e6a5b8', '#8fb8d8', '#d8d2c8', '#b9364a', '#3c5a4a', '#e9c84b', '#5b4a8f'],
      books: ['#7a2230', '#24435c', '#c9b483', '#3d5a3c', '#a8552a', '#ddd6c6', '#4a3a5c', '#16191d'],
      bread: ['#c98a3c', '#b06a2a', '#e0b066', '#8c4a22', '#d9a45a', '#f1ddb0'],
      fruit: ['#f29a2e', '#e2c02c', '#c9302c', '#6aa52e', '#e86a8a', '#f4e06a'],
    }[q.goods];
    if (q.goods === 'menu') {
      // lit boards of drinks over a row of machines and cups
      for (let k = 0; k < 4; k++) {
        box('#1c1a18', 14 + k * 123, 82, 114, 92);
        for (let j = 0; j < 6; j++) {
          box(['#f3ead6', '#c9b48a'][j & 1], 22 + k * 123, 92 + j * 13, 34 + r() * 26, 4);
          box('#e0a95a', 104 + k * 123, 92 + j * 13, 14, 4);
        }
        g.fillStyle = ['#a8602a', '#4f8a4a', '#d9c3a0', '#7a3a22'][k];
        g.beginPath();
        g.moveTo(x + 84 + k * 123, y + 128);
        g.lineTo(x + 102 + k * 123, y + 128);
        g.lineTo(x + 99 + k * 123, y + 164);
        g.lineTo(x + 87 + k * 123, y + 164);
        g.fill();
      }
      box('#4a443d', 0, 236, 512, 6);
      for (let k = 0; k < 22; k++) box(['#e9e4d8', '#b8b2a6', '#2a2c2e', '#8c4a2a'][(r() * 4) | 0], 8 + k * 23, 236 - 14 - r() * 24, 15, 40); // prettier-ignore
      box('#b9bec0', 190, 186, 96, 50);
      box('#2a2d30', 200, 194, 76, 16);
    } else
      for (let row = 0; row < 4; row++) {
        const base = 124 + row * 46;
        let a = 8;
        while (a < 500) {
          const n = 2 + ((r() * 4) | 0),
            c = C[(r() * C.length) | 0],
            wide = { packs: 13, cases: 15, books: 7, bread: 24, fruit: 17 }[q.goods] * (0.8 + r() * 0.5),
            tall = { packs: 26, cases: 28, books: 31, bread: 13, fruit: 14 }[q.goods] * (0.8 + r() * 0.35);
          for (let k = 0; k < n && a < 500; k++, a += wide + 1.5) {
            if (q.goods === 'fruit' || q.goods === 'bread') {
              g.fillStyle = c;
              g.beginPath();
              g.ellipse(x + a + wide / 2, y + base - tall / 2, wide / 2, tall / 2, 0, 0, 7);
              g.fill();
              box('rgba(255,255,255,.25)', a + wide * 0.3, base - tall * 0.85, wide * 0.3, tall * 0.22);
            } else {
              box(c, a, base - tall, wide, tall);
              box('rgba(255,255,255,.55)', a + 2, base - tall * 0.72, Math.max(1.5, wide - 4), tall * 0.22);
              box('rgba(0,0,0,.28)', a + wide - 1.5, base - tall, 1.5, tall);
            }
          }
          a += 3;
        }
        box('rgba(0,0,0,.30)', 0, base - 36, 512, 5);
        box('#8f8778', 0, base, 512, 4);
        box('#f6d34a', 0, base + 4, 512, 3.5);
        for (let k = 0; k < 17; k++) box('#ffffff', 6 + k * 30 + r() * 6, base + 3.5, 13, 5.5);
      }
    // counter front: colour of the shop, a price, small notices
    box(q.ink, 0, 294, 512, 90);
    box('rgba(255,255,255,.10)', 0, 294, 512, 8);
    box('rgba(0,0,0,.35)', 0, 372, 512, 12);
    T(q.th, x + 24, y + 346, 34, q.on, 'left', 500, 250);
    const price = ['35.-', '45.-', '20.-', '99.-', '40.-', '120.-', '18.-', '55.-'][i];
    g.fillStyle = q.on;
    g.beginPath();
    g.arc(x + 430, y + 336, 32, 0, 7);
    g.fill();
    T(price, x + 430, y + 346, 28, q.ink, 'center', 700, 56);
    for (let k = 0; k < 3; k++) box(['#fff', '#f6d34a', '#dfe9f2'][k], 292 + k * 34, 312 + (k & 1) * 6, 26, 36);
    g.restore();
  });
}
export async function draw() {
  await Promise.race([
    Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 32px Kanit`, 'สยาม Siam 12'))).catch(() => 0),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#20262b';
  g.fillRect(0, 0, W, H);
  const T = posters(g);
  shops(g, T);
  for (let n = 0; n < 128; n++) {
    const x = (n % 32) * 64,
      y = (n >> 5) * 32;
    g.fillStyle = '#e9e6da';
    g.fillRect(x, y, 64, 32);
    T('S' + String(n + 101), x + 32, y + 25, 25, '#1d2a2c', 'center', 600);
  }
  const line = (id) => (id === 'national' || id === 'ratchadamri' ? '#1f8f7a' : id === 'siam' ? '#1f6fae' : '#5b8a3c');
  STATIONS.forEach((s, i) => {
    const y = 128 + i * 96;
    g.fillStyle = '#f4f5f2';
    g.fillRect(0, y, 512, 96);
    g.fillStyle = line(s.id);
    g.fillRect(0, y, 512, 10);
    g.fillRect(14, y + 24, 84, 58);
    T(s.code, 56, y + 65, 34, '#fff', 'center');
    T(s.th, 116, y + 56, 42, '#16242c', 'left', 600, 380);
    T(s.en, 116, y + 86, 25, '#2f4048', 'left', 400, 380);
    g.fillStyle = '#17212a';
    g.fillRect(512, y, 640, 96);
    g.fillStyle = line(s.id);
    g.fillRect(512, y + 84, 640, 12);
    T('สถานี' + s.th, 530, y + 58, 40, '#fff', 'left', 600, 330);
    T(s.en, 1136, y + 56, 34, '#dfe8ea', 'right', 400, 270);
  });
  const way = (i, bg, items) => {
    const y = 128 + i * 80;
    g.fillStyle = bg;
    g.fillRect(1152, y, 896, 80);
    for (const [s, x, dy, size, color, align, weight] of items) T(s, 1152 + x, y + dy, size, color, align, weight);
  };
  const Y = '#ffd34d';
  way(0, '#1d2429', [
    ['\u2190', 20, 56, 46, Y],
    ['ทางออก', 90, 42, 34, Y],
    ['Exit', 90, 68, 22, Y, 'left', 400],
    ['1  2  3', 220, 56, 40, '#fff'],
    ['4  5  6', 676, 56, 40, '#fff', 'right'],
    ['ทางออก', 806, 42, 34, Y, 'right'],
    ['Exit', 806, 68, 22, Y, 'right', 400],
    ['\u2192', 876, 56, 46, Y, 'right'],
  ]);
  way(1, '#3f5c33', [
    ['1', 40, 60, 56, '#fff', 'center'],
    ['ไป คูคต', 90, 40, 32, '#fff'],
    ['To Khu Khot', 90, 68, 23, '#eef7e6', 'left', 400],
    ['หมอชิต  Mo Chit', 870, 52, 28, '#fff', 'right', 400],
  ]);
  way(2, '#3f5c33', [
    ['2', 40, 60, 56, '#fff', 'center'],
    ['ไป เคหะฯ', 90, 40, 32, '#fff'],
    ['To Kheha', 90, 68, 23, '#eef7e6', 'left', 400],
    ['อโศก  Asok', 870, 52, 28, '#fff', 'right', 400],
  ]);
  way(3, '#24564c', [
    ['3', 40, 60, 56, '#fff', 'center'],
    ['ไป บางหว้า', 90, 40, 32, '#fff'],
    ['To Bang Wa', 90, 68, 23, '#e2f5f0', 'left', 400],
    ['ศาลาแดง  Sala Daeng', 870, 52, 28, '#fff', 'right', 400],
  ]);
  way(4, '#24564c', [
    ['4', 40, 60, 56, '#fff', 'center'],
    ['ไป สนามกีฬาแห่งชาติ', 90, 40, 32, '#fff'],
    ['To National Stadium', 90, 68, 23, '#e2f5f0', 'left', 400],
    ['ขบวนถัดไป 2 นาที', 870, 52, 28, '#fff', 'right', 400],
  ]);
  way(5, '#f4f5f2', [
    ['จำหน่ายบัตรโดยสาร', 24, 42, 32, '#1d2a2c'],
    ['Tickets', 24, 68, 22, '#1d2a2c', 'left', 400],
    ['ห้องน้ำ  Toilets', 870, 52, 28, '#1d2a2c', 'right', 400],
  ]);
  // map strip over the doors
  g.fillStyle = '#f7f7f4';
  g.fillRect(0, 1632, 2048, 128);
  for (const [y, c2, names] of [
    [1672, '#5b8a3c', 'หมอชิต,สะพานควาย,อารีย์,สนามเป้า,อนุสาวรีย์ชัยฯ,พญาไท,ราชเทวี,สยาม,ชิดลม,เพลินจิต,นานา,อโศก,พร้อมพงษ์,ทองหล่อ,เอกมัย'],
    [
      1732,
      '#1f8f7a',
      'สนามกีฬาแห่งชาติ,สยาม,ราชดำริ,ศาลาแดง,ช่องนนทรี,เซนต์หลุยส์,สุรศักดิ์,สะพานตากสิน,กรุงธนบุรี,วงเวียนใหญ่,โพธิ์นิมิตร,ตลาดพลู,วุฒากาศ,บางหว้า',
    ],
  ]) {
    g.fillStyle = c2;
    g.fillRect(40, y - 5, 1968, 9);
    const n = names.split(',');
    n.forEach((s, i) => {
      const x = 70 + (i * 1900) / (n.length - 1);
      disc2(g, x, y, 10, c2);
      disc2(g, x, y, 6, '#fff');
      T(s, x, y - 16, 17, '#1d2a2c', 'center', 500);
    });
  }
  [
    ['คูคต  Khu Khot', '2', '7'],
    ['เคหะฯ  Kheha', '1', '6'],
    ['บางหว้า  Bang Wa', '3', '9'],
    ['สนามกีฬาฯ  National Stadium', '2', '8'],
  ].forEach(([s, a, b], i) => {
    const x = i * 512;
    g.fillStyle = '#0b1013';
    g.fillRect(x, 1760, 512, 128);
    T('ขบวนถัดไป  Next train', x + 16, 1788, 20, '#8fd0ff', 'left', 400);
    T(s, x + 16, 1830, 30, '#ffc24a', 'left', 500, 370);
    T(a + ' นาที', x + 496, 1830, 30, '#ffc24a', 'right', 500);
    T(s, x + 16, 1872, 26, '#c98f2c', 'left', 400, 370);
    T(b + ' นาที', x + 496, 1872, 26, '#c98f2c', 'right', 400);
    g.fillStyle = '#080a0b';
    g.fillRect(i * 256, 1888, 256, 64);
    T(s.split('  ')[1], i * 256 + 128, 1933, 34, '#ffb02e', 'center', 500, 240);
  });
  // yellow warning strip for the platform doors
  g.fillStyle = '#f2c230';
  g.fillRect(0, 1952, 1024, 48);
  for (let i = 0; i < 4; i++)
    T('โปรดระวังช่องว่างระหว่างพื้นกับรถไฟฟ้า   MIND THE GAP', i * 256 + 128, 1983, 17, '#1d2a2c', 'center', 500, 244);
  // small machines
  g.fillStyle = '#d9dde0';
  g.fillRect(1024, 1888, 160, 160);
  g.fillStyle = '#20313c';
  g.fillRect(1034, 1898, 140, 60);
  g.fillStyle = '#35d07a';
  g.fillRect(1084, 1908, 40, 40);
  g.fillStyle = '#1f6fae';
  g.fillRect(1024, 1968, 160, 80);
  g.fillStyle = '#c62828';
  g.fillRect(1184, 1888, 96, 160);
  g.fillStyle = '#f3f8fa';
  g.fillRect(1192, 1898, 66, 116);
  for (let i = 0; i < 24; i++) {
    g.fillStyle = ['#1f8f4a', '#e0762a', '#d13b3b', '#2b68b8', '#e8c22c'][(i * 7) % 5];
    g.fillRect(1196 + (i % 6) * 10, 1903 + Math.floor(i / 6) * 28, 7, 19);
  }
  g.fillStyle = '#eef1f2';
  g.fillRect(1280, 1888, 128, 160);
  g.fillStyle = '#1b4d7a';
  g.fillRect(1290, 1898, 108, 74);
  T('ซื้อบัตร', 1344, 1942, 26, '#fff', 'center', 500);
  g.fillStyle = '#7b868c';
  g.fillRect(1296, 1990, 50, 34);
  g.fillStyle = '#eef0ea';
  g.fillRect(1408, 1888, 224, 160);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = ['#d8d2c4', '#c7d9bf', '#d9c9c9', '#cfd6df'][i % 4];
    g.fillRect(1414 + ((i * 53) % 190), 1896 + ((i * 31) % 130), 24, 16);
  }
  g.fillStyle = '#1f8f7a';
  g.fillRect(1408, 1962, 224, 6);
  g.fillStyle = '#ffffff';
  g.fillRect(1690, 1950, 40, 40);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return spent(t);
}
function disc2(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
