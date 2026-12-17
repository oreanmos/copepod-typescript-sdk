// The content routes of `FakeCopepod`: types, entries, publishing now, media
// uploads and delivery, with the paths, status codes and error bodies of
// Copepod's content reference (§7, §9, §11). It keeps only what tests of the
// content client and the `copepod` command need: no schedules, settings,
// preview tokens, restores or deletes, and a file's `used_in` is always empty.
// Publishing checks `required` and the slug, nothing else. Review (submit and send
// back) and the people of an app are here too; `FakeContentPeople` holds the people.
import { deliver, entryPath, notFound, type FakeContentMedia, type FakeLiveEntry } from './fake-content-delivery.js';
import { canonical, diffTypes, labelOf, relationTargets, type FakeContentField, type FakeContentType } from './fake-content-diff.js';
import { FakeContentPeople } from './fake-content-people.js';
import { empty, Fail, json, type FakeRow } from './fake-http.js';

export type { FakeContentMedia } from './fake-content-delivery.js';
export type { FakeContentField, FakeContentType } from './fake-content-diff.js';
export type { FakeContentMember, FakeContentRole } from './fake-content-people.js';

export interface FakeContentCaller {
  /** Throws 403 unless the request's API key has the scope. */
  scope(scope: string): void;
  isKey: boolean;
}

/** An entry as {@link FakeContent.entries} shows it to a test. */
export interface FakeContentEntry {
  id: string;
  type: string;
  state: 'draft' | 'live';
  /** The live slug, else the draft's. */
  slug: string | null;
  draft: FakeRow | null;
  live: FakeRow | null;
  rev: number;
}

interface Entry {
  id: string;
  type: string;
  state: 'draft' | 'live';
  slug: string | null;
  draft: FakeRow | null;
  live: FakeLiveEntry | null;
  review: { state: 'submitted' | 'sent_back'; note: string; by_name: string; at: string } | null;
  rev: number;
  created: string;
  updated: string;
}

const TYPE_NAME = /^[a-z][a-z0-9_]{0,39}$/;
const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'application/pdf'];
const MAX_MEDIA_BYTES = 25 * 1024 * 1024;
const WHO = 'API key';

export class FakeContent {
  private readonly types = new Map<string, { def: FakeContentType; updated: string }>();
  private readonly items = new Map<string, Entry>();
  private readonly media = new Map<string, FakeContentMedia>();
  private readonly idempotency = new Map<string, { entry: string; at: number }>();
  private counter = 0;

  /** The writers and publishers of the app, and their invitations. */
  readonly people: FakeContentPeople;

  constructor(
    private readonly now: () => number,
    private readonly orgId = 'org1',
    private readonly appId = 'app1',
  ) {
    this.people = new FakeContentPeople(now, orgId, appId);
  }

  // --- for tests --------------------------------------------------------------

  /** Store a type as a `PUT …/content/types/{name}` body, without any check. */
  addType(name: string, definition: object): void {
    const def = JSON.parse(JSON.stringify(definition)) as FakeContentType;
    this.types.set(name, { def, updated: this.stamp() });
    if (def.kind === 'single' && this.of(name).length === 0) this.insert(name, {});
  }

  /** The stored definition, with its `managed_by`. */
  getType(name: string): FakeContentType | undefined {
    const stored = this.types.get(name);
    return stored && (JSON.parse(JSON.stringify(stored.def)) as FakeContentType);
  }

  /** The entries of a type, oldest first. */
  entries(type: string): FakeContentEntry[] {
    return this.of(type).map((e) => ({
      id: e.id,
      type: e.type,
      state: e.state,
      slug: e.slug ?? this.draftSlug(e),
      draft: e.draft && { ...e.draft },
      live: e.live && { ...e.live.data },
      rev: e.rev,
    }));
  }

  mediaCount(): number {
    return this.media.size;
  }

  // --- routes -------------------------------------------------------------------

  /** `rest` is the path after `…/apps/{app}`, starting with `content`. */
  async route(request: Request, rest: string[], url: URL, caller: FakeContentCaller): Promise<Response> {
    const [, area, a, b] = rest;
    const m = request.method;
    if (area === 'delivery') return this.delivery(request, rest.slice(2), url, caller);
    const need = (scope: string) => {
      if (caller.isKey) return caller.scope(scope);
      // An app user is a visitor to content; nobody signed in is 401.
      if (request.headers.has('authorization')) throw new Fail(403, 'forbidden', 'forbidden');
      throw new Fail(401, 'unauthorized');
    };
    if (area === 'members') {
      need('content:manage');
      return this.people.route(request, rest.slice(2), () => this.body(request));
    }
    const route = `${m} ${area} ${a === undefined ? '-' : 'id'} ${b ?? '-'}`;
    switch (rest.length <= 5 ? route : '') {
      case 'GET types - -':
        need('content:write');
        return json(200, { items: [...this.types.keys()].map((name) => this.summaryOfType(name)) });
      case 'GET types id -':
        need('content:write');
        return json(200, this.typeInfo(a!));
      case 'PUT types id -':
        need('content:manage');
        return this.putType(a!, await this.body(request), url.searchParams.get('dry_run') === 'true');
      case 'GET types id entries':
        need('content:write');
        return this.list(a!, url);
      case 'POST types id entries':
        need('content:write');
        return this.create(a!, request);
      case 'GET entries id -':
        need('content:write');
        return json(200, this.view(this.entry(a!)));
      case 'PUT entries id draft':
        need('content:write');
        return this.saveDraft(this.entry(a!), await this.body(request));
      case 'POST entries id submit':
        need('content:write');
        return this.review(this.entry(a!), await this.body(request), 'submitted');
      case 'POST entries id send-back':
        need('content:publish');
        return this.review(this.entry(a!), await this.body(request), 'sent_back');
      case 'POST entries id publish':
        need('content:publish');
        return this.publish(this.entry(a!), await this.body(request));
      case 'GET media id -': {
        need('content:write');
        const found = this.media.get(a!);
        if (!found) throw new Fail(404, 'no such media', 'content_media_not_found');
        return json(200, { ...found, used_in: [] });
      }
      case 'POST media - -':
        need('content:write');
        return this.upload(request);
    }
    return empty(404);
  }

  private delivery(request: Request, rest: string[], url: URL, caller: FakeContentCaller): Response {
    const name = (rest[0] === 'single' ? rest[1] : rest[0]) ?? '';
    if (!caller.isKey && request.headers.has('authorization')) throw new Fail(401, 'unauthorized');
    // The fake mints no preview tokens, so every one is invalid.
    if (request.headers.has('x-content-preview')) {
      throw new Fail(401, 'the preview token is not valid', 'content_preview_invalid');
    }
    const stored = this.types.get(name);
    if (!stored || request.method !== 'GET') throw notFound();
    if (!stored.def.public) {
      if (!caller.isKey) throw notFound();
      caller.scope('content:read');
    }
    const entries = this.of(name).flatMap((e) => (e.live ? [e.live] : []));
    const isLive = (id: string) => !!this.items.get(id)?.live;
    return deliver({ type: name, def: stored.def, entries, media: this.media, isLive }, rest, url);
  }

  // --- types --------------------------------------------------------------------

  private stored(name: string): { def: FakeContentType; updated: string } {
    const stored = this.types.get(name);
    if (!stored) throw new Fail(404, `no content type ${name}`, 'content_type_not_found');
    return stored;
  }

  private summaryOfType(name: string): FakeRow {
    const { def } = this.stored(name);
    return {
      name,
      label: def.label,
      kind: def.kind,
      public: !!def.public,
      managed_by: def.managed_by ?? 'admin',
      entry_count: this.of(name).length,
    };
  }

  private typeInfo(name: string): FakeRow {
    const { def, updated } = this.stored(name);
    return { ...def, name, collection_id: `col_${name}`, entry_count: this.of(name).length, updated };
  }

  private checkType(name: string, def: FakeContentType): void {
    const problems: FakeRow[] = [];
    if (!TYPE_NAME.test(name) || ['single', 'sitemap', 'media'].includes(name)) {
      problems.push({ field: 'name', code: 'invalid', message: 'This name cannot be used.' });
    }
    if (!Array.isArray(def.fields) || def.fields.length < 1 || def.fields.length > 60) {
      problems.push({ field: 'fields', code: 'invalid', message: 'A type has 1 to 60 fields.' });
    } else {
      for (const { index, to } of relationTargets(def.fields)) {
        if (to !== name && !this.types.has(to)) {
          problems.push({ field: `fields.${index}.to`, code: 'not_found', message: `There is no content type ${to}.` });
        }
      }
    }
    if (problems.length) throw new Fail(400, 'the type is not valid', 'content_bad_type', { details: { problems } });
  }

  private putType(name: string, body: FakeRow, dryRun: boolean): Response {
    const { allow_destructive: allow, adopt: _adopt, ...rest } = body;
    const def = rest as unknown as FakeContentType;
    this.checkType(name, def);
    const old = this.types.get(name)?.def;
    if (old?.managed_by === 'code' && def.managed_by !== 'code') {
      throw new Fail(409, 'this type is managed by code', 'content_type_managed_by_code');
    }
    const { changes, destructive } = diffTypes(old, def, this.of(name).length > 0);
    const answer = (applied: boolean) => json(200, { type: { ...def, name }, changes, destructive, applied });
    if (dryRun) return answer(false);
    if (destructive && allow !== true) {
      throw new Fail(409, 'these changes lose data', 'content_type_destructive', { details: { changes } });
    }
    // Removed and re-typed fields lose their stored values.
    for (const field of old?.fields ?? []) {
      if (def.fields.some((f) => f.name === field.name && f.kind === field.kind)) continue;
      for (const e of this.of(name)) {
        delete e.draft?.[field.name];
        delete e.live?.data[field.name];
      }
    }
    this.addType(name, def);
    return answer(true);
  }

  // --- entries ------------------------------------------------------------------

  private of(type: string): Entry[] {
    return [...this.items.values()].filter((e) => e.type === type);
  }

  private entry(id: string): Entry {
    const e = this.items.get(id);
    if (!e) throw new Fail(404, 'no such entry', 'content_entry_not_found');
    return e;
  }

  private insert(type: string, data: FakeRow): Entry {
    const at = this.stamp();
    const id = this.newId('e_');
    const e: Entry = { id, type, state: 'draft', slug: null, draft: data, live: null, review: null, rev: 1, created: at, updated: at };
    this.items.set(e.id, e);
    return e;
  }

  private draftSlug(e: Entry): string | null {
    const field = this.types.get(e.type)?.def.fields.find((f) => f.kind === 'slug')?.name ?? '';
    const slug = e.draft?.[field];
    return typeof slug === 'string' && slug ? slug : null;
  }

  private title(e: Entry): string {
    const def = this.stored(e.type).def;
    const field = def.title_field ?? def.fields.find((f) => f.kind === 'text')?.name ?? '';
    const title = e.draft?.[field] ?? e.live?.data[field];
    return typeof title === 'string' && title ? title : 'Untitled';
  }

  private problems(type: string, data: FakeRow): FakeRow[] {
    const missing = (f: FakeContentField) => {
      const v = data[f.name];
      return f.required === true && (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length));
    };
    return this.stored(type)
      .def.fields.filter(missing)
      .map((f) => ({ field: f.name, code: 'required', message: `${labelOf(f)} is required.` }));
  }

  /** What the entry and its list summary share. */
  private common(e: Entry): FakeRow {
    const changed = e.draft ? Object.keys(e.draft).filter((k) => canonical(e.draft![k]) !== canonical(e.live?.data[k])) : [];
    return {
      id: e.id,
      slug: e.slug,
      state: e.state,
      has_changes: e.draft !== null,
      changes: changed.length,
      path: entryPath(this.stored(e.type).def, e.draft ? this.draftSlug(e) : e.slug),
      taken_down_at: null,
      review_state: e.review?.state ?? null,
      schedule: null,
      updated: e.updated,
      updated_by_name: WHO,
    };
  }

  private view(e: Entry): FakeRow {
    return {
      ...this.common(e),
      type: e.type,
      draft: e.draft,
      live: e.live && { version: e.live.version, published_at: e.live.updated_at, data: e.live.data },
      last_version: e.live?.version ?? 0,
      review: e.review,
      rev: e.rev,
      problems: this.problems(e.type, e.draft ?? e.live?.data ?? {}),
      warnings: [],
      created: e.created,
      created_by: 'key:fake',
      updated_by: 'key:fake',
    };
  }

  private list(type: string, url: URL): Response {
    this.stored(type);
    const q = url.searchParams;
    const all = this.of(type);
    const states: Record<string, (e: Entry) => boolean> = {
      all: () => true,
      live: (e) => e.state === 'live',
      drafts: (e) => e.draft !== null,
      review: (e) => e.review?.state === 'submitted',
      scheduled: () => false,
      taken_down: () => false,
    };
    const status = states[q.get('status') ?? 'all'] ?? (() => true);
    const text = (q.get('q') ?? '').toLowerCase();
    const found = all.filter((e) => status(e) && this.title(e).toLowerCase().includes(text)).reverse();
    const page = Math.max(1, Number(q.get('page') ?? 1));
    const perPage = Math.min(100, Math.max(1, Number(q.get('per_page') ?? 20)));
    const items = found
      .slice((page - 1) * perPage, page * perPage)
      .map((e) => ({ ...this.common(e), title: this.title(e), live_version: e.live?.version ?? null }));
    return json(200, {
      items,
      page,
      per_page: perPage,
      total_items: found.length,
      total_pages: Math.ceil(found.length / perPage),
      counts: Object.fromEntries(Object.entries(states).map(([k, is]) => [k, all.filter(is).length])),
    });
  }

  private async create(type: string, request: Request): Promise<Response> {
    const { def } = this.stored(type);
    const key = request.headers.get('idempotency-key');
    if (key !== null && !/^[A-Za-z0-9_.:-]{1,160}$/.test(key)) {
      throw new Fail(400, 'invalid Idempotency-Key', 'content_bad_query', { details: { parameter: 'Idempotency-Key' } });
    }
    const body = await this.body(request);
    const seen = key === null ? undefined : this.idempotency.get(`${type} ${key}`);
    if (seen && this.now() - seen.at < 24 * 3600_000) return json(201, this.view(this.entry(seen.entry)));
    if (def.kind === 'single') throw new Fail(409, 'this page already exists', 'content_single_exists');
    const e = this.insert(type, (body.data as FakeRow | undefined) ?? {});
    if (key !== null) this.idempotency.set(`${type} ${key}`, { entry: e.id, at: this.now() });
    return json(201, this.view(e));
  }

  private checkRev(e: Entry, rev: unknown): void {
    if (rev !== e.rev) {
      throw new Fail(409, 'someone else changed this entry', 'content_revision_conflict', {
        details: { rev: e.rev, updated: e.updated, updated_by_name: WHO },
      });
    }
  }

  private saveDraft(e: Entry, body: FakeRow): Response {
    this.checkRev(e, body.rev);
    e.draft = (body.data as FakeRow | undefined) ?? {};
    e.rev++;
    e.updated = this.stamp();
    return json(200, this.view(e));
  }

  private publish(e: Entry, body: FakeRow): Response {
    this.checkRev(e, body.rev);
    if (body.at != null) throw new Fail(400, 'the fake publishes now only');
    if (!e.draft) throw new Fail(409, 'there is nothing to publish', 'content_nothing_to_publish');
    const problems = this.problems(e.type, e.draft);
    if (problems.length) throw new Fail(422, 'the entry has problems', 'content_invalid', { details: { problems } });
    const slug = this.draftSlug(e);
    const other = slug === null ? undefined : this.of(e.type).find((o) => o.id !== e.id && o.slug === slug);
    if (other) {
      throw new Fail(409, `the address ${slug} is taken`, 'content_slug_taken', { details: { slug, entry_id: other.id } });
    }
    const at = this.stamp();
    const published = e.live?.published_at ?? at;
    const version = (e.live?.version ?? 0) + 1;
    e.live = { id: e.id, slug, version, published_at: published, updated_at: at, data: e.draft };
    Object.assign(e, { state: 'live', slug, draft: null, review: null, rev: e.rev + 1, updated: at });
    return json(200, this.view(e));
  }

  /** Submit a draft for review, or send a submitted one back; the note and the time are kept. */
  private review(e: Entry, body: FakeRow, state: 'submitted' | 'sent_back'): Response {
    this.checkRev(e, body.rev);
    if (state === 'submitted' && !e.draft) throw new Fail(409, 'there is nothing to publish', 'content_nothing_to_publish');
    if (state === 'sent_back' && e.review?.state !== 'submitted') {
      throw new Fail(409, 'This entry is not waiting for review.', 'content_not_in_review');
    }
    const at = this.stamp();
    e.review = { state, note: String(body.note ?? ''), by_name: WHO, at };
    Object.assign(e, { rev: e.rev + 1, updated: at });
    return json(200, this.view(e));
  }

  // --- media --------------------------------------------------------------------

  private async upload(request: Request): Promise<Response> {
    const form = await request.formData();
    const file = form.get('file');
    if (file === null || typeof file === 'string') throw new Fail(400, 'missing field `file`');
    const mime = file.type;
    if (!MEDIA_TYPES.includes(mime)) {
      throw new Fail(415, 'this file type is not allowed', 'content_media_type', { details: { mime } });
    }
    if (file.size > MAX_MEDIA_BYTES) {
      throw new Fail(413, 'the file is too large', 'content_too_large', { details: { limit: MAX_MEDIA_BYTES } });
    }
    const id = this.newId('m_');
    const filename = (file as { name?: string }).name ?? 'file';
    const at = this.stamp();
    const media: FakeContentMedia = {
      id,
      rev: 1,
      filename,
      mime,
      size: file.size,
      width: null,
      height: null,
      alt: String(form.get('alt') ?? ''),
      caption: String(form.get('caption') ?? ''),
      public: false,
      url: `/api/platform/orgs/${this.orgId}/apps/${this.appId}/content/delivery/media/${id}/1/${encodeURIComponent(filename)}`,
      created: at,
      updated: at,
    };
    this.media.set(id, media);
    return json(201, media);
  }

  // --- plumbing -----------------------------------------------------------------

  private async body(request: Request): Promise<FakeRow> {
    let decoded: unknown;
    try {
      decoded = JSON.parse((await request.text()) || '{}');
    } catch {
      throw new Fail(400, 'invalid JSON');
    }
    if (typeof decoded !== 'object' || decoded === null || Array.isArray(decoded)) {
      throw new Fail(400, 'request body must be a JSON object');
    }
    return decoded as FakeRow;
  }

  private newId(prefix: string): string {
    return `${prefix}${(++this.counter).toString(16).padStart(8, '0')}`;
  }

  private stamp(): string {
    return `${new Date(this.now()).toISOString().slice(0, 19)}Z`;
  }
}
