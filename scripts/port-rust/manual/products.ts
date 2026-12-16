// @imports
import { CopepodError } from '../core/errors.js';
import { seg, validateSegmentNoSpace } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
// @top
function appBase(orgId: string, appId: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`;
}

function meBase(orgId: string, appId: string, collection: string): string {
  validateSegmentNoSpace('collection', collection);
  return `${appBase(orgId, appId)}/auth/${seg('collection', collection)}/me`;
}

function validateProductKey(key: string): void {
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(key)) {
    throw CopepodError.invalidArgument("product_key must be 1-48 lowercase letters, digits or '-', not starting with '-'");
  }
}
// @method purchaseProduct
  async purchaseProduct(orgId: string, appId: string, collection: string, productKey: string, idempotencyKey: string, body: ProductPurchaseRequest): Promise<ProductPurchase> {
    validateProductKey(productKey);
    validateIdempotencyKey(idempotencyKey);
    const country = body.billing_country?.trim();
    const payload: ProductPurchaseRequest = { redirect_url: body.redirect_url.trim(), billing_country: country ? country : null };
    if (!payload.redirect_url) throw CopepodError.invalidArgument('redirect_url must not be empty');
    return this.c.json({
      method: 'POST',
      path: `${meBase(orgId, appId, collection)}/products/${seg('product_key', productKey)}/purchase`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: payload,
      idempotent: true,
    });
  }
// @method myProductPurchases
  async myProductPurchases(orgId: string, appId: string, collection: string, limit?: number | null, offset?: number | null): Promise<ProductPurchaseList> {
    return this.c.json({ method: 'GET', path: `${meBase(orgId, appId, collection)}/product-purchases`, query: { limit, offset } });
  }
// @method listProductPurchases
  async listProductPurchases(orgId: string, appId: string, filter: ProductPurchaseFilter): Promise<AdminProductPurchaseList> {
    return this.c.json({
      method: 'GET',
      path: `${appBase(orgId, appId)}/product-purchases`,
      query: { user_id: filter.user_id, product_id: filter.product_id, status: filter.status, limit: filter.limit, cursor: filter.cursor },
    });
  }
// @method refundProductPurchase
  async refundProductPurchase(orgId: string, appId: string, purchaseId: string): Promise<AdminProductPurchase> {
    validateSegmentNoSpace('purchase_id', purchaseId);
    return this.c.json({ method: 'POST', path: `${appBase(orgId, appId)}/product-purchases/${seg('purchase_id', purchaseId)}/refund` });
  }
