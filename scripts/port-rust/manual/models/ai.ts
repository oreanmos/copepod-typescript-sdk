// @type AiModelsResponse
/**
 * Result of asking for the model list: the list, or `unavailable` when the node predates the
 * route (404). Keep the last list or free-text entry then.
 */
export type AiModelsResponse = { kind: 'available'; list: AiModelList } | { kind: 'unavailable' };
// @type AiTranscriptionRequest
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
