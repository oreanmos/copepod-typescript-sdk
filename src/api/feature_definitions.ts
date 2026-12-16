// Generated from copepod-rust-sdk src/api/feature_definitions.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/feature_definitions.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { encodeSegment, seg, validateSegment, withQuery } from '../core/path.js';
import type { FeatureDefinition, FeatureDefinitionCreate, ItemsResponse, ResolvedFeatures } from '../models/index.js';

export class FeatureDefinitionsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Register a feature definition for an app.
   */
  async createFeatureDefinition(orgId: string, appId: string, body: FeatureDefinitionCreate): Promise<FeatureDefinition> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/features`, body);
  }

  /**
   * List feature definitions for an app.
   */
  async listFeatureDefinitions(orgId: string, appId: string): Promise<ItemsResponse<FeatureDefinition>> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/features`);
  }

  /**
   * Delete a feature definition.
   */
  async deleteFeatureDefinition(orgId: string, appId: string, key: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/features/${encodeSegment('key', key)}`);
  }

  /**
   * Resolve effective features for a specific user.
   */
  async resolveUserFeatures(orgId: string, appId: string, userId: string): Promise<ResolvedFeatures> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/users/${seg('user_id', userId)}/features`);
  }

  /**
   * Resolve effective features for any subject (org or user).
   */
  async resolveFeatures(orgId: string, appId: string, subjectType: string, subjectId: string): Promise<ResolvedFeatures> {
    validateSegment('subject_type', subjectType);
    validateSegment('subject_id', subjectId);
    return this.c.get(
      withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/features/resolve`, [
        ['subject_type', subjectType],
        ['subject_id', subjectId],
      ]),
    );
  }
}
