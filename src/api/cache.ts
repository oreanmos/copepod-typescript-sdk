// Generated from copepod-rust-sdk src/api/cache.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/cache.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { encodeSegment, seg } from '../core/path.js';

export class CacheApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List cache keys for an app.
   */
  async listCacheKeys(orgId: string, appId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/cache`);
  }

  /**
   * Get a specific cache entry by key.
   */
  async getCacheEntry(orgId: string, appId: string, key: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/cache/${encodeSegment('key', key)}`);
  }

  /**
   * Set a cache entry by key.
   */
  async setCacheEntry(orgId: string, appId: string, key: string, body: object): Promise<JsonValue> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/cache/${encodeSegment('key', key)}`, body);
  }

  /**
   * Delete a specific cache entry by key.
   */
  async deleteCacheEntry(orgId: string, appId: string, key: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/cache/${encodeSegment('key', key)}`);
  }

  /**
   * Flush the entire cache for an app.
   */
  async flushCache(orgId: string, appId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/cache`);
  }

  /**
   * Get global cache statistics.
   */
  async getCacheStats(): Promise<JsonValue> {
    return this.c.get('api/platform/cache/stats');
  }
}
