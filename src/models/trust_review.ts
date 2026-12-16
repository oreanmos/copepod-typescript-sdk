// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { RestrictionScope } from './trust.js';

/**
 * Body of `POST …/reports` as the app's server (API key, scope `trust:write`).
 * Build it with `ContentReportRequest::new` and set optional fields on the result.
 */
export interface ContentReportRequest {
  /**
   * `kind:id` of the reported thing.
   */
  subject_ref: string;
  subject_url?: string | null;
  category: ReportCategory;
  /**
   * At most 4,000 characters.
   */
  details?: string;
  reporter_email?: string | null;
  /**
   * Required on the API-key route: 64 hex characters, a hash of the reporter's address.
   */
  reporter_ip_hash: string;
  subject_owner_user_id?: string | null;
  /**
   * Captcha token, for servers that verify one.
   */
  captcha_token?: string | null;
}

/**
 * Answer of a filed report (`202`).
 */
export interface ContentReportReceipt {
  report_id: string;
  /**
   * Always `received`.
   */
  status: string;
  priority: ReportPriority;
  /**
   * The same reporter reported the same subject within a day.
   */
  duplicate: boolean;
}

/**
 * Query of the review queue.
 */
export interface ReviewQueueQuery {
  /**
   * Server default is `open`.
   */
  status?: ReviewQueueStatus | null;
  kind?: ReviewItemKind | null;
  /**
   * 1..=200; the server default is 50.
   */
  limit?: number | null;
  cursor?: string | null;
}

/**
 * One row of the queue. It never carries the submitted text.
 */
export interface ReviewQueueItem {
  /**
   * `td_…` for a decision, `cr_…` for a report.
   */
  id: string;
  kind: ReviewItemKind;
  purpose: string;
  subject_ref: string;
  subject_url?: string | null;
  reasons?: string[];
  engine?: string | null;
  /**
   * Reports only.
   */
  priority?: ReportPriority | null;
  created: string;
  due_at?: string | null;
  status: ReviewQueueStatus;
}

/**
 * Page of the queue.
 */
export interface ReviewQueuePage {
  items: ReviewQueueItem[];
  next_cursor?: string | null;
}

/**
 * Body of `POST …/trust/queue/{item_id}/resolve`.
 */
export interface ResolveReviewRequest {
  action: ReviewAction;
  /**
   * The decision was wrong (decisions only).
   */
  wrong_decision?: boolean;
  /**
   * At most 500 characters; a report keeps it as its outcome note.
   */
  note?: string | null;
}

/**
 * Answer of a resolve.
 */
export interface ResolveReviewResponse {
  id: string;
  status: ReviewQueueStatus;
  outcome: string;
  wrong_decision: boolean;
}

/**
 * Query of the admin report list.
 */
export interface ContentReportQuery {
  /**
   * `true` lists resolved reports; the default is open ones.
   */
  resolved: boolean;
  limit?: number | null;
  cursor?: string | null;
}

/**
 * One report in the admin list. `details` is what the reporter wrote.
 */
export interface ContentReportItem {
  id: string;
  subject_ref: string;
  subject_url?: string | null;
  category: ReportCategory;
  details: string;
  priority: ReportPriority;
  /**
   * `open`, `actioned` or `dismissed`.
   */
  status: string;
  created: string;
  due_at: string;
  resolved_at?: string | null;
  outcome_note?: string | null;
}

/**
 * Page of reports.
 */
export interface ContentReportPage {
  items: ContentReportItem[];
  next_cursor?: string | null;
}

/**
 * One entry of the actions feed.
 */
export interface TrustAction {
  seq: number;
  kind: TrustActionKind;
  subject_ref?: string | null;
  user_id?: string | null;
  created: string;
}

/**
 * Answer of `GET …/trust/actions`.
 */
export interface TrustActionPage {
  actions: TrustAction[];
  /**
   * Pass as `after` next time: the highest `seq` returned, or the `after` sent.
   */
  next_after: number;
}

/**
 * Body of `POST …/trust/signals` (API key, scope `trust:write`). The server sets the weight.
 */
export interface AbuseSignalRequest {
  user_id: string;
  kind: AbuseSignalKind;
  /**
   * At most 200 characters of letters, digits and `_ . : / -` (ids, never content).
   */
  evidence_ref?: string;
}

/**
 * An active restriction as an app user or an app sees it.
 */
export interface RestrictionView {
  scope: RestrictionScope;
  /**
   * RFC 3339 end time; `None` only for `account` (a suspension).
   */
  until?: string | null;
  reason_code: string;
}

/**
 * Answer of a signal (`202`). `restriction` is set when this signal tipped the
 * score over the threshold. `signal_id` is empty when a repeated
 * `rate_limit_hammering` within the hour was not recorded.
 */
export interface AbuseSignalReceipt {
  signal_id: string;
  restriction?: RestrictionView | null;
}

/**
 * Answer of `GET …/auth/{collection}/me/restrictions`.
 */
export interface MyRestrictions {
  restrictions: RestrictionView[];
  suspended: boolean;
}

/**
 * One ledger row in the owner's view. Never carries content.
 */
export interface AbuseSignalView {
  kind: AbuseSignalKind;
  weight: number;
  evidence_ref: string;
  created: string;
}

/**
 * One restriction row in the owner's view.
 */
export interface RestrictionDetail {
  scope: RestrictionScope;
  /**
   * `auto` or `owner`.
   */
  source: string;
  reason: string;
  created: string;
  until?: string | null;
}

/**
 * Decayed abuse score per scope (restriction threshold 2.5).
 */
export interface AbuseScopeScores {
  hosted_ai: number;
  public_posting: number;
  invites: number;
}

/**
 * A suspension, if any.
 */
export interface SuspensionInfo {
  since: string;
  reason: string;
}

/**
 * Answer of `GET …/app-users/{user_id}/trust` (org admin).
 */
export interface AppUserTrust {
  scores: AbuseScopeScores;
  signals: AbuseSignalView[];
  restrictions: RestrictionDetail[];
  suspended?: SuspensionInfo | null;
}

/**
 * One row of `GET …/trust/users`: a user with a recent signal or an active restriction.
 */
export interface FlaggedAppUser {
  user_id: string;
  scores: AbuseScopeScores;
  signals: AbuseSignalView[];
  restrictions: RestrictionDetail[];
  suspended?: SuspensionInfo | null;
}

/**
 * Answer of `GET …/trust/users` (at most 100 users).
 */
export interface FlaggedAppUsers {
  users: FlaggedAppUser[];
}

/**
 * Answer of suspend (`suspended: true`, `since`) and unsuspend (`suspended: false`).
 */
export interface SuspensionState {
  suspended: boolean;
  since?: string | null;
}

/**
 * Details of a 403 `ai_paused_for_review`, read with
 * `CopepodError::ai_paused_for_review_details`.
 */
export interface AiPausedForReview {
  /**
   * Always `hosted_ai` today.
   */
  scope: RestrictionScope;
  /**
   * RFC 3339 end of the pause; `None` if the server sent none.
   */
  until?: string | null;
}

/**
 * Details of a 403 `account_suspended`, read with `CopepodError::account_suspended_details`.
 * Both fields are `None` unless the credentials were proven (password, magic link, MFA).
 */
export interface AccountSuspended {
  /**
   * Single-use token for `app_erase_account`.
   */
  erasure_token?: string | null;
  /**
   * Seconds the token stays valid (600).
   */
  erasure_token_expires_in?: number | null;
}

/**
 * Answer of the erase call.
 */
export interface AccountErased {
  deleted: boolean;
  erased_rows?: number;
}

/**
 * What a reporter says is wrong.
 * A value newer than this SDK reads as any other string.
 */
export type ReportCategory =
  | "illegal_content" | "child_safety" | "terrorism" | "threat_or_violence" | "self_harm" | "harassment" | "hate" | "spam" | "privacy" | "copyright" | "other" | (string & {});

/**
 * How soon a report or queue item is due.
 * A value newer than this SDK reads as any other string.
 */
export type ReportPriority =
  | "urgent" | "routine" | (string & {});

/**
 * What kind of thing waits in the review queue.
 * A value newer than this SDK reads as any other string.
 */
export type ReviewItemKind =
  | "decision" | "report" | (string & {});

/**
 * Which side of the queue to list.
 * A value newer than this SDK reads as any other string.
 */
export type ReviewQueueStatus =
  | "open" | "resolved" | (string & {});

/**
 * What the operator does with a queue item.
 * A value newer than this SDK reads as any other string.
 */
export type ReviewAction =
  | "keep" | "remove" | (string & {});

/**
 * What an entry of the actions feed asks the app to do.
 * A value newer than this SDK reads as any other string.
 */
export type TrustActionKind =
  | "takedown" | "restore" | "restriction" | "restriction_lifted" | "suspend" | "unsuspend" | (string & {});

/**
 * An abuse signal the app may report. `ModerationBlock` and `ReportUpheld`
 * are recorded by Copepod itself; `record_abuse_signal` refuses them client-side.
 * A value newer than this SDK reads as any other string.
 */
export type AbuseSignalKind =
  | "moderation_block" | "chat_jailbreak" | "chat_harm" | "rate_limit_hammering" | "invite_cap" | "report_upheld" | (string & {});

/** A report with empty details and no optional fields. */
export function contentReport(subjectRef: string, category: ReportCategory, reporterIpHash: string): ContentReportRequest {
  return { subject_ref: subjectRef, category, details: '', reporter_ip_hash: reporterIpHash };
}
