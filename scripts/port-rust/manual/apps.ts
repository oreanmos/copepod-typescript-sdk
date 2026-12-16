// @imports
import { CopepodError } from '../core/errors.js';
import { seg, withQuery } from '../core/path.js';
// @top
const MIN_GRACE_HOURS = 1;
const MAX_GRACE_HOURS = 168;
// @method setAnonymousCommonsEnabled
  async setAnonymousCommonsEnabled(orgId: string, appId: string, enabled?: boolean | null): Promise<App> {
    return this.updateApp(orgId, appId, { settings: { anonymous_commons_enabled: enabled ?? null } });
  }
// @method createApiKeyWithSecret
  async createApiKeyWithSecret(orgId: string, appId: string, body: ApiKeyCreate): Promise<ApiKeyCreated> {
    return this.createApiKey(orgId, appId, body);
  }
// @method revokeApiKeyForced
  async revokeApiKeyForced(orgId: string, appId: string, keyId: string): Promise<void> {
    return this.c.delete(withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys/${seg('key_id', keyId)}`, [['force', 'true']]));
  }
// @method rotateApiKey
  async rotateApiKey(orgId: string, appId: string, keyId: string, body: RotateApiKeyRequest): Promise<RotateApiKeyResponse> {
    const g = body.grace_hours;
    if (g != null && !(Number.isInteger(g) && g >= MIN_GRACE_HOURS && g <= MAX_GRACE_HOURS)) {
      throw CopepodError.invalidArgument(`grace_hours must be in ${MIN_GRACE_HOURS}..=${MAX_GRACE_HOURS}, got ${g}`);
    }
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys/${seg('key_id', keyId)}/rotate`, body);
  }
