// The film camera: autofocus and depth of field, shutter blur, bloom and halation, eye adaptation, and a grade that
// follows the hour and the weather. It takes over the frame after antialiasing (see camlens in engine.js).
//
//   preset('film')            everything on, the default        preset('clean')   sharp and plain, for reading the city
//   set({ dof: 0.5, grain: 0 })                                 any of the amounts in `settings`; 1 is the design value
//   focusOn(120)              lock focus at 120 m; focusOn(null) gives it back to the autofocus
//
// Things that move by themselves (cars, people, birds) should pass their material through moving(), from engine.js:
// the antialiasing then gives them a short memory and they leave no trail.
import * as THREE from 'three';
import * as E from '../engine.js';
import * as X from '../shade/post.js';
import { hooks } from '../hooks.js';

export const presets = {
  film: { dof: 1, motion: 1, bloom: 1, halation: 1, streak: 1, grain: 1, vignette: 1, fringe: 1, soft: 1, grade: 1, adapt: 1 },
  clean: {
    dof: 0,
    motion: 0,
    bloom: 0.5,
    halation: 0,
    streak: 0,
    grain: 0,
    vignette: 0.25,
    fringe: 0,
    soft: 0,
    grade: 0.45,
    adapt: 0.7,
  },
};
export const settings = { ...presets.film, focus: null, tier: null }; // focus in metres or null; tier 0..2 or null for automatic
export let current = 'film';
export function set(o) {
  Object.assign(settings, o);
}
export function preset(name) {
  if (!presets[name]) return;
  current = name;
  set(presets[name]);
}
export const focusOn = (metres) => set({ focus: metres });

// ---- looks ----
// ev: stops over the engine's exposure. con: contrast. pow: weight of the middle tones. sat, warm: saturation, and that of
// warm lights, which stay rich when the rest goes grey. white: colour of the light. lift: deepest black. shade, high: tint
// of shadows and highlights. bloom: share of light the glass scatters, wide: how far. key: the brightness the eye seeks.
const NEUTRAL = {
  ev: 0.15,
  con: 1.02,
  pow: 1.15,
  sat: 1.25,
  warm: 1.25,
  white: [1, 1, 1],
  lift: [0.004, 0.004, 0.005],
  shade: [1, 1, 1],
  high: [1, 1, 1],
  bloom: 0.04,
  wide: 0.5,
  halo: 0.02,
  streak: 0.01,
  grain: 0.02,
  open: 1,
  key: 0.2,
};
export const LOOKS = {
  noon: {
    ev: 0.62,
    con: 1.17,
    pow: 1.12,
    sat: 1.22,
    warm: 1.12,
    white: [1, 1.005, 0.985],
    lift: [0.006, 0.008, 0.012],
    shade: [0.92, 1, 1.08],
    high: [1.015, 1, 0.98],
    bloom: 0.045,
    wide: 0.45,
    grain: 0.016,
    open: 0.7,
    key: 0.3,
  },
  golden: {
    ev: 0.25,
    con: 1.2,
    pow: 1.16,
    sat: 1.3,
    warm: 1.38,
    white: [1.06, 0.985, 0.925],
    lift: [0.016, 0.017, 0.024],
    shade: [0.9, 0.98, 1.12],
    high: [1.035, 1, 0.95],
    bloom: 0.065,
    wide: 0.6,
    halo: 0.03,
    grain: 0.02,
    open: 1,
    key: 0.26,
  },
  blue: {
    ev: 0.35,
    con: 1.2,
    pow: 1.18,
    sat: 0.95,
    warm: 1.5,
    white: [0.95, 1.02, 1.03],
    lift: [0.01, 0.014, 0.022],
    shade: [0.86, 1, 1.09],
    high: [1.06, 1, 0.9],
    bloom: 0.1,
    wide: 0.45,
    halo: 0.05,
    streak: 0.03,
    grain: 0.026,
    open: 1.25,
    key: 0.17,
  },
  night: {
    ev: 0.42,
    con: 1.18,
    pow: 1.2,
    sat: 1.1,
    warm: 1.55,
    white: [1, 1, 1],
    lift: [0.013, 0.018, 0.026],
    shade: [0.77, 0.98, 1.17],
    high: [1.05, 1, 0.91],
    bloom: 0.12,
    wide: 0.42,
    halo: 0.06,
    streak: 0.04,
    grain: 0.03,
    open: 1.35,
    key: 0.17,
  },
  haze: {
    ev: 0.1,
    con: 0.95,
    pow: 1.08,
    sat: 0.95,
    warm: 1.25,
    white: [1.03, 1, 0.95],
    lift: [0.045, 0.046, 0.05],
    shade: [0.95, 0.99, 1.06],
    high: [1.02, 1, 0.96],
    bloom: 0.14,
    wide: 0.75,
    grain: 0.024,
    key: 0.18,
  },
  rainDay: {
    ev: 0.1,
    con: 1.16,
    pow: 1.12,
    sat: 0.66,
    warm: 1.35,
    white: [0.96, 1.01, 1.03],
    lift: [0.024, 0.029, 0.035],
    shade: [0.88, 1, 1.08],
    high: [0.99, 1, 1.01],
    bloom: 0.12,
    wide: 0.55,
    halo: 0.05,
    streak: 0.02,
    grain: 0.03,
    open: 1.35,
    key: 0.17,
  },
  rainNight: {
    ev: -0.3,
    con: 1.32,
    pow: 1.16,
    sat: 1.08,
    warm: 1.5,
    white: [1, 1.005, 0.985],
    lift: [0.004, 0.006, 0.01],
    shade: [0.88, 1.01, 1.05],
    high: [1.05, 1, 0.92],
    bloom: 0.17,
    wide: 0.55,
    halo: 0.08,
    streak: 0.04,
    grain: 0.034,
    open: 1.4,
    key: 0.12,
  },
};
for (const k in LOOKS) LOOKS[k] = { ...NEUTRAL, ...LOOKS[k] };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  step = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  lerp = (a, b, t) => a + (b - a) * t;
export const look = JSON.parse(JSON.stringify(NEUTRAL)); // the mix in force now
let weather = null;
function mixLook() {
  const e = (Math.asin(clamp(E.sky.uSun.value.y, -1, 1)) * 180) / Math.PI,
    now = weather?.now ?? { rain: 0, haze: 0 },
    wet = clamp((now.rain || 0) * 2),
    dim = (now.haze || 0) * (1 - wet) * 0.75,
    dry = (1 - wet) * (1 - dim),
    day = step(-7, 3, e),
    up = step(7, 28, e),
    low = step(-2, 1.5, e),
    dusk = step(-10, -5, e);
  const w = {
    noon: up * dry,
    golden: low * (1 - up) * dry,
    blue: dusk * (1 - low) * dry,
    night: (1 - dusk) * dry,
    haze: dim,
    rainDay: day * wet,
    rainNight: (1 - day) * wet,
  };
  for (const k in NEUTRAL) {
    const g = settings.grade;
    if (Array.isArray(NEUTRAL[k]))
      for (let i = 0; i < 3; i++) {
        let s = 0;
        for (const n in w) s += w[n] * LOOKS[n][k][i];
        look[k][i] = lerp(NEUTRAL[k][i], s, g);
      }
    else {
      let s = 0;
      for (const n in w) s += w[n] * LOOKS[n][k];
      look[k] = lerp(NEUTRAL[k], s, k === 'ev' || k === 'key' ? 1 : g);
    }
  }
}

// ---- passes ----
const v = (x) => ({ value: x }),
  V2 = THREE.Vector2,
  V3 = THREE.Vector3,
  V4 = THREE.Vector4;
const P = {},
  T = {};
let grainTex,
  flip = 0,
  fresh = true, // the targets are new and hold nothing yet
  born = false, // no frame has been shown yet
  settle = 0; // frames left in which exposure and focus may jump, after a cut
const LEVELS = 7;
export const cost = { passes: 0, screens: 0, taps: 0 }; // full-screen passes, their area in screens, texture reads per screen pixel
function draw(m, target, ctx, taps) {
  const a = target ? (target.width * target.height) / (ctx.T.ow * ctx.T.oh) : 1;
  cost.passes++;
  cost.screens += a;
  cost.taps += a * taps;
  ctx.pass(m, target);
}
// soft-edged grain: normal noise, slightly blurred, the three layers partly in step like the dyes of a film
function makeGrain() {
  const N = 256,
    a = new Float32Array(N * N * 3),
    o = new Uint8Array(N * N * 4);
  let s = 12345;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < a.length; i++) a[i] = r() + r() + r() - 1.5;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      for (let c = 0; c < 3; c++) {
        const at = (i, j) => a[(((y + j) & 255) * N + ((x + i) & 255)) * 3 + c];
        const q = at(0, 0) * 0.62 + (at(1, 0) + at(-1, 0) + at(0, 1) + at(0, -1)) * 0.22;
        o[(y * N + x) * 4 + c] = clamp(127.5 + q * 82, 0, 255);
      }
  const t = new THREE.DataTexture(o, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
function build() {
  const { post, G } = E,
    px = () => v(new V2());
  grainTex = makeGrain();
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  T.m0 = E.rt(1, 1, near);
  T.m1 = E.rt(1, 1, near);
  P.meter = post(X.METER_FS, { tD: v(0), uNF: px(), tB: v(0), tP: v(0), uK: v(new V4()), uE: v(new V4()) });
  P.motion = post(X.MOTION_FS, { tC: v(0), tD: v(0), uRe: v(new THREE.Matrix4()), uS: v(0), uFrame: G.uFrame, uAsp: v(1) });
  P.coc = post(X.COC_FS, { tC: v(0), tD: v(0), tM: v(0), uNF: px(), uDof: v(new V3()), uPx: px() });
  P.reach = post(X.REACH_FS, { tC: v(0), uPx: px() });
  P.gather = post(X.GATHER_FS, {
    tC: v(0),
    tN: v(0),
    uPx: px(),
    uLamp: v(new V3()),
    uTaps: v(24),
    uAsp: v(1),
    uCat: v(0.5),
    uShare: v(0.4),
  });
  P.fill = post(X.FILL_FS, { tC: v(0), uPx: px(), uR: v(1) });
  P.down = post(X.DOWN_FS, { tC: v(0), tF: v(0), uPx: px(), uT: v(new V3()) });
  P.up = post(X.UP_FS, { tC: v(0), tB: v(0), uPx: px(), uW: v(new V4()) });
  P.streak = post(X.STREAK_FS, { tC: v(0), uS: v(new V3()) });
  P.out = post(X.OUT_FS, {
    tC: v(0),
    tD: v(0),
    tM: v(0),
    tF: v(0),
    tB: v(0),
    tS: v(0),
    tG: v(grainTex),
    uNF: px(),
    uDof: v(new V3()),
    uPx: px(),
    uGlass: v(new V4()),
    uGlow: v(new V4()),
    uTone: v(new V4()),
    uWhite: v(new V3()),
    uPow: v(1),
    uLift: v(new V3()),
    uShade: v(new V3()),
    uHigh: v(new V3()),
    uRnd: v(new V4()),
    uAsp: v(1),
    uSoft: v(0),
    tO: v(0),
    uOver: v(0),
  });
  P.out.last = true; // this one goes to the screen, see prepare() in js/engine.js
  for (const k in P) P[k].name = k;
}
function targets(iw, ih, rt, w = iw, h = ih) {
  for (const k in T) if (k[0] !== 'm') T[k].dispose();
  const f = (a, b) => E.rt(Math.max(2, Math.ceil(w / a)), Math.max(2, Math.ceil(h / b)));
  T.move = tier() ? f(1, 1) : f(w, h);
  T.coc = f(2, 2);
  T.reach = f(32, 32);
  T.gather = f(2, 2);
  T.fill = f(2, 2);
  for (let i = 0; i < LEVELS; i++) {
    T['d' + i] = f(2 << i, 2 << i);
    if (i < LEVELS - 1) T['u' + i] = f(2 << i, 2 << i);
  }
  // Other passes read last frame's glow as ctx.T.u0 (half size) and ctx.T.u1 (quarter size): the scene's light, linear, blurred
  // over a wide area and averaged, with the strong lights alone in alpha.
  Object.assign(E.dbg.T, { u0: T.u0, u1: T.u1 });
  T.s0 = f(16, 4);
  T.s1 = f(16, 4);
  fresh = true;
}
const tier = () => settings.tier ?? E.Q.tier; // 0: phones and struggling machines

// ---- one frame ----
function finish(ctx, cur) {
  const { D, opx: px, nf, dt } = ctx,
    h = ctx.T.oh,
    q = tier(),
    s = settings,
    asp = ctx.camera.aspect;
  mixLook();
  cost.passes = cost.screens = cost.taps = 0;
  // A new window size is not a cut: the meter lives through it and only skips the frame in which there is no glow to read.
  settle = !born || (ctx.cut && !ctx.first) ? 4 : Math.max(settle - 1, 0);
  const ex = ctx.exposure * 2 ** look.ev;

  // meter: last frame's glow for the light, this frame's depth for the focus
  const was = flip ? T.m1 : T.m0,
    meter = flip ? T.m0 : T.m1,
    want = clamp(s.focus ?? ctx.dist, 1, 30000);
  flip ^= 1;
  let u = P.meter.uniforms;
  u.tD.value = D;
  u.uNF.value.copy(nf);
  u.tB.value = T.d4.texture;
  u.tP.value = was.texture;
  // The eye is slow (and slower into the dark than out of it, see METER_FS), the focus puller quick. Right after a cut the
  // glow still shows the old view, so exposure waits one frame and then goes straight to its place.
  const still = settle || !dt;
  u.uK.value.set(
    fresh || settle === 4 ? 0 : still ? 0.85 : 1 - Math.exp(-dt / 2.2),
    still ? 1 : 1 - Math.exp(-dt / 0.45),
    want,
    s.focus ? 1 : 0,
  );
  u.uE.value.set(ex, look.key, 0.35 * s.adapt, 0.7);
  draw(P.meter, meter, ctx, 0);

  if (s.motion > 0 && q > 0 && T.move.height === h && dt > 0 && !ctx.cut && ctx.moved > 1e-5) {
    u = P.motion.uniforms;
    u.tC.value = cur.texture;
    u.tD.value = D;
    u.uRe.value.copy(ctx.re);
    u.uS.value = Math.min(1.5, 1 / 48 / dt) * s.motion; // a shutter open for half of a 24th of a second
    u.uAsp.value = asp;
    draw(P.motion, T.move, ctx, 18);
    cur = T.move;
  }

  // The lens opens at night and in rain, and closes at noon. Lamps behind the subject always open into small discs.
  // Surfaces go soft only when the camera is low and close; from a rooftop the same blur would make a toy of the city.
  const f = want,
    low = (1 - step(20, 110, f)) * (1 - step(8, 45, ctx.camera.position.y)),
    far = clamp(0.0042 * (60 / f) ** 0.36, 0, 0.007) * (1 - step(2500, 9000, f)) * look.open * s.dof,
    near = far * lerp(0.35, 0.6, low),
    share = lerp(0.3, 0.65, low),
    dof = q > 0 && far * h > 0.7;
  if (dof) {
    u = P.coc.uniforms;
    u.tC.value = cur.texture;
    u.tD.value = D;
    u.tM.value = meter.texture;
    u.uNF.value.copy(nf);
    u.uPx.value.copy(px);
    u.uDof.value.set(far, near, share);
    draw(P.coc, T.coc, ctx, 9);
    u = P.reach.uniforms;
    u.tC.value = T.coc.texture;
    u.uPx.value.set(1 / T.coc.width, 1 / T.coc.height);
    draw(P.reach, T.reach, ctx, 64);
    const R = far * h * 0.75,
      taps = Math.min(q > 1 ? 44 : 20, R < 2.5 ? 16 : R < 4.5 ? 26 : 44);
    u = P.gather.uniforms;
    u.tC.value = T.coc.texture;
    u.tN.value = T.reach.texture;
    u.uPx.value.copy(P.reach.uniforms.uPx.value);
    u.uLamp.value.set(1.3 / ex, 3.5 / ex, 1.6);
    u.uShare.value = share;
    u.uTaps.value = taps;
    u.uAsp.value = asp;
    draw(P.gather, T.gather, ctx, taps + 2);
    u = P.fill.uniforms;
    u.tC.value = T.gather.texture;
    u.uPx.value.copy(P.reach.uniforms.uPx.value);
    u.uR.value = clamp((R / Math.sqrt(taps)) * 0.9, 0.55, 1.2);
    draw(P.fill, T.fill, ctx, 9);
  }

  // bloom: every size keeps its share, so the picture gains no light, it only spreads
  const L = q ? LEVELS : h > 1100 ? 6 : 5;
  u = P.down.uniforms;
  for (let i = 0; i < L; i++) {
    const a = i ? T['d' + (i - 1)] : cur;
    u.tC.value = a.texture;
    u.tF.value = T.fill.texture;
    u.uPx.value.set(1 / a.width, 1 / a.height);
    u.uT.value.set(i ? 0 : 1.6 / ex, 6 / ex, dof ? 1 : 0);
    draw(P.down, T['d' + i], ctx, i || !dof ? 5 : 10);
  }
  let src = T['d' + (L - 1)],
    W = 0,
    H = 0;
  const wide = (i) => 0.12 + Math.exp(-(((i - look.wide * (L - 1)) / 1.9) ** 2)),
    tight = (i) => [0.3, 1, 0.9, 0.3][i] ?? 0;
  W = wide(L - 1);
  u = P.up.uniforms;
  for (let i = L - 2; i >= 0; i--) {
    const a = wide(i),
      b = tight(i);
    u.tC.value = T['d' + i].texture;
    u.tB.value = src.texture;
    u.uPx.value.set(1 / src.width, 1 / src.height);
    u.uW.value.set(a / (a + W), W / (a + W), b / Math.max(b + H, 1e-6), H / Math.max(b + H, 1e-6));
    W += a;
    H += b;
    draw(P.up, T['u' + i], ctx, 9);
    src = T['u' + i];
  }
  const streak = look.streak * s.streak * (q ? 1 : 0);
  if (streak > 0.001) {
    u = P.streak.uniforms;
    u.tC.value = T.d1.texture;
    u.uS.value.set(1 / T.s0.width, 5 / ex, 0.3);
    draw(P.streak, T.s0, ctx, 13);
    u.tC.value = T.s0.texture;
    u.uS.value.set(5.5 / T.s0.width, 0, 0.5);
    draw(P.streak, T.s1, ctx, 13);
  }

  u = P.out.uniforms;
  u.tC.value = cur.texture;
  u.tD.value = D;
  u.tM.value = meter.texture;
  u.tF.value = T.fill.texture;
  u.tB.value = src.texture;
  u.tS.value = T.s1.texture;
  u.uNF.value.copy(nf);
  u.uPx.value.copy(px);
  u.uDof.value.copy(P.coc.uniforms.uDof.value);
  u.uSoft.value = dof ? 1 : 0;
  // whatever hangs in front of the city without being in its depth: rain, the bird
  u.tO.value = ctx.over;
  u.uOver.value = ctx.over ? 1 : 0;
  u.uAsp.value = asp;
  // From high up the air between greys everything: print it harder and crisper, as aerial photographers do.
  const high = step(1000, 4500, ctx.dist);
  u.uGlass.value.set(0.0011 * s.fringe, 0.5 * s.soft * (1 - 0.6 * high), 0.3 - 0.08 * s.soft + 0.25 * high + (ctx.T.oh > ctx.T.h ? 0.18 : 0), 0.2 * s.vignette);
  u.uGlow.value.set(look.bloom * s.bloom * (1 - 0.5 * high), look.halo * s.halation, streak, look.grain * s.grain);
  u.uTone.value.set(ex, look.con + 0.2 * high * lerp(0.6, 1, s.grade), look.sat, look.warm);
  u.uPow.value = look.pow;
  u.uWhite.value.fromArray(look.white);
  u.uLift.value.fromArray(look.lift);
  u.uShade.value.fromArray(look.shade);
  u.uHigh.value.fromArray(look.high);
  // grain is a property of the film, not of the screen: the same size against the picture at any resolution
  const g = 1 / (256 * Math.max(1, h / 900));
  u.uRnd.value.set(Math.random(), Math.random(), g, g);
  draw(P.out, null, ctx, 9 + (s.fringe ? 2 : 0) + (dof ? 3 : 0) + (s.grain ? 1 : 0));
  fresh = false;
  born = true;
}

// what the camera has settled on, for a readout or a test (reads back from the graphics card: not for every frame)
export function reading() {
  const b = new Uint16Array(4);
  E.renderer.readRenderTargetPixels(flip ? T.m1 : T.m0, 0, 0, 1, 1, b);
  const h = THREE.DataUtils.fromHalfFloat;
  return { stops: +h(b[0]).toFixed(3), focus: +(2 ** h(b[1])).toFixed(1), ...cost };
}

export async function init() {
  const k = new URLSearchParams(location.search).get('lens');
  if (presets[k]) preset(k);
  weather = await import('./weather.js').catch(() => null);
  build();
  targets(E.dbg.T.ow, E.dbg.T.oh);
  hooks.resize.push(targets);
  E.camlens.finish = finish;
  E.camlens.over = true;
}
