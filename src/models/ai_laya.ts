// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * The donation consent policy version this SDK grants consent for.
 */
export const DONATION_POLICY_VERSION = "2026-10";

/**
 * One option of a `DecideQuestion`.
 */
export interface DecideOption {
  /**
   * The key Laya answers with.
   */
  key: string;
  /**
   * What the option means, shown to the classifier.
   */
  description: string;
}

/**
 * A question of an ad-hoc `decide` request.
 */
export interface DecideQuestion {
  /**
   * Unique within the request.
   */
  id: string;
  /**
   * Only `"choice"` is supported; `DecideQuestion::choice` sets it.
   */
  type: string;
  /**
   * The question text.
   */
  question: string;
  /**
   * The answers to choose from.
   */
  options: DecideOption[];
}

/**
 * A `decide` call for a registered task.
 */
export interface DecideTask {
  /**
   * Task id, e.g. `chat_guard`.
   */
  task: string;
  /**
   * The task's input fields; the server cuts a field at its `max_chars` and never refuses it.
   */
  input: JsonValue;
  /**
   * Optional caller reference (at most 200 characters); the server stores only its hash.
   */
  subject_ref?: string | null;
}

/**
 * A `decide` call with its own question set (API key only).
 */
export interface DecideAdHoc {
  /**
   * What Laya reads, 1 to 4,000 characters.
   */
  state: string;
  /**
   * 1 to 3 questions with unique ids.
   */
  questions: DecideQuestion[];
}

/**
 * Either shape of `decide` request.
 */
export type DecideRequest =
  | DecideTask
  | DecideAdHoc;

/**
 * One question's answer. Act on it only when `confident` is true.
 */
export interface DecideAnswer {
  /**
   * The chosen option key.
   */
  choice?: string;
  /**
   * Calibrated probability of `choice`.
   */
  confidence?: number;
  /**
   * True only for an `active` task, on its active checkpoint, with a calibration, at or above
   * its threshold. Ad-hoc answers are never confident: apply your own threshold to `confidence`.
   */
  confident?: boolean;
  /**
   * Probability per option key.
   */
  probabilities?: Record<string, number>;
}

/**
 * The `decide` response.
 */
export interface DecideResponse {
  /**
   * Present for every `shadow` call and for sampled `active` calls; report outcomes with it.
   * Never present for ad-hoc calls.
   */
  decision_id?: string | null;
  /**
   * The task id; `None` for ad-hoc.
   */
  task?: string | null;
  /**
   * The task version the answer was computed against; `None` for ad-hoc.
   */
  task_version?: number | null;
  /**
   * Open string: today `off` (empty `answers`), `shadow`, `active` or `adhoc`.
   */
  mode?: string;
  /**
   * The serving checkpoint; `None` when the task is `off`.
   */
  checkpoint?: string | null;
  /**
   * Answers by question id; empty when the task is `off`.
   */
  answers?: Record<string, DecideAnswer>;
  /**
   * Server-side time spent.
   */
  latency_ms?: number;
}

/**
 * Who gave an outcome label.
 */
export type OutcomeSource =
  | "tier2" | "tier3" | "user";

/**
 * A label report for a decision: labels per question, never the text.
 */
export interface DecideOutcome {
  /**
   * `question id -> option key`; at least one entry.
   */
  labels: Record<string, string>;
  /**
   * Who labelled it.
   */
  source: OutcomeSource;
}

/**
 * The donation status of the signed-in user.
 */
export interface DonationStatus {
  /**
   * Whether the user has consent turned on.
   */
  enabled?: boolean;
  /**
   * Donations the user has stored.
   */
  count?: number;
  /**
   * Timestamp of the oldest stored donation.
   */
  oldest?: string | null;
  /**
   * The server's current policy version.
   */
  policy_version?: string;
}

/**
 * Body of the consent change.
 */
export interface DonationConsent {
  /**
   * `true` opts in, `false` revokes and deletes every donation.
   */
  enabled: boolean;
  /**
   * Required when `enabled`; see `DONATION_POLICY_VERSION`.
   */
  policy_version?: string | null;
}

/**
 * The result of a consent change.
 */
export interface DonationConsentResult {
  /**
   * The consent state now in force.
   */
  enabled?: boolean;
  /**
   * Present after a grant.
   */
  consent_id?: string | null;
  /**
   * Present after a grant.
   */
  granted_at?: string | null;
  /**
   * Present after a revoke: donations deleted with it.
   */
  deleted?: number | null;
}

/**
 * One donated text with its labels.
 */
export interface Donation {
  /**
   * A donatable task (`chat_guard`, `capture_route`).
   */
  task: string;
  /**
   * 1 to 4,000 characters.
   */
  text: string;
  /**
   * `question id -> option key`; at least one entry.
   */
  labels: Record<string, string>;
  /**
   * Optional short language tag (at most 16 bytes).
   */
  language?: string | null;
}

/**
 * A stored donation.
 */
export interface DonationCreated {
  /**
   * The example id.
   */
  id?: string;
}

/**
 * The count of donations a delete removed.
 */
export interface DonationsDeleted {
  /**
   * How many were deleted.
   */
  deleted?: number;
}

/** An option with a key and a description. */
export function decideOption(key: string, description: string): DecideOption {
  return { key, description };
}

/** A multiple-choice question of an ad-hoc `decide` request. */
export function decideChoice(id: string, question: string, options: DecideOption[]): DecideQuestion {
  return { id, type: 'choice', question, options };
}

/** A `decide` request for a registered task. `input` is a JSON object of the task's input fields. */
export function decideTask(task: string, input: JsonValue, subjectRef?: string): DecideTask {
  return subjectRef === undefined ? { task, input } : { task, input, subject_ref: subjectRef };
}

/** An ad-hoc `decide` request. Send it with `aiDecideWithApiKey`. */
export function decideAdHoc(state: string, questions: DecideQuestion[]): DecideAdHoc {
  return { state, questions };
}

/** A label report from `source` (`user` is the only source the app-user route accepts). */
export function decideOutcome(labels: Record<string, string>, source: OutcomeSource = 'user'): DecideOutcome {
  return { labels, source };
}

/** Opt in to {@link DONATION_POLICY_VERSION}. */
export function grantDonationConsent(): DonationConsent {
  return { enabled: true, policy_version: DONATION_POLICY_VERSION };
}

/** Opt out. The server deletes every donation in the same write. */
export function revokeDonationConsent(): DonationConsent {
  return { enabled: false };
}
