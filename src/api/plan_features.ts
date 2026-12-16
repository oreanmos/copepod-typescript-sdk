// Generated from copepod-rust-sdk src/api/plan_features.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/plan_features.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import type { ItemsResponse, PlanFeatureMapping, PlanFeatureMappingInput } from '../models/index.js';

export class PlanFeaturesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Set feature mappings for a plan (replaces existing mappings).
   */
  async setPlanFeatures(planId: string, mappings: PlanFeatureMappingInput[]): Promise<ItemsResponse<PlanFeatureMapping>> {
    return this.c.put(`api/platform/plans/${seg('plan_id', planId)}/features`, mappings);
  }

  /**
   * List feature mappings for a plan.
   */
  async listPlanFeatures(planId: string): Promise<ItemsResponse<PlanFeatureMapping>> {
    return this.c.get(`api/platform/plans/${seg('plan_id', planId)}/features`);
  }
}
