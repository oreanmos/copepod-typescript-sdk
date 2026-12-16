// Generated from copepod-rust-sdk src/api/storage_packs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/storage_packs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg, validateSegmentNoSpace } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
import type { StoragePackCatalog, StoragePackSubscription } from '../models/index.js';

/**
 * Largest quantity the server accepts in one subscribe.
 */
export const STORAGE_PACK_MAX_QUANTITY = 100;

function base(orgId: string, appId: string, collection: string): string {
  validateSegmentNoSpace('collection', collection);
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/storage-packs`;
}

export class StoragePacksApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * The storage packs on sale, the caller's own packs and whether the app
   * has capacity left (`GET .../me/storage-packs`).
   */
  async listStoragePacks(orgId: string, appId: string, collection: string): Promise<StoragePackCatalog> {
    return this.c.get(base(orgId, appId, collection));
  }

  /**
   * Subscribe to `quantity` units of a pack
   * (`POST .../me/storage-packs/{pack_id}/subscribe`).
   *
   * Sends an `Idempotency-Key` (1-160 ASCII letters, digits, `.:_-`): a
   * retry with the same key returns the same subscription. The result is
   * `pending` until the first payment is confirmed. Errors (see the
   * `*_CODE` constants): 402 `requires_paid_plan`, 404 `pack_unavailable`,
   * 409 `currency_mismatch`, `storage_unlimited`, `capacity_unavailable`,
   * `mandate_unavailable` (retry with the same key later),
   * `idempotency_key_reused`, 502 `payment_provider_rejected`, 503
   * `packs_upgrading`. A `quantity` outside 1..=100 or a bad key or id
   * fails before any request.
   */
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

  /**
   * Stop a pack's monthly charge
   * (`DELETE .../me/storage-packs/{subscription_id}`, the id from
   * `owned_storage[].subscription_id` or `pack_subscription_id`).
   *
   * A paid pack becomes `cancelling` and keeps its space until `ends_at`; a
   * pack never paid becomes `cancelled`. A repeat answers the same. Errors:
   * 404 for an unknown or another user's pack, 503 `packs_upgrading`.
   */
  async cancelStoragePack(orgId: string, appId: string, collection: string, subscriptionId: string): Promise<StoragePackSubscription> {
    validateSegmentNoSpace('subscription_id', subscriptionId);
    return this.c.json({ method: 'DELETE', path: `${base(orgId, appId, collection)}/${seg('subscription_id', subscriptionId)}` });
  }
}
