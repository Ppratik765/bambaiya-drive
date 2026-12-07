import { describe, expect, it } from 'vitest';
import { initPhysics } from '../src/physics/index.ts';

describe('rapier3d-compat integration', () => {
  it('loads WASM, creates a world, and steps gravity once', async () => {
    const RAPIER = await initPhysics();
    const world = new RAPIER.World({ x: 0.0, y: -9.81, z: 0.0 });
    try {
      const bodyDesc = RAPIER.RigidBodyDesc.dynamic().setTranslation(0.0, 10.0, 0.0);
      const body = world.createRigidBody(bodyDesc);
      const colliderDesc = RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5);
      world.createCollider(colliderDesc, body);

      world.step();

      const pos = body.translation();
      expect(pos.y).toBeLessThan(10.0);
      expect(Number.isFinite(pos.y)).toBe(true);
    } finally {
      world.free();
    }
  });
});
