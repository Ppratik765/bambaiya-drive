import type * as RAPIER from '@dimforge/rapier3d-compat';

export type RapierModule = typeof RAPIER;

let rapierPromise: Promise<RapierModule> | null = null;

/**
 * Lazily load and initialize the Rapier WASM module once.
 * Kept dynamic so startup bundles stay under the M0 main-JS budget.
 */
export async function initPhysics(): Promise<RapierModule> {
  if (!rapierPromise) {
    rapierPromise = import('@dimforge/rapier3d-compat').then(async (mod) => {
      await mod.init();
      return mod;
    });
  }
  return rapierPromise;
}
