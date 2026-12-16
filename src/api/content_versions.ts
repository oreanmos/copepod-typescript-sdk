// Generated from copepod-rust-sdk src/api/content_versions.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/content_versions.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { contentAuth, contentEntryPath, contentScheduleTime } from '../core/content.js';
import { CopepodError } from '../core/errors.js';
import type { ContentEntry, ContentPublishRequest, ContentVersion, ContentVersionSummary, ItemsResponse } from '../models/index.js';

function versionPath(orgId: string, appId: string, entryId: string, version: number): string {
  const entry = contentEntryPath(orgId, appId, entryId);
  if (!Number.isSafeInteger(version) || version < 1) throw CopepodError.invalidArgument('version numbers start at 1');
  return `${entry}/versions/${version}`;
}

export class ContentVersionsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Throw the draft away, keeping the last published values
   * (`DELETE …/content/entries/{id}/draft?rev=`, `content:write`).
   *
   * Errors: 409 `content_revision_conflict`, `content_never_published` (delete the entry
   * instead) or `content_scheduled`.
   */
  async discardContentDraft(orgId: string, appId: string, entryId: string, rev: number): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/draft`;
    return this.c.json({ method: 'DELETE', path, query: { rev }, auth: await contentAuth(this.c) });
  }

  /**
   * Publish an entry now, or at `request.at`
   * (`POST …/content/entries/{id}/publish`, `content:publish`).
   *
   * Publishing later locks the entry until the time or a cancel. Errors: 409
   * `content_revision_conflict`, `content_scheduled`, `content_slug_taken` or
   * `content_nothing_to_publish`, 422 `content_invalid`.
   */
  async publishContentEntry(orgId: string, appId: string, entryId: string, request: ContentPublishRequest): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/publish`;
    const at = contentScheduleTime(request.at);
    const json = { rev: request.rev, note: request.note ?? undefined, at };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }

  /**
   * Cancel a waiting publish or take-down
   * (`DELETE …/content/entries/{id}/schedule?rev=`, `content:publish`).
   *
   * Errors: 409 `content_revision_conflict`.
   */
  async cancelContentSchedule(orgId: string, appId: string, entryId: string, rev: number): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/schedule`;
    return this.c.json({ method: 'DELETE', path, query: { rev }, auth: await contentAuth(this.c) });
  }

  /**
   * Take an entry off the website now, or at `at`
   * (`POST …/content/entries/{id}/unpublish`, `content:publish`). The entry, its draft and
   * its versions stay.
   *
   * Errors: 409 `content_revision_conflict` or `content_scheduled`.
   */
  async unpublishContentEntry(orgId: string, appId: string, entryId: string, rev: number, at: string | null = null): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/unpublish`;
    const json = { rev, at: contentScheduleTime(at) };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }

  /**
   * Copy an entry as a new draft (`POST …/content/entries/{id}/duplicate`, `content:write`).
   * The copy's slug gets `-copy` and its title ` (copy)`.
   *
   * Errors: 404 `content_entry_not_found`, 409 `content_single_exists`.
   */
  async duplicateContentEntry(orgId: string, appId: string, entryId: string): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/duplicate`;
    return this.c.json({ method: 'POST', path, auth: await contentAuth(this.c) });
  }

  /**
   * Delete an entry that is not live, with its versions
   * (`DELETE …/content/entries/{id}?rev=`, `content:write`).
   *
   * Errors: 409 `content_revision_conflict` or `content_entry_live`.
   */
  async deleteContentEntry(orgId: string, appId: string, entryId: string, rev: number): Promise<void> {
    const path = contentEntryPath(orgId, appId, entryId);
    return this.c.empty({ method: 'DELETE', path, query: { rev }, auth: await contentAuth(this.c) });
  }

  /**
   * The published versions of an entry, newest first
   * (`GET …/content/entries/{id}/versions`, `content:write`).
   *
   * Errors: 404 `content_entry_not_found`.
   */
  async listContentVersions(orgId: string, appId: string, entryId: string): Promise<ItemsResponse<ContentVersionSummary>> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/versions`;
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * One version with its values (`GET …/content/entries/{id}/versions/{n}`,
   * `content:write`).
   *
   * Errors: 404 `content_entry_not_found` (unknown entry or version).
   */
  async getContentVersion(orgId: string, appId: string, entryId: string, version: number): Promise<ContentVersion> {
    const path = versionPath(orgId, appId, entryId, version);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * Copy a version into the draft; nothing goes live
   * (`POST …/content/entries/{id}/versions/{n}/restore`, `content:publish`).
   *
   * Errors: 404 `content_entry_not_found`, 409 `content_revision_conflict` or
   * `content_scheduled`.
   */
  async restoreContentVersion(orgId: string, appId: string, entryId: string, version: number, rev: number): Promise<ContentEntry> {
    const path = `${versionPath(orgId, appId, entryId, version)}/restore`;
    return this.c.json({ method: 'POST', path, json: { rev }, auth: await contentAuth(this.c) });
  }
}
