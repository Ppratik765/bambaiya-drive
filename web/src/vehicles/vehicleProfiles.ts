import type { VehicleProfile } from '../core/worldInterfaces.ts';

/**
 * Local vehicle frame convention (right-handed Three.js):
 * +x = East, +y = Up, +z = South (forward at yaw = 0).
 * Facing +z with +y up:
 *   forward x up = (0, 0, 1) x (0, 1, 0) = (-1, 0, 0) -> RIGHT side (RHD driver seat)
 *   up x forward = (0, 1, 0) x (0, 0, 1) = (+1, 0, 0) -> LEFT kerb side (LHT exit)
 */
export const VEHICLE_LOCAL_FORWARD: readonly [number, number, number] = [0, 0, 1];
export const VEHICLE_LOCAL_UP: readonly [number, number, number] = [0, 1, 0];
export const VEHICLE_LOCAL_RIGHT: readonly [number, number, number] = [-1, 0, 0];
export const VEHICLE_LOCAL_LEFT: readonly [number, number, number] = [1, 0, 0];

/**
 * South Mumbai (Colaba-to-Worli) v1 drivable vehicle profiles
 * (taxi, scooter, and bicycle only; three-wheelers are restricted south of Bandra).
 */
export const VEHICLE_PROFILES: Readonly<Record<VehicleProfile['id'], VehicleProfile>> = {
  taxi: {
    id: 'taxi',
    displayName: 'Kaali-Peeli Taxi',
    // Right-hand drive seat (-x = right when facing +z)
    driverSeatOffset: [-0.42, 1.15, -0.15],
    // Left kerb exit (+x = left when facing +z for left-hand traffic)
    exitKerbOffset: [1.75, 0.9, 0.0],
    chassisHalfExtents: [0.88, 0.45, 1.98],
    massKg: 1080,
    wheelRadiusM: 0.31,
    wheelBaseM: 2.42,
    trackWidthM: 1.44,
    maxEngineForce: 2950,
    maxBrakeForce: 95,
    maxSteerRad: 0.52,
    topSpeedKph: 105,
  },
  scooter: {
    id: 'scooter',
    displayName: 'Mumbai Scooter',
    driverSeatOffset: [0, 1.05, -0.1],
    exitKerbOffset: [1.1, 0.85, 0.0],
    chassisHalfExtents: [0.34, 0.42, 0.92],
    massKg: 125,
    wheelRadiusM: 0.24,
    wheelBaseM: 1.28,
    trackWidthM: 0.0,
    maxEngineForce: 720,
    maxBrakeForce: 45,
    maxSteerRad: 0.55,
    topSpeedKph: 78,
  },
  bicycle: {
    id: 'bicycle',
    displayName: 'City Bicycle',
    driverSeatOffset: [0, 1.1, -0.05],
    exitKerbOffset: [1.0, 0.85, 0.0],
    chassisHalfExtents: [0.24, 0.45, 0.88],
    massKg: 18,
    wheelRadiusM: 0.34,
    wheelBaseM: 1.06,
    trackWidthM: 0.0,
    maxEngineForce: 190,
    maxBrakeForce: 28,
    maxSteerRad: 0.6,
    topSpeedKph: 32,
  },
};

export function getVehicleProfile(id: VehicleProfile['id']): VehicleProfile {
  return VEHICLE_PROFILES[id];
}
