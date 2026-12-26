// The elevated pedestrian walkway along Rama I, round the Ratchaprasong and Pathumwan junctions and up Ratchadamri,
// with its stairs, roofs and balustrades, and every other railing of the hero district.
import * as THREE from 'three';
import { CITY } from '../city.js';
import { G, mat, scene, shadowScene, Q } from '../engine.js';
import { later } from '../hooks.js';
import { COMMON } from '../shade/common.js';
import { HERO_VS, LAMPLIGHT } from '../shade/ground.js';
import { Sheet, fill, walkLine, along, lengthOf, swell, lampUniforms, DECK_Y, RAISED, ready, addPool } from '../hero/ground.js';

const FS =
  LAMPLIGHT +
  `
uniform vec2 uGrid;
varying vec3 vP, vN;
varying vec2 vS;
flat varying float vKd;
void main() {
  vec3 P = vP, N = normalize(vN), e = vec3(0.);
  if (dot(N, uCam - P) < 0.) N = -N;
  float px = length(fwidth(P)) * .7 + 1e-3;
  vec2 g = vec2(P.x * uGrid.x - P.z * uGrid.y, -P.x * uGrid.y - P.z * uGrid.x);
  vec4 n = ns(vec2(P.x + P.z, P.y) * .06), m = ns(P.xz * .13);
  int k = int(vKd + .5);
  vec3 a = vec3(.4);
  float ro = .7, me = 0., ao = 1.;
  if (k == 0) {  // floor: grey tiles in bays of two tones, dark lines between, a pale band every third
    vec2 t = g / .6, y = g / 4.8, id = floor(y);
    float j = max(pulse(t.x, 0., .016, px / .6), pulse(t.y, 0., .016, px / .6)), r = mix(h21(floor(t)), .5, mix(.4, 1., smoothstep(.06, .3, px)));
    float bay = mix(step(.5, fract((id.x + id.y) * .5)), .5, smoothstep(1.5, 5., px)), l = max(pulse(y.x, 0., .03, px / 4.8), pulse(y.y, 0., .03, px / 4.8));
    a = mix(vec3(.285, .28, .27), vec3(.385, .375, .355), bay * .65 + r * .35);
    a = mix(a, vec3(.50, .485, .455), pulse(y.y / 3., 0., .083, px / 14.4) * .8);
    a = mix(a, vec3(.12, .12, .122), l * .8);
    a *= (.80 + .34 * m.r) * (1. - .4 * j) * (1. - .34 * smoothstep(.55, .8, m.g * .7 + n.b * .3));
    ro = .5;
    ao = .7;
    e = a * vec3(1., .82, .58) * .9 * uNight;
  } else if (k == 1) {  // edge beam: pale panels, a steel line, light under the lip
    float j = pulse(vS.x / 3., 0., .008, px / 3.);
    a = vec3(.60, .59, .56) * (.80 + .28 * n.r) * (1. - .55 * j);
    a = mix(a, vec3(.16, .17, .18), step(.70, vS.y) * step(vS.y, .80));
    a *= 1. - .34 * smoothstep(.5, .8, ns(vec2(vS.x * .7, vS.y * .05)).g) * smoothstep(1., .2, vS.y);
    e = vec3(1., .86, .66) * uNight * (1.9 * smoothstep(.10, .06, abs(vS.y - .07)) + a * .20);
  } else if (k == 2) {  // underside: ribbed concrete with round lamps
    vec2 t = g / vec2(2.4), c = fract(t) - .5;
    a = vec3(.36, .35, .33) * (.72 + .4 * m.r) * (1. - .25 * pulse(g.x / .8, 0., .07, px / .8));
    ao = .5;
    float r = length(c) * 2.4;
    e = vec3(1., .88, .70) * uNight * (3.2 * smoothstep(.15 + px, .13, r) + a * .55 * exp(-r * r * 1.1));
    a = mix(a, vec3(.7), smoothstep(.15 + px, .13, r));
  } else if (k == 3) {  // roof from above: white sheet with ribs, dirt in the valleys
    float rib = pulse(vS.x / .6, 0., .10, px / .6);
    a = vec3(.62, .625, .62) * (.78 + .3 * n.r) * (1. - .22 * rib) * (1. - .22 * smoothstep(.45, .95, m.g * .5 + n.b * .5));
    ro = .45;
  } else if (k == 4) {  // roof from below: slats and a strip of light down the middle
    a = vec3(.52, .51, .49) * (1. - .3 * pulse(vS.x / .3, 0., .3, px / .3));
    ao = .6;
    float s = smoothstep(.09 + px, .07, abs(vS.y)) * pulse(vS.x / 3., .1, .9, px / 3.);
    e = vec3(1., .93, .82) * uNight * (4. * s + a * .55 * exp(-vS.y * vS.y * .35));
  } else if (k == 5) {  // concrete columns
    a = vec3(.42, .41, .385) * (.68 + .45 * n.r) * (1. - .3 * smoothstep(.55, .8, ns(vec2(vS.x, P.y * .05)).g));
    a *= mix(.6, 1., smoothstep(0., .9, P.y));
    a = mix(a, mix(vec3(.05), vec3(.62, .44, .03), pulse((P.y + vS.x * .4) / .5, 0., .5, px / .5)), step(P.y, 1.35) * step(.35, P.y) * .85);
  } else if (k == 6) {  // steel
    a = vec3(.55, .56, .57);
    me = .7;
    ro = .38;
  } else if (k == 7) {  // stair treads with a yellow nosing
    a = vec3(.36, .35, .33) * (.75 + .4 * m.r);
    a = mix(a, vec3(.62, .43, .04), step(.82, vS.y));
    e = a * vec3(1., .82, .58) * .5 * uNight;
  } else if (k == 8) {  // canopy discs from above
    float r = length(vS);
    a = vec3(.72, .72, .70) * (.84 + .2 * m.r) * (1. - .16 * pulse(atan(vS.y, vS.x) * 2.546, 0., .06, .02)) * (1. - .25 * smoothstep(.55, .8, m.g));
    a *= 1. - .4 * smoothstep(.10, .0, r);
    ro = .4;
  } else {  // and from below
    float r = length(vS);
    a = vec3(.66, .65, .62);
    ao = .75;
    e = vec3(1., .84, .62) * uNight * (.10 + .9 * exp(-r * r * 7.) + 1.6 * smoothstep(.05, .02, abs(r - .93)));
  }
  gLoc = .5;  // its own lamps are drawn above
  vec4 L = lamplight(P.xz);
  vec3 c = lit(a, N, P, ro, me, .04, ao) + a * L.rgb * uNight * .35 * smoothstep(9., 0., P.y);
  gl_FragColor = vec4(c + e, 1.);
}
`;
// Railings are single upright ribbons; the bars are drawn on them and the gaps dissolve, which antialiasing over time turns into fine lines
const RAIL_VS = `
attribute vec3 aG;
varying vec3 vP;
varying vec2 vS;
flat varying float vKd;
void main() {
  vP = position;
  vKd = aG.x;
  vS = aG.yz;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const RAIL_FS =
  LAMPLIGHT +
  `
varying vec3 vP;
varying vec2 vS;
flat varying float vKd;
float bar(float x, float at, float w, float px) { return clamp((w * .5 - abs(x - at)) / px + .5, 0., 1.) * min(1., w / px + .25); }
void main() {
  float d = length(uCam - vP);
  float px = fwidth(vS.x) * .8 + 1e-4, py = fwidth(vS.y) * .8 + 1e-4, s = vS.x, y = vS.y;
  int k = int(vKd + .5);
  vec3 a = vec3(.5), e = vec3(0.);
  float al = 0., me = .6, ro = .4;
  float p2 = abs(fract(s / 2. + .5) - .5) * 2.;
  if (k == 0) {  // walkway: round handrail over five wires, posts every 1.5 m
    float p = abs(fract(s / 1.5 + .5) - .5) * 1.5;
    al = max(bar(p, 0., .05, px) * step(y, 1.1), bar(y, 1.10, .07, py));
    for (int i = 0; i < 5; i++) al = max(al, bar(y, .14 + .18 * float(i), .022, py));
    a = vec3(.60, .61, .62);
    e = vec3(1., .84, .62) * uNight * .16;
  } else if (k == 1) {  // guard rail at the crossings: white over green
    al = max(bar(p2, 0., .06, px) * step(y, 1.0), max(bar(y, .97, .05, py), bar(y, .18, .04, py)));
    al = max(al, bar(abs(fract(s / .16 + .5) - .5) * .16, 0., .018, px) * step(y, .97) * step(.18, y));
    a = y > .9 ? vec3(.62) : vec3(.03, .20, .10);
    me = 0.;
    ro = .5;
  } else if (k == 2) {  // fence down the middle of the road
    al = max(bar(p2, 0., .07, px) * step(y, 1.15), max(bar(y, 1.02, .05, py), bar(y, .12, .05, py)));
    al = max(al, bar(abs(fract(s / .14 + .5) - .5) * .14, 0., .03, px) * step(y, 1.12) * step(.1, y));
    a = fract(s / 8.) < .5 ? vec3(.60, .60, .58) : vec3(.05, .22, .30);
    a *= .75 + .4 * ns(vec2(s * .1, y)).r;
    me = 0.;
    ro = .55;
  } else {  // along the water: blue pipes
    float p = abs(fract(s / 2.5 + .5) - .5) * 2.5;
    al = max(bar(p, 0., .07, px) * step(y, 1.06), max(bar(y, 1.04, .06, py), max(bar(y, .70, .04, py), bar(y, .36, .04, py))));
    a = vec3(.06, .16, .34) * (.7 + .6 * ns(vec2(s * .1, y)).r);
    me = .1;
    ro = .5;
  }
  al *= smoothstep(900., 500., d);
  if (al < fract(ign() + .13)) discard;
  vec4 L = lamplight(vP.xz);
  vec3 N = normalize(vec3(uCam.x - vP.x, .6, uCam.z - vP.z));
  gl_FragColor = vec4(lit(a, N, vP, ro, me, .04, .8) + a * L.rgb * uNight * .5 * smoothstep(8., 0., vP.y) + a * e, 1.);
}
`;

// vertical band along a line between two heights
function band(S, line, y0, y1, kind, side = 0, sign = 1) {
  const closed = line.length > 3 && line[0][0] === line.at(-1)[0] && line[0][1] === line.at(-1)[1],
    L = walkLine(line, closed),
    o = S.at;
  for (const q of L) {
    const x = q.x + q.nx * side,
      y = q.y + q.ny * side;
    S.put(x, y, y0, q.nx * sign, 0, -q.ny * sign, kind, q.s, 0);
    S.put(x, y, y1, q.nx * sign, 0, -q.ny * sign, kind, q.s, y1 - y0);
  }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = o + i * 2;
    S.i.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
}
// flat strip along a line, w wide
function strip(S, line, h, w, kind, up) {
  const L = walkLine(line),
    o = S.at;
  for (const q of L)
    for (const u of [-1, 1]) S.put(q.x + (q.nx * u * w) / 2, q.y + (q.ny * u * w) / 2, h, 0, up, 0, kind, q.s, (u * w) / 2);
  for (let i = 0; i + 1 < L.length; i++) {
    const a = o + i * 2;
    S.i.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
}
function tube(S, x, y, y0, y1, r0, r1, kind, n = 8) {
  const o = S.at;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a);
    S.put(x + c * r0, y + s * r0, y0, c, 0, -s, kind, a * r0, y0);
    S.put(x + c * r1, y + s * r1, y1, c, 0, -s, kind, a * r1, y1);
  }
  for (let i = 0; i < n; i++) S.i.push(o + i * 2, o + i * 2 + 2, o + i * 2 + 3, o + i * 2, o + i * 2 + 3, o + i * 2 + 1);
}
function beam(S, x, y, a, l, w, y0, y1, kind) {
  const c = Math.cos(a),
    s = Math.sin(a),
    P = (u, v) => [x + (c * u * l) / 2 - (s * v * w) / 2, y + (s * u * l) / 2 + (c * v * w) / 2],
    r = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), P(-1, -1)];
  band(S, r, y0, y1, kind, 0, -1);
  fill(S, [r.slice(0, 4)], kind, y0, -1, true);
  fill(S, [r.slice(0, 4)], kind, y1, 1, true);
}
function stairs(S, R, [a, b]) {
  const n = 40,
    dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy),
    ux = dx / l,
    uy = dy / l,
    lx = -uy,
    ly = ux,
    w = 1.05,
    rise = (DECK_Y - RAISED) / n,
    run = l / n,
    P = (s, v) => [a[0] + ux * s + lx * v, a[1] + uy * s + ly * v];
  for (let i = 0; i < n; i++) {
    const h = DECK_Y - rise * (i + 1),
      o = S.at,
      s0 = i * run,
      s1 = s0 + run;
    for (const [s, v, y] of [
      [s0, -w, 0],
      [s0, w, 0],
      [s1, w, 1],
      [s1, -w, 1],
    ])
      S.put(...P(s, v), h, 0, 1, 0, 7, v, y);
    for (const [s, v, y] of [
      [s0, -w, h],
      [s0, w, h],
      [s0, w, h + rise],
      [s0, -w, h + rise],
    ])
      S.put(...P(s, v), y, ux, 0, -uy, 7, v, y > h ? 0.9 : 0.2);
    S.i.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 4, o + 5, o + 6, o + 4, o + 6, o + 7);
  }
  for (const v of [-w, w]) {
    // stringer and balustrade
    const o = S.at,
      sg = Math.sign(v);
    for (const [s, h] of [
      [0, DECK_Y],
      [l, RAISED],
    ]) {
      const [x, y] = P(s, v * 1.04);
      S.put(x, y, h + 0.12, lx * sg, 0, -ly * sg, 1, s, 0.85);
      S.put(x, y, Math.max(h - 0.75, 0), lx * sg, 0, -ly * sg, 1, s, 0.3);
    }
    S.i.push(o, o + 1, o + 3, o, o + 3, o + 2);
    const r = R.at;
    for (const [s, h] of [
      [0, DECK_Y],
      [l, RAISED],
    ]) {
      const [x, y] = P(s, v);
      R.put(x, y, h, 0, 1, 0, 0, s, 0);
      R.put(x, y, h + 1.15, 0, 1, 0, 0, s, 1.15);
    }
    R.i.push(r, r + 2, r + 3, r, r + 3, r + 1);
  }
  const o = S.at; // sloping underside
  for (const [s, v, h] of [
    [0, -w, DECK_Y - 0.5],
    [0, w, DECK_Y - 0.5],
    [l, w, 0],
    [l, -w, 0],
  ])
    S.put(...P(s, v), h, 0, -1, 0, 5, s, v);
  S.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  const [mx, my] = P(l * 0.42, 0);
  tube(S, mx, my, 0, DECK_Y - 3.2, 0.28, 0.28, 5);
}
// a shallow white dish on a mast, lit from the mast head
function disc(S, x, y, r, top) {
  const n = 20;
  for (const [k, up, lift] of [
    [8, 1, 0.16],
    [9, -1, 0],
  ]) {
    const o = S.at;
    S.put(x, y, top - 0.3 + lift, 0, up, 0, k, 0, 0);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      S.put(x + c * r, y + s * r, top + lift * 0.4, -c * 0.2 * up, up, s * 0.2 * up, k, c, s);
    }
    for (let i = 1; i <= n; i++) S.i.push(o, o + i, o + i + 1);
  }
  tube(S, x, y, DECK_Y, top - 0.2, 0.09, 0.06, 6, 6);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + x;
    const o = S.at,
      c = Math.cos(a) * r * 0.6,
      s = Math.sin(a) * r * 0.6;
    for (const [u, h] of [
      [0, top - 1.1],
      [1, top - 0.1],
    ])
      for (const w of [-0.035, 0.035]) S.put(x + c * u - s * w, y + s * u + c * w, h, s, 0, c, 6, u, w);
    S.i.push(o, o + 1, o + 3, o, o + 3, o + 2);
  }
}
let rail, body, shade;
export async function init() {
  if (!CITY.siam) return;
  const D = await ready;
  if (!D) return;
  const S = new Sheet(),
    R = new Sheet(),
    under = DECK_Y - 0.62;
  later(() => {
    for (const p of D.walk) {
      fill(S, p, 0, DECK_Y, 1, true);
      fill(S, p, 2, under, -1, true);
      p.forEach((r, i) => band(S, [...r, r[0]], under - 0.18, DECK_Y + 0.16, 1, 0, -1));
    }
  });
  later(() => {
    for (const { w, pts } of D.roof) {
      const len = lengthOf(pts),
        h = DECK_Y + 3.1;
      // panels of about 10 m with a hand's breadth between them, stepping gently up and down
      const n = Math.max(1, Math.round(len / 10));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * len + 0.12,
          b = ((i + 1) / n) * len - 0.12,
          y = h + (i % 2) * 0.22,
          q = [];
        for (let k = 0; k <= 3; k++) q.push(along(pts, a + ((b - a) * k) / 3).slice(0, 2));
        strip(S, q, y + 0.16, w, 3, 1);
        strip(S, q, y, w, 4, -1);
        for (const s of [w / 2, -w / 2]) band(S, q, y, y + 0.16, 6, s, Math.sign(s));
        for (const f of [0.12, 0.88])
          for (const s of [w / 2 - 0.3, -w / 2 + 0.3]) {
            const [x, z] = along(pts, a + (b - a) * f, s);
            tube(S, x, z, DECK_Y, y, 0.07, 0.07, 6, 6);
          }
        const [mx, my] = along(pts, (a + b) / 2);
        addPool(mx, my, 11, [1.1, 0.95, 0.72]);
      }
    }
  });
  later(() => {
    for (const [x, y] of D.post) {
      tube(S, x, y, 0, under - 0.9, 0.42, 0.42, 5, 12);
      tube(S, x, y, under - 0.9, under, 0.42, 1.0, 5, 12);
    }
    for (const s of D.stair) stairs(S, R, s);
    D.disc.forEach(([x, y, r], i) => {
      disc(S, x, y, r, DECK_Y + 3.0 + ((i * 7) % 5) * 0.42);
      addPool(x, y, 8, [1.6, 1.3, 0.95]);
    });
  });
  later(() => {
    for (const [k, l] of D.rail) {
      const L = walkLine(l),
        o = R.at,
        base = k === 0 ? DECK_Y : k === 3 ? 0.42 : k === 2 ? 0.1 : RAISED,
        top = k === 0 ? 1.18 : k === 2 ? 1.18 : 1.1;
      for (const q of L) {
        const h = base + (k ? swell(q.x, q.y) : 0);
        R.put(q.x, q.y, h, q.nx, 0, -q.ny, k, q.s, 0);
        R.put(q.x, q.y, h + top, q.nx, 0, -q.ny, k, q.s, top);
      }
      for (let i = 0; i + 1 < L.length; i++) {
        const a = o + i * 2;
        R.i.push(a, a + 2, a + 3, a, a + 3, a + 1);
      }
    }
  });
  later(() => {
    const u = { ...lampUniforms, uGrid: { value: new THREE.Vector2(Math.cos(D.grid), Math.sin(D.grid)) } };
    body = S.mesh(HERO_VS, FS, u, { side: 2 }, 0);
    rail = R.mesh(RAIL_VS, RAIL_FS, u, { side: 2 }, 1);
    shade = new THREE.Mesh(body.geometry, mat(HERO_VS, 'void main(){gl_FragColor=vec4(1.);}', {}, { side: 2 }));
    shade.matrixAutoUpdate = false;
    body.userData.thin.b = shade;
    shadowScene.add(shade);
  });
}
export function update(dt, eye) {
  if (!body) return;
  const d = Math.hypot(Math.max(Math.abs(eye.x - 814) - 1076, 0), Math.max(Math.abs(eye.z + 30) - 540, 0), eye.y);
  body.visible = shade.visible = d < 5000;
  rail.visible = d < 900;
}
