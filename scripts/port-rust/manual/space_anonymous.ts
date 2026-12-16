// @top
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
// @method listPublicCommonsRecords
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
// @method resolveUrl
  /** Resolve a server-relative path (`/api/...`) against the base URL. */
  resolveUrl(path: string): string {
    if (!path.startsWith('/') || path.startsWith('//')) {
      throw CopepodError.invalidArgument('path must be server-relative (start with a single /)');
    }
    return this.c.url(path.replace(/^\/+/, ''));
  }
// @method downloadPublicCommonsFile
  async downloadPublicCommonsFile(file: PublicFileUrl): Promise<Uint8Array> {
    this.resolveUrl(file.url);
    return this.c.bytes({ method: 'GET', path: file.url.replace(/^\/+/, ''), auth: 'none' });
  }
