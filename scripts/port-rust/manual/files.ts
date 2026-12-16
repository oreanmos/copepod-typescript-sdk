// @imports
import { CopepodError } from '../core/errors.js';
import { encodeSegment, seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
import { imageTransformQuery } from '../models/index.js';
// @top
/** The bytes of an upload: anything `fetch` takes as a body. */
export type UploadData = Blob | ArrayBuffer | ArrayBufferView<ArrayBuffer> | ReadableStream<Uint8Array> | string;

function uploadPath(orgId: string, appId: string, collection: string, recordId: string, filename: string): string {
  validateId('org_id', orgId);
  validateId('app_id', appId);
  validateId('collection', collection);
  validateId('record_id', recordId);
  if (filename === '' || filename === '.' || filename === '..') {
    throw CopepodError.invalidArgument("filename must not be empty, '.' or '..'");
  }
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/files/${seg('collection', collection)}/${seg('record_id', recordId)}/${encodeSegment('filename', filename)}`;
}

function downloadPath(orgId: string, appId: string, collection: string, recordId: string, filename: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/files/${seg('collection', collection)}/${seg('record_id', recordId)}/${seg('filename', filename)}`;
}
// @method uploadFile
  async uploadFile(orgId: string, appId: string, collection: string, recordId: string, data: UploadData, filename: string, contentType: string): Promise<JsonValue> {
    const path = uploadPath(orgId, appId, collection, recordId, filename);
    return this.c.json({ method: 'POST', path, body: data as BodyInit, contentType, auth: 'bearer' });
  }
// @method uploadFileWithOptions
  async uploadFileWithOptions(orgId: string, appId: string, collection: string, recordId: string, data: UploadData, filename: string, contentType: string, options: UploadOptions): Promise<UploadedFile> {
    const path = uploadPath(orgId, appId, collection, recordId, filename);
    return this.c.json({
      method: 'POST',
      path,
      query: options.transient ? { retention: 'transient' } : undefined,
      body: data as BodyInit,
      contentType,
      auth: 'bearer',
    });
  }
// @method downloadFile
  async downloadFile(orgId: string, appId: string, collection: string, recordId: string, filename: string): Promise<Uint8Array> {
    return this.c.bytes({ method: 'GET', path: downloadPath(orgId, appId, collection, recordId, filename) });
  }
// @method downloadFileTransformed
  async downloadFileTransformed(orgId: string, appId: string, collection: string, recordId: string, filename: string, transform: ImageTransformRequest): Promise<Uint8Array> {
    const query = imageTransformQuery(transform);
    const path = downloadPath(orgId, appId, collection, recordId, filename);
    return this.c.bytes({ method: 'GET', path: query ? `${path}?${query}` : path });
  }
