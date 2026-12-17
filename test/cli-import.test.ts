// `copepod content import`, run against the fake server.
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { splitFrontMatter } from '../src/cli/frontmatter.js';
import { runCli } from '../src/cli/run.js';
import { FakeCopepod } from '../src/testing/index.js';
import { blog } from './fixtures/content-types.js';

const KEY = 'import-key-secret';
const FIXTURE = './test/fixtures/import';
const PNG = './test/fixtures/import/images/racks.png';

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'copepod-import-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});
const stateFile = () => path.join(dir, 'state.json');

/** Write `files` under `dir/posts` and return that folder. */
async function folder(files: Record<string, string | Uint8Array>): Promise<string> {
  const root = path.join(dir, 'posts');
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), content);
  }
  return root;
}

function setup() {
  const server = new FakeCopepod({ apiKeys: { [KEY]: ['content:manage', 'content:write', 'content:publish'] } });
  server.content.addType('blog', blog.definition());
  const out: string[] = [];
  const env = { COPEPOD_URL: 'https://copepod.test', COPEPOD_ORG_ID: 'org1', COPEPOD_APP_ID: 'app1', COPEPOD_CONTENT_KEY: KEY };
  const io = { out: (s: string) => out.push(s), err: (s: string) => out.push(s), fetch: server.fetch };
  const run = (from: string, ...flags: string[]) =>
    runCli(['content', 'import', from, '--type', 'blog', '--state', stateFile(), ...flags], env, io);
  const bySlug = (slug: string) => server.content.entries('blog').find((e) => e.slug === slug)!;
  return { server, out, env, io, run, bySlug, text: () => out.join('\n') };
}

describe('copepod content import', () => {
  it('imports every file as a draft and is safe to run twice', async () => {
    const { server, env, io, out } = setup();
    const args = ['content', 'import', './test/fixtures/import', '--type', 'blog', '--state', stateFile()];

    expect(await runCli(args, env, io)).toBe(0);
    expect(await runCli(args, env, io)).toBe(0);

    const entries = server.content.entries('blog');
    expect(entries).toHaveLength(2);
    expect(entries.every((e) => e.state === 'draft')).toBe(true);
    const post = entries.find((e) => e.slug === 'keeping-every-write')!;
    expect(post.draft!.title).toBe('Keeping every write when a server dies');
    expect(post.draft!.body).toMatch(/!\[The racks\]\(media:m_[a-z0-9]+\)/);
    expect(post.draft!.cover).toEqual({ id: expect.stringMatching(/^m_/), alt: '' });
    expect(post.draft!.topics).toEqual(['Reliability']);
    expect(server.content.mediaCount()).toBe(1);
    expect(out.filter((l) => l.startsWith('skipped (exists)'))).toHaveLength(2);
    expect(JSON.parse(await readFile(stateFile(), 'utf8'))).toMatchObject({ version: 1, media: {} });
  });

  it('a file without front matter uses its name as the slug', async () => {
    const { run, bySlug } = setup();
    expect(await run(await folder({ 'My First Note.md': 'Just text.\n' }))).toBe(0);
    expect(bySlug('my-first-note').draft).toMatchObject({ slug: 'my-first-note', body: 'Just text.' });
  });

  it('drops a date prefix from the slug and reads CRLF files', async () => {
    const { run, bySlug } = setup();
    const posts = await folder({
      'sub/2025-01-31-Ærø & café.markdown': '---\r\ntitle: Dates\r\n---\r\nOne.\r\n',
      'bundle/index.md': '---\ntitle: Bundle\n---\nTwo.\n',
    });
    expect(await run(posts)).toBe(0);
    expect(bySlug('aero-cafe').draft).toMatchObject({ title: 'Dates', body: 'One.' });
    expect(bySlug('bundle').draft).toMatchObject({ title: 'Bundle' });
  });

  it('converts front matter by kind and warns about what it drops', async () => {
    const { run, bySlug, server, text } = setup();
    server.content.addType('blog', {
      label: 'Blog', kind: 'collection', path: '/blog/{slug}', managed_by: 'code',
      fields: [
        { name: 'title', kind: 'text' }, { name: 'slug', kind: 'slug', from: 'title' }, { name: 'day', kind: 'date' },
        { name: 'at', kind: 'datetime' }, { name: 'rank', kind: 'number' }, { name: 'star', kind: 'boolean' },
        { name: 'tags', kind: 'select', values: ['a', 'b'], many: true }, { name: 'body', kind: 'markdown' },
      ],
    });
    const posts = await folder({
      'x.md': '---\ntitle: 2026\nslug: "My Slug!"\nday: 2026-11-26\nat: 2026-11-26 10:30\nrank: 3\nstar: yes please\ntags: [a, z]\nlayout: post\ndate: 2026-01-01\n---\nB\n',
    });
    expect(await run(posts)).toBe(0);
    expect(bySlug('my-slug').draft).toEqual({
      title: '2026', slug: 'my-slug', day: '2026-11-26', at: '2026-11-26T10:30:00.000Z', rank: 3, tags: ['a'], body: 'B',
    });
    for (const word of ['layout', 'date', 'star', '"z"']) expect(text()).toMatch(new RegExp(`warning x\\.md: .*${word}`));
  });


  it('front matter `title` fills the type\'s title field when the type has no `title` field', async () => {
    const { run, bySlug, server, text } = setup();
    server.content.addType('blog', {
      label: 'Projects', kind: 'collection', path: '/work/{slug}', managed_by: 'code',
      fields: [
        { name: 'name', kind: 'text', required: true }, { name: 'slug', kind: 'slug', from: 'name', required: true },
        { name: 'summary', kind: 'text' }, { name: 'body', kind: 'markdown' },
      ],
    });
    const posts = await folder({
      'copepod.md': '---\ntitle: Copepod\nsummary: A backend\n---\nBody.\n',
      'both.md': '---\ntitle: Ignored\nname: Kept\n---\nBody.\n',
    });
    expect(await run(posts, '--publish')).toBe(0);
    expect(bySlug('copepod')).toMatchObject({ state: 'live' });
    expect(bySlug('copepod').live!.data).toMatchObject({ name: 'Copepod', summary: 'A backend' });
    expect(bySlug('both').live!.data).toMatchObject({ name: 'Kept' });
    expect(text()).not.toMatch(/warning copepod\.md: title/);
    expect(text()).toMatch(/warning both\.md: title is not a field/);
  });

  it('--publish publishes, except files with draft: true', async () => {
    const { run, bySlug, text } = setup();
    const posts = await folder({
      'a.md': '---\ntitle: A\n---\nA\n',
      'b.md': '---\ntitle: B\ndraft: true\n---\nB\n',
      'c.md': 'No title.\n',
    });
    expect(await run(posts, '--publish')).toBe(1);
    expect([bySlug('a').state, bySlug('b').state, bySlug('c').state]).toEqual(['live', 'draft', 'draft']);
    expect(text()).toContain('published a.md');
    expect(text()).toContain('created b.md');
    expect(text()).toMatch(/failed c\.md: .*Title is required\./);
  });

  it('--update saves a new draft with the current rev and leaves live data alone', async () => {
    const { run, bySlug, text } = setup();
    const posts = await folder({ 'a.md': '---\ntitle: Old\n---\nOld body\n' });
    await run(posts, '--publish');
    await writeFile(path.join(posts, 'a.md'), '---\ntitle: New\n---\nNew body\n');
    expect(await run(posts, '--update')).toBe(0);
    expect(text()).toContain('updated a.md');
    expect(bySlug('a').draft).toMatchObject({ title: 'New', body: 'New body' });
    expect(bySlug('a').live).toMatchObject({ title: 'Old' });
    await writeFile(path.join(posts, 'a.md'), '---\ntitle: Newer\n---\nNewer body\n');
    expect(await run(posts, '--update')).toBe(0);
    expect(bySlug('a').draft).toMatchObject({ title: 'Newer' });
  });

  it('--dry-run sends nothing when the types file has the type', async () => {
    const { run, server, text } = setup();
    expect(await run(FIXTURE, '--dry-run', '--types', './test/fixtures/content-types.ts')).toBe(0);
    expect(server.log).toEqual([]);
    expect(text()).toContain('would create hello.md');
    expect(text()).toContain('would upload images/racks.png');
    await expect(readFile(stateFile(), 'utf8')).rejects.toThrow();
  });

  it('--dry-run without a types file only reads', async () => {
    const { run, server, text } = setup();
    await run(await folder({ 'hello.md': 'Hi\n' }));
    server.log.length = 0;
    expect(await run(FIXTURE, '--dry-run')).toBe(0);
    expect(server.log.filter((l) => !l.startsWith('GET'))).toEqual([]);
    expect(text()).toContain('would skip (exists) hello.md');
    expect(text()).toContain('would create 2026-11-26-keeping-every-write.md');
  });

  it('refuses a picture outside the folder and skips an SVG', async () => {
    const { run, server, text, bySlug } = setup();
    await writeFile(path.join(dir, 'secret.png'), await readFile(PNG));
    const posts = await folder({
      'a.md': '---\ncover: ../secret.png\n---\n![x](../../secret.png) ![y](../secret.png) ![logo](logo.svg) ![gone](no.png) ![web](https://example.com/w.png)\n',
      'logo.svg': '<svg/>',
    });
    expect(await run(posts)).toBe(0);
    expect(server.content.mediaCount()).toBe(0);
    expect(bySlug('a').draft!.cover).toBeUndefined();
    expect(bySlug('a').draft!.body).toContain('![y](../secret.png)');
    expect(text()).toMatch(/warning a\.md: \.\.\/secret\.png is outside the folder/);
    expect(text()).toMatch(/warning a\.md: logo\.svg.*SVG/);
    expect(text()).toMatch(/warning a\.md: no\.png.*not found/);
    expect(text()).not.toContain(dir);
  });

  it('uploads the same picture once, rewrites links, and leaves code alone', async () => {
    const { run, server, bySlug } = setup();
    const png = await readFile(PNG);
    const posts = await folder({
      'one.md': '[![a](img/p%20q.png "t")](img/copy.png) `![c](img/p%20q.png)`\n\n```\n![c](img/copy.png)\n```\n\n[r]: <img/p q.png>\n[other](two.md)\n',
      'two.md': '![b](img/copy.png)\n',
      'img/p q.png': png,
      'img/copy.png': png,
    });
    expect(await run(posts)).toBe(0);
    expect(server.content.mediaCount()).toBe(1);
    const id = /media:(m_\w+)/.exec(String(bySlug('two').draft!.body))![1]!;
    expect(bySlug('one').draft!.body).toBe(
      `[![a](media:${id} "t")](media:${id}) \`![c](img/p%20q.png)\`\n\n\`\`\`\n![c](img/copy.png)\n\`\`\`\n\n[r]: media:${id}\n[other](two.md)`,
    );
  });

  it('uploads again when the server no longer has the picture', async () => {
    const { run, server } = setup();
    const posts = await folder({ 'a.md': '![a](p.png)\n', 'p.png': await readFile(PNG) });
    await run(posts);
    const state = JSON.parse(await readFile(stateFile(), 'utf8')) as { media: Record<string, string> };
    const [hash] = Object.keys(state.media);
    await writeFile(stateFile(), JSON.stringify({ version: 1, media: { [hash!]: 'm_gone' } }));
    await writeFile(path.join(posts, 'b.md'), '![a](p.png)\n');
    expect(await run(posts)).toBe(0);
    expect(server.content.mediaCount()).toBe(2);
  });

  it('a type without a markdown field exits 2 unless --body-field is given', async () => {
    const { run, server, bySlug, text } = setup();
    server.content.addType('blog', {
      label: 'Blog', kind: 'collection', path: '/blog/{slug}', managed_by: 'code',
      fields: [{ name: 'slug', kind: 'slug' }, { name: 'intro', kind: 'long_text' }],
    });
    const posts = await folder({ 'a.md': 'Body\n' });
    expect(await run(posts)).toBe(2);
    expect(text()).toContain('--body-field');
    expect(server.log.every((l) => l.startsWith('GET'))).toBe(true);
    expect(await run(posts, '--body-field', 'intro')).toBe(0);
    expect(bySlug('a').draft).toMatchObject({ intro: 'Body' });
  });

  it('finds relations by slug, and reports two files with one address', async () => {
    const { run, server, bySlug, text } = setup();
    server.content.addType('team', {
      label: 'Team', kind: 'collection', path: '/team/{slug}', managed_by: 'code',
      fields: [{ name: 'name', kind: 'text' }, { name: 'slug', kind: 'slug' }],
    });
    server.content.addType('blog', {
      label: 'Blog', kind: 'collection', path: '/blog/{slug}', managed_by: 'code',
      fields: [{ name: 'slug', kind: 'slug' }, { name: 'author', kind: 'relation', to: 'team' }, { name: 'body', kind: 'markdown' }],
    });
    const made = await server.fetch('http://copepod.test/api/platform/orgs/org1/apps/app1/content/types/team/entries', {
      method: 'POST',
      headers: { 'x-api-key': KEY },
      body: '{"data":{"name":"Ann","slug":"ann"}}',
    });
    const ann = ((await made.json()) as { id: string }).id;
    const posts = await folder({ 'a.md': '---\nauthor: ann\n---\nA\n', 'x/a.md': 'Again\n' });
    expect(await run(posts)).toBe(1);
    expect(bySlug('a').draft).toMatchObject({ author: ann });
    expect(text()).toMatch(/failed x\/a\.md: .*a\.md/);
  });

  it('the key never appears in output', async () => {
    const { run, server, text } = setup();
    server.intercept = (request) =>
      request.method === 'POST'
        ? new Response(JSON.stringify({ status: 400, code: 'oops', message: `bad ${KEY}` }), { status: 400 })
        : undefined;
    expect(await run(await folder({ 'a.md': 'A\n' }))).toBe(1);
    expect(text()).toContain('failed a.md');
    expect(text()).not.toContain(KEY);
  });

  it('warns about a slug the type cannot keep', async () => {
    const { run, server, text } = setup();
    server.content.addType('blog', { label: 'Blog', kind: 'collection', managed_by: 'code', fields: [{ name: 'body', kind: 'markdown' }] });
    expect(await run(await folder({ 'a.md': '---\nslug: here\n---\nA\n' }))).toBe(0);
    expect(text()).toContain('has no slug field');
    expect(text()).toContain('warning a.md: slug is not a field of blog');
    expect(server.content.entries('blog')[0]!.draft).toEqual({ body: 'A' });
  });

  it('refuses what it cannot do before sending', async () => {
    const { run, env, io, server, text } = setup();
    expect(await run(path.join(dir, 'nowhere'))).toBe(2);
    expect(await runCli(['content', 'import', '--type', 'blog'], env, io)).toBe(2);
    expect(await runCli(['content', 'import', FIXTURE], env, io)).toBe(2);
    await writeFile(stateFile(), 'not json');
    expect(await run(FIXTURE)).toBe(1);
    expect(await readFile(stateFile(), 'utf8')).toBe('not json');
    expect(server.log.filter((l) => !l.startsWith('GET'))).toEqual([]);
    expect(await runCli(['--help'], env, io)).toBe(0);
    expect(text()).toContain('copepod content import <folder> --type <name>');
  });
});

describe('front matter that must not turn a draft into a post', () => {
  it('reads a fence with trailing spaces and a closing line of three dots', () => {
    expect(splitFrontMatter('---  \ntitle: A\n---\t\nBody\n')).toEqual({ data: { title: 'A' }, body: 'Body\n' });
    expect(splitFrontMatter('---\r\ntitle: A\r\n...\r\nBody')).toEqual({ data: { title: 'A' }, body: 'Body' });
    expect(splitFrontMatter('﻿---\ntitle: A\n---\nBody')).toEqual({ data: { title: 'A' }, body: 'Body' });
  });

  it('refuses a fence that is never closed, and leaves text that has none alone', () => {
    expect(() => splitFrontMatter('---\ndraft: true\ntitle: A\nBody')).toThrow(/not closed/);
    expect(() => splitFrontMatter('--- \ndraft: true\nBody')).toThrow(/not closed/);
    expect(splitFrontMatter('Text\n---\ndraft: true\n---\n')).toMatchObject({ data: {} });
  });

  it('--publish keeps every spelling of a draft as a draft, and warns about a value it cannot read', async () => {
    const { run, bySlug, text } = setup();
    const post = (draft: string) => `---  \ntitle: T\ndraft: ${draft}\n---\nB\n`;
    const posts = await folder({
      'yes.md': post('yes'), 'caps.md': post('YES'), 'title.md': post('Yes'), 'truthy.md': post('TRUE'), 'quoted.md': post('"true"'),
      'maybe.md': post('maybe'), 'one.md': post('1'), 'list.md': post('[a]'),
      'no.md': post('no'), 'false.md': post('false'), 'quotedno.md': post('"False"'), 'bare.md': '---\ntitle: T\n---\nB\n',
    });
    expect(await run(posts, '--publish')).toBe(0);
    const state = (slug: string) => bySlug(slug).state;
    for (const slug of ['yes', 'caps', 'title', 'truthy', 'quoted', 'maybe', 'one', 'list']) expect([slug, state(slug)]).toEqual([slug, 'draft']);
    for (const slug of ['no', 'false', 'quotedno', 'bare']) expect([slug, state(slug)]).toEqual([slug, 'live']);
    for (const file of ['maybe', 'one', 'list']) expect(text()).toMatch(new RegExp(`warning ${file}\\.md: draft .*true or false`));
    for (const file of ['yes', 'truthy', 'no']) expect(text()).not.toMatch(new RegExp(`warning ${file}\\.md: draft`));
  });
});

describe('the state file is written safely', () => {
  it('does not use a name another process could have planted', async () => {
    const { run } = setup();
    const planted = `${stateFile()}.tmp`;
    await writeFile(planted, 'precious');
    const posts = await folder({ 'a.md': '![a](p.png)\n', 'p.png': await readFile(PNG) });

    expect(await run(posts)).toBe(0);

    expect(await readFile(planted, 'utf8')).toBe('precious');
    expect(JSON.parse(await readFile(stateFile(), 'utf8'))).toMatchObject({ version: 1 });
    expect((await readdir(dir)).filter((n) => n.includes('state.json'))).toEqual(['state.json', 'state.json.tmp']);
  });

  it('never writes through a link at the old temporary name', async () => {
    const { run } = setup();
    const victim = path.join(dir, 'victim.txt');
    await writeFile(victim, 'keep');
    await symlink(victim, `${stateFile()}.tmp`).catch(() => undefined);
    const posts = await folder({ 'a.md': '![a](p.png)\n', 'p.png': await readFile(PNG) });

    expect(await run(posts)).toBe(0);

    expect(await readFile(victim, 'utf8')).toBe('keep');
  });
});
