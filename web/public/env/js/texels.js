// Packs a photograph for the graphics card: four bits a pixel instead of thirty-two, with all its smaller sizes made here too, so
// that the page has nothing to do but hand it over. Runs in the tile worker.
//   dxt: what every desktop card reads    etc: what every phone reads
const STRIP = 256; // lines read at a time

// The size a picture is brought to: [width, height], or { step, half }: its own, less what does not divide by step, halved on request
export const fitted = (size, w, h) =>
  Array.isArray(size) ? size : [w, h].map((q) => (Math.max(1, Math.floor(q / size.step)) * size.step) >> size.half);

// ---- one 4 x 4 block. P: 16 pixels, r g b, 0 to 255 ----
const P = new Float32Array(48),
  T = new Float32Array(16);
const to565 = (r, g, b) => (Math.round((r * 31) / 255) << 11) | (Math.round((g * 63) / 255) << 5) | Math.round((b * 31) / 255);
const cl = (x) => (x < 0 ? 0 : x > 255 ? 255 : x);
function dxt(out, o) {
  let mr = 0,
    mg = 0,
    mb = 0;
  for (let i = 0; i < 48; i += 3) {
    mr += P[i];
    mg += P[i + 1];
    mb += P[i + 2];
  }
  mr /= 16;
  mg /= 16;
  mb /= 16;
  // the direction in which the colours of the block spread most: two rounds of power iteration
  let rr = 0,
    rg = 0,
    rb = 0,
    gg = 0,
    gb = 0,
    bb = 0;
  for (let i = 0; i < 48; i += 3) {
    const r = P[i] - mr,
      g = P[i + 1] - mg,
      b = P[i + 2] - mb;
    rr += r * r;
    rg += r * g;
    rb += r * b;
    gg += g * g;
    gb += g * b;
    bb += b * b;
  }
  let x = rr + rg + rb,
    y = rg + gg + gb,
    z = rb + gb + bb;
  for (let k = 0; k < 2; k++) {
    const a = rr * x + rg * y + rb * z,
      b = rg * x + gg * y + gb * z,
      c = rb * x + gb * y + bb * z,
      m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) || 1;
    x = a / m;
    y = b / m;
    z = c / m;
  }
  const l = Math.sqrt(x * x + y * y + z * z);
  if (l < 1e-6) x = y = z = 0.577;
  else {
    x /= l;
    y /= l;
    z /= l;
  }
  let lo = 1e9,
    hi = -1e9;
  for (let i = 0, k = 0; i < 16; i++, k += 3) {
    const t = (P[k] - mr) * x + (P[k + 1] - mg) * y + (P[k + 2] - mb) * z;
    T[i] = t;
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }
  // ends pulled in a little, then fitted once to the shares they are given
  const d = (hi - lo) / 24;
  lo += d;
  hi -= d;
  let c0 = 0,
    c1 = 0,
    bits = 0;
  for (let round = 0; round < 2; round++) {
    c0 = to565(cl(mr + x * hi), cl(mg + y * hi), cl(mb + z * hi));
    c1 = to565(cl(mr + x * lo), cl(mg + y * lo), cl(mb + z * lo));
    const k = hi - lo > 1e-3 ? 3 / (hi - lo) : 0;
    bits = 0;
    let aa = 0,
      ab = 0,
      b2 = 0,
      at = 0,
      bt = 0;
    for (let i = 0; i < 16; i++) {
      let q = Math.round((hi - T[i]) * k); // 0 at the bright end, 3 at the dark one
      q = q < 0 ? 0 : q > 3 ? 3 : q;
      bits |= (q === 0 ? 0 : q === 3 ? 1 : q + 1) << (i * 2);
      const w = 1 - q / 3,
        u = q / 3;
      aa += w * w;
      ab += w * u;
      b2 += u * u;
      at += w * T[i];
      bt += u * T[i];
    }
    if (round) break;
    const det = aa * b2 - ab * ab;
    if (Math.abs(det) < 1e-3) break;
    hi = (at * b2 - bt * ab) / det;
    lo = (bt * aa - at * ab) / det;
  }
  if (c0 < c1) {
    const t = c0;
    c0 = c1;
    c1 = t;
    bits ^= 0x55555555;
  } else if (c0 === c1) bits = 0;
  out[o] = c0 | (c1 << 16);
  out[o + 1] = bits;
}

const TABLE = [
    [2, 8],
    [5, 17],
    [9, 29],
    [13, 42],
    [18, 60],
    [24, 80],
    [33, 106],
    [47, 183],
  ],
  half = new Float32Array(6);
function etc(out, o) {
  // two halves, side by side or one above the other, whichever leaves the smaller spread; each a colour and steps of brightness
  let best = 1e18,
    flip = 0;
  const mean = (f, h, c) => {
    let s = 0;
    for (let i = 0; i < 16; i++) if ((f ? i >> 3 : (i & 3) >> 1) === h) s += P[i * 3 + c];
    return s / 8;
  };
  const M = [new Float32Array(6), new Float32Array(6)];
  for (let f = 0; f < 2; f++) {
    for (let h = 0; h < 2; h++) for (let c = 0; c < 3; c++) M[f][h * 3 + c] = mean(f, h, c);
    let e = 0;
    for (let i = 0; i < 16; i++) {
      const h = (f ? i >> 3 : (i & 3) >> 1) * 3;
      const r = P[i * 3] - M[f][h],
        g = P[i * 3 + 1] - M[f][h + 1],
        b = P[i * 3 + 2] - M[f][h + 2],
        l = (r + g + b) / 3;
      e += (r - l) ** 2 + (g - l) ** 2 + (b - l) ** 2;
    }
    if (e < best) {
      best = e;
      flip = f;
    }
  }
  half.set(M[flip]);
  const q5 = Array.from(half, (v) => Math.round((v * 31) / 255)),
    near = [0, 1, 2].every((c) => q5[c + 3] - q5[c] >= -4 && q5[c + 3] - q5[c] <= 3),
    q = near ? q5 : Array.from(half, (v) => Math.round((v * 15) / 255)),
    C = q.map((v) => (near ? (v << 3) | (v >> 2) : v * 17));
  let hi = 0,
    lsb = 0,
    msb = 0;
  if (near) for (let c = 0; c < 3; c++) hi |= ((q[c] << 3) | ((q[c + 3] - q[c]) & 7)) << (24 - c * 8);
  else for (let c = 0; c < 3; c++) hi |= ((q[c] << 4) | q[c + 3]) << (24 - c * 8);
  for (let h = 0; h < 2; h++) {
    let wide = 0;
    for (let i = 0; i < 16; i++)
      if ((flip ? i >> 3 : (i & 3) >> 1) === h) {
        T[i] = (P[i * 3] - C[h * 3] + P[i * 3 + 1] - C[h * 3 + 1] + P[i * 3 + 2] - C[h * 3 + 2]) / 3;
        wide = Math.max(wide, Math.abs(T[i]));
      }
    let k = 0;
    while (k < 7 && TABLE[k][1] < wide * 0.92) k++;
    hi |= k << (h ? 2 : 5);
    const [a, b] = TABLE[k];
    for (let i = 0; i < 16; i++)
      if ((flip ? i >> 3 : (i & 3) >> 1) === h) {
        const at = (i & 3) * 4 + (i >> 2); // the format counts down the columns
        if (Math.abs(T[i]) > (a + b) / 2) lsb |= 1 << at;
        if (T[i] < 0) msb |= 1 << at;
      }
  }
  hi |= (near ? 2 : 0) | flip;
  const w = (v) => (v >>> 24) | ((v >>> 8) & 0xff00) | ((v << 8) & 0xff0000) | (v << 24) | 0;
  out[o] = w(hi);
  out[o + 1] = w((msb << 16) | (lsb & 0xffff));
}

// rows of blocks out of a strip of pixels, four bytes each
function pack(px, w, h, block, out, first) {
  let o = first * 2;
  for (let y = 0; y < h; y += 4)
    for (let x = 0; x < w; x += 4) {
      for (let j = 0, k = 0; j < 4; j++) {
        const yy = Math.min(y + j, h - 1) * w;
        for (let i = 0; i < 4; i++, k += 3) {
          const p = (yy + Math.min(x + i, w - 1)) * 4;
          P[k] = px[p];
          P[k + 1] = px[p + 1];
          P[k + 2] = px[p + 2];
        }
      }
      block(out, o);
      o += 2;
    }
}
function halve(px, w, h, to, first) {
  const W = Math.max(1, w >> 1),
    H = Math.max(1, h >> 1),
    dx = w > 1 ? 4 : 0,
    dy = h > 1 ? w * 4 : 0;
  let o = first * W * 4;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++, o += 4) {
      const p = (y * 2 * w + x * 2) * 4;
      for (let c = 0; c < 3; c++) to[o + c] = (px[p + c] + px[p + dx + c] + px[p + dy + c] + px[p + dx + dy + c] + 2) >> 2;
    }
}
let cv = null;
// a w x h part of a picture from (x, y), drawn W x H large -> [{ data, width, height }, ...], largest first
export function squeeze(img, [x, y, w, h], W, H, format) {
  const block = format === 'etc' ? etc : dxt,
    out = [],
    size = (a, b) => Math.ceil(a / 4) * Math.ceil(b / 4);
  cv ??= new OffscreenCanvas(W, STRIP);
  if (cv.width !== W) cv.width = W;
  const c = cv.getContext('2d', { willReadFrequently: true, alpha: false });
  const top = new Uint32Array(size(W, H) * 2);
  let next = new Uint8Array((W >> 1) * (H >> 1) * 4);
  for (let s = 0; s < H; s += STRIP) {
    const n = Math.min(STRIP, H - s);
    c.drawImage(img, x, y, w, h, 0, -s, W, H);
    const px = c.getImageData(0, 0, W, n).data;
    pack(px, W, n, block, top, size(W, s));
    halve(px, W, n, next, s >> 1);
  }
  out.push({ data: new Uint8Array(top.buffer), width: W, height: H });
  // the smaller sizes, for as long as their sides are ones the card accepts
  const ok = (a) => a === 1 || a === 2 || a % 4 === 0;
  let a = W >> 1,
    b = H >> 1;
  while (ok(a) && ok(b)) {
    const q = new Uint32Array(size(a, b) * 2);
    pack(next, a, b, block, q, 0);
    out.push({ data: new Uint8Array(q.buffer), width: a, height: b });
    if (a === 1 && b === 1) break;
    const m = new Uint8Array(Math.max(1, a >> 1) * Math.max(1, b >> 1) * 4);
    halve(next, a, b, m, 0);
    next = m;
    a = Math.max(1, a >> 1);
    b = Math.max(1, b >> 1);
  }
  return out;
}
