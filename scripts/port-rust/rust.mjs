// Small, forgiving readers for the Rust SDK sources. They understand the
// shapes copepod-rust-sdk uses (serde structs and enums, `impl CopepodClient`
// blocks of `pub async fn`) and nothing more. Anything they cannot read is
// reported, never guessed.

/** Split source into top-level items with their doc comments and attributes. */
export function items(src) {
  const lines = src.split(/\r?\n/);
  const out = [];
  let docs = [];
  let attrs = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (t.startsWith('///')) {
      docs.push(t.replace(/^\/\/\/ ?/, ''));
      i++;
      continue;
    }
    if (t.startsWith('#[') && !t.startsWith('#[cfg(test)]')) {
      // attribute, possibly spanning lines
      let a = t;
      while (!balanced(a, '[', ']') && i + 1 < lines.length) {
        i++;
        a += ' ' + lines[i].trim();
      }
      attrs.push(a);
      i++;
      continue;
    }
    if (t.startsWith('#[cfg(test)]')) {
      // skip the test module
      i++;
      while (i < lines.length && !lines[i].includes('{')) i++;
      const end = blockEnd(lines, i);
      i = end + 1;
      docs = [];
      attrs = [];
      continue;
    }
    const m = t.match(/^(pub(?:\([a-z]+\))? )?(struct|enum|type|const|fn|async fn|impl|mod|use|macro_rules!)\b/);
    if (m && /^[a-z]/.test(t)) {
      let text;
      let end;
      if (/[{]\s*$/.test(t) || (t.includes('{') && !t.includes('}') && !t.endsWith(';'))) {
        end = blockEnd(lines, i);
        text = lines.slice(i, end + 1).join('\n');
      } else if (t.endsWith(';') || (t.includes('{') && balanced(t, '{', '}'))) {
        end = i;
        text = line;
      } else {
        // signature spanning lines until `{` or `;`
        end = i;
        while (end < lines.length && !/[{;]\s*$/.test(lines[end].trim())) end++;
        if (lines[end].trim().endsWith('{')) end = blockEnd(lines, end, i);
        text = lines.slice(i, end + 1).join('\n');
      }
      out.push({ kind: m[2], pub: !!m[1], docs, attrs, text });
      i = end + 1;
      docs = [];
      attrs = [];
      continue;
    }
    if (t !== '' && !t.startsWith('//')) {
      // stray line (e.g. inner attribute); drop pending docs
    }
    if (t === '') {
      // keep docs across blank lines? Rust does not; reset.
      docs = [];
      attrs = [];
    }
    i++;
  }
  return out;
}

export function balanced(s, open, close) {
  let d = 0;
  for (const c of stripStrings(s)) {
    if (c === open) d++;
    else if (c === close) d--;
  }
  return d === 0;
}

/** Remove string and char literal contents so braces inside them do not count. */
export function stripStrings(s) {
  let out = '';
  let inStr = false;
  let raw = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!inStr) {
      if (c === '/' && s[i + 1] === '/') {
        // line comment: skip to newline
        while (i < s.length && s[i] !== '\n') i++;
        out += '\n';
        continue;
      }
      if (c === 'r' && s[i + 1] === '#' && s[i + 2] === '"') {
        inStr = true;
        raw = true;
        i += 2;
        out += '""';
        continue;
      }
      if (c === '"') {
        inStr = true;
        raw = false;
        out += '"';
        continue;
      }
      if (c === "'" && s[i + 2] === "'") {
        out += "' '";
        i += 2;
        continue;
      }
      if (c === "'" && s[i + 1] === '\\' && s[i + 3] === "'") {
        out += "' '";
        i += 3;
        continue;
      }
      out += c;
    } else {
      if (!raw && c === '\\') {
        i++;
        continue;
      }
      if (c === '"' && (!raw || s[i + 1] === '#')) {
        inStr = false;
        if (raw) i++;
        out += '"';
        continue;
      }
    }
  }
  return out;
}

/** Index of the line holding the `}` that closes the block opened at or after `start`. */
export function blockEnd(lines, start, from = start) {
  let depth = 0;
  let opened = false;
  for (let j = from; j < lines.length; j++) {
    for (const c of stripStrings(lines[j])) {
      if (c === '{') {
        depth++;
        opened = true;
      } else if (c === '}') {
        depth--;
      }
    }
    if (opened && depth === 0) return j;
  }
  return lines.length - 1;
}

/** Split on top-level commas (ignoring <>, (), [], {} nesting and strings). */
export function splitTop(s, sep = ',') {
  const parts = [];
  let depth = 0;
  let cur = '';
  let inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      cur += c;
      if (c === '\\') {
        cur += s[++i];
        continue;
      }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') {
      inStr = true;
      cur += c;
      continue;
    }
    if ('<([{'.includes(c)) depth++;
    else if ('>)]}'.includes(c)) {
      if (!(c === '>' && s[i - 1] === '-')) depth--;
    }
    if (c === sep && depth === 0) {
      parts.push(cur);
      cur = '';
      continue;
    }
    cur += c;
  }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

export const camel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
export const pascal = (s) => camel(s).replace(/^[a-z]/, (c) => c.toUpperCase());
export const snake = (s) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();

/** Convert a Rust type to TypeScript. `ns` prefixes model names (e.g. `M.`). */
export function tsType(rt, ns = '', known = null) {
  let t = rt.trim().replace(/^&('[a-z_]+\s+)?/, '').replace(/^mut /, '').trim();
  t = t.replace(/^(crate::models::|crate::|models::|super::[a-z_]+::|serde_json::|std::collections::|chrono::)/, '');
  if (t.startsWith('impl ')) return 'unknown';
  const g = t.match(/^([A-Za-z_:][A-Za-z0-9_:]*)\s*<(.*)>$/s);
  if (g) {
    const name = g[1].split('::').pop();
    const args = splitTop(g[2]).map((a) => tsType(a, ns, known));
    switch (name) {
      case 'Option':
        return `${wrap(args[0])} | null`;
      case 'Vec':
      case 'VecDeque':
      case 'HashSet':
      case 'BTreeSet':
        return `${wrap(args[0])}[]`;
      case 'HashMap':
      case 'BTreeMap':
      case 'IndexMap':
        return `Record<string, ${args[1]}>`;
      case 'Box':
      case 'Arc':
      case 'Rc':
      case 'Cow':
        return args[args.length - 1];
      case 'Map':
        return 'JsonObject';
      case 'DateTime':
        return 'string';
      case 'Result':
        return args[0];
      default:
        return `${prefix(name, ns, known)}<${args.join(', ')}>`;
    }
  }
  if (t.startsWith('[') && t.endsWith(']')) {
    const inner = t.slice(1, -1).split(';')[0];
    return `${wrap(tsType(inner, ns, known))}[]`;
  }
  if (t.startsWith('(') && t.endsWith(')')) {
    const parts = splitTop(t.slice(1, -1));
    if (parts.length === 0) return 'void';
    return `[${parts.map((p) => tsType(p, ns, known)).join(', ')}]`;
  }
  const name = t.split('::').pop();
  switch (name) {
    case 'str':
    case 'String':
    case 'Url':
    case 'NaiveDate':
    case 'Uuid':
      return 'string';
    case 'bool':
      return 'boolean';
    case 'u8':
    case 'u16':
    case 'u32':
    case 'u64':
    case 'u128':
    case 'usize':
    case 'i8':
    case 'i16':
    case 'i32':
    case 'i64':
    case 'isize':
    case 'f32':
    case 'f64':
      return 'number';
    case 'IpAddr':
    case 'Ipv4Addr':
    case 'Ipv6Addr':
    case 'Url':
    case 'Uuid':
      return 'string';
    case 'Value':
      return 'JsonValue';
    case 'Map':
      return 'JsonObject';
    case 'Duration':
      return 'number';
    case 'Bytes':
      return 'Uint8Array';
    case 'Utc':
      return 'string';
    default:
      return prefix(name, ns, known);
  }
}

function prefix(name, ns, known) {
  if (['JsonValue', 'JsonObject', 'T', 'U'].includes(name)) return name;
  if (known && !known.has(name)) return `${ns}${name}`;
  return `${ns}${name}`;
}

function wrap(t) {
  return /[|&]/.test(t) ? `(${t})` : t;
}

/** Docs to a JSDoc block with the given indent. Rust intra-doc links become code. */
export function jsdoc(docs, indent = '') {
  if (!docs || docs.length === 0) return '';
  const body = docs
    .map((d) =>
      d
        .replace(/\[`([^`]+)`\]\([^)]*\)/g, '`$1`')
        .replace(/\[`([^`]+)`\]/g, '`$1`')
        .replace(/\*\//g, '*\\/')
        .replace(/\bCopepodError::InvalidArgument\b/g, 'CopepodError (kind `invalid_argument`)'),
    )
    .map((d) => (d ? `${indent} * ${d}` : `${indent} *`));
  // drop rust code fences' language tags
  return `${indent}/**\n${body.join('\n').replace(/```(rust|no_run|ignore|text)/g, '```')}\n${indent} */\n`;
}
