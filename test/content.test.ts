import { describe, expect, it } from 'vitest';
import { CopepodError } from '../src/index.js';
import { client, json } from './helpers.js';

const C = '/api/platform/orgs/o1/apps/a1/content';

const entry = (rev: number) => ({
  id: 'e1', type: 'blog', state: 'live', slug: 'hello', draft: { title: 'Hello again' },
  has_changes: true, live: { version: 3, published_at: '2026-12-03T11:20:00Z', data: { title: 'Hello' } },
  rev, schedule: null, problems: [], warnings: [], created: '2026-11-26T09:12:00Z', created_by: 'usr_1',
  updated: '2026-12-14T16:20:00Z', updated_by: 'key:k1', updated_by_name: 'Import key',
});

describe('content', () => {
  it('saves a draft with the key, never with both credentials', async () => {
    const { c, seen } = client(() => json(200, entry(15)), { apiKey: 'cms-key' });
    const saved = await c.content.saveContentDraft('o1', 'a1', 'e1', 14, { title: 'Hello again' });
    expect(seen[0]!.method).toBe('PUT');
    expect(seen[0]!.url.pathname).toBe(`${C}/entries/e1/draft`);
    expect(JSON.parse(seen[0]!.body!)).toEqual({ rev: 14, data: { title: 'Hello again' } });
    expect(seen[0]!.headers.get('x-api-key')).toBe('cms-key');
    expect(seen[0]!.headers.get('authorization')).toBeNull();
    expect(saved.rev).toBe(15);
  });

  it('keeps the inner details of a content error', async () => {
    const { c } = client(() => json(409, {
      status: 409, code: 'content_revision_conflict', error: 'content_revision_conflict',
      message: 'Carlo changed this at 16:22.',
      details: { rev: 15, updated: '2026-12-14T16:22:00Z', updated_by_name: 'Carlo' },
    }), { apiKey: 'cms-key' });
    const err = (await c.content.saveContentDraft('o1', 'a1', 'e1', 14, {}).catch((e: unknown) => e)) as CopepodError;
    expect(err.isContentRevisionConflict).toBe(true);
    expect(err.contentRevisionConflict?.updated_by_name).toBe('Carlo');
  });
});
