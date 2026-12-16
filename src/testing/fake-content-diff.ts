// The change list of `PUT …/content/types/{type}` (reference.md §7), as
// copepod-core's `diff_types`.
import type { ContentTypeChange } from '../models/index.js';
import type { FakeRow } from './fake-http.js';

export interface FakeContentField {
  name: string;
  kind: string;
  [option: string]: unknown;
}

export interface FakeContentType {
  label: string;
  singular?: string;
  kind: string;
  path?: string;
  public?: boolean;
  review?: boolean;
  title_field?: string;
  managed_by?: string;
  fields: FakeContentField[];
}

const SETTINGS = ['label', 'singular', 'kind', 'path', 'public', 'review', 'title_field', 'managed_by'] as const;
/** Options the server leaves out when they are false. */
const FALSE_IS_ABSENT = ['required', 'many', 'integer', 'allow_relative'];

/** JSON with keys sorted and defaults dropped, so key order never makes a change. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value !== 'object' || value === null) return JSON.stringify(value ?? null);
  const entries = Object.entries(value as FakeRow)
    .filter(([k, v]) => v !== undefined && v !== null && !(FALSE_IS_ABSENT.includes(k) && v === false))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
}

export function labelOf(field: FakeContentField): string {
  if (typeof field.label === 'string') return field.label;
  return field.name.charAt(0).toUpperCase() + field.name.slice(1).replace(/_/g, ' ');
}

export function diffTypes(
  old: FakeContentType | undefined,
  next: FakeContentType,
  hasEntries: boolean,
): { changes: ContentTypeChange[]; destructive: boolean } {
  if (!old) {
    return { changes: [{ kind: 'create_type', field: null, detail: `Creates the content type ${next.label}.` }], destructive: false };
  }
  const changes: ContentTypeChange[] = [];
  let destructive = false;
  const add = (kind: string, field: string | null, detail: string, loses = false) => {
    changes.push({ kind, field, detail });
    if (loses && hasEntries) destructive = true;
  };
  for (const key of SETTINGS) {
    const flag = key === 'public' || key === 'review';
    const a = flag ? !!old[key] : old[key];
    const b = flag ? !!next[key] : next[key];
    if (a !== b) add('change_setting', null, `Changes ${key} from ${a ?? 'nothing'} to ${b ?? 'nothing'}.`, key === 'kind');
  }
  const before = new Map(old.fields.map((f) => [f.name, f]));
  const after = new Set(next.fields.map((f) => f.name));
  for (const field of next.fields) {
    const was = before.get(field.name);
    if (!was) continue;
    if (was.kind !== field.kind) {
      add('change_field_kind', field.name, `Changes the field ${labelOf(field)} from ${was.kind} to ${field.kind}.`, true);
    } else if (canonical(was) !== canonical(field)) {
      add('change_field_rules', field.name, `Changes the rules of the field ${labelOf(field)}.`);
    }
  }
  for (const field of old.fields) {
    if (!after.has(field.name)) {
      add('remove_field', field.name, `Removes the field ${labelOf(field)} and the values stored in it.`, true);
    }
  }
  for (const field of next.fields) {
    if (!before.has(field.name)) add('add_field', field.name, `Adds the field ${labelOf(field)}.`);
  }
  const keptOld = old.fields.map((f) => f.name).filter((n) => after.has(n));
  const keptNew = next.fields.map((f) => f.name).filter((n) => before.has(n));
  if (keptOld.join() !== keptNew.join()) add('reorder_fields', null, 'Changes the order of the fields.');
  return { changes, destructive };
}

/** Every relation target named in the fields, at any depth, with the top-level field's index. */
export function relationTargets(fields: readonly FakeContentField[]): { index: number; to: string }[] {
  const out: { index: number; to: string }[] = [];
  const walk = (spec: unknown, index: number) => {
    if (typeof spec !== 'object' || spec === null) return;
    const row = spec as FakeRow;
    if (row.kind === 'relation' && typeof row.to === 'string') out.push({ index, to: row.to });
    for (const v of Object.values(row)) walk(v, index);
  };
  fields.forEach((f, i) => walk(f, i));
  return out;
}
