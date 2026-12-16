// Which entries a type already has, by slug.
import type { WireField } from '../content/wire.js';
import { isJsonObject, type JsonValue } from '../core/json.js';
import type { ContentEntrySummary } from '../models/content_entries.js';
import type { ScopedContentClient } from '../scoped.js';

export interface SlugType {
  name: string;
  path?: string | null;
  fields: WireField[];
}

export interface SlugIndex {
  bySlug: Map<string, string>;
  ids: Set<string>;
}

export const slugFieldOf = (type: SlugType): string | undefined => type.fields.find((f) => f.kind === 'slug')?.name;

/** The slug in an entry's address, by the type's path template. */
function slugInPath(template: string | null | undefined, address: string | null | undefined): string | null {
  const [before, after] = (template ?? '').split('{slug}');
  if (after === undefined || !address?.startsWith(before!) || !address.endsWith(after)) return null;
  return address.slice(before!.length, address.length - after.length) || null;
}

const member = (data: JsonValue | null | undefined, name: string): string | null => {
  const value = isJsonObject(data) ? data[name] : undefined;
  return typeof value === 'string' && value ? value : null;
};

/** A list row has the live slug only: a draft's comes from its address or the entry itself. */
async function slugsOf(scoped: ScopedContentClient, type: SlugType, field: string, row: ContentEntrySummary): Promise<string[]> {
  const listed = [row.slug, slugInPath(type.path, row.path)].filter((s): s is string => !!s);
  // With a `{slug}` path, no address means no slug, except on a taken-down entry.
  const addressed = type.path?.includes('{slug}') && row.state !== 'taken_down';
  if (listed.length || addressed) return listed;
  const entry = await scoped.getEntry(row.id);
  let slug = member(entry.draft, field) ?? member(entry.live?.data, field);
  if (!slug && entry.last_version) slug = member((await scoped.getVersion(row.id, entry.last_version)).data, field);
  return slug ? [slug] : [];
}

/** Every entry of the type, all pages. */
export async function slugIndex(scoped: ScopedContentClient, type: SlugType): Promise<SlugIndex> {
  const index: SlugIndex = { bySlug: new Map(), ids: new Set() };
  const field = slugFieldOf(type);
  for (let page = 1, pages = 1; page <= pages; page++) {
    const list = await scoped.listEntries(type.name, { status: 'all', page, per_page: 100 });
    pages = list.total_pages;
    for (const row of list.items) {
      index.ids.add(row.id);
      if (!field) continue;
      for (const slug of await slugsOf(scoped, type, field, row)) index.bySlug.set(slug, row.id);
    }
  }
  return index;
}
