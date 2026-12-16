// `copepod content push`: a dry run first, so the log always says what changed.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ContentTypeDef } from '../content/define.js';
import { pushContentTypes } from '../content/push.js';
import { CopepodError } from '../core/errors.js';
import type { ScopedContentClient } from '../scoped.js';
import { reportLines } from './print.js';
import { UsageError } from './usage.js';

export interface PushFlags {
  types: string;
  dryRun: boolean;
  allowDestructive: boolean;
}

function isContentTypeDef(x: unknown): x is ContentTypeDef {
  if (typeof x !== 'object' || x === null) return false;
  const def = x as Record<string, unknown>;
  return typeof def.name === 'string' && typeof def.spec === 'object' && typeof def.definition === 'function';
}

async function importFile(file: string): Promise<Record<string, unknown>> {
  try {
    return (await import(/* @vite-ignore */ pathToFileURL(path.resolve(file)).href)) as Record<string, unknown>;
  } catch (e) {
    if (e instanceof CopepodError) throw e; // a broken definition in the file
    if ((e as { code?: unknown } | null)?.code === 'ERR_UNKNOWN_FILE_EXTENSION') {
      throw new UsageError('Run this command through tsx to load a .ts file; see the README.');
    }
    throw new UsageError(`Could not load ${file}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/** The default export when it is a list, else every exported type. */
export async function loadTypes(file: string): Promise<ContentTypeDef[]> {
  const mod = await importFile(file);
  const exported: unknown[] = Array.isArray(mod.default) ? mod.default : Object.values(mod);
  const types = [...new Set(exported.filter(isContentTypeDef))];
  if (!types.length) throw new UsageError(`No content types found in ${file}. Export them, or an array of them as the default.`);
  return types;
}

export async function push(scoped: ScopedContentClient, flags: PushFlags, out: (line: string) => void): Promise<number> {
  const types = await loadTypes(flags.types);
  const { allowDestructive } = flags;
  const plan = await pushContentTypes(scoped, types, { dryRun: true, allowDestructive });
  reportLines(plan).forEach(out);
  if (plan.types.every((t) => !t.changes.length)) {
    out('No changes.');
    return 0;
  }
  if (flags.dryRun) return 0;
  const done = plan.refused ? plan : await pushContentTypes(scoped, types, { allowDestructive });
  if (done.refused) {
    out('Refused: these changes lose data. Run again with --allow-destructive if that is what you want.');
    return 1;
  }
  out('Applied.');
  return 0;
}
