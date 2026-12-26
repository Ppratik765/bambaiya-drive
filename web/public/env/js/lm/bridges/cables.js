// Stay cables: one ribbon each, turned to the eye and shaded as a round rope, laid over the picture by the share of each pixel it covers, so
// that it stays slender without shimmering. That can only be done once haze and sky are in the picture, because the sky is added on top of
// everything that leaves no depth; so the cables are drawn in the pass after the haze and bring their own share of it. Within 700 m the parts
// that fill whole pixels are drawn in the scene as well, for their depth. The river mirrors them in a third draw.
import * as THREE from 'three';
import { mat, scene, shadowScene, camera, Q, dbg } from '../../engine.js';
import { hooks } from '../../hooks.js';
import { COMMON } from '../../shade/common.js';
import { lamps } from './shade.js';
const VS = `
attribute vec2 aT;
attribute vec4 iA, iB, iC, iL;  // ends and radius; colour and seed; light after dark at the lower end and what remains at the top
uniform vec3 uCam, uSun;
uniform float uPxl, uEyes;
varying vec3 vP, vC;
varying vec4 vK, vL;  // across the cable from its middle, its radius, the width of a pixel, and along it; its light
varying vec4 vS;  // across the cable; its length
void main() {
  float t = aT.x, l = length(iB.xyz - iA.xyz);
  vec3 p = mix(iA.xyz, iB.xyz, t), dir = (iB.xyz - iA.xyz) / l;
#ifdef SHADOW
  vec3 v = uSun;
  float w = max(iA.w, .16), dist = 1.;
#else
  vec3 v = uCam - p;
  float dist = length(v), w = iA.w + dist * uPxl * .75;
#endif
  vec3 n = normalize(cross(dir, v / dist) + 1e-5);
  p += n * aT.y * w;
  vP = p;
  vC = iC.rgb;
  vL = vec4(iL.rgb, iL.w);
  vK = vec4(aT.y * w, iA.w, dist * uPxl, t * l);
  vS = vec4(n, l);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
#ifdef MIRROR
  if (uEyes > .5) gl_Position = vec4(2., 2., 2., 1.);  // not for the eye itself
#endif
}
`;
const FS = `
uniform float uHaze, uLamps;
#ifdef OVER
uniform sampler2D tD;
uniform vec4 uNF;  // near, far, width and height of the picture
uniform vec3 uAir, uClose;  // what the haze does to red, green and blue; its colour over the first few hundred metres
float depth(float z) { return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }
#endif
varying vec3 vP, vC;
varying vec4 vK, vL;  // across the cable from its middle, its radius, the width of a pixel, and along it; its light
varying vec4 vS;  // across the cable; its length
void main() {
  float fw = fwidth(vK.w), r = vK.y, px = vK.z, cover = clamp((min(vK.x + px * .5, r) - max(vK.x - px * .5, -r)) / px, 0., 1.);
#ifdef SOLID
  if (cover < .999) discard;
#endif
#ifdef OVER
  float z = depth(gl_FragCoord.z);
  if (cover <= 0. || depth(texture2D(tD, gl_FragCoord.xy / uNF.zw).r) < z - r - z * .002) discard;
#endif
  vec3 V = uCam - vP;
  float far = length(V), x = clamp(vK.x / r, -1., 1.), wide = smoothstep(.5, 1.2, r / px);
  V /= far;
  vec3 N = normalize(V * sqrt(max(1. - x * x, .04)) + normalize(vS.xyz) * x + vec3(0., .2 * (1. - wide), 0.));
  float rib = pulse(vK.w / .5 + x * .12, 0., .10, fw / .5) * wide;  // the thin fillet wound round the sheath against rain
  vec3 a = vC * (1. - .25 * rib);
  // lamps at the foot shine up along it: seen close, bright below and dark above
  float up = mix(1., .16 + .62 * clamp(.5 - .9 * N.y, 0., 1.), wide);
  // floodlight bleaches the yellow sheath towards pale gold; left alone it would turn orange
  vec3 glow = mix(a, dot(a, vec3(.4, .5, .1)) * vec3(1.15, 1., .6), .4) * .9;
  vec3 c = lit(a, N, vP, .42, 0., .05, .95) + glow * vL.rgb * up * mix(vL.w, 1., min(exp(-vK.w / 26.) + .55 * exp((vK.w - vS.w) / 18.), 1.)) * uLamps;
#ifdef SOLID
  gl_FragColor = vec4(c, 1.);
#else
  cover *= pow(min(2. * r / px, 1.), -.42);  // a little more than its true share: bright ropes catch the eye
#ifdef OVER
  float I = far * uHaze, f = 1. - exp(-I * 1.35);
  vec3 T = exp(-I * uAir), H = envMap(normalize(vec3(-V.x, .010 + max(-V.y, 0.) * .35, -V.z)), .57);
  c = c * T + mix(uClose, H, f * f * (3. - 2. * f)) * (1. - T);
#endif
  gl_FragColor = vec4(c, 1.) * min(cover, 1.);
#endif
}
`;
const pxl = { value: 0.001 },
  eyes = { value: 0 };
const blend = {
  side: 2,
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};
// rows: 16 numbers per cable, as Mason.stay() writes them
export function draw(rows) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array([0, 1, 0, -1, 1, 1, 1, -1]), 2));
  g.setIndex([0, 1, 3, 0, 3, 2]); // they hang so nearly straight that one piece is enough
  const buf = new THREE.InstancedInterleavedBuffer(Float32Array.from(rows), 16);
  ['iA', 'iB', 'iC', 'iL'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  g.instanceCount = rows.length / 16;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { uPxl: pxl, uEyes: eyes, uLamps: lamps },
    air = {
      ...u,
      uHaze: { value: 1e-4 },
      tD: { value: null },
      uNF: { value: new THREE.Vector4() },
      uAir: { value: null },
      uClose: { value: null },
    },
    solid = new THREE.Mesh(g, mat(VS, COMMON + FS, u, { side: 2, defines: { SOLID: 1 } })),
    mirrored = new THREE.Mesh(g, mat(VS, COMMON + FS, u, { ...blend, defines: { MIRROR: 1 } })),
    over = new THREE.Mesh(g, mat(VS, COMMON + FS, air, { ...blend, depthTest: false, defines: { OVER: 1 } })),
    shade = new THREE.Mesh(g, mat(VS, 'void main() { gl_FragColor = vec4(1.); }', {}, { side: 2, defines: { SHADOW: 1 } })),
    own = new THREE.Scene();
  for (const m of [solid, mirrored, over, shade]) m.matrixAutoUpdate = false;
  solid.renderOrder = mirrored.renderOrder = 1;
  solid.onBeforeRender = mirrored.onBeforeRender = (r, sc, cam) => {
    pxl.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (r.getRenderTarget()?.height || innerHeight);
    eyes.value = cam === camera ? 1 : 0;
  };
  scene.add(solid);
  scene.add(mirrored);
  shadowScene.add(shade);
  own.add(over);
  // ahead of the rain's mist and the points of light, which belong in front
  let seen = true;
  hooks.pass.fogged.unshift({
    on: () => seen,
    run({ T, D, nf, ty, renderer }, src) {
      const F = dbg.P.fog.uniforms;
      air.tD.value = D;
      air.uNF.value.set(nf.x, nf.y, T.w, T.h);
      air.uHaze.value = F.uHz.value;
      air.uAir.value = F.uHzC.value;
      air.uClose.value = F.uNear.value;
      pxl.value = (2 * ty) / T.h;
      renderer.setRenderTarget(src);
      renderer.render(own, camera);
      return src;
    },
  });
  return {
    n: rows.length / 16,
    shade,
    // from afar no cable fills a pixel, none throws a shadow that could be seen, and the river shows none
    reach(d, y) {
      seen = d < 16000;
      solid.visible = d < 700;
      mirrored.visible = Q.mirror && d < 2000 && y < 1500;
    },
  };
}
