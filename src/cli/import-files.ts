// The Markdown files of a folder.
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { slugify } from './slugify.js';

export interface MarkdownFile {
  path: string;
  /** Relative to the imported folder, with `/`. */
  name: string;
}

/** Every `*.md` and `*.markdown`, sorted by name so that runs are repeatable. */
export async function markdownFiles(root: string): Promise<MarkdownFile[]> {
  const found: MarkdownFile[] = [];
  const walk = async (dir: string) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && /\.(md|markdown)$/i.test(entry.name)) {
        found.push({ path: full, name: path.relative(root, full).split(path.sep).join('/') });
      }
    }
  };
  await walk(root);
  return found.sort((a, b) => (a.name < b.name ? -1 : 1));
}

/**
 * The slug a file's name suggests: without the extension and a leading date.
 * An `index.md` in a folder of its own (a Hugo page bundle) takes the folder's name.
 */
export function slugFromName(name: string): string {
  const parts = name.split('/');
  let base = parts.pop()!.replace(/\.(md|markdown)$/i, '');
  if (/^_?index$/i.test(base) && parts.length) base = parts.pop()!;
  return slugify(base.replace(/^\d{4}-\d{2}-\d{2}-/, ''));
}
