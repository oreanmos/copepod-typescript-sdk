// One test per content method: method, path, query, body, headers, decoding;
// then the credential rule and the client-side checks of the Rust SDK.
import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { CopepodError, type CopepodClient } from '../src/index.js';
import { client, json, type Seen } from './helpers.js';

const C = '/api/platform/orgs/o1/apps/a1/content';

interface Case {
  name: string;
  call(c: CopepodClient): Promise<unknown>;
  method: string;
  path: string;
  query?: Record<string, string>;
  body?: unknown;
  /** The status the server answers; 204 has no body. */
  status?: number;
}

const later = () => new Date(Date.now() + 3600_000).toISOString();
const soon = () => new Date(Date.now() + 30_000).toISOString();
const AT = '2099-12-18T09:00:00.000Z';
const typeInput = { label: 'Blog', kind: 'collection', public: true, review: false, managed_by: 'code', fields: [] };
const settings = { site_url: 'https://www.example.com', preview_path: '/p', webhook_path: '/w', keep_versions: 50 };

const app = (c: CopepodClient) => c.app('o1', 'a1').content();

const cases: Case[] = [
  { name: 'listTypes', call: (c) => app(c).listTypes(), method: 'GET', path: `${C}/types` },
  { name: 'getType', call: (c) => app(c).getType('blog'), method: 'GET', path: `${C}/types/blog` },
  { name: 'putType', call: (c) => app(c).putType('blog', typeInput, false), method: 'PUT', path: `${C}/types/blog`, body: typeInput },
  { name: 'putType dry run', call: (c) => app(c).putType('blog', typeInput, true), method: 'PUT', path: `${C}/types/blog`, query: { dry_run: 'true' }, body: typeInput },
  { name: 'deleteType', call: (c) => app(c).deleteType('blog'), method: 'DELETE', path: `${C}/types/blog`, status: 204 },
  {
    name: 'listEntries',
    call: (c) => app(c).listEntries('blog', { status: 'drafts', q: 'hi', page: 2, per_page: 100, sort: '-title' }),
    method: 'GET',
    path: `${C}/types/blog/entries`,
    query: { status: 'drafts', q: 'hi', page: '2', per_page: '100', sort: '-title' },
  },
  { name: 'createEntry', call: (c) => app(c).createEntry('blog', { title: 'Hi' }), method: 'POST', path: `${C}/types/blog/entries`, body: { data: { title: 'Hi' } }, status: 201 },
  { name: 'getEntry', call: (c) => app(c).getEntry('e1'), method: 'GET', path: `${C}/entries/e1` },
  { name: 'saveDraft', call: (c) => app(c).saveDraft('e1', 4, { title: 'x' }), method: 'PUT', path: `${C}/entries/e1/draft`, body: { rev: 4, data: { title: 'x' } } },
  { name: 'discardDraft', call: (c) => app(c).discardDraft('e1', 4), method: 'DELETE', path: `${C}/entries/e1/draft`, query: { rev: '4' } },
  { name: 'publish now', call: (c) => app(c).publish('e1', { rev: 4, note: null, at: null }), method: 'POST', path: `${C}/entries/e1/publish`, body: { rev: 4 } },
  { name: 'publish later', call: (c) => app(c).publish('e1', { rev: 4, note: 'n', at: AT }), method: 'POST', path: `${C}/entries/e1/publish`, body: { rev: 4, note: 'n', at: AT } },
  { name: 'cancelSchedule', call: (c) => app(c).cancelSchedule('e1', 4), method: 'DELETE', path: `${C}/entries/e1/schedule`, query: { rev: '4' } },
  { name: 'unpublish now', call: (c) => app(c).unpublish('e1', 4), method: 'POST', path: `${C}/entries/e1/unpublish`, body: { rev: 4 } },
  { name: 'unpublish later', call: (c) => app(c).unpublish('e1', 4, '2099-12-18T10:00:00+01:00'), method: 'POST', path: `${C}/entries/e1/unpublish`, body: { rev: 4, at: AT } },
  { name: 'duplicate', call: (c) => app(c).duplicate('e1'), method: 'POST', path: `${C}/entries/e1/duplicate`, status: 201 },
  { name: 'deleteEntry', call: (c) => app(c).deleteEntry('e1', 4), method: 'DELETE', path: `${C}/entries/e1`, query: { rev: '4' }, status: 204 },
  { name: 'listVersions', call: (c) => app(c).listVersions('e1'), method: 'GET', path: `${C}/entries/e1/versions` },
  { name: 'getVersion', call: (c) => app(c).getVersion('e1', 2), method: 'GET', path: `${C}/entries/e1/versions/2` },
  { name: 'restoreVersion', call: (c) => app(c).restoreVersion('e1', 2, 7), method: 'POST', path: `${C}/entries/e1/versions/2/restore`, body: { rev: 7 } },
  {
    name: 'listMedia',
    call: (c) => app(c).listMedia({ q: 'x', filter: 'unused', page: 1, per_page: 50 }),
    method: 'GET',
    path: `${C}/media`,
    query: { q: 'x', filter: 'unused', page: '1', per_page: '50' },
  },
  { name: 'getMedia', call: (c) => app(c).getMedia('m_1'), method: 'GET', path: `${C}/media/m_1` },
  { name: 'updateMedia', call: (c) => app(c).updateMedia('m_1', { alt: 'A', caption: null }), method: 'PATCH', path: `${C}/media/m_1`, body: { alt: 'A' } },
  { name: 'deleteMedia', call: (c) => app(c).deleteMedia('m_1'), method: 'DELETE', path: `${C}/media/m_1`, status: 204 },
  { name: 'settings', call: (c) => app(c).settings(), method: 'GET', path: `${C}/settings` },
  { name: 'putSettings', call: (c) => app(c).putSettings(settings), method: 'PUT', path: `${C}/settings`, body: settings },
  { name: 'testWebhook', call: (c) => app(c).testWebhook(), method: 'POST', path: `${C}/settings/test-webhook` },
  { name: 'previewToken', call: (c) => app(c).previewToken('e1'), method: 'POST', path: `${C}/preview-tokens`, body: { entry_id: 'e1' } },
  {
    name: 'deliveryList',
    call: (c) =>
      app(c).deliveryList('blog', { filter: 'topics ~ "Reliability"', sort: '-published_at', q: 'write', fields: ['title', 'cover'], expand: [], page: 2, per_page: 12 }),
    method: 'GET',
    path: `${C}/delivery/blog`,
    query: { filter: 'topics ~ "Reliability"', sort: '-published_at', q: 'write', fields: 'title,cover', page: '2', per_page: '12' },
  },
  {
    name: 'deliveryGet',
    call: (c) => app(c).deliveryGet('blog', 'hello', { expand: ['author', 'project'] }),
    method: 'GET',
    path: `${C}/delivery/blog/hello`,
    query: { expand: 'author,project' },
  },
  { name: 'deliverySingle', call: (c) => app(c).deliverySingle('home', {}), method: 'GET', path: `${C}/delivery/single/home` },
  { name: 'sitemap', call: (c) => app(c).sitemap(), method: 'GET', path: `${C}/delivery/sitemap` },
];

/** The request the call sent, answered with `answer`. */
async function sent(call: (c: CopepodClient) => Promise<unknown>, answer: unknown = { ok: 1 }, status = 200): Promise<[Seen, unknown]> {
  const { c, seen } = client(() => (status === 204 ? new Response(null, { status }) : json(status, answer)), { apiKey: 'cms-key' });
  const result = await call(c);
  expect(seen).toHaveLength(1);
  return [seen[0]!, result];
}

/** The error of a call that must be refused before anything is sent. */
async function refused(call: (c: CopepodClient) => unknown, options: { apiKey?: string; token?: string } = { apiKey: 'cms-key' }) {
  const { c, seen } = client(() => json(200, {}), options);
  const err = await Promise.resolve()
    .then(() => call(c))
    .catch((e: unknown) => e);
  expect(err).toBeInstanceOf(CopepodError);
  expect(seen).toHaveLength(0);
  return err as CopepodError;
}

describe('content methods', () => {
  it.each(cases)('$name', async ({ call, method, path, query = {}, body, status = 200 }) => {
    const [req, result] = await sent(call, { ok: 1 }, status);
    expect(req.method).toBe(method);
    expect(req.url.pathname).toBe(path);
    expect(Object.fromEntries(req.url.searchParams)).toEqual(query);
    expect(req.body === null || req.body === '' ? undefined : JSON.parse(req.body)).toEqual(body);
    expect(req.headers.get('x-api-key')).toBe('cms-key');
    expect(req.headers.get('authorization')).toBeNull();
    expect(result).toEqual(status === 204 ? undefined : { ok: 1 });
  });

  it('uploads and replaces media as multipart', async () => {
    const png = new Uint8Array([137, 80, 78, 71]);
    const [upload] = await sent((c) => app(c).uploadMedia(png, 'racks.png', 'image/png', 'The racks'), {}, 201);
    expect([upload.method, upload.url.pathname]).toEqual(['POST', `${C}/media`]);
    expect(upload.headers.get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
    expect(upload.body).toContain('name="file"; filename="racks.png"');
    expect(upload.body).toContain('Content-Type: image/png');
    expect(upload.body).toContain('name="alt"');
    expect(upload.body).toContain('The racks');
    expect(upload.body).not.toContain('name="caption"');
    const [replace] = await sent((c) => app(c).replaceMediaFile('m_1', new Blob([png]), 'b.pdf', 'application/pdf'));
    expect([replace.method, replace.url.pathname]).toEqual(['PUT', `${C}/media/m_1/file`]);
    expect(replace.body).toContain('Content-Type: application/pdf');
  });

  it('views a file as bytes, resized when asked', async () => {
    const [req, bytes] = await sent((c) => app(c).viewMedia('m_1', 320), 'abc');
    expect([req.method, req.url.pathname, req.url.search]).toEqual(['GET', `${C}/media/m_1/view`, '?width=320']);
    expect(new TextDecoder().decode(bytes as Uint8Array)).toBe('"abc"');
  });

  it('sends the idempotency key and retries only with it', async () => {
    const answers = () => json(503, { code: 'content_upgrading', message: 'wait' });
    const withKey = client(answers, { apiKey: 'cms-key' });
    await expect(app(withKey.c).createEntry('blog', {}, 'import:blog:1')).rejects.toBeInstanceOf(CopepodError);
    expect(withKey.seen).toHaveLength(3);
    expect(withKey.seen[0]!.headers.get('idempotency-key')).toBe('import:blog:1');
    const without = client(answers, { apiKey: 'cms-key' });
    await expect(app(without.c).createEntry('blog', {})).rejects.toBeInstanceOf(CopepodError);
    expect(without.seen).toHaveLength(1);
    expect(without.seen[0]!.headers.get('idempotency-key')).toBeNull();
  });

  it('manage_content_type_here sends the session, never the key', async () => {
    const { c, seen } = client(() => json(200, {}), { token: 'dash', apiKey: 'cms-key' });
    await app(c).manageTypeHere('blog');
    expect([seen[0]!.method, seen[0]!.url.pathname]).toEqual(['POST', `${C}/types/blog/manage-here`]);
    expect(seen[0]!.headers.get('authorization')).toBe('Bearer dash');
    expect(seen[0]!.headers.get('x-api-key')).toBeNull();
  });
});

describe('content credentials', () => {
  const appUser = { token: 'user', sessionScope: { kind: 'app' as const, orgId: 'o1', appId: 'a1', collection: 'users' } };

  it('a session client sends only the bearer', async () => {
    const { c, seen } = client(() => json(200, {}), { token: 'dash', apiKey: 'cms-key' });
    await app(c).listTypes();
    await app(c).deliveryGet('blog', 'hello', {});
    for (const req of seen) {
      expect(req.headers.get('authorization')).toBe('Bearer dash');
      expect(req.headers.get('x-api-key')).toBeNull();
    }
  });

  it('delivery without credentials sends none', async () => {
    const { c, seen } = client(() => json(200, {}));
    await app(c).deliveryGet('blog', 'hello', {});
    expect(seen[0]!.headers.get('authorization')).toBeNull();
    expect(seen[0]!.headers.get('x-api-key')).toBeNull();
  });

  it('an admin call without credentials is refused before sending', async () => {
    const err = await refused((c) => app(c).listTypes(), {});
    expect(err.kind).toBe('auth');
    expect((await refused((c) => app(c).saveDraft('e1', 1, {}), {})).kind).toBe('auth');
    expect((await refused((c) => app(c).uploadMedia(new Uint8Array([1]), 'a.png', 'image/png'), {})).kind).toBe('auth');
  });

  it('a session kept in the token store counts before the first request', async () => {
    const { c, seen } = client(() => json(200, {}), {
      tokenStore: { get: async () => ({ token: 'stored', scope: { kind: 'platform' } }), set: () => {}, clear: () => {} },
    });
    await app(c).listTypes();
    expect(seen[0]!.headers.get('authorization')).toBe('Bearer stored');
  });

  it('manageContentTypeHere refuses a key client', async () => {
    expect((await refused((c) => app(c).manageTypeHere('blog'))).kind).toBe('auth');
    expect((await refused((c) => app(c).manageTypeHere('blog'), appUser)).kind).toBe('auth');
  });

  it('an app-user session is not sent on delivery', async () => {
    const bare = client(() => json(200, {}), appUser);
    await app(bare.c).deliveryList('blog', {});
    expect(bare.seen[0]!.headers.get('authorization')).toBeNull();
    expect(bare.seen[0]!.headers.get('x-api-key')).toBeNull();
    const keyed = client(() => json(200, {}), { ...appUser, apiKey: 'site-key' });
    await app(keyed.c).deliveryGet('blog', 'hello', {});
    await app(keyed.c).listTypes();
    for (const req of keyed.seen) {
      expect(req.headers.get('authorization')).toBeNull();
      expect(req.headers.get('x-api-key')).toBe('site-key');
    }
    expect((await refused((c) => app(c).listTypes(), appUser)).kind).toBe('auth');
  });

  it('the preview token goes in X-Content-Preview', async () => {
    const [single] = await sent((c) => app(c).deliverySingle('home', { preview_token: 'p.sig' }));
    expect(single.headers.get('x-content-preview')).toBe('p.sig');
    expect(single.url.href).not.toContain('p.sig');
    const [plain] = await sent((c) => app(c).deliveryGet('blog', 'hello', {}));
    expect(plain.headers.get('x-content-preview')).toBeNull();
    const err = await refused((c) => app(c).deliveryGet('blog', 'hello', { preview_token: 'secret\nvalue' }));
    expect(err.message).not.toContain('secret');
  });
});

describe('content checks before sending', () => {
  const big = new Uint8Array(25 * 1024 * 1024 + 1);
  const one = new Uint8Array([1]);
  const bad: [string, (c: CopepodClient) => unknown][] = [
    ['a type name with a capital', (c) => app(c).getType('Blog')],
    ['a type name that starts with a digit', (c) => app(c).listEntries('1blog', {})],
    ['a type name over 40 characters', (c) => app(c).createEntry('a'.repeat(41), {})],
    ['an entry id that is a path', (c) => app(c).getEntry('e1/../x')],
    ['a media id with a query', (c) => app(c).getMedia('m?x=1')],
    ['per_page over 100 on entries', (c) => app(c).listEntries('blog', { per_page: 101 })],
    ['per_page over 100 on media', (c) => app(c).listMedia({ per_page: 101 })],
    ['per_page over 100 on delivery', (c) => app(c).deliveryList('blog', { per_page: 101 })],
    ['a q of 2 characters', (c) => app(c).deliveryList('blog', { q: 'ab' })],
    ['a q of 101 characters', (c) => app(c).deliveryList('blog', { q: 'a'.repeat(101) })],
    ['an idempotency key with a space', (c) => app(c).createEntry('blog', {}, 'a b')],
    ['an idempotency key over 160 characters', (c) => app(c).createEntry('blog', {}, 'a'.repeat(161))],
    ['a publish time under a minute ahead', (c) => app(c).publish('e1', { rev: 1, at: soon() })],
    ['a publish time without a zone', (c) => app(c).publish('e1', { rev: 1, at: later().replace('Z', '') })],
    ['a take-down time under a minute ahead', (c) => app(c).unpublish('e1', 1, soon())],
    ['version 0', (c) => app(c).getVersion('e1', 0)],
    ['version 1.5', (c) => app(c).restoreVersion('e1', 1.5, 1)],
    ['an empty file', (c) => app(c).uploadMedia(new Uint8Array(), 'a.png', 'image/png')],
    ['a file over 25 MiB', (c) => app(c).uploadMedia(big, 'a.png', 'image/png')],
    ['an SVG', (c) => app(c).uploadMedia(one, 'a.svg', 'Image/SVG+XML; charset=utf-8')],
    ['a blank filename', (c) => app(c).replaceMediaFile('m_1', one, '  ', 'image/png')],
    ['a mime that is not one', (c) => app(c).uploadMedia(one, 'a.png', 'png')],
    ['a slug that is a path', (c) => app(c).deliveryGet('blog', '../x', {})],
  ];
  it.each(bad)('refuses %s', async (_name, call) => {
    expect((await refused(call)).kind).toBe('invalid_argument');
  });

  it('accepts a q of 3 and of 100 characters', async () => {
    const [short] = await sent((c) => app(c).deliveryList('blog', { q: 'abc' }));
    expect(short.url.searchParams.get('q')).toBe('abc');
    await sent((c) => app(c).deliveryList('blog', { q: 'é'.repeat(100) }));
  });
});

describe('content media URLs', () => {
  const path = '/api/platform/orgs/o1/apps/a1/content/delivery/media/m_3s/1/three-servers.png';
  const at = (baseUrl: string) => client(() => json(200, {}), { baseUrl }).c.contentDelivery;

  it('makes a media path absolute, keeping the base URL path and the query', () => {
    expect(at('https://cms.example.com').contentMediaUrl(`${path}?preview=t`)).toBe(`https://cms.example.com${path}?preview=t`);
    expect(at('https://example.com/cms').contentMediaUrl(path)).toBe(`https://example.com/cms${path}`);
  });

  it('refuses anything that is not a content media path', () => {
    const bad = [
      '/api/platform/orgs/o1/apps/a1/records/x',
      'https://evil.example/x.png',
      '//evil.example/api/platform/orgs/o1/apps/a1/content/delivery/media/x',
      ` ${path}`,
      `${path}\n`,
      path.replace('three-servers.png', '../../../x'),
      path.replace('three-servers.png', '%2e%2E/x'),
      path.replace('three-servers.png', '.%2e'),
      path.replace('/1/', '\\1\\'),
      '/api/platform/orgs/o1/apps/a1/content/delivery/media?x=/m/1/a.png',
      '/api/platform/orgs/o1/apps/a1/content/delivery/media/m//a.png',
      '/api/platform/orgs/o1/apps//content/delivery/media/m/1/a.png',
    ];
    for (const p of bad) expect(() => at('https://cms.example.com').contentMediaUrl(p), p).toThrow(CopepodError);
  });

  it('absolutes every media link in Markdown and leaves the rest', () => {
    const md = `![A](${path}) [doc](${path} "t") [x](/api/platform/orgs/o1/apps/a1/records) [y](https://a.example/(z)) ${path}`;
    expect(at('https://cms.example.com').absoluteContentMedia(md)).toBe(
      `![A](https://cms.example.com${path}) [doc](https://cms.example.com${path} "t") [x](/api/platform/orgs/o1/apps/a1/records) [y](https://a.example/(z)) ${path}`,
    );
  });
});

describe('content errors', () => {
  const failure = (code: string, details?: unknown) =>
    CopepodError.fromResponse(409, JSON.stringify({ status: 409, code, message: 'm', ...(details ? { details } : {}) }));

  it('reads problems and changes from the inner details', () => {
    const problems = [{ field: 'title', code: 'required', message: 'Title is required.' }];
    expect(failure('content_invalid', { problems }).contentProblems).toEqual(problems);
    expect(failure('content_bad_type', { problems }).contentProblems).toEqual(problems);
    const changes = [{ kind: 'remove_field', field: 'cover', detail: 'Removes Cover.' }];
    expect(failure('content_type_destructive', { changes }).contentTypeChanges).toEqual(changes);
    const conflict = { rev: 2, updated: '2026-12-14T16:22:00Z', updated_by_name: 'Carlo' };
    expect(failure('content_revision_conflict', conflict).contentRevisionConflictDetails).toEqual(conflict);
    expect(failure('content_slug_taken', { slug: 's' }).details).toEqual({ slug: 's' });
    expect(failure('content_entry_live').details).toBeUndefined();
    expect(failure('content_entry_live').contentProblems).toBeNull();
  });

  it('has a getter per code, and content_rejected is not one of them', () => {
    const codes = [
      'bad_query', 'bad_type', 'bad_settings', 'preview_invalid', 'not_found', 'type_not_found', 'entry_not_found',
      'media_not_found', 'revision_conflict', 'scheduled', 'slug_taken', 'nothing_to_publish', 'never_published',
      'entry_live', 'single_exists', 'type_in_use', 'type_destructive', 'type_managed_by_code', 'managed',
      'media_in_use', 'no_site_url', 'too_large', 'media_type', 'invalid', 'upgrading',
    ];
    expect(codes).toHaveLength(25);
    for (const code of codes) {
      const getter = `isContent${code.split('_').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')}`;
      const err = failure(`content_${code}`, { x: 1 });
      expect((err as unknown as Record<string, unknown>)[getter], getter).toBe(true);
      expect(err.details).toEqual({ x: 1 });
    }
    expect(failure('content_rejected', { x: 1 }).details).toBeUndefined();
  });
});

describe('secrets in what the SDK returns', () => {
  const walk = (value: unknown) => [JSON.stringify(value), inspect(value, { depth: 5 }), inspect(value, { depth: 5, showHidden: true }), `${JSON.stringify({ wrapped: value })}`];

  it('keeps the webhook secret out of JSON and of what console.log prints', async () => {
    const answer = { site_url: 'https://www.example.com', preview_path: '/p', webhook_path: '/w', keep_versions: 50, webhook_id: 'w1', webhook_secret: 'whsec_s3cret' };
    const [, got] = await sent((c) => app(c).putSettings(settings), answer);
    const saved = got as typeof answer;

    expect(saved.webhook_secret).toBe('whsec_s3cret');
    expect(saved.site_url).toBe('https://www.example.com');
    for (const text of walk(saved)) {
      expect(text).not.toContain('whsec_s3cret');
      expect(text).toContain('www.example.com');
    }
    expect(JSON.parse(JSON.stringify(saved)).webhook_secret).toBe('[redacted]');
  });

  it('leaves an answer without a secret as it is', async () => {
    const [, got] = await sent((c) => app(c).settings(), { site_url: 'https://www.example.com', keep_versions: 50, webhook_secret: null });
    expect(JSON.parse(JSON.stringify(got))).toEqual({ site_url: 'https://www.example.com', keep_versions: 50, webhook_secret: null });
  });

  it('keeps the preview token and its address out of JSON and of what console.log prints', async () => {
    const answer = { token: 'tok.s3cret-sig', url: 'https://www.example.com/api/preview?token=tok.s3cret-sig&path=%2Fblog', expires: '2026-12-17T10:00:00Z' };
    const [, got] = await sent((c) => app(c).previewToken('e1'), answer);
    const minted = got as typeof answer;

    expect(minted.token).toBe('tok.s3cret-sig');
    expect(minted.url).toContain('token=tok.s3cret-sig');
    for (const text of walk(minted)) {
      expect(text).not.toContain('s3cret');
      expect(text).toContain('2026-12-17T10:00:00Z');
    }
  });
});

describe('a preview token needs delivery credentials', () => {
  const appUser = { token: 'user', sessionScope: { kind: 'app' as const, orgId: 'o1', appId: 'a1', collection: 'users' } };

  it.each([
    ['no credentials', {}],
    ['an app-user session only', appUser],
  ])('is refused with %s, and sent nowhere', async (_name, options) => {
    for (const call of [
      (c: CopepodClient) => app(c).deliveryGet('blog', 'hello', { preview_token: 'tok.sig' }),
      (c: CopepodClient) => app(c).deliverySingle('home', { preview_token: 'tok.sig' }),
    ]) {
      const err = await refused(call, options);
      expect(err.kind).toBe('auth');
      expect(`${err.message} ${JSON.stringify(err)}`).not.toContain('tok.sig');
    }
  });

  it('reads delivery bare when there is no token to send', async () => {
    const { c, seen } = client(() => json(200, {}));
    await app(c).deliveryGet('blog', 'hello', {});
    expect(seen).toHaveLength(1);
  });
});
