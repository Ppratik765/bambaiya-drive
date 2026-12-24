import * as THREE from 'three';
import type { QualityPreset } from '../core/worldInterfaces.ts';

const POSTFX_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const POSTFX_BRIGHT_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform float uThreshold;
varying vec2 vUv;

void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float soft = smoothstep(uThreshold, uThreshold + 0.35, luma);
  gl_FragColor = vec4(c * soft, 1.0);
}
`;

const POSTFX_COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tBloom;
uniform vec2 uTexelSize;
uniform float uStrength;
varying vec2 vUv;

void main() {
  vec3 base = texture2D(tColor, vUv).rgb;
  // Compact 5-tap cross blur on half-res bright pass (single cheap pass)
  vec3 b = texture2D(tBloom, vUv).rgb * 0.32
    + texture2D(tBloom, vUv + vec2(uTexelSize.x * 2.0, 0.0)).rgb * 0.17
    + texture2D(tBloom, vUv - vec2(uTexelSize.x * 2.0, 0.0)).rgb * 0.17
    + texture2D(tBloom, vUv + vec2(0.0, uTexelSize.y * 2.0)).rgb * 0.17
    + texture2D(tBloom, vUv - vec2(0.0, uTexelSize.y * 2.0)).rgb * 0.17;
  gl_FragColor = vec4(base + b * uStrength, 1.0);
}
`;

export interface PostFxPipeline {
  readonly enabled: boolean;
  setPreset(preset: QualityPreset): void;
  setNightFactor(nightFactor: number): void;
  resize(width: number, height: number, pixelRatio: number): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
}

/**
 * Minimal zero-dependency bloom post-process.
 * Strictly disabled on `low` preset so draw calls and frame time stay well under budget.
 */
export function createPostFxPipeline(
  renderer: THREE.WebGLRenderer,
  initialPreset: QualityPreset,
  width: number,
  height: number,
): PostFxPipeline {
  let active = initialPreset.name !== 'low';
  let strength = 0.22;
  let threshold = 0.92;
  let lastW = Math.max(width, 2);
  let lastH = Math.max(height, 2);
  let lastPixelRatio = 1;

  let sceneTarget: THREE.WebGLRenderTarget | null = null;
  let bloomTarget: THREE.WebGLRenderTarget | null = null;
  let quadGeo: THREE.PlaneGeometry | null = null;
  let orthoCam: THREE.OrthographicCamera | null = null;
  let brightMat: THREE.ShaderMaterial | null = null;
  let compositeMat: THREE.ShaderMaterial | null = null;
  let brightScene: THREE.Scene | null = null;
  let compScene: THREE.Scene | null = null;

  const ensureTargets = (): void => {
    if (sceneTarget && bloomTarget && brightMat && compositeMat) {
      return;
    }
    const rw = Math.max(Math.floor(lastW * lastPixelRatio), 2);
    const rh = Math.max(Math.floor(lastH * lastPixelRatio), 2);
    const bw = Math.max(Math.floor(rw * 0.5), 1);
    const bh = Math.max(Math.floor(rh * 0.5), 1);

    sceneTarget = new THREE.WebGLRenderTarget(rw, rh, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    });
    bloomTarget = new THREE.WebGLRenderTarget(bw, bh, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    quadGeo = new THREE.PlaneGeometry(2, 2);
    orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    brightMat = new THREE.ShaderMaterial({
      vertexShader: POSTFX_VERT,
      fragmentShader: POSTFX_BRIGHT_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: sceneTarget.texture },
        uThreshold: { value: threshold },
      },
    });
    compositeMat = new THREE.ShaderMaterial({
      vertexShader: POSTFX_VERT,
      fragmentShader: POSTFX_COMPOSITE_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: sceneTarget.texture },
        tBloom: { value: bloomTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / bw, 1 / bh) },
        uStrength: { value: strength },
      },
    });

    brightScene = new THREE.Scene();
    brightScene.add(new THREE.Mesh(quadGeo, brightMat));
    compScene = new THREE.Scene();
    compScene.add(new THREE.Mesh(quadGeo, compositeMat));
  };

  const setPreset = (preset: QualityPreset): void => {
    active = preset.name !== 'low';
  };

  const setNightFactor = (nightFactor: number): void => {
    threshold = THREE.MathUtils.lerp(0.95, 0.72, nightFactor);
    strength = THREE.MathUtils.lerp(0.16, 0.36, nightFactor);
    if (brightMat) {
      brightMat.uniforms.uThreshold!.value = threshold;
    }
    if (compositeMat) {
      compositeMat.uniforms.uStrength!.value = strength;
    }
  };

  const resize = (nextW: number, nextH: number, pixelRatio: number): void => {
    lastW = Math.max(nextW, 2);
    lastH = Math.max(nextH, 2);
    lastPixelRatio = pixelRatio;
    if (!sceneTarget || !bloomTarget || !compositeMat) {
      return;
    }
    const rw = Math.max(Math.floor(lastW * lastPixelRatio), 2);
    const rh = Math.max(Math.floor(lastH * lastPixelRatio), 2);
    sceneTarget.setSize(rw, rh);
    const bw = Math.max(Math.floor(rw * 0.5), 1);
    const bh = Math.max(Math.floor(rh * 0.5), 1);
    bloomTarget.setSize(bw, bh);
    (compositeMat.uniforms.uTexelSize!.value as THREE.Vector2).set(1 / bw, 1 / bh);
  };

  const render = (scene: THREE.Scene, camera: THREE.Camera): void => {
    if (!active) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    ensureTargets();
    renderer.setRenderTarget(sceneTarget);
    renderer.render(scene, camera);

    renderer.setRenderTarget(bloomTarget);
    renderer.render(brightScene!, orthoCam!);

    renderer.setRenderTarget(null);
    renderer.render(compScene!, orthoCam!);
  };

  const dispose = (): void => {
    sceneTarget?.dispose();
    bloomTarget?.dispose();
    quadGeo?.dispose();
    brightMat?.dispose();
    compositeMat?.dispose();
  };

  return {
    get enabled() {
      return active;
    },
    setPreset,
    setNightFactor,
    resize,
    render,
    dispose,
  };
}
