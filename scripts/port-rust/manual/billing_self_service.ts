// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
// @top
function meBase(orgId: string, appId: string, collection: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me`;
}
// @method meStartCheckout
  async meStartCheckout(orgId: string, appId: string, collection: string, idempotencyKey: string, body: MeCheckoutRequest): Promise<MeCheckoutResponse> {
    validateIdempotencyKey(idempotencyKey);
    if (body.redirect_url != null && body.redirect_url.trim() === '') {
      throw CopepodError.invalidArgument('redirect_url must not be empty');
    }
    return this.c.json({
      method: 'POST',
      path: `${meBase(orgId, appId, collection)}/subscription/checkout`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
      idempotent: true,
    });
  }
// @method meListReceipts
  async meListReceipts(orgId: string, appId: string, collection: string, limit?: number | null, offset?: number | null): Promise<MeReceiptList> {
    if (limit != null && !(limit >= 1 && limit <= 100)) throw CopepodError.invalidArgument('limit must be between 1 and 100');
    if (offset != null && offset < 0) throw CopepodError.invalidArgument('offset must be 0 or more');
    return this.c.json({ method: 'GET', path: `${meBase(orgId, appId, collection)}/billing/receipts`, query: { limit, offset } });
  }
// @method meGetReceiptHtml
  async meGetReceiptHtml(orgId: string, appId: string, collection: string, receiptId: string): Promise<string> {
    if (!/^[A-Za-z0-9_-]+$/.test(receiptId)) {
      throw CopepodError.invalidArgument("receipt_id must be non-empty and use only ASCII letters, digits, '-' or '_'");
    }
    return this.c.text({ method: 'GET', path: `${meBase(orgId, appId, collection)}/billing/receipts/${seg('receipt_id', receiptId)}` });
  }
// @method meStartPaymentRecovery
  async meStartPaymentRecovery(orgId: string, appId: string, collection: string, idempotencyKey: string, body: MePaymentRecoveryRequest): Promise<MePaymentRecoveryResponse> {
    validateIdempotencyKey(idempotencyKey);
    if (body.redirect_url.trim() === '') throw CopepodError.invalidArgument('redirect_url must not be empty');
    return this.c.json({
      method: 'POST',
      path: `${meBase(orgId, appId, collection)}/billing/payment-recovery`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
      idempotent: true,
    });
  }
