// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Paginated list response from the API.
 */
export interface ListResult<T> {
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
  items: T[];
}

/**
 * Simple list response wrapping an items array (no pagination).
 */
export interface ItemsResponse<T> {
  items: T[];
}
