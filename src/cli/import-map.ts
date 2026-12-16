// Front matter values to draft values, by the kind of each field (reference §4).
import type { WireField } from '../content/wire.js';
import type { JsonObject, JsonValue } from '../core/json.js';

export interface MapContext {
  /** The media id for a local file, or `null` after a warning. */
  picture(target: string, picturesOnly: boolean): Promise<string | null>;
  /** The id of the entry of type `to` that has this slug or id. */
  relation(to: string, value: string): Promise<string | null>;
  warn(message: string): void;
}

const MEDIA_ID = /^m_[A-Za-z0-9]+$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);

/** `YYYY-MM-DD` of a date, or of text that starts with one, in UTC. */
function day(value: unknown): string | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, 10);
  const text = typeof value === 'string' ? /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(value)?.[1] : undefined;
  if (!text) return undefined;
  const parsed = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(text) ? text : undefined;
}

const TIME = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{1,2}):(\d{2}(?::\d{2}(?:\.\d+)?)?)\s*(Z|[+-]\d{2}(?::?\d{2})?)?)?$/i;

/** A time with `Z`. A time without a zone is taken as UTC. */
function instant(value: unknown): string | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  const parts = typeof value === 'string' ? TIME.exec(value.trim()) : null;
  if (!parts || !day(parts[1])) return undefined;
  const [, date, hour = '0', rest = '00', zone = 'Z'] = parts;
  const offset = zone.toUpperCase() === 'Z' ? 'Z' : `${zone.slice(0, 3)}:${zone.slice(3).replace(':', '') || '00'}`;
  const parsed = new Date(`${date}T${hour.padStart(2, '0')}:${rest}${offset}`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function words(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return value instanceof Date ? day(value) : undefined;
}

const NAMES: Record<string, string> = {
  number: 'a number',
  boolean: 'true or false',
  date: 'a date (YYYY-MM-DD)',
  datetime: 'a date and time',
};

function scalar(kind: string, value: unknown): JsonValue | undefined {
  if (kind === 'number') return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  if (kind === 'boolean') return typeof value === 'boolean' ? value : undefined;
  if (kind === 'date') return day(value);
  if (kind === 'datetime') return instant(value);
  return words(value);
}

/** Each item converted; the ones that cannot be are left out. */
async function each(values: unknown, one: (value: unknown) => Promise<JsonValue | undefined>): Promise<JsonValue[] | undefined> {
  const out: JsonValue[] = [];
  for (const value of Array.isArray(values) ? values : [values]) {
    const converted = await one(value);
    if (converted !== undefined) out.push(converted);
  }
  return out.length ? out : undefined;
}

/** A list of one is one. */
const single = (value: unknown) => (Array.isArray(value) && value.length === 1 ? value[0] : value);

async function select(field: WireField, value: unknown, at: string, context: MapContext) {
  const allowed = (field.values ?? []) as string[];
  const one = async (item: unknown) => {
    const text = words(item);
    if (text !== undefined && allowed.includes(text)) return text;
    context.warn(`${at}: ${JSON.stringify(item)} is not one of the values`);
    return undefined;
  };
  return field.many ? each(value, one) : one(single(value));
}

async function media(field: WireField, value: unknown, at: string, context: MapContext): Promise<JsonValue | undefined> {
  const image = field.kind === 'image';
  const ref = (id: string, alt = ''): JsonValue => (image ? { id, alt } : { id });
  if (isRecord(value) && typeof value.id === 'string') return ref(value.id, words(value.alt));
  if (typeof value !== 'string') {
    context.warn(`${at}: ${JSON.stringify(value)} is not a file path or a media id`);
    return undefined;
  }
  if (MEDIA_ID.test(value)) return ref(value);
  const id = await context.picture(value, image);
  return id === null ? undefined : ref(id);
}

async function relation(field: WireField, value: unknown, at: string, context: MapContext) {
  const one = async (item: unknown) => {
    const text = words(item);
    const id = text === undefined ? null : await context.relation(String(field.to), text);
    if (id === null) context.warn(`${at}: there is no ${field.to} entry ${JSON.stringify(item)}`);
    return id ?? undefined;
  };
  return field.many ? each(value, one) : one(single(value));
}

/** The members of an object or a block. */
async function members(fields: WireField[], value: Record<string, unknown>, at: string, context: MapContext): Promise<JsonObject> {
  const out: JsonObject = {};
  for (const [name, member] of Object.entries(value)) {
    const field = fields.find((f) => f.name === name);
    if (!field) context.warn(`${at}.${name} is not a field; the value was dropped`);
    else if (member !== null) {
      const converted = await convert(field, member, `${at}.${name}`, context);
      if (converted !== undefined) out[name] = converted;
    }
  }
  return out;
}

async function block(field: WireField, value: unknown, at: string, context: MapContext): Promise<JsonValue | undefined> {
  const blocks = (field.blocks ?? {}) as unknown as Record<string, { fields: WireField[] }>;
  if (isRecord(value) && typeof value.block === 'string' && Object.hasOwn(blocks, value.block)) {
    const { block: name, ...rest } = value as Record<string, unknown> & { block: string };
    return { block: name, ...(await members(blocks[name]!.fields, rest, at, context)) };
  }
  context.warn(`${at}: ${JSON.stringify(value)} is not a known block`);
  return undefined;
}

/** `value` as the field stores it; `undefined` after a warning. `at` names it. */
export async function convert(field: WireField, value: unknown, at: string, context: MapContext): Promise<JsonValue | undefined> {
  switch (field.kind) {
    case 'select':
      return select(field, value, at, context);
    case 'image':
    case 'file':
      return media(field, value, at, context);
    case 'relation':
      return relation(field, value, at, context);
    case 'list':
      return each(value, (item) => convert(field.of as unknown as WireField, item, at, context));
    case 'blocks':
      return each(value, (item) => block(field, item, at, context));
    case 'object':
      if (isRecord(value)) return members(field.fields as unknown as WireField[], value, at, context);
      context.warn(`${at}: ${JSON.stringify(value)} is not a group of values`);
      return undefined;
    default: {
      const converted = scalar(field.kind, value);
      if (converted === undefined) context.warn(`${at}: ${JSON.stringify(value)} is not ${NAMES[field.kind] ?? 'text'}`);
      return converted;
    }
  }
}
