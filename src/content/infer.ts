// The data a type's fields hold: what you write in a draft and what delivery
// returns (reference §4 and §9).
import type { ContentDeliveryEntry } from '../models/content_delivery.js';
import type { ContentTypeDef } from './define.js';

/** A picture as delivery returns it. `url` is a path; see `contentMediaUrl`. */
export interface LiveImage {
  id: string;
  url: string;
  alt: string;
  caption: string;
  width: number | null;
  height: number | null;
  mime: string;
}

/** A file as delivery returns it. */
export interface LiveFile {
  id: string;
  url: string;
  filename: string;
  mime: string;
  size: number;
}

/** A related entry, when the read named the field in `expand`. */
export interface LiveRef {
  id: string;
  type: string;
  slug: string | null;
  path: string | null;
  data: Record<string, unknown>;
}

type TextKind = 'text' | 'long_text' | 'markdown' | 'slug' | 'url' | 'email' | 'color' | 'date' | 'datetime';

type Draft<F> =
  F extends { kind: TextKind } ? string :
  F extends { kind: 'number' } ? number :
  F extends { kind: 'boolean' } ? boolean :
  F extends { kind: 'select'; values: readonly (infer V)[] } ? (F extends { many: true } ? V[] : V) :
  F extends { kind: 'image' } ? { id: string; alt?: string } :
  F extends { kind: 'file' } ? { id: string } :
  F extends { kind: 'relation' } ? (F extends { many: true } ? string[] : string) :
  F extends { kind: 'list'; of: infer I } ? Draft<I>[] :
  F extends { kind: 'object'; fields: infer M } ? DraftShape<M> :
  F extends { kind: 'blocks'; blocks: infer B } ? DraftBlock<B>[] :
  never;

type DraftShape<M> = { -readonly [K in keyof M]?: Draft<M[K]> };

type DraftBlock<B> = {
  [N in keyof B]: B[N] extends { fields: infer M } ? { block: N } & DraftShape<M> : never;
}[keyof B];

type Live<F> =
  F extends { kind: TextKind } ? string :
  F extends { kind: 'number' } ? number :
  F extends { kind: 'boolean' } ? boolean :
  F extends { kind: 'select'; values: readonly (infer V)[] } ? (F extends { many: true } ? V[] : V) :
  F extends { kind: 'image' } ? LiveImage :
  F extends { kind: 'file' } ? LiveFile :
  F extends { kind: 'relation' } ? (F extends { many: true } ? (string | LiveRef)[] : string | LiveRef) :
  F extends { kind: 'list'; of: infer I } ? Live<I>[] :
  F extends { kind: 'object'; fields: infer M } ? LiveShape<M> :
  F extends { kind: 'blocks'; blocks: infer B } ? LiveBlock<B>[] :
  never;

/** A required field is never null, except a single relation: a target that is not live reads as null. */
type LiveValue<F> =
  F extends { required: true }
    ? F extends { kind: 'relation' }
      ? F extends { many: true } ? Live<F> : Live<F> | null
      : Live<F>
    : Live<F> | null;

type RequiredKeys<M> = { [K in keyof M]: M[K] extends { required: true } ? K : never }[keyof M];

/** Members of an object or block: stored as written, so an optional one may be absent. */
type LiveShape<M> = { -readonly [K in RequiredKeys<M> & keyof M]: LiveValue<M[K]> } & {
  -readonly [K in Exclude<keyof M, RequiredKeys<M>>]?: LiveValue<M[K]>;
};

type LiveBlock<B> = {
  [N in keyof B]: B[N] extends { fields: infer M } ? { block: N } & LiveShape<M> : never;
}[keyof B];

type Fields<T extends ContentTypeDef> = T['spec']['fields'];

/** The values of a draft. Every field is optional: a draft may be incomplete. */
export type DraftData<T extends ContentTypeDef> = { -readonly [K in keyof Fields<T>]?: Draft<Fields<T>[K]> };

/**
 * The `data` of a delivered entry. An entry published before a field became
 * required, and the draft a preview shows, can still lack a required value.
 */
export type LiveData<T extends ContentTypeDef> = { -readonly [K in keyof Fields<T>]: LiveValue<Fields<T>[K]> };

export type LiveEntry<T extends ContentTypeDef> = Omit<ContentDeliveryEntry, 'data'> & { data: LiveData<T> };
