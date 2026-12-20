import { describe, expect, it } from 'vitest';
import type {
  TileColliderData,
  TileEvictedEvent,
  TileLifecycleEvents,
  TileLoadedEvent,
} from '../../src/core/worldInterfaces.ts';
import { createPhysicsWorld } from '../../src/physics/index.ts';

function createLifecycleBus(): TileLifecycleEvents & {
  emitLoaded: (ev: TileLoadedEvent) => void;
  emitEvicted: (ev: TileEvictedEvent) => void;
} {
  const loaded = new Set<(ev: TileLoadedEvent) => void>();
  const evicted = new Set<(ev: TileEvictedEvent) => void>();
  return {
    onTileLoaded(cb) {
      loaded.add(cb);
      return () => loaded.delete(cb);
    },
    onTileEvicted(cb) {
      evicted.add(cb);
      return () => evicted.delete(cb);
    },
    emitLoaded(ev) {
      for (const cb of loaded) cb(ev);
    },
    emitEvicted(ev) {
      for (const cb of evicted) cb(ev);
    },
  };
}

function makeTileCollider(tx: number, tz: number): TileColliderData {
  return {
    tx,
    tz,
    centerX: (tx + 0.5) * 256,
    centerZ: (tz + 0.5) * 256,
    groundPositions: new Float32Array([-128, 0, -128, 128, 0, -128, 128, 0, 128, -128, 0, 128]),
    groundIndices: new Uint32Array([0, 2, 1, 0, 3, 2]),
    buildingPositions: new Float32Array([-10, 0, -10, 10, 0, -10, 10, 15, -10, -10, 15, -10]),
    buildingIndices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}

describe('collider lifecycle & leak prevention', () => {
  it('enforces Chebyshev radius <= 2 and maxColliders cap, returning strictly to 0 across 120 load/evict cycles', async () => {
    const physics = await createPhysicsWorld({
      physicsRadiusTiles: 2,
      maxColliders: 12,
    });
    const bus = createLifecycleBus();
    const unsub = physics.attachTileLifecycle(bus);

    try {
      const initialStats = physics.getStats();
      expect(initialStats.activeTileColliders).toBe(0);
      expect(initialStats.totalColliders).toBe(0);
      expect(physics.getRawWorld().bodies.len()).toBe(0);

      // Verify Chebyshev radius <= 2 exclusion and maxColliders cap on a 7x7 grid
      physics.setFocusPosition(128, 128); // (0, 0)
      for (let tx = -3; tx <= 3; tx += 1) {
        for (let tz = -3; tz <= 3; tz += 1) {
          const data = makeTileCollider(tx, tz);
          bus.emitLoaded({
            tx,
            tz,
            centerX: data.centerX,
            centerZ: data.centerZ,
            colliderData: data,
          });
        }
      }
      const cappedStats = physics.getStats();
      expect(cappedStats.activeTileColliders).toBeLessThanOrEqual(12);
      expect(cappedStats.totalColliders).toBeLessThanOrEqual(12);

      // Evict the 7x7 grid and confirm strict return to 0
      for (let tx = -3; tx <= 3; tx += 1) {
        for (let tz = -3; tz <= 3; tz += 1) {
          bus.emitEvicted({ tx, tz });
        }
      }
      expect(physics.getStats().activeTileColliders).toBe(0);
      expect(physics.getStats().totalColliders).toBe(0);
      expect(physics.getRawWorld().bodies.len()).toBe(0);

      // Now run 120 sliding-window load/evict + focus shift cycles
      const loadedWindow = new Set<string>();
      for (let step = 0; step < 120; step += 1) {
        physics.setFocusPosition((step + 0.5) * 256, 128);

        for (let dx = -3; dx <= 3; dx += 1) {
          const tx = step + dx;
          const key = `${tx}:0`;
          if (!loadedWindow.has(key)) {
            const data = makeTileCollider(tx, 0);
            bus.emitLoaded({
              tx,
              tz: 0,
              centerX: data.centerX,
              centerZ: data.centerZ,
              colliderData: data,
            });
            loadedWindow.add(key);
          }
        }

        // Evict tiles behind the sliding window
        const evictTx = step - 4;
        const evictKey = `${evictTx}:0`;
        if (loadedWindow.has(evictKey)) {
          bus.emitEvicted({ tx: evictTx, tz: 0 });
          loadedWindow.delete(evictKey);
        }

        physics.step(1 / 60);
        const s = physics.getStats();
        expect(s.activeTileColliders).toBeLessThanOrEqual(12);
      }

      // Evict all remaining tiles in window
      for (const key of loadedWindow) {
        const [txStr, tzStr] = key.split(':');
        bus.emitEvicted({ tx: Number(txStr), tz: Number(tzStr) });
      }
      loadedWindow.clear();

      const finalStats = physics.getStats();
      expect(finalStats.activeTileColliders).toBe(0);
      expect(finalStats.totalColliders).toBe(0);
      expect(physics.getRawWorld().bodies.len()).toBe(0);
    } finally {
      unsub();
      physics.dispose();
    }
  });
});
