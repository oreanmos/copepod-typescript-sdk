// @append
/**
 * A check of `text` with an empty context and no actor. `reviewer` is required: the server's
 * own default is `operator`, and the right choice depends on the content.
 */
export function moderateRequest(purpose: ModerationPurpose, subjectRef: string, text: string, reviewer: ModerationReviewer): ModerateRequest {
  return { purpose, subject_ref: subjectRef, text, context: {}, actor: {}, reviewer };
}
