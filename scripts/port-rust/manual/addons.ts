// @imports
import { seg, withQuery } from '../core/path.js';
// @method listAppAddons
  async listAppAddons(orgId: string, appId: string, planId?: string | null): Promise<ItemsResponse<AddonCatalogEntry>> {
    return this.c.get(withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/addons`, [['plan_id', planId]]));
  }
// @method addSubscriptionAddon
  async addSubscriptionAddon(orgId: string, appId: string, featureKey: string): Promise<SubscriptionAddon> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`, { feature_key: featureKey });
  }
