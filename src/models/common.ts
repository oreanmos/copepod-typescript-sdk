// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Paginated list response from the API.
 *
 * Some routes answer with a bare array or without the page fields. Those lists
 * are complete, and read as one full page.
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
