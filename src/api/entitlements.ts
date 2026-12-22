// Generated from copepod-rust-sdk src/api/entitlements.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/entitlements.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { Entitlement, ListResult } from '../models/index.js';

export class EntitlementsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get entitlements for an organization.
   */
  async getEntitlements(orgId: string): Promise<ListResult<Entitlement>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/entitlements`));
  }

  /**
   * Create an entitlement override.
   */
  async createEntitlementOverride(orgId: string, body: object): Promise<Entitlement> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/entitlements/overrides`, body);
  }

  /**
   * Delete an entitlement override.
   */
  async deleteEntitlementOverride(orgId: string, overrideId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/entitlements/overrides/${seg('override_id', overrideId)}`);
  }

  /**
   * Resolve entitlements (check current effective entitlements).
   */
  async resolveEntitlements(): Promise<JsonValue> {
    return this.c.get('api/platform/entitlements/resolve');
  }
}
