// @imports
import { contentAuth, contentEntryPath, contentScheduleTime } from '../core/content.js';
// @top
function versionPath(orgId: string, appId: string, entryId: string, version: number): string {
  const entry = contentEntryPath(orgId, appId, entryId);
  if (!Number.isSafeInteger(version) || version < 1) throw CopepodError.invalidArgument('version numbers start at 1');
  return `${entry}/versions/${version}`;
}
// @method discardContentDraft
  async discardContentDraft(orgId: string, appId: string, entryId: string, rev: number): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/draft`;
    return this.c.json({ method: 'DELETE', path, query: { rev }, auth: await contentAuth(this.c) });
  }
// @method publishContentEntry
  async publishContentEntry(orgId: string, appId: string, entryId: string, request: ContentPublishRequest): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/publish`;
    const at = contentScheduleTime(request.at);
    const json = { rev: request.rev, note: request.note ?? undefined, at };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }
// @method cancelContentSchedule
  async cancelContentSchedule(orgId: string, appId: string, entryId: string, rev: number): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/schedule`;
    return this.c.json({ method: 'DELETE', path, query: { rev }, auth: await contentAuth(this.c) });
  }
// @method unpublishContentEntry
  async unpublishContentEntry(orgId: string, appId: string, entryId: string, rev: number, at: string | null = null): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/unpublish`;
    const json = { rev, at: contentScheduleTime(at) };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }
// @method duplicateContentEntry
  async duplicateContentEntry(orgId: string, appId: string, entryId: string): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/duplicate`;
    return this.c.json({ method: 'POST', path, auth: await contentAuth(this.c) });
  }
// @method deleteContentEntry
  async deleteContentEntry(orgId: string, appId: string, entryId: string, rev: number): Promise<void> {
    const path = contentEntryPath(orgId, appId, entryId);
    return this.c.empty({ method: 'DELETE', path, query: { rev }, auth: await contentAuth(this.c) });
  }
// @method listContentVersions
  async listContentVersions(orgId: string, appId: string, entryId: string): Promise<ItemsResponse<ContentVersionSummary>> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/versions`;
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method getContentVersion
  async getContentVersion(orgId: string, appId: string, entryId: string, version: number): Promise<ContentVersion> {
    const path = versionPath(orgId, appId, entryId, version);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method restoreContentVersion
  async restoreContentVersion(orgId: string, appId: string, entryId: string, version: number, rev: number): Promise<ContentEntry> {
    const path = `${versionPath(orgId, appId, entryId, version)}/restore`;
    return this.c.json({ method: 'POST', path, json: { rev }, auth: await contentAuth(this.c) });
  }
