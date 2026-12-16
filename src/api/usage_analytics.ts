// Generated from copepod-rust-sdk src/api/usage_analytics.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/usage_analytics.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';

export class UsageAnalyticsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get usage analytics for an organization.
   */
  async getUsageAnalytics(orgId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/usage/analytics`);
  }
}
