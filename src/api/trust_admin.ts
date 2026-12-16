// Generated from copepod-rust-sdk src/api/trust_admin.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/trust_admin.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { appBase } from '../core/routes.js';
import { validateId } from '../core/validate.js';
import { validateNote, validateUserId } from './trust.js';
import type { AppUserTrust, ContentReportPage, ContentReportQuery, FlaggedAppUsers, ResolveReviewRequest, ResolveReviewResponse, RestrictionScope, ReviewQueuePage, ReviewQueueQuery, SuspensionState, TrustDecisionPage, TrustDecisionQuery, WrongDecisionRequest, WrongDecisionResponse } from '../models/index.js';

/**
 * Longest suspension reason, in characters.
 */
export const SUSPEND_REASON_MAX_CHARS = 500;

const KNOWN: Record<string, readonly string[]> = {
  status: ['open', 'resolved'],
  kind: ['decision', 'report'],
  purpose: ['comment', 'public_suggestion', 'publish', 'outbound_email', 'profile', 'ingested_content', 'chat_input', 'report', 'signup'],
  decision: ['allow', 'review', 'block'],
  engine: ['tier0', 'laya', 'mistral', 'fallback'],
};

function limitParam(limit: number | null | undefined, query: Array<[string, string]>): void {
  if (limit == null) return;
  if (!(Number.isInteger(limit) && limit >= 1 && limit <= 200)) throw CopepodError.invalidArgument('limit must be between 1 and 200');
  query.push(['limit', String(limit)]);
}

function filter(query: Array<[string, string]>, name: string, value: string | null | undefined): void {
  if (value == null) return;
  const known = KNOWN[name];
  if (known && !known.includes(value)) throw CopepodError.invalidArgument('a filter has an unknown value');
  query.push([name, value]);
}

export class TrustAdminApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * `GET …/trust/queue` (org admin): open `review` decisions routed to the operator and
   * content reports. Never carries the submitted text.
   *
   * # Errors
   * `InvalidArgument` for a `limit` outside 1..=200 or an `Unknown` filter; 400
   * `invalid_trust_filter`.
   */
  async listReviewQueue(org: string, app: string, q: ReviewQueueQuery): Promise<ReviewQueuePage> {
    const query: Array<[string, string]> = [];
    filter(query, 'status', q.status);
    filter(query, 'kind', q.kind);
    if (q.cursor != null) query.push(['cursor', q.cursor]);
    limitParam(q.limit, query);
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/queue`, query });
  }

  /**
   * `POST …/trust/queue/{item_id}/resolve` (org admin): keep or remove one item (`td_…`
   * decision or `cr_…` report). A removal appends a `takedown` to the actions feed, a
   * keep after a hold a `restore`.
   *
   * Returns the server's `ResolveReviewResponse` (the spec's `ReviewQueueItem` is not
   * what the server answers).
   *
   * # Errors
   * `InvalidArgument` for an empty id, an `Unknown` action or a note over 500 characters;
   * 404 `queue_item_not_found`, 409 `queue_item_resolved`, 400 `invalid_queue_request`.
   */
  async resolveReviewItem(org: string, app: string, itemId: string, request: ResolveReviewRequest): Promise<ResolveReviewResponse> {
    validateId('item_id', itemId);
    validateNote(request.note);
    if (request.action !== 'keep' && request.action !== 'remove') throw CopepodError.invalidArgument('action must be keep or remove');
    return this.c.post(`${appBase(org, app)}/trust/queue/${seg('item_id', itemId)}/resolve`, request);
  }

  /**
   * `GET …/trust/decisions` (org admin): the decision log of the last 90 days.
   *
   * # Errors
   * `InvalidArgument` for a `limit` outside 1..=200; 400 `invalid_trust_filter`.
   */
  async listTrustDecisions(org: string, app: string, q: TrustDecisionQuery): Promise<TrustDecisionPage> {
    const query: Array<[string, string]> = [];
    filter(query, 'purpose', q.purpose);
    filter(query, 'decision', q.decision);
    filter(query, 'engine', q.engine);
    if (q.degraded_only) query.push(['degraded', 'true']);
    if (q.before != null) query.push(['before', q.before]);
    limitParam(q.limit, query);
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/decisions`, query });
  }

  /**
   * `POST …/trust/decisions/{decision_id}/wrong` (org admin): label a decision wrong.
   * For content purposes the answer carries the corrected `outcome` and the `action`
   * (`restore` or `takedown`) emitted to the actions feed.
   *
   * # Errors
   * `InvalidArgument` for an empty id or a note over 500 characters; 404
   * `decision_not_found`, 409 `decision_already_wrong` / `decision_in_review`.
   */
  async markDecisionWrong(org: string, app: string, decisionId: string, request: WrongDecisionRequest): Promise<WrongDecisionResponse> {
    validateId('decision_id', decisionId);
    validateNote(request.note);
    return this.c.post(`${appBase(org, app)}/trust/decisions/${seg('decision_id', decisionId)}/wrong`, request);
  }

  /**
   * `GET …/trust/reports` (org admin): content reports, open ones unless
   * `q.resolved`. Carries what the reporter wrote in `details`.
   */
  async listContentReports(org: string, app: string, q: ContentReportQuery): Promise<ContentReportPage> {
    const query: Array<[string, string]> = [['status', q.resolved ? 'resolved' : 'open']];
    if (q.cursor != null) query.push(['cursor', q.cursor]);
    limitParam(q.limit, query);
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/reports`, query });
  }

  /**
   * `GET …/app-users/{user_id}/trust` (org admin): a user's scores, signals, active
   * restrictions and suspension.
   */
  async getAppUserTrust(org: string, app: string, userId: string): Promise<AppUserTrust> {
    validateUserId(userId);
    const path = `${appBase(org, app)}/app-users/${seg('user_id', userId)}/trust`;
    return this.c.get(path);
  }

  /**
   * `GET …/trust/users` (org admin): users with a signal in the last 30 days or an
   * active restriction (at most 100).
   */
  async listFlaggedAppUsers(org: string, app: string): Promise<FlaggedAppUsers> {
    const path = `${appBase(org, app)}/trust/users`;
    return this.c.get(path);
  }

  /**
   * `POST …/app-users/{user_id}/restrictions/{scope}/lift` (org admin): end an
   * automatic restriction early and reset the scope's score. A suspension is lifted
   * with `Self::unsuspend_app_user`; `Account` is refused before any request.
   *
   * # Errors
   * `InvalidArgument` for an empty id or the `Account`/`Unknown` scope; 404
   * `restriction_not_found` (no active restriction in that scope; see
   * `CopepodError::is_restriction_not_found`).
   */
  async liftAppUserRestriction(org: string, app: string, userId: string, scope: RestrictionScope): Promise<void> {
    validateUserId(userId);
    if (scope !== 'hosted_ai' && scope !== 'public_posting' && scope !== 'invites') {
      throw CopepodError.invalidArgument('scope must be hosted_ai, public_posting or invites; use unsuspendAppUser for a suspension');
    }
    return this.c.empty({ method: 'POST', path: `${appBase(org, app)}/app-users/${seg('user_id', userId)}/restrictions/${scope}/lift` });
  }

  /**
   * `POST …/app-users/{user_id}/suspend` (org admin): block the user's sign-in, refresh,
   * existing tokens, records and realtime. Appends `suspend` to the actions feed.
   *
   * # Errors
   * `InvalidArgument` for an empty id or a reason over 500 characters; 404
   * `app_user_not_found`, 409 `already_suspended`, 503 while the trust tables upgrade.
   */
  async suspendAppUser(org: string, app: string, userId: string, reason: string): Promise<SuspensionState> {
    validateUserId(userId);
    if (Array.from(reason).length > SUSPEND_REASON_MAX_CHARS) {
      throw CopepodError.invalidArgument(`reason must be at most ${SUSPEND_REASON_MAX_CHARS} characters`);
    }
    return this.c.post(`${appBase(org, app)}/app-users/${seg('user_id', userId)}/suspend`, { reason });
  }

  /**
   * `POST …/app-users/{user_id}/unsuspend` (org admin).
   *
   * # Errors
   * `InvalidArgument` for an empty id; 404 `app_user_not_found`, 409 `not_suspended`.
   */
  async unsuspendAppUser(org: string, app: string, userId: string): Promise<SuspensionState> {
    validateUserId(userId);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/app-users/${seg('user_id', userId)}/unsuspend` });
  }
}
