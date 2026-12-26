// Shops, schools and adverts of Siam Square, all invented. A brand keeps its colours and lettering wherever it hangs, and there are only
// four shapes of board, so that several hundred signs share a small part of the sign atlas.
// key: [English, Thai, board, lettering, typeface of the kit]
export const BRANDS = {
  moon: ['MOON MILK', 'นมพระจันทร์', 0xcdb8ec, 0x3b1f66, 2],
  paper: ['PAPERBOY', 'เปเปอร์บอย', 0x0d0d0f, 0xf4f1ea, 0],
  nine: ['TUTOR NINE', 'ติวเตอร์ไนน์', 0x0b3fae, 0xffe23a, 0],
  aey: ['MATH BY KRU AEY', 'คณิตครูเอ๋ย', 0xd61f2c, 0xffffff, 0],
  ton: ['BIO LAB P’TON', 'ชีวะพี่ต้น', 0x0e8a4c, 0xf6ffd8, 0],
  glow: ['GLOW DERM', 'โกลว์คลินิก', 0xf7eef0, 0xc2447a, 3],
  snap: ['SNAP SNAP', 'ตู้ถ่ายรูปสแนป', 0xffd91a, 0x111111, 0],
  mango: ['MANGO SOON', 'มะม่วงเร็วๆ นี้', 0xffa812, 0x7a1f06, 2],
  noodle: ['NOODLE No.7', 'เตี๋ยวเบอร์ ๗', 0x9c1713, 0xffe9bd, 1],
  tum: ['TUMTUM SOMTAM', 'ตำตำส้มตำ', 0x2f8f2a, 0xfff04a, 2],
  velvet: ['VELVET DENIM', 'เวลเวทเดนิม', 0x16264f, 0xf0dcc0, 0],
  toki: ['TOKI RAMEN', 'โทกิราเมง', 0x16110f, 0xff5a36, 1],
  hang: ['HANGANG CHICKEN', 'ไก่ทอดฮันกัง', 0xff6a13, 0xffffff, 0],
  sole: ['SOLE SYNDICATE', 'โซลซินดิเคท', 0xe9e9e4, 0x101010, 0],
  thunder: ['LITTLE THUNDER', 'แผ่นเสียงฟ้าร้อง', 0x241033, 0xffb01f, 1],
  bright: ['BRIGHTSIDE DENTAL', 'ทันตกรรมไบรท์ไซด์', 0xe4f7f5, 0x0a7f86, 0],
  eye: ['EYE TO EYE OPTIC', 'แว่นตาอายทูอาย', 0xffffff, 0x1a49b8, 0],
  cloud: ['CLOUD 9 KARAOKE', 'คาราโอเกะคลาวด์', 0x35106b, 0xff8be9, 0],
  lolly: ['LOLLY LAB', 'ลอลลี่แล็บ', 0xff5fa2, 0xffffff, 2],
  pixel: ['PIXEL ARCADE', 'พิกเซลอาเขต', 0x07131f, 0x38f5c8, 0],
  butter: ['BUTTER & BLOOM', 'บัตเตอร์บลูม', 0xf6e2b4, 0x5b3414, 3],
  under: ['UNDERLINE BOOKS', 'หนังสือขีดเส้นใต้', 0xefe6d2, 0xb3241c, 3],
  pim: ['ENGLISH KRU PIM', 'อังกฤษครูพิม', 0x6d1f8f, 0xffe95e, 0],
  octet: ['OCTET CHEMISTRY', 'เคมีออกเทต', 0x083b52, 0x7ff0ff, 0],
  nail: ['NAILED!', 'ทำเล็บเนลด์', 0xffc4d3, 0xa3174f, 2],
  hair: ['HAIR HARBOUR', 'ท่าเรือทำผม', 0x1c3a3c, 0xe8f5e6, 0],
  guitar: ['GOOD GUITAR', 'กู๊ดกีตาร์', 0x4a1a0c, 0xffc65a, 1],
  toy: ['TOY TRAFFIC', 'ทอยทราฟฟิก', 0x12a5d8, 0xfff35a, 2],
  matcha: ['MATCHA MOOD', 'มัทฉะมูด', 0x466b2c, 0xf5f0da, 3],
  crispy: ['CRISPY CLOUD', 'ขนมปังปุยเมฆ', 0xfff6e2, 0xe0701a, 2],
  loud: ['LOUD GARDEN', 'ลาวด์การ์เดน', 0x120c14, 0xff3b30, 1],
  pailin: ['PAILIN BANK', 'ธนาคารไพลิน', 0x14328c, 0xffffff, 0],
  orbit: ['ORBIT MOBILE', 'ออร์บิทโมบาย', 0x8fdc1e, 0x0d2a10, 0],
  phys: ['PHYSICS x2', 'ฟิสิกส์คูณสอง', 0xf4a300, 0x1b1b3a, 0],
  dorm: ['LAUNDRY DAY', 'วันซักผ้า', 0x2f7de0, 0xffffff, 2],
  sugar: ['SUGAR ALLEY', 'ซอยน้ำตาล', 0xf9d0e6, 0x7c1c86, 2],
  octo: ['OCTO BALL', 'หมึกบอล', 0xe2231a, 0xffffff, 2],
  fern: ['FERN & FRIENDS', 'เฟิร์นกับเพื่อน', 0x12402c, 0xdff2c4, 3],
}; // prettier-ignore
export const KEYS = Object.keys(BRANDS);
export const FOOD = ['moon', 'mango', 'noodle', 'tum', 'toki', 'hang', 'lolly', 'butter', 'matcha', 'crispy', 'sugar', 'octo'],
  SCHOOL = ['nine', 'aey', 'ton', 'pim', 'octet', 'phys'],
  STYLE = [
    'paper',
    'glow',
    'snap',
    'velvet',
    'sole',
    'eye',
    'nail',
    'hair',
    'bright',
    'toy',
    'thunder',
    'guitar',
    'pixel',
    'fern',
  ];
export const css = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);
// a line of type that fills a box
export function type(
  c,
  text,
  x,
  y,
  w,
  h,
  { color = '#fff', face = 'Kanit', weight = 600, align = 'center', turn = 0, line = 0 } = {},
) {
  c.save();
  c.translate(align === 'left' ? x : x + w / 2, y + h / 2);
  c.rotate(turn);
  let px = h;
  c.font = `${weight} ${px}px ${face}, Kanit, sans-serif`;
  const m = c.measureText(text).width;
  if (m > w) px *= w / m;
  c.font = `${weight} ${px}px ${face}, Kanit, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (line) {
    c.lineWidth = px * line;
    c.lineJoin = 'round';
    c.strokeStyle = css(color);
    c.strokeText(text, 0, px * 0.05);
  } else {
    c.fillStyle = css(color);
    c.fillText(text, 0, px * 0.05);
  }
  c.restore();
}
export const fill = (c, x, y, w, h, stops, a = Math.PI / 2) => {
  const l = Math.abs(Math.sin(a)) * h + Math.abs(Math.cos(a)) * w,
    X = x + w / 2,
    Y = y + h / 2,
    g = c.createLinearGradient(
      X - (Math.cos(a) * l) / 2,
      Y - (Math.sin(a) * l) / 2,
      X + (Math.cos(a) * l) / 2,
      Y + (Math.sin(a) * l) / 2,
    );
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), css(s)));
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
};
export const dot = (c, x, y, r, color) => {
  c.fillStyle = css(color);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
export const path = (c, P, color) => {
  c.fillStyle = css(color);
  c.beginPath();
  P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.closePath();
  c.fill();
};
const glow = (c, x, y, r, color) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
// Posters, drawn by hand: (canvas, x, y, width, height)
export const ART = {
  // film: a motorway at midnight
  expressway(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#0a0620', '#3b0f52', '#e0465a', '#ffb05a']);
    dot(c, x + w * 0.5, y + h * 0.5, h * 0.2, '#ffd98a');
    for (let i = 0; i < 26; i++) {
      const bw = w * (0.02 + 0.03 * ((i * 7) % 5) * 0.4),
        bh = h * (0.08 + 0.2 * (((i * 37) % 11) / 11)),
        bx = x + (w * i) / 26;
      c.fillStyle = '#1a0a30';
      c.fillRect(bx, y + h * 0.62 - bh, bw + 2, bh);
      c.fillStyle = '#ffcf7a';
      for (let j = 0; j < 5; j++)
        if ((i * j + i) % 3 === 0) c.fillRect(bx + bw * 0.3, y + h * 0.62 - bh + j * h * 0.03 + 2, 1.6, 1.6);
    }
    path(c, [[x, y + h], [x + w * 0.47, y + h * 0.6], [x + w * 0.53, y + h * 0.6], [x + w, y + h]], '#0c0716'); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) ** 2;
      c.fillStyle = '#ffe9b0';
      c.fillRect(x + w * 0.5 - (1 + 5 * t), y + h * (0.61 + 0.36 * t), 2 + 10 * t, h * 0.05 * (t + 0.1));
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) ** 1.7;
        dot(c, x + w * 0.5 + s * w * (0.025 + 0.4 * t), y + h * (0.61 + 0.36 * t), 1 + 4 * t, s > 0 ? '#ff3b2e' : '#fff2c8');
      }
    type(c, 'ทางด่วนเที่ยงคืน', x + w * 0.08, y + h * 0.05, w * 0.84, h * 0.24, { color: '#fff4dc', face: 'Chonburi' });
    type(c, 'MIDNIGHT EXPRESSWAY · IN CINEMAS THIS RAINY SEASON', x + w * 0.1, y + h * 0.28, w * 0.8, h * 0.07, { weight: 400 });
  },
  // concert: an orchid in neon
  orchid(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#12021f', '#2b0647', '#0a1230']);
    glow(c, x + w * 0.3, y + h * 0.5, h * 0.7, 'rgba(255,40,170,.55)');
    c.save();
    c.translate(x + w * 0.29, y + h * 0.5);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 5; i++) {
        c.save();
        c.rotate((i * 6.283) / 5 - 1.57);
        c.beginPath();
        c.ellipse(h * 0.2, 0, h * (0.2 - k * 0.045), h * (i % 2 ? 0.13 : 0.09) * (1 - k * 0.25), 0, 0, 7);
        c.lineWidth = h * 0.012;
        c.strokeStyle = ['#ff4fc3', '#ff9be6', '#7af6ff'][k];
        c.stroke();
        c.restore();
      }
    dot(c, 0, 0, h * 0.045, '#ffe66b');
    c.restore();
    type(c, 'NEON ORCHID', x + w * 0.54, y + h * 0.14, w * 0.42, h * 0.24, { color: '#ff8fe0', weight: 700 });
    type(c, 'กล้วยไม้ไฟ · ทัวร์ทั่วกรุง', x + w * 0.54, y + h * 0.4, w * 0.42, h * 0.16, { color: '#8df4ff' });
    type(c, '2 NIGHTS · ROOFTOP STAGE', x + w * 0.54, y + h * 0.6, w * 0.42, h * 0.09, { weight: 400 });
    type(c, '29–30 พ.ย.', x + w * 0.54, y + h * 0.72, w * 0.42, h * 0.17, { color: '#ffe66b' });
  },
  // drink: a cold can and its bubbles
  fizz(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#19c3e6', '#0a6fd0'], 0.6);
    for (let i = 0; i < 46; i++)
      dot(
        c,
        x + w * ((i * 0.618) % 1),
        y + h * ((i * 0.377) % 1),
        h * (0.008 + 0.022 * ((i * 0.27) % 1)),
        'rgba(255,255,255,.35)',
      );
    const X = x + w * 0.78, q = h * 0.17; // prettier-ignore
    c.save();
    c.translate(X, y + h * 0.52);
    c.rotate(0.16);
    fill(c, -q, -h * 0.36, q * 2, h * 0.74, ['#ff9d1f', '#ffd84a', '#ff7a12'], 0);
    fill(c, -q, -h * 0.41, q * 2, h * 0.05, ['#8f979c', '#f4f6f7', '#7d858a'], 0);
    fill(c, -q, h * 0.37, q * 2, h * 0.04, ['#8f979c', '#f4f6f7', '#7d858a'], 0);
    type(c, 'fizz', -q, -h * 0.13, q * 2, h * 0.24, { color: '#0b3f9c', weight: 700, turn: -0.25 });
    c.restore();
    type(c, 'ซ่าจนฝนหยุด', x + w * 0.05, y + h * 0.14, w * 0.52, h * 0.34, { weight: 700 });
    type(c, 'FIZZ ORANGE SODA', x + w * 0.05, y + h * 0.55, w * 0.5, h * 0.17, { color: '#ffe44a' });
    type(c, 'เย็นเจี๊ยบ 15 บาท', x + w * 0.05, y + h * 0.76, w * 0.4, h * 0.12, { weight: 400 });
  },
  // cram school: a big nine and a page of sums
  exam(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#ffe23a', '#ffc400']);
    c.globalAlpha = 0.3;
    ['∫ x² dx', 'a²+b²=c²', 'Σ n', 'F = ma', 'sin 2θ', 'π r²', 'log₂ 8', '√2', 'ΔS ≥ 0', 'pH 7'].forEach((t, i) =>
      type(c, t, x + w * ((i * 0.31) % 0.86), y + h * ((i * 0.43) % 0.88), w * 0.14, h * 0.1, {
        color: '#0b3fae',
        turn: ((i % 3) - 1) * 0.2,
      }),
    );
    c.globalAlpha = 1;
    dot(c, x + w * 0.2, y + h * 0.5, h * 0.42, '#0b3fae');
    type(c, '9', x + w * 0.05, y + h * 0.1, w * 0.3, h * 0.86, { color: '#ffe23a', weight: 700 });
    type(c, 'ติวเตอร์ไนน์', x + w * 0.4, y + h * 0.08, w * 0.56, h * 0.33, { color: '#d61f2c', weight: 700 });
    type(c, 'สอบติดทุกคณะ', x + w * 0.4, y + h * 0.43, w * 0.56, h * 0.24, { color: '#0b2d7c' });
    type(c, 'รุ่น 2 เหลือ 40 ที่นั่ง · ชั้น 4', x + w * 0.4, y + h * 0.72, w * 0.56, h * 0.14, { color: '#111', weight: 400 });
  },
  // skin care: a drop on pale silk
  drop(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#fbe9ee', '#f3c3d2', '#f9e6dc'], 0.9);
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = 'rgba(255,255,255,.45)';
      c.lineWidth = h * 0.03;
      c.beginPath();
      c.moveTo(x, y + h * (0.2 + i * 0.13));
      c.bezierCurveTo(x + w * 0.3, y + h * (i * 0.13), x + w * 0.6, y + h * (0.5 + i * 0.1), x + w, y + h * (0.1 + i * 0.12));
      c.stroke();
    }
    const X = x + w * 0.76, Y = y + h * 0.56, r = h * 0.26; // prettier-ignore
    c.beginPath();
    c.moveTo(X, Y - r * 2);
    c.bezierCurveTo(X + r * 0.3, Y - r, X + r, Y - r * 0.5, X + r, Y);
    c.arc(X, Y, r, 0, Math.PI);
    c.bezierCurveTo(X - r, Y - r * 0.5, X - r * 0.3, Y - r, X, Y - r * 2);
    const g = c.createRadialGradient(X - r * 0.3, Y - r * 0.2, r * 0.1, X, Y, r * 1.5);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#f08fb0');
    g.addColorStop(1, '#c2447a');
    c.fillStyle = g;
    c.fill();
    type(c, 'ผิวใสในเจ็ดวัน', x + w * 0.05, y + h * 0.2, w * 0.54, h * 0.3, { color: '#8c1f50', face: 'Pridi' });
    type(c, 'GLOW DERM CLINIC', x + w * 0.05, y + h * 0.56, w * 0.5, h * 0.14, { color: '#c2447a' });
    type(c, 'ชั้น 2 · ปรึกษาฟรี', x + w * 0.05, y + h * 0.74, w * 0.36, h * 0.11, { color: '#8c1f50', weight: 400 });
  },
  // trainers
  sole(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#ff4b1f', '#ff8a1f'], 0.3);
    type(c, 'RUN THE CITY', x - w * 0.04, y + h * 0.02, w * 1.08, h * 0.62, { color: '#ffffff', weight: 700 });
    c.save();
    c.translate(x + w * 0.5, y + h * 0.62);
    c.rotate(-0.12);
    const s = h * 0.6;
    c.beginPath();
    c.moveTo(-s, s * 0.32);
    c.bezierCurveTo(-s * 1.05, -s * 0.1, -s * 0.9, -s * 0.42, -s * 0.62, -s * 0.4);
    c.bezierCurveTo(-s * 0.45, -s * 0.2, -s * 0.2, -s * 0.38, -s * 0.05, -s * 0.46);
    c.bezierCurveTo(s * 0.25, -s * 0.05, s * 0.55, -s * 0.05, s * 0.85, s * 0.08);
    c.bezierCurveTo(s * 1.1, s * 0.2, s * 1.05, s * 0.32, s, s * 0.34);
    c.closePath();
    c.fillStyle = '#14161c';
    c.fill();
    fill(c, -s * 1.02, s * 0.3, s * 2.06, s * 0.14, ['#ffffff', '#dfe3e6']);
    path(c, [[-s * 0.7, s * 0.1], [s * 0.2, -s * 0.12], [-s * 0.3, s * 0.22], [-s * 0.72, s * 0.24]], '#38f5c8'); // prettier-ignore
    c.strokeStyle = '#fff';
    c.lineWidth = s * 0.03;
    for (let i = 0; i < 4; i++) (c.beginPath(), c.moveTo(-s * 0.02 + i * s * 0.12, -s * 0.36 + i * s * 0.09), c.lineTo(-s * 0.16 + i * s * 0.13, -s * 0.22 + i * s * 0.08), c.stroke()); // prettier-ignore
    c.restore();
    type(c, 'SOLE SYNDICATE', x + w * 0.03, y + h * 0.86, w * 0.4, h * 0.1, { color: '#fff', align: 'left' });
  },
  // dessert
  mango(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#fff3c4', '#ffcf3d']);
    glow(c, x + w * 0.26, y + h * 0.5, h * 0.6, 'rgba(255,255,255,.8)');
    c.save();
    c.translate(x + w * 0.26, y + h * 0.52);
    c.rotate(-0.5);
    const g = c.createRadialGradient(-h * 0.1, -h * 0.1, h * 0.03, 0, 0, h * 0.42);
    g.addColorStop(0, '#fff09a');
    g.addColorStop(0.55, '#ffb014');
    g.addColorStop(1, '#ea5a12');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, h * 0.38, h * 0.28, 0, 0, 7);
    c.fill();
    c.fillStyle = '#2f7a2a';
    c.beginPath();
    c.ellipse(h * 0.42, -h * 0.07, h * 0.16, h * 0.05, -0.4, 0, 7);
    c.fill();
    c.restore();
    type(c, 'ข้าวเหนียวมะม่วงมาแล้ว', x + w * 0.46, y + h * 0.14, w * 0.5, h * 0.3, { color: '#a3300a', face: 'Itim' });
    type(c, 'MANGO SOON', x + w * 0.46, y + h * 0.48, w * 0.5, h * 0.24, { color: '#1d6b2c', weight: 700 });
    type(c, 'ทุกวัน 10.00–23.00', x + w * 0.46, y + h * 0.77, w * 0.4, h * 0.11, { color: '#7a1f06', weight: 400 });
  },
  // the sea
  sea(c, x, y, w, h) {
    fill(c, x, y, w, h * 0.56, ['#35b8e8', '#c8f2f4']);
    fill(c, x, y + h * 0.55, w, h * 0.45, ['#0aa3b4', '#0d6f9c']);
    for (const [u, r, t] of [
      [0.16, 0.13, 0.38],
      [0.36, 0.08, 0.22],
      [0.86, 0.1, 0.44],
    ]) {
      // prettier-ignore
      c.fillStyle = '#2f6a45';
      c.beginPath();
      c.ellipse(x + w * u, y + h * 0.56, w * r * 0.5, h * t, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = 'rgba(230,220,190,.55)';
      c.fillRect(x + w * (u - r * 0.2), y + h * 0.36, w * 0.012, h * 0.2);
    }
    path(c, [[x + w * 0.55, y + h * 0.72], [x + w * 0.74, y + h * 0.72], [x + w * 0.79, y + h * 0.62], [x + w * 0.71, y + h * 0.68], [x + w * 0.53, y + h * 0.68]], '#5b2c14'); // prettier-ignore
    type(c, 'เกาะรออยู่', x + w * 0.36, y + h * 0.1, w * 0.44, h * 0.32, { color: '#ffffff', face: 'Itim' });
    type(c, 'THE ISLANDS CAN’T WAIT', x + w * 0.05, y + h * 0.82, w * 0.62, h * 0.12, { color: '#fff' });
  },
  // telephone company
  orbit(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#b6ef2a', '#5cc40f'], 0.4);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = `rgba(255,255,255,${0.75 - i * 0.11})`;
      c.lineWidth = h * 0.035;
      c.beginPath();
      c.ellipse(x + w * 0.82, y + h * 0.5, h * (0.12 + i * 0.13), h * (0.05 + i * 0.055), -0.5, 0, 7);
      c.stroke();
    }
    dot(c, x + w * 0.82, y + h * 0.5, h * 0.09, '#0d2a10');
    type(c, 'เร็วทั่วจักรวาลสยาม', x + w * 0.05, y + h * 0.13, w * 0.56, h * 0.28, { color: '#0d2a10', weight: 700 });
    type(c, 'ORBIT 5G', x + w * 0.05, y + h * 0.45, w * 0.44, h * 0.3, { color: '#ffffff', weight: 700 });
    type(c, 'เน็ตไม่อั้น 199.-', x + w * 0.05, y + h * 0.78, w * 0.4, h * 0.13, { color: '#0d2a10' });
  },
  // cat cafe
  cat(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#2f3f7a', '#6a4fa8', '#f59a8a']);
    dot(c, x + w * 0.76, y + h * 0.32, h * 0.2, '#ffe9b8');
    const X = x + w * 0.27, Y = y + h * 0.66, r = h * 0.3; // prettier-ignore
    path(c, [[X - r * 0.95, Y - r * 1.25], [X - r * 0.25, Y - r * 0.85], [X - r * 0.9, Y - r * 0.2]], '#f0812a'); // prettier-ignore
    path(c, [[X + r * 0.95, Y - r * 1.25], [X + r * 0.25, Y - r * 0.85], [X + r * 0.9, Y - r * 0.2]], '#f0812a'); // prettier-ignore
    c.fillStyle = '#ff9a3c';
    c.beginPath();
    c.ellipse(X, Y, r * 1.12, r * 0.95, 0, 0, 7);
    c.fill();
    c.fillStyle = '#fff3dc';
    c.beginPath();
    c.ellipse(X, Y + r * 0.42, r * 0.55, r * 0.4, 0, 0, 7);
    c.fill();
    for (const s of [-1, 1]) {
      dot(c, X + s * r * 0.45, Y - r * 0.08, r * 0.17, '#1c1a22');
      dot(c, X + s * r * 0.4, Y - r * 0.14, r * 0.06, '#ffffff');
    }
    path(c, [[X - r * 0.1, Y + r * 0.18], [X + r * 0.1, Y + r * 0.18], [X, Y + r * 0.3]], '#c43a4a'); // prettier-ignore
    type(c, 'แมวส้มคาเฟ่', x + w * 0.5, y + h * 0.5, w * 0.46, h * 0.28, { color: '#fff', face: 'Itim' });
    type(c, 'ORANGE CAT CAFE · ชั้น 3', x + w * 0.5, y + h * 0.79, w * 0.46, h * 0.11, { color: '#ffe9b8', weight: 400 });
  },
  // fashion: long shadows
  season(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#ece6da', '#d8cdb8']);
    c.fillStyle = '#c0341f';
    c.fillRect(x + w * 0.62, y, w * 0.38, h);
    for (const [u, s, col] of [
      [0.7, 1, '#141414'],
      [0.83, 0.92, '#f2ead8'],
      [0.93, 1.04, '#24304a'],
    ]) {
      // prettier-ignore
      const X = x + w * u, H = h * 0.86 * s, Y = y + h - H; // prettier-ignore
      dot(c, X, Y + H * 0.07, H * 0.055, col);
      path(c, [[X - H * 0.1, Y + H * 0.15], [X + H * 0.1, Y + H * 0.15], [X + H * 0.17, Y + H], [X - H * 0.13, Y + H]], col); // prettier-ignore
      path(c, [[X + H * 0.09, Y + H * 0.16], [X + H * 0.2, Y + H * 0.36], [X + H * 0.09, Y + H * 0.45]], col); // prettier-ignore
    }
    type(c, 'VELVET DENIM', x + w * 0.04, y + h * 0.16, w * 0.54, h * 0.3, { color: '#141414', weight: 700 });
    type(c, 'ฤดูฝนนี้ ใส่ยีนส์ลุยน้ำ', x + w * 0.04, y + h * 0.52, w * 0.54, h * 0.17, { color: '#c0341f' });
    type(c, 'WET SEASON COLLECTION', x + w * 0.04, y + h * 0.74, w * 0.44, h * 0.09, { color: '#141414', weight: 400 });
  },
  // old picture house: hand-painted film board
  rain(c, x, y, w, h) {
    fill(c, x, y, w, h, ['#0f3a3c', '#1f6a5c', '#d6b458']);
    c.strokeStyle = 'rgba(220,240,235,.35)';
    c.lineWidth = 1.4;
    for (let i = 0; i < 70; i++) {
      const X = x + w * ((i * 0.618) % 1), Y = y + h * ((i * 0.37) % 1); // prettier-ignore
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(X - h * 0.03, Y + h * 0.14);
      c.stroke();
    }
    const X = x + w * 0.72, Y = y + h * 0.42; // prettier-ignore
    c.fillStyle = '#c41f24';
    c.beginPath();
    c.arc(X, Y, h * 0.33, Math.PI, 0);
    c.fill();
    c.strokeStyle = '#8c1216';
    c.lineWidth = h * 0.01;
    for (let i = 1; i < 6; i++) (c.beginPath(), c.moveTo(X, Y - h * 0.33), c.lineTo(X - h * 0.33 + i * h * 0.11, Y), c.stroke());
    c.fillStyle = '#20130c';
    c.fillRect(X - h * 0.008, Y - h * 0.02, h * 0.016, h * 0.42);
    path(c, [[X - h * 0.17, y + h], [X - h * 0.13, Y + h * 0.22], [X - h * 0.02, Y + h * 0.18], [X + h * 0.05, y + h]], '#20130c'); // prettier-ignore
    dot(c, X - h * 0.08, Y + h * 0.11, h * 0.075, '#20130c');
    type(c, 'ร่มแดงกลางสยาม', x + w * 0.04, y + h * 0.12, w * 0.5, h * 0.36, { color: '#ffe8a6', face: 'Chonburi' });
    type(c, 'THE RED UMBRELLA', x + w * 0.04, y + h * 0.54, w * 0.46, h * 0.15, { color: '#fff' });
    type(c, 'รอบ 13.00 · 16.00 · 19.30', x + w * 0.04, y + h * 0.76, w * 0.4, h * 0.11, { color: '#ffe8a6', weight: 400 });
  },
};
export const ARTS = Object.keys(ART);
