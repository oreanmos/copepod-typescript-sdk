// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Successful authentication response.
 */
export interface AuthResponse {
  token: string;
  refresh_token: string;
  user: User;
}

/**
 * MFA challenge returned when MFA is required.
 */
export interface MfaChallenge {
  mfa_required: boolean;
  mfa_token: string;
}

/**
 * Response from MFA enrollment endpoint.
 */
export interface MfaEnrollResponse {
  qr_svg: string;
  totp_uri: string;
  recovery_codes: string[];
}

/**
 * Result of an app login attempt — either success or MFA challenge.
 */
/** The answer of an app-user password login: tokens, or an MFA challenge to answer. */
export type AppLoginResult =
  | { kind: 'success'; auth: AuthResponse }
  | { kind: 'mfa_required'; challenge: MfaChallenge };

/**
 * Request body of `PATCH .../auth/{collection}/me`: today the only writable
 * field of an app user's own auth record is `locale`, the language of their
 * auth mails (stored normalised on the record). Omitted from the JSON when
 * `None`.
 */
export interface UpdateMeRequest {
  locale?: string | null;
}

/**
 * A platform or app user.
 */
export interface User {
  id: string;
  email: string;
  name?: string | null;
  verified?: boolean;
  avatar?: string | null;
  created: string;
  updated: string;
}
