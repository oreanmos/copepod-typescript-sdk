// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * One message of a conversation to check (purpose `chat_input`).
 */
export interface ChatMessage {
  role: string;
  content: string;
}

/**
 * Extra context for a check.
 */
export interface ModerateContext {
  title?: string | null;
  conversation?: ChatMessage[];
  /**
   * Also screen for self-harm and other harm in chat.
   */
  check_harm?: boolean;
  locale?: string | null;
}

/**
 * Who wrote the text. Honoured on the API-key route only; the app-user route
 * uses the token's user.
 */
export interface ModerateActor {
  user_id?: string | null;
  /**
   * Hex hash of the writer's address, never the address.
   */
  ip_hash?: string | null;
}

/**
 * Body of `POST …/ai/moderate`.
 */
export interface ModerateRequest {
  purpose: ModerationPurpose;
  /**
   * `kind:id` of the thing checked, for example `blog_comment:abc`.
   */
  subject_ref: string;
  text?: string;
  image_ref?: string | null;
  context?: ModerateContext;
  actor?: ModerateActor;
  /**
   * Server default is `operator`; the app-user route forces `app`.
   */
  reviewer: ModerationReviewer;
}

/**
 * The active restriction that blocked a check.
 */
export interface BlockingRestriction {
  scope: RestrictionScope;
  until: string;
}

/**
 * Response of `moderate`.
 */
export interface ModerateResponse {
  decision: ModerationDecision;
  /**
   * Reason codes such as `harm:hate_and_discrimination`.
   */
  reasons?: string[];
  engine: ModerationEngine;
  confidence: number;
  /**
   * `td_…`; pass to `record_moderation_outcome`.
   */
  decision_id: string;
  /**
   * The provider was unavailable and the purpose's fail mode applied.
   */
  degraded?: boolean;
  restriction?: BlockingRestriction | null;
}

/**
 * What the app's owner did with a held item.
 */
export type ModerationOutcome =
  | "approved" | "removed" | (string & {});

/**
 * Body of `POST …/trust/decisions/{id}/outcome`.
 */
export interface ModerationOutcomeRequest {
  outcome: ModerationOutcome;
  /**
   * The owner says the decision was wrong (feeds the training labels).
   */
  wrong_decision?: boolean;
  /**
   * At most 500 characters; checked, not stored.
   */
  note?: string | null;
}

/**
 * Answer of a recorded outcome.
 */
export interface ModerationOutcomeResponse {
  decision_id: string;
  outcome: ModerationOutcome;
  wrong_decision: boolean;
}

/**
 * Body of `POST …/trust/decisions/{id}/wrong` (org admin).
 */
export interface WrongDecisionRequest {
  /**
   * Closes linked reports with this note (at most 500 characters).
   */
  note?: string | null;
}

/**
 * Answer of marking a decision wrong.
 */
export interface WrongDecisionResponse {
  decision_id: string;
  /**
   * The corrected outcome (`approved` or `removed`); `None` for a purpose with no content.
   */
  outcome?: string | null;
  wrong_decision: boolean;
  /**
   * The action emitted for the app (`restore` or `takedown`); `None` for a purpose with no content.
   */
  action?: string | null;
}

/**
 * Filters of the admin decision list (last 90 days).
 */
export interface TrustDecisionQuery {
  purpose?: ModerationPurpose | null;
  decision?: ModerationDecision | null;
  engine?: ModerationEngine | null;
  /**
   * Only decisions made while the provider was unavailable.
   */
  degraded_only: boolean;
  /**
   * `next_cursor` of the previous page.
   */
  before?: string | null;
  /**
   * 1..=200; the server default is 50.
   */
  limit?: number | null;
}

/**
 * A decision as the admin list shows it: no actor ids, no text hash.
 */
export interface TrustDecisionView {
  id: string;
  purpose: ModerationPurpose;
  subject_ref: string;
  decision: ModerationDecision;
  reasons?: string[];
  engine: ModerationEngine;
  confidence: number;
  degraded: boolean;
  reviewer: ModerationReviewer;
  /**
   * `none`, `open` or `resolved`.
   */
  review_state: string;
  outcome?: string | null;
  wrong_decision: boolean;
  /**
   * Who labelled it wrong: `app` or `operator`.
   */
  wrong_by?: string | null;
  created: string;
}

/**
 * Page of the admin decision list.
 */
export interface TrustDecisionPage {
  items: TrustDecisionView[];
  /**
   * Pass as `before` for the next page; `None` on the last page.
   */
  next_cursor?: string | null;
  /**
   * Decisions matching the filters.
   */
  total: number;
  /**
   * Of those, how many were degraded.
   */
  degraded: number;
}

/**
 * Why a check is made. Each purpose has its own server policy.
 * A value newer than this SDK reads as any other string.
 */
export type ModerationPurpose =
  | "comment" | "public_suggestion" | "publish" | "outbound_email" | "profile" | "ingested_content" | "chat_input" | "report" | "signup" | (string & {});

/**
 * What `moderate` decided.
 * A value newer than this SDK reads as any other string.
 */
export type ModerationDecision =
  | "allow" | "review" | "block" | (string & {});

/**
 * Which tier produced a decision.
 * A value newer than this SDK reads as any other string.
 */
export type ModerationEngine =
  | "tier0" | "laya" | "mistral" | "fallback" | (string & {});

/**
 * Who reviews a `review` decision: the app itself or the Copepod operator queue.
 * A value newer than this SDK reads as any other string.
 */
export type ModerationReviewer =
  | "app" | "operator" | (string & {});

/**
 * What a restriction pauses. `Account` is a suspension.
 * A value newer than this SDK reads as any other string.
 */
export type RestrictionScope =
  | "public_posting" | "invites" | "hosted_ai" | "account" | (string & {});

/**
 * A check of `text` with an empty context and no actor. `reviewer` is required: the server's
 * own default is `operator`, and the right choice depends on the content.
 */
export function moderateRequest(purpose: ModerationPurpose, subjectRef: string, text: string, reviewer: ModerationReviewer): ModerateRequest {
  return { purpose, subject_ref: subjectRef, text, context: {}, actor: {}, reviewer };
}
