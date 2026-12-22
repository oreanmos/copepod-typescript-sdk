// Generated from copepod-rust-sdk src/api/plans.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/plans.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, Plan } from '../models/index.js';

export class PlansApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all plans (admin).
   */
  async listPlansAdmin(): Promise<ListResult<Plan>> {
    return pageOf(await this.c.get('api/platform/plans'));
  }

  /**
   * Create a plan (admin).
   */
  async createPlan(body: object): Promise<Plan> {
    return this.c.post('api/platform/plans', body);
  }

  /**
   * Update a plan (admin).
   */
  async updatePlanAdmin(planId: string, body: object): Promise<Plan> {
    return this.c.patch(`api/platform/plans/${seg('plan_id', planId)}`, body);
  }

  /**
   * Delete a plan (admin).
   */
  async deletePlan(planId: string): Promise<void> {
    return this.c.delete(`api/platform/plans/${seg('plan_id', planId)}`);
  }
}
