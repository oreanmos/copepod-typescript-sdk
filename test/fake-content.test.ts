import { describe, expect, it } from 'vitest';
import { CopepodClient, CopepodError, type ContentTypeInput } from '../src/index.js';
import { FakeCopepod } from '../src/testing/index.js';

const scopes = ['content:manage', 'content:write', 'content:publish', 'content:read'];

function setup() {
  const server = new FakeCopepod({ apiKeys: { cms: scopes, reader: ['content:read'] } });
  const of = (apiKey?: string) =>
    new CopepodClient({ baseUrl: 'http://copepod.test', fetch: server.fetch, apiKey }).app('org1', 'app1').content();
  return { server, content: of('cms'), of };
}

const blog: ContentTypeInput = {
  label: 'Blog posts',
  kind: 'collection',
  path: '/blog/{slug}',
  public: true,
  review: false,
  managed_by: 'code',
  fields: [
    { name: 'title', kind: 'text', required: true },
    { name: 'slug', kind: 'slug', from: 'title' },
    { name: 'cover', kind: 'image' },
    { name: 'body', kind: 'markdown' },
  ],
};

const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e as CopepodError);

describe('FakeContent', () => {
  it('reports no changes for the same definition, whatever the key order', async () => {
    const { server, content } = setup();
    const first = await content.putType('blog', blog, false);
    expect(first.changes.map((c) => c.kind)).toEqual(['create_type']);
    const again = { ...blog, fields: [{ required: true, kind: 'text', name: 'title' }, ...blog.fields.slice(1)] };
    expect((await content.putType('blog', again, false)).changes).toEqual([]);
    expect(server.content.getType('blog')?.managed_by).toBe('code');
    expect((await content.listTypes()).items[0]).toMatchObject({ name: 'blog', managed_by: 'code', entry_count: 0 });
  });

  it('refuses to remove a field from a type with entries without allow_destructive', async () => {
    const { server, content } = setup();
    await content.putType('blog', blog, false);
    await content.createEntry('blog', { title: 'Hi', body: 'x' });
    const smaller = { ...blog, fields: blog.fields.slice(0, 3) };
    const plan = await content.putType('blog', smaller, true);
    expect([plan.destructive, plan.applied, plan.changes.map((c) => c.kind)]).toEqual([true, false, ['remove_field']]);
    const err = await failure(content.putType('blog', smaller, false));
    expect(err?.isContentTypeDestructive).toBe(true);
    expect(err?.contentTypeChanges?.[0]?.field).toBe('body');
    expect(server.content.getType('blog')?.fields).toHaveLength(4);
    await content.putType('blog', { ...smaller, allow_destructive: true }, false);
    expect(server.content.getType('blog')?.fields).toHaveLength(3);
    expect(server.content.entries('blog')[0]!.draft).toEqual({ title: 'Hi' });
  });

  it('refuses a relation to a type it does not have, and an admin write of a code type', async () => {
    const { content } = setup();
    const related = { ...blog, fields: [{ name: 'author', kind: 'relation', to: 'team' }] };
    expect((await failure(content.putType('blog', related, true)))?.isContentBadType).toBe(true);
    await content.putType('blog', blog, false);
    const err = await failure(content.putType('blog', { ...blog, managed_by: 'admin' }, false));
    expect(err?.isContentTypeManagedByCode).toBe(true);
  });

  it('keeps drafts private, checks rev and required fields, then delivers', async () => {
    const { content, of } = setup();
    await content.putType('blog', blog, false);
    const media = await content.uploadMedia(new Uint8Array([1, 2]), 'a.png', 'image/png', 'A picture');
    expect(media).toMatchObject({ rev: 1, size: 2, filename: 'a.png', alt: 'A picture' });
    const entry = await content.createEntry('blog', {}, 'k1');
    expect((await content.createEntry('blog', { title: 'other' }, 'k1')).id).toBe(entry.id);
    expect((await failure(content.saveDraft(entry.id, 9, {})))?.contentRevisionConflict?.rev).toBe(1);
    expect((await failure(content.publish(entry.id, { rev: 1 })))?.contentProblems?.[0]?.field).toBe('title');
    const saved = await content.saveDraft(entry.id, 1, {
      title: 'Hello',
      slug: 'hello',
      cover: { id: media.id },
      body: `![x](media:${media.id})`,
    });
    const visitor = of();
    expect((await failure(visitor.deliveryGet('blog', 'hello', {})))?.isContentNotFound).toBe(true);
    const live = await content.publish(entry.id, { rev: saved.rev });
    expect([live.state, live.slug, live.live?.version, live.draft]).toEqual(['live', 'hello', 1, null]);
    const got = await visitor.deliveryGet('blog', 'hello', {});
    expect(got.path).toBe('/blog/hello');
    expect(got.data).toMatchObject({ cover: { url: media.url, alt: 'A picture' }, body: `![x](${media.url})` });
    const page = await visitor.deliveryList('blog', { filter: 'title = "Hello"', sort: '-published_at', per_page: 5 });
    expect([page.total_items, page.items[0]?.id]).toEqual([1, entry.id]);
    const listed = await content.listEntries('blog', { status: 'live' });
    expect([listed.total_items, listed.items[0]?.title, listed.counts?.all]).toEqual([1, 'Hello', 1]);
  });

  it('delivers what is inside a list, an object or blocks as it does a field of its own', async () => {
    const { content, of } = setup();
    const nested: ContentTypeInput = {
      ...blog,
      fields: [
        ...blog.fields,
        { name: 'pictures', kind: 'list', of: { kind: 'image' } },
        { name: 'author', kind: 'object', fields: [{ name: 'photo', kind: 'image' }, { name: 'bio', kind: 'markdown' }] },
        {
          name: 'sections',
          kind: 'blocks',
          blocks: {
            gallery: { label: 'Gallery', fields: [{ name: 'pictures', kind: 'list', of: { kind: 'image' } }, { name: 'by', kind: 'relation', to: 'blog' }] },
            download: { label: 'Download', fields: [{ name: 'file', kind: 'file' }, { name: 'note', kind: 'text' }] },
          },
        },
      ],
    };
    await content.putType('blog', nested, false);
    const { id, url } = await content.uploadMedia(new Uint8Array([1, 2]), 'a.png', 'image/png', 'Its own');
    const draft = await content.createEntry('blog', { title: 'Draft', slug: 'draft' });
    const e = await content.createEntry('blog', {
      title: 'Nested',
      slug: 'nested',
      pictures: [{ id, alt: 'Here' }, { id: 'gone' }, { id }],
      author: { photo: { id }, bio: `![x](media:${id})` },
      sections: [
        { block: 'gallery', pictures: [{ id: 'gone' }, { id }], by: draft.id },
        { block: 'download', file: { id } },
        { block: 'removed', text: 'a block the type no longer has' },
      ],
    });
    await content.publish(e.id, { rev: e.rev });

    const image = { id, url, alt: 'Its own', caption: '', width: null, height: null, mime: 'image/png' };
    const data = (await of().deliveryGet('blog', 'nested')).data as Record<string, unknown>;
    // An item with nothing to show is left out; a member with nothing to show is null.
    expect(data.pictures).toEqual([{ ...image, alt: 'Here' }, image]);
    expect(data.author).toEqual({ photo: image, bio: `![x](${url})` });
    expect(data.sections).toEqual([
      { block: 'gallery', pictures: [image], by: null },
      { block: 'download', file: { id, url, filename: 'a.png', mime: 'image/png', size: 2 } },
    ]);
    expect((await of().deliveryList('blog')).items[0]?.data).toEqual(data);
  });

  it('needs a key for a private type and never serves a draft to a preview token', async () => {
    const { content, of } = setup();
    await content.putType('blog', { ...blog, public: false }, false);
    expect((await failure(of().deliveryList('blog', {})))?.isContentNotFound).toBe(true);
    expect((await of('reader').deliveryList('blog', {})).total_items).toBe(0);
    const preview = await failure(of('reader').deliveryGet('blog', 'x', { preview_token: 't' }));
    expect(preview?.isContentPreviewInvalid).toBe(true);
    expect((await failure(of('reader').listTypes()))?.status).toBe(403);
    expect((await failure(of('nope').listTypes()))?.status).toBe(401);
  });
});
