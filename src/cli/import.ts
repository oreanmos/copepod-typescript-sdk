// `copepod content import`: each Markdown file becomes a draft entry. Nothing
// is published without `--publish`, and a second run creates nothing twice.
import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import type { ContentTypeDef } from '../content/define.js';
import type { WireField } from '../content/wire.js';
import { CopepodError } from '../core/errors.js';
import type { JsonObject } from '../core/json.js';
import type { ContentEntry } from '../models/content_entries.js';
import type { ScopedContentClient } from '../scoped.js';
import { splitFrontMatter } from './frontmatter.js';
import { markdownFiles, slugFromName, type MarkdownFile } from './import-files.js';
import { slugFieldOf, slugIndex, type SlugIndex, type SlugType } from './import-index.js';
import { convert, type MapContext } from './import-map.js';
import { loadState, localPath, Pictures } from './import-media.js';
import { rewriteLinks } from './markdown-links.js';
import { loadTypes } from './push.js';
import { slugify } from './slugify.js';
import { UsageError } from './usage.js';

export interface ImportFlags {
  folder: string;
  type: string;
  types?: string;
  bodyField?: string;
  publish: boolean;
  update: boolean;
  dryRun: boolean;
  state: string;
}

interface Target extends SlugType {
  kind: string;
  /** The type's `title_field`; absent when the server's default (the first text field) applies. */
  title_field?: string | null;
}

/** The field a Markdown file's `title` belongs in when the type has no field of that name. */
function titleFieldOf(type: Target): string | undefined {
  if (type.fields.some((f) => f.name === 'title')) return undefined;
  return type.title_field ?? type.fields.find((f) => f.kind === 'text')?.name;
}

/** What every file of one run shares. */
interface Run {
  scoped: ScopedContentClient;
  flags: ImportFlags;
  type: Target;
  bodyField: string;
  /** `null` in a dry run that asks the server nothing. */
  index: SlugIndex | null;
  related: Map<string, { type: SlugType; index: SlugIndex }>;
  pictures: Pictures;
  /** Slug → the file of this run that has it. */
  slugs: Map<string, string>;
  totals: Record<'created' | 'updated' | 'published' | 'skipped' | 'failed', number>;
  out(line: string): void;
}

const shape = (fields: readonly WireField[]) => fields.map((f) => `${f.name}:${f.kind}`).sort().join();

/** The server's definition is the truth; a types file only warns, or serves a dry run. */
async function targetType(scoped: ScopedContentClient, flags: ImportFlags, out: (line: string) => void) {
  let declared: ContentTypeDef | undefined;
  if (flags.types) {
    declared = (await loadTypes(flags.types)).find((t) => t.name === flags.type);
    if (!declared) out(`warning: ${flags.types} has no type ${flags.type}.`);
  }
  if (flags.dryRun && declared) {
    return { offline: true, type: { ...declared.definition(), name: flags.type } as Target };
  }
  const info = await scoped.getType(flags.type);
  const type: Target = {
    name: info.name,
    kind: info.kind,
    path: info.path,
    title_field: info.title_field,
    fields: info.fields as unknown as WireField[],
  };
  if (declared) {
    const definition = declared.definition();
    if (shape(definition.fields) !== shape(type.fields) || (definition.path ?? null) !== (type.path ?? null)) {
      out(`warning: ${flags.types} and the server differ for ${flags.type}; the server's type is used. See content push.`);
    }
  }
  return { offline: false, type };
}

function bodyFieldOf(type: Target, chosen: string | undefined): string {
  if (type.kind === 'single') throw new UsageError(`${type.name} is a single page: import works on collection types.`);
  if (chosen !== undefined) {
    const field = type.fields.find((f) => f.name === chosen);
    if (field && ['markdown', 'long_text', 'text'].includes(field.kind)) return chosen;
    throw new UsageError(`--body-field must name a text or Markdown field of ${type.name}.`);
  }
  const markdown = type.fields.find((f) => f.kind === 'markdown');
  if (!markdown) throw new UsageError(`${type.name} has no Markdown field. Choose the field for the text with --body-field.`);
  return markdown.name;
}

/** An entry of type `to` by id or slug. */
async function lookUp(run: Run, to: string, value: string): Promise<string | null> {
  if (!run.index) return value;
  let found = to === run.type.name ? { type: run.type as SlugType, index: run.index } : run.related.get(to);
  if (!found) {
    const info = await run.scoped.getType(to);
    const type: SlugType = { name: to, path: info.path, fields: info.fields as unknown as WireField[] };
    found = { type, index: await slugIndex(run.scoped, type) };
    run.related.set(to, found);
  }
  if (found.index.ids.has(value)) return value;
  return found.index.bySlug.get(value) ?? found.index.bySlug.get(slugify(value)) ?? null;
}

/** Link targets that are pages, not files to upload. */
const PAGES = ['', '.md', '.markdown', '.html', '.htm'];

function withMedia(run: Run, markdown: string, from: string, warn: (message: string) => void): Promise<string> {
  return rewriteLinks(markdown, async (link) => {
    const local = localPath(link.target);
    if (local === null || (!link.image && PAGES.includes(path.extname(local).toLowerCase()))) return null;
    const alt = link.image ? link.text : '';
    const id = await run.pictures.id({ from, target: link.target, alt, picturesOnly: false, warn });
    return id === null ? null : `media:${id}`;
  });
}

/** The draft values of one file. */
async function draftOf(run: Run, file: MarkdownFile, matter: Record<string, unknown>, body: string, slug: string): Promise<JsonObject> {
  const from = path.dirname(file.path);
  const warn = (message: string) => run.out(`warning ${file.name}: ${message}`);
  const context: MapContext = {
    picture: (target, picturesOnly) => run.pictures.id({ from, target, alt: '', picturesOnly, warn }),
    relation: (to, value) => lookUp(run, to, value),
    warn,
  };
  const slugField = slugFieldOf(run.type);
  const titleField = titleFieldOf(run.type);
  const data: JsonObject = {};
  for (const [key, value] of Object.entries(matter)) {
    // `title:` in the file is the type's title field (a project's `name`), unless the file sets that too.
    const name = key === 'title' && titleField && matter[titleField] === undefined ? titleField : key;
    if (value === null || (slugField && (name === 'slug' || name === slugField))) continue;
    const field = run.type.fields.find((f) => f.name === name);
    if (!field) {
      if (name !== 'draft') warn(`${name} is not a field of ${run.type.name}; the value was dropped`);
      continue;
    }
    const converted = await convert(field, value, name, context);
    if (converted !== undefined) data[name] = converted;
  }
  const written = body.replace(/^(?:[ \t]*\n)+/, '').trimEnd();
  if (written) data[run.bodyField] = await withMedia(run, written, from, warn);
  if (slugField && slug) data[slugField] = slug;
  return data;
}

function slugOf(run: Run, file: MarkdownFile, matter: Record<string, unknown>): string {
  const field = slugFieldOf(run.type);
  if (!field) return '';
  const given = matter.slug ?? matter[field];
  const slug = typeof given === 'string' || typeof given === 'number' ? slugify(String(given)) : '';
  if (slug && slug !== String(given)) run.out(`warning ${file.name}: the address ${JSON.stringify(given)} became ${slug}`);
  const address = slug || slugFromName(file.name);
  if (!address) run.out(`warning ${file.name}: no address can be made from the file name; set slug in the front matter`);
  return address;
}

/** Create the entry, or save a new draft of the one with this slug. */
async function store(run: Run, file: MarkdownFile, bytes: Uint8Array, existing: string | undefined, data: JsonObject): Promise<ContentEntry> {
  if (existing !== undefined) {
    const entry = await run.scoped.getEntry(existing);
    // A draft is replaced as a whole: keep what the file does not say.
    const base = (entry.draft ?? entry.live?.data ?? {}) as JsonObject;
    return run.scoped.saveDraft(existing, entry.rev, { ...base, ...data });
  }
  const hash = createHash('sha256').update(`${file.name}\0`).update(bytes).digest('hex');
  return run.scoped.createEntry(run.type.name, data, `import:${run.type.name}:${hash}`.slice(0, 160));
}

function describe(e: unknown): string {
  if (!(e instanceof CopepodError)) return e instanceof Error ? e.message : String(e);
  const problems = (e.contentProblems ?? []).map((p) => ` ${p.message}`).join('');
  return `${e.message} (${e.code ?? e.kind})${problems}`;
}

async function publishDraft(run: Run, entry: ContentEntry): Promise<void> {
  try {
    await run.scoped.publish(entry.id, { rev: entry.rev });
  } catch (e) {
    throw new Error(`${describe(e)} (the draft was saved)`);
  }
  run.totals.published++;
}

/**
 * Whether the file says it is a draft: `true` or `yes` in any case, as a YAML boolean or as
 * text. A value that is neither a yes nor a no is a draft too, with a warning, so that a
 * misspelt `draft` never publishes the file.
 */
function isDraft(run: Run, file: MarkdownFile, value: unknown): boolean {
  if (value === undefined || value === null || value === false) return false;
  if (value === true) return true;
  const word = typeof value === 'string' ? value.trim().toLowerCase() : null;
  if (word === 'true' || word === 'yes') return true;
  if (word === 'false' || word === 'no' || word === '') return false;
  run.out(`warning ${file.name}: draft is not true or false; the file was kept as a draft`);
  return true;
}

async function importFile(run: Run, file: MarkdownFile): Promise<void> {
  const bytes = await readFile(file.path);
  const { data: matter, body } = splitFrontMatter(new TextDecoder().decode(bytes));
  const slug = slugOf(run, file, matter);
  if (slug) {
    const other = run.slugs.get(slug);
    if (other !== undefined) throw new Error(`the address ${slug} is already used by ${other}`);
    run.slugs.set(slug, file.name);
  }
  const existing = slug ? run.index?.bySlug.get(slug) : undefined;
  const { dryRun, update } = run.flags;
  if (existing !== undefined && !update) {
    run.totals.skipped++;
    return run.out(`${dryRun ? 'would skip' : 'skipped'} (exists) ${file.name}`);
  }
  const data = await draftOf(run, file, matter, body, slug);
  const publish = run.flags.publish && !isDraft(run, file, matter.draft);
  const done = existing === undefined ? 'created' : 'updated';
  if (dryRun) {
    run.totals[done]++;
    if (publish) run.totals.published++;
    return run.out(`would ${existing === undefined ? 'create' : 'update'}${publish ? ' and publish' : ''} ${file.name}`);
  }
  const entry = await store(run, file, bytes, existing, data);
  run.totals[done]++;
  if (slug) run.index?.bySlug.set(slug, entry.id);
  run.index?.ids.add(entry.id);
  if (publish) await publishDraft(run, entry);
  run.out(`${publish ? 'published' : done} ${file.name}`);
}

export async function importFolder(scoped: ScopedContentClient, flags: ImportFlags, out: (line: string) => void): Promise<number> {
  const folder = path.resolve(flags.folder);
  if (!(await stat(folder).catch(() => null))?.isDirectory()) throw new UsageError(`${flags.folder} is not a folder.`);
  const root = await realpath(folder);
  const state = await loadState(flags.state);
  const { offline, type } = await targetType(scoped, flags, out);
  const bodyField = bodyFieldOf(type, flags.bodyField);
  const files = await markdownFiles(root);
  if (!files.length) out(`No Markdown files found in ${flags.folder}.`);
  if (offline) out('Dry run from the types file: the server was not asked which entries exist.');
  if (!slugFieldOf(type)) {
    out(`warning: ${type.name} has no slug field, so existing entries cannot be recognised: a later run imports the files again.`);
  }
  const run: Run = {
    scoped,
    flags,
    type,
    bodyField,
    index: offline ? null : await slugIndex(scoped, type),
    related: new Map(),
    pictures: new Pictures(scoped, root, flags.state, state, flags.dryRun, out),
    slugs: new Map(),
    totals: { created: 0, updated: 0, published: 0, skipped: 0, failed: 0 },
    out,
  };
  // One at a time: the output stays in order and the rate limits are not hit.
  for (const file of files) {
    try {
      await importFile(run, file);
    } catch (e) {
      run.totals.failed++;
      // File system messages name full paths; logs should not.
      out(`failed ${file.name}: ${describe(e).split(root + path.sep).join('')}`);
    }
  }
  const counts = Object.entries(run.totals).map(([what, n]) => `${n} ${what}`);
  out(`${flags.dryRun ? 'Dry run, nothing was uploaded or changed' : 'Done'}: ${counts.join(', ')}.`);
  return run.totals.failed ? 1 : 0;
}
