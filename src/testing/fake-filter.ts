// Copepod's record filter language (copepod-core/src/rules/parser.rs), parsed
// with the same grammar and limits and evaluated like the SQL it compiles to
// (rules/compiler.rs). Ported from the Dart SDK's fake_filter.dart.

/** A filter Copepod would refuse; it answers 400 with this text. */
export class FakeFilterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FakeFilterError';
  }
}

/** An identifier on the right of a comparison. */
export class FakeIdent {
  constructor(readonly name: string) {}
}

export type FakeValue = string | number | boolean | null | FakeIdent;

export type FakeNode =
  | { kind: 'and'; left: FakeNode; right: FakeNode }
  | { kind: 'or'; left: FakeNode; right: FakeNode }
  | { kind: 'compare'; field: string; op: string; value: FakeValue };

const MAX_LENGTH = 4096;
const MAX_DEPTH = 64;
const MAX_NODES = 256;

interface Token {
  kind: 'ident' | 'string' | 'number' | 'word' | 'op' | 'and' | 'or' | '(' | ')';
  value?: string | number | boolean | null;
}

export function parseFakeFilter(text: string): FakeNode {
  if (new TextEncoder().encode(text).length > MAX_LENGTH) throw new FakeFilterError('filter is longer than 4096 bytes');
  const p = new Parser(tokenize(text));
  const node = p.parseOr();
  if (p.pos !== p.tokens.length) throw new FakeFilterError('unexpected input after the filter');
  return node;
}

/** Every comparison in the tree. */
export function* fakeComparisons(node: FakeNode): Generator<Extract<FakeNode, { kind: 'compare' }>> {
  if (node.kind === 'compare') yield node;
  else {
    yield* fakeComparisons(node.left);
    yield* fakeComparisons(node.right);
  }
}

function tokenize(input: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const digit = /[0-9]/;
  const word = /[\p{L}\p{N}_]/u;
  while (i < input.length) {
    const c = input[i]!;
    if (c.trim() === '') {
      i++;
    } else if (c === '(' || c === ')') {
      out.push({ kind: c });
      i++;
    } else if (c === '&' || c === '|') {
      if (input[i + 1] !== c) throw new FakeFilterError(`expected '${c}${c}'`);
      out.push({ kind: c === '&' ? 'and' : 'or' });
      i += 2;
    } else if ('!=<>~?'.includes(c)) {
      const three = input.slice(i, i + 3);
      const two = input.slice(i, i + 2);
      if (three === '?!=') {
        out.push({ kind: 'op', value: '?!=' });
        i += 3;
      } else if (['?=', '!=', '!~', '==', '>=', '<=', '<>'].includes(two)) {
        out.push({ kind: 'op', value: two === '==' ? '=' : two === '<>' ? '!=' : two });
        i += 2;
      } else if (c === '!' || c === '?') {
        throw new FakeFilterError(`unexpected character: '${c}'`);
      } else {
        out.push({ kind: 'op', value: c });
        i++;
      }
    } else if (c === '"' || c === "'") {
      let sb = '';
      i++;
      for (;;) {
        if (i >= input.length) throw new FakeFilterError('unterminated string');
        if (input[i] === c) break;
        // a backslash takes the next character literally (parser.rs:206)
        if (input[i] === '\\') i++;
        if (i < input.length) sb += input[i];
        i++;
      }
      i++;
      out.push({ kind: 'string', value: sb });
    } else if (digit.test(c) || c === '-') {
      const start = i++;
      while (i < input.length && (digit.test(input[i]!) || input[i] === '.')) i++;
      const raw = input.slice(start, i);
      const n = Number(raw);
      if (raw === '-' || Number.isNaN(n)) throw new FakeFilterError('invalid number');
      out.push({ kind: 'number', value: n });
    } else if (word.test(c) || c === '@') {
      const start = i;
      while (i < input.length && (word.test(input[i]!) || input[i] === '.' || input[i] === '@')) i++;
      const w = input.slice(start, i);
      if (w === 'true') out.push({ kind: 'word', value: true });
      else if (w === 'false') out.push({ kind: 'word', value: false });
      else if (w === 'null' || w === 'NULL') out.push({ kind: 'word', value: null });
      else out.push({ kind: 'ident', value: w });
    } else {
      throw new FakeFilterError(`unexpected character: '${c}'`);
    }
  }
  return out;
}

class Parser {
  pos = 0;
  private depth = 0;
  private nodes = 0;
  constructor(readonly tokens: Token[]) {}

  private peek(): Token['kind'] | null {
    return this.pos < this.tokens.length ? this.tokens[this.pos]!.kind : null;
  }

  private count(): void {
    if (++this.nodes > MAX_NODES) throw new FakeFilterError('filter has more than 256 terms');
  }

  parseOr(): FakeNode {
    let left = this.parseAnd();
    while (this.peek() === 'or') {
      this.pos++;
      left = { kind: 'or', left, right: this.parseAnd() };
      this.count();
    }
    return left;
  }

  private parseAnd(): FakeNode {
    let left = this.parseCompare();
    while (this.peek() === 'and') {
      this.pos++;
      left = { kind: 'and', left, right: this.parseCompare() };
      this.count();
    }
    return left;
  }

  private parseCompare(): FakeNode {
    if (this.peek() === '(') {
      this.pos++;
      if (++this.depth > MAX_DEPTH) throw new FakeFilterError('filter nests deeper than 64');
      const e = this.parseOr();
      this.depth--;
      if (this.peek() !== ')') throw new FakeFilterError("expected ')'");
      this.pos++;
      return e;
    }
    this.count();
    if (this.peek() !== 'ident' && this.peek() !== 'string') throw new FakeFilterError('expected field name');
    const lhs = this.tokens[this.pos++]!;
    if (this.peek() !== 'op') throw new FakeFilterError('expected operator');
    const op = this.tokens[this.pos++]!.value as string;
    if (lhs.kind === 'string') {
      // a substituted literal on the left of a rule (parser.rs:388)
      if (this.peek() !== 'ident') throw new FakeFilterError('expected field');
      return { kind: 'compare', field: this.tokens[this.pos++]!.value as string, op, value: lhs.value as string };
    }
    const k = this.peek();
    let value: FakeValue;
    if (k === 'string' || k === 'number' || k === 'word') value = this.tokens[this.pos]!.value as FakeValue;
    else if (k === 'ident') value = new FakeIdent(this.tokens[this.pos]!.value as string);
    else throw new FakeFilterError('expected value');
    this.pos++;
    return { kind: 'compare', field: lhs.value as string, op, value };
  }
}

type Row = Record<string, unknown>;

/** Whether `row` matches, as the compiled SQL would decide. */
export function matchesFakeFilter(node: FakeNode, row: Row): boolean {
  if (node.kind === 'and') return matchesFakeFilter(node.left, row) && matchesFakeFilter(node.right, row);
  if (node.kind === 'or') return matchesFakeFilter(node.left, row) || matchesFakeFilter(node.right, row);
  const { field, op, value } = node;
  if (!(field in row)) throw new FakeFilterError(`no such column: ${field}`);
  const lhs = row[field];
  if (op === '?=' || op === '?!=') {
    let decoded: unknown;
    try {
      decoded = JSON.parse(typeof lhs === 'string' ? lhs : 'null');
    } catch {
      throw new FakeFilterError('malformed JSON');
    }
    const items = Array.isArray(decoded) ? decoded : [decoded];
    const found = items.some((e) => e === value);
    return op === '?=' ? found : !found;
  }
  let rhs: unknown = value instanceof FakeIdent ? row[value.name] : value;
  if (value === null) return op === '!=' ? lhs != null : lhs == null;
  if (lhs == null || rhs == null) return false;
  if (typeof rhs === 'boolean') rhs = rhs ? 1 : 0;
  if (op === '~' || op === '!~') {
    const hit = String(lhs).toLowerCase().includes(String(rhs).replace(/%/g, '').toLowerCase());
    return op === '~' ? hit : !hit;
  }
  let cmp: number;
  const order = (a: number | string, b: number | string) => (a < b ? -1 : a > b ? 1 : 0);
  if (typeof lhs === 'number' && typeof rhs === 'number') cmp = order(lhs, rhs);
  else if (typeof lhs === 'number' && typeof rhs === 'string' && rhs.trim() !== '' && !Number.isNaN(Number(rhs))) cmp = order(lhs, Number(rhs));
  else if (typeof lhs === 'string' && typeof rhs === 'string') cmp = order(lhs, rhs);
  else cmp = typeof lhs === 'number' ? -1 : 1; // SQLite orders numbers before text
  switch (op) {
    case '=':
      return cmp === 0;
    case '!=':
      return cmp !== 0;
    case '>':
      return cmp > 0;
    case '>=':
      return cmp >= 0;
    case '<':
      return cmp < 0;
    case '<=':
      return cmp <= 0;
    default:
      return false;
  }
}
