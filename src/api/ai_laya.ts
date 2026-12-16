// Generated from copepod-rust-sdk src/api/ai_laya.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/ai_laya.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { base } from '../core/routes.js';
import { byteLen, validateId } from '../core/validate.js';
import { DONATION_POLICY_VERSION } from '../models/index.js';
import type { DecideOutcome, DecideRequest, DecideResponse, Donation, DonationConsent, DonationConsentResult, DonationCreated, DonationStatus, DonationsDeleted } from '../models/index.js';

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

export class AiLayaApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * `POST …/auth/{collection}/me/ai/decide` (bearer): ask Laya a registered task's questions.
   *
   * **Act on an answer only when its `confident` is true**; otherwise use the task's
   * escalation. Decide is app overhead and never charges the user's credits. Ad-hoc requests
   * are refused here with `InvalidArgument` (the server answers 403 `laya_adhoc_forbidden`):
   * use `Self::ai_decide_with_api_key`.
   *
   * # Errors
   * `InvalidArgument` for empty ids, an empty task; 400
   * `laya_invalid_request`, 404 `laya_task_unknown`, 503 `laya_unavailable` (treat as "no
   * answer") and 403 `ai_paused_for_review` (`ApiWithDetails`: scope and until).
   */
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

  /**
   * `POST /api/platform/orgs/{org}/apps/{app}/ai/decide` (`X-API-Key`, scope `ai:decide`).
   *
   * Sends `X-API-Key` only, never `Authorization`. `user_id` is sent as `X-User-Id` for
   * attribution; a suspended user is refused (403 `account_suspended`). Takes a task request or an ad-hoc one (at most 3 questions, state at most
   * 4,000 characters). An ad-hoc answer has `mode: "adhoc"`, no `decision_id` and
   * `confident: false`; apply your own threshold to `confidence`.
   *
   * # Errors
   * `Auth` when the client has no API key; otherwise as `Self::ai_decide`.
   */
  async aiDecideWithApiKey(orgId: string, appId: string, request: DecideRequest, userId?: string | null): Promise<DecideResponse> {
    const path = `${keyBase(orgId, appId)}/decide`;
    validateDecide(request);
    // An empty X-User-Id is never a valid attribution.
    if (userId === '') throw CopepodError.invalidArgument('user_id must not be empty');
    return this.c.json({ method: 'POST', path, json: request, auth: 'apiKey', userId: userId ?? undefined });
  }

  /**
   * `POST …/me/ai/decide/{decision_id}/outcome` (bearer): report the user's own label.
   *
   * This route always records `source: user`, so `outcome.source` must be
   * `OutcomeSource::User` (`tier2` and `tier3` are API-key only). The text is never sent.
   * The first label per (decision, source) wins; a repeat is accepted and changes nothing.
   *
   * # Errors
   * `InvalidArgument` for empty ids, no labels or a `tier2`/`tier3` source; 404
   * `laya_decision_unknown`, 400 `laya_invalid_label`, 503 `laya_upgrading` as `Api`.
   */
  async aiDecideOutcome(orgId: string, appId: string, collection: string, decisionId: string, outcome: DecideOutcome): Promise<void> {
    const b = userBase(orgId, appId, collection);
    validateId('decision_id', decisionId);
    if (outcome.source !== 'user') {
      throw CopepodError.invalidArgument('the app-user outcome route records source `user`; tier2 and tier3 need aiDecideOutcomeWithApiKey');
    }
    validateLabels(outcome.labels);
    return this.c.postEmpty(`${b}/decide/${seg('decision_id', decisionId)}/outcome`, outcome);
  }

  /**
   * `POST /api/platform/orgs/{org}/apps/{app}/ai/decide/{decision_id}/outcome`
   * (`X-API-Key`, scope `ai:decide`; no `Authorization`): report a `tier2`, `tier3` or `user` label.
   *
   * # Errors
   * `Auth` when the client has no API key; otherwise as `Self::ai_decide_outcome`.
   */
  async aiDecideOutcomeWithApiKey(orgId: string, appId: string, decisionId: string, outcome: DecideOutcome): Promise<void> {
    const b = keyBase(orgId, appId);
    validateId('decision_id', decisionId);
    validateLabels(outcome.labels);
    return this.c.empty({ method: 'POST', path: `${b}/decide/${seg('decision_id', decisionId)}/outcome`, json: outcome, auth: 'apiKey' });
  }

  /**
   * `GET …/me/ai/donations` (bearer): whether donating is on, how many donations, the oldest.
   */
  async aiDonationsStatus(orgId: string, appId: string, collection: string): Promise<DonationStatus> {
    return this.c.get(`${userBase(orgId, appId, collection)}/donations`);
  }

  /**
   * `PUT …/me/ai/donations/consent` (bearer): opt in (with the policy version, see
   * `DonationConsent::grant`) or opt out, which **deletes every donation**.
   *
   * # Errors
   * `InvalidArgument` for empty ids or a grant without `policy_version`; 400
   * `laya_policy_version_unknown`, 503 `laya_upgrading` as `Api`.
   */
  async aiSetDonationConsent(orgId: string, appId: string, collection: string, consent: DonationConsent): Promise<DonationConsentResult> {
    const b = userBase(orgId, appId, collection);
    if (consent.enabled && !consent.policy_version) {
      throw CopepodError.invalidArgument(`granting consent needs a policy_version (currently "${DONATION_POLICY_VERSION}")`);
    }
    return this.c.put(`${b}/donations/consent`, consent);
  }

  /**
   * `POST …/me/ai/donations` (bearer): donate one text with its labels.
   *
   * # Errors
   * `InvalidArgument` for empty ids, an empty or over-4,000-character text, no labels or a bad
   * language tag; 403 `laya_donation_consent_required`, 400 `laya_task_not_donatable` /
   * `laya_invalid_label`, 429 `laya_donation_quota`, 503 `laya_upgrading` as `Api`.
   */
  async aiDonate(orgId: string, appId: string, collection: string, donation: Donation): Promise<DonationCreated> {
    const b = userBase(orgId, appId, collection);
    validateDonation(donation);
    return this.c.post(`${b}/donations`, donation);
  }

  /**
   * `DELETE …/me/ai/donations` (bearer): delete every donation; the consent stays.
   */
  async aiDeleteDonations(orgId: string, appId: string, collection: string): Promise<DonationsDeleted> {
    return this.c.json({ method: 'DELETE', path: `${userBase(orgId, appId, collection)}/donations` });
  }
}
