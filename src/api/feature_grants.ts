// Generated from copepod-rust-sdk src/api/feature_grants.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/feature_grants.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg, validateSegment, withQuery } from '../core/path.js';
import type { FeatureGrant, FeatureGrantInput, ItemsResponse } from '../models/index.js';

export class FeatureGrantsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Set a manual feature grant.
   */
  async setFeatureGrant(orgId: string, appId: string, body: FeatureGrantInput): Promise<FeatureGrant> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/grants`, body);
  }

  /**
   * List feature grants for a subject.
   */
  async listFeatureGrants(orgId: string, appId: string, subjectType: string, subjectId: string): Promise<ItemsResponse<FeatureGrant>> {
    validateSegment('subject_type', subjectType);
    validateSegment('subject_id', subjectId);
    return this.c.get(
      withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/grants`, [
        ['subject_type', subjectType],
        ['subject_id', subjectId],
      ]),
    );
  }

  /**
   * Delete a feature grant.
   */
  async deleteFeatureGrant(orgId: string, appId: string, grantId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/grants/${seg('grant_id', grantId)}`);
  }
}
