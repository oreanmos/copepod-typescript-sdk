// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
import type { HandlerCount, HourlyRequestCount, StatusCount } from './dashboard.js';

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
 * Aggregated log statistics: the totals, and what happened over the last `hours`.
 */
export interface LogStats {
  hours: number;
  stats: LogTotals;
  hourly_distribution: HourlyRequestCount[];
  status_distribution: StatusCount[];
  top_handlers: HandlerCount[];
}

/**
 * Request totals over every log entry that is still kept.
 */
export interface LogTotals {
  total_requests: number;
  success_count: number;
  error_count: number;
  exception_count: number;
  avg_duration_ms: number;
  requests_last_24h: number;
  errors_last_24h: number;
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
