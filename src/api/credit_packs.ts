// Generated from copepod-rust-sdk src/api/credit_packs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/credit_packs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg, validateSegmentNoSpace } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
import type { CreditPackCatalog, CreditPackPurchase, CreditPackPurchaseList, CreditPackPurchaseRequest } from '../models/index.js';

function base(orgId: string, appId: string, collection: string): string {
  validateSegmentNoSpace('collection', collection);
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/credits`;
}

export class CreditPacksApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * The credit packs on sale, cheapest first.
   */
  async listPacks(orgId: string, appId: string, collection: string): Promise<CreditPackCatalog> {
    return this.c.get(`${base(orgId, appId, collection)}/packs`);
  }

  /**
   * Start buying a pack; returns a `pending` purchase with the checkout URL.
   *
   * `POST .../me/credits/packs/{pack_id}/purchase` with an `Idempotency-Key`
   * (1-160 ASCII letters, digits, `.:_-`): a retry with the same key returns
   * the same purchase and link. Errors: 404 `pack_unavailable`, 409
   * `idempotency_key_reused` (same key, another pack), 400 with no
   * code when `redirect_url` is not an absolute HTTPS URL (`http` only for localhost and
   * 127.0.0.1), 422
   * `redirect_url_not_allowed` (HTTPS, but not one of the app's redirect origins), 422 `billing_country_not_supported` (the
   * app restricts billing countries and `billing_country`, or the country
   * on file when it is omitted, is missing or not allowed; no purchase is
   * created), 503 while the server upgrades. A blank `billing_country` is
   * omitted. Invalid arguments fail before any request.
   */
  async purchaseCreditPack(orgId: string, appId: string, collection: string, packId: string, idempotencyKey: string, body: CreditPackPurchaseRequest): Promise<CreditPackPurchase> {
    validateSegmentNoSpace('pack_id', packId);
    validateIdempotencyKey(idempotencyKey);
    const country = body.billing_country?.trim();
    const request: CreditPackPurchaseRequest = {
      redirect_url: body.redirect_url.trim(),
      billing_country: country ? country : null,
    };
    if (!request.redirect_url) throw CopepodError.invalidArgument('redirect_url must not be empty');
    if (request.billing_country == null) delete request.billing_country;
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId, collection)}/packs/${seg('pack_id', packId)}/purchase`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: request,
      idempotent: true,
    });
  }

  /**
   * The caller's pack purchases, newest first. The server defaults `limit`
   * to 50 and caps it at 100.
   */
  async listCreditPurchases(orgId: string, appId: string, collection: string, limit?: number | null, offset?: number | null): Promise<CreditPackPurchaseList> {
    return this.c.json({ method: 'GET', path: `${base(orgId, appId, collection)}/purchases`, query: [['limit', limit], ['offset', offset]] });
  }

  /**
   * One of the caller's pack purchases; 404 for another user's or unknown id.
   */
  async getCreditPurchase(orgId: string, appId: string, collection: string, purchaseId: string): Promise<CreditPackPurchase> {
    validateSegmentNoSpace('purchase_id', purchaseId);
    return this.c.get(`${base(orgId, appId, collection)}/purchases/${seg('purchase_id', purchaseId)}`);
  }
}
