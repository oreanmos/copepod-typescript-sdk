// Generated from copepod-rust-sdk src/api/addons.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/addons.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { encodeSegment, seg, withQuery } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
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

  /**
   * Add an addon to the organization's subscription.
   *
   * `idempotency_key` is 1-160 ASCII letters, digits or `.:_-`. Keep it with the order: after a lost
   * response or a 503 `billing_reconciliation_required`, send the same key and body again, because
   * a new key can charge twice.
   */
  async addSubscriptionAddonIdempotent(orgId: string, appId: string, featureKey: string, idempotencyKey: string): Promise<SubscriptionAddon> {
    validateIdempotencyKey(idempotencyKey);
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: { feature_key: featureKey },
    });
  }

  /**
   * Add an addon to the subscription of an organization that does not pay through Mollie. For one
   * that does, the server refuses it with 400: use `Self::add_subscription_addon_idempotent`.
   */
  async addSubscriptionAddon(orgId: string, appId: string, featureKey: string): Promise<SubscriptionAddon> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons`, { feature_key: featureKey });
  }

  /**
   * Cancel an addon of the organization's subscription.
   *
   * `idempotency_key` is 1-160 ASCII letters, digits or `.:_-`. Keep it with the order: after a lost
   * response or a 503 `billing_reconciliation_required`, send the same key and body again, because
   * a new key can charge twice.
   */
  async cancelSubscriptionAddonIdempotent(orgId: string, appId: string, featureKey: string, idempotencyKey: string): Promise<void> {
    validateIdempotencyKey(idempotencyKey);
    await this.c.json({
      method: 'DELETE',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons/${encodeSegment('feature_key', featureKey)}`,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  }

  /**
   * Cancel an addon of an organization that does not pay through Mollie. For one that does, the
   * server refuses it with 400: use `Self::cancel_subscription_addon_idempotent`.
   */
  async cancelSubscriptionAddon(orgId: string, appId: string, featureKey: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/subscription/addons/${encodeSegment('feature_key', featureKey)}`);
  }
}
