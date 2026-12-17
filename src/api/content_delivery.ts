// Generated from copepod-rust-sdk src/api/content_delivery.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/content_delivery.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { checkContentPerPage, contentAuth, contentBase, deliveryAuth, previewAuth } from '../core/content.js';
import { CopepodError } from '../core/errors.js';
import { seg, validateSegment } from '../core/path.js';
import { redactSecrets } from '../core/redact.js';
import type { ContentDeliveryEntry, ContentDeliveryOptions, ContentDeliveryQuery, ContentPreviewToken, ContentSitemapItem, ItemsResponse, ListResult } from '../models/index.js';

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

export class ContentDeliveryApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Live entries of a collection type (`GET …/content/delivery/{type}`).
   *
   * No credentials are needed for a public type; a private one needs `content:read`.
   * `per_page` is at most 100. Errors: 404 `content_not_found` (unknown type, a private
   * type without a key, or a single page), 400 `content_bad_query`.
   */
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

  /**
   * One live entry by slug (`GET …/content/delivery/{type}/{slug}`).
   *
   * An old slug answers 308 and the SDK follows it, so compare the answer's `slug` with
   * the one you asked for: when they differ, send your visitor to the answer's `path`. A
   * client built with `crate::CopepodClientBuilder::http_client` that does not follow
   * redirects gets an `Api` error with status 308 instead.
   *
   * With `options.preview_token` the answer is that entry's draft. The server accepts the
   * token only from an organisation admin's session or a key with `content:read` and
   * `content:preview`; from anyone else, or altered, expired or made for another app, it
   * answers 401 `content_preview_invalid`, never the live entry.
   *
   * The slug must be one path segment. Errors: 404 `content_not_found`.
   */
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

  /**
   * The entry of a single page (`GET …/content/delivery/single/{type}`).
   *
   * Credentials and preview as for `CopepodClient::get_delivery_entry`. Errors: 404
   * `content_not_found`, 401 `content_preview_invalid`.
   */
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

  /**
   * Every live address (`GET …/content/delivery/sitemap`): public types for visitors,
   * every type with a `content:read` key. Only types with a path are listed.
   */
  async getDeliverySitemap(orgId: string, appId: string): Promise<ItemsResponse<ContentSitemapItem>> {
    const path = `${deliveryPath(orgId, appId)}/sitemap`;
    return this.c.json({ method: 'GET', path, auth: await deliveryAuth(this.c) });
  }

  /**
   * Mint a 30-minute preview token for one entry
   * (`POST …/content/preview-tokens`, `content:write`). The answer's `url` opens the
   * website's preview page.
   *
   * Errors: 404 `content_entry_not_found`, 409 `content_no_site_url` when the website
   * address is not set.
   */
  async createContentPreviewToken(orgId: string, appId: string, entryId: string): Promise<ContentPreviewToken> {
    const path = `${contentBase(orgId, appId)}/preview-tokens`;
    validateSegment('entry_id', entryId);
    const minted = await this.c.json<ContentPreviewToken>({ method: 'POST', path, json: { entry_id: entryId }, auth: await contentAuth(this.c) });
    return redactSecrets(minted, ['token', 'url']);
  }

  /**
   * The full URL of a media path from a delivery answer (`data.cover.url`, or a link in
   * Markdown), on this client's base URL. Sends nothing.
   *
   * Refuses anything that is not a content media path, so it cannot be used to build a
   * URL to another route.
   */
  contentMediaUrl(path: string): string {
    if (!isMediaPath(path)) throw CopepodError.invalidArgument('not a content media path');
    return this.c.url(path);
  }

  /**
   * Markdown from a delivery answer with every content media path in a link target made
   * absolute. Everything else is left as it is. Sends nothing.
   */
  absoluteContentMedia(markdown: string): string {
    return markdown.replace(/\((\/api\/platform\/orgs\/[^)\s]*)/g, (whole, target: string) =>
      isMediaPath(target) ? `(${this.c.url(target)}` : whole,
    );
  }
}
