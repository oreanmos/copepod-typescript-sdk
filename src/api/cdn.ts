// Generated from copepod-rust-sdk src/api/cdn.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/cdn.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import type { CdnRule } from '../models/index.js';

export class CdnApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get CDN rules for an app; `None` until the first `Self::update_cdn_rules`.
   */
  /** Get CDN rules for an app; null until the first {@link updateCdnRules}. */
  async getCdnRules(appId: string): Promise<CdnRule | null> {
    const answer = await this.c.get<{ cdn: CdnRule | null }>(`api/platform/apps/${seg('app_id', appId)}/cdn`);
    return answer.cdn;
  }

  /**
   * Update CDN rules for an app.
   */
  async updateCdnRules(appId: string, body: object): Promise<CdnRule> {
    return this.c.patch(`api/platform/apps/${seg('app_id', appId)}/cdn`, body);
  }

  /**
   * Purge CDN cache for an app.
   */
  async purgeCdn(appId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/cdn/purge`, {  });
  }
}
