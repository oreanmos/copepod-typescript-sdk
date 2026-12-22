// Errors, as `CopepodError` in copepod-rust-sdk (src/error.rs, src/error/products.rs,
// src/error_decode.rs) and `CopepodException` in copepod-dart-sdk.
//
// One class carries every failure. `kind` says what failed; for `api` errors
// `status` and `code` are the server's. The `is*` getters and `*Details`
// readers mirror the Rust helpers one for one.
import type {
  AccountSuspended,
  AiPausedForReview,
  CheckoutPending,
  CreditsExhausted,
  MfaChallenge,
  ContentProblem,
  ContentRevisionConflict,
  ContentTypeChange,
  RevisionConflict,
  RolloutCapacityDetails,
} from '../models/index.js';
import { isJsonObject, type JsonValue } from './json.js';

/** Stable Copepod error code returned while no Raft leader can serve a request. */
export const RAFT_LEADER_UNAVAILABLE_CODE = 'raft_leader_unavailable';
/** Deploy refused with 409: a single replica has no room; retry with `allow_outage`. */
export const ROLLOUT_NEEDS_OUTAGE_CODE = 'rollout_needs_outage';
/** Deploy refused with 409: a blue-green rollout has no room on the cluster. */
export const ROLLOUT_NEEDS_CAPACITY_CODE = 'rollout_needs_capacity';
/** Checkout refused with 409: an earlier checkout is still open (`checkout_url`, `expires_at`). */
export const CHECKOUT_PENDING_CODE = 'checkout_pending';
/** 409 on an `If-Match` update: the record changed. The body carries `current_rev`. */
export const REVISION_CONFLICT_CODE = 'revision_conflict';
/** 402 on credits check, 409 on credits report: nothing left (`remaining_total`, `resets_at`). */
export const CREDITS_EXHAUSTED_CODE = 'credits_exhausted';
/** 402 on a hosted AI call: no credits left (`remaining_total`, `resets_at`). */
export const AI_CREDITS_EXHAUSTED_CODE = 'ai_credits_exhausted';
/** 409 on a hosted AI call: this `Idempotency-Key` was already charged (`charged_credits`). */
export const AI_REQUEST_REPLAYED_CODE = 'ai_request_replayed';
/** 400 on Laya `decide`: neither a task nor an ad-hoc request, or breaks a limit. */
export const LAYA_INVALID_REQUEST_CODE = 'laya_invalid_request';
/** 403 on Laya `decide`: an ad-hoc question set on the app-user route. Ad-hoc is API-key only. */
export const LAYA_ADHOC_FORBIDDEN_CODE = 'laya_adhoc_forbidden';
/** 404 on Laya `decide`: no such task. */
export const LAYA_TASK_UNKNOWN_CODE = 'laya_task_unknown';
/** 404 on a decide outcome: another app's decision, missing, or older than 180 days. */
export const LAYA_DECISION_UNKNOWN_CODE = 'laya_decision_unknown';
/** 400 on a decide outcome or a donation: a label names an unknown question or option. */
export const LAYA_INVALID_LABEL_CODE = 'laya_invalid_label';
/** 503 on Laya `decide`: timeout, busy, not ready or circuit open. Treat it as "no answer". */
export const LAYA_UNAVAILABLE_CODE = 'laya_unavailable';
/** 503 on a decide outcome or a donation write: held during a rolling upgrade. */
export const LAYA_UPGRADING_CODE = 'laya_upgrading';
/** 403 on a hosted AI call: the user has an active `hosted_ai` restriction (`scope`, `until`). */
export const AI_PAUSED_FOR_REVIEW_CODE = 'ai_paused_for_review';
/** 403 on any app-user call: the account is suspended by the app's owner. */
export const ACCOUNT_SUSPENDED_CODE = 'account_suspended';
/** 403 on sign-up: the email address is held after the erasure of a suspended account. */
export const SIGNUP_UNAVAILABLE_CODE = 'signup_unavailable';
/** 503 on the erase call: a subscription could not be cancelled; nothing was erased. Retry. */
export const BILLING_CANCELLATION_FAILED_CODE = 'billing_cancellation_failed';
/** 503 on a billing call whose outcome at the payment provider is unknown. Check, then resend. */
export const BILLING_RECONCILIATION_REQUIRED_CODE = 'billing_reconciliation_required';
/** 409: the id is already used by an account of another auth collection of the app. */
export const ID_TAKEN_CODE = 'id_taken';
/** 403 on sign-in, 409 on an auth-record delete: the id exists in two auth collections. */
export const IDENTITY_CONFLICT_CODE = 'identity_conflict';
/** 409 on collection create or rename: another collection has the same table name. */
export const COLLECTION_NAME_CONFLICT_CODE = 'collection_name_conflict';
/** 400 on an auth-record delete: `resolve_identity_conflict` is malformed. */
export const INVALID_IDENTITY_RESOLUTION_CODE = 'invalid_identity_resolution';
/** 409 on an auth-record delete: the id no longer collides; nothing was deleted. */
export const IDENTITY_RESOLUTION_STALE_CODE = 'identity_resolution_stale';
/** 503 on a trust write or the erase call: held during a rolling upgrade. */
export const TRUST_UPGRADING_CODE = 'trust_upgrading';
/** 429 on a content report: the reporter or the subject hit a report limit. */
export const REPORT_RATE_LIMITED_CODE = 'report_rate_limited';
/** 429 on `moderate`: the app or the user hit the moderation rate limit. */
export const MODERATION_RATE_LIMITED_CODE = 'moderation_rate_limited';
/** 422 on a record edit: moderation blocked the edited text; nothing was stored. */
export const CONTENT_REJECTED_CODE = 'content_rejected';
/** 409 on suspend: the user is already suspended. */
export const ALREADY_SUSPENDED_CODE = 'already_suspended';
/** 409 on unsuspend: the user is not suspended. */
export const NOT_SUSPENDED_CODE = 'not_suspended';
/** 404 on lifting a restriction: no active restriction in that scope. */
export const RESTRICTION_NOT_FOUND_CODE = 'restriction_not_found';
/** 400 on a consent grant: the policy version is not one the server knows. */
export const LAYA_POLICY_VERSION_UNKNOWN_CODE = 'laya_policy_version_unknown';
/** 403 on a donation: the user has not turned donations on. */
export const LAYA_DONATION_CONSENT_REQUIRED_CODE = 'laya_donation_consent_required';
/** 400 on a donation: the task does not take donations. */
export const LAYA_TASK_NOT_DONATABLE_CODE = 'laya_task_not_donatable';
/** 429 on a donation: 2,000 donations in the last 30 days. */
export const LAYA_DONATION_QUOTA_CODE = 'laya_donation_quota';
/** 404: the Space does not exist or the caller is not a member. */
export const SPACE_NOT_FOUND_CODE = 'space_not_found';
/** 403: the caller's role in the Space cannot do the operation. */
export const INSUFFICIENT_ROLE_CODE = 'insufficient_role';
/** 400: a space-scoped collection was used without `X-Space-Id`. */
export const SPACE_REQUIRED_CODE = 'space_required';
/** 409: removing or demoting the last owner of a Space. */
export const LAST_OWNER_CODE = 'last_owner';
/** 409: accepting an invite for a Space the caller already belongs to. */
export const ALREADY_MEMBER_CODE = 'already_member';
/** 403: sending or accepting an invite needs a verified email. */
export const EMAIL_NOT_VERIFIED_CODE = 'email_not_verified';
/** 403: the invite was sent to another email address. */
export const INVITE_EMAIL_MISMATCH_CODE = 'invite_email_mismatch';
/** 410: the invite is older than 14 days. */
export const INVITE_EXPIRED_CODE = 'invite_expired';
/** 404: unknown, revoked or already accepted invite, or its Space is deleted. */
export const INVITE_NOT_FOUND_CODE = 'invite_not_found';
/** 429: daily invite limits reached. */
export const INVITE_RATE_LIMITED_CODE = 'invite_rate_limited';
/** 429: too many Spaces created today. */
export const SPACE_RATE_LIMITED_CODE = 'space_rate_limited';
/** 429: too many suggestions to a commons, or too many waiting. */
export const SUGGESTION_RATE_LIMITED_CODE = 'suggestion_rate_limited';
/** 404: unknown suggestion. */
export const SUGGESTION_NOT_FOUND_CODE = 'suggestion_not_found';
/** 409: the suggestion was already accepted, rejected or withdrawn. */
export const SUGGESTION_DECIDED_CODE = 'suggestion_decided';
/** 400: the Space is not a commons (suggestions, takedown). */
export const NOT_COMMONS_CODE = 'not_commons';
/** 409: the app's master switch for anonymous commons reads is off. */
export const ANONYMOUS_COMMONS_DISABLED_CODE = 'anonymous_commons_disabled';
/** 503: a rolling upgrade holds back switching anonymous commons reads on. */
export const ANONYMOUS_COMMONS_UPGRADING_CODE = 'anonymous_commons_upgrading';
/** 503: a rolling upgrade holds commons writes. */
export const COMMONS_UPGRADING_CODE = 'commons_upgrading';
/** 503: account deletion could not finish re-attributing commons records; repeat it. */
export const COMMONS_INCOMPLETE_CODE = 'commons_incomplete';
/** 503: a rolling upgrade holds share link writes. */
export const SHARE_LINKS_UPGRADING_CODE = 'share_links_upgrading';
/** 404: unknown share link or token. */
export const LINK_NOT_FOUND_CODE = 'link_not_found';
/** 410: the share link was revoked or rotated away. */
export const LINK_REVOKED_CODE = 'link_revoked';
/** 410: the share link is past its expiry. */
export const LINK_EXPIRED_CODE = 'link_expired';
/** 429: too many failed link lookups from one address. */
export const LINK_RATE_LIMITED_CODE = 'link_rate_limited';
/** 429: too many share links created today. */
export const SHARE_LINK_RATE_LIMITED_CODE = 'share_link_rate_limited';
/** 409: the Space holds the most share links; revoke one first. */
export const SHARE_LINK_LIMIT_CODE = 'share_link_limit';
/** 503: a rolling upgrade holds Space writes. */
export const SPACES_UPGRADING_CODE = 'spaces_upgrading';
/** 503: a rolling upgrade holds credit reports. */
export const CREDITS_UPGRADING_CODE = 'credits_upgrading';
/** 402 on a storage pack subscribe: the user has no active, non-trial paid plan. */
export const REQUIRES_PAID_PLAN_CODE = 'requires_paid_plan';
/** 409 on a storage pack subscribe: the pack's currency is not the plan's. */
export const CURRENCY_MISMATCH_CODE = 'currency_mismatch';
/** 409 on a storage pack subscribe: the plan already has unlimited storage. */
export const STORAGE_UNLIMITED_CODE = 'storage_unlimited';
/** 409 on a storage pack subscribe: the app has no spare storage capacity. */
export const STORAGE_CAPACITY_UNAVAILABLE_CODE = 'capacity_unavailable';
/** 409 on a storage pack subscribe: no usable mandate. Retry later with the same key. */
export const MANDATE_UNAVAILABLE_CODE = 'mandate_unavailable';
/** 502 on a storage pack subscribe: the payment provider refused the subscription. */
export const PAYMENT_PROVIDER_REJECTED_CODE = 'payment_provider_rejected';
/** 503: a rolling upgrade holds storage pack subscribe, cancel and settlement. */
export const PACKS_UPGRADING_CODE = 'packs_upgrading';
/** 409 at signup or billing intent: the app is at capacity (`limit`). Do not retry. */
export const CAPACITY_REACHED_CODE = 'capacity_reached';
/** 422 on an upload: the user's storage quota would be exceeded. Do not retry. */
export const STORAGE_QUOTA_EXCEEDED_CODE = 'storage_quota_exceeded';
/** 415 on an upload: the app's media policy refuses the file's type. */
export const UNSUPPORTED_MEDIA_TYPE_CODE = 'unsupported_media_type';
/** 422 on an upload: the file passes a size, pixel or frame limit of the media policy. */
export const MEDIA_TOO_LARGE_CODE = 'media_too_large';
/** 422 on an upload: an image could not be decoded or re-encoded. */
export const MEDIA_PROCESSING_FAILED_CODE = 'media_processing_failed';
/** 503 on an upload: image processing is saturated. The only media code worth retrying. */
export const MEDIA_BUSY_CODE = 'media_busy';
/** 403: the request carries an `Origin` the app does not allow. */
export const ORIGIN_NOT_ALLOWED_CODE = 'origin_not_allowed';
/** 422: a payment needs a return page and none was sent or configured. */
export const REDIRECT_URL_REQUIRED_CODE = 'redirect_url_required';
/** 422: `statement_name` refused. */
export const STATEMENT_NAME_INVALID_CODE = 'statement_name_invalid';
/** 422: `signup_return_url` refused. */
export const SIGNUP_RETURN_URL_INVALID_CODE = 'signup_return_url_invalid';
/** 422: billing settings `mollie_profile_id` unknown or blocked at Mollie. */
export const MOLLIE_PROFILE_INVALID_CODE = 'mollie_profile_invalid';
/** 422: `mollie_profile_id` needs an organisation access token. */
export const MOLLIE_PROFILE_NEEDS_ORG_TOKEN_CODE = 'mollie_profile_needs_org_token';
/** 409 on a product purchase: the user already owns it. */
export const ALREADY_OWNED_CODE = 'already_owned';
/** 404: unknown product. */
export const PRODUCT_NOT_FOUND_CODE = 'product_not_found';
/** 409: another product of the app has this key. */
export const PRODUCT_KEY_TAKEN_CODE = 'product_key_taken';
/** 409: a product with purchases cannot be deleted; archive it. */
export const PRODUCT_HAS_PURCHASES_CODE = 'product_has_purchases';
/** 409: the purchase cannot be refunded. */
export const PURCHASE_NOT_REFUNDABLE_CODE = 'purchase_not_refundable';
/** 502: the payment provider refused the refund. */
export const REFUND_FAILED_CODE = 'refund_failed';
/** 409/422: the `Idempotency-Key` was already used with a different request. */
export const IDEMPOTENCY_KEY_REUSED_CODE = 'idempotency_key_reused';
/** 409: the feature is still granted by a product or plan. */
export const FEATURE_IN_USE_CODE = 'feature_in_use';
/** 409: the grant is managed by a purchase and cannot be changed by hand. */
export const GRANT_MANAGED_BY_PURCHASE_CODE = 'grant_managed_by_purchase';
/** 422: a product field is invalid; the body names the `field`. */
export const PRODUCT_INVALID_CODE = 'product_invalid';
/** 503: a rolling upgrade holds product writes. */
export const PRODUCTS_UPGRADING_CODE = 'products_upgrading';
/** 404: unknown purchase. */
export const PURCHASE_NOT_FOUND_CODE = 'purchase_not_found';
/** 422: the billing country is not supported. */
export const BILLING_COUNTRY_NOT_SUPPORTED_CODE = 'billing_country_not_supported';
/** 422: the origin of the `redirect_url` is not one of the app's redirect origins. */
export const REDIRECT_URL_NOT_ALLOWED_CODE = 'redirect_url_not_allowed';
/** 400: unknown status filter. */
export const INVALID_STATUS_CODE = 'invalid_status';
/** 400: the pagination cursor is not one the server issued. */
export const INVALID_CURSOR_CODE = 'invalid_cursor';
/** 400: the page limit is out of range. */
export const INVALID_LIMIT_CODE = 'invalid_limit';
/** 422 on a record write: the owner field names another user. (Dart SDK) */
export const OWNER_MISMATCH_CODE = 'owner_mismatch';
/** Code of the `auth` error a password or magic-link sign-in throws when a second factor is due. */
export const MFA_REQUIRED_CODE = 'mfa_required';
/** 422 on a record update: an immutable field was changed. (Dart SDK) */
export const IMMUTABLE_FIELD_CODE = 'immutable_field';

// Content management (reference.md §11)
/** 400: `filter`, `sort`, `fields` or `expand` names an unknown field, or a query value or `Idempotency-Key` is refused; `details.parameter` names it. */
export const CONTENT_BAD_QUERY_CODE = 'content_bad_query';
/** 400 on a type write: the definition breaks a rule; `details.problems` lists them. */
export const CONTENT_BAD_TYPE_CODE = 'content_bad_type';
/** 400 on a settings write: a value breaks a rule; `details.field` names the setting. 409 on a webhook test without a webhook. */
export const CONTENT_BAD_SETTINGS_CODE = 'content_bad_settings';
/** 401 on delivery: the preview token is altered, expired, for another app, or the caller may not preview. */
export const CONTENT_PREVIEW_INVALID_CODE = 'content_preview_invalid';
/** 404 on delivery: nothing visible to this caller. */
export const CONTENT_NOT_FOUND_CODE = 'content_not_found';
/** 404 on an admin route: unknown content type. */
export const CONTENT_TYPE_NOT_FOUND_CODE = 'content_type_not_found';
/** 404 on an admin route: unknown entry, or unknown version of an entry. */
export const CONTENT_ENTRY_NOT_FOUND_CODE = 'content_entry_not_found';
/** 404 on an admin route: unknown media. */
export const CONTENT_MEDIA_NOT_FOUND_CODE = 'content_media_not_found';
/** 409 on a write with a stale `rev` (`rev`, `updated`, `updated_by_name`). */
export const CONTENT_REVISION_CONFLICT_CODE = 'content_revision_conflict';
/** 409 on changing an entry that has a schedule (`action`, `at`). */
export const CONTENT_SCHEDULED_CODE = 'content_scheduled';
/** 409 on publish: another entry has the slug (`slug`, `entry_id`). */
export const CONTENT_SLUG_TAKEN_CODE = 'content_slug_taken';
/** 409 on publishing a live entry that has no draft. */
export const CONTENT_NOTHING_TO_PUBLISH_CODE = 'content_nothing_to_publish';
/** 409 on discarding the draft of a never-published entry (delete it instead). */
export const CONTENT_NEVER_PUBLISHED_CODE = 'content_never_published';
/** 409 on deleting a live entry (take it down first). */
export const CONTENT_ENTRY_LIVE_CODE = 'content_entry_live';
/** 409 on creating a second entry of a single page. */
export const CONTENT_SINGLE_EXISTS_CODE = 'content_single_exists';
/** 409 on deleting a type that has entries (`entries`). */
export const CONTENT_TYPE_IN_USE_CODE = 'content_type_in_use';
/** 409 on a type write that would empty values without `allow_destructive` (`changes`). */
export const CONTENT_TYPE_DESTRUCTIVE_CODE = 'content_type_destructive';
/** 409 on a dashboard-style write of a type that is defined in code. */
export const CONTENT_TYPE_MANAGED_BY_CODE_CODE = 'content_type_managed_by_code';
/** 409 on a records, import or collection route that touches a content collection (`collection`). */
export const CONTENT_MANAGED_CODE = 'content_managed';
/** 409 on deleting media that entries use (`used_in`). */
export const CONTENT_MEDIA_IN_USE_CODE = 'content_media_in_use';
/** 409 on a preview token when no website address is set. */
export const CONTENT_NO_SITE_URL_CODE = 'content_no_site_url';
/** 413: a draft over 1 MB or a media file over 25 MB (`limit`). */
export const CONTENT_TOO_LARGE_CODE = 'content_too_large';
/** 415: the file type is not allowed (`mime`). */
export const CONTENT_MEDIA_TYPE_CODE = 'content_media_type';
/** 422 on publish or schedule: the entry has problems (`problems`). */
export const CONTENT_INVALID_CODE = 'content_invalid';
/** 503: the cluster is in the middle of an upgrade; retry later. */
export const CONTENT_UPGRADING_CODE = 'content_upgrading';
/** 409: the person is already a writer or publisher of this app (writers and publishers). */
export const CONTENT_MEMBER_EXISTS_CODE = 'content_member_exists';
/** 409 on send back: the entry is not waiting for review. */
export const CONTENT_NOT_IN_REVIEW_CODE = 'content_not_in_review';
/** 409 on publish: the type asks for a review and the entry was not submitted. */
export const CONTENT_NEEDS_REVIEW_CODE = 'content_needs_review';
/** 400 on accept: the invitation is unknown, used, cancelled or expired. */
export const CONTENT_INVITE_INVALID_CODE = 'content_invite_invalid';
/** 403 on accept: the invitation is for another email address than the signed-in account. */
export const CONTENT_INVITE_WRONG_ACCOUNT_CODE = 'content_invite_wrong_account';

/**
 * Content codes keep the body's inner `details` object (reference §11). A list,
 * not a `content_` prefix test: `content_rejected` belongs to trust and safety.
 */
const CONTENT_DETAIL_CODES = new Set([
  CONTENT_BAD_QUERY_CODE,
  CONTENT_BAD_TYPE_CODE,
  CONTENT_BAD_SETTINGS_CODE,
  CONTENT_PREVIEW_INVALID_CODE,
  CONTENT_NOT_FOUND_CODE,
  CONTENT_TYPE_NOT_FOUND_CODE,
  CONTENT_ENTRY_NOT_FOUND_CODE,
  CONTENT_MEDIA_NOT_FOUND_CODE,
  CONTENT_REVISION_CONFLICT_CODE,
  CONTENT_SCHEDULED_CODE,
  CONTENT_SLUG_TAKEN_CODE,
  CONTENT_NOTHING_TO_PUBLISH_CODE,
  CONTENT_NEVER_PUBLISHED_CODE,
  CONTENT_ENTRY_LIVE_CODE,
  CONTENT_SINGLE_EXISTS_CODE,
  CONTENT_TYPE_IN_USE_CODE,
  CONTENT_TYPE_DESTRUCTIVE_CODE,
  CONTENT_TYPE_MANAGED_BY_CODE_CODE,
  CONTENT_MANAGED_CODE,
  CONTENT_MEDIA_IN_USE_CODE,
  CONTENT_NO_SITE_URL_CODE,
  CONTENT_TOO_LARGE_CODE,
  CONTENT_MEDIA_TYPE_CODE,
  CONTENT_INVALID_CODE,
  CONTENT_UPGRADING_CODE,
  CONTENT_MEMBER_EXISTS_CODE,
  CONTENT_NOT_IN_REVIEW_CODE,
  CONTENT_NEEDS_REVIEW_CODE,
  CONTENT_INVITE_INVALID_CODE,
  CONTENT_INVITE_WRONG_ACCOUNT_CODE,
]);

const MEDIA_CODES = new Set([
  UNSUPPORTED_MEDIA_TYPE_CODE,
  MEDIA_TOO_LARGE_CODE,
  MEDIA_PROCESSING_FAILED_CODE,
  MEDIA_BUSY_CODE,
]);

const IDENTITY_CODES = new Set([
  ID_TAKEN_CODE,
  IDENTITY_CONFLICT_CODE,
  COLLECTION_NAME_CONFLICT_CODE,
  INVALID_IDENTITY_RESOLUTION_CODE,
  IDENTITY_RESOLUTION_STALE_CODE,
]);

/** Codes whose whole response body is kept as `details` (their fields sit at the top level). */
const BODY_DETAIL_CODES = new Set([
  CHECKOUT_PENDING_CODE,
  REVISION_CONFLICT_CODE,
  CREDITS_EXHAUSTED_CODE,
  AI_CREDITS_EXHAUSTED_CODE,
  AI_REQUEST_REPLAYED_CODE,
  AI_PAUSED_FOR_REVIEW_CODE,
  ACCOUNT_SUSPENDED_CODE,
  PRODUCT_INVALID_CODE,
  IDENTITY_CONFLICT_CODE,
]);

/** Most characters of a plain-text error body that are kept. */
export const MAX_ERROR_BODY_CHARS = 512;

/**
 * What failed:
 * - `api`: the server answered non-2xx (`status`, `code`, `message` are its);
 * - `network`: no answer (connection refused, DNS, CORS, aborted) or a timeout (`timedOut`);
 * - `auth`: the client has no credentials for the call (no session, no API key);
 * - `invalid_argument`: an argument failed validation before any request was sent;
 * - `decode`: the server's answer was not the JSON the call expects;
 * - `sse`: a server-sent event stream broke;
 * - `io`: reading local files failed (Node only: `syncMigrationsDir`);
 * - `state`: the call does not fit how the client is configured.
 */
export type CopepodErrorKind = 'api' | 'network' | 'auth' | 'mfa_required' | 'invalid_argument' | 'decode' | 'sse' | 'io' | 'state';

export interface CopepodErrorInit {
  kind: CopepodErrorKind;
  message: string;
  status?: number;
  code?: string | null;
  body?: JsonValue;
  details?: JsonValue;
  retryAfterMs?: number | null;
  timedOut?: boolean;
  cause?: unknown;
}

/** Every failure of the SDK. */
export class CopepodError extends Error {
  readonly kind: CopepodErrorKind;
  /** HTTP status of an `api` error; 0 otherwise. */
  readonly status: number;
  /** The server's stable machine-readable code, when it sent one. */
  readonly code: string | null;
  /** The decoded response body of an `api` error (JSON, or the truncated text). */
  readonly body: JsonValue | undefined;
  /**
   * Structured details, as `api_details()` in Rust: the `details` object of a
   * rollout conflict or a content error, or the whole body for the codes whose fields sit at the
   * top level (`checkout_pending`, `revision_conflict`, `credits_exhausted`,
   * `identity_conflict`, ...). Undefined for other errors.
   */
  readonly details: JsonValue | undefined;
  /** `Retry-After` of the answer, in milliseconds. */
  readonly retryAfterMs: number | null;
  /** True for a `network` error caused by the client's timeout. */
  readonly timedOut: boolean;
  /** Private, so that printing the error does not show the token. */
  #mfaChallenge: MfaChallenge | null = null;

  constructor(init: CopepodErrorInit) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause });
    this.name = 'CopepodError';
    this.kind = init.kind;
    this.status = init.status ?? 0;
    this.code = init.code ?? null;
    this.body = init.body;
    this.details = init.details;
    this.retryAfterMs = init.retryAfterMs ?? null;
    this.timedOut = init.timedOut ?? false;
  }

  static invalidArgument(message: string): CopepodError {
    return new CopepodError({ kind: 'invalid_argument', message });
  }

  static auth(message: string): CopepodError {
    return new CopepodError({ kind: 'auth', message });
  }

  /** The password was right and the account has MFA on; see {@link mfaChallenge}. */
  static mfaRequired(challenge: MfaChallenge): CopepodError {
    const error = new CopepodError({ kind: 'mfa_required', message: 'A second factor is required to finish signing in' });
    error.#mfaChallenge = challenge;
    return error;
  }

  static state(message: string): CopepodError {
    return new CopepodError({ kind: 'state', message });
  }

  /** Map a non-2xx answer, as Rust `map_error` (with Dart's `data`). */
  static fromResponse(status: number, text: string, headers?: Headers): CopepodError {
    let parsed: JsonValue | undefined;
    try {
      parsed = text === '' ? undefined : (JSON.parse(text) as JsonValue);
    } catch {
      parsed = undefined;
    }
    let code: string | null = null;
    let message: string;
    if (isJsonObject(parsed)) {
      code = typeof parsed.code === 'string' ? parsed.code : null;
      message =
        typeof parsed.message === 'string'
          ? parsed.message
          : truncate(JSON.stringify(parsed), MAX_ERROR_BODY_CHARS);
    } else if (parsed !== undefined && parsed !== null) {
      message = truncate(JSON.stringify(parsed), MAX_ERROR_BODY_CHARS);
    } else {
      const trimmed = text.trim();
      message = trimmed === '' ? 'Unknown error' : truncate(trimmed, MAX_ERROR_BODY_CHARS);
    }
    let details: JsonValue | undefined;
    if (isJsonObject(parsed) && code) {
      if (code === ROLLOUT_NEEDS_OUTAGE_CODE || code === ROLLOUT_NEEDS_CAPACITY_CODE) {
        details = parsed.details ?? undefined;
        if (details === null) details = undefined;
      } else if (CONTENT_DETAIL_CODES.has(code)) {
        details = parsed.details ?? undefined;
        if (details === null) details = undefined;
      } else if (BODY_DETAIL_CODES.has(code)) {
        details = parsed;
      }
    }
    return new CopepodError({
      kind: 'api',
      status,
      code,
      message,
      body: parsed ?? (text.trim() === '' ? undefined : truncate(text.trim(), MAX_ERROR_BODY_CHARS)),
      details,
      retryAfterMs: parseRetryAfter(headers?.get('retry-after') ?? null),
    });
  }

  /**
   * The challenge of a platform sign-in that needs a second factor (Rust `mfa_challenge`), or null:
   * pass its `mfa_token` to `platformAuth.mfaVerify` or `platformAuth.mfaRecovery`.
   */
  get mfaChallenge(): MfaChallenge | null {
    return this.#mfaChallenge;
  }

  /** HTTP status of an API error (Rust `api_status`), or null. */
  get apiStatus(): number | null {
    return this.kind === 'api' ? this.status : null;
  }

  /** The server's code (Rust `api_code`), or null. */
  get apiCode(): string | null {
    return this.kind === 'api' ? this.code : null;
  }

  /**
   * Dart `data`: the body's own keys (without `status`, `code`, `error`,
   * `message`, `data`) merged with its `data` object; null when empty.
   */
  get data(): { [key: string]: JsonValue } | null {
    if (!isJsonObject(this.body)) return null;
    const out: { [key: string]: JsonValue } = {};
    for (const [k, v] of Object.entries(this.body)) {
      if (v !== undefined && !['status', 'code', 'error', 'message', 'data'].includes(k)) out[k] = v;
    }
    if (isJsonObject(this.body.data)) Object.assign(out, this.body.data);
    return Object.keys(out).length ? out : null;
  }

  private has(code: string): boolean {
    return this.kind === 'api' && this.code === code;
  }

  // -- status classes (the Dart SDK's exception subclasses)
  get isBadRequest(): boolean {
    return this.kind === 'api' && this.status === 400;
  }
  get isUnauthorized(): boolean {
    return this.kind === 'api' && this.status === 401;
  }
  get isForbidden(): boolean {
    return this.kind === 'api' && this.status === 403;
  }
  get isNotFound(): boolean {
    return this.kind === 'api' && this.status === 404;
  }
  get isConflict(): boolean {
    return this.kind === 'api' && this.status === 409;
  }
  /** 422: the server refused a value. */
  get isValidation(): boolean {
    return this.kind === 'api' && this.status === 422;
  }
  /** 429: rate limited; see `retryAfterMs`. */
  get isRateLimited(): boolean {
    return this.kind === 'api' && this.status === 429;
  }
  /** No answer from the server (or the client's timeout). */
  get isNetwork(): boolean {
    return this.kind === 'network';
  }
  /** A sign-in needs a second factor: answer with `verifyMfa` / `mfaRecovery` and {@link mfaToken}. */
  get isMfaRequired(): boolean {
    return this.kind === 'auth' && this.code === MFA_REQUIRED_CODE;
  }

  /** The `mfa_token` of an {@link isMfaRequired} error. */
  get mfaToken(): string | null {
    const d = this.details;
    return this.isMfaRequired && isJsonObject(d) && typeof d.mfa_token === 'string' ? d.mfa_token : null;
  }

  /** A `unique` field already holds the value: 400 on create, 409 on update. */
  get isUniqueViolation(): boolean {
    return (
      this.kind === 'api' &&
      (this.status === 400 || this.status === 409) &&
      !(this.code && IDENTITY_CODES.has(this.code)) &&
      this.message.includes('UNIQUE constraint failed')
    );
  }
  /** 422 `owner_mismatch`. */
  get isOwnerMismatch(): boolean {
    return this.status === 422 && this.has(OWNER_MISMATCH_CODE);
  }
  /** 422 `immutable_field`. */
  get isImmutableField(): boolean {
    return this.status === 422 && this.has(IMMUTABLE_FIELD_CODE);
  }

  // -- Rust helpers
  /** One of the four media codes at 415, 422 or 503, else null. */
  get mediaRejectionCode(): string | null {
    return this.kind === 'api' && [415, 422, 503].includes(this.status) && this.code && MEDIA_CODES.has(this.code)
      ? this.code
      : null;
  }

  /** One of the six app-identity codes at its status, else null. */
  get appIdentityCode(): string | null {
    if (this.kind !== 'api' || !this.code) return null;
    if (this.status === 403 && this.code === ORIGIN_NOT_ALLOWED_CODE) return this.code;
    if (
      this.status === 422 &&
      [
        REDIRECT_URL_REQUIRED_CODE,
        STATEMENT_NAME_INVALID_CODE,
        SIGNUP_RETURN_URL_INVALID_CODE,
        MOLLIE_PROFILE_INVALID_CODE,
        MOLLIE_PROFILE_NEEDS_ORG_TOKEN_CODE,
      ].includes(this.code)
    )
      return this.code;
    return null;
  }

  get isOriginNotAllowed(): boolean {
    return this.appIdentityCode === ORIGIN_NOT_ALLOWED_CODE;
  }
  /** 503 `media_busy`: safe to retry the upload later. */
  get isMediaBusy(): boolean {
    return this.mediaRejectionCode === MEDIA_BUSY_CODE && this.status === 503;
  }
  /** The server has no such route: a 404 with an empty body (a node older than the route). */
  get isRouteMissing(): boolean {
    return this.kind === 'api' && this.status === 404 && this.code === null && this.message === 'Unknown error';
  }
  /** Rejected at the Raft leader interlock (503 `raft_leader_unavailable`). */
  get isRaftLeaderUnavailable(): boolean {
    return this.status === 503 && this.has(RAFT_LEADER_UNAVAILABLE_CODE);
  }
  /**
   * Retry delay hint for a Raft leader election, in ms. The SDK does not replay
   * such requests itself: a mutation may not be idempotent.
   */
  get raftRetryAfterMs(): number | null {
    return this.isRaftLeaderUnavailable ? 1000 : null;
  }
  get rolloutCapacityDetails(): RolloutCapacityDetails | null {
    return (this.has(ROLLOUT_NEEDS_OUTAGE_CODE) || this.has(ROLLOUT_NEEDS_CAPACITY_CODE)) && isJsonObject(this.details)
      ? (this.details as unknown as RolloutCapacityDetails)
      : null;
  }
  get checkoutPendingDetails(): CheckoutPending | null {
    return this.detailsFor<CheckoutPending>(CHECKOUT_PENDING_CODE);
  }
  get revisionConflictDetails(): RevisionConflict | null {
    return this.detailsFor<RevisionConflict>(REVISION_CONFLICT_CODE);
  }
  get isRevisionConflict(): boolean {
    return this.has(REVISION_CONFLICT_CODE);
  }
  get creditsExhaustedDetails(): CreditsExhausted | null {
    return this.detailsFor<CreditsExhausted>(CREDITS_EXHAUSTED_CODE);
  }
  get isCreditsExhausted(): boolean {
    return this.has(CREDITS_EXHAUSTED_CODE);
  }
  get isSpaceNotFound(): boolean {
    return this.has(SPACE_NOT_FOUND_CODE);
  }
  get isInsufficientRole(): boolean {
    return this.has(INSUFFICIENT_ROLE_CODE);
  }
  /** The full capacity setting of a 409 `capacity_reached` (e.g. `max_active_users`). */
  get capacityReachedLimit(): string | null {
    const b = this.body;
    return this.isCapacityReached && isJsonObject(b) && typeof b.limit === 'string' ? b.limit : null;
  }
  get isCapacityReached(): boolean {
    const b = this.body;
    return this.status === 409 && this.has(CAPACITY_REACHED_CODE) && isJsonObject(b) && typeof b.limit === 'string';
  }
  /** `[usedBytes, limitBytes, fileBytes]` of a 422 `storage_quota_exceeded`. */
  get storageQuotaExceededBytes(): [number, number, number] | null {
    const b = this.body;
    if (this.status !== 422 || !this.has(STORAGE_QUOTA_EXCEEDED_CODE) || !isJsonObject(b)) return null;
    const { used_bytes: u, limit_bytes: l, file_bytes: f } = b;
    return typeof u === 'number' && typeof l === 'number' && typeof f === 'number' ? [u, l, f] : null;
  }
  get isStorageQuotaExceeded(): boolean {
    return this.storageQuotaExceededBytes !== null;
  }
  /** 403 `account_suspended`. */
  get isAccountSuspended(): boolean {
    return this.status === 403 && this.has(ACCOUNT_SUSPENDED_CODE);
  }
  /** The erasure token of a 403 `account_suspended` from a sign-in, when the server sent one. */
  get accountSuspendedDetails(): AccountSuspended | null {
    if (!this.isAccountSuspended) return null;
    return isJsonObject(this.details) ? (this.details as unknown as AccountSuspended) : ({} as AccountSuspended);
  }
  get isSignupUnavailable(): boolean {
    return this.status === 403 && this.has(SIGNUP_UNAVAILABLE_CODE);
  }
  /** The erase call's token is bad, expired, reused or for another app (401). */
  get isErasureTokenInvalid(): boolean {
    return this.kind === 'api' && this.status === 401;
  }
  get isBillingCancellationFailed(): boolean {
    return this.has(BILLING_CANCELLATION_FAILED_CODE);
  }
  get isBillingReconciliationRequired(): boolean {
    return this.has(BILLING_RECONCILIATION_REQUIRED_CODE);
  }
  get isIdTaken(): boolean {
    return this.has(ID_TAKEN_CODE);
  }
  /** On the 409 of a delete, `details.rows` lists the colliding accounts. */
  get isIdentityConflict(): boolean {
    return this.has(IDENTITY_CONFLICT_CODE);
  }
  get isCollectionNameConflict(): boolean {
    return this.has(COLLECTION_NAME_CONFLICT_CODE);
  }
  get isInvalidIdentityResolution(): boolean {
    return this.has(INVALID_IDENTITY_RESOLUTION_CODE);
  }
  get isIdentityResolutionStale(): boolean {
    return this.has(IDENTITY_RESOLUTION_STALE_CODE);
  }
  get isTrustUpgrading(): boolean {
    return this.has(TRUST_UPGRADING_CODE);
  }
  get isAiPausedForReview(): boolean {
    return this.has(AI_PAUSED_FOR_REVIEW_CODE);
  }
  get aiPausedForReviewDetails(): AiPausedForReview | null {
    return this.detailsFor<AiPausedForReview>(AI_PAUSED_FOR_REVIEW_CODE);
  }
  get isReportRateLimited(): boolean {
    return this.has(REPORT_RATE_LIMITED_CODE);
  }
  get isModerationRateLimited(): boolean {
    return this.has(MODERATION_RATE_LIMITED_CODE);
  }
  get isContentRejected(): boolean {
    return this.has(CONTENT_REJECTED_CODE);
  }
  get isAlreadySuspended(): boolean {
    return this.has(ALREADY_SUSPENDED_CODE);
  }
  get isNotSuspended(): boolean {
    return this.has(NOT_SUSPENDED_CODE);
  }
  get isRestrictionNotFound(): boolean {
    return this.has(RESTRICTION_NOT_FOUND_CODE);
  }
  // -- products (Rust src/error/products.rs)
  get isAlreadyOwned(): boolean {
    return this.has(ALREADY_OWNED_CODE);
  }
  get isProductNotFound(): boolean {
    return this.has(PRODUCT_NOT_FOUND_CODE);
  }
  get isProductKeyTaken(): boolean {
    return this.has(PRODUCT_KEY_TAKEN_CODE);
  }
  get isProductHasPurchases(): boolean {
    return this.has(PRODUCT_HAS_PURCHASES_CODE);
  }
  get isPurchaseNotRefundable(): boolean {
    return this.has(PURCHASE_NOT_REFUNDABLE_CODE);
  }
  get isRefundFailed(): boolean {
    return this.has(REFUND_FAILED_CODE);
  }
  get isIdempotencyKeyReused(): boolean {
    return this.has(IDEMPOTENCY_KEY_REUSED_CODE);
  }
  get isFeatureInUse(): boolean {
    return this.has(FEATURE_IN_USE_CODE);
  }
  get isGrantManagedByPurchase(): boolean {
    return this.has(GRANT_MANAGED_BY_PURCHASE_CODE);
  }
  get isProductsUpgrading(): boolean {
    return this.has(PRODUCTS_UPGRADING_CODE);
  }
  get isPurchaseNotFound(): boolean {
    return this.has(PURCHASE_NOT_FOUND_CODE);
  }
  get isBillingCountryNotSupported(): boolean {
    return this.has(BILLING_COUNTRY_NOT_SUPPORTED_CODE);
  }
  get isRedirectUrlNotAllowed(): boolean {
    return this.has(REDIRECT_URL_NOT_ALLOWED_CODE);
  }
  get isInvalidStatus(): boolean {
    return this.has(INVALID_STATUS_CODE);
  }
  get isInvalidCursor(): boolean {
    return this.has(INVALID_CURSOR_CODE);
  }
  get isInvalidLimit(): boolean {
    return this.has(INVALID_LIMIT_CODE);
  }
  /** The `field` a 422 `product_invalid` names, else null. */
  get productInvalidField(): string | null {
    if (!this.has(PRODUCT_INVALID_CODE) || !isJsonObject(this.details)) return null;
    return typeof this.details.field === 'string' ? this.details.field : null;
  }

  // -- content management (Rust src/error/content.rs)
  get isContentBadQuery(): boolean {
    return this.has(CONTENT_BAD_QUERY_CODE);
  }
  get isContentBadType(): boolean {
    return this.has(CONTENT_BAD_TYPE_CODE);
  }
  get isContentBadSettings(): boolean {
    return this.has(CONTENT_BAD_SETTINGS_CODE);
  }
  get isContentPreviewInvalid(): boolean {
    return this.has(CONTENT_PREVIEW_INVALID_CODE);
  }
  get isContentNotFound(): boolean {
    return this.has(CONTENT_NOT_FOUND_CODE);
  }
  get isContentTypeNotFound(): boolean {
    return this.has(CONTENT_TYPE_NOT_FOUND_CODE);
  }
  get isContentEntryNotFound(): boolean {
    return this.has(CONTENT_ENTRY_NOT_FOUND_CODE);
  }
  get isContentMediaNotFound(): boolean {
    return this.has(CONTENT_MEDIA_NOT_FOUND_CODE);
  }
  get isContentRevisionConflict(): boolean {
    return this.has(CONTENT_REVISION_CONFLICT_CODE);
  }
  get isContentScheduled(): boolean {
    return this.has(CONTENT_SCHEDULED_CODE);
  }
  get isContentSlugTaken(): boolean {
    return this.has(CONTENT_SLUG_TAKEN_CODE);
  }
  get isContentNothingToPublish(): boolean {
    return this.has(CONTENT_NOTHING_TO_PUBLISH_CODE);
  }
  get isContentNeverPublished(): boolean {
    return this.has(CONTENT_NEVER_PUBLISHED_CODE);
  }
  get isContentEntryLive(): boolean {
    return this.has(CONTENT_ENTRY_LIVE_CODE);
  }
  get isContentSingleExists(): boolean {
    return this.has(CONTENT_SINGLE_EXISTS_CODE);
  }
  get isContentTypeInUse(): boolean {
    return this.has(CONTENT_TYPE_IN_USE_CODE);
  }
  get isContentTypeDestructive(): boolean {
    return this.has(CONTENT_TYPE_DESTRUCTIVE_CODE);
  }
  get isContentTypeManagedByCode(): boolean {
    return this.has(CONTENT_TYPE_MANAGED_BY_CODE_CODE);
  }
  get isContentManaged(): boolean {
    return this.has(CONTENT_MANAGED_CODE);
  }
  get isContentMediaInUse(): boolean {
    return this.has(CONTENT_MEDIA_IN_USE_CODE);
  }
  get isContentNoSiteUrl(): boolean {
    return this.has(CONTENT_NO_SITE_URL_CODE);
  }
  get isContentTooLarge(): boolean {
    return this.has(CONTENT_TOO_LARGE_CODE);
  }
  get isContentMediaType(): boolean {
    return this.has(CONTENT_MEDIA_TYPE_CODE);
  }
  get isContentInvalid(): boolean {
    return this.has(CONTENT_INVALID_CODE);
  }
  get isContentUpgrading(): boolean {
    return this.has(CONTENT_UPGRADING_CODE);
  }
  get isContentMemberExists(): boolean {
    return this.has(CONTENT_MEMBER_EXISTS_CODE);
  }
  get isContentNotInReview(): boolean {
    return this.has(CONTENT_NOT_IN_REVIEW_CODE);
  }
  get isContentNeedsReview(): boolean {
    return this.has(CONTENT_NEEDS_REVIEW_CODE);
  }
  get isContentInviteInvalid(): boolean {
    return this.has(CONTENT_INVITE_INVALID_CODE);
  }
  get isContentInviteWrongAccount(): boolean {
    return this.has(CONTENT_INVITE_WRONG_ACCOUNT_CODE);
  }
  /** The problems of a 422 `content_invalid` or a 400 `content_bad_type`, else null. */
  get contentProblems(): ContentProblem[] | null {
    const d = this.details;
    return (this.isContentInvalid || this.isContentBadType) && isJsonObject(d) && Array.isArray(d.problems)
      ? (d.problems as unknown as ContentProblem[])
      : null;
  }
  /** Who saved first, for a 409 `content_revision_conflict`. */
  get contentRevisionConflict(): ContentRevisionConflict | null {
    return this.detailsFor<ContentRevisionConflict>(CONTENT_REVISION_CONFLICT_CODE);
  }
  /** {@link contentRevisionConflict} under the Rust SDK's name. */
  get contentRevisionConflictDetails(): ContentRevisionConflict | null {
    return this.contentRevisionConflict;
  }
  /** The changes a 409 `content_type_destructive` refused. */
  get contentTypeChanges(): ContentTypeChange[] | null {
    const d = this.details;
    return this.isContentTypeDestructive && isJsonObject(d) && Array.isArray(d.changes)
      ? (d.changes as unknown as ContentTypeChange[])
      : null;
  }

  private detailsFor<T>(code: string): T | null {
    return this.has(code) && isJsonObject(this.details) ? (this.details as unknown as T) : null;
  }
}

/** True when `e` is a {@link CopepodError}. */
export function isCopepodError(e: unknown): e is CopepodError {
  return e instanceof CopepodError;
}

function truncate(s: string, max: number): string {
  const chars = Array.from(s);
  return chars.length <= max ? s : `${chars.slice(0, max).join('')}…`;
}

/** `Retry-After` as milliseconds: delay-seconds or an HTTP date; null when absent or unreadable. */
export function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const v = value.trim();
  if (/^\d+$/.test(v)) return Number(v) * 1000;
  const at = Date.parse(v);
  return Number.isNaN(at) ? null : Math.max(0, at - Date.now());
}
