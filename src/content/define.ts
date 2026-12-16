// `defineContentType`: a type described in code, its wire definition and the
// checks that give a fast, clear message. The server checks everything again.
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import type { BlockSpec, FieldSpec } from './fields.js';
import { takesOption, WIRE_NAMES, type WireField, type WireType } from './wire.js';

export interface TypeSpec {
  label: string;
  /** Default `collection`. */
  kind?: 'collection' | 'single';
  /** Where entries live on the website, e.g. `/blog/{slug}`. */
  path?: string;
  /** Default `false`. */
  public?: boolean;
  /** Default `false`. */
  review?: boolean;
  titleField?: string;
  /** What one entry is called, e.g. "Blog post". */
  singular?: string;
  fields: Record<string, FieldSpec>;
}

export interface ContentTypeDef<N extends string = string, S extends TypeSpec = TypeSpec> {
  readonly name: N;
  readonly spec: S;
  /** The body of `PUT …/content/types/{name}` (reference §3), always `managed_by: "code"`. */
  definition(): WireType;
}

const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const RESERVED_TYPES = ['single', 'sitemap', 'media'];
const RESERVED_FIELDS = ['id', 'created', 'updated', 'slug_history', 'type', 'version', 'published_at', 'updated_at', 'data'];
const SETTINGS = ['label', 'kind', 'path', 'public', 'review', 'titleField', 'singular', 'fields'];
const MAX_FIELDS = 60;
const MAX_VALUES = 100;
const MAX_DEPTH = 4;

const invalid = (message: string) => CopepodError.invalidArgument(message);

/** One field spec on the wire, without its name. `at` names it in errors. */
function wireSpec(spec: FieldSpec, at: string, depth: number): Omit<WireField, 'name'> {
  if (depth > MAX_DEPTH) throw invalid(`field ${at} is nested too deep (at most ${MAX_DEPTH} levels)`);
  const out: Omit<WireField, 'name'> = { kind: spec.kind };
  for (const [option, value] of Object.entries(spec as unknown as Record<string, unknown>)) {
    if (option === 'kind' || value === undefined) continue;
    if (!takesOption(spec.kind, option)) throw invalid(`field ${at}: unknown option ${option} for ${spec.kind}`);
    out[WIRE_NAMES[option] ?? option] = value as JsonValue;
  }
  if (spec.kind === 'select') {
    const count = spec.values?.length ?? 0;
    if (count < 1 || count > MAX_VALUES) throw invalid(`field ${at}: select takes 1 to ${MAX_VALUES} values`);
  }
  if (spec.kind === 'list') out.of = wireSpec(spec.of, `${at}.of`, depth + 1) as unknown as JsonValue;
  if (spec.kind === 'object') out.fields = wireFields(spec.fields, `${at}.`, depth + 1) as unknown as JsonValue;
  if (spec.kind === 'blocks') out.blocks = wireBlocks(spec.blocks, at, depth) as JsonValue;
  return out;
}

function wireBlocks(blocks: Record<string, BlockSpec>, at: string, depth: number): JsonValue {
  const entries = Object.entries(blocks ?? {}).map(([name, block]) => {
    if (!NAME.test(name)) throw invalid(`field ${at}: block name ${name} must match ${NAME.source}`);
    const fields = wireFields(block.fields, `${at}.${name}.`, depth + 1) as unknown as JsonValue;
    return [name, { label: block.label, fields }] as const;
  });
  if (!entries.length) throw invalid(`field ${at}: blocks needs at least one block`);
  return Object.fromEntries(entries);
}

/** Fields in the object's key order. */
function wireFields(fields: Record<string, FieldSpec>, prefix: string, depth: number): WireField[] {
  return Object.entries(fields ?? {}).map(([name, spec]) => {
    const at = prefix + name;
    if (!NAME.test(name)) throw invalid(`field ${at}: a field name must match ${NAME.source}`);
    if (RESERVED_FIELDS.includes(name)) throw invalid(`field ${at}: ${name} is a reserved name`);
    return { name, ...wireSpec(spec, at, depth) } as WireField;
  });
}

function checkPath(spec: TypeSpec, fields: readonly WireField[]): void {
  const slugs = fields.filter((f) => f.kind === 'slug');
  if (spec.path !== undefined && !spec.path.startsWith('/')) throw invalid('the path of a type must start with /');
  if (spec.kind === 'single') {
    if (slugs.length) throw invalid(`field ${slugs[0]!.name}: a single page has no slug field`);
    if (spec.path?.includes('{slug}')) throw invalid('the path of a single page has no {slug}');
  } else if (spec.path !== undefined) {
    if (!spec.path.includes('{slug}')) throw invalid(`the path of a collection must contain {slug}: ${spec.path}`);
    if (slugs.length !== 1) throw invalid('a collection with a path needs exactly one slug field');
  }
}

function toWire(name: string, spec: TypeSpec): WireType {
  if (!NAME.test(name)) throw invalid(`content type ${name}: a type name must match ${NAME.source}`);
  if (RESERVED_TYPES.includes(name)) throw invalid(`content type ${name}: ${name} is a reserved name`);
  const unknown = Object.keys(spec).find((key) => !SETTINGS.includes(key));
  if (unknown !== undefined) throw invalid(`content type ${name}: unknown setting ${unknown}`);
  const fields = wireFields(spec.fields, '', 1);
  if (fields.length < 1 || fields.length > MAX_FIELDS) {
    throw invalid(`content type ${name}: fields takes 1 to ${MAX_FIELDS} fields`);
  }
  checkPath(spec, fields);
  return {
    label: spec.label,
    ...(spec.singular === undefined ? {} : { singular: spec.singular }),
    kind: spec.kind ?? 'collection',
    ...(spec.path === undefined ? {} : { path: spec.path }),
    public: spec.public ?? false,
    review: spec.review ?? false,
    ...(spec.titleField === undefined ? {} : { title_field: spec.titleField }),
    managed_by: 'code',
    fields,
  };
}

/** Describe a content type. Throws `invalid_argument` at once on a broken rule. */
export function defineContentType<const N extends string, const S extends TypeSpec>(name: N, spec: S): ContentTypeDef<N, S> {
  toWire(name, spec);
  return { name, spec, definition: () => toWire(name, spec) };
}
