// The README's examples, type-checked and run against the fake server.
import { describe, expect, it } from 'vitest';
import { CopepodClient, CopepodCore, Filter, RecordsApi } from '../src/index.js';
import { FakeCopepod } from '../src/testing/index.js';

describe('README examples', () => {
  it('browser flow against the fake', async () => {
    const server = new FakeCopepod();
    server.addCollection({ name: 'users', type: 'auth' });
    server.addCollection({
      name: 'notes',
      schema: [{ name: 'title', type: 'text' }, { name: 'done', type: 'bool' }],
      rules: { list: '', view: '', create: '' },
    });
    const copepod = new CopepodClient({ baseUrl: 'http://copepod.test', orgId: 'org1', appId: 'app1', fetch: server.fetch });
    await copepod.auth.register({ email: 'ada@example.com', password: 'correct horse' });
    const notes = copepod.collection('notes');
    await notes.create({ title: 'Hello' });
    const page = await notes.list({ filter: Filter.eq('done', false), sort: ['-created'] });
    expect(page.items).toHaveLength(1);
    const all = [];
    for await (const n of notes.listAll({ perPage: 200 })) all.push(n.title);
    expect(all).toEqual(['Hello']);
    const records = new RecordsApi(new CopepodCore({ baseUrl: 'http://copepod.test', fetch: server.fetch, apiKey: 'server-key' }));
    expect((await records.records('org1', 'app1', 'notes').list()).total_items).toBe(1);
  });
});
