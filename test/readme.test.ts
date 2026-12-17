// The README's examples, type-checked and run against the fake server.
import { describe, expect, expectTypeOf, it } from 'vitest';
import { contentSite, defineContentType, image, markdown, slug, text } from '../src/content/index.js';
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

  it('content on a website against the fake', async () => {
    const project = defineContentType('projects', {
      label: 'Projects',
      path: '/work/{slug}',
      fields: {
        name: text({ required: true, max: 80 }),
        slug: slug({ from: 'name' }),
        summary: text({ max: 200 }),
        body: markdown(),
        cover: image({ minWidth: 1200 }),
      },
    });
    const server = new FakeCopepod({
      apiKeys: { editor: ['content:manage', 'content:write', 'content:publish'], website: ['content:read', 'content:preview'] },
    });
    const of = (apiKey: string) => new CopepodClient({ baseUrl: 'http://copepod.test', apiKey, fetch: server.fetch });
    const editor = contentSite(of('editor').app('org1', 'app1').content());
    await editor.types.push([project]);
    const draft = await editor.entries(project).create({ name: 'New racks', slug: 'new-racks' });
    await editor.entries(project).publish(draft.id, { rev: draft.rev });

    const copepod = of('website');
    const content = contentSite(copepod.app('org1', 'app1').content());
    const page = await content.delivery(project).list({ sort: '-published_at', perPage: 12 });
    expectTypeOf(page.items[0]!.data.name).toEqualTypeOf<string>();
    expectTypeOf(page.items[0]!.data.summary).toEqualTypeOf<string | null>();
    expect(page.items[0]?.data.name).toBe('New racks');
    const one = await content.delivery(project).get('new-racks', {});
    expect(one.data.cover && copepod.contentDelivery.contentMediaUrl(one.data.cover.url)).toBeNull();
  });

  it('writers and publishers against the fake', async () => {
    const server = new FakeCopepod({ apiKeys: { editor: ['content:manage', 'content:write', 'content:publish'] } });
    server.content.addType('blog', { label: 'Blog', kind: 'collection', public: true, review: true, fields: [{ name: 'title', kind: 'text' }] });
    const copepod = new CopepodClient({ baseUrl: 'http://copepod.test', apiKey: 'editor', fetch: server.fetch });
    const entry = await copepod.app('org1', 'app1').content().createEntry('blog', { title: 'Hi' });

    const people = copepod.contentMembers;
    await people.inviteContentMember('org1', 'app1', 'wilma@example.com', 'writer');
    const { items, invites } = await people.listContentMembers('org1', 'app1');
    expect([items.length, invites.map((i) => i.email)]).toEqual([0, ['wilma@example.com']]);
    const waiting = await people.submitContentEntry('org1', 'app1', entry.id, entry.rev, 'Ready for you');
    expect(waiting.review?.state).toBe('submitted');
  });
});
