import * as THREE from 'three';

export interface FlyCameraHandle {
  update: (dtSeconds: number) => void;
  dispose: () => void;
}

const BASE_SPEED_MPS = 28;
const FAST_MULTIPLIER = 3.2;
const LOOK_SENSITIVITY = 0.0022;
const MAX_PITCH = Math.PI / 2 - 0.02;

/**
 * Free-fly camera controller (WASD + mouse look + Shift fast, Q/E vertical).
 * Pre-allocates scratch vectors so per-frame updates perform zero allocations.
 */
export function createFlyCamera(
  camera: THREE.PerspectiveCamera,
  domElement: HTMLElement,
): FlyCameraHandle {
  const keys = new Set<string>();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  euler.setFromQuaternion(camera.quaternion, 'YXZ');

  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const move = new THREE.Vector3();

  const applyLookDelta = (dx: number, dy: number): void => {
    euler.y -= dx * LOOK_SENSITIVITY;
    euler.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, euler.x - dy * LOOK_SENSITIVITY));
    camera.quaternion.setFromEuler(euler);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    keys.add(event.code);
  };

  const onKeyUp = (event: KeyboardEvent): void => {
    keys.delete(event.code);
  };

  const onMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0) {
      return;
    }
    isDragging = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
    if (document.pointerLockElement !== domElement && domElement.requestPointerLock) {
      try {
        void domElement.requestPointerLock();
      } catch {
        // Fallback drag look remains active if pointer lock is blocked.
      }
    }
  };

  const onMouseUp = (): void => {
    isDragging = false;
  };

  const onMouseMove = (event: MouseEvent): void => {
    if (document.pointerLockElement === domElement) {
      applyLookDelta(event.movementX, event.movementY);
      return;
    }
    if (isDragging) {
      const dx = event.clientX - lastMouseX;
      const dy = event.clientY - lastMouseY;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;
      applyLookDelta(dx, dy);
    }
  };

  const onBlur = (): void => {
    keys.clear();
    isDragging = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('blur', onBlur);
  domElement.addEventListener('mousedown', onMouseDown);

  const update = (dtSeconds: number): void => {
    const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
    move.set(0, 0, 0);

    camera.getWorldDirection(forward);
    right.crossVectors(forward, up).normalize();

    if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(forward);
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(forward);
    if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
    if (keys.has('KeyE') || keys.has('Space')) move.y += 1;
    if (keys.has('KeyQ') || keys.has('ControlLeft')) move.y -= 1;

    if (move.lengthSq() > 0) {
      move.normalize();
      const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') ? FAST_MULTIPLIER : 1;
      camera.position.addScaledVector(move, BASE_SPEED_MPS * fast * dt);
      if (camera.position.y < 1.2) {
        camera.position.y = 1.2;
      }
    }
  };

  const dispose = (): void => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('blur', onBlur);
    domElement.removeEventListener('mousedown', onMouseDown);
  };

  return { update, dispose };
}
