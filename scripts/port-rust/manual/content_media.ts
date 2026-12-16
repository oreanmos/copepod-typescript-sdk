// @imports
import { checkContentPerPage, contentAuth, contentBase, contentMediaPath } from '../core/content.js';
// @top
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
// @method listContentMedia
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
// @method uploadContentMedia
  async uploadContentMedia(orgId: string, appId: string, bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string, alt?: string | null, caption?: string | null): Promise<ContentMedia> {
    const path = `${contentBase(orgId, appId)}/media`;
    const form = fileForm(bytes, filename, mime);
    if (alt != null) form.append('alt', alt);
    if (caption != null) form.append('caption', caption);
    return this.c.json({ method: 'POST', path, body: form, auth: await contentAuth(this.c) });
  }
// @method getContentMedia
  async getContentMedia(orgId: string, appId: string, mediaId: string): Promise<ContentMediaDetail> {
    const path = contentMediaPath(orgId, appId, mediaId);
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method updateContentMedia
  async updateContentMedia(orgId: string, appId: string, mediaId: string, update: ContentMediaUpdate): Promise<ContentMedia> {
    const path = contentMediaPath(orgId, appId, mediaId);
    const json = { alt: update.alt ?? undefined, caption: update.caption ?? undefined };
    return this.c.json({ method: 'PATCH', path, json, auth: await contentAuth(this.c) });
  }
// @method replaceContentMediaFile
  async replaceContentMediaFile(orgId: string, appId: string, mediaId: string, bytes: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>, filename: string, mime: string): Promise<ContentMedia> {
    const path = `${contentMediaPath(orgId, appId, mediaId)}/file`;
    const form = fileForm(bytes, filename, mime);
    return this.c.json({ method: 'PUT', path, body: form, auth: await contentAuth(this.c) });
  }
// @method deleteContentMedia
  async deleteContentMedia(orgId: string, appId: string, mediaId: string): Promise<void> {
    const path = contentMediaPath(orgId, appId, mediaId);
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }
// @method viewContentMedia
  async viewContentMedia(orgId: string, appId: string, mediaId: string, width?: number | null): Promise<Uint8Array> {
    const path = `${contentMediaPath(orgId, appId, mediaId)}/view`;
    const query = width != null ? { width } : undefined;
    return this.c.bytes({ method: 'GET', path, query, auth: await contentAuth(this.c) });
  }
