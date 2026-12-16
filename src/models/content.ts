// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * Whether a type has many entries or exactly one (part of the type routes).
 */
export type ContentTypeKind =
  | "collection" | "single" | (string & {});

/**
 * Where a type is defined (part of the type routes).
 */
export type ContentManagedBy =
  | "admin" | "code" | (string & {});

/**
 * One row of `GET …/content/types`.
 */
export interface ContentTypeSummary {
  name: string;
  label: string;
  kind: ContentTypeKind;
  public: boolean;
  managed_by: ContentManagedBy;
  entry_count: number;
}

/**
 * A stored type: `GET …/content/types/{type}`, `…/manage-here`, and the `type` of a `PUT`.
 */
export interface ContentTypeInfo {
  name: string;
  label: string;
  /**
   * What one entry is called, e.g. "Blog post".
   */
  singular?: string | null;
  kind: ContentTypeKind;
  path?: string | null;
  public: boolean;
  review?: boolean;
  title_field?: string | null;
  managed_by: ContentManagedBy;
  /**
   * Field definitions as reference §4 describes them.
   */
  fields: JsonValue[];
  /**
   * Absent in the answer to a dry run.
   */
  collection_id?: string | null;
  /**
   * Absent (zero) in the answer to a `PUT`.
   */
  entry_count?: number;
  /**
   * Absent in the answer to a `PUT`.
   */
  updated?: string | null;
}

/**
 * Body of `PUT …/content/types/{type}`.
 */
export interface ContentTypeInput {
  label: string;
  /**
   * What one entry is called, e.g. "Blog post".
   */
  singular?: string | null;
  kind: ContentTypeKind;
  path?: string | null;
  public: boolean;
  review: boolean;
  title_field?: string | null;
  managed_by: ContentManagedBy;
  fields: JsonValue[];
  /**
   * Accept changes that empty stored values.
   */
  allow_destructive?: boolean | null;
  /**
   * Turn an existing ordinary collection into a content type.
   */
  adopt?: boolean | null;
}

/**
 * One change a `PUT …/content/types/{type}` makes (or would make).
 */
export interface ContentTypeChange {
  /**
   * `create_type`, `add_field`, `remove_field`, `change_field_kind`, …
   */
  kind: string;
  field?: string | null;
  detail: string;
}

/**
 * Answer of `PUT …/content/types/{type}`.
 */
export interface ContentTypePutResult {
  type: ContentTypeInfo;
  changes: ContentTypeChange[];
  destructive: boolean;
  applied: boolean;
}

/**
 * One problem or warning of an entry or a type definition.
 */
export interface ContentProblem {
  /**
   * A path such as `body` or `sections.0.heading`.
   */
  field: string;
  code: string;
  /**
   * A full sentence that can be shown as is.
   */
  message: string;
}

/**
 * `details` of a 409 `content_revision_conflict`: who saved first.
 */
export interface ContentRevisionConflict {
  rev: number;
  updated: string;
  updated_by_name: string;
}

/**
 * Website settings: `GET` and `PUT …/content/settings`.
 */
export interface ContentSettings {
  site_url: string;
  preview_path: string;
  webhook_path: string;
  keep_versions: number;
  /**
   * Only in the answer of the `PUT` that first creates the webhook.
   */
  webhook_secret?: string | null;
  /**
   * The outbound webhook that refreshes the website, when there is one.
   */
  webhook_id?: string | null;
}

/**
 * Body of `PUT …/content/settings`.
 */
export interface ContentSettingsUpdate {
  site_url: string;
  preview_path: string;
  webhook_path: string;
  keep_versions: number;
}

/**
 * Answer of `POST …/content/settings/test-webhook`.
 */
export interface ContentWebhookTest {
  delivered: boolean;
  /**
   * The website's HTTP status; `None` when it did not answer.
   */
  status?: number | null;
  message: string;
}

/**
 * Answer of `POST …/content/preview-tokens`.
 */
export interface ContentPreviewToken {
  token: string;
  /**
   * The website's preview page, with the token in its query string.
   */
  url: string;
  expires: string;
}
