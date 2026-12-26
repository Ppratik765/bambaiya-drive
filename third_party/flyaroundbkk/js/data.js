// Data tiles are 8-bit greyscale PNGs used as compressed byte containers (like terrain tiles): decode without a canvas so every byte is exact.
// from: an address, or the answer to a request already made
export async function bytes(from, how) {
  const r = typeof from === 'string' ? await fetch(from, how) : from;
  if (!r.ok) throw new Error(r.url + ' ' + r.status);
  const b = new Uint8Array(await r.arrayBuffer()),
    d = new DataView(b.buffer),
    parts = [];
  let p = 8,
    w = 0,
    h = 0;
  while (p < b.length) {
    const n = d.getUint32(p),
      t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (t === 'IHDR') {
      w = d.getUint32(p + 8);
      h = d.getUint32(p + 12);
    } else if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const raw = new Uint8Array(
      await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(),
    ),
    o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) o.set(raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1)), y * w);
  o.packed = b.length;
  return o;
}
// layout: u32 header length, JSON header, then the arrays; 16-bit arrays are stored low bytes first, then high bytes
export async function table(url, how) {
  const b = await bytes(url, how),
    n = new DataView(b.buffer).getUint32(0, true),
    H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))),
    o = { c: H.c, bytes: b.packed },
    s = 4 + n;
  for (const k in H.n) {
    const [t, off, len] = H.n[k],
      q = s + off;
    if (t === 'B') o[k] = b.slice(q, q + len);
    else if (t === 'f') {
      o[k] = new Float32Array(b.slice(q, q + len * 4).buffer);
    } else {
      const a = new Uint8Array(len * 2);
      for (let i = 0; i < len; i++) {
        a[i * 2] = b[q + i];
        a[i * 2 + 1] = b[q + len + i];
      }
      o[k] = t === 'H' ? new Uint16Array(a.buffer) : new Int16Array(a.buffer);
    }
  }
  return o;
}
