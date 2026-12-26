// Renderer: tile streaming, cached sun shadows, sky, river mirror and the post chain.
import * as THREE from 'three';
import { CITY } from './city.js';
import { LATITUDE, SUN } from './place.js';
import { COMMON, BOX_VS, POLY_VS, FACADE } from './glsl.js';
import * as X from './glsl2.js';
import { LM_VS, LM_FS } from './lmshade.js';
import { Build } from './build.js';
import { temples, showTemples } from './temples.js';
import { lookRound } from './sector.js';
import { hooks, runJobs, jobs, later, waiting } from './hooks.js';
import { pack } from './coarse.js';
import { fitted } from './texels.js';
import { RIVER, initRiver, updateRiver } from './river.js';
import { initLights, updateLights } from './lights.js';
import { sheetFrom } from './lightmap.js';
import { initShadows, shadows, shadowsDirty } from './shadows.js';
import { initTrees, stand, thin as thinTrees, fell, growing, updateTrees, mirrorTrees } from './trees.js';
const { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;
export const S = 1250,
  GX = CITY.grid.x,
  GY = CITY.grid.y; // cell size and grid origin (metres east/north of the local origin)
const v = (x) => ({ value: x });
export const G = {
  uCam: v(new V3()),
  uSun: v(new V3(0.4, 0.7, 0.3).normalize()),
  uSunCol: v(new V3(5, 4.6, 4)),
  uSkyCol: v(new V3(0.8, 1, 1.4)),
  uGndCol: v(new V3(0.4, 0.4, 0.35)),
  uNight: v(0),
  uTime: v(0),
  uLitP: v(0.6),
  uFrame: v(0),
  uWet: v(0),
  uRain: v(0),
  uFlash: v(0),
  uStrike: v(new V3(0, 0.2, -1)), // towards the last stroke of lightning
  tCover: v(null), // what hangs overhead near the eye (rain.js)
  uCover: v(new V4(0, 0, 1 / 200, 0)),
  tSky: v(null),
  tNoise: v(null),
  tS0: v(null),
  tS1: v(null),
  tS2: v(null),
  uSM0: v(new M4()),
  uSM1: v(new M4()),
  uSM2: v(new M4()),
  uTx: v(new V3()),
  uBias: v(new V3()),
  uPx3: v(new V3()),
  uCloud: v(new V4(0.6, 0, 0, 0)), // cloud shade: cover threshold, drift east and south (km), strength
  tLoc: v(null), // the light of signs, shops and avenues on their surroundings: four maps on one sheet (js/lightmap.js)
  uLocA: v(Array.from({ length: 4 }, () => new V4(1e6, 0, 1, 1))),
  uLocB: v(Array.from({ length: 4 }, () => new V4())),
  uLoc: v(new V4(1e6, 0, 1, 1)), // the whole sheet, laid over the town so that the map round the eye lies true (sheetFrom)
  uEye: v(new V3()),
  uFace: v(new V3()),
  uWake: v(Array.from({ length: 8 }, () => new V4())),
};
const ZERO = v(new V3());
export let renderer, scene, shadowScene, camera;
export const Q = {
  scale: 1, // pixels drawn to each pixel of the page's own measure
  out: 0, // pixels shown to each, if more than are drawn: the antialiasing makes up the rest out of earlier frames (phones)
  shadow: 2048,
  mirror: true,
  taa: true,
  trees: 2300,
  near: 3200,
  mid: 8000,
  load: 9000,
  jobs: 3,
  photo: 2048,
  wide: 16000, // how far the overview photographs reach
  early: false, // behind the loading screen: only what lies round the eye, the rest follows once the city is on show
  tier: 2, // lens effects, see mod/lens.js
  keen: false, // stills: nothing left out that takes a few frames to find out
}; // quality; the governor moves these
const mat = (vs, fs, u = {}, o = {}) =>
  new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...G, ...u }, ...o });
export { mat, shadowsDirty, temples };
// Marks a material whose objects move by themselves: opaque alpha of .98 instead of 1 tells the antialiasing (TAA_FS) to
// forget them quickly, so they leave no trail. Works on any fragment shader that ends with main().
export function moving(m) {
  m.fragmentShader = m.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a=.98;}');
  return m;
}

// ---- tiling noise: three independent fractal channels plus fine grain ----
function noiseTex() {
  const N = 512,
    o = new Uint8Array(N * N * 4),
    out = [];
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(N * N);
    let amp = 1;
    const P = c === 3 ? [64, 128] : [8, 16, 32, 64, 128];
    for (const p of P) {
      let s = c * 977 + p * 31 + 7;
      const rnd = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        },
        g = new Float32Array(p * p).map(rnd),
        k = N / p;
      for (let y = 0; y < N; y++) {
        const Y = y / k,
          y0 = Y | 0,
          fy = Y - y0,
          sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10),
          a = (y0 % p) * p,
          b = ((y0 + 1) % p) * p;
        for (let x = 0; x < N; x++) {
          const Z = x / k,
            x0 = Z | 0,
            fx = Z - x0,
            sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10),
            x1 = (x0 + 1) % p;
          f[y * N + x] +=
            amp * ((g[a + x0] * (1 - sx) + g[a + x1] * sx) * (1 - sy) + (g[b + x0] * (1 - sx) + g[b + x1] * sx) * sy);
        }
      }
      amp *= 0.55;
    }
    let m = 0;
    for (const q of f) m += q;
    m /= f.length;
    let d = 0;
    for (const q of f) d += (q - m) ** 2;
    d = Math.sqrt(d / f.length);
    for (let i = 0; i < f.length; i++) o[i * 4 + c] = Math.max(0, Math.min(255, (0.5 + ((f[i] - m) / d) * 0.155) * 255));
  }
  const t = new THREE.DataTexture(o, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ---- full-screen passes ----
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  fsScene = new THREE.Scene(),
  fsMesh = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    ),
  );
fsMesh.frustumCulled = false;
fsScene.add(fsMesh);
const FVS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const passes = []; // the materials of the passes that nothing has been drawn with yet
const post = (fs, u) => {
  const m = new THREE.ShaderMaterial({ vertexShader: FVS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  passes.push(m);
  return m;
};
// Shaders are handed to the driver as soon as something that needs them joins the scene, one a frame, so that they are ready when it is
// first seen: most drivers compile them on other threads as long as nobody waits.
const warmed = new WeakSet(),
  sources = new Map();
// Until then whatever needs them stays out of the picture, for drawing with an unfinished one brings everything to a halt.
const wanting = new Map(); // material -> what waits for it, and the layers it belongs to
export const stages = []; // scenes that are drawn apart from the city and want their shaders made ready as well
const twin = new WeakMap();
function warm(most = 1) {
  let n = 0;
  for (const S of [scene, shadowScene, ...stages]) {
    const all = S.children.slice();
    for (let i = 0; i < all.length; i++) {
      const o = all[i],
        m = o.material;
      if (o.children.length) all.push(...o.children);
      if (!m || !m.isShaderMaterial) continue;
      if (warmed.has(m)) {
        const w = wanting.get(twin.get(m) || m);
        if (w && o.layers.mask) (w.push([o, o.layers.mask]), (o.layers.mask = 0));
        continue;
      }
      if (n >= most) continue;
      warmed.add(m);
      let f = sources.get(m.vertexShader);
      if (!f) sources.set(m.vertexShader, (f = new Map()));
      let k = f.get(m.fragmentShader);
      if (!k) f.set(m.fragmentShader, (k = new Map()));
      const kind = [m.side, !!o.isInstancedMesh, m.transparent, m.blending, JSON.stringify(m.defines ?? 0)].join();
      if (k.has(kind)) {
        // another material has asked for the same program already: this one waits along with it
        const w = wanting.get(k.get(kind));
        if (w) (twin.set(m, k.get(kind)), w.push([o, o.layers.mask]), (o.layers.mask = 0));
        continue;
      }
      k.set(kind, m);
      renderer.setRenderTarget(T.main); // a program for a target is not the one for the screen
      renderer.compile(o, camera, S);
      renderer.setRenderTarget(null);
      n++;
      wanting.set(m, [[o, o.layers.mask]]);
      o.layers.mask = 0;
    }
  }
  for (const [m, w] of wanting) {
    if (renderer.properties.get(m).currentProgram?.isReady() === false) continue;
    for (const [o, mask] of w) o.layers.mask = mask;
    wanting.delete(m);
  }
  return n;
}
// Before the first picture everything is handed over, a few a frame, and nothing is drawn until the driver has finished: asking for a
// program that is not ready stops the graphics process until it is, and on Windows, where that can take half a minute, the browser
// then takes it for dead and resets the card. Answers how many are still to come, how many there are, and whether every one of
// those to come belongs to something that stays hidden until then, so that drawing need not wait for it.
const pending = new Set();
let counted = 0,
  asked = 0;
export function prepare() {
  let left = 6;
  left -= warm(left);
  for (; left > 0 && passes.length; left--) {
    const m = passes.shift();
    fsMesh.material = m;
    renderer.setRenderTarget(m.last ? null : T.main);
    renderer.compile(fsScene, fsCam);
    renderer.setRenderTarget(null);
  }
  const all = renderer.info.programs,
    now = performance.now();
  if (all.length !== counted) {
    for (const p of all) if (!p.seen) ((p.seen = true), pending.add(p));
    counted = all.length;
  }
  if (now - asked > 90) {
    asked = now;
    for (const p of pending) if (p.isReady()) pending.delete(p);
  }
  const hidden = new Set([...wanting.keys()].map((m) => renderer.properties.get(m).currentProgram)),
    fine = left > 0 && !passes.length && [...pending].every((p) => hidden.has(p));
  return { left: pending.size + passes.length + (left > 0 ? 0 : 1), total: all.length + passes.length, fine };
}
const pass = (m, t) => {
  fsMesh.material = m;
  renderer.setRenderTarget(t);
  renderer.render(fsScene, fsCam);
};
const rt = (w, h, o = {}) =>
  new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    generateMipmaps: false,
    ...o,
  });

export { post, pass, rt };

// ---- sky ----
// A panorama painted off to the side: a small one at once when the hour jumps, then a sharp one a strip at a time.
// Two sharp ones take turns and dissolve into each other, so weather rolls in without a jump. Between repaints the haze
// pass slides the picture along with the wind, so a repaint every quarter of a minute is enough for clouds to change shape.
// While the clock runs or the weather turns quickly the light never rests, so three smaller pictures follow one another,
// each fading in while the next is painted.
let skyLo,
  skyMid = [],
  skyHi = [],
  book = skyHi, // the set being painted
  skyMat,
  front = null, // what is on show, and what it is dissolving from
  prev = null,
  mixT = 1,
  mixLen = 0.6,
  strip = -1, // next strip to paint, or -1 when resting
  strips = 40,
  stale = false, // the light has changed since the last repaint began
  turning = 0, // seconds for which the light still counts as on the move
  calm = 0, // seconds since the weather last moved
  rest = 0;
const WIND = [0.0065, 0.0025]; // km a second, east and south (the same figures are in SKY_FS)
// far towers: compass bearing, km away, radius, height of the top, anvil, wind lean
const TOWERS = [
  [236, 58, 6.4, 15.6, 1, 1.5],
  [280, 72, 6.8, 11.8, 0, 1.2],
  [318, 60, 5.4, 10.6, 0, 1.2],
  [6, 68, 7.4, 15.8, 0.8, 1.8],
  [82, 62, 6.8, 16.2, 1, 2],
  [142, 56, 5.6, 10.4, 0, 1],
  [186, 80, 8, 14.8, 0.5, 1.6],
].sort((a, b) => a[1] - b[1]);
const sky = {
  uSun: v(new V3(0, 1, 0)),
  uMoon: v(new V3(-0.62, 0.36, -0.62).normalize()),
  uNight: G.uNight,
  uTime: v(0),
  uHaze: v(2.1),
  uCl: v(new V4(0.4, 0, 0, 0.5)),
  uDk: v(new V4()),
  uAmb: v(new V3()),
  uOver: v(new V3()),
  uCity: v(new V3()),
  uAirR: v(new V3()),
  uSlit: v(new V3()),
  uWarm: v(0),
  uNoon: v(0),
  uEx: v(1),
  uTwA: v(TOWERS.map(([a, d, r, h]) => new V4(Math.sin(a / 57.2958) * d, -Math.cos(a / 57.2958) * d, r, h))),
  uTwB: v(TOWERS.map(([, , , , an, w], i) => new V4(an, 1.7 * i + 0.6, 1, w))),
  uAt: v(new V2()),
  uTexel: v(new V2()),
  tNoise: G.tNoise,
  tVol: v(null),
};
// haze and glare, read by the haze pass
const AIR = {
  uHz: v(1e-4), // haze per metre near the ground, all told, for anything drawn after the haze that must dim itself
  uHaz: v(new V4(1e-4, 5e-5, 0, 1.2)),
  uHzC: v(new V3(0.75, 1, 1.4)),
  uNear: v(new V3()),
  uTown: v(new V3()),
  uStreets: v(1.2), // how strongly the light of the streets shows in the haze, and the extra damp that hangs over them in rain, per metre
  uDamp: v(0),
  uDisc: v(new V3()),
  uGlare: v(new V4(0, 0, 0, 2)),
  uBolt: v(new V4(0, 0.2, -1, 0)),
  uLay: v(90),
  uMix: v(1),
  tSkyP: v(null),
  tShaft: v(null),
  uSPx: v(new V2(1, 1)),
  uDrift: v(new V4()), // how far the clouds have blown, and the eye has flown, since each picture was painted
};
function volume(n) {
  const t = new THREE.WebGL3DRenderTarget(n, n, n, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  for (const k of ['wrapS', 'wrapT', 'wrapR']) t.texture[k] = THREE.RepeatWrapping;
  const m = post(X.VOL_FS, { uZ: v(0) });
  fsMesh.material = m;
  for (let i = 0; i < n; i++) {
    m.uniforms.uZ.value = (i + 0.5) / n;
    renderer.setRenderTarget(t, i);
    renderer.render(fsScene, fsCam);
  }
  m.dispose();
  return t.texture;
}
function initSky(small) {
  const o = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping },
    phone = !Q.mirror; // set so by main.js
  sky.tVol.value = volume(small || phone ? 64 : 128);
  // the painter works from a copy, so that light changing half way through a repaint leaves no seams
  const u = {};
  for (const k in sky)
    u[k] = { value: sky[k].value?.isTexture || Array.isArray(sky[k].value) ? sky[k].value : (sky[k].value?.clone?.() ?? 0) };
  skyMat = post(X.SKY_FS, u);
  skyMat.name = 'sky';
  skyLo = small ? rt(2048, 512, o) : rt(1024, 192, o);
  if (small) return;
  skyMid = [0, 1, 2].map(() => (phone ? rt(1024, 192, o) : rt(2048, 384, o)));
  skyHi = [0, 1].map(() => (phone ? rt(3072, 448, o) : rt(6144, 768, o)));
}
const show = (t, seconds) => {
  prev = seconds ? front : t;
  front = t;
  mixT = seconds ? 0 : 1;
  mixLen = seconds;
  G.tSky.value = t.texture;
  AIR.tSkyP.value = (prev || t).texture;
};
function freeze() {
  sky.uTime.value = drift;
  sky.uAt.value.set(camera.position.x / 1000, camera.position.z / 1000);
  for (const k in sky) {
    const a = skyMat.uniforms[k],
      b = sky[k].value;
    if (b?.copy && !b.isTexture) a.value.copy(b);
    else a.value = b;
  }
}
function paint(t) {
  skyMat.uniforms.uTexel.value.set(6.2832 / t.width, 0.62 / t.height);
  t.at = skyMat.uniforms.uTime.value;
  t.from = skyMat.uniforms.uAt.value.clone();
  pass(skyMat, t);
}
function begin(set, n) {
  freeze();
  book = set;
  strip = 0;
  strips = n;
  stale = false;
  rest = 15;
}
// the light has jumped: show a rough sky now, then sharpen it
export function skyDirty() {
  begin(skyHi, 40);
  paint(skyLo);
  show(skyLo, 0);
  turning = 0;
  first = true; // and the antialiasing should forget the old one
}
function paintStrip(dt) {
  const t = book.find((q) => q !== front && q !== prev),
    w = Math.ceil(t.width / strips),
    last = strip === strips - 1,
    a = renderer.autoClear;
  t.scissorTest = true;
  t.scissor.set(strip * w, 0, w, t.height);
  t.texture.generateMipmaps = last;
  renderer.autoClear = false;
  paint(t);
  renderer.autoClear = a;
  strip++;
  if (!last) return;
  strip = -1;
  t.scissorTest = false;
  show(t, !dt ? 0 : book === skyMid ? strips * dt : front === skyLo ? 0.35 : strips < 150 ? 0.6 : 3);
}
// once a frame: follow the weather, drift the clouds, light the lightning
const wx = { cover: 0, haze: 0, rain: 0 }; // the weather the light was last worked out for
let weather = null,
  flashWas = 0,
  drift = 0;
const ambient = new V3();
// how far the clouds have moved against the eye since a picture was painted, km
const slid = (t) => [
  (drift - t.at) * WIND[0] + camera.position.x / 1000 - t.from.x,
  (drift - t.at) * WIND[1] + camera.position.z / 1000 - t.from.y,
];
function skyStep(dt) {
  if (weather) {
    let d = 0;
    for (const k in wx) d = Math.max(d, Math.abs(weather[k] - wx[k]));
    if (d > 0.02 || (d > 0 && !dt)) {
      relight();
      if (skyHi.length && dt && d < 0.2) {
        stale = true;
        if (calm < 0.3) turning = 0.3;
      } else skyDirty();
      calm = 0;
    }
    calm += dt;
  }
  const flown = front.from.distanceTo(new V2(camera.position.x / 1000, camera.position.z / 1000));
  if (flown > (dt ? 4 : 0.05) || (stale && !dt)) skyDirty(); // a leap across town, or a still, which wants it all now
  drift += dt;
  if (mixT < 1) {
    mixT = Math.min(1, mixT + dt / mixLen);
    if (mixT === 1) {
      prev = front;
      AIR.tSkyP.value = front.texture;
    }
  }
  AIR.uMix.value = mixT;
  if (skyHi.length) {
    rest -= dt;
    turning -= dt;
    if (turning > 0) {
      if (strip < 0 || book === skyHi) {
        begin(skyMid, 12);
        stale = true; // to be painted sharp once things settle
      }
    } else if (strip < 0 && mixT === 1 && dt && (stale || flown > 0.6 || rest < 0))
      begin(skyHi, stale ? 60 : flown > 0.6 ? 100 : 150); // quick while the weather turns, at leisure when it is steady
    if (strip >= 0)
      do paintStrip(dt);
      while (!dt && strip >= 0);
  }
  G.uCloud.value.y = drift * WIND[0];
  G.uCloud.value.z = drift * WIND[1];
  AIR.uDrift.value.set(...slid(prev || front), ...slid(front));
  // lightning: the weather may say where the stroke fell; if not, each flash picks a place somewhere ahead
  const f = G.uFlash.value,
    B = AIR.uBolt.value,
    at = G.uStrike?.value;
  if (at) B.set(at.x, Math.max(at.y, 0.12), at.z, 0);
  else if (f > 0.02 && flashWas <= 0.02) {
    const e = camera.matrixWorld.elements,
      a = Math.atan2(-e[8], e[10]) + (Math.random() - 0.5) * 1.5,
      y = 0.1 + Math.random() * 0.22,
      c = Math.sqrt(1 - y * y);
    B.set(Math.sin(a) * c, y, -Math.cos(a) * c, 0);
  }
  flashWas = f;
  B.w = (f * 1.5) / exposure;
  G.uSkyCol.value.copy(ambient);
  if (f > 0 && !at) G.uSkyCol.value.add(new V3(0.3, 0.35, 0.5).multiplyScalar((f * 0.8) / exposure));
}
export { sky, AIR };
// the same atmosphere on the CPU, for sun colour, sky light and exposure
const BR = [5.802e-3, 13.558e-3, 33.1e-3],
  OZ = [0.65e-3, 1.881e-3, 0.085e-3],
  RG = 6360,
  RT = 6460,
  hz = () => sky.uHaze.value;
const sph = (o, d, r) => {
  const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2],
    c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - r * r,
    h = b * b - c;
  return h < 0 ? -1 : -b + Math.sqrt(h);
};
const ext = (h) =>
  BR.map((b, i) => b * Math.exp(-h / 8) + 4.44e-3 * hz() * Math.exp(-h / 1.2) + OZ[i] * Math.max(0, 1 - Math.abs(h - 25) / 15));
function sunT(p, s) {
  const t = sph(p, s, RT),
    b = p[0] * s[0] + p[1] * s[1] + p[2] * s[2];
  if (b < 0 && p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - b * b < RG * RG) return [0, 0, 0];
  const o = [0, 0, 0],
    dt = t / 16;
  for (let i = 0; i < 16; i++) {
    const x = (i + 0.5) / 16,
      q = x * x * t,
      e = ext(Math.hypot(p[0] + s[0] * q, p[1] + s[1] * q, p[2] + s[2] * q) - RG);
    for (let k = 0; k < 3; k++) o[k] += e[k] * 2 * x * dt;
  }
  return o.map((q) => Math.exp(-q));
}
function skyRad(d, s) {
  const o = [0, RG + 0.05, 0],
    t = sph(o, d, RT),
    mu = d[0] * s[0] + d[1] * s[1] + d[2] * s[2],
    pr = 0.0596831 * (1 + mu * mu),
    g = 0.78,
    g2 = g * g,
    pm = (0.1193662 * ((1 - g2) * (1 + mu * mu))) / ((2 + g2) * (1 + g2 - 2 * g * mu) ** 1.5),
    L = [0, 0, 0],
    T = [1, 1, 1];
  let last = 0;
  for (let i = 0; i < 14; i++) {
    const x = (i + 1) / 14,
      q = x * x * t,
      dt = q - last,
      m = last + dt / 2;
    last = q;
    const p = [d[0] * m, o[1] + d[1] * m, d[2] * m],
      h = Math.hypot(...p) - RG,
      e = ext(h),
      st = sunT(p, s),
      M = 3.996e-3 * hz() * Math.exp(-h / 1.2);
    for (let k = 0; k < 3; k++) {
      const R = BR[k] * Math.exp(-h / 8),
        St = Math.exp(-e[k] * dt),
        ms = Math.max(0, Math.min(1, (s[1] + 0.12) / 0.22)),
        A = [0.01, 0.016, 0.028][k] * ms * ms * (3 - 2 * ms),
        S_ = st[k] * (R * pr + M * pm) + (R + M) * (st[k] * 0.035 + A);
      L[k] += (T[k] * (S_ - S_ * St)) / Math.max(e[k], 1e-6);
      T[k] *= St;
    }
  }
  return L.map((q) => q * 20);
}
export let hour = 17.2,
  exposure = 0.2;
const ss = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const mix3 = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k);
// Everything that depends on the hour and the weather: sun, sky light, haze, how much of each cloud, exposure.
function relight() {
  const h = hour;
  if (weather) for (const k in wx) wx[k] = weather[k];
  // the sun of a fixed day at the city's latitude (js/place.js)
  const dec = (SUN.declination * Math.PI) / 180,
    lat = (LATITUDE * Math.PI) / 180,
    H = ((h - SUN.noon) / 12) * Math.PI,
    sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H),
    e = -Math.cos(dec) * Math.sin(H),
    n = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H),
    s = new V3(e, sy, -n).normalize(),
    a = [s.x, s.y, s.z],
    am = h < 12;
  const nt = 1 - ss(-0.1, 0.045, sy), // night
    day = ss(-0.03, 0.04, sy),
    gold = ss(-0.07, 0.03, sy) * (1 - ss(0.16, 0.42, sy)), // the hour either side of sunrise and sunset
    deck = ss(0.42, 0.85, wx.cover), // a closed ceiling of rain cloud
    storm = ss(0.6, 1, wx.rain),
    smog = wx.haze * (1 - deck);
  sky.uHaze.value = 1.35 + 0.75 * gold + 0.25 * nt + 4.2 * smog;
  const T = sunT([0, RG + 0.05, 0], a);
  T[1] = Math.max(T[1], T[0] * 0.34); // the last light is orange rather than red
  T[2] = Math.max(T[2], T[0] * 0.08);

  // clouds
  const aft = ss(10.5, 15, h) * (1 - ss(19, 21, h)),
    dusk = ss(15.2, 17.4, h) * (1 - ss(19.2, 20.6, h)) + ss(4.8, 6, h) * (1 - ss(7.4, 9.2, h));
  sky.uCl.value.set(
    Math.min(1, 0.3 + 0.12 * aft - 0.06 * dusk + 0.4 * ss(0, 0.6, wx.cover) - 0.36 * smog),
    Math.max(0.16, 0.86 * dusk, 0.8 * smog) * (1 - deck),
    (0.12 + 0.88 * aft) * (1 - deck) * (1 - 0.55 * smog),
    0.55 + 0.45 * dusk,
  );
  G.uCloud.value.x = 0.7 - 0.3 * sky.uCl.value.x;
  G.uCloud.value.w = (0.74 - 0.34 * gold - 0.3 * smog) * (1 - deck) * day;

  // sky light: clear dome, and the grey one under a deck
  let A = [0, 0, 0],
    W = 0;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const y = (j + 0.5) / 4,
        c = Math.sqrt(1 - y * y),
        p = ((i + j * 0.5) / 7) * 6.2832,
        L = skyRad([Math.sin(p) * c, y, Math.cos(p) * c], a);
      for (let k = 0; k < 3; k++) A[k] += L[k] * y;
      W += y;
    }
  A = A.map((q) => (q / W) * 1.12);
  const dome = A.slice();
  const up0 = Math.max(sy, 0),
    lumA = A[0] * 0.3 + A[1] * 0.55 + A[2] * 0.15,
    lumS = (T[0] * 0.3 + T[1] * 0.55 + T[2] * 0.15) * 6.4 * up0 * day,
    dim = 0.3 - 0.16 * storm, // what a rain deck lets through
    late = ss(-0.2, -0.07, sy) * (1 - ss(-0.03, 0.05, sy)), // after sunset the thin places of the deck still let cold light through
    over = [0.95, 1, 1.05].map((t, k) => t * ((lumS + lumA) * dim * 0.9 + A[k] * 0.12) + [0.012, 0.018, 0.031][k] * late * deck);
  // the town lights the cloud from below: rosy brown, a mean of a million lamps
  const city = mix3([0.058, 0.0405, 0.039], [0.066, 0.0475, 0.0435], deck).map((q) => q * nt * (1 + 1.5 * deck + 0.35 * smog));
  // white cloud, walls and streets take the blue out of open shade by day
  const Lm = lumA,
    clear = A.map((q, k) => (q + (Lm * [1.0, 1, 0.98][k] - q) * 0.4 * day) * (1 + 0.12 * day) + nt * [0.0095, 0.0125, 0.0235][k]);
  A = mix3(
    clear,
    over.map((q, k) => q * 0.95 + city[k] * 0.3 + nt * [0.004, 0.006, 0.011][k]),
    deck,
  );
  sky.uAmb.value.set(...dome.map((q, k) => q + nt * [0.002, 0.003, 0.007][k]));
  sky.uOver.value.set(...over);
  sky.uCity.value.set(...city);
  sky.uAirR.value.set(...over.map((q, k) => q * [0.8, 0.83, 0.87][k] + city[k] * [0.52, 0.7, 0.83][k]));
  // low in the west the deck ends: sun under its edge, and for half an hour after sunset a rosy break
  const rose = late * (1 - 0.6 * storm) * deck * (am ? 0.4 : 1);
  sky.uSlit.value.set(
    ...T.map((q, k) => Math.sqrt(q) * 0.5 * gold * day * deck * (1 - 0.75 * storm) + [0.3, 0.135, 0.1][k] * rose),
  );
  sky.uNoon.value = ss(0.15, 0.7, sy);
  sky.uWarm.value = gold * day * (1 - deck);
  ambient.set(...A);
  G.uSkyCol.value.copy(ambient);

  // sun, or moon
  G.uNight.value = nt;
  G.uSun.value.copy(s);
  sky.uSun.value.copy(s);
  const thru = (1 - 0.985 * deck) * (1 - 0.35 * smog);
  G.uSunCol.value.set(...T.map((q, k) => q * (7.2 - [0, 0.5, 1.6][k] * gold) * day * thru));
  if (sy < -0.02) {
    G.uSunCol.value.set(0.016, 0.022, 0.036).multiplyScalar(ss(-0.04, -0.16, sy) * (1 - deck));
    if (sy < -0.05) G.uSun.value.copy(sky.uMoon.value);
  }
  const sc = G.uSunCol.value,
    up = Math.max(G.uSun.value.y, 0);
  G.uGndCol.value.set(
    0.26 * (sc.x * up * 0.7 + A[0]) + nt * 0.028,
    0.235 * (sc.y * up * 0.7 + A[1]) + nt * 0.018,
    0.19 * (sc.z * up * 0.7 + A[2]) + nt * 0.011,
  );
  // share of lamps burning indoors: everybody is in at dusk, offices empty towards ten, few are awake after midnight
  const awake =
    h < 5
      ? 0.24 + 0.11 * ss(3.5, 5, h)
      : (h < 17.5 ? 0.35 : 0.92) +
        0.13 * ss(18.2, 18.7, h) -
        0.2 * ss(19.8, 21.5, h) -
        0.4 * ss(21.5, 23.2, h) -
        0.21 * ss(23.2, 24, h);
  G.uLitP.value = Math.max(awake, 0.35 + 0.35 * deck * day);

  // haze: thin and blue at noon, golden and thick when the sun is low, lying on the ground at dawn, a wall in rain
  const dawn = am ? gold : 0,
    wall = wx.rain * deck,
    mid =
      0.8e-4 +
      0.75e-4 * gold +
      0.95e-4 * nt +
      2.6e-4 * wx.haze * (1 - 0.55 * deck) +
      1.7e-4 * smog +
      (1.0e-4 + 2.5e-4 * nt) * wall,
    low = 0.35e-4 + 0.9e-4 * gold + 2.2e-4 * dawn + 0.7e-4 * nt + 1.8e-4 * wx.haze * (1 - 0.45 * deck) + 0.7e-4 * wall;
  AIR.uHz.value = mid + low * 0.4;
  AIR.uHaz.value.set(mid, low, wall * 3e-3, 1.1 + 2.2 * wall + 1.2 * dawn);
  AIR.uLay.value = 95 - 35 * dawn + 60 * wall;
  AIR.uHzC.value.set(...mix3(mix3([0.7, 1, 1.42], [0.82, 1, 1.28], gold), [0.96, 1, 1.05], Math.max(deck, smog * 0.8)));
  sky.uDk.value.set(deck, storm, (mid + low * 0.1) * 1000 * 0.62, smog * (1 - 0.5 * nt));
  AIR.uNear.value.set(
    ...mix3(
      dome.map(
        (q, k) =>
          q * (1 - smog) * [0.5, 0.62, 0.78][k] +
          lumA * smog * [0.92, 0.88, 0.8][k] +
          city[k] * [0.55, 0.6, 0.72][k] +
          nt * [0.002, 0.003, 0.006][k],
      ),
      over.map((q, k) => q * [0.35, 0.38, 0.42][k] + city[k] * ([0.5, 0.6, 0.74][k] - 0.16 * nt)),
      deck,
    ),
  );
  AIR.uTown.value.set(...[0.115, 0.066, 0.036].map((q) => q * nt * (0.55 + 0.6 * wall + 0.6 * smog)));
  AIR.uDamp.value = 4e-4 * wall * nt;
  AIR.uDisc.value.set(...T.map((q, k) => 26 * [1, 0.92, 0.8][k] * Math.max(q, 0.002) ** 0.6 * (1 - deck)));
  AIR.uGlare.value.set(0.1 + 0.3 * gold, day * (0.55 + 0.3 * gold) * (1 - deck), nt * nt * (1 - deck) * (1 - 0.7 * smog), 2.2);

  // exposure: a bright noon, a dusk that is allowed to be dark, and weather that takes light away
  const u = Math.max(up, 0.25),
    lum = 0.2126 * (sc.x * u + A[0]) + 0.7152 * (sc.y * u + A[1]) + 0.0722 * (sc.z * u + A[2]);
  exposure = (0.92 + 0.36 * day - 0.17 * gold * day + 0.2 * ss(0.3, 0.75, sy)) / (Math.pow(lum, 0.8) + 0.085);
  exposure = Math.min(exposure, 1.55 + nt * 0.55) * (1 - (0.36 + 0.08 * storm) * deck * (1 - 0.7 * nt));
  sky.uEx.value = exposure;
}
export function setHour(h) {
  const step = Math.abs(((h - hour + 36) % 24) - 12);
  hour = h;
  relight();
  if (renderer) {
    if (front && skyHi.length && step < 2) {
      stale = true;
      turning = 0.3;
    } else skyDirty();
  }
  for (const f of hooks.hour) f(h);
}

// ---- shafts of light: a quarter-size pass that asks the shadow maps which parts of the haze are in the sun ----
let shaftM, shaftT;
function initShafts() {
  const u = { ...AIR, uVol: v(1), tD: v(null), uR: v(new V3()), uU: v(new V3()), uF: v(new V3()), uNF: v(new V2()) };
  for (const k of [
    'tNoise',
    'tS0',
    'tS1',
    'tS2',
    'uSM0',
    'uSM1',
    'uSM2',
    'uCam',
    'uSun',
    'uCloud',
    'uFrame',
    'uTime',
    'uNight',
    'tLoc',
    'uLocA',
    'uLocB',
  ])
    u[k] = G[k];
  shaftM = post(X.SHAFT_FS, u);
  shaftM.name = 'shaft';
  hooks.resize.push((W, H, rt) => {
    shaftT?.dispose();
    shaftT = rt(Math.ceil(W / 4), Math.ceil(H / 4), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    AIR.tShaft.value = shaftT.texture;
    AIR.uSPx.value.set(1 / shaftT.width, 1 / shaftT.height);
  });
  hooks.pass.lit.push({
    run(c, src) {
      const e = camera.matrixWorld.elements;
      u.tD.value = c.D;
      u.uNF.value.copy(c.nf);
      u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * camera.aspect);
      u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
      u.uF.value.set(-e[8], -e[9], -e[10]);
      u.uVol.value = AIR.uGlare.value.y > 0.02 ? 1 : 0;
      pass(shaftM, shaftT);
      return src;
    },
  });
}

// ---- building template ----
const boxG = (() => {
  const p = [],
    n = [],
    f = [],
    I = [];
  const quad = (a, N, F) => {
      const b = p.length / 3;
      for (const c of a) {
        p.push(...c);
        n.push(...N);
        f.push(F);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    h = 0.5;
  quad(
    [
      [h, 0, h],
      [h, 0, -h],
      [h, 1, -h],
      [h, 1, h],
    ],
    [1, 0, 0],
    0,
  );
  quad(
    [
      [-h, 0, h],
      [h, 0, h],
      [h, 1, h],
      [-h, 1, h],
    ],
    [0, 0, 1],
    2,
  );
  quad(
    [
      [-h, 1, h],
      [h, 1, h],
      [h, 2, 0],
      [-h, 2, 0],
    ],
    [0, 1, 0],
    4,
  );
  quad(
    [
      [h, 1, -h],
      [-h, 1, -h],
      [-h, 2, 0],
      [h, 2, 0],
    ],
    [0, 1, 0],
    5,
  );
  const tri = (a, F) => {
    const b = p.length / 3;
    for (const c of a) {
      p.push(...c);
      n.push(0, 1, 0);
      f.push(F);
    }
    I.push(b, b + 1, b + 2);
  };
  tri(
    [
      [h, 1, h],
      [h, 1, -h],
      [h, 2, 0],
    ],
    6,
  );
  tri(
    [
      [-h, 1, -h],
      [-h, 1, h],
      [-h, 2, 0],
    ],
    7,
  );
  return {
    p: new THREE.BufferAttribute(new Float32Array(p), 3),
    n: new THREE.BufferAttribute(new Float32Array(n), 3),
    f: new THREE.BufferAttribute(new Float32Array(f), 1),
    i: new THREE.BufferAttribute(new Uint16Array(I), 1),
  };
})();
const quadG = {
  p: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  i: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
};
const inst = (T, at, n, sph) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = T.i;
  g.setAttribute('position', T.p);
  if (T.n) g.setAttribute('normal', T.n);
  if (T.f) g.setAttribute('aF', T.f);
  for (const k in at) g.setAttribute(k, new THREE.InstancedBufferAttribute(at[k], 4, false));
  g.instanceCount = n;
  g.boundingSphere = sph;
  return g;
};
const plain = (q, sph) => {
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(q.i, 1));
  g.setAttribute('position', new THREE.BufferAttribute(q.p, 3));
  if (q.n) g.setAttribute('normal', new THREE.BufferAttribute(...pack([q.n, 3, false], 'normal')));
  g.boundingSphere = sph;
  return g;
};
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}',
  FS = COMMON + FACADE + 'void main(){gl_FragColor=vec4(building(),1.);}';
const LOD = v(new V4()),
  noPh = v(new V4(0, 0, 0, 0)),
  noTex = v(null),
  TFAR = v(1500);
export { LOD, TFAR, kill };
// The graphics card has its own copy of a buffer once it is uploaded: let go of ours. Not for buffers that change or that are read again.
function letGo() {
  this.array = null;
}
// The same for one that nobody else reads: its memory goes back at once. Left to the browser it piles up to half a gigabyte while the city loads
function handBack() {
  scrap(this.array);
  this.array = null;
}
const scrap = (a) => a?.buffer.byteLength && a.buffer.transfer?.(0);
const unsent = [],
  sent = (g) => !(g.isInstancedBufferGeometry ? g.attributes.aA || g.attributes.iA : g.attributes.position).array;
// alone: nobody else reads its arrays
export const frugal = (g, alone = false) => {
  for (const a of [g.index, ...Object.values(g.attributes)]) {
    const b = a?.isInterleavedBufferAttribute ? a.data : a;
    if (b && b !== boxG.p && b !== boxG.n && b !== boxG.f && b !== boxG.i) b.onUploadCallback = alone ? handBack : letGo;
  }
  unsent.push(g);
  g.addEventListener('dispose', () => (g.gone = true));
  return g;
};
// Uploads happen when something is first drawn, so what stands behind the eye would keep its copy, and a turn of the head would bring
// a pile of them at once. A few a frame are sent ahead by drawing nothing at all of them.
let van = null;
function sendAhead(most = 2e6) {
  if (!unsent.length) return;
  if (!van) {
    van = { s: new THREE.Scene(), c: new THREE.Camera(), t: rt(1, 1) };
    van.m = new THREE.Mesh(
      undefined,
      new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: DEPTH }),
    );
    van.m.frustumCulled = false;
    van.s.add(van.m);
  }
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(van.t);
  for (let bytes = 0; unsent.length && bytes < most;) {
    const g = unsent.shift();
    if (g.gone || sent(g)) continue;
    for (const k in g.attributes)
      bytes += g.attributes[k].isInterleavedBufferAttribute ? 0 : g.attributes[k].array?.byteLength || 0;
    const { start, count } = g.drawRange;
    g.setDrawRange(0, 0);
    van.m.geometry = g;
    renderer.render(van.s, van.c);
    g.setDrawRange(start, count);
  }
  renderer.setRenderTarget(was);
}
const add = (g, m, sm, ro = 0, name = '') => {
  const a = new THREE.Mesh(g, m);
  a.name = name;
  a.matrixAutoUpdate = false;
  a.renderOrder = ro;
  scene.add(a);
  let b = null;
  if (sm) {
    b = new THREE.Mesh(g, sm);
    b.name = name;
    b.matrixAutoUpdate = false;
    shadowScene.add(b);
  }
  return { a, b, g };
};
const kill = (o) => {
  if (!o) return;
  scene.remove(o.a);
  o.a.material.dispose();
  if (o.b) {
    shadowScene.remove(o.b);
    o.b.material.dispose();
  }
  o.g.dispose();
  if (thinned.delete(o)) for (const [s, q] of o.steps) if (s) q.dispose();
};
export { add, plain };
// Lighter copies of a modelled shape for the distance (coarse.js), made by the tile workers. steps: the size of detail each leaves out, in metres
const thinned = new Set();
// kept: the shape itself stays as it is, because others draw from the same corners
export function thin(o, steps = [0.4, 1.2, 3.6], kept = false) {
  const g = o.g,
    names = ['position', 'normal', ...Object.keys(g.attributes).filter((k) => k !== 'position' && k !== 'normal')],
    parts = names.map((k) => g.attributes[k]).map((a) => [a.array, a.itemSize, a.normalized]),
    index = g.index?.array;
  if (!g.boundingBox) g.computeBoundingBox();
  o.steps = [[0, g]];
  thinned.add(o);
  // the arrays are copied on the way: ours go to the graphics card
  const turn = kept ? -1 : unsent.indexOf(g);
  if (turn >= 0) unsent.splice(turn, 1); // a better packed one is coming
  ask({ coarse: steps, names, kept, parts, index }).then((r) => {
    if (!thinned.has(o)) return;
    if (!r.levels) return kept || unsent.push(g);
    if (!kept) [...parts.map((q) => q[0]), index].forEach(scrap);
    r.levels.forEach((l, i) => {
      if (!l) return;
      const q = new THREE.BufferGeometry();
      names.forEach((k, j) => q.setAttribute(k, new THREE.BufferAttribute(...l.parts[j])));
      q.setIndex(new THREE.BufferAttribute(l.index, 1));
      q.boundingSphere = g.boundingSphere;
      q.boundingBox = g.boundingBox;
      frugal(q, true);
      if (i) o.steps.push([steps[i - 1], q]);
      else {
        o.steps[0][1] = o.g = o.a.geometry = q;
        if (o.b) o.b.geometry = q;
        g.dispose();
      }
    });
  });
  if (o.b) castThin(o);
  return o;
}
// (a function of its own: a lasting one made in thin() would hold on to the arrays that were sent away)
function castThin(o) {
  o.b.cast = (tx) => ((o.b.geometry = level(o, tx * 0.7)), true);
}
const level = (o, size) => {
  let g = o.g;
  for (const [s, q] of o.steps) if (s <= size) g = q;
  return g;
};
// before the picture or the mirror is drawn: detail smaller than about a pixel is left out
function thinOut(eye, mirror) {
  const px = (Math.tan((camera.fov * Math.PI) / 360) * 2) / Math.min(T.h || 1080, 1200);
  for (const o of thinned) o.a.geometry = level(o, o.g.boundingBox.distanceToPoint(eye) * px * (mirror ? 2.5 : o.keen || 1.15));
}

// ---- one 1250 m cell ----
export const cells = new Map();
const ROAD_F = COMMON + X.ROAD_FS, // joined once: every new string of this length would be kept by the renderer
  DECK_F = COMMON + X.DECK_FS,
  GROUND_F = COMMON + X.GROUND_FS,
  PLAIN_DECK = 1100, // metres from which elevated roads are drawn without the inside of their parapets
  cone = new THREE.Frustum(),
  conePV = new M4();
class Cell {
  constructor(cx, cy, D) {
    this.cx = cx;
    this.cy = cy;
    const x = GX + cx * S,
      z = -(GY + cy * S);
    this.mid = new V3(x + S / 2, 0, z - S / 2);
    this.cars = D.cars || [];
    const uCell = v(new V3(x, z, S)),
      sp = new THREE.Sphere(new V3(x + S / 2, 60, z - S / 2), S * 0.72 + 90);
    this.u = { uCell, tPhoto: v(null), uPh: v(new V4(x, z - S, 1 / S, 0)) };
    this.n = D.n;
    this.o = [];
    // the space it takes up: [west, east, top, north, south], metres from the middle
    const q = D.space || [-S / 2 - 60, S / 2 + 60, 460, -S / 2 - 60, S / 2 + 60];
    this.space = new THREE.Box3(
      new V3(this.mid.x + q[0], -6, this.mid.z + q[3]),
      new V3(this.mid.x + q[1], q[2], this.mid.z + q[4]),
    );
    this.ball = sp;
    if (D.a) {
      const uCnt = v(new V3(...D.n)),
        u = { ...this.u, uCnt, uLod: LOD };
      this.box = add(
        frugal(inst(boxG, { aA: D.a, aB: D.b }, D.n[2], sp)),
        mat(BOX_VS, FS, u),
        mat(BOX_VS, DEPTH, u),
        0,
        'cell box',
      );
      this.o.push(this.box);
      // the smallest houses, about 7 m across, and then the ordinary ones, about 13 m, are lost in a coarse map
      this.box.b.cast = (tx) => (this.d > 9000 ? false : this.n[tx > 8 ? 0 : Math.min(tx > 3 ? 1 : 2, this.rank)] || false);
    }
    if (D.poly) {
      const g = plain(D.poly, sp),
        ib = new THREE.InterleavedBuffer(D.poly.a, 5);
      g.setAttribute('aQ0', new THREE.InterleavedBufferAttribute(ib, 3, 0));
      g.setAttribute('aQ1', new THREE.InterleavedBufferAttribute(ib, 2, 3));
      this.poly = add(frugal(g), mat(POLY_VS, FS, this.u), mat(POLY_VS, DEPTH, this.u), 0, 'cell poly');
      this.o.push(this.poly);
    }
    if (D.g) this.g = { ...D.g, n: null, x: x + S / 2, z: z - S / 2 }; // drawn together with the rest of the file (Streets)
    if (D.d) {
      const g = plain(D.d, sp);
      g.setAttribute('aR', new THREE.BufferAttribute(D.d.a, 4));
      this.deck = add(
        frugal(g, true),
        mat(X.DECK_VS, DECK_F, this.u, { side: 2 }),
        mat(X.DECK_VS, DEPTH, this.u, { side: 2 }),
        0,
        'cell deck',
      );
      this.o.push(this.deck);
    }
    if (D.e) {
      // the same with fewer edges, for the distance: drawn together with the rest of the file (slabs())
      this.deck.b.cast = (tx) => tx < 4 && this.d < PLAIN_DECK;
      this.e = { ...D.e, x: x + S / 2, z: z - S / 2 };
      this.plainer = true;
    }
    for (const o of this.o) if (o.b) o.b.box = this.space;
    scrap(D.d?.n); // a smaller copy is in use
    D.d = D.e = null;
    this.plan = D;
    this.full = true; // plan.g and plan.poly are there
    if (D.t?.length) {
      this.tree = stand(cx + '_' + cy, x, z, S, D.t, D.tb, D.ts, TFAR);
      this.o.push(this.tree);
    }
  }
  // how far away it is, and what that means for the detail in it
  lod(eye) {
    const b = this.space,
      d = Math.hypot(Math.max(b.min.x - eye.x, 0, eye.x - b.max.x), Math.max(b.min.z - eye.z, 0, eye.z - b.max.z)),
      dd = (this.d = Math.hypot(d, eye.y)),
      L = LOD.value;
    this.rank = dd > L.y ? 0 : dd > L.z ? 1 : 2;
    if (this.tree) this.tree.b.visible = dd < TFAR.value;
  }
  // before the picture or the river's mirror is drawn: only what can be seen in it
  pose(mirror) {
    const on = cone.intersectsBox(this.space),
      d = this.d,
      // away from the banks only tall buildings can show in the water
      inland = mirror && !(this.bank ??= byRiver(this));
    if (this.box) {
      this.box.a.visible = on;
      this.box.g.instanceCount = this.n[inland ? 0 : mirror ? Math.min(this.rank, d > 2500 ? 0 : d > 700 ? 1 : 2) : this.rank];
    }
    if (this.poly) this.poly.a.visible = on && !inland;
    // where the ground is a photograph, streets fade into it at 420 m, all but their lamplight
    const bare = this.u.uPh.value.w > 0.5 && d > 420 && G.uNight.value <= 0;
    this.street = on && !mirror && d < 9000 && !bare ? 1 : -1;
    if (this.deck) {
      const far = this.plainer && d > (mirror ? 250 : PLAIN_DECK);
      this.deck.a.visible = on && !far && !inland;
      this.flat = !this.plainer || (far && !on) || inland ? -1 : +far;
    }
    if (this.tree) this.tree.a.visible = on && (mirror ? d < 900 : thinTrees(this.cx + '_' + this.cy, d));
  }
  photo(t, rect) {
    this.u.tPhoto.value = t;
    const p = this.u.uPh.value;
    if (t) p.set(rect[0], rect[1], 1 / rect[2], 1);
    else p.w = 0;
  }
  free() {
    for (const f of hooks.drop) f(this);
    this.o.forEach(kill);
    this.o = [];
    fell(this.cx + '_' + this.cy);
  }
}
// Many shapes in one: from: [{ p, n, a, i, x, z }], each moved by its x and z. ends: where each starts and stops among the corners
function joined(from) {
  const sum = (k) => from.reduce((n, q) => n + (q?.[k].length || 0), 0),
    p = new Float32Array(sum('p')),
    a = new Float32Array(sum('a')),
    i = new Uint32Array(sum('i')),
    n = from.find((q) => q)?.n && new Float32Array(p.length),
    ends = [0];
  let v = 0,
    c = 0;
  for (const q of from) {
    if (q) {
      const { x = 0, z = 0 } = q;
      p.set(q.p, v * 3);
      if (x || z) for (let k = v * 3; k < v * 3 + q.p.length; k += 3) ((p[k] += x), (p[k + 2] += z));
      n?.set(q.n, v * 3);
      a.set(q.a, v * 4);
      for (let k = 0; k < q.i.length; k++) i[c + k] = q.i[k] + v;
      v += q.p.length / 3;
      c += q.i.length;
    }
    ends.push(c);
  }
  const g = plain({ p, n, i }, null);
  g.setAttribute('aR', new THREE.BufferAttribute(a, 4));
  g.computeBoundingSphere();
  return { g, ends };
}
const again = (g) => {
  const q = new THREE.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.setIndex(g.index);
  q.boundingSphere = g.boundingSphere;
  return q;
};
// Draws only some of the shapes that were joined: neighbours in one go
class Runs {
  constructor({ g, ends }, m, ro, name) {
    Object.assign(this, { ends, m, ro, name });
    this.list = [add(frugal(g, true), m, null, ro, name).a];
  }
  // want: for each shape 1 (draw it), 0 (do not) or -1 (out of sight, so it does not matter)
  lay(want) {
    const { ends, list } = this,
      n = want.length;
    let k = 0;
    for (let r = 0; r < n;) {
      if (want[r] !== 1) {
        r++;
        continue;
      }
      let to = r + 1;
      for (let q = to; q < n && want[q]; q++) if (want[q] === 1) to = q + 1;
      if (ends[to] > ends[r]) {
        const o = (list[k] ??= add(again(list[0].geometry), this.m, null, this.ro, this.name).a);
        o.visible = true;
        o.geometry.setDrawRange(ends[r], ends[to] - ends[r]);
        k++;
      }
      r = to;
    }
    for (; k < list.length; k++) list[k].visible = false;
  }
  free() {
    for (const o of this.list) {
      scene.remove(o);
      o.geometry.dispose();
    }
  }
}
// The plainer elevated roads of the sixteen cells of a file
let slabM, slabD;
class Slabs extends Runs {
  constructor(cells) {
    const all = joined(cells.map((c) => c.e));
    slabM ??= mat(X.DECK_VS, DECK_F, { uCell: ZERO }, { side: 2 });
    slabD ??= mat(X.DECK_VS, DEPTH, { uCell: ZERO }, { side: 2 });
    super(all, slabM, 0, 'cell slab');
    for (const c of cells) {
      if (c.e) for (const k of ['p', 'n', 'a', 'i']) scrap(c.e[k]);
      c.e = null;
    }
    this.cells = cells;
    this.want = new Int8Array(cells.length);
    const { ends } = this,
      b = (this.b = new THREE.Mesh(again(all.g), slabD));
    b.name = 'cell slab';
    b.matrixAutoUpdate = false;
    b.cast = (tx, i, m, cone) => {
      let from = 1e9,
        to = 0;
      cells.forEach((c, k) => {
        if (ends[k + 1] === ends[k] || (tx < 4 && c.d < PLAIN_DECK) || !cone.intersectsBox(c.space)) return;
        from = Math.min(from, ends[k]);
        to = ends[k + 1];
      });
      b.geometry.setDrawRange(from, to - from);
      return to > 0;
    };
    shadowScene.add(b);
  }
  pose() {
    this.cells.forEach((c, k) => (this.want[k] = c.flat ?? -1));
    this.lay(this.want);
  }
  free() {
    super.free();
    shadowScene.remove(this.b);
    this.b.geometry.dispose();
  }
}
// Their streets: over plain ground, and over photographs
let streetM;
class Streets {
  constructor(cells) {
    const all = joined(cells.map((c) => c.g));
    streetM ??= [0, 1].map((ph) => mat(X.ROAD_VS, ROAD_F, { uCell: ZERO, uPh: v(new V4(0, 0, 0, ph)) }, ROADO));
    this.cells = cells;
    this.runs = streetM.map((m, i) => new Runs({ g: i ? again(all.g) : all.g, ends: all.ends }, m, -5, 'cell road'));
    this.want = streetM.map(() => new Int8Array(cells.length));
    for (const c of cells) c.g = null;
  }
  pose() {
    this.cells.forEach((c, k) => {
      const ph = +(c.u.uPh.value.w > 0.5);
      this.want[ph][k] = c.street;
      this.want[1 - ph][k] = c.street > 0 ? 0 : -1;
    });
    this.runs.forEach((r, i) => r.lay(this.want[i]));
  }
  free() {
    this.runs.forEach((r) => r.free());
  }
}
const ROADO = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquation: THREE.AddEquation,
  depthTest: false,
  depthWrite: false,
  side: 2,
};

// ---- streaming ----
const files = new Map();
let workers = [],
  busy = 0,
  queue = [],
  index = null,
  photos = new Set(),
  syn = new Set(),
  upl = [];
export let stats = null; // the tally of ?stats, see stats.js
export const stat = { files: 0, want: 0, first: 0, bytes: 0 };
const fileXY = (k) => {
  const [a, b] = k.split('_').map(Number);
  return [GX + a * 5000 + 2500, -(GY + b * 5000 + 2500)];
};
let streamed = 0;
export function stream(eye, focus) {
  if (!index) return;
  const zoom = Math.max(1, Math.min(2.2, 1.05 / Math.tan((camera.fov * Math.PI) / 360) / 2.6));
  LOD.value.set(90000, Q.mid * zoom, Q.near * zoom + eye.y * 0.6, 0);
  TFAR.value = Q.trees * zoom + eye.y * 0.8;
  const px = focus.x * 0.6 + eye.x * 0.4,
    pz = focus.z * 0.6 + eye.z * 0.4,
    R = Q.early ? Math.min(Q.load, 3200) : Q.load + Math.min(eye.y * 2.2, 9000);
  let want = [];
  for (const k of index.files) {
    const [x, z] = fileXY(k),
      d = Math.max(0, Math.hypot(x - px, z - pz) - 3200);
    const f = files.get(k);
    if (d < R) {
      if (!f) want.push([d, k]);
    } else if (f && f.cells && d > R * 1.12 + 1000) {
      for (const c of f.cells) {
        c.free();
        cells.delete(c.cx + '_' + c.cy);
      }
      f.sheets?.forEach((q) => q.free());
      files.delete(k);
      far(k, true);
      shadowsDirty();
    }
  }
  want.sort((a, b) => a[0] - b[0]);
  stat.want = want.length;
  stat.first = Math.max(stat.first, want.length);
  while (want.length) {
    const w = hand();
    if (!w) break;
    const k = want.shift()[1];
    w.k = k;
    w.did = (w.did || 0) + 1;
    busy++;
    files.set(k, {});
    w.postMessage({ id: k, url: new URL('../data/t' + k + '.png', import.meta.url).href });
  }
  handOut();
  dismiss();
  let t = performance.now();
  while (upl.length && performance.now() - t < (Q.early ? 60 : 5)) {
    const j = upl.shift();
    for (const f of hooks.data) f(j.a[2], GX + j.a[0] * S, -(GY + j.a[1] * S), S);
    const c = new Cell(...j.a);
    c.key = c.cx + '_' + c.cy;
    cells.set(c.key, c);
    bindCell(c);
    j.f.cells.push(c);
    for (const f of hooks.cell) f(c, j.a[2]);
    if (j.last) {
      j.f.sheets = [];
      if (j.f.cells.some((c) => c.e)) j.f.sheets.push(new Slabs(j.f.cells));
      if (j.f.cells.some((c) => c.g)) j.f.sheets.push(new Streets(j.f.cells));
      far(j.k, false);
      stat.files++;
      shadowsDirty();
    }
  }
  for (const q of quarters.values()) if (q.old) q.build();
  // Where pictures take long to draw, building gets its share of that time too, or a place would stand half built for minutes
  const now = performance.now(),
    share = Math.min(80, (now - streamed) * (waiting(eye, 3000) ? 0.2 : 0.1));
  streamed = now;
  runJobs(Math.max(Q.jobs, share), eye, Q.jobs >= 30); // behind the loading screen the streets come first
  sendAhead(Q.jobs > 5 ? 8e6 : 2e6);
  warm(Q.jobs > 5 ? 6 : 3);
  for (const c of cells.values()) c.lod(eye);
  plans();
  updateTrees(eye, camera, Q);
  updateLights(eye);
  photoStream(px, pz, eye);
}
// Shops, pavements, roofs and crowds are laid out from the outlines of a cell, plan.g and plan.poly, when the eye comes near. Nobody asks
// for them further out, and those of all loaded cells are near a hundred megabytes: they are dropped there and unpacked again in time.
const PLAN = 3400;
function plans() {
  const lack = new Map();
  for (const c of cells.values())
    if (c.full) {
      if (c.d > PLAN * 1.35 && !jobs.length) {
        c.plan.g = c.plan.poly = null;
        c.full = false;
      }
    } else if (c.d < PLAN && !c.asked) {
      const k = (c.cx >> 2) + '_' + (c.cy >> 2);
      c.asked = true;
      (lack.get(k) || lack.set(k, []).get(k)).push(c);
    }
  for (const [k, L] of lack)
    ask({
      id: k,
      url: new URL('../data/t' + k + '.png', import.meta.url).href,
      only: L.map((c) => (c.cx & 3) + (c.cy & 3) * 4),
    }).then(({ plans: P, err }) => {
      if (err) return console.error('plan', k, err);
      L.forEach((c, i) => {
        c.asked = false;
        c.full = true;
        Object.assign(c.plan, P[i]);
      });
    });
}
export const idle = () =>
  !busy && !upl.length && !pbusy && !jobs.length && !growing() && !asks.length && !workers.some((w) => w.k);
// The hands that unpack tiles and photographs. They hold on to a lot of memory, so they are sent home when there is nothing to do.
let most = 2,
  slack = 0; // when the last of them had work
function hand() {
  let w = workers.find((w) => !w.k);
  if (w?.did > 4) {
    // a fresh one is quickly made, and what the old one has piled up, a hundred megabytes and more, goes with it
    w.terminate();
    workers.splice(workers.indexOf(w), 1);
    w = null;
  }
  if (w || workers.length >= most) return w;
  w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  w.onmessage = onTile;
  w.onerror = (e) => console.error('worker', e.message);
  workers.push(w);
  return w;
}
// other work for them: ask(message) -> their answer
const asks = [];
const ask = (msg) => new Promise((got) => asks.push({ msg, got }));
function handOut() {
  while (asks.length) {
    const w = hand();
    if (!w) return;
    const { msg, got } = asks.shift();
    w.k = 'ask';
    w.got = got;
    w.postMessage(msg);
  }
}
function dismiss() {
  const t = performance.now();
  if (workers.some((w) => w.k)) slack = t;
  else if (workers.length && t - slack > 2000) workers.splice(0).forEach((w) => w.terminate());
}
function onTile(e) {
  const w = e.target,
    k = e.data.id;
  w.k = null;
  if (w.got) {
    const f = w.got;
    w.got = null;
    stat.bytes += e.data.bytes || 0;
    f(e.data);
    return;
  }
  busy--;
  if (e.data.err) {
    console.error('tile', k, e.data.err);
    return;
  }
  const f = files.get(k);
  stat.bytes += e.data.bytes || 0;
  if (!f) return;
  f.cells = [];
  const [a, b] = k.split('_').map(Number);
  e.data.cells.forEach((D, i) => upl.push({ a: [a * 4 + (i % 4), b * 4 + (i >> 2), D], f, k, last: i === 15 }));
}
const groups = new Map();
const far = (k, on) =>
  (groups.get(k) || []).forEach((m) => {
    m.a.visible = on;
    if (m.b) m.b.visible = on;
  });
export const farAdd = (k, m) => {
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(m);
};

// ---- photo ground: sharp tiles near the eye, a 5 km overview further out ----
const ptex = new Map();
let pbusy = 0;
// Photographs go to the graphics card packed, an eighth of the size (js/texels.js), where it can read that
let packs; // 'dxt', 'etc' or false
const packed = () =>
  (packs ??=
    typeof OffscreenCanvas !== 'undefined' &&
    (renderer.extensions.has('WEBGL_compressed_texture_s3tc')
      ? 'dxt'
      : renderer.extensions.has('WEBGL_compressed_texture_etc') && 'etc'));
// size: [width, height] to bring the picture to, best with many factors of two, or { step, half } (fitted in js/texels.js). now: do not wait for a free hand
export const loadPhoto = (u, crop, size, w = hand()) =>
  !packed() || !w
    ? loadTex(u, crop, size)
    : new Promise((ok, no) => {
        w.k = u;
        w.got = ({ photo, err }) => {
          if (err) return no(err);
          const t = new THREE.CompressedTexture(
            photo,
            photo[0].width,
            photo[0].height,
            packs === 'dxt' ? THREE.RGB_S3TC_DXT1_Format : THREE.RGB_ETC2_Format,
          );
          t.anisotropy = 8;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.onUpdate = () => {
            t.mipmaps = [];
            t.onUpdate = null;
            for (const m of photo) scrap(m.data);
          };
          t.needsUpdate = true;
          ok(t);
        };
        const resolved = u.startsWith('data/') ? new URL('../' + u, import.meta.url).href : new URL(u, import.meta.url).href;
        w.postMessage({ photo: true, id: u, url: resolved, crop, size, format: packs });
      });
const loadTex = async (u, crop, size) => {
  const url = u.startsWith('data/') ? new URL('../' + u, import.meta.url).href : u;
  const r = await fetch(url);
  if (!r.ok) throw new Error(u + ' ' + r.status);
  const b = await r.blob();
  stat.bytes += b.size;
  const io = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (size && !Array.isArray(size)) {
    const whole = await createImageBitmap(b);
    size = fitted(size, whole.width, whole.height);
    whole.close();
  }
  if (size) Object.assign(io, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' });
  const i = await (crop ? createImageBitmap(b, ...crop, io) : createImageBitmap(b, io)),
    t = new THREE.Texture(i);
  // the picture itself is not needed once the card has it
  t.onUpdate = () => {
    i.close();
    t.onUpdate = null;
  };
  t.flipY = false;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
};
export { loadTex };
// some tiles are packed four to an image: q{column pair}_{row pair}, north at the top
const quad = new Set(),
  photoFile = (k) => {
    if (!quad.has(k)) return [`data/${k[0] === 'o' ? k : (syn.has(k) ? 's' : 'p') + k}.webp`];
    const [a, b] = k.split('_').map(Number);
    return [`data/q${a >> 1}_${b >> 1}.webp`, [(a & 1) * 2048, (1 - (b & 1)) * 2048, 2048, 2048]];
  };
function photoStream(px, pz, eye) {
  if (!photos.size) return;
  const near = Math.max(1500, Math.min(2600, eye.y * 1.6));
  const want = [];
  for (const k of photos) {
    const [a, b] = k.split('_').map(Number),
      big = k[0] === 'o';
    let key = k,
      x,
      z,
      sz;
    if (big) {
      const [p, q] = k.slice(1).split('_').map(Number);
      x = GX + p * 5000 + 2500;
      z = -(GY + q * 5000 + 2500);
      sz = 5000;
    } else {
      x = GX + a * S + S / 2;
      z = -(GY + b * S + S / 2);
      sz = S;
    }
    const d = Math.max(0, Math.max(Math.abs(x - px), Math.abs(z - pz)) - sz / 2),
      lim = big ? (Q.early ? 2500 : Q.wide) : Q.early ? 700 : near,
      h = ptex.get(key);
    if (d < lim && !(eye.y > 3000 && !big)) {
      if (!h) want.push([big ? d - 9e4 : d, key, x, z, sz]);
    } else if (h && h.t && d > lim * 1.4 + 300) {
      scene.remove(h.m);
      h.m.material.dispose();
      h.m.geometry.dispose();
      h.t.dispose();
      ptex.delete(key);
      bind();
    }
  }
  want.sort((a, b) => a[0] - b[0]);
  while (pbusy < 2 && want.length) {
    const w = packed() ? hand() : null;
    if (packed() && !w) break;
    const [, k, x, z, sz] = want.shift();
    const h = {};
    ptex.set(k, h);
    pbusy++;
    const [url, crop] = photoFile(k);
    loadPhoto(url, crop, Q.photo < 2048 ? [Q.photo, Q.photo] : null, w)
      .then((t) => new Promise((ok) => later(() => ok((renderer.initTexture(t), t))))) // one a frame or so
      .then((t) => {
        h.t = t;
        h.rect = [x - sz / 2, z - sz / 2, sz];
        const g = new THREE.PlaneGeometry(sz, sz).rotateX(-Math.PI / 2);
        const m = (h.m = new THREE.Mesh(
          g,
          mat(
            X.FLAT_VS,
            GROUND_F,
            {
              uCell: v(new V3(x, z, 0)),
              tGround: v(null),
              uGr: noPh,
              tPhoto: v(t),
              uPh: v(new V4(...h.rect.slice(0, 2), 1 / sz, 1)),
            },
            NOTW,
          ),
        ));
        m.position.set(0, 0, 0);
        m.matrixAutoUpdate = false;
        m.geometry.boundingSphere = new THREE.Sphere(new V3(x, 0, z), sz * 0.72);
        m.renderOrder = k[0] === 'o' ? -8 : -7;
        scene.add(m);
        bind();
      })
      .catch((e) => console.error('photo', k, e))
      .finally(() => pbusy--);
  }
}
function bind() {
  for (const c of cells.values()) bindCell(c);
}
function bindCell(c) {
  const a = ptex.get(c.cx + '_' + c.cy),
    b = ptex.get('o' + (c.cx >> 2) + '_' + (c.cy >> 2)),
    h = a && a.t ? a : b && b.t ? b : null;
  c.photo(h && photos.has(c.cx + '_' + c.cy) ? h.t : null, h && h.rect);
}
export const rebind = bind;
// ground skips the river (stencil 1), water fills it
const NOTW = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, depthFunc: THREE.AlwaysDepth };

// ---- mirror for the river ----
// Is any water in sight? The card is asked each frame how much of the river's outline shows between the buildings, and answers a few
// frames later: without water in the picture the mirror, half of all the work along the river, is not drawn.
const probes = [];
let round = 0,
  wetAt = 0; // the last round that saw water
function probe(tops) {
  if (Q.keen) return;
  const m = mat(X.FLAT_VS, DEPTH, { uCell: ZERO }, { colorWrite: false, depthWrite: false, side: 2 }),
    gl = renderer.getContext();
  for (const g of tops) {
    const o = new THREE.Mesh(g, m);
    o.renderOrder = 1; // after everything solid
    o.matrixAutoUpdate = false;
    o.layers.set(2); // not in the mirror itself
    let q = null,
      asked = -1;
    o.onBeforeRender = () => {
      if (asked >= 0 && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
        if (gl.getQueryParameter(q, gl.QUERY_RESULT)) wetAt = Math.max(wetAt, asked);
        asked = -1;
      }
      if (asked >= 0) return;
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, (q ??= gl.createQuery()));
      o.open = true;
    };
    o.onAfterRender = () => {
      if (!o.open) return;
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
      o.open = false;
      asked = round;
    };
    scene.add(o);
    probes.push(o);
  }
  camera.layers.enable(2);
}
const dry = () => probes.length > 0 && round - wetAt > 12;
let mirror,
  fresh = false, // it shows this place
  turned = [],
  mcam = new THREE.PerspectiveCamera();
const RV = { tRefl: v(null), uRVP: v(new M4()), uRefl: v(0), uProj: v(1.3) },
  shores = [], // the outline of all water, by square
  banks = []; // river and canal walls, by square
export const WL = -1.6;
function drawMirror(focus, cut) {
  const e = camera.position;
  for (const b of banks) {
    const q = b.geometry.boundingSphere;
    b.visible = Math.hypot(q.center.x - e.x, e.y, q.center.z - e.z) < q.radius + 2000;
  }
  if (e.y < 30 !== low) {
    low = !low;
    lanes.forEach((f) => f());
  }
  // from low down, water far away is thinner than a line
  const far = Math.min(24000, 1500 + 800 * Math.sqrt(Math.max(2, e.y - WL)));
  for (const b of shores) {
    const q = b.geometry.boundingSphere;
    b.visible = Math.hypot(q.center.x - e.x, q.center.z - e.z) < q.radius + far;
  }
  for (const b of probes) {
    const q = b.geometry.boundingSphere;
    b.visible = Math.hypot(q.center.x - e.x, q.center.z - e.z) < q.radius + 5000;
  }
  updateRiver(e, waterNear(focus, e));
  round++;
  if (!Q.mirror || e.y > 1500 || !waterNear(focus, e) || dry()) {
    RV.uRefl.value = 0;
    fresh = false;
    return;
  }
  // slower machines draw it every other frame: the ripples hide that, and it is looked up from where it was drawn
  if (fresh && !cut && Q.tier < 2 && round & 1) return;
  fresh = true;
  RV.uRefl.value = 1;
  RV.uProj.value = camera.projectionMatrix.elements[5];
  mcam.projectionMatrix.copy(camera.projectionMatrix);
  mcam.matrixWorldAutoUpdate = false;
  mcam.matrixWorld.copy(camera.matrixWorld).premultiply(FLIP);
  mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
  RV.uRVP.value.multiplyMatrices(mcam.projectionMatrix, mcam.matrixWorldInverse);
  const hid = [];
  for (const o of scene.children)
    if (o.visible && o.renderOrder < 0) {
      o.visible = false;
      hid.push(o);
    }
  posed(mcam, true);
  mirrorTrees(true);
  // seen from below everything is turned inside out
  for (const { material: m, visible, renderOrder } of scene.children)
    if (visible && m && renderOrder >= 0 && m.side === 0) {
      m.side = 1;
      turned.push(m);
    }
  renderer.setRenderTarget(mirror);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(scene, mcam);
  for (const m of turned) m.side = 0;
  turned.length = 0;
  mirrorTrees(false);
  hid.forEach((o) => (o.visible = true));
  RV.tRefl.value = mirror.texture;
}
function posed(cam, mirror) {
  cone.setFromProjectionMatrix(conePV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const c of cells.values()) c.pose(mirror);
  for (const f of files.values()) f.sheets?.forEach((q) => q.pose());
  thinOut(camera.position, mirror);
}
// what wide water looks like: said by the city, or seen from space (index.json: 0 to 255 on screen), or else a blue green sea
const wide = () => {
  const seen = index.water?.map((q) => Math.max((q / 255) ** 2.2, 0.006));
  return new V3(...(CITY.water || seen || [0.022, 0.062, 0.068]));
};
// coarse map of where wide water is, in squares of 600 m, so the mirror is only drawn when it can be seen: listed in data/index.json,
// or else taken from the course of the river
const wet = new Set();
const waterNear = (f, e) => {
  for (const [x, z] of [
    [f.x, f.z],
    [(f.x + e.x) / 2, (f.z + e.z) / 2],
    [e.x, e.z],
  ])
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) if (wet.has(Math.round(x / 600) + a + ',' + (Math.round(z / 600) + b))) return true;
  return false;
};
// is there river within some 300 m of this square?
const byRiver = (c) => {
  const x = GX + c.cx * S,
    z = -(GY + c.cy * S),
    g = (q) => Math.round(q / 600);
  for (let a = g(x - 200); a <= g(x + S + 200); a++)
    for (let b = g(z - S - 200); b <= g(z + 200); b++) if (wet.has(a + ',' + b)) return true;
  return false;
};
export const setRiver = (P) => P.forEach((p) => wet.add(Math.round(p[0] / 600) + ',' + Math.round(-p[1] / 600)));

// ---- set-up ----
let T = {},
  P = {},
  hist = 0,
  first = true;
export const dbg = {
  get T() {
    return T;
  },
  get P() {
    return P;
  },
};
const pvp = new M4(),
  was = { eye: new V3(), look: new V3() },
  jit = new V2(),
  // the frame's own matrices, kept so that drawing leaves nothing to be cleared away
  vp = new M4(),
  ivp = new M4(),
  re = new M4(),
  spare = new M4(),
  pm = new M4(),
  look = new V3(),
  px = new V2(),
  opx = new V2(),
  nf = new V2(),
  FLIP = new M4().set(1, 0, 0, 0, 0, -1, 0, 2 * WL, 0, 0, 1, 0, 0, 0, 0, 1),
  ctx = { vp, pvp, ivp, re, px, opx, nf, pass };
const run = (stage, src) => {
  for (const p of hooks.pass[stage]) if (!p.on || p.on()) src = p.run(ctx, src) || src;
  return src;
};
export async function init(canvas, small) {
  // Right after a crash, or with many tabs open, a browser may refuse the first time and agree a moment later
  for (let i = 0; !renderer; i++)
    try {
      const powerPreference = i ? 'default' : 'high-performance';
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference, stencil: false, depth: false });
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  renderer.sortObjects = true;
  scene = new THREE.Scene();
  shadowScene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = shadowScene.matrixWorldAutoUpdate = true;
  camera = new THREE.PerspectiveCamera(42, 1, 1, 80000);
  camera.name = 'main';
  mcam.name = 'mirror';
  fsCam.name = 'screen';
  if (/[?&]stats\b/.test(location.search)) {
    stats = await import('./stats.js');
    stats.watch({ renderer, scenes: [scene, shadowScene] });
  }
  G.tNoise.value = noiseTex();
  initSky(small);
  // read late, so that the weather may itself lean on the engine
  weather = await import('./mod/weather.js').then((m) => m.now).catch(() => null);
  initTrees(
    { mat, add, kill, scene, shadowScene, renderer, loadTex, shadowsDirty, TFAR },
    matchMedia('(pointer:coarse)').matches,
  );
  initShadows();
  initShafts();
  // the sky is painted as soon as the light is set, and its program is a big one: wait for it without holding up the graphics card
  fsMesh.material = skyMat;
  renderer.setRenderTarget(skyLo);
  renderer.compile(fsScene, fsCam);
  renderer.setRenderTarget(null);
  while (renderer.properties.get(skyMat).currentProgram?.isReady() === false) await new Promise((r) => setTimeout(r, 50));
  setHour(hour);
  P.ao = post(X.AO_FS, {
    tD: v(0),
    tC: v(0),
    uPx: v(new V2()),
    uNF: v(new V2()),
    uPr: v(new V4()),
    uN: v(new V2(2, 4)),
    uFrame: G.uFrame,
    uEx: v(1),
  });
  P.aob = post(X.AOB_FS, { tA: v(0), uPx: v(new V2()) });
  P.fog = post(X.FOG_FS, {
    ...AIR,
    tC: v(0),
    tD: v(0),
    tA: v(0),
    tNoise: G.tNoise,
    uMoon: sky.uMoon,
    uTime: G.uTime,
    tSky: G.tSky,
    uR: v(new V3()),
    uU: v(new V3()),
    uF: v(new V3()),
    uCam: G.uCam,
    uSun: G.uSun,
    uSunCol: G.uSunCol,
    uPx: v(new V2()),
    uNF: v(new V2()),
    uNight: G.uNight,
  });
  P.taa = post(X.TAA_FS, {
    tC: v(0),
    tH: v(0),
    tD: v(0),
    tM: v(0),
    uRe: v(new M4()),
    uPx: v(new V2()),
    uJ: v(new V2()),
    uHx: v(new V2()),
    uUp: v(1),
    uN: v(0),
    uStill: v(0),
  });
  P.plain = post(X.PLAIN_FS, { tC: v(0), uEx: v(1) });
  for (const k in P) P[k].name = k;
  P.plain.last = true;
  initLights();
  index = await (await fetch(new URL('../data/index.json', import.meta.url).href)).json();
  for (const k of index.photo || []) photos.add(k);
  for (const k of index.syn || []) {
    photos.add(k);
    syn.add(k);
  }
  for (const k of index.quad || []) quad.add(k);
  for (const k of index.wet || []) wet.add(k);
  most = small || !Q.mirror ? 2 : Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
}
// ---- landmarks and the ordinary temples ----
const LMF = COMMON + LM_FS,
  LMD = DEPTH;
let lmM, lmD;
export function landmark(L) {
  const b = new Build();
  L.f(b);
  const g = b.geo();
  lmM ??= mat(LM_VS, LMF, {}, { side: 2 });
  lmD ??= mat(LM_VS, LMD, {}, { side: 2 });
  const o = thin(add(frugal(g), lmM, lmD, 0, 'landmark'));
  o.keen = 0.5; // few, and looked at closely: their crowns must not shift by even a pixel
  shadowsDirty();
  return o;
}
const RES = v(new V2(1, 1));
export const LHAZE = v(0); // how thick the air is, 0..1, for haloes; follows weather.now.haze
let lampM;
export function lamps(p, c, pa, ca) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pa || new THREE.BufferAttribute(p, 3));
  g.setAttribute('aL', ca || new THREE.BufferAttribute(c, 3));
  g.computeBoundingSphere();
  lampM ??= new THREE.ShaderMaterial({
    vertexShader: X.LAMP_VS,
    fragmentShader: X.LAMP_FS,
    uniforms: { uEye: G.uEye, uNight: G.uNight, uRain: G.uRain, uWet: G.uWet, uTime: G.uTime, uHaze: LHAZE, uRes: RES },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const m = new THREE.Points(g, lampM);
  m.matrixAutoUpdate = false;
  m.renderOrder = 5;
  scene.add(m);
  lampSet.push(m);
  return m;
}
const lampSet = [];
// far stand-ins, one set per 5 km file, hidden once the detailed tile is in. Four files are drawn together, to save calls
const quarters = new Map();
class Quarter {
  constructor(i, j) {
    const x = GX + i * 10000,
      z = -(GY + j * 10000);
    this.sets = [];
    this.u = { uCell: v(new V3(x, z, 10000)), tPhoto: noTex, uPh: noPh, uCnt: v(new V3()), uLod: LOD };
  }
  put(k, D) {
    const [i, j] = k.split('_').map(Number),
      [x, z] = fileXY(k),
      s = { D, on: true, box: new THREE.Box3().setFromCenterAndSize(new V3(x, 200, z), new V3(5400, 500, 5400)) };
    // places within the file become places within the four
    for (let q = 0; q < D.a.length; q += 4) {
      D.a[q] = D.a[q] / 2 + (i & 1) * 32767.5;
      D.a[q + 1] = D.a[q + 1] / 2 + (j & 1) * 32767.5;
    }
    this.sets.push(s);
    this.old = true;
    const show = (on) => {
      s.on = on;
      this.old = true;
    };
    return {
      a: {
        set visible(on) {
          show(on);
        },
      },
    };
  }
  build() {
    this.old = false;
    const L = this.sets.filter((s) => s.on),
      n = L.reduce((n, s) => n + s.D.a.length, 0),
      room = new THREE.Box3(),
      at = { aA: new Uint16Array(n), aB: new Uint16Array(n) };
    let i = 0;
    for (const { D, box } of L) {
      at.aA.set(D.a, i);
      at.aB.set(D.b, i);
      i += D.a.length;
      room.union(box);
    }
    this.o?.g.dispose();
    if (n) {
      const g = frugal(inst(boxG, at, n / 4, room.getBoundingSphere(new THREE.Sphere())), true);
      this.u.uCnt.value.setScalar(n / 4);
      this.o ??= add(g, mat(BOX_VS, FS, this.u), mat(BOX_VS, DEPTH, this.u), 0, 'far box');
      this.o.g = this.o.a.geometry = this.o.b.geometry = g;
    }
    if (this.o) this.o.a.visible = this.o.b.visible = n > 0;
  }
}
export function farSky(o) {
  for (const k in o) {
    const [x, z] = fileXY(k),
      [i, j] = k.split('_').map((q) => q >> 1),
      id = i + '_' + j;
    for (const f of hooks.data) f(o[k], x - 2500, z + 2500, 5000, k);
    if (!quarters.has(id)) quarters.set(id, new Quarter(i, j));
    farAdd(k, quarters.get(id).put(k, { a: o[k].a, b: o[k].b }));
    if (files.get(k)?.cells) far(k, false);
  }
  shadowsDirty();
}
// Roads of four files in one shape. The flat ones begin 6 km away: from near the ground they are not there
const lanes = [],
  none = [0, 0, 0, 0];
let low = false;
function farSheet(L, name, m, ro) {
  const all = joined(L.map((q) => q.D));
  if (name === 'far deck') {
    all.g.computeVertexNormals();
    all.g.setAttribute('normal', new THREE.BufferAttribute(...pack([all.g.attributes.normal.array, 3, false], 'normal')));
  }
  const runs = new Runs(all, m, ro, name),
    on = L.map(() => 1),
    lay = () => runs.lay(name === 'far road' && low ? none : on);
  lay();
  if (name === 'far road') lanes.push(lay);
  L.forEach(({ k }, i) =>
    farAdd(k, {
      a: {
        set visible(yes) {
          on[i] = +yes;
          lay();
        },
      },
    }),
  );
}
export function farRoads(o) {
  const u = { uCell: ZERO, uPh: noPh, tPhoto: noTex },
    fours = { g: new Map(), d: new Map() };
  for (const k in o)
    for (const s in fours) {
      const id = k.split('_').map((q) => q >> 1) + '';
      if (!o[k][s]) continue;
      if (!fours[s].has(id)) fours[s].set(id, []);
      fours[s].get(id).push({ k, D: { ...o[k][s], n: null } });
    }
  const road = mat(X.ROAD_VS, ROAD_F, u, ROADO),
    deck = mat(X.DECK_VS, DECK_F, u, { side: 2 });
  for (const L of fours.g.values()) farSheet(L, 'far road', road, -5);
  for (const L of fours.d.values()) farSheet(L, 'far deck', deck, 0);
  for (const k in o) if (files.get(k)?.cells) far(k, false);
}
const soils = [];
// sharper pictures for the same ground
export function reground(list) {
  list.forEach((t, i) => {
    if (!t || !soils[i]) return;
    const u = soils[i].material.uniforms.tGround,
      old = u.value;
    renderer.initTexture(t);
    u.value = t;
    old?.dispose();
  });
}
// what the ground looks like where there is no picture of it
const earth = () => {
  const t = new THREE.DataTexture(new Uint8Array([112, 110, 98, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
export function ground(list) {
  for (const [picture, x, z, w, h, ro] of list) {
    if (!picture && ro) continue;
    const t = picture || earth();
    // cut into squares: a single 100 km triangle underfoot loses its depth at some camera angles and hides everything below the horizon
    const g = new THREE.PlaneGeometry(w + (ro ? 0 : 120000), h + (ro ? 0 : 120000), 40, 40).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(
      g,
      mat(
        X.FLAT_VS,
        GROUND_F,
        {
          uCell: v(new V3(x + w / 2, z + h / 2, 0)),
          tGround: v(t),
          uGr: v(new V4(x, z, 1 / w, 1 / h)),
          tPhoto: v(null),
          uPh: noPh,
        },
        NOTW,
      ),
    );
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = -10 + ro;
    scene.add(m);
    soils.push(m);
  }
}
export function water({ top, bank, quay }) {
  const inW = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, side: 2 },
    mm = mat(
      X.FLAT_VS,
      DEPTH,
      { uCell: ZERO },
      {
        colorWrite: false,
        depthWrite: false,
        depthTest: false,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilZPass: THREE.ReplaceStencilOp,
        stencilZFail: THREE.ReplaceStencilOp,
        side: 2,
      },
    ),
    bm = mat(X.BANK_VS, COMMON + X.BANK_FS, {}, inW),
    put = (g, m, ro) => {
      const o = new THREE.Mesh(g, m);
      o.renderOrder = ro;
      o.matrixAutoUpdate = false;
      scene.add(o);
      return o;
    },
    geo = (q) => {
      const g = plain(q, null);
      if (q.u) g.setAttribute('aU', new THREE.BufferAttribute(q.u, 1));
      g.computeBoundingSphere();
      return frugal(g);
    },
    tops = top.map(geo);
  for (const g of tops) shores.push(put(g, mm, -20));
  probe(tops);
  for (const q of bank) banks.push(put(geo(q), bm, -6));
  for (const b of banks) b.name = 'bank';
  const big = put(
    new THREE.PlaneGeometry(160000, 160000, 40, 40).rotateX(-Math.PI / 2).translate(0, WL, 0),
    mat(
      X.FLAT_VS,
      COMMON + X.WATER_FS,
      { uCell: ZERO, uOpen: v(wide()), ...RV, ...RIVER },
      { ...inW, depthFunc: THREE.AlwaysDepth },
    ),
    -6.5,
  );
  big.frustumCulled = false;
  initRiver(tops, quay);
}
export function resize(w, h) {
  const W = Math.max(2, Math.round(w * Q.scale)),
    H = Math.max(2, Math.round(h * Q.scale)),
    up = Q.out > Q.scale * 1.05,
    OW = up ? Math.round(w * Q.out) : W,
    OH = up ? Math.round(h * Q.out) : H;
  renderer.setPixelRatio(1);
  renderer.setSize(OW, OH, false);
  camera.aspect = w / h;
  for (const k in T) T[k].dispose?.();
  T.w = W;
  T.h = H;
  T.ow = OW;
  T.oh = OH;
  RES.value.set(W, H);
  const dt = new THREE.DepthTexture(W, H, THREE.UnsignedInt248Type);
  dt.format = THREE.DepthStencilFormat;
  dt.minFilter = dt.magFilter = THREE.NearestFilter;
  T.main = rt(W, H, { depthBuffer: true, stencilBuffer: true, depthTexture: dt });
  T.fog = rt(W, H);
  T.a = rt(OW, OH);
  T.b = rt(OW, OH);
  const w2 = Math.ceil(W / 2),
    h2 = Math.ceil(H / 2);
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  T.ao0 = rt(w2, h2, near);
  T.ao = rt(w2, h2, near);
  for (const f of hooks.resize) f(W, H, rt, OW, OH);
  mirror?.dispose();
  fresh = false;
  mirror = rt(w2, h2, { depthBuffer: true });
  first = true;
}
const HAL = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};
export let moved = 0;
// What stands between the finished scene and the screen. js/mod/lens.js fits the film camera here.
export const camlens = { finish: null };
export function frame(dt, focus, dist) {
  const e = camera.position,
    U = G;
  U.uTime.value += dt;
  U.uFrame.value++;
  U.uCam.value.copy(e);
  U.uEye.value.copy(e);
  sheetFrom(e);
  renderer.info.reset();
  stats?.tick();
  camera.near = Math.max(camera.userData.minNear ?? 0.5, Math.min(30, Math.min(e.y, dist) * 0.06));
  camera.far = 90000;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  lookRound();
  showTemples(e, T.h);
  skyStep(dt);
  vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let mv = 0;
  for (let i = 0; i < 16; i++) mv += Math.abs(vp.elements[i] - pvp.elements[i]);
  moved = mv;
  // the view has jumped rather than travelled: nothing remembered from the last frame is of use
  camera.getWorldDirection(look);
  const cut = first || e.distanceTo(was.eye) > Math.max(40, dist * 0.5) || look.dot(was.look) < 0.8;
  was.eye.copy(e);
  was.look.copy(look);
  const nsh = shadows(focus, dist, dt, (cut && !first) || dt < 0.002);
  for (const m of lampSet) m.visible = G.uNight.value > 0.02;
  drawMirror(focus, cut || Q.keen);
  const up = T.ow / T.w,
    n = Q.taa ? (U.uFrame.value % (up > 1 ? 32 : 16)) + 1 : 0;
  pm.copy(camera.projectionMatrix);
  jit.set(n ? HAL(n, 2) - 0.5 : 0, n ? HAL(n, 3) - 0.5 : 0); // in pixels
  camera.projectionMatrix.elements[8] += (jit.x * 2) / T.w;
  camera.projectionMatrix.elements[9] += (jit.y * 2) / T.h;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  ivp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
  posed(camera, false);
  renderer.setRenderTarget(T.main);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.render(scene, camera);
  stat.calls = renderer.info.render.calls;
  stat.tris = renderer.info.render.triangles;
  px.set(1 / T.w, 1 / T.h);
  opx.set(1 / T.ow, 1 / T.oh);
  nf.set(camera.near, camera.far);
  const D = T.main.depthTexture,
    ty = Math.tan((camera.fov * Math.PI) / 360);
  let u = P.ao.uniforms;
  u.tD.value = D;
  u.uPx.value.copy(px);
  u.uNF.value.copy(nf);
  u.uPr.value.set(ty * camera.aspect, ty, 0, 0);
  u.tC.value = T.main.texture;
  u.uEx.value = exposure;
  u.uN.value.set(2, Q.near < 2000 ? 3 : 4);
  pass(P.ao, T.ao0);
  u = P.aob.uniforms;
  u.tA.value = T.ao0.texture;
  u.uPx.value.set(1 / T.ao.width, 1 / T.ao.height);
  pass(P.aob, T.ao);
  // re: from this frame's picture to where the same point stood in the last one. Built here in double precision.
  spare.copy(vp).invert();
  re.copy(cut ? vp : pvp).multiply(spare);
  Object.assign(ctx, { T, D, ty, dt, dist, cut, camera, renderer, first, exposure, moved: mv, over: undefined });
  u = P.fog.uniforms;
  u.tC.value = run('lit', T.main).texture;
  u.tD.value = D;
  u.tA.value = T.ao.texture;
  {
    const e = camera.matrixWorld.elements;
    u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(ty * camera.aspect);
    u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(ty);
    u.uF.value.set(-e[8], -e[9], -e[10]);
  }
  u.uPx.value.copy(px);
  u.uNF.value.copy(nf);
  pass(P.fog, T.fog);
  let cur = run('fogged', T.fog);
  if (Q.taa) {
    const a = hist ? T.a : T.b,
      b = hist ? T.b : T.a;
    hist ^= 1;
    u = P.taa.uniforms;
    u.tC.value = cur.texture;
    u.tH.value = a.texture;
    u.tD.value = D;
    u.tM.value = T.main.texture;
    u.uRe.value.copy(re);
    u.uPx.value.copy(px);
    u.uJ.value.copy(jit);
    u.uHx.value.copy(opx);
    u.uUp.value = up;
    u.uStill.value = mv < 1e-5 ? 1 : 0;
    u.uN.value = cut ? 0 : mv < 1e-5 ? 22 : 9;
    pass(P.taa, b);
    cur = b;
  }
  cur = run('resolved', cur);
  first = false;
  pvp.copy(vp);
  camera.projectionMatrix.copy(pm);
  camera.projectionMatrixInverse.copy(pm).invert();
  if (camlens.finish) camlens.finish(ctx, cur);
  else {
    P.plain.uniforms.tC.value = cur.texture;
    P.plain.uniforms.uEx.value = exposure;
    pass(P.plain, null);
  }
  return nsh;
}
