// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * Lifecycle of an owner audience.
 */
export type OwnerAudienceStatus =
  | "active" | "suspended" | (string & {});

/**
 * Where a subscriber is in double opt-in.
 */
export type OwnerSubscriberStatus =
  | "pending" | "confirmed" | "unsubscribed" | (string & {});

/**
 * Lifecycle of an issue.
 */
export type OwnerIssueStatus =
  | "draft" | "tested" | "sending" | "sent" | "cancelled" | (string & {});

/**
 * `PUT …/owner-audiences/{owner_user_id}` request body.
 */
export interface PutOwnerAudience {
  display_name: string;
  site_url: string;
  /**
   * Off unless sent; the server defaults an omitted field to `false`.
   */
  reply_to_owner?: boolean;
  consent_text: string;
  enabled: boolean;
}

/**
 * API response: the audience plus limits and live counts.
 */
export interface OwnerAudience {
  owner_user_id: string;
  display_name: string;
  site_url: string;
  reply_to_owner: boolean;
  consent_text: string;
  enabled: boolean;
  status: OwnerAudienceStatus;
  limits: OwnerAudienceLimits;
  counts: OwnerAudienceCounts;
  issues_this_month: number;
  disabled_at?: string | null;
}

/**
 * Plan limits. `u64::MAX` means unlimited (see `OwnerAudienceLimits::UNLIMITED`).
 */
export interface OwnerAudienceLimits {
  subscribers_max: number;
  issues_per_month: number;
}

export interface OwnerAudienceCounts {
  pending: number;
  confirmed: number;
  unsubscribed: number;
}

/**
 * `POST …/owner-audiences/{owner_user_id}/subscribers` request body (the reader sign-up).
 */
export interface CreateOwnerSubscriber {
  email: string;
  consent_text: string;
  client_ip: string;
  source_path?: string | null;
}

/**
 * The 202 answer of the sign-up, test and send endpoints.
 */
export interface OwnerAccepted {
  accepted: boolean;
}

/**
 * One subscriber row.
 */
export interface OwnerSubscriber {
  id: string;
  email: string;
  status: OwnerSubscriberStatus;
  created_at: string;
  confirmed_at?: string | null;
  unsubscribed_at?: string | null;
}

/**
 * A page of items from an owner list endpoint.
 */
export interface OwnerPage<T> {
  items: T[];
  total: number;
}

/**
 * Query of the subscriber list endpoints.
 */
export interface SubscriberQuery {
  status?: OwnerSubscriberStatus | null;
  q?: string | null;
  limit?: number | null;
  offset?: number | null;
}

/**
 * `POST …/issues` request body.
 */
export interface CreateOwnerIssue {
  subject: string;
  body_html: string;
  body_source?: JsonValue | null;
}

export interface OwnerIssue {
  id: string;
  status: OwnerIssueStatus;
  subject: string;
  content_hash: string;
  created_at: string;
  counts?: OwnerIssueCounts | null;
}

export interface OwnerIssueCounts {
  sent: number;
  skipped_unsubscribed: number;
  skipped_unconfirmed: number;
  failed: number;
}

/**
 * `POST …/issues/{issue_id}/test` request body.
 */
export interface TestIssueRequest {
  to: string;
}

/**
 * The value the server sends for an unlimited plan (`u64::MAX`). JSON numbers this large lose
 * precision in JavaScript, so compare with {@link isUnlimited}.
 */
export const OWNER_AUDIENCE_UNLIMITED = 18446744073709551615;

/** Whether a limit is the server's "unlimited" value. */
export function isUnlimited(limit: number): boolean {
  return limit >= Number.MAX_SAFE_INTEGER;
}
