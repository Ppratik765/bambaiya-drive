// The long glass wall of the mall: full-height panes set in a zigzag like the pleats of a banana-leaf krathong, each leaning two ways,
// a glass fin behind every fold. Behind it a hall as high as the wall: gilded pillars that open like leaves under a golden ceiling,
// and three storeys of galleries and shops along the back.
import * as THREE from 'three';
import { add, mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { SURFACE } from '../../hero/surface.js';
import { ROOMS } from '../../hero/rooms.js';
import { lights } from '../../hero/pool.js';
import { lengths, normals } from './lib.js';
const VS = `
attribute vec3 aE;  // metres to the three edges of the pane; large where the edge is no fold
attribute vec3 aS;  // metres along the wall, outward direction (east, south)
varying vec3 vP, vN, vE, vS;
void main() {
  vP = position; vN = normal; vE = aE; vS = aS;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const FS =
  SURFACE +
  ROOMS +
  `
varying vec3 vP, vN, vE, vS;
uniform float uFloor, uBase, uTop;
const float BACK = 9.5, DEEP = 6., BAY = 12.4;   // edge of the galleries, their depth, from pillar to pillar
// one shop front of a gallery: p from its left foot, i its number, fl the storey
vec3 shopfront(vec2 p, float W, float r, float r2, vec3 lamp, float w) {
  vec3 own = mix(mix(vec3(1., .93, .82), vec3(.74, .90, 1.10), step(.35, r2)), vec3(1.05, .70, .40), step(.7, r2)) * mix(vec3(1.), .35 + 1.3 * tone(r), .8 * step(.55, r));
  vec2 g = vec2(p.x / .62, p.y / .74);
  float goods = h21(floor(g) + r * 40.);
  vec3 c = lamp * own * (.35 + 1.0 * fract(r2 * 7.));
  c *= mix(1., .30 + 1.15 * goods, rect(fract(g), vec2(.10, .06), vec2(.90, .82), w * 1.8) * (1. - smoothstep(.12, .5, w)) * step(.3, r2));
  c = mix(lamp * vec3(.30, .24, .17), c, rect(p, vec2(.4, .12), vec2(W - .4, 4.1), w));
  float hw = 1.1 + 1.7 * r, let_ = step(.35, h11(floor(p.x / .34) + r * 9.));
  c += lamp * own * 1.9 * rect(p, vec2(W * .5 - hw, 4.55), vec2(W * .5 + hw, 5.2), w) * mix(.62, let_, 1. - smoothstep(.1, .3, w));  // the name over the door
  return c;
}
// p: metres along the wall and up from the floor of the hall, d: the ray (z going in), H: height of the hall, w: one pixel in metres
vec3 hall(vec2 p, vec3 d, float H, vec3 day, vec3 lamp, float w) {
  float iz = 1. / d.z, ty = (d.y > 0. ? H - p.y : p.y) / max(abs(d.y), 1e-3), tb = BACK * iz;
  vec3 c, gold = vec3(1., .66, .27);
  w *= 1.25;
  if (ty < tb) {
    vec3 h = vec3(p, 0.) + d * ty;
    if (d.y > 0.) {
      // the ceiling: gilded leaves laid edge to edge, light running between them
      vec2 q = vec2(h.x / 3.1, h.z / 3.4);
      q.x += .5 * step(1., mod(floor(q.y), 2.));
      vec2 f = fract(q) - .5;
      float leaf_ = abs(f.x) * 1.9 + f.y * f.y * 2.2, seam = smoothstep(.62 - w * .3, .95, leaf_);
      c = lamp * gold * (.50 + .28 * f.x + .22 * f.y) + lamp * vec3(1., .80, .48) * seam * 1.5;
    } else {
      // polished stone that carries the light of the shops
      c = lamp * vec3(.40, .34, .27) * (.75 + .25 * pulse(h.x / 1.24, 0., .97, w / 1.24) * pulse(h.z / 1.24, 0., .97, w / 1.24)) * (.75 + .5 * smoothstep(2., BACK, h.z));
    }
  } else {
    vec3 h = vec3(p, 0.) + d * tb;
    float s = h.y / uFloor, fl = min(floor(s), 2.), y = h.y - fl * uFloor, Hf = fl > 1.5 ? H - 2. * uFloor : uFloor;
    float edge = rect(vec2(.5, y), vec2(0., -.2), vec2(1., .85), w) * step(.5, fl);
    // on the gallery: its floor, its ceiling or the shops at the back
    float yc = clamp(y, .02, Hf - .02), t2 = (d.y > 0. ? Hf - yc : yc) / max(abs(d.y), 1e-3), t3 = DEEP * iz;
    if (t3 < t2) {
      vec2 q = vec2(h.x + d.x * t3, yc + d.y * t3);
      float W = 8.27, i = floor(q.x / W);
      c = shopfront(vec2(q.x - i * W, q.y), W, h21(vec2(i, fl) + 5.), h21(vec2(i, fl) + 47.), lamp, w * 1.3);
      c += lamp * vec3(1., .82, .56) * smoothstep(1.7, 0., Hf - q.y) * .40;
    } else if (d.y > 0.) {
      vec2 q = vec2(h.x + d.x * t2, d.z * t2);
      c = lamp * vec3(.34, .29, .23) + lamp * vec3(1., .90, .72) * smoothstep(.18 + w, .18 - w, length(fract(q / vec2(2.06, 2.)) - .5) * 2.) * 4. * min(1., .3 / w);
    } else c = lamp * vec3(.34, .31, .27);
    // people at the rail, glass in front of them, the lit edge of the slab
    vec2 g = vec2(h.x / 1.55, y - .85 * step(.5, fl));
    float r = h21(vec2(floor(g.x), fl) + 31.);
    if (r < .5) c = mix(c, tone(h11(r * 71.)) * lamp * .45, person(vec2((fract(g.x) - .5) * 1.55 + (r - .25), g.y), 1.55 + .3 * r, w));
    c = mix(c, lamp * vec3(.95, .82, .60) * (.42 + .5 * smoothstep(.7, .0, y)), edge);
    c += lamp * vec3(1., .72, .36) * rect(vec2(.5, y), vec2(0., -.28), vec2(1., -.06), w) * step(.5, fl) * 2.2;                      // light under the slab
    c = mix(c, lamp * vec3(1., .90, .70) * 1.1, rect(vec2(.5, y), vec2(0., 1.95), vec2(1., 2.05), w) * step(.5, fl) * .8);       // hand rail
  }
  // pillars: a gilded shaft that opens like a leaf bud under the ceiling
  float tp = 4.4 * iz;
  if (tp < ty) {
    vec2 q = p + d.xy * tp;
    float x = (fract(q.x / BAY) - .5) * BAY, u = smoothstep(H * .42, H, q.y), R = .55 + 3.6 * u * u * u + .35 * smoothstep(1.4, 0., q.y), k = x / R;
    float m = cov(R - abs(x), w);
    if (m > .001) {
      float nz = sqrt(max(1. - k * k, 0.)), rib = abs(fract((asin(clamp(k, -1., 1.)) / 3.1416 + .5) * 7.) - .5) * 2.;
      rib = mix(rib, .5, smoothstep(.3, .9, w * 4. / R));
      vec3 g = lamp * gold * (.16 + .50 * nz + .30 * pow(max(nz * .8 - k * .6, 0.), 6.)) * (.62 + .60 * rib) * (.8 + .9 * u + .7 * exp(-q.y * .35));
      c = mix(c, g + day * .22 * vec3(1., .75, .4), m);
    }
  }
  // glass drops hung in long swags between the pillars, near the front
  float ts = 2.3 * iz;
  if (ts < ty) {
    vec2 q = p + d.xy * ts, f;
    float row = 0.;
    for (int i = 0; i < 2; i++) {
      float gx = i == 0 ? .74 : 1.13, k = floor(q.x / gx), x = (k + .5) * gx, a = abs(fract(x / BAY) - .5) * 2.;
      float low = H - 2.2 - (i == 0 ? 6.5 : 3.4) * (1. - a * a) - 1.6 * h11(k + float(i) * 77.);
      f = vec2(q.x - x, q.y - low);
      row += smoothstep(.17 + w, max(.17 - w, 0.), length(f * vec2(1., .7))) * min(1., .16 / w);
    }
    c += lamp * vec3(1., .84, .58) * row * 3.2;
  }
  // people on the floor of the hall
  for (int i = 1; i >= 0; i--) {
    float z = i == 0 ? 1.7 : 6.1, tz = z * iz;
    if (tz > ty || tz > tb) continue;
    vec2 q = p + d.xy * tz;
    float n = floor(q.x / 1.7 + float(i) * .4), r = h11(n * 3.7 + float(i) * 19.);
    if (r < .55) c = mix(c, tone(h11(r * 71.)) * lamp * (i == 0 ? .30 : .5), person(vec2((fract(q.x / 1.7 + float(i) * .4) - .5) * 1.7 + (r - .27) * 1.2, q.y), 1.55 + .3 * r, w));
  }
  return c;
}
void main() {
  vec3 N = normalize(vN), Vd = uCam - vP;
  float d = length(Vd);
  vec3 V = Vd / d, O = normalize(vec3(vS.y, 0., vS.z)), T = vec3(O.z, 0., -O.x);
  bool back = dot(N, V) < 0.;
  if (back) N = -N;
  vec3 ew = fwidth(vE) + 1e-4;
  float sun = sunAtPoint(vP, N), px = d * .0011;
  float y = vP.y - uBase, H = uTop - .5;
  // glass fins: the fold lines, a sharp bright edge of laminated glass
  vec3 ln = clamp((.05 - vE) / ew + .5, 0., 1.) * min(vec3(1.), .10 / ew);
  float fold = max(ln.x, max(ln.y, ln.z)), far = smoothstep(.35, 1.6, px * 2.);
  fold = mix(fold, .10, far);
  vec3 dir = vec3(dot(-V, T), -V.y, max(dot(V, O), .10));
  dir = normalize(dir);
  vec3 day = uSkyCol * .5 + uSunCol * .06;
  float part = .5 + .5 * sin(vS.x * .031 + 1.7);
  vec3 lamp = mix(vec3(1., .92, .80), vec3(1., .87, .70), part) * mix(.30, .80, uNight);
  vec3 c = hall(vec2(vS.x, clamp(y, .02, H)), dir, H, day, lamp, px);
  // the edge of the roof slab behind the top of the panes
  c = mix(c, lamp * vec3(.42, .33, .22) + day * .10, smoothstep(H - px, H + px, y));
  // glass: every other pane turns to the sky; by day it mirrors, after dark it opens up
  float nv = max(dot(N, V), .02), F = mix(.40, .06, uNight) + .80 * pow(1. - nv, 4.);
  vec3 L = normalize(V + uSun);
  float lean = dot(N, T);
  c = c * vec3(.84, .94, .92) * (1. - F) * (1. + lean * .42) + cityEnv(reflect(-V, N), vP, .03) * F * (1. + .25 * lean);
  c += uSunCol * pow(max(dot(N, L), 0.), 700.) * 9. * sun * (.1 + F);
  // light stands at the foot of every fin and runs up the glass
  float up = clamp(y / uTop, 0., 1.);
  vec3 g = shade(vec3(.74, .72, .64), N, V, vP, .22, .35, .5, 1., sun) * .9 + vec3(1., .78, .46) * uNight * (.35 + 1.9 * exp(-y * .22) + .9 * smoothstep(.8, 1., up));
  gl_FragColor = vec4(mix(c, g, fold), 1.);
}
`;
const DVS = 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  DFS = 'void main(){gl_FragColor=vec4(1.);}';
// path: even plan points, outside on the right, one per fold. A fold that stands out at the foot stands back at the head, so every pane leans two ways.
// top(i): height of fold line i, which makes the row of petal tips
export function pleats(path, { y0 = 0, top, deep = 0.8, floor = 7.4, roof = 22 }) {
  const N = normals(path),
    S = lengths(path),
    p = [],
    n = [],
    e = [],
    s = [],
    at = (i, r) => {
      const t = top(i),
        k = ((i + r) % 2 ? 0.86 : 0.14) * deep;
      return [path[i][0] + N[i][0] * k, r ? t : y0, -(path[i][1] + N[i][1] * k), i];
    };
  const cross = (o, a, b) => {
      const [u, v] = [a, b].map((q) => [q[0] - o[0], q[1] - o[1], q[2] - o[2]]);
      return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    },
    // folds: which edges (each opposite the corner of its number) are lines, 0 for none, higher is finer
    tri = (Q, folds, B) => {
      const A = Math.hypot(...cross(...Q)) || 1;
      Q.forEach((q, k) => {
        p.push(q[0], q[1], q[2]);
        n.push(...B[k]);
        const o = [Q[(k + 1) % 3], Q[(k + 2) % 3]],
          l = Math.hypot(o[1][0] - o[0][0], o[1][1] - o[0][1], o[1][2] - o[0][2]);
        for (let j = 0; j < 3; j++) e.push(folds[j] ? (j === k ? (A / l) * folds[j] : 0) : 50);
        s.push(S[q[3]], N[q[3]][0], -N[q[3]][1]);
      });
    };
  // a pane is one sheet, bent a little as it was set: its normal turns from corner to corner
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b, c, d] = [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)],
      [na, nb, nc, nd] = [cross(a, b, d), cross(b, c, a), cross(c, d, b), cross(d, a, c)].map((m) => {
        const l = Math.hypot(...m) || 1;
        return m.map((q) => q / l);
      });
    tri([a, b, c], [1, 0, 0], [na, nb, nc]);
    tri([a, c, d], [0.7, 1, 0], [na, nc, nd]);
  }
  return { p, n, e, s, floor, y0, roof: roof - y0 };
}
let D;
export function raisePleats({ p, n, e, s, floor, y0, roof }) {
  const g = new THREE.BufferGeometry(),
    f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
  g.setAttribute('position', f(p, 3));
  g.setAttribute('normal', f(n, 3));
  g.setAttribute('aE', f(e, 3));
  g.setAttribute('aS', f(s, 3));
  g.computeBoundingSphere();
  D ??= mat(DVS, DFS, {}, { side: 2 });
  const u = { uFloor: { value: floor }, uBase: { value: y0 }, uTop: { value: roof }, ...lights };
  return add(g, mat(VS, COMMON + FS, u, { side: 2 }), D);
}
