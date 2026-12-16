// Generated from copepod-rust-sdk src/api/space_records.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/space_records.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import { subscribeScoped, type RecordSubscription } from '../core/realtime.js';
import { validateId } from '../core/validate.js';
import type { UploadData } from './files.js';
import type { RealtimeSubscriptionOptions, RecordUpdateOptions, Space } from '../models/index.js';

/**
 * Header naming the Space of a record or file call.
 */
export const SPACE_ID_HEADER = 'X-Space-Id';

function recordsPath(orgId: string, appId: string, collection: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}`;
}

function filesPath(orgId: string, appId: string, collection: string, recordId: string, name: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/files/${seg('collection', collection)}/${seg('record_id', recordId)}/${seg('name', name)}`;
}

function space(spaceId: string): Record<string, string> {
  validateId('space_id', spaceId);
  return { [SPACE_ID_HEADER]: spaceId };
}

export class SpaceRecordsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Create a record in a space-scoped collection.
   */
  async createRecordInSpace(orgId: string, appId: string, collection: string, spaceId: string, body: unknown): Promise<JsonValue> {
    const headers = space(spaceId);
    return this.c.json({ method: 'POST', path: recordsPath(orgId, appId, collection), headers, json: body });
  }

  /**
   * Update a record, optionally inside a Space and/or guarded by `If-Match`.
   *
   * With `RecordUpdateOptions::if_match` the server applies the update only
   * when the stored revision equals it and bumps the revision itself;
   * otherwise it answers 409 `revision_conflict`
   * (`CopepodError::revision_conflict_details` returns `current_rev`).
   * `If-Match` on a collection without `revision_field` is a 400. Send it
   * only to servers that support it: an older leader ignores the header.
   */
  async updateRecordWith(orgId: string, appId: string, collection: string, recordId: string, body: unknown, options: RecordUpdateOptions): Promise<JsonValue> {
    const headers: Record<string, string> = options.space_id != null ? space(options.space_id) : {};
    if (options.if_match != null) {
      // eslint-disable-next-line no-control-regex
      if (options.if_match.trim() === '' || /[\u0000-\u001f\u007f-\u009f]/.test(options.if_match)) {
        throw CopepodError.invalidArgument('if_match must be a non-empty revision');
      }
      headers['If-Match'] = options.if_match;
    }
    return this.c.json({ method: 'PATCH', path: `${recordsPath(orgId, appId, collection)}/${seg('record_id', recordId)}`, headers, json: body });
  }

  /**
   * Delete a record of a space-scoped collection.
   */
  async deleteRecordInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string): Promise<void> {
    const headers = space(spaceId);
    return this.c.empty({ method: 'DELETE', path: `${recordsPath(orgId, appId, collection)}/${seg('record_id', recordId)}`, headers });
  }

  /**
   * Upload a file of a space-scoped record. Needs a writing role; the
   * bytes count against the Space owner's `storage_gb` quota
   * (422 `storage_quota_exceeded`).
   */
  async uploadFileInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string, data: UploadData, filename: string, contentType: string): Promise<JsonValue> {
    const headers = space(spaceId);
    const path = filesPath(orgId, appId, collection, recordId, filename);
    return this.c.json({ method: 'POST', path, headers, body: data as BodyInit, contentType, auth: 'bearer' });
  }

  /**
   * Download a file of a space-scoped record (any member).
   */
  async downloadFileInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string, filename: string): Promise<Uint8Array> {
    const headers = space(spaceId);
    return this.c.bytes({ method: 'GET', path: filesPath(orgId, appId, collection, recordId, filename), headers });
  }

  /**
   * Delete a file of a space-scoped record (needs a writing role).
   */
  async deleteFileInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string, filename: string): Promise<void> {
    const headers = space(spaceId);
    return this.c.empty({ method: 'DELETE', path: filesPath(orgId, appId, collection, recordId, filename), headers });
  }

  /**
   * Subscribe to the realtime events of one Space (`?space_id=`). Events
   * carry `RecordEvent::space_id`; a non-member gets 404
   * `space_not_found`, and a removed member's stream ends within a minute.
   * The plain `CopepodClient::subscribe` never receives Space events.
   */
  async subscribeSpace(orgId: string, appId: string, spaceId: string, options: Partial<RealtimeSubscriptionOptions> = {}, signal?: AbortSignal): Promise<RecordSubscription> {
    return subscribeScoped(this.c, orgId, appId, spaceId, options, signal);
  }
}
