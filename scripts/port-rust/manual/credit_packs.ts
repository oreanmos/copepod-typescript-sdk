// @imports
import { CopepodError } from '../core/errors.js';
import { seg, validateSegmentNoSpace } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
// @top
function base(orgId: string, appId: string, collection: string): string {
  validateSegmentNoSpace('collection', collection);
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/credits`;
}
// @method purchaseCreditPack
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
// @method listCreditPurchases
  async listCreditPurchases(orgId: string, appId: string, collection: string, limit?: number | null, offset?: number | null): Promise<CreditPackPurchaseList> {
    return this.c.json({ method: 'GET', path: `${base(orgId, appId, collection)}/purchases`, query: [['limit', limit], ['offset', offset]] });
  }
