// Generated from copepod-rust-sdk src/api/space_anonymous.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/space_anonymous.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import { base } from '../core/routes.js';
import { validateId } from '../core/validate.js';
import type { CommonsRecordsQuery, ListResult, PublicCommons, PublicFileUrl, Space } from '../models/index.js';

const MAX_SEARCH_CHARS = 100;
const MAX_FILTER_TERMS = 8;

function validateFilter(filter: string): void {
  let quote: string | null = null;
  let escaped = false;
  let terms = 0;
  let inOp = false;
  for (const c of filter) {
    if (quote !== null) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      inOp = false;
      continue;
    }
    if (c === '~') throw CopepodError.invalidArgument('pattern filters (~, !~) are not available on anonymous reads; use q');
    const op = c === '=' || c === '!' || c === '<' || c === '>' || c === '?';
    if (op && !inOp) terms += 1;
    inOp = op;
  }
  if (terms > MAX_FILTER_TERMS) {
    throw CopepodError.invalidArgument(`a filter on anonymous reads may have at most ${MAX_FILTER_TERMS} comparisons`);
  }
}

function commonsPath(orgId: string, appId: string, spaceId: string): string {
  return `${base(orgId, appId)}/commons/${seg('space_id', spaceId)}`;
}

export class SpaceAnonymousApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Open or close a commons to anonymous readers
   * (`PATCH spaces/{id} {"anonymous_read": on}`, owner only).
   *
   * Errors: 403 `insufficient_role`, 404 `space_not_found`, 400
   * `not_commons` for a private Space, 409 `anonymous_commons_disabled`
   * when switching on while the app's master switch is off (see
   * `CopepodClient::set_anonymous_commons_enabled`), 503
   * `anonymous_commons_upgrading` during a rolling upgrade. Switching off
   * is never held back and ends access on the next read.
   */
  async setSpaceAnonymousRead(orgId: string, appId: string, spaceId: string, on: boolean): Promise<Space> {
    validateId('space_id', spaceId);
    return this.c.patch(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`, { anonymous_read: on });
  }

  /**
   * The public face of an open commons, without credentials
   * (`GET commons/{space_id}`): id, name and kind.
   */
  async getPublicCommons(orgId: string, appId: string, spaceId: string): Promise<PublicCommons> {
    validateId('space_id', spaceId);
    return this.c.getPublic(commonsPath(orgId, appId, spaceId));
  }

  /**
   * List a collection's records in an open commons, without credentials
   * (`GET commons/{space_id}/records/{collection}`).
   *
   * Only collections whose list and view rules are open to every member
   * are readable (else plain 404); hidden fields and `created_by` are
   * stripped. `q` is at most 100 characters; a filter may hold at most 8
   * comparisons and no `~` / `!~` (checked here first). `per_page` is at
   * most 100.
   */
  async listPublicCommonsRecords(orgId: string, appId: string, spaceId: string, collection: string, query: CommonsRecordsQuery): Promise<ListResult<JsonValue>> {
    validateId('space_id', spaceId);
    validateId('collection', collection);
    // The server trims before it counts.
    if (query.q != null && Array.from(query.q.trim()).length > MAX_SEARCH_CHARS) {
      throw CopepodError.invalidArgument(`q must be at most ${MAX_SEARCH_CHARS} characters`);
    }
    if (query.filter != null) validateFilter(query.filter);
    return this.c.json({
      method: 'GET',
      path: `${commonsPath(orgId, appId, spaceId)}/records/${seg('collection', collection)}`,
      query: [
        ['q', query.q != null && query.q.trim() !== '' ? query.q : null],
        ['filter', query.filter],
        ['sort', query.sort],
        ['fields', query.fields],
        ['page', query.page],
        ['per_page', query.per_page],
      ],
      auth: 'none',
    });
  }

  /**
   * Get one record of an open commons, without credentials
   * (`GET commons/{space_id}/records/{collection}/{id}`).
   */
  async getPublicCommonsRecord(orgId: string, appId: string, spaceId: string, collection: string, recordId: string): Promise<JsonValue> {
    validateId('space_id', spaceId);
    validateId('collection', collection);
    validateId('record_id', recordId);
    return this.c.getPublic(`${commonsPath(orgId, appId, spaceId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}`);
  }

  /**
   * Mint a signed download URL for a file of a record in an open commons,
   * without credentials
   * (`GET commons/{space_id}/records/{collection}/{id}/files/{filename}`).
   *
   * Only for a file that a visible file field of the record names; any
   * other case is a plain 404. The returned `url` is a server-relative
   * path: use `CopepodClient::download_public_commons_file` or
   * `CopepodClient::resolve_url`. The link works for about 60 seconds
   * and answers 401 as soon as the app's master switch is turned off. The
   * answer is served `no-store`: ask again rather than keeping it.
   */
  async signPublicCommonsFile(orgId: string, appId: string, spaceId: string, collection: string, recordId: string, filename: string): Promise<PublicFileUrl> {
    validateId('space_id', spaceId);
    validateId('collection', collection);
    validateId('record_id', recordId);
    validateId('filename', filename);
    return this.c.getPublic(`${commonsPath(orgId, appId, spaceId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}/files/${seg('filename', filename)}`);
  }

  /**
   * Join a server-relative path such as `PublicFileUrl::url` onto the
   * client's base URL. Only paths starting with `/` are accepted.
   */
  /** Resolve a server-relative path (`/api/...`) against the base URL. */
  resolveUrl(path: string): string {
    if (!path.startsWith('/') || path.startsWith('//')) {
      throw CopepodError.invalidArgument('path must be server-relative (start with a single /)');
    }
    return this.c.url(path.replace(/^\/+/, ''));
  }

  /**
   * Download the file a `PublicFileUrl` names, without credentials (the
   * link's signature is the credential; no bearer and no API key is sent).
   *
   * Errors: 400 once the link expired, 401 when the signature is not
   * valid or the app's master switch is off. The body is served
   * `no-store`.
   */
  async downloadPublicCommonsFile(file: PublicFileUrl): Promise<Uint8Array> {
    this.resolveUrl(file.url);
    return this.c.bytes({ method: 'GET', path: file.url.replace(/^\/+/, ''), auth: 'none' });
  }
}
