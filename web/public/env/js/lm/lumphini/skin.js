// How the park's models are drawn. Shapes are built with the bridges' modelling kit (js/lm/bridges/mason.js) and wear its surfaces; here
// they are shown in three ways:
//   Quarter   everything that stands in one part of the park, drawn close by, one mesh each
//   distant   plain models of all the buildings in one mesh, each giving way to its quarter dot by dot
//   Copies    many copies of one small model (lamps, seats, boats), only those near the eye; live ones may move every frame
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { FS as SURFACES, geometry, lamps } from '../bridges/shade.js';
export const QUARTERS = 10;
export const K = { v: 1 }; // reach of everything: less on phones, more through a long lens
const fades = { value: new Float32Array(QUARTERS) };
const VS = `
attribute vec4 aC, aF;
attribute vec2 aW;
#ifdef FAR
attribute float aS;
uniform float uFades[${QUARTERS}];
#endif
#ifdef COPIES
attribute vec4 iA, iB;  // place and turn; size and tint
uniform vec2 uBand;     // where a copy starts to dissolve and where it is gone
uniform float uFrom;    // nearer than this another model stands in
#else
uniform float uFade;
#endif
varying vec3 vP, vN, vC, vF, vW;
flat varying vec2 vM;
void main() {
  vP = position;
  vN = normal;
  vC = aC.rgb * aC.rgb;
  vF = aF.rgb * aF.rgb * 4.;
  vW = vec3(aW, aF.a);
  vM = vec2(floor(aC.a * 255. + .5), 1.);
#ifdef COPIES
  float c = cos(iA.w), s = sin(iA.w);
  vP = vec3(c * vP.x + s * vP.z, vP.y, c * vP.z - s * vP.x) * iB.x + iA.xyz;
  vN = vec3(c * vN.x + s * vN.z, vN.y, c * vN.z - s * vN.x);
  if (aC.r + aC.g + aC.b > 2.99) vC = iB.yzw;
  float d = length(uCam - iA.xyz);
  vM.y = 1. - smoothstep(uBand.x, uBand.y, d);
  if (d < uFrom) vM.y = 0.;
#elif defined(FAR)
  vM.y = uFades[int(aS + .5)];
#else
  vM.y = uFade;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
#ifdef FAR
  if (vM.y >= 1.) gl_Position = vec4(2., 2., 2., 1.);
#else
  if (vM.y <= 0.) gl_Position = vec4(2., 2., 2., 1.);
#endif
}
`;
// Two surfaces of the kit are drawn with more care for the houses of the park. Windows, whose u is 1000 plus twice their number plus 0..1
// and whose v runs 0..1, open into a room: a ceiling with a strip light, a back wall with shelves, curtains drawn more or less. Plaster has streaks
// under the sills and eaves, a foot splashed by rain, and squares that were painted anew.
const HOUSE = `
  } else if (m == 7 && w.x > 999.) {
    float k = floor(w.x * .5 - 500.), r1 = h11(k * 1.7 + 3.), r2 = h11(k * 3.1 + 1.), r3 = h11(k * 5.3 + 7.);
    vec2 u = vec2(w.x - 1000. - 2. * k, w.y), s = (u - vec2(.5, .42)) * 1.6;
    vec3 D = vec3(-dot(V, X), -V.y, max(dot(V, N), .06));
    float tb = 3.6 / D.z, ts = (1.7 * sign(D.x + 1e-4) - s.x) / (D.x + 1e-4), th = ((D.y > 0. ? 1.25 : -1.5) - s.y) / (D.y + 1e-4), t = min(tb, min(ts, th));
    vec3 Q = vec3(s, 0.) + D * t;
    vec3 c;
    if (t == tb) {
      vec2 b = floor(vec2(Q.x * 1.6, Q.y * 2.6) + r3 * 9.);
      c = vec3(.62, .58, .50) * (Q.y < .2 && r2 > .35 ? .30 + .65 * h21(b) : 1.);
    } else if (t == th) c = D.y > 0. ? vec3(.80) + 7. * pulse(Q.x + .3 * r3, -.10, .10, .04) * step(.25, abs(fract(Q.z * .45) - .5)) : vec3(.20, .17, .14);
    else c = vec3(.52, .49, .43);
    c *= .55 + .45 / (1. + .10 * t * t);
    float drawn = r1 < .30 ? .50 : r1 < .62 ? .12 + .26 * r3 : 0., side = min(u.x, 1. - u.x), fold = .72 + .28 * sin(u.x * 46. + sin(u.y * 3. + k) * 1.4);
    vec3 cloth = r2 < .5 ? vec3(.58, .54, .46) : r2 < .8 ? vec3(.36, .42, .46) : vec3(.50, .40, .30);
    float hung = smoothstep(drawn + .012, drawn - .012, side), slat = r1 > .74 ? step(1. - .75 * r3, u.y) : 0.;
    c = mix(c, cloth * fold * .85, hung);
    c = mix(c, vec3(.60, .59, .55) * (.70 + .30 * smoothstep(.2, .6, abs(fract(u.y * 26.) - .5) * 2.)), slat);
    float F = .05 + .95 * pow(1. - max(dot(N, V), 0.), 5.);
    vec3 j = N + (vec3(r1, r2, r3) - .5) * .02;
    e = envMap(reflect(-V, normalize(j)), .04) * F + c * L * 1.35;
    L = vec3(0.);
    a = c * .10;
    ro = .3;
  } else if (m == 14 && flat_ < .5) {
    float drip = smoothstep(.50, .80, ns(vec2(h * .71, vP.y * .021)).g) * .5 + smoothstep(.48, .80, ns(vec2(h * 2.3, vP.y * .05)).r) * .5;
    vec2 p = floor(vec2(h * .21 + n.a, vP.y * .34 + n.b));
    a *= (.90 + .16 * n.r) * (.95 + .10 * g.g) * (1. - .11 * drip * near) * (h21(p) > .86 ? .93 : 1.);
    float foot = smoothstep(.95, .0, vP.y + (q.r - .5) * .7);
    a = mix(a, a * vec3(.60, .54, .44), foot * .55);
    a = mix(a, a * vec3(.52, .56, .44), smoothstep(.62, .80, g.b * .6 + q.g * .4) * smoothstep(3.2, .2, vP.y) * .5);
    a *= mix(1., .95 + .10 * q.a, fine);
    ro = .8;
`;
const VERT = 'uniform vec3 uCam;\n' + VS,
  DEPTH = 'void main() { gl_FragColor = vec4(1.); }',
  FACE = COMMON + SURFACES.replace('\n  } else if (m == 7) {', HOUSE + '  } else if (m == 7) {');
const pair = (u, defines) => {
  const o = { side: 2, defines };
  return [E.mat(VERT, FACE, { uLamps: lamps, ...u }, o), E.mat(VERT, DEPTH, u, o)];
};
// ---- one part of the park, close by ----
export class Quarter {
  // b: a finished Mason; id: its place in the list of fades; reach: metres from its edge at which it is there in full and gone
  constructor(b, id, reach = [200, 290], caster = true) {
    const u = { uFade: { value: 0 } },
      [m, s] = pair(u, {});
    this.id = id;
    this.reach = reach;
    this.fade = u.uFade;
    this.tris = b.tris;
    this.o = E.add(E.frugal(geometry(b.done())), m, caster ? s : null, 0, 'lumphini ' + id);
    this.o.g.computeBoundingBox();
    this.box = this.o.g.boundingBox;
    this.grown = 0;
    this.show(0);
  }
  show(f) {
    const o = this.o,
      was = !!o.b?.visible;
    this.fade.value = f;
    o.a.visible = f > 0;
    if (o.b) o.b.visible = f > 0.5;
    if (o.b && was !== o.b.visible) E.shadowsDirty();
  }
  update(eye, dt, still) {
    const d = this.box.distanceToPoint(eye) / K.v,
      [a, b] = this.reach;
    this.grown = still ? 1 : Math.min(1, this.grown + dt * 1.6);
    const t = Math.max(0, Math.min(1, (b - d) / (b - a))),
      f = Math.min(this.grown, t * t * (3 - 2 * t));
    if (f !== this.fade.value) this.show(f);
    if (this.id >= 0) fades.value[this.id] = f;
  }
}
// ---- the plain models: list of [Mason, id] ----
export function distant(list) {
  const nv = list.reduce((n, [b]) => n + b.nv, 0),
    ni = list.reduce((n, [b]) => n + b.ni, 0),
    M = {
      p: new Float32Array(nv * 3),
      n: new Int8Array(nv * 4),
      c: new Uint8Array(nv * 4),
      f: new Uint8Array(nv * 4),
      w: new Float32Array(nv * 2),
      s: new Float32Array(nv),
      i: new Uint32Array(ni),
    };
  let v = 0,
    i = 0;
  for (const [b, id] of list) {
    const o = b.done();
    M.p.set(o.p, v * 3);
    M.w.set(o.w, v * 2);
    for (const k of ['n', 'c', 'f']) M[k].set(o[k], v * 4);
    M.s.fill(id, v, v + b.nv);
    for (const q of o.i) M.i[i++] = q + v;
    v += b.nv;
  }
  const [m, s] = pair({ uFades: fades }, { FAR: 1 });
  return E.add(geometry(M), m, s, 0, 'lumphini far');
}
// ---- many copies of one model ----
const all = [];
export class Copies {
  // f(b) builds the model in a Mason; rows: x, y (north), height, turn, size, tint r g b; o: { reach, from, shade, max, name }
  constructor(
    b,
    rows,
    { reach = 300, from = 0, shade = true, max = rows.length / 8, order = 0, name = 'copies', live = false } = {},
  ) {
    const src = geometry(b.done()),
      g = new THREE.InstancedBufferGeometry(),
      buf = (this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 8), 8).setUsage(THREE.DynamicDrawUsage)),
      u = { uBand: { value: new THREE.Vector2(reach * 0.8, reach) }, uFrom: { value: from } };
    g.setIndex(src.index);
    for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
    g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
    g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4));
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const [m, s] = pair(u, { COPIES: 1 });
    Object.assign(this, { rows: Float32Array.from(rows), reach, from, max, u, tris: b.tris, live });
    this.o = E.add(g, m, shade ? s : null, order, 'lumphini ' + name);
    this.o.a.visible = false;
    if (this.o.b) this.o.b.visible = false;
    all.push(this);
  }
  pick(eye) {
    const { rows, buf, max } = this,
      R = this.reach * K.v,
      from = Math.max(0, this.from * K.v - 5) ** 2,
      r2 = (R + 5) ** 2,
      A = buf.array;
    this.u.uBand.value.set(R * 0.8, R);
    this.u.uFrom.value = this.from * K.v;
    let n = 0;
    for (let i = 0; i < rows.length && n < max; i += 8) {
      const d = (rows[i] - eye.x) ** 2 + (rows[i + 1] + eye.z) ** 2 + (rows[i + 2] - eye.y) ** 2;
      if (d > r2 || d < from) continue;
      const k = n++ * 8;
      A[k] = rows[i];
      A[k + 1] = rows[i + 2];
      A[k + 2] = -rows[i + 1];
      for (let j = 3; j < 8; j++) A[k + j] = rows[i + j];
    }
    const { a, b, g } = this.o;
    g.instanceCount = n;
    buf.clearUpdateRanges();
    buf.addUpdateRange(0, n * 8);
    buf.needsUpdate = true;
    const turned = b && b.visible !== n > 0;
    a.visible = n > 0;
    if (b) b.visible = n > 0;
    return turned;
  }
}
const last = new THREE.Vector3(1e9, 0, 0);
let lastK = 0,
  held = 0;
// far from the park nothing small is left
export function hideCopies() {
  if (!held) return;
  held = 0;
  for (const c of all) for (const m of [c.o.a, c.o.b]) if (m) m.visible = false;
}
export function pickCopies(eye) {
  for (const c of all) if (c.live) c.pick(eye); // things that move
  if (held === all.length && lastK === K.v && last.distanceToSquared(eye) < 16) return;
  held = all.length;
  lastK = K.v;
  last.copy(eye);
  let turned = false;
  for (const c of all) if (!c.live) turned = c.pick(eye) || turned;
  if (turned) E.shadowsDirty();
}
