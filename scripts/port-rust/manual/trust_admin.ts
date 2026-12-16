// @imports
import { validateNote, validateUserId } from './trust.js';
// @top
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
// @method listReviewQueue
  async listReviewQueue(org: string, app: string, q: ReviewQueueQuery): Promise<ReviewQueuePage> {
    const query: Array<[string, string]> = [];
    filter(query, 'status', q.status);
    filter(query, 'kind', q.kind);
    if (q.cursor != null) query.push(['cursor', q.cursor]);
    limitParam(q.limit, query);
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/queue`, query });
  }
// @method resolveReviewItem
  async resolveReviewItem(org: string, app: string, itemId: string, request: ResolveReviewRequest): Promise<ResolveReviewResponse> {
    validateId('item_id', itemId);
    validateNote(request.note);
    if (request.action !== 'keep' && request.action !== 'remove') throw CopepodError.invalidArgument('action must be keep or remove');
    return this.c.post(`${appBase(org, app)}/trust/queue/${seg('item_id', itemId)}/resolve`, request);
  }
// @method listTrustDecisions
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
// @method markDecisionWrong
  async markDecisionWrong(org: string, app: string, decisionId: string, request: WrongDecisionRequest): Promise<WrongDecisionResponse> {
    validateId('decision_id', decisionId);
    validateNote(request.note);
    return this.c.post(`${appBase(org, app)}/trust/decisions/${seg('decision_id', decisionId)}/wrong`, request);
  }
// @method listContentReports
  async listContentReports(org: string, app: string, q: ContentReportQuery): Promise<ContentReportPage> {
    const query: Array<[string, string]> = [['status', q.resolved ? 'resolved' : 'open']];
    if (q.cursor != null) query.push(['cursor', q.cursor]);
    limitParam(q.limit, query);
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/reports`, query });
  }
// @method liftAppUserRestriction
  async liftAppUserRestriction(org: string, app: string, userId: string, scope: RestrictionScope): Promise<void> {
    validateUserId(userId);
    if (scope !== 'hosted_ai' && scope !== 'public_posting' && scope !== 'invites') {
      throw CopepodError.invalidArgument('scope must be hosted_ai, public_posting or invites; use unsuspendAppUser for a suspension');
    }
    return this.c.empty({ method: 'POST', path: `${appBase(org, app)}/app-users/${seg('user_id', userId)}/restrictions/${scope}/lift` });
  }
// @method suspendAppUser
  async suspendAppUser(org: string, app: string, userId: string, reason: string): Promise<SuspensionState> {
    validateUserId(userId);
    if (Array.from(reason).length > SUSPEND_REASON_MAX_CHARS) {
      throw CopepodError.invalidArgument(`reason must be at most ${SUSPEND_REASON_MAX_CHARS} characters`);
    }
    return this.c.post(`${appBase(org, app)}/app-users/${seg('user_id', userId)}/suspend`, { reason });
  }
// @method unsuspendAppUser
  async unsuspendAppUser(org: string, app: string, userId: string): Promise<SuspensionState> {
    validateUserId(userId);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/app-users/${seg('user_id', userId)}/unsuspend` });
  }
