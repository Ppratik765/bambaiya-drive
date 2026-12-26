// Signs, rooftop letters, giant screens, points of light and the pools of light they throw on the ground.
import * as THREE from 'three';
import { G, mat, scene, renderer } from '../engine.js';
import { COMMON } from '../glsl.js';
import { WIN } from '../shade/common.js';
import { SURFACE } from './surface.js';
import { ROOMS } from './rooms.js';
import { lights } from './pool.js';
import { v, rnd } from './util.js';
import { lin } from './style.js';
const AW = 4096,
  AH = 5120,
  FW = 256,
  FH = 56, // one ready-made fascia
  COLS = 8,
  ROWS = 16;
export const STYLES = { painted: 0, lightbox: 1, letters: 2, neon: 3, ticker: 4 };
// invented shops: Thai name, English line, sign colour, lettering colour
export const SHOPS = [
  ['ก๋วยเตี๋ยวเรือ เจ๊นวล', 'Boat noodles', '#b3261e', '#fff3d6'],
  ['ร้านยา สุขใจ', 'PHARMACY', '#0f7a4a', '#ffffff'],
  ['ข้าวมันไก่ ประตูทอง', 'Chicken rice', '#f2c230', '#8a1410'],
  ['กาแฟดอยหมอก', 'DOI MOK COFFEE', '#2b1a12', '#f0dcc0'],
  ['แว่นตา ทองใบ', 'OPTICAL', '#ffffff', '#0a3c8c'],
  ['ช่างเอก บาร์เบอร์', 'BARBER SHOP', '#101418', '#e8e2d2'],
  ['นวดไทย บัวหลวง', 'THAI MASSAGE', '#5a2a6e', '#ffe9b0'],
  ['ซักอบรีด 24 ชม.', 'LAUNDRY', '#1f8fd0', '#ffffff'],
  ['มือถือ ซ่อมด่วน', 'MOBILE REPAIR', '#e8481c', '#ffffff'],
  ['หมูกระทะ ลุงชัย', 'Thai barbecue', '#a31515', '#ffd23c'],
  ['ทัวร์ ตั๋วเครื่องบิน', 'TRAVEL & TICKETS', '#0b57a4', '#ffe14a'],
  ['ทันตกรรม ยิ้มสวย', 'DENTAL CLINIC', '#e9f6f5', '#0c8b88'],
  ['ผ้าไหม แม่พิมพ์', 'SILK HOUSE', '#3a1030', '#f1c971'],
  ['ห้างทอง ทองดีใจ', 'GOLD SHOP', '#c4161c', '#ffd54a'],
  ['ขนมไทย คุณยาย', 'Thai sweets', '#f6e3c4', '#a03a5c'],
  ['ชานมไข่มุก มุกดี', 'BUBBLE TEA', '#f7b6c6', '#5a2a1e'],
  ['ยิม 24 ชั่วโมง', 'IRON LOTUS GYM', '#0c0c0e', '#c8f031'],
  ['ถ่ายเอกสาร พิมพ์งาน', 'PRINT & COPY', '#ffffff', '#d3202c'],
  ['เครื่องเขียน ดินสอสี', 'STATIONERY', '#ffcf1f', '#1d3f8f'],
  ['เบเกอรี่ หอมกรุ่น', 'BAKERY', '#7a4a24', '#fff0d8'],
  ['ไอศกรีมมะพร้าว', 'COCONUT ICE CREAM', '#dff3ea', '#1a6b4a'],
  ['ส้มตำ นัวนัว', 'Som tam', '#1d7a34', '#ffe95a'],
  ['ร้านดอกไม้ มาลัย', 'FLOWERS', '#f8f0f4', '#b01f6a'],
  ['มินิมาร์ท ทุกวัน', 'MINI MART 24', '#ff8a00', '#ffffff'],
  ['สอนภาษา อังกฤษ จีน', 'LANGUAGE SCHOOL', '#1a2f6b', '#ffffff'],
  ['ตัดสูท', 'SIAM STITCH TAILOR', '#14202e', '#d9c08a'],
  ['ตะไคร้ สปา', 'LEMONGRASS SPA', '#e6ecd6', '#4b6a2a'],
  ['แผ่นเสียง', 'RECORDS & VINYL', '#181018', '#ff5a3c'],
  ['ร้านหนังสือ ริมคลอง', 'KLONG BOOKS', '#f3ead6', '#23303c'],
  ['เครื่องประดับ', 'NINE MOONS JEWELLERY', '#0d1b2a', '#f2e3b3'],
  ['ข้าวเหนียวมะม่วง', 'MANGO & RICE', '#ffc42e', '#1f6b34'],
  ['ของฝาก', 'TUK TUK SOUVENIRS', '#e0301e', '#ffffff'],
  ['ครัวเจ้าพระยา', 'RIVER KITCHEN', '#0e4c5c', '#ffe7c2'],
  ['ราเมง คุมะจัง', 'RAMEN', '#1a1a1a', '#ff4632'],
  ['ชาบู หม้อร้อน', 'SHABU', '#8f1420', '#ffffff'],
  ['สุกี้ นายแดง', 'SUKI', '#d42a20', '#fff6e0'],
  ['เช่าชุดแต่งงาน', 'WEDDING STUDIO', '#fbf7f2', '#9a7a4a'],
  ['บ้านและคอนโด', 'REAL ESTATE', '#0f4aa0', '#ffffff'],
  ['แลกเงิน', 'MONEY EXCHANGE', '#0b6b3a', '#ffe04a'],
  ['แปลเอกสาร วีซ่า', 'VISA & TRANSLATION', '#ffffff', '#123c86'],
  ['คลินิกสัตว์ ตูบเหมียว', 'PET CLINIC', '#e5f3ff', '#e0612a'],
  ['รองเท้า ย่างก้าว', 'SHOES', '#2a2a2e', '#ffffff'],
  ['กล้องและเลนส์', 'CAMERA', '#ffde2e', '#111111'],
  ['ร้านอาหาร บ้านครัวใน', 'Thai kitchen', '#4a1d10', '#ffcf7a'],
  ['เสริมสวย มาดาม', 'HAIR & NAILS', '#ff6fa3', '#ffffff'],
  ['น้ำผลไม้ปั่น', 'JUICE BAR', '#7ac943', '#ffffff'],
  ['ปิ้งย่าง ถ่านแดง', 'CHARCOAL GRILL', '#1c1412', '#ff7a2a'],
  ['ประปา ไฟฟ้า ช่างดี', 'HARDWARE', '#f5f5f0', '#c0281c'],
]; // prettier-ignore
const FACES = ['Kanit', 'Chonburi', 'Itim', 'Pridi'];
const loadFonts = async () => {
  if (!document.querySelector('link[data-hero]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.dataset.hero = '1';
    l.href = 'https://fonts.googleapis.com/css2?family=Chonburi&family=Itim&family=Pridi:wght@500&display=swap';
    document.head.append(l);
    await Promise.race([new Promise((r) => ((l.onload = r), (l.onerror = r))), new Promise((r) => setTimeout(r, 2500))]);
  }
  await Promise.race([
    Promise.allSettled(FACES.map((f) => document.fonts.load(`500 40px ${f}`, 'กขA'))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
};
const font = (px, f = 0, wgt = 500) => `${wgt} ${px}px ${FACES[f]}, Kanit, Loma, 'Leelawadee UI', Thonburi, sans-serif`;
// largest type that fits a box
function fit(c, text, x, y, w, h, f = 0, wgt = 500, align = 'center', tube = false) {
  let px = h * 0.78;
  c.font = font(px, f, wgt);
  const m = c.measureText(text).width;
  if (m > w) px *= w / m;
  c.font = font(px, f, wgt);
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (tube) {
    c.lineWidth = Math.max(1.6, c.measureText('n').width * 0.11);
    c.lineJoin = 'round';
    c.strokeText(text, x + w / 2, y + h * 0.53);
  } else c.fillText(text, align === 'center' ? x + w / 2 : x, y + h * 0.53);
  return px;
}
class Atlas {
  constructor(small) {
    this.k = small ? 0.5 : 1;
    // the sheet lives on the graphics card alone; signs are drawn one at a time on a small canvas and copied over
    this.c = Object.assign(document.createElement('canvas'), { width: 1032, height: 1032 }).getContext('2d', {
      willReadFrequently: true,
    });
    this.piece = new THREE.CanvasTexture(this.c.canvas);
    const rt = new THREE.WebGLRenderTarget(AW * this.k, AH * this.k, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      anisotropy: 8,
    });
    this.tex = rt.texture;
    renderer.initRenderTarget(rt);
    this.tex.generateMipmaps = false; // made once for all the signs of a frame, in settle()
    this.stale = true;
    this.uT = v(this.tex);
    this.uF = v(new THREE.Vector4(0, 0, FW / AW, FH / AH));
    // free space: right half, then what is left under the fascias
    this.shelves = [];
    this.areas = [
      [FW * COLS + 4, 4, AW - 4, AH - 4],
      [4, FH * ROWS + 4, FW * COLS - 4, AH - 4],
    ].map(([x0, y0, x1, y1]) => ({ x0, x1, y1, y: y0 }));
    this.seen = new Map();
  }
  // f draws in sheet coordinates within the rectangle
  print(x, y, w, h, f) {
    const c = this.c,
      k = this.k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w * k, h * k);
    c.setTransform(k, 0, 0, k, -x * k, -y * k);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    f(c);
    c.restore();
    renderer.copyTextureToTexture(
      this.piece,
      this.tex,
      new THREE.Box2(new THREE.Vector2(), new THREE.Vector2(w * k, h * k)),
      new THREE.Vector2(x * k, y * k),
    );
    this.stale = true;
  }
  settle() {
    if (!this.stale) return;
    this.stale = false;
    const gl = renderer.getContext();
    renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(this.tex).__webglTexture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  // a w x h rectangle of the atlas, in canvas pixels; null when nothing that size is left
  take(w, h) {
    // even numbers, so that a sheet of half the size has whole pixels too
    w = Math.ceil(w / 2) * 2;
    h = Math.ceil(h / 2) * 2;
    const room = (q) => q.h >= h && q.x + w <= q.x1;
    let s = this.shelves.find((q) => room(q) && q.h < h * 1.35);
    if (!s) {
      const a = this.areas.find((q) => q.y + h <= q.y1 && q.x0 + w <= q.x1);
      if (a) {
        s = { x: a.x0, x1: a.x1, y: a.y, h };
        a.y += h + 4;
        this.shelves.push(s);
      } else {
        // no height left for a new shelf: the least wasteful of the old ones; what is left above the piece becomes a shelf again
        for (const q of this.shelves) if (room(q) && (!s || q.h < s.h)) s = q;
        if (!s) return null;
        if (s.h - h > 28) this.shelves.push({ x: s.x, x1: s.x + w + 4, y: s.y + h + 4, h: s.h - h - 4 });
      }
    }
    const r = [s.x, s.y, w, h];
    s.x += w + 4;
    this.used = (this.used || 0) + w * h;
    return r;
  }
  fascias() {
    for (let i = 0; i < COLS * ROWS; i++) {
      const r = rnd(i * 3.7 + 5),
        S = SHOPS[i % SHOPS.length],
        x = (i % COLS) * FW,
        y = Math.floor(i / COLS) * FH,
        swap = i >= SHOPS.length && r.is(0.35);
      this.print(x, y, FW, FH, () => this.shop(x, y, FW, FH, S, r, swap));
    }
  }
  shop(x, y, w, h, [th, en, bg, fg], r, swap) {
    const c = this.c;
    if (swap) [bg, fg] = [fg, bg];
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,255,255,.16)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,.18)');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.fillStyle = fg;
    c.strokeStyle = fg;
    const f = r.pick([0, 0, 0, 1, 2, 3]),
      p = h * 0.1,
      wide = w / h > 2.2;
    if (!wide) {
      // tall or square boards stack their lines
      fit(c, th, x + p, y + h * 0.12, w - 2 * p, h * 0.42, f);
      fit(c, en, x + p, y + h * 0.56, w - 2 * p, h * 0.24, 0);
      return;
    }
    const icon = r.is(0.55);
    let x0 = x + p * 1.5,
      w0 = w - 3 * p;
    if (icon) {
      const R = h * 0.33,
        X = x0 + R,
        Y = y + h / 2,
        k = r.int(0, 5);
      c.lineWidth = h * 0.06;
      c.beginPath();
      if (k === 0) (c.arc(X, Y, R, 0, 7), c.stroke(), c.beginPath(), c.arc(X, Y, R * 0.45, 0, 7), c.fill());
      else if (k === 1) (c.arc(X, Y, R, 0, 7), c.fill());
      else if (k === 2) {
        for (let a = 0; a < 6; a++)
          (c.ellipse(X + Math.cos(a * 1.047) * R * 0.5, Y + Math.sin(a * 1.047) * R * 0.5, R * 0.45, R * 0.24, a * 1.047, 0, 7),
            c.closePath());
        c.fill();
      } else if (k === 3)
        (c.rect(X - R * 0.8, Y - R * 0.8, R * 1.6, R * 1.6), c.stroke(), c.fillRect(X - R * 0.3, Y - R * 0.3, R * 0.6, R * 0.6));
      else if (k === 4) (c.moveTo(X, Y - R), c.lineTo(X + R, Y + R * 0.8), c.lineTo(X - R, Y + R * 0.8), c.closePath(), c.fill());
      else (c.arc(X, Y, R, 0.6, 5.7), c.stroke());
      x0 += R * 2 + p;
      w0 -= R * 2 + p;
    }
    c.fillStyle = fg;
    if (r.is(0.75)) {
      fit(c, th, x0, y + h * 0.08, w0, h * 0.56, f);
      fit(c, en, x0, y + h * 0.63, w0, h * 0.27, 0, 400);
    } else fit(c, r.is(0.5) ? en : th, x0, y + h * 0.12, w0, h * 0.76, f);
  }
  // draw one sign; returns its rectangle in texture coordinates
  design({
    text = '',
    th = '',
    style = 'lightbox',
    w,
    h,
    color = '#ffffff',
    bg = '#1a1a1a',
    face = 0,
    weight = 500,
    shop = null,
    seed = 1,
    px = 0,
    draw = null,
    upright = false,
  }) {
    // letters and tubes are a white mask that takes its colour later, so all colours share one drawing
    const plain = !draw && (style === 'letters' || style === 'neon' || style === 'ticker'),
      key = JSON.stringify([
        text,
        th,
        style,
        +(w / h).toFixed(2),
        plain || color,
        plain || bg,
        face,
        weight,
        shop,
        upright,
        draw ? seed : 0,
      ]);
    if (this.seen.has(key)) return this.seen.get(key);
    const dens = px || Math.min(56, 400 / Math.max(w, h), 170 / Math.sqrt(w * h));
    let W = Math.max(28, w * dens),
      H = Math.max(24, h * dens);
    const big = 1024 / Math.max(W, H);
    if (big < 1) ((W *= big), (H *= big));
    this.asked = (this.asked || 0) + W * H;
    let r = this.take(W, H);
    // a full sheet makes the latecomers smaller, never blank
    for (let i = 0; !r && i < 7; i++) r = this.take((W *= 0.8), (H *= 0.8));
    if (!r) {
      console.warn('sign atlas is full');
      return [0, 0, FW / AW, FH / AH];
    }
    const [x, y, a, b] = r,
      mask = style === 'letters' || style === 'neon' || style === 'ticker';
    this.print(x, y, a, b, (c) => {
      if (draw) draw(c, x, y, a, b);
      else if (shop) this.shop(x, y, a, b, shop, rnd(seed), false);
      else {
        if (!mask) {
          c.fillStyle = bg;
          c.fillRect(x, y, a, b);
        }
        c.fillStyle = c.strokeStyle = mask ? '#fff' : color;
        const tube = style === 'neon';
        const pad = mask ? Math.min(a, b) * 0.08 : Math.min(a, b) * 0.12;
        if (upright) {
          // one letter under another; Thai is set as a turned line because its vowels do not stack
          if (/[\u0e00-\u0e7f]/.test(text)) {
            c.translate(x + a / 2, y + b / 2);
            c.rotate(Math.PI / 2);
            fit(c, text, -b / 2 + pad, -a / 2 + pad * 0.3, b - 2 * pad, a - pad * 0.6, face, weight, 'center', tube);
          } else
            [...text].forEach((ch, i) =>
              fit(
                c,
                ch,
                x + pad,
                y + pad + (i * (b - 2 * pad)) / text.length,
                a - 2 * pad,
                (b - 2 * pad) / text.length,
                face,
                weight,
                'center',
                tube,
              ),
            );
        } else if (th && text) {
          fit(c, th, x + pad, y + pad * 0.4, a - 2 * pad, b * 0.56, face, weight, 'center', tube);
          fit(c, text, x + pad, y + b * 0.6, a - 2 * pad, b * 0.32, 0, weight, 'center', tube);
        } else fit(c, text || th, x + pad, y + pad * 0.3, a - 2 * pad, b - pad * 0.6, face, weight, 'center', tube);
      }
    });
    const e = 0.5,
      uv = [(x + e) / AW, (y + e) / AH, (a - 2 * e) / AW, (b - 2 * e) / AH];
    this.seen.set(key, uv);
    return uv;
  }
}
const SIGN_VS = `
attribute float aF;
attribute vec4 iA, iB, iU, iC, iE;
varying vec3 vP, vN;
varying vec2 vU;
flat varying vec4 vR, vC, vE;
flat varying vec4 vZ;
flat varying float vF;
uniform float uHalo;
void main() {
  float q = cos(iA.w), r = sin(iA.w), pad = uHalo * min(iB.y, iB.x) * .45;
  vec3 p = position * (iB.xyz + vec3(2. * pad, 2. * pad, 0.)), n = normal;
  if (uHalo > .5) p.z = iB.z * .35;
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  vU = vec2(position.x * (1. + 2. * pad / iB.x) + .5, .5 - position.y * (1. + 2. * pad / iB.y));
  vR = iU;
  vC = iC;
  vE = iE;
  vZ = iB;
  vF = aF;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  float letters = step(1.5, iB.w) * step(iB.w, 3.5);
  if (uHalo > .5 && (aF > .5 || letters < .5)) gl_Position = vec4(2., 2., 2., 1.);
  if (uHalo < .5 && aF > .5 && letters > .5) gl_Position = vec4(2., 2., 2., 1.);
}
`;
export const SIGN_FS =
  SURFACE +
  `
uniform sampler2D tSign;
varying vec3 vP, vN;
varying vec2 vU;
flat varying vec4 vR, vC, vE;  // place in the atlas; colour, seed; brightness, flicker, -, -
flat varying vec4 vZ;          // width, height, depth, style
flat varying float vF;
uniform float uHalo;
#ifdef WIN
float gLod = 0.;  // of the atlas in this pixel, found once
vec4 at(vec2 u, float bias) { return textureLod(tSign, vR.xy + clamp(u, .004, .996) * vR.zw, max(gLod + bias, 0.)); }
#else
vec4 at(vec2 u, float bias) { return texture2D(tSign, vR.xy + clamp(u, .004, .996) * vR.zw, bias); }
#endif
void main() {
#ifdef WIN
  vec2 fu = fwidth(vU), texel = vR.zw * vec2(textureSize(tSign, 0));
  gLod = log2(max(max(fu.x * texel.x, fu.y * texel.y), 1e-3));
#endif
  int st = int(vZ.w + .5);
  float fl = vE.y > 0. ? 1. - vE.y * step(.82, h11(floor(uTime * 11.) + vC.a * 90.)) * step(.5, h11(floor(uTime * .7) + vC.a * 31.)) : 1.;
  vec3 N = normalize(vN), Vd = uCam - vP, V = normalize(Vd);
  float d = length(Vd), lift = mix(2.6, 1., uNight), br = vE.x * fl;
  if (uHalo > .5) {  // light spilling on the wall round letters and tubes
    vec2 e = abs(vU - .5) - .5;
    float edge = 1. - smoothstep(0., .45 * min(vZ.x, vZ.y) / vZ.y * .9, length(max(e, 0.) * vZ.xy) / vZ.y);
    float a = 0.;
    for (int i = 0; i < 6; i++) {
      float an = float(i) * 1.047 + .3;
      a += at(vU + vec2(cos(an) * vZ.y / vZ.x, sin(an)) * .16, 3.5).a * step(max(e.x, e.y), .3);
    }
    a = a / 6. * edge + .35 * at(vU, 3.).a * step(max(e.x, e.y), 0.);
    gl_FragColor = vec4(vC.rgb * a * uNight * br * .34, 0.);
    return;
  }
  vec3 alb, em = vec3(0.);
  float ro = .45, f0 = .05;
  if (st == 2 || st == 3) {
#ifdef WIN
    float a = at(vU, -.4).a, w = clamp(max(fu.x * vZ.x, fu.y * vZ.y) / min(vZ.x, vZ.y) * 6., 0., .45) + .02, side = 0.;
#else
    float a = at(vU, -.4).a, w = fwidth(a) + .02, side = 0.;
#endif
    float hit = smoothstep(.5 - w, .5 + w, a);
    if (hit < .5 && vZ.z > .02) {  // walk into the depth of the letter to find its side
      vec3 T = normalize(vec3(N.z, 0., -N.x));
      vec2 sl = vec2(dot(-V, T), V.y) / max(dot(V, N), .12) * vZ.z / vZ.xy;
#ifdef WIN
      for (int i = 1; i <= 4; i++) side = max(side, step(.5, at(vU + sl * float(i) / 4., -.4).a));
#else
      for (int i = 1; i <= 7; i++) if (at(vU + sl * float(i) / 7., -.4).a > .5) { side = 1.; break; }
#endif
    }
    if (hit < .5 && side < .5) discard;
    alb = side > .5 ? vC.rgb * .35 : mix(vC.rgb, vec3(.8), .10);
    em = vC.rgb * (side > .5 ? .25 : st == 3 ? 2.6 : 1.35) * br * uNight;
    if (st == 3) alb *= .5;
  } else if (vF > .5) {
    alb = vec3(.16, .16, .17);
    ro = .5;
  } else if (st == 4) {  // running text in light-emitting dots
    vec2 u = vU;
    u.x = fract(u.x * .45 + uTime * .035 + vC.a);
    float a = at(u, 0.).a;
#ifdef WIN
    vec2 g = vU * vZ.xy / .035, w = fu * vZ.xy / .035;
#else
    vec2 g = vU * vZ.xy / .035, w = fwidth(g);
#endif
    float dt = mix(.62, smoothstep(.48, .30, length(fract(g) - .5)), 1. - smoothstep(.25, .7, w.x));
    alb = vec3(.02);
    em = vC.rgb * a * dt * 2.2 * lift * br;
  } else {
    vec3 t = pow(at(vU, -.5).rgb, vec3(2.2));
    vec2 e = min(vU, 1. - vU) * vZ.xy;
    float rim = smoothstep(.06, .04, min(e.x, e.y));
    float dirt = 1. - .25 * smoothstep(.5, .8, nsAt(vP.xz * .1 + vP.y * .13, .13, d * .0009).r);
    alb = mix(t * .85 * dirt, vec3(.25), rim);
    if (st == 1) {
      float tube = .82 + .22 * cos((vU.y - .5) * 3.1) + .06 * sin(vU.x * vZ.x * 5.);
      em = t * tube * br * uNight * 1.55 * (1. - rim);
    } else
      em = t * br * uNight * (1. - rim) * (.25 + 1.1 * exp(-vU.y * 2.2)) * (.55 + .45 * abs(cos(vU.x * vZ.x * 1.1)));  // lamps on arms above
  }
  gl_FragColor = vec4(shade(alb, N, V, vP, ro, 0., f0, 1., sunAtPoint(vP, N)) + em, 1.);
}
`;
export const PALETTE = `
vec3 scenePal(float k) { return pow(.52 + .48 * cos(6.2831 * (h11(k * 3.1 + 1.) + vec3(0., .10, .24) * (1. + h11(k + 5.)))), vec3(1.6)); }
void sceneAt(float seed, out float k, out float next, out float mixT) {
  float t = uTime / (7. + 4. * h11(seed * 37.)) + seed * 11.;
  k = floor(t) + floor(seed * 400.);
  next = k + 1.;
  mixT = smoothstep(.90, 1., fract(t));
}
`;
const SCREEN_VS = `
attribute vec4 aU, aS;
varying vec3 vP, vN;
varying vec2 vU;
flat varying vec4 vS;
void main() { vP = position; vN = normal; vU = aU.xy; vS = aS; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }
`;
export const SCREEN_FS =
  SURFACE +
  (WIN ? ROOMS.slice(ROOMS.indexOf('float rect('), ROOMS.indexOf('vec3 tone(')) : ROOMS) +
  PALETTE +
  `
uniform sampler2D tSign;
uniform vec4 uWords[16];
varying vec3 vP, vN;
varying vec2 vU;         // metres from the lower left corner
flat varying vec4 vS;    // width, height, seed, strength
float word(vec2 p, float k, float lod) {  // p: 0..1 in the line of type
  vec4 r = uWords[int(mod(k, 16.))];
  if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) return 0.;
#ifdef WIN
  return textureLod(tSign, r.xy + vec2(p.x, 1. - p.y) * r.zw, max(lod, 0.)).a;
#else
  return texture2D(tSign, r.xy + vec2(p.x, 1. - p.y) * r.zw, lod).a;
#endif
}
float disc(vec2 p, float r, float w) { return cov(r - length(p), w); }
// one invented advert. p: metres, origin in the middle; z: size
vec3 scene(vec2 p, vec2 z, float k, float w) {
  float t = vS.w < 0. ? vS.z * 61. + 3. : uTime, r = h11(k * 7.3), m = min(z.x, z.y), asp = z.x / z.y;  // printed boards stand still
  vec3 A = scenePal(k), Bc = scenePal(k + 40.), D = mix(vec3(.80), A, .16);
  vec2 q = p / m;
  w /= m;
  vec3 c;
  int kind = int(floor(r * 7.));
  if (kind == 0) {  // folds of silk
    vec2 s = q * 1.3;
    for (int i = 0; i < 4; i++) s += vec2(sin(s.y * 1.9 + t * .45 + float(i)), cos(s.x * 1.6 - t * .37 + float(i) * 2.)) * .42;
    float f = .5 + .5 * sin(s.x * 2.6 + s.y * 1.4);
    c = mix(A * .25, Bc, f) + pow(f, 9.) * .55;
  } else if (kind == 1) {  // a bottle in a splash of rings
    c = mix(A, A * .35, smoothstep(.0, 1.1, length(q)));
    for (int i = 0; i < 5; i++) { float a = float(i) * 1.257 + t * .25; c = mix(c, Bc, .8 * disc(q - vec2(cos(a) * .62, sin(a) * .36), .10 + .05 * sin(t + float(i)), w)); }
    vec2 b = q - vec2(0., -.04);
    float body = rect(b, vec2(-.13, -.36), vec2(.13, .10), w * 2.), neck = rect(b, vec2(-.048, .08), vec2(.048, .33), w * 2.), sh = disc((b - vec2(0., .10)) * vec2(1., 1.2), .13, w * 2.);
    float bt = max(body, max(neck, sh));
    c = mix(c, mix(Bc * .35, D, .25 + .75 * smoothstep(.13, -.05, abs(b.x + .05)) * .9), bt);
    c = mix(c, A * 1.1, rect(b, vec2(-.13, -.22), vec2(.13, -.02), w * 2.));
    c += smoothstep(.02, .0, abs(b.x + .075 - .01 * sin(t))) * body * .5;
  } else if (kind == 2) {  // flowers opening
    c = mix(D, A, smoothstep(-.6, .6, q.y));
    for (int i = 0; i < 6; i++) {
      float fi = float(i), ph = h11(fi * 3.3 + k);
      vec2 o = q - vec2((h11(fi + k * 2.) - .5) * asp * 1.1, (ph - .5) * .9);
      float a = atan(o.y, o.x) + t * .12 * (ph - .5), R = (.13 + .12 * ph) * (.75 + .25 * sin(t * .5 + fi * 2.)), pe = R * (.62 + .38 * abs(cos(a * 2.5)));
      c = mix(c, mix(Bc, vec3(1.), .55 * smoothstep(pe, 0., length(o))), disc(o, pe, w * 2.));
      c = mix(c, vec3(1., .72, .12), disc(o, R * .24, w * 2.));
    }
  } else if (kind == 3) {  // a face in profile made of rings, a coloured sun behind it
    vec2 o = q - vec2(asp * .16 * sin(t * .13 + k), -.04);
    float r0 = length(q - vec2(-asp * .12, .10));
    c = mix(A * .10, A * .55, smoothstep(.9, .1, length(q)));
    c = mix(c, mix(Bc, Bc * .5, smoothstep(.3, -.3, q.y)), disc(q - vec2(-asp * .12, .10), .34, w * 2.));
    float wav = sin(r0 * 46. - t * 2.2) * .5 + .5;
    c += Bc * .35 * smoothstep(.75, 1., wav) * smoothstep(.75, .34, r0) * step(.35, r0);
    float hd = min(length(o * vec2(1.18, 1.)) - .20, max(abs(o.x + .02) - .075 - .5 * max(-o.y - .33, 0.), abs(o.y + .32) - .22));  // head, neck and shoulders
    hd = min(hd, length((o - vec2(0., -.66)) * vec2(.62, 1.)) - .27);
    float hair = length((o - vec2(-.045, .055)) * vec2(1.05, .95)) - .225;
    c = mix(c, A * .06, cov(-hair, w * 2.));
    c = mix(c, mix(vec3(.62, .36, .24), vec3(.95, .68, .50), smoothstep(-.12, .2, o.x + o.y * .3)), cov(-hd, w * 2.) * step(-.115 + .06 * sin(o.y * 9.), o.x));
    c = mix(c, Bc * .8, cov(-(length((o - vec2(0., -.66)) * vec2(.62, 1.)) - .27), w * 2.));
  } else if (kind == 4) {  // evening at sea
    float hz_ = -.08;
    c = mix(mix(vec3(1., .55, .22), A, .25), mix(vec3(.18, .10, .42), Bc, .35), smoothstep(hz_, .6, q.y));
    c = mix(c, vec3(1., .86, .48), disc(q - vec2(.12, .12 + .03 * sin(t * .1)), .17, w * 2.));
    float wv = .5 + .5 * sin(q.y * 70. / (1. + 3. * max(hz_ - q.y, 0.)) + sin(q.x * 9. + t) * 1.3 - t * 1.6);
    vec3 sea = mix(vec3(.02, .10, .22), vec3(1., .62, .30), .65 * wv * exp(-abs(q.x - .12) * 3.2) + .10 * wv);
    c = mix(c, sea, step(q.y, hz_));
    vec2 b = q - vec2(mod(t * .03 + r, asp + .4) - asp * .5 - .2, hz_ - .01);
    c = mix(c, vec3(.03, .02, .05), max(rect(b, vec2(-.12, -.02), vec2(.12, .02), w * 2.), cov(.10 - abs(b.x) * 1.8 - b.y * .55, w * 2.) * step(0., b.y)));
  } else if (kind == 5) {  // music: bars and rings
    float x = floor(q.x * 14.), hgt = .10 + .42 * pow(.5 + .5 * sin(t * (2. + 3. * h11(x + k)) + x * 1.7), 2.) * (.4 + .6 * h11(x * 3.));
    c = mix(vec3(.015, .01, .03), A * .25, smoothstep(.7, 0., length(q)));
    float bar = step(.18, fract(q.x * 14.)) * step(abs(q.y + .05), hgt) * step(.22, fract(q.y * 26.));
    c = mix(c, mix(A, Bc, smoothstep(-.3, .3, q.y)) * 1.15, bar);
    c += Bc * smoothstep(.02, 0., abs(length(q) - fract(t * .35) * .9)) * (1. - fract(t * .35));
  } else {  // big blocks sliding over each other
    vec2 g = q * mat2(.866, .5, -.5, .866);
    float s = sin(t * .5 + k), b1 = step(.0, g.x + s * .3), b2 = step(abs(g.y - .2 * cos(t * .4)), .22);
    c = mix(A, Bc, b1);
    c = mix(c, D, b2);
    c = mix(c, mix(Bc, A, b1) * .8, disc(q - vec2(.30 * s, .10), .20, w * 2.));
  }
  // a line of type, sliding in
  float hgt = .20 * min(1., asp), wd = min(hgt * 5.6, asp * .9);
  hgt = wd / 5.6;
  vec2 o = (q - vec2(-wd * .5 + (1. - smoothstep(0., 1.2, fract(t * .1 + r) * 10.)) * .6, -.46 + hgt * .2)) / vec2(wd, hgt);
#ifdef WIN
  float lod_ = log2(max(w * 420. / wd, 1e-3)), wt = word(o, k * 5. + 3., lod_ + w * 60. - 1.);
  float pale_ = kind == 2 || kind == 6 ? 0. : 1., sh_ = word(o + vec2(-.006, .03), k * 5. + 3., lod_ + 2.);
#else
  float wt = word(o, k * 5. + 3., w * 60. - 1.);
  float pale_ = kind == 2 || kind == 6 ? 0. : 1., sh_ = word(o + vec2(-.006, .03), k * 5. + 3., 2.);
#endif
  c = mix(c, c * .35, pale_ * sh_ * .55);
  c = min(c, .92);
  bool pale = kind == 2 || kind == 6;  // light scenes carry dark lettering
  return mix(c, pale ? A * .05 : vec3(1.), wt * .96);
}
#ifdef WIN
void main() {  // one scene, one light: the wipe chooses which scene, a printed board and a screen differ only in what they do with it
  float k, n, x;
  sceneAt(vS.z, k, n, x);
  bool print_ = vS.w < 0.;
  vec2 z = vS.xy, fu = fwidth(vU), e = min(vU, z - vU), g = vU / .96, gw = fu / .96, dt = vU / .022;
  float w = length(fu) * .7, wipe = (vU.x + vU.y * .35) / (z.x + z.y * .35);
  if (x > 0. && wipe < x * 1.1 - .04) k = n;
  if (print_) k = floor(vS.z * 400.) + 1.;
  float dirt = ns(vec2(vU.x * .11 + vS.z, vU.y * .02)).r;
  vec3 c = max(scene(vU - z * .5, z, k, w), 0.), N = normalize(vN), V = normalize(uCam - vP), a = vec3(.025), em;
  if (print_) {  // sun by day, floodlights along its foot at night
    a = mix(vec3(.10), c * c * .92, smoothstep(.05, .07, min(e.x, e.y)));
    a *= 1. - .10 * pulse(vU.x / 1.25, 0., .012, fu.x / 1.25) - .16 * smoothstep(.55, .8, dirt);
    em = a * (.30 + 1.25 * exp(-vU.y / z.y * 1.9) * (.62 + .38 * cos(vU.x * 3.4 / max(1., floor(z.x / 1.9) * 1.9 / z.x)))) * uNight * -vS.w;
  } else {  // cabinets, then single diodes when very close
    c *= 1. - .22 * max(pulse(g.x, 0., .018, gw.x), pulse(g.y, 0., .018, gw.y)) * (1. - smoothstep(.1, .5, gw.x));
    c *= mix(1., smoothstep(.50, .30, length(fract(dt) - .5)) * 1.9, 1. - smoothstep(.2, .55, (fu.x + fu.y) / .022));
    em = c * c * (1.4 - .4 * c) * vS.w * (.35 + .65 * smoothstep(0., .5, dot(N, V))) * mix(3.4, 1.35, uNight);
  }
  gl_FragColor = vec4(em + shade(a, N, V, vP, print_ ? .5 : .35, 0., .04, 1., sunAtPoint(vP, N)), 1.);
}
#else
void main() {
  float k, n, x;
  sceneAt(vS.z, k, n, x);
  vec2 z = vS.xy, p = vU - z * .5;
  float w = length(fwidth(vU)) * .7;
  if (vS.w < 0.) {  // a printed sheet on its board: sun by day, floodlights along its foot at night
    vec3 a = max(scene(p, z, floor(vS.z * 400.) + 1., w), 0.);
    vec3 M = normalize(vN), E = normalize(uCam - vP);
    vec2 e = min(vU, z - vU);
    a = mix(vec3(.10), a * a * .92, smoothstep(.05, .07, min(e.x, e.y)));
    a *= 1. - .10 * pulse(vU.x / 1.25, 0., .012, fwidth(vU.x) / 1.25) - .16 * smoothstep(.55, .8, ns(vec2(vU.x * .11 + vS.z, vU.y * .02)).r);
    float lamp = .30 + 1.25 * exp(-vU.y / z.y * 1.9) * (.62 + .38 * cos(vU.x * 3.4 / max(1., floor(z.x / 1.9) * 1.9 / z.x)));
    gl_FragColor = vec4(shade(a, M, E, vP, .5, 0., .04, 1., sunAtPoint(vP, M)) - a * lamp * uNight * vS.w, 1.);
    return;
  }
  vec3 c = scene(p, z, k, w);
  if (x > 0.) {  // wipe to the next
    float e = (vU.x + vU.y * .35) / (z.x + z.y * .35);
    c = mix(c, scene(p, z, n, w), smoothstep(-.03, .03, x * 1.1 - .04 - e));
  }
  c = max(c, 0.);
  // cabinets, then single diodes when very close
  vec2 g = vU / .96, gw = fwidth(g);
  c *= 1. - .22 * max(pulse(g.x, 0., .018, gw.x), pulse(g.y, 0., .018, gw.y)) * (1. - smoothstep(.1, .5, gw.x));
  vec2 dt = vU / .022;
  float dw = 1. - smoothstep(.2, .55, fwidth(dt.x) + fwidth(dt.y));
  c *= mix(1., smoothstep(.50, .30, length(fract(dt) - .5)) * 1.9, dw);
  vec3 N = normalize(vN), V = normalize(uCam - vP);
  float view = .35 + .65 * smoothstep(0., .5, dot(N, V));
  vec3 e = c * c * (1.4 - .4 * c) * vS.w * view * mix(3.4, 1.35, uNight);
  gl_FragColor = vec4(e + shade(vec3(.025), N, V, vP, .35, 0., .04, 1., sunAtPoint(vP, N)), 1.);
}
#endif
`;
const POINT_VS = `
attribute vec3 aL;
attribute vec4 aQ;  // size in metres, period in seconds (0: steady), phase, by day too
uniform vec3 uEye;
uniform float uNight, uTime;
uniform vec2 uRes;
varying vec3 vC;
void main() {
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  float d = length(position - uEye), s = uRes.y * 1.3 * aQ.x / d;  // its true size in pixels
  float p = 1.;
  // red lamps thin out with distance, or a district of them becomes one red cloud
  if (aQ.y > 0. && fract(position.x * .137 + position.z * .291) > .3) p = 1. - smoothstep(700., 1700., d);
  if (aQ.y > 0.) { float t = fract(uTime / aQ.y + aQ.z); p *= .06 + .94 * smoothstep(0., .22, t) * smoothstep(.62, .34, t); }
  float px = clamp(s * 5., 3.2, 90.);
  gl_PointSize = px;
  float on = mix(aQ.w * .8, 1., uNight);
  vC = aL * p * on * clamp(5200. / d, .22, 1.) * mix(1.15, 1., smoothstep(4., 30., px));
  gl_Position.z -= .0006 * gl_Position.w;  // do not sink into the lamp it belongs to
  if (on < .01) gl_Position = vec4(2., 2., 2., 1.);
}
`;
const POINT_FS = `
precision highp float;
varying vec3 vC;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float a = exp(-r * r * 9.) * 1.5 + .16 * pow(max(1. - r, 0.), 2.);
  gl_FragColor = vec4(vC * a, 0.);
}
`;
const POOL_VS = `
attribute vec4 iA, iC, iE;  // place, reach; colour, seed of a screen or -1; -
varying vec2 vU;
varying vec3 vP;
flat varying vec4 vC;
void main() {
  vU = position.xz * 2.;
  vP = vec3(position.x * iA.w * 2., 0., position.z * iA.w * 2.) + iA.xyz;
  vC = iC;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const POOL_FS =
  PALETTE +
  `
varying vec2 vU;
varying vec3 vP;
flat varying vec4 vC;
void main() {
  float r = length(vU), a = pow(max(1. - r, 0.), 2.) * .5 + .5 * exp(-r * r * 9.);
  vec3 c = vC.rgb;
  if (vC.a >= 0.) { float k, n, x; sceneAt(vC.a, k, n, x); c *= .25 + mix(scenePal(k) + .5 * scenePal(k + 40.), scenePal(n) + .5 * scenePal(n + 40.), x); }
  float g = .75 + .5 * ns(vP.xz * .09).g;
  gl_FragColor = vec4(c * a * smoothstep(1., .8, r) * g * uNight * (.07 + .10 * uWet), 0.);
}
`;
const ADD = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
};
export const RES = v(new THREE.Vector2(1, 1));
const WORDS = [
  'NEW SEASON', 'ลดทั้งร้าน 70%', 'OPEN LATE', 'สดใหม่ทุกวัน', 'MANGO DAYS', 'เสียงของเมือง', 'STAY BRIGHT', 'หอมทุกเช้า',
  'CITY PULSE', 'เปิดแล้ววันนี้', 'SOFT LANDING', 'ไปทะเลกัน', 'TASTE THE RAIN', 'รักฝน รักเมือง', 'NIGHT MARKET', 'ยิ้มไว้ก่อน',
]; // prettier-ignore
const h11 = (p) => {
  p = (p * 0.1031) % 1;
  if (p < 0) p += 1;
  p *= p + 33.33;
  p *= p + p;
  return p % 1;
};
export const scenePal = (k) =>
  [0, 0.1, 0.24].map((o) => (0.52 + 0.48 * Math.cos(6.2831 * (h11(k * 3.1 + 1) + o * (1 + h11(k + 5))))) ** 1.6);
export class Signs {
  async init(small) {
    this.atlas = new Atlas(small);
    this.rows = [];
    this.points = [];
    this.pools = [];
    this.screens = [];
    for (let i = 0; i < 8; i++)
      (lights.uLP.value.push(new THREE.Vector4(0, -1e5, 0, 1)), lights.uLC.value.push(new THREE.Vector3()));
    await loadFonts();
    this.atlas.fascias();
    this.words = v(
      WORDS.map((t) => {
        const r = this.atlas.take(420, 75);
        this.atlas.print(...r, (c) => {
          c.fillStyle = '#fff';
          fit(c, t, r[0] + 6, r[1] + 2, r[2] - 12, r[3] - 4, 0, 600);
        });
        return new THREE.Vector4(r[0] / AW, r[1] / AH, r[2] / AW, r[3] / AH);
      }),
    );
    // signs: a box without its back
    const g = (this.g = new THREE.InstancedBufferGeometry()),
      b = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
      P = [],
      Nn = [],
      F = [];
    for (let f = 0; f < 6; f++) {
      const order = [4, 0, 1, 2, 3, 5][f];
      if (order === 5) continue;
      for (let i = 0; i < 6; i++) {
        const j = order * 6 + i;
        P.push(b.attributes.position.getX(j), b.attributes.position.getY(j), b.attributes.position.getZ(j) + 0.5);
        Nn.push(b.attributes.normal.getX(j), b.attributes.normal.getY(j), b.attributes.normal.getZ(j));
        F.push(order === 4 ? 0 : 1);
      }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(Nn), 3));
    g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(F), 1));
    const u = { tSign: this.atlas.uT, ...lights };
    this.mesh = new THREE.Mesh(g, mat(SIGN_VS, COMMON + SIGN_FS, { ...u, uHalo: v(0) }));
    this.halo = new THREE.Mesh(g, mat(SIGN_VS, COMMON + SIGN_FS, { ...u, uHalo: v(1) }, ADD));
    this.halo.renderOrder = 3;
    this.pg = new THREE.BufferGeometry();
    this.dots = new THREE.Points(
      this.pg,
      new THREE.ShaderMaterial({
        vertexShader: POINT_VS,
        fragmentShader: POINT_FS,
        uniforms: { uEye: G.uEye, uNight: G.uNight, uTime: G.uTime, uRes: RES },
        ...ADD,
      }),
    );
    this.dots.renderOrder = 5;
    this.lg = new THREE.InstancedBufferGeometry();
    this.lg.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5]),
        3,
      ),
    );
    this.spill = new THREE.Mesh(this.lg, mat(POOL_VS, COMMON + POOL_FS, {}, ADD));
    this.spill.renderOrder = 1;
    for (const m of [this.mesh, this.halo, this.dots, this.spill]) {
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.visible = false;
      scene.add(m);
    }
    this.screenMat = mat(SCREEN_VS, COMMON + SCREEN_FS, { ...u, uWords: this.words });
  }
  // x, y, h: middle of the foot of the sign, on the wall it hangs on; yaw as for parts
  put({
    x,
    y,
    h,
    yaw,
    w,
    high,
    depth = 0.18,
    style = 'lightbox',
    color = [1, 1, 1],
    uv,
    bright = 1,
    flicker = 0,
    seed = 0.5,
    board = null,
  }) {
    const st = STYLES[style];
    if (st === undefined) throw new Error(`sign style "${style}" is not one of ${Object.keys(STYLES).join(', ')}`);
    const row = [x, h + high / 2, -y, yaw, w, high, depth, st, ...uv, ...color, seed, bright, flicker, 0, 0];
    row.board = board; // colour of the board behind the lettering, for the light it sheds
    this.rows.push(row);
    this.stale = true;
  }
  point(x, y, h, { color = 0xff2a12, size = 0.5, period = 0, phase = 0, day = 0, power = 3 } = {}) {
    this.points.push([x, h, -y, ...lin(color).map((c) => c * power), size, period, phase, day]);
    this.stale = true;
  }
  spot(x, y, r, color, power = 1, screen = -1, h = 0.2) {
    this.pools.push([x, h, -y, r, ...lin(color).map((c) => c * power), screen]);
    this.stale = true;
  }
  light(l) {
    this.screens.push(l);
  }
  // after a block has added its signs
  upload() {
    if (!this.stale) return;
    this.stale = false;
    const inst = (g, rows, names, step) => {
      const a = new Float32Array(rows.flat()),
        b = new THREE.InstancedInterleavedBuffer(a, step);
      names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
      g.instanceCount = rows.length;
      delete g._maxInstanceCount; // else three.js keeps the length of the first list and leaves out signs that arrive later
    };
    if (this.rows.length) inst(this.g, this.rows, ['iA', 'iB', 'iU', 'iC', 'iE'], 20);
    this.mesh.visible = this.rows.length > 0;
    if (this.pools.length) inst(this.lg, this.pools, ['iA', 'iC'], 8);
    if (this.points.length) {
      const a = new Float32Array(this.points.flat()),
        b = new THREE.InterleavedBuffer(a, 10);
      this.pg = new THREE.BufferGeometry();
      this.pg.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0));
      this.pg.setAttribute('aL', new THREE.InterleavedBufferAttribute(b, 3, 3));
      this.pg.setAttribute('aQ', new THREE.InterleavedBufferAttribute(b, 4, 6));
      this.dots.geometry = this.pg;
      this.dots.visible = true;
    }
  }
  update(eye) {
    this.atlas.settle();
    const night = G.uNight.value > 0.02;
    this.halo.visible = night && this.rows.length > 0;
    this.spill.visible = night && this.pools.length > 0;
    // the strongest few lights for this viewpoint
    if (this.screens.length) {
      const t = G.uTime.value,
        L = this.screens
          .map((s) => [Math.max(Math.hypot(s.x - eye.x, s.h - eye.y, s.y + eye.z) - s.r * 3, 5) / Math.sqrt(s.power * s.r), s])
          .sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < 8; i++) {
        const P = lights.uLP.value[i],
          C = lights.uLC.value[i],
          s = L[i]?.[1];
        if (!s) {
          C.set(0, 0, 0);
          continue;
        }
        P.set(s.x, s.h, -s.y, s.r);
        let c = s.color;
        if (s.seed >= 0) {
          const q = t / (7 + 4 * h11(s.seed * 37)) + s.seed * 11,
            k = Math.floor(q) + Math.floor(s.seed * 400),
            f = Math.max(0, Math.min(1, ((q % 1) - 0.9) / 0.1)),
            mixc = (j) => scenePal(j).map((a, z) => 0.2 + a + 0.5 * scenePal(j + 40)[z]),
            A = mixc(k),
            Bc = mixc(k + 1);
          c = A.map((a, z) => (a + (Bc[z] - a) * f) * 0.5);
        }
        C.set(...c).multiplyScalar(1.9 * s.power * G.uNight.value);
      }
    }
  }
}
