// @imports
import { seg, withQuery } from '../core/path.js';
// @method oauthCallback
  async oauthCallback(provider: string, code: string, state: string): Promise<AuthResponse> {
    return this.c.get(withQuery(`api/platform/auth/oauth/${seg('provider', provider)}/callback`, [['code', code], ['state', state]]));
  }
