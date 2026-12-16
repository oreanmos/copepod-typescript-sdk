// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * Read records through an app API key.
 */
export const API_KEY_SCOPE_RECORDS_READ = "records:read";

/**
 * Create, update, and delete records through an app API key.
 */
export const API_KEY_SCOPE_RECORDS_WRITE = "records:write";

/**
 * Download files through an app API key.
 */
export const API_KEY_SCOPE_FILES_READ = "files:read";

/**
 * Upload and delete files through an app API key.
 */
export const API_KEY_SCOPE_FILES_WRITE = "files:write";

/**
 * Read collection schemas through an app API key.
 */
export const API_KEY_SCOPE_SCHEMA_READ = "schema:read";

/**
 * Create, update, and delete collection schemas through an app API key.
 */
export const API_KEY_SCOPE_SCHEMA_WRITE = "schema:write";

/**
 * Read support tickets through an app API key.
 */
export const API_KEY_SCOPE_TICKETS_READ = "tickets:read";

/**
 * Create, update, and reply to support tickets through an app API key.
 */
export const API_KEY_SCOPE_TICKETS_WRITE = "tickets:write";

/**
 * Grant every API-key scope.
 */
export const API_KEY_SCOPE_ALL = "*";

/**
 * Grant every record scope.
 */
export const API_KEY_SCOPE_RECORDS_ALL = "records:*";

/**
 * Grant every file scope.
 */
export const API_KEY_SCOPE_FILES_ALL = "files:*";

/**
 * Grant every collection-schema scope.
 */
export const API_KEY_SCOPE_SCHEMA_ALL = "schema:*";

/**
 * Grant every support-ticket scope.
 */
export const API_KEY_SCOPE_TICKETS_ALL = "tickets:*";

/**
 * Report app error batches through an app API key.
 */
export const API_KEY_SCOPE_ERRORS_WRITE = "errors:write";

/**
 * An application within an organization.
 */
export interface App {
  id: string;
  name: string;
  slug?: string | null;
  org_id: string;
  /**
   * The app's JSON settings (`null` when the server sent none).
   */
  settings?: JsonValue;
  created: string;
  updated: string;
  /**
   * The app's three origin sets as the server computes them. Read-only.
   *
   * Sent by `get_app` and `update_allowed_origins`; `None` from every other app response
   * (`list_apps`, `create_app`, `update_app`, ...) and from servers without this field.
   */
  effective_origins?: EffectiveOrigins | null;
}

/**
 * The origins an app trusts, as three sorted sets (read-only on the server). The server
 * decides what each set allows; the SDK has no `allows()` check.
 */
export interface EffectiveOrigins {
  /**
   * Origins the browser firewall lets through, as the server lists them.
   *
   * When the app's explicit `allowed_origins` is empty the firewall is off and every origin
   * passes, even though this set still lists the admin and bound origins. Bearer platform
   * tokens and requests without an `Origin` header skip the check. The server decides.
   */
  firewall?: string[];
  /**
   * Origins a payment `redirect_url` may point to. An empty set refuses every redirect.
   */
  redirect?: string[];
  /**
   * Origins an `auth_link_base` may be on.
   */
  link_base?: string[];
}

/**
 * Request body to create an app.
 */
export interface AppCreate {
  name: string;
  slug?: string | null;
}

/**
 * Request body to update an app.
 */
export interface AppUpdate {
  name?: string | null;
  slug?: string | null;
}

/**
 * An API key for an application.
 *
 * `expires_at`, `rotated_from` and `bound_deployments` come from the server's
 * `api_key_lifecycle` rows and are `None`/`[]` for keys without one (and from
 * servers without the lifecycle table). `last_used` is approximate: the last
 * use seen by the Raft leader, at hour precision.
 */
export interface ApiKey {
  id: string;
  app_id: string;
  name: string;
  key_prefix: string;
  scopes?: string[];
  created: string;
  last_used?: string | null;
  revoked_at?: string | null;
  /**
   * Expiry of the key from the lifecycle row (`None` = never expires).
   */
  expires_at?: string | null;
  /**
   * The key this one was rotated from (`None` for a directly created key).
   */
  rotated_from?: string | null;
  /**
   * Deployments whose env binds this key (`[]` when bound nowhere).
   */
  bound_deployments?: ApiKeyBoundDeployment[];
}

/**
 * A deployment env var bound to an API key, as reported on the key.
 */
export interface ApiKeyBoundDeployment {
  deployment_id: string;
  slug: string;
  env_key: string;
}

/**
 * Request to create an app API key.
 *
 * API-key authorization is deny-by-default. An empty `scopes` list creates a
 * key that authenticates successfully but cannot access scoped data routes.
 * `expires_at` is an optional RFC 3339 expiry (future, at most 2 years
 * ahead on the server); omitted when `None`.
 */
export interface ApiKeyCreate {
  name: string;
  scopes?: string[];
  expires_at?: string | null;
}

/**
 * Newly created API key, including the secret shown only once.
 */
export interface ApiKeyCreated extends ApiKey {
  key: string;
}

/**
 * Request to rotate an app API key (`POST .../api-keys/{key_id}/rotate`).
 *
 * `grace_hours` is the grace window of the OLD key in hours, 1..=168 (server
 * default 24); the SDK refuses values outside that range with
 * `crate::CopepodError (kind `invalid_argument`)` before any request. `expires_at` is
 * an optional RFC 3339 expiry of the NEW key. Both fields are omitted from
 * the JSON body when `None`.
 */
export interface RotateApiKeyRequest {
  grace_hours?: number | null;
  expires_at?: string | null;
}

/**
 * Answer of a key rotation: the usual created body (the new key's secret is
 * shown only here, once), when the OLD key stops working, and the
 * deployments re-deployed because their env was bound to the old key.
 */
export interface RotateApiKeyResponse extends ApiKeyCreated {
  /**
   * When the old key stops authenticating (`now + grace_hours` at rotation).
   */
  old_key_expires_at: string;
  /**
   * Deployment IDs that got an env-applying redeploy because their env
   * was bound to the rotated key.
   */
  redeployed?: string[];
}

/**
 * The master switch for anonymous commons reads (`settings.anonymous_commons_enabled`):
 * on unless explicitly `false`, as the server reads it.
 */
export function anonymousCommonsEnabled(app: App): boolean {
  const v = (app.settings as JsonObject | null | undefined)?.anonymous_commons_enabled;
  return typeof v === 'boolean' ? v : true;
}

/** A deny-by-default API-key request; pass scopes to grant. */
export function apiKeyCreate(name: string, ...scopes: string[]): ApiKeyCreate {
  return { name, scopes };
}
