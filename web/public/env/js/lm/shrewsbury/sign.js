// The school's name in plain dark letters on the white walls either side of the main entrance.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { W } from './plan.js';
import { FORUM } from './white.js';
const VS = `
varying vec3 vP;
varying vec2 vU;
flat varying vec3 vN;
void main() {
  vP = position;
  vU = uv;
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const FS = `
uniform sampler2D tName;
varying vec3 vP;
varying vec2 vU;
flat varying vec3 vN;
void main() {
  if (texture2D(tName, vU).r < .45) discard;
  gl_FragColor = vec4(lit(vec3(.016, .022, .075), vN, vP, .4, 0., .04, 1.), 1.);
}
`;
export let sign;
export function names() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 448;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 768, 448);
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  for (const [t, y, w, s] of [
    ['SHREWSBURY', 96, 800, 100],
    ['INTERNATIONAL', 204, 400, 100],
    ['SCHOOL', 312, 400, 100],
    ['BANGKOK', 410, 800, 54],
  ]) {
    g.font = `${w} ${s}px Montserrat, "Gill Sans", "Trebuchet MS", sans-serif`;
    g.letterSpacing = s < 60 ? '6px' : '1px';
    g.fillText(t, 8, y, 752);
  }
  const p = [],
    n = [],
    u = [],
    I = [],
    e = 24.23,
    N = [W([1, 0])[0] - W([0, 0])[0], 0, -(W([1, 0])[1] - W([0, 0])[1])];
  for (const v of [FORUM[0] - 6.4, FORUM[1] + 1.6]) {
    const k = p.length / 3;
    for (const [i, h] of [
      [0, 2.5],
      [1, 2.5],
      [1, 5.3],
      [0, 5.3],
    ]) {
      // prettier-ignore
      const [x, y] = W([e, v + i * 4.8]);
      p.push(x, h, -y);
      n.push(...N);
      u.push(i, h > 3 ? 1 : 0);
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
  q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2));
  q.setIndex(I);
  q.computeBoundingSphere();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  sign = E.add(q, E.mat(VS, COMMON + FS, { tName: { value: t } }, { side: 2 }), null, 0, 'shrewsbury names').a;
}
