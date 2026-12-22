import { describe, expect, it } from 'vitest';
import { client, json } from './helpers.js';

const notes = {
  id: 'c1',
  app_id: 'app1',
  name: 'notes',
  type: 'base',
  schema: [{ name: 'title', type: 'text', required: true, unique: false, options: null }],
  indexes: ['CREATE INDEX idx_notes_title ON notes (title)'],
  rules: { list: null, view: null, create: null, update: null, delete: null, field_permissions: { hidden_fields: [], readonly_fields: [] } },
  shard_target: 'app',
  options: null,
  created: '2026-12-22T22:17:57Z',
  updated: '2026-12-22T22:17:57Z',
};
const users = { ...notes, id: 'c2', name: 'users', type: 'auth', schema: [], indexes: [] };

// The server's names stay; the names the Rust SDK uses are filled in beside them.
const read = (c: typeof notes) => ({ ...c, collection_type: c.type, fields: c.schema });

describe('listCollections', () => {
  it('reads a bare array, which is what the server sends', async () => {
    const { c, seen } = client(() => json(200, [notes, users]), { token: 't' });
    const page = await c.collections.listCollections('org1', 'app1');
    expect(seen[0]!.url.pathname).toBe('/api/platform/orgs/org1/apps/app1/collections');
    expect(page.items.some((x) => x.name === 'notes')).toBe(true);
    // The page fields an array does not carry describe one full page.
    expect(page).toEqual({ page: 1, per_page: 2, total_items: 2, total_pages: 1, items: [read(notes), read(users)] });
  });

  it('reads an app without collections', async () => {
    const { c } = client(() => json(200, []), { token: 't' });
    expect(await c.collections.listCollections('org1', 'app1')).toEqual({ page: 1, per_page: 0, total_items: 0, total_pages: 1, items: [] });
  });

  it('also reads a page object, and keeps its page fields', async () => {
    const answer = { page: 2, per_page: 20, total_items: 21, total_pages: 2, items: [notes] };
    const { c } = client(() => json(200, answer), { token: 't' });
    expect(await c.collections.listCollections('org1', 'app1')).toEqual({ ...answer, items: [read(notes)] });
  });
});
