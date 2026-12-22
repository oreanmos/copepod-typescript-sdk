// The server answers with a bare array (`list_collections` in handlers/collections.rs), not a page.
// @imports
import { pageOf } from '../core/list.js';
// @method listCollections
  async listCollections(orgId: string, appId: string): Promise<ListResult<Collection>> {
    return pageOf(
      await this.c.get<ListResult<Collection> | Collection[]>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections`),
    );
  }
