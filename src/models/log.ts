// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * An action log entry.
 */
export interface ActionLog {
  id: string;
  action: string;
  user_id?: string | null;
  app_id?: string | null;
  collection?: string | null;
  record_id?: string | null;
  ip?: string | null;
  metadata?: JsonValue | null;
  created: string;
}

/**
 * Aggregated log statistics.
 */
export interface LogStats {
  total: number;
  by_action?: JsonValue | null;
  by_user?: JsonValue | null;
}

/**
 * Filter parameters for log queries.
 */
export interface LogFilter {
  action?: string | null;
  user_id?: string | null;
  app_id?: string | null;
  page?: number | null;
  per_page?: number | null;
}
