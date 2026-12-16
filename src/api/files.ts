// Generated from copepod-rust-sdk src/api/files.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/files.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import { encodeSegment, seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
import { imageTransformQuery } from '../models/index.js';
import type { ImageTransformRequest, UploadOptions, UploadedFile } from '../models/index.js';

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

export class FilesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Upload a file to a record field.
   */
  async uploadFile(orgId: string, appId: string, collection: string, recordId: string, data: UploadData, filename: string, contentType: string): Promise<JsonValue> {
    const path = uploadPath(orgId, appId, collection, recordId, filename);
    return this.c.json({ method: 'POST', path, body: data as BodyInit, contentType, auth: 'bearer' });
  }

  /**
   * Upload a file with options and parse the typed result.
   *
   * Same request as `Self::upload_file`; `options.transient` adds `?retention=transient`
   * (older servers ignore it and the file is kept). Media policy refusals arrive as `Api`
   * errors: see `CopepodError::media_rejection_code`.
   */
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

  /**
   * Download a file from a record.
   */
  async downloadFile(orgId: string, appId: string, collection: string, recordId: string, filename: string): Promise<Uint8Array> {
    return this.c.bytes({ method: 'GET', path: downloadPath(orgId, appId, collection, recordId, filename) });
  }

  /**
   * Download an image variant from a record using Copepod transform params.
   */
  async downloadFileTransformed(orgId: string, appId: string, collection: string, recordId: string, filename: string, transform: ImageTransformRequest): Promise<Uint8Array> {
    const query = imageTransformQuery(transform);
    const path = downloadPath(orgId, appId, collection, recordId, filename);
    return this.c.bytes({ method: 'GET', path: query ? `${path}?${query}` : path });
  }

  /**
   * Delete a file from a record.
   */
  async deleteFile(orgId: string, appId: string, collection: string, recordId: string, filename: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/files/${seg('collection', collection)}/${seg('record_id', recordId)}/${seg('filename', filename)}`;
    return this.c.delete(path);
  }
}
