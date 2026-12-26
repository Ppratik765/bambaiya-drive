// Gives every condominium and office a type, a colour and a shape before it reaches the graphics card.
// The city data knows a tower as one box. Here it becomes a cross plan, a pair of slabs, a stepped crown, a tower with a setback...
// Styles (0 = not a tower). Offices: 1 curtain wall, 2 ribbon windows, 3 bronze glass, 4 dark with fins, 5 stone grid, 6 sunshades, 7 granite and glass bays.
// Condominiums: 1 white with recessed balconies, 2 deep continuous balconies, 3 beige of the nineties, 4 shifted white frames, 5 old block with open corridors, 6 glass, 7 slim with screens.
import { hooks } from './hooks.js';
export const TOWER = 36; // metres from which a building is shaped, furnished and carries beacons
const PAL = {
  3: [
    0,
    [0xeeedea, 0xe4e7e8, 0xefebe3, 0xdfddd7, 0xd3dade, 0xe9e2da],
    [0xc3c0b9, 0xb0aea8, 0xdfdeda, 0xcdc8bd, 0xa5a29c, 0xe6e4df],
    [0xdad2c4, 0xd6cabf, 0xc9beb0, 0xc6bdae, 0xe0dace, 0xb9aea1, 0xd0c4bd],
    [0xf2f1ee, 0xe6e8e8, 0xeeebe5, 0xd6d8d9],
    [0xc9c5b8, 0xb6b4a9, 0xc4bbaa, 0xb2bab5, 0xd2ccbf, 0xbeb1a7],
    [0xe7e9e9, 0xc7cccd, 0x959b9e, 0xd8d5d0, 0x6d7579],
    [0x5e5852, 0x53575a, 0x7a6c5e, 0x676a6c, 0x8d8172],
  ],
  4: [
    0,
    [0x9aa3a8, 0x7d868b, 0xc2c7c9, 0x646c71, 0x8e9494],
    [0xd8d6d1, 0xc6c3bc, 0xe4e3e0, 0xb7ada0, 0xa9a29a, 0xcbc3b7],
    [0x8d7564, 0xa58e79, 0x74605a, 0xb3a08c, 0x82756a],
    [0x565b5f, 0x5f5a54, 0x484e53, 0x8f9396, 0x6b6157],
    [0xdedbd4, 0xcbc5b9, 0xe7e6e3, 0xa39f96, 0xc1b8aa],
    [0xb8bfc2, 0xd4d7d8, 0x8f9497, 0xc6c1b8],
    [0xd0c5ba, 0xcecbc6, 0xc6b4aa, 0xb3a49e, 0xdad6cd],
  ],
};
// chance of each style, low and high buildings
const ODDS = {
  3: [
    [0, 28, 14, 24, 7, 22, 4, 1],
    [0, 21, 21, 13, 15, 3, 19, 8],
  ],
  4: [
    [0, 17, 30, 14, 5, 15, 9, 10],
    [0, 31, 10, 11, 17, 12, 9, 10],
  ],
};
const dice = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (r, odds) => {
  let s = 0;
  for (const o of odds) s += o;
  r *= s;
  for (let i = 0; i < odds.length; i++) if ((r -= odds[i]) < 0) return i;
  return odds.length - 1;
};
const pack = (c, r) => {
  const j = 0.95 + 0.1 * r(),
    f = (s, k) => Math.min(255, ((c >> s) & 255) * j * (1 + (r() - 0.5) * k)) / 255;
  return (Math.round(f(16, 0.03) * 31) << 11) | (Math.round(f(8, 0.02) * 63) << 5) | Math.round(f(0, 0.05) * 31);
};
export const rgb = (q) => [((q >> 11) / 31) ** 2.2, (((q >> 5) & 63) / 63) ** 2.2, ((q & 31) / 31) ** 2.2];
export const towerSeed = (col, ang) => ((col * 37 + ang * 101) % 1021) / 1021; // the same sum as in shade/box.js: whole numbers, so both sides agree exactly

// what stands on the footprint: parts [u, w, length, width, height], all sharing the podium height. u runs along the length.
function plan(r, L, W, H, kind, style) {
  const one = [[0, 0, L, W, H]],
    step = 1.2 + Math.floor(r() * 4) * 3.1;
  if (Math.min(L, W) < 11) return { parts: one };
  const k = pick(
    r(),
    kind === 3
      ? [16, 30, 8, 8, W > 17 ? 13 : 0, L > 24 ? 12 : 0, 2, 11]
      : [30, 9, H > 80 ? 20 : 8, 14, 4, L > 24 ? 12 : 0, style === 1 || style === 4 ? 14 : 3, 5],
  );
  if (k === 1) {
    const a = 0.56 + r() * 0.2,
      b = 0.42 + r() * 0.24;
    return r() < 0.5
      ? { parts: [[0, 0, L, W * a, H], [0, 0, L * b, W, H - step]] } // prettier-ignore
      : { parts: [[0, 0, L * b, W, H], [0, 0, L, W * a, H - step]] }; // prettier-ignore
  }
  if (k === 2) {
    const a = 0.08 + r() * 0.08,
      f = 0.8 + r() * 0.12,
      g = f + (1 - f) * (0.4 + r() * 0.25),
      i = Math.min(L, W) * a;
    const parts = [
      [0, 0, L, W, H * f],
      [0, 0, L - i * 2, W - i * 2, H * g],
    ];
    if (r() < 0.75) parts.push([0, 0, L - i * 4.4, W - i * 4.4, H]);
    else parts[1][4] = H;
    return { parts };
  }
  if (k === 3) return { parts: [[0, 0, L, W, H - 4 - r() * 6], [0, 0, L * (0.26 + r() * 0.14), W + 1.6, H]] }; // prettier-ignore
  if (k === 4) {
    const e = L * 0.06 * (r() < 0.5 ? 1 : -1),
      m = L - Math.abs(e) * 2;
    return { parts: [[e, W * 0.255, m, W * 0.49, H], [-e, -W * 0.255, m, W * 0.49, H * (0.88 + r() * 0.08)], [0, 0, L * 0.26, W * 0.8, H + 1.5]] }; // prettier-ignore
  }
  if (k === 5) {
    const c = 0.62 + r() * 0.18,
      e = (L * (1 - c) * 0.5 - 0.4) * (r() < 0.5 ? 1 : -1);
    return { parts: [[0, 0, L, W, H * (0.42 + r() * 0.4)], [e, 0, L * c, W - 0.8, H]] }; // prettier-ignore
  }
  if (k === 6) return { parts: one, wedge: 1 };
  if (k === 7) return { parts: [[0, 0, L - 1.6, W - 1.4, H - 2], [L / 2 - 0.6, 0, 1.2, W, H], [0.6 - L / 2, 0, 1.2, W, H]] }; // prettier-ignore
  return { parts: one };
}

// Rewrites D.a and D.b (see boxes() in props.js for the layout) and returns the list of towers with their roofs.
// x0, z0: corner of the square the coordinates run in, size: its side in metres.
export function shape(D, x0, z0, size) {
  if (!D.a) return [];
  const { a, b } = D,
    N = a.length / 4,
    n0 = D.n ? D.n[0] : N,
    A = [],
    B = [],
    out = [],
    unit = 65535 / size;
  let e = 0; // the worker puts its rooftop plant boxes (kind 10) first, in the order of the buildings they stand on
  while (e < n0 && b[e * 4 + 3] % 256 === 10) e++;
  let p = 0;
  const copy = (i) => {
    A.push(a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]);
    B.push(b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]);
  };
  for (let i = e; i < n0; i++) {
    const o = i * 4,
      kind = b[o + 3] % 256,
      base = b[o + 3] >> 8,
      H = b[o + 1] / 20,
      L = a[o + 2] / 50,
      W = a[o + 3] / 50,
      own = p;
    while (
      p < e &&
      b[p * 4] === b[o] &&
      b[p * 4 + 1] > b[o + 1] &&
      Math.hypot(a[p * 4] - a[o], a[p * 4 + 1] - a[o + 1]) < (L + W) * 0.5 * unit
    )
      p++;
    const tower = kind === 3 || kind === 4;
    if (!tower) {
      for (let q = own; q < p; q++) copy(q);
      copy(i);
      continue;
    }
    const r = dice(a[o + 2] * 7919 + a[o + 3] * 104729 + b[o] * 31 + b[o + 1] * 131),
      mix = Math.min(1, Math.max(0, (H - 45) / 60)),
      style = pick(r(), ODDS[kind][0].map((q, j) => q + (ODDS[kind][1][j] - q) * mix)), // prettier-ignore
      P = PAL[kind][style],
      col = pack(P[Math.floor(r() * P.length)], r),
      ang = b[o],
      th = (ang / 65535) * 3.14159265,
      cs = Math.cos(th),
      sn = Math.sin(th);
    if (H < TOWER) {
      for (let q = own; q < p; q++) {
        b[q * 4 + 2] = col;
        copy(q);
      }
      b[o + 2] = col;
      b[o + 3] = base * 256 + style * 16 + kind;
      copy(i);
      continue;
    }
    const { parts, wedge } = plan(r, L, W, H, kind, style),
      put = (u, w, l, d, h, kb) => {
        const x = a[o] + (u * cs + w * sn) * unit,
          y = a[o + 1] + (u * sn - w * cs) * unit;
        if (x < 0 || y < 0 || x > 65535 || y > 65535) return false;
        A.push(Math.round(x), Math.round(y), Math.round(l * 50), Math.round(d * 50));
        B.push(ang, Math.round(h * 20), col, kb);
        return true;
      };
    const t = {
      x: x0 + a[o] / unit,
      z: z0 - a[o + 1] / unit,
      ang: th,
      cs,
      sn,
      L,
      W,
      H,
      base: base * 0.25,
      kind,
      style,
      col,
      seed: towerSeed(col, ang),
      wedge: wedge ? Math.min(L * 0.3, 13) : 0,
      mast: H > 70 && r() < 0.24 ? 7 + r() * 17 : 0, // metres above the machine room
      parts: [],
      plant: [],
    };
    for (const q of parts) if (put(...q, base * 256 + (wedge ? 128 : 0) + style * 16 + kind)) t.parts.push(q);
    if (!t.parts.length) t.parts.push(parts[0]);
    // the machine room on the highest roof, sometimes in two steps
    const [u, w, l, d, h] = t.parts.reduce((m, q) => (q[4] > m[4] || (q[4] === m[4] && q[2] * q[3] > m[2] * m[3]) ? q : m));
    t.top = [u, w, l, d, h];
    if (!wedge && l > 6 && d > 6) {
      const add = (uu, ww, ll, dd, hh, up) => {
        if (put(uu, ww, ll, dd, h + hh, Math.min(255, Math.round((hh - up) * 4)) * 256 + 10))
          t.plant.push([uu, ww, ll, dd, h + hh]);
      };
      const big = H > 75 && r() < 0.6,
        hh = big ? 4 + r() * 5 : 2.8 + r() * 2.4,
        ll = big ? l * (0.5 + 0.24 * r()) : Math.min(l * 0.42, 5 + r() * 7),
        dd = big ? d * (0.5 + 0.24 * r()) : Math.min(d * 0.5, 4 + r() * 5),
        uu = u + (r() - 0.5) * (l - ll) * 0.5,
        ww = w + (r() - 0.5) * (d - dd) * 0.5;
      add(uu, ww, ll, dd, hh, 0);
      if (big && r() < 0.6) add(uu + (r() - 0.5) * ll * 0.4, ww, ll * 0.36, dd * 0.5, hh + 2.5 + r() * 3, hh);
      else if (l > 20 && r() < 0.6)
        add(u + (uu > u ? -1 : 1) * l * 0.32, w + (r() - 0.5) * d * 0.4, 3 + r() * 3, 2.6 + r() * 2, 1.8 + r() * 1.4, 0);
    }
    out.push(t);
  }
  const grown = A.length / 4 - n0;
  const na = new Uint16Array((N + grown) * 4),
    nb = new Uint16Array((N + grown) * 4);
  na.set(A);
  nb.set(B);
  na.set(a.subarray(n0 * 4), A.length);
  nb.set(b.subarray(n0 * 4), A.length);
  for (let i = A.length; i < nb.length; i += 4) {
    const kind = nb[i + 3] % 256;
    if (kind !== 3 && kind !== 4) continue;
    const r = dice(na[i + 2] * 7919 + na[i + 3] * 104729 + nb[i] * 31 + nb[i + 1] * 131),
      style = pick(r(), ODDS[kind][0]);
    nb[i + 2] = pack(PAL[kind][style][Math.floor(r() * PAL[kind][style].length)], r);
    nb[i + 3] += style * 16;
  }
  D.a = na;
  D.b = nb;
  if (D.n) D.n = [n0 + grown, D.n[1] + grown, D.n[2] + grown];
  return out;
}
hooks.data.push((D, x0, z0, size) => {
  D.towers = shape(D, x0, z0, size);
});
