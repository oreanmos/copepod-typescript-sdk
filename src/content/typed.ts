// `contentSite`: the scoped content client, typed by the types described in
// code. Only types are imported from the client, so this stays out of the
// transport's way in a browser bundle.
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import type { ListResult } from '../models/common.js';
import type { ContentEntry, ContentEntryList, ContentLive } from '../models/content_entries.js';
import type { ContentDeliveryEntry } from '../models/content_delivery.js';
import type { ScopedContentClient } from '../scoped.js';
import type { ContentTypeDef } from './define.js';
import type { DraftData, LiveEntry } from './infer.js';
import { pushContentTypes, type PushOptions } from './push.js';

export interface DeliveryListQuery {
  /** Copepod's filter language over the type's fields, `id`, `slug`, `published_at` and `updated_at`. */
  filter?: string;
  /** Comma-separated names, `-` for descending. Default `-published_at`. */
  sort?: string;
  /** Search text, 3 to 100 characters. */
  q?: string;
  /** Field names to return inside `data`. */
  fields?: string[];
  /** Relation fields to expand, one level deep. */
  expand?: string[];
  page?: number;
  /** At most 100, default 20. */
  perPage?: number;
}

export interface DeliveryReadOptions {
  expand?: string[];
  fields?: string[];
  /** Show the draft of the entry this token was made for. Secret. */
  previewToken?: string | null;
}

export interface EntryListQuery {
  status?: 'all' | 'live' | 'drafts' | 'review' | 'scheduled' | 'taken_down';
  q?: string;
  page?: number;
  perPage?: number;
  sort?: 'updated' | '-updated' | 'title' | '-title';
}

/** An entry on the admin routes: `draft` and `live.data` hold the stored values. */
export type TypedEntry<T extends ContentTypeDef> = Omit<ContentEntry, 'draft' | 'live'> & {
  draft: DraftData<T> | null;
  live: (Omit<ContentLive, 'data'> & { data: DraftData<T> }) | null;
};

const instant = (at: Date | string | undefined): string | undefined => (at instanceof Date ? at.toISOString() : at);
const read = (o: DeliveryReadOptions) => ({ expand: o.expand, fields: o.fields, preview_token: o.previewToken });

function delivery<T extends ContentTypeDef>(scoped: ScopedContentClient, type: T) {
  const typed = (entry: ContentDeliveryEntry) => entry as unknown as LiveEntry<T>;
  return {
    async list(query: DeliveryListQuery = {}): Promise<Omit<ListResult<ContentDeliveryEntry>, 'items'> & { items: LiveEntry<T>[] }> {
      if (type.spec.kind === 'single') {
        throw CopepodError.invalidArgument(`${type.name} is a single page: read it with single()`);
      }
      const { perPage, ...rest } = query;
      const page = await scoped.deliveryList(type.name, { ...rest, per_page: perPage });
      return { ...page, items: page.items.map(typed) };
    },
    async get(slug: string, options: DeliveryReadOptions = {}): Promise<LiveEntry<T>> {
      return typed(await scoped.deliveryGet(type.name, slug, read(options)));
    },
    async single(options: DeliveryReadOptions = {}): Promise<LiveEntry<T>> {
      return typed(await scoped.deliverySingle(type.name, read(options)));
    },
  };
}

function entries<T extends ContentTypeDef>(scoped: ScopedContentClient, type: T) {
  const typed = (entry: ContentEntry) => entry as unknown as TypedEntry<T>;
  const values = (data: DraftData<T>) => data as unknown as JsonValue;
  return {
    async list({ perPage, ...rest }: EntryListQuery = {}): Promise<ContentEntryList> {
      return scoped.listEntries(type.name, { ...rest, per_page: perPage });
    },
    async create(data: DraftData<T>, options: { idempotencyKey?: string } = {}): Promise<TypedEntry<T>> {
      return typed(await scoped.createEntry(type.name, values(data), options.idempotencyKey));
    },
    async get(id: string): Promise<TypedEntry<T>> {
      return typed(await scoped.getEntry(id));
    },
    async saveDraft(id: string, rev: number, data: DraftData<T>): Promise<TypedEntry<T>> {
      return typed(await scoped.saveDraft(id, rev, values(data)));
    },
    async publish(id: string, request: { rev: number; note?: string; at?: Date | string }): Promise<TypedEntry<T>> {
      return typed(await scoped.publish(id, { rev: request.rev, note: request.note, at: instant(request.at) }));
    },
    async unpublish(id: string, request: { rev: number; at?: Date | string }): Promise<TypedEntry<T>> {
      return typed(await scoped.unpublish(id, request.rev, instant(request.at) ?? null));
    },
  };
}

/** Typed reading, writing and pushing over `client.app(org, app).content()`. */
export function contentSite(scoped: ScopedContentClient) {
  return {
    delivery: <T extends ContentTypeDef>(type: T) => delivery(scoped, type),
    entries: <T extends ContentTypeDef>(type: T) => entries(scoped, type),
    types: {
      push: (types: readonly ContentTypeDef[], options?: PushOptions) => pushContentTypes(scoped, types, options),
    },
  };
}
