// @imports
import { seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
// @method meStorageUsage
  async meStorageUsage(orgId: string, appId: string, collection: string): Promise<MeStorageUsage> {
    validateId('org_id', orgId);
    validateId('app_id', appId);
    validateId('collection', collection);
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/storage`);
  }
