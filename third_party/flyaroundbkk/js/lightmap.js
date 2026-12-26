// The light of the town on everything in it, kept as maps seen from above: colour, and in the fourth channel how high it hangs.
// All maps share one sheet, so a surface needs a single texture for them and reads it once: a fine map where a quarter full of signs has
// one (Yaowarat, Siam to Ploenchit, Asok), else the coarse one of the avenues of the whole city. See localLight() in js/shade/common.js;
// the haze reads the same sheet (SHAFT_FS in js/shade/sky.js), so the wet air over a bright street glows in its colours.
import * as THREE from 'three';
import { G } from './engine.js';
import { later } from './hooks.js';
const SHEET = { w: 1024, h: 888 },
  data = new Uint16Array(SHEET.w * SHEET.h * 4),
  half = THREE.DataUtils.toHalfFloat,
  whole = THREE.DataUtils.fromHalfFloat;
let sheet = null;
function show() {
  if (!sheet) {
    sheet = new THREE.DataTexture(data, SHEET.w, SHEET.h, THREE.RGBAFormat, THREE.HalfFloatType);
    sheet.magFilter = sheet.minFilter = THREE.LinearFilter;
    G.tLoc.value = sheet;
  }
  sheet.needsUpdate = true;
}
// Runs a generator one step a job
export const steps = (it, done) => {
  const go = () => {
    const s = it.next();
    s.done ? done?.(s.value) : later(go);
  };
  later(go);
};
// Puts a finished map on the sheet. slot: which uniforms it takes, finest maps first; x, y: its north-west corner in plan metres;
// cell: metres to a dot; at: its corner on the sheet; map: r, g, b, height / 32 for every dot
function* lay({ slot, x, y, cell, w, h, at }, map) {
  for (let j = 0; j < h; j++) {
    const k = j * w * 4,
      o = ((at[1] + j) * SHEET.w + at[0]) * 4;
    for (let i = 0; i < w * 4; i++) data[o + i] = map[k + i] ? half(map[k + i]) : 0;
    if (j % 100 === 99) yield;
  }
  // from the middle of the first dot to the middle of the last, so that the next map on the sheet never shines in
  G.uLocA.value[slot].set(x + cell / 2, -y + cell / 2, 1 / ((w - 1) * cell), 1 / ((h - 1) * cell));
  G.uLocB.value[slot].set((at[0] + 0.5) / SHEET.w, (at[1] + 0.5) / SHEET.h, (w - 1) / SHEET.w, (h - 1) / SHEET.h);
  show();
}

const REACH = 13; // dots
const WIDE = 0.2;
export class LightMap {
  // place: as for lay(); gain: how strongly its lamps count; vivid: how far their colours are driven apart;
  // streets(x, y): how much of the light of the city's avenues belongs on top, 0..1
  constructor(place) {
    this.gain = 1;
    this.vivid = 1.35;
    Object.assign(this, place);
    this.sum = new Float32Array(this.w * this.h * 5);
    // the wet air scatters part of the light further: the same map blurred over some sixty metres, laid over the first
    this.wide = new Float32Array(this.w * this.h * 3);
  }
  // lights: [east, north, height, r, g, b, reach in metres if it is more than usual]; done(how bright its brightest spot was)
  build(lights, done) {
    steps(this.add(lights), () =>
      steps(this.spread(), () =>
        avenues((city) =>
          steps(this.finish(city), (top) => {
            this.sum = null;
            done?.(top);
          }),
        ),
      ),
    );
  }
  *add(lights) {
    const { sum, x: X, y: Y, cell: C, w: W, h: H } = this;
    let work = 0;
    for (const [x, y, h, r, g, b, far] of lights) {
      const u = (x - X) / C - 0.5,
        v = (Y - y) / C - 0.5,
        R = far ? far / C : REACH,
        i0 = Math.max(0, Math.ceil(u - R)),
        i1 = Math.min(W - 1, Math.floor(u + R)),
        lum = r + g + b;
      for (let j = Math.max(0, Math.ceil(v - R)), e = Math.min(H - 1, Math.floor(v + R)); j <= e; j++)
        for (let i = i0; i <= i1; i++) {
          const q = (i - u) ** 2 + (j - v) ** 2,
            c = 1 - q / (R * R);
          if (c <= 0) continue;
          const w = (c * c * 4.2) / (q * C * C + 11 + h * h * 0.16),
            k = (j * W + i) * 5;
          sum[k] += r * w;
          sum[k + 1] += g * w;
          sum[k + 2] += b * w;
          sum[k + 3] += lum * w * h;
          sum[k + 4] += lum * w;
        }
      if ((work += R * R) > 25000) {
        work = 0;
        yield;
      }
    }
  }
  *spread() {
    const { sum, wide, w: W, h: H } = this,
      R = Math.round(22 / this.cell),
      line = new Float32Array(Math.max(W, H) + 1);
    for (let c = 0; c < 3; c++) {
      for (let i = 0; i < W * H; i++) wide[i * 3 + c] = sum[i * 5 + c];
      for (const [n, m, along, step] of [
        [H, W, 1, W],
        [W, H, W, 1],
        [H, W, 1, W],
        [W, H, W, 1],
      ]) {
        for (let j = 0; j < n; j++) {
          for (let i = 0; i < m; i++) line[i + 1] = line[i] + wide[(j * step + i * along) * 3 + c];
          for (let i = 0; i < m; i++) {
            const a = Math.max(0, i - R),
              b = Math.min(m, i + R + 1);
            wide[(j * step + i * along) * 3 + c] = (line[b] - line[a]) / (2 * R + 1);
          }
        }
        yield;
      }
    }
  }
  *finish(city) {
    const { sum, wide, w: W, h: H, cell: C, x: X, y: Y, streets } = this,
      sat = (v, l) => Math.max(0, l + (v - l) * this.vivid),
      out = new Float32Array(W * H * 4);
    let top = 0;
    for (let j = 0, k = 0, i = 0, w = 0; j < H; j++) {
      for (let n = 0; n < W; n++, k += 5, i += 4, w += 3) {
        // many lamps together: hold the brightest places back, keep their colour
        const r = sum[k] + wide[w] * WIDE,
          g = sum[k + 1] + wide[w + 1] * WIDE,
          b = sum[k + 2] + wide[w + 2] * WIDE,
          l = (r + g + b) / 3;
        if (l > 1e-4) {
          const m = Math.max(r, g, b),
            f = (0.62 * this.gain) / (1 + m * 0.42),
            u = (wide[w] + wide[w + 1] + wide[w + 2]) * WIDE; // scattered light comes from above the roofs
          top = Math.max(top, m);
          out[i] = sat(r, l) * f * 0.93; // the eye gets used to lamp light
          out[i + 1] = sat(g, l) * f * 0.96;
          out[i + 2] = sat(b, l) * f * 1.35;
          out[i + 3] = (sum[k + 3] + u * 14) / (sum[k + 4] + u) / 32;
        }
        // the avenues run on where the lamps of this map end
        const s = streets?.(X + n * C, Y - j * C) || 0;
        if (s <= 0) continue;
        city(X + n * C, Y - j * C);
        const more = (at[0] + at[1] + at[2]) * s,
          here = out[i] + out[i + 1] + out[i + 2];
        if (more < 1e-3) continue;
        for (let c = 0; c < 3; c++) out[i + c] += at[c] * s;
        out[i + 3] = (out[i + 3] * here + at[3] * more) / (here + more);
      }
      if (j % 48 === 47) yield;
    }
    yield* lay(this, out);
    return top;
  }
}

// ---- the avenues of the whole city, summed up by the worker that reads them (js/static.js) ----
let city = null,
  asked = [];
const at = [0, 0, 0, 0]; // what city(x, y) has found
const avenues = (f) => (city ? f(city) : asked.push(f));
export function setAvenues({ x, y, cell, w, h, map }) {
  steps(lay({ slot: 3, x, y, cell, w, h, at: [0, 0] }, map));
  city = (px, py) => {
    const u = Math.max(0, Math.min(w - 1.001, (px - x) / cell - 0.5)),
      v = Math.max(0, Math.min(h - 1.001, (y - py) / cell - 0.5)),
      i = u | 0,
      j = v | 0,
      s = u - i,
      t = v - j,
      k = (j * w + i) * 4,
      n = k + w * 4;
    for (let c = 0; c < 4; c++)
      at[c] = (map[k + c] * (1 - s) + map[k + 4 + c] * s) * (1 - t) + (map[n + c] * (1 - s) + map[n + 4 + c] * s) * t;
  };
  for (const f of asked) f(city);
  asked = [];
}
// how bright a place is, for parts that glow with it: [r, g, b, height / 32]
export function lightAt(px, py) {
  for (const s of [0, 1, 2, 3]) {
    const A = G.uLocA.value[s],
      B = G.uLocB.value[s],
      u = (px - A.x) * A.z,
      v = (-py - A.y) * A.w;
    if (!(u > 0 && v > 0 && u < 1 && v < 1)) continue;
    const k = (Math.floor((B.y + v * B.w) * SHEET.h) * SHEET.w + Math.floor((B.x + u * B.z) * SHEET.w)) * 4;
    return [0, 1, 2, 3].map((c) => whole(data[k + c]));
  }
  return [0, 0, 0, 0];
}
// The one corner and scale that put the sheet's nearest map in its place, for shaders that read a mirrored front from it. The fine map
// is taken once the eye is well inside, so that what stands near never reads across its edge into another place; else the avenues.
const INSIDE = 120;
export function sheetFrom(eye) {
  const A = G.uLocA.value,
    B = G.uLocB.value,
    s = [0, 1, 2].find((i) => {
      const a = A[i],
        x = eye.x - a.x,
        z = eye.z - a.y;
      return Math.min(x, z, 1 / a.z - x, 1 / a.w - z) > INSIDE;
    }),
    a = A[s ?? 3],
    b = B[s ?? 3];
  if (!b.z) return; // nothing on the sheet yet
  const kx = a.z * b.z,
    ky = a.w * b.w;
  G.uLoc.value.set(a.x - b.x / kx, a.y - b.y / ky, kx, ky);
}
