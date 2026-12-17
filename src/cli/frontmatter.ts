// Splitting a Markdown file into its front matter and body.
import { parse } from 'yaml';

export interface Document {
  data: Record<string, unknown>;
  body: string;
}

/** A fence line: `---`, or `...` to close, with trailing spaces allowed (YAML and every site generator do). */
const OPEN = /^---\s*$/;
const CLOSE = /^(?:---|\.\.\.)\s*$/;

/**
 * Front matter starts with a `---` line (a byte order mark and trailing spaces are
 * allowed) and ends at the next `---` or `...` line. A fence that is never closed is
 * an error, so that no file is ever read as a post with a `draft: true` in its text.
 * It is read with YAML's core schema: no custom tags.
 */
export function splitFrontMatter(text: string): Document {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (!OPEN.test(lines[0] ?? '')) return { data: {}, body: lines.join('\n') };
  const end = lines.findIndex((line, i) => i > 0 && CLOSE.test(line));
  if (end < 0) throw new Error('the front matter is not closed with a --- or ... line');
  let data: unknown;
  try {
    data = parse(lines.slice(1, end).join('\n'), { schema: 'core' }) ?? {};
  } catch (e) {
    throw new Error(`the front matter is not valid YAML: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('the front matter must be a list of `key: value` lines');
  }
  return { data: data as Record<string, unknown>, body: lines.slice(end + 1).join('\n') };
}
