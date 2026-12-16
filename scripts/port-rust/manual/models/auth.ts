// @type AppLoginResult
/** The answer of an app-user password login: tokens, or an MFA challenge to answer. */
export type AppLoginResult =
  | { kind: 'success'; auth: AuthResponse }
  | { kind: 'mfa_required'; challenge: MfaChallenge };
