// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * A collection within an application.
 */
export interface Collection {
  id: string;
  name: string;
  collection_type?: string | null;
  app_id: string;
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
