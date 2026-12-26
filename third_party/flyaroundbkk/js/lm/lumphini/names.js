// The park's name in plain letters on the walls beside its two main gates.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { GATES } from './works.js';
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
  float k = texture2D(tName, vU).r;
  if (k < .4) discard;
  vec3 a = vec3(.44, .33, .13);
  gl_FragColor = vec4(lit(a, vN, vP, .4, .6, .04, 1.) + a * uNight * 1.6, 1.);
}
`;
let sign;
export async function names() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 192);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 92px Sarabun, "Noto Sans Thai", sans-serif';
  g.fillText('สวนลุมพินี', 512, 62);
  g.font = '700 58px Sarabun, Georgia, serif';
  g.letterSpacing = '10px';
  g.fillText('LUMPHINI PARK', 512, 146);
  const p = [],
    n = [],
    u = [],
    I = [];
  for (const [x, y, a, w, big] of GATES) {
    if (!big) continue;
    const r = ((a + 90) * Math.PI) / 180,
      X = [Math.cos(r), Math.sin(r)],
      Y = [Math.sin(r), -Math.cos(r)];
    for (const s of [1, -1])
      for (const f of [1, -1]) {
        // on both faces of both wing walls
        const m = s * (w / 2 + 3.8),
          k = p.length / 3;
        for (const [i, h] of [
          [-1, 0.72],
          [1, 0.72],
          [1, 1.62],
          [-1, 1.62],
        ]) {
          const e = m + i * f * 2.3;
          p.push(x + X[0] * e + Y[0] * f * 0.215, h, -(y + X[1] * e + Y[1] * f * 0.215));
          n.push(Y[0] * f, 0, -Y[1] * f);
          u.push((i + 1) / 2, h > 1 ? 1 : 0);
        }
        I.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
  }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
  q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2));
  q.setIndex(I);
  q.computeBoundingSphere();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  sign = E.add(q, E.mat(VS, COMMON + FS, { tName: { value: t } }, { side: 2 }), null, 0, 'lumphini names').a;
}
export const namesUpdate = (eye) => {
  if (sign) sign.visible = GATES.some(([x, y, , , big]) => big && Math.hypot(x - eye.x, y + eye.z) < 220);
};
