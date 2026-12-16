// Generated from copepod-rust-sdk src/api/content_media.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/content_media.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { checkContentPerPage, contentAuth, contentBase, contentMediaPath } from '../core/content.js';
import { CopepodError } from '../core/errors.js';
import type { ContentMedia, ContentMediaDetail, ContentMediaList, ContentMediaQuery, ContentMediaUpdate } from '../models/index.js';

/** Largest upload the server accepts (reference §12). */
const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

function toBlob(data: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>): Blob {
  return data instanceof Blob ? data : new Blob([data]);
}

/**
 * A multipart form with the file, refusing what the server would refuse anyway.
 * The full list of allowed types is the server's (415 `content_media_type`).
 */
function fileForm(data: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string): FormData {
  const file = toBlob(data);
  if (file.size === 0) throw CopepodError.invalidArgument('the file is empty');
  if (file.size > MAX_MEDIA_BYTES) throw CopepodError.invalidArgument('the file is over 25 MB');
  if (filename.trim() === '') throw CopepodError.invalidArgument('filename must not be empty');
  if ((mime.split(';')[0] ?? '').trim().toLowerCase() === 'image/svg+xml') {
    throw CopepodError.invalidArgument('SVG files are not accepted');
  }
  if (!/^[\w!#$&^.+-]+\/[\w!#$&^.+-]+(\s*;[\x20-\x7e]*)?$/.test(mime)) {
    throw CopepodError.invalidArgument('mime is not a valid media type');
  }
  const form = new FormData();
  form.append('file', file.slice(0, file.size, mime), filename);
  return form;
}

export class ContentMediaApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List the media library with the counts per filter (`GET …/content/media`,
   * `content:write`). `per_page` is at most 100.
   *
   * Errors: 401 without credentials, 403 without the scope.
   */
  async listContentMedia(orgId: string, appId: string, query: ContentMediaQuery = {}): Promise<ContentMediaList> {
    const path = `${contentBase(orgId, appId)}/media`;
    checkContentPerPage(query.per_page);
    return this.c.json({
      method: 'GET',
      path,
      query: { q: query.q, filter: query.filter, page: query.page, per_page: query.per_page },
      auth: await contentAuth(this.c),
    });
  }

  /**
   * Upload a picture or PDF of at most 25 MB (`POST …/content/media`, `content:write`).
   *
   * SVG is refused before sending. Errors: 413 `content_too_large`, 415
   * `content_media_type`.
   */
  async uploadContentMedia(orgId: string, appId: string, bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string, alt?: string | null, caption?: string | null): Promise<ContentMedia> {
    const path = `${contentBase(orgId, appId)}/media`;
    const form = fileForm(bytes, filename, mime);
    if (alt != null) form.append('alt', alt);
    if (caption != null) form.append('caption', caption);
    return this.c.json({ method: 'POST', path, body: form, auth: await contentAuth(this.c) });
  }

  /**
   * Read one file and where it is used (`GET …/content/media/{id}`, `content:write`).
   *
   * Errors: 404 `content_media_not_found`.
   */
  async getContentMedia(orgId: string, appId: string, mediaId: string): Promise<ContentMediaDetail> {
    const path = contentMediaPath(orgId, appId, mediaId);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * Change the description or caption (`PATCH …/content/media/{id}`, `content:write`).
   *
   * Errors: 404 `content_media_not_found`.
   */
  async updateContentMedia(orgId: string, appId: string, mediaId: string, update: ContentMediaUpdate): Promise<ContentMedia> {
    const path = contentMediaPath(orgId, appId, mediaId);
    const json = { alt: update.alt ?? undefined, caption: update.caption ?? undefined };
    return this.c.json({ method: 'PATCH', path, json, auth: await contentAuth(this.c) });
  }

  /**
   * Replace the file, raising its `rev` and URL (`PUT …/content/media/{id}/file`,
   * `content:write`). A picture may only be replaced by a picture, a PDF by a PDF.
   *
   * Errors: 404 `content_media_not_found`, 409 `content_revision_conflict`, 413
   * `content_too_large`, 415 `content_media_type`.
   */
  async replaceContentMediaFile(orgId: string, appId: string, mediaId: string, bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string): Promise<ContentMedia> {
    const path = `${contentMediaPath(orgId, appId, mediaId)}/file`;
    const form = fileForm(bytes, filename, mime);
    return this.c.json({ method: 'PUT', path, body: form, auth: await contentAuth(this.c) });
  }

  /**
   * Delete a file that nothing uses (`DELETE …/content/media/{id}`, `content:write`).
   *
   * Errors: 409 `content_media_in_use`, with `used_in` in the details.
   */
  async deleteContentMedia(orgId: string, appId: string, mediaId: string): Promise<void> {
    const path = contentMediaPath(orgId, appId, mediaId);
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }

  /**
   * The bytes of a file, private or not, optionally resized to `width`
   * (`GET …/content/media/{id}/view`, `content:write`).
   *
   * Errors: 404 `content_media_not_found`.
   */
  async viewContentMedia(orgId: string, appId: string, mediaId: string, width?: number | null): Promise<Uint8Array> {
    const path = `${contentMediaPath(orgId, appId, mediaId)}/view`;
    const query = width != null ? { width } : undefined;
    return this.c.bytes({ method: 'GET', path, query, auth: await contentAuth(this.c) });
  }
}
