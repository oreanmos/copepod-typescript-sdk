// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * One live entry as delivery returns it (reference §9). `data` holds the type's fields;
 * images and files are expanded objects with a `url` path.
 */
export interface ContentDeliveryEntry {
  id: string;
  type: string;
  slug?: string | null;
  /**
   * Where it lives on the website; `None` when the type has no path.
   */
  path?: string | null;
  version: number;
  /**
   * The first time it went live.
   */
  published_at: string;
  /**
   * The last publish.
   */
  updated_at: string;
  data: JsonValue;
  /**
   * True when the answer shows a draft because a preview token was sent.
   */
  preview?: boolean;
}

/**
 * Query of `GET …/content/delivery/{type}`. Unset fields and empty lists are not sent.
 */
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

/**
 * Options of a single-entry delivery read.
 */
export interface ContentDeliveryOptions {
  /** Relation fields to expand, one level deep. */
  expand?: string[];
  /** Field names to return inside `data`. */
  fields?: string[];
  /** Show the draft of the entry this token was made for. Secret. */
  preview_token?: string | null;
}

/**
 * One live address of `GET …/content/delivery/sitemap`.
 */
export interface ContentSitemapItem {
  type: string;
  path: string;
  updated: string;
}
