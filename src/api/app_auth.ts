// Generated from copepod-rust-sdk src/api/app_auth.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/app_auth.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonObject, JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import { validateLocale } from '../core/validate.js';
import type { AccountErased, AppLoginResult, AppRegisterRequest, AppRegisterResponse, AuthResponse, MfaChallenge, MfaEnrollResponse, UpdateMeRequest } from '../models/index.js';

function localeJsonBody(locale: string | null | undefined, body: JsonObject): JsonObject {
  if (locale != null) {
    validateLocale(locale);
    body.locale = locale;
  }
  return body;
}
function authPath(orgId: string, appId: string, collection: string, tail: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/${tail}`;
}

export class AppAuthApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Log in as an app user. Returns MFA challenge if 2FA is enabled.
   */
  async appLogin(orgId: string, appId: string, collection: string, identity: string, password: string): Promise<AppLoginResult> {
    const raw = await this.c.json<JsonObject>({
      method: 'POST',
      path: authPath(orgId, appId, collection, 'auth-with-password'),
      json: { identity, password },
      auth: 'none',
    });
    if (raw.mfa_required === true) return { kind: 'mfa_required', challenge: raw as unknown as MfaChallenge };
    const auth = raw as unknown as AuthResponse;
    await this.c.adoptAuthResponse(auth, { kind: 'app', orgId, appId, collection });
    return { kind: 'success', auth };
  }

  /**
   * Register a new app user.
   *
   * `body` is typically an `AppRegisterRequest`.
   * The server answers with `token`, `refresh_token`, the created `record`
   * and the no-card `trial` it started, if any. A `locale` in the body (the
   * language of the user's auth mails) is validated client-side and
   * refused with `CopepodError (kind `invalid_argument`)` when it does not look
   * like a BCP 47 tag before any request.
   */
  async appRegister(orgId: string, appId: string, collection: string, body: AppRegisterRequest): Promise<AppRegisterResponse> {
    const locale = (body as { locale?: unknown }).locale;
    if (typeof locale === 'string') validateLocale(locale);
    return this.c.post(authPath(orgId, appId, collection, 'register'), body);
  }

  /**
   * Refresh the app user token.
   */
  async appRefresh(orgId: string, appId: string, collection: string): Promise<AuthResponse> {
    const session = await this.c.getSession();
    if (!session) throw CopepodError.auth('No token to refresh');
    const resp = await this.c.json<AuthResponse>({
      method: 'POST',
      path: authPath(orgId, appId, collection, 'auth-refresh'),
      json: { refresh_token: session.refreshToken ?? '' },
      auth: 'none',
      allowRefresh: false,
    });
    await this.c.adoptAuthResponse(resp, { kind: 'app', orgId, appId, collection });
    return resp;
  }

  /**
   * Request email verification for an app user.
   */
  async requestVerification(orgId: string, appId: string, collection: string, email: string): Promise<void> {
    return this.requestVerificationWithLocale(orgId, appId, collection, email, null);
  }

  /**
   * Request email verification for an app user, in one language for that
   * mail only (`locale` is never stored on the user). An invalid locale is
   * refused with `CopepodError (kind `invalid_argument`)` before any request.
   */
  async requestVerificationWithLocale(orgId: string, appId: string, collection: string, email: string, locale?: string | null): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/request-verification`;
    const body = localeJsonBody(locale, { email: email });
    return this.c.postEmpty(path, body);
  }

  /**
   * Confirm email verification for an app user.
   */
  async confirmVerification(orgId: string, appId: string, collection: string, token: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/confirm-verification`;
    const body = { token: token };
    return this.c.postEmpty(path, body);
  }

  /**
   * Request a password reset for an app user.
   */
  async requestPasswordReset(orgId: string, appId: string, collection: string, email: string): Promise<void> {
    return this.requestPasswordResetWithLocale(orgId, appId, collection, email, null);
  }

  /**
   * Request a password reset for an app user, in one language for that
   * mail only (`locale` is never stored on the user). An invalid locale is
   * refused with `CopepodError (kind `invalid_argument`)` before any request.
   */
  async requestPasswordResetWithLocale(orgId: string, appId: string, collection: string, email: string, locale?: string | null): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/request-password-reset`;
    const body = localeJsonBody(locale, { email: email });
    return this.c.postEmpty(path, body);
  }

  /**
   * Confirm a password reset for an app user.
   */
  async confirmPasswordReset(orgId: string, appId: string, collection: string, token: string, password: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/confirm-password-reset`;
    const body = { token: token, password: password };
    return this.c.postEmpty(path, body);
  }

  /**
   * Request an email change for an app user.
   */
  async requestEmailChange(orgId: string, appId: string, collection: string, newEmail: string): Promise<void> {
    return this.requestEmailChangeWithLocale(orgId, appId, collection, newEmail, null);
  }

  /**
   * Request an email change for an app user, in one language for that
   * mail only (`locale` is never stored on the user). An invalid locale is
   * refused with `CopepodError (kind `invalid_argument`)` before any request.
   */
  async requestEmailChangeWithLocale(orgId: string, appId: string, collection: string, newEmail: string, locale?: string | null): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/request-email-change`;
    const body = localeJsonBody(locale, { new_email: newEmail });
    return this.c.postEmpty(path, body);
  }

  /**
   * Request a magic-link sign-in mail for an app user
   * (`POST .../auth/{collection}/magic-link`). `locale` sets the language of
   * that one mail only and is never stored on the user; an invalid locale is
   * refused with `CopepodError (kind `invalid_argument`)` before any request.
   */
  async requestMagicLink(orgId: string, appId: string, collection: string, email: string, locale?: string | null): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/magic-link`;
    const body = localeJsonBody(locale, { email: email });
    return this.c.postEmpty(path, body);
  }

  /**
   * Update the current app user's own auth record
   * (`PATCH .../auth/{collection}/me`, app-user bearer). Today the only
   * writable field is `locale`, the language of the user's auth mails; an
   * invalid locale is refused with `CopepodError (kind `invalid_argument`)` before
   * any request, and a syntactically fine tag the server still refuses
   * answers `422 invalid_locale`. The answer is the updated record.
   */
  async updateMe(orgId: string, appId: string, collection: string, body: UpdateMeRequest): Promise<JsonValue> {
    if (body.locale != null) validateLocale(body.locale);
    return this.c.patch(authPath(orgId, appId, collection, 'me'), body);
  }

  /**
   * Confirm an email change for an app user.
   */
  async confirmEmailChange(orgId: string, appId: string, collection: string, token: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/confirm-email-change`;
    const body = { token: token };
    return this.c.postEmpty(path, body);
  }

  /**
   * Enroll in MFA for an app user.
   */
  async appMfaEnroll(orgId: string, appId: string, collection: string): Promise<MfaEnrollResponse> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/mfa/enroll`;
    return this.c.post(path, {  });
  }

  /**
   * Confirm MFA enrollment for an app user.
   */
  async appMfaConfirmEnroll(orgId: string, appId: string, collection: string, code: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/mfa/confirm-enroll`;
    const body = { code: code };
    return this.c.postEmpty(path, body);
  }

  /**
   * Disable MFA for an app user.
   */
  async appMfaDisable(orgId: string, appId: string, collection: string, code: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/mfa/disable`;
    const body = { code: code };
    return this.c.postEmpty(path, body);
  }

  /**
   * Verify MFA code during app user login.
   */
  async appMfaVerify(orgId: string, appId: string, collection: string, mfaToken: string, code: string): Promise<AuthResponse> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/mfa/verify`;
    const body = { mfa_token: mfaToken, code: code };
    return this.c.post(path, body);
  }

  /**
   * Use a recovery code for MFA during app user login.
   */
  async appMfaRecovery(orgId: string, appId: string, collection: string, mfaToken: string, recoveryCode: string): Promise<AuthResponse> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/mfa/recovery`;
    const body = { mfa_token: mfaToken, recovery_code: recoveryCode };
    return this.c.post(path, body);
  }

  /**
   * `POST .../auth/{collection}/erase`: permanently erase the account an `erasure_token`
   * was issued for (see `CopepodError::account_suspended_details`).
   *
   * Sends neither `Authorization` nor `X-API-Key`: the token in the body is the only
   * credential. It is single use and valid 10 minutes. Errors: 401 bad, expired, reused or
   * other-app token (`is_erasure_token_invalid`); 503 `billing_cancellation_failed` (nothing
   * erased; the token is already consumed, so sign in again for a fresh one and repeat, which is safe)
   * and 503 `trust_upgrading`.
   */
  async appEraseAccount(orgId: string, appId: string, collection: string, erasureToken: string): Promise<AccountErased> {
    if (erasureToken.trim() === '') throw CopepodError.invalidArgument('erasure_token is required');
    return this.c.postPublic(authPath(orgId, appId, collection, 'erase'), { erasure_token: erasureToken, confirm: true });
  }

  /**
   * Set password for an app user (admin).
   */
  async adminSetPassword(orgId: string, appId: string, collection: string, userId: string, password: string): Promise<JsonValue> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/${seg('user_id', userId)}/set-password`;
    const body = { password: password };
    return this.c.post(path, body);
  }
}
