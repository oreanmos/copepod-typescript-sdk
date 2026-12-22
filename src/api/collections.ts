// Generated from copepod-rust-sdk src/api/collections.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/collections.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { Collection, ListResult } from '../models/index.js';

export class CollectionsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all collections in an app.
   *
   * The server answers with every collection as a bare array; it is
   * returned as one full page.
   */
  async listCollections(orgId: string, appId: string): Promise<ListResult<Collection>> {
    return pageOf(
      await this.c.get<ListResult<Collection> | Collection[]>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections`),
    );
  }

  /**
   * Get a collection by ID or name.
   */
  async getCollection(orgId: string, appId: string, collectionId: string): Promise<Collection> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections/${seg('collection_id', collectionId)}`);
  }

  /**
   * Create a new collection.
   */
  async createCollection(orgId: string, appId: string, body: object): Promise<Collection> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections`, body);
  }

  /**
   * Update a collection.
   */
  async updateCollection(orgId: string, appId: string, collectionId: string, body: object): Promise<Collection> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections/${seg('collection_id', collectionId)}`, body);
  }

  /**
   * Delete a collection.
   */
  async deleteCollection(orgId: string, appId: string, collectionId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections/${seg('collection_id', collectionId)}`);
  }
}
