// Generated from copepod-rust-sdk src/api/trust.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/trust.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { appBase } from '../core/routes.js';
import { validateId } from '../core/validate.js';
import type { AbuseSignalReceipt, AbuseSignalRequest, ContentReportReceipt, ContentReportRequest, ModerateRequest, ModerateResponse, ModerationOutcomeRequest, ModerationOutcomeResponse, MyRestrictions, TrustActionPage } from '../models/index.js';

/**
 * Longest `text` of a check, in characters.
 */
export const MODERATE_TEXT_MAX_CHARS = 20_000;

/**
 * Longest report `details`, in characters.
 */
export const REPORT_DETAILS_MAX_CHARS = 4_000;

/**
 * Longest outcome or resolve note, in characters.
 */
export const TRUST_NOTE_MAX_CHARS = 500;

/**
 * Most entries one actions feed page returns.
 */
export const TRUST_ACTIONS_MAX_LIMIT = 100;

const PURPOSES = ['comment', 'public_suggestion', 'publish', 'outbound_email', 'profile', 'ingested_content', 'chat_input', 'report', 'signup'];
const REPORT_CATEGORIES = ['illegal_content', 'child_safety', 'terrorism', 'threat_or_violence', 'self_harm', 'harassment', 'hate', 'spam', 'privacy', 'copyright', 'other'];
const APP_SIGNAL_KINDS = ['chat_jailbreak', 'chat_harm', 'rate_limit_hammering', 'invite_cap'];

const chars = (s: string): number => Array.from(s).length;

/** @internal */
export function validateSubjectRef(subjectRef: string): void {
  const i = subjectRef.indexOf(':');
  const kind = i < 0 ? '' : subjectRef.slice(0, i);
  const id = i < 0 ? '' : subjectRef.slice(i + 1);
  if (!(/^[a-z_]{1,40}$/.test(kind) && /^[A-Za-z0-9._:-]{1,160}$/.test(id))) {
    throw CopepodError.invalidArgument("subject_ref must look like 'kind:id' (kind a-z_, id letters, digits and . _ : -)");
  }
}

/** @internal */
export function validateUserId(userId: string): void {
  if (userId.trim() === '') throw CopepodError.invalidArgument('user_id must not be empty');
  validateId('user_id', userId);
}

/** @internal */
export function validateNote(note: string | null | undefined): void {
  if (note != null && chars(note) > TRUST_NOTE_MAX_CHARS) {
    throw CopepodError.invalidArgument(`note must be at most ${TRUST_NOTE_MAX_CHARS} characters`);
  }
}

function validateModerate(r: ModerateRequest): void {
  if (!PURPOSES.includes(r.purpose)) throw CopepodError.invalidArgument('purpose is not a known moderation purpose');
  validateSubjectRef(r.subject_ref);
  if (chars(r.text ?? '') > MODERATE_TEXT_MAX_CHARS) {
    throw CopepodError.invalidArgument(`text must be at most ${MODERATE_TEXT_MAX_CHARS} characters`);
  }
  if (r.actor?.user_id === '') throw CopepodError.invalidArgument('actor.user_id must not be empty');
}

function validateReport(r: ContentReportRequest): void {
  validateSubjectRef(r.subject_ref);
  if (!REPORT_CATEGORIES.includes(r.category)) throw CopepodError.invalidArgument('category is not a known report category');
  if (chars(r.details ?? '') > REPORT_DETAILS_MAX_CHARS) {
    throw CopepodError.invalidArgument(`details must be at most ${REPORT_DETAILS_MAX_CHARS} characters`);
  }
  if (!/^[0-9A-Fa-f]{64}$/.test(r.reporter_ip_hash)) throw CopepodError.invalidArgument('reporter_ip_hash must be 64 hex characters');
  if (r.subject_owner_user_id === '') throw CopepodError.invalidArgument('subject_owner_user_id must not be empty');
}

function validateSignal(r: AbuseSignalRequest): void {
  validateUserId(r.user_id);
  if (!APP_SIGNAL_KINDS.includes(r.kind)) {
    throw CopepodError.invalidArgument('kind must be one the app reports: chat_jailbreak, chat_harm, rate_limit_hammering or invite_cap');
  }
  const ev = r.evidence_ref ?? '';
  if (chars(ev) > 200 || !/^[A-Za-z0-9_.:/-]*$/.test(ev)) {
    throw CopepodError.invalidArgument('evidence_ref must be at most 200 characters of letters, digits and _ . : / -');
  }
}

export class TrustApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * `POST …/ai/moderate` (`X-API-Key`, scope `ai:moderate`): check text before it is shown.
   *
   * A provider outage never fails the call: the answer has `degraded: true` and the
   * purpose's fail mode. Treat an `Err` as the same and apply your own fail mode.
   * `reviewer: Operator` sends a `review` decision to the Copepod operator queue.
   *
   * # Errors
   * `InvalidArgument` for a bad purpose, `subject_ref` or `text` over 20,000 characters;
   * `Auth` without an API key; 400 `invalid_moderation_request`, 429
   * `moderation_rate_limited`, 503 while a rolling upgrade holds the trust tables.
   */
  async moderate(org: string, app: string, request: ModerateRequest): Promise<ModerateResponse> {
    validateModerate(request);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/ai/moderate`, json: request, auth: 'apiKey' });
  }

  /**
   * `POST …/auth/{collection}/me/ai/moderate` (app-user bearer): check the signed-in
   * user's own text. The server uses the token's user as the actor and forces
   * `reviewer: App`, ignoring both fields of the request.
   *
   * # Errors
   * As `Self::moderate`, plus 403 `account_suspended`.
   */
  async moderateAsUser(org: string, app: string, collection: string, request: ModerateRequest): Promise<ModerateResponse> {
    validateModerate(request);
    validateId('collection', collection);
    return this.c.post(`${appBase(org, app)}/auth/${seg('collection', collection)}/me/ai/moderate`, request);
  }

  /**
   * `POST …/trust/decisions/{decision_id}/outcome` (`X-API-Key`, scope `ai:moderate`):
   * tell Copepod what the app's owner did with a held item. Idempotent; the app's last
   * write wins, but an operator's resolution is never overwritten.
   *
   * # Errors
   * `InvalidArgument` for an empty id, `Unknown` outcome or a note over 500 characters;
   * 404 `decision_not_found`, 400 `invalid_outcome`.
   */
  async recordModerationOutcome(org: string, app: string, decisionId: string, request: ModerationOutcomeRequest): Promise<ModerationOutcomeResponse> {
    validateId('decision_id', decisionId);
    validateNote(request.note);
    if (request.outcome !== 'approved' && request.outcome !== 'removed') throw CopepodError.invalidArgument('outcome must be approved or removed');
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/trust/decisions/${seg('decision_id', decisionId)}/outcome`, json: request, auth: 'apiKey' });
  }

  /**
   * `POST …/reports` (`X-API-Key`, scope `trust:write`): file a content report as the
   * app's server. The reporter is identified by `reporter_ip_hash`; a repeat of the same
   * reporter and subject within a day answers `duplicate: true`.
   *
   * # Errors
   * `InvalidArgument` for a bad `subject_ref`, `details` over 4,000 characters or a
   * `reporter_ip_hash` that is not 64 hex characters; 400 `invalid_report`, 429
   * `report_rate_limited` (see `CopepodError::is_report_rate_limited`).
   */
  async submitContentReport(org: string, app: string, request: ContentReportRequest): Promise<ContentReportReceipt> {
    validateReport(request);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/reports`, json: request, auth: 'apiKey' });
  }

  /**
   * `GET …/trust/actions` (`X-API-Key`, scope `trust:read`): the feed of takedowns,
   * restores, restrictions and suspensions the app applies. Entries come oldest first;
   * pass the previous page's `next_after` as `after`. `limit` is 1..=100 (default 100).
   *
   * # Errors
   * `InvalidArgument` for a `limit` of 0 or over 100 or a negative `after`.
   */
  async listTrustActions(org: string, app: string, after: number | null, limit: number): Promise<TrustActionPage> {
    if (!(Number.isInteger(limit) && limit >= 1 && limit <= TRUST_ACTIONS_MAX_LIMIT)) {
      throw CopepodError.invalidArgument(`limit must be between 1 and ${TRUST_ACTIONS_MAX_LIMIT}`);
    }
    if (after != null && after < 0) throw CopepodError.invalidArgument('after must not be negative');
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/actions`, query: [['limit', limit], ['after', after]], auth: 'apiKey' });
  }

  /**
   * `POST …/trust/signals` (`X-API-Key`, scope `trust:write`): report abuse only the app
   * can see (`chat_jailbreak`, `chat_harm`, `rate_limit_hammering`, `invite_cap`).
   * `moderation_block` and `report_upheld` are recorded by Copepod and are refused here.
   * The receipt's `restriction` is set when this signal tipped the score over 2.5.
   *
   * # Errors
   * `InvalidArgument` for an empty `user_id`, an `Unknown` kind or a bad `evidence_ref`;
   * 400 `invalid_signal`, 404 `app_user_not_found`.
   */
  async recordAbuseSignal(org: string, app: string, request: AbuseSignalRequest): Promise<AbuseSignalReceipt> {
    validateSignal(request);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/trust/signals`, json: request, auth: 'apiKey' });
  }

  /**
   * `GET …/auth/{collection}/me/restrictions` (app-user bearer): the signed-in user's
   * active restrictions and whether the account is suspended.
   */
  async myRestrictions(org: string, app: string, collection: string): Promise<MyRestrictions> {
    validateId('collection', collection);
    const path = `${appBase(org, app)}/auth/${seg('collection', collection)}/me/restrictions`;
    return this.c.get(path);
  }
}
