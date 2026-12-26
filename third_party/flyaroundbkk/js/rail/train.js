// The trains: four cars, seen through and through when near, painted when far. They keep a timetable worked out once from the line itself:
// speed limited by curves, steady acceleration and braking, twenty seconds at every stop, one train every two and a half minutes.
import * as THREE from 'three';
import { mat, scene } from '../engine.js';
import { COMMON } from '../shade/common.js';
import { tracks, Track, STATIONS } from './line.js';
import { BEYOND } from './data.js';
import { Shape, uniforms, CLEAR } from './shape.js';
import { RAIL_LIB } from './shade.js';
import { figure, moving, DRESS } from './folk.js';
import { UV } from './sheet.js';

// ---- the cars ----
const C = { side: 30, roof: 31, nose: 32, person: 33, inside: 34, under: 35, lens: 36, led: 37, gear: 38, fold: 39 };
const END = 10.65,
  W = 1.56,
  FLOOR = 1.05,
  local = (u, v, h) => [u, v, h];
// outline from the skirt on the left over the roof to the skirt on the right
const OUT = [
    [W - 0.12, 0.62],
    [W - 0.02, 0.98],
    [W, 1.5],
    [W - 0.03, 2.9],
    [W - 0.1, 3.25],
    [W - 0.3, 3.55],
    [W - 0.66, 3.74],
    [0.4, 3.83],
  ],
  RIM = [...OUT, ...OUT.map(([v, h]) => [-v, h]).reverse()];
const halfAt = (h) => {
  for (let i = 0; i + 1 < OUT.length; i++)
    if (h <= OUT[i + 1][1])
      return OUT[i][0] + ((OUT[i + 1][0] - OUT[i][0]) * Math.max(0, h - OUT[i][1])) / (OUT[i + 1][1] - OUT[i][1]);
  return 0.4;
};
// how far forward the front reaches at height h, v off the middle: upright bumper, raked screen, rounded in plan
const front = (h, v) =>
  END + 0.02 - 0.5 * Math.abs(v / W) ** 2.6 - (h > 1.35 ? 0.15 * (h - 1.35) + 0.2 * (h - 1.35) ** 2 : 0.12 * (1.35 - h));
function car(cab, near) {
  const B = new Shape(),
    seed = near ? 1 : 0;
  // shell
  for (let i = 0; i + 1 < RIM.length; i++) {
    const [v0, h0] = RIM[i],
      [v1, h1] = RIM[i + 1],
      f = (v, h) => (cab ? front(h, v) : END),
      steep = Math.min(h0, h1) < 3.3;
    B.ink(steep ? C.side : C.roof, 0xffffff, 0, seed);
    B.quad(
      [-END, v0, h0],
      [f(v0, h0), v0, h0],
      [f(v1, h1), v1, h1],
      [-END, v1, h1],
      steep
        ? [
            [-END, h0],
            [f(v0, h0), h0],
            [f(v1, h1), h1],
            [-END, h1],
          ]
        : [
            [-END, v0],
            [f(v0, h0), v0],
            [f(v1, h1), v1],
            [-END, v1],
          ],
    );
  }
  const wall = (u, li) => {
    // flat end with a gangway
    const o = B.at;
    B.ink(C.under, 0x5a6165, li);
    for (const [v, h] of RIM) B.put([u, v, h], [Math.sign(u), 0, 0], v, h);
    for (let i = 1; i + 1 < RIM.length; i++) B.i.push(o, o + i, o + i + 1);
  };
  wall(-END, 0);
  B.ink(C.fold, 0x24282a).box(local, -END - 0.24, -END, -0.62, 0.62, 0.95, 3.1, 'U');
  if (!cab) {
    wall(END, 0);
    B.ink(C.fold, 0x24282a).box(local, END, END + 0.24, -0.62, 0.62, 0.95, 3.1, 'u');
  } else {
    const H = [0.62, 0.98, 1.2, 1.42, 1.9, 2.4, 2.9, 3.25, 3.55, 3.74, 3.83],
      n = near ? 8 : 4;
    B.ink(C.nose, 0xffffff, 0, seed);
    const o = B.at;
    for (const h of H)
      for (let j = 0; j <= n; j++) {
        const q = (j / n) * 2 - 1,
          v = q * halfAt(h),
          e = 0.02,
          a = [front(h, v), v, h],
          dv = (front(h, v + e) - front(h, v - e)) / (2 * e),
          dh = (front(h + e, v) - front(h - e, v)) / (2 * e),
          l = Math.hypot(1, dv, dh);
        B.put(a, [1 / l, -dv / l, -dh / l], v, h);
      }
    for (let r = 0; r + 1 < H.length; r++)
      for (let j = 0; j < n; j++) {
        const a = o + r * (n + 1) + j,
          b = a + n + 1;
        B.i.push(a, a + 1, b + 1, a, b + 1, b);
      }
    // lamps low on the front, destination over the screen, coupler
    for (const s of [-1, 1]) {
      const lamp = (a, b, n) => {
        const P = [
          [a, 1.17],
          [b, 1.17],
          [b, 1.33],
          [a, 1.33],
        ].map(([v, h]) => [front(h, s * v) + 0.025, s * v, h]);
        B.ink(C.lens, 0xffffff, 1, n).quad(...P);
      };
      lamp(0.8, 1.22, 1);
      lamp(0.54, 0.76, 2);
    }
    const u0 = front(3.05, 0) + 0.03,
      u1 = front(3.3, 0) + 0.03;
    B.ink(C.led, 0xffffff, 1).quad(
      [u0, -0.62, 3.05],
      [u0, 0.62, 3.05],
      [u1, 0.62, 3.3],
      [u1, -0.62, 3.3],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
    B.ink(C.gear, 0x25282a).box(local, END - 0.2, END + 0.34, -0.14, 0.14, 0.62, 0.86);
  }
  // under the floor: frame, equipment, bogies
  B.ink(C.gear, 0x2a2d2f).box(local, -END + 0.4, END - 0.7, -1.3, 1.3, 0.62, 1, near ? 'H' : 'hH');
  if (near) {
    for (const u of [-3.4, -0.9, 1.6, 3.6]) B.ink(C.gear, 0x3b3f41).box(local, u - 0.9, u + 0.75, -1.34, 1.34, 0.24, 0.63, 'H');
    for (const c of [-7.4, 7.4]) {
      B.ink(C.gear, 0x2b2e30)
        .box(local, c - 1.75, c + 1.75, -1.18, -0.98, 0.3, 0.62)
        .box(local, c - 1.75, c + 1.75, 0.98, 1.18, 0.3, 0.62)
        .box(local, c - 0.3, c + 0.3, -1, 1, 0.3, 0.6);
      for (const w of [-1.12, 1.12])
        for (const s of [-1, 1]) B.ink(C.gear, 0x5a5550).tube(local, [c + w, s * 0.68, 0.42], [c + w, s * 0.82, 0.42], 0.42, 10);
    }
    // on the roof: two air conditioners with grilles
    for (const u of [-5.2, 4.6]) B.ink(C.gear, 0xb9bdbd).box(local, u - 1.7, u + 1.7, -0.85, 0.85, 3.72, 4.02, 'h');
    inside(B, cab);
  } else for (const u of [-5.2, 4.6]) B.ink(C.gear, 0xb9bdbd).box(local, u - 1.7, u + 1.7, -0.85, 0.85, 3.72, 4.02, 'h');
  return B.geometry();
}
// what shows through the windows: floor, ceiling lights, long benches, poles and straps, passengers
function inside(B, cab) {
  const u1 = cab ? 8.7 : END - 0.1,
    u0 = -END + 0.1,
    w = W - 0.09,
    I = (color, li) => B.ink(C.inside, color, li);
  I(0x6d7276, 0.75).quad([u0, -w, FLOOR], [u1, -w, FLOOR], [u1, w, FLOOR], [u0, w, FLOOR]);
  I(0xe9ebe8, 0.95).quad([u0, -w + 0.25, 3.2], [u1, -w + 0.25, 3.2], [u1, w - 0.25, 3.2], [u0, w - 0.25, 3.2]);
  I(0xdfe1dc, 0.7).quad([u0, -w, FLOOR], [u0, w, FLOOR], [u0, w, 3.2], [u0, -w, 3.2]);
  I(0xc8ccc8, 0.7).quad([u1, -w, FLOOR], [u1, w, FLOOR], [u1, w, 3.2], [u1, -w, 3.2]);
  for (const v of [-0.62, 0.62])
    B.ink(C.lens, 0xfff6e2, 1, 3).box(local, u0 + 0.3, u1 - 0.3, v - 0.09, v + 0.09, 3.15, 3.19, 'H');
  for (const s of [-1, 1]) {
    // line maps and small adverts over the windows
    I(0xf2f0e6, 1).box(
      local,
      u0 + 0.2,
      u1 - 0.2,
      Math.min(s * (w - 0.02), s * (w - 0.14)),
      Math.max(s * (w - 0.02), s * (w - 0.14)),
      2.92,
      3.14,
    );
    for (let c = -2; c < 2; c++) {
      const a = c * 5.4 + 3.6 - 5.4 + 5.4 * 0.5 - 0.9 + 0.95,
        b = a + 3.5;
      if (b > u1 + 0.4) continue;
      const y = [Math.min(s * (w - 0.02), s * (w - 0.5)), Math.max(s * (w - 0.02), s * (w - 0.5))];
      I(0xd9a03a, 0.85).box(local, a, b, ...y, FLOOR + 0.36, FLOOR + 0.46);
      I(0x9aa2a4, 0.7).box(
        local,
        a,
        b,
        ...[Math.min(s * (w - 0.04), s * (w - 0.12)), Math.max(s * (w - 0.04), s * (w - 0.12))],
        FLOOR + 0.5,
        FLOOR + 0.92,
      );
    }
    I(0xc9cecf, 0.9).box(local, u0 + 0.5, u1 - 0.5, s * 0.78 - 0.02, s * 0.78 + 0.02, 2.93, 2.97);
    for (let u = -8.6; u < u1 - 0.6; u += 0.9)
      I(0xe0b64a, 0.9).box(local, u - 0.05, u + 0.05, s * 0.78 - 0.01, s * 0.78 + 0.01, 2.72, 2.93, 'hH');
  }
  for (const u of [-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1])
    if (u < u1 - 0.5) I(0xc9cecf, 0.9).tube(local, [u, 0, FLOOR], [u, 0, 3.2], 0.022, 5);
  let s = cab ? 77 : 1234;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    const sit = i < 15,
      side = r() < 0.5 ? -1 : 1,
      c = Math.floor(r() * 4) - 2,
      u = sit ? c * 5.4 + 1.0 - 1 + Math.floor(r() * 7) * 0.48 + 1.1 : u0 + 0.8 + r() * (u1 - u0 - 1.6),
      v = sit ? side * (w - 0.3) : (r() * 2 - 1) * 1.0,
      a = sit ? (-side * Math.PI) / 2 : r() < 0.7 ? (r() < 0.5 ? 1 : -1) * (Math.PI / 2) + r() * 0.6 - 0.3 : r() * 6.28;
    if (u > u1 - 0.5) continue;
    const cs = Math.cos(a),
      sn = Math.sin(a);
    B.ink(C.person, 0xffffff, 0.9, 5 + i * 6);
    figure(B, (p, q, h) => [u + p * cs - q * sn, v + p * sn + q * cs, FLOOR + (sit ? 0 : 0) + h], { sit, sides: 5, li: 0.9 });
  }
}
const VS = `
attribute vec4 aC, aK;
attribute vec2 aS;
attribute vec4 iP;  // middle of the car: x, height, z, heading
attribute vec4 iQ;  // slope, which end lamps burn (1 white, -1 red, 0 none), number of the train and car, doors open 0..1
attribute vec4 iR;  // destination 0..3, livery, load, shade of a roof overhead
varying vec3 vP, vN;
varying vec2 vS;
varying vec4 vC;
flat varying vec2 vKd;
flat varying vec4 vQ, vR;
${DRESS}
void main() {
  vec3 p = position, n = normal;
  vC = vec4(pow(aC.rgb, vec3(2.2)), aC.a);
  if (aK.x == ${C.person}.) {
    float h = fract(aK.y * .137 + iQ.z * .619);
    if (h > iR.z) p = vec3(0., 1.2, 0.);
    vC.rgb = dress(mod(aK.z, 16.), fract(h * 13.7 + aK.y * .031));
  }
  p.y += p.x * iQ.x;
  float c = cos(iP.w), s = sin(iP.w);
  vP = vec3(iP.x + p.x * c + p.z * s, iP.y + p.y, iP.z - p.x * s + p.z * c);
  vN = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  vS = aS;
  vKd = aK.xy;
  vQ = iQ;
  vR = iR;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
varying vec3 vP, vN;
varying vec2 vS;
varying vec4 vC;
flat varying vec2 vKd;
flat varying vec4 vQ, vR;
float box2(vec2 p, vec2 b, float r, vec2 px) {  // coverage of a rounded rectangle
  vec2 q = abs(p) - b + r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  return clamp(.5 - d / max(px.x, px.y), 0., 1.);
}
vec3 wrap(float s, float t, float id) {  // some trains carry a painted advert over the lower half
  float w = sin(s * .7 + t * 2.4 + id) * .5 + .5, k = floor(id * 5.);
  vec3 a = k < 1. ? vec3(.02, .30, .36) : k < 2. ? vec3(.62, .16, .03) : k < 3. ? vec3(.36, .03, .16) : k < 4. ? vec3(.05, .24, .08) : vec3(.05, .09, .42);
  vec3 b = k < 1. ? vec3(.62, .72, .20) : k < 2. ? vec3(.80, .56, .10) : k < 3. ? vec3(.80, .38, .42) : k < 4. ? vec3(.66, .62, .22) : vec3(.10, .55, .70);
  return mix(a, b, smoothstep(.40, .46, w));
}
void main() {
  vec3 P = vP, N = normalize(vN), a = vC.rgb, e = vec3(0.);
  if (dot(N, uCam - P) < 0.) N = -N;
  float d = length(uCam - P), li = vC.a, s = vS.x, t = vS.y, ro = .35, me = 0., f0 = .05, ao = mix(1., .55, vR.w);
  vec2 px = vec2(length(vec2(dFdx(s), dFdy(s))), length(vec2(dFdx(t), dFdy(t)))) + 1e-4;
  int k = int(vKd.x + .5);
  float near = vKd.y;
  vec3 room = LAMPW * (.30 + .95 * uNight);  // light inside the car
  vec4 n = ns(vec2(s * .09 + vQ.z * .3, t * .4));
  if (k == ${C.side}) {
    a = vec3(.72, .73, .72) * (.94 + .1 * n.r);
    if (vR.y > .6 && t < 1.86) a = wrap(s, t, fract(vR.y * 7.7));
    else {
      a = mix(a, vec3(.03, .08, .28), clamp((.17 - abs(t - 1.22)) / px.y + .5, 0., 1.));
      a = mix(a, vec3(.52, .03, .03), clamp((.035 - abs(t - 1.46)) / px.y + .5, 0., 1.));
    }
    a = mix(a, a * vec3(.42, .38, .33), smoothstep(1.15, .6, t) * (.4 + .5 * n.g));
    float w = (fract(s / 5.4) - .5) * 5.4;  // from the middle of a door: doors stand at 2.7 and 8.1
    float bay = (fract(s / 5.4 + .5) - .5) * 5.4;
    float cab = smoothstep(8.95, 9., s) * step(.5, vQ.w * 0. + abs(vQ.y));
    a = mix(a, vec3(.03, .035, .04), box2(vec2(bay, t - 2.42), vec2(1.86, .54), .12, px) * (1. - cab));
    float win = box2(vec2(bay, t - 2.42), vec2(1.70, .44), .10, px) * step(abs(s), 10.4);
    // door: two leaves that slide apart
    float op = vQ.w * .66, x = abs(w), door = clamp((.74 - x) / px.x + .5, 0., 1.) * step(t, 3.02) * step(1.02, t);
    float gap = max(1. - smoothstep(0., .012 + px.x, abs(x - .74)), 1. - smoothstep(0., .010 + px.x, abs(x - op)));
    a *= 1. - .7 * gap * step(t, 3.02) * step(1., t) * step(x, .76);
    float dw = box2(vec2(x - op - .36, t - 2.28), vec2(.22, .58), .08, px) * door;
    bool open = x < op - .01 && t > 1.04 && t < 2.98;
    win = max(win, dw);
    // driver's side window and door
    win = max(win * (1. - cab), cab * box2(vec2(s - 9.32, t - 2.42), vec2(.24, .42), .08, px));
    if (near > .5) {
      if (open) discard;
#ifdef PANE
      if (win < .5) discard;
      // the pane by itself: a dark tint, the sky mirrored in it, and light from inside caught in its dust
      vec3 V = normalize(uCam - P);
      gl_FragColor = sheet(P, N, d, .35 + .5 * n.g * smoothstep(2.4, 1.9, t), vR.w * .5, vec3(.42, .47, .46) * (1. + .45 * uNight)) + vec4(room * .02, 0.);
      return;
#else
      if (win > .5) discard;
#endif
    } else {
      // from afar: heads against a bright car
      float h = h21(vec2(floor(s / .46), vQ.z)), m = smoothstep(.02, -.02, t - 2.36 - .24 * h) * step(h, vR.z) * smoothstep(.22, .12, abs(fract(s / .46) - .5));
      vec3 c = mix(vec3(.62, .60, .55), vec3(.05, .05, .06), m * .85) * (.75 + .5 * smoothstep(2.4, 2.9, t));
      if (open) { e = c * room; a = vec3(.05); }
      e = mix(e, c * room * .62, win);
      a = mix(a, vec3(.02), win);
      ro = mix(ro, .08, win);
      f0 = mix(f0, .12, win);
    }
    // a small lamp beside every door while it stands open
    e += vec3(1., .45, .05) * 3. * box2(vec2(w, t - 3.1), vec2(.09, .03), .01, px) * step(.02, vQ.w);
  } else if (k == ${C.nose}) {
    a = vec3(.72, .73, .72);
    if (vR.y > .6 && t < 1.86) a = wrap(s, t, fract(vR.y * 7.7));
    else {
      a = mix(a, vec3(.03, .08, .28), clamp((.17 - abs(t - 1.22)) / px.y + .5, 0., 1.));
      a = mix(a, vec3(.52, .03, .03), clamp((.035 - abs(t - 1.46)) / px.y + .5, 0., 1.));
    }
    float mask = box2(vec2(s, t - 2.44), vec2(1.34, .95), .3, px);
    a = mix(a, vec3(.012, .014, .017), mask);
    float screen = box2(vec2(s, t - 2.32), vec2(1.16, .60), .14, px);
    ro = mix(ro, .07, mask);
    f0 = mix(f0, .09, screen);
    // faint light from the car behind the cab, and the driver
    float drv = smoothstep(.16, .12, length((vec2(s + .45, t - 2.2)) * vec2(1., .8)));
    e = LAMPW * uNight * .05 * screen * (1. - drv) * smoothstep(1.7, 2.6, t);
    a *= 1. - .6 * (1. - smoothstep(0., .02 + px.x, abs(abs(s) - .02))) * step(1.6, t) * mask;
  } else if (k == ${C.roof}) {
    a = vec3(.45, .46, .45) * (.8 + .3 * n.r) * (1. - .3 * pulse(s / 1.2, 0., .03, px.x / 1.2));
    a = mix(a, a * vec3(.5, .45, .4), smoothstep(.5, .8, n.g) * .6);
    ro = .7;
  } else if (k == ${C.person} || k == ${C.inside}) {
    ro = .8;
    e = a * room * li * (.62 + .5 * max(N.y, 0.) + .2 * abs(N.x));
    ao *= .35;
  } else if (k == ${C.lens}) {
    if (near > 2.5) e = vec3(1., .95, .84) * (.9 + 2.6 * uNight);
    else {
      bool white = near < 1.5;
      a = vec3(.25);
      if (white && vQ.y > .5) e = vec3(1., .93, .78) * (3. + 6. * uNight);
      if (!white && vQ.y < -.5) e = vec3(1., .035, .015) * (1.4 + 3.2 * uNight);
    }
  } else if (k == ${C.led}) {
    vec4 q = ${'uDest'}[int(vR.x + .5)];
    vec3 c = texture2D(tSheet, mix(q.xy, q.zw, vS)).rgb;
    e = c * c * (1.2 + 1.2 * uNight);
    a = vec3(.01);
  } else if (k == ${C.fold}) {
    a *= .6 + .6 * pulse(s / .06, 0., .5, px.x / .06);
    ro = .9;
  } else {
    ro = .7;
    a *= .8 + .3 * n.r;
  }
  float wet = uWet * (1. - vR.w) * float(k <= 32);
  a *= 1. - .25 * wet;
  ro = mix(ro, .10, wet * .7);
  vec3 c = lit(a, N, P, ro, me, f0, ao) + e;
  c += a * LAMPW * vR.w * uNight * .55 * (.4 + .6 * abs(N.y)) * float(k < ${C.person} || k == ${C.gear});
  gl_FragColor = vec4(c, 1.);
}
`;

// ---- the timetable ----
const HEAD = 150, // seconds from one train to the next
  DWELL = 20,
  ACC = 0.95,
  VMAX = 16.7,
  T = tracks();
const pts = (t, f = () => true) => [...Array(t.n).keys()].map((i) => [t.x[i], t.y[i], t.h[i]]).filter(f);
const beyond = (k) => {
  const a = BEYOND[k],
    P = [];
  let x = 0,
    y = 0;
  for (let i = 0; i < a.length; i += 2) P.push([(x += a[i]) / 10, (y += a[i + 1]) / 10, 19]);
  return P;
};
const dense = (P) => {
  // even steps of 4 m or so, corners eased
  const Q = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const n = Math.max(1, Math.round(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 4));
    for (let k = 1; k <= n; k++) Q.push(P[i].map((v, j) => P[i - 1][j] + ((v - P[i - 1][j]) * k) / n));
  }
  for (let r = 0; r < 4; r++)
    for (let i = 1; i + 1 < Q.length; i++) Q[i] = Q[i].map((v, j) => (Q[i - 1][j] + 2 * v + Q[i + 1][j]) / 4);
  return Q;
};
const TAIL = 58; // where a train turns back beyond National Stadium, along the western end of the tracks
const FAR = [
  [-10 + 116, 815],
  [340, 1370],
  [2675, -434],
  [3214, -810.5],
  [370, -1772],
];
function route(P, from, to, dest) {
  const t = new Track(P),
    stops = [];
  for (const [x, y] of [...STATIONS.map((s) => s.at), ...FAR]) {
    const n = t.near(x, y);
    if (n.d < 14 && n.s > 60 && n.s < t.len - 60) stops.push(n.s);
  }
  if (from) stops.push(from);
  if (to) stops.push((to = t.len - to));
  stops.sort((a, b) => a - b);
  // nodes about 2 m apart, one exactly at every stop: there the doors of train and platform must meet
  const ends = [from || 45, ...stops, to || t.len - 45].filter((s, i, a) => !i || s - a[i - 1] > 0.01),
    S = [ends[0]];
  for (let k = 1; k < ends.length; k++) {
    const m = Math.max(1, Math.ceil((ends[k] - ends[k - 1]) / 2));
    for (let j = 1; j <= m; j++) S.push(ends[k - 1] + ((ends[k] - ends[k - 1]) * j) / m);
  }
  const n = S.length - 1,
    v = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    // sideways push below 0.9 m/s2 in curves
    const a = t.at(S[i] - 12),
      b = t.at(S[i] + 12),
      k = Math.abs(a[3] * b[4] - a[4] * b[3]) / 24;
    v[i] = Math.min(VMAX, Math.sqrt(0.9 / Math.max(k, 1e-5)));
  }
  const hold = new Map();
  for (const q of stops) {
    const i = S.indexOf(q);
    v[i] = 0;
    hold.set(i, DWELL);
  }
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * ACC * (S[i] - S[i - 1])));
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * ACC * (S[i + 1] - S[i])));
  // time of arrival and of leaving at every step
  const come = new Float64Array(n + 1),
    go = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    if (i) come[i] = go[i - 1] + (2 * (S[i] - S[i - 1])) / Math.max(v[i] + v[i - 1], 0.4);
    go[i] = come[i] + (hold.get(i) || 0);
  }
  return { t, S, n, v, come, go, dest, stops, total: go[n], phase: 0, count: Math.ceil(go[n] / HEAD) };
}
const R = {};
function plan() {
  const A = pts(T.A),
    B = pts(T.B),
    c = pts(T.C),
    D = pts(T.D);
  R.A = route(dense([...beyond('A0').reverse(), ...A, ...beyond('A1')].reverse()), 0, 0, 0);
  R.B = route(dense([...beyond('B0').reverse(), ...B, ...beyond('B1')]), 0, 0, 1);
  R.D = route(dense([...D, ...beyond('D1')].reverse()), 0, TAIL, 3);
  // out of the tail over the crossing, then along the eastbound track
  R.C = route(dense([...D.filter((p) => p[0] < -383), ...c.filter((p) => p[0] > -340), ...beyond('C1')]), TAIL, 0, 2);
  // clocks set so that a visitor who arrives sees one train leave Siam, one come in under the bird, and finds one at Chit Lom
  const at = (r, x, y, plus = 0) => {
    const q = r.t.near(x, y).s;
    return r.come[r.S.findIndex((s) => s >= q - 1.5)] + plus;
  };
  R.A.phase = at(R.A, 380, 129, 17);
  R.B.phase = at(R.B, 1337, -38, 5);
  R.D.phase = at(R.D, 516, 91);
  R.C.phase = R.D.phase - R.D.total;
}
const doors = (since) => Math.max(0, Math.min((since - 1) / 1.5, (DWELL - since - 2) / 1.5, 1)); // open 0..1, by the time since the train stopped
// where a train is t seconds after it set out: [distance, speed, open doors 0..1]
function where(r, t) {
  let a = 0,
    b = r.n;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    r.come[m] <= t ? (a = m) : (b = m);
  }
  const { S, v } = r;
  if (t < r.go[a]) return [S[a], 0, doors(t - r.come[a])];
  const f = Math.min(1, (t - r.go[a]) / (r.come[a + 1] - r.go[a])),
    v0 = v[a],
    v1 = v[Math.min(a + 1, r.n)];
  return [S[a] + (S[a + 1] - S[a]) * (v0 + v1 > 0.01 ? (2 * v0 * f + (v1 - v0) * f * f) / (v0 + v1) : f), v0 + (v1 - v0) * f, 0];
}
// The clock of a platform on track `key` beside x, y: call the result for the seconds since a train last
// stopped there, 0..HEAD; with m = 2 since every second train stopped, 0..2 HEAD
export function platform(key, x, y) {
  const r = R[key];
  if (!r) return null;
  const q = r.t.near(x, y).s,
    s = r.stops.reduce((a, b) => (Math.abs(b - q) < Math.abs(a - q) ? b : a)),
    at = r.come[r.S.indexOf(s)];
  return (m = 1) => (((clock + r.phase - at) % (m * HEAD)) + m * HEAD) % (m * HEAD);
}
export { HEAD, DWELL, doors };

const MAX = 72;
let sets = null,
  clock = 0;
export const stats = { near: 0, far: 0, tris: 0 };
export function build() {
  const fs = COMMON + RAIL_LIB + 'const vec3 LAMPW = vec3(1., .95, .85);\nuniform vec4 uDest[4];\n' + FS,
    own = { ...uniforms, uDest: { value: [0, 1, 2, 3].map((i) => new THREE.Vector4(...UV.led(i))) } },
    look = moving(mat(VS, fs, own, { side: 2 })),
    pane = mat(VS, '#define PANE\n' + fs, own, CLEAR);
  const make = (cab, near) => () => {
    const b = car(cab, near),
      g = new THREE.InstancedBufferGeometry();
    g.index = b.index;
    for (const k in b.attributes) g.setAttribute(k, b.attributes[k]);
    for (const k of ['iP', 'iQ', 'iR'])
      g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, look);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.visible = false;
    scene.add(m);
    // the windows once more as clear glass
    let w = null;
    if (near) {
      const q = new THREE.InstancedBufferGeometry(),
        I = b.index.array,
        K = b.attributes.aK.array,
        side = [];
      for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
      for (let i = 0; i < I.length; i += 3) if (K[I[i] * 4] === C.side) side.push(I[i], I[i + 1], I[i + 2]);
      q.setIndex(side);
      w = new THREE.Mesh(q, pane);
      w.frustumCulled = w.matrixAutoUpdate = w.visible = false;
      w.renderOrder = 3;
      scene.add(w);
    }
    (sets ??= {})[(cab ? 'cab' : 'mid') + (near ? 'Near' : 'Far')] = { m, g, w, tris: b.index.count / 3 };
  };
  return [plan, make(true, true), make(false, true), make(true, false), make(false, false)];
}
const cone = new THREE.Frustum(),
  M4 = new THREE.Matrix4(),
  ball = new THREE.Sphere(new THREE.Vector3(), 13);
export const roofs = STATIONS.map((s) => [...s.at, s.half - 6]);
export function update(dt, eye, camera, range) {
  if (!sets || Object.keys(sets).length < 4) return;
  clock += dt;
  cone.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const k in sets) sets[k].g.instanceCount = 0;
  const close = [];
  for (const key in R) {
    const r = R[key];
    for (let i = 0; i < r.count; i++) {
      const cycle = r.count * HEAD,
        t = (((clock + r.phase + i * HEAD) % cycle) + cycle) % cycle;
      if (t >= r.total) continue;
      const [s, , open] = where(r, t),
        // the same train keeps its paint: count the departures
        no = Math.floor((clock + r.phase + i * HEAD) / cycle) * r.count + r.count - i,
        id =
          Math.abs(
            Math.sin((key === 'C' ? no + Math.round(R.D.total / HEAD) : no) * 12.9898 + (key < 'C' ? key.charCodeAt(0) : 3)) *
              43758.5453,
          ) % 1;
      for (let c = 0; c < 4; c++) {
        const m = s + 32.4 - c * 21.6,
          a = r.t.at(Math.max(0.1, m - 7.4)),
          b = r.t.at(Math.min(r.t.len - 0.1, m + 7.4)),
          x = (a[0] + b[0]) / 2,
          y = (a[1] + b[1]) / 2,
          h = (a[2] + b[2]) / 2,
          dist = Math.hypot(x - eye.x, h - eye.y, y + eye.z);
        if (dist > 5200) continue;
        if (dist < 420) close.push([dist, x, h + 2.2, -y, c === 0 ? 1 : 0, b[0] - a[0], a[1] - b[1]]);
        ball.center.set(x, h + 2, -y);
        if (!cone.intersectsSphere(ball)) continue;
        const cab = c === 0 || c === 3,
          S = sets[(cab ? 'cab' : 'mid') + (dist < range ? 'Near' : 'Far')],
          n = S.g.instanceCount;
        if (n >= MAX) continue;
        S.g.instanceCount = n + 1;
        const back = c === 3,
          ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (back ? Math.PI : 0),
          roof = roofs.reduce((q, o) => Math.max(q, Math.min(1, Math.max(0, (o[2] - Math.hypot(x - o[0], y - o[1])) / 12))), 0),
          put = (k, ...v) => {
            const A = S.g.attributes[k];
            A.array.set(v, n * 4);
            A.needsUpdate = true;
          };
        put('iP', x, h, -y, ang);
        put('iQ', ((b[2] - a[2]) / 14.8) * (back ? -1 : 1), c === 0 ? 1 : back ? -1 : 0, id * 97 + c * 1.37, open);
        put('iR', r.dest, id, 0.45 + 0.5 * ((id * 31) % 1), roof);
      }
    }
  }
  // the nearest cars light up what they pass
  close.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 8; i++) {
    const q = close[i];
    q ? uniforms.uCar.value[i].set(q[1], q[2], q[3], q[4]) : uniforms.uCar.value[i].set(0, -999, 0, 0);
    if (q) uniforms.uWay.value[i].set(q[5], q[6]).normalize();
  }
  stats.near = stats.far = stats.tris = 0;
  for (const k in sets) {
    const { m, g, w, tris } = sets[k];
    m.visible = g.instanceCount > 0;
    if (w) {
      w.visible = m.visible;
      w.geometry.instanceCount = g.instanceCount;
    }
    stats[k.endsWith('Near') ? 'near' : 'far'] += g.instanceCount;
    stats.tris += g.instanceCount * tris;
  }
}
// for others who want to know: every train as { track, x, y, h, speed }
export function list() {
  const L = [];
  for (const key in R)
    for (let i = 0; i < R[key].count; i++) {
      const r = R[key],
        cycle = r.count * HEAD,
        t = (((clock + r.phase + i * HEAD) % cycle) + cycle) % cycle;
      if (t >= r.total) continue;
      const [s, v] = where(r, t),
        p = r.t.at(s);
      L.push({ track: key, x: p[0], y: p[1], h: p[2], speed: v });
    }
  return L;
}
export const along = (key) => R[key]?.t;
