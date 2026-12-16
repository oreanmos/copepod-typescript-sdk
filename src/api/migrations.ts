// Generated from copepod-rust-sdk src/api/migrations.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/migrations.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import type { AppMigration, MigrationInput, MigrationSyncResponse } from '../models/index.js';

/** The parts of `node:fs/promises` and `node:path` used here, so the SDK needs no Node types. */
interface NodeFs {
  readdir(dir: string, options: { withFileTypes: true }): Promise<Array<{ name: string; isFile(): boolean }>>;
  readFile(file: string, encoding: 'utf8'): Promise<string>;
}
interface NodePath {
  join(...parts: string[]): string;
}

/**
 * Read `*.sql` files of a directory, sorted by name, as migrations 1..n named
 * by their file stem. Node, Deno and Bun only (it imports `node:fs`).
 */
export async function readMigrationsDir(dir: string): Promise<MigrationInput[]> {
  const fsName = 'node:fs/promises';
  const pathName = 'node:path';
  let fs: NodeFs;
  let path: NodePath;
  try {
    fs = (await import(/* @vite-ignore */ fsName)) as NodeFs;
    path = (await import(/* @vite-ignore */ pathName)) as NodePath;
  } catch (e) {
    throw new CopepodError({ kind: 'io', message: 'reading a migrations directory needs node:fs (Node, Deno or Bun)', cause: e });
  }
  let names: string[];
  try {
    names = (await fs.readdir(dir, { withFileTypes: true })).filter((d) => d.isFile() && d.name.endsWith('.sql')).map((d) => d.name);
  } catch (e) {
    throw new CopepodError({ kind: 'io', message: `failed to read migrations dir: ${(e as Error).message}`, cause: e });
  }
  names.sort();
  const out: MigrationInput[] = [];
  for (const [i, name] of names.entries()) {
    const file = path.join(dir, name);
    let sql: string;
    try {
      sql = await fs.readFile(file, 'utf8');
    } catch (e) {
      throw new CopepodError({ kind: 'io', message: `failed to read migration file ${file}: ${(e as Error).message}`, cause: e });
    }
    out.push({ version: i + 1, name: name.slice(0, -'.sql'.length), sql });
  }
  return out;
}

export class MigrationsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all registered migrations for an app.
   */
  async listMigrations(orgId: string, appId: string): Promise<AppMigration[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/migrations`);
  }

  /**
   * Sync migrations from a list of inputs. Registers new migrations and
   * applies any that haven't been applied yet.
   */
  async syncMigrations(orgId: string, appId: string, migrations: readonly MigrationInput[]): Promise<MigrationSyncResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/migrations/sync`, { migrations: [...migrations] });
  }

  /**
   * Read all `.sql` files from a directory, assign sequential version numbers
   * based on filename sort order, and sync them to copepod.
   *
   * Files are sorted lexicographically by name, so both `001_foo.sql` and
   * `20260215000001_create_notes.sql` patterns work correctly.
   */
  async syncMigrationsDir(orgId: string, appId: string, dir: string): Promise<MigrationSyncResponse> {
    return this.syncMigrations(orgId, appId, await readMigrationsDir(dir));
  }
}
