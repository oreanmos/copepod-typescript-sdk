// Local pictures and documents of the imported files: checked, uploaded once
// each and remembered in the state file.
import { createHash, randomBytes } from 'node:crypto';
import { readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CopepodError } from '../core/errors.js';
import type { ScopedContentClient } from '../scoped.js';

/** The types of reference §7, by file extension. */
const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
};
const MAX_BYTES = 25 * 1024 * 1024;

export interface ImportState {
  version: 1;
  /** sha256 of the bytes → media id. */
  media: Record<string, string>;
}

export async function loadState(file: string): Promise<ImportState> {
  let text: string;
  try {
    text = await readFile(path.resolve(file), 'utf8');
  } catch (e) {
    if ((e as { code?: unknown }).code === 'ENOENT') return { version: 1, media: {} };
    throw new Error(`Could not read the state file ${file}.`);
  }
  try {
    const state = JSON.parse(text) as Partial<ImportState> | null;
    if (state?.version === 1 && typeof state.media === 'object' && state.media !== null) return state as ImportState;
  } catch {
    // reported below
  }
  throw new Error(`${file} is not a state file of this command. Move it away, or choose another with --state.`);
}

/**
 * Written aside and renamed, so a crash leaves the old file or the new one. The temporary
 * name is random and must not exist (`wx`): a file or a link someone left at a guessable
 * name is never written through.
 */
async function saveState(file: string, state: ImportState): Promise<void> {
  const target = path.resolve(file);
  const temp = path.join(path.dirname(target), `.${path.basename(target)}.${randomBytes(8).toString('hex')}.tmp`);
  try {
    await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    await rename(temp, target);
  } catch (e) {
    await unlink(temp).catch(() => undefined);
    throw e;
  }
}

/** A target that names a file next to the Markdown, as a path; `null` for anything else. */
export function localPath(target: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('/') || target.startsWith('#')) return null;
  const bare = target.replace(/[?#].*$/, '');
  try {
    return decodeURIComponent(bare) || null;
  } catch {
    return bare || null;
  }
}

const inside = (root: string, file: string) => file.startsWith(root.endsWith(path.sep) ? root : root + path.sep);

export interface PictureRequest {
  /** The folder of the Markdown file. */
  from: string;
  /** The path as the file writes it. */
  target: string;
  alt: string;
  /** An image field takes pictures, not documents. */
  picturesOnly: boolean;
  warn(message: string): void;
}

export class Pictures {
  /** Media ids of the state file that the server has answered for. */
  private readonly seen = new Set<string>();

  constructor(
    private readonly scoped: ScopedContentClient,
    /** The imported folder, resolved; nothing outside it is read. */
    private readonly root: string,
    private readonly stateFile: string,
    private readonly state: ImportState,
    private readonly dryRun: boolean,
    private readonly out: (line: string) => void,
  ) {}

  /** The media id of a local file, uploading it if needed; `null` after a warning. */
  async id(request: PictureRequest): Promise<string | null> {
    const refuse = (why: string) => {
      request.warn(`${request.target} ${why}`);
      return null;
    };
    const relative = localPath(request.target);
    if (relative === null) return refuse('is not a file next to the post; it was not imported');
    const file = path.resolve(request.from, relative);
    if (!inside(this.root, file)) return refuse('is outside the folder; it was not uploaded');
    const extension = path.extname(file).toLowerCase();
    if (extension === '.svg') return refuse("was skipped: SVG files can't be shown safely");
    const mime = TYPES[extension];
    if (!mime) return refuse('was skipped: this file type is not allowed');
    if (request.picturesOnly && mime === 'application/pdf') return refuse('was skipped: it is not a picture');
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return refuse('was not found');
    // A symbolic link must not lead out either.
    if (!inside(this.root, await realpath(file))) return refuse('is outside the folder; it was not uploaded');
    if (info.size === 0) return refuse('was skipped: it is empty');
    if (info.size > MAX_BYTES) return refuse('was skipped: it is larger than 25 MB');
    return this.upload(file, mime, request.alt);
  }

  private async upload(file: string, mime: string, alt: string): Promise<string> {
    const bytes = await readFile(file);
    const hash = createHash('sha256').update(bytes).digest('hex');
    const known = Object.hasOwn(this.state.media, hash) ? this.state.media[hash]! : undefined;
    if (known !== undefined && (this.dryRun || (await this.exists(known)))) return known;
    if (this.dryRun) {
      this.out(`would upload ${path.relative(this.root, file).split(path.sep).join('/')}`);
      this.state.media[hash] = 'm_dry_run'; // in memory only, to list it once
      return 'm_dry_run';
    }
    const media = await this.scoped.uploadMedia(bytes, path.basename(file), mime, alt || undefined);
    this.state.media[hash] = media.id;
    this.seen.add(media.id);
    await saveState(this.stateFile, this.state);
    return media.id;
  }

  /** Whether this server has the media: the state file may be older, or from another app. */
  private async exists(id: string): Promise<boolean> {
    if (this.seen.has(id)) return true;
    try {
      await this.scoped.getMedia(id);
    } catch (e) {
      if (e instanceof CopepodError && (e.isContentMediaNotFound || e.kind === 'invalid_argument')) return false;
      throw e;
    }
    this.seen.add(id);
    return true;
  }
}
