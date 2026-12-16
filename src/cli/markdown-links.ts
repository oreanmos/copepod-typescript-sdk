// Rewriting the targets of Markdown links and images. Code fences and code
// spans are left alone; HTML tags and indented code are not looked at.

export interface MarkdownLink {
  target: string;
  /** The text of an image or a link; empty for a `[id]: target` line. */
  text: string;
  image: boolean;
}

const HIDDEN = '\u0001';

/** `markdown` with every character of code replaced, so nothing matches there. */
function maskCode(markdown: string): string {
  let fence: string | null = null;
  const lines = markdown.split('\n').map((line) => {
    const mark = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (mark && mark[1]!.startsWith(fence) && !mark[2]!.trim()) fence = null;
      return HIDDEN.repeat(line.length);
    }
    if (!mark) return line;
    fence = mark[1]!;
    return HIDDEN.repeat(line.length);
  });
  const spans = /(?<!`)(`+)(?!`)((?:(?!\n[ \t]*\n)[\s\S])*?[^`])\1(?!`)/g;
  return lines.join('\n').replace(spans, (span) => span.replace(/[^\n]/g, HIDDEN));
}

/** The `[` that the `]` at `close` closes, or -1. */
function opening(masked: string, close: number): number {
  let depth = 0;
  for (let i = close; i >= 0; i--) {
    if (masked[i] === ']') depth++;
    else if (masked[i] === '[' && --depth === 0) return i;
  }
  return -1;
}

interface Found extends MarkdownLink {
  start: number;
  end: number;
}

/** `](target "title")`: nested images inside a link are found on their own. */
const INLINE = /\]\([ \t]*(<[^<>\n]*>|(?:[^()<>\s\u0001]|\([^()\s]*\))+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^()\n]*\)))?\s*\)/dg;
/** `[id]: target`, not a footnote. */
const DEFINITION = /^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]*(<[^<>\n]*>|[^\s\u0001]+)/dgm;

type Indexed = RegExpMatchArray & { index: number; indices: [number, number][] };

function findLinks(markdown: string): Found[] {
  const masked = maskCode(markdown);
  const found: Found[] = [];
  const add = (match: Indexed, text: string, image: boolean) => {
    const [start, end] = match.indices[1]!;
    const raw = markdown.slice(start, end);
    found.push({ start, end, target: raw.startsWith('<') ? raw.slice(1, -1) : raw, text, image });
  };
  for (const match of masked.matchAll(INLINE) as IterableIterator<Indexed>) {
    const open = opening(masked, match.index);
    if (open >= 0) add(match, markdown.slice(open + 1, match.index), masked[open - 1] === '!');
  }
  for (const match of masked.matchAll(DEFINITION) as IterableIterator<Indexed>) add(match, '', false);
  return found.sort((a, b) => a.start - b.start);
}

/** `replace` answers a new target, or `null` to keep the old one. One link at a time. */
export async function rewriteLinks(markdown: string, replace: (link: MarkdownLink) => Promise<string | null>): Promise<string> {
  let out = '';
  let done = 0;
  for (const link of findLinks(markdown)) {
    const target = await replace(link);
    if (target === null || link.start < done) continue;
    out += markdown.slice(done, link.start) + target;
    done = link.end;
  }
  return out + markdown.slice(done);
}
