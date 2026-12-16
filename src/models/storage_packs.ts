// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * A storage pack on sale.
 */
export interface StoragePackInfo {
  id: string;
  /**
   * Gigabytes one unit adds.
   */
  gb: number;
  /**
   * Price of one unit per month, in minor units (pence or cents).
   */
  price_minor: number;
  currency: string;
  /**
   * Always `month`: each pack is its own monthly charge.
   */
  interval: string;
}

/**
 * A storage pack subscription the caller owns.
 */
export interface OwnedStoragePack {
  subscription_id: string;
  pack_id: string;
  quantity: number;
  /**
   * `pending` (first payment not yet confirmed), `active`, `cancelling` or
   * `lapsed` (a renewal failed; still listed and still cancellable).
   */
  status: string;
  /**
   * End of the paid month; `None` while pending.
   */
  renews_at?: string | null;
}

/**
 * `GET me/storage-packs`.
 */
export interface StoragePackCatalog {
  storage_packs: StoragePackInfo[];
  owned_storage: OwnedStoragePack[];
  /**
   * False while the app has no spare storage capacity: subscribing is
   * refused with `capacity_unavailable`.
   */
  capacity_open: boolean;
}

/**
 * Body of `POST me/storage-packs/{pack_id}/subscribe`.
 */
export interface StoragePackSubscribeRequest {
  /**
   * Units of the pack, 1 to 100.
   */
  quantity: number;
}

/**
 * A storage pack subscription after subscribe or cancel.
 */
export interface StoragePackSubscription {
  pack_subscription_id: string;
  /**
   * `pending` after subscribe until the first payment is confirmed;
   * `cancelling` or `cancelled` after a cancel.
   */
  status: string;
  /**
   * After a cancel: when the space ends (the paid month's end, or now for a
   * pack that was never paid). `None` after subscribe.
   */
  ends_at?: string | null;
}
