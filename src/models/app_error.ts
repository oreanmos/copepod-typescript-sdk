// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * Where an app error report originated.
 */
export type ErrorReportSource =
  | "client" | "server";

/**
 * One app error report in a `ErrorReportBatch`. Optional fields are
 * omitted from the JSON when `None`.
 */
export interface ErrorReport {
  /**
   * Error kind, e.g. `"TypeError"` (1–128 chars on the server).
   */
  kind: string;
  /**
   * Error message (≤ 2 KiB on the server).
   */
  message: string;
  /**
   * Stack trace (≤ 32 KiB on the server). The server rejects items without one
   * per-item, so send it when you have it.
   */
  stack?: string | null;
  /**
   * Where the error was observed.
   */
  source: ErrorReportSource;
  release?: string | null;
  platform?: string | null;
  /**
   * Extra structured context; must be a JSON object, ≤ 4 KiB serialized.
   */
  context?: JsonValue | null;
  /**
   * When the error occurred (RFC 3339; the server accepts at most 30 days
   * back and 24 h ahead).
   */
  occurred_at: string;
  /**
   * Grouping fingerprint; when `None` the server computes one from the kind
   * and the stack frames.
   */
  fingerprint?: string | null;
}

/**
 * A batch of error reports for one app: 1–50 items per call.
 */
export interface ErrorReportBatch {
  items: ErrorReport[];
}

/**
 * One per-item rejection of a `ErrorReportBatch` answer.
 */
export interface ErrorReportReject {
  /**
   * Index of the rejected item in the submitted `items` array.
   */
  index: number;
  /**
   * Why the item was rejected, e.g. `"invalid_item"`.
   */
  code: string;
}

/**
 * The `202` answer of `report_errors`: how many items were stored and which
 * were rejected by index while the rest of the batch was stored.
 */
export interface ErrorReportResponse {
  accepted: number;
  rejected?: ErrorReportReject[];
}
