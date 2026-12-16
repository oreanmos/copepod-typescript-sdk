// Push the types of a website to the server: a dry run of every type first, and
// nothing is applied when any change would lose data without permission.
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import type { ContentTypeChange } from '../models/content.js';
import type { ScopedContentClient } from '../scoped.js';
import type { ContentTypeDef } from './define.js';
import type { WireType } from './wire.js';

export interface PushOptions {
  dryRun?: boolean;
  /** Apply changes that empty stored values. */
  allowDestructive?: boolean;
}

export interface PushReport {
  /** In the order the types were given. */
  types: { name: string; changes: ContentTypeChange[]; destructive: boolean; applied: boolean }[];
  /** Destructive changes were found without `allowDestructive`; nothing was applied. */
  refused: boolean;
}

/** Every relation target named anywhere in a wire value. */
function targets(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value !== 'object' || value === null) return out;
  const row = value as Record<string, unknown>;
  if (row.kind === 'relation' && typeof row.to === 'string') out.add(row.to);
  for (const member of Object.values(row)) targets(member, out);
  return out;
}

/** `value` with every relation to one of `missing` pointing at `self` instead. */
function retarget(value: unknown, missing: ReadonlySet<string>, self: string): unknown {
  if (Array.isArray(value)) return value.map((v) => retarget(v, missing, self));
  if (typeof value !== 'object' || value === null) return value;
  const row = value as Record<string, unknown>;
  const out = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, retarget(v, missing, self)]));
  if (row.kind === 'relation' && typeof row.to === 'string' && missing.has(row.to)) out.to = self;
  return out;
}

interface Planned {
  name: string;
  definition: WireType;
  targets: Set<string>;
  changes: ContentTypeChange[];
  destructive: boolean;
}

/** The names among `types` that other types point at and the server does not have yet. */
async function unmade(scoped: ScopedContentClient, types: readonly { name: string; targets: Set<string> }[]): Promise<Set<string>> {
  const pointedAt = types.filter((t) => types.some((o) => o !== t && o.targets.has(t.name))).map((t) => t.name);
  if (!pointedAt.length) return new Set();
  const existing = new Set((await scoped.listTypes()).items.map((t) => t.name));
  return new Set(pointedAt.filter((name) => !existing.has(name)));
}

/**
 * A definition the server accepts before the types in `missing` exist: it
 * refuses a relation to a type it does not have.
 */
function standIn(type: { name: string; definition: WireType; targets: Set<string> }, missing: ReadonlySet<string>) {
  const waiting = new Set([...type.targets].filter((t) => t !== type.name && missing.has(t)));
  const fields = waiting.size ? (retarget(type.definition.fields, waiting, type.name) as WireType['fields']) : type.definition.fields;
  return { definition: { ...type.definition, fields }, waiting };
}

async function plan(scoped: ScopedContentClient, types: readonly ContentTypeDef[], missing: Set<string>): Promise<Planned[]> {
  const planned: Planned[] = [];
  for (const type of types) {
    const definition = type.definition();
    const one = { name: type.name, definition, targets: targets(definition.fields) };
    const trial = standIn(one, missing);
    const answer = await scoped.putType(type.name, trial.definition, true);
    const changes = [...answer.changes];
    if (!changes.length && trial.waiting.size) {
      // The stand-in equals what is stored; the real definition does not.
      for (const field of definition.fields) {
        if ([...targets([field])].some((t) => trial.waiting.has(t))) {
          changes.push({ kind: 'change_field_rules', field: field.name, detail: `Changes the rules of the field ${field.name}.` });
        }
      }
    }
    planned.push({ ...one, changes, destructive: answer.destructive });
  }
  return planned;
}

/** Targets first. New types that point at each other get a stand-in, then the real definition. */
async function apply(scoped: ScopedContentClient, planned: Planned[], missing: Set<string>, allow: boolean): Promise<void> {
  const put = (type: Planned, definition: WireType) =>
    scoped.putType(type.name, { ...definition, fields: definition.fields as JsonValue[], ...(type.destructive && allow ? { allow_destructive: true } : {}) }, false);
  const pending = planned.filter((t) => t.changes.length);
  const again: Planned[] = [];
  while (pending.length) {
    const ready = pending.findIndex((t) => ![...t.targets].some((to) => to !== t.name && missing.has(to)));
    const [type] = pending.splice(Math.max(ready, 0), 1) as [Planned];
    const { definition, waiting } = standIn(type, missing);
    if (waiting.size) again.push(type);
    await put(type, definition);
    missing.delete(type.name);
  }
  for (const type of again) await put(type, type.definition);
}

/** Put every type on the server, or none when data would be lost without permission. */
export async function pushContentTypes(
  scoped: ScopedContentClient,
  types: readonly ContentTypeDef[],
  options: PushOptions = {},
): Promise<PushReport> {
  const names = types.map((t) => t.name);
  const twice = names.find((name, i) => names.indexOf(name) !== i);
  if (twice !== undefined) throw CopepodError.invalidArgument(`content type ${twice} is listed twice`);
  const missing = await unmade(scoped, types.map((t) => ({ name: t.name, targets: targets(t.definition().fields) })));
  const planned = await plan(scoped, types, missing);
  const allow = options.allowDestructive === true;
  const refused = !allow && planned.some((t) => t.destructive);
  const applied = !refused && options.dryRun !== true;
  if (applied) await apply(scoped, planned, missing, allow);
  return {
    refused,
    types: planned.map((t) => ({
      name: t.name,
      changes: t.changes,
      destructive: t.destructive,
      applied: applied && t.changes.length > 0,
    })),
  };
}
