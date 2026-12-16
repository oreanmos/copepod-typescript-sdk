// @imports
import { CopepodError } from '../core/errors.js';
import { seg, validateSegmentNoSpace } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
// @top
function base(orgId: string, appId: string, collection: string): string {
  validateSegmentNoSpace('collection', collection);
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/storage-packs`;
}
// @method subscribeStoragePack
  async subscribeStoragePack(orgId: string, appId: string, collection: string, packId: string, quantity: number, idempotencyKey: string): Promise<StoragePackSubscription> {
    validateSegmentNoSpace('pack_id', packId);
    validateIdempotencyKey(idempotencyKey);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > STORAGE_PACK_MAX_QUANTITY) {
      throw CopepodError.invalidArgument(`quantity must be between 1 and ${STORAGE_PACK_MAX_QUANTITY}`);
    }
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId, collection)}/${seg('pack_id', packId)}/subscribe`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: { quantity },
      idempotent: true,
    });
  }
// @method cancelStoragePack
  async cancelStoragePack(orgId: string, appId: string, collection: string, subscriptionId: string): Promise<StoragePackSubscription> {
    validateSegmentNoSpace('subscription_id', subscriptionId);
    return this.c.json({ method: 'DELETE', path: `${base(orgId, appId, collection)}/${seg('subscription_id', subscriptionId)}` });
  }
