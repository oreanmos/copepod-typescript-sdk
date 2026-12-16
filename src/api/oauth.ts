// Generated from copepod-rust-sdk src/api/oauth.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/oauth.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg, withQuery } from '../core/path.js';
import type { AuthResponse } from '../models/index.js';

export class OauthApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get the OAuth authorization URL for a provider.
   */
  async getOauthAuthorizeUrl(provider: string): Promise<JsonValue> {
    return this.c.get(`api/platform/auth/oauth/${seg('provider', provider)}/authorize`);
  }

  /**
   * Handle OAuth callback (exchange code for tokens).
   */
  async oauthCallback(provider: string, code: string, state: string): Promise<AuthResponse> {
    return this.c.get(withQuery(`api/platform/auth/oauth/${seg('provider', provider)}/callback`, [['code', code], ['state', state]]));
  }
}
