// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * One feature a product grants its owner.
 */
export interface ProductGrant {
  /**
   * Key of a user-scoped feature definition of the app.
   */
  feature_key: string;
  /**
   * The granted value: `"true"` for a boolean feature, `"unlimited"` or a number of 0 or
   * more for a numeric one.
   */
  value: string;
}

/**
 * A one-off product an app sells: bought once, kept by the buyer.
 */
export interface Product {
  /**
   * Product id, as used by `CopepodClient::update_product`.
   */
  id: string;
  /**
   * Stable key, as used by `CopepodClient::purchase_product`.
   */
  key: string;
  /**
   * Display name. Plain text: render it as text, never as HTML or markdown.
   */
  name: string;
  /**
   * Display text, `""` when none was given (also when an older server omits it). Plain text.
   */
  description?: string;
  /**
   * Price in minor units of `currency`.
   */
  price_minor: number;
  /**
   * `GBP` or `EUR`.
   */
  currency: string;
  /**
   * The features the product grants its owner.
   */
  grants: ProductGrant[];
  /**
   * Whether the product is on sale. An inactive product stays with its owners.
   */
  active: boolean;
  /**
   * Creation time.
   */
  created: string;
  /**
   * Last update time.
   */
  updated: string;
}

/**
 * An entry of `GET me/products`: the product's fields next to whether the caller owns it.
 *
 * The server sends one flat object, so the product is flattened on the wire.
 */
export interface MyProduct extends Product {
  /**
   * Whether the caller has a `paid` purchase of it. A refunded or charged-back purchase
   * does not count.
   */
  owned: boolean;
}

/**
 * Body of `POST .../products`.
 */
export interface ProductCreate {
  /**
   * `^[a-z0-9][a-z0-9-]{0,47}$`, unique per app.
   */
  key: string;
  /**
   * 1-80 characters of plain text.
   */
  name: string;
  /**
   * At most 500 characters of plain text; `None` is stored as `""` and not sent.
   */
  description?: string | null;
  /**
   * An integer from 50 to 1000000.
   */
  price_minor: number;
  /**
   * `GBP` or `EUR`.
   */
  currency: string;
  /**
   * 1-10 grants, no feature twice.
   */
  grants: ProductGrant[];
  /**
   * Whether the product is on sale; `None` is not sent and the server defaults to `true`.
   */
  active?: boolean | null;
}

/**
 * Body of `PATCH .../products/{product_id}`: only the fields that are `Some` are sent, and an
 * omitted field keeps its stored value.
 *
 * Once anyone has started a purchase of the product, `key`, `currency` and `grants` are fixed:
 * a patch carrying any of them is refused 409 `product_has_purchases` and changes nothing.
 */
export interface ProductUpdate {
  /**
   * New key.
   */
  key?: string | null;
  /**
   * New name.
   */
  name?: string | null;
  /**
   * New description. `Some("")` clears it.
   */
  description?: string | null;
  /**
   * New price in minor units. Purchases already started keep the price they were made at.
   */
  price_minor?: number | null;
  /**
   * New currency.
   */
  currency?: string | null;
  /**
   * New grants, replacing the old ones.
   */
  grants?: ProductGrant[] | null;
  /**
   * Put the product on or off sale.
   */
  active?: boolean | null;
}

/**
 * Body of `POST me/products/{key}/purchase`. The price always comes from the catalogue.
 */
export interface ProductPurchaseRequest {
  /**
   * Where the payment provider sends the buyer back: HTTPS, in the app's redirect origins.
   */
  redirect_url: string;
  /**
   * ISO 3166 country of the buyer, for apps that restrict billing countries. Blank is not
   * sent.
   */
  billing_country?: string | null;
}

/**
 * A purchase of a product, as the buyer sees it. Name, price and currency are what the product
 * was when it was bought, whatever the catalogue says now.
 */
export interface ProductPurchase {
  /**
   * Purchase id.
   */
  id: string;
  /**
   * Id of the product bought.
   */
  product_id: string;
  /**
   * Key of the product bought.
   */
  product_key: string;
  /**
   * Product name at purchase time.
   */
  name: string;
  /**
   * Price paid in minor units of `currency`.
   */
  price_minor: number;
  /**
   * Currency at purchase time.
   */
  currency: string;
  /**
   * `pending`, `paid`, `failed`, `expired`, `cancelled`, `refunded` or `charged_back`.
   * A string, so a status added later still decodes. Only `paid` is owned.
   */
  status: string;
  /**
   * Where the buyer pays; present while the purchase is `pending` and has a payment.
   */
  checkout_url?: string | null;
  /**
   * When the payment arrived.
   */
  paid_at?: string | null;
  /**
   * When the purchase was refunded.
   */
  refunded_at?: string | null;
  /**
   * When the purchase was started.
   */
  created: string;
}

/**
 * `GET me/product-purchases`: the caller's own purchases, newest first, paged by offset.
 */
export interface ProductPurchaseList {
  /**
   * This page.
   */
  items: ProductPurchase[];
  /**
   * Purchases of the caller in all.
   */
  total: number;
  /**
   * Page size the server used (default 50, at most 100).
   */
  limit: number;
  /**
   * Offset of this page.
   */
  offset: number;
}

/**
 * A purchase as the org admin sees it: the buyer's view plus who bought it. Flattened on the
 * wire.
 */
export interface AdminProductPurchase extends ProductPurchase {
  /**
   * The buyer's user id.
   */
  user_id: string;
  /**
   * `true` once the buyer was erased; the purchase stays listed as a billing record.
   */
  user_erased: boolean;
  /**
   * Whether a refund would be attempted now (money was taken and nothing went back). The
   * payment provider is asked first and can still refuse.
   */
  refundable: boolean;
}

/**
 * `GET .../product-purchases`: one page, newest first.
 */
export interface AdminProductPurchaseList {
  /**
   * This page.
   */
  items: AdminProductPurchase[];
  /**
   * Purchases matching the filters in all.
   */
  total: number;
  /**
   * Page size the server used (default 50, at most 100).
   */
  limit: number;
  /**
   * Opaque cursor of the next page, `None` on the last page. Pass it back as
   * `ProductPurchaseFilter::cursor` with the same filters.
   */
  next_cursor?: string | null;
}

/**
 * Filters and paging of `GET .../product-purchases`. Unset fields are not sent.
 */
export interface ProductPurchaseFilter {
  /**
   * Only this buyer's purchases.
   */
  user_id?: string | null;
  /**
   * Only purchases of this product id.
   */
  product_id?: string | null;
  /**
   * Only this status (see `ProductPurchase::status`); an unknown one is 400
   * `invalid_status`.
   */
  status?: string | null;
  /**
   * Page size, from 1 to 100 (the server's default is 50; 0 is 400 `invalid_limit`).
   */
  limit?: number | null;
  /**
   * The previous page's `AdminProductPurchaseList::next_cursor`.
   */
  cursor?: string | null;
}
