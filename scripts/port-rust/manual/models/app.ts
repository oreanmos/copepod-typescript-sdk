// @append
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
