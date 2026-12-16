// @imports
import { CopepodError } from '../core/errors.js';
// @top
const PLATFORM = { kind: 'platform' } as const;
// @method login
  async login(email: string, password: string): Promise<AuthResponse> {
    const resp = await this.c.json<AuthResponse>({ method: 'POST', path: 'api/platform/auth/login', json: { email, password }, auth: 'none' });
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
   * @deprecated The server has no `auth/mfa/setup` (the Rust SDK's route
   * answers 404); this calls {@link mfaEnroll}, as the Dart SDK does.
   */
  async mfaSetup(): Promise<JsonValue> {
    return this.mfaEnroll();
  }
// @method mfaEnable
  /**
   * @deprecated The server has no `auth/mfa/enable` (the Rust SDK's route
   * answers 404); this calls {@link mfaConfirmEnroll}, as the Dart SDK does.
   */
  async mfaEnable(code: string): Promise<void> {
    await this.mfaConfirmEnroll(code);
  }
