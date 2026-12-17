// An in-process Copepod for tests and local development, ported from the Dart
// SDK's FakeCopepod. It answers the app-user and record routes the SDK uses,
// with the paths, bodies, status codes, error shapes and SQLite type
// conversions of the real server. Everything stays in memory; it opens no
// socket and must not back a deployment.
import { FakeFilterError, FakeIdent, fakeComparisons, matchesFakeFilter, parseFakeFilter, type FakeNode } from './fake-filter.js';
import { FakeContent } from './fake-content.js';
import { empty, Fail, json, type FakeRow } from './fake-http.js';

type Row = FakeRow;

/** A field of a collection definition. */
export interface FakeField {
  name: string;
  type: string;
  required?: boolean;
  unique?: boolean;
}

/** A collection definition, as the body of `POST .../collections`. */
export interface FakeCollectionDefinition {
  name: string;
  type?: 'base' | 'auth';
  shard_target?: 'app' | 'user';
  schema?: FakeField[];
  rules?: {
    list?: string | null;
    view?: string | null;
    create?: string | null;
    update?: string | null;
    delete?: string | null;
    field_permissions?: { readonly_fields?: string[]; hidden_fields?: string[] };
  };
  options?: { revision_field?: string };
}

type RuleKind = 'list' | 'view' | 'create' | 'update' | 'delete';

class Collection {
  readonly name: string;
  readonly isAuth: boolean;
  readonly userSharded: boolean;
  readonly fields = new Map<string, FakeField>();
  readonly rules: NonNullable<FakeCollectionDefinition['rules']>;
  readonly revisionField: string | undefined;
  /** shard key ('' for the app shard) -> id -> row */
  readonly shards = new Map<string, Map<string, Row>>();
  readonly columns: Set<string>;

  constructor(def: FakeCollectionDefinition) {
    this.name = def.name;
    this.isAuth = def.type === 'auth';
    this.userSharded = def.shard_target === 'user';
    for (const f of def.schema ?? []) {
      if (typeof f.type !== 'string') throw new Error(`${def.name}.${f.name}: field needs a "type"`);
      this.fields.set(f.name, f);
    }
    this.rules = def.rules ?? {};
    this.revisionField = def.options?.revision_field;
    if (this.revisionField !== undefined && this.fields.get(this.revisionField)?.type !== 'number') {
      throw new Error(`${def.name}: revision_field must be a number field`);
    }
    // copepod-db/src/schema.rs:12-37
    this.columns = new Set([
      'id',
      ...(this.isAuth ? ['email', 'password_hash', 'name', 'verified', 'token_key', 'totp_secret', 'totp_enabled', 'totp_recovery'] : []),
      ...this.fields.keys(),
      'created',
      'updated',
    ]);
  }

  shard(key: string): Map<string, Row> {
    let s = this.shards.get(key);
    if (!s) {
      s = new Map();
      this.shards.set(key, s);
    }
    return s;
  }

  permissions(kind: 'readonly_fields' | 'hidden_fields'): string[] {
    return this.rules.field_permissions?.[kind] ?? [];
  }
}

interface Caller {
  /** An API key: rules do not apply (middleware/api_key.rs:151). */
  admin: boolean;
  userId: string | null;
  email: string | null;
}

interface Family {
  current: string;
  previous: string | null;
  successor: string | null;
  rotatedAt: number | null;
  dead: boolean;
  userId: string;
}

export interface FakeCopepodOptions {
  orgId?: string;
  appId?: string;
  /** API keys and their scopes. Default `{ 'server-key': ['records:*'] }`. */
  apiKeys?: Record<string, string[]>;
  /** Wall clock in epoch ms. */
  now?: () => number;
  /** The access token's lifetime in ms (Copepod's default: 15 minutes). */
  accessLifetimeMs?: number;
}

/**
 * An in-memory Copepod. Pass {@link FakeCopepod.fetch} as the client's
 * `fetch` option:
 *
 * ```ts
 * const server = new FakeCopepod();
 * server.addCollection({ name: 'users', type: 'auth' });
 * server.addCollection({ name: 'posts', schema: [{ name: 'title', type: 'text' }], rules: { list: '', view: '' } });
 * const client = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', fetch: server.fetch });
 * ```
 */
export class FakeCopepod {
  readonly orgId: string;
  readonly appId: string;
  readonly apiKeys: Record<string, string[]>;
  now: () => number;
  accessLifetimeMs: number;

  /** Called before every request; an answer replaces the server's. Throwing looks like a dead connection. */
  intercept?: (request: Request) => Promise<Response | null | undefined> | Response | null | undefined;

  /** Content types, entries and media (the `/content/` routes). */
  readonly content: FakeContent;

  /** Every request received, as `METHOD path`. */
  readonly log: string[] = [];
  /** The newest magic-link token mailed to each address. */
  readonly magicLinks = new Map<string, string>();
  /** The `link_base` of the newest mail request for each address that sent one. */
  readonly mailLinkBases = new Map<string, string>();

  private readonly collections = new Map<string, Collection>();
  private readonly access = new Map<string, { userId: string; expires: number }>();
  private families: Family[] = [];
  private readonly linkUsers = new Map<string, { userId: string; expires: number }>();
  private seed = 7;

  constructor(options: FakeCopepodOptions = {}) {
    this.orgId = options.orgId ?? 'org1';
    this.appId = options.appId ?? 'app1';
    this.apiKeys = options.apiKeys ?? { 'server-key': ['records:*'] };
    this.now = options.now ?? Date.now;
    this.accessLifetimeMs = options.accessLifetimeMs ?? 15 * 60_000;
    this.content = new FakeContent(() => this.now(), this.orgId, this.appId);
  }

  /** Create a collection from a `POST .../collections` body. */
  addCollection(definition: FakeCollectionDefinition): void {
    const c = new Collection(definition);
    this.collections.set(c.name, c);
  }

  get collectionNames(): string[] {
    return [...this.collections.keys()];
  }

  /** The stored rows of a collection, over all its shards. */
  rows(collection: string): Row[] {
    const c = this.collections.get(collection);
    if (!c) throw new Error(`no collection ${collection}`);
    return [...c.shards.values()].flatMap((s) => [...s.values()].map((r) => ({ ...r })));
  }

  /** The users that have a shard of their own. */
  get userShards(): Set<string> {
    const out = new Set<string>();
    for (const c of this.collections.values()) if (c.userSharded) for (const k of c.shards.keys()) out.add(k);
    return out;
  }

  /** Create a user and a session without any mail. */
  signIn(email: string, id?: string): { id: string; token: string; refreshToken: string } {
    const userId = this.userByEmail(email) ?? this.createUser(email, id);
    const [token, refreshToken] = this.issue(userId);
    return { id: userId, token, refreshToken };
  }

  /** End an access token early, as an expiry would. */
  expire(token: string): void {
    this.access.delete(token);
  }

  /** What an org admin's `DELETE .../app-users/{id}` leaves: no account, no sessions, no user shard. */
  eraseAppUser(userId: string): void {
    this.users.shard('').delete(userId);
    for (const [t, s] of this.access) if (s.userId === userId) this.access.delete(t);
    this.families = this.families.filter((f) => f.userId !== userId);
    for (const c of this.collections.values()) if (c.userSharded) c.shards.delete(userId);
  }

  /** A `fetch` that talks to this server. */
  readonly fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    this.log.push(`${request.method} ${url.pathname}`);
    const replaced = await this.intercept?.(request.clone());
    if (replaced) return replaced;
    try {
      return await this.route(request, url);
    } catch (e) {
      if (e instanceof Fail) return e.toResponse();
      if (e instanceof FakeFilterError) return new Fail(400, `query error: ${e.message}`).toResponse();
      throw e;
    }
  };

  private async route(request: Request, url: URL): Promise<Response> {
    const s = url.pathname
      .split('/')
      .filter((p) => p !== '')
      .map(decodeURIComponent);
    // The two routes of a person invited to write: signed in, outside any app (T70).
    if (s.length === 5 && s[0] === 'api' && s[1] === 'platform' && s[2] === 'content-invites' && s[4] === 'accept' && request.method === 'POST') {
      const userId = this.bearer(request);
      const email = String(this.user(userId)!.email);
      return this.content.people.accept(s[3]!, { id: userId, email, name: email });
    }
    if (s.length === 4 && s.join('/') === 'api/platform/me/content-apps' && request.method === 'GET') {
      return this.content.people.appsOf(this.bearer(request));
    }
    // /api/platform/orgs/{org}/apps/{app}/... (router/collections_records.rs)
    if (s.length < 8 || s[0] !== 'api' || s[1] !== 'platform' || s[2] !== 'orgs' || s[4] !== 'apps') return empty(404);
    if (s[3] !== this.orgId || s[5] !== this.appId) throw new Fail(404, 'app not found in this org');
    const rest = s.slice(6);
    const m = request.method;
    if (rest[0] === 'auth' && rest.length >= 3) return this.auth(request, rest);
    if (rest[0] === 'content') {
      const key = request.headers.get('x-api-key');
      if (key !== null && !(key in this.apiKeys)) throw new Fail(401, 'unauthorized');
      return this.content.route(request, rest, url, { scope: (scope) => this.scope(request, scope), isKey: key !== null });
    }
    if (rest[0] === 'records') {
      const caller = this.caller(request);
      const c = this.collections.get(rest[1]!);
      if (!c) throw new Fail(404, `collection '${rest[1]}' not found`);
      if (caller.userId !== null && c.userSharded && !/^[A-Za-z0-9_-]{1,128}$/.test(caller.userId)) {
        throw new Fail(400, "user id must be 1-128 characters of A-Z, a-z, 0-9, '_' or '-'", 'invalid_user_id');
      }
      switch (`${m} ${rest.length}`) {
        case 'GET 2':
          this.scope(request, 'records:read');
          return this.list(url, c, caller);
        case 'POST 2':
          this.scope(request, 'records:write');
          return this.create(request, c, caller);
        case 'GET 3':
          this.scope(request, 'records:read');
          return json(200, this.visible(c, caller, this.find(c, caller, rest[2]!, 'view')));
        case 'PATCH 3':
          this.scope(request, 'records:write');
          return this.update(request, c, caller, rest[2]!);
        case 'DELETE 3': {
          this.scope(request, 'records:write');
          const row = this.find(c, caller, rest[2]!, 'delete');
          c.shard(this.shardKey(c, caller)).delete(row.id as string);
          return json(200, { deleted: true }); // handlers/records.rs:491
        }
      }
      return empty(405);
    }
    return empty(404);
  }

  // --- callers --------------------------------------------------------------

  private caller(request: Request): Caller {
    const key = request.headers.get('x-api-key');
    if (key !== null) {
      if (!(key in this.apiKeys)) throw new Fail(401, 'unauthorized');
      return { admin: true, userId: request.headers.get('x-user-id'), email: null };
    }
    const userId = this.bearer(request);
    return { admin: false, userId, email: String(this.user(userId)!.email) };
  }

  private scope(request: Request, scope: string): void {
    const key = request.headers.get('x-api-key');
    if (key === null) return;
    const scopes = this.apiKeys[key]!;
    if (!scopes.includes('*') && !scopes.includes(scope) && !scopes.includes(`${scope.split(':')[0]}:*`)) {
      throw new Fail(403, `API key scope '${scope}' required`);
    }
  }

  private bearer(request: Request): string {
    const header = request.headers.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const session = this.access.get(token);
    if (!session || !(session.expires > this.now()) || !this.user(session.userId)) throw new Fail(401, 'unauthorized');
    return session.userId;
  }

  private authCollection(name: string): Collection {
    const c = this.collections.get(name);
    if (!c) throw new Fail(404, `collection '${name}' not found`);
    if (!c.isAuth) throw new Fail(400, 'collection is not an auth collection');
    return c;
  }

  private get users(): Collection {
    for (const c of this.collections.values()) if (c.isAuth) return c;
    throw new Error('FakeCopepod needs an auth collection: addCollection({ name: "users", type: "auth" })');
  }

  private user(id: string): Row | undefined {
    return this.users.shard('').get(id);
  }

  private noteLinkBase(email: string, body: Row): void {
    if (typeof body.link_base === 'string') this.mailLinkBases.set(email.trim().toLowerCase(), body.link_base);
  }

  private userByEmail(email: string): string | null {
    for (const row of this.users.shard('').values()) {
      if (String(row.email).toLowerCase() === email.toLowerCase()) return row.id as string;
    }
    return null;
  }

  private createUser(email: string, id?: string, password = ''): string {
    const now = this.stamp();
    const userId = id ?? this.newId();
    this.users.shard('').set(userId, {
      id: userId,
      email,
      password_hash: password,
      name: '',
      verified: 1,
      token_key: '',
      totp_secret: '',
      totp_enabled: 0,
      totp_recovery: '',
      created: now,
      updated: now,
    });
    return userId;
  }

  private issue(userId: string): [string, string] {
    const token = `access-${this.newId()}`;
    const refresh = `refresh-${this.newId()}`;
    this.access.set(token, { userId, expires: this.now() + this.accessLifetimeMs });
    this.families.push({ current: refresh, previous: null, successor: null, rotatedAt: null, dead: false, userId });
    return [token, refresh];
  }

  // --- auth -----------------------------------------------------------------

  private async auth(request: Request, rest: string[]): Promise<Response> {
    const c = this.authCollection(rest[1]!);
    const action = rest.slice(2).join('/');
    const m = request.method;
    if (m === 'GET' && action === 'me/features') {
      // copepod-api-billing/src/handlers/features.rs:175
      return json(200, { user_id: this.bearer(request), app_id: this.appId, features: {} });
    }
    if (m !== 'POST') return empty(405);
    const body = await this.body(request);
    const field = (name: string): string => {
      const v = body[name];
      if (typeof v !== 'string') throw new Fail(422, `missing field \`${name}\``);
      return v;
    };
    const session = (userId: string, key = 'record'): Row => {
      const [token, refresh] = this.issue(userId);
      return { token, refresh_token: refresh, [key]: this.redact(c, this.user(userId)!) };
    };
    switch (action) {
      case 'register': {
        const email = field('email');
        const password = field('password');
        if (password.length < 8) throw new Fail(400, 'password must be at least 8 characters');
        if (this.userByEmail(email) !== null) throw new Fail(409, 'email already registered');
        const id = this.createUser(email, undefined, password);
        return json(200, { ...session(id), trial: null });
      }
      case 'auth-with-password': {
        const id = this.userByEmail(field('identity'));
        const password = field('password');
        if (id === null || this.user(id)!.password_hash !== password) throw new Fail(400, 'invalid credentials'); // app_auth.rs:165
        return json(200, session(id));
      }
      case 'magic-link': {
        const email = field('email').trim().toLowerCase();
        if (!email.includes('@')) throw new Fail(400, 'invalid email');
        const id = this.userByEmail(email) ?? this.createUser(email);
        const token = `link-${this.newId()}`;
        this.magicLinks.set(email, token);
        this.noteLinkBase(email, body);
        this.linkUsers.set(token, { userId: id, expires: this.now() + 15 * 60_000 });
        return json(200, { message: 'magic link sent' });
      }
      case 'magic-link/verify': {
        const t = field('token');
        const link = this.linkUsers.get(t);
        this.linkUsers.delete(t);
        if (!link || !(link.expires > this.now())) throw new Fail(400, 'invalid or expired magic link');
        return json(200, session(link.userId, 'user'));
      }
      case 'auth-refresh':
        return this.refresh(c, field('refresh_token'));
      case 'request-verification':
        if (this.userByEmail(field('email')) === null) throw new Fail(404, 'user not found');
        this.noteLinkBase(field('email'), body);
        return json(200, { message: 'verification email sent' });
      case 'request-password-reset':
        this.noteLinkBase(field('email'), body);
        return json(200, { message: 'if an account with that email exists, a reset link has been sent' });
      case 'request-email-change':
        this.bearer(request);
        field('newEmail'); // app_auth_verify.rs:97
        return json(200, { message: 'confirmation email sent to new address' });
      case 'confirm-verification':
      case 'confirm-password-reset':
      case 'confirm-email-change':
        field('token');
        throw new Fail(400, 'invalid or expired token');
    }
    return empty(404);
  }

  /** Rotation with a 10 s window (api-integration-reference.md:1204). */
  private refresh(c: Collection, token: string): Response {
    for (const f of this.families) {
      if (f.dead) continue;
      if (f.current === token) {
        const next = `refresh-${this.newId()}`;
        f.previous = token;
        f.current = next;
        f.successor = next;
        f.rotatedAt = this.now();
      } else if (f.previous !== token) {
        continue;
      } else if (this.now() - f.rotatedAt! > 10_000) {
        f.dead = true;
        break;
      }
      const access = `access-${this.newId()}`;
      this.access.set(access, { userId: f.userId, expires: this.now() + this.accessLifetimeMs });
      return json(200, { token: access, refresh_token: f.successor, record: this.redact(c, this.user(f.userId)!) });
    }
    throw new Fail(401, 'unauthorized');
  }

  // --- records --------------------------------------------------------------

  private shardKey(c: Collection, caller: Caller): string {
    if (!c.userSharded) return '';
    if (caller.userId === null) throw new Fail(400, 'user_id is required to access a user-sharded collection');
    return caller.userId;
  }

  /** The materialised rule, or null when nothing restricts the caller. */
  private rule(c: Collection, caller: Caller, kind: RuleKind): FakeNode | null {
    if (caller.admin) return null;
    const rule = c.rules[kind];
    if (rule === null || rule === undefined) throw new Fail(403, 'operation not allowed');
    if (rule.trim() === '') return null;
    const quote = (v: string | null) => `'${(v ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    return parseFakeFilter(rule.replaceAll('@request.auth.id', quote(caller.userId)).replaceAll('@request.auth.email', quote(caller.email)));
  }

  private matches(node: FakeNode | null, row: Row): boolean {
    return node === null || matchesFakeFilter(node, row);
  }

  private find(c: Collection, caller: Caller, id: string, rule: 'view' | 'update' | 'delete'): Row {
    const node = this.rule(c, caller, rule);
    const row = c.shard(this.shardKey(c, caller)).get(id);
    if (!row || !this.matches(node, row)) throw new Fail(404, 'record not found'); // records/rules.rs:163
    return row;
  }

  private list(url: URL, c: Collection, caller: Caller): Response {
    const q = url.searchParams;
    const param = (name: string, fallback: number): number => {
      const raw = q.get(name);
      if (raw === null) return fallback;
      if (!/^\d+$/.test(raw)) throw new Fail(400, 'invalid query parameters');
      return Number(raw);
    };
    const page = Math.max(1, param('page', 1));
    const perPage = Math.min(Math.max(param('per_page', 20), 1), 500); // extractors.rs:34
    const rule = this.rule(c, caller, 'list');
    let client: FakeNode | null = null;
    const filter = q.get('filter') ?? '';
    if (filter.trim() !== '') {
      try {
        client = parseFakeFilter(filter);
      } catch (e) {
        if (e instanceof FakeFilterError) throw new Fail(400, `invalid filter: ${e.message}`);
        throw e;
      }
      for (const cmp of fakeComparisons(client)) {
        if (cmp.field.startsWith('@') || (cmp.value instanceof FakeIdent && cmp.value.name.startsWith('@'))) {
          throw new Fail(400, 'filter may not use @space or @request terms');
        }
        if (!c.columns.has(cmp.field)) throw new Fail(400, `query error: no such column: ${cmp.field}`);
      }
    }
    const source: Row[] =
      c.userSharded && caller.admin && caller.userId === null
        ? [...c.shards.values()].flatMap((s) => [...s.values()])
        : [...c.shard(this.shardKey(c, caller)).values()];
    const rows = source.filter((row) => this.matches(rule, row) && this.matches(client, row));
    const keys = (q.get('sort') ?? '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    for (const k of keys) if (!c.columns.has(k.replace(/^[+-]/, ''))) throw new Fail(400, `query error: no such column: ${k}`);
    if (keys.length) {
      rows.sort((a, b) => {
        for (const k of keys) {
          const name = k.replace(/^[+-]/, '');
          const cmp = order(a[name], b[name]);
          if (cmp !== 0) return k.startsWith('-') ? -cmp : cmp;
        }
        return 0;
      });
    }
    const fields = (q.get('fields') ?? '')
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
    for (const f of fields) if (!c.columns.has(f)) throw new Fail(400, `query error: no such column: ${f}`);
    const items = rows
      .slice((page - 1) * perPage, page * perPage)
      .map((row) => (fields.length ? Object.fromEntries(['id', ...fields].map((f) => [f, row[f]])) : row));
    return json(200, {
      items: items.map((row) => this.visible(c, caller, row)),
      page,
      per_page: perPage,
      total_items: rows.length,
      total_pages: Math.ceil(rows.length / perPage),
    });
  }

  private async body(request: Request): Promise<Row> {
    let decoded: unknown;
    try {
      decoded = JSON.parse(await request.text());
    } catch {
      throw new Fail(400, 'invalid JSON');
    }
    if (typeof decoded !== 'object' || decoded === null || Array.isArray(decoded)) throw new Fail(400, 'request body must be a JSON object');
    return decoded as Row;
  }

  /** Fields compared by `=` with the caller's id or email in any rule (records/ownership.rs:26). */
  private owners(c: Collection): Map<string, string> {
    const out = new Map<string, string>();
    for (const kind of ['list', 'view', 'create', 'update', 'delete'] as const) {
      const r = c.rules[kind];
      if (typeof r !== 'string' || r === '') continue;
      for (const cmp of fakeComparisons(parseFakeFilter(r))) {
        if (
          cmp.op === '=' &&
          cmp.value instanceof FakeIdent &&
          cmp.field !== 'id' &&
          (cmp.value.name === '@request.auth.id' || cmp.value.name === '@request.auth.email')
        ) {
          out.set(cmp.field, cmp.value.name);
        }
      }
    }
    return out;
  }

  private async create(request: Request, c: Collection, caller: Caller): Promise<Response> {
    const data = this.writable(c, caller, await this.body(request));
    const id = data.id;
    for (const [field, source] of this.owners(c)) {
      let expected: string | null;
      if (!caller.admin) expected = source === '@request.auth.id' ? caller.userId : caller.email;
      else expected = c.userSharded && source === '@request.auth.id' ? caller.userId : null;
      if (expected === null) continue;
      if (field in data && data[field] !== expected) {
        throw new Fail(422, `field '${field}' must be your own user id`, 'owner_mismatch', { field });
      }
      data[field] = expected;
    }
    const rule = this.rule(c, caller, 'create');
    if (rule !== null) {
      const probe = Object.fromEntries([...c.columns].map((k) => [k, data[k] ?? null]));
      if (!matchesFakeFilter(rule, probe)) throw new Fail(403, 'create rule rejected record');
    }
    const now = this.stamp();
    const row: Row = Object.fromEntries([...c.columns].map((name) => [name, this.defaultOf(c, name)]));
    for (const [k, v] of Object.entries(data)) row[k] = this.store(c, k, v);
    row.id = typeof id === 'string' ? id : this.newId();
    row.created = now;
    row.updated = now;
    const shard = c.shard(this.shardKey(c, caller));
    // records/insert.rs:30: every insert failure is 400 "insert error: ..."
    if (shard.has(row.id as string)) throw new Fail(400, `insert error: insert failed: UNIQUE constraint failed: ${c.name}.id`);
    this.constraints(c, shard, row, (m) => new Fail(400, `insert error: insert failed: ${m}`));
    shard.set(row.id as string, row);
    return json(200, this.visible(c, caller, row));
  }

  private async update(request: Request, c: Collection, caller: Caller, id: string): Promise<Response> {
    const stored = this.find(c, caller, id, 'update');
    const data = this.writable(c, caller, await this.body(request));
    for (const k of ['id', 'created', 'updated']) delete data[k];
    for (const field of this.owners(c).keys()) {
      if (field in data && data[field] !== stored[field] && !caller.admin) {
        throw new Fail(422, `field '${field}' cannot be changed`, 'immutable_field', { field });
      }
    }
    const ifMatch = request.headers.get('if-match');
    const rev = c.revisionField;
    if (ifMatch !== null) {
      if (rev === undefined) {
        throw new Fail(400, `collection '${c.name}' does not declare a revision_field, so If-Match cannot be used`);
      }
      const wanted = Number(ifMatch.trim().replace('W/', '').replace(/"/g, ''));
      if (wanted !== stored[rev]) {
        throw new Fail(409, 'the record changed since the revision you hold', 'revision_conflict', { current_rev: stored[rev] });
      }
      delete data[rev];
    }
    const next: Row = { ...stored };
    for (const [k, v] of Object.entries(data)) next[k] = this.store(c, k, v);
    if (ifMatch !== null && rev !== undefined) next[rev] = (stored[rev] as number) + 1;
    next.updated = this.stamp();
    const shard = c.shard(this.shardKey(c, caller));
    // error.rs:203: a constraint failure on update is 409
    this.constraints(c, shard, next, (m) => new Fail(409, `update failed: ${m}`));
    shard.set(id, next);
    return json(200, this.visible(c, caller, next));
  }

  private writable(c: Collection, caller: Caller, body: Row): Row {
    const data: Row = {};
    for (const [k, v] of Object.entries(body)) {
      if (!/^[A-Za-z0-9_]+$/.test(k)) {
        throw new Fail(400, `field name '${k}' may only contain letters, digits and '_'`, 'invalid_field', { field: k });
      }
      data[k] = v;
    }
    if (!caller.admin) for (const f of c.permissions('readonly_fields')) delete data[f];
    for (const k of Object.keys(data)) {
      if (!c.columns.has(k)) throw new Fail(400, `insert error: insert failed: table ${c.name} has no column named ${k}`);
    }
    return data;
  }

  private constraints(c: Collection, shard: Map<string, Row>, row: Row, fail: (m: string) => Fail): void {
    for (const f of c.fields.values()) {
      if (f.required === true && row[f.name] == null) throw fail(`NOT NULL constraint failed: ${c.name}.${f.name}`);
      if (f.unique !== true || row[f.name] == null) continue;
      for (const other of shard.values()) {
        if (other.id !== row.id && other[f.name] === row[f.name]) throw fail(`UNIQUE constraint failed: ${c.name}.${f.name}`);
      }
    }
  }

  /** SQLite column types (schema.rs:190-222) and what reads give back: numbers REAL, bools 0/1, json text. */
  private store(c: Collection, name: string, v: unknown): unknown {
    if (v === null || v === undefined) return null;
    if (typeof v === 'object') return JSON.stringify(v);
    const type = c.fields.get(name)?.type;
    if (type === 'number') {
      if (typeof v === 'number') return v;
      if (typeof v === 'boolean') return v ? 1 : 0;
      const n = Number(v);
      return String(v).trim() !== '' && !Number.isNaN(n) ? n : v;
    }
    if (type === 'bool' || type === undefined) return typeof v === 'boolean' ? (v ? 1 : 0) : v;
    return typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
  }

  private defaultOf(c: Collection, name: string): unknown {
    const f = c.fields.get(name);
    if (!f) return name === 'verified' || name === 'totp_enabled' ? 0 : '';
    if (f.required === true) return null;
    switch (f.type) {
      case 'number':
      case 'bool':
        return 0;
      case 'date':
        return null;
      default:
        return '';
    }
  }

  private redact(c: Collection, row: Row): Row {
    if (!c.isAuth) return row;
    const out = { ...row };
    for (const k of ['password_hash', 'token_key', 'totp_secret', 'totp_recovery']) delete out[k];
    return out;
  }

  private visible(c: Collection, caller: Caller, row: Row): Row {
    const out = { ...this.redact(c, row) };
    if (!caller.admin) for (const f of c.permissions('hidden_fields')) delete out[f];
    return out;
  }

  /** Whole seconds, UTC. */
  private stamp(): string {
    return `${new Date(this.now()).toISOString().slice(0, 19)}Z`;
  }

  /** Deterministic hex ids (mulberry32), as the Dart fake's seeded Random. */
  private newId(): string {
    let out = '';
    for (let i = 0; i < 24; i++) {
      this.seed = (this.seed + 0x6d2b79f5) | 0;
      let t = this.seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      out += (((t ^ (t >>> 14)) >>> 0) % 16).toString(16);
    }
    return out;
  }
}

function order(a: unknown, b: unknown): number {
  if (a == null || b == null) return a == b ? 0 : a == null ? -1 : 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  return typeof a === 'number' ? -1 : 1;
}
