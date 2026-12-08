import { describe, expect, it } from 'vitest';
import { MUMBAI_CONFIG } from '../../src/core/cityConfig.ts';
import { FloatingOriginState } from '../../src/core/floatingOrigin.ts';
import { latLonToLocal, localToLatLon } from '../../src/core/geo.ts';

describe('FloatingOriginState', () => {
  it('does not shift inside threshold and re-centers world roots beyond threshold', () => {
    const origin = new FloatingOriginState({ shiftThresholdM: 2048 });
    const camPos = { x: 1500, y: 12, z: -1200 }; // hypot ~ 1920.9 m <= 2048 m
    const worldGroup = { position: { x: 0, z: 0 } };

    expect(origin.maybeShift(camPos, [worldGroup])).toBe(false);
    expect(origin.offsetX).toBe(0);
    expect(origin.offsetZ).toBe(0);
    expect(origin.shiftCount).toBe(0);

    // Move camera past 2048 m
    camPos.x = 2200;
    camPos.z = -1000;
    let recordedDelta: [number, number] | null = null;
    const shifted = origin.maybeShift(camPos, [worldGroup], (dx, dz) => {
      recordedDelta = [dx, dz];
    });

    expect(shifted).toBe(true);
    expect(recordedDelta).toEqual([2200, -1000]);
    expect(camPos.x).toBe(0);
    expect(camPos.z).toBe(0);
    expect(worldGroup.position.x).toBe(-2200);
    expect(worldGroup.position.z).toBe(1000);
    expect(origin.offsetX).toBe(2200);
    expect(origin.offsetZ).toBe(-1000);
    expect(origin.shiftCount).toBe(1);

    // Second shift accumulates cleanly
    camPos.x = -2500;
    camPos.z = 600;
    expect(origin.maybeShift(camPos, [worldGroup])).toBe(true);
    expect(camPos.x).toBe(0);
    expect(camPos.z).toBe(0);
    expect(origin.offsetX).toBe(-300);
    expect(origin.offsetZ).toBe(-400);
    expect(worldGroup.position.x).toBe(300);
    expect(worldGroup.position.z).toBe(400);
    expect(origin.shiftCount).toBe(2);
  });

  it('converts world-local <-> render-local <-> WGS84 lat/lon consistently with geo.ts', () => {
    const origin = new FloatingOriginState({ shiftThresholdM: 2048 });
    const camPos = { x: 1800, y: 8, z: 3200 };
    origin.maybeShift(camPos);

    // Gateway of India (18.922, 72.8347)
    const gatewayLat = 18.922;
    const gatewayLon = 72.8347;
    const expectedWorld = latLonToLocal(
      gatewayLat,
      gatewayLon,
      MUMBAI_CONFIG.origin.lat,
      MUMBAI_CONFIG.origin.lon,
      14,
      MUMBAI_CONFIG.crs,
    );

    const renderPt = origin.latLonToRender(gatewayLat, gatewayLon, 14);
    expect(renderPt.x).toBeCloseTo(expectedWorld.x - 1800, 6);
    expect(renderPt.y).toBe(14);
    expect(renderPt.z).toBeCloseTo(expectedWorld.z - 3200, 6);

    const backToWorld = origin.renderToWorld(renderPt.x, renderPt.z);
    expect(backToWorld.x).toBeCloseTo(expectedWorld.x, 6);
    expect(backToWorld.z).toBeCloseTo(expectedWorld.z, 6);

    const roundTripGeo = origin.renderToLatLon(renderPt.x, renderPt.z);
    const directGeo = localToLatLon(
      expectedWorld.x,
      expectedWorld.z,
      MUMBAI_CONFIG.origin.lat,
      MUMBAI_CONFIG.origin.lon,
      MUMBAI_CONFIG.crs,
    );
    expect(roundTripGeo.lat).toBeCloseTo(directGeo.lat, 8);
    expect(roundTripGeo.lon).toBeCloseTo(directGeo.lon, 8);
  });
});
