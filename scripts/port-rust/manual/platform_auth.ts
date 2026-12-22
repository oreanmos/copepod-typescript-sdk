// @imports
import { CopepodError } from '../core/errors.js';
// @top
const PLATFORM = { kind: 'platform' } as const;
// @method login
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
// @method refresh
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
// @method logout
  async logout(): Promise<void> {
    try {
      await this.c.postEmpty('api/platform/auth/logout', {});
    } catch {
      // signing out locally matters more than the server's answer
    }
    await this.c.clearSession();
  }
// @method mfaVerify
  async mfaVerify(mfaToken: string, code: string): Promise<AuthResponse> {
    const resp = await this.c.json<AuthResponse>({ method: 'POST', path: 'api/platform/auth/mfa/verify', json: { mfa_token: mfaToken, code }, auth: 'none' });
    await this.c.adoptAuthResponse(resp, PLATFORM);
    return resp;
  }
// @method mfaRecovery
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
// @method mfaSetup
  /**
   * @deprecated The server has no `auth/mfa/setup`; this calls {@link mfaEnroll}.
   */
  async mfaSetup(): Promise<JsonValue> {
    return this.mfaEnroll();
  }
// @method mfaEnable
  /**
   * @deprecated The server has no `auth/mfa/enable`; this calls {@link mfaConfirmEnroll}.
   */
  async mfaEnable(code: string): Promise<void> {
    await this.mfaConfirmEnroll(code);
  }
