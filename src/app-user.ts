// The app-user layer of the Dart SDK (`CopepodAuth`, `CopepodCollection`,
// `Filter`), for browsers and static sites: one app, one auth collection,
// set on the client (`orgId`, `appId`, `authCollection`).
import type { CopepodCore, RequestSpec } from './core/client.js';
import { CopepodError, MFA_REQUIRED_CODE } from './core/errors.js';
import { isJsonObject, type JsonObject, type JsonValue } from './core/json.js';
import { seg, validateSegment } from './core/path.js';
import { SPACE_ID_HEADER } from './core/query.js';
import { expiryOf, type Session } from './core/session.js';
import { validateId, validateLocale } from './core/validate.js';
import type { AccountErased, AppRegisterResponse, MfaEnrollResponse } from './models/index.js';

// ------------------------------------------------------------------ Filter

/**
 * Builder for record filter expressions. Every value goes through
 * {@link Filter.escape}, so caller data cannot inject operators; for anything
 * else use {@link Filter.raw}. Copepod refuses a filter over
 * {@link Filter.maxLength} bytes or 256 terms, so split long OR lists with
 * {@link Filter.chunks}.
 */
export const Filter = {
  /** Longest filter Copepod accepts, in bytes. */
  maxLength: 4096,
  /** `field = value` */
  eq: (field: string, value: FilterValue): string => `${field} = ${Filter.escape(value)}`,
  /** `field != value` */
  ne: (field: string, value: FilterValue): string => `${field} != ${Filter.escape(value)}`,
  /** `field > value` */
  gt: (field: string, value: FilterValue): string => `${field} > ${Filter.escape(value)}`,
  /** `field >= value` */
  gte: (field: string, value: FilterValue): string => `${field} >= ${Filter.escape(value)}`,
  /** `field < value` */
  lt: (field: string, value: FilterValue): string => `${field} < ${Filter.escape(value)}`,
  /** `field <= value` */
  lte: (field: string, value: FilterValue): string => `${field} <= ${Filter.escape(value)}`,
  /**
   * Membership of `value` in a JSON array field: `=` becomes `?=`, `!=`
   * becomes `?!=`. On a plain text field use {@link Filter.inList}.
   */
  has(field: string, op: '=' | '!=', value: FilterValue): string {
    if (op !== '=' && op !== '!=') throw CopepodError.invalidArgument('Copepod has only ?= and ?!=');
    return `${field} ?${op} ${Filter.escape(value)}`;
  },
  /** Any of the values, as a parenthesised OR over `field = value`. */
  inList: (field: string, values: readonly FilterValue[]): string => Filter.anyOf(values.map((v) => Filter.eq(field, v))),
  /** ANDs the non-empty parts, in parentheses so it composes. */
  allOf: (parts: readonly string[]): string => join(parts, '&&'),
  /** ORs the non-empty parts, in parentheses. */
  anyOf: (parts: readonly string[]): string => join(parts, '||'),
  /** An expression passed through unchanged; the caller escapes its values. */
  raw: (expression: string): string => expression,
  /** Split `values` so an `inList` over each part stays inside the filter limits. */
  *chunks<T>(values: Iterable<T>, size = 40): Generator<T[]> {
    const all = [...values];
    for (let i = 0; i < all.length; i += size) yield all.slice(i, i + size);
  },
  /**
   * Escape a value. The lexer takes the character after a backslash
   * literally, so only quote and backslash are escaped; numbers must be plain
   * digits (no exponent).
   */
  escape(value: FilterValue): string {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'number') {
      const text = String(value);
      if (!/^-?\d+(\.\d+)?$/.test(text)) throw CopepodError.invalidArgument(`not a plain number: ${text}`);
      return text;
    }
    if (value instanceof Date) return Filter.escape(value.toISOString());
    if (typeof value === 'string') return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    throw CopepodError.invalidArgument(`unsupported filter value type ${typeof value}`);
  },
};

/** A value {@link Filter} can escape. */
export type FilterValue = string | number | boolean | Date | null | undefined;

function join(parts: readonly string[], op: string): string {
  const kept = parts.filter((p) => p !== '');
  return kept.length ? `(${kept.join(` ${op} `)})` : '';
}

// ------------------------------------------------------------------ records

/** One page of a record list. */
export interface RecordList<T = JsonObject> {
  items: T[];
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number | null;
}

/**
 * The record's revision for `If-Match`: the value of the collection's
 * `options.revision_field`. Numbers arrive as `3.0` and go back as `3`.
 */
export function revisionOf(record: JsonObject, field = 'revision'): string | null {
  const v = record[field];
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' && Number.isInteger(v)) return String(v);
  return typeof v === 'string' ? v : JSON.stringify(v);
}

/** A Copepod bool field: `1`, `1.0` or `true`. */
export const asBool = (value: unknown): boolean => value === true || (typeof value === 'number' && value !== 0);

/** A Copepod number field as an integer, or `orElse`. */
export const asInt = (value: unknown, orElse = 0): number => (typeof value === 'number' ? Math.trunc(value) : orElse);

/** Options of a list call. `filter` is a {@link Filter} expression. */
export interface ListOptions {
  filter?: string;
  /** Sort fields, `-` prefix for descending (`['-created', 'id']`). */
  sort?: readonly string[];
  page?: number;
  /** Capped at {@link CopepodCollection.maxPerPage}. */
  perPage?: number;
  fields?: readonly string[];
  expand?: readonly string[];
  /** The Space of a space-scoped collection (`X-Space-Id`). */
  space?: string;
  signal?: AbortSignal;
}

function appPath(c: CopepodCore, ...segments: string[]): string {
  if (!c.orgId || !c.appId) {
    throw CopepodError.state('Set orgId and appId on the client (or use client.withDefaults) for app-user calls');
  }
  return [`api/platform/orgs/${seg('org_id', c.orgId)}/apps/${seg('app_id', c.appId)}`, ...segments.map((s) => seg('segment', s))].join('/');
}

function spaceHeader(space: string | undefined): Record<string, string> | undefined {
  if (space === undefined) return undefined;
  validateId('space_id', space);
  return { [SPACE_ID_HEADER]: space };
}

/** CRUD and list helpers for one collection of the client's app. */
export class CopepodCollection<T extends JsonObject = JsonObject> {
  /** The most records one page may hold. */
  static readonly maxPerPage = 500;

  constructor(
    private readonly c: CopepodCore,
    readonly name: string,
  ) {}

  /** Create a record and return it as stored. `data` may carry its own `id`. */
  create(data: Partial<T> | JsonObject, options: { space?: string } = {}): Promise<T> {
    return this.c.json({ method: 'POST', path: appPath(this.c, 'records', this.name), json: data, headers: spaceHeader(options.space) });
  }

  /** One record by id; 404 when missing or hidden by the view rule. */
  get(id: string, options: Omit<ListOptions, 'page' | 'perPage'> = {}): Promise<T> {
    return this.c.json({
      method: 'GET',
      path: appPath(this.c, 'records', this.name, id),
      query: query(options),
      headers: spaceHeader(options.space),
      signal: options.signal,
    });
  }

  /** One page of records. */
  async list(options: ListOptions = {}): Promise<RecordList<T>> {
    const body = await this.c.json<JsonValue>({
      method: 'GET',
      path: appPath(this.c, 'records', this.name),
      query: query(options),
      headers: spaceHeader(options.space),
      signal: options.signal,
    });
    return parseList<T>(body);
  }

  /** The first record matching `filter`, or null. */
  async first(filter: string, options: { sort?: readonly string[]; space?: string } = {}): Promise<T | null> {
    const page = await this.list({ ...options, filter, page: 1, perPage: 1 });
    return page.items[0] ?? null;
  }

  /** How many records match `filter` (the list answer's `total_items`). */
  async count(filter?: string, options: { space?: string } = {}): Promise<number> {
    return (await this.list({ ...options, filter, page: 1, perPage: 1, fields: ['id'] })).totalItems;
  }

  /** Full-text search. */
  async search(q: string, options: { page?: number; perPage?: number; space?: string; signal?: AbortSignal } = {}): Promise<RecordList<T>> {
    const body = await this.c.json<JsonValue>({
      method: 'GET',
      path: appPath(this.c, 'records', this.name, 'search'),
      query: [['q', q], ...query({ page: options.page, perPage: options.perPage })],
      headers: spaceHeader(options.space),
      signal: options.signal,
    });
    return parseList<T>(body);
  }

  /**
   * Every matching record, page by page, up to `limit`. Paging is keyset (a
   * filter on the last row's `(sort field, id)`), so `sort` may name at most
   * one field besides `id`, and its values must not be null.
   */
  async *listAll(options: Omit<ListOptions, 'page'> & { limit?: number } = {}): AsyncGenerator<T> {
    const keys = (options.sort ?? []).filter((s) => !['id', '+id', '-id'].includes(s));
    if (keys.length > 1) throw CopepodError.invalidArgument('keyset paging takes one sort field besides id');
    const descending = keys.length === 1 && keys[0]!.startsWith('-');
    const key = keys.length ? keys[0]!.replace(/^[+-]/, '') : null;
    const base = options.filter ?? '';
    const limit = options.limit;
    let cursor: string | null = null;
    let yielded = 0;
    while (limit === undefined || yielded < limit) {
      const pageSize = Math.min(options.perPage ?? 100, CopepodCollection.maxPerPage);
      const requested = limit === undefined ? pageSize : Math.min(pageSize, limit - yielded);
      const fields = options.fields === undefined || key === null || options.fields.includes(key) ? options.fields : [...options.fields, key];
      const page: RecordList<T> = await this.list({
        ...options,
        filter: cursor === null ? base : Filter.allOf([base ? `(${base})` : '', cursor]),
        sort: [...(keys.length ? [keys[0]!] : []), 'id'],
        page: undefined,
        perPage: requested,
        fields,
      });
      for (const item of page.items) {
        yield item;
        yielded += 1;
      }
      if (page.items.length < requested) return;
      const last = page.items[page.items.length - 1]!;
      const lastId = last.id;
      if (typeof lastId !== 'string' || lastId === '') return;
      if (key === null) {
        cursor = Filter.gt('id', lastId);
      } else {
        const value = last[key];
        if (typeof value !== 'string' && typeof value !== 'number') {
          throw CopepodError.state(`listAll cannot page past a null "${key}"`);
        }
        cursor = Filter.anyOf([
          descending ? Filter.lt(key, value) : Filter.gt(key, value),
          Filter.allOf([Filter.eq(key, value), Filter.gt('id', lastId)]),
        ]);
      }
    }
  }

  /**
   * Update a record. With `ifMatch` (see {@link revisionOf}) Copepod refuses
   * the write with `revision_conflict` if someone else wrote first.
   */
  update(id: string, data: Partial<T> | JsonObject, options: { ifMatch?: string; space?: string } = {}): Promise<T> {
    const { ifMatch } = options;
    // eslint-disable-next-line no-control-regex
    if (ifMatch !== undefined && (ifMatch.trim() === '' || /[\u0000-\u001f\u007f]/.test(ifMatch))) {
      throw CopepodError.invalidArgument('ifMatch must be a non-empty revision');
    }
    return this.c.json({
      method: 'PATCH',
      path: appPath(this.c, 'records', this.name, id),
      json: data,
      headers: { ...spaceHeader(options.space), ...(ifMatch !== undefined ? { 'If-Match': ifMatch } : {}) },
    });
  }

  /**
   * Delete a record. `keepCollection` (platform admin or API key) resolves an
   * id that exists in two auth collections: the named one keeps it.
   */
  async delete(id: string, options: { space?: string; keepCollection?: string } = {}): Promise<void> {
    if (options.keepCollection !== undefined) validateSegment('keepCollection', options.keepCollection);
    await this.c.empty({
      method: 'DELETE',
      path: appPath(this.c, 'records', this.name, id),
      query: options.keepCollection === undefined ? undefined : [['resolve_identity_conflict', `keep:${options.keepCollection}`]],
      headers: spaceHeader(options.space),
    });
  }
}

function query(o: Omit<ListOptions, 'space' | 'signal'>): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  if (o.filter) out.push(['filter', o.filter]);
  if (o.sort?.length) out.push(['sort', o.sort.join(',')]);
  if (o.page !== undefined) out.push(['page', String(o.page)]);
  if (o.perPage !== undefined) out.push(['per_page', String(Math.min(Math.max(o.perPage, 1), CopepodCollection.maxPerPage))]);
  if (o.fields?.length) out.push(['fields', o.fields.join(',')]);
  if (o.expand?.length) out.push(['expand', o.expand.join(',')]);
  return out;
}

function parseList<T>(body: JsonValue): RecordList<T> {
  if (!isJsonObject(body) || !Array.isArray(body.items)) {
    throw new CopepodError({ kind: 'decode', message: 'Copepod list response has no items array.' });
  }
  const items = body.items;
  if (items.some((i) => !isJsonObject(i))) throw new CopepodError({ kind: 'decode', message: 'Copepod list response holds a non-object item.' });
  return {
    items: items as unknown as T[],
    page: asInt(body.page, 1),
    perPage: asInt(body.per_page, items.length),
    totalItems: asInt(body.total_items, items.length),
    totalPages: typeof body.total_pages === 'number' ? asInt(body.total_pages) : null,
  };
}

// ------------------------------------------------------------------ auth

/** Fields of a sign-up. `fields` are extra columns of the auth collection. */
export interface RegisterOptions {
  email: string;
  password: string;
  name?: string;
  billingCountry?: string;
  evidence?: JsonObject;
  /** Build with {@link CopepodAuth.marketingConsent}. */
  marketingConsent?: { consent_text: string };
  acquisition?: JsonObject;
  fields?: JsonObject;
  locale?: string;
}

/**
 * App-user sign-in for the client's app and auth collection. The session
 * goes to the client's token store, and every later call of the client
 * (records, files, AI...) carries it and refreshes it.
 */
export class CopepodAuth {
  constructor(private readonly c: CopepodCore) {}

  private path(...segments: string[]): string {
    return appPath(this.c, 'auth', this.c.authCollection, ...segments);
  }

  private scope() {
    return { kind: 'app' as const, orgId: this.c.orgId!, appId: this.c.appId!, collection: this.c.authCollection };
  }

  private open(spec: Omit<RequestSpec, 'auth' | 'allowRefresh'>): Promise<JsonObject> {
    return this.c.json<JsonObject>({ ...spec, auth: 'none', allowRefresh: false });
  }

  private async signInWith(answer: JsonObject): Promise<Session> {
    if (answer.mfa_required === true && typeof answer.mfa_token === 'string') {
      throw new CopepodError({ kind: 'auth', code: MFA_REQUIRED_CODE, message: 'A second factor is required', details: { mfa_token: answer.mfa_token } });
    }
    if (typeof answer.token !== 'string' || answer.token === '') {
      throw new CopepodError({ kind: 'decode', message: 'Copepod auth response did not include a token pair.' });
    }
    return this.c.adoptAuthResponse(answer as { token: string; refresh_token?: string | null; expires_in?: number | null }, this.scope());
  }

  /** The current session, if any. */
  get session(): Session | null {
    return this.c.currentSession;
  }

  /** True when a session is held. */
  get isSignedIn(): boolean {
    return this.c.currentSession !== null;
  }

  /** Adopt tokens obtained elsewhere (a server route, a magic link handled on the server). */
  async adoptSession(token: string, refreshToken?: string | null): Promise<void> {
    await this.c.setSession({ token, refreshToken: refreshToken ?? null, expiresAt: expiryOf(token, undefined, Date.now()), scope: this.scope() });
  }

  /** A `marketing_consent` body: the trimmed text holds 1-500 characters and no NUL. */
  static marketingConsent(consentText: string): { consent_text: string } {
    const t = consentText.trim();
    if (t === '' || Array.from(t).length > 500 || t.includes('\0')) {
      throw CopepodError.invalidArgument('consent text must contain 1-500 characters without null bytes');
    }
    return { consent_text: consentText };
  }

  /** Sign up. When the app signs new users in at once, the session is adopted. */
  async register(o: RegisterOptions): Promise<AppRegisterResponse> {
    if (o.locale !== undefined) validateLocale(o.locale);
    const answer = await this.open({
      method: 'POST',
      path: this.path('register'),
      json: {
        ...o.fields,
        email: o.email,
        password: o.password,
        name: o.name,
        billing_country: o.billingCountry,
        evidence: o.evidence,
        marketing_consent: o.marketingConsent,
        acquisition: o.acquisition,
        locale: o.locale,
      },
    });
    if (typeof answer.token === 'string' && answer.token && typeof answer.refresh_token === 'string') await this.signInWith(answer);
    return answer as unknown as AppRegisterResponse;
  }

  /** Sign in. Throws an `auth` error with `isMfaRequired` and `mfaToken` when a second factor is due. */
  async loginWithPassword(email: string, password: string): Promise<Session> {
    return this.signInWith(await this.open({ method: 'POST', path: this.path('auth-with-password'), json: { identity: email, password } }));
  }

  /** Mail a sign-in link. `linkBase` is the page that receives the token. */
  async requestMagicLink(email: string, options: { linkBase?: string; locale?: string } = {}): Promise<void> {
    if (options.locale !== undefined) validateLocale(options.locale);
    await this.open({ method: 'POST', path: this.path('magic-link'), json: withLinkBase({ email, locale: options.locale }, options.linkBase), idempotent: true });
  }

  /** Exchange a magic-link token for a session. */
  async verifyMagicLink(token: string): Promise<Session> {
    return this.signInWith(await this.open({ method: 'POST', path: this.path('magic-link', 'verify'), json: { token } }));
  }

  /** Answer an MFA challenge with a TOTP code. */
  async verifyMfa(mfaToken: string, code: string): Promise<Session> {
    return this.signInWith(await this.open({ method: 'POST', path: this.path('mfa', 'verify'), json: { mfa_token: mfaToken, code } }));
  }

  /** Answer an MFA challenge with a recovery code. */
  async mfaRecovery(mfaToken: string, recoveryCode: string): Promise<Session> {
    return this.signInWith(await this.open({ method: 'POST', path: this.path('mfa', 'recovery'), json: { mfa_token: mfaToken, recovery_code: recoveryCode } }));
  }

  /** Refresh now (the client also does this by itself). Concurrent calls share one request. */
  refresh(): Promise<Session> {
    return this.c.refreshSession();
  }

  /** Forget the session on this device. */
  signOut(): Promise<void> {
    return this.c.clearSession();
  }

  /** The signed-in user's record, or just `{ id }` when the view rule hides it. */
  async me(): Promise<JsonObject> {
    const id = await this.userId();
    try {
      return await this.c.get<JsonObject>(appPath(this.c, 'records', this.c.authCollection, id));
    } catch (e) {
      if (e instanceof CopepodError && (e.isForbidden || e.isNotFound)) return { id };
      throw e;
    }
  }

  /** The signed-in user's id. */
  async userId(): Promise<string> {
    const id = (await this.meFeatures()).user_id;
    if (typeof id !== 'string' || id === '') throw new CopepodError({ kind: 'decode', message: 'me/features did not name a user.' });
    return id;
  }

  /** The features of the user's plan. */
  meFeatures(): Promise<JsonObject> {
    return this.c.get(this.path('me', 'features'));
  }

  /** The user's plan. */
  mePlan(): Promise<JsonObject> {
    return this.c.get(this.path('me', 'plan'));
  }

  async requestEmailVerification(email: string, options: { linkBase?: string; locale?: string } = {}): Promise<void> {
    if (options.locale !== undefined) validateLocale(options.locale);
    await this.open({ method: 'POST', path: this.path('request-verification'), json: withLinkBase({ email, locale: options.locale }, options.linkBase), idempotent: true });
  }

  async confirmEmailVerification(token: string): Promise<void> {
    await this.open({ method: 'POST', path: this.path('confirm-verification'), json: { token } });
  }

  async requestPasswordReset(email: string, options: { linkBase?: string; locale?: string } = {}): Promise<void> {
    if (options.locale !== undefined) validateLocale(options.locale);
    await this.open({ method: 'POST', path: this.path('request-password-reset'), json: withLinkBase({ email, locale: options.locale }, options.linkBase), idempotent: true });
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    await this.open({ method: 'POST', path: this.path('confirm-password-reset'), json: { token, password: newPassword } });
  }

  async requestEmailChange(newEmail: string, options: { locale?: string } = {}): Promise<void> {
    if (options.locale !== undefined) validateLocale(options.locale);
    await this.c.json({ method: 'POST', path: this.path('request-email-change'), json: { newEmail, new_email: newEmail, locale: options.locale } });
  }

  async confirmEmailChange(token: string): Promise<void> {
    await this.open({ method: 'POST', path: this.path('confirm-email-change'), json: { token } });
  }

  /** Change the user's own settings (today: `locale`). */
  updateMe(options: { locale?: string }): Promise<JsonObject> {
    if (options.locale !== undefined) validateLocale(options.locale);
    return this.c.patch(this.path('me'), { locale: options.locale });
  }

  mfaEnroll(): Promise<MfaEnrollResponse> {
    return this.c.json({ method: 'POST', path: this.path('mfa', 'enroll') });
  }

  async mfaConfirmEnroll(code: string): Promise<void> {
    await this.c.json({ method: 'POST', path: this.path('mfa', 'confirm-enroll'), json: { code } });
  }

  async mfaDisable(code: string): Promise<void> {
    await this.c.json({ method: 'POST', path: this.path('mfa', 'disable'), json: { code } });
  }

  /** Set another user's password (an org admin, or server mode). */
  adminSetPassword(userId: string, password: string): Promise<JsonObject> {
    return this.c.post(appPath(this.c, 'auth', this.c.authCollection, userId, 'set-password'), { password });
  }

  /** Erase the account named by an erasure token (from the erasure email). */
  async eraseAccount(erasureToken: string): Promise<AccountErased> {
    if (erasureToken.trim() === '') throw CopepodError.invalidArgument('erasure_token is required');
    return (await this.open({ method: 'POST', path: this.path('erase'), json: { erasure_token: erasureToken, confirm: true } })) as unknown as AccountErased;
  }
}

function withLinkBase(body: JsonObject, linkBase: string | undefined): JsonObject {
  const b = linkBase?.trim() ?? '';
  return b ? { ...body, link_base: b } : body;
}
