// `copepod content pull`: the server's types as a TypeScript file.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CopepodError } from '../core/errors.js';
import type { ScopedContentClient } from '../scoped.js';
import { typesSource } from './codegen.js';

export interface PullFlags {
  out: string;
  /** Names of the types to write; all when empty. */
  types: string[];
  force: boolean;
}

export async function pull(scoped: ScopedContentClient, flags: PullFlags, out: (line: string) => void): Promise<number> {
  const names = flags.types.length ? [...new Set(flags.types)] : (await scoped.listTypes()).items.map((t) => t.name);
  if (!names.length) {
    out('There are no content types to pull.');
    return 0;
  }
  const types = [];
  for (const name of names) {
    const type = await scoped.getType(name);
    // The answer is written as code under its own name: it must be the type that was asked for.
    if (type.name !== name) throw CopepodError.invalidArgument('the server answered for another content type than the one asked for');
    types.push(type);
  }
  const file = path.resolve(flags.out);
  await mkdir(path.dirname(file), { recursive: true });
  try {
    await writeFile(file, typesSource(types, new Date().toISOString().slice(0, 10)), { flag: flags.force ? 'w' : 'wx' });
  } catch (e) {
    if ((e as { code?: unknown }).code !== 'EEXIST') throw e;
    out(`${flags.out} already exists. Use --force to overwrite it.`);
    return 1;
  }
  out(`Wrote ${types.length} content ${types.length === 1 ? 'type' : 'types'} to ${flags.out}.`);
  out('Nothing changed on the server: the types stay editable in the dashboard until the next push, which makes them code-managed.');
  return 0;
}
