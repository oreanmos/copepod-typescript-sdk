import { items, splitTop, tsType, jsdoc, snake, stripStrings } from './rust.mjs';

/**
 * Read one models/*.rs file. Returns declarations:
 * { name, kind: 'interface'|'alias', generics, docs, fields?, ts? , refs:Set }
 */
export function readModels(src, file, problems) {
  const out = [];
  for (const it of items(src)) {
    if (!it.pub || /^\s*pub\(/.test(it.text) || /\$[a-z(]/.test(it.text.replace(/^\s*\/\/.*$/gm, '').replace(/"(?:[^"\\]|\\.)*"/g, '""'))) continue;
    if (it.kind === 'struct') out.push(readStruct(it, file, problems));
    else if (it.kind === 'enum') out.push(readEnum(it, file, problems));
    else if (it.kind === 'type') {
      const m = it.text.match(/pub type (\w+)(<[^=]*>)?\s*=\s*(.*);/s);
      if (m) out.push({ name: m[1], kind: 'alias', generics: m[2] || '', docs: it.docs, ts: tsType(m[3]) });
    } else if (it.kind === 'const') {
      const m = it.text.match(/pub const (\w+): ([^=]+)=\s*(.*);/s);
      if (m) out.push({ name: m[1], kind: 'const', docs: it.docs, ts: tsType(m[2]), value: m[3].trim() });
    }
  }
  // `trust_enum! { /// doc\n Name { Variant => "wire", ... } }`: wire strings plus an Unknown variant.
  for (const mm of src.matchAll(/trust_enum!\s*\{([\s\S]*?)\n\}/g)) {
    const body = mm[1];
    const head = body.match(/^((?:\s*\/\/\/.*\r?\n)*)\s*(\w+)\s*\{/);
    if (!head) {
      problems.push(`${file}: unreadable trust_enum!`);
      continue;
    }
    const docs = head[1].split('\n').map((l) => l.trim().replace(/^\/\/\/ ?/, '')).filter((l, i, a) => l || i < a.length - 1).filter(Boolean);
    const wires = [...body.matchAll(/=>\s*"([^"]+)"/g)].map((w) => JSON.stringify(w[1]));
    out.push({ name: head[2], kind: 'alias', docs: [...docs, 'A value newer than this SDK reads as any other string.'], ts: [...wires, '(string & {})'].join(' | ') });
  }
  return out.filter(Boolean);
}

function serdeAttrs(attrs) {
  const joined = attrs.filter((a) => a.startsWith('#[serde')).join(' ');
  return {
    renameAll: (joined.match(/rename_all\s*=\s*"([^"]+)"/) || [])[1],
    tag: (joined.match(/\btag\s*=\s*"([^"]+)"/) || [])[1],
    content: (joined.match(/\bcontent\s*=\s*"([^"]+)"/) || [])[1],
    untagged: /\buntagged\b/.test(joined),
    rename: (joined.match(/(?<!_)rename\s*=\s*"([^"]+)"/) || [])[1],
    default: /\bdefault\b/.test(joined),
    flatten: /\bflatten\b/.test(joined),
    skip: /\bskip\b(?!_)/.test(joined) || /\bskip_deserializing\b/.test(joined) && /\bskip_serializing\b/.test(joined),
    other: /\bother\b/.test(joined),
    transparent: /\btransparent\b/.test(joined),
    skipSer: /skip_serializing_if/.test(joined),
  };
}

function applyRename(name, rule) {
  const s = snake(name);
  switch (rule) {
    case 'snake_case':
      return s;
    case 'lowercase':
      return name.toLowerCase();
    case 'UPPERCASE':
      return name.toUpperCase();
    case 'SCREAMING_SNAKE_CASE':
      return s.toUpperCase();
    case 'kebab-case':
      return s.replace(/_/g, '-');
    case 'camelCase':
      return name[0].toLowerCase() + name.slice(1);
    default:
      return name;
  }
}

/** Members of a `{ ... }` body: [{ name, type, docs, attrs }]. */
function members(body) {
  const lines = body.split(/\r?\n/);
  const out = [];
  let docs = [];
  let attrs = [];
  let pending = '';
  for (const raw of lines) {
    const t = raw.trim();
    if (pending) {
      pending += ' ' + t;
      if (balancedLine(pending)) {
        push(pending);
        pending = '';
      }
      continue;
    }
    if (!t || t.startsWith('//') && !t.startsWith('///')) continue;
    if (t.startsWith('///')) {
      docs.push(t.replace(/^\/\/\/ ?/, ''));
      continue;
    }
    if (t.startsWith('#[')) {
      attrs.push(t);
      continue;
    }
    if (balancedLine(t) && t.endsWith(',')) push(t);
    else if (balancedLine(t) && !t.endsWith(',')) push(t + ',');
    else pending = t;
  }
  function push(decl) {
    out.push({ decl: decl.replace(/,\s*$/, ''), docs, attrs });
    docs = [];
    attrs = [];
  }
  return out;
}

function balancedLine(s) {
  let d = 0;
  for (const c of stripStrings(s)) {
    if ('<([{'.includes(c)) d++;
    else if ('>)]}'.includes(c)) d--;
  }
  return d <= 0;
}

function readFields(body, file, problems, owner) {
  const fields = [];
  const flatten = [];
  for (const m of members(body)) {
    const fm = m.decl.match(/^(?:pub(?:\([a-z]+\))?\s+)?(r#)?(\w+)\s*:\s*(.+)$/s);
    if (!fm) {
      problems.push(`${file}: ${owner}: cannot read field \`${m.decl}\``);
      continue;
    }
    const s = serdeAttrs(m.attrs);
    if (s.skip) continue;
    const rtype = fm[3].trim();
    let ts = tsType(rtype);
    if (s.flatten) {
      flatten.push(ts.replace(/ \| null$/, ''));
      continue;
    }
    const isOption = /^Option\s*</.test(rtype);
    const name = s.rename || fm[2];
    fields.push({
      name,
      ts,
      optional: isOption || s.default || s.skipSer,
      docs: m.docs,
    });
  }
  return { fields, flatten };
}

function readStruct(it, file, problems) {
  const head = it.text.match(/pub struct (\w+)(<[^>{(]*>)?/);
  const name = head[1];
  const generics = head[2] || '';
  const s = serdeAttrs(it.attrs);
  const isSerde = it.attrs.some((a) => /Serialize|Deserialize/.test(a));
  const tuple = it.text.match(/pub struct \w+(?:<[^>]*>)?\s*\((.*)\)\s*;/s);
  if (tuple) {
    const parts = splitTop(tuple[1]).map((p) => p.replace(/^pub(\([a-z]+\))?\s+/, ''));
    return {
      name,
      kind: 'alias',
      generics,
      docs: it.docs,
      ts: parts.length === 1 ? tsType(parts[0]) : `[${parts.map((p) => tsType(p)).join(', ')}]`,
    };
  }
  if (/pub struct \w+\s*;/.test(it.text)) {
    return { name, kind: 'alias', generics, docs: it.docs, ts: 'Record<string, never>' };
  }
  const body = it.text.slice(it.text.indexOf('{') + 1, it.text.lastIndexOf('}'));
  const { fields, flatten } = readFields(body, file, problems, name);
  if (s.renameAll) {
    for (const f of fields) f.name = applyRename(f.name, s.renameAll);
  }
  return { name, kind: 'interface', generics, docs: it.docs, fields, flatten, serde: isSerde };
}

function readEnum(it, file, problems) {
  const name = it.text.match(/pub enum (\w+)/)[1];
  const s = serdeAttrs(it.attrs);
  const body = it.text.slice(it.text.indexOf('{') + 1, it.text.lastIndexOf('}'));
  const variants = [];
  for (const m of members(body)) {
    const vs = serdeAttrs(m.attrs);
    const vm = m.decl.match(/^(\w+)\s*(.*)$/s);
    if (!vm) {
      problems.push(`${file}: ${name}: cannot read variant \`${m.decl}\``);
      continue;
    }
    variants.push({ name: vm[1], rest: vm[2].trim(), docs: m.docs, rename: vs.rename, other: vs.other });
  }
  const wire = (v) => v.rename || applyRename(v.name, s.renameAll || (it.attrs.some((a) => /Serialize|Deserialize/.test(a)) ? '' : 'snake_case'));
  const allUnit = variants.every((v) => v.rest === '' || v.rest.startsWith('='));
  const alts = [];
  if (allUnit && !s.tag) {
    for (const v of variants) {
      if (v.other) alts.push('(string & {})');
      else alts.push(JSON.stringify(wire(v)));
    }
    return { name, kind: 'alias', docs: it.docs, ts: alts.join(' | '), variantDocs: variants };
  }
  for (const v of variants) {
    if (v.other) {
      alts.push(s.tag ? `{ ${s.tag}: string & {} }` : '(string & {})');
      continue;
    }
    if (v.rest === '') {
      alts.push(s.tag ? `{ ${s.tag}: ${JSON.stringify(wire(v))} }` : JSON.stringify(wire(v)));
    } else if (v.rest.startsWith('(')) {
      const inner = splitTop(v.rest.slice(1, -1)).map((p) => tsType(p));
      const t = inner.length === 1 ? inner[0] : `[${inner.join(', ')}]`;
      if (s.untagged) alts.push(t);
      else if (s.tag) alts.push(`({ ${s.tag}: ${JSON.stringify(wire(v))} } & ${t})`);
      else alts.push(`{ ${JSON.stringify(wire(v))}: ${t} }`);
    } else if (v.rest.startsWith('{')) {
      const { fields } = readFields(v.rest.slice(1, -1).replace(/,/g, ',\n'), file, problems, `${name}::${v.name}`);
      const obj = `{ ${fields.map((f) => `${f.name}${f.optional ? '?' : ''}: ${f.ts}`).join('; ')} }`;
      if (s.untagged) alts.push(obj);
      else if (s.tag) alts.push(`{ ${s.tag}: ${JSON.stringify(wire(v))}; ${obj.slice(2)}`);
      else alts.push(`{ ${JSON.stringify(wire(v))}: ${obj} }`);
    } else {
      problems.push(`${file}: ${name}: unknown variant shape \`${v.name} ${v.rest}\``);
    }
  }
  return { name, kind: 'alias', docs: it.docs, ts: alts.join('\n  | '), variantDocs: variants };
}

/** Render declarations of one file. `imports` maps file -> names. */
export function renderModels(decls, imports, header, manual = { types: new Map(), append: '', imports: [] }) {
  let out = header + (manual.imports.length ? manual.imports.join('\n') + '\n' : '');
  const importLines = [...imports.entries()]
    .sort()
    .map(([file, names]) => `import type { ${[...names].sort().join(', ')} } from './${file}.js';`);
  if (importLines.length) out += importLines.join('\n') + '\n\n';
  for (const d of decls) {
    out += jsdoc(d.docs);
    if (manual.types.has(d.name)) {
      out += manual.types.get(d.name) + '\n\n';
    } else if (d.kind === 'const') {
      out += `export const ${d.name} = ${d.value.replace(/_/g, '')};\n\n`;
    } else if (d.kind === 'alias') {
      out += `export type ${d.name}${tsGenerics(d.generics)} =\n  | ${d.ts};\n\n`;
    } else {
      const ext = d.flatten.length ? ` extends ${d.flatten.join(', ')}` : '';
      // An interface cannot extend a type with generics args that are unions; keep it simple.
      out += `export interface ${d.name}${tsGenerics(d.generics)}${ext} {\n`;
      for (const f of d.fields) {
        out += jsdoc(f.docs, '  ');
        const key = /^[A-Za-z_$][\w$]*$/.test(f.name) ? f.name : JSON.stringify(f.name);
        out += `  ${key}${f.optional ? '?' : ''}: ${f.ts};\n`;
      }
      out += '}\n\n';
    }
  }
  if (manual.append) out += manual.append + '\n';
  return out;
}

function tsGenerics(g) {
  if (!g) return '';
  return '<' + g.slice(1, -1).split(',').map((x) => x.split(':')[0].trim()).join(', ') + '>';
}

/** Identifiers a TS type text references (capitalised words). */
export function refsOf(ts) {
  const set = new Set();
  for (const m of ts.matchAll(/\b([A-Z][A-Za-z0-9]*)\b/g)) set.add(m[1]);
  return set;
}
