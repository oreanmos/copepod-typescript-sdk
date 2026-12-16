// Generated from copepod-rust-sdk src/api/feature_flags.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/feature_flags.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import type { FeatureFlag, ItemsResponse } from '../models/index.js';

export class FeatureFlagsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List feature flags for an app.
   */
  async listFlags(appId: string): Promise<ItemsResponse<FeatureFlag>> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/flags`);
  }

  /**
   * Create a feature flag.
   */
  async createFlag(appId: string, body: object): Promise<FeatureFlag> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/flags`, body);
  }

  /**
   * Update a feature flag.
   */
  async updateFlag(appId: string, flagId: string, body: object): Promise<FeatureFlag> {
    return this.c.patch(`api/platform/apps/${seg('app_id', appId)}/flags/${seg('flag_id', flagId)}`, body);
  }

  /**
   * Delete a feature flag.
   */
  async deleteFlag(appId: string, flagId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/flags/${seg('flag_id', flagId)}`);
  }
}
