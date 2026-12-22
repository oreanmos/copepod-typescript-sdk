// The server names a collection's kind `type` and its fields `schema`; the older names are filled in.
// @imports
import { pageOf } from '../core/list.js';
// @top
function withOlderNames(c: Collection): Collection {
  return { ...c, collection_type: c.collection_type ?? c.type ?? null, fields: c.fields ?? c.schema ?? [] };
}
// @method listCollections
  async listCollections(orgId: string, appId: string): Promise<ListResult<Collection>> {
    const page = pageOf<Collection>(
      await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections`),
    );
    return { ...page, items: page.items.map(withOlderNames) };
  }
// @method getCollection
  async getCollection(orgId: string, appId: string, collectionId: string): Promise<Collection> {
    return withOlderNames(
      await this.c.get<Collection>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections/${seg('collection_id', collectionId)}`),
    );
  }
// @method createCollection
  async createCollection(orgId: string, appId: string, body: object): Promise<Collection> {
    return withOlderNames(
      await this.c.post<Collection>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections`, body),
    );
  }
// @method updateCollection
  async updateCollection(orgId: string, appId: string, collectionId: string, body: object): Promise<Collection> {
    return withOlderNames(
      await this.c.patch<Collection>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/collections/${seg('collection_id', collectionId)}`, body),
    );
  }
