// @imports
import { checkContentPerPage, contentAuth, contentBase, deliveryAuth, previewAuth } from '../core/content.js';
import { redactSecrets } from '../core/redact.js';
// @top
function deliveryPath(orgId: string, appId: string): string {
  return `${contentBase(orgId, appId)}/delivery`;
}

/** A list of names as one query value: comma-joined, left out when empty. */
function names(values: readonly string[] | undefined): string | undefined {
  return values && values.length > 0 ? values.join(',') : undefined;
}

/** `X-Content-Preview`. The token is checked here so that no error can repeat it. */
function previewHeaders(token: string | null | undefined): Record<string, string> | undefined {
  if (token == null) return undefined;
  if (typeof token !== 'string' || !/^[\t\x20-\x7e]*$/.test(token)) {
    throw CopepodError.invalidArgument('preview token is not a valid header value');
  }
  return { 'X-Content-Preview': token };
}

/**
 * Whether `path` is `/api/platform/orgs/{org}/apps/{app}/content/delivery/media/…`, with
 * nothing the URL parser would read as another route (dot segments, `\`, control
 * characters, surrounding whitespace).
 */
function isMediaPath(path: string): boolean {
  if (typeof path !== 'string' || path !== path.trim() || /[\\\u0000-\u001f\u007f-\u009f]/.test(path)) return false;
  const parts = (path.split(/[?#]/)[0] ?? '').split('/');
  const dotted = parts.some((part) => {
    const plain = part.toLowerCase().replaceAll('%2e', '.');
    return plain === '.' || plain === '..';
  });
  const [root, api, platform, orgs, org, apps, app, content, delivery, media, ...file] = parts;
  return (
    !dotted &&
    root === '' &&
    api === 'api' &&
    platform === 'platform' &&
    orgs === 'orgs' &&
    !!org &&
    apps === 'apps' &&
    !!app &&
    content === 'content' &&
    delivery === 'delivery' &&
    media === 'media' &&
    file.length > 0 &&
    file.every((part) => part !== '')
  );
}
// @method listDeliveryEntries
  async listDeliveryEntries(orgId: string, appId: string, typeName: string, query: ContentDeliveryQuery = {}): Promise<ListResult<ContentDeliveryEntry>> {
    const path = `${deliveryPath(orgId, appId)}/${seg('type_name', typeName)}`;
    checkContentPerPage(query.per_page);
    if (query.q != null) {
      const length = [...query.q].length;
      if (length < 3 || length > 100) throw CopepodError.invalidArgument('q must be 3 to 100 characters');
    }
    return this.c.json({
      method: 'GET',
      path,
      query: {
        filter: query.filter,
        sort: query.sort,
        q: query.q,
        page: query.page,
        per_page: query.per_page,
        fields: names(query.fields),
        expand: names(query.expand),
      },
      auth: await deliveryAuth(this.c),
    });
  }
// @method getDeliveryEntry
  async getDeliveryEntry(orgId: string, appId: string, typeName: string, slug: string, options: ContentDeliveryOptions = {}): Promise<ContentDeliveryEntry> {
    const path = `${deliveryPath(orgId, appId)}/${seg('type_name', typeName)}/${seg('slug', slug)}`;
    return this.c.json({
      method: 'GET',
      path,
      query: { fields: names(options.fields), expand: names(options.expand) },
      headers: previewHeaders(options.preview_token),
      auth: await previewAuth(this.c, options.preview_token),
    });
  }
// @method getDeliverySingle
  async getDeliverySingle(orgId: string, appId: string, typeName: string, options: ContentDeliveryOptions = {}): Promise<ContentDeliveryEntry> {
    const path = `${deliveryPath(orgId, appId)}/single/${seg('type_name', typeName)}`;
    return this.c.json({
      method: 'GET',
      path,
      query: { fields: names(options.fields), expand: names(options.expand) },
      headers: previewHeaders(options.preview_token),
      auth: await previewAuth(this.c, options.preview_token),
    });
  }
// @method getDeliverySitemap
  async getDeliverySitemap(orgId: string, appId: string): Promise<ItemsResponse<ContentSitemapItem>> {
    const path = `${deliveryPath(orgId, appId)}/sitemap`;
    return this.c.json({ method: 'GET', path, auth: await deliveryAuth(this.c) });
  }
// @method createContentPreviewToken
  async createContentPreviewToken(orgId: string, appId: string, entryId: string): Promise<ContentPreviewToken> {
    const path = `${contentBase(orgId, appId)}/preview-tokens`;
    validateSegment('entry_id', entryId);
    const minted = await this.c.json<ContentPreviewToken>({ method: 'POST', path, json: { entry_id: entryId }, auth: await contentAuth(this.c) });
    return redactSecrets(minted, ['token', 'url']);
  }
// @method contentMediaUrl
  contentMediaUrl(path: string): string {
    if (!isMediaPath(path)) throw CopepodError.invalidArgument('not a content media path');
    return this.c.url(path);
  }
// @method absoluteContentMedia
  absoluteContentMedia(markdown: string): string {
    return markdown.replace(/\((\/api\/platform\/orgs\/[^)\s]*)/g, (whole, target: string) =>
      isMediaPath(target) ? `(${this.c.url(target)}` : whole,
    );
  }
