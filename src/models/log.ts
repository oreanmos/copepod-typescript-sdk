// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * An action log entry.
 */
/**
 * An action log entry.
 */
export interface ActionLog {
  id: string;
  /** What the handler did (`list`, `create`, ...). */
  handler_action?: string;
  /** The same as `handler_action`, under the name the Rust SDK uses. */
  action: string;
  /** What it did it to (`collections`, `roles`, ...). */
  handler_group?: string | null;
  http_method?: string | null;
  request_path?: string | null;
  status_code?: number | null;
  duration_ms?: number | null;
  message?: string | null;
  org_id?: string | null;
  user_email?: string | null;
  user_id?: string | null;
  app_id?: string | null;
  collection?: string | null;
  record_id?: string | null;
  ip_address?: string | null;
  /** The same as `ip_address`, under the name the Rust SDK uses. */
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
