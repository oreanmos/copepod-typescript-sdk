// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * An unexpired top-up grant.
 */
export interface CreditTopup {
  grant_id: string;
  remaining: number;
  expires_at?: string | null;
}

/**
 * `GET me/credits`: this month's allowance and the top-ups behind it.
 */
export interface CreditStatus {
  period_start: string;
  period_end: string;
  allowance: number;
  allowance_used: number;
  topups?: CreditTopup[];
  /**
   * Allowance left plus unexpired top-ups.
   */
  remaining_total: number;
  /**
   * Share of what was available this month that is left, 0.0 to 1.0.
   */
  remaining_ratio: number;
  /**
   * Credits spent this month by kind (`ai`, `connector:ors`, ...).
   */
  used_by_kind?: Record<string, number>;
  /**
   * Credits one call costs per connector this app charges for, keyed
   * `connector:<name>`. Empty from servers that predate the field.
   */
  connector_prices?: Record<string, number>;
}

/**
 * Body of `POST me/credits/check`.
 */
export interface CreditCheckRequest {
  /**
   * `ai`, `ai:<name>` or `connector:<name>`.
   */
  kind: string;
  estimate_credits?: number | null;
}

/**
 * Answer of `POST me/credits/check` when enough credits are left. When not,
 * the call fails with 402 `credits_exhausted` (see
 * `crate::CopepodError::credits_exhausted_details`).
 */
export interface CreditCheckResponse {
  allowed: boolean;
  /**
   * The current balance (allowance left plus unexpired top-ups).
   */
  remaining_total: number;
}

/**
 * Body of `POST me/credits/report`. AI kinds send `cost_micro_eur`;
 * connectors are charged their configured price, and a `credits` value, if
 * sent, must match it.
 */
export interface CreditReportRequest {
  /**
   * Stable id that makes a retry return the first answer.
   */
  request_id: string;
  kind: string;
  cost_micro_eur?: number | null;
  credits?: number | null;
}

/**
 * Answer of `POST me/credits/report`.
 */
export interface CreditReportResponse {
  /**
   * Credits taken for this request (the event cost rounded up).
   */
  charged_credits: number;
  /**
   * The current balance, not the balance right after this request: a replay
   * returns the first `charged_credits` with today's balance.
   */
  remaining_total: number;
}

/**
 * Details of a `credits_exhausted` error (402 on check, 409 on report).
 */
export interface CreditsExhausted {
  remaining_total: number;
  /**
   * When the monthly allowance resets (RFC 3339).
   */
  resets_at: string;
}
