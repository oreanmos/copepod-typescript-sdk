// Generated from copepod-rust-sdk src/api/apps.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/apps.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { pageOf } from '../core/list.js';
import { seg, withQuery } from '../core/path.js';
import type { ApiKey, ApiKeyCreate, ApiKeyCreated, App, ListResult, RotateApiKeyRequest, RotateApiKeyResponse } from '../models/index.js';

const MIN_GRACE_HOURS = 1;
const MAX_GRACE_HOURS = 168;

export class AppsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all apps in an organization.
   */
  async listApps(orgId: string): Promise<ListResult<App>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps`));
  }

  /**
   * Get an app by ID.
   */
  async getApp(orgId: string, appId: string): Promise<App> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`);
  }

  /**
   * Create a new app.
   */
  async createApp(orgId: string, body: object): Promise<App> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps`, body);
  }

  /**
   * Update an app.
   */
  async updateApp(orgId: string, appId: string, body: object): Promise<App> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`, body);
  }

  /**
   * Turn anonymous commons reads on or off for the whole app (the master
   * switch, `PATCH apps/{id} {"settings":{"anonymous_commons_enabled":..}}`,
   * org member or admin as for any app update).
   *
   * `Some(false)` closes every anonymous commons door (404
   * `space_not_found`) and stops file links already issued (401); `Some(true)`
   * restores what owners had open; `None` clears the setting back to the
   * default (on). Other settings keys are kept (the server merges). The
   * answer is the updated app: read it with `App::anonymous_commons_enabled`.
   */
  async setAnonymousCommonsEnabled(orgId: string, appId: string, enabled?: boolean | null): Promise<App> {
    return this.updateApp(orgId, appId, { settings: { anonymous_commons_enabled: enabled ?? null } });
  }

  /**
   * Delete an app.
   */
  async deleteApp(orgId: string, appId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`);
  }

  /**
   * List API keys for an app.
   */
  async listApiKeys(orgId: string, appId: string): Promise<ApiKey[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys`);
  }

  /**
   * Create a new API key and return its one-time secret.
   *
   * Empty scopes are intentionally deny-by-default; grant every required
   * operation explicitly with `ApiKeyCreate::with_scope`.
   */
  async createApiKey(orgId: string, appId: string, body: ApiKeyCreate): Promise<ApiKeyCreated> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys`, body);
  }

  /**
   * Compatibility alias for `Self::create_api_key`.
   */
  async createApiKeyWithSecret(orgId: string, appId: string, body: ApiKeyCreate): Promise<ApiKeyCreated> {
    return this.createApiKey(orgId, appId, body);
  }

  /**
   * Revoke an API key.
   *
   * A key bound to deployment env vars is refused with `409 api_key_bound`;
   * use `Self::revoke_api_key_forced` to revoke it anyway.
   */
  async revokeApiKey(orgId: string, appId: string, keyId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys/${seg('key_id', keyId)}`);
  }

  /**
   * Revoke an API key even when it is bound to deployment env vars
   * (`DELETE .../api-keys/{key_id}?force=true`). The bindings stay in place
   * but stop authenticating; without `force` the server answers
   * `409 api_key_bound`.
   */
  async revokeApiKeyForced(orgId: string, appId: string, keyId: string): Promise<void> {
    return this.c.delete(withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys/${seg('key_id', keyId)}`, [['force', 'true']]));
  }

  /**
   * Rotate an API key (`POST .../api-keys/{key_id}/rotate`, bearer auth).
   *
   * The answer carries the NEW key's secret, shown only once, and
   * `old_key_expires_at`: until then both keys work (the grace window,
   * `grace_hours`, 1..=168, default 24 — values outside the range are
   * refused with `CopepodError (kind `invalid_argument`)` before any request).
   * Deployments whose env was bound to the old key are re-applied and listed
   * in `redeployed`. A revoked, expired or already-rotated key answers
   * `409 key_not_rotatable`.
   */
  async rotateApiKey(orgId: string, appId: string, keyId: string, body: RotateApiKeyRequest): Promise<RotateApiKeyResponse> {
    const g = body.grace_hours;
    if (g != null && !(Number.isInteger(g) && g >= MIN_GRACE_HOURS && g <= MAX_GRACE_HOURS)) {
      throw CopepodError.invalidArgument(`grace_hours must be in ${MIN_GRACE_HOURS}..=${MAX_GRACE_HOURS}, got ${g}`);
    }
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/api-keys/${seg('key_id', keyId)}/rotate`, body);
  }

  /**
   * Update allowed origins for an app.
   */
  async updateAllowedOrigins(orgId: string, appId: string, body: object): Promise<App> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/allowed-origins`, body);
  }
}
