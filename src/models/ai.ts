// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * A hosted AI gateway response: Mistral's body plus the `X-Copepod-*` metering headers.
 */
export interface AiResponse<T> {
  /**
   * The provider body, passed through unchanged.
   */
  body: T;
  /**
   * `X-Copepod-Request-Id`.
   */
  request_id?: string | null;
  /**
   * `X-Copepod-Credits-Charged`.
   */
  charged_credits?: number | null;
  /**
   * `X-Copepod-Credits-Remaining`.
   */
  remaining_credits?: number | null;
  /**
   * `X-Copepod-Usage-Estimated`: true when the charge was estimated rather than measured.
   */
  estimated: boolean;
}

/**
 * A multipart audio transcription request.
 */
/** A transcription upload (`multipart/form-data`). */
export interface AiTranscriptionRequest {
  /** Provider model id (the `model` form field). */
  model: string;
  /** Raw audio (the `file` part). */
  bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>;
  /** File name sent with the `file` part. */
  filename: string;
  /** Extra form fields passed through to the provider (never `model` or `file`). */
  fields?: [string, string][];
}

/**
 * What the provider says a model can do. Every flag defaults to `false`.
 */
export interface AiModelCapabilities {
  completion_chat?: boolean;
  completion_fim?: boolean;
  function_calling?: boolean;
  fine_tuning?: boolean;
  vision?: boolean;
  classification?: boolean;
}

/**
 * One hosted model the caller's plan offers. Never carries a price.
 */
export interface AiModelInfo {
  /**
   * Provider model id, as sent in a chat request.
   */
  id?: string;
  /**
   * Human-readable name.
   */
  display_name?: string;
  /**
   * Who made the model, e.g. `Z.ai`.
   */
  vendor?: string;
  /**
   * How it is served, e.g. `Z.ai via Mistral`.
   */
  via?: string;
  /**
   * Open strings: today `chat`, `analysis`, `vision`, `embedding`, `audio`,
   * `realtime_audio`, `ocr`, `moderation`. Match what you know, ignore the rest.
   */
  roles?: string[];
  capabilities?: AiModelCapabilities;
  max_context_length?: number | null;
  /**
   * Open string: today `low`, `medium` or `high`.
   */
  cost_tier?: string;
  /**
   * The provider's deprecation notice, when one exists.
   */
  deprecation?: string | null;
}

/**
 * A model retired in the last 90 days, so a client can explain a stale saved choice.
 */
export interface AiRetiredModel {
  id?: string;
  display_name?: string;
  /**
   * The announced replacement when the plan offers it, else the plan default.
   * A call naming the retired model is refused with 403 `ai_model_not_allowed`;
   * only a call without `model` runs on `default_model`.
   */
  replaced_by?: string | null;
}

/**
 * The hosted models the caller's plan allows right now.
 *
 * `hosted_ai_enabled: true` can come with empty `models` and a `null`
 * `default_model` (nothing priced yet); `hosted_ai_enabled: false` always
 * has empty lists.
 */
export interface AiModelList {
  hosted_ai_enabled?: boolean;
  default_model?: string | null;
  models?: AiModelInfo[];
  retired?: AiRetiredModel[];
}

/**
 * Result of asking for the model list: the list, or a node that predates the route.
 */
/**
 * Result of asking for the model list: the list, or `unavailable` when the node predates the
 * route (404). Keep the last list or free-text entry then.
 */
export type AiModelsResponse = { kind: 'available'; list: AiModelList } | { kind: 'unavailable' };
