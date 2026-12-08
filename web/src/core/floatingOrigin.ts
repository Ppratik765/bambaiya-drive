import { MUMBAI_CONFIG } from './cityConfig.ts';
import { latLonToLocal, localToLatLon, type LatLon, type LocalPoint } from './geo.ts';

export const DEFAULT_SHIFT_THRESHOLD_M = 2048;

export interface FloatingOriginOptions {
  readonly shiftThresholdM?: number;
  readonly originLat?: number;
  readonly originLon?: number;
  readonly crs?: string;
}

export interface XZPoint {
  x: number;
  z: number;
}

export interface Position3DLike {
  x: number;
  y?: number;
  z: number;
}

export interface ObjectWithPosition {
  readonly position: XZPoint;
}

/**
 * Tracks floating-origin shifts `(offsetX, offsetZ)` in world-local metres so render coordinates
 * stay near `(0, 0)` and retain single-precision float accuracy when travelling across the city.
 *
 * Relationship:
 * - `renderX = worldX - offsetX`, `renderZ = worldZ - offsetZ`
 * - `worldX = renderX + offsetX`, `worldZ = renderZ + offsetZ`
 */
export class FloatingOriginState {
  readonly shiftThresholdM: number;
  readonly originLat: number;
  readonly originLon: number;
  readonly crs: string;

  private _offsetX = 0;
  private _offsetZ = 0;
  private _shiftCount = 0;

  constructor(options: FloatingOriginOptions = {}) {
    this.shiftThresholdM = options.shiftThresholdM ?? DEFAULT_SHIFT_THRESHOLD_M;
    if (this.shiftThresholdM <= 0) {
      throw new Error(`shiftThresholdM must be positive, got ${this.shiftThresholdM}`);
    }
    this.originLat = options.originLat ?? MUMBAI_CONFIG.origin.lat;
    this.originLon = options.originLon ?? MUMBAI_CONFIG.origin.lon;
    this.crs = options.crs ?? MUMBAI_CONFIG.crs;
  }

  get offsetX(): number {
    return this._offsetX;
  }

  get offsetZ(): number {
    return this._offsetZ;
  }

  get shiftCount(): number {
    return this._shiftCount;
  }

  /**
   * Convert world-local `(x, z)` metres into render-local `(x, z)` metres.
   * Pass `out` in hot loops to avoid heap allocations.
   */
  worldToRender(worldX: number, worldZ: number, out: XZPoint = { x: 0, z: 0 }): XZPoint {
    out.x = worldX - this._offsetX;
    out.z = worldZ - this._offsetZ;
    return out;
  }

  /**
   * Convert render-local `(x, z)` metres back into world-local `(x, z)` metres.
   * Pass `out` in hot loops to avoid heap allocations.
   */
  renderToWorld(renderX: number, renderZ: number, out: XZPoint = { x: 0, z: 0 }): XZPoint {
    out.x = renderX + this._offsetX;
    out.z = renderZ + this._offsetZ;
    return out;
  }

  /**
   * Convert a 3D world-local point to render-local coordinates.
   */
  worldPointToRender(point: LocalPoint, out: LocalPoint = { x: 0, y: 0, z: 0 }): LocalPoint {
    out.x = point.x - this._offsetX;
    out.y = point.y;
    out.z = point.z - this._offsetZ;
    return out;
  }

  /**
   * Convert a 3D render-local point back to world-local coordinates.
   */
  renderPointToWorld(point: LocalPoint, out: LocalPoint = { x: 0, y: 0, z: 0 }): LocalPoint {
    out.x = point.x + this._offsetX;
    out.y = point.y;
    out.z = point.z + this._offsetZ;
    return out;
  }

  /**
   * Convert world-local `(x, z)` metres to WGS84 latitude/longitude using `geo.ts`.
   */
  worldToLatLon(worldX: number, worldZ: number): LatLon {
    return localToLatLon(worldX, worldZ, this.originLat, this.originLon, this.crs);
  }

  /**
   * Convert render-local `(x, z)` metres to WGS84 latitude/longitude using `geo.ts`.
   */
  renderToLatLon(renderX: number, renderZ: number): LatLon {
    return localToLatLon(
      renderX + this._offsetX,
      renderZ + this._offsetZ,
      this.originLat,
      this.originLon,
      this.crs,
    );
  }

  /**
   * Convert WGS84 `(lat, lon)` to world-local `(x, y, z)` metres using `geo.ts`.
   */
  latLonToWorld(lat: number, lon: number, elevationM = 0): LocalPoint {
    return latLonToLocal(lat, lon, this.originLat, this.originLon, elevationM, this.crs);
  }

  /**
   * Convert WGS84 `(lat, lon)` to render-local `(x, y, z)` metres using `geo.ts`.
   */
  latLonToRender(lat: number, lon: number, elevationM = 0): LocalPoint {
    const world = latLonToLocal(lat, lon, this.originLat, this.originLon, elevationM, this.crs);
    world.x -= this._offsetX;
    world.z -= this._offsetZ;
    return world;
  }

  /**
   * Check whether `cameraRenderPos` has moved beyond `shiftThresholdM` from the current render
   * origin. When exceeded, accumulates `(offsetX, offsetZ)`, re-centers `cameraRenderPos` to `(0, 0)`,
   * and shifts all `worldRoots` positions in-place with zero heap allocations.
   */
  maybeShift(
    cameraRenderPos: Position3DLike,
    worldRoots?: Iterable<ObjectWithPosition>,
    onShift?: (deltaX: number, deltaZ: number) => void,
  ): boolean {
    const distSq = cameraRenderPos.x * cameraRenderPos.x + cameraRenderPos.z * cameraRenderPos.z;
    const thresholdSq = this.shiftThresholdM * this.shiftThresholdM;
    if (distSq <= thresholdSq) {
      return false;
    }

    const deltaX = cameraRenderPos.x;
    const deltaZ = cameraRenderPos.z;
    this._offsetX += deltaX;
    this._offsetZ += deltaZ;
    this._shiftCount += 1;

    cameraRenderPos.x -= deltaX;
    cameraRenderPos.z -= deltaZ;

    if (worldRoots) {
      for (const root of worldRoots) {
        root.position.x -= deltaX;
        root.position.z -= deltaZ;
      }
    }

    if (onShift) {
      onShift(deltaX, deltaZ);
    }
    return true;
  }

  /**
   * Reset accumulated floating-origin offsets back to `(0, 0)`.
   */
  reset(): void {
    this._offsetX = 0;
    this._offsetZ = 0;
    this._shiftCount = 0;
  }
}
