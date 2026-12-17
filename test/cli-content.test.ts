// `copepod content push` and `pull`, run against the fake server.
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { typesSource } from '../src/cli/codegen.js';
import { runCli } from '../src/cli/run.js';
import { FakeCopepod } from '../src/testing/index.js';
import { json } from './helpers.js';

const KEY = 'push-key-secret';
const FIXTURE = './test/fixtures/content-types.ts';

function setup() {
  const server = new FakeCopepod({ apiKeys: { [KEY]: ['content:manage', 'content:write'] } });
  const out: string[] = [];
  const requests: string[] = [];
  const env: Record<string, string | undefined> = {
    COPEPOD_URL: 'https://copepod.test',
    COPEPOD_ORG_ID: 'org1',
    COPEPOD_APP_ID: 'app1',
    COPEPOD_CONTENT_KEY: KEY,
  };
  const fetch: typeof server.fetch = (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    requests.push(`${request.method} ${url.pathname.split('/content/')[1]}${url.search}`);
    return server.fetch(input, init);
  };
  const io = { out: (s: string) => out.push(s), err: (s: string) => out.push(s), fetch };
  const run = (...argv: string[]) => runCli(argv, env, io);
  return { server, out, env, io, requests, run, text: () => out.join('\n') };
}

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'copepod-cli-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** A types file holding the given definitions, importing the SDK from its sources. */
async function typesFile(name: string, body: string): Promise<string> {
  const sdk = pathToFileURL(path.resolve('src/content/index.ts')).href;
  const file = path.join(dir, name);
  await writeFile(file, body.replace('"@oreanmos/copepod-sdk/content"', JSON.stringify(sdk)));
  return file;
}

const builders = 'import { defineContentType, slug, text } from "@oreanmos/copepod-sdk/content";\n';

describe('copepod content push', () => {
  it('creates new types, prints the change list and never prints the key', async () => {
    const { server, out, env, io } = setup();

    const code = await runCli(['content', 'push', '--types', './test/fixtures/content-types.ts'], env, io);

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('blog: create type');
    expect(out.join('\n')).toContain('Applied.');
    expect(out.join('\n')).not.toContain('push-key-secret');
    expect((await server.content.getType('blog'))?.managed_by).toBe('code');
  });

  it('a second push of the same types prints No changes and sends no PUT without dry_run', async () => {
    const { run, out, requests, text } = setup();
    await run('content', 'push', '--types', FIXTURE);
    out.length = requests.length = 0;
    expect(await run('content', 'push', '--types', FIXTURE)).toBe(0);
    expect(text()).toContain('blog: no changes');
    expect(text()).toContain('No changes.');
    expect(requests.filter((r) => r.startsWith('PUT'))).toEqual(['PUT types/blog?dry_run=true']);
  });

  it('a destructive change is refused without the flag and applied with it', async () => {
    const { server, run, out, text } = setup();
    await run('content', 'push', '--types', FIXTURE);
    const made = await server.fetch('http://copepod.test/api/platform/orgs/org1/apps/app1/content/types/blog/entries', {
      method: 'POST',
      headers: { 'x-api-key': KEY },
      body: '{"data":{"title":"Hi"}}',
    });
    expect(made.status).toBe(201);
    const smaller = await typesFile(
      'smaller.ts',
      `${builders}export const blog = defineContentType("blog", { label: "Blog posts", path: "/blog/{slug}", public: true,
        fields: { title: text({ required: true, max: 120 }), slug: slug({ required: true, from: "title" }) } });`,
    );
    out.length = 0;
    expect(await run('content', 'push', '--types', smaller)).toBe(1);
    expect(text()).toMatch(/blog: remove field "body".*← destructive: loses data/);
    expect(text()).toContain('Refused: these changes lose data. Run again with --allow-destructive if that is what you want.');
    expect(text()).not.toContain('Applied.');
    expect(server.content.getType('blog')?.fields).toHaveLength(6);
    out.length = 0;
    expect(await run('content', 'push', '--types', smaller, '--allow-destructive')).toBe(0);
    expect(text()).toContain('Applied.');
    expect(server.content.getType('blog')?.fields).toHaveLength(2);
  });

  it('--dry-run applies nothing', async () => {
    const { server, run, requests, text } = setup();
    expect(await run('content', 'push', '--types', FIXTURE, '--dry-run')).toBe(0);
    expect(text()).toContain('blog: create type');
    expect(text()).not.toContain('Applied.');
    expect(requests).toEqual(['PUT types/blog?dry_run=true']);
    expect(server.content.getType('blog')).toBeUndefined();
  });

  it('a missing variable names it and exits 2', async () => {
    const { env, run, requests, text } = setup();
    delete env.COPEPOD_APP_ID;
    expect(await run('content', 'push', '--types', FIXTURE)).toBe(2);
    expect(text()).toContain('COPEPOD_APP_ID');
    expect(text()).not.toContain(KEY);
    expect(requests).toEqual([]);
  });

  it('never prints the key, not even when the server refuses it', async () => {
    const { env, run, server, out, text } = setup();
    env.COPEPOD_CONTENT_KEY = 'wrong-key-secret';
    server.intercept = () => new Response('{"status":401,"code":"unauthorized","message":"bad key wrong-key-secret"}', { status: 401 });
    expect(await run('content', 'push', '--types', FIXTURE)).toBe(1);
    expect(text()).toContain('unauthorized');
    expect(text()).not.toContain('wrong-key-secret');
    expect(out).toHaveLength(1);
  });

  it('says how to load a .ts file and exits 2 when the file has no types', async () => {
    const { run, text } = setup();
    const empty = await typesFile('empty.ts', 'export const nothing = 1;\n');
    expect(await run('content', 'push', '--types', empty)).toBe(2);
    expect(text()).toContain('No content types found');
    expect(await run('content', 'push', '--types', path.join(dir, 'missing.ts'))).toBe(2);
  });

  it('prints usage: exit 0 for help, 2 for a mistake', async () => {
    const { run, out, text } = setup();
    for (const argv of [[], ['--help'], ['content', '--help']]) {
      out.length = 0;
      expect(await run(...argv)).toBe(0);
      expect(text()).toContain('copepod content push --types <file>');
    }
    for (const argv of [['content'], ['deploy'], ['content', 'push'], ['content', 'push', '--key', 'x'], ['content', 'pull', '--types', 'x']]) {
      out.length = 0;
      expect(await run(...argv), argv.join(' ')).toBe(2);
      expect(text()).toContain('Usage');
    }
  });
});

/** What `pull` writes for this type. The admin's "Copy as TypeScript" writes the same. */
const PULLED = `import { blocks, defineContentType, image, list, markdown, number, object, relation, select, slug, text, url } from "@oreanmos/copepod-sdk/content";

export const team = defineContentType("team", {
  label: "Team",
  fields: {
    name: text({ required: true }),
  },
});

export const blog = defineContentType("blog", {
  label: "Blog posts",
  singular: "Blog post",
  path: "/blog/{slug}",
  public: true,
  titleField: "title",
  fields: {
    title: text({ required: true, max: 120 }),
    slug: slug({ label: "Address", required: true, from: "title" }),
    body: markdown(),
    cover: image({ help: "Wide pictures work best.", minWidth: 1200 }),
    order: number({ min: 0, integer: true }),
    link: url({ allowRelative: true }),
    topics: select({ values: ["Infrastructure", "Company news"], many: true, max: 5 }),
    author: relation({ required: true, to: "team" }),
    pictures: list({ of: image(), max: 12 }),
    links: list({
      of: object({
        fields: {
          label: text({ max: 60 }),
          url: url(),
        },
      }),
    }),
    sections: blocks({
      blocks: {
        quote: {
          label: "Quote",
          fields: {
            by: text(),
          },
        },
      },
    }),
  },
});

export default [team, blog];
`;

describe('copepod content pull', () => {
  async function seeded() {
    const s = setup();
    s.server.content.addType('team', { label: 'Team', kind: 'collection', public: false, review: false, managed_by: 'code', fields: [{ name: 'name', kind: 'text', required: true }] });
    s.server.content.addType('blog', {
      label: 'Blog posts', singular: 'Blog post', kind: 'collection', path: '/blog/{slug}', public: true, review: false,
      title_field: 'title', managed_by: 'code',
      fields: [
        { kind: 'text', name: 'title', max: 120, required: true },
        { name: 'slug', kind: 'slug', label: 'Address', from: 'title', required: true },
        { name: 'body', kind: 'markdown', required: false },
        { name: 'cover', kind: 'image', min_width: 1200, help: 'Wide pictures work best.' },
        { name: 'order', kind: 'number', min: 0, integer: true },
        { name: 'link', kind: 'url', allow_relative: true },
        { name: 'topics', kind: 'select', values: ['Infrastructure', 'Company news'], many: true, max: 5 },
        { name: 'author', kind: 'relation', to: 'team', many: false, required: true },
        { name: 'pictures', kind: 'list', of: { kind: 'image' }, max: 12 },
        { name: 'links', kind: 'list', of: { kind: 'object', fields: [{ name: 'label', kind: 'text', max: 60 }, { name: 'url', kind: 'url' }] } },
        { name: 'sections', kind: 'blocks', blocks: { quote: { label: 'Quote', fields: [{ name: 'by', kind: 'text' }] } } },
      ],
    });
    return s;
  }

  it('writes the defineContentType form, in order and without defaults', async () => {
    const { run, text, requests } = await seeded();
    const file = path.join(dir, 'pulled.ts');
    expect(await run('content', 'pull', '--out', file)).toBe(0);
    const [header, ...rest] = (await readFile(file, 'utf8')).split('\n');
    expect(header).toMatch(/^\/\/ Generated by `copepod content pull` on \d{4}-\d{2}-\d{2}\. Edit freely; push sends it back\.$/);
    expect(rest.join('\n')).toBe(PULLED);
    expect(requests.every((r) => r.startsWith('GET'))).toBe(true);
    expect(text().split('\n').at(-1)).toContain('until the next push');
  });

  it('writes code that push accepts unchanged', async () => {
    const { run, out, text, requests } = await seeded();
    const file = path.join(dir, 'pulled.ts');
    await run('content', 'pull', '--out', file);
    const again = await typesFile('again.ts', await readFile(file, 'utf8'));
    out.length = requests.length = 0;
    expect(await run('content', 'push', '--types', again)).toBe(0);
    expect(text()).toContain('No changes.');
  });

  it('pulls only the named types and renames a clashing constant', async () => {
    const { run, server } = await seeded();
    server.content.addType('text', { label: 'Text', kind: 'single', public: true, review: false, managed_by: 'admin', fields: [{ name: 'body', kind: 'markdown' }] });
    const file = path.join(dir, 'pulled.ts');
    expect(await run('content', 'pull', '--out', file, '--type', 'text')).toBe(0);
    const written = await readFile(file, 'utf8');
    expect(written).toContain('export const textType = defineContentType("text", {\n  label: "Text",\n  kind: "single",\n  public: true,\n');
    expect(written).toContain('export default [textType];');
    expect(written).not.toContain('blog');
    expect(await run('content', 'pull', '--out', path.join(dir, 'x.ts'), '--type', 'nope')).toBe(1);
  });

  it('refuses to overwrite without --force', async () => {
    const { run, text } = await seeded();
    const file = path.join(dir, 'pulled.ts');
    await writeFile(file, 'mine');
    expect(await run('content', 'pull', '--out', file)).toBe(1);
    expect(text()).toContain('pulled.ts');
    expect(await readFile(file, 'utf8')).toBe('mine');
    expect(await run('content', 'pull', '--out', file, '--force')).toBe(0);
    expect(await readFile(file, 'utf8')).toContain('defineContentType');
  });
});

describe('copepod content pull against a server that cannot be trusted', () => {
  const info = (name: string) => ({
    name, label: 'Blog', kind: 'collection', public: true, review: false, managed_by: 'code', fields: [],
  });
  /** A server that lists `blog` and answers every type with `reply`. */
  function odd(reply: unknown) {
    const out: string[] = [];
    const env = { COPEPOD_URL: 'https://copepod.test', COPEPOD_ORG_ID: 'org1', COPEPOD_APP_ID: 'app1', COPEPOD_CONTENT_KEY: KEY };
    const fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const path = new URL(new Request(input, init).url).pathname;
      return json(200, path.endsWith('/content/types') ? { items: [{ name: 'blog' }] } : reply);
    };
    const io = { out: (s: string) => out.push(s), err: (s: string) => out.push(s), fetch };
    return { out, run: (...argv: string[]) => runCli(argv, env, io) };
  }

  it('refuses an answer for another type than the one asked for, and writes nothing', async () => {
    const file = path.join(dir, 'pulled.ts');
    for (const name of ['other', 'blog"; process.exit(7); //']) {
      const { run, out } = odd(info(name));
      expect(await run('content', 'pull', '--out', file)).toBe(1);
      expect(out.join('\n')).toContain('invalid_argument');
      await expect(readFile(file, 'utf8')).rejects.toThrow();
    }
  });

  it('never writes a type name that is not a type name', () => {
    for (const name of ['blog"; evil(); //', 'Blog', '1blog', 'a-b', '', 'a'.repeat(41), 'blog\n']) {
      expect(() => typesSource([info(name) as never], '2026-12-17'), name).toThrow(/type name/);
    }
    expect(typesSource([info('blog') as never], '2026-12-17')).toContain('defineContentType("blog"');
  });
});

describe('the address of the server', () => {
  it.each([
    'http://copepod.example.com',
    'ftp://copepod.example.com',
    'copepod.example.com',
    'http://localhost.example.com',
    'http://127.0.0.1.example.com',
    'http://user:pass@copepod.example.com',
  ])('is refused when it is %s', async (url) => {
    const { run, env, out, requests } = setup();
    env.COPEPOD_URL = url;
    expect(await run('content', 'push', '--types', FIXTURE)).toBe(2);
    expect(out.join('\n')).toContain('COPEPOD_URL');
    expect(out.join('\n')).not.toContain('user:pass');
    expect(requests).toEqual([]);
  });

  it.each(['https://copepod.example.com', 'http://localhost:8080', 'http://127.0.0.1:8080', 'http://[::1]:8080'])('is accepted when it is %s', async (url) => {
    const { run, env, out } = setup();
    env.COPEPOD_URL = url;
    await run('content', 'push', '--types', FIXTURE, '--dry-run');
    expect(out.join('\n')).not.toContain('COPEPOD_URL');
  });
});
