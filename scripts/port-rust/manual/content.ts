// @imports
import { contentAuth, contentBase, contentEntryPath, contentTypePath, checkContentPerPage, hasDashboardSession } from '../core/content.js';
import { redactSecrets } from '../core/redact.js';
// @method listContentTypes
  async listContentTypes(orgId: string, appId: string): Promise<ItemsResponse<ContentTypeSummary>> {
    const path = `${contentBase(orgId, appId)}/types`;
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method getContentType
  async getContentType(orgId: string, appId: string, typeName: string): Promise<ContentTypeInfo> {
    const path = contentTypePath(orgId, appId, typeName);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method putContentType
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
// @method manageContentTypeHere
  async manageContentTypeHere(orgId: string, appId: string, typeName: string): Promise<ContentTypeInfo> {
    const path = `${contentTypePath(orgId, appId, typeName)}/manage-here`;
    if (!(await hasDashboardSession(this.c))) {
      throw CopepodError.auth('Managing a type here needs a dashboard sign-in.');
    }
    return this.c.json({ method: 'POST', path, auth: 'bearer' });
  }
// @method deleteContentType
  async deleteContentType(orgId: string, appId: string, typeName: string): Promise<void> {
    const path = contentTypePath(orgId, appId, typeName);
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }
// @method listContentEntries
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
// @method createContentEntry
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
// @method getContentEntry
  async getContentEntry(orgId: string, appId: string, entryId: string): Promise<ContentEntry> {
    const path = contentEntryPath(orgId, appId, entryId);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method saveContentDraft
  async saveContentDraft(orgId: string, appId: string, entryId: string, rev: number, data: JsonValue): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/draft`;
    return this.c.json({ method: 'PUT', path, json: { rev, data }, auth: await contentAuth(this.c) });
  }
// @method getContentSettings
  async getContentSettings(orgId: string, appId: string): Promise<ContentSettings> {
    const path = `${contentBase(orgId, appId)}/settings`;
    return redactSecrets(await this.c.json<ContentSettings>({ method: 'GET', path, auth: await contentAuth(this.c) }), ['webhook_secret']);
  }
// @method putContentSettings
  async putContentSettings(orgId: string, appId: string, update: ContentSettingsUpdate): Promise<ContentSettings> {
    const path = `${contentBase(orgId, appId)}/settings`;
    return redactSecrets(await this.c.json<ContentSettings>({ method: 'PUT', path, json: update, auth: await contentAuth(this.c) }), ['webhook_secret']);
  }
// @method testContentWebhook
  async testContentWebhook(orgId: string, appId: string): Promise<ContentWebhookTest> {
    const path = `${contentBase(orgId, appId)}/settings/test-webhook`;
    return this.c.json({ method: 'POST', path, auth: await contentAuth(this.c) });
  }
