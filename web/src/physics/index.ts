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

export {
  createPhysicsWorld,
  DEFAULT_FIXED_DT_SEC,
  DEFAULT_MAX_CCD_SUBSTEPS,
  DEFAULT_MAX_COLLIDERS,
  DEFAULT_MAX_FIXED_STEPS,
  DEFAULT_MAX_FRAME_DT_SEC,
  DEFAULT_NUM_SOLVER_ITERATIONS,
  DEFAULT_PHYSICS_RADIUS_TILES,
  sanitizeTrimesh,
  type EnvAwarePhysicsWorldHandle,
  type PhysicsWorldOptions,
} from './physicsWorld.ts';
export {
  flattenGroundPositionsForEnv,
  groundBuildingPositionsForEnv,
  matchBridgeDeckOverride,
  MUMBAI_ENV_DECK_OVERRIDES,
  quantizeDeckHeightRh,
  type BridgeDeckOverride,
} from './envGroundAlign.ts';
