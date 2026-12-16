// Splitting a Markdown file into its front matter and body.
import { parse } from 'yaml';

export interface Document {
  data: Record<string, unknown>;
  body: string;
}

/**
 * Front matter starts with `---` on the first line and ends at the next line
 * that is exactly `---`. It is read with YAML's core schema: no custom tags.
 */
export function splitFrontMatter(text: string): Document {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '---') return { data: {}, body: lines.join('\n') };
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error('the front matter is not closed with a --- line');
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
