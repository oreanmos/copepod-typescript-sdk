// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * A credit pack on sale.
 */
export interface CreditPackInfo {
  id: string;
  credits: number;
  /**
   * Price in minor units (pence or cents).
   */
  price_minor: number;
  currency: string;
}

/**
 * `GET me/credits/packs`: the packs on sale, cheapest first.
 */
export interface CreditPackCatalog {
  packs: CreditPackInfo[];
}

/**
 * Body of `POST me/credits/packs/{pack_id}/purchase`.
 */
export interface CreditPackPurchaseRequest {
  /**
   * Where the provider sends the buyer afterwards (HTTPS, allowed by the app).
   */
  redirect_url: string;
  /**
   * The buyer's billing country (ISO 3166-1 alpha-2). Required by apps that
   * restrict `allowed_billing_countries`; without it the server falls back
   * to the country on the user's latest billing evidence. Omitted when
   * `None`.
   */
  billing_country?: string | null;
}

/**
 * A pack purchase, from `POST .../purchase` and `GET me/credits/purchases*`.
 */
export interface CreditPackPurchase {
  purchase_id: string;
  pack_id: string;
  credits: number;
  /**
   * `pending`, `paid`, `failed`, `expired`, `cancelled` or `revoked`.
   */
  status: string;
  checkout_url?: string | null;
  created: string;
  paid_at?: string | null;
}

/**
 * `GET me/credits/purchases`: the caller's purchases, newest first.
 */
export interface CreditPackPurchaseList {
  items: CreditPackPurchase[];
  total: number;
  limit: number;
  offset: number;
}
