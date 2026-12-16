import type { CopepodCore } from './client.js';
import type { JsonValue } from './json.js';
import { seg } from './path.js';
import { validateId } from './validate.js';
import type { ListResult } from '../models/index.js';

/** Header that scopes a record or file call to a Space. */
export const SPACE_ID_HEADER = 'X-Space-Id';

/**
 * Fluent builder for querying records in a collection. Each setter returns
 * the builder, and `list` / `getOne` send the request:
 *
 * ```ts
 * const page = await client.records(org, app, 'posts').filter("status='live'").sort('-created').perPage(20).list();
 * ```
 */
export class RecordQueryBuilder<T = JsonValue> {
  private _filter?: string;
  private _sort?: string;
  private _expand?: string;
  private _fields?: string;
  private _page?: number;
  private _perPage?: number;
  private _spaceId?: string;

  /** @internal Use `client.records(...)`. `path` is a thunk so refused ids surface from `list`/`getOne`. */
  constructor(
    private readonly c: CopepodCore,
    private readonly path: () => string,
  ) {}

  /** Set the filter expression. */
  filter(filter: string): this {
    this._filter = filter;
    return this;
  }

  /** Set the sort expression. */
  sort(sort: string): this {
    this._sort = sort;
    return this;
  }

  /** Set the expand expression for relation fields. */
  expand(expand: string): this {
    this._expand = expand;
    return this;
  }

  /** Set which fields to return. */
  fields(fields: string): this {
    this._fields = fields;
    return this;
  }

  /** Set the page number. */
  page(page: number): this {
    this._page = page;
    return this;
  }

  /** Set the number of items per page. */
  perPage(perPage: number): this {
    this._perPage = perPage;
    return this;
  }

  /**
   * Read a space-scoped collection: sends `X-Space-Id` with the list or get
   * call. Without it the server answers 400 `space_required`.
   */
  space(spaceId: string): this {
    this._spaceId = spaceId;
    return this;
  }

  /** The query parameters, in the order the server documents them. */
  buildQuery(): Array<[string, string]> {
    const out: Array<[string, string]> = [];
    if (this._filter !== undefined) out.push(['filter', this._filter]);
    if (this._sort !== undefined) out.push(['sort', this._sort]);
    if (this._expand !== undefined) out.push(['expand', this._expand]);
    if (this._fields !== undefined) out.push(['fields', this._fields]);
    if (this._page !== undefined) out.push(['page', String(this._page)]);
    if (this._perPage !== undefined) out.push(['per_page', String(this._perPage)]);
    return out;
  }

  private headers(): Record<string, string> | undefined {
    if (this._spaceId === undefined) return undefined;
    validateId('space_id', this._spaceId);
    return { [SPACE_ID_HEADER]: this._spaceId };
  }

  /** Execute the query and return a page of records. */
  async list(signal?: AbortSignal): Promise<ListResult<T>> {
    const path = this.path();
    const headers = this.headers();
    return this.c.json({ method: 'GET', path, query: this.buildQuery(), headers, signal });
  }

  /** Get one record by id. */
  async getOne(id: string, signal?: AbortSignal): Promise<T> {
    const path = `${this.path()}/${seg('record id', id)}`;
    const headers = this.headers();
    return this.c.json({ method: 'GET', path, query: this.buildQuery(), headers, signal });
  }
}
