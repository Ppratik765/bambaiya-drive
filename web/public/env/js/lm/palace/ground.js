// The courts: one level slab whose lawns, paving and lamplight come from a map painted here, and the clipped trees that line them.
import { P } from './make.js';
import { SLAB, LAWNS, CLOISTER, CLIPPED } from './plan.js';
import { clipped } from './outer.js';
import * as THREE from 'three';
const X0 = -4480,
  Y1 = 856,
  WIDE = 536,
  DEEP = 536;
export const uMap = [X0, -Y1, 1 / WIDE, 1 / DEEP];
// red: lawn, green: paving (dark: asphalt), blue: lamplight
export function paint(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: false }),
    k = size / WIDE,
    path = (Q, close = true) => {
      g.beginPath();
      Q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x - X0) * k, (Y1 - y) * k));
      if (close) g.closePath();
    },
    fill = (Q, col) => (path(Q), (g.fillStyle = col), g.fill()),
    line = (Q, w, col, close) => (path(Q, close), (g.lineWidth = w * k), (g.strokeStyle = col), g.stroke());
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = 'rgb(0,30,0)';
  g.fillRect(0, 0, size, size);
  // paved courts: temple, forecourts of the halls, terraces round the old audience halls; the rest is asphalt
  fill(CLOISTER, 'rgb(0,235,0)');
  line(CLOISTER, 13, 'rgb(0,200,0)', true);
  fill([[-4386, 652], [-4322, 646], [-4318, 565], [-4330, 540], [-4380, 545]], 'rgb(0,170,0)'); // prettier-ignore
  fill([[-4218, 655], [-4152, 655], [-4146, 512], [-4215, 512]], 'rgb(0,195,0)'); // prettier-ignore
  fill([[-4320, 598], [-4214, 604], [-4212, 455], [-4312, 455]], 'rgb(0,120,0)'); // prettier-ignore
  fill([[-4146, 500], [-4014, 500], [-4010, 460], [-4144, 455]], 'rgb(0,150,0)'); // prettier-ignore
  line([[-4128, 612], [-4060, 594], [-4030, 596]], 6, 'rgb(0,170,0)'); // prettier-ignore
  line([[-4070, 600], [-4070, 505], [-4050, 470]], 5, 'rgb(0,170,0)'); // prettier-ignore
  line([[-4090, 555], [-4060, 556]], 6, 'rgb(0,170,0)'); // prettier-ignore
  // inner court: brick lanes
  fill([[-4350, 452], [-4146, 455], [-4010, 465], [-4010, 372], [-4345, 345]], 'rgb(0,110,0)'); // prettier-ignore
  // roads across the outer court, paler footways beside them
  const road = (Q, w) => (line(Q, w + 6, 'rgb(0,200,0)'), line(Q, w, 'rgb(0,20,0)'));
  road([[-4281, 830], [-4273, 735], [-4266, 680], [-4263, 640]], 9); // prettier-ignore
  road([[-4390, 762], [-4275, 764]], 8); // prettier-ignore
  road([[-4430, 668], [-4350, 668], [-4268, 676]], 9); // prettier-ignore
  road([[-4371, 765], [-4364, 670]], 7); // prettier-ignore
  road([[-4436, 612], [-4396, 616]], 7); // prettier-ignore
  road([[-4180, 656], [-4040, 662], [-4030, 600], [-4016, 560], [-3994, 549]], 7); // prettier-ignore
  line([[-4298, 634], [-4246, 638]], 9, 'rgb(0,20,0)'); // prettier-ignore
  line([[-4298, 634], [-4299, 602], [-4246, 604], [-4246, 636]], 8, 'rgb(0,20,0)'); // prettier-ignore
  // lawns
  for (const Q of LAWNS) fill(Q, 'rgb(255,120,0)');
  // pavement along the streets outside
  line([[-4378, 836], [-4352, 838.6], [-4300, 844.6], [-4262, 846.6], [-4032, 852.6], [-4023.4, 842], [-4021.4, 800], [-4017.4, 772], [-4009.4, 727], [-4001.4, 690], [-3995.4, 650], [-3987.4, 600], [-3983.4, 575], [-3978.4, 549], [-3979.4, 540], [-3971.4, 480], [-3963.4, 430], [-3955.4, 384], [-3951.4, 320]], 8.4, 'rgb(0,200,0)', false); // prettier-ignore
  fill(oval(1), 'rgb(255,120,0)');
  for (const r of [15, 9]) {
    const Q = Array.from({ length: 32 }, (_, i) => [-4051 + r * Math.cos(i / 5.09), 514 + r * Math.sin(i / 5.09)]);
    fill(Q, r > 10 ? 'rgb(0,170,0)' : 'rgb(255,120,0)');
  }
  // paths across the gardens
  line([[-4141, 548], [-4118, 549]], 3, 'rgb(0,190,0)'); // prettier-ignore
  line([[-4064, 545], [-4062, 512], [-4092, 500]], 3, 'rgb(0,190,0)'); // prettier-ignore
  // lamplight, added on top
  g.globalCompositeOperation = 'lighter';
  const pool = (x, y, r, b) => {
    const cx = (x - X0) * k,
      cy = (Y1 - y) * k,
      q = g.createRadialGradient(cx, cy, 0, cx, cy, r * k);
    q.addColorStop(0, `rgb(0,0,${b})`);
    q.addColorStop(0.35, `rgb(0,0,${Math.round(b * 0.5)})`);
    q.addColorStop(1, 'rgb(0,0,0)');
    g.fillStyle = q;
    g.fillRect(cx - r * k, cy - r * k, 2 * r * k, 2 * r * k);
  };
  fill(CLOISTER, 'rgb(0,0,46)');
  for (const [x, y, r, b] of LIGHTS) pool(x, y, r, b);
  for (const [x, y] of LAMPS) pool(x, y, 9, 190);
  return texture(c);
}
// What stands above the ground, seen from the sky and blurred: red for the shade at the foot of walls and under eaves, green (wider)
// for the floodlight that spills round lit buildings. m: the light mesh of everything, starts: [first index, part], share: light by part
export function spread(m, starts, skip, share) {
  const size = 1024,
    k = size / WIDE,
    sheet = (n) => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      return c;
    },
    draw = (col) => {
      const c = sheet(size),
        g = c.getContext('2d');
      g.fillStyle = '#000';
      g.fillRect(0, 0, size, size);
      starts.forEach(([, i, i0], n) => {
        if (skip.includes(i)) return;
        const i1 = n + 1 < starts.length ? starts[n + 1][2] : m.ni;
        g.fillStyle = col(share[i]);
        g.beginPath();
        for (let t = i0; t < i1; t += 3) {
          const [a, b, d] = [m.ix[t], m.ix[t + 1], m.ix[t + 2]].map((v) => [
            (m.p[v * 3] - X0) * k,
            (m.p[v * 3 + 2] + Y1) * k,
            m.p[v * 3 + 1],
          ]);
          if (Math.max(a[2], b[2], d[2]) < 0.9) continue;
          const s = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
          if (Math.abs(s) < 0.3) continue;
          const [p, q] = s > 0 ? [b, d] : [d, b]; // all one way round, or overlaps would cancel
          g.moveTo(a[0], a[1]);
          g.lineTo(p[0], p[1]);
          g.lineTo(q[0], q[1]);
        }
        g.fill();
      });
      return c;
    },
    blur = (c, f, f2) => {
      let q = c;
      for (const n of [size / 2, size / 4, f, f2]) {
        const o = sheet(n | 0),
          g = o.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(q, 0, 0, n | 0, n | 0);
        q = o;
      }
      return q;
    };
  const out = sheet(size / 2),
    g = out.getContext('2d');
  g.globalCompositeOperation = 'lighter';
  g.imageSmoothingQuality = 'high';
  g.drawImage(blur(draw(() => 'rgb(255,0,0)'), 200, 256), 0, 0, size / 2, size / 2); // prettier-ignore
  g.drawImage(blur(draw((v) => `rgb(0,${Math.round(255 * Math.min(1, v * v))},0)`), 72, 96), 0, 0, size / 2, size / 2); // prettier-ignore
  return texture(out);
}
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  return t;
}
// lawn before the European palace, a stadium shape; k: scale
const oval = (k) =>
  Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * 2 * Math.PI,
      c = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.55) * k,
      s = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.8) * k;
    return [-4272 + 20 * c - 0.6 * s, 617 + 9 * s + 1.4 * c];
  });
// broad light that spills from the floodlit buildings: east, north, reach, strength
const LIGHTS = [
  [-4124, 708, 48, 150], [-4159, 756, 24, 170], [-4137, 757, 20, 150], [-4113, 760, 30, 150], [-4106, 801, 26, 110], [-4152, 797, 34, 100],
  [-4064, 745, 26, 90], [-4068, 700, 26, 90], [-4266, 600, 46, 130], [-4300, 598, 30, 100], [-4232, 598, 30, 100], [-4350, 594, 36, 140], [-4187, 610, 38, 90], [-4090, 628, 40, 70],
  [-4100, 555, 20, 80], [-4281, 832, 18, 130], [-4132, 835, 16, 110], [-4026, 772, 16, 110], [-3988, 549, 16, 110],
]; // prettier-ignore
// lamp posts along the roads and lawns
const run = (a, b, n) =>
  Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)]);
export const LAMPS = [
  ...run([-4285, 806], [-4279, 690], 6), ...run([-4268.6, 802], [-4264.6, 742], 4), ...run([-4380, 758], [-4298, 757], 5), ...run([-4420, 674], [-4290, 674], 6),
  ...run([-4310, 595.5], [-4224, 601], 5), ...run([-4298, 640], [-4246, 643], 3), ...run([-4146, 662], [-4048, 668], 5), ...run([-4024, 650], [-4014, 566], 5),
  ...run([-4130, 594], [-4040, 598], 5), ...run([-4066.5, 580], [-4066.5, 500], 4), ...run([-4180, 716], [-4176, 690], 2), ...run([-4090, 712], [-4096, 736], 2), ...run([-4150, 733], [-4110, 735], 3), ...run([-4150, 681], [-4104, 684.5], 3),
]; // prettier-ignore
export function slab(m) {
  m.at(0, 0, 0, 0);
  const sh = SLAB.map(([x, y]) => new THREE.Vector2(x, y)),
    tri = THREE.ShapeUtils.triangulateShape(sh, []);
  m.ink(0xffffff, P.ground);
  const at = SLAB.map(([x, y]) => m.v(x, 0.3, -y, 0, 1, 0, x, y));
  for (const [a, b, c] of tri) {
    const q = (sh[b].x - sh[a].x) * (sh[c].y - sh[a].y) - (sh[c].x - sh[a].x) * (sh[b].y - sh[a].y);
    q > 0 ? m.tri(at[a], at[b], at[c]) : m.tri(at[a], at[c], at[b]);
  }
  m.ink(0xb9b2a6, P.stone);
  SLAB.forEach((p, i) => {
    const q = SLAB[(i + 1) % SLAB.length];
    m.quad([q[0], -0.4, -q[1]], [p[0], -0.4, -p[1]], [p[0], 0.3, -p[1]], [q[0], 0.3, -q[1]]);
  });
}
// here: which side of the site, so that only the near half is built out
const plants = (here) => (m) => {
  for (const [a, b, n, kind, h] of CLIPPED)
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      if ((!m.fine && i % 2) || !here(a[0] + (b[0] - a[0]) * t)) continue;
      clipped(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h * (0.92 + 0.16 * ((i * 0.618) % 1)), kind);
    }
  if (!m.fine) return;
  // low clipped hedges round the lawns before the halls
  const hedge = (Q, h, w) => {
    for (let i = 0; i < Q.length; i++) {
      const [a, b] = [Q[i], Q[(i + 1) % Q.length]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.3) continue;
      m.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), 0.3);
      m.ink(0x3d5c22, P.leaf).box(0, 0, 0, l + 0.1, h, w, { top: 0.98 });
    }
  };
  const shrink = (Q, d) => {
    const cx = Q.reduce((s, p) => s + p[0], 0) / Q.length,
      cy = Q.reduce((s, p) => s + p[1], 0) / Q.length;
    return Q.map(([x, y]) => [x + (cx - x) * d, y + (cy - y) * d]);
  };
  if (here(-4272)) hedge(oval(0.93), 0.45, 0.5);
  for (const [i, d] of [[1, 0.08], [2, 0.08], [5, 0.05]]) if (here(LAWNS[i][0][0])) hedge(shrink(LAWNS[i], d), 0.5, 0.6); // prettier-ignore
  // lamp posts: cast stem, three globes
  for (const [x, y] of LAMPS) {
    if (!here(x)) continue;
    m.at(x, y, (x + y) % 3, 0.3);
    m.ink(0x2c3a30, P.bronze).loft([[0.24, 0], [0.08, 0.7], [0.06, 3.3], [0.1, 3.5]], 5); // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const c = Math.cos(i * 2.094) * 0.42,
        s = Math.sin(i * 2.094) * 0.42;
      m.ink(0x2c3a30, P.bronze).rod([0, 3.2, 0], [c, 3.45, s], 0.03, 0.03, 3);
      m.ink(0xffe2b0, P.lamp).loft([[0.03, 0], [0.16, 0.14], [0.02, 0.34]], 5, { x: c, y: 3.46, z: s }); // prettier-ignore
    }
    m.ink(0xffe2b0, P.lamp).loft([[0.04, 0], [0.2, 0.2], [0.02, 0.44]], 5, { y: 3.5 }); // prettier-ignore
  }
};
export const gardenW = plants((x) => x < -4200),
  gardenE = plants((x) => x >= -4200);
