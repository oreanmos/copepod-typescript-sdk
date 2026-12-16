// Generated from copepod-rust-sdk src/api/products.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/products.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg, validateSegmentNoSpace } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
import type { AdminProductPurchase, AdminProductPurchaseList, MyProduct, Product, ProductCreate, ProductPurchase, ProductPurchaseFilter, ProductPurchaseList, ProductPurchaseRequest, ProductUpdate } from '../models/index.js';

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

export class ProductsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * The app's whole catalogue, active and inactive, oldest first.
   *
   * `GET .../apps/{app_id}/products`. Use a client holding an org admin's platform bearer;
   * app users read the catalogue through `list_my_products`.
   */
  async listProducts(orgId: string, appId: string): Promise<Product[]> {
    return this.c.get(`${appBase(orgId, appId)}/products`);
  }

  /**
   * Add a product to the catalogue; returns it (201).
   *
   * `POST .../apps/{app_id}/products`. Org admin only. Errors: 422 `product_invalid` (the
   * field is `CopepodError::product_invalid_field`), 409 `product_key_taken`, 503
   * `products_upgrading`.
   */
  async createProduct(orgId: string, appId: string, body: ProductCreate): Promise<Product> {
    return this.c.post(`${appBase(orgId, appId)}/products`, body);
  }

  /**
   * Change a product; only the fields set in `body` are sent. An update that sets no field
   * is sent as `{}` and the server refuses it: 422 `product_invalid` with field `body`.
   *
   * `PATCH .../apps/{app_id}/products/{product_id}`. Org admin only. Once anyone has started
   * a purchase of the product, `key`, `currency` and `grants` are locked: a patch carrying
   * any of them is 409 `product_has_purchases` and changes nothing, even if it also carried
   * a name or price. To stop selling a bought product, set `active` to `false`. Other
   * errors: 404 `product_not_found`, 409 `product_key_taken`, 422 `product_invalid`, 503
   * `products_upgrading`.
   */
  async updateProduct(orgId: string, appId: string, productId: string, body: ProductUpdate): Promise<Product> {
    validateSegmentNoSpace('product_id', productId);
    return this.c.patch(`${appBase(orgId, appId)}/products/${seg('product_id', productId)}`, body);
  }

  /**
   * Delete a product (204).
   *
   * `DELETE .../apps/{app_id}/products/{product_id}`. Org admin only. A product with any
   * purchase, in any status, cannot be deleted (409 `product_has_purchases`): deactivate it
   * with `update_product` instead. Other errors: 404
   * `product_not_found`, 503 `products_upgrading`.
   */
  async deleteProduct(orgId: string, appId: string, productId: string): Promise<void> {
    validateSegmentNoSpace('product_id', productId);
    return this.c.delete(`${appBase(orgId, appId)}/products/${seg('product_id', productId)}`);
  }

  /**
   * The products on sale and the inactive ones the caller owns, oldest first, each with
   * whether the caller owns it.
   *
   * `GET .../auth/{collection}/me/products`. Use a client holding the app user's own token.
   */
  async listMyProducts(orgId: string, appId: string, collection: string): Promise<MyProduct[]> {
    return this.c.get(`${meBase(orgId, appId, collection)}/products`);
  }

  /**
   * Start buying a product; returns a `pending` purchase with the checkout URL to send the
   * buyer to.
   *
   * `POST .../auth/{collection}/me/products/{product_key}/purchase` with an
   * `Idempotency-Key` (1-160 ASCII letters, digits, `.:_-`): a retry with the same key
   * returns the same purchase and link. Use a client holding the app user's own token. The
   * price is the catalogue's; poll `my_product_purchase` until
   * the status is no longer `pending` (`paid`, `failed`, `expired` or `cancelled`). A blank `billing_country` is omitted. Errors: 404
   * `product_not_found` (unknown or inactive), 409 `already_owned`, 409
   * `idempotency_key_reused` (same key, another product), 422 `redirect_url_not_allowed`
   * (a well-formed HTTPS URL whose origin is not a redirect origin of the app; a URL that is not
   * HTTPS is a 400 with no code; `http` only for localhost and 127.0.0.1),
   * 422 `billing_country_not_supported` (the app restricts billing countries and
   * `billing_country`, or the country on file when it is omitted, is missing or not
   * allowed), 503 `products_upgrading`. Invalid arguments fail before any request.
   */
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

  /**
   * The caller's own product purchases, newest first, paged by `limit` and `offset`. The
   * server defaults `limit` to 50 and caps it at 100.
   *
   * `GET .../auth/{collection}/me/product-purchases`. Use a client holding the app user's
   * own token.
   */
  async myProductPurchases(orgId: string, appId: string, collection: string, limit?: number | null, offset?: number | null): Promise<ProductPurchaseList> {
    return this.c.json({ method: 'GET', path: `${meBase(orgId, appId, collection)}/product-purchases`, query: { limit, offset } });
  }

  /**
   * One of the caller's product purchases. Another user's or an unknown id is a 404 that
   * carries no error code: check `api_status() == Some(404)`, not
   * `is_purchase_not_found()`.
   *
   * `GET .../auth/{collection}/me/product-purchases/{purchase_id}`. Use a client holding
   * the app user's own token.
   */
  async myProductPurchase(orgId: string, appId: string, collection: string, purchaseId: string): Promise<ProductPurchase> {
    validateSegmentNoSpace('purchase_id', purchaseId);
    return this.c.get(`${meBase(orgId, appId, collection)}/product-purchases/${seg('purchase_id', purchaseId)}`);
  }

  /**
   * One page of the app's product purchases, newest first, narrowed by `filter`.
   *
   * `GET .../apps/{app_id}/product-purchases`. Org admin only. Paging is by cursor: while
   * `AdminProductPurchaseList::next_cursor` is `Some`, call again with the same filter and
   * `filter.cursor` set to it; `None` marks the last page. `limit` defaults to 50 and is
   * capped at 100. Errors: 400 `invalid_status`, `invalid_cursor` and `invalid_limit`.
   */
  async listProductPurchases(orgId: string, appId: string, filter: ProductPurchaseFilter): Promise<AdminProductPurchaseList> {
    return this.c.json({
      method: 'GET',
      path: `${appBase(orgId, appId)}/product-purchases`,
      query: { user_id: filter.user_id, product_id: filter.product_id, status: filter.status, limit: filter.limit, cursor: filter.cursor },
    });
  }

  /**
   * Refund a product purchase in full; returns the purchase as the admin list shows it.
   *
   * `POST .../apps/{app_id}/product-purchases/{purchase_id}/refund`. Org admin only. No
   * body is sent: a refund is always the whole price, in the purchase's own currency, never
   * partial.
   *
   * Outcomes:
   * - `Ok`: the refund is recorded, also when the payment provider had already returned the
   *   money.
   * - 502 `refund_failed`: the provider refused; nothing changed.
   * - 409 `purchase_not_refundable`: the purchase is not refundable (already refunded,
   *   charged back, or never paid). Re-read it with
   *   `list_product_purchases` before telling anyone the
   *   refund did not happen.
   * - 404 `purchase_not_found`; 503 `products_upgrading` (nothing was done; retry later).
   * - 503 `billing_reconciliation_required` (`CopepodError::is_billing_reconciliation_required`),
   *   a 500, or a transport error after the request was sent; older servers send the
   *   same 503 without a code. The refund may exist at the provider. Send the same request once more, and read the
   *   outcome as above. Never retry in a loop.
   *
   */
  async refundProductPurchase(orgId: string, appId: string, purchaseId: string): Promise<AdminProductPurchase> {
    validateSegmentNoSpace('purchase_id', purchaseId);
    return this.c.json({ method: 'POST', path: `${appBase(orgId, appId)}/product-purchases/${seg('purchase_id', purchaseId)}/refund` });
  }
}
