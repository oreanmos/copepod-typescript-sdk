// Generated from copepod-rust-sdk src/api/content.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/content.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { checkContentPerPage, contentAuth, contentBase, contentEntryPath, contentTypePath, hasDashboardSession } from '../core/content.js';
import { redactSecrets } from '../core/redact.js';
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import { validateIdempotencyKey } from '../core/validate.js';
import type { ContentEntriesQuery, ContentEntry, ContentEntryList, ContentSettings, ContentSettingsUpdate, ContentTypeInfo, ContentTypeInput, ContentTypePutResult, ContentTypeSummary, ContentWebhookTest, ItemsResponse } from '../models/index.js';

export class ContentApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List the app's content types (`GET …/content/types`, scope `content:write`).
   *
   * Errors: 401 without credentials, 403 without the scope.
   */
  async listContentTypes(orgId: string, appId: string): Promise<ItemsResponse<ContentTypeSummary>> {
    const path = `${contentBase(orgId, appId)}/types`;
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * Read one content type with its fields (`GET …/content/types/{type}`, `content:write`).
   *
   * Errors: 404 `content_type_not_found`.
   */
  async getContentType(orgId: string, appId: string, typeName: string): Promise<ContentTypeInfo> {
    const path = contentTypePath(orgId, appId, typeName);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * Create or change a content type (`PUT …/content/types/{type}`, `content:manage`).
   *
   * With `dry_run` the server only reports the changes. Errors: 400 `content_bad_type`,
   * 409 `content_type_destructive` (send `allow_destructive`), 409
   * `content_type_managed_by_code`.
   */
  async putContentType(orgId: string, appId: string, typeName: string, input: ContentTypeInput, dryRun: boolean): Promise<ContentTypePutResult> {
    const path = contentTypePath(orgId, appId, typeName);
    return this.c.json({
      method: 'PUT',
      path,
      query: dryRun ? { dry_run: 'true' } : undefined,
      json: input,
      auth: await contentAuth(this.c),
    });
  }

  /**
   * Hand a code-managed type back to the dashboard
   * (`POST …/content/types/{type}/manage-here`).
   *
   * A signed-in organisation admin only: the server refuses an API key, so without a
   * dashboard session this fails with `CopepodError::Auth` and nothing is sent.
   * Errors: 404 `content_type_not_found`.
   */
  async manageContentTypeHere(orgId: string, appId: string, typeName: string): Promise<ContentTypeInfo> {
    const path = `${contentTypePath(orgId, appId, typeName)}/manage-here`;
    if (!(await hasDashboardSession(this.c))) {
      throw CopepodError.auth('Managing a type here needs a dashboard sign-in.');
    }
    return this.c.json({ method: 'POST', path, auth: 'bearer' });
  }

  /**
   * Delete a type that has no entries (`DELETE …/content/types/{type}`, `content:manage`).
   *
   * Errors: 404 `content_type_not_found`, 409 `content_type_in_use`.
   */
  async deleteContentType(orgId: string, appId: string, typeName: string): Promise<void> {
    const path = contentTypePath(orgId, appId, typeName);
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }

  /**
   * List the entries of a type with the counts per state
   * (`GET …/content/types/{type}/entries`, `content:write`). `per_page` is at most 100.
   *
   * Errors: 404 `content_type_not_found`.
   */
  async listContentEntries(orgId: string, appId: string, typeName: string, query: ContentEntriesQuery = {}): Promise<ContentEntryList> {
    const path = `${contentTypePath(orgId, appId, typeName)}/entries`;
    checkContentPerPage(query.per_page);
    return this.c.json({
      method: 'GET',
      path,
      query: { status: query.status, q: query.q, page: query.page, per_page: query.per_page, sort: query.sort },
      auth: await contentAuth(this.c),
    });
  }

  /**
   * Create a draft entry (`POST …/content/types/{type}/entries`, `content:write`).
   *
   * With an `idempotency_key` (1 to 160 characters of letters, digits, `_`, `.`, `:`, `-`)
   * the same key within 24 hours returns the same entry. Errors: 404
   * `content_type_not_found`, 409 `content_single_exists`, 413 `content_too_large`.
   */
  async createContentEntry(orgId: string, appId: string, typeName: string, data: JsonValue, idempotencyKey?: string | null): Promise<ContentEntry> {
    const path = `${contentTypePath(orgId, appId, typeName)}/entries`;
    if (idempotencyKey != null) validateIdempotencyKey(idempotencyKey);
    return this.c.json({
      method: 'POST',
      path,
      json: { data },
      headers: idempotencyKey != null ? { 'Idempotency-Key': idempotencyKey } : undefined,
      idempotent: idempotencyKey != null,
      auth: await contentAuth(this.c),
    });
  }

  /**
   * Read one entry with its draft, live version, problems and warnings
   * (`GET …/content/entries/{id}`, `content:write`).
   *
   * Errors: 404 `content_entry_not_found`.
   */
  async getContentEntry(orgId: string, appId: string, entryId: string): Promise<ContentEntry> {
    const path = contentEntryPath(orgId, appId, entryId);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * Replace the draft of an entry (`PUT …/content/entries/{id}/draft`, `content:write`).
   *
   * `data` is the whole draft, not a patch. `rev` is the one you read. The draft may be
   * incomplete. Errors: 409 `content_revision_conflict` or `content_scheduled`, 413
   * `content_too_large`.
   */
  async saveContentDraft(orgId: string, appId: string, entryId: string, rev: number, data: JsonValue): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/draft`;
    return this.c.json({ method: 'PUT', path, json: { rev, data }, auth: await contentAuth(this.c) });
  }

  /**
   * Read the website settings (`GET …/content/settings`, `content:manage`). The
   * `webhook_secret` is never in this answer. Errors: 403 without the scope.
   */
  async getContentSettings(orgId: string, appId: string): Promise<ContentSettings> {
    const path = `${contentBase(orgId, appId)}/settings`;
    return redactSecrets(await this.c.json<ContentSettings>({ method: 'GET', path, auth: await contentAuth(this.c) }), ['webhook_secret']);
  }

  /**
   * Save the website settings (`PUT …/content/settings`, `content:manage`).
   *
   * When this first creates the webhook, the answer holds `webhook_secret` **once**: store
   * it straight away. Errors: 400 `content_bad_settings`.
   */
  async putContentSettings(orgId: string, appId: string, update: ContentSettingsUpdate): Promise<ContentSettings> {
    const path = `${contentBase(orgId, appId)}/settings`;
    return redactSecrets(await this.c.json<ContentSettings>({ method: 'PUT', path, json: update, auth: await contentAuth(this.c) }), ['webhook_secret']);
  }

  /**
   * Send a test event to the website's webhook
   * (`POST …/content/settings/test-webhook`, `content:manage`).
   *
   * Errors: 409 `content_bad_settings` when no webhook is set.
   */
  async testContentWebhook(orgId: string, appId: string): Promise<ContentWebhookTest> {
    const path = `${contentBase(orgId, appId)}/settings/test-webhook`;
    return this.c.json({ method: 'POST', path, auth: await contentAuth(this.c) });
  }
}
