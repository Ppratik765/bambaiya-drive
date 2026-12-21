export {
  DEFAULT_DESPAWN_M,
  DEFAULT_PHYSICS_ACTIVE_M,
  DEFAULT_SPAWN_MAX_M,
  DEFAULT_SPAWN_MIN_M,
  MAX_TRAFFIC_BUDGET,
  MAX_VISIBLE_SIGNALS,
  SIGNAL_DRAW_RADIUS_M,
  TRAFFIC_BUDGETS,
  type KinematicBodyHandle,
  type KinematicBodySpec,
  type SignalLightState,
  type TrafficStats,
  type TrafficSystemHandle,
  type TrafficSystemOptions,
  type TrafficVehicleKind,
} from './types.ts';
export {
  PRIVATE_CAR_COLORS,
  TRAFFIC_MODEL_REGISTRY,
  createTrafficRenderBatches,
  type TrafficModelSpec,
  type TrafficRenderBatches,
} from './meshes.ts';
export {
  approachAxisFromDir,
  buildSignalRecords,
  evaluateSignalState,
  type SignalRecord,
} from './signals.ts';
export { TrafficSystem, initTrafficSystem } from './simulation.ts';
