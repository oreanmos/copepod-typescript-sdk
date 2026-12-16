// @imports
import { subscribeScoped, type RecordSubscription } from '../core/realtime.js';
import { validateId } from '../core/validate.js';
import type { UploadData } from './files.js';
// @top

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
// @method createRecordInSpace
  async createRecordInSpace(orgId: string, appId: string, collection: string, spaceId: string, body: unknown): Promise<JsonValue> {
    const headers = space(spaceId);
    return this.c.json({ method: 'POST', path: recordsPath(orgId, appId, collection), headers, json: body });
  }
// @method updateRecordWith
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
// @method deleteRecordInSpace
  async deleteRecordInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string): Promise<void> {
    const headers = space(spaceId);
    return this.c.empty({ method: 'DELETE', path: `${recordsPath(orgId, appId, collection)}/${seg('record_id', recordId)}`, headers });
  }
// @method uploadFileInSpace
  async uploadFileInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string, data: UploadData, filename: string, contentType: string): Promise<JsonValue> {
    const headers = space(spaceId);
    const path = filesPath(orgId, appId, collection, recordId, filename);
    return this.c.json({ method: 'POST', path, headers, body: data as BodyInit, contentType, auth: 'bearer' });
  }
// @method downloadFileInSpace
  async downloadFileInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string, filename: string): Promise<Uint8Array> {
    const headers = space(spaceId);
    return this.c.bytes({ method: 'GET', path: filesPath(orgId, appId, collection, recordId, filename), headers });
  }
// @method deleteFileInSpace
  async deleteFileInSpace(orgId: string, appId: string, collection: string, spaceId: string, recordId: string, filename: string): Promise<void> {
    const headers = space(spaceId);
    return this.c.empty({ method: 'DELETE', path: filesPath(orgId, appId, collection, recordId, filename), headers });
  }
// @method subscribeSpace
  async subscribeSpace(orgId: string, appId: string, spaceId: string, options: Partial<RealtimeSubscriptionOptions> = {}, signal?: AbortSignal): Promise<RecordSubscription> {
    return subscribeScoped(this.c, orgId, appId, spaceId, options, signal);
  }
