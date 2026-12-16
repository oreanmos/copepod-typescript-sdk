// Generated from copepod-rust-sdk src/api/addons.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/addons.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { encodeSegment, seg, withQuery } from '../core/path.js';
import type { AddonCatalogEntry, FeatureDefinition, FeatureDefinitionPatch, ItemsResponse, PlanAddon, PlanAddonInput, SubscriptionAddon } from '../models/index.js';

export class AddonsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List billable addons for an app, optionally annotated with whether
   * each is bundled in the supplied plan id.
   */
  async listAppAddons(orgId: string, appId: string, planId?: string | null): Promise<ItemsResponse<AddonCatalogEntry>> {
    return this.c.get(withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/addons`, [['plan_id', planId]]));
  }

  /**
   * Patch a feature definition (used to flip `billable`, set price, etc.).
   */
  async patchFeatureDefinition(orgId: string, appId: string, key: string, patch: FeatureDefinitionPatch): Promise<FeatureDefinition> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/features/${encodeSegment('key', key)}`, patch);
  }

  async listPlanAddons(planId: string): Promise<ItemsResponse<PlanAddon>> {
    return this.c.get(`api/platform/plans/${seg('plan_id', planId)}/addons`);
  }

  async setPlanAddons(planId: string, items: PlanAddonInput[]): Promise<ItemsResponse<PlanAddon>> {
    return this.c.put(`api/platform/plans/${seg('plan_id', planId)}/addons`, { items: items });
  }

  async listSubscriptionAddons(orgId: string, appId: string): Promise<ItemsResponse<SubscriptionAddon>> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`);
  }

  async addSubscriptionAddon(orgId: string, appId: string, featureKey: string): Promise<SubscriptionAddon> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`, { feature_key: featureKey });
  }

  async cancelSubscriptionAddon(orgId: string, appId: string, featureKey: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons/${encodeSegment('feature_key', featureKey)}`);
  }
}
