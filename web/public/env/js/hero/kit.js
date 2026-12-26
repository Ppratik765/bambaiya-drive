// The building kit of the hero district. One Kit per block; all coordinates are plan metres (east, north) and heights in metres.
// See README.md for the whole API with examples.
import * as THREE from 'three';
import earcut from '../../lib/earcut.js';
import { Build } from '../build.js';
import { add, mat, G, frugal, thin } from '../engine.js';
import { COMMON } from '../glsl.js';
import { model } from '../props.js';
import { WALL_VS, WALL_FS } from './facade.js';
import { SOLID_VS, SOLID_FS, H } from './solid.js';
import { hooks } from '../hooks.js';
import { gridOf, lin } from './style.js';
import { along, h21, reliefOf } from './relief.js';
import { lights } from './pool.js';
import * as U from './util.js';
import { washMesh } from './wash.js';
import { roof, plant } from './roof.js';
import { auto } from './auto.js';
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
export { H, U };
// growing vertex buffer of the wall shader
class Walls {
  constructor() {
    this.n = 0;
    this.i = 0;
    this.grow(4096);
  }
  grow(cap) {
    const g = (T, k, old) => {
      const a = new T(cap * k);
      if (old) a.set(old);
      return a;
    };
    this.cap = cap;
    this.p = g(Float32Array, 3, this.p);
    this.nr = g(Int8Array, 4, this.nr);
    this.u = g(Float32Array, 3, this.u);
    this.g = g(Float32Array, 4, this.g);
    this.s = g(Float32Array, 4, this.s);
    this.t = g(Uint8Array, 4, this.t);
    this.ix = g(Uint32Array, 3, this.ix);
  }
  // m: { g: [corner, bay, street, floor], crown, s: [style, seed, L, H], t: [tint rgb, dirt] }
  v(x, h, y, nx, nh, ny, u, w, m) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const n = this.n,
      a = n * 3,
      b = n * 4;
    this.p[a] = x;
    this.p[a + 1] = h;
    this.p[a + 2] = -y;
    this.nr[b] = Math.round(nx * 127);
    this.nr[b + 1] = Math.round(nh * 127);
    this.nr[b + 2] = Math.round(-ny * 127);
    this.u[a] = u;
    this.u[a + 1] = w;
    this.u[a + 2] = m.crown;
    this.g.set(m.g, b);
    this.s.set(m.s, b);
    this.t.set(m.t, b);
    return this.n++;
  }
  tri(a, b, c) {
    if (this.i + 3 > this.ix.length) {
      const o = this.ix;
      this.ix = new Uint32Array(o.length * 2);
      this.ix.set(o);
    }
    this.ix[this.i++] = a;
    this.ix[this.i++] = b;
    this.ix[this.i++] = c;
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      n = this.n,
      f = (a, k, norm = false) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.nr, 4, true));
    g.setAttribute('aU', f(this.u, 3));
    g.setAttribute('aG', f(this.g, 4));
    g.setAttribute('aS', f(this.s, 4));
    g.setAttribute('aT', f(this.t, 4, true));
    g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
// distances along plan points
const measure = (P) => {
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return { cum, L: cum[P.length - 1] };
};
let wallM, wallD, solidM, solidD;
export class Kit {
  // sys: what all blocks share: { styles, field, signs, later, small }
  constructor(name, list, sys) {
    // signs, lamps and the light they cast wait for the walls: all of a block appears at once
    this.lit = sys.signs;
    this.held = Object.assign(Object.create(sys.signs), { rows: [], points: [], pools: [], screens: [] });
    Object.assign(this, { name, sys: Object.assign(Object.create(sys), { signs: this.held }), list, H, U });
    this.byId = new Map(list.map((b) => [b.id, b]));
    this.done = new Set();
    this.walls = new Walls();
    this.solids = [];
    this.clusters = new Map();
    // and so do sills and fins
    this.sites = [];
    this.ledges = { pools: sys.field.pools, site: (o) => this.sites.push(o) };
    this.pending = 0;
    this.made = 0;
    this.rnd = U.rnd(name.length * 7.1 + name.charCodeAt(0));
  }
  // ---- records ----
  // the record of a building: { id, name, kind, h, floors, foot, holes, edges, listed, towers, c, area }
  b(id) {
    const b = this.byId.get(id);
    if (!b) throw new Error(`${this.name} has no building ${id}`);
    return b;
  }
  // "I have modelled this one": autoRest skips it. Returns its record.
  take(id) {
    this.done.add(id);
    return this.byId.get(id); // stations are gone from the list once the railway is loaded
  }
  // automatic models for everything not taken
  autoRest(o = {}) {
    for (const b of this.list) if (!this.done.has(b.id) && !this.sys.claimed?.has(b.id)) this.auto(b, o[b.id] || {});
  }
  auto(b, o = {}) {
    if (typeof b === 'number') b = this.b(b);
    this.done.add(b.id);
    this.step(() => auto(this, b, o));
  }
  // run later, in small bites, so that the page never stalls; everything heavy should go through here
  step(f) {
    this.pending++;
    this.sys.later(() => {
      const t = performance.now();
      try {
        f();
      } catch (e) {
        console.error('hero', this.name, e.stack || e);
      }
      this.ms = (this.ms || 0) + performance.now() - t;
      this.longest = Math.max(this.longest || 0, performance.now() - t);
      this.pending--;
    });
  }
  style(o) {
    return typeof o === 'string' ? this.sys.styles.get(o) : this.sys.styles.add(o);
  }
  // ---- walls ----
  // P: plan points; the outside is on the right as you walk along them (a counter-clockwise outline faces outwards)
  // o: { seed, tint (colour multiplier, 1 = neutral), dirt, blank, up (stands on something: no street storey), relief: false, closed, back }
  wall(P, y0, y1, style, o = {}) {
    const s = this.style(style);
    if (o.closed) P = [...P, P[0]];
    const n = P.length,
      cum = [0];
    for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = cum[n - 1],
      H_ = y1 - y0;
    if (L < 0.05 || H_ < 0.05) return null;
    const seed = o.seed ?? (this.made++ * 0.6180339 + 0.137) % 1,
      g = gridOf(s, L, H_, o.up ?? y0 > 2.5),
      tint = (o.tint || [1, 1, 1]).map((c) => c * 0.5),
      // street: true keeps the shop windows of a wall that is a street storey and nothing else
      blank = o.blank || g.blank || (g.ny === 0 && !(o.street && g.gnd > 0)),
      m = this.meta(s, g, L, H_, seed, tint, o.dirt || 0, blank),
      W = this.walls,
      nrm = [];
    for (let i = 0; i < n - 1; i++)
      nrm.push([(P[i + 1][1] - P[i][1]) / (cum[i + 1] - cum[i] || 1), -(P[i + 1][0] - P[i][0]) / (cum[i + 1] - cum[i] || 1)]);
    let prev = null;
    for (let i = 0; i < n; i++) {
      // smooth normals along a curve
      let a = nrm[Math.max(0, i - 1)],
        b = nrm[Math.min(n - 2, i)];
      if (o.closed && (i === 0 || i === n - 1)) {
        a = nrm[n - 2];
        b = nrm[0];
      }
      let x = a[0] + b[0],
        y = a[1] + b[1];
      const l = Math.hypot(x, y) || 1;
      x /= l;
      y /= l;
      const lo = W.v(P[i][0], y0, P[i][1], x, 0, y, cum[i], 0, m),
        hi = W.v(P[i][0], y1, P[i][1], x, 0, y, cum[i], H_, m);
      if (prev) {
        W.tri(prev[0], lo, hi);
        W.tri(prev[0], hi, prev[1]);
      }
      prev = [lo, hi];
    }
    g.blank = blank;
    const strip = { P, cum, L, y0, H: H_, s, g, seed, tint };
    if (o.relief !== false && L > 0.8) reliefOf(this.ledges, strip);
    if (g.gnd > 2 && !blank) this.shopLight(strip);
    return { grid: g, L, H: H_ };
  }
  // light that falls out of shop windows and lobbies onto the pavement
  shopLight(st) {
    const { s, g, L, seed, y0 } = st,
      kind = s.street;
    if (!['shop', 'mixed', 'arcade', 'lobby'].includes(kind)) return;
    const n = Math.max(1, Math.floor((L - 2 * g.cor) / s.streetBay + 0.5)),
      b = (L - 2 * g.cor) / n,
      every = Math.max(1, Math.round(5 / b));
    for (let i = 0; i < n; i += every) {
      const r = h21(i, seed * 211), // as in the shader: which bays are open and how warm their lamps are
        m = Math.min(every, n - i);
      if (kind === 'mixed' && r > 0.58) continue;
      const p = along(st, g.cor + (i + m / 2) * b),
        w = kind === 'lobby' ? 0.75 : 0.3 + 0.6 * r,
        c = [1, 0.92 - 0.3 * Math.max(0, w - 0.45), 0.95 - 0.95 * Math.max(0, w - 0.3)].map((q) => Math.round(q * 255)),
        out = kind === 'arcade' ? 2.6 : 1.4;
      this.sys.signs.spot(
        p.x + Math.sin(p.yaw) * out,
        p.y - Math.cos(p.yaw) * out,
        2.6 + b * m * 0.62,
        (c[0] << 16) | (c[1] << 8) | c[2],
        kind === 'lobby' ? 1.5 : 1.9 + r,
        -1,
        y0 + 0.2,
      );
    }
  }
  meta(s, g, L, H_, seed, tint, dirt, blank) {
    return {
      g: [g.cor, blank ? -g.bw : g.bw, g.gnd, g.fh],
      crown: g.crown,
      s: [s.id, seed, L, H_],
      t: [...tint.map((c) => U.clamp(Math.round(c * 255), 0, 255)), U.clamp(Math.round(dirt * 255), 0, 255)],
    };
  }
  // walls round an outline. Edges that turn gently are joined into one curved wall so that bays run across them.
  // o: wall options plus { smooth: degrees, skip: [edge numbers], blind: [edge numbers without windows], styles: { edge: style }, roof: options or false }
  tower(foot, y0, y1, style, o = {}) {
    const P = U.ccw(foot),
      n = P.length,
      seed = o.seed ?? (this.made++ * 0.6180339 + 0.311) % 1,
      dir = P.map((p, i) => Math.atan2(P[(i + 1) % n][1] - p[1], P[(i + 1) % n][0] - p[0])),
      turn = (i) => Math.abs(((dir[i] - dir[(i + n - 1) % n] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI),
      max = ((o.smooth ?? 26) * Math.PI) / 180,
      flagged = (i) => (o.skip?.includes(i) ? 's' : o.blind?.includes(i) ? 'b' : (o.styles?.[i]?.name ?? o.styles?.[i] ?? '')),
      brk = P.map((_, i) => turn(i) > max || flagged(i) !== flagged((i + n - 1) % n));
    let start = brk.findIndex(Boolean),
      parts = [];
    if (start < 0) parts.push({ e: 0, pts: [...P, P[0]], closed: true });
    else
      for (let k = 0; k < n;) {
        const e = (start + k) % n,
          pts = [P[e]];
        do {
          k++;
          pts.push(P[(start + k) % n]);
        } while (k < n && !brk[(start + k) % n]);
        parts.push({ e, pts });
      }
    parts.forEach(({ e, pts, closed }, j) => {
      if (o.skip?.includes(e)) return;
      const w = { ...o, seed: (seed + j * 0.0713) % 1, blank: o.blank || o.blind?.includes(e) };
      if (closed) this.wall(pts.slice(0, -1), y0, y1, o.styles?.[e] || style, { ...w, closed: true });
      else this.wall(pts, y0, y1, o.styles?.[e] || style, w);
    });
    if (o.roof !== false) this.roof(P, y1, { seed, ...(o.roof || {}) });
    return this;
  }
  // any curved surface: f(t, r) -> [east, north, height] for t along the wall and r up it, both 0..1.
  // L: metres that t = 1 stands for (sets the bays), y0, H: foot and height that the floors are divided over; both read from f when left out
  surface(f, nu, nv, style, o = {}) {
    const s = this.style(style),
      A = f(0, 0),
      y0 = o.y0 ?? A[2],
      H_ = o.H ?? f(0.5, 1)[2] - y0;
    let L = o.L;
    if (!L) {
      L = 0;
      let p = f(0, o.at ?? 0.3);
      for (let i = 1; i <= 24; i++) {
        const q = f(i / 24, o.at ?? 0.3);
        L += Math.hypot(q[0] - p[0], q[1] - p[1]);
        p = q;
      }
    }
    const seed = o.seed ?? (this.made++ * 0.6180339 + 0.137) % 1,
      g = gridOf(s, L, H_, o.up ?? y0 > 2.5),
      m = this.meta(
        s,
        g,
        L,
        H_,
        seed,
        (o.tint || [1, 1, 1]).map((c) => c * 0.5),
        o.dirt || 0,
        o.blank || g.blank,
      ),
      W = this.walls,
      base = W.n,
      e = 1e-3,
      flip = o.back ? -1 : 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const t = i / nu,
          r = j / nv,
          p = f(t, r),
          a = f(Math.max(0, t - e), r),
          b = f(Math.min(1, t + e), r),
          c = f(t, Math.max(0, r - e)),
          d = f(t, Math.min(1, r + e)),
          ux = b[0] - a[0],
          uy = b[1] - a[1],
          uh = b[2] - a[2],
          vx = d[0] - c[0],
          vy = d[1] - c[1],
          vh = d[2] - c[2];
        // along x up, in a right-handed (east, north, up) frame, points out of the wall
        let nx = uy * vh - uh * vy,
          ny = uh * vx - ux * vh,
          nh = ux * vy - uy * vx;
        const l = (Math.hypot(nx, ny, nh) || 1) * flip;
        W.v(p[0], p[2], p[1], nx / l, nh / l, ny / l, t * L, p[2] - y0, m);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i,
          b = a + 1,
          c = b + nu + 1,
          d = a + nu + 1;
        if (o.back) (W.tri(a, c, b), W.tri(a, d, c));
        else (W.tri(a, b, c), W.tri(a, c, d));
      }
    return { grid: g, L, H: H_ };
  }
  // like surface(), for cladding that runs over edges and flat tops: v(t, r) gives the metres across the sheet instead of the height
  skin(f, nu, nv, style, v, o = {}) {
    const b = this.walls.n;
    this.surface(f, nu, nv, style, { y0: 0, H: 1, ...o });
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.walls.u[(b + j * (nu + 1) + i) * 3 + 1] = v(i / nu, j / nv);
    return this;
  }
  // a wall whose upper edge runs from height to height: tops[i] stands over P[i]. o.over: plan points of the upper edge, for walls that lean;
  // o.feet: heights of the lower edge. Floors stay level. o.plumb: bays stay upright where the upper edge is drawn in.
  // No relief parts; the shader draws slabs and fins as always.
  wallTo(P, y0, tops, style, o = {}) {
    const W = this.walls,
      b = W.n,
      m = Math.max(...tops);
    if (o.closed) {
      P = [...P, P[0]];
      tops = [...tops, tops[0]];
    }
    if (!this.wall(P, y0, o.H ? y0 + o.H : m, style, { ...o, closed: false, relief: false })) return this;
    P.forEach((p, i) => {
      const q = (o.over && o.over[i % o.over.length]) || p,
        z = o.feet ? o.feet[i % o.feet.length] : y0,
        lo = (b + i * 2) * 3,
        hi = lo + 3;
      W.p[lo + 1] = z;
      W.u[lo + 1] = z - y0;
      W.p[hi] = q[0];
      W.p[hi + 1] = tops[i];
      W.p[hi + 2] = -q[1];
      W.u[hi + 1] = tops[i] - y0;
      if (o.over && o.plumb) {
        const [e, f] = [P[0], P[P.length - 1]],
          c = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1;
        W.u[hi] += ((q[0] - p[0]) * (f[0] - e[0]) + (q[1] - p[1]) * (f[1] - e[1])) / c;
      }
      if (o.over) {
        // lean the normals with the wall
        const r = P[Math.min(i + 1, P.length - 1)],
          l = P[Math.max(i - 1, 0)],
          t = [r[0] - l[0], r[1] - l[1]],
          u = [q[0] - p[0], q[1] - p[1], tops[i] - z],
          n = [t[1] * u[2], -t[0] * u[2], t[0] * u[1] - t[1] * u[0]],
          d = Math.hypot(...n) || 1;
        for (const v of [b + i * 2, b + i * 2 + 1]) {
          W.nr[v * 4] = Math.round((n[0] / d) * 127);
          W.nr[v * 4 + 1] = Math.round((n[2] / d) * 127);
          W.nr[v * 4 + 2] = Math.round((-n[1] / d) * 127);
        }
      }
    });
    return this;
  }
  // a tapering or twisting tower from outlines at rising heights, all with the same number of points: [{ y, pts }, ...]
  shell(sections, style, o = {}) {
    const n = sections[0].pts.length,
      closed = o.closed !== false,
      m = closed ? n : n - 1,
      Y = sections.map((q) => q.y),
      y0 = Y[0],
      H_ = Y[Y.length - 1] - y0,
      f = (t, r) => {
        const h = y0 + r * H_;
        let k = 1;
        while (k < Y.length - 1 && Y[k] < h) k++;
        const w = (h - Y[k - 1]) / (Y[k] - Y[k - 1] || 1),
          i = Math.min(m - 1, Math.floor(t * m)),
          z = t * m - i,
          P = (q) => {
            const a = q.pts[i],
              b = q.pts[(i + 1) % n];
            return [a[0] + (b[0] - a[0]) * z, a[1] + (b[1] - a[1]) * z];
          },
          a = P(sections[k - 1]),
          b = P(sections[k]);
        return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, h];
      };
    this.surface(f, o.nu || m, o.nv || Math.max(sections.length - 1, Math.round(H_ / 12)), style, { y0, H: H_, ...o });
    if (o.roof !== false && closed) this.roof(sections[sections.length - 1].pts, Y[Y.length - 1], o.roof || {});
    return this;
  }
  // a horizontal polygon: roof, terrace, lawn, pool. style: a style with a ground material (gravel, membrane, deck, grass, sheet, water, screed)
  flat(foot, y, style, { holes = [], tint = [1, 1, 1], a = U.box(foot).a, dirt = 0, seed } = {}) {
    if (y < 0.6) hooks.clearLot?.(foot); // ground of its own: the street's parked cars and walls make way
    const s = this.style(style),
      P = U.ccw(foot),
      F = P.flat(),
      hi = [];
    for (const h of holes) {
      hi.push(F.length / 2);
      F.push(...h.flat());
    }
    const I = earcut(F, hi),
      W = this.walls,
      c = Math.cos(a),
      q = Math.sin(a),
      m = {
        g: [0, 1, 0, 1],
        crown: 0,
        s: [s.id, seed ?? (this.made++ * 0.618) % 1, 1, 1],
        t: [...tint.map((k) => U.clamp(Math.round(k * 127.5), 0, 255)), Math.round(dirt * 255)],
      },
      b = W.n;
    for (let i = 0; i < F.length; i += 2) W.v(F[i], y, F[i + 1], 0, 1, 0, F[i] * c + F[i + 1] * q, -F[i] * q + F[i + 1] * c, m);
    for (let i = 0; i < I.length; i += 3) {
      const [x, y_, z] = [I[i], I[i + 1], I[i + 2]],
        A = (F[y_ * 2] - F[x * 2]) * (F[z * 2 + 1] - F[x * 2 + 1]) - (F[z * 2] - F[x * 2]) * (F[y_ * 2 + 1] - F[x * 2 + 1]);
      A > 0 ? W.tri(b + x, b + y_, b + z) : W.tri(b + x, b + z, b + y_);
    }
    return this;
  }
  // a tilted plane from points [east, north, height]: shed roofs, ramps, sloping skylights. Same ground styles as flat(); a: direction of its seams
  slope(P, style, { tint = [1, 1, 1], a, dirt = 0, seed } = {}) {
    const s = this.style(style),
      F = P.flatMap((p) => [p[0], p[1]]),
      I = earcut(F),
      W = this.walls;
    let nx = 0,
      ny = 0,
      nh = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length];
      nx += (p[1] - q[1]) * (p[2] + q[2]);
      ny += (p[2] - q[2]) * (p[0] + q[0]);
      nh += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = (Math.hypot(nx, ny, nh) || 1) * (nh < 0 ? -1 : 1),
      g = a ?? U.box(P).a,
      c = Math.cos(g),
      q = Math.sin(g),
      m = {
        g: [0, 1, 0, 1],
        crown: 0,
        s: [s.id, seed ?? (this.made++ * 0.618) % 1, 1, 1],
        t: [...tint.map((k) => U.clamp(Math.round(k * 127.5), 0, 255)), Math.round(dirt * 255)],
      },
      b = W.n;
    for (const p of P) W.v(p[0], p[2], p[1], nx / l, nh / l, ny / l, p[0] * c + p[1] * q, -p[0] * q + p[1] * c, m);
    for (let i = 0; i < I.length; i += 3) {
      const [x, y, z] = [I[i], I[i + 1], I[i + 2]],
        A = (F[y * 2] - F[x * 2]) * (F[z * 2 + 1] - F[x * 2 + 1]) - (F[z * 2] - F[x * 2]) * (F[y * 2 + 1] - F[x * 2 + 1]);
      A > 0 ? W.tri(b + x, b + y, b + z) : W.tri(b + x, b + z, b + y);
    }
    return this;
  }
  // flat band between two outlines with the same number of points
  ring(out, inn, y, style, o = {}) {
    const n = out.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.flat([out[i], out[j], inn[j], inn[i]], y, style, {
        a: Math.atan2(out[j][1] - out[i][1], out[j][0] - out[i][0]),
        ...o,
      });
    }
    return this;
  }
  roof(foot, y, o) {
    return roof(this, foot, y, o);
  }
  // ---- modelled solids ----
  // f(b) draws with the Build kit in plan metres: b.at(east, north, angle, height).ink(colour, H.steel).box(...). Runs later, merged per block.
  solid(m, f) {
    if (!f) [m, f] = [null, m];
    this.step(() => {
      const b = new Build();
      if (m !== null) b.ink(m[0], typeof m[1] === 'string' ? H[m[1]] : m[1]);
      f(b);
      const T = (a) => new Float32Array(a);
      this.solids.push([T(b.p), T(b.n), T(b.c), T(b.m), T(b.u)]);
    });
    return this;
  }
  // ---- parts ----
  // place a copy of a ready part or of your own prop. a: direction of its length, radians counter-clockwise from east (or face: compass degrees it looks to)
  part(name, x, y, h, { a = 0, face, s = 1, size, color = 0xd0d0cc, seed = (this.made++ * 0.618) % 1, kind = 0 } = {}) {
    if (!this.sys.field.pools.has(name)) throw new Error('no part called ' + name);
    const key = Math.floor(x / 48) + '_' + Math.floor(y / 48) + '_' + Math.floor(h / 60);
    let c = this.clusters.get(key);
    if (!c) this.clusters.set(key, (c = []));
    const [sx, sy, sz] = size || [s, s, s];
    c.push([name, x, y, h, face === undefined ? a : this.facing(face), sx, sy, sz, lin(color), seed, kind]);
    return this;
  }
  // your own instanced model: const lamp = k.prop('my lamp', (b) => ..., { range: 400 }); lamp(x, y, h, { a })
  prop(name, f, o = {}) {
    // parked cars are drawn by the streets, all from one set of models
    if (hooks.park && name.endsWith('-car'))
      return (x, y, h, { a = 0, color = 0xd0d0cc, size } = {}) => (hooks.park(x, y, h, a, lin(color), size), this);
    if (!this.sys.field.pools.has(name)) this.sys.field.add(name, model(f), { range: 500, max: 2000, shade: 'box', ...o });
    return (x, y, h, q) => this.part(name, x, y, h, q);
  }
  facing(deg) {
    const d = (deg * Math.PI) / 180;
    return Math.atan2(Math.sin(d), -Math.cos(d));
  }
  // ---- signs and light ----
  // where a sign hangs: { wall: [p, q], t: 0..1, h } on the wall from p to q, or { at: [x, y, h], face } ; out: gap to the wall; side: true to stand out at right angles
  spot(o) {
    let x, y, h, a;
    if (o.wall) {
      const [p, q] = o.wall,
        t = o.t ?? 0.5;
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      x = p[0] + (q[0] - p[0]) * t;
      y = p[1] + (q[1] - p[1]) * t;
      h = o.h;
    } else {
      [x, y, h] = o.at;
      a = o.face !== undefined ? this.facing(o.face) : (o.a ?? 0);
    }
    const out = o.out ?? 0.06;
    x += Math.sin(a) * out;
    y -= Math.cos(a) * out;
    return { x, y, h, a };
  }
  // text, th: English and Thai line; style: painted, lightbox, letters, neon, ticker; w, h2: size; color: lettering; bg: board; h: height of its lower edge
  sign(o) {
    const S = this.sys.signs,
      p = this.spot(o),
      w = o.w ?? 4,
      high = o.high ?? 1,
      style = o.style || 'lightbox',
      css = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c),
      uv = S.atlas.design({ ...o, w, h: high, style, color: css(o.color ?? '#ffffff'), bg: css(o.bg ?? '#1b1d20') }),
      base = {
        h: p.h,
        uv,
        w,
        high,
        style,
        color: lin(typeof o.color === 'number' ? o.color : parseInt(String(o.color || '#ffffff').slice(1), 16)),
        bright: o.bright ?? 1,
        flicker: o.flicker ?? 0,
        seed: this.rnd(),
        board: lin(typeof o.bg === 'number' ? o.bg : parseInt(String(o.bg || '#1b1d20').slice(1, 7), 16) || 0),
      };
    if (o.side) {
      // projecting sign: a thin box seen from both sides
      const c = Math.cos(p.a),
        s = Math.sin(p.a),
        d = o.depth ?? 0.16,
        cx = p.x + s * (w / 2 + 0.1),
        cy = p.y - c * (w / 2 + 0.1);
      S.put({ ...base, x: cx, y: cy, yaw: p.a + Math.PI / 2, depth: d / 2 });
      S.put({ ...base, x: cx, y: cy, yaw: p.a - Math.PI / 2, depth: d / 2 });
      this.sys.field.pools.has('lampArm') &&
        this.part('barM', p.x, p.y, p.h + high * 0.8, { a: p.a, size: [0.05, 0.05, 0.14], color: 0x33363a });
    } else S.put({ ...base, x: p.x, y: p.y, yaw: p.a, depth: o.depth ?? 0.16 });
    if (o.glow)
      this.glow(
        p.x + Math.sin(p.a) * 2,
        p.y - Math.cos(p.a) * 2,
        Math.max(4, w),
        typeof o.bg === 'number' && style === 'lightbox' ? o.bg : (o.color ?? 0xffffff),
        o.glow,
      );
    return this;
  }
  // big free-standing letters on a steel frame, for roof edges
  letters(o) {
    const w = o.w ?? 14,
      high = o.high ?? 2.4,
      p = this.spot(o);
    this.sign({
      style: 'letters',
      depth: 0.35,
      color: 0xffffff,
      ...o,
      w,
      high,
      h: o.wall ? o.h + 0.5 : undefined,
      at: o.at && [o.at[0], o.at[1], o.at[2] + 0.5],
    });
    const n = Math.max(1, Math.round(w / 3)),
      c = Math.cos(p.a),
      s = Math.sin(p.a);
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) / n - 0.5) * w;
      this.part('frame', p.x + c * d - s * 0.05, p.y + s * d + c * 0.05, p.h, {
        a: p.a,
        size: [w / n, high * 0.85 + 0.5, 1.6],
        color: o.frame ?? 0x5a5d60,
      });
    }
    return this;
  }
  // giant LED screen. path: plan points (curved screens too, outside on the right) with h, high; or wall/at + w
  screen(o) {
    let P = o.path;
    const high = o.high ?? 6;
    if (!P) {
      const p = this.spot({ out: 0.9, ...o }),
        c = Math.cos(p.a) * o.w * 0.5,
        s = Math.sin(p.a) * o.w * 0.5;
      P = [[p.x - c, p.y - s], [p.x + c, p.y + s]]; // prettier-ignore
    }
    const h = o.h ?? o.at[2],
      seed = o.seed ?? this.rnd(),
      power = o.power ?? 1,
      cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = cum[P.length - 1];
    (this.screens ??= []).push({ P, cum, L, h, high, seed, power });
    // casing behind it
    if (o.frame !== false) this.solid((b) => {
      for (let i = 1; i < P.length; i++) {
        const p = P[i - 1],
          q = P[i],
          a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, h - 0.25).ink(0x1a1c1f, H.steel);
        b.box(0, 0, -0.32, cum[i] - cum[i - 1] + 0.12, high + 0.5, 0.6);
      }
    }); // prettier-ignore
    const m = P[Math.floor((P.length - 1) / 2)],
      q = P[Math.floor((P.length - 1) / 2) + 1],
      a = Math.atan2(q[1] - m[1], q[0] - m[0]),
      mx = (m[0] + q[0]) / 2 + Math.sin(a) * 1.5,
      my = (m[1] + q[1]) / 2 - Math.cos(a) * 1.5,
      r = Math.sqrt((L * high) / Math.PI);
    this.sys.signs.light({ x: mx, y: my, h: h + high / 2, r: r * 1.4, power: power * 0.55, seed });
    if (h < 60)
      this.sys.signs.spot(
        mx + Math.sin(a) * r * 1.2,
        my - Math.cos(a) * r * 1.2,
        Math.max(8, r * 3 + h * 0.6),
        0xffffff,
        power * 2.2 * Math.min(1, 14 / (h + 6)),
        seed,
      );
    return this;
  }
  // printed board: the adverts of screen(), but still, lit by the sun and by floodlights on arms at night. Same options; bright: strength
  // of the lamps; frame: false for a sheet stuck to a wall. Costs nothing in the sign atlas.
  board(o) {
    const { P, h, high, seed } = this.lay(o);
    (this.screens ??= []).push({ P, ...measure(P), h, high, seed, power: -(o.bright ?? 0.8) });
    if (o.frame === false) return this;
    const p = P[0],
      q = P[P.length - 1],
      L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      n = Math.max(2, Math.round(L / 2.6));
    this.part('block', (p[0] + q[0]) / 2 - Math.sin(a) * 0.17, (p[1] + q[1]) / 2 + Math.cos(a) * 0.17, h - 0.12, {
      a,
      size: [L + 0.24, high + 0.24, 0.3],
      color: o.edge ?? 0x8d9194,
    });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      this.part('lampArm', p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, h - 0.35, { a });
    }
    return this;
  }
  // where a screen or a board hangs: its plan points, foot, height and seed
  lay(o) {
    const high = o.high ?? 6;
    let P = o.path;
    if (!P) {
      const p = this.spot({ out: 0.5, ...o }),
        c = Math.cos(p.a) * o.w * 0.5,
        s = Math.sin(p.a) * o.w * 0.5;
      P = [[p.x - c, p.y - s], [p.x + c, p.y + s]]; // prettier-ignore
    }
    return { P, high, h: o.h ?? o.at[2], seed: o.seed ?? this.rnd() };
  }
  // red aviation light; period in seconds, 0 for steady
  beacon(x, y, h, { size = 0.55, period = 1.6, phase = (x * 0.13 + y * 0.07) % 1, color = 0xff1e0c, power = 4 } = {}) {
    this.sys.signs.point(x, y, h + 0.35, { size, period, phase: Math.abs(phase), color, power, day: 0.35 });
    this.part('pole', x, y, h, { size: [0.05, 0.4, 0.05], color: 0x9a2a20 });
    return this;
  }
  // any other small lamp seen as a point: strings of bulbs, pool lights, lanterns
  lamp(x, y, h, { color = 0xffc070, size = 0.25, power = 1.6, period = 0 } = {}) {
    this.sys.signs.point(x, y, h, { color, size, power, period });
    return this;
  }
  // light on the ground (or on a deck at height h)
  glow(x, y, r, color = 0xffc890, power = 1, h = 0.2) {
    this.sys.signs.spot(x, y, r, color, power, -1, h);
    return this;
  }
  // floodlights on the wall p -> q: beams from h upwards (or downwards with down), one every step metres, fading over high metres
  wash(p, q, h, high, o = {}) {
    (this.washes ??= []).push({ p, q, h, high, ...o });
    return this;
  }
  // ---- finishing: called by index.js when the block's work is through ----
  finish() {
    wallM ??= mat(WALL_VS, COMMON + WALL_FS, {
      tStyle: this.sys.styles.u,
      tSign: this.sys.signs.atlas.uT,
      uFascia: this.sys.signs.atlas.uF,
      ...lights,
    });
    wallD ??= mat(WALL_VS, DEPTH, {}, { side: 2 });
    solidM ??= mat(SOLID_VS, COMMON + SOLID_FS, { ...lights }, { side: 2 });
    solidD ??= mat(SOLID_VS, DEPTH, {}, { side: 2 });
    if (this.walls.n) this.wallMesh = add(frugal(this.walls.geo(), true), wallM, wallD, 0, 'hero walls');
    if (this.solids.length) {
      const g = new THREE.BufferGeometry(),
        keys = [['position', 3], ['normal', 3], ['aC', 3], ['aM', 1], ['aW', 2]]; // prettier-ignore
      keys.forEach(([k, w], i) => {
        const n = this.solids.reduce((a, q) => a + q[i].length, 0),
          o = new Float32Array(n);
        let at = 0;
        for (const q of this.solids) (o.set(q[i], at), (at += q[i].length));
        g.setAttribute(k, new THREE.BufferAttribute(o, w));
      });
      g.computeBoundingSphere();
      this.solidMesh = thin(add(frugal(g), solidM, solidD, 0, 'hero solids'));
    }
    if (this.screens) this.screenMesh = this.screenGeo();
    if (this.washes) this.washMesh = washMesh(this.washes);
    for (const o of this.sites) this.sys.field.site(o);
    this.sites = [];
    for (const rows of this.clusters.values()) {
      const n = rows.length,
        x = rows.reduce((a, r) => a + r[1], 0) / n,
        y = rows.reduce((a, r) => a + r[2], 0) / n,
        h = rows.reduce((a, r) => a + r[3], 0) / n,
        r = Math.max(...rows.map((q) => Math.hypot(q[1] - x, q[2] - y, q[3] - h))) + 2;
      this.sys.field.site({ x, y, h, r, make: (put) => rows.forEach((q) => put(...q)) });
    }
    for (const k of ['rows', 'points', 'pools', 'screens']) {
      for (const r of this.held[k]) this.lit[k].push(r);
      this.held[k] = [];
    }
    this.lit.stale = true;
    this.lit.upload();
    this.stat = {
      ms: Math.round(this.ms),
      longest: Math.round(this.longest),
      walls: this.walls.i / 3,
      solids: (this.solidMesh?.g.attributes.position.count || 0) / 3,
    };
    this.walls = new Walls();
    this.solids = [];
    this.clusters = new Map();
    this.screens = null;
    this.washes = null;
  }
  screenGeo() {
    const p = [], n = [], u = [], s = [], I = []; // prettier-ignore
    for (const { P, cum, L, h, high, seed, power } of this.screens)
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1],
          b = P[i],
          l = cum[i] - cum[i - 1] || 1,
          N = [(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l],
          k = p.length / 3;
        for (const [q, t] of [
          [a, cum[i - 1]],
          [b, cum[i]],
        ])
          // prettier-ignore
          for (const y of [0, high]) {
            p.push(q[0], h + y, -q[1]);
            n.push(...N);
            u.push(t, y, 0, 0);
            s.push(L, high, seed, power);
          }
        I.push(k, k + 2, k + 3, k, k + 3, k + 1);
      }
    const g = new THREE.BufferGeometry(),
      f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', f(p, 3));
    g.setAttribute('normal', f(n, 3));
    g.setAttribute('aU', f(u, 4));
    g.setAttribute('aS', f(s, 4));
    g.setIndex(I);
    g.computeBoundingSphere();
    return add(g, this.sys.signs.screenMat, null);
  }
}
// roof plant and furniture, one method each (see roof.js)
Object.assign(Kit.prototype, plant);
