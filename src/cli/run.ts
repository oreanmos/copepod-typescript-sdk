// `runCli`: parse the arguments, run the command, return the exit code
// (0 done, 1 refused or failed, 2 usage error).
import { parseArgs } from 'node:util';
import { CopepodClient } from '../client.js';
import { CopepodError } from '../core/errors.js';
import type { ScopedContentClient } from '../scoped.js';
import { readEnv } from './env.js';
import { importFolder } from './import.js';
import { changeLines } from './print.js';
import { pull } from './pull.js';
import { push } from './push.js';
import { USAGE, UsageError } from './usage.js';

export interface CliIo {
  out(line: string): void;
  err(line: string): void;
  fetch?: typeof fetch;
}

type Values = ReturnType<typeof parseArgs>['values'];
type Env = Record<string, string | undefined>;

const OPTIONS = {
  help: { type: 'boolean', short: 'h' },
  types: { type: 'string' },
  'dry-run': { type: 'boolean' },
  'allow-destructive': { type: 'boolean' },
  out: { type: 'string' },
  type: { type: 'string', multiple: true },
  force: { type: 'boolean' },
  'body-field': { type: 'string' },
  publish: { type: 'boolean' },
  update: { type: 'boolean' },
  state: { type: 'string' },
} as const;

interface Command {
  flags: readonly (keyof typeof OPTIONS)[];
  required: 'types' | 'out' | 'type';
  /** The name of the argument after the command, when it takes one. */
  argument?: string;
  run(scoped: ScopedContentClient, values: Values, out: (line: string) => void, argument: string): Promise<number>;
}

const COMMANDS: Record<string, Command> = {
  push: {
    flags: ['types', 'dry-run', 'allow-destructive'],
    required: 'types',
    run: (scoped, v, out) =>
      push(scoped, { types: v.types as string, dryRun: v['dry-run'] === true, allowDestructive: v['allow-destructive'] === true }, out),
  },
  pull: {
    flags: ['out', 'type', 'force'],
    required: 'out',
    run: (scoped, v, out) => pull(scoped, { out: v.out as string, types: (v.type as string[] | undefined) ?? [], force: v.force === true }, out),
  },
  import: {
    flags: ['type', 'types', 'body-field', 'publish', 'update', 'dry-run', 'state'],
    required: 'type',
    argument: '<folder>',
    run: (scoped, v, out, folder) => {
      const [type, ...more] = v.type as string[];
      if (more.length) throw new UsageError('import takes one --type.', true);
      const flags = {
        folder,
        type: type!,
        types: v.types as string | undefined,
        bodyField: v['body-field'] as string | undefined,
        publish: v.publish === true,
        update: v.update === true,
        dryRun: v['dry-run'] === true,
        state: (v.state as string | undefined) ?? '.copepod-import.json',
      };
      return importFolder(scoped, flags, out);
    },
  },
};

function parse(argv: readonly string[]) {
  try {
    return parseArgs({ args: argv, options: OPTIONS, strict: true, allowPositionals: true });
  } catch (e) {
    throw new UsageError(e instanceof Error ? e.message : String(e), true);
  }
}

/** The command the arguments name; `null` when they ask for help. */
function select(argv: readonly string[]): { command: Command; values: Values; argument: string } | null {
  const { values, positionals } = parse(argv);
  if (!argv.length || values.help === true) return null;
  const [area, verb, ...rest] = positionals;
  const command = area === 'content' && verb !== undefined && Object.hasOwn(COMMANDS, verb) ? COMMANDS[verb]! : undefined;
  if (!command || rest.length > (command.argument ? 1 : 0)) throw new UsageError(`Unknown command: ${positionals.join(' ')}`, true);
  const stray = Object.keys(values).find((flag) => !(command.flags as readonly string[]).includes(flag));
  if (stray) throw new UsageError(`--${stray} does not belong to this command.`, true);
  if (!values[command.required]) throw new UsageError(`--${command.required} is required.`, true);
  if (command.argument && !rest[0]) throw new UsageError(`${command.argument} is required.`, true);
  return { command, values, argument: rest[0] ?? '' };
}

/** One line for an error: never the error object, which could carry the request. */
function report(e: unknown, out: (line: string) => void): number {
  if (e instanceof UsageError) {
    out(e.message);
    return 2;
  }
  if (!(e instanceof CopepodError)) {
    out(e instanceof Error ? e.message : String(e));
    return 1;
  }
  out(`${e.message} (${e.code ?? e.kind})`);
  for (const p of e.contentProblems ?? []) out(`${p.field}: ${p.message}`);
  if (e.isContentTypeDestructive) changeLines('refused', e.contentTypeChanges ?? [], true).forEach(out);
  return 1;
}

export async function runCli(argv: string[], env: Env, io: CliIo): Promise<number> {
  const key = env.COPEPOD_CONTENT_KEY;
  // A server or a types file could echo the key; it must not reach a log.
  const clean = (line: string) => (key && key.length >= 8 ? line.split(key).join('***') : line);
  const out = (line: string) => io.out(clean(line));
  const err = (line: string) => io.err(clean(line));
  try {
    const selected = select(argv);
    if (!selected) {
      out(USAGE);
      return 0;
    }
    const vars = readEnv(env);
    const client = new CopepodClient({ baseUrl: vars.url, apiKey: vars.key, fetch: io.fetch });
    return await selected.command.run(client.app(vars.orgId, vars.appId).content(), selected.values, out, selected.argument);
  } catch (e) {
    const code = report(e, err);
    if (e instanceof UsageError && e.showUsage) err(USAGE);
    return code;
  }
}
