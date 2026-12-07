import * as THREE from 'three';

export interface PlaceholderSceneHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  resize: (width: number, height: number) => void;
  render: () => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = `
varying vec3 vWorldDirection;
void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldDirection = normalize(worldPosition.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const SKY_FRAGMENT_SHADER = `
varying vec3 vWorldDirection;
uniform vec3 uZenithColor;
uniform vec3 uHorizonColor;
uniform vec3 uGroundColor;
void main() {
  float h = clamp(vWorldDirection.y, -1.0, 1.0);
  vec3 sky = mix(uHorizonColor, uZenithColor, pow(max(h, 0.0), 0.55));
  vec3 col = h >= 0.0 ? sky : mix(uHorizonColor, uGroundColor, pow(-h, 0.5));
  gl_FragColor = vec4(col, 1.0);
}
`;

interface BoxSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: number;
}

const PLACEHOLDER_BOXES: readonly BoxSpec[] = [
  // Art Deco cream/pastel cluster
  { x: -32, z: -28, w: 18, h: 22, d: 14, color: 0xf4e4c1 },
  { x: -10, z: -32, w: 16, h: 18, d: 16, color: 0xe6b89c },
  { x: 14, z: -26, w: 20, h: 26, d: 14, color: 0xd9e4dd },
  // Heritage basalt & terracotta
  { x: -42, z: 10, w: 24, h: 30, d: 18, color: 0xc97b63 },
  { x: 26, z: 18, w: 22, h: 36, d: 22, color: 0x6b705c },
  // High-rise glass silhouettes
  { x: 64, z: -56, w: 24, h: 78, d: 24, color: 0x457b9d },
  { x: 96, z: -36, w: 20, h: 64, d: 20, color: 0x3d5a80 },
  { x: -72, z: -64, w: 22, h: 52, d: 22, color: 0x5c677d },
  // Kaali-peeli taxi & BEST red reference markers near origin
  { x: 0, z: 6, w: 2.2, h: 1.6, d: 4.4, color: 0xfacc15 },
  { x: 8, z: 10, w: 2.6, h: 4.2, d: 10.0, color: 0xdc2626 },
  { x: -8, z: 12, w: 1.5, h: 1.7, d: 2.8, color: 0x16a34a },
  // Coastal strip accents
  { x: -110, z: 40, w: 14, h: 14, d: 48, color: 0x98c1d9 },
  { x: 52, z: 68, w: 28, h: 16, d: 20, color: 0xe9c46a },
  { x: -24, z: 72, w: 18, h: 24, d: 18, color: 0xa8dadc },
];

/**
 * Create the M0 placeholder WebGL2 scene with procedural sky, tile grid,
 * instanced coloured boxes, and explicit GPU resource disposal.
 */
export function createPlaceholderScene(container: HTMLElement): PlaceholderSceneHandle {
  const canvas = document.createElement('canvas');
  const gl2 = canvas.getContext('webgl2', {
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!gl2) {
    throw new Error('WebGL2 context is unavailable on this device.');
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl2,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(
    container.clientWidth || window.innerWidth,
    container.clientHeight || window.innerHeight,
    false,
  );
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc7d6e6, 0.0011);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(65, width / Math.max(height, 1), 0.25, 3000);
  camera.position.set(0, 24, 58);
  camera.lookAt(0, 6, 0);

  // Procedural sky dome
  const skyGeometry = new THREE.SphereGeometry(1800, 24, 16);
  const skyMaterial = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color(0x1f5c99) },
      uHorizonColor: { value: new THREE.Color(0xd7e3ec) },
      uGroundColor: { value: new THREE.Color(0x2a3140) },
    },
  });
  const skyMesh = new THREE.Mesh(skyGeometry, skyMaterial);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x3c4252, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sunLight.position.set(160, 220, 120);
  scene.add(sunLight);

  // Flat placeholder ground + 256 m tile grid (2048 m = 8 x 256 m tiles across)
  const groundGeometry = new THREE.PlaneGeometry(2048, 2048);
  groundGeometry.rotateX(-Math.PI / 2);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x262c38,
    roughness: 0.92,
    metalness: 0.05,
  });
  const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
  scene.add(groundMesh);

  const tileGrid = new THREE.GridHelper(2048, 8, 0x38bdf8, 0x475569);
  tileGrid.position.y = 0.04;
  scene.add(tileGrid);

  const fineGrid = new THREE.GridHelper(512, 32, 0x64748b, 0x334155);
  fineGrid.position.y = 0.06;
  scene.add(fineGrid);

  // Single instanced draw call for all placeholder boxes
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const boxMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    metalness: 0.1,
  });
  const boxesMesh = new THREE.InstancedMesh(boxGeometry, boxMaterial, PLACEHOLDER_BOXES.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < PLACEHOLDER_BOXES.length; i += 1) {
    const spec = PLACEHOLDER_BOXES[i]!;
    dummy.position.set(spec.x, spec.h * 0.5, spec.z);
    dummy.scale.set(spec.w, spec.h, spec.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    boxesMesh.setMatrixAt(i, dummy.matrix);
    color.setHex(spec.color);
    boxesMesh.setColorAt(i, color);
  }
  boxesMesh.instanceMatrix.needsUpdate = true;
  if (boxesMesh.instanceColor) {
    boxesMesh.instanceColor.needsUpdate = true;
  }
  scene.add(boxesMesh);

  const resize = (nextW: number, nextH: number): void => {
    const safeW = Math.max(nextW, 1);
    const safeH = Math.max(nextH, 1);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    renderer.setSize(safeW, safeH, false);
  };

  const render = (): void => {
    renderer.render(scene, camera);
  };

  const dispose = (): void => {
    skyGeometry.dispose();
    skyMaterial.dispose();
    groundGeometry.dispose();
    groundMaterial.dispose();
    boxGeometry.dispose();
    boxMaterial.dispose();
    tileGrid.dispose();
    fineGrid.dispose();
    renderer.dispose();
    canvas.remove();
  };

  return { renderer, scene, camera, resize, render, dispose };
}
