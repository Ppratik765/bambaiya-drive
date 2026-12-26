// A lighter copy of a modelled shape for the distance: corners that share a cube of a given size become one, and the triangles that
// have shrunk to nothing go. What is left differs by less than that size, so the size is chosen to stay near a pixel. Runs in the tile worker.
// parts: [[array, numbers per corner], ...], the position first; index may be null -> the same with an index, or null if it is not worth it
// what: which part begins with the kind of material. Corners of different materials never become one, or a strip of light lying on a
// roof would grow into the roof; and materials that glow, listed in fine, are cut four times finer, because a thin bright line is seen
// from much farther away than its width suggests.
export function coarse(parts, index, size, what = -1, fine = []) {
  const pos = parts[0][0],
    count = index ? index.length : pos.length / 3,
    total = pos.length / 3;
  // cubes: an open hash table from three whole numbers to a number of our own
  let bits = 10;
  while (1 << bits < total * 1.5) bits++;
  const mask = (1 << bits) - 1,
    slot = new Int32Array(mask + 1).fill(-1),
    kx = [],
    ky = [],
    kz = [],
    km = [],
    sum = [],
    cube = new Int32Array(total);
  const [kind, step] = parts[what] || [];
  for (let i = 0; i < total; i++) {
    const m = kind ? kind[i * step] : 0,
      u = fine.includes(m) ? size / 4 : size,
      x = Math.floor(pos[i * 3] / u),
      y = Math.floor(pos[i * 3 + 1] / u + 0.31), // so that floors at whole metres do not lie on a seam
      z = Math.floor(pos[i * 3 + 2] / u);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(m, 2654435761 | 0)) & mask,
      c;
    while ((c = slot[h]) >= 0 && (kx[c] !== x || ky[c] !== y || kz[c] !== z || km[c] !== m)) h = (h + 1) & mask;
    if (c < 0) {
      c = slot[h] = kx.length;
      kx.push(x);
      ky.push(y);
      kz.push(z);
      km.push(m);
      sum.push(0, 0, 0, 0);
    }
    cube[i] = c;
    for (let q = 0; q < 3; q++) sum[c * 4 + q] += pos[i * 3 + q];
    sum[c * 4 + 3]++;
  }
  slot.fill(-1);
  // triangles, each trio of cubes once: of a thin slab only the upper side stays
  const N = parts[1][0],
    n3 = parts[1][1],
    keep = [],
    seen = new Map();
  for (let t = 0; t < count; t += 3) {
    const i = index ? index[t] : t,
      j = index ? index[t + 1] : t + 1,
      k = index ? index[t + 2] : t + 2;
    let a = cube[i],
      b = cube[j],
      c = cube[k];
    if (a === b || b === c || a === c) continue;
    if (a > b) [a, b] = [b, a];
    if (b > c) [b, c] = [c, b];
    if (a > b) [a, b] = [b, a];
    const key = (a * 2097152 + b) * 4096 + (c & 4095), // unlikely to be shared by two trios
      was = seen.get(key);
    if (was === undefined) {
      seen.set(key, keep.length);
      keep.push(i, j, k);
    } else if (N[i * n3 + 1] > N[keep[was] * n3 + 1]) keep.splice(was, 3, i, j, k);
  }
  if (keep.length > count * 0.75) return null;
  // corners alike in everything are stored once
  const at = [],
    ix = new Uint32Array(keep.length);
  let small = 10;
  while (1 << small < keep.length * 1.5) small++;
  const m2 = (1 << small) - 1,
    tab = new Int32Array(m2 + 1).fill(-1),
    rest = parts.slice(1);
  for (let t = 0; t < keep.length; t++) {
    const i = keep[t];
    let h = Math.imul(cube[i], 2654435761 | 0);
    for (const [a, k] of rest) for (let q = 0; q < k; q++) h = Math.imul(h ^ ((a[i * k + q] * 997) | 0), 16777619);
    h = (h ^ (h >>> 15)) & m2;
    let v;
    for (; (v = tab[h]) >= 0; h = (h + 1) & m2) {
      const o = at[v];
      if (cube[o] === cube[i] && rest.every(([a, k]) => same(a, k, o, i))) break;
    }
    if (v < 0) {
      v = tab[h] = at.length;
      at.push(i);
    }
    ix[t] = v;
  }
  const out = parts.map(([a, k], f) => {
    const o = new a.constructor(at.length * k);
    for (let v = 0; v < at.length; v++)
      if (f) for (let q = 0; q < k; q++) o[v * k + q] = a[at[v] * k + q];
      else {
        const c = cube[at[v]] * 4;
        for (let q = 0; q < 3; q++) o[v * 3 + q] = sum[c + q] / sum[c + 3];
      }
    return [o, k];
  });
  return { parts: out, index: at.length > 65535 ? ix : new Uint16Array(ix) };
}
// The shape itself, each corner stored once however many triangles share it: a third less to keep and to work out
export function tight(parts, index) {
  const total = parts[0][0].length / 3,
    count = index ? index.length : total,
    bits = parts.map(([a, k]) => [a.BYTES_PER_ELEMENT === 4 ? new Uint32Array(a.buffer, a.byteOffset, a.length) : a, k]),
    ix = new Uint32Array(count),
    at = [];
  let b = 10;
  while (1 << b < total * 1.5) b++;
  const mask = (1 << b) - 1,
    tab = new Int32Array(mask + 1).fill(-1);
  for (let t = 0; t < count; t++) {
    const i = index ? index[t] : t;
    let h = 0,
      v;
    for (const [a, k] of bits) for (let q = 0; q < k; q++) h = Math.imul(h ^ a[i * k + q], 16777619) ^ (h >>> 13);
    h = (h ^ (h >>> 15)) & mask;
    for (; (v = tab[h]) >= 0; h = (h + 1) & mask) if (bits.every(([a, k]) => same(a, k, at[v], i))) break;
    if (v < 0) {
      v = tab[h] = at.length;
      at.push(i);
    }
    ix[t] = v;
  }
  return {
    parts: parts.map(([a, k]) => {
      const o = new a.constructor(at.length * k);
      for (let v = 0; v < at.length; v++) for (let q = 0; q < k; q++) o[v * k + q] = a[at[v] * k + q];
      return [o, k];
    }),
    index: at.length > 65535 ? ix : new Uint16Array(ix),
  };
}
// Directions in bytes, colours in 16 bits: [array, numbers per corner, whether the card scales them to 0..1]
export function pack([a, k, scaled], name) {
  const n = a.length / k;
  if (!(a instanceof Float32Array) || k !== 3) return [a, k, scaled];
  if (name === 'normal') {
    const o = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.round(a[i * 3 + q] * 127);
    return [o, 4, true];
  }
  if (name === 'aC' && a.every((v) => v >= 0 && v <= 1)) {
    const o = new Uint16Array(n * 4);
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.round(a[i * 3 + q] * 65535);
    return [o, 4, true];
  }
  return [a, k, scaled];
}
function same(a, k, i, j) {
  for (let q = 0; q < k; q++) if (a[i * k + q] !== a[j * k + q]) return false;
  return true;
}
