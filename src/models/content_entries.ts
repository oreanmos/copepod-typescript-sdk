// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
import type { ContentProblem } from './content.js';
import type { ContentReview } from './content_members.js';

/**
 * Whether an entry is on the website.
 */
export type ContentEntryState =
  | "draft" | "live" | "taken_down" | (string & {});

/**
 * The live version inside an entry.
 */
export interface ContentLive {
  version: number;
  published_at: string;
  data: JsonValue;
}

/**
 * A waiting publish or take-down.
 */
export interface ContentSchedule {
  /**
   * `publish` or `unpublish`.
   */
  action: string;
  at: string;
  /**
   * Why the last attempt failed.
   */
  error?: string | null;
}

/**
 * One entry, as every admin entry route answers it.
 */
export interface ContentEntry {
  id: string;
  type: string;
  state: ContentEntryState;
  /**
   * The live slug.
   */
  slug?: string | null;
  /**
   * The unpublished values, when something waits to be published.
   */
  draft?: JsonValue | null;
  has_changes: boolean;
  /**
   * How many top-level fields the draft changes.
   */
  changes?: number;
  /**
   * The website address it has, or would have once published.
   */
  path?: string | null;
  live?: ContentLive | null;
  /**
   * The newest version number; 0 if never published.
   */
  last_version?: number;
  taken_down_at?: string | null;
  /**
   * `submitted` while a writer waits for review, `sent_back` after a publisher returned it.
   */
  review_state?: string | null;
  /**
   * Who sent the draft in or back, and with what note; absent outside review.
   */
  review?: ContentReview | null;
  /**
   * Send this back with the next write.
   */
  rev: number;
  schedule?: ContentSchedule | null;
  problems?: ContentProblem[];
  warnings?: ContentProblem[];
  created: string;
  created_by: string;
  updated: string;
  /**
   * A user id, or `key:<api key id>`.
   */
  updated_by: string;
  updated_by_name: string;
}

/**
 * One row of the entry list.
 */
export interface ContentEntrySummary {
  id: string;
  title: string;
  slug?: string | null;
  state: ContentEntryState;
  has_changes: boolean;
  changes?: number;
  path?: string | null;
  live_version?: number | null;
  schedule?: ContentSchedule | null;
  taken_down_at?: string | null;
  review_state?: string | null;
  updated: string;
  updated_by_name: string;
}

/**
 * How many entries of the type are in each state.
 */
export interface ContentCounts {
  all?: number;
  live?: number;
  drafts?: number;
  review?: number;
  scheduled?: number;
  taken_down?: number;
}

/**
 * Answer of `GET …/content/types/{type}/entries`.
 */
export interface ContentEntryList {
  items: ContentEntrySummary[];
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
  counts?: ContentCounts;
}

/**
 * Query of the entry list. Unset fields are not sent.
 */
export interface ContentEntriesQuery {
  /**
   * `all`, `live`, `drafts`, `review`, `scheduled` or `taken_down`.
   */
  status?: string | null;
  q?: string | null;
  page?: number | null;
  /**
   * At most 100.
   */
  per_page?: number | null;
  /**
   * `-updated` (default), `updated`, `title` or `-title`.
   */
  sort?: string | null;
}

/**
 * Body of `POST …/content/entries/{id}/publish`.
 */
export interface ContentPublishRequest {
  /**
   * The `rev` of the entry you read.
   */
  rev: number;
  note?: string | null;
  /**
   * Publish later: at least one minute and at most 366 days ahead.
   */
  at?: string | null;
}

/**
 * One row of `GET …/content/entries/{id}/versions`.
 */
export interface ContentVersionSummary {
  version: number;
  note?: string;
  published_at: string;
  published_by_name: string;
  /**
   * Whether visitors see this version now.
   */
  live: boolean;
}

/**
 * Answer of `GET …/content/entries/{id}/versions/{n}`.
 */
export interface ContentVersion {
  version: number;
  note?: string;
  published_at: string;
  published_by_name: string;
  data: JsonValue;
}
