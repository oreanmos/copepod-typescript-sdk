// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Successful authentication response.
 */
export interface AuthResponse {
  token: string;
  refresh_token: string;
  /**
   * The signed-in person. A platform sign-in sends this as `user`, an app sign-in as
   * `record`; both are read here.
   */
  user: User;
}

/**
 * MFA challenge returned when MFA is required. `Debug` leaves the token out.
 */
export interface MfaChallenge {
  mfa_required: boolean;
  /**
   * Finishes the sign-in together with a code. Short-lived.
   */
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
  /**
   * A platform user sends a bool, an app record sends 0 or 1.
   */
  verified?: boolean;
  /**
   * An app record's own `avatar` field. A platform user has `User::avatar_url`.
   */
  avatar?: string | null;
  /**
   * The picture of a platform user.
   */
  avatar_url?: string | null;
  /**
   * The Unix epoch when absent: a platform sign-in answer sends only `id`, `email` and
   * `name`; read `get_me` for the dates.
   */
  created?: string;
  /**
   * As `User::created`.
   */
  updated?: string;
}
