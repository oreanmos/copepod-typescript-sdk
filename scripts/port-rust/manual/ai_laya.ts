// @imports
import { DONATION_POLICY_VERSION } from '../models/index.js';
// @top
const MAX_STATE_CHARS = 4000;
const MAX_ADHOC_QUESTIONS = 3;
const MAX_LANGUAGE_BYTES = 16;

const chars = (s: string): number => Array.from(s).length;

function validateDecide(request: DecideRequest): void {
  if ('task' in request) {
    if (request.task === '') throw CopepodError.invalidArgument('task must not be empty');
    return;
  }
  const n = chars(request.state);
  if (n === 0 || n > MAX_STATE_CHARS) throw CopepodError.invalidArgument('ad-hoc state must be 1 to 4000 characters');
  if (request.questions.length === 0 || request.questions.length > MAX_ADHOC_QUESTIONS) {
    throw CopepodError.invalidArgument('ad-hoc questions must be 1 to 3 entries');
  }
  const seen = new Set<string>();
  for (const q of request.questions) {
    if (q.type !== 'choice') throw CopepodError.invalidArgument('ad-hoc questions must have type "choice"');
    if (seen.has(q.id)) throw CopepodError.invalidArgument('ad-hoc question ids must be unique');
    seen.add(q.id);
  }
}

function validateLabels(labels: Record<string, string>): void {
  const entries = Object.entries(labels);
  if (entries.length === 0) throw CopepodError.invalidArgument('labels must name at least one question');
  if (entries.some(([q, o]) => q === '' || o === '')) throw CopepodError.invalidArgument('labels must not contain an empty question or option');
}

function validateDonation(d: Donation): void {
  if (d.task === '') throw CopepodError.invalidArgument('task must not be empty');
  if (d.text.trim() === '' || chars(d.text) > MAX_STATE_CHARS) throw CopepodError.invalidArgument('text must be 1 to 4000 characters');
  validateLabels(d.labels);
  if (d.language != null && (d.language === '' || byteLen(d.language) > MAX_LANGUAGE_BYTES)) {
    throw CopepodError.invalidArgument('language must be a short tag (1 to 16 bytes)');
  }
}

function userBase(orgId: string, appId: string, collection: string): string {
  validateId('org_id', orgId);
  validateId('app_id', appId);
  validateId('collection', collection);
  return `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/ai`;
}

function keyBase(orgId: string, appId: string): string {
  validateId('org_id', orgId);
  validateId('app_id', appId);
  return `${base(orgId, appId)}/ai`;
}
// @method aiDecide
  async aiDecide(orgId: string, appId: string, collection: string, request: DecideRequest): Promise<DecideResponse> {
    const path = `${userBase(orgId, appId, collection)}/decide`;
    if (!('task' in request)) {
      throw CopepodError.invalidArgument(
        'ad-hoc decide needs an API key (the server answers 403 laya_adhoc_forbidden to a bearer); use aiDecideWithApiKey',
      );
    }
    validateDecide(request);
    return this.c.post(path, request);
  }
// @method aiDecideWithApiKey
  async aiDecideWithApiKey(orgId: string, appId: string, request: DecideRequest, userId?: string | null): Promise<DecideResponse> {
    const path = `${keyBase(orgId, appId)}/decide`;
    validateDecide(request);
    // An empty X-User-Id is never a valid attribution.
    if (userId === '') throw CopepodError.invalidArgument('user_id must not be empty');
    return this.c.json({ method: 'POST', path, json: request, auth: 'apiKey', userId: userId ?? undefined });
  }
// @method aiDecideOutcome
  async aiDecideOutcome(orgId: string, appId: string, collection: string, decisionId: string, outcome: DecideOutcome): Promise<void> {
    const b = userBase(orgId, appId, collection);
    validateId('decision_id', decisionId);
    if (outcome.source !== 'user') {
      throw CopepodError.invalidArgument('the app-user outcome route records source `user`; tier2 and tier3 need aiDecideOutcomeWithApiKey');
    }
    validateLabels(outcome.labels);
    return this.c.postEmpty(`${b}/decide/${seg('decision_id', decisionId)}/outcome`, outcome);
  }
// @method aiDecideOutcomeWithApiKey
  async aiDecideOutcomeWithApiKey(orgId: string, appId: string, decisionId: string, outcome: DecideOutcome): Promise<void> {
    const b = keyBase(orgId, appId);
    validateId('decision_id', decisionId);
    validateLabels(outcome.labels);
    return this.c.empty({ method: 'POST', path: `${b}/decide/${seg('decision_id', decisionId)}/outcome`, json: outcome, auth: 'apiKey' });
  }
// @method aiDonationsStatus
  async aiDonationsStatus(orgId: string, appId: string, collection: string): Promise<DonationStatus> {
    return this.c.get(`${userBase(orgId, appId, collection)}/donations`);
  }
// @method aiSetDonationConsent
  async aiSetDonationConsent(orgId: string, appId: string, collection: string, consent: DonationConsent): Promise<DonationConsentResult> {
    const b = userBase(orgId, appId, collection);
    if (consent.enabled && !consent.policy_version) {
      throw CopepodError.invalidArgument(`granting consent needs a policy_version (currently "${DONATION_POLICY_VERSION}")`);
    }
    return this.c.put(`${b}/donations/consent`, consent);
  }
// @method aiDonate
  async aiDonate(orgId: string, appId: string, collection: string, donation: Donation): Promise<DonationCreated> {
    const b = userBase(orgId, appId, collection);
    validateDonation(donation);
    return this.c.post(`${b}/donations`, donation);
  }
// @method aiDeleteDonations
  async aiDeleteDonations(orgId: string, appId: string, collection: string): Promise<DonationsDeleted> {
    return this.c.json({ method: 'DELETE', path: `${userBase(orgId, appId, collection)}/donations` });
  }
