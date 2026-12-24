import * as THREE from 'three';

export interface HeadlightPoolOptions {
  /** Forward projection length in metres (default 11.5 m). */
  readonly lengthM?: number;
  /** Full spread width at the far end in metres (default 5.4 m). */
  readonly widthM?: number;
  /** Vertical offset above the local origin to sit cleanly on asphalt (default -0.58 m). */
  readonly groundOffsetY?: number;
  /** Forward start offset from the local origin (default 1.9 m). */
  readonly startOffsetZ?: number;
  /** Warm-white halogen pool tint (default 0xfff1cc). */
  readonly colorHex?: number;
  /** Base peak additive intensity (default 0.58). */
  readonly intensity?: number;
}

export const HEADLIGHT_POOL_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const HEADLIGHT_POOL_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;

varying vec2 vUv;

void main() {
  // vUv.y: 0 near bumper -> 1 far downroad
  float forward = clamp(vUv.y, 0.0, 1.0);
  float across = vUv.x * 2.0 - 1.0;

  // Two soft overlapping halogen beams fanning smoothly forward (zero faceted cone seams)
  float spread = mix(0.24, 0.78, pow(forward, 0.72));
  float centerOffset = mix(0.22, 0.30, forward);
  float beamL = exp(-pow((across + centerOffset) / spread, 2.0));
  float beamR = exp(-pow((across - centerOffset) / spread, 2.0));
  float combined = max(beamL, beamR) + 0.25 * min(beamL, beamR);

  // Smooth fade-in at bumper and long soft fade-out downrange
  float nearFade = smoothstep(0.0, 0.08, forward);
  float farFade = pow(1.0 - forward, 1.65);
  float sideEdge = 1.0 - smoothstep(0.65, 1.0, abs(across));

  float alpha = clamp(combined * nearFade * farFade * sideEdge * uIntensity, 0.0, 0.95);
  if (alpha < 0.004) {
    discard;
  }
  gl_FragColor = vec4(uColor * alpha, alpha);
}
`;

/**
 * Create a smooth ground-projected additive headlight pool mesh oriented toward `+z` forward.
 * Replaces faceted floating ConeGeometry beams with a soft road-hugging twin-beam lightmap pool.
 */
export function createHeadlightPoolMesh(options: HeadlightPoolOptions = {}): THREE.Mesh {
  const lengthM = options.lengthM ?? 11.5;
  const widthM = options.widthM ?? 5.4;
  const groundOffsetY = options.groundOffsetY ?? -0.58;
  const startOffsetZ = options.startOffsetZ ?? 1.9;
  const colorHex = options.colorHex ?? 0xfff1cc;
  const intensity = options.intensity ?? 0.58;

  const geometry = new THREE.PlaneGeometry(widthM, lengthM, 1, 1);
  // Orient flat on XZ plane with uv.y=0 at startOffsetZ and uv.y=1 at startOffsetZ + lengthM
  geometry.rotateX(-Math.PI / 2);
  geometry.rotateY(Math.PI);
  geometry.translate(0, groundOffsetY, startOffsetZ + lengthM * 0.5);

  const material = new THREE.ShaderMaterial({
    vertexShader: HEADLIGHT_POOL_VERTEX_SHADER,
    fragmentShader: HEADLIGHT_POOL_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -6,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'vehicle-headlight-pool';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

export const LAMP_GLOW_VERTEX_SHADER = /* glsl */ `
attribute float aGlowKind; // 0.0 = ground pool disc, 1.0 = elevated warm pearl globe halo

varying vec2 vUv;
varying float vGlowKind;
varying float vCamDist;

void main() {
  vUv = uv;
  vGlowKind = aGlowKind;

  vec3 pos = position;
  vec4 instCenter = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float camDist = length(cameraPosition - instCenter.xyz);
  vCamDist = camDist;

  // Slightly enlarge elevated pearl globes at Queen's Necklace overview distances so the arc glows crisply
  if (aGlowKind > 0.5) {
    float distScale = clamp(camDist / 160.0, 1.0, 3.8);
    // Billboard around camera-facing view axes in local instance space
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 worldPos = instCenter.xyz
      + vec3(0.0, 7.1, 0.0)
      + right * (pos.x * distScale)
      + up * (pos.y * distScale);
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  } else {
    vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
}
`;

export const LAMP_GLOW_FRAGMENT_SHADER = /* glsl */ `
uniform float uNightFactor;
uniform float uWetness;

varying vec2 vUv;
varying float vGlowKind;
varying float vCamDist;

void main() {
  if (uNightFactor < 0.02) {
    discard;
  }
  vec2 centered = vUv * 2.0 - 1.0;
  float r = length(centered);
  if (r > 1.0) {
    discard;
  }

  float nightGain = smoothstep(0.08, 0.72, uNightFactor);
  if (vGlowKind > 0.5) {
    // Warm golden amber Queen's Necklace pearl halo
    float core = exp(-r * r * 14.0);
    float halo = exp(-r * r * 3.8) * 0.42;
    vec3 col = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.90, 0.62), core);
    float strength = (core * 1.35 + halo) * nightGain;
    gl_FragColor = vec4(col * strength, strength);
  } else {
    // Soft additive amber road/promenade light pool (stronger on wet monsoon asphalt)
    float pool = pow(1.0 - r, 2.2) * (0.34 + 0.18 * uWetness) * nightGain;
    vec3 col = vec3(1.0, 0.68, 0.28);
    gl_FragColor = vec4(col * pool, pool);
  }
}
`;

/**
 * Shared geometry containing one ground light-pool disc (`aGlowKind = 0`) and one
 * billboarded elevated amber pearl halo (`aGlowKind = 1`) per Queen's Necklace lamp.
 */
export function createMarineDriveGlowGeometry(): THREE.BufferGeometry {
  const pool = new THREE.PlaneGeometry(16.0, 16.0, 1, 1);
  pool.rotateX(-Math.PI / 2);
  pool.translate(0, 0.18, 0);

  const halo = new THREE.PlaneGeometry(5.6, 5.6, 1, 1);

  const poolNi = pool.toNonIndexed();
  const haloNi = halo.toNonIndexed();
  pool.dispose();
  halo.dispose();

  const pPos = poolNi.getAttribute('position');
  const pUv = poolNi.getAttribute('uv');
  const hPos = haloNi.getAttribute('position');
  const hUv = haloNi.getAttribute('uv');

  const total = pPos.count + hPos.count;
  const posArr = new Float32Array(total * 3);
  const uvArr = new Float32Array(total * 2);
  const kindArr = new Float32Array(total);

  posArr.set(pPos.array, 0);
  uvArr.set(pUv.array, 0);
  kindArr.fill(0.0, 0, pPos.count);

  posArr.set(hPos.array, pPos.count * 3);
  uvArr.set(hUv.array, pPos.count * 2);
  kindArr.fill(1.0, pPos.count, total);

  poolNi.dispose();
  haloNi.dispose();

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  geom.setAttribute('aGlowKind', new THREE.BufferAttribute(kindArr, 1));
  geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 18);
  return geom;
}

export function createMarineDriveGlowMaterial(
  uNightFactor: { value: number },
  uWetness: { value: number },
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: LAMP_GLOW_VERTEX_SHADER,
    fragmentShader: LAMP_GLOW_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uNightFactor,
      uWetness,
    },
  });
}
