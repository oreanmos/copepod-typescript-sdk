// @append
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
