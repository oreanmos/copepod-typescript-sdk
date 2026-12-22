// Generated from copepod-rust-sdk src/api/platform_auth.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/platform_auth.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import type { AuthResponse, MfaChallenge } from '../models/index.js';

const PLATFORM = { kind: 'platform' } as const;

export class PlatformAuthApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Log in with email and password. Stores tokens automatically.
   *
   * An account with MFA on answers `CopepodError::MfaRequired`: pass the challenge's
   * `mfa_token` to `Self::mfa_verify` or `Self::mfa_recovery`.
   */
  /**
   * Log in with email and password, and keep the session. An account with MFA on throws a
   * {@link CopepodError} of kind `mfa_required`: pass its `mfaChallenge.mfa_token` to
   * {@link mfaVerify} or {@link mfaRecovery}.
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    const resp = await this.c.json<AuthResponse | MfaChallenge>({ method: 'POST', path: 'api/platform/auth/login', json: { email, password }, auth: 'none' });
    if ('mfa_required' in resp) throw CopepodError.mfaRequired(resp);
    await this.c.adoptAuthResponse(resp, PLATFORM);
    return resp;
  }

  /**
   * Refresh the current access token using the stored refresh token.
   */
  async refresh(): Promise<AuthResponse> {
    const session = await this.c.getSession();
    if (!session) throw CopepodError.auth('No token to refresh');
    const resp = await this.c.json<AuthResponse>({
      method: 'POST',
      path: 'api/platform/auth/refresh',
      json: { refresh_token: session.refreshToken ?? '' },
      auth: 'none',
      allowRefresh: false,
    });
    await this.c.adoptAuthResponse(resp, PLATFORM);
    return resp;
  }

  /**
   * Log out and clear the token store.
   */
  async logout(): Promise<void> {
    try {
      await this.c.postEmpty('api/platform/auth/logout', {});
    } catch {
      // signing out locally matters more than the server's answer
    }
    await this.c.clearSession();
  }

  /**
   * Verify an MFA code during login.
   */
  async mfaVerify(mfaToken: string, code: string): Promise<AuthResponse> {
    const resp = await this.c.json<AuthResponse>({ method: 'POST', path: 'api/platform/auth/mfa/verify', json: { mfa_token: mfaToken, code }, auth: 'none' });
    await this.c.adoptAuthResponse(resp, PLATFORM);
    return resp;
  }

  /**
   * Start MFA setup: the same as `Self::mfa_enroll`.
   */
  /**
   * @deprecated The server has no `auth/mfa/setup`; this calls {@link mfaEnroll}.
   */
  async mfaSetup(): Promise<JsonValue> {
    return this.mfaEnroll();
  }

  /**
   * Enable MFA with a TOTP code: the same as `Self::mfa_confirm_enroll`.
   */
  /**
   * @deprecated The server has no `auth/mfa/enable`; this calls {@link mfaConfirmEnroll}.
   */
  async mfaEnable(code: string): Promise<void> {
    await this.mfaConfirmEnroll(code);
  }

  /**
   * Disable MFA with a TOTP code.
   */
  async mfaDisable(code: string): Promise<void> {
    const body = { code: code };
    return this.c.postEmpty('api/platform/auth/mfa/disable', body);
  }

  /**
   * Use a recovery code for MFA during platform login.
   */
  async mfaRecovery(mfaToken: string, recoveryCode: string): Promise<AuthResponse> {
    const resp = await this.c.json<AuthResponse>({
      method: 'POST',
      path: 'api/platform/auth/mfa/recovery',
      json: { mfa_token: mfaToken, recovery_code: recoveryCode },
      auth: 'none',
    });
    await this.c.adoptAuthResponse(resp, PLATFORM);
    return resp;
  }

  /**
   * Get the current authenticated user.
   */
  async getMe(): Promise<JsonValue> {
    return this.c.get('api/platform/auth/me');
  }

  /**
   * Check if initial setup has been completed.
   */
  async setupStatus(): Promise<JsonValue> {
    return this.c.get('api/platform/auth/setup-status');
  }

  /**
   * Perform initial platform setup (create first admin user).
   */
  async setup(body: object): Promise<AuthResponse> {
    return this.c.post('api/platform/auth/setup', body);
  }

  /**
   * Enroll in MFA (platform user). Answers `{qr_svg, totp_uri, recovery_codes}`; MFA is on
   * after `Self::mfa_confirm_enroll`.
   */
  async mfaEnroll(): Promise<JsonValue> {
    return this.c.post('api/platform/auth/mfa/enroll', {  });
  }

  /**
   * Confirm MFA enrollment (platform user).
   */
  async mfaConfirmEnroll(code: string): Promise<JsonValue> {
    const body = { code: code };
    return this.c.post('api/platform/auth/mfa/confirm-enroll', body);
  }
}
