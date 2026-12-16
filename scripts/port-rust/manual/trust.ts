// @top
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
// @method moderate
  async moderate(org: string, app: string, request: ModerateRequest): Promise<ModerateResponse> {
    validateModerate(request);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/ai/moderate`, json: request, auth: 'apiKey' });
  }
// @method moderateAsUser
  async moderateAsUser(org: string, app: string, collection: string, request: ModerateRequest): Promise<ModerateResponse> {
    validateModerate(request);
    validateId('collection', collection);
    return this.c.post(`${appBase(org, app)}/auth/${seg('collection', collection)}/me/ai/moderate`, request);
  }
// @method recordModerationOutcome
  async recordModerationOutcome(org: string, app: string, decisionId: string, request: ModerationOutcomeRequest): Promise<ModerationOutcomeResponse> {
    validateId('decision_id', decisionId);
    validateNote(request.note);
    if (request.outcome !== 'approved' && request.outcome !== 'removed') throw CopepodError.invalidArgument('outcome must be approved or removed');
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/trust/decisions/${seg('decision_id', decisionId)}/outcome`, json: request, auth: 'apiKey' });
  }
// @method submitContentReport
  async submitContentReport(org: string, app: string, request: ContentReportRequest): Promise<ContentReportReceipt> {
    validateReport(request);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/reports`, json: request, auth: 'apiKey' });
  }
// @method listTrustActions
  async listTrustActions(org: string, app: string, after: number | null, limit: number): Promise<TrustActionPage> {
    if (!(Number.isInteger(limit) && limit >= 1 && limit <= TRUST_ACTIONS_MAX_LIMIT)) {
      throw CopepodError.invalidArgument(`limit must be between 1 and ${TRUST_ACTIONS_MAX_LIMIT}`);
    }
    if (after != null && after < 0) throw CopepodError.invalidArgument('after must not be negative');
    return this.c.json({ method: 'GET', path: `${appBase(org, app)}/trust/actions`, query: [['limit', limit], ['after', after]], auth: 'apiKey' });
  }
// @method recordAbuseSignal
  async recordAbuseSignal(org: string, app: string, request: AbuseSignalRequest): Promise<AbuseSignalReceipt> {
    validateSignal(request);
    return this.c.json({ method: 'POST', path: `${appBase(org, app)}/trust/signals`, json: request, auth: 'apiKey' });
  }
