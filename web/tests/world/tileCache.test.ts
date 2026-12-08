import { describe, expect, it } from 'vitest';
import {
  TileCache,
  cacheNameForManifest,
  type TileCacheEntryLike,
  type TileCacheStorageLike,
} from '../../src/world/tileCache.ts';

function requestToKey(request: RequestInfo | URL): string {
  if (typeof request === 'string') {
    return request;
  }
  if (request instanceof URL) {
    return request.href;
  }
  return request.url;
}

class MockCacheEntry implements TileCacheEntryLike {
  readonly store = new Map<string, Uint8Array>();

  match(request: RequestInfo | URL): Promise<Response | undefined> {
    const key = requestToKey(request);
    const bytes = this.store.get(key);
    if (!bytes) {
      return Promise.resolve(undefined);
    }
    return Promise.resolve(new Response(bytes.slice(0), { status: 200 }));
  }

  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    const key = requestToKey(request);
    const buf = await response.arrayBuffer();
    this.store.set(key, new Uint8Array(buf));
  }
}

class MockCacheStorage implements TileCacheStorageLike {
  readonly buckets = new Map<string, MockCacheEntry>();

  constructor(initialBuckets: string[] = []) {
    for (const name of initialBuckets) {
      this.buckets.set(name, new MockCacheEntry());
    }
  }

  keys(): Promise<string[]> {
    return Promise.resolve(Array.from(this.buckets.keys()));
  }

  delete(cacheName: string): Promise<boolean> {
    return Promise.resolve(this.buckets.delete(cacheName));
  }

  open(cacheName: string): Promise<TileCacheEntryLike> {
    let entry = this.buckets.get(cacheName);
    if (!entry) {
      entry = new MockCacheEntry();
      this.buckets.set(cacheName, entry);
    }
    return Promise.resolve(entry);
  }
}

describe('TileCache versioning and fallback', () => {
  it('keys caches by bambaiya-tiles-<content_hash> and purges older tile caches', async () => {
    const mockStorage = new MockCacheStorage([
      'bambaiya-tiles-oldhash1',
      'bambaiya-tiles-oldhash2',
      'unrelated-app-cache',
    ]);
    const cache = new TileCache(mockStorage);

    const result = await cache.init('newhash99');
    expect(result.cacheName).toBe(cacheNameForManifest('newhash99'));
    expect(result.cacheName).toBe('bambaiya-tiles-newhash99');
    expect(result.purged).toEqual(['bambaiya-tiles-oldhash1', 'bambaiya-tiles-oldhash2']);
    expect(mockStorage.buckets.has('bambaiya-tiles-oldhash1')).toBe(false);
    expect(mockStorage.buckets.has('bambaiya-tiles-oldhash2')).toBe(false);
    expect(mockStorage.buckets.has('unrelated-app-cache')).toBe(true);
    expect(mockStorage.buckets.has('bambaiya-tiles-newhash99')).toBe(true);

    const payload = new Uint8Array([1, 2, 3, 4]).buffer;
    await cache.putArrayBuffer('/world/tiles/t_0_0/l0_buildings.glb', payload);
    const hit = await cache.matchArrayBuffer('/world/tiles/t_0_0/l0_buildings.glb');
    expect(hit).not.toBeNull();
    expect(Array.from(new Uint8Array(hit!))).toEqual([1, 2, 3, 4]);

    // Switching manifest hash purges previous hash cache
    const secondInit = await cache.init('hash_v3');
    expect(secondInit.purged).toEqual(['bambaiya-tiles-newhash99']);
    expect(await cache.matchArrayBuffer('/world/tiles/t_0_0/l0_buildings.glb')).toBeNull();
  });

  it('falls back to a clean no-op when CacheStorage is unavailable or throws', async () => {
    const nullCache = new TileCache(null);
    const res = await nullCache.init('abc12345');
    expect(res).toEqual({ cacheName: 'bambaiya-tiles-abc12345', purged: [] });
    expect(nullCache.isAvailable).toBe(false);
    await nullCache.putArrayBuffer('/world/a.glb', new ArrayBuffer(8));
    expect(await nullCache.matchArrayBuffer('/world/a.glb')).toBeNull();

    const throwingStorage: TileCacheStorageLike = {
      keys: () => Promise.reject(new Error('SecurityError')),
      delete: () => Promise.resolve(false),
      open: () => Promise.reject(new Error('SecurityError')),
    };
    const restrictedCache = new TileCache(throwingStorage);
    await expect(restrictedCache.init('abc12345')).resolves.toEqual({
      cacheName: 'bambaiya-tiles-abc12345',
      purged: [],
    });
    expect(restrictedCache.isAvailable).toBe(false);
  });
});
