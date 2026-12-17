// The content flow against a real local Copepod. Skipped unless the variables below are set:
//
//   COPEPOD_URL=http://127.0.0.1:8090 COPEPOD_ORG_ID COPEPOD_APP_ID
//   COPEPOD_ADMIN_EMAIL COPEPOD_ADMIN_PASSWORD   (organisation admin)
//   COPEPOD_CONTENT_KEY  (content:read + content:preview)
//   COPEPOD_PUSH_KEY     (content:manage + content:write)
//   COPEPOD_ALL_KEY      (content:*)
//   npx vitest run test/real-server.test.ts
//
// scripts/content-e2e-up.sh of the server repository writes them to
// target/content-e2e/credentials.env. Only a loopback address is accepted; the test writes
// types, entries and media whose names start with `sdk_` and removes what it can.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CopepodClient, CopepodError, type ScopedContentClient } from '../src/index.js';

declare const process: { env: Record<string, string | undefined> };
const env = process.env;
const NAMES = ['COPEPOD_URL', 'COPEPOD_ORG_ID', 'COPEPOD_APP_ID', 'COPEPOD_ADMIN_EMAIL', 'COPEPOD_ADMIN_PASSWORD', 'COPEPOD_CONTENT_KEY', 'COPEPOD_PUSH_KEY', 'COPEPOD_ALL_KEY'];
const missing = NAMES.filter((n) => !env[n]);

const PNG = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

async function failure(call: () => Promise<unknown>): Promise<CopepodError> {
  try {
    await call();
  } catch (e) {
    if (e instanceof CopepodError) return e;
    throw e;
  }
  throw new Error('expected a CopepodError');
}

describe.skipIf(missing.length > 0)(`content against a real Copepod${missing.length ? ` (not set: ${missing.join(', ')})` : ''}`, () => {
  const stamp = Math.floor(Date.now() / 1000);
  const type = `sdk_blog_${stamp}`;
  const created: string[] = [];
  let all: ScopedContentClient, push: ScopedContentClient, read: ScopedContentClient, admin: ScopedContentClient;
  let mediaId: string | undefined;

  const key = (apiKey: string) =>
    new CopepodClient({ baseUrl: env.COPEPOD_URL!, apiKey, dangerouslyAllowBrowser: true }).app(env.COPEPOD_ORG_ID!, env.COPEPOD_APP_ID!).content();

  const definition = (slugRequired = true, drop?: string) => ({
    label: `SDK posts ${stamp}`,
    singular: 'SDK post',
    kind: 'collection' as const,
    path: `/${type}/{slug}`,
    public: true,
    review: false,
    title_field: 'title',
    managed_by: 'admin' as const,
    fields: [
      { name: 'title', kind: 'text', required: true, max: 120 },
      { name: 'slug', kind: 'slug', from: 'title', required: slugRequired },
      { name: 'body', kind: 'markdown' },
      { name: 'cover', kind: 'image' },
    ].filter((f) => f.name !== drop),
  });

  beforeAll(async () => {
    expect(['127.0.0.1', 'localhost', '[::1]']).toContain(new URL(env.COPEPOD_URL!).hostname);
    all = key(env.COPEPOD_ALL_KEY!);
    push = key(env.COPEPOD_PUSH_KEY!);
    read = key(env.COPEPOD_CONTENT_KEY!);
    const session = new CopepodClient({ baseUrl: env.COPEPOD_URL! });
    await session.platformAuth.login(env.COPEPOD_ADMIN_EMAIL!, env.COPEPOD_ADMIN_PASSWORD!);
    admin = session.app(env.COPEPOD_ORG_ID!, env.COPEPOD_APP_ID!).content();
  });

  afterAll(async () => {
    for (const id of created) {
      try {
        let entry = await all.getEntry(id);
        if (entry.state === 'live') entry = await all.unpublish(id, entry.rev);
        await all.deleteEntry(id, entry.rev);
      } catch {
        // Best effort: the throwaway server is reset anyway.
      }
    }
    if (mediaId) await all.deleteMedia(mediaId).catch(() => undefined);
    await all.deleteType(type).catch(() => undefined);
  });

  it('refuses a path type whose slug is optional as content_bad_type', async () => {
    const error = await failure(() => all.putType(type, definition(false), false));
    expect(error.isContentBadType).toBe(true);
    expect(error.status).toBe(400);
    expect(error.contentProblems?.map((p) => p.field)).toContain('fields.1.required');
  });

  it('types: dry run, put, list, read, same definition is no change', async () => {
    const dry = await all.putType(type, definition(), true);
    expect(dry.applied).toBe(false);
    expect(dry.changes.map((c) => c.kind)).toContain('create_type');
    expect((await all.listTypes()).items.map((t) => t.name)).not.toContain(type);
    expect((await all.putType(type, definition(), false)).applied).toBe(true);
    expect((await all.listTypes()).items.map((t) => t.name)).toContain(type);
    expect((await all.getType(type)).path).toBe(`/${type}/{slug}`);
    expect((await all.putType(type, definition(), false)).changes).toEqual([]);
  });

  it('403 for a read key listing types and for an API key adopting', async () => {
    expect((await failure(() => read.listTypes())).status).toBe(403);
    const adopt = { ...definition(), adopt: true };
    expect((await failure(() => all.putType(`sdk_nothing_${stamp}`, adopt, false))).status).toBe(403);
  });

  it('entries: idempotent create, rev conflict, validation, scope, publish', async () => {
    const entry = await all.createEntry(type, { title: 'Hello SDK' }, `sdk-ts-${stamp}`);
    created.push(entry.id);
    expect((await all.createEntry(type, { title: 'Hello SDK' }, `sdk-ts-${stamp}`)).id).toBe(entry.id);
    const saved = await all.saveDraft(entry.id, entry.rev, { title: 'Hello SDK', slug: 'hello-sdk', body: '# Hi' });
    expect(saved.rev).toBeGreaterThan(entry.rev);

    const stale = await failure(() => all.saveDraft(entry.id, entry.rev, { title: 'Late' }));
    expect(stale.isContentRevisionConflict).toBe(true);
    expect(stale.contentRevisionConflict?.rev).toBe(saved.rev);
    expect(stale.contentRevisionConflict?.updated_by_name).toBeTruthy();

    const bare = await all.createEntry(type, {});
    created.push(bare.id);
    const invalid = await failure(() => all.publish(bare.id, { rev: bare.rev, note: null, at: null }));
    expect(invalid.isContentInvalid).toBe(true);
    expect(invalid.contentProblems?.map((p) => p.field)).toEqual(expect.arrayContaining(['title', 'slug']));

    expect((await failure(() => push.publish(entry.id, { rev: saved.rev, note: null, at: null }))).status).toBe(403);
    const live = await all.publish(entry.id, { rev: saved.rev, note: 'first', at: null });
    expect([live.state, live.slug, live.live?.version]).toEqual(['live', 'hello-sdk', 1]);
    const nothing = await failure(() => all.publish(entry.id, { rev: live.rev, note: null, at: null }));
    expect(nothing.isContentNothingToPublish).toBe(true);
  });

  it('delivery with the read key, preview token and the old-slug redirect', async () => {
    const id = created[0]!;
    expect((await read.deliveryList(type)).items.map((i) => i.slug)).toEqual(['hello-sdk']);
    expect((await read.deliveryGet(type, 'hello-sdk')).data).toMatchObject({ title: 'Hello SDK' });

    await all.putSettings({ site_url: 'http://127.0.0.1:4300', preview_path: '/preview', webhook_path: '', keep_versions: 50 });
    const entry = await all.getEntry(id);
    const drafted = await all.saveDraft(id, entry.rev, { title: 'Hello again', slug: 'hello-sdk-2', body: '# 2' });
    const token = await all.previewToken(id);
    const preview = await read.deliveryGet(type, 'hello-sdk', { preview_token: token.token });
    expect(preview.preview).toBe(true);
    expect(preview.data).toMatchObject({ title: 'Hello again' });
    expect((await failure(() => read.deliveryGet(type, 'hello-sdk', { preview_token: 'nope' }))).isContentPreviewInvalid).toBe(true);

    await all.publish(id, { rev: drafted.rev, note: null, at: null });
    expect((await read.deliveryGet(type, 'hello-sdk')).slug).toBe('hello-sdk-2'); // the 308 is followed
    expect((await read.sitemap()).items.map((i) => i.path)).toContain(`/${type}/hello-sdk-2`);
    expect((await failure(() => read.deliveryGet(type, 'no-such'))).isContentNotFound).toBe(true);
  });

  it('schedule, locked draft, cancel, versions, take down, destructive change, type in use', async () => {
    const id = created[0]!;
    const entry = await all.getEntry(id);
    const drafted = await all.saveDraft(id, entry.rev, { title: 'Later', slug: 'hello-sdk-2', body: '# 3' });
    const at = new Date(Date.now() + 2 * 3600_000).toISOString();
    const scheduled = await all.publish(id, { rev: drafted.rev, note: null, at });
    expect(scheduled.schedule?.action).toBe('publish');
    expect((await failure(() => all.saveDraft(id, scheduled.rev, { title: 'x' }))).isContentScheduled).toBe(true);
    const cancelled = await all.cancelSchedule(id, scheduled.rev);
    expect(cancelled.schedule ?? null).toBeNull();
    expect((await all.listVersions(id)).items.length).toBeGreaterThanOrEqual(2);
    expect((await all.unpublish(id, cancelled.rev)).state).toBe('taken_down');

    const refused = await failure(() => all.putType(type, definition(true, 'body'), false));
    expect(refused.isContentTypeDestructive).toBe(true);
    expect(refused.contentTypeChanges?.map((c) => c.kind)).toContain('remove_field');
    const inUse = await failure(() => all.deleteType(type));
    expect(inUse.isContentTypeInUse).toBe(true);
  });

  it('media: upload, patch, view, refuse a type, public media needs the publish scope', async () => {
    const media = await all.uploadMedia(PNG, `dot-${stamp}.png`, 'image/png', 'A dot');
    mediaId = media.id;
    expect((await all.updateMedia(media.id, { caption: 'A caption' })).caption).toBe('A caption');
    expect((await all.viewMedia(media.id)).byteLength).toBeGreaterThan(0);
    expect((await failure(() => all.uploadMedia(new Uint8Array([77, 90]), 'x.exe', 'application/x-msdownload'))).isContentMediaType).toBe(true);
    expect((await all.listMedia()).items.map((m) => m.id)).toContain(media.id);

    const entry = await all.createEntry(type, { title: 'Cover', slug: 'with-cover', cover: { id: media.id } });
    created.push(entry.id);
    const live = await all.publish(entry.id, { rev: entry.rev, note: null, at: null });
    expect((await all.getMedia(media.id)).public).toBe(true);
    expect((await failure(() => push.updateMedia(media.id, { alt: 'Changed' }))).status).toBe(403);
    expect((await failure(() => push.replaceMediaFile(media.id, PNG, 'dot.png', 'image/png'))).status).toBe(403);
    expect((await all.updateMedia(media.id, { alt: 'Changed' })).alt).toBe('Changed');
    await all.unpublish(entry.id, live.rev);
  });

  it('members: invite with the admin session, list with the key, revoke', async () => {
    const email = `sdk-ts-${stamp}@fixture.copepod.test`;
    const invite = await admin.inviteMember(email, 'writer');
    expect(Object.keys(invite)).not.toContain('token');
    expect((await all.listMembers()).invites.map((i) => i.email)).toContain(email);
    await admin.revokeInvite(invite.id);
    expect((await all.listMembers()).invites.map((i) => i.id)).not.toContain(invite.id);
  });
});
