import { beforeEach, describe, expect, it } from 'vitest';
import { CopepodClient, CopepodError, Filter, revisionOf, WebStorageTokenStore } from '../src/index.js';
import { FakeCopepod } from '../src/testing/index.js';

let server: FakeCopepod;
let client: CopepodClient;

beforeEach(() => {
  server = new FakeCopepod();
  server.addCollection({ name: 'users', type: 'auth', rules: { view: 'id = @request.auth.id' } });
  server.addCollection({
    name: 'notes',
    schema: [
      { name: 'title', type: 'text', required: true },
      { name: 'rank', type: 'number' },
      { name: 'owner', type: 'text' },
      { name: 'rev', type: 'number' },
      { name: 'tags', type: 'json' },
    ],
    rules: {
      list: 'owner = @request.auth.id',
      view: 'owner = @request.auth.id',
      create: '',
      update: 'owner = @request.auth.id',
      delete: 'owner = @request.auth.id',
    },
    options: { revision_field: 'rev' },
  });
  client = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', fetch: server.fetch });
});

describe('CopepodAuth', () => {
  it('registers, signs in and knows the user', async () => {
    await client.auth.register({ email: 'a@x.test', password: 'password1' });
    expect(client.auth.isSignedIn).toBe(true);
    await client.auth.signOut();
    expect(client.auth.isSignedIn).toBe(false);
    const session = await client.auth.loginWithPassword('a@x.test', 'password1');
    expect(session.scope).toEqual({ kind: 'app', orgId: 'org1', appId: 'app1', collection: 'users' });
    const me = await client.auth.me();
    expect(me.email).toBe('a@x.test');
    expect(me.password_hash).toBeUndefined();
  });

  it('reports bad credentials as a 400', async () => {
    await client.auth.register({ email: 'a@x.test', password: 'password1' });
    await expect(client.auth.loginWithPassword('a@x.test', 'nope')).rejects.toMatchObject({ status: 400, isBadRequest: true });
  });

  it('signs in with a magic link', async () => {
    await client.auth.requestMagicLink('B@x.test', { linkBase: 'https://site.test/auth' });
    expect(server.mailLinkBases.get('b@x.test')).toBe('https://site.test/auth');
    await client.auth.verifyMagicLink(server.magicLinks.get('b@x.test')!);
    expect(await client.auth.userId()).toMatch(/^[0-9a-f]{24}$/);
  });

  it('refreshes an expired access token and keeps working', async () => {
    const s = await client.auth.register({ email: 'a@x.test', password: 'password1' });
    expect(s).toBeTruthy();
    server.expire(client.currentSession!.token);
    await expect(client.auth.meFeatures()).resolves.toMatchObject({ app_id: 'app1' });
    expect(server.log.some((l) => l.endsWith('/auth-refresh'))).toBe(true);
  });

  it('persists the session in a web storage', async () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
    const a = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', fetch: server.fetch, tokenStore: new WebStorageTokenStore(storage) });
    await a.auth.register({ email: 'a@x.test', password: 'password1' });
    const b = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', fetch: server.fetch, tokenStore: new WebStorageTokenStore(storage) });
    await expect(b.auth.userId()).resolves.toBe(await a.auth.userId());
  });
});

describe('CopepodCollection', () => {
  beforeEach(async () => {
    await client.auth.register({ email: 'a@x.test', password: 'password1' });
  });

  it('creates, reads, lists, counts, updates and deletes', async () => {
    const notes = client.collection('notes');
    const created = await notes.create({ title: 'one', rank: 2, tags: ['a', 'b'] });
    expect(created.owner).toBe(await client.auth.userId());
    expect(created.tags).toBe('["a","b"]');
    await notes.create({ title: 'two', rank: 1, tags: [] });
    const page = await notes.list({ sort: ['rank'] });
    expect(page.items.map((n) => n.title)).toEqual(['two', 'one']);
    expect(page.totalItems).toBe(2);
    expect(await notes.count(Filter.gt('rank', 1))).toBe(1);
    expect((await notes.first(Filter.has('tags', '=', 'b')))?.title).toBe('one');
    const got = await notes.get(created.id as string);
    const updated = await notes.update(got.id as string, { title: 'uno' }, { ifMatch: revisionOf(got, 'rev')! });
    expect(updated.rev).toBe(1);
    await notes.delete(created.id as string);
    await expect(notes.get(created.id as string)).rejects.toMatchObject({ isNotFound: true });
  });

  it('reports a stale revision as revision_conflict', async () => {
    const notes = client.collection('notes');
    const n = await notes.create({ title: 'x' });
    await notes.update(n.id as string, { title: 'y' }, { ifMatch: '0' });
    const e = (await notes.update(n.id as string, { title: 'z' }, { ifMatch: '0' }).catch((e: unknown) => e)) as CopepodError;
    expect(e.isRevisionConflict).toBe(true);
    expect(e.revisionConflictDetails?.current_rev).toBe(1);
  });

  it('refuses to write another owner', async () => {
    const e = (await client.collection('notes').create({ title: 'x', owner: 'someone' }).catch((e: unknown) => e)) as CopepodError;
    expect(e.isOwnerMismatch).toBe(true);
  });

  it('pages through everything with listAll (keyset)', async () => {
    const notes = client.collection('notes');
    for (let i = 0; i < 25; i++) await notes.create({ title: `n${i}`, rank: i % 5 });
    const seen: string[] = [];
    for await (const n of notes.listAll({ sort: ['-rank'], perPage: 4 })) seen.push(n.id as string);
    expect(seen).toHaveLength(25);
    expect(new Set(seen).size).toBe(25);
    const limited: unknown[] = [];
    for await (const n of notes.listAll({ perPage: 4, limit: 7 })) limited.push(n);
    expect(limited).toHaveLength(7);
  });

  it('escapes filter values', () => {
    expect(Filter.eq('title', 'a"b\\c')).toBe('title = "a\\"b\\\\c"');
    expect(Filter.allOf([Filter.eq('a', 1), '', Filter.ne('b', null)])).toBe('(a = 1 && b != null)');
    expect(() => Filter.escape(1e21)).toThrow();
    expect([...Filter.chunks([1, 2, 3, 4, 5], 2)]).toEqual([[1, 2], [3, 4], [5]]);
  });
});

describe('server mode against the fake', () => {
  it('uses the API key and bypasses rules', async () => {
    const server2 = server;
    const admin = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', apiKey: 'server-key', fetch: server2.fetch });
    await admin.collection('notes').create({ title: 'by server', owner: 'u1' });
    expect(server2.rows('notes')).toHaveLength(1);
    const scoped = await admin.app('org1', 'app1').records('notes').query().filter(Filter.eq('owner', 'u1')).list();
    expect(scoped.total_items).toBe(1);
  });
});
