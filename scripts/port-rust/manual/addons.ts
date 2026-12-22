// @imports
import { encodeSegment, seg, withQuery } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
// @method listAppAddons
  async listAppAddons(orgId: string, appId: string, planId?: string | null): Promise<ItemsResponse<AddonCatalogEntry>> {
    return this.c.get(withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/addons`, [['plan_id', planId]]));
  }
// @method addSubscriptionAddon
  async addSubscriptionAddon(orgId: string, appId: string, featureKey: string): Promise<SubscriptionAddon> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`, { feature_key: featureKey });
  }
// @method addSubscriptionAddonIdempotent
  async addSubscriptionAddonIdempotent(orgId: string, appId: string, featureKey: string, idempotencyKey: string): Promise<SubscriptionAddon> {
    validateIdempotencyKey(idempotencyKey);
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: { feature_key: featureKey },
    });
  }
// @method cancelSubscriptionAddonIdempotent
  async cancelSubscriptionAddonIdempotent(orgId: string, appId: string, featureKey: string, idempotencyKey: string): Promise<void> {
    validateIdempotencyKey(idempotencyKey);
    await this.c.json({
      method: 'DELETE',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons/${encodeSegment('feature_key', featureKey)}`,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  }
