// `@oreanmos/copepod-sdk/content`: types described in code, the data they type,
// and pushing them to the server. The type assertions are checked by
// `npm run typecheck`.
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  blocks, boolean, color, contentSite, date, datetime, defineContentType, email, file, image, list, longText,
  markdown, number, object, pushContentTypes, relation, select, slug, text, url,
  type DraftData, type LiveData, type LiveEntry, type LiveFile, type LiveImage, type LiveRef,
} from '../src/content/index.js';
import { CopepodClient, CopepodError, type ContentTypeInput } from '../src/index.js';
import { FakeCopepod } from '../src/testing/index.js';
import { client, json } from './helpers.js';

// The example of screen D08, exactly.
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

const team = defineContentType('team', {
  label: 'Team',
  path: '/team/{slug}',
  public: true,
  fields: { name: text({ required: true }), slug: slug({ from: 'name' }) },
});

const blog = defineContentType('blog', {
  label: 'Blog posts',
  singular: 'Blog post',
  path: '/blog/{slug}',
  public: true,
  titleField: 'title',
  fields: {
    title: text({ required: true, max: 120 }),
    slug: slug({ from: 'title', required: true, label: 'Address' }),
    summary: longText({ max: 200, help: 'Shown in the blog list.' }),
    body: markdown({ required: true }),
    cover: image({ minWidth: 1200 }),
    author: relation({ to: 'team', required: true }),
    topics: select({ values: ['Infrastructure', 'Reliability'], many: true, max: 5 }),
  },
});

const every = defineContentType('every', {
  label: 'Every kind',
  kind: 'single',
  fields: {
    text: text({ min: 1, pattern: '^a' }),
    long: longText(),
    markdown: markdown(),
    number: number({ min: 0, max: 9, integer: true }),
    flag: boolean({ required: true }),
    day: date({ min: '2026-01-01' }),
    moment: datetime(),
    one: select({ values: ['a', 'b'] }),
    link: url({ allowRelative: true }),
    mail: email(),
    tint: color(),
    picture: image(),
    paper: file({ mime: ['application/pdf'] }),
    person: relation({ to: 'team' }),
    people: relation({ to: 'team', many: true, max: 3 }),
    gallery: list({ of: image(), max: 12 }),
    seo: object({ fields: { heading: text({ required: true }), note: text() } }),
    sections: blocks({
      blocks: {
        quote: { label: 'Quote', fields: { by: text({ required: true }) } },
        picture: { label: 'Picture', fields: { image: image() } },
      },
    }),
  },
});

describe('defineContentType', () => {
  it('produces the wire definition of reference §3', () => {
    expect(project.name).toBe('projects');
    expect(project.definition()).toEqual({
      label: 'Projects', kind: 'collection', path: '/work/{slug}', public: false, review: false,
      managed_by: 'code',
      fields: [
        { name: 'name', kind: 'text', required: true, max: 80 },
        { name: 'slug', kind: 'slug', from: 'name' },
        { name: 'summary', kind: 'text', max: 200 },
        { name: 'body', kind: 'markdown' },
        { name: 'cover', kind: 'image', min_width: 1200 },
      ],
    });
    expect(project.definition().fields.map((f) => f.name)).toEqual(['name', 'slug', 'summary', 'body', 'cover']);
    const input: ContentTypeInput = project.definition();
    expect(input.managed_by).toBe('code');
  });

  it('uses the wire names of options, at any depth', () => {
    const def = blog.definition();
    expect([def.title_field, def.singular, def.public]).toEqual(['title', 'Blog post', true]);
    expect(def).not.toHaveProperty('titleField');
    const fields = every.definition().fields;
    expect(every.definition().kind).toBe('single');
    expect(fields.find((f) => f.name === 'link')).toEqual({ name: 'link', kind: 'url', allow_relative: true });
    expect(fields.find((f) => f.name === 'long')).toEqual({ name: 'long', kind: 'long_text' });
    expect(fields.find((f) => f.name === 'gallery')).toEqual({ name: 'gallery', kind: 'list', of: { kind: 'image' }, max: 12 });
    expect(fields.find((f) => f.name === 'seo')).toEqual({
      name: 'seo',
      kind: 'object',
      fields: [{ name: 'heading', kind: 'text', required: true }, { name: 'note', kind: 'text' }],
    });
    expect(fields.find((f) => f.name === 'sections')).toEqual({
      name: 'sections',
      kind: 'blocks',
      blocks: {
        quote: { label: 'Quote', fields: [{ name: 'by', kind: 'text', required: true }] },
        picture: { label: 'Picture', fields: [{ name: 'image', kind: 'image' }] },
      },
    });
    const nested = defineContentType('n', { label: 'N', fields: { rows: list({ of: image({ minWidth: 5 }) }) } });
    expect(nested.definition().fields[0]).toEqual({ name: 'rows', kind: 'list', of: { kind: 'image', min_width: 5 } });
  });

  it('types live and draft data from the fields', () => {
    type Live = LiveData<typeof blog>;
    expectTypeOf<Live['title']>().toEqualTypeOf<string>();
    expectTypeOf<Live['summary']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['topics']>().toEqualTypeOf<('Infrastructure' | 'Reliability')[] | null>();
    expectTypeOf<Live['cover']>().toEqualTypeOf<LiveImage | null>();
    // A relation whose target is not live is null, required or not.
    expectTypeOf<Live['author']>().toEqualTypeOf<string | LiveRef | null>();
    expectTypeOf<DraftData<typeof project>>().toMatchTypeOf<{ name?: string; cover?: { id: string; alt?: string } | null }>();
    expectTypeOf<DraftData<typeof blog>['topics']>().toEqualTypeOf<('Infrastructure' | 'Reliability')[] | undefined>();
  });

  it('types every kind', () => {
    type Live = LiveData<typeof every>;
    type Draft = Required<DraftData<typeof every>>;
    expectTypeOf<Live['text']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['long']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['markdown']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['day']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['moment']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['link']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['mail']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['tint']>().toEqualTypeOf<string | null>();
    expectTypeOf<Live['number']>().toEqualTypeOf<number | null>();
    expectTypeOf<Draft['number']>().toEqualTypeOf<number>();
    expectTypeOf<Live['flag']>().toEqualTypeOf<boolean>();
    expectTypeOf<Draft['flag']>().toEqualTypeOf<boolean>();
    expectTypeOf<Live['one']>().toEqualTypeOf<'a' | 'b' | null>();
    expectTypeOf<Draft['one']>().toEqualTypeOf<'a' | 'b'>();
    expectTypeOf<Live['picture']>().toEqualTypeOf<LiveImage | null>();
    expectTypeOf<Draft['picture']>().toEqualTypeOf<{ id: string; alt?: string }>();
    expectTypeOf<Live['paper']>().toEqualTypeOf<LiveFile | null>();
    expectTypeOf<Draft['paper']>().toEqualTypeOf<{ id: string }>();
    expectTypeOf<Live['person']>().toEqualTypeOf<string | LiveRef | null>();
    expectTypeOf<Draft['person']>().toEqualTypeOf<string>();
    expectTypeOf<Live['people']>().toEqualTypeOf<(string | LiveRef)[] | null>();
    expectTypeOf<Draft['people']>().toEqualTypeOf<string[]>();
    expectTypeOf<Live['gallery']>().toEqualTypeOf<LiveImage[] | null>();
    expectTypeOf<Draft['gallery']>().toEqualTypeOf<{ id: string; alt?: string }[]>();
    expectTypeOf<NonNullable<Live['seo']>['heading']>().toEqualTypeOf<string>();
    expectTypeOf<NonNullable<Live['seo']>['note']>().toEqualTypeOf<string | null | undefined>();
    expectTypeOf<Draft['seo']['heading']>().toEqualTypeOf<string | undefined>();
    type Block = NonNullable<Live['sections']>[number];
    expectTypeOf<Block['block']>().toEqualTypeOf<'quote' | 'picture'>();
    expectTypeOf<Extract<Block, { block: 'quote' }>['by']>().toEqualTypeOf<string>();
    expectTypeOf<Extract<Draft['sections'][number], { block: 'picture' }>['image']>().toEqualTypeOf<
      { id: string; alt?: string } | undefined
    >();
    const written: DraftData<typeof every> = { sections: [{ block: 'quote', by: 'me' }], seo: {} };
    written.text = 'a'; // draft data can be built up
    expect(written.sections).toHaveLength(1);
  });

  const refusals: [string, () => unknown, RegExp][] = [
    ['a collection path without {slug}', () => defineContentType('news', { label: 'News', path: '/news', fields: { slug: slug() } }), /\{slug\}/],
    ['a path without a leading slash', () => defineContentType('news', { label: 'N', path: 'n/{slug}', fields: { slug: slug() } }), /path/],
    ['a path without a slug field', () => defineContentType('news', { label: 'N', path: '/n/{slug}', fields: { a: text() } }), /slug field/],
    ['a single page with a slug field', () => defineContentType('home', { label: 'H', kind: 'single', fields: { a: slug() } }), /a: a single page/],
    ['a single page path with {slug}', () => defineContentType('home', { label: 'H', kind: 'single', path: '/{slug}', fields: { a: text() } }), /path/],
    ['a bad type name', () => defineContentType('Blog', { label: 'B', fields: { a: text() } }), /Blog/],
    ['a reserved type name', () => defineContentType('media', { label: 'M', fields: { a: text() } }), /media/],
    ['a bad field name', () => defineContentType('b', { label: 'B', fields: { myField: text() } }), /myField/],
    ['a reserved field name', () => defineContentType('b', { label: 'B', fields: { published_at: text() } }), /published_at/],
    ['a reserved nested name', () => defineContentType('b', { label: 'B', fields: { o: object({ fields: { data: text() } }) } }), /o\.data/],
    ['no fields', () => defineContentType('b', { label: 'B', fields: {} }), /fields/],
    ['a select without values', () => defineContentType('b', { label: 'B', fields: { s: select({ values: [] }) } }), /s: .*values/],
    ['nesting five deep', () => defineContentType('b', { label: 'B', fields: { a: list({ of: list({ of: list({ of: list({ of: text() }) }) }) }) } }), /a.*deep/],
    // `flatten` on the server ignores unknown options, so a typo must not pass.
    ['an unknown option', () => defineContentType('b', { label: 'B', fields: { c: image({ minWith: 1 } as object) } }), /c: unknown option minWith/],
    ['a wire-spelled option', () => defineContentType('b', { label: 'B', fields: { c: image({ min_width: 1 } as object) } }), /min_width/],
    ['an unknown type setting', () => defineContentType('b', { label: 'B', publik: true, fields: { a: text() } } as never), /publik/],
  ];
  it.each(refusals)('refuses %s', (_name, make, message) => {
    expect(make).toThrow(CopepodError);
    expect(make).toThrow(message);
  });

  it('accepts nesting four deep', () => {
    expect(() => defineContentType('b', { label: 'B', fields: { a: list({ of: list({ of: list({ of: text() }) }) }) } })).not.toThrow();
  });
});

const scopes = ['content:manage', 'content:write', 'content:publish', 'content:read'];
function server() {
  const fake = new FakeCopepod({ apiKeys: { cms: scopes } });
  const scoped = new CopepodClient({ baseUrl: 'http://copepod.test', fetch: fake.fetch, apiKey: 'cms' }).app('org1', 'app1').content();
  return { fake, scoped, site: contentSite(scoped) };
}
const puts = (fake: FakeCopepod) => fake.requests.filter((r) => r.startsWith('PUT'));

describe('pushContentTypes', () => {
  it('applies targets before the types that point at them', async () => {
    const { fake, scoped } = server();
    const dry = await pushContentTypes(scoped, [blog, team], { dryRun: true });
    expect([dry.refused, dry.types.map((t) => [t.name, t.applied, t.changes[0]?.kind])]).toEqual([
      false,
      [['blog', false, 'create_type'], ['team', false, 'create_type']],
    ]);
    expect(fake.content.getType('team')).toBeUndefined();
    fake.requests.length = 0;
    const done = await pushContentTypes(scoped, [blog, team]);
    expect(done.types.map((t) => [t.name, t.applied])).toEqual([['blog', true], ['team', true]]);
    const applied = puts(fake).slice(2).map((r) => r.split('/').pop());
    expect(applied).toEqual(['team', 'blog']);
    expect(fake.content.getType('blog')?.fields.find((f) => f.name === 'author')?.to).toBe('team');
    fake.requests.length = 0;
    const again = await pushContentTypes(scoped, [blog, team]);
    expect(again.types.flatMap((t) => t.changes)).toEqual([]);
    expect(again.types.map((t) => t.applied)).toEqual([false, false]);
    expect(puts(fake)).toHaveLength(2); // the dry runs only
  });

  it('handles new types that point at each other', async () => {
    const { fake, scoped } = server();
    const a = defineContentType('a', { label: 'A', fields: { b: relation({ to: 'b' }) } });
    const b = defineContentType('b', { label: 'B', fields: { a: relation({ to: 'a' }) } });
    await pushContentTypes(scoped, [a, b]);
    expect(fake.content.getType('a')?.fields[0]?.to).toBe('b');
    expect(fake.content.getType('b')?.fields[0]?.to).toBe('a');
  });

  it('reports a relation moved from itself to a new type', async () => {
    const { scoped } = server();
    const before = defineContentType('page', { label: 'P', fields: { next: relation({ to: 'page' }) } });
    await pushContentTypes(scoped, [before]);
    const after = defineContentType('page', { label: 'P', fields: { next: relation({ to: 'team' }) } });
    const report = await pushContentTypes(scoped, [after, team], { dryRun: true });
    expect(report.types[0]!.changes.map((c) => [c.kind, c.field])).toEqual([['change_field_rules', 'next']]);
  });

  it('applies nothing when one type loses data', async () => {
    const { fake, scoped } = server();
    await pushContentTypes(scoped, [team]);
    await scoped.createEntry('team', { name: 'Ann' });
    const smaller = defineContentType('team', { label: 'Team', path: '/team/{slug}', public: true, fields: { slug: slug() } });
    const refused = await pushContentTypes(scoped, [project, smaller]);
    expect(refused.refused).toBe(true);
    expect(refused.types.map((t) => [t.name, t.destructive, t.applied])).toEqual([['projects', false, false], ['team', true, false]]);
    expect(fake.content.getType('projects')).toBeUndefined();
    expect(fake.content.getType('team')?.fields).toHaveLength(2);
    const allowed = await pushContentTypes(scoped, [project, smaller], { allowDestructive: true });
    expect(allowed.refused).toBe(false);
    expect(fake.content.getType('team')?.fields).toHaveLength(1);
    expect(fake.content.getType('projects')).toBeDefined();
  });

  it('refuses duplicate names before any request', async () => {
    const { fake, scoped } = server();
    await expect(pushContentTypes(scoped, [team, team])).rejects.toThrow(/team/);
    expect(fake.requests).toEqual([]);
  });
});

describe('contentSite', () => {
  it('writes, publishes and reads with typed data', async () => {
    const { site, scoped } = server();
    expect((await site.types.push([team, blog])).refused).toBe(false);
    const author = await site.entries(team).create({ name: 'Ann', slug: 'ann' });
    await site.entries(team).publish(author.id, { rev: author.rev });
    const made = await site.entries(blog).create({ title: 'Hello' }, { idempotencyKey: 'k1' });
    expectTypeOf(made.draft).toEqualTypeOf<DraftData<typeof blog> | null>();
    const saved = await site.entries(blog).saveDraft(made.id, made.rev, {
      title: 'Hello', slug: 'hello', body: 'Text', author: author.id, topics: ['Reliability'],
    });
    const live = await site.entries(blog).publish(made.id, { rev: saved.rev, note: 'first' });
    expect(live.state).toBe('live');
    expect((await site.entries(blog).get(made.id)).live?.data.title).toBe('Hello');
    expect((await site.entries(blog).list({ status: 'live', perPage: 5 })).per_page).toBe(5);

    const page = await site.delivery(blog).list({ filter: 'topics ~ "Reliability"', sort: '-published_at', perPage: 12 });
    expectTypeOf(page.items[0]!).toEqualTypeOf<LiveEntry<typeof blog>>();
    expectTypeOf(page.items[0]!.data.title).toEqualTypeOf<string>();
    expect([page.per_page, page.items[0]?.data.title]).toEqual([12, 'Hello']);
    const got = await site.delivery(blog).get('hello', { expand: ['author'], fields: ['title', 'author'] });
    expect(got.data.title).toBe('Hello');
    await expect(scoped.getEntry(made.id)).resolves.toMatchObject({ state: 'live' });
  });

  it('maps options to the wire and dates to RFC 3339', async () => {
    const { c, seen } = client(() => json(200, {}), { apiKey: 'cms' });
    const site = contentSite(c.app('o1', 'a1').content());
    const at = new Date('2099-12-18T09:00:00Z');
    await site.entries(blog).publish('e1', { rev: 2, at });
    await site.entries(blog).unpublish('e1', { rev: 3, at });
    await site.delivery(blog).get('hello', { previewToken: 'p.sig', expand: ['author'] });
    await site.delivery(every).single();
    expect(JSON.parse(seen[0]!.body!)).toEqual({ rev: 2, at: '2099-12-18T09:00:00.000Z' });
    expect(JSON.parse(seen[1]!.body!)).toEqual({ rev: 3, at: '2099-12-18T09:00:00.000Z' });
    expect(seen[2]!.headers.get('x-content-preview')).toBe('p.sig');
    expect(seen[2]!.url.search).toBe('?expand=author');
    expect(seen[3]!.url.pathname).toBe('/api/platform/orgs/o1/apps/a1/content/delivery/single/every');
  });

  it('refuses to list a single page', async () => {
    const { c, seen } = client(() => json(200, {}), { apiKey: 'cms' });
    const site = contentSite(c.app('o1', 'a1').content());
    await expect(site.delivery(every).list()).rejects.toMatchObject({ kind: 'invalid_argument' });
    expect(seen).toHaveLength(0);
  });
});
