// The delivery routes of the fake: live entries in the shapes of reference.md §9.
import type { FakeContentField, FakeContentType } from './fake-content-diff.js';
import { FakeFilterError, matchesFakeFilter, parseFakeFilter } from './fake-filter.js';
import { Fail, json, type FakeRow } from './fake-http.js';

export interface FakeContentMedia {
  id: string;
  rev: number;
  filename: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string;
  public: boolean;
  url: string;
  created: string;
  updated: string;
}

/** One live entry as delivery sees it. */
export interface FakeLiveEntry {
  id: string;
  slug: string | null;
  version: number;
  published_at: string;
  updated_at: string;
  data: FakeRow;
}

export interface FakeDeliverySource {
  type: string;
  def: FakeContentType;
  entries: FakeLiveEntry[];
  media: ReadonlyMap<string, FakeContentMedia>;
  isLive(entryId: string): boolean;
}

export function entryPath(def: FakeContentType, slug: string | null): string | null {
  if (!def.path) return null;
  if (!def.path.includes('{slug}')) return def.path;
  return slug ? def.path.replace('{slug}', slug) : null;
}

const isRow = (raw: unknown): raw is FakeRow => typeof raw === 'object' && raw !== null && !Array.isArray(raw);

/** The members of an object or block that are there: an optional one may be absent. */
function members(source: FakeDeliverySource, fields: FakeContentField[], raw: FakeRow): FakeRow {
  return Object.fromEntries(fields.filter((f) => f.name in raw).map((f) => [f.name, value(source, f, raw[f.name])]));
}

/** `null` when there is nothing to show; an item of a list is then left out. */
function value(source: FakeDeliverySource, field: FakeContentField, raw: unknown): unknown {
  const kind = field.kind;
  if (kind === 'list') {
    if (!Array.isArray(raw)) return null;
    return raw.map((item) => value(source, field.of as FakeContentField, item)).filter((item) => item !== null);
  }
  if (kind === 'object') return isRow(raw) ? members(source, field.fields as FakeContentField[], raw) : null;
  if (kind === 'blocks') {
    if (!Array.isArray(raw)) return null;
    const blocks = field.blocks as Record<string, { fields: FakeContentField[] }>;
    return raw.filter(isRow).flatMap((item) => {
      const block = blocks[String(item.block)];
      return block ? [{ ...members(source, block.fields, item), block: item.block }] : [];
    });
  }
  if (kind === 'image' || kind === 'file') {
    const ref = raw as { id?: string; alt?: string } | null;
    const m = ref?.id ? source.media.get(ref.id) : undefined;
    if (!m) return null;
    return kind === 'image'
      ? { id: m.id, url: m.url, alt: ref!.alt || m.alt, caption: m.caption, width: m.width, height: m.height, mime: m.mime }
      : { id: m.id, url: m.url, filename: m.filename, mime: m.mime, size: m.size };
  }
  if (kind === 'markdown' && typeof raw === 'string') {
    return raw.replace(/\(media:([A-Za-z0-9_]+)\)/g, (whole, id: string) => {
      const m = source.media.get(id);
      return m ? `(${m.url})` : whole;
    });
  }
  if (kind === 'relation') {
    if (Array.isArray(raw)) return raw.filter((id) => source.isLive(String(id)));
    return raw !== null && source.isLive(String(raw)) ? raw : null;
  }
  return raw;
}

function shape(source: FakeDeliverySource, entry: FakeLiveEntry, fields: string[]): FakeRow {
  const data: FakeRow = {};
  for (const field of source.def.fields) {
    if (fields.length && !fields.includes(field.name)) continue;
    data[field.name] = value(source, field, entry.data[field.name] ?? null);
  }
  return {
    id: entry.id,
    type: source.type,
    slug: entry.slug,
    path: entryPath(source.def, entry.slug),
    version: entry.version,
    published_at: entry.published_at,
    updated_at: entry.updated_at,
    data,
  };
}

const list = (text: string | null): string[] => (text ?? '').split(',').filter(Boolean);

function badQuery(parameter: string, message: string): Fail {
  return new Fail(400, message, 'content_bad_query', { details: { parameter } });
}

export function notFound(): Fail {
  return new Fail(404, 'content not found', 'content_not_found');
}

/** `rest` is what follows `content/delivery`. */
export function deliver(source: FakeDeliverySource, rest: string[], url: URL): Response {
  const fields = list(url.searchParams.get('fields'));
  const known = new Set(source.def.fields.map((f) => f.name));
  for (const f of fields) if (!known.has(f)) throw badQuery('fields', `unknown field ${f}`);
  const single = rest[0] === 'single';
  if (single !== (source.def.kind === 'single')) throw notFound();
  if (single || rest.length === 2) {
    const entry = single ? source.entries[0] : source.entries.find((e) => e.slug === rest[1]);
    if (!entry) throw notFound();
    return json(200, shape(source, entry, fields));
  }
  return json(200, listPage(source, url, fields));
}

/** An entry as the filter and the sort see it: stored columns, JSON kinds as text. */
function columns(source: FakeDeliverySource, e: FakeLiveEntry): FakeRow {
  const out: FakeRow = { id: e.id, slug: e.slug, published_at: e.published_at, updated_at: e.updated_at };
  for (const f of source.def.fields) {
    const v = e.data[f.name] ?? null;
    out[f.name] = typeof v === 'object' && v !== null ? JSON.stringify(v) : typeof v === 'boolean' ? Number(v) : v;
  }
  return out;
}

function filtered(source: FakeDeliverySource, filter: string | null): FakeLiveEntry[] {
  if (!filter) return [...source.entries];
  try {
    const node = parseFakeFilter(filter);
    return source.entries.filter((e) => matchesFakeFilter(node, columns(source, e)));
  } catch (e) {
    if (e instanceof FakeFilterError) throw badQuery('filter', e.message);
    throw e;
  }
}

function listPage(source: FakeDeliverySource, url: URL, fields: string[]): FakeRow {
  const known = new Set(['id', 'slug', 'published_at', 'updated_at', ...source.def.fields.map((f) => f.name)]);
  const entries = filtered(source, url.searchParams.get('filter'));
  const keys = list(url.searchParams.get('sort') || '-published_at');
  for (const key of keys) if (!known.has(key.replace(/^-/, ''))) throw badQuery('sort', `unknown field ${key}`);
  entries.sort((a, b) => {
    for (const key of keys) {
      const name = key.replace(/^-/, '');
      const x = String(columns(source, a)[name] ?? '');
      const y = String(columns(source, b)[name] ?? '');
      if (x !== y) return (x < y ? -1 : 1) * (key.startsWith('-') ? -1 : 1);
    }
    return 0;
  });
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
  const perPage = Math.min(100, Math.max(1, Number(url.searchParams.get('per_page') ?? 20)));
  return {
    items: entries.slice((page - 1) * perPage, page * perPage).map((e) => shape(source, e, fields)),
    page,
    per_page: perPage,
    total_items: entries.length,
    total_pages: Math.ceil(entries.length / perPage),
  };
}
