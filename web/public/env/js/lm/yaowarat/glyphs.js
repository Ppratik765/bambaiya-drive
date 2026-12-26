// Lettering for the signs: one sheet with every Chinese character, Thai letter and short word they use. Three things are drawn in three
// channels: red the filled letter, green its outline as a bent glass tube, blue the haze of light round it.
import * as THREE from 'three';
import { later, spent } from '../../hooks.js';
import { Q } from '../../engine.js';
import { fonts, fit, split, FONTS } from '../../mod/shopart.js';

export const tGlyph = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) };
tGlyph.value.needsUpdate = true;
const W = 2048,
  H = 4096,
  C = 120,
  PAD = 17,
  BIG = 256; // cells of the pictures, along the foot of the sheet
const KAI = '"LXGW WenKai TC", "Noto Serif TC", "WenQuanYi Zen Hei", "PingFang TC", "Microsoft JhengHei", serif';
// old upright signs use letters with loops
const LOOP = '"Noto Sans Thai Looped", Kanit, Loma, sans-serif';
// where a glyph lies on the sheet: { x, y, w, h } from 0 to 1, k its width over its height, ink only
const where = new Map();
let nx = 0,
  ny = 0;
const want = [];
const put = (key, w) => {
  if (nx + w > W) ((nx = 0), (ny += C));
  const g = { x: nx, y: ny, w, h: C, key };
  if (ny + C > H - BIG) throw new Error('sign sheet is full at ' + key);
  nx += w;
  where.set(key, g);
  want.push(g);
  return g;
};
const pen = document.createElement('canvas').getContext('2d');
// kind: 'song' and 'kai' Chinese, 'thai' one Thai letter with its marks, 'th' 'fat' 'soft' 'hand' whole words
const FACE = { song: ['900', FONTS.HAN], kai: ['700', KAI], thai: ['900', LOOP], th: ['800', FONTS.TH], fat: ['400', FONTS.FAT], soft: ['600', FONTS.SOFT], hand: ['400', FONTS.PEN] }; // prettier-ignore
export function glyph(t, kind) {
  const key = kind + t;
  if (where.has(key)) return where.get(key);
  let w = C;
  if (kind !== 'song' && kind !== 'kai' && kind !== 'thai') {
    pen.font = `${FACE[kind][0]} 100px ${FACE[kind][1]}`;
    const m = pen.measureText(t);
    w = Math.min(940, Math.round(((C - 2 * PAD) * (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) + 2 * PAD); // prettier-ignore
  }
  const g = put(key, w);
  g.t = t;
  g.kind = kind;
  g.k = (w - 2 * PAD) / (C - 2 * PAD);
  return g;
}
// pictures bent from tube, on a field of 100 x 100
const PICS = {
  bowl: 'M10 52 H90 C88 78 70 88 50 88 C30 88 12 78 10 52 Z M34 88 V94 H66 V88 M34 42 C28 34 40 30 34 20 M50 42 C44 34 56 28 50 16 M66 42 C60 34 72 30 66 20 M60 52 L90 16 M68 52 L97 23',
  fish: 'M6 50 C22 24 56 22 74 46 L94 28 C90 44 90 56 94 72 L74 54 C56 78 22 76 6 50 Z M22 45 a4 4 0 1 0 .1 0 M36 34 C44 44 44 56 36 66 M50 39 C56 46 56 54 50 61 M61 43 C65 47 65 53 61 57',
  prawn: 'M84 26 C60 8 22 18 16 48 C12 72 32 88 52 84 L44 74 C34 74 28 64 30 52 C34 34 58 30 74 40 Z M52 84 L66 93 M52 84 L69 80 M34 26 L42 40 M20 42 L34 47 M20 64 L33 60 M84 26 C94 18 96 10 92 6 M80 24 C86 14 84 8 78 5 M46 41 L43 56 M56 38 L56 53 M66 39 L69 52 M70 29 a2.5 2.5 0 1 0 .1 0',
  crab: 'M50 40 C78 40 84 56 74 68 C66 78 34 78 26 68 C16 56 22 40 50 40 Z M28 48 C12 44 8 28 18 14 C20 24 26 24 31 17 C35 30 30 40 30 46 M72 48 C88 44 92 28 82 14 C80 24 74 24 69 17 C65 30 70 40 70 46 M26 66 L10 74 M30 72 L18 86 M74 66 L90 74 M70 72 L82 86 M42 40 V31 M58 40 V31',
  gem: 'M28 18 H72 L93 42 L50 92 L7 42 Z M7 42 H93 M28 18 L36 42 L50 18 L64 42 L72 18 M36 42 L50 92 L64 42',
  pot: 'M28 44 C18 50 16 78 30 87 H66 C80 78 78 50 68 44 Z M34 44 C34 33 62 33 62 44 M48 35 V28 M23 60 C8 58 10 42 2 40 M74 54 C95 46 97 74 76 74 M40 22 C36 14 44 12 40 4 M56 22 C52 14 60 12 56 4',
  ingot: 'M6 40 C14 44 22 44 28 40 C34 22 66 22 72 40 C78 44 86 44 94 40 C92 66 78 82 50 82 C22 82 8 66 6 40 Z M28 40 C38 49 62 49 72 40 M50 5 V15 M27 9 L32 18 M73 9 L68 18',
  duck: 'M40 6 H60 M50 6 V18 M50 18 C42 22 46 34 42 40 C24 52 22 84 50 92 C78 84 76 52 58 40 C54 34 58 22 50 18 Z M33 58 C41 66 41 76 34 81 M67 58 C59 66 59 76 66 81',
}; // prettier-ignore
Object.keys(PICS).forEach((n, i) => {
  const g = { x: i * BIG, y: H - BIG, w: BIG, h: BIG, t: n, kind: 'pic', k: 1 };
  where.set('pic' + n, g);
  want.push(g);
});
export const letters = (t) => split(t).filter((q) => q.trim());
// margin of haze round the ink, as a share of the ink's height
export const MARGIN = PAD / (C - 2 * PAD);
export const SHEET = `vec2(${W}., ${H}.)`; // for the shader
export const uv = (g) => [g.x / W, g.y / H, g.w / W, g.h / H];

export async function load(text) {
  const han = [...new Set(text.replace(/[^\u4e00-\u9fff]/g, ''))].join('');
  const thai = [...new Set(text.replace(/[^\u0e00-\u0e7f]/g, ''))].join('');
  const l = Object.assign(document.createElement('link'), {
    rel: 'stylesheet',
    href:
      'https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&family=Noto+Sans+Thai+Looped:wght@900&display=swap&text=' +
      encodeURIComponent(han + thai),
  });
  const css = new Promise((ok) => ((l.onload = l.onerror = ok), setTimeout(ok, 6000)));
  document.head.append(l);
  await Promise.all([fonts(6000, text), css]);
  await Promise.race([
    Promise.allSettled([
      document.fonts.load('700 64px "LXGW WenKai TC"', han),
      document.fonts.load('900 64px "Noto Sans Thai Looped"', thai),
    ]),
    new Promise((r) => setTimeout(r, 5000)),
  ]);
}
// draws the sheet a row at a time between frames, then hands it to the card
export function paint(done) {
  const f = Q.near < 2000 ? 0.5 : 1,
    can = Object.assign(document.createElement('canvas'), { width: W * f, height: H * f }),
    c = can.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.scale(f, f);
  c.globalCompositeOperation = 'lighter';
  const picture = (g) => {
    const p = new Path2D(PICS[g.t]),
      m = (BIG * PAD) / C,
      z = (BIG - 2 * m) / 100;
    c.save();
    c.beginPath();
    c.rect(g.x + 1, g.y + 1, BIG - 2, BIG - 2);
    c.clip();
    c.translate(g.x + m, g.y + m);
    c.scale(z, z);
    c.lineCap = c.lineJoin = 'round';
    for (const [w, a] of [[17, 0.12], [12, 0.18], [8, 0.3]]) ((c.lineWidth = w), (c.strokeStyle = `rgba(0,0,255,${a})`), c.stroke(p)); // prettier-ignore
    ((c.lineWidth = 3.4), (c.strokeStyle = '#0f0'), c.stroke(p));
    c.restore();
  };
  const one = (g) => {
    if (g.kind === 'pic') return picture(g);
    const [weight, face] = FACE[g.kind],
      x = g.x + PAD,
      y = g.y + PAD,
      w = g.w - 2 * PAD,
      h = C - 2 * PAD,
      o = { weight, squeeze: 0.4 };
    c.save();
    c.beginPath();
    c.rect(g.x + 1, g.y + 1, g.w - 2, C - 2);
    c.clip();
    // haze: the shadow of a letter drawn outside the sheet
    c.shadowColor = '#00f';
    c.shadowBlur = 17 * f;
    c.shadowOffsetX = 4000 * f;
    c.fillStyle = '#000';
    for (let i = 0; i < 2; i++) fit(c, g.t, face, x - 4000, y, w, h, o);
    c.shadowColor = 'transparent';
    c.shadowBlur = c.shadowOffsetX = 0;
    c.fillStyle = '#f00';
    const thin = g.kind === 'song' || g.kind === 'kai' ? 4.4 : 5;
    fit(c, g.t, face, x, y, w, h, { ...o, stroke: thin, line: '#0f0' });
    c.restore();
  };
  const step = () => {
    for (const g of want.splice(0, 12)) one(g);
    if (want.length) return later(step);
    const t = new THREE.CanvasTexture(can);
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    tGlyph.value = spent(t);
    done?.();
  };
  later(step);
}
