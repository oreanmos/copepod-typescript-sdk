import type { ListResult } from '../models/index.js';

/**
 * A list answer as a page: `{ items, page, ... }`, or a bare array, which
 * reads as one full page.
 */
export function pageOf<T>(answer: ListResult<T> | T[]): ListResult<T> {
  if (!Array.isArray(answer)) return answer;
  return { page: 1, per_page: answer.length, total_items: answer.length, total_pages: 1, items: answer };
}
