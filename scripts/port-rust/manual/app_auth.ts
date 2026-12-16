// @top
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
// @method appLogin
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
// @method appRegister
  async appRegister(orgId: string, appId: string, collection: string, body: AppRegisterRequest): Promise<AppRegisterResponse> {
    const locale = (body as { locale?: unknown }).locale;
    if (typeof locale === 'string') validateLocale(locale);
    return this.c.post(authPath(orgId, appId, collection, 'register'), body);
  }
// @method appRefresh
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
// @method requestVerification
  async requestVerification(orgId: string, appId: string, collection: string, email: string): Promise<void> {
    return this.requestVerificationWithLocale(orgId, appId, collection, email, null);
  }
// @method requestPasswordReset
  async requestPasswordReset(orgId: string, appId: string, collection: string, email: string): Promise<void> {
    return this.requestPasswordResetWithLocale(orgId, appId, collection, email, null);
  }
// @method requestEmailChange
  async requestEmailChange(orgId: string, appId: string, collection: string, newEmail: string): Promise<void> {
    return this.requestEmailChangeWithLocale(orgId, appId, collection, newEmail, null);
  }
// @method updateMe
  async updateMe(orgId: string, appId: string, collection: string, body: UpdateMeRequest): Promise<JsonValue> {
    if (body.locale != null) validateLocale(body.locale);
    return this.c.patch(authPath(orgId, appId, collection, 'me'), body);
  }
// @method appEraseAccount
  async appEraseAccount(orgId: string, appId: string, collection: string, erasureToken: string): Promise<AccountErased> {
    if (erasureToken.trim() === '') throw CopepodError.invalidArgument('erasure_token is required');
    return this.c.postPublic(authPath(orgId, appId, collection, 'erase'), { erasure_token: erasureToken, confirm: true });
  }
