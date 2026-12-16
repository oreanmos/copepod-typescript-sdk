import { items, splitTop, tsType, jsdoc, camel, pascal } from './rust.mjs';

/** Read every `pub fn` of the `impl CopepodClient` blocks (or of `impl<'a> Scoped... {`). */
export function readApi(src, file) {
  const out = { fns: [], consts: [], helpers: [] };
  for (const it of items(src)) {
    if (it.kind === 'impl') {
      const head = it.text.split('{')[0];
      const inner = it.text.slice(it.text.indexOf('{') + 1, it.text.lastIndexOf('}'));
      for (const fn of items(inner)) {
        if ((fn.kind === 'fn' || fn.kind === 'async fn') && fn.pub && !/pub\(crate\)/.test(fn.text.split('\n')[0])) {
          out.fns.push({ ...readFn(fn), impl: head.trim() });
        }
      }
    } else if (it.kind === 'const' && it.pub) {
      const m = it.text.match(/pub(?:\([a-z]+\))? const (\w+): ([^=]+)=\s*(.*);/s);
      if (m) out.consts.push({ name: m[1], type: m[2].trim(), value: m[3].trim(), docs: it.docs });
    } else if (it.kind === 'fn' || it.kind === 'async fn') {
      out.helpers.push(it.text.split('\n')[0].trim());
    }
  }
  return out;
}

function readFn(it) {
  const text = it.text;
  const open = text.indexOf('(');
  // parameter list: match parens
  let depth = 0;
  let close = open;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  const name = text.slice(0, open).match(/fn (\w+)/)[1];
  const params = splitTop(text.slice(open + 1, close))
    .filter((p) => !/^&?('a\s+)?(mut\s+)?self$/.test(p) && !/^mut self$/.test(p))
    .map((p) => {
      const m = p.match(/^(?:mut\s+)?(\w+)\s*:\s*(.+)$/s);
      return { name: m[1], rtype: m[2].trim() };
    });
  const after = text.slice(close + 1);
  const braceAt = after.indexOf('{');
  const ret = (after.slice(0, braceAt).match(/->\s*(.+?)\s*(where[\s\S]*)?$/s) || [])[1] || '()';
  const body = after.slice(braceAt + 1, after.lastIndexOf('}')).trim();
  return { name, params, ret: ret.trim(), body, docs: it.docs, isAsync: /async fn/.test(text.slice(0, open)) };
}

const VERBS = {
  get: ['get', false],
  get_public: ['getPublic', false],
  delete: ['delete', false],
  post: ['post', true],
  post_public: ['postPublic', true],
  post_empty: ['postEmpty', true],
  post_raw: ['post', true],
  patch: ['patch', true],
  put: ['put', true],
  put_empty: ['putEmpty', true],
  delete_with_body: ['deleteWithBody', true],
};

const SEG_FNS = { encode_segment: 'encodeSegment', seg_path: 'segPath', seg: 'seg' };

/**
 * Translate a small Rust expression subset to TS. `ctx` holds `vars(name)`,
 * `helpers` (Set of TS helper names used) and `numeric` (Set of numeric params).
 */
export function expr(e, ctx) {
  e = e.trim();
  if (e.startsWith('&')) return expr(e.slice(1), ctx);
  let m;
  if ((m = e.match(/^"((?:[^"\\]|\\.)*)"$/))) return `'${m[1].replace(/'/g, "\\'")}'`;
  if (/^(true|false|-?\d+(\.\d+)?)$/.test(e)) return e;
  if (e === 'None') return 'null';
  if ((m = e.match(/^Some\((.*)\)$/s))) return expr(m[1], ctx);
  if (/^[a-z_]\w*$/.test(e)) return ctx.vars(e);
  if ((m = e.match(/^([a-z_]\w*)\.(as_str|as_ref|to_string|clone|as_deref|to_owned)\(\)$/))) return ctx.vars(m[1]);
  if (e.startsWith('route!(')) return routeToTs(e, ctx);
  if (/^(serde_json::)?json!\(/.test(e)) return jsonToTs(e, ctx);
  if ((m = e.match(/^format!\(\s*"((?:[^"\\]|\\.)*)"\s*(?:,(.*))?\)$/s))) {
    const args = m[2] ? splitTop(m[2]) : [];
    let k = 0;
    let ok = true;
    const out = m[1].replace(/\{(\w*)(?::[^}]*)?\}/g, (_, n) => {
      const a = n ? n : args[k++];
      if (a === undefined) {
        ok = false;
        return '';
      }
      const t = expr(a, ctx);
      if (t == null) ok = false;
      return '${' + t + '}';
    });
    return ok ? '`' + out.replace(/`/g, '\\`') + '`' : null;
  }
  if ((m = e.match(/^([a-z_]\w*)\((.*)\)\??$/s))) {
    if (['Ok', 'Err', 'Some'].includes(m[1])) return null;
    const args = splitTop(m[2]).map((a) => expr(a, ctx));
    if (args.includes(null)) return null;
    const name = SEG_FNS[m[1]] || camel(m[1]);
    ctx.helpers.add(name);
    return `${name}(${args.join(', ')})`;
  }
  if ((m = e.match(/^(super::|crate::api::)?([a-z_]+)::([a-z_]\w*)\((.*)\)\??$/s))) {
    const args = splitTop(m[4]).map((a) => expr(a, ctx));
    if (args.includes(null)) return null;
    const name = SEG_FNS[m[3]] || camel(m[3]);
    ctx.helpers.add(name);
    return `${name}(${args.join(', ')})`;
  }
  return null;
}

/** Translate `route!("tpl", a, b; x = expr)` to a TS template literal. */
export function routeToTs(e, ctx) {
  const m = e.match(/^route!\(\s*"([^"]*)"\s*((?:,\s*\w+\s*)*)(?:,\s*)?(?:;\s*([\s\S]*?))?\s*,?\s*\)$/);
  if (!m) return null;
  const tpl = m[1];
  const ids = (m[2] || '').split(',').map((s) => s.trim()).filter(Boolean);
  const extras = {};
  if (m[3]) {
    for (const part of splitTop(m[3])) {
      const em = part.match(/^(\w+)\s*=\s*([\s\S]+)$/);
      if (!em) return null;
      const t = expr(em[2], ctx);
      if (t == null) return null;
      extras[em[1]] = t;
    }
  }
  let ok = true;
  const out = tpl.replace(/\{(\w+)\}/g, (_, n) => {
    if (ids.includes(n)) {
      ctx.helpers.add('seg');
      return "${seg('" + n + "', " + ctx.vars(n) + ')}';
    }
    if (extras[n]) return '${' + extras[n] + '}';
    ok = false;
    return '';
  });
  return ok ? '`' + out + '`' : null;
}

/** Translate a `json!({ ... })` object with simple values. */
function jsonToTs(e, ctx) {
  const m = e.match(/^(?:serde_json::)?json!\(\s*\{([\s\S]*)\}\s*\)$/);
  if (!m) return null;
  const out = [];
  for (const p of splitTop(m[1])) {
    const kv = p.match(/^"([^"]+)"\s*:\s*([\s\S]+)$/);
    if (!kv) return null;
    const v = kv[2].trim() === 'null' ? 'null' : expr(kv[2], ctx);
    if (v == null) return null;
    out.push(`${/^[a-z_]\w*$/.test(kv[1]) ? kv[1] : `'${kv[1]}'`}: ${v}`);
  }
  return `{ ${out.join(', ')} }`;
}

/** `self.verb(path[, body]).await` → TS call text, or null. */
function callToTs(s, ctx) {
  const m = s.match(/^self\s*\.(\w+)\((.*)\)\s*\.await(\?)?(\s*\.map\(\|_\|\s*\(\)\))?$/s);
  if (!m || !VERBS[m[1]]) return null;
  const [verb, hasBody] = VERBS[m[1]];
  const args = splitTop(m[2]);
  const pathTs = expr(args[0], ctx);
  if (!pathTs) return null;
  if (hasBody) {
    if (args.length !== 2) return null;
    const b = expr(args[1], ctx);
    if (!b) return null;
    return { text: `this.c.${verb}(${pathTs}, ${b})`, unit: !!m[4] };
  }
  if (args.length !== 1) return null;
  return { text: `this.c.${verb}(${pathTs})`, unit: !!m[4] };
}

/** Try to translate a method body. Returns TS statements or null. */
export function translateBody(fn, ctx) {
  const stmts = splitStatements(fn.body);
  const ts = [];
  const declared = new Set();
  const decl = (n) => {
    let name = camel(n);
    if (declared.has(name)) {
      let k = 2;
      while (declared.has(`${name}${k}`)) k++;
      name = `${name}${k}`;
    }
    declared.add(name);
    ctx.alias(n, name);
    return name;
  };
  for (const p of fn.params) declared.add(camel(p.name));
  for (let i = 0; i < stmts.length; i++) {
    const s = stmts[i].replace(/\s+/g, ' ').replace(/;$/, '').trim();
    const last = i === stmts.length - 1;
    let m;
    if ((m = s.match(/^let (\w+)(?:\s*:\s*([^=]+))? = (self\s*\..*\.await)\?$/))) {
      const c = callToTs(m[3], ctx);
      if (!c) return null;
      const typ = m[2] ? tsType(m[2].trim()) : null;
      if (typ) ctx.types.add(typ);
      const name = decl(m[1]);
      ts.push(`const ${name} = await ${c.text.replace(/^(this\.c\.\w+)\(/, typ ? `$1<${typ}>(` : '$1(')};`);
      continue;
    }
    if ((m = s.match(/^let (\w+) = ([\s\S]+)$/))) {
      const v = expr(m[2], ctx);
      if (v == null) return null;
      const name = decl(m[1]);
      ts.push(`const ${name} = ${v};`);
      continue;
    }
    if ((m = s.match(/^([a-z_]\w*(?:::[a-z_]\w*)*)\((.*)\)\?$/s)) && !last) {
      const v = expr(s, ctx);
      if (v == null) return null;
      ts.push(`${v};`);
      continue;
    }
    if (/^self\s*\./.test(s)) {
      const c = callToTs(s, ctx);
      if (!c) return null;
      if (last) ts.push(c.unit ? `await ${c.text};` : `return ${c.text};`);
      else ts.push(`await ${c.text};`);
      continue;
    }
    if (last && (m = s.match(/^Ok\((.*)\)$/s))) {
      const inner = m[1].trim();
      if (inner === '()') continue;
      const fm = inner.match(/^(\w+)(?:\.(\w+))?$/);
      if (!fm) return null;
      ts.push(`return ${ctx.vars(fm[1])}${fm[2] ? `.${fm[2]}` : ''};`);
      continue;
    }
    return null;
  }
  return ts;
}

function splitStatements(body) {
  // split on `;` at depth 0
  const out = [];
  let depth = 0;
  let cur = '';
  let inStr = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (inStr) {
      cur += c;
      if (c === '\\') {
        cur += body[++i];
        continue;
      }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    if ('([{'.includes(c)) depth++;
    if (')]}'.includes(c)) depth--;
    cur += c;
    if (c === ';' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter((s) => !s.startsWith('//')).map((s) => s.replace(/^\s*\/\/.*$/gm, '').trim()).filter(Boolean);
}

/** TS parameter list. Body params get the model named in the docs, when there is one. */
export function tsParams(fn, known) {
  const ps = fn.params.map((p) => {
    let t;
    const r = p.rtype.replace(/\s+/g, ' ');
    if (/impl (serde::)?Serialize/.test(r)) {
      const hint = fn.docs.join(' ').match(/\[`(?:crate::)?(?:models::)?([A-Z]\w+)`\]/);
      t = hint && known.has(hint[1]) ? hint[1] : 'object';
    } else if (/^impl Into<String>$/.test(r)) t = 'string';
    else if (/^&\[&?str\]$|^&\[String\]$|^Vec<String>$/.test(r)) t = 'readonly string[]';
    else if (/^impl IntoIterator/.test(r)) t = 'Iterable<string>';
    else t = tsType(r);
    const opt = /^Option</.test(r);
    return { name: camel(p.name), rust: p.name, ts: t, opt };
  });
  // optional only when every later parameter is optional too
  for (let i = ps.length - 1; i >= 0; i--) {
    if (!ps[i].opt) break;
    ps[i].trailing = true;
  }
  return ps;
}

export function renderParams(ps) {
  return ps
    .map((p) => (p.trailing ? `${p.name}?: ${p.ts.replace(/ \| null$/, '')} | null` : `${p.name}: ${p.ts}`))
    .join(', ');
}

export function tsReturn(fn) {
  let r = fn.ret.replace(/^crate::error::/, '');
  const m = r.match(/^Result<(.*)>$/s);
  if (!m) return { ts: tsType(r), sync: true };
  const inner = m[1].trim();
  if (inner === '()') return { ts: 'void' };
  if (/^impl Stream/.test(inner)) return { ts: 'STREAM', stream: true };
  return { ts: tsType(inner) };
}

export { camel, pascal, jsdoc };
