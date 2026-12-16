// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
export interface FeatureFlag {
  id: string;
  app_id: string;
  key: string;
  enabled: boolean;
  description?: string | null;
  rules?: string | null;
  created: string;
  updated: string;
}

export interface FeatureFlagCreate {
  key: string;
  enabled?: boolean;
  description?: string | null;
  rules?: JsonValue[] | null;
}

export interface FeatureFlagUpdate {
  enabled?: boolean | null;
  description?: string | null;
  rules?: JsonValue[] | null;
}
