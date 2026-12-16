// @type ContentDeliveryQuery
export interface ContentDeliveryQuery {
  /**
   * Copepod's filter language over the type's fields, `id`, `slug`, `published_at` and
   * `updated_at`.
   */
  filter?: string | null;
  /** Comma-separated names, `-` for descending. Default `-published_at`. */
  sort?: string | null;
  /** Search text, 3 to 100 characters. */
  q?: string | null;
  /** Field names to return inside `data`. */
  fields?: string[];
  /** Relation fields to expand, one level deep. */
  expand?: string[];
  page?: number | null;
  /** At most 100, default 20. */
  per_page?: number | null;
}
// @type ContentDeliveryOptions
export interface ContentDeliveryOptions {
  /** Relation fields to expand, one level deep. */
  expand?: string[];
  /** Field names to return inside `data`. */
  fields?: string[];
  /** Show the draft of the entry this token was made for. Secret. */
  preview_token?: string | null;
}
