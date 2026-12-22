// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * A collection within an application.
 */
/**
 * A collection definition.
 */
export interface Collection {
  id: string;
  name: string;
  /** `base`, `auth` or `view`. */
  type?: string;
  /** The same as `type`, under the name the Rust SDK uses. */
  collection_type?: string | null;
  app_id: string;
  schema?: CollectionField[];
  /** The same as `schema`, under the name the Rust SDK uses. */
  fields?: CollectionField[];
  indexes?: JsonValue[];
  /**
   * Collection options such as `revision_field` (the `If-Match` revision).
   */
  options?: JsonValue | null;
  /**
   * `"space"` for collections whose rows live in a Space (`X-Space-Id`).
   */
  shard_target?: string | null;
  created: string;
  updated: string;
}

/**
 * A field definition within a collection.
 */
export interface CollectionField {
  name: string;
  type: string;
  required?: boolean;
  unique?: boolean;
  options?: JsonValue | null;
}
