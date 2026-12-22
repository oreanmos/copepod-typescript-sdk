// Bootstrap port of copepod-rust-sdk to TypeScript.
//
//   node scripts/port-rust/main.mjs <path-to-copepod-rust-sdk> [--write] [--only-models]
//
// Reads src/models/*.rs and src/api/*.rs. With --write it writes
// src/models/*.ts and, for API modules, src/api/<module>.ts files whose
// methods it could translate; methods it cannot translate are listed and left
// for a person to port by hand (they are never guessed). Without --write it
// only reports. The generated files are then maintained by hand; rerun with
// --report to see Rust methods that have no TypeScript counterpart yet (the
// parity check is scripts/parity.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { readModels, renderModels, refsOf } from './models.mjs';
import { readApi, translateBody, tsParams, renderParams, tsReturn, camel, pascal, jsdoc } from './api.mjs';

const [rustRoot, ...flags] = process.argv.slice(2);
const write = flags.includes('--write');
const onlyModels = flags.includes('--only-models');
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..');

const CORE_HELPERS = new Set(['seg', 'encodeSegment', 'segPath', 'withQuery', 'validateSegment', 'validateSegmentNoSpace']);
/** Value exports of the core that generated or manual code may use, by module. */
const CORE_VALUES = {
  seg: '../core/path.js', encodeSegment: '../core/path.js', segPath: '../core/path.js', withQuery: '../core/path.js',
  validateSegment: '../core/path.js', validateSegmentNoSpace: '../core/path.js',
  validateId: '../core/validate.js', validateResourceId: '../core/validate.js', validateAppScope: '../core/validate.js',
  validateIdempotencyKey: '../core/validate.js', validateEmailIdempotencyKey: '../core/validate.js', byteLen: '../core/validate.js',
  looksLikeEmailAddress: '../core/validate.js', validateLocale: '../core/validate.js',
  CopepodError: '../core/errors.js',
  base: '../core/routes.js', appBase: '../core/routes.js',
  pageOf: '../core/list.js',
};
const problems = [];
const HEADER = '// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.\n\n';

// ---- models
const modelDir = path.join(rustRoot, 'src/models');
const modelFiles = fs.readdirSync(modelDir).filter((f) => f.endsWith('.rs') && f !== 'mod.rs');
const decls = new Map(); // file -> decls
const owner = new Map(); // name -> file
for (const f of modelFiles) {
  const base = f.replace(/\.rs$/, '');
  const ds = readModels(fs.readFileSync(path.join(modelDir, f), 'utf8'), f, problems);
  decls.set(base, ds);
  for (const d of ds) {
    if (owner.has(d.name)) problems.push(`duplicate model ${d.name} in ${base} and ${owner.get(d.name)}`);
    owner.set(d.name, base);
  }
}
// Types declared in a manual model file's `// @append` block are models too.
for (const base of decls.keys()) {
  const p = path.join(here, 'scripts/port-rust/manual/models', `${base}.ts`);
  if (!fs.existsSync(p)) continue;
  for (const m of fs.readFileSync(p, 'utf8').matchAll(/^export (?:interface|type) (\w+)/gm)) {
    if (!owner.has(m[1])) owner.set(m[1], base);
  }
}
const known = new Set(owner.keys());
const BUILTIN = new Set(['JsonValue', 'JsonObject', 'Record', 'T', 'U', 'Uint8Array', 'Iterable']);
const missingTypes = new Set();
if (write) fs.mkdirSync(path.join(here, 'src/models'), { recursive: true });
for (const [base, ds] of decls) {
  const imports = new Map();
  const local = new Set(ds.map((d) => d.name));
  let needJson = false;
  for (const d of ds) {
    const texts = d.kind === 'interface' ? [...d.fields.map((f) => f.ts), ...d.flatten] : [d.ts || ''];
    for (const t of texts) {
      for (const r of refsOf(t)) {
        if (r === 'JsonValue' || r === 'JsonObject') needJson = true;
        if (local.has(r) || BUILTIN.has(r)) continue;
        if (!owner.has(r)) {
          missingTypes.add(`${r} (in ${base})`);
          continue;
        }
        const of = owner.get(r);
        if (!imports.has(of)) imports.set(of, new Set());
        imports.get(of).add(r);
      }
    }
  }
  let header = HEADER;
  if (needJson) header += "import type { JsonObject, JsonValue } from '../core/json.js';\n";
  const manual = readManualModels(base);
  for (const k of manual.types.keys()) if (!ds.some((d) => d.name === k)) problems.push(`manual/models/${base}.ts: @type ${k} matches no model`);
  const text = renderModels(ds, imports, header, manual).replace(/\n+$/, '\n');
  if (write) fs.writeFileSync(path.join(here, 'src/models', `${base}.ts`), text);
}
if (write) {
  const idx = [...decls.keys()].sort().map((b) => `export * from './${b}.js';`).join('\n') + '\n';
  fs.writeFileSync(path.join(here, 'src/models/index.ts'), HEADER + idx);
}

function readManualModels(base) {
  const file = path.join(here, 'scripts/port-rust/manual/models', `${base}.ts`);
  const out = { types: new Map(), append: '', imports: [] };
  if (!fs.existsSync(file)) return out;
  let section = null;
  let name = null;
  let buf = [];
  const flush = () => {
    const text = buf.join('\n').replace(/^\n+|\s+$/g, '');
    if (section === 'imports') out.imports.push(...text.split('\n').filter((l) => l.trim()));
    else if (section === 'type') out.types.set(name, text);
    else if (section === 'append') out.append += text + '\n';
    buf = [];
  };
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const mm = line.match(/^\/\/ @(imports|type|append)\s*(\w*)\s*$/);
    if (mm) {
      flush();
      section = mm[1];
      name = mm[2] || null;
      continue;
    }
    buf.push(line);
  }
  flush();
  return out;
}

// ---- api
const report = { translated: 0, manual: [], modules: [] };
if (!onlyModels) {
  for (const dir of ['src/api', 'src/scoped']) {
    const apiDir = path.join(rustRoot, dir);
    for (const f of fs.readdirSync(apiDir).filter((f) => f.endsWith('.rs') && !['mod.rs', 'path.rs'].includes(f))) {
      const mod = f.replace(/\.rs$/, '');
      const api = readApi(fs.readFileSync(path.join(apiDir, f), 'utf8'), f);
      const methods = [];
      for (const fn of api.fns) {
        if (dir === 'src/scoped') {
          report.manual.push(`${dir}/${mod}::${fn.name}`);
          continue;
        }
        const aliases = new Map();
        const ctx = {
          vars: (n) => aliases.get(n) ?? camel(n),
          alias: (from, to) => aliases.set(from, to),
          helpers: new Set(),
          types: new Set(),
        };
        const ps = tsParams(fn, known);
        const ret = tsReturn(fn);
        const body = ret.stream ? null : translateBody(fn, ctx);
        methods.push({ fn, ps, ret, body, ctx });
        if (body) report.translated++;
        else report.manual.push(`${dir}/${mod}::${fn.name}`);
      }
      report.modules.push({ dir, mod, methods, consts: api.consts, helpers: api.helpers });
    }
  }
}

const stillStubbed = [];
if (write && !onlyModels) {
  const outDir = path.join(here, 'src/api');
  fs.mkdirSync(outDir, { recursive: true });
  for (const m of report.modules.filter((m) => m.dir === 'src/api')) {
    fs.writeFileSync(path.join(outDir, `${m.mod}.ts`), renderModule(m));
  }
}

/** Read scripts/port-rust/manual/<mod>.ts: sections `// @imports`, `// @top`, `// @method <name>`, `// @extra`. */
function readManual(mod) {
  const file = path.join(here, 'scripts/port-rust/manual', `${mod}.ts`);
  const out = { imports: [], top: '', methods: new Map(), extra: '' };
  if (!fs.existsSync(file)) return out;
  let section = null;
  let name = null;
  let buf = [];
  const flush = () => {
    const text = buf.join('\n').replace(/^\n+|\s+$/g, '');
    if (section === 'imports') out.imports.push(...text.split('\n').filter((l) => l.trim()));
    else if (section === 'top') out.top += text + '\n';
    else if (section === 'method') out.methods.set(name, text);
    else if (section === 'extra') out.extra += text + '\n';
    buf = [];
  };
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const mm = line.match(/^\/\/ @(imports|top|method|extra)\s*(\w*)\s*$/);
    if (mm) {
      flush();
      section = mm[1];
      name = mm[2] || null;
      continue;
    }
    buf.push(line);
  }
  flush();
  return out;
}

/** Merge import lines: one statement per (module, type-only) with the union of names. */
function mergeImports(lines) {
  const map = new Map();
  const other = [];
  for (const l of lines) {
    const mm = l.match(/^import (type )?\{([^}]*)\} from '([^']+)';$/);
    if (!mm) {
      if (!other.includes(l)) other.push(l);
      continue;
    }
    const key = `${mm[3]}|${mm[1] ? 'type' : ''}`;
    if (!map.has(key)) map.set(key, new Set());
    for (const n of mm[2].split(',').map((x) => x.trim()).filter(Boolean)) map.get(key).add(n);
  }
  // a name imported as a value need not be imported as a type too
  for (const [key, names] of map) {
    const [from, kind] = key.split('|');
    if (kind === 'type' && map.has(`${from}|`)) for (const n of map.get(`${from}|`)) names.delete(n);
  }
  const order = (k) => (k.startsWith('../core/client') ? 0 : k.startsWith('../core') ? 1 : k.startsWith('../models') ? 3 : 2);
  return [
    ...other,
    ...[...map.entries()]
      .filter(([, names]) => names.size)
      .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
      .map(([key, names]) => {
        const [from, kind] = key.split('|');
        return `import ${kind ? 'type ' : ''}{ ${[...names].sort().join(', ')} } from '${from}';`;
      }),
  ];
}

function renderModule(m) {
  const cls = `${pascal(m.mod)}Api`;
  const manual = readManual(m.mod);
  const used = new Set();
  let needJson = false;
  const helpers = new Set();
  let out = '';
  for (const c of m.consts) {
    out += jsdoc(c.docs);
    out += `export const ${c.name} = ${c.value.replace(/^&?"/, "'").replace(/"$/, "'")};\n\n`;
  }
  if (manual.top) out += manual.top + '\n';
  out += `export class ${cls} {\n  constructor(private readonly c: CopepodCore) {}\n\n`;
  for (const { fn, ps, ret, body, ctx } of m.methods) {
    const name = camel(fn.name);
    const override = manual.methods.get(name);
    if (body && !override) for (const h of ctx.helpers) helpers.add(h);
    for (const t of [...ps.map((p) => p.ts), ret.ts, ...(body && !override ? ctx.types : [])]) {
      for (const r of refsOf(t)) {
        if (r === 'JsonValue' || r === 'JsonObject') needJson = true;
        else if (known.has(r)) used.add(r);
      }
    }
    out += jsdoc(fn.docs, '  ');
    const sig = `${name}(${renderParams(ps)})`;
    if (override) {
      out += override + '\n\n';
    } else if (body) {
      // Not every list route answers with a page object, whatever Rust's return type is called.
      if (/^ListResult</.test(ret.ts)) body.push(body.pop().replace(/^return (this\.c\.\w+\(.*\));$/s, 'return pageOf(await $1);'));
      out += `  async ${sig}: Promise<${ret.ts}> {\n${body.map((l) => `    ${l}`).join('\n')}\n  }\n\n`;
    } else {
      stillStubbed.push(`${m.mod}::${name}`);
      out += `  async ${sig}: Promise<${ret.stream ? 'unknown' : ret.ts}> {\n    // PORT: hand-port from Rust\n${fn.body
        .split('\n')
        .map((l) => `    // ${l}`)
        .join('\n')}\n    throw new Error('not ported');\n  }\n\n`;
    }
  }
  for (const k of manual.methods.keys()) {
    if (!m.methods.some(({ fn }) => camel(fn.name) === k)) problems.push(`manual/${m.mod}.ts: @method ${k} matches no Rust method`);
  }
  if (manual.extra) out += manual.extra + '\n';
  out = out.replace(/\n+$/, '\n') + '}\n';
  const imports = ["import type { CopepodCore } from '../core/client.js';"];
  // Import what the final text uses and does not define itself.
  const defined = new Set();
  for (const mm of (manual.top + '\n' + manual.imports.join('\n')).matchAll(/(?:function|const|let|class|type|interface)\s+(\w+)|import\s+(?:type\s+)?\{([^}]*)\}/g)) {
    if (mm[1]) defined.add(mm[1]);
    if (mm[2]) for (const n of mm[2].split(',')) defined.add(n.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop());
  }
  for (const c of m.consts) defined.add(c.name);
  const body = out.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const usesName = (n) => !defined.has(n) && new RegExp(`(?<![\\w.'])${n}\\b`).test(body);
  const byModule = new Map();
  for (const [n, from] of Object.entries(CORE_VALUES)) if (usesName(n)) (byModule.get(from) ?? byModule.set(from, []).get(from)).push(n);
  for (const [from, names] of byModule) imports.push(`import { ${names.sort().join(', ')} } from '${from}';`);
  if (usesName('JsonValue') || usesName('JsonObject')) {
    imports.push(`import type { ${['JsonObject', 'JsonValue'].filter(usesName).join(', ')} } from '../core/json.js';`);
  }
  const models = [...known].filter(usesName).sort();
  if (models.length) imports.push(`import type { ${models.join(', ')} } from '../models/index.js';`);
  imports.push(...manual.imports);
  const local = [...helpers].filter((h) => !(h in CORE_VALUES) && !defined.has(h) && !manual.top.includes(`function ${h}(`)).sort();
  let head = `// Generated from copepod-rust-sdk src/api/${m.mod}.rs by scripts/port-rust; hand-written parts live in\n// scripts/port-rust/manual/${m.mod}.ts. Edit those, not this file.\n`;
  if (local.length) head += `// PORT: module helpers to write: ${local.join(', ')}\n`;
  // drop unused type imports of JsonObject/JsonValue
  let text = mergeImports(imports).join('\n') + '\n\n' + out;
  return head + text;
}

console.log(`models: ${known.size} in ${decls.size} files`);
console.log(`api: ${report.translated} translated, ${report.manual.length} manual`);
if (missingTypes.size) console.log('unknown types:', [...missingTypes].join(', '));
if (problems.length) console.log('problems:\n  ' + problems.join('\n  '));
if (flags.includes('--list')) console.log('manual:\n  ' + report.manual.join('\n  '));
if (write) console.log(`still stubbed: ${stillStubbed.length}`);
fs.writeFileSync(path.join(here, 'scripts/port-rust/last-report.json'), JSON.stringify({ manual: report.manual, problems, missing: [...missingTypes] }, null, 2));
