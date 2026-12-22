import type { ListResult } from '../models/index.js';
import { CopepodError } from './errors.js';

/**
 * A list answer as a page. Servers send `{ items, page, ... }`, `{ items }`
 * alone or a bare array, depending on the route. Page fields that are left
 * out describe one full page.
 */
export function pageOf<T>(answer: unknown): ListResult<T> {
  const page = (Array.isArray(answer) ? { items: answer } : answer) as Partial<ListResult<T>> | null | undefined;
  if (!Array.isArray(page?.items)) {
    throw new CopepodError({ kind: 'decode', message: 'Copepod list answer has no items array.' });
  }
  const count = page.items.length;
  return { page: 1, per_page: count, total_items: count, total_pages: 1, ...page, items: page.items };
}
