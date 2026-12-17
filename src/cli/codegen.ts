// Content types as `defineContentType` code: the form of screen D08. The
// admin's "Copy as TypeScript" writes the same text for one type.
import { KIND_OPTIONS, WIRE_NAMES } from '../content/wire.js';
import { CopepodError } from '../core/errors.js';
import type { ContentTypeInfo } from '../models/content.js';
import { key, literal } from './literal.js';

type Row = Record<string, unknown>;

const BUILDERS: Record<string, string> = Object.fromEntries(
  Object.keys(KIND_OPTIONS).map((kind) => [kind, kind === 'long_text' ? 'longText' : kind]),
);
/** Options that are not written when false, their default. */
const FALSE_BY_DEFAULT = ['required', 'many', 'integer', 'allowRelative'];
/** Names a constant cannot or should not have. */
const TAKEN = [
  ...Object.values(BUILDERS), 'defineContentType', 'arguments', 'await', 'break', 'case', 'catch', 'class', 'const',
  'continue', 'debugger', 'default', 'delete', 'do', 'else', 'enum', 'eval', 'export', 'extends', 'false', 'finally',
  'for', 'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface', 'let', 'new', 'null', 'package',
  'private', 'protected', 'public', 'return', 'static', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof',
  'var', 'void', 'while', 'with', 'yield',
];

/** A type name as the server accepts it; the only thing from the server written as an identifier. */
const TYPE_NAME = /^[a-z][a-z0-9_]{0,39}$/;

const pad = (depth: number) => '  '.repeat(depth);
const block = (lines: string[], depth: number) => `{\n${lines.map((l) => `${pad(depth + 1)}${l},\n`).join('')}${pad(depth)}}`;

/** `{ name: text(), … }`, one field a line. */
function fieldsCode(fields: readonly Row[], depth: number, used: Set<string>): string {
  return block(fields.map((f) => `${key(String(f.name))}: ${call(f, depth + 1, used)}`), depth);
}

function blocksCode(blocks: Record<string, Row>, depth: number, used: Set<string>): string {
  const one = ([name, spec]: [string, Row]) => {
    const members = [`label: ${literal(spec.label)}`, `fields: ${fieldsCode(spec.fields as Row[], depth + 2, used)}`];
    return `${key(name)}: ${block(members, depth + 1)}`;
  };
  return block(Object.entries(blocks).map(one), depth);
}

/** One builder call. `depth` is the indentation of the line it starts on. */
function call(field: Row, depth: number, used: Set<string>): string {
  const kind = String(field.kind);
  const builder = BUILDERS[kind];
  if (!builder) throw CopepodError.invalidArgument(`this version of the SDK does not know the field kind ${kind}`);
  used.add(builder);
  const options = ['label', 'help', 'required', ...KIND_OPTIONS[kind]!];
  const nested = options.some((o) => o === 'fields' || o === 'blocks' || o === 'of');
  const members: string[] = [];
  for (const option of options) {
    const value = field[WIRE_NAMES[option] ?? option];
    if (value === undefined || value === null || (value === false && FALSE_BY_DEFAULT.includes(option))) continue;
    // Inside the argument's braces when it is written over several lines.
    const code =
      option === 'of' ? call(value as Row, depth + 1, used)
      : option === 'fields' ? fieldsCode(value as Row[], depth + 1, used)
      : option === 'blocks' ? blocksCode(value as Record<string, Row>, depth + 1, used)
      : literal(value);
    members.push(`${option}: ${code}`);
  }
  if (!members.length) return `${builder}()`;
  if (nested && members.some((m) => m.includes('\n'))) return `${builder}(${block(members, depth)})`;
  return `${builder}({ ${members.join(', ')} })`;
}

function typeCode(type: ContentTypeInfo, constant: string, used: Set<string>): string {
  const settings: [string, unknown][] = [
    ['label', type.label],
    ['singular', type.singular],
    ['kind', type.kind === 'collection' ? null : type.kind],
    ['path', type.path],
    ['public', type.public || null],
    ['review', type.review || null],
    ['titleField', type.title_field],
  ];
  const members = settings.filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => `${k}: ${literal(v)}`);
  members.push(`fields: ${fieldsCode(type.fields as Row[], 1, used)}`);
  return `export const ${constant} = defineContentType(${literal(type.name)}, ${block(members, 0)});\n`;
}

function constantName(name: string, taken: Set<string>): string {
  checkTypeName(name);
  let constant = name;
  while (taken.has(constant) || TAKEN.includes(constant)) constant += 'Type';
  taken.add(constant);
  return constant;
}

/** Types are written as code: a name that is not a type name could be code of its own. */
export function checkTypeName(name: unknown): asserts name is string {
  if (typeof name !== 'string' || !TYPE_NAME.test(name)) {
    throw CopepodError.invalidArgument("the server sent a type name that is not 1 to 40 lowercase letters, digits or '_' starting with a letter");
  }
}

/** The whole file. `date` is `YYYY-MM-DD`. */
export function typesSource(types: readonly ContentTypeInfo[], date: string): string {
  for (const type of types) checkTypeName(type.name);
  const used = new Set(['defineContentType']);
  // A type that keeps its name keeps it: only clashing ones are renamed.
  const taken = new Set<string>();
  const names = new Map(
    [...types].sort((a, b) => Number(TAKEN.includes(a.name)) - Number(TAKEN.includes(b.name))).map((t) => [t.name, constantName(t.name, taken)]),
  );
  const code = types.map((t) => typeCode(t, names.get(t.name)!, used)).join('\n');
  return [
    `// Generated by \`copepod content pull\` on ${date}. Edit freely; push sends it back.`,
    `import { ${[...used].sort().join(', ')} } from "@oreanmos/copepod-sdk/content";`,
    '',
    code,
    `export default [${types.map((t) => names.get(t.name)).join(', ')}];`,
    '',
  ].join('\n');
}
