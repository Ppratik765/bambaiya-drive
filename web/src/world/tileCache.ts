export const TILE_CACHE_PREFIX = 'bambaiya-tiles-';

/**
 * Compute the versioned Cache Storage bucket name for a manifest `content_hash`.
 */
export function cacheNameForManifest(contentHash: string): string {
  return `${TILE_CACHE_PREFIX}${contentHash}`;
}

/**
 * Minimal Cache Storage interface supporting browser `CacheStorage` and unit-test mocks.
 */
export interface TileCacheEntryLike {
  match(request: RequestInfo | URL): Promise<Response | undefined>;
  put(request: RequestInfo | URL, response: Response): Promise<void>;
}

export interface TileCacheStorageLike {
  keys(): Promise<string[]>;
  delete(cacheName: string): Promise<boolean>;
  open(cacheName: string): Promise<TileCacheEntryLike>;
}

/**
 * Versioned Cache Storage wrapper keyed by `bambaiya-tiles-<manifest.content_hash>`.
 * Automatically purges stale `bambaiya-tiles-*` caches and degrades to a no-op when
 * `caches` is unavailable (Node, private browsing, or restricted contexts).
 */
export class TileCache {
  private readonly storage: TileCacheStorageLike | null;
  private activeCache: TileCacheEntryLike | null = null;
  private _activeCacheName: string | null = null;

  constructor(storage?: TileCacheStorageLike | null) {
    if (storage !== undefined) {
      this.storage = storage;
    } else if (typeof globalThis !== 'undefined' && 'caches' in globalThis && globalThis.caches) {
      this.storage = globalThis.caches;
    } else {
      this.storage = null;
    }
  }

  get activeCacheName(): string | null {
    return this._activeCacheName;
  }

  get isAvailable(): boolean {
    return this.storage !== null && this.activeCache !== null;
  }

  /**
   * Open the cache for `contentHash` and delete any older `bambaiya-tiles-*` caches.
   */
  async init(contentHash: string): Promise<{ cacheName: string; purged: string[] }> {
    const cacheName = cacheNameForManifest(contentHash);
    this._activeCacheName = cacheName;
    this.activeCache = null;

    if (!this.storage) {
      return { cacheName, purged: [] };
    }

    const purged: string[] = [];
    try {
      const existingKeys = await this.storage.keys();
      for (const key of existingKeys) {
        if (key.startsWith(TILE_CACHE_PREFIX) && key !== cacheName) {
          const deleted = await this.storage.delete(key);
          if (deleted) {
            purged.push(key);
          }
        }
      }
      this.activeCache = await this.storage.open(cacheName);
    } catch {
      this.activeCache = null;
    }
    return { cacheName, purged };
  }

  /**
   * Retrieve a cached binary response as an `ArrayBuffer`, or `null` on miss/unavailable.
   */
  async matchArrayBuffer(url: string): Promise<ArrayBuffer | null> {
    if (!this.activeCache) {
      return null;
    }
    try {
      const response = await this.activeCache.match(url);
      if (!response || !response.ok) {
        return null;
      }
      return await response.arrayBuffer();
    } catch {
      return null;
    }
  }

  /**
   * Store an `ArrayBuffer` in the active versioned cache (safe no-op if unavailable or quota-full).
   */
  async putArrayBuffer(
    url: string,
    buffer: ArrayBuffer,
    contentType = 'application/octet-stream',
  ): Promise<void> {
    if (!this.activeCache || typeof Response === 'undefined') {
      return;
    }
    try {
      const response = new Response(buffer.slice(0), {
        status: 200,
        headers: { 'Content-Type': contentType },
      });
      await this.activeCache.put(url, response);
    } catch {
      // Ignore QuotaExceededError / restricted storage errors cleanly.
    }
  }

  /**
   * Retrieve a cached binary payload as a `Blob`, or `null` on miss/unavailable.
   */
  async matchBlob(url: string): Promise<Blob | null> {
    if (!this.activeCache) {
      return null;
    }
    try {
      const response = await this.activeCache.match(url);
      if (!response || !response.ok) {
        return null;
      }
      return await response.blob();
    } catch {
      return null;
    }
  }

  /**
   * Store a `Blob` in the active versioned cache (safe no-op if unavailable or quota-full).
   */
  async putBlob(url: string, blob: Blob): Promise<void> {
    if (!this.activeCache || typeof Response === 'undefined') {
      return;
    }
    try {
      const response = new Response(blob, {
        status: 200,
        headers: blob.type ? { 'Content-Type': blob.type } : undefined,
      });
      await this.activeCache.put(url, response);
    } catch {
      // Ignore QuotaExceededError / restricted storage errors cleanly.
    }
  }
}
