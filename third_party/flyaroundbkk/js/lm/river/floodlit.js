// Pieces whose floodlights are worked out lamp by lamp when they are built: every corner of the model keeps the light that reaches it,
// so a bell of white plaster glows evenly from its foot and a church front carries the overlapping cones of real lamps.
// Same materials as the solids of the kit; one mesh per call.
import * as THREE from 'three';
import { add, mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { SOLID_VS, SOLID_FS } from '../../hero/solid.js';
import { lights } from '../../hero/pool.js';
import { lin } from '../../hero/style.js';
import { Build } from '../../build.js';
const VS = SOLID_VS.replace('void main() {', 'attribute vec3 aF;\nvarying vec3 vF;\nvoid main() {\n  vF = aF;'),
  FS = SOLID_FS.replace('void main() {', 'varying vec3 vF;\nvoid main() {')
    // rain has drawn grey runs down the plaster
    .replace(
      'if (al < .995',
      `if (m == 36) {  // brick in half bond; the joints fade out before they would shimmer
    vec2 tg = normalize(vec2(-N.z, N.x) + 1e-5), q = vec2(dot(vP.xz, tg) / .24, vP.y / .075), w = fwidth(q) + 1e-4;
    q.x += .5 * step(.5, fract(q.y * .5));
    vec2 id = floor(q), f = abs(fract(q) - .5);
    float joint = max(smoothstep(.42 - w.y, .42 + w.y, f.y), smoothstep(.46 - w.x, .46 + w.x, f.x)), nr = 1. - smoothstep(.25, .7, w.y);
    a *= mix(1., .82 + .36 * fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5), nr);
    a = mix(a, vec3(.42, .38, .33), joint * nr * .55 + (1. - nr) * .09);
    a *= .80 + .38 * n.r;
    // some courses were burnt darker, and the wall is grimy under its ledges
    a *= mix(vec3(1.), vec3(.78, .74, .74), smoothstep(.45, .75, ns(vec2(dot(vP.xz, tg) * .035, vP.y * .11)).g));
  }
  if (m == 33) {
    float run = smoothstep(.50, .78, ns(vec2(vW.x * .21, vW.y * .016)).g) * side, spot = smoothstep(.55, .8, ns(vec2(vW.x * .06, vW.y * .05)).b);
    a *= mix(vec3(1.), vec3(.70, .70, .66), (.55 * run + .25 * spot) * (1. - smoothstep(.5, .9, N.y)));
    a *= mix(vec3(1.), vec3(.74, .72, .66), smoothstep(.6, .95, N.y));
  }
  if (al < .995`,
    )
    .replace('vec4(c + e, 1.)', 'vec4(c + e + a * vF * uNight * (.94 + .12 * n.g) * (m == 28 ? 0. : 1.), 1.)');
const DVS = 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  DFS = 'void main(){gl_FragColor=vec4(1.);}';
let main, shade;
// cuts long edges in half until none is longer than `cut`, the same way on both sides of an edge, so no cracks open
function split(g, cut) {
  const A = ['position', 'normal', 'aC', 'aM', 'aW'].map((n) => g.attributes[n]),
    out = A.map(() => []),
    size = A.map((a) => a.itemSize),
    get = (i) => A.map((a, k) => Array.from(a.array.subarray(i * size[k], (i + 1) * size[k]))),
    half = (p, q) => p.map((a, k) => (k === 3 ? a : a.map((v, j) => (v + q[k][j]) / 2))),
    len = (p, q) => Math.hypot(p[0][0] - q[0][0], p[0][1] - q[0][1], p[0][2] - q[0][2]);
  const walk = (a, b, c, d) => {
    const l = [len(a, b), len(b, c), len(c, a)],
      m = Math.max(...l);
    if (m <= cut || d > 12) {
      for (const v of [a, b, c]) v.forEach((x, k) => out[k].push(...x));
      return;
    }
    if (m === l[0]) { const h = half(a, b); walk(a, h, c, d + 1); walk(h, b, c, d + 1); } // prettier-ignore
    else if (m === l[1]) { const h = half(b, c); walk(a, b, h, d + 1); walk(a, h, c, d + 1); } // prettier-ignore
    else { const h = half(c, a); walk(a, b, h, d + 1); walk(h, b, c, d + 1); } // prettier-ignore
  };
  for (let i = 0; i < A[0].count; i += 3) walk(get(i), get(i + 1), get(i + 2), 0);
  const o = new THREE.BufferGeometry();
  ['position', 'normal', 'aC', 'aM', 'aW'].forEach((n, k) =>
    o.setAttribute(n, new THREE.BufferAttribute(new Float32Array(out[k]), size[k])),
  );
  return o;
}
export const BRICK = 36; // one more material, beside those of the kit
// lamps: { at: [east, north, height], aim: [east, north, height], color, power, wide: half angle of the cone in radians, near: metres at which
// the light has fallen to half }
export function floodlit(k, lamps, f, { cut = 4.5 } = {}) {
  k.step(() => {
    const b = new Build();
    f(b);
    const g = split(b.geo(), cut),
      P = g.attributes.position.array,
      N = g.attributes.normal.array,
      F = new Float32Array(P.length),
      S = lamps.map(({ at, aim, color = 0xffd9a8, power = 1, wide = 0.7, near = 9 }) => {
        const d = aim && [aim[0] - at[0], aim[2] - at[2], -(aim[1] - at[1])],
          l = d && Math.hypot(...d);
        return {
          p: [at[0], at[2], -at[1]],
          d: d && d.map((v) => v / l),
          c: lin(color).map((v) => v * power),
          cos: Math.cos(wide),
          r: near * near,
        };
      });
    for (let i = 0; i < P.length; i += 3)
      for (const s of S) {
        const x = s.p[0] - P[i],
          y = s.p[1] - P[i + 1],
          z = s.p[2] - P[i + 2],
          q = x * x + y * y + z * z,
          l = Math.sqrt(q) + 1e-3,
          nl = (x * N[i] + y * N[i + 1] + z * N[i + 2]) / l;
        // a little wrap: light also comes off the ground around the lamp
        let e = (Math.max(nl, 0) * 0.92 + Math.max(nl * 0.5 + 0.5, 0) * 0.08) * (s.r / (q + s.r));
        if (s.d) {
          const c = -(x * s.d[0] + y * s.d[1] + z * s.d[2]) / l,
            t = Math.min(1, Math.max(0, (c - s.cos) / ((1 - s.cos) * 0.75)));
          e *= t * t * (3 - 2 * t) + 0.02;
        }
        if (e < 1e-4) continue;
        for (let j = 0; j < 3; j++) F[i + j] += s.c[j] * e;
      }
    g.setAttribute('aF', new THREE.BufferAttribute(F, 3));
    g.computeBoundingSphere();
    main ??= mat(VS, COMMON + FS, { ...lights }, { side: 2 });
    shade ??= mat(DVS, DFS, {}, { side: 2 });
    (k.owns ??= []).push(add(g, main, shade));
  });
}
