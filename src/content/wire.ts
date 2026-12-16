// The wire form of a field: what the server knows each kind's options as
// (reference §4), and the camelCase names used in TypeScript for them.
import type { JsonValue } from '../core/json.js';

/** One field on the wire (reference §4). */
export interface WireField {
  name: string;
  kind: string;
  label?: string;
  help?: string;
  required?: boolean;
  to?: string;
  [option: string]: JsonValue | undefined;
}

/** The definition on the wire; assignable to the generated `ContentTypeInput`. */
export interface WireType {
  label: string;
  singular?: string;
  kind: 'collection' | 'single';
  path?: string;
  public: boolean;
  review: boolean;
  title_field?: string;
  managed_by: 'code';
  fields: WireField[];
}

/** The options that are spelled differently on the wire. */
export const WIRE_NAMES: Record<string, string> = {
  minWidth: 'min_width',
  allowRelative: 'allow_relative',
  titleField: 'title_field',
};

const COMMON = ['label', 'help', 'required'];

/** The options of each kind, by their TypeScript names. */
export const KIND_OPTIONS: Record<string, readonly string[]> = {
  text: ['min', 'max', 'pattern'],
  long_text: ['min', 'max'],
  markdown: ['max'],
  slug: ['from'],
  number: ['min', 'max', 'integer'],
  boolean: [],
  date: ['min', 'max'],
  datetime: [],
  select: ['values', 'many', 'max'],
  url: ['allowRelative'],
  email: [],
  color: [],
  image: ['minWidth'],
  file: ['mime'],
  relation: ['to', 'many', 'max'],
  list: ['of', 'min', 'max'],
  object: ['fields'],
  blocks: ['blocks', 'min', 'max'],
};

/** Whether `kind` takes `option`. */
export function takesOption(kind: string, option: string): boolean {
  return COMMON.includes(option) || (KIND_OPTIONS[kind]?.includes(option) ?? false);
}
